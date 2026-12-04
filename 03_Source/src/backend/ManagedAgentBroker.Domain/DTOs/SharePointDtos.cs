using System;

namespace ManagedAgentBroker.Domain.DTOs
{
    /// <summary>
    /// Result model returned after auto-generating or replacing a contract Word document on SharePoint Online.
    /// </summary>
    public class SharePointAutoDraftResult
    {
        public Guid ApplicationId { get; set; }
        public string SharePointWebUrl { get; set; } = string.Empty;
        public string WordOnlineEditUrl { get; set; } = string.Empty;
        public string Sha256Checksum { get; set; } = string.Empty;
        public string DriveItemId { get; set; } = string.Empty;
        public string FolderPath { get; set; } = string.Empty;
        public string FileName { get; set; } = string.Empty;
        public DateTime GeneratedAt { get; set; }
    }

    /// <summary>
    /// Result model returned after validating a SharePoint document URL (3-tier validation).
    /// </summary>
    public class SharePointValidationResult
    {
        public bool IsValid { get; set; }
        public string ValidatedUrl { get; set; } = string.Empty;
        public int HttpStatusCode { get; set; }
        public bool IsAccessible { get; set; }
        public string? TenantName { get; set; }
        public string? ErrorMessage { get; set; }
        public DateTime ValidatedAt { get; set; }

        public static SharePointValidationResult Success(string url, string tenantName, int statusCode = 200) =>
            new()
            {
                IsValid = true,
                ValidatedUrl = url,
                HttpStatusCode = statusCode,
                IsAccessible = true,
                TenantName = tenantName,
                ValidatedAt = DateTime.UtcNow
            };

        public static SharePointValidationResult Failure(string url, string errorMessage, int statusCode = 400) =>
            new()
            {
                IsValid = false,
                ValidatedUrl = url,
                HttpStatusCode = statusCode,
                IsAccessible = false,
                ErrorMessage = errorMessage,
                ValidatedAt = DateTime.UtcNow
            };
    }

    /// <summary>
    /// Command for uploading and replacing an existing draft contract on SharePoint with a completed/modified version.
    /// </summary>
    public class ReplaceContractDocumentCommand
    {
        public Guid ApplicationId { get; set; }
        public string FileName { get; set; } = string.Empty;
        public byte[] FileBytes { get; set; } = Array.Empty<byte>();
        public string ContentType { get; set; } = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
        public string ReplacedByUserId { get; set; } = string.Empty;
    }

    /// <summary>
    /// Request model for validating an arbitrary user-entered SharePoint URL.
    /// </summary>
    public class ValidateSharePointLinkCommand
    {
        public string SharePointUrl { get; set; } = string.Empty;
    }

    /// <summary>
    /// Result model for SHA-256 hash computation of a document stream.
    /// </summary>
    public class ComputeSha256Result
    {
        public Guid ApplicationId { get; set; }
        public string Sha256Checksum { get; set; } = string.Empty;
        public DateTime CalculatedAt { get; set; }
    }
}

