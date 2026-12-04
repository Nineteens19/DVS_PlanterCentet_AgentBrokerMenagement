# Code Generation Plan - Unit 2: Backend `.NET 10` Infrastructure, Security & ASP.NET Core MVC Web API Controllers (`unit-2-backend-api`)

**Single Source of Truth สำหรับการเขียน/แก้ไขโค้ดใน Unit 2** (`03_Source/` — Brownfield in-place modification + ASP.NET Core **MVC Web API** `[ApiController]` / `ControllerBase`)

---

## Unit Context
- **Stories Implemented**: `US-01`, `US-03`, `US-04`, `US-05`, `US-06`, `US-07`, `US-08`, `US-09`, `US-10`, `US-11`, `US-12`, `US-13`, `US-14`, `US-15`, `US-16`, `US-18`
- **Dependencies**: Unit 1 (`ManagedAgentBroker.Domain` on `net10.0`)
- **Database & Infrastructure Owned**: EF Core 10 `ApplicationDbContext`, `RoleDefinitions`, `RoleCapabilityEntries`, `BranchSharingPolicies`, SQL Migration `20261204_AddRoleMatrixAndLegalReworkColumns.sql`, 7 ASP.NET Core MVC Web API Controllers
- **Active Extension Gates**: `Security Baseline` (`SECURITY-01..15`), `Property-Based Testing` (`FsCheck` in `Infrastructure.Tests`, `WebApplicationFactory` integration tests in `API.Tests`)

---

## Sequential Execution Checklist

- [x] **Step 1 — Upgrade Infrastructure & API Projects to `.NET 10` (`net10.0`) + Environment Secret Configuration**
  - Modify: `03_Source/src/backend/ManagedAgentBroker.Infrastructure/ManagedAgentBroker.Infrastructure.csproj` (`net10.0`, EF Core `10.*` packages)
  - Modify: `03_Source/src/backend/ManagedAgentBroker.API/ManagedAgentBroker.API.csproj` (`net10.0`, Swashbuckle / JwtBearer compatible packages)
  - Create: `03_Source/src/backend/ManagedAgentBroker.API/appsettings.Development.json` (dev-only fallback secrets per `SECURITY-09`/`SECURITY-12`)
  - Modify: `03_Source/src/backend/ManagedAgentBroker.API/appsettings.json` (placeholder keys + `Cors:AllowedOrigins` per `SECURITY-08`)

- [x] **Step 2 — Persistence Layer, EF Core 10 Configurations & SQL Server Migration (`SQL Server 2022`)**
  - Modify: `03_Source/src/backend/ManagedAgentBroker.Infrastructure/Persistence/ApplicationDbContext.cs` (add `DbSet<RoleDefinition>`, `DbSet<RoleCapabilityEntry>`, `DbSet<BranchSharingPolicy>`)
  - Modify: `03_Source/src/backend/ManagedAgentBroker.Infrastructure/Persistence/Configurations/EntityConfigurations.cs` (configure new `AgentApplication` columns + indexes on `(BranchCode, CreatedById)`, `(DepartmentCode, Status)`, `(LegalReceivedAt, Status)`)
  - Modify: `03_Source/src/backend/ManagedAgentBroker.Infrastructure/Persistence/Configurations/IdentityConfigurations.cs` (configure Role Matrix & Branch Policy tables)
  - Modify: `03_Source/src/backend/ManagedAgentBroker.Infrastructure/Persistence/Seeding/DatabaseSeeder.cs` (seed 6 core system roles + default Role Matrix + branch sharing defaults + Legal Reject / Pre-SLA sample cases)
  - Create: `03_Source/src/backend/ManagedAgentBroker.Infrastructure/Persistence/Migrations/20261204_AddRoleMatrixAndLegalReworkColumns.sql` (idempotent T-SQL migration)

- [x] **Step 3 — Business Services: Role Matrix, LDAP/DEVES Lookup, Visibility Evaluator, Legal Reject & SLA**
  - Create: `03_Source/src/backend/ManagedAgentBroker.Infrastructure/Services/IRoleMatrixService.cs` & `RoleMatrixService.cs` (with `IMemoryCache` + atomic write-through invalidation)
  - Modify: `03_Source/src/backend/ManagedAgentBroker.Infrastructure/Services/BranchScopeEvaluator.cs` (implement `OwnOnly`, `SameBranchAllowed`, `DepartmentHierarchy`, `AssignedQueue`, `Global` + fail-closed guard)
  - Modify: `03_Source/src/backend/ManagedAgentBroker.Infrastructure/Services/DevesMasterApiClient.cs` & `IDevesMasterApiClient.cs` (add `LookupUserBranchAsync` for LDAP + DEVES Master pipeline)
  - Modify: `03_Source/src/backend/ManagedAgentBroker.Infrastructure/Services/IdentityService.cs` (LDAP Dept + DEVES Branch resolution issuing JWT claims)
  - Modify: `03_Source/src/backend/ManagedAgentBroker.Infrastructure/Services/IHardCopyArchiveService.cs` & `HardCopyArchiveService.cs` (`RecordPhysicalReceiptAndStartSlaAsync`, `RejectPhysicalContractAsync`)
  - Modify: `03_Source/src/backend/ManagedAgentBroker.Infrastructure/Services/IApprovalWorkflowService.cs` & `ApprovalWorkflowService.cs` (`TriageLegalRejectAsync`, `ResubmitPostReworkAsync`, `ConfirmReworkAtPremiumAsync`)
  - Modify: `03_Source/src/backend/ManagedAgentBroker.Infrastructure/Services/SlaMonitoringService.cs` (skip items where `LegalReceivedAt == null` or `ActivePermanent`; use `SlaDueDate`)
  - Modify: `03_Source/src/backend/ManagedAgentBroker.Infrastructure/DependencyInjection.cs` (register new services, `IMemoryCache`, `HttpContextCurrentUserService`, `AddHttpContextAccessor`)

- [x] **Step 4 — ASP.NET Core `.NET 10` MVC Web API Middleware & 7 Resource Controllers**
  - Create: `03_Source/src/backend/ManagedAgentBroker.API/Middleware/SecurityHeadersMiddleware.cs` (`SECURITY-04`)
  - Create: `03_Source/src/backend/ManagedAgentBroker.API/Middleware/CorrelationIdMiddleware.cs` (`SECURITY-03`)
  - Create **7 MVC `[ApiController]` Controllers** in `03_Source/src/backend/ManagedAgentBroker.API/Controllers/`:
    - `AuthController.cs` (`api/auth`)
    - `ApplicationsController.cs` (`api/applications` with server-side `IBranchScopeEvaluator` IDOR protection)
    - `ReviewController.cs` (`api/review`)
    - `ProvisioningController.cs` (`api/provisioning`)
    - `ArchiveController.cs` (`api/archive`)
    - `SlaController.cs` (`api/sla`)
    - `AdminPermissionsController.cs` (`api/admin/permissions`)
  - Modify: `03_Source/src/backend/ManagedAgentBroker.API/Program.cs` (configure `AddControllers()`, JwtBearer Auth, Explicit Allowlist CORS, Rate Limiter on `/api/auth/login`, GlobalExceptionHandler `ProblemDetails`, SecurityHeadersMiddleware, fail-fast secret check in Non-Dev)

- [x] **Step 5 — `.NET 10` Infrastructure (`FsCheck`) & MVC API (`WebApplicationFactory`) Test Projects**
  - Create: `03_Source/tests/backend/ManagedAgentBroker.Infrastructure.Tests/ManagedAgentBroker.Infrastructure.Tests.csproj` & PBT/Unit tests (`FsCheck` covering `PROP-VIS-01..04`, `PROP-RM-02`, `SlaMonitoringService` null-anchor)
  - Create: `03_Source/tests/backend/ManagedAgentBroker.API.Tests/ManagedAgentBroker.API.Tests.csproj` & MVC integration tests (SQLite In-Memory `WebApplicationFactory`, `[Authorize]` 401/403 checks, IDOR prevention across `OwnOnly`/`SameBranchAllowed`/Departments, Custom Role creation, Legal Reject loop + Default MD bypass + `Start SLA`, Security Headers assertions)

- [x] **Step 6 — Unit 2 Documentation Summary (`aidlc-docs/construction/unit-2-backend-api/code/`)**
  - Create: `aidlc-docs/construction/unit-2-backend-api/code/unit-2-summary.md`
