namespace ECommerce.Application.DTOs;

public class BarcodePrintHistoryDto
{
    public string Id { get; set; } = string.Empty;
    public DateTime PrintedAt { get; set; }
    public int Quantity { get; set; }
    public string? PrintedBy { get; set; }
    public string? Notes { get; set; }
}

public class GenerateBarcodeRequest
{
    public string BarcodeType { get; set; } = "Code128";
    public bool AutoGenerate { get; set; } = true;
}

public class GenerateBarcodeResponse
{
    public string Barcode { get; set; } = string.Empty;
    public string BarcodeType { get; set; } = string.Empty;
    public string BarcodeImageUrl { get; set; } = string.Empty;
}

public class BarcodeImageResponse
{
    public string Barcode { get; set; } = string.Empty;
    public string BarcodeType { get; set; } = string.Empty;
    public string BarcodeImageUrl { get; set; } = string.Empty;
}

public class PrintBarcodeRequest
{
    public int Quantity { get; set; } = 1;
    public string? Notes { get; set; }
    public bool IncludeVariants { get; set; } = false;
}

public class PrintBarcodeResponse
{
    public string PdfUrl { get; set; } = string.Empty;
    public int TotalLabels { get; set; }
}

public class ScanBarcodeRequest
{
    public string Barcode { get; set; } = string.Empty;
}

public class ScanBarcodeResponse
{
    public string ProductId { get; set; } = string.Empty;
    public string ProductName { get; set; } = string.Empty;
    public string Sku { get; set; } = string.Empty;
    public decimal Price { get; set; }
    public int Stock { get; set; }
    public string? VariantId { get; set; }
    public string? VariantName { get; set; }
    public string? ThumbnailUrl { get; set; }
}
