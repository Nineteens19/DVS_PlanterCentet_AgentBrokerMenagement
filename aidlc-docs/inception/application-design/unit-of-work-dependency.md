# Unit of Work Dependencies & Build Order

## 1. Unit Dependency Matrix

| Unit | Depends On | Integration / Shared Contracts | Verification Checkpoints |
|---|---|---|---|
| **Unit 1** (`.NET 10` Domain & Solution) | Contract Baseline (Functional Design) | Enums, Entities, Shared DTOs, `FsCheck` Invariants | `dotnet test` (`Domain.Tests`) |
| **Unit 2** (`.NET 10` Infra, Security & 7 MVC Controllers) | **Unit 1** | `Domain` entities/DTOs, EF Core 10, SQL Migration, Security Middleware | `dotnet test` (`Infrastructure.Tests` + `API.Tests`) |
| **Unit 3** (FE Auth, LDAP/DEVES & Role Matrix Admin) | Contract Baseline (Functional Design) | Mirrored TS `domain.ts`, `permissionMatrix`, `visibilityEvaluator`, `displayLabels` | `node --test` (`fast-check` visibility PBT) |
| **Unit 4** (FE Workflow Consoles, Rework & Pre-SLA) | **Unit 3** (Contract Sync with Unit 1–2) | `MockDataEngine v6`, `apiClient` routes matching Unit 2 Controllers | `node --test` (`fast-check` state-machine PBT) |
| **Unit 5** (Security Headers, Docker `.NET 10`, CI/CD & E2E) | **Unit 2**, **Unit 4** | Full-stack Docker Compose, Next.js build, `.NET 10` build, Playwright E2E | Full Build + All Unit/PBT + Playwright E2E |

## 2. Parallel Execution & Dependency Diagram

```mermaid
flowchart TD
    FD["Functional Design Contract Lock"] --> U1["Unit 1: NET 10 Domain + Domain.Tests (FsCheck)"]
    FD --> U3["Unit 3: FE Auth + Role Matrix Admin + Visibility PBT (fast-check)"]
    U1 --> U2["Unit 2: NET 10 Infra + 7 MVC Controllers + Infra/API Tests"]
    U3 --> U4["Unit 4: FE Workflow Consoles + Legal Reject Loop + Pre-SLA + Workflow PBT"]
    U2 --> U5["Unit 5: Security Headers + NET 10 Docker/CI + Playwright E2E Verification"]
    U4 --> U5
```

### Text Alternative for Dependency Diagram
1. **Functional Design** establishes shared JSON/DTO Contracts and PBT Properties (`PBT-01`).
2. **Backend Track (`Unit 1` -> `Unit 2`)** and **Frontend Track (`Unit 3` -> `Unit 4`)** proceed in parallel from the shared locked contract (`Contract-First Parallel`).
3. **Convergence (`Unit 5`)** integrates Backend (`Unit 2`) and Frontend (`Unit 4`), adds Security Headers & `.NET 10` containers/CI-CD, and executes cross-stack E2E + Full Regression Verification.
