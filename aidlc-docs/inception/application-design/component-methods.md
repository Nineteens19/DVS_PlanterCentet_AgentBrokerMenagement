# Component Methods & Interface Contracts - Managed Agent Broker System

*(หมายเหตุ: รายละเอียด Business Rules และ Property Invariants เชิงลึกจะกำหนดต่อในขั้นตอน Functional Design)*

---

## 1. Frontend Component Method Signatures (`TypeScript`)

### 1.1 `services/permissionMatrix.ts`
```typescript
export function loadRoleMatrixConfig(): RoleMatrixState;
export function saveRoleMatrixConfig(state: RoleMatrixState, actorName: string): RoleMatrixState;
export function resetRoleMatrixConfig(): RoleMatrixState;
export function toggleRoleCapability(roleKey: string, capability: CapabilityKey, enabled: boolean, actorName: string): RoleMatrixState;
export function updateRoleVisibilityScope(roleKey: string, scope: DataVisibilityScope, actorName: string): RoleMatrixState;
export function setBranchSharingPolicy(branchCode: string, allowSameBranch: boolean, actorName: string): RoleMatrixState;
export function createCustomRole(input: CreateCustomRoleInput, actorName: string): RoleMatrixState;
export function hasCapability(roleKey: string, capability: CapabilityKey, matrix?: RoleMatrixState): boolean;
```

### 1.2 `services/visibilityEvaluator.ts`
```typescript
export function resolveEffectiveScope(user: AuthUserContext, matrix: RoleMatrixState): EffectiveScopeResolution;
export function canUserViewApplication(app: AgentApplicationListItemDto, user: AuthUserContext, matrix: RoleMatrixState): boolean;
export function filterApplicationsForUser<T extends AgentApplicationListItemDto>(apps: T[], user: AuthUserContext, matrix: RoleMatrixState): T[];
```

### 1.3 `context/AuthContext.tsx` & Simulated Identity Lookup
```typescript
export interface LdapLookupTrace {
  username: string;
  ldapMatched: boolean;
  departmentCode: string;
  departmentNameTh: string;
  roleKey: string;
  requiresDevesMasterBranchLookup: boolean;
  devesMasterBranchCode?: string;
  devesMasterBranchName?: string;
}

export function simulateIdentityLogin(usernameOrPresetId: string): { user: AuthUserContext; trace: LdapLookupTrace };
export function switchRolePersona(presetOrCustomRoleKey: string): void;
```

### 1.4 `services/mockDataEngine.ts` (New & Updated Workflow Methods)
```typescript
export function resetDemoDatasetToV6(): AgentApplicationDetailDto[];
export function legalRejectApplication(id: string, input: LegalRejectInput, actor: AuthUserContext): AgentApplicationDetailDto;
export function hoTriageLegalReject(id: string, input: HoReworkDecisionInput, actor: AuthUserContext): AgentApplicationDetailDto;
export function resubmitAfterRework(id: string, input: PostReworkSubmitInput, actor: AuthUserContext): AgentApplicationDetailDto;
export function premiumConfirmReworkToLegal(id: string, note: string, actor: AuthUserContext): AgentApplicationDetailDto;
export function recordLegalPhysicalReceipt(id: string, receivedAtIso: string, actor: AuthUserContext): AgentApplicationDetailDto;
export function getSlaDashboardBuckets(user: AuthUserContext, matrix: RoleMatrixState): SlaDashboardBucketsDto;
```

---

## 2. Backend `.NET 10` Service Interfaces (`C#`)

### 2.1 `IRoleMatrixService`
```csharp
public interface IRoleMatrixService
{
    Task<RoleMatrixSnapshotDto> GetMatrixAsync(CancellationToken ct = default);
    Task<RoleDefinitionDto> CreateCustomRoleAsync(CreateCustomRoleRequest request, string actorId, CancellationToken ct = default);
    Task<RoleDefinitionDto> UpdateRolePermissionsAsync(string roleKey, UpdateRolePermissionsRequest request, string actorId, CancellationToken ct = default);
    Task<BranchVisibilityPolicyDto> UpdateBranchSharingAsync(string branchCode, bool sameBranchAllowed, string actorId, CancellationToken ct = default);
    Task<bool> HasCapabilityAsync(string roleKey, SystemCapability capability, CancellationToken ct = default);
}
```

### 2.2 `IBranchScopeEvaluator`
```csharp
public interface IBranchScopeEvaluator
{
    Task<DataVisibilityScope> ResolveEffectiveScopeAsync(CurrentUserContext user, CancellationToken ct = default);
    IQueryable<AgentApplication> ApplyVisibilityFilter(IQueryable<AgentApplication> query, CurrentUserContext user, DataVisibilityScope effectiveScope);
    Task<bool> CanAccessApplicationAsync(AgentApplication app, CurrentUserContext user, CancellationToken ct = default);
}
```

### 2.3 `IHardCopyArchiveService` & `IApprovalWorkflowService` (Legal Reject + Rework + Start SLA)
```csharp
public interface IHardCopyArchiveService
{
    Task<AgentApplicationDto> RecordPhysicalReceiptAndStartSlaAsync(Guid applicationId, DateTimeOffset receivedAt, string actorId, CancellationToken ct = default);
    Task<AgentApplicationDto> RejectPhysicalContractAsync(Guid applicationId, LegalRejectRequest request, string actorId, CancellationToken ct = default);
    Task<AgentApplicationDto> ArchivePermanentAsync(Guid applicationId, ArchiveContractRequest request, string actorId, CancellationToken ct = default);
}

public interface IApprovalWorkflowService
{
    Task<AgentApplicationDto> TriageLegalRejectAsync(Guid applicationId, HoReworkTriageRequest request, string actorId, CancellationToken ct = default);
    Task<AgentApplicationDto> ResubmitPostReworkAsync(Guid applicationId, PostReworkResubmitRequest request, string actorId, CancellationToken ct = default);
    Task<AgentApplicationDto> ConfirmReworkAtPremiumAsync(Guid applicationId, string? note, string actorId, CancellationToken ct = default);
}
```

---

## 3. Backend `.NET 10` ASP.NET Core MVC Web API Controllers (`ControllerBase`)

| Controller (`[ApiController]`) | Base Route | Key Action Endpoints (`IActionResult` / `ActionResult<T>`) |
|---|---|---|
| `AuthController` | `api/auth` | `POST login` (LDAP + DEVES Master Lookup -> JWT), `GET me`, `POST logout` |
| `ApplicationsController` | `api/applications` | `GET /` (scoped worklist), `GET {id}` (IDOR-checked), `POST /` (draft/create), `PUT {id}`, `POST {id}/submit`, `POST {id}/attachments` |
| `ReviewController` | `api/review` | `POST {id}/return-branch`, `POST {id}/dispatch-md`, `POST {id}/legal-rework/triage`, `POST {id}/legal-rework/resubmit` |
| `ProvisioningController` | `api/provisioning` | `POST {id}/trigger` (open provisional `ActiveTemporary` w/o SLA), `POST {id}/confirm-rework` (`เบี้ย` 1-click forward to Legal) |
| `ArchiveController` | `api/archive` | `POST {id}/receive-start-sla`, `POST {id}/legal-reject` (parallel notify + retain codes), `POST {id}/verify-permanent` |
| `SlaController` | `api/sla` | `GET metrics`, `GET worklist` (Pre-SLA `legalReceivedAt == null` vs Active SLA buckets) |
| `AdminPermissionsController` | `api/admin/permissions` | `GET matrix`, `POST roles` (create Custom Role), `PUT roles/{roleKey}`, `PUT branches/{branchCode}/sharing`, `GET ldap-deves-mapping` |
