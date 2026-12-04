# Business Overview - Managed Agent Broker System (P2026-009)

## System Purpose
The **Managed Agent Broker System** (`P2026-009`, Deves Insurance — *ระบบบริหารจัดการตัวแทนและนายหน้า*) digitalizes end-to-end onboarding, compliance screening, multi-tier executive approval, provisional and permanent core-system activation (Agent/Source Code provisioning), physical contract archival, and SLA compliance monitoring for Individual Agents (*ตัวแทนบุคคลธรรมดา*), Individual Brokers (*นายหน้าบุคคลธรรมดา*), and Corporate Brokers (*นายหน้านิติบุคคล*).

## Core Business Workflows (Current As-Built Codebase vs. Target Flow Spec)

### 1. Application Intake (New Request Wizard — `/intake/new`)
- Branch or Head Office Sales Users (`BU`) create an application across a 4-step wizard:
  1. **Step 1 — Applicant & Profile**: Client profile, Agent profile (Thai/English names, OIC license details, bank details, National ID/Tax ID), and Source Code opening parameters (credit limit, Motor/Non-Motor payment terms, tax/branch configuration).
  2. **Step 2 — Guarantor & Collateral**: Personal guarantors and financial collaterals (Cash, Bank Guarantee / LG, Title Deed) required according to `F-CM-018`.
  3. **Step 3 — Document Links / Upload**: Supporting attachments (ID card, house registration, bank book, OIC license, company docs) plus SharePoint Word Online manual contract link (`action=edit`) and optional SHA-256 checksum verification.
  4. **Step 4 — Review & Submit**: Final summary review and submission into the workflow queue.

### 2. Compliance Screening & HO Review (`/review`)
- **Head Office Reviewer (`BU สนญ.`)** inspects incoming applications, verifies dual-document packages (uploaded attachments + SharePoint contract link), screens compliance/AML/OIC status, and prepares approval routing:
  - Currently in `03_Source`: configures dynamic Office 365 / LDAP approver chain (`Office365ApproverPicker`) + CC email list and dispatches Teams Adaptive Card approval (`PendingTeamsApproval` -> `PendingMdApproval` -> `Approved` / `Rejected`).
  - Target `P2026-009_AgentBrokerManagement_Flows.md` aligns 5 explicit roles (`BU สาขา`, `BU สนญ.`, `MD`, `เบี้ย`, `นิติกรรม`), LDAP AD + DEVES Master branch scope visibility, and Legal Reject rework back to Premium (`เบี้ย`) and Head Office (`BU สนญ.`) with MD-bypass default.

### 3. Executive / MD Approval (`/approval`)
- **Managing Director (`MD`)** or executive approval chain reviews routed applications and approves or rejects them (in-portal or via Teams Adaptive Card webhook callback in backend).

### 4. Core Provisioning (`ฝ่ายบริหารจัดการเบี้ย` / Premium Team — `/provisioning`)
- After MD approval, Premium Team opens provisional/permanent **Agent Code** and **Source Code** (`TriggerProvisioning` -> `ActiveTemporary` / `ActivePermanent`), configuring DEVES core system IDs (`AGENT_CODE`, `SOURCE_CODE`, `PAYTYPE`, `SUB_PAYTYPE`).
- **Critical Gap Identified**: `03_Source` currently labels provisional activation `"เปิดขายชั่วคราว (รอสัญญา 30 วัน)"` / `"ผ่อนผันส่งสัญญา"` and computes `sla30DayDeadline` at provisioning time rather than waiting for Legal hard-copy receipt (`legalReceivedAt`) as mandated in `P2026-009_AgentBrokerManagement_Flows.md` Section 8.3.

### 5. Legal Hard-Copy Receipt & Physical Contract Archival (`/archive` & `/sla-dashboard`)
- **Legal Team (`ฝ่ายนิติกรรม`)** verifies and records receipt of signed physical hard-copy contracts (`F-CM-018` + wet-ink signatures), transitions SLA tracking (30+1 days or 90+1 days depending on waiver), or rejects incomplete packages back for rework.
- `/sla-dashboard` tracks approaching/overdue SLA deadlines (7-day warning, 30-day & 90-day limits, automatic suspension/termination metrics).

## Current Roles / Personas in `03_Source` vs. Target 5 Roles
| Current `AuthContext.tsx` Demo Personas (6 presets) | Target `P2026-009_AgentBrokerManagement_Flows.md` Roles (5 roles) |
|---|---|
| `branch_staff` (`BranchUser`), `bangkok_agent` (`BranchUser`), `ho_reviewer` (`HoReviewer`), `md_approver` (`Approver`), `premium_admin` (`PremiumAdmin`), `legal_officer` (`LegalOfficer`) | `BU สาขา` (`OwnOnly` default / `SameBranchAllowed`), `BU สนญ.` (Department + subordinate branches), `MD` (Assigned queue), `เบี้ย` (Auto Agent/Source approve), `นิติกรรม` (Verify/Receive + Start SLA + Reject) |

## Authoritative Reference Documents Found in Workspace
- **SRS**: `01_SRS/F-BP-004_P2026-009.docx` (SRS V1.0.2)
- **Specs**: `02_Spec/`
- **Source Code / Mockup**: `03_Source/`
- **Target Flow & Spec Consolidation**: `P2026-009_AgentBrokerManagement_Flows.md`
