using System;
using System.Net;
using System.Net.Http;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using ManagedAgentBroker.Infrastructure.Configuration;

namespace ManagedAgentBroker.Infrastructure.Services
{
    /// <summary>
    /// Microsoft Graph API connector implementing OAuth Client Credentials,
    /// SharePoint file upload with replace behavior, Organization Edit sharing links, and stream downloading.
    /// Includes resilient sandbox simulator mode for isolated offline development & testing.
    /// </summary>
    public class SharePointGraphConnector : ISharePointGraphConnector
    {
        private readonly HttpClient _httpClient;
        private readonly SharePointSettings _settings;
        private readonly ILogger<SharePointGraphConnector> _logger;

        public SharePointGraphConnector(
            HttpClient httpClient,
            IOptions<SharePointSettings> settings,
            ILogger<SharePointGraphConnector> logger)
        {
            _httpClient = httpClient ?? throw new ArgumentNullException(nameof(httpClient));
            _settings = settings?.Value ?? new SharePointSettings();
            _logger = logger ?? throw new ArgumentNullException(nameof(logger));
        }

        public async Task<string> GetAccessTokenAsync(CancellationToken ct = default)
        {
            if (_settings.UseSandboxSimulator || string.IsNullOrWhiteSpace(_settings.TenantId))
            {
                _logger.LogInformation("Using simulated Graph API Access Token for sandbox environment.");
                return $"SIMULATED_GRAPH_TOKEN_{Guid.NewGuid():N}";
            }

            var tokenEndpoint = $"https://login.microsoftonline.com/{_settings.TenantId}/oauth2/v2.0/token";
            var form = new[]
            {
                new KeyValuePair<string, string>("client_id", _settings.ClientId),
                new KeyValuePair<string, string>("client_secret", _settings.ClientSecret),
                new KeyValuePair<string, string>("scope", "https://graph.microsoft.com/.default"),
                new KeyValuePair<string, string>("grant_type", "client_credentials")
            };

            using var request = new HttpRequestMessage(HttpMethod.Post, tokenEndpoint)
            {
                Content = new FormUrlEncodedContent(form)
            };

            var response = await _httpClient.SendAsync(request, ct);
            response.EnsureSuccessStatusCode();

            var json = await response.Content.ReadAsStringAsync(ct);
            using var doc = JsonDocument.Parse(json);
            return doc.RootElement.GetProperty("access_token").GetString() ?? string.Empty;
        }

        public async Task<string> UploadFileAsync(
            string folderPath,
            string fileName,
            byte[] fileBytes,
            CancellationToken ct = default)
        {
            if (string.IsNullOrWhiteSpace(fileName))
                throw new ArgumentException("FileName cannot be empty.", nameof(fileName));

            if (fileBytes == null || fileBytes.Length == 0)
                throw new ArgumentException("File content cannot be empty.", nameof(fileBytes));

            _logger.LogInformation(
                "Uploading contract to SharePoint: Folder='{Folder}', File='{File}', Size={Size} bytes",
                folderPath, fileName, fileBytes.Length);

            if (_settings.UseSandboxSimulator || string.IsNullOrWhiteSpace(_settings.SiteId))
            {
                await Task.Delay(30, ct); // Simulated network latency
                var simulatedItemId = $"SP-ITEM-{Guid.NewGuid():N}".ToUpperInvariant();
                _logger.LogInformation("Sandbox uploaded file successfully. Simulated ItemId: {ItemId}", simulatedItemId);
                return simulatedItemId;
            }

            var token = await GetAccessTokenAsync(ct);
            var sanitizedFolder = folderPath.Trim('/').Replace("\\", "/");
            var uploadUrl = $"https://graph.microsoft.com/v1.0/sites/{_settings.SiteId}/drives/{_settings.DriveId}/root:/{sanitizedFolder}/{fileName}:/content?@microsoft.graph.conflictBehavior=replace";

            using var request = new HttpRequestMessage(HttpMethod.Put, uploadUrl)
            {
                Content = new ByteArrayContent(fileBytes)
            };
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
            request.Content.Headers.ContentType = new MediaTypeHeaderValue("application/vnd.openxmlformats-officedocument.wordprocessingml.document");

            var response = await _httpClient.SendAsync(request, ct);
            response.EnsureSuccessStatusCode();

            var json = await response.Content.ReadAsStringAsync(ct);
            using var doc = JsonDocument.Parse(json);
            return doc.RootElement.GetProperty("id").GetString() ?? string.Empty;
        }

        public async Task<string> CreateEditSharingLinkAsync(
            string driveItemId,
            CancellationToken ct = default)
        {
            if (string.IsNullOrWhiteSpace(driveItemId))
                throw new ArgumentException("DriveItemId cannot be empty.", nameof(driveItemId));

            if (_settings.UseSandboxSimulator || string.IsNullOrWhiteSpace(_settings.SiteId))
            {
                var cleanId = driveItemId.Replace("SP-ITEM-", "");
                return $"https://{_settings.CorporateDomain}/:w:/r/sites/ContractManagement/Shared%20Documents/Contracts/{cleanId}/F-CM-018_Contract.docx?action=edit";
            }

            var token = await GetAccessTokenAsync(ct);
            var createLinkUrl = $"https://graph.microsoft.com/v1.0/sites/{_settings.SiteId}/drives/{_settings.DriveId}/items/{driveItemId}/createLink";

            var payload = new
            {
                type = "edit",
                scope = "organization"
            };

            using var request = new HttpRequestMessage(HttpMethod.Post, createLinkUrl)
            {
                Content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json")
            };
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);

            var response = await _httpClient.SendAsync(request, ct);
            response.EnsureSuccessStatusCode();

            var json = await response.Content.ReadAsStringAsync(ct);
            using var doc = JsonDocument.Parse(json);
            var webUrl = doc.RootElement.GetProperty("link").GetProperty("webUrl").GetString() ?? string.Empty;

            // Enforce action=edit parameter for Word Online
            if (!webUrl.Contains("action=edit", StringComparison.OrdinalIgnoreCase))
            {
                webUrl += webUrl.Contains("?") ? "&action=edit" : "?action=edit";
            }

            return webUrl;
        }

        public async Task<byte[]> DownloadFileStreamAsync(
            string documentUrl,
            CancellationToken ct = default)
        {
            if (string.IsNullOrWhiteSpace(documentUrl))
                throw new ArgumentException("Document URL cannot be empty.", nameof(documentUrl));

            if (_settings.UseSandboxSimulator)
            {
                await Task.Delay(20, ct);
                // Return deterministic byte array based on document URL for reproducible SHA-256 in tests
                var seedBytes = Encoding.UTF8.GetBytes($"DEVES_CONTRACT_CONTENT_FOR_{documentUrl}");
                return seedBytes;
            }

            var token = await GetAccessTokenAsync(ct);
            using var request = new HttpRequestMessage(HttpMethod.Get, documentUrl);
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);

            var response = await _httpClient.SendAsync(request, ct);
            response.EnsureSuccessStatusCode();

            return await response.Content.ReadAsByteArrayAsync(ct);
        }

        public async Task<int> CheckLinkReachabilityAsync(
            string url,
            CancellationToken ct = default)
        {
            if (string.IsNullOrWhiteSpace(url))
                return 400;

            if (_settings.UseSandboxSimulator)
            {
                if (url.Contains("notfound", StringComparison.OrdinalIgnoreCase))
                    return 404;

                if (!url.Contains(_settings.CorporateDomain, StringComparison.OrdinalIgnoreCase))
                    return 403;

                return 200;
            }

            try
            {
                using var cts = CancellationTokenSource.CreateLinkedTokenSource(ct);
                cts.CancelAfter(TimeSpan.FromSeconds(5));

                using var request = new HttpRequestMessage(HttpMethod.Head, url);
                var response = await _httpClient.SendAsync(request, cts.Token);
                return (int)response.StatusCode;
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "HTTP Reachability check failed for URL: {Url}", url);
                return 503;
            }
        }
    }
}

