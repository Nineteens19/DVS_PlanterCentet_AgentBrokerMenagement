# Integration Test Instructions

## Purpose
Verify database persistence (`EF Core 10` SQLite/SQL Server), Role Matrix service wiring, HTTP `[ApiController]` routing, JWT claim evaluation, and response contracts across Backend layers (`Unit 1` <-> `Unit 2`).

## Test Scenarios

### Scenario 1: Infrastructure Persistence & Query Filtering (`ManagedAgentBroker.Infrastructure.Tests`)
- **Setup**: In-memory SQLite connection (`DataSource=:memory:`) initialized with `ApplicationDbContext.Database.EnsureCreated()` & `DatabaseSeeder`.
- **Coverage**: `RoleMatrixService` custom role creation/core role delete protection, `BranchScopeEvaluator` Department Hierarchy (`DEPT-SALES-1`, `DEPT-SALES-2`), `ApprovalWorkflowService` Default MD Bypass vs `MdOptionalEscalation`, and `CoreProvisioningService` Pre-SLA behavior.

### Scenario 2: Full ASP.NET Core MVC Web API Pipeline (`ManagedAgentBroker.API.Tests`)
- **Setup**: `WebApplicationFactory<Program>` backed by SQLite in-memory database.
- **Coverage**: `AuthController` (`POST /api/auth/login` returning 3-step lookup trace + scoped claims), `AdminPermissionsController` (`/api/admin/permissions`), `ArchiveController` (`/receive-start-sla`, `/legal-reject`), `ReviewController` (`/legal-rework/triage`, `/resubmit`), `ProvisioningController` (`/confirm-rework`), and security headers verification (`SecurityHeadersMiddleware`).

## Run Integration Tests
```powershell
cd 03_Source
dotnet test ManagedAgentBroker.slnx -c Release --verbosity normal
```
