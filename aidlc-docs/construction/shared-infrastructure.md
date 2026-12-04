# Shared Infrastructure Specification - Cross-Unit Contracts

- **Shared SQL Server Database (`ManagedAgentBrokerDb`)**: Managed via EF Core 10 `ApplicationDbContext` + idempotent migration SQL (`20261204_AddRoleMatrixAndLegalReworkColumns.sql`), shared across `Applications`, `Review`, `Provisioning`, `Archive`, `SLA`, and `AdminPermissions` modules.
- **Shared Frontend Storage (`mab_demo_applications_v6` & `mab_demo_role_matrix_v6`)**: In Demo Mode (`DIRECT_MOCK_MODE = true`), provides isolated client-side state persisted cleanly across workflow pages (`/`, `/admin/permissions`, `/review`, `/approval`, `/provisioning`, `/archive`, `/sla-dashboard`) with a dedicated Reset Demo Data control.
- **Shared Observability & Health**: Correlation ID (`X-Correlation-Id`), Structured Logger without PII/secrets (`SECURITY-03`), and `/healthz` readiness endpoint.
- **Shared Supply Chain & CI Runner (`03_Source/.github/workflows/ci-cd.yml`)**: Single pipeline executing Frontend Node tests (`fast-check` PBT + lint + build), Backend `.NET 10` tests (`FsCheck` PBT + MVC `WebApplicationFactory`), vulnerability scans, and pinned Docker builds.
