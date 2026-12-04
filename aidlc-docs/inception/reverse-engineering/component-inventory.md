# Component Inventory - Managed Agent Broker System

## 1. Frontend Pages (`03_Source/src/frontend/app/`)
- `/` (`page.tsx`): Role-aware dashboard KPIs, filter tabs, and application tracking worklist.
- `/login` (`login/page.tsx`): Demo login screen selecting from preset personas (`AuthContext.tsx`).
- `/intake/new` (`intake/new/page.tsx`): 4-step wizard (`Step1ApplicantProfile` -> `Step2GuarantorCollateral` -> `Step3DocumentLinks` -> `Step4ReviewSubmit`) with draft save/load support.
- `/review` (`review/page.tsx`): Head Office (`BU สนญ.`) review console — Dual Document inspection, return-for-revision modal, SharePoint link verification, dynamic AD/LDAP approver chain (`Office365ApproverPicker`), and Teams Adaptive Card dispatch.
- `/approval` (`approval/page.tsx`): Executive / MD approval worklist for `PendingMdApproval` / `PendingTeamsApproval` items.
- `/provisioning` (`provisioning/page.tsx`): Premium team (`ฝ่ายบริหารจัดการเบี้ย`) queue for opening provisional/permanent Agent Code and Source Code in DEVES core.
- `/archive` (`archive/page.tsx`): Legal team (`ฝ่ายนิติกรรม`) physical contract verification, wet-ink receipt logging, and legal reject / complete archive transitions.
- `/sla-dashboard` (`sla-dashboard/page.tsx`): SLA 30+1 / 90+1 countdown dashboard (`ActiveTemporary`, `SuspendedPendingContract`, `TerminatedFailedContract`).

## 2. Frontend Reusable Components (`03_Source/src/frontend/components/`)
- **Layout**: `AppShell.tsx`, `Header.tsx`, `PersonaSwitcherBar.tsx`, `Sidebar.tsx`
- **Core UI & Modals**:
  - `ApplicationDetailModal.tsx` — Multi-tab detail view (Overview, Documents, Approval Chain, Audit Timeline, Physical Contract).
  - `DualDocumentConsole.tsx` — Side-by-side attachment viewer with PII masking toggle & SharePoint contract link.
  - `Office365ApproverPicker.tsx` — Directory typeahead search, ordered approval steps, and CC email management.
  - `PiiMaskedField.tsx` — Toggleable masking for Thai Citizen ID (`1-1004-xxxx8-92-3`) and Bank Account (`045-x-xx5123`).
  - `SlaCountdownBadge.tsx` — Color-coded SLA status badge (Green/Amber/Red).
  - `StatusBadge.tsx` — Thai status label badge mapped from `MockDataEngine` / `displayLabels`.
  - `TrackingViews.tsx` — Shared visual milestone tracker / status timeline cards.
  - `VisualInteractiveAuditTimeline.tsx` — Interactive audit log timeline.
  - `ExportAuditPdfButton.tsx`, `MagicByteDropzone.tsx`, `DataTable.tsx`, `Modal.tsx`, `BuSentToPmField.tsx`, `ReviewerCombobox.tsx`, `OpeningSummary.tsx`, `GuarantorCollateralView.tsx`, `DocumentLinksView.tsx`
- **Wizard Step Components**: `WizardStepper`, `Step1ApplicantProfile` (+ `ClientSection`, `AgentSection`, `SourceSection`, `Fields`, `masterData.ts`), `Step2GuarantorCollateral`, `Step3DocumentLinks`, `Step3DocumentUpload`, `Step4ReviewSubmit`.

## 3. Frontend Contexts & Services
- `AuthContext.tsx`: Persona state, `localStorage` persistence, role capabilities.
- `ThemeContext.tsx` & `ToastContext.tsx`: UI theme and notification toasts.
- `mockDataEngine.ts`: Seeded dataset (`MOCK_APPLICATIONS`, 10 items), workflow state mutations, SLA helpers, `STATUS_LABELS_TH`.
- `displayLabels.ts`: Constants (`HO_REVIEWERS`, `LEGAL_DEADLINE_30_DAYS = 31`, `LEGAL_DEADLINE_90_DAYS = 91`, `REJECT_CHECKLIST`), date & label formatters.
- `fileValidation.ts`, `reportColumnGuide.ts`, `xlsxExport.ts`: File magic-byte check, report guides, Excel export helpers.

## 4. Backend Services (`ManagedAgentBroker.Infrastructure/Services/`)
- Workflow & Intake: `ApplicationIntakeService`, `ApplicationNumberGenerator`, `ApprovalWorkflowService`, `ComplianceScreeningService`, `CoreProvisioningService`, `HardCopyArchiveService`, `TeamsApprovalWorkflowService`
- Access & Master Data: `IdentityService`, `JwtTokenService`, `PasswordHashService`, `BranchScopeEvaluator`, `DevesMasterApiClient`
- SLA & Notifications: `SlaMonitoringService`, `SlaMonitoringBackgroundService`, `SmtpEmailNotificationService`, `InMemoryEmailNotificationService`, `PowerAutomateWebhookClient`
- Files & Documents: `FileSignatureValidator`, `LocalDiskFileStorageService`, `SharePointDocumentService`, `SharePointGraphConnector`, `QuestPdfAuditExporter`
