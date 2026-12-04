using System;
using System.Collections.Generic;
using FsCheck;
using FsCheck.Xunit;
using ManagedAgentBroker.Domain.Common;
using ManagedAgentBroker.Domain.Entities;
using ManagedAgentBroker.Domain.Enums;
using ManagedAgentBroker.Domain.Exceptions;
using ManagedAgentBroker.Domain.Tests.Generators;
using Xunit;

namespace ManagedAgentBroker.Domain.Tests.Properties;

public class DomainPropertyTests
{
    private static AgentApplication CreateProvisionedApp(string agentCode, string sourceCode)
    {
        var app = AgentApplication.CreateDraft("APP-2026-999", AgentType.Individual, "005", "สาขาบางรัก", 500_000m, "User A", "usr-a", "DEPT-SALES-1");
        app.SetProfile(new AgentProfile { FirstNameTh = "สมชาย", LastNameTh = "ใจดี", NationalIdOrTaxId = "1100501234567" });
        app.SubmitByBranch("usr-a");
        app.AssignToHeadOfficeReview("ho-1");
        app.SetSigningDocument("https://dvsins.sharepoint.com/:w:/r/test.docx?action=edit", DocumentSourceEnum.ManualSharePointUpload, null);
        app.ForwardToExecutiveApproval("ho-1");
        app.ProcessExecutiveApproval(true, "md-1");
        app.ApproveCreditAndTriggerProvisioning(500_000m, 15m, "prem-1");
        app.ActivateProvisionalSelling(agentCode, sourceCode, "UE-01", "prem-1");
        return app;
    }

    [Property(MaxTest = 50)]
    public bool PropWf01_And_PropWf02_LegalRejectRetainsCodesAndNotifiesParallel(PositiveInt roundsRaw, bool escalateToMd)
    {
        var rounds = (roundsRaw.Get % 4) + 1;
        var (agentCode, sourceCode) = ("AG-771122", "SRC-8833");
        var app = CreateProvisionedApp(agentCode, sourceCode);

        var prevRoundCount = 0;
        for (var i = 0; i < rounds; i++)
        {
            app.RecordLegalRejectParallel(new[] { "Missing wet-ink signature" }, $"Reject round {i + 1}", "legal-1");
            if (app.LegalRejectNotifiedPremiumAt is null || app.LegalRejectNotifiedHoAt is null) return false;
            if (app.ReworkRoundCount != prevRoundCount + 1) return false;
            prevRoundCount = app.ReworkRoundCount;

            // Code & ActiveTemporary preservation invariant (BR-LR-02 / PROP-WF-01)
            if (app.Status != ApplicationStatus.ActiveTemporary) return false;
            if (app.AgentCode != agentCode || app.SourceCode != sourceCode) return false;
            if (app.LegalReceivedAt is not null || app.SlaDueDate is not null) return false;

            if (i % 2 == 1)
            {
                app.TriageLegalReject(true, "Return to branch", "ho-1");
                app.BranchResubmitAfterLegalReject("Fixed at branch", "usr-a");
            }
            else
            {
                app.TriageLegalReject(false, "HO self-edit", "ho-1");
            }

            app.ResubmitPostLegalRework(escalateToMd, "ho-1");
            if (!escalateToMd)
            {
                // PROP-WF-03: Default MD bypass when HasMdSignedBefore == true
                if (!app.BypassMdApproval || app.LegalReworkStage != LegalReworkStage.PremiumConfirmPending) return false;
            }
            else
            {
                if (app.BypassMdApproval || app.LegalReworkStage != LegalReworkStage.MdOptionalEscalation) return false;
                app.CompleteOptionalMdReApproval(true, "md-1");
            }

            app.ConfirmReworkAtPremium("Confirmed same codes", "prem-1");
            if (app.AgentCode != agentCode || app.SourceCode != sourceCode) return false;
        }

        return true;
    }

    [Property(MaxTest = 50)]
    public bool PropSla01_And_PropSla02_StartSlaStrictAnchorMath(int dayOffset, bool hasWaiver)
    {
        var boundedOffset = Math.Clamp(dayOffset, -365, 365);
        var app = CreateProvisionedApp("AG-100001", "SRC-1001");

        // PROP-SLA-01: Pre-receipt has null anchor and null due dates
        if (app.LegalReceivedAt is not null || app.SlaDueDate is not null) return false;

        var receivedAt = new DateTimeOffset(2026, 12, 1, 9, 0, 0, TimeSpan.FromHours(7)).AddDays(boundedOffset);
        app.RecordLegalPhysicalReceiptAndStartSla(receivedAt, hasWaiver, "legal-1");

        var expectedDays = hasWaiver ? 91 : 31;
        return app.LegalReceivedAt == receivedAt
            && app.SlaTargetDays == expectedDays
            && app.SlaDueDate == receivedAt.AddDays(expectedDays);
    }

    [Property(MaxTest = 50)]
    public Property PropVal01_ValidThaiNationalIdModulo11PassesAndSingleDigitMutationFails()
    {
        return Prop.ForAll(DomainArbitraries.ValidThaiCitizenId(), id =>
        {
            if (!ThaiNationalIdValidator.IsValid(id)) return false;

            // Mutate last check digit -> deterministic failure
            var chars = id.ToCharArray();
            chars[12] = chars[12] == '9' ? '0' : (char)(chars[12] + 1);
            var mutated = new string(chars);
            return !ThaiNationalIdValidator.IsValid(mutated);
        });
    }

    [Fact]
    public void PropRm01_CoreSystemRolesAreProtectedFromDeletion()
    {
        var coreRoles = new[] { "BranchUser", "HoReviewer", "Approver", "PremiumAdmin", "LegalOfficer", "PermissionAdmin" };
        foreach (var roleKey in coreRoles)
        {
            var role = new RoleDefinition { RoleKey = roleKey, IsSystemCore = true };
            var ex = Assert.Throws<DomainRuleValidationException>(() => role.EnsureDeletable(0));
            Assert.Equal("BR-RM-01", ex.RuleCode);
        }
    }
}
