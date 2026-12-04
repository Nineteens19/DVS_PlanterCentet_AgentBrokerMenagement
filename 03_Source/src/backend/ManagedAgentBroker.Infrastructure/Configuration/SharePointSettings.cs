namespace ManagedAgentBroker.Infrastructure.Configuration
{
    /// <summary>
    /// Configuration options for SharePoint Online and Microsoft Graph API integration.
    /// </summary>
    public class SharePointSettings
    {
        public const string SectionName = "SharePoint";

        public string TenantId { get; set; } = string.Empty;
        public string ClientId { get; set; } = string.Empty;
        public string ClientSecret { get; set; } = string.Empty;
        public string SiteId { get; set; } = "dvsins.sharepoint.com,sites,ContractManagement";
        public string DriveId { get; set; } = "b!sample-drive-id";
        public string CorporateDomain { get; set; } = "dvsins.sharepoint.com";
        public string ContractsLibraryPath { get; set; } = "Contracts";
        public bool UseSandboxSimulator { get; set; } = true;
    }
}

