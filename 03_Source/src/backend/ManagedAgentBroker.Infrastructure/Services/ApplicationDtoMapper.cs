using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.Json;
using ManagedAgentBroker.Domain.DTOs;
using ManagedAgentBroker.Domain.Entities;
using ManagedAgentBroker.Domain.Enums;

namespace ManagedAgentBroker.Infrastructure.Services;

/// <summary>
/// Shared projection helper converting AgentApplication aggregate into AgentApplicationDto
/// consistently across intake, review, archive, and MVC API controllers.
/// </summary>
public static class ApplicationDtoMapper
{
    public static AgentApplicationDto ToDto(AgentApplication app)
    {
        var missingDocs = new List<string>();
        if (!string.IsNullOrWhiteSpace(app.LegalRejectMissingDocsJson))
        {
            try
            {
                missingDocs = JsonSerializer.Deserialize<List<string>>(app.LegalRejectMissingDocsJson) ?? new List<string>();
            }
            catch (JsonException)
            {
                missingDocs = new List<string>();
            }
        }

        return new AgentApplicationDto
        {
            Id = app.Id,
            ApplicationNumber = app.ApplicationNumber,
            Status = app.Status,
            StatusDisplayNameTh = app.Status.ToThaiLabel(),
            AgentType = app.AgentType,
            BranchCode = app.BranchCode,
            BranchName = app.BranchName,
            CreatedById = app.CreatedById,
            DepartmentCode = app.DepartmentCode,
            HandlerCode = app.HandlerCode,
            RequestedCreditLimit = app.RequestedCreditLimit,
            ApprovedCreditLimit = app.ApprovedCreditLimit,
            CreditTermMotorDays = app.CreditTermMotorDays,
            CreditTermNonMotorDays = app.CreditTermNonMotorDays,
            AgentCode = app.AgentCode,
            SourceCode = app.SourceCode,
            UnitExecutiveCode = app.UnitExecutiveCode,
            CommissionPercentage = app.CommissionPercentage,
            HasMdSignedBefore = app.HasMdSignedBefore,
            BypassMdApproval = app.BypassMdApproval,
            LegalReworkStage = app.LegalReworkStage,
            ReworkRoundCount = app.ReworkRoundCount,
            LegalRejectNotifiedPremiumAt = app.LegalRejectNotifiedPremiumAt,
            LegalRejectNotifiedHoAt = app.LegalRejectNotifiedHoAt,
            LegalRejectMissingDocs = missingDocs,
            LegalRejectRemarks = app.LegalRejectRemarks,
            LegalReceivedAt = app.LegalReceivedAt,
            SlaDueDate = app.SlaDueDate,
            SlaTargetDays = app.SlaTargetDays,
            ProvisionalSellingActivatedAt = app.ProvisionalSellingActivatedAt,
            Sla30DayDeadline = app.Sla30DayDeadline,
            Sla90DayDeadline = app.Sla90DayDeadline,
            SuspendedAt = app.SuspendedAt,
            SuspensionReason = app.SuspensionReason,
            CreatedAt = app.CreatedAt,
            CreatedBy = app.CreatedBy,
            UpdatedAt = app.UpdatedAt,
            UpdatedBy = app.UpdatedBy
        };
    }
}
