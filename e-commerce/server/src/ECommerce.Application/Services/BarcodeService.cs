using ECommerce.Application.Common.Interfaces;
using ECommerce.Application.DTOs;
using ECommerce.Domain.Entities;
using ECommerce.Shared.Common;
using ECommerce.Shared.Exceptions;
using MongoDB.Bson;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;
using System.IO.Compression;
using System.Text;
using ZXing;

namespace ECommerce.Application.Services;

public class BarcodeService : IBarcodeService
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly ICurrentUser _currentUser;

    public BarcodeService(IUnitOfWork unitOfWork, ICurrentUser currentUser)
    {
        _unitOfWork = unitOfWork;
        _currentUser = currentUser;
    }

    public async Task<GenerateBarcodeResponse> GenerateBarcodeAsync(string productId, GenerateBarcodeRequest request, CancellationToken ct = default)
    {
        var product = await _unitOfWork.Products.GetByIdAsync(ObjectId.Parse(productId), ct);
        if (product == null)
            throw new NotFoundException("Product not found");

        var barcodeType = ParseBarcodeType(request.BarcodeType);
        var barcode = request.AutoGenerate ? GenerateBarcodeValue(product, barcodeType) : product.Barcode ?? GenerateBarcodeValue(product, barcodeType);

        product.Barcode = barcode;
        product.BarcodeType = barcodeType;

        await _unitOfWork.Products.UpdateAsync(product, ct);

        var barcodeImage = GenerateBarcodeImage(barcode, barcodeType);
        var barcodeImageUrl = $"data:image/png;base64,{Convert.ToBase64String(barcodeImage)}";

        return new GenerateBarcodeResponse
        {
            Barcode = barcode,
            BarcodeType = barcodeType.ToString(),
            BarcodeImageUrl = barcodeImageUrl
        };
    }

    public async Task<GenerateBarcodeResponse> GenerateVariantBarcodeAsync(string productId, string variantId, GenerateBarcodeRequest request, CancellationToken ct = default)
    {
        var product = await _unitOfWork.Products.GetByIdAsync(ObjectId.Parse(productId), ct);
        if (product == null)
            throw new NotFoundException("Product not found");

        var variant = product.Variants.FirstOrDefault(v => v.Id == ObjectId.Parse(variantId));
        if (variant == null)
            throw new NotFoundException("Variant not found");

        var barcodeType = ParseBarcodeType(request.BarcodeType);
        var barcode = request.AutoGenerate ? GenerateBarcodeValue(variant, barcodeType) : variant.Barcode ?? GenerateBarcodeValue(variant, barcodeType);

        variant.Barcode = barcode;
        variant.BarcodeType = barcodeType;

        await _unitOfWork.Products.UpdateAsync(product, ct);

        var barcodeImage = GenerateBarcodeImage(barcode, barcodeType);
        var barcodeImageUrl = $"data:image/png;base64,{Convert.ToBase64String(barcodeImage)}";

        return new GenerateBarcodeResponse
        {
            Barcode = barcode,
            BarcodeType = barcodeType.ToString(),
            BarcodeImageUrl = barcodeImageUrl
        };
    }

    public async Task<PrintBarcodeResponse> PrintBarcodeAsync(string productId, PrintBarcodeRequest request, CancellationToken ct = default)
    {
        var product = await _unitOfWork.Products.GetByIdAsync(ObjectId.Parse(productId), ct);
        if (product == null)
            throw new NotFoundException("Product not found");

        if (string.IsNullOrEmpty(product.Barcode))
            throw new InvalidOperationException("Product does not have a barcode. Generate a barcode first.");

        var labels = new List<BarcodeLabel>();

        // Add main product labels
        for (int i = 0; i < request.Quantity; i++)
        {
            labels.Add(new BarcodeLabel
            {
                ProductName = product.Name,
                Sku = product.Sku,
                Barcode = product.Barcode,
                BarcodeType = product.BarcodeType.ToString(),
                Price = product.EffectivePrice,
                ThumbnailUrl = product.ThumbnailUrl
            });
        }

        // Add variant labels if requested
        if (request.IncludeVariants)
        {
            foreach (var variant in product.Variants)
            {
                if (string.IsNullOrEmpty(variant.Barcode))
                    continue;

                for (int i = 0; i < request.Quantity; i++)
                {
                    labels.Add(new BarcodeLabel
                    {
                        ProductName = $"{product.Name} - {variant.Name}",
                        Sku = variant.Sku,
                        Barcode = variant.Barcode,
                        BarcodeType = variant.BarcodeType.ToString(),
                        Price = variant.Price,
                        ThumbnailUrl = variant.ImageUrl
                    });
                }
            }
        }

        // Record print history
        var printHistory = new BarcodePrintHistory
        {
            PrintedAt = DateTime.UtcNow,
            Quantity = labels.Count,
            PrintedBy = _currentUser.Email,
            Notes = request.Notes
        };

        product.BarcodePrintHistory.Add(printHistory);
        await _unitOfWork.Products.UpdateAsync(product, ct);

        // Generate PDF
        var pdfBytes = GenerateBarcodePdf(labels);
        var pdfUrl = $"data:application/pdf;base64,{Convert.ToBase64String(pdfBytes)}";

        return new PrintBarcodeResponse
        {
            PdfUrl = pdfUrl,
            TotalLabels = labels.Count
        };
    }

    public async Task<BarcodeImageResponse> GetBarcodeImageAsync(string productId, CancellationToken ct = default)
    {
        var product = await _unitOfWork.Products.GetByIdAsync(ObjectId.Parse(productId), ct);
        if (product == null)
            throw new NotFoundException("Product not found");
        if (string.IsNullOrEmpty(product.Barcode))
            throw new InvalidOperationException("Product does not have a barcode");

        var image = GenerateBarcodeImage(product.Barcode, product.BarcodeType);
        return new BarcodeImageResponse
        {
            Barcode = product.Barcode,
            BarcodeType = product.BarcodeType.ToString(),
            BarcodeImageUrl = $"data:image/png;base64,{Convert.ToBase64String(image)}"
        };
    }

    public async Task<BarcodeImageResponse> GetVariantBarcodeImageAsync(string productId, string variantId, CancellationToken ct = default)
    {
        var product = await _unitOfWork.Products.GetByIdAsync(ObjectId.Parse(productId), ct);
        if (product == null)
            throw new NotFoundException("Product not found");

        var variant = product.Variants.FirstOrDefault(v => v.Id == ObjectId.Parse(variantId));
        if (variant == null)
            throw new NotFoundException("Variant not found");
        if (string.IsNullOrEmpty(variant.Barcode))
            throw new InvalidOperationException("Variant does not have a barcode");

        var image = GenerateBarcodeImage(variant.Barcode, variant.BarcodeType);
        return new BarcodeImageResponse
        {
            Barcode = variant.Barcode,
            BarcodeType = variant.BarcodeType.ToString(),
            BarcodeImageUrl = $"data:image/png;base64,{Convert.ToBase64String(image)}"
        };
    }

    public async Task<ScanBarcodeResponse> ScanBarcodeAsync(string barcode, CancellationToken ct = default)
    {
        // Search for product by barcode using UnitOfWork methods
        var product = await _unitOfWork.GetByBarcodeAsync(barcode, ct);
        if (product != null)
        {
            return new ScanBarcodeResponse
            {
                ProductId = product.Id.ToString(),
                ProductName = product.Name,
                Sku = product.Sku,
                Price = product.EffectivePrice,
                Stock = product.TotalStock,
                ThumbnailUrl = product.ThumbnailUrl
            };
        }

        // Search for variant by barcode
        var variant = await _unitOfWork.GetVariantByBarcodeAsync(barcode, ct);
        if (variant != null)
        {
            return new ScanBarcodeResponse
            {
                ProductId = variant.ProductId,
                ProductName = variant.ProductName,
                Sku = variant.Sku,
                Price = variant.Price,
                Stock = variant.Stock,
                VariantId = variant.VariantId,
                VariantName = variant.VariantName,
                ThumbnailUrl = variant.ThumbnailUrl
            };
        }

        throw new InvalidOperationException("Product or variant with this barcode not found");
    }

    private string GenerateBarcodeValue(Product product, BarcodeType type)
    {
        return type switch
        {
            BarcodeType.Code128 => $"PRD{product.Id.ToString().Substring(0, 8)}",
            BarcodeType.Code39 => $"{product.Sku.ToUpper()}",
            BarcodeType.EAN13 => GenerateEAN13(product.Id.ToString()),
            BarcodeType.EAN8 => GenerateEAN8(product.Id.ToString()),
            BarcodeType.UPC => GenerateUPC(product.Id.ToString()),
            BarcodeType.QRCode => $"{product.Sku}|{product.Price}",
            _ => $"PRD{product.Id.ToString().Substring(0, 8)}"
        };
    }

    private string GenerateBarcodeValue(ProductVariant variant, BarcodeType type)
    {
        return type switch
        {
            BarcodeType.Code128 => $"VAR{variant.Id.ToString().Substring(0, 8)}",
            BarcodeType.Code39 => $"{variant.Sku.ToUpper()}",
            BarcodeType.EAN13 => GenerateEAN13(variant.Id.ToString()),
            BarcodeType.EAN8 => GenerateEAN8(variant.Id.ToString()),
            BarcodeType.UPC => GenerateUPC(variant.Id.ToString()),
            BarcodeType.QRCode => $"{variant.Sku}|{variant.Price}",
            _ => $"VAR{variant.Id.ToString().Substring(0, 8)}"
        };
    }

    private string GenerateEAN13(string input)
    {
        var numeric = new string(input.Where(char.IsDigit).Take(12).ToArray());
        while (numeric.Length < 12)
            numeric += "0";

        int sum = 0;
        for (int i = 0; i < 12; i++)
        {
            int digit = int.Parse(numeric[i].ToString());
            sum += (i % 2 == 0) ? digit : digit * 3;
        }
        int checksum = (10 - (sum % 10)) % 10;
        return numeric + checksum;
    }

    private string GenerateEAN8(string input)
    {
        var numeric = new string(input.Where(char.IsDigit).Take(7).ToArray());
        while (numeric.Length < 7)
            numeric += "0";

        int sum = 0;
        for (int i = 0; i < 7; i++)
        {
            int digit = int.Parse(numeric[i].ToString());
            sum += (i % 2 == 0) ? digit * 3 : digit;
        }
        int checksum = (10 - (sum % 10)) % 10;
        return numeric + checksum;
    }

    private string GenerateUPC(string input)
    {
        var numeric = new string(input.Where(char.IsDigit).Take(11).ToArray());
        while (numeric.Length < 11)
            numeric += "0";

        int sum = 0;
        for (int i = 0; i < 11; i++)
        {
            int digit = int.Parse(numeric[i].ToString());
            sum += (i % 2 == 0) ? digit * 3 : digit;
        }
        int checksum = (10 - (sum % 10)) % 10;
        return numeric + checksum;
    }

    private BarcodeType ParseBarcodeType(string type)
    {
        return Enum.TryParse<BarcodeType>(type, true, out var result) ? result : BarcodeType.Code128;
    }

    private byte[] GenerateBarcodeImage(string barcode, BarcodeType type)
    {
        var isQrCode = type == BarcodeType.QRCode;
        var writer = new BarcodeWriterPixelData
        {
            Format = type switch
            {
                BarcodeType.Code128 => BarcodeFormat.CODE_128,
                BarcodeType.Code39 => BarcodeFormat.CODE_39,
                BarcodeType.EAN13 => BarcodeFormat.EAN_13,
                BarcodeType.EAN8 => BarcodeFormat.EAN_8,
                BarcodeType.UPC => BarcodeFormat.UPC_A,
                BarcodeType.QRCode => BarcodeFormat.QR_CODE,
                _ => BarcodeFormat.CODE_128
            },
            Options = new ZXing.Common.EncodingOptions
            {
                Width = isQrCode ? 320 : 480,
                Height = isQrCode ? 320 : 160,
                Margin = 20
            }
        };

        var pixelData = writer.Write(barcode);
        return BgraToPng(pixelData.Width, pixelData.Height, pixelData.Pixels);
    }

    private static byte[] BgraToPng(int width, int height, byte[] bgra)
    {
        const int bytesPerPixel = 4;
        var stride = width * bytesPerPixel;

        using var raw = new MemoryStream();
        var row = new byte[stride + 1];
        row[0] = 0;
        for (var y = 0; y < height; y++)
        {
            Buffer.BlockCopy(bgra, y * stride, row, 1, stride);
            for (var x = 1; x <= stride; x += bytesPerPixel)
            {
                (row[x], row[x + 2]) = (row[x + 2], row[x]);
            }
            raw.Write(row, 0, row.Length);
        }

        byte[] idat;
        using (var zlib = new MemoryStream())
        {
            using (var zs = new ZLibStream(zlib, CompressionLevel.Optimal, leaveOpen: true))
            {
                raw.Position = 0;
                raw.CopyTo(zs);
            }
            idat = zlib.ToArray();
        }

        using var png = new MemoryStream();
        png.Write(new byte[] { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A }, 0, 8);

        var ihdr = new byte[13];
        WriteUInt32BE(ihdr, 0, (uint)width);
        WriteUInt32BE(ihdr, 4, (uint)height);
        ihdr[8] = 8;  // bit depth
        ihdr[9] = 6;  // color type: truecolor RGBA
        WriteChunk(png, "IHDR", ihdr);
        WriteChunk(png, "IDAT", idat);
        WriteChunk(png, "IEND", Array.Empty<byte>());
        return png.ToArray();
    }

    private static void WriteUInt32BE(byte[] buffer, int offset, uint value)
    {
        buffer[offset] = (byte)(value >> 24);
        buffer[offset + 1] = (byte)(value >> 16);
        buffer[offset + 2] = (byte)(value >> 8);
        buffer[offset + 3] = (byte)value;
    }

    private static void WriteChunk(Stream stream, string type, byte[] data)
    {
        var typeBytes = Encoding.ASCII.GetBytes(type);
        var lengthBytes = new byte[4];
        WriteUInt32BE(lengthBytes, 0, (uint)data.Length);
        stream.Write(lengthBytes, 0, 4);
        stream.Write(typeBytes, 0, typeBytes.Length);
        stream.Write(data, 0, data.Length);

        var crc = Crc32(typeBytes, data);
        var crcBytes = new byte[4];
        WriteUInt32BE(crcBytes, 0, crc);
        stream.Write(crcBytes, 0, 4);
    }

    private static uint Crc32(byte[] typeBytes, byte[] data)
    {
        uint crc = 0xFFFFFFFF;
        foreach (var b in typeBytes) crc = CrcTable[(crc ^ b) & 0xFF] ^ (crc >> 8);
        foreach (var b in data) crc = CrcTable[(crc ^ b) & 0xFF] ^ (crc >> 8);
        return crc ^ 0xFFFFFFFF;
    }

    private static readonly uint[] CrcTable = BuildCrcTable();

    private static uint[] BuildCrcTable()
    {
        var table = new uint[256];
        for (uint n = 0; n < 256; n++)
        {
            uint c = n;
            for (var k = 0; k < 8; k++)
                c = (c & 1) != 0 ? 0xEDB88320u ^ (c >> 1) : c >> 1;
            table[n] = c;
        }
        return table;
    }

    private byte[] GenerateBarcodePdf(List<BarcodeLabel> labels)
    {
        QuestPDF.Settings.License = LicenseType.Community;

        var document = Document.Create(container =>
        {
            container.Page(page =>
            {
                page.Size(200, 100);
                page.Margin(0);

                page.Content().Element(content =>
                {
                    content.Column(column =>
                    {
                        foreach (var label in labels)
                        {
                            column.Item().Element(labelContainer =>
                            {
                                labelContainer.Padding(5).Row(row =>
                                {
                                    row.RelativeItem().Column(col =>
                                    {
                                        col.Item().Text(label.ProductName).FontSize(8).Bold();
                                        col.Item().Text($"SKU: {label.Sku}").FontSize(6);
                                        col.Item().Text($"${label.Price:F2}").FontSize(8).Bold();
                                    });
                                    row.ConstantItem(80).Column(barcode =>
                                    {
                                        barcode.Item().Width(70).Image(new MemoryStream(GenerateBarcodeImageForPdf(label.Barcode, label.BarcodeType)));
                                        barcode.Item().Text(label.Barcode).FontSize(6).AlignCenter();
                                    });
                                });
                            });
                        }
                    });
                });
            });
        });

        return document.GeneratePdf();
    }

    private byte[] GenerateBarcodeImageForPdf(string barcode, string barcodeType)
    {
        var type = ParseBarcodeType(barcodeType);
        return GenerateBarcodeImage(barcode, type);
    }

    private class BarcodeLabel
    {
        public string ProductName { get; set; } = string.Empty;
        public string Sku { get; set; } = string.Empty;
        public string Barcode { get; set; } = string.Empty;
        public string BarcodeType { get; set; } = string.Empty;
        public decimal Price { get; set; }
        public string? ThumbnailUrl { get; set; }
    }
}
