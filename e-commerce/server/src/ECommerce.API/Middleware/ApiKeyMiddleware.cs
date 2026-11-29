using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using ECommerce.Application.Common.Options;
using ECommerce.Shared.Common;
using Microsoft.Extensions.Options;

namespace ECommerce.API.Middleware;

public class ApiKeyMiddleware
{
    public const string HeaderName = "X-Api-Key";
    private const string InvalidKeyMessage = "A valid API key is required to access this resource.";

    private readonly RequestDelegate _next;
    private readonly byte[] _expectedKeyHash;

    public ApiKeyMiddleware(RequestDelegate next, IOptions<ApiKeyOptions> options)
    {
        _next = next;
        _expectedKeyHash = Sha256(options.Value.Key.Trim());
    }

    public async Task InvokeAsync(HttpContext context)
    {
        var path = context.Request.Path;
        if (!path.StartsWithSegments("/api") || IsExempt(path))
        {
            await _next(context);
            return;
        }

        var providedKeys = context.Request.Headers[HeaderName].ToArray();
        var providedKey = providedKeys.Length == 1 ? providedKeys[0] : null;
        if (!string.IsNullOrWhiteSpace(providedKey))
        {
            var providedKeyHash = Sha256(providedKey);
            if (CryptographicOperations.FixedTimeEquals(providedKeyHash, _expectedKeyHash))
            {
                await _next(context);
                return;
            }
        }

        context.Response.StatusCode = StatusCodes.Status401Unauthorized;
        context.Response.ContentType = "application/json";
        await context.Response.WriteAsync(JsonSerializer.Serialize(
            ApiResponse<object>.Fail(InvalidKeyMessage),
            ExceptionHandlingMiddleware.JsonOptions));
    }

    private static bool IsExempt(PathString path) =>
        path.Equals("/api/health") || path.StartsWithSegments("/api/payments/webhook");

    private static byte[] Sha256(string value) => SHA256.HashData(Encoding.UTF8.GetBytes(value));
}
