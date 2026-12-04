using System;
using ManagedAgentBroker.Domain.Entities;
using ManagedAgentBroker.Domain.Enums;
using Xunit;

namespace ManagedAgentBroker.Domain.Tests.Unit;

public class AgentApplicationLifecycleTests
{
    [Fact]
    public void EndToEnd_LegalReject_RetainsCodes_BypassesMdByDefault_StartsSlaOnReceipt()
    {
        var app = AgentApplication.CreateDraft("APP-2026-001", AgentType.Corporate, "005", "สาขาบางรัก", 1_000_000m, "Somchai", "usr-branch-1", "DEPT-SALES-1");
        app.SetProfile(new AgentProfile { FirstNameTh = "สมชาย", LastNameTh = "ใจดี", NationalIdOrTaxId = "1100501234567" });
        app.SubmitByBranch("usr-branch-1");
        app.AssignToHeadOfficeReview("usr-ho-1");
        app.SetSigningDocument("https://dvsins.sharepoint.com/:w:/r/c.docx?action=edit", DocumentSourceEnum.ManualSharePointUpload, "sha256hex");
        app.ForwardToExecutiveApproval("usr-ho-1");
        app.ProcessExecutiveApproval(true, "usr-md-1");
        app.ApproveCreditAndTriggerProvisioning(1_000_000m, 12.5m, "usr-prem-1");
        app.ActivateProvisionalSelling("AG-2026-005", "SRC-9005", "UE-05", "usr-prem-1");

        Assert.Equal(ApplicationStatus.ActiveTemporary, app.Status);
        Assert.Equal("เปิดขายชั่วคราว (อยู่ระหว่างตรวจสัญญา)", app.Status.ToThaiLabel());
        Assert.Null(app.LegalReceivedAt);
        Assert.Null(app.SlaDueDate);

        // Legal Rejects -> Parallel Notify + Codes Retained
        app.RecordLegalRejectParallel(new[] { "หนังสือค้ำประกันขาดลายเซ็น" }, "กรุณาส่งเอกสารเพิ่ม", "usr-legal-1");
        Assert.NotNull(app.LegalRejectNotifiedPremiumAt);
        Assert.NotNull(app.LegalRejectNotifiedHoAt);
        Assert.Equal("AG-2026-005", app.AgentCode);
        Assert.Equal("SRC-9005", app.SourceCode);

        // HO sends back to branch -> branch resubmits -> HO uses default MD bypass
        app.TriageLegalReject(true, "ส่งกลับสาขาแก้", "usr-ho-1");
        app.BranchResubmitAfterLegalReject("แนบเพิ่มแล้ว", "usr-branch-1");
        app.ResubmitPostLegalRework(escalateToMd: false, "usr-ho-1");

        Assert.True(app.BypassMdApproval);
        Assert.Equal(LegalReworkStage.PremiumConfirmPending, app.LegalReworkStage);

        // Premium confirms in 1 click -> back to Legal -> Start SLA -> Permanent
        app.ConfirmReworkAtPremium("รหัสเดิมพร้อมส่งนิติกรรม", "usr-prem-1");
        Assert.Equal(LegalReworkStage.None, app.LegalReworkStage);

        var received = new DateTimeOffset(2026, 12, 10, 10, 0, 0, TimeSpan.FromHours(7));
        app.RecordLegalPhysicalReceiptAndStartSla(received, hasCollateralWaiver: false, "usr-legal-1");
        Assert.Equal(31, app.SlaTargetDays);
        Assert.Equal(received.AddDays(31), app.SlaDueDate);

        app.VerifyAndArchiveHardCopy("BOX-2026-01", "usr-legal-1");
        Assert.Equal(ApplicationStatus.ActivePermanent, app.Status);
    }
}
