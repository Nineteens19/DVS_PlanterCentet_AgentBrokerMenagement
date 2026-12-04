# Code Structure - Managed Agent Broker System

## Workspace Root Organization
```text
DVS_PlanterCentet_AgentBrokerMenagement/
├── 01_SRS/                                  # System Requirements Specification (F-BP-004_P2026-009.docx V1.0.2)
├── 02_Spec/                                 # Technical specifications
├── 03_Source/                               # Polyglot source repository (Next.js + .NET 8)
├── .agents/                                 # Antigravity AI-DLC skill installation
├── .aidlc-rule-details/                     # AI-DLC phase rules and templates
├── aidlc-docs/                              # AI-DLC generated lifecycle documentation
├── antigravity-aidlc-bundle/                # Installer bundle for AI-DLC
└── P2026-009_AgentBrokerManagement_Flows.md # Consolidated target flow, role/visibility, & SLA specification
```

## Build & Monorepo Entry Points (`03_Source/`)
- `03_Source/package.json` — Root npm scripts (`dev:frontend`, `dev:backend`, `build:frontend`, `build:backend`, `test:backend`, `docker:up`, `docker:down`) + `playwright ^1.63.0`.
- `03_Source/ManagedAgentBroker.slnx` — .NET solution referencing Domain, Infrastructure, API, and missing test project paths under `tests/backend/` (not present on disk).
- `03_Source/Directory.Build.props` — Shared .NET 8 build properties (`TargetFramework = net8.0`, `Nullable = enable`, `ImplicitUsings = enable`).
- `03_Source/docker-compose.yml` — Multi-service orchestration (`database`, `backend-api`, `frontend-portal`).
- `03_Source/run-local.bat`, `03_Source/run-local.sh` — Local launch scripts.

## Frontend Directory Tree (`03_Source/src/frontend/`)
```text
src/frontend/
├── Dockerfile / next.config.js / tailwind.config.ts / tsconfig.json / package.json
├── app/
│   ├── globals.css, layout.tsx, providers.tsx
│   ├── page.tsx                  # Role-adaptive Home / Dashboard & Application Worklist
│   ├── login/page.tsx            # Persona login portal
│   ├── intake/new/page.tsx       # 4-step Application Intake Wizard
│   ├── review/page.tsx           # HO Screening, Return, & Approval Dispatch Console
│   ├── approval/page.tsx         # Executive / MD Approval Console
│   ├── provisioning/page.tsx     # Premium Team Agent/Source Provisioning Queue
│   ├── archive/page.tsx          # Legal Hard-Copy Contract Verification, Receipt & Archive
│   └── sla-dashboard/page.tsx    # SLA Countdown (30+1 / 90+1 days) & Escalation Metrics
├── components/
│   ├── layout/                   # AppShell.tsx, Header.tsx, PersonaSwitcherBar.tsx, Sidebar.tsx
│   ├── ui/                       # ApplicationDetailModal, DataTable, DualDocumentConsole, Office365ApproverPicker,
│   │                             # ExportAuditPdfButton, MagicByteDropzone, PiiMaskedField, ReviewerCombobox,
│   │                             # SlaCountdownBadge, StatusBadge, TrackingViews, VisualInteractiveAuditTimeline, etc.
│   ├── wizard/                   # Step1ApplicantProfile, Step2GuarantorCollateral, Step3DocumentLinks,
│   │                             # Step3DocumentUpload, Step4ReviewSubmit, WizardStepper
│   │   └── step1/                # AgentSection, ClientSection, SourceSection, Fields, masterData.ts
│   └── __tests__/                # DualDocumentConsole.test.ts, Office365ApproverPicker.test.ts
├── context/                      # AuthContext.tsx, ThemeContext.tsx, ToastContext.tsx
└── services/                     # apiClient.ts, mockDataEngine.ts, displayLabels.ts,
                                  # fileValidation.ts, reportColumnGuide.ts, xlsxExport.ts
```

## Backend Directory Tree (`03_Source/src/backend/`)
```text
src/backend/
├── Dockerfile
├── ManagedAgentBroker.Domain/
│   ├── Common/                   # AggregateRoot, BaseEntity, IDomainEvent, ThaiNationalIdValidator
│   ├── DTOs/                     # ApplicationIntakeDtos, ComplianceAndApprovalDtos, ProvisioningDtos,
│   │                             # SharePointDtos, TeamsApprovalDtos
│   ├── Entities/                 # AgentApplication, ApplicationApprovalTransaction, DomainEntities, IdentityEntities
│   ├── Enums/                    # ApplicationStatus, ApprovalEnums, DomainEnums
│   ├── Events/                   # AgentAutoSuspendedEvent, AgentAutoTerminatedEvent, ApplicationStatusChangedEvent,
│   │                             # ApprovalEvents, ProvisionalSellingActivatedEvent
│   └── Exceptions/               # DomainExceptions
├── ManagedAgentBroker.Infrastructure/
│   ├── Configuration/            # EmailSettings, ProvisioningSettings, SharePointSettings
│   ├── Persistence/              # ApplicationDbContext, Configurations/, Converters/Aes256GcmValueConverter,
│   │                             # Interceptors/ (Audit*), Migrations/20261028_*.sql, Seeding/DatabaseSeeder
│   ├── Security/                 # Cryptography/Aes256GcmDataProtectionProvider, KeyVault/ConfigurationKeyVaultProvider
│   ├── Services/                 # ApplicationIntake, ApprovalWorkflow, BranchScopeEvaluator, ComplianceScreening,
│   │                             # CoreProvisioning, DevesMasterApiClient, FileSignatureValidator, HardCopyArchive,
│   │                             # IdentityService, JwtTokenService, PowerAutomateWebhookClient, QuestPdfAuditExporter,
│   │                             # SharePointDocumentService, SharePointGraphConnector, SlaMonitoring*, TeamsApprovalWorkflowService
│   └── Templates/                # PowerAutomateFlowTemplate, TeamsAdaptiveCardTemplates
└── ManagedAgentBroker.API/
    ├── Program.cs / appsettings.json
    └── Controllers/              # ApprovalWebhookController.cs, SharePointController.cs
```
