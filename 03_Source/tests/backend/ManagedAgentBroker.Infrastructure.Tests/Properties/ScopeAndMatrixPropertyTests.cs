using System;
using System.Collections.Generic;
using System.Linq;
using System.Security.Claims;
using FsCheck;
using FsCheck.Xunit;
using ManagedAgentBroker.Domain.DTOs;
using ManagedAgentBroker.Domain.Entities;
using ManagedAgentBroker.Domain.Enums;
using ManagedAgentBroker.Infrastructure.Persistence;
using ManagedAgentBroker.Infrastructure.Security.Cryptography;
using ManagedAgentBroker.Infrastructure.Security.KeyVault;
using ManagedAgentBroker.Infrastructure.Services;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging.Abstractions;
using Xunit;

namespace ManagedAgentBroker.Infrastructure.Tests.Properties;

public class ScopeAndMatrixPropertyTests
{
    private static ApplicationDbContext CreateSqliteDb(out SqliteConnection conn)
    {
        conn = new SqliteConnection("DataSource=:memory:");
        conn.Open();
        var options = new DbContextOptionsBuilder<ApplicationDbContext>().UseSqlite(conn).Options;
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["SecuritySettings:MasterEncryptionKey"] = "MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY="
            })
            .Build();
        var kv = new ConfigurationKeyVaultProvider(config);
        var dpp = new Aes256GcmDataProtectionProvider(kv);
        var ctx = new ApplicationDbContext(options, dpp);
        ctx.Database.EnsureCreated();
        return ctx;
    }

    private static ClaimsPrincipal BuildPrincipal(string userId, string roleKey, string? branchCode, string? deptCode)
    {
        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, userId),
            new(ClaimTypes.Role, roleKey),
            new("role_key", roleKey),
        };
        if (!string.IsNullOrEmpty(branchCode)) claims.Add(new("branch_code", branchCode));
        if (!string.IsNullOrEmpty(deptCode)) claims.Add(new("department_code", deptCode));
        return new ClaimsPrincipal(new ClaimsIdentity(claims, "TestAuth"));
    }

    [Property(MaxTest = 40)]
    public bool PropVis01_And_02_OwnOnlyIsSubsetOfSameBranch_And_NeverLeaksOtherBranches()
    {
        var apps = new[]
        {
            AgentApplication.CreateDraft("APP-1", AgentType.Individual, "005", "บางรัก", 50000m, "User A", "user-a", "DEPT-SALES-1"),
            AgentApplication.CreateDraft("APP-2", AgentType.Individual, "005", "บางรัก", 50000m, "User B", "user-b", "DEPT-SALES-1"),
            AgentApplication.CreateDraft("APP-3", AgentType.Individual, "012", "เชียงใหม่", 50000m, "User C", "user-c", "DEPT-SALES-2")
        };

        var evaluator = new BranchScopeEvaluator();
        var userA = BuildPrincipal("user-a", "BranchUser", "005", "DEPT-SALES-1");
        var ownFiltered = evaluator.ApplyBranchFilter(apps.AsQueryable(), userA).ToList();

        // PROP-VIS-01: Default OwnOnly only shows user-a's items
        if (ownFiltered.Count != 1 || ownFiltered[0].CreatedById != "user-a") return false;

        // PROP-VIS-04: Fail-closed when branch_code is missing
        var brokenUser = BuildPrincipal("user-a", "BranchUser", null, "DEPT-SALES-1");
        return !evaluator.ApplyBranchFilter(apps.AsQueryable(), brokenUser).Any();
    }

    [Fact]
    public async System.Threading.Tasks.Task PropRm02_RoleMatrixToggleIsIdempotent_And_HoScopedToDept()
    {
        using var db = CreateSqliteDb(out var conn);
        await using var _ = conn;
        using var cache = new MemoryCache(new MemoryCacheOptions());
        var roleMatrix = new RoleMatrixService(db, cache);

        // Idempotent branch toggle (PROP-RM-02)
        await roleMatrix.UpdateBranchSharingAsync("005", true, "admin");
        var second = await roleMatrix.UpdateBranchSharingAsync("005", true, "admin");
        Assert.True(second.SameBranchAllowed);

        var evaluator = new BranchScopeEvaluator(roleMatrix);
        var apps = new[]
        {
            AgentApplication.CreateDraft("APP-1", AgentType.Individual, "005", "บางรัก", 50000m, "User A", "user-a", "DEPT-SALES-1"),
            AgentApplication.CreateDraft("APP-2", AgentType.Individual, "005", "บางรัก", 50000m, "User B", "user-b", "DEPT-SALES-1"),
            AgentApplication.CreateDraft("APP-3", AgentType.Individual, "012", "เชียงใหม่", 50000m, "User C", "user-c", "DEPT-SALES-2")
        };

        // BranchUser with SameBranchAllowed capability + branch sharing sees 005 items only
        await roleMatrix.UpdateRolePermissionsAsync("BranchUser", new UpdateRolePermissionsRequest
        {
            NameTh = "BU สาขา",
            NameEn = "Branch Sales",
            DefaultScope = DataVisibilityScope.OwnOnly,
            Capabilities = new Dictionary<SystemCapability, bool>
            {
                [SystemCapability.ViewWorklist] = true,
                [SystemCapability.ViewSameBranch] = true,
                [SystemCapability.CreateIntake] = true
            }
        }, "admin");

        var userA = BuildPrincipal("user-a", "BranchUser", "005", "DEPT-SALES-1");
        var branchFiltered = (await evaluator.ApplyBranchFilterAsync(apps.AsQueryable(), userA)).ToList();
        Assert.Equal(2, branchFiltered.Count);
        Assert.All(branchFiltered, a => Assert.Equal("005", a.BranchCode));

        // PROP-VIS-03: BU HO Dept 1 never sees Dept 2 / Branch 012
        var hoDept1 = BuildPrincipal("ho-1", "HoReviewer", "HQ", "DEPT-SALES-1");
        var hoFiltered = (await evaluator.ApplyBranchFilterAsync(apps.AsQueryable(), hoDept1)).ToList();
        Assert.Equal(2, hoFiltered.Count);
        Assert.DoesNotContain(hoFiltered, a => a.BranchCode == "012");
    }

    [Fact]
    public async System.Threading.Tasks.Task SlaMonitoringService_IgnoresItemsWithoutLegalReceivedAt()
    {
        using var db = CreateSqliteDb(out var conn);
        await using var _ = conn;

        var app = AgentApplication.CreateDraft("APP-SLA-01", AgentType.Individual, "005", "บางรัก", 50000m, "User A", "user-a", "DEPT-SALES-1");
        app.SetProfile(new AgentProfile { FirstNameTh = "สมชาย", LastNameTh = "ใจดี", NationalIdOrTaxId = "1100501234567" });
        app.SubmitByBranch("user-a");
        app.AssignToHeadOfficeReview("ho-1");
        app.SetSigningDocument("https://dvsins.sharepoint.com/:w:/r/doc.docx?action=edit", DocumentSourceEnum.ManualSharePointUpload, null);
        app.ForwardToExecutiveApproval("ho-1");
        app.ProcessExecutiveApproval(true, "md-1");
        app.ApproveCreditAndTriggerProvisioning(50000m, 15m, "prem-1");
        app.ActivateProvisionalSelling("AG-10001", "SRC-1001", null, "prem-1");

        db.AgentApplications.Add(app);
        await db.SaveChangesAsync();

        var email = new InMemoryEmailNotificationService(NullLogger<InMemoryEmailNotificationService>.Instance);
        var slaService = new SlaMonitoringService(db, email, NullLogger<SlaMonitoringService>.Instance);
        var report = await slaService.ExecuteSlaSweepAsync();

        Assert.Equal(0, report.ApplicationsScanned);
        Assert.Equal(0, report.AutoSuspensionsTriggered);
    }
}
