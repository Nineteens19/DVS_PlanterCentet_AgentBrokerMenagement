using System;
using System.Threading;
using System.Threading.Tasks;
using ManagedAgentBroker.Domain.DTOs;

namespace ManagedAgentBroker.Infrastructure.Services
{
    /// <summary>
    /// Service orchestrating the Microsoft Teams & Power Automate executive document signing workflow.
    /// Manages outgoing triggers, inbound real-time callbacks, security validation, and Core Provisioning cascading.
    /// </summary>
    public interface ITeamsApprovalWorkflowService
    {
        /// <summary>
        /// Initiates sequential Microsoft Teams approval workflow by dispatching payload to Power Automate.
        /// Generates a one-time dynamic request token and sets initial approval stage.
        /// </summary>
        Task<TriggerApprovalResponse> TriggerTeamsApprovalAsync(
            TriggerTeamsApprovalCommand command,
            string initiatedByUserId,
            CancellationToken ct = default);

        /// <summary>
        /// Processes real-time inbound HTTP POST callback from Power Automate (/api/v1/approval/callback).
        /// Validates callback secret token, records immutable WORM audit transaction,
        /// rotates token for Stage 2 or triggers 100% automated Core Provisioning.
        /// </summary>
        Task<ProcessCallbackResponse> ProcessApprovalCallbackAsync(
            ApprovalCallbackPayload payload,
            string callbackSecretToken,
            string clientIpAddress,
            CancellationToken ct = default);

        /// <summary>
        /// Checks whether a callback with the given ApplicationId and FlowRunId has already been processed (Idempotency).
        /// </summary>
        Task<bool> IsCallbackAlreadyProcessedAsync(
            Guid applicationId,
            string flowRunId,
            CancellationToken ct = default);
    }
}

