# Unit 2 Code Generation Summary (`unit-2-backend-api`)

## Modified Files (`03_Source/src/backend/`)
- `ManagedAgentBroker.Infrastructure.csproj` & `ManagedAgentBroker.API.csproj` — Upgraded TargetFramework to **`net10.0`** with EF Core 10, JwtBearer 10, Swashbuckle 8.1.1, IMemoryCache, System.IdentityModel.Tokens.Jwt 8.12.0.
- `ManagedAgentBroker.API/appsettings.json` & created `appsettings.Development.json` — Environment-separated secret placeholders & Explicit Allowlist CORS (`SECURITY-08, 09, 12`).
- `ManagedAgentBroker.Domain/DTOs/ApplicationIntakeDtos.cs` — Extended `AgentApplicationDto` cleanly for Role Matrix, Legal Reject Rework, Bypass MD, and `LegalReceivedAt` fields.
- `Persistence/ApplicationDbContext.cs`, `EntityConfigurations.cs`, `IdentityConfigurations.cs`, `DatabaseSeeder.cs` — Added `RoleDefinitions`, `RoleCapabilityEntries`, `BranchSharingPolicies` tables, composite indexes, and 5-role + multi-branch seed data.
- `Services/JwtTokenService.cs` & `IdentityService.cs` — Removed hardcoded secret fallback, aligned `JwtSettings`, added `department_code` & `role_key` JWT claims, implemented DEVES Master branch lookup fail-closed (`SECURITY-15`).
- `Services/DevesMasterApiClient.cs` & `IDevesMasterApiClient.cs` — Added `LookupUserBranchAsync`.
- `Services/BranchScopeEvaluator.cs` — Implemented `OwnOnly`, `SameBranchAllowed`, `DepartmentHierarchy`, `AssignedQueue`, `Global` + IDOR `CanAccessApplicationAsync`.
- `Services/HardCopyArchiveService.cs` & `IHardCopyArchiveService.cs`, `ApprovalWorkflowService.cs` & `IApprovalWorkflowService.cs`, `CoreProvisioningService.cs`, `SlaMonitoringService.cs` — Implemented Legal Reject Parallel Notification, HO Triage, Post-rework Default MD Bypass, `เบี้ย` 1-click confirm, deferred SLA anchored on `LegalReceivedAt`, and retired deprecated `"ผ่อนผัน"` / `"SLA 30 วัน"` email text.
- `DependencyInjection.cs` & `Program.cs` — Wired `IMemoryCache`, `IRoleMatrixService`, Correlation ID, Security Headers, Global Exception Handler (`ProblemDetails`), Rate Limiter (`auth-limit`), Explicit CORS, and JwtBearer Authentication.

## Created Files (`03_Source/`)
- `Persistence/Migrations/20261204_AddRoleMatrixAndLegalReworkColumns.sql`
- `Services/ApplicationDtoMapper.cs`, `IRoleMatrixService.cs`, `RoleMatrixService.cs`
- `API/Middleware/SecurityHeadersMiddleware.cs`, `CorrelationIdMiddleware.cs`
- **7 ASP.NET Core MVC Web API Controllers (`[ApiController]`, `ControllerBase`)**:
  - `Controllers/AuthController.cs` (`api/auth`)
  - `Controllers/ApplicationsController.cs` (`api/applications`)
  - `Controllers/ReviewController.cs` (`api/review`)
  - `Controllers/ProvisioningController.cs` (`api/provisioning`)
  - `Controllers/ArchiveController.cs` (`api/archive`)
  - `Controllers/SlaController.cs` (`api/sla`)
  - `Controllers/AdminPermissionsController.cs` (`api/admin/permissions`)
- **Test Projects (`net10.0`)**:
  - `tests/backend/ManagedAgentBroker.Infrastructure.Tests/` (`FsCheck` scope/matrix/SLA tests)
  - `tests/backend/ManagedAgentBroker.API.Tests/` (`WebApplicationFactory` + SQLite In-Memory auth/IDOR/header/Role Matrix tests)
