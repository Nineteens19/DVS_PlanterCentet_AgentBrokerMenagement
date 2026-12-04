'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  DataVisibilityScope,
  LdapDevesLookupTrace,
  RoleMatrixState,
  SystemCapability,
  UserProfile,
  UserRole,
} from '../types/domain';
import {
  createDefaultRoleMatrixState,
  hasCapability,
  loadRoleMatrixState,
  resetRoleMatrixState,
  saveRoleMatrixState,
} from '../services/permissionMatrix';
import { resolveEffectiveScope } from '../services/visibilityEvaluator';

export const PRESET_PERSONAS: Record<string, UserProfile> = {
  branch_officer: {
    personaId: 'branch_officer',
    userId: 'usr-branch-01',
    username: 'branch.bangrak.a',
    fullName: 'นารี (BU สาขาบางรัก - User A)',
    role: 'branch_officer',
    roleDisplayName: 'BU สาขา',
    branchCode: '005',
    branchName: 'สาขาบางรัก (005)',
    email: 'naree.a@deves.co.th',
    department: 'สายงานขายและพัฒนาตัวแทน 1',
    departmentCode: 'DEPT-SALES-1',
    subordinateBranchCodes: [],
  },
  branch_bangrak_b: {
    personaId: 'branch_bangrak_b',
    userId: 'usr-branch-02',
    username: 'branch.bangrak.b',
    fullName: 'วีระ (BU สาขาบางรัก - User B)',
    role: 'branch_officer',
    roleDisplayName: 'BU สาขา (เพื่อนร่วมสาขา)',
    branchCode: '005',
    branchName: 'สาขาบางรัก (005)',
    email: 'weera.b@deves.co.th',
    department: 'สายงานขายและพัฒนาตัวแทน 1',
    departmentCode: 'DEPT-SALES-1',
    subordinateBranchCodes: [],
  },
  branch_chiangmai: {
    personaId: 'branch_chiangmai',
    userId: 'usr-branch-03',
    username: 'branch.cm',
    fullName: 'ธนา (BU สาขาเชียงใหม่)',
    role: 'branch_officer',
    roleDisplayName: 'BU สาขา (ฝ่าย 2)',
    branchCode: '012',
    branchName: 'สาขาเชียงใหม่ (012)',
    email: 'thana.cm@deves.co.th',
    department: 'สายงานขายและพัฒนาตัวแทน 2',
    departmentCode: 'DEPT-SALES-2',
    subordinateBranchCodes: [],
  },
  ho_reviewer: {
    personaId: 'ho_reviewer',
    userId: 'usr-ho-01',
    username: 'ho.dept1',
    fullName: 'ปิยะชาติ (BU สนญ. ฝ่าย 1)',
    role: 'ho_reviewer',
    roleDisplayName: 'BU สนญ. (สายงานขาย 1)',
    branchCode: 'HQ',
    branchName: 'สำนักงานใหญ่ (ฝ่ายขาย 1: 001, 005, 5Q)',
    email: 'piyachat.ho@deves.co.th',
    department: 'สายงานขายและพัฒนาตัวแทน 1',
    departmentCode: 'DEPT-SALES-1',
    subordinateBranchCodes: ['001', '005', '5Q'],
  },
  ho_dept2: {
    personaId: 'ho_dept2',
    userId: 'usr-ho-02',
    username: 'ho.dept2',
    fullName: 'รัตนา (BU สนญ. ฝ่าย 2)',
    role: 'ho_reviewer',
    roleDisplayName: 'BU สนญ. (สายงานขาย 2)',
    branchCode: 'HQ',
    branchName: 'สำนักงานใหญ่ (ฝ่ายขาย 2: 012, 10)',
    email: 'ratana.ho2@deves.co.th',
    department: 'สายงานขายและพัฒนาตัวแทน 2',
    departmentCode: 'DEPT-SALES-2',
    subordinateBranchCodes: ['012', '10', '2B', '3A'],
  },
  approver_md: {
    personaId: 'approver_md',
    userId: 'usr-md-01',
    username: 'md.executive',
    fullName: 'ดร. กิตติภพ (กรรมการผู้จัดการ MD)',
    role: 'approver_md',
    roleDisplayName: 'MD (ผู้มีอำนาจลงนาม)',
    branchCode: 'HQ',
    branchName: 'สำนักงานใหญ่ (สำนักกรรมการผู้จัดการ)',
    email: 'kittipob.md@deves.co.th',
    department: 'สำนักกรรมการผู้จัดการ',
    departmentCode: 'DEPT-EXEC',
  },
  premium_reviewer: {
    personaId: 'premium_reviewer',
    userId: 'usr-prem-01',
    username: 'premium.officer',
    fullName: 'มนตรี (ฝ่ายบริหารจัดการเบี้ย)',
    role: 'premium_reviewer',
    roleDisplayName: 'ฝ่ายบริหารจัดการเบี้ยประกันภัย',
    branchCode: 'HQ',
    branchName: 'สำนักงานใหญ่ (ฝ่ายเบี้ยฯ)',
    email: 'montri.prem@deves.co.th',
    department: 'ฝ่ายบริหารจัดการเบี้ยประกันภัย',
    departmentCode: 'DEPT-PREM',
  },
  auditor_legal: {
    personaId: 'auditor_legal',
    userId: 'usr-legal-01',
    username: 'legal.auditor',
    fullName: 'ทรรศนีย์ (ฝ่ายนิติกรรม)',
    role: 'auditor_legal',
    roleDisplayName: 'ฝ่ายนิติกรรมตรวจสอบสัญญา',
    branchCode: 'HQ',
    branchName: 'สำนักงานใหญ่ (ฝ่ายนิติกรรม)',
    email: 'tatsanee.legal@deves.co.th',
    department: 'ฝ่ายกฎหมายและนิติกรรม',
    departmentCode: 'DEPT-LEGAL',
  },
  admin: {
    personaId: 'admin',
    userId: 'usr-admin-01',
    username: 'sysadmin',
    fullName: 'วรวิทย์ (Admin จัดการสิทธิ์)',
    role: 'admin',
    roleDisplayName: 'System Admin / Master Role Matrix',
    branchCode: 'HQ',
    branchName: 'สำนักงานใหญ่ (IT Security Admin)',
    email: 'admin@deves.co.th',
    department: 'ฝ่ายเทคโนโลยีสารสนเทศ',
    departmentCode: 'DEPT-IT',
  },
};

export function buildLdapDevesTrace(
  user: UserProfile,
  matrix: RoleMatrixState
): LdapDevesLookupTrace {
  const requiresBranch = user.role === 'branch_officer';
  const lookupSucceeded = !requiresBranch || Boolean(user.branchCode);
  const effective = resolveEffectiveScope(user, matrix);
  return {
    username: user.username,
    ldapMatched: true,
    departmentCode: user.departmentCode || 'DEPT-SALES-1',
    departmentNameTh: user.department || 'ไม่ระบุฝ่าย',
    subordinateBranchCodes: user.subordinateBranchCodes || [],
    roleKey: user.role,
    requiresDevesMasterLookup: requiresBranch,
    devesMasterBranchCode: requiresBranch ? user.branchCode : undefined,
    devesMasterBranchName: requiresBranch ? user.branchName : undefined,
    effectiveScope: effective.scope,
    lookupSucceeded,
  };
}

interface AuthContextType {
  currentUser: UserProfile;
  isAuthenticated: boolean;
  roleMatrix: RoleMatrixState;
  effectiveScope: DataVisibilityScope;
  effectiveScopeReason: string;
  lastLookupTrace: LdapDevesLookupTrace;
  loginAsPersona: (personaOrRoleKey: UserRole) => LdapDevesLookupTrace;
  loginByLdapUsername: (username: string) => LdapDevesLookupTrace;
  updateRoleMatrix: (next: RoleMatrixState) => void;
  resetRoleMatrix: () => void;
  logout: () => void;
  checkCapability: (cap: SystemCapability) => boolean;
  canCreateApplication: boolean;
  canReviewCompliance: boolean;
  canApproveExecutive: boolean;
  canProvisionCore: boolean;
  canArchiveLegal: boolean;
  canManageRoleMatrix: boolean;
  canViewSlaDashboard: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const AUTH_STORAGE_KEY = 'deves_auth_persona_v6';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [roleMatrix, setRoleMatrix] = useState<RoleMatrixState>(() => createDefaultRoleMatrixState());
  const [currentUser, setCurrentUser] = useState<UserProfile>(PRESET_PERSONAS.branch_officer);
  const [isAuthenticated, setIsAuthenticated] = useState(true);

  const resolvePersonaOrCustomRole = useCallback(
    (key: string, matrix: RoleMatrixState): UserProfile => {
      if (PRESET_PERSONAS[key]) {
        return PRESET_PERSONAS[key];
      }
      const byUsername = Object.values(PRESET_PERSONAS).find(
        (p) => p.username.toLowerCase() === key.trim().toLowerCase()
      );
      if (byUsername) return byUsername;

      const customRole = matrix.roles.find((r) => r.roleKey === key);
      if (customRole) {
        const useBranch =
          customRole.defaultScope === 'OwnOnly' || customRole.defaultScope === 'SameBranchAllowed';
        return {
          personaId: customRole.roleKey,
          userId: `usr-custom-${customRole.roleKey.toLowerCase()}`,
          username: `custom.${customRole.roleKey.toLowerCase()}`,
          fullName: `ผู้ทดสอบ (${customRole.nameTh})`,
          role: customRole.roleKey,
          roleDisplayName: `${customRole.nameTh} (Custom Role)`,
          branchCode: useBranch ? '005' : 'HQ',
          branchName: useBranch ? 'สาขาบางรัก (005)' : 'สำนักงานใหญ่ (HQ)',
          email: `${customRole.roleKey.toLowerCase()}@deves.co.th`,
          department: useBranch ? 'สายงานขายและพัฒนาตัวแทน 1' : 'หน่วยงานกำหนดเอง',
          departmentCode: 'DEPT-SALES-1',
          subordinateBranchCodes: ['001', '005', '5Q'],
        };
      }

      return PRESET_PERSONAS.branch_officer;
    },
    []
  );

  useEffect(() => {
    const loadedMatrix = loadRoleMatrixState();
    setRoleMatrix(loadedMatrix);
    try {
      const saved = localStorage.getItem(AUTH_STORAGE_KEY);
      if (saved) {
        setCurrentUser(resolvePersonaOrCustomRole(saved, loadedMatrix));
      }
    } catch {
      // ignore
    }

    const onMatrixUpdated = () => {
      setRoleMatrix(loadRoleMatrixState());
    };
    window.addEventListener('mab-role-matrix-updated', onMatrixUpdated);
    return () => window.removeEventListener('mab-role-matrix-updated', onMatrixUpdated);
  }, [resolvePersonaOrCustomRole]);

  const loginAsPersona = (personaOrRoleKey: UserRole): LdapDevesLookupTrace => {
    const latestMatrix = loadRoleMatrixState();
    setRoleMatrix(latestMatrix);
    const resolved = resolvePersonaOrCustomRole(personaOrRoleKey, latestMatrix);
    setCurrentUser(resolved);
    setIsAuthenticated(true);
    try {
      localStorage.setItem(AUTH_STORAGE_KEY, personaOrRoleKey);
    } catch {
      // ignore
    }
    return buildLdapDevesTrace(resolved, latestMatrix);
  };

  const loginByLdapUsername = (username: string): LdapDevesLookupTrace => {
    const clean = (username || '').trim();
    const matched = Object.values(PRESET_PERSONAS).find(
      (p) => p.username.toLowerCase() === clean.toLowerCase() || p.personaId === clean
    );
    return loginAsPersona(matched?.personaId || clean || 'branch_officer');
  };

  const updateRoleMatrix = (next: RoleMatrixState) => {
    saveRoleMatrixState(next);
    setRoleMatrix(next);
  };

  const resetRoleMatrix = () => {
    const reset = resetRoleMatrixState();
    setRoleMatrix(reset);
  };

  const logout = () => {
    setIsAuthenticated(false);
  };

  const checkCapability = (cap: SystemCapability): boolean =>
    hasCapability(roleMatrix, currentUser.role, cap);

  const effectiveResolution = resolveEffectiveScope(currentUser, roleMatrix);
  const lastLookupTrace = buildLdapDevesTrace(currentUser, roleMatrix);

  const canCreateApplication = checkCapability('CreateIntake');
  const canReviewCompliance =
    checkCapability('ReviewHeadOffice') || checkCapability('TriageLegalReject');
  const canApproveExecutive = checkCapability('ApproveMd');
  const canProvisionCore =
    checkCapability('ProvisionAgentSource') || checkCapability('ConfirmReworkToLegal');
  const canArchiveLegal =
    checkCapability('VerifyLegalStartSla') || checkCapability('RejectLegalPhysical');
  const canManageRoleMatrix = checkCapability('ManageRoleMatrix');
  const canViewSlaDashboard = checkCapability('ViewSlaDashboard') || currentUser.role === 'branch_officer';

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        isAuthenticated,
        roleMatrix,
        effectiveScope: effectiveResolution.scope,
        effectiveScopeReason: effectiveResolution.reasonTh,
        lastLookupTrace,
        loginAsPersona,
        loginByLdapUsername,
        updateRoleMatrix,
        resetRoleMatrix,
        logout,
        checkCapability,
        canCreateApplication,
        canReviewCompliance,
        canApproveExecutive,
        canProvisionCore,
        canArchiveLegal,
        canManageRoleMatrix,
        canViewSlaDashboard,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
