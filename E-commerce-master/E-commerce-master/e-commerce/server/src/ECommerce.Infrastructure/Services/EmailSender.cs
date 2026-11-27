using System.Net;
using System.Net.Mail;
using ECommerce.Application.Common.Interfaces;
using ECommerce.Application.Common.Options;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace ECommerce.Infrastructure.Services;

public class EmailSender : IEmailSender
{
    private readonly EmailOptions _options;
    private readonly ILogger<EmailSender> _logger;

    public EmailSender(IOptions<EmailOptions> options, ILogger<EmailSender> logger)
    {
        _options = options.Value;
        _logger = logger;
    }

    public async Task SendAsync(string to, string subject, string htmlBody, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(_options.SmtpHost))
        {
            _logger.LogWarning("[Email disabled: Email:SmtpHost is not configured] To: {To} | Subject: {Subject}\n{Body}", to, subject, htmlBody);
            return;
        }

        var fromAddress = string.IsNullOrWhiteSpace(_options.FromEmail) ? _options.SmtpUser : _options.FromEmail;
        if (string.IsNullOrWhiteSpace(fromAddress))
            throw new InvalidOperationException("Email sender address is not configured. Set Email:FromEmail or Email:SmtpUser.");

        using var message = new MailMessage
        {
            From = new MailAddress(fromAddress, string.IsNullOrWhiteSpace(_options.FromName) ? "Safwan Shop" : _options.FromName),
            Subject = subject,
            Body = htmlBody,
            IsBodyHtml = true
        };
        message.To.Add(to);

        using var client = new SmtpClient(_options.SmtpHost, _options.SmtpPort)
        {
            EnableSsl = _options.EnableSsl,
            DeliveryMethod = SmtpDeliveryMethod.Network,
            Timeout = 20_000
        };
        if (!string.IsNullOrWhiteSpace(_options.SmtpUser))
            client.Credentials = new NetworkCredential(_options.SmtpUser, _options.SmtpPassword);

        await client.SendMailAsync(message, ct);
        _logger.LogInformation("Email sent to {To} with subject {Subject}", to, subject);
    }
}
