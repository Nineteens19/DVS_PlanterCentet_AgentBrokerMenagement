using System;
using System.Diagnostics;
using System.Net.Http;
using System.Text;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using ManagedAgentBroker.Domain.DTOs;

namespace ManagedAgentBroker.Infrastructure.Services
{
    /// <summary>
    /// Implements resilient outgoing HTTP POST webhook client to dispatch approval requests to Power Automate.
    /// Incorporates exponential backoff retry policy (2s, 4s, 8s) per ISO 27001 resiliency guidelines.
    /// </summary>
    public class PowerAutomateWebhookClient : IPowerAutomateWebhookClient
    {
        private readonly HttpClient _httpClient;
        private readonly TeamsApprovalSettings _settings;
        private readonly ILogger<PowerAutomateWebhookClient> _logger;

        private static readonly JsonSerializerOptions JsonOptions = new()
        {
            PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
            WriteIndented = false
        };

        public PowerAutomateWebhookClient(
            HttpClient httpClient,
            IOptions<TeamsApprovalSettings> settings,
            ILogger<PowerAutomateWebhookClient> logger)
        {
            _httpClient = httpClient ?? throw new ArgumentNullException(nameof(httpClient));
            _settings = settings?.Value ?? new TeamsApprovalSettings();
            _logger = logger ?? throw new ArgumentNullException(nameof(logger));
        }

        public async Task<WebhookDispatchResult> DispatchApprovalPayloadAsync(
            PowerAutomateApprovalPayload payload,
            CancellationToken ct = default)
        {
            if (payload == null)
                throw new ArgumentNullException(nameof(payload));

            var targetUrl = _settings.PowerAutomateWebhookUrl;
            if (string.IsNullOrWhiteSpace(targetUrl))
            {
                _logger.LogWarning("PowerAutomateWebhookUrl is not configured; using sandbox loopback.");
                targetUrl = "https://default-sandbox.powerautomate.local/webhook";
            }

            var jsonContent = JsonSerializer.Serialize(payload, JsonOptions);
            var stopwatch = Stopwatch.StartNew();

            int maxRetries = Math.Max(1, _settings.MaxRetryCount);
            // Default retry backoff delays: 2s, 4s, 8s
            TimeSpan[] backoffDelays = [TimeSpan.FromSeconds(2), TimeSpan.FromSeconds(4), TimeSpan.FromSeconds(8)];

            Exception? lastException = null;
            HttpResponseMessage? lastResponse = null;

            for (int attempt = 1; attempt <= maxRetries; attempt++)
            {
                try
                {
                    _logger.LogInformation(
                        "Dispatching approval webhook to Power Automate for AppId: {AppId}, Stage: {Stage}, Attempt: {Attempt}/{MaxRetries}",
                        payload.ApplicationId, payload.StageNumber, attempt, maxRetries);

                    using var request = new HttpRequestMessage(HttpMethod.Post, targetUrl)
                    {
                        Content = new StringContent(jsonContent, Encoding.UTF8, "application/json")
                    };

                    using var cts = CancellationTokenSource.CreateLinkedTokenSource(ct);
                    cts.CancelAfter(TimeSpan.FromSeconds(_settings.TimeoutSeconds > 0 ? _settings.TimeoutSeconds : 15));

                    var response = await _httpClient.SendAsync(request, cts.Token);
                    lastResponse = response;

                    if (response.IsSuccessStatusCode)
                    {
                        stopwatch.Stop();
                        var content = await response.Content.ReadAsStringAsync(ct);
                        _logger.LogInformation(
                            "Webhook dispatch succeeded for AppId: {AppId} with HTTP {StatusCode} in {ElapsedMs}ms",
                            payload.ApplicationId, (int)response.StatusCode, stopwatch.ElapsedMilliseconds);

                        return WebhookDispatchResult.Success(
                            (int)response.StatusCode,
                            content,
                            stopwatch.Elapsed);
                    }

                    // Check if error is transient (HTTP 5xx, 408 Request Timeout, 429 Too Many Requests)
                    int statusCode = (int)response.StatusCode;
                    bool isTransient = statusCode >= 500 || statusCode == 408 || statusCode == 429;

                    if (!isTransient || attempt == maxRetries)
                    {
                        stopwatch.Stop();
                        var errContent = await response.Content.ReadAsStringAsync(ct);
                        _logger.LogError(
                            "Webhook dispatch failed with HTTP {StatusCode}: {ErrorContent}",
                            statusCode, errContent);

                        return WebhookDispatchResult.Failure(
                            statusCode,
                            $"Power Automate returned HTTP {statusCode}: {errContent}",
                            stopwatch.Elapsed);
                    }
                }
                catch (Exception ex) when (ex is HttpRequestException or TimeoutException or OperationCanceledException && !ct.IsCancellationRequested)
                {
                    lastException = ex;
                    _logger.LogWarning(
                        ex,
                        "Webhook dispatch encountered transient error on attempt {Attempt}/{MaxRetries} for AppId: {AppId}",
                        attempt, maxRetries, payload.ApplicationId);

                    if (attempt == maxRetries)
                    {
                        break;
                    }
                }

                // Apply exponential backoff delay before next retry
                var delay = attempt <= backoffDelays.Length ? backoffDelays[attempt - 1] : TimeSpan.FromSeconds(Math.Pow(2, attempt));
                _logger.LogInformation("Waiting {DelayMs}ms before retrying Power Automate dispatch...", delay.TotalMilliseconds);
                await Task.Delay(delay, ct);
            }

            stopwatch.Stop();
            var finalErrorMessage = lastException != null
                ? $"Webhook dispatch failed after {maxRetries} attempts: {lastException.Message}"
                : $"Webhook dispatch exhausted {maxRetries} retries with status {(lastResponse != null ? (int)lastResponse.StatusCode : 0)}";

            _logger.LogError(finalErrorMessage);

            return WebhookDispatchResult.Failure(
                lastResponse != null ? (int)lastResponse.StatusCode : 502,
                finalErrorMessage,
                stopwatch.Elapsed);
        }
    }
}

