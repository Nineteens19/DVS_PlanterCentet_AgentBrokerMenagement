# Unit of Work Story & Requirement Traceability Map

ทุก User Story (`US-01`..`US-18`) และ Functional Requirement (`FR-01`..`FR-07`) ถูกกระจายลงสู่ Units 1–5 ครบถ้วน **18 / 18 Stories (100% Coverage)**

## 1. Story-to-Unit Mapping Table

| Story ID | Title (Summary) | Primary Unit(s) | FR / NFR Mapping | Tests Assigned |
|---|---|---|---|---|
| `US-01` | Visual Simulated LDAP AD + DEVES Master DB Login Pipeline | **Unit 3**, **Unit 2** (`AuthController` + `IdentityService`) | `FR-01`, `SECURITY-08`, `SECURITY-12` | Unit 2 `API.Tests` + Unit 3 Auth tests |
| `US-02` | Header Persona Switcher Reflecting Role, Dept & Branch Context | **Unit 3** | `FR-01` | Unit 3 + Unit 5 Playwright |
| `US-03` | Master Role Matrix — Toggle Granular Permissions & Branch Sharing | **Unit 3**, **Unit 2** (`AdminPermissionsController` + `RoleMatrixService`), **Unit 1** | `FR-02`, `FR-03`, `SECURITY-06`, `SECURITY-08` | Unit 1/2 `FsCheck` + Unit 3 `fast-check` |
| `US-04` | Master Role Matrix — Create New Custom Role | **Unit 3**, **Unit 2**, **Unit 1** | `FR-02` | Unit 3 `permissionVisibility.test.ts` + Unit 2 `API.Tests` |
| `US-05` | `BU สาขา` Worklist Isolation (`OwnOnly` Default vs `SameBranchAllowed`) | **Unit 3**, **Unit 4**, **Unit 2** (`BranchScopeEvaluator`) | `FR-03.1`, `SECURITY-08` | Unit 2 `FsCheck` + Unit 3 `fast-check` + Unit 5 E2E |
| `US-06` | `BU สนญ.` Department Hierarchy Scoping | **Unit 3**, **Unit 4**, **Unit 2** | `FR-03.2` | Unit 2 `FsCheck` + Unit 3 `fast-check` |
| `US-07` | `MD` Queue Visibility Scoped to Self-Assigned Applications | **Unit 3**, **Unit 4**, **Unit 2** | `FR-03.3` | Unit 2 `FsCheck` + Unit 3 `fast-check` |
| `US-08` | 4-Step Intake Wizard (`Client -> Agent -> Source`) | **Unit 4**, **Unit 2** (`ApplicationsController`) | `FR-04`, `SECURITY-05` | Unit 4 + Unit 1 `FsCheck` |
| `US-09` | `BU สนญ.` Dual-Document Review & Approval Dispatch to `MD` | **Unit 4**, **Unit 2** (`ReviewController`) | `FR-04` | Unit 4 `workflowSla.test.ts` |
| `US-10` | `MD` Executive Approval Recording `hasMdSignedBefore` | **Unit 4**, **Unit 1**, **Unit 2** (`Review/Approval`) | `FR-05` | Unit 1 `FsCheck` + Unit 4 `fast-check` |
| `US-11` | `เบี้ย` Provisions Provisional Agent/Source Code Without Starting SLA | **Unit 4**, **Unit 1**, **Unit 2** (`ProvisioningController`) | `FR-05.1`, `FR-05.2`, `FR-06` | Unit 4 `fast-check` + Unit 5 E2E |
| `US-12` | `นิติกรรม` Records Hard-Copy Receipt (`Start SLA`) & Archives | **Unit 4**, **Unit 1**, **Unit 2** (`ArchiveController`) | `FR-05.2`, `SECURITY-13` | Unit 1/2 `FsCheck` + Unit 4 `fast-check` |
| `US-13` | `นิติกรรม` Rejects Physical Package -> Parallel Notify & Retained Code | **Unit 4**, **Unit 1**, **Unit 2** (`ArchiveController`) | `FR-04.1`, `FR-04.2` | Unit 1 `FsCheck` + Unit 4 `fast-check` + Unit 5 E2E |
| `US-14` | `BU สนญ.` Rework Console — Edit Self vs Return to Branch | **Unit 4**, **Unit 2** (`ReviewController`) | `FR-04.3` | Unit 4 `fast-check` + Unit 5 E2E |
| `US-15` | Post-Rework Submission — Default Bypass `MD` + `เสนอลงนาม MD เพิ่มเติม` + `เบี้ย` Confirm | **Unit 4**, **Unit 1**, **Unit 2** (`Review`, `Provisioning`) | `FR-04.4`, `SECURITY-13` | Unit 1 `FsCheck` + Unit 4 `fast-check` + Unit 5 E2E |
| `US-16` | `/sla-dashboard` Separated Tab for Awaiting Legal Receipt (Pre-SLA) | **Unit 4**, **Unit 2** (`SlaController`) | `FR-05.3` | Unit 4 `fast-check` + Unit 5 E2E |
| `US-17` | Demo Storage `v6` Upgrade, Seed Scenarios & Reset Demo Data | **Unit 3**, **Unit 4**, **Unit 5** | `FR-06` | Unit 4 + Unit 5 Playwright |
| `US-18` | `.NET 10` Backend Upgrade, 7 MVC Controllers, Security & Test Suites | **Unit 1**, **Unit 2**, **Unit 5** | `FR-07`, `NFR-SEC`, `NFR-PBT` | `dotnet test` + `node --test` + `Playwright` |

## 2. Orphan & Boundary Validation
- **Total User Stories**: 18 (`US-01`–`US-18`) -> **Assigned**: 18 (`100%`)
- **Total FRs**: 7 (`FR-01`–`FR-07`) -> **Assigned**: 7 (`100%`)
- **Active Security & PBT Rules**: Covered modularly across Units 1–4 and end-to-end verified in Unit 5.
