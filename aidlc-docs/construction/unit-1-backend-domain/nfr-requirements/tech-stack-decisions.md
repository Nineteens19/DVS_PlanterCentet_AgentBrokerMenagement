# Technology Stack Decisions - Managed Agent Broker System (`P2026-009`)

## 1. Runtime & Core Framework Decisions
| Layer | Decision | Rationale |
|---|---|---|
| **Backend Runtime** | **`.NET 10` (`net10.0`)** | User-mandated upgrade from `.NET 8`; long-term modern runtime with native `Microsoft.AspNetCore.RateLimiting`, EF Core 10, improved Minimal/MVC controller performance |
| **Backend Web Style** | **ASP.NET Core MVC Web API (`[ApiController]`, `ControllerBase`)** | User-mandated Core MVC Web API (`Auth`, `Applications`, `Review`, `Provisioning`, `Archive`, `Sla`, `AdminPermissions`, plus `ApprovalWebhook`, `SharePoint`) |
| **Backend ORM / DB** | **EF Core 10** (`SqlServer` for Production/Docker + `Sqlite` In-Memory for CI/Dev Integration Tests) | Fast, zero-external-dependency relational SQLite integration testing in `WebApplicationFactory` while keeping full SQL Server 2022 compatibility |
| **Frontend Portal** | **Next.js `14.2.5` (App Router) + React `18.3` + TypeScript `5.5` + Node `v24.15.0`** | Preserves stable brownfield frontend UI mockup stack (`DIRECT_MOCK_MODE = true` by default with `NEXT_PUBLIC_ENABLE_DEMO_MODE=false` toggle to live `.NET 10` API) |

---

## 2. Property-Based Testing Framework Selection (`PBT-09` Compliance)

| Language / Runtime | Selected Framework | Runner Integration | Evidence / Dependency Location |
|---|---|---|---|
| **TypeScript / JavaScript** (`src/frontend`) | **`fast-check`** | `node --test` (`tsx` / native TS or compiled test runner) | `03_Source/src/frontend/package.json` (`devDependencies`) |
| **C# / `.NET 10`** (`tests/backend`) | **`FsCheck` + `FsCheck.Xunit`** | `xUnit` + `dotnet test` | `Domain.Tests.csproj`, `Infrastructure.Tests.csproj` |

- Both frameworks natively support custom domain `Arbitrary` generators (`PBT-07`), automatic minimal counterexample shrinking (`PBT-08`), and deterministic seed replay (`Replay` / `seed`).

---

## 3. Security & Container Decisions (`SECURITY-04`, `08`, `10`, `11`)
- **HTTP Security Headers**: Applied via Next.js `headers()` in `next.config.js` AND ASP.NET Core custom `SecurityHeadersMiddleware` in `Program.cs` (`CSP`, `HSTS`, `nosniff`, `DENY`, `Referrer-Policy`).
- **CORS & Rate Limiting**: `builder.Services.AddCors` explicit origin allowlist (`Cors:AllowedOrigins`) + `builder.Services.AddRateLimiter` fixed-window policy on login/webhook endpoints.
- **Docker Images**: Pin explicit tags (`mcr.microsoft.com/dotnet/sdk:10.0`, `mcr.microsoft.com/dotnet/aspnet:10.0`, `node:24-alpine`, SQL Server `2022-CU16-ubuntu-22.04` or pinned release tag in `docker-compose.yml`).
- **E2E Verification**: Existing `playwright ^1.63.0` runs against Next.js portal to verify all 5 roles, Role Matrix Admin, Legal Reject loop, Default MD bypass, and Pre-SLA dashboard visually & functionally.
