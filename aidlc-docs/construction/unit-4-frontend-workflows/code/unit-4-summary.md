# Unit 4 Summary: Frontend Workflow, Parallel Rework & Pre-SLA Dashboards

**Unit**: `unit-4-frontend-workflows`
**Phase**: Construction — Code Generation
**Status**: Complete (pending compilation & test execution in Build and Test / verification gate)

## Files Created & Modified

| File | Change Type | Purpose |
|---|---|---|
| `03_Source/src/frontend/services/workflowTransitions.ts` | Created | Pure immutable workflow state transition helpers (`applyMdExecutiveDecision`, `applyProvisionProvisionalCodes`, `applyLegalPhysicalReceiptStartSla`, `applyLegalRejectParallel`, `applyHoTriageLegalReject`, `applyBranchResubmitLegalReject`, `applyResubmitPostRework`, `applyMdOptionalDecisionOnRework`, `applyConfirmReworkAtPremium`) |
| `03_Source/src/frontend/services/mockDataEngine.ts` | Modified | Upgraded demo storage key to `mab_demo_applications_v6`; replaced `ActiveTemporary` display wording with `ACTIVE_TEMPORARY_LABEL_TH`; guarded `slaDueOf` against `!app.legalReceivedAt && !app.documentTracking?.legalReceivedAt`; enriched seed cases `app-005` and `app-009..app-012` for Branch User A/B, Dept 1/2, Pre-SLA, and Parallel Legal Rework; exposed rework & SLA transition methods |
| `03_Source/src/frontend/services/apiClient.ts` | Modified | Added `recordLegalPhysicalReceiptStartSla`, `rejectLegalPhysicalParallel`, `triageLegalReject`, `branchResubmitLegalReject`, `resubmitPostRework`, `confirmReworkAtPremium` |
| `03_Source/src/frontend/components/ui/SlaCountdownBadge.tsx` | Modified | Added Pre-SLA state badge (`data-testid="sla-pre-receipt-badge"`: `"รอรับเอกสารฉบับจริงจากนิติกรรม (ยังไม่เริ่มนับ SLA)"`) and retired `"ผ่อนผันส่งสัญญา"` wording |
| `03_Source/src/frontend/components/ui/TrackingViews.tsx` | Modified | Updated document tracking timeline wording and Pre-SLA/rework status indicators |
| `03_Source/src/frontend/components/ui/ApplicationDetailModal.tsx` | Modified | Added `data-testid="detail-rework-banner"` displaying parallel Legal Reject rework stage, missing documents, MD bypass status, and retained provisional Agent/Source codes |
| `03_Source/src/frontend/app/page.tsx` | Modified | Applied `filterApplicationsForUser` to dashboard metrics and table; retired `"รอสัญญา 30 วัน"` / `"ผ่อนผันส่งสัญญาตัวจริง"`; added scope indicator badge (`dashboard-scope-badge`), parallel rework alert banner (`dashboard-rework-banner`), and Reset Demo v6 button (`dashboard-reset-demo-btn`) |
| `03_Source/src/frontend/app/intake/new/page.tsx` | Modified | Propagated creator/department metadata (`createdById`, `createdByName`, `departmentCode`) on draft creation; added `ReturnedToBranch` Legal rework banner and routing via `branchResubmitLegalReject` while preserving provisional codes |
| `03_Source/src/frontend/app/review/page.tsx` | Modified | Applied `filterApplicationsForUser` (`DepartmentHierarchy`); added `"นิติกรรม Reject (แก้ไขคู่ขนาน)"` queue tab/counter, BU HO Triage (`HoSelfEdit` vs `ReturnedToBranch`), Default MD Bypass display + optional `เสนอลงนาม MD เพิ่มเติม` checkbox (`escalate-md-checkbox`) |
| `03_Source/src/frontend/app/approval/page.tsx` | Modified | Applied `filterApplicationsForUser` (`AssignedQueue`); included `MdOptionalEscalation` in MD approval queue with optional rework badge |
| `03_Source/src/frontend/app/provisioning/page.tsx` | Modified | Applied visibility filter; added parallel Legal Reject notification banner (`provisioning-parallel-rework-banner`), `reworkConfirm` / `reworkParallel` filters, 1-click `ยืนยันรหัสเดิม & ส่งต่อนิติกรรม` button (`confirm-rework-premium-btn`), and retired `"(รอสัญญา 30 วัน)"` toast text |
| `03_Source/src/frontend/app/archive/page.tsx` | Modified | Wired `recordLegalPhysicalReceiptStartSla` (`legal-receive-start-sla-btn`) with optional collateral waiver (+31/+91 days) and `rejectLegalPhysicalParallel` with `LEGAL_REJECT_CHECKLIST` (`legal-reject-checklist`) |
| `03_Source/src/frontend/app/sla-dashboard/page.tsx` | Modified | Separated Pre-SLA list (`sla-pre-receipt-section`) from Active SLA countdown list (`sla-active-countdown-section`); applied scoped metrics and retired all legacy `"รอสัญญา 30 วัน"` / `"ผ่อนผัน 30 วัน"` phrasing |
| `03_Source/src/frontend/components/__tests__/workflowSla.pbt.test.ts` | Created | `fast-check` property-based tests for `PROP-WF-01..03`, `PROP-SLA-01..02`, and `PROP-UI-01` |

## Legacy Phrase Verification
- Workspace-wide regex scan of `03_Source` (`*.ts`, `*.tsx`, `*.cs`) returned 0 matches for `"รอสัญญา 30 วัน"`, `"ผ่อนผันส่งสัญญา"`, and `"ผ่อนผัน 30 วัน"`.

## Requirements & Stories Covered
- US-04 (Default Bypass MD), US-08..US-12 (Pre-SLA start trigger & retired phrasing, Separate SLA groups), US-13..US-18 (Parallel Legal Reject notification, Provisional code retention, BU HO triage & branch return, Optional MD escalation, Premium 1-click confirm)
- Blocking Security Controls (`SECURITY-01..15` client-side scope sync) and Property-Based Tests (`PBT-01..10`)
