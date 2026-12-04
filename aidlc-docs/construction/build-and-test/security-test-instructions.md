# Security Test Instructions (`SECURITY-01..15`)

## Automated & Static Security Checks
1. **Security Headers Verification**:
   - Backend `SecurityHeadersMiddleware` in `03_Source/src/backend/ManagedAgentBroker.API/Middleware/SecurityHeadersMiddleware.cs` enforces `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, and `Content-Security-Policy`.
   - Frontend `next.config.js` `async headers()` applies strict `CSP`, `HSTS`, `X-Frame-Options: DENY`, `nosniff`, and `Permissions-Policy` to `/:path*`.
   - Verified automatically via Playwright (`E2E-05`) and `WebApplicationFactory` API tests.
2. **Row-Level Access Control / Zero-Trust Fail-Closed RBAC**:
   - `BranchScopeEvaluator` (`Backend`) and `visibilityEvaluator.ts` (`Frontend`) fail-closed to empty/owner-only when scope or branch claims are absent.
   - `PermissionRequirementFilter` enforces server-side capabilities via `[RequireCapability]` attributes on all MVC controllers (`AdminPermissionsController`, `ReviewController`, `ArchiveController`, `ProvisioningController`).
3. **Secrets & Container Hygiene**:
   - No hardcoded database passwords or encryption keys inside `03_Source/docker-compose.yml` (`${VAR:?required}`).
   - Container images pinned (`.NET 10.0-noble`, `node:24.15-alpine`, `mssql/server:2022-CU16-ubuntu-22.04`) with non-root runtime users.
4. **Dependency Audit**:
   ```powershell
   cd 03_Source\src\frontend
   npm audit --audit-level=high
   ```
