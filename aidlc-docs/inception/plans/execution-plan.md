# Execution Plan - Managed Agent Broker System (`P2026-009`)

## 1. Detailed Analysis Summary

### Transformation Scope (Brownfield Monorepo)
- **Transformation Type**: Multi-module Enhancement + Framework Upgrade (`net8.0` -> `net10.0`) + Security & Property-Based Testing Integration
- **Primary Changes**:
  - **Backend (`03_Source/src/backend`)**: Upgrade `Directory.Build.props`, `.csproj`, `Dockerfile`, and NuGet packages to `.NET 10` (`net10.0`); extend `Domain` entities/enums/DTOs (`LegalReject` parallel rework, `HasMdSignedBefore`, `BypassMdApproval`, `LegalReceivedAt`, Dynamic `RoleMatrix` & custom roles); build missing REST API controllers and EF configurations; create `tests/backend/` xUnit + `FsCheck` test projects.
  - **Frontend (`03_Source/src/frontend`)**: Upgrade simulated login & `PersonaSwitcherBar` to visual LDAP AD (Department) + DEVES Master DB (Branch) lookup across 5 Business Roles + `Permission Admin`; build Role Matrix Admin page (`/admin/permissions`) supporting granular permission toggles + Create Custom Role; enforce row-level visibility across worklists; implement `นิติกรรม Reject` parallel notification, retained provisional Agent/Source code, HO self-edit vs return-to-branch, Default MD bypass (`เสนอลงนาม MD เพิ่มเติม`), `เบี้ย` 1-click forward, standardized `"เปิดขายชั่วคราว (อยู่ระหว่างตรวจสัญญา)"` wording, pre-SLA group on `/sla-dashboard`, Storage `v6` + seed data, and `fast-check` PBT + Playwright tests.

### Change Impact Assessment
- **User-facing changes**: **Yes** — `/login`, `PersonaSwitcherBar`, `Sidebar`, `/` Worklist, new `/admin/permissions`, `/review`, `/approval`, `/provisioning`, `/archive`, `/sla-dashboard`.
- **Structural changes**: **Yes** — Dynamic Role Matrix engine, LDAP/DEVES identity abstraction, missing REST Controllers in `ManagedAgentBroker.API`, `.NET 10` upgrade, and backend test projects.
- **Data model changes**: **Yes** — `AgentApplication` fields (`hasMdSignedBefore`, `bypassMdApproval`, `legalReceivedAt`, `legalRejectReworkState`, `parallelNotificationStatus`), `RoleDefinition` / `RolePermissionMatrix` entities, SQL migration script, and `localStorage v6`.
- **API changes**: **Yes** — Add `/api/auth/*`, `/api/applications/*`, `/api/review/*`, `/api/provisioning/*`, `/api/archive/*`, `/api/sla/*`, `/api/admin/permissions/*` aligning Backend & `apiClient.ts`.
- **NFR impact**: **Yes** — Blocking **Security Baseline (`SECURITY-01..15`)** + **Full Property-Based Testing (`PBT-01..10`)** + `.NET 10` SDK toolchain setup.

### Component Relationships
- **Frontend Shared Models (`types/domain.ts`) & `displayLabels.ts`** -> depended on by `MockDataEngine`, `AuthContext`, pages, components, and `fast-check` PBT suites.
- **Backend `ManagedAgentBroker.Domain`** (Core Entities, Enums, DTOs, Role Matrix, Invariants) -> depended on by `ManagedAgentBroker.Infrastructure`, `ManagedAgentBroker.API`, and `tests/backend/`.
- **Backend `ManagedAgentBroker.Infrastructure`** (EF Core 10, Security/Crypto, Scope Evaluators, Archive/SLA/Approval Services) -> depended on by `ManagedAgentBroker.API`.
- **Deployment / Container Layer (`Dockerfile`, `docker-compose.yml`, CI/CD)** -> wraps both `frontend` and `.NET 10` `backend`.

### Risk Assessment
- **Risk Level**: **High** (cross-stack `.NET 10` upgrade + missing local `.NET 10 SDK` + multi-role RBAC + reversible workflow transitions + blocking Security & PBT gates)
- **Rollback Complexity**: **Moderate** (Frontend `MockDataEngine` + `localStorage v6` isolated; SQL Server migration & Docker image tags pinned per `v`-tags)
- **Testing Complexity**: **Complex** (Requires Unit tests + `fast-check` TS PBT + `FsCheck` .NET 10 PBT + UI E2E verification)

---

## 2. Workflow Visualization

```mermaid
flowchart TD
    Start(["User Request: P2026-009 Full Flows + .NET 10"])

    subgraph INCEPTION["🔵 INCEPTION PHASE"]
        WD["Workspace Detection<br/><b>COMPLETED</b>"]
        RE["Reverse Engineering<br/><b>COMPLETED</b>"]
        RA["Requirements Analysis<br/><b>COMPLETED</b>"]
        US["User Stories<br/><b>COMPLETED</b>"]
        WP["Workflow Planning<br/><b>COMPLETED</b>"]
        AD["Application Design<br/><b>EXECUTE</b>"]
        UG["Units Generation<br/><b>EXECUTE</b>"]
    end

    subgraph CONSTRUCTION["🟢 CONSTRUCTION PHASE"]
        FD["Functional Design + PBT-01<br/><b>EXECUTE</b>"]
        NFRA["NFR Requirements + Security/PBT-09<br/><b>EXECUTE</b>"]
        NFRD["NFR Design<br/><b>EXECUTE</b>"]
        ID["Infrastructure Design (.NET 10/Docker/CI)<br/><b>EXECUTE</b>"]
        CG["Code Generation + PBT/Unit Tests<br/><b>EXECUTE</b>"]
        BT["Build and Test (Node + .NET 10 + Playwright)<br/><b>EXECUTE</b>"]
    end

    subgraph OPERATIONS["🟡 OPERATIONS PHASE"]
        OPS["Operations<br/><b>PLACEHOLDER</b>"]
    end

    Start --> WD --> RE --> RA --> US --> WP --> AD --> UG --> FD --> NFRA --> NFRD --> ID --> CG --> BT --> OPS --> End(["Complete"])

    style Start fill:#CE93D8,stroke:#6A1B9A,stroke-width:3px,color:#000
    style End fill:#CE93D8,stroke:#6A1B9A,stroke-width:3px,color:#000
    style WD fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style RE fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style RA fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style US fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style WP fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style CG fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style BT fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style AD fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray: 5 5,color:#000
    style UG fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray: 5 5,color:#000
    style FD fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray: 5 5,color:#000
    style NFRA fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray: 5 5,color:#000
    style NFRD fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray: 5 5,color:#000
    style ID fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray: 5 5,color:#000
    style OPS fill:#BDBDBD,stroke:#424242,stroke-width:2px,stroke-dasharray: 5 5,color:#000

    linkStyle default stroke:#333,stroke-width:2px
```

### Text Alternative for Workflow Visualization
1. **Inception (Completed)**: `Workspace Detection` -> `Reverse Engineering` -> `Requirements Analysis` -> `User Stories` -> `Workflow Planning`.
2. **Inception (To Execute)**: `Application Design` -> `Units Generation`.
3. **Construction (To Execute)**: `Functional Design` (including `PBT-01` property analysis) -> `NFR Requirements` (`SECURITY-01..15` & `PBT-09` framework selection) -> `NFR Design` -> `Infrastructure Design` (`.NET 10` containers, SQL migrations, CI/CD proposal) -> `Code Generation` -> `Build and Test`.
4. **Operations**: Placeholder.

---

## 3. Phases & Conditional Execution Plan

### 🔵 INCEPTION PHASE
- [x] Workspace Detection (`COMPLETED`)
- [x] Reverse Engineering (`COMPLETED`)
- [x] Requirements Analysis (`COMPLETED`)
- [x] User Stories (`COMPLETED`)
- [x] Workflow Planning (`COMPLETED`)
- [ ] **Application Design** - **EXECUTE**
  - **Rationale**: ต้องออกแบบโครงสร้างโมดูลใหม่ (`/admin/permissions` Role Matrix Admin, LDAP AD + DEVES Master Identity Pipeline, Legal Reject Parallel Rework State Engine, และ Missing Backend Controllers) ให้ชัดเจนก่อนแบ่ง Unit
- [ ] **Units Generation** - **EXECUTE**
  - **Rationale**: งานครอบคลุมทั้ง `.NET 10` Backend, Data Models/Migrations, Next.js UI Mockup, และ Property-Based Test Suites จึงต้องแบ่ง Unit ที่มีขอบเขตและการประสานงานชัดเจน

### 🟢 CONSTRUCTION PHASE
- [ ] **Functional Design** - **EXECUTE**
  - **Rationale**: **จำเป็นตามกฎ `PBT-01` (Blocking)** เพื่อระบุ Testable Properties ของ Workflow Engine, Role Matrix/Visibility Filter, และ SLA Calculator รวมถึงออกแบบ Business Rules ของ `นิติกรรม Reject` และ `Default MD Bypass` อย่างละเอียด
- [ ] **NFR Requirements** - **EXECUTE**
  - **Rationale**: **จำเป็นตามกฎ `PBT-09` (Blocking)** เพื่อกำหนด Framework (`fast-check` + `FsCheck`), **Security Baseline (`SECURITY-01..15`)** controls และเป้าหมายประสิทธิภาพของ `.NET 10` + Next.js
- [ ] **NFR Design** - **EXECUTE**
  - **Rationale**: ต้องออกแบบกลไก Security (`Content-Security-Policy` headers, server-side RBAC/IDOR middleware, DTO input validation, PII log redaction) และ Observability ให้พร้อมเขียนโค้ดจริง
- [ ] **Infrastructure Design** - **EXECUTE**
  - **Rationale**: ต้องวางโครงสร้างอัปเกรด `Dockerfile` -> `net10.0`, SQL Server migration สำหรับ Role Matrix + Legal Reject + `legalReceivedAt`, และ CI/CD Pipeline แบบ On-premise + Docker ตามที่ผู้ใช้เลือก
- [ ] **Code Generation** - **EXECUTE (ALWAYS)**
  - **Rationale**: พัฒนาและปรับปรุงโค้ดครบทุก Unit ทั้ง Backend `.NET 10`, Frontend Next.js Mockup, และ Test Suites (`Unit` + `PBT` + `E2E`)
- [ ] **Build and Test** - **EXECUTE (ALWAYS)**
  - **Rationale**: ติดตั้ง/เตรียม `.NET 10 SDK`, รัน Build/Test ทั้ง `dotnet test` (รวม `FsCheck`), `node --test` (รวม `fast-check`), `npm run build` และทดสอบ Mockup Flow จริงบนเบราว์เซอร์ด้วย Playwright

### 🟡 OPERATIONS PHASE
- [ ] Operations - `PLACEHOLDER`

---

## 4. Recommended Module / Package Update Sequence (Brownfield Multi-Module Strategy)
1. **Unit 1: Backend Core Domain & `.NET 10` Foundation** (`Directory.Build.props`, `.csproj` -> `net10.0`, Domain Entities/Enums/DTOs/Events สำหรับ Role Matrix, Legal Reject, `legalReceivedAt`)
2. **Unit 2: Backend Infrastructure, Security & REST Controllers** (EF Core 10 Configurations, Migrations, `BranchScopeEvaluator`, `IdentityService`, `HardCopyArchiveService`, `ApprovalWorkflowService`, REST API Controllers + HTTP Security Headers/Auth)
3. **Unit 3: Frontend Contracts, Auth Pipeline & Master Role Matrix** (`types/domain.ts`, `displayLabels.ts`, `AuthContext.tsx`, `/login`, `PersonaSwitcherBar`, `Sidebar`, `/admin/permissions` + `LocalStorage v6` Seed)
4. **Unit 4: Frontend Workflow UI Alignment & Rework/SLA Consoles** (`mockDataEngine.ts`, `apiClient.ts`, `/review`, `/approval`, `/provisioning`, `/archive`, `/sla-dashboard`, `StatusBadge`, `SlaCountdownBadge`, `TrackingViews`, `ApplicationDetailModal`)
5. **Unit 5: Verification Suites, Containers & CI/CD** (`fast-check` TypeScript PBT + Unit tests, `FsCheck` xUnit `.NET 10` PBT + Unit tests, `Dockerfile` / `docker-compose.yml` -> `net10.0`, CI workflow & Playwright E2E)

## 5. Success Criteria
- **Primary Goal**: Frontend Mockup และ `.NET 10` Backend สอดคล้องกับ `P2026-009_AgentBrokerManagement_Flows.md` 100% พร้อมหน้า `/admin/permissions` Role Matrix เต็มรูปแบบ
- **Quality Gates**:
  - Compliance 100% กับ **Security Baseline (`SECURITY-01..15`)** และ **Property-Based Testing (`PBT-01..10`)**
  - ไม่มีข้อความเดิม `"รอสัญญา 30 วัน"` / `"ผ่อนผันส่งสัญญา"` คงค้างในระบบ
  - Next.js build (`npm run build`), Frontend Unit/PBT, Backend `.NET 10` build/test (`FsCheck`), และ Browser E2E Verification ผ่านครบถ้วน
