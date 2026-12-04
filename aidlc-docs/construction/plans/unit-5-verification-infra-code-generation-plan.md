# Code Generation Plan - Unit 5: Hardening, .NET 10 Containers, CI/CD & Playwright E2E (`unit-5-verification-infra`)

**Single Source of Truth สำหรับการเขียน/แก้ไขโค้ดใน Unit 5**

---

## Unit Context
- **Stories & NFRs Implemented**: `US-01..US-18` E2E Verification, `SECURITY-02` (No hardcoded compose secrets), `SECURITY-07` & `SECURITY-11` (Next.js Security Headers), `SECURITY-12` (Pinned container base images, no `:latest`, non-root runtime user), `PBT-09` (CI enforcement of `fast-check` + `FsCheck`), `.NET 10` (`net10.0`) Containerization
- **Dependencies**: Unit 1–4 complete; targets `.NET 10 SDK/ASP.NET` (`mcr.microsoft.com/dotnet/sdk:10.0-noble`) and `Node 24.15 LTS` (`node:24.15-alpine`)
- **Active Extension Gates**: `Security Baseline` (Blocking), `Property-Based Testing` (Full Blocking in CI & local test suite)

---

## Sequential Execution Checklist

- [x] **Step 1 — Frontend Security Headers (`next.config.js`) & Environment Template**
  - Modify: `03_Source/src/frontend/next.config.js`:
    - Add `async headers()` applying `Content-Security-Policy`, `Strict-Transport-Security`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy` to `/:path*` (`SECURITY-07`, `SECURITY-11`)
    - Migrate `images.domains` -> `images.remotePatterns` for Next.js 14 best practice
  - Create: `03_Source/.env.example` documenting `MSSQL_SA_PASSWORD`, `MASTER_ENCRYPTION_KEY`, `JWT_SECRET_KEY`, and frontend API flags (`SECURITY-02`)

- [x] **Step 2 — `.NET 10` & Node 24 Dockerfiles + Pinned `docker-compose.yml`**
  - Modify: `03_Source/src/backend/Dockerfile`:
    - Upgrade base images from `8.0` -> `mcr.microsoft.com/dotnet/sdk:10.0-noble` and `mcr.microsoft.com/dotnet/aspnet:10.0-noble`
    - Run container as non-root `USER $APP_UID` and add `HEALTHCHECK` against `/health` (`SECURITY-12`)
  - Modify: `03_Source/src/frontend/Dockerfile`:
    - Upgrade `node:20-alpine` -> pinned `node:24.15-alpine` and add `HEALTHCHECK`
  - Modify: `03_Source/docker-compose.yml`:
    - Pin SQL Server image (`mcr.microsoft.com/mssql/server:2022-CU16-ubuntu-22.04` instead of `:2022-latest`)
    - Replace hardcoded secrets with `${MSSQL_SA_PASSWORD:?...}`, `${MASTER_ENCRYPTION_KEY:?...}`, `${JWT_SECRET_KEY:?...}` (`SECURITY-02`), and add service `healthcheck`s

- [x] **Step 3 — GitHub Actions CI/CD Pipeline (`.github/workflows/ci-cd.yml`)**
  - Create: `.github/workflows/ci-cd.yml`:
    - `backend-verify` job (`actions/setup-dotnet` `10.0.x`): `dotnet restore`, `dotnet build -c Release --no-restore`, `dotnet test --no-build` (runs Domain `FsCheck` PBT + Infrastructure SQLite + API `WebApplicationFactory` integration tests)
    - `frontend-verify` job (`actions/setup-node` `24`): `npm ci`, `npx tsc --noEmit`, `npm test` (`fast-check` PBT + Visibility + Workflow/SLA invariants), `npm run build`
    - `e2e-verify` job: runs Playwright browser verification against built Next.js portal in mock mode (`mab_demo_applications_v6` / `mab_demo_role_matrix_v6`)
    - Zero retired-phrase lint check (`รอสัญญา 30 วัน`, `ผ่อนผันส่งสัญญา`, `ผ่อนผัน 30 วัน`)

- [x] **Step 4 — Playwright E2E Verification Suite (`03_Source/playwright.config.ts` & `03_Source/tests/e2e/`)**
  - Create: `03_Source/playwright.config.ts`
  - Create: `03_Source/tests/e2e/workflows.spec.ts` covering:
    - `E2E-01`: 3-Step Visual Login + Role Matrix Admin (`/admin/permissions`) OwnOnly vs SameBranchAllowed & `+ สร้าง Role ใหม่`
    - `E2E-02`: Pre-SLA `ActiveTemporary` badge & split Pre-SLA / Active SLA groups on `/sla-dashboard` + Legal Physical Receipt Start SLA (`+31`/`+91`d) on `/archive`
    - `E2E-03`: Parallel Legal Reject (`HoTriage` + retained `AgentCode`/`SourceCode`) -> Default Bypass MD -> Premium 1-Click Confirm
    - `E2E-04`: HO Return to Branch -> Branch Resubmit -> Optional `เสนอลงนาม MD เพิ่มเติม` -> MD Queue Approval
    - `E2E-05`: Zero deprecated `"รอสัญญา 30 วัน"` / `"ผ่อนผันส่งสัญญา"` copy across all screens
  - Modify: `03_Source/package.json` to add `test:e2e` and `test:frontend` scripts

- [x] **Step 5 — Unit 5 Summary & Documentation (`aidlc-docs/construction/unit-5-verification-infra/code/`)**
  - Create: `aidlc-docs/construction/unit-5-verification-infra/code/unit-5-summary.md`
