using System;
using ManagedAgentBroker.Domain.Common;
using ManagedAgentBroker.Domain.Enums;

namespace ManagedAgentBroker.Domain.Events
{
    /// <summary>
    /// Published whenever an executive signs/decides on an approval stage via Teams.
    /// </summary>
    public record ApprovalTransactionRecordedEvent(
        Guid TransactionId,
        Guid ApplicationId,
        int StageNumber,
        string ApproverEmail,
        string ApproverName,
        ApprovalDecisionEnum Decision,
        string TeamsMessageId,
        string FlowRunId,
        DateTimeOffset DecidedAt) : IDomainEvent
    {
        public DateTime OccurredOn => DecidedAt.UtcDateTime;
    }

    /// <summary>
    /// Published when an application transitions between sequential approval stages.
    /// </summary>
    public record ApprovalStageProgressedEvent(
        Guid ApplicationId,
        ApprovalStageEnum PreviousStage,
        ApprovalStageEnum NewStage,
        DateTimeOffset OccurredAt) : IDomainEvent
    {
        public DateTime OccurredOn => OccurredAt.UtcDateTime;
    }

    /// <summary>
    /// Published when the final executive in the chain signs off, triggering 100% Core Auto-Provisioning.
    /// </summary>
    public record FinalApprovalGrantedEvent(
        Guid ApplicationId,
        string FinalApproverEmail,
        string FinalApproverName,
        string FlowRunId,
        DateTimeOffset ApprovedAt) : IDomainEvent
    {
        public DateTime OccurredOn => ApprovedAt.UtcDateTime;
    }

    /// <summary>
    /// Published when any executive in the chain rejects the application.
    /// </summary>
    public record ApprovalRejectedEvent(
        Guid ApplicationId,
        int StageNumber,
        string RejectorEmail,
        string RejectorName,
        string DecisionNotes,
        string FlowRunId,
        DateTimeOffset RejectedAt) : IDomainEvent
    {
        public DateTime OccurredOn => RejectedAt.UtcDateTime;
    }
}
