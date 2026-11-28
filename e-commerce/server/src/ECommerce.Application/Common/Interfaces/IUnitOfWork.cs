using ECommerce.Domain.Entities;

namespace ECommerce.Application.Common.Interfaces;

public interface IUnitOfWork
{
    IMongoRepository<User> Users { get; }
    IMongoRepository<Role> Roles { get; }
    IMongoRepository<Permission> Permissions { get; }
    IMongoRepository<Category> Categories { get; }
    IMongoRepository<Brand> Brands { get; }
    IMongoRepository<Product> Products { get; }
    IMongoRepository<ProductReview> Reviews { get; }
    IMongoRepository<Cart> Carts { get; }
    IMongoRepository<Wishlist> Wishlists { get; }
    IMongoRepository<Order> Orders { get; }
    IMongoRepository<Payment> Payments { get; }
    IMongoRepository<Coupon> Coupons { get; }
    IMongoRepository<Banner> Banners { get; }
    IMongoRepository<Testimonial> Testimonials { get; }
    IMongoRepository<ShippingMethod> ShippingMethods { get; }
    IMongoRepository<Address> Addresses { get; }
    IMongoRepository<InventoryTransaction> InventoryTransactions { get; }
    IMongoRepository<Notification> Notifications { get; }
    IMongoRepository<ContactMessage> ContactMessages { get; }
    IMongoRepository<NewsletterSubscriber> NewsletterSubscribers { get; }
    IMongoRepository<WebsiteSettings> WebsiteSettings { get; }
    IMongoRepository<AuditLog> AuditLogs { get; }
    IMongoRepository<StaffMember> StaffMembers { get; }
    IMongoRepository<OwnerProfile> OwnerProfiles { get; }
    IMongoRepository<CapitalEntry> CapitalEntries { get; }
    IMongoRepository<ExpenseEntry> ExpenseEntries { get; }
    IMongoRepository<StockArrival> StockArrivals { get; }
    IMongoRepository<SupplierReturn> SupplierReturns { get; }
    IMongoRepository<StockPurchase> StockPurchases { get; }
    IMongoRepository<VoucherWallet> VoucherWallets { get; }
    IMongoRepository<VoucherTransaction> VoucherTransactions { get; }
    IMongoRepository<ReturnRequest> ReturnRequests { get; }
    IMongoRepository<RegistrationOtp> RegistrationOtps { get; }

    // Barcode-specific methods
    Task<Product?> GetByBarcodeAsync(string barcode, CancellationToken ct = default);
    Task<VariantBarcodeInfo?> GetVariantByBarcodeAsync(string barcode, CancellationToken ct = default);
}

public class VariantBarcodeInfo
{
    public string ProductId { get; set; } = string.Empty;
    public string ProductName { get; set; } = string.Empty;
    public string VariantId { get; set; } = string.Empty;
    public string VariantName { get; set; } = string.Empty;
    public string Sku { get; set; } = string.Empty;
    public decimal Price { get; set; }
    public int Stock { get; set; }
    public string? ThumbnailUrl { get; set; }
}
