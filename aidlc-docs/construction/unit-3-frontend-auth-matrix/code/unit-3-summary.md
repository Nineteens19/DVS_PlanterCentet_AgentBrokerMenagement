# Unit 3 Code Generation Summary (`unit-3-frontend-auth-matrix`)

## Modified Files (`03_Source/src/frontend/`)
- `package.json` — Added `fast-check`, `tsx`, and `"test"` script (`node --import tsx --test`).
- `types/domain.ts` — Extended `UserRole` (`CoreUserRole | (string & {})`), `DataVisibilityScope`, `SystemCapability`, `LegalReworkStage`, `RoleDefinitionDto`, `BranchSharingPolicyDto`, `RoleMatrixState`, `LdapDevesLookupTrace`, and extended `AgentApplicationDetailDto` / `ApplicationListItemDto`.
- `services/displayLabels.ts` — Added `ACTIVE_TEMPORARY_LABEL_TH`, `LEGAL_REJECT_CHECKLIST`, `LEGAL_REWORK_STAGE_LABELS_TH`, `VISIBILITY_SCOPE_LABELS_TH`, `CAPABILITY_LABELS_TH`, and `LDAP_DEPARTMENT_CATALOG`.
- `context/AuthContext.tsx` — Powered capability checks directly from Role Matrix (`mab_demo_role_matrix_v6`), added visibility test sub-personas (`005-A`, `005-B`, `012-CM`, `สนญ. ฝ่าย 1`, `ฝ่าย 2`), dynamic Custom Role login support, and `buildLdapDevesTrace`.
- `app/login/page.tsx` — Added interactive **3-Step Visual Lookup Pipeline** (`LDAP AD Dept` → `DEVES Master Branch` → `Effective Scope`), all 5 roles + scope test variants + custom role cards with `data-testid`.
- `components/layout/PersonaSwitcherBar.tsx`, `Header.tsx`, `Sidebar.tsx` — Removed retired `"ผ่อนผัน 30 วัน"` / `"(30 วัน)"` labels, added Role Matrix `/admin/permissions` links, dynamic custom-role buttons, and active scope indicator pill.

## Created Files (`03_Source/src/frontend/`)
- `services/permissionMatrix.ts` — Pure Role Matrix management (`isSystemCore` deletion lock `BR-RM-01`, branch sharing toggles, custom role creation/deletion).
- `services/visibilityEvaluator.ts` — Pure Row-Level Visibility Engine (`OwnOnly`, `SameBranchAllowed`, `DepartmentHierarchy`, `AssignedQueue`, `Global` + fail-closed branch check).
- `app/admin/permissions/page.tsx` — Master Role Matrix Admin UI (`/admin/permissions`) with Capability Checkbox Matrix, Scope Selectors, `+ สร้าง Role ใหม่` Modal, Branch Sharing Toggle Grid, LDAP↔DEVES Reference, Audit Log & Reset control.
- `components/__tests__/generators/domainArbitraries.ts` & `components/__tests__/permissionVisibility.pbt.test.ts` — `fast-check` PBT suites verifying `PROP-VIS-01..04` and `PROP-RM-01..02` plus example-based tests.
