# Unit 5 Summary: Hardening, .NET 10 Containers, CI/CD & Playwright E2E

**Unit**: `unit-5-verification-infra`
**Phase**: Construction — Code Generation
**Status**: Complete (pending final verification in Build and Test)

## Files Created & Modified

| File | Change Type | Purpose |
|---|---|---|
| `03_Source/src/frontend/next.config.js` | Modified | Added `async headers()` applying `Content-Security-Policy`, `Strict-Transport-Security`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Permissions-Policy`; migrated `images.domains` to `images.remotePatterns` (`SECURITY-07`, `SECURITY-11`) |
| `03_Source/.env.example` | Created | Template environment variables for SQL password, encryption key, JWT key, and frontend URL flags (`SECURITY-02`) |
| `03_Source/src/backend/Dockerfile` | Modified | Upgraded build & runtime base images to `mcr.microsoft.com/dotnet/sdk:10.0-noble` and `mcr.microsoft.com/dotnet/aspnet:10.0-noble`; enforced non-root `$APP_UID` and container healthcheck (`SECURITY-12`) |
| `03_Source/src/frontend/Dockerfile` | Modified | Pinned Node.js Alpine base image (`node:24.15-alpine`) with container `HEALTHCHECK` (`SECURITY-12`) |
| `03_Source/docker-compose.yml` | Modified | Replaced `:2022-latest` with `mcr.microsoft.com/mssql/server:2022-CU16-ubuntu-22.04`; parameterized all secrets via `${VAR:?required}`; added database healthcheck (`SECURITY-02`, `SECURITY-12`) |
| `.github/workflows/ci-cd.yml` | Created | GitHub Actions pipeline executing `.NET 10` (`net10.0`) build & `dotnet test` (`FsCheck` + `WebApplicationFactory`), Frontend `tsc --noEmit` / `npm test` (`fast-check`) / `npm run build`, retired Thai wording lint check, and Playwright E2E |
| `03_Source/package.json` | Modified | Added `@playwright/test`, `test:frontend`, and `test:e2e` monorepo scripts |
| `03_Source/playwright.config.ts` | Created | Playwright configuration targeting Next.js standalone/production server on port 3000 |
| `03_Source/tests/e2e/workflows.spec.ts` | Created | End-to-end Playwright specs for Login 3-step pipeline + Role Matrix, Pre-SLA / Start SLA (`+31`/`+91`), Parallel Legal Reject loop + Default MD Bypass, retired phrasing checks, and Next.js security headers |

## Requirements & NFRs Covered
- `SECURITY-02`, `SECURITY-07`, `SECURITY-11`, `SECURITY-12`
- `PBT-09` CI Gate + E2E workflow verification
