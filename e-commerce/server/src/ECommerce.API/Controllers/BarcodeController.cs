using ECommerce.API.Authorization;
using ECommerce.Application.Common.Interfaces;
using ECommerce.Application.DTOs;
using ECommerce.Shared.Common;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ECommerce.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class BarcodeController : ControllerBase
{
    private readonly IBarcodeService _barcodeService;

    public BarcodeController(IBarcodeService barcodeService)
    {
        _barcodeService = barcodeService;
    }

    /// <summary>
    /// Generate a barcode for a product
    /// </summary>
    [HttpPost("products/{productId}/generate")]
    [HasPermission("Products.Manage")]
    public async Task<ActionResult<ApiResponse<GenerateBarcodeResponse>>> GenerateProductBarcode(
        string productId,
        [FromBody] GenerateBarcodeRequest request,
        CancellationToken ct)
    {
        var result = await _barcodeService.GenerateBarcodeAsync(productId, request, ct);
        return Ok(ApiResponse<GenerateBarcodeResponse>.Ok(result, "Barcode generated successfully"));
    }

    /// <summary>
    /// Generate a barcode for a product variant
    /// </summary>
    [HttpPost("products/{productId}/variants/{variantId}/generate")]
    [HasPermission("Products.Manage")]
    public async Task<ActionResult<ApiResponse<GenerateBarcodeResponse>>> GenerateVariantBarcode(
        string productId,
        string variantId,
        [FromBody] GenerateBarcodeRequest request,
        CancellationToken ct)
    {
        var result = await _barcodeService.GenerateVariantBarcodeAsync(productId, variantId, request, ct);
        return Ok(ApiResponse<GenerateBarcodeResponse>.Ok(result, "Variant barcode generated successfully"));
    }

    /// <summary>
    /// Print barcode labels for a product
    /// </summary>
    [HttpPost("products/{productId}/print")]
    [HasPermission("Products.Manage")]
    public async Task<ActionResult<ApiResponse<PrintBarcodeResponse>>> PrintBarcode(
        string productId,
        [FromBody] PrintBarcodeRequest request,
        CancellationToken ct)
    {
        var result = await _barcodeService.PrintBarcodeAsync(productId, request, ct);
        return Ok(ApiResponse<PrintBarcodeResponse>.Ok(result, "Barcode labels generated successfully"));
    }

    /// <summary>
    /// Get the barcode image for an existing product barcode
    /// </summary>
    [HttpGet("products/{productId}/image")]
    [HasPermission("Products.Manage")]
    public async Task<ActionResult<ApiResponse<BarcodeImageResponse>>> GetBarcodeImage(string productId, CancellationToken ct)
    {
        var result = await _barcodeService.GetBarcodeImageAsync(productId, ct);
        return Ok(ApiResponse<BarcodeImageResponse>.Ok(result));
    }

    /// <summary>
    /// Get the barcode image for an existing variant barcode
    /// </summary>
    [HttpGet("products/{productId}/variants/{variantId}/image")]
    [HasPermission("Products.Manage")]
    public async Task<ActionResult<ApiResponse<BarcodeImageResponse>>> GetVariantBarcodeImage(string productId, string variantId, CancellationToken ct)
    {
        var result = await _barcodeService.GetVariantBarcodeImageAsync(productId, variantId, ct);
        return Ok(ApiResponse<BarcodeImageResponse>.Ok(result));
    }

    /// <summary>
    /// Scan a barcode to find the product (for POS)
    /// </summary>
    [HttpPost("scan")]
    [Authorize] // POS users should have access
    public async Task<ActionResult<ApiResponse<ScanBarcodeResponse>>> ScanBarcode(
        [FromBody] ScanBarcodeRequest request,
        CancellationToken ct)
    {
        var result = await _barcodeService.ScanBarcodeAsync(request.Barcode, ct);
        return Ok(ApiResponse<ScanBarcodeResponse>.Ok(result, "Product found"));
    }
}
