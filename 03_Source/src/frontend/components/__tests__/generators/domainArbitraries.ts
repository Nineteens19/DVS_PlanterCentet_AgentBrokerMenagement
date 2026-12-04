import fc from 'fast-check';
import {
  DataVisibilityScope,
  SystemCapability,
  UserProfile,
} from '../../../types/domain';
import {
  ALL_SYSTEM_CAPABILITIES,
  createDefaultRoleMatrixState,
} from '../../../services/permissionMatrix';
import { VisitableApplication } from '../../../services/visibilityEvaluator';

export const branchCodeArb = fc.constantFrom('001', '005', '5Q', '012', '10');

export const deptCodeArb = fc.constantFrom('DEPT-SALES-1', 'DEPT-SALES-2');

export const userIdArb = fc.constantFrom('usr-branch-01', 'usr-branch-02', 'usr-branch-03', 'usr-other-99');

export const visitableAppArb: fc.Arbitrary<VisitableApplication> = fc.record({
  id: fc.uuid(),
  branchCode: branchCodeArb,
  createdById: userIdArb,
  departmentCode: deptCodeArb,
  status: fc.constantFrom('Draft', 'PendingHeadOfficeReview', 'PendingExecutiveApproval', 'ActiveTemporary', 'ActivePermanent'),
  legalReworkStage: fc.constantFrom('None', 'HoTriage', 'ReturnedToBranch', 'MdOptionalEscalation', 'PremiumConfirmPending'),
  assignedMdId: fc.option(fc.constantFrom('usr-md-01', 'usr-md-02'), { nil: undefined }),
  approver1Email: fc.option(fc.constantFrom('kittipob.md@deves.co.th', 'other.md@deves.co.th'), { nil: undefined }),
});

export const branchOfficerArb: fc.Arbitrary<UserProfile> = fc.record({
  userId: userIdArb,
  username: fc.constant('branch.user'),
  fullName: fc.constant('Branch User'),
  role: fc.constant('branch_officer' as const),
  roleDisplayName: fc.constant('BU สาขา'),
  branchCode: branchCodeArb,
  branchName: fc.constant('Branch'),
  email: fc.constant('branch@deves.co.th'),
  departmentCode: deptCodeArb,
});

export const customRoleInputArb = fc.record({
  roleKey: fc.stringMatching(/^[A-Za-z][A-Za-z0-9_]{3,16}$/),
  nameTh: fc.string({ minLength: 2, maxLength: 30 }).filter((s) => s.trim().length >= 2),
  nameEn: fc.string({ minLength: 2, maxLength: 30 }).filter((s) => s.trim().length >= 2),
  defaultScope: fc.constantFrom<DataVisibilityScope>('OwnOnly', 'SameBranchAllowed', 'DepartmentHierarchy', 'AssignedQueue', 'Global'),
  capabilities: fc.dictionary(
    fc.constantFrom<SystemCapability>(...ALL_SYSTEM_CAPABILITIES),
    fc.boolean()
  ),
});

export { createDefaultRoleMatrixState };
