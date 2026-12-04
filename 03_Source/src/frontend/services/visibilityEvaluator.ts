import {
  ApplicationStatus,
  DataVisibilityScope,
  LegalReworkStage,
  RoleMatrixState,
  UserProfile,
} from '../types/domain';
import { hasCapability } from './permissionMatrix';

export interface VisitableApplication {
  id: string;
  branchCode: string;
  createdById?: string;
  createdBy?: string;
  departmentCode?: string;
  status: ApplicationStatus;
  legalReworkStage?: LegalReworkStage;
  assignedMdId?: string;
  approver1Email?: string;
  responsibleReviewer?: { id?: string; email?: string };
}

export const DEPARTMENT_SUB_BRANCHES: Record<string, string[]> = {
  'DEPT-SALES-1': ['001', '005', '5Q'],
  'DEPT-SALES-2': ['012', '10', '2B', '3A'],
};

export interface EffectiveScopeResolution {
  scope: DataVisibilityScope;
  reasonTh: string;
}

export function resolveEffectiveScope(
  user: UserProfile,
  matrix: RoleMatrixState
): EffectiveScopeResolution {
  if (!user || !user.role) {
    return { scope: 'OwnOnly', reasonTh: 'ไม่พบบทบาทผู้ใช้ (Fail-Closed: OwnOnly)' };
  }

  const roleDef = matrix.roles.find((r) => r.roleKey === user.role);
  if (!roleDef) {
    return { scope: 'OwnOnly', reasonTh: 'ไม่พบ Role ในตาราง Role Matrix (Fail-Closed)' };
  }

  // Branch Officer special rule: OwnOnly default unless BOTH capability + branch policy allow SameBranch
  if (user.role === 'branch_officer') {
    if (!user.branchCode) {
      return {
        scope: 'OwnOnly',
        reasonTh: 'Fail-Closed: ไม่พบข้อมูลสาขาจาก DEVES Master DB',
      };
    }
    const branchPolicy = matrix.branchPolicies.find((b) => b.branchCode === user.branchCode);
    const roleAllowsSameBranch = hasCapability(matrix, user.role, 'ViewSameBranch') || roleDef.defaultScope === 'SameBranchAllowed';
    if (roleAllowsSameBranch && branchPolicy?.sameBranchAllowed) {
      return {
        scope: 'SameBranchAllowed',
        reasonTh: `อนุญาตเห็นงานทั้งหมดในสาขา ${user.branchCode} ตาม Role Matrix`,
      };
    }
    return {
      scope: 'OwnOnly',
      reasonTh: 'BU สาขา (ค่าเริ่มต้น): เห็นเฉพาะใบคำขอที่ตนเองเป็นผู้สร้าง',
    };
  }

  return {
    scope: roleDef.defaultScope,
    reasonTh: `กำหนดสิทธิ์ตาม Role Matrix (${roleDef.nameTh})`,
  };
}

export function canUserViewApplication(
  app: VisitableApplication,
  user: UserProfile,
  matrix: RoleMatrixState
): boolean {
  if (!user || !user.role) return false;

  // Fail-closed: BU สาขา without branchCode from DEVES Master sees nothing (PROP-VIS-04)
  if (user.role === 'branch_officer' && !user.branchCode) {
    return false;
  }

  const { scope } = resolveEffectiveScope(user, matrix);

  switch (scope) {
    case 'Global':
      return true;

    case 'AssignedQueue': {
      const assignedMatch =
        (app.assignedMdId && app.assignedMdId === user.userId) ||
        (app.approver1Email && app.approver1Email.toLowerCase() === user.email.toLowerCase());
      const inMdQueue =
        app.status === 'PendingExecutiveApproval' || app.legalReworkStage === 'MdOptionalEscalation';
      return Boolean(assignedMatch || (!app.assignedMdId && inMdQueue));
    }

    case 'DepartmentHierarchy': {
      const userDept = user.departmentCode;
      if (!userDept) return false;
      const subs = new Set([
        ...(DEPARTMENT_SUB_BRANCHES[userDept] || []),
        ...(user.subordinateBranchCodes || []),
      ]);
      return app.departmentCode === userDept || subs.has(app.branchCode);
    }

    case 'SameBranchAllowed':
      return Boolean(user.branchCode && app.branchCode === user.branchCode);

    case 'OwnOnly': {
      const ownerId = app.createdById || app.createdBy;
      return Boolean(ownerId && ownerId === user.userId);
    }

    default:
      return false;
  }
}

export function filterApplicationsForUser<T extends VisitableApplication>(
  apps: T[],
  user: UserProfile,
  matrix: RoleMatrixState
): T[] {
  return apps.filter((app) => canUserViewApplication(app, user, matrix));
}
