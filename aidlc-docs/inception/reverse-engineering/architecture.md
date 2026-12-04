# System Architecture - Managed Agent Broker System

## High-Level Architecture Overview
The `03_Source` repository is structured as a **polyglot monorepo** combining:
1. **Frontend Portal (`03_Source/src/frontend`)**: Next.js 14 (App Router) + React 18 + TypeScript + Tailwind CSS + TanStack React Query.
   - **Current Operating Mode**: Executes purely client-side (`DIRECT_MOCK_MODE = true` in `services/apiClient.ts`) powered by an in-browser state engine (`MockDataEngine` in `services/mockDataEngine.ts`) persisted to `localStorage` (`mab_demo_applications_v5`).
   - Also contains planned HTTP endpoints in `apiClient.ts` targeting `NEXT_PUBLIC_API_URL` (`http://localhost:5001/api`).
2. **Backend API (`03_Source/src/backend`)**: .NET 8 Clean Architecture solution (`ManagedAgentBroker.slnx`) with three layers:
   - `ManagedAgentBroker.Domain`: Entities (`AgentApplication`, `ApplicationApprovalTransaction`, `ApplicationUser`, `BranchMaster`, etc.), Enums (`ApplicationStatus`), Events, DTOs, Thai National ID validator.
   - `ManagedAgentBroker.Infrastructure`: EF Core 8 (`ApplicationDbContext`), SQL Server persistence, AES-256-GCM PII encryption value converters, Audit save/immutability interceptors, QuestPDF audit exporter, SharePoint/Teams Power Automate connectors (and sandbox simulators), `BranchScopeEvaluator`, and background SLA monitoring (`SlaMonitoringBackgroundService`).
   - `ManagedAgentBroker.API`: ASP.NET Core Web API exposing `/healthz`, `ApprovalWebhookController`, and `SharePointController`. *(Note: General REST CRUD/workflow controllers corresponding to `apiClient.ts` `/api/applications/*`, `/api/auth/*`, etc. are not yet implemented in `ManagedAgentBroker.API/Controllers/`.)*

## Architecture Diagram (Mermaid)

```mermaid
flowchart TB
    User["Users / Demo Personas (Browser)"] --> NextUI["Next.js 14 Frontend (src/frontend)"]
    NextUI --> ApiClient["apiClient.ts (DIRECT_MOCK_MODE = true)"]
    ApiClient -->|"Active in Mockup Mode"| MockEngine["MockDataEngine + localStorage (mab_demo_applications_v5)"]
    ApiClient -.->|"Planned HTTP API Calls"| DotNetAPI["ManagedAgentBroker.API (.NET 8)"]
    DotNetAPI --> Infra["ManagedAgentBroker.Infrastructure (Services, EF Core, QuestPDF)"]
    Infra --> Domain["ManagedAgentBroker.Domain (Entities, Enums, Events, DTOs)"]
    Infra --> SqlDb["SQL Server 2022 (ManagedAgentBrokerDb)"]
    Infra -.->|"Sandbox / Graph Connectors"| External["MS Teams / Power Automate / SharePoint / DEVES Master"]
```

### Text Alternative for Architecture Diagram
- **Browser / User** interacts with **Next.js 14 Frontend (`03_Source/src/frontend`)**.
- **Frontend** sends all data operations through `services/apiClient.ts`.
- With `DIRECT_MOCK_MODE = true` currently active in `apiClient.ts`, requests are routed directly to **MockDataEngine** backed by browser `localStorage` (`mab_demo_applications_v5`).
- In full-stack mode (planned HTTP path), `apiClient.ts` targets **ManagedAgentBroker.API** (`.NET 8`), which delegates to **ManagedAgentBroker.Infrastructure** services and **ManagedAgentBroker.Domain** entities, persisting to **SQL Server 2022** (`ManagedAgentBrokerDb`) and integrating with Teams/Power Automate, SharePoint, and DEVES Master APIs (currently configured with sandbox simulators).

## Architectural Gap Summary (Mockup vs. Target Flow Spec)
1. **Frontend vs. Backend Separation**: Frontend mockup runs disconnected from the .NET backend (`DIRECT_MOCK_MODE = true`), and backend API controllers for intake/review/provisioning/archive/auth are absent except for `ApprovalWebhookController` and `SharePointController`.
2. **Identity & Branch Scope Divergence**: Backend has `BranchScopeEvaluator.cs` and `DevesMasterApiClient.cs`, whereas the frontend `AuthContext.tsx` / `mockDataEngine.ts` uses 6 preset personas without simulated LDAP AD + DEVES Master lookup or 5-role visibility enforcement (`OwnOnly` vs `SameBranchAllowed` vs `Department`).
3. **Workflow & Naming Divergence**: Legal Reject loop (`PendingLegalVerification` -> parallel notify `เบี้ย` & `BU สนญ.`, HO edit vs branch return, default MD bypass) and renamed status/SLA terminology (`ActiveTemporary` = `เปิดขายชั่วคราว (อยู่ระหว่างตรวจสัญญา)`, SLA counted from `legalReceivedAt`) from `P2026-009_AgentBrokerManagement_Flows.md` are not yet implemented in `03_Source`.
