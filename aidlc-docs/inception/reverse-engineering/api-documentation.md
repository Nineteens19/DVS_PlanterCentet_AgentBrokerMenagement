# API & Client Service Documentation - Managed Agent Broker System

## 1. Frontend Service Layer (`03_Source/src/frontend/services/apiClient.ts`)
Currently, `apiClient.ts` sets `DIRECT_MOCK_MODE = true` (defaulting all calls to `MockDataEngine` in browser `localStorage`) rather than calling live HTTP endpoints. When HTTP mode is enabled (`NEXT_PUBLIC_API_URL`, default `http://localhost:5001/api`), `apiClient.ts` defines the following API surface:

| Client Method | Planned HTTP Route | Mock Engine Implementation |
|---|---|---|
| `login` | `POST /api/auth/login` | `MockDataEngine` / `AuthContext` persona switch |
| `getApplications` | `GET /api/applications` | `MockDataEngine.getApplications()` |
| `getApplicationById` | `GET /api/applications/:id` | `MockDataEngine.getApplicationById(id)` |
| `createApplication` / Draft | `POST /api/applications` | `MockDataEngine.createApplication(...)` |
| `submitApplication` | `POST /api/applications/:id/submit` | `MockDataEngine.submitApplication(...)` |
| `uploadAttachment` | `POST /api/applications/:id/attachments` | `MockDataEngine.uploadAttachment(...)` |
| `verifyCompliance` / Reject / Approve | `POST /api/compliance/:id/*` | `MockDataEngine` review/return transitions |
| `approveApplication` / `rejectApplication` | `POST /api/applications/:id/approve` / `reject` | `MockDataEngine` executive/Teams approval actions |
| `dispatchTeamsApproval` | `POST /api/applications/:id/teams-dispatch` | `MockDataEngine.dispatchTeamsApproval(...)` |
| `triggerProvisioning` | `POST /api/provisioning/:id/trigger` | `MockDataEngine.triggerProvisioning(...)` |
| `recordHardCopyReceipt` / `verifyHardCopy` | `POST /api/archive/:id/*` | `MockDataEngine` legal physical receipt & archive |
| `getSlaMetrics` | `GET /api/sla/metrics` | `MockDataEngine.getSlaMetrics()` |

## 2. Backend REST Endpoints (`03_Source/src/backend/ManagedAgentBroker.API`)
- `GET /healthz` (`Program.cs`): Health probe endpoint.
- `ApprovalWebhookController` (`/api/v1/approval/*`):
  - Handles Microsoft Teams / Power Automate approval card submission, webhook callback processing, and approver action recording (`TeamsApprovalWorkflowService`).
- `SharePointController` (`/api/v1/sharepoint/*`):
  - Handles SharePoint document metadata, link registration/validation, and sandbox simulator operations (`SharePointDocumentService`, `SharePointGraphConnector`).
- **Missing Backend Controllers**: Controllers for `/api/auth/*`, `/api/applications/*`, `/api/compliance/*`, `/api/provisioning/*`, `/api/archive/*`, and `/api/sla/*` are **not yet created** in `ManagedAgentBroker.API/Controllers/` (business services already live in `ManagedAgentBroker.Infrastructure/Services/`).

## 3. Target Data Contracts (`types/domain.ts`)
- `ApplicationStatus` (15 values): `Draft`, `PendingHeadOfficeReview`, `ComplianceScreening`, `ReturnedForRevision`, `PendingTeamsApproval`, `PendingMdApproval`, `Approved`, `Rejected`, `ProvisioningInProgress`, `ActiveTemporary`, `PendingLegalVerification`, `ActivePermanent`, `SuspendedPendingContract`, `TerminatedFailedContract`, `Cancelled`.
- `UserRole`: Currently includes `BranchUser`, `HoReviewer`, `Approver`, `PremiumAdmin`, `LegalOfficer` (alongside role strings in `AuthContext.tsx`).
- **Required Target Additions (`P2026-009_AgentBrokerManagement_Flows.md`)**:
  - Legal Reject rework tracking fields (parallel notification flags/timestamps for Premium and Head Office, HO rework decision: self-edit vs branch-return, default MD-bypass flag & optional MD escalation selector).
  - Role visibility config (`OwnOnly` vs `SameBranchAllowed` per branch/department, LDAP department claim + DEVES Master branch resolution).
  - `legalReceivedAt` as the true SLA anchor instead of calculating SLA at provisional provisioning time.
