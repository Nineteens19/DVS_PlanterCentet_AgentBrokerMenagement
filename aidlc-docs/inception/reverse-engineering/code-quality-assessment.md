# Code Quality & Spec Alignment Assessment

## Strengths of Current Implementation (`03_Source`)
- **Clean Architecture & PII Security (Backend)**: `ManagedAgentBroker.Domain` cleanly isolates domain rules; Infrastructure implements AES-256-GCM field-level encryption converters (`Aes256GcmValueConverter`), immutable audit save interceptors (`AuditSaveChangesInterceptor`, `AuditTrailImmutabilityInterceptor`), and Thai National ID checksum verification (`ThaiNationalIdValidator`).
- **Rich Interactive Frontend Mockup**: Full 4-step wizard, dual-document console with PII masking (`PiiMaskedField`), SLA badge calculations, and role-based pages exist with persisted state (`MockDataEngine` + `localStorage`).
- **SLA & Constants Refactoring Started**: `displayLabels.ts` already centralizes `LEGAL_DEADLINE_30_DAYS = 31` and `LEGAL_DEADLINE_90_DAYS = 91`.

## Technical Debt & Missing Infrastructure
- **Disconnected Frontend & Backend**: `DIRECT_MOCK_MODE = true` bypasses HTTP APIs, and `ManagedAgentBroker.API/Controllers/` lacks REST controllers for auth, intake, review, provisioning, archive, and SLA endpoints.
- **Missing Backend Test Projects**: `ManagedAgentBroker.slnx` declares `tests/backend/ManagedAgentBroker.Domain.Tests` and `Infrastructure.Tests`, but those folders/projects do not exist on disk.
- **Limited Frontend Automated Tests**: Only 2 unit test files exist (`DualDocumentConsole.test.ts` and `Office365ApproverPicker.test.ts`); no end-to-end Playwright suite is committed yet despite `playwright` being in `package.json`.
- **Debug Artifact Checked In**: `03_Source/src/frontend/_left.txt` is present in source.

## Critical Divergences vs. Target Spec (`P2026-009_AgentBrokerManagement_Flows.md`)
1. **Status & SLA Terminology (Section 8.3)**:
   - `mockDataEngine.ts` still uses old strings (`"เปิดขายชั่วคราว (รอสัญญา 30 วัน)"`, `"ผ่อนผันส่งสัญญา"`) instead of `"เปิดขายชั่วคราว (อยู่ระหว่างตรวจสัญญา)"` and updated SLA descriptions.
   - `triggerProvisioning()` sets `sla30DayDeadline` (+30d) immediately when opening provisional code rather than waiting for Legal hard-copy receipt (`legalReceivedAt`) to anchor `Start SLA`.
2. **Legal Reject Rework Loop & MD Bypass**:
   - Current Legal rejection in `mockDataEngine.ts` / `archive/page.tsx` routes sequentially back to Premium/clarification (`legalCorrectionDates`, clears `premiumSentToLegalAt`) without parallel notification to **both** Premium (`เบี้ย`) and Head Office (`BU สนญ.`).
   - Head Office lacks a rework decision console (`แก้ไขเองในระบบ` vs `ส่งกลับสาขาต้นทาง`) and lacks the **Default MD-Bypass** option + optional menu `เสนอลงนาม MD เพิ่มเติม` upon resubmission when MD previously signed.
3. **5-Role Permissions, Visibility & Simulated LDAP + DEVES Master Login**:
   - `AuthContext.tsx` / `login/page.tsx` has 6 hardcoded personas instead of an explicit simulated **LDAP AD (Department-only) + DEVES Master DB (Branch mapping)** flow across the 5 target roles (`BU สาขา`, `BU สนญ.`, `MD`, `เบี้ย`, `นิติกรรม`).
   - Application worklists (`app/page.tsx` and queues) do not enforce row-level visibility rules (`BU สาขา`: default `OwnOnly` vs `SameBranchAllowed` toggle; `BU สนญ.`: own `Department` + subordinate branches; `MD`: items routed to self).
