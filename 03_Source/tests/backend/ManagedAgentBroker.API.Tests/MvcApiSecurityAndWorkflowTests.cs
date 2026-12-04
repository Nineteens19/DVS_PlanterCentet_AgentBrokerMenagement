using System;
using System.Collections.Generic;
using System.IdentityModel.Tokens.Jwt;
using System.Linq;
using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using ManagedAgentBroker.Domain.DTOs;
using ManagedAgentBroker.Domain.Entities;
using ManagedAgentBroker.Domain.Enums;
using ManagedAgentBroker.Infrastructure.Persistence;
using ManagedAgentBroker.Infrastructure.Services;
using ManagedAgentBroker.Infrastructure.Templates;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.IdentityModel.Tokens;
using Xunit;

namespace ManagedAgentBroker.API.Tests;

public class RecordingPowerAutomateWebhookClient : IPowerAutomateWebhookClient
{
    public PowerAutomateApprovalPayload? LastPayload { get; private set; }

    public Task<WebhookDispatchResult> DispatchApprovalPayloadAsync(
        PowerAutomateApprovalPayload payload,
        CancellationToken ct = default)
    {
        LastPayload = payload;
        return Task.FromResult(WebhookDispatchResult.Success(202, "{\"accepted\":true}", TimeSpan.FromMilliseconds(15)));
    }
}

public class CustomApiFactory : WebApplicationFactory<Program>, IDisposable
{
    private readonly SqliteConnection _connection = new("DataSource=:memory:");
    public RecordingPowerAutomateWebhookClient RecordingWebhook { get; } = new();

    public CustomApiFactory()
    {
        _connection.Open();
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.ConfigureAppConfiguration((_, cfg) =>
        {
            cfg.AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["JwtSettings:SigningKey"] = "TEST-ONLY-32-BYTE-SECRET-KEY-FOR-MAB-NET10!",
                ["SecuritySettings:MasterEncryptionKey"] = "MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY="
            });
        });

        builder.ConfigureServices(services =>
        {
            services.RemoveAll<IDbContextOptionsConfiguration<ApplicationDbContext>>();
            services.RemoveAll<DbContextOptions<ApplicationDbContext>>();
            services.RemoveAll<IPowerAutomateWebhookClient>();

            services.AddDbContext<ApplicationDbContext>(opt => opt.UseSqlite(_connection));
            services.AddSingleton<IPowerAutomateWebhookClient>(RecordingWebhook);
        });
    }

    protected override void Dispose(bool disposing)
    {
        base.Dispose(disposing);
        if (disposing) _connection.Dispose();
    }
}

public class MvcApiSecurityAndWorkflowTests : IClassFixture<CustomApiFactory>
{
    private readonly CustomApiFactory _factory;

    public MvcApiSecurityAndWorkflowTests(CustomApiFactory factory)
    {
        _factory = factory;
    }

    private static string MintToken(string userId, string roleKey, string branchCode, string deptCode)
    {
        var key = Encoding.UTF8.GetBytes("TEST-ONLY-32-BYTE-SECRET-KEY-FOR-MAB-NET10!");
        var tokenHandler = new JwtSecurityTokenHandler();
        var descriptor = new SecurityTokenDescriptor
        {
            Subject = new ClaimsIdentity(new[]
            {
                new Claim(ClaimTypes.NameIdentifier, userId),
                new Claim(ClaimTypes.Role, roleKey),
                new Claim("role_key", roleKey),
                new Claim("branch_code", branchCode),
                new Claim("department_code", deptCode),
                new Claim("username", userId)
            }),
            Expires = DateTime.UtcNow.AddHours(1),
            Issuer = "ManagedAgentBroker.API",
            Audience = "ManagedAgentBroker.Portal",
            SigningCredentials = new SigningCredentials(new SymmetricSecurityKey(key), SecurityAlgorithms.HmacSha256Signature)
        };
        return tokenHandler.WriteToken(tokenHandler.CreateToken(descriptor));
    }

    [Fact]
    public async System.Threading.Tasks.Task UnauthenticatedRequests_FailClosedWith401_And_EmitSecurityHeaders()
    {
        var client = _factory.CreateClient();
        var res = await client.GetAsync("/api/applications");
        Assert.Equal(HttpStatusCode.Unauthorized, res.StatusCode);

        var health = await client.GetAsync("/healthz");
        Assert.Equal(HttpStatusCode.OK, health.StatusCode);
        Assert.True(health.Headers.Contains("X-Content-Type-Options"));
        Assert.True(health.Headers.Contains("X-Frame-Options"));
        Assert.True(health.Headers.Contains("Referrer-Policy"));
    }

    [Fact]
    public async System.Threading.Tasks.Task PermissionAdmin_CanCreateCustomRole_WhileCoreRoleDeletionIsBlocked()
    {
        var client = _factory.CreateClient();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", MintToken("admin-1", "PermissionAdmin", "HQ", "DEPT-IT"));

        var createRes = await client.PostAsJsonAsync("/api/admin/permissions/roles", new CreateCustomRoleRequest
        {
            RoleKey = "BRANCH_AUDITOR",
            NameTh = "ผู้ตรวจสอบประจำสาขา",
            NameEn = "Branch Auditor",
            DefaultScope = DataVisibilityScope.SameBranchAllowed,
            Capabilities = new Dictionary<SystemCapability, bool>
            {
                [SystemCapability.ViewWorklist] = true,
                [SystemCapability.ViewSameBranch] = true,
                [SystemCapability.ViewSlaDashboard] = true
            }
        });

        Assert.Equal(HttpStatusCode.Created, createRes.StatusCode);

        var deleteCore = await client.DeleteAsync("/api/admin/permissions/roles/BranchUser");
        Assert.Equal(HttpStatusCode.BadRequest, deleteCore.StatusCode);
    }

    [Fact]
    public async Task SequentialApproval_TriggerDispatchesSubjectDetailApproversUrl_And_CallbackPersistsCommentsAndStepResults()
    {
        var flowJson = PowerAutomateFlowTemplate.GetFlowDefinitionJson("cr616_sharedapprovals");
        Assert.Contains("StartAndWaitForAnApproval", flowJson);
        Assert.Contains("Loop_Sequential_Approvers", flowJson);
        Assert.Contains("stepResults", flowJson);

        Guid appId = await SeedHoReviewApplicationAsync("APP-PA-SEQ-01");

        var client = _factory.CreateClient();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", MintToken("ho-1", "HoReviewer", "HQ", "DEPT-SALES-1"));

        var triggerRes = await client.PostAsJsonAsync("/api/v1/approval/trigger", new TriggerTeamsApprovalCommand
        {
            ApplicationId = appId,
            Subject = "ขออนุมัติแต่งตั้งตัวแทนนิติบุคคล APP-PA-SEQ-01",
            Detail = "วงเงิน 750,000 บาท สาขาบางรัก ผ่าน ปปง./คปภ. แล้ว",
            SigningDocumentUrl = "https://dvsins.sharepoint.com/:w:/r/contracts/APP-PA-SEQ-01.docx?action=edit",
            Approvers = new List<ApproverStepDto>
            {
                new() { StepNumber = 1, Title = "ผู้จัดการฝ่าย", Name = "มนตรี", Email = "montree@deves.co.th" },
                new() { StepNumber = 2, Title = "MD", Name = "กิตติภพ", Email = "kittipob@deves.co.th" }
            },
            CcEmails = new List<string> { "ho.sales1@deves.co.th" }
        });

        Assert.Equal(HttpStatusCode.OK, triggerRes.StatusCode);
        var sent = _factory.RecordingWebhook.LastPayload;
        Assert.NotNull(sent);
        Assert.Equal("ขออนุมัติแต่งตั้งตัวแทนนิติบุคคล APP-PA-SEQ-01", sent!.Subject);
        Assert.Contains("750,000.00", sent.Detail);
        Assert.Equal("https://dvsins.sharepoint.com/:w:/r/contracts/APP-PA-SEQ-01.docx?action=edit", sent.DocumentUrl);
        Assert.Equal(new[] { "montree@deves.co.th", "kittipob@deves.co.th" }, sent.ApproverEmails);

        // Simulate Step 1 Callback (Intermediate Approved + Comment)
        client.DefaultRequestHeaders.Remove("X-Approval-Token");
        client.DefaultRequestHeaders.Add("X-Approval-Token", sent.SecretToken);
        var step1Callback = await client.PostAsJsonAsync("/api/v1/approval/callback", new
        {
            applicationId = appId,
            decision = "Approved",
            outcome = "Approve",
            stageNumber = 1,
            approverEmail = "montree@deves.co.th",
            approverName = "มนตรี",
            comment = "เอกสารครบถ้วน ผ่านการตรวจสอบขั้นที่ 1",
            flowRunId = "RUN-PA-001",
            approvalId = "APR-STEP-1",
            isFinalStep = false
        });
        Assert.Equal(HttpStatusCode.OK, step1Callback.StatusCode);
        var step1Body = await step1Callback.Content.ReadFromJsonAsync<ProcessCallbackResponse>();
        Assert.Equal("Stage1Approved", step1Body?.Status);

        // Simulate Step 2 Final Rejection with comment & full stepResults
        var step2Reject = await client.PostAsJsonAsync("/api/v1/approval/callback", new
        {
            applicationId = appId,
            outcome = "Reject",
            stageNumber = 2,
            approverEmail = "kittipob@deves.co.th",
            approverName = "กิตติภพ",
            comment = "วงเงินเกินเกณฑ์ กรุณาแนบหลักทรัพย์ค้ำประกันเพิ่ม",
            flowRunId = "RUN-PA-001",
            approvalId = "APR-STEP-2",
            isFinalStep = true,
            stepResults = new[]
            {
                new { stepNumber = 1, approverEmail = "montree@deves.co.th", approverName = "มนตรี", decision = "Approved", comment = "เอกสารครบถ้วน ผ่านการตรวจสอบขั้นที่ 1", approvalId = "APR-STEP-1" },
                new { stepNumber = 2, approverEmail = "kittipob@deves.co.th", approverName = "กิตติภพ", decision = "Rejected", comment = "วงเงินเกินเกณฑ์ กรุณาแนบหลักทรัพย์ค้ำประกันเพิ่ม", approvalId = "APR-STEP-2" }
            }
        });
        Assert.Equal(HttpStatusCode.OK, step2Reject.StatusCode);
        var rejectBody = await step2Reject.Content.ReadFromJsonAsync<ProcessCallbackResponse>();
        Assert.Equal("Rejected", rejectBody?.Status);
        Assert.Equal("วงเงินเกินเกณฑ์ กรุณาแนบหลักทรัพย์ค้ำประกันเพิ่ม", rejectBody?.RecordedComment);

        // Verify Audit Timeline exposes both comments in sequence
        var auditRes = await client.GetAsync($"/api/v1/approval/audit/{appId}");
        Assert.Equal(HttpStatusCode.OK, auditRes.StatusCode);
        var auditJson = await auditRes.Content.ReadAsStringAsync();
        Assert.Contains("เอกสารครบถ้วน ผ่านการตรวจสอบขั้นที่ 1", auditJson);
        Assert.Contains("วงเงินเกินเกณฑ์ กรุณาแนบหลักทรัพย์ค้ำประกันเพิ่ม", auditJson);
    }

    [Fact]
    public async Task SequentialApproval_AllApproved_TransitionsToFinalApproved_And_PersistsAllComments()
    {
        Guid appId = await SeedHoReviewApplicationAsync("APP-PA-SEQ-02");

        var client = _factory.CreateClient();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", MintToken("ho-1", "HoReviewer", "HQ", "DEPT-SALES-1"));

        var triggerRes = await client.PostAsJsonAsync("/api/v1/approval/trigger", new TriggerTeamsApprovalCommand
        {
            ApplicationId = appId,
            Subject = "ขออนุมัติแต่งตั้งตัวแทนนิติบุคคล APP-PA-SEQ-02",
            Detail = "วงเงิน 750,000 บาท ผ่านการตรวจเอกสารครบถ้วน",
            SigningDocumentUrl = "https://dvsins.sharepoint.com/:w:/r/contracts/APP-PA-SEQ-02.docx?action=edit",
            Approvers = new List<ApproverStepDto>
            {
                new() { StepNumber = 1, Title = "ผู้จัดการฝ่าย", Name = "มนตรี", Email = "montree@deves.co.th" },
                new() { StepNumber = 2, Title = "MD", Name = "กิตติภพ", Email = "kittipob@deves.co.th" }
            }
        });

        Assert.Equal(HttpStatusCode.OK, triggerRes.StatusCode);
        var sent = _factory.RecordingWebhook.LastPayload;
        Assert.NotNull(sent);

        client.DefaultRequestHeaders.Remove("X-Approval-Token");
        client.DefaultRequestHeaders.Add("X-Approval-Token", sent!.SecretToken);

        var step1Res = await client.PostAsJsonAsync("/api/v1/approval/callback", new
        {
            applicationId = appId,
            outcome = "Approve",
            stageNumber = 1,
            approverEmail = "montree@deves.co.th",
            approverName = "มนตรี",
            comment = "ความเห็นขั้นที่ 1: อนุมัติตามเสนอ",
            flowRunId = "RUN-PA-002",
            approvalId = "APR-ALL-1",
            isFinalStep = false
        });
        Assert.Equal(HttpStatusCode.OK, step1Res.StatusCode);

        var step2Res = await client.PostAsJsonAsync("/api/v1/approval/callback", new
        {
            applicationId = appId,
            outcome = "Approve",
            stageNumber = 2,
            approverEmail = "kittipob@deves.co.th",
            approverName = "กิตติภพ",
            comment = "ความเห็นขั้นที่ 2 (MD): อนุมัติขั้นสุดท้าย",
            flowRunId = "RUN-PA-002",
            approvalId = "APR-ALL-2",
            isFinalStep = true,
            stepResults = new[]
            {
                new { stepNumber = 1, approverEmail = "montree@deves.co.th", approverName = "มนตรี", decision = "Approved", comment = "ความเห็นขั้นที่ 1: อนุมัติตามเสนอ", approvalId = "APR-ALL-1" },
                new { stepNumber = 2, approverEmail = "kittipob@deves.co.th", approverName = "กิตติภพ", decision = "Approved", comment = "ความเห็นขั้นที่ 2 (MD): อนุมัติขั้นสุดท้าย", approvalId = "APR-ALL-2" }
            }
        });
        Assert.Equal(HttpStatusCode.OK, step2Res.StatusCode);
        var step2Body = await step2Res.Content.ReadFromJsonAsync<ProcessCallbackResponse>();
        Assert.Equal("FinalApproved", step2Body?.Status);
        Assert.Equal("ความเห็นขั้นที่ 2 (MD): อนุมัติขั้นสุดท้าย", step2Body?.RecordedComment);
        Assert.Equal(1, step2Body?.RecordedStepCount);

        using (var scope = _factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
            var dbApp = await db.AgentApplications.FindAsync(appId);
            Assert.NotNull(dbApp);
            Assert.Equal(ApprovalStageEnum.Approved, dbApp!.CurrentApprovalStage);
            Assert.True(dbApp.HasMdSignedBefore);
            Assert.True(
                dbApp.Status == ApplicationStatus.ActiveTemporary || dbApp.Status == ApplicationStatus.CoreAutoProvisioning,
                $"Unexpected post-approval status: {dbApp.Status}");
            var stepTxnCount = db.ApplicationApprovalTransactions.Count(t => t.ApplicationId == appId && t.FlowRunId == "RUN-PA-002");
            Assert.Equal(2, stepTxnCount);
        }

        var auditRes = await client.GetAsync($"/api/v1/approval/audit/{appId}");
        Assert.Equal(HttpStatusCode.OK, auditRes.StatusCode);
        var auditJson = await auditRes.Content.ReadAsStringAsync();
        Assert.Contains("ความเห็นขั้นที่ 1: อนุมัติตามเสนอ", auditJson);
        Assert.Contains("ความเห็นขั้นที่ 2 (MD): อนุมัติขั้นสุดท้าย", auditJson);
    }

    private async Task<Guid> SeedHoReviewApplicationAsync(string applicationNumber)
    {
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var app = AgentApplication.CreateDraft(
            applicationNumber,
            AgentType.Corporate,
            "005",
            "สาขาบางรัก",
            750_000m,
            "usr-ho-01",
            "usr-ho-01",
            "DEPT-SALES-1");
        app.SetProfile(new AgentProfile
        {
            TitleTh = "บจก.",
            FirstNameTh = "เทเวศ",
            LastNameTh = "พาร์ทเนอร์",
            NationalIdOrTaxId = "1100501234567",
            Email = "partner@deves.co.th"
        });
        app.SubmitByBranch("usr-branch-01");
        app.AssignToHeadOfficeReview("usr-ho-01");
        db.AgentApplications.Add(app);
        await db.SaveChangesAsync();
        return app.Id;
    }
}
