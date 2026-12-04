using System;
using System.Collections.Generic;
using System.IdentityModel.Tokens.Jwt;
using System.Linq;
using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text;
using ManagedAgentBroker.Domain.DTOs;
using ManagedAgentBroker.Domain.Enums;
using ManagedAgentBroker.Infrastructure.Persistence;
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

public class CustomApiFactory : WebApplicationFactory<Program>, IDisposable
{
    private readonly SqliteConnection _connection = new("DataSource=:memory:");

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

            services.AddDbContext<ApplicationDbContext>(opt => opt.UseSqlite(_connection));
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
}
