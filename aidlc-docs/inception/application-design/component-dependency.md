# Component Dependency Matrix & Data Flows

## 1. Frontend Component Dependencies (`03_Source/src/frontend`)
- `app/*` Pages & `components/layout/*` -> depend on `AuthContext`, `permissionMatrix`, `visibilityEvaluator`, `apiClient`
- `/admin/permissions/page.tsx` -> depends on `permissionMatrix`, `AuthContext` (`canManageRoleMatrix` check)
- `apiClient.ts` -> depends on `mockDataEngine.ts` (when `DIRECT_MOCK_MODE = true` / Demo Mode) OR `.NET 10` MVC Web API (`NEXT_PUBLIC_API_URL`)
- `mockDataEngine.ts` -> depends on `types/domain.ts`, `displayLabels.ts`, `permissionMatrix.ts`, `visibilityEvaluator.ts`
- `components/__tests__/*` -> depend directly on pure modules (`permissionMatrix`, `visibilityEvaluator`, `displayLabels`, `mockDataEngine`) + `fast-check`

## 2. Backend `.NET 10` Component Dependencies (`03_Source/src/backend`)
- `ManagedAgentBroker.API` (7+2 ASP.NET Core MVC Web API Controllers) -> depends on `Infrastructure` interfaces (`IIdentityService`, `IRoleMatrixService`, `IBranchScopeEvaluator`, `IApplicationIntakeService`, `IApprovalWorkflowService`, `ICoreProvisioningService`, `IHardCopyArchiveService`, `ISlaMonitoringService`)
- `ManagedAgentBroker.Infrastructure` -> depends on `ManagedAgentBroker.Domain`
- `tests/backend/*.Tests` (xUnit + `FsCheck`) -> test `Domain` & `Infrastructure` cleanly without UI coupling

## 3. Component Interaction & Data Flow Diagram

```mermaid
flowchart LR
    UI["Next.js Pages & Role Matrix UI"] -->|"Auth + Role Context"| AUTH["AuthContext / Identity Lookup"]
    UI -->|"Filter & Capability Check"| EVAL["permissionMatrix + visibilityEvaluator"]
    UI -->|"Actions & Queries"| API["apiClient.ts"]

    API -->|"Demo Mode"| MOCK["MockDataEngine (localStorage v6)"]
    API -.->|"HTTP JSON + JWT"| MVC["NET 10 ASP.NET Core MVC Web API Controllers"]

    MOCK --> EVAL
    MVC -->|"Auth & Row Filter"| BESVC["Infrastructure Services + BranchScopeEvaluator"]
    BESVC -->|"Entities & Invariants"| BEDOM["ManagedAgentBroker.Domain"]
    BESVC -->|"EF Core 10 + AES-256-GCM"| SQL["SQL Server 2022"]
    BESVC -.->|"Graph / Webhook / Master"| EXT["LDAP AD / DEVES Master / SharePoint / Teams"]
```

### Text Alternative for Component Data Flow Diagram
1. **Next.js UI Pages** (`/` worklist, `/login`, `/admin/permissions`, `/intake/new`, `/review`, `/approval`, `/provisioning`, `/archive`, `/sla-dashboard`) read role identity from **AuthContext** and filter actions/rows through the pure **permissionMatrix + visibilityEvaluator** modules.
2. All mutations and queries route through **apiClient.ts**, which targets either **MockDataEngine** (`localStorage v6` in demo mode) or the **`.NET 10` ASP.NET Core MVC Web API Controllers** (`AuthController`, `ApplicationsController`, `ReviewController`, `ProvisioningController`, `ArchiveController`, `SlaController`, `AdminPermissionsController`).
3. **MVC Web API Controllers** enforce `[Authorize]` + server-side `IBranchScopeEvaluator` & `IRoleMatrixService`, calling **Infrastructure Services** (`IdentityService`, `ApprovalWorkflowService`, `CoreProvisioningService`, `HardCopyArchiveService`, `SlaMonitoringService`), which persist through EF Core 10 + AES-256-GCM into **SQL Server 2022** and call external adapters (`LDAP AD`, `DEVES Master`, `SharePoint`, `Teams`).
