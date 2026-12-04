# End-to-End (E2E) Test Instructions

## Setup & Prerequisites
- Frontend built (`cd 03_Source\src\frontend; npm run build`)
- Monorepo Playwright installed (`cd 03_Source; npm install; npx playwright install chromium`)

## Scenarios (`03_Source/tests/e2e/workflows.spec.ts`)
- **E2E-01**: 3-Step Visual Login Pipeline (`LDAP` -> `DEVES Master` -> `Effective Scope`), `/admin/permissions` toggling `OwnOnly` <-> `SameBranchAllowed`
- **E2E-02**: Pre-SLA badge (`รอรับเอกสารฉบับจริงจากนิติกรรม (ยังไม่เริ่มนับ SLA)`), separate Pre-SLA / Active SLA groups on `/sla-dashboard`, and Start SLA UI on `/archive`
- **E2E-03**: Parallel Legal Reject loop (`HoTriage` + retained `AgentCode`/`SourceCode`), Default MD Bypass checkbox unchecked, Premium 1-click confirm route
- **E2E-05**: Response Security Headers validation (`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Content-Security-Policy`)

## Run Command
```powershell
cd 03_Source
npm run test:e2e
```
