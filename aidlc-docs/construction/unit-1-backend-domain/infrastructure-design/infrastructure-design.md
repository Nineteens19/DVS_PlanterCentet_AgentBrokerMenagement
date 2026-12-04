# Infrastructure Design - Managed Agent Broker System (`P2026-009`)

## 1. Containerization & Supply Chain Pinning (`SECURITY-10`)
- **`03_Source/src/backend/Dockerfile`**:
  - Build Stage: `mcr.microsoft.com/dotnet/sdk:10.0` (`dotnet restore` -> `dotnet build` -> `dotnet publish -c Release`)
  - Runtime Stage: `mcr.microsoft.com/dotnet/aspnet:10.0` (exposes port `8080`, runs non-privileged user/app runtime)
- **`03_Source/src/frontend/Dockerfile`**:
  - Pinned Node base image: `node:24-alpine` (aligns with verified local `Node v24.15.0`) using Next.js `output: 'standalone'`
- **`03_Source/docker-compose.yml`**:
  - Replace `mssql/server:2022-latest` with pinned SQL Server release tag **`mcr.microsoft.com/mssql/server:2022-CU16-ubuntu-22.04`** (`SECURITY-10`)
  - Restrict host SQL exposure to loopback (`"127.0.0.1:1433:1433"`) while keeping internal bridge `agentbroker-net` (`SECURITY-07`)
  - Backend secrets injected via Environment Variables / `.env` overrides in non-dev environments (`SECURITY-09`, `SECURITY-12`)

## 2. Database Schema & Migration Design (`SQL Server 2022`)
- Add idempotent migration script: `03_Source/src/backend/ManagedAgentBroker.Infrastructure/Persistence/Migrations/20261204_AddRoleMatrixAndLegalReworkColumns.sql`
  - **New Columns on `AgentApplications`**:
    - `DepartmentCode`, `CreatedById` (row-level visibility anchors)
    - `HasMdSignedBefore`, `MdSignedAt`, `MdApproverId`, `BypassMdApproval`
    - `LegalReworkStage`, `ReworkRoundCount`, `LegalRejectNotifiedPremiumAt`, `LegalRejectNotifiedHoAt`, `LegalRejectMissingDocsJson`, `LegalRejectRemarks`
    - `LegalReceivedAt` (Start SLA Anchor)
  - **New Tables**:
    - `RoleDefinitions` (`RoleKey`, `NameTh`, `NameEn`, `IsSystemCore`, `DefaultScope`, `UpdatedAt`, `UpdatedBy`)
    - `RoleCapabilityEntries` (`RoleKey`, `CapabilityKey`, `IsEnabled`)
    - `BranchSharingPolicies` (`BranchCode`, `BranchName`, `DepartmentCode`, `DepartmentNameTh`, `SameBranchAllowed`)
  - **Indexes (`< 300ms` p95)**: Non-clustered indexes on `(BranchCode, CreatedById)`, `(DepartmentCode, Status)`, `(LegalReceivedAt, Status)`

## 3. Proposed On-Premise CI/CD Pipeline (`03_Source/.github/workflows/ci-cd.yml`)
1. **Frontend Job (`Node 24`)**: `npm ci` -> `npm run lint` -> `npx tsc --noEmit` -> `node --test` (runs Unit + `fast-check` PBT with deterministic seed output per `PBT-08`) -> `npm audit --audit-level=high` (`SECURITY-10`) -> `npm run build`
2. **Backend Job (`.NET 10`)**: `dotnet restore` -> `dotnet build --no-restore` -> `dotnet test` (runs Domain/Infra/API Unit + `FsCheck` PBT with replay seed logging per `PBT-08`) -> `dotnet list package --vulnerable` (`SECURITY-10`)
3. **Container & E2E Stage**: Build pinned Docker images tagged by SHA/SemVer (supporting Version-pinned Rollback) + run Playwright smoke verification

## 4. Local Build & Test Toolchain Plan (`F1 = B`)
- Next.js / TypeScript / `fast-check` runs immediately on verified local `Node v24.15.0` / `npm 11.12.1`.
- During **Build and Test**, install `.NET 10 SDK` cleanly via `winget` / Microsoft `dotnet-install.ps1` (if network/installer permits) to run native `dotnet build` and `dotnet test` locally, falling back to Docker `mcr.microsoft.com/dotnet/sdk:10.0` verification if local installation is blocked.
