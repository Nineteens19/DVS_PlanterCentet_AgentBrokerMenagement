using System.Threading;
using System.Threading.Tasks;

namespace ManagedAgentBroker.Infrastructure.Services
{
    /// <summary>
    /// Microsoft Graph API connector for SharePoint Online document management.
    /// Manages OAuth tokens, uploads, sharing link creation (action=edit), and binary stream downloads.
    /// </summary>
    public interface ISharePointGraphConnector
    {
        Task<string> GetAccessTokenAsync(CancellationToken ct = default);

        Task<string> UploadFileAsync(
            string folderPath,
            string fileName,
            byte[] fileBytes,
            CancellationToken ct = default);

        Task<string> CreateEditSharingLinkAsync(
            string driveItemId,
            CancellationToken ct = default);

        Task<byte[]> DownloadFileStreamAsync(
            string documentUrl,
            CancellationToken ct = default);

        Task<int> CheckLinkReachabilityAsync(
            string url,
            CancellationToken ct = default);
    }
}

