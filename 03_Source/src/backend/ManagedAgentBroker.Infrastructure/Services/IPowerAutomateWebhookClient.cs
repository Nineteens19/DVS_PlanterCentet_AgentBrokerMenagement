using System.Threading;
using System.Threading.Tasks;
using ManagedAgentBroker.Domain.DTOs;

namespace ManagedAgentBroker.Infrastructure.Services
{
    /// <summary>
    /// Client interface for dispatching outgoing approval payloads to Power Automate webhook triggers.
    /// Resilient with Polly exponential backoff retry policies.
    /// </summary>
    public interface IPowerAutomateWebhookClient
    {
        Task<WebhookDispatchResult> DispatchApprovalPayloadAsync(
            PowerAutomateApprovalPayload payload,
            CancellationToken ct = default);
    }
}

