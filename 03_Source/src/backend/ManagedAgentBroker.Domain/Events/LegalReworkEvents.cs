using System;
using System.Collections.Generic;
using ManagedAgentBroker.Domain.Common;

namespace ManagedAgentBroker.Domain.Events
{
    public record LegalPhysicalRejectedParallelEvent(
        Guid ApplicationId,
        string ApplicationNumber,
        string? RetainedAgentCode,
        string? RetainedSourceCode,
        IReadOnlyList<string> MissingDocuments,
        string Remarks,
        DateTimeOffset NotifiedPremiumAt,
        DateTimeOffset NotifiedHoAt,
        int ReworkRoundCount,
        DateTime OccurredOn) : IDomainEvent
    {
        public LegalPhysicalRejectedParallelEvent(
            Guid applicationId,
            string applicationNumber,
            string? retainedAgentCode,
            string? retainedSourceCode,
            IReadOnlyList<string> missingDocuments,
            string remarks,
            DateTimeOffset notifiedPremiumAt,
            DateTimeOffset notifiedHoAt,
            int reworkRoundCount)
            : this(
                applicationId,
                applicationNumber,
                retainedAgentCode,
                retainedSourceCode,
                missingDocuments,
                remarks,
                notifiedPremiumAt,
                notifiedHoAt,
                reworkRoundCount,
                DateTime.UtcNow)
        { }
    }

    public record LegalReceiptSlaStartedEvent(
        Guid ApplicationId,
        string ApplicationNumber,
        DateTimeOffset LegalReceivedAt,
        int SlaTargetDays,
        DateTimeOffset SlaDueDate,
        string LegalUserId,
        DateTime OccurredOn) : IDomainEvent
    {
        public LegalReceiptSlaStartedEvent(
            Guid applicationId,
            string applicationNumber,
            DateTimeOffset legalReceivedAt,
            int slaTargetDays,
            DateTimeOffset slaDueDate,
            string legalUserId)
            : this(
                applicationId,
                applicationNumber,
                legalReceivedAt,
                slaTargetDays,
                slaDueDate,
                legalUserId,
                DateTime.UtcNow)
        { }
    }
}
