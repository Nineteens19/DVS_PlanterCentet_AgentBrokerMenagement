import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import {
  createCustomRole,
  createDefaultRoleMatrixState,
  deleteCustomRole,
  hasCapability,
  setBranchSharingPolicy,
  toggleRoleCapability,
} from '../../services/permissionMatrix';
import {
  canUserViewApplication,
  filterApplicationsForUser,
} from '../../services/visibilityEvaluator';
import {
  branchOfficerArb,
  customRoleInputArb,
  visitableAppArb,
} from './generators/domainArbitraries';

describe('Permission Matrix & Visibility Evaluator PBT (PROP-VIS-01..04, PROP-RM-01..02)', () => {
  it('PROP-VIS-01 & 02: OwnOnly only exposes owner items and is always a subset of SameBranchAllowed', () => {
    fc.assert(
      fc.property(
        branchOfficerArb,
        fc.array(visitableAppArb, { maxLength: 25 }),
        (user, apps) => {
          const defaultMatrix = createDefaultRoleMatrixState();
          const ownVisible = filterApplicationsForUser(apps, user, defaultMatrix);

          // Every visible item under OwnOnly belongs strictly to user.userId
          assert.ok(ownVisible.every((a) => a.createdById === user.userId));

          // Enable SameBranch in both role & branch
          const withCap = toggleRoleCapability(defaultMatrix, 'branch_officer', 'ViewSameBranch', true, 'admin');
          const withBranch = setBranchSharingPolicy(withCap, user.branchCode, true, 'admin');
          const sameBranchVisible = filterApplicationsForUser(apps, user, withBranch);

          assert.ok(sameBranchVisible.every((a) => a.branchCode === user.branchCode));
          // Subset monotonicity (items owned by user inside user's branch are included)
          const ownSameBranchIds = new Set(
            ownVisible.filter((a) => a.branchCode === user.branchCode).map((a) => a.id)
          );
          const sameBranchIds = new Set(sameBranchVisible.map((a) => a.id));
          Array.from(ownSameBranchIds).forEach((id) => {
            assert.ok(sameBranchIds.has(id));
          });
        }
      ),
      { numRuns: 100 }
    );
  });

  it('PROP-VIS-03: BU สนญ. Dept 1 never sees applications from Dept 2 / Branch 012', () => {
    fc.assert(
      fc.property(fc.array(visitableAppArb, { maxLength: 25 }), (apps) => {
        const matrix = createDefaultRoleMatrixState();
        const hoDept1 = {
          userId: 'usr-ho-01',
          username: 'ho.dept1',
          fullName: 'HO Dept 1',
          role: 'ho_reviewer' as const,
          roleDisplayName: 'BU สนญ. 1',
          branchCode: 'HQ',
          branchName: 'HQ',
          email: 'ho1@deves.co.th',
          departmentCode: 'DEPT-SALES-1',
        };
        const visible = filterApplicationsForUser(apps, hoDept1, matrix);
        assert.ok(
          visible.every((a) => a.departmentCode === 'DEPT-SALES-1' || ['001', '005', '5Q'].includes(a.branchCode))
        );
      }),
      { numRuns: 75 }
    );
  });

  it('PROP-VIS-04: Branch officer without DEVES Master branchCode always fails closed ([])', () => {
    fc.assert(
      fc.property(fc.array(visitableAppArb, { minLength: 1, maxLength: 15 }), (apps) => {
        const matrix = createDefaultRoleMatrixState();
        const unmappedUser = {
          userId: 'usr-branch-01',
          username: 'broken.branch',
          fullName: 'Broken Branch User',
          role: 'branch_officer' as const,
          roleDisplayName: 'BU สาขา',
          branchCode: '',
          branchName: '',
          email: 'b@deves.co.th',
        };
        const visible = filterApplicationsForUser(apps, unmappedUser, matrix);
        assert.equal(visible.length, 0);
      }),
      { numRuns: 40 }
    );
  });

  it('PROP-RM-01 & 02: Core system roles are protected; Custom Role round-trip and toggle idempotence hold', () => {
    const base = createDefaultRoleMatrixState();

    // Core roles cannot be deleted
    for (const coreKey of ['branch_officer', 'ho_reviewer', 'approver_md', 'premium_reviewer', 'auditor_legal', 'admin']) {
      assert.throws(() => deleteCustomRole(base, coreKey, 'admin'), /BR-RM-01/);
    }

    fc.assert(
      fc.property(customRoleInputArb, (input) => {
        const reserved = new Set(base.roles.map((r) => r.roleKey.toLowerCase()));
        fc.pre(!reserved.has(input.roleKey.toLowerCase()));

        const created = createCustomRole(base, input, 'admin');
        const roundTripped = JSON.parse(JSON.stringify(created));
        assert.ok(roundTripped.roles.some((r: { roleKey: string }) => r.roleKey === input.roleKey));

        // Idempotent toggle (PBT-04 / PROP-RM-02)
        const once = toggleRoleCapability(roundTripped, input.roleKey, 'ViewSlaDashboard', true, 'admin');
        const twice = toggleRoleCapability(once, input.roleKey, 'ViewSlaDashboard', true, 'admin');
        assert.equal(
          hasCapability(once, input.roleKey, 'ViewSlaDashboard'),
          hasCapability(twice, input.roleKey, 'ViewSlaDashboard')
        );
      }),
      { numRuns: 50 }
    );
  });

  it('Example-based check: MD AssignedQueue never exposes Draft applications', () => {
    const matrix = createDefaultRoleMatrixState();
    const md = {
      userId: 'usr-md-01',
      username: 'md.executive',
      fullName: 'MD',
      role: 'approver_md' as const,
      roleDisplayName: 'MD',
      branchCode: 'HQ',
      branchName: 'HQ',
      email: 'kittipob.md@deves.co.th',
    };
    const draftApp = {
      id: 'app-draft',
      branchCode: '005',
      createdById: 'usr-branch-01',
      departmentCode: 'DEPT-SALES-1',
      status: 'Draft' as const,
      legalReworkStage: 'None' as const,
    };
    assert.equal(canUserViewApplication(draftApp, md, matrix), false);
  });
});
