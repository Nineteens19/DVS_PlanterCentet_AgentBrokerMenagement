import {
  BranchSharingPolicyDto,
  DataVisibilityScope,
  RoleDefinitionDto,
  RoleMatrixState,
  SystemCapability,
  UserRole,
} from '../types/domain';

export const ROLE_MATRIX_STORAGE_KEY = 'mab_demo_role_matrix_v6';

export const ALL_SYSTEM_CAPABILITIES: SystemCapability[] = [
  'ViewWorklist',
  'ViewSameBranch',
  'CreateIntake',
  'ReviewHeadOffice',
  'TriageLegalReject',
  'EscalateMdOptional',
  'ApproveMd',
  'ProvisionAgentSource',
  'ConfirmReworkToLegal',
  'VerifyLegalStartSla',
  'RejectLegalPhysical',
  'ViewSlaDashboard',
  'ManageRoleMatrix',
];

function makeCapMap(enabled: SystemCapability[]): Record<SystemCapability, boolean> {
  const set = new Set<SystemCapability>(enabled);
  const rec = {} as Record<SystemCapability, boolean>;
  for (const cap of ALL_SYSTEM_CAPABILITIES) {
    rec[cap] = set.has(cap);
  }
  return rec;
}

export function createDefaultRoleMatrixState(): RoleMatrixState {
  const now = '2026-12-04T00:00:00Z';
  const roles: RoleDefinitionDto[] = [
    {
      roleKey: 'branch_officer',
      nameTh: 'BU สาขา',
      nameEn: 'Branch Business Unit',
      isSystemCore: true,
      defaultScope: 'OwnOnly',
      capabilities: makeCapMap(['ViewWorklist', 'CreateIntake']),
      updatedAt: now,
      updatedBy: 'SYSTEM',
    },
    {
      roleKey: 'ho_reviewer',
      nameTh: 'BU สนญ.',
      nameEn: 'Head Office Business Unit',
      isSystemCore: true,
      defaultScope: 'DepartmentHierarchy',
      capabilities: makeCapMap([
        'ViewWorklist',
        'CreateIntake',
        'ReviewHeadOffice',
        'TriageLegalReject',
        'EscalateMdOptional',
        'ViewSlaDashboard',
      ]),
      updatedAt: now,
      updatedBy: 'SYSTEM',
    },
    {
      roleKey: 'approver_md',
      nameTh: 'MD (กรรมการผู้จัดการ)',
      nameEn: 'Managing Director',
      isSystemCore: true,
      defaultScope: 'AssignedQueue',
      capabilities: makeCapMap(['ViewWorklist', 'ApproveMd']),
      updatedAt: now,
      updatedBy: 'SYSTEM',
    },
    {
      roleKey: 'premium_reviewer',
      nameTh: 'ฝ่ายบริหารจัดการเบี้ย',
      nameEn: 'Premium Management Team',
      isSystemCore: true,
      defaultScope: 'Global',
      capabilities: makeCapMap([
        'ViewWorklist',
        'ProvisionAgentSource',
        'ConfirmReworkToLegal',
        'ViewSlaDashboard',
      ]),
      updatedAt: now,
      updatedBy: 'SYSTEM',
    },
    {
      roleKey: 'auditor_legal',
      nameTh: 'ฝ่ายนิติกรรม',
      nameEn: 'Legal Contract Team',
      isSystemCore: true,
      defaultScope: 'Global',
      capabilities: makeCapMap([
        'ViewWorklist',
        'VerifyLegalStartSla',
        'RejectLegalPhysical',
        'ViewSlaDashboard',
      ]),
      updatedAt: now,
      updatedBy: 'SYSTEM',
    },
    {
      roleKey: 'admin',
      nameTh: 'System Admin / จัดการสิทธิ์',
      nameEn: 'Permission Matrix Admin',
      isSystemCore: true,
      defaultScope: 'Global',
      capabilities: makeCapMap([...ALL_SYSTEM_CAPABILITIES]),
      updatedAt: now,
      updatedBy: 'SYSTEM',
    },
  ];

  const branchPolicies: BranchSharingPolicyDto[] = [
    {
      branchCode: '005',
      branchName: 'สาขาบางรัก',
      departmentCode: 'DEPT-SALES-1',
      departmentNameTh: 'สายงานขายและพัฒนาตัวแทน 1',
      sameBranchAllowed: false,
    },
    {
      branchCode: '001',
      branchName: 'สาขาสีลม (สนญ.)',
      departmentCode: 'DEPT-SALES-1',
      departmentNameTh: 'สายงานขายและพัฒนาตัวแทน 1',
      sameBranchAllowed: false,
    },
    {
      branchCode: '5Q',
      branchName: 'สาขาอุดรธานี',
      departmentCode: 'DEPT-SALES-1',
      departmentNameTh: 'สายงานขายและพัฒนาตัวแทน 1',
      sameBranchAllowed: false,
    },
    {
      branchCode: '012',
      branchName: 'สาขาเชียงใหม่',
      departmentCode: 'DEPT-SALES-2',
      departmentNameTh: 'สายงานขายและพัฒนาตัวแทน 2',
      sameBranchAllowed: false,
    },
    {
      branchCode: '10',
      branchName: 'สาขาหาดใหญ่',
      departmentCode: 'DEPT-SALES-2',
      departmentNameTh: 'สายงานขายและพัฒนาตัวแทน 2',
      sameBranchAllowed: false,
    },
  ];

  return {
    version: 6,
    roles,
    branchPolicies,
    auditLog: [
      {
        timestamp: now,
        actor: 'SYSTEM',
        action: 'Initialized default 6-role Master Permission Matrix (OwnOnly default for BU สาขา)',
      },
    ],
  };
}

export function loadRoleMatrixState(): RoleMatrixState {
  if (typeof window === 'undefined') return createDefaultRoleMatrixState();
  try {
    const raw = window.localStorage.getItem(ROLE_MATRIX_STORAGE_KEY);
    if (!raw) {
      const initial = createDefaultRoleMatrixState();
      window.localStorage.setItem(ROLE_MATRIX_STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as RoleMatrixState;
    if (!parsed || !Array.isArray(parsed.roles) || parsed.roles.length === 0) {
      return createDefaultRoleMatrixState();
    }
    return parsed;
  } catch {
    return createDefaultRoleMatrixState();
  }
}

export function saveRoleMatrixState(state: RoleMatrixState): RoleMatrixState {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(ROLE_MATRIX_STORAGE_KEY, JSON.stringify(state));
      window.dispatchEvent(new Event('mab-role-matrix-updated'));
    } catch {
      // ignore storage errors in restricted contexts
    }
  }
  return state;
}

export function resetRoleMatrixState(): RoleMatrixState {
  return saveRoleMatrixState(createDefaultRoleMatrixState());
}

export function toggleRoleCapability(
  state: RoleMatrixState,
  roleKey: UserRole,
  capability: SystemCapability,
  enabled: boolean,
  actorName: string
): RoleMatrixState {
  const now = new Date().toISOString();
  return {
    ...state,
    roles: state.roles.map((r) =>
      r.roleKey === roleKey
        ? {
            ...r,
            capabilities: { ...r.capabilities, [capability]: enabled },
            updatedAt: now,
            updatedBy: actorName,
          }
        : r
    ),
    auditLog: [
      {
        timestamp: now,
        actor: actorName,
        action: `Role [${roleKey}] ${capability} -> ${enabled ? 'ENABLED' : 'DISABLED'}`,
      },
      ...state.auditLog,
    ].slice(0, 50),
  };
}

export function updateRoleVisibilityScope(
  state: RoleMatrixState,
  roleKey: UserRole,
  defaultScope: DataVisibilityScope,
  actorName: string
): RoleMatrixState {
  const now = new Date().toISOString();
  return {
    ...state,
    roles: state.roles.map((r) =>
      r.roleKey === roleKey
        ? {
            ...r,
            defaultScope,
            updatedAt: now,
            updatedBy: actorName,
          }
        : r
    ),
    auditLog: [
      {
        timestamp: now,
        actor: actorName,
        action: `Role [${roleKey}] DefaultScope -> ${defaultScope}`,
      },
      ...state.auditLog,
    ].slice(0, 50),
  };
}

export function setBranchSharingPolicy(
  state: RoleMatrixState,
  branchCode: string,
  sameBranchAllowed: boolean,
  actorName: string
): RoleMatrixState {
  const now = new Date().toISOString();
  return {
    ...state,
    branchPolicies: state.branchPolicies.map((b) =>
      b.branchCode === branchCode ? { ...b, sameBranchAllowed } : b
    ),
    auditLog: [
      {
        timestamp: now,
        actor: actorName,
        action: `Branch [${branchCode}] SameBranchAllowed -> ${sameBranchAllowed ? 'ON' : 'OFF (OwnOnly)'}`,
      },
      ...state.auditLog,
    ].slice(0, 50),
  };
}

export interface CreateCustomRoleInput {
  roleKey: string;
  nameTh: string;
  nameEn: string;
  defaultScope: DataVisibilityScope;
  capabilities: Partial<Record<SystemCapability, boolean>>;
}

export function createCustomRole(
  state: RoleMatrixState,
  input: CreateCustomRoleInput,
  actorName: string
): RoleMatrixState {
  const normalizedKey = input.roleKey.trim();
  if (!/^[A-Za-z0-9_-]{2,50}$/.test(normalizedKey)) {
    throw new Error('BR-RM-02: Role Key ต้องประกอบด้วย A-Z, a-z, 0-9, _ หรือ - ความยาว 2-50 ตัวอักษร');
  }
  if (state.roles.some((r) => r.roleKey.toLowerCase() === normalizedKey.toLowerCase())) {
    throw new Error(`BR-RM-02: Role Key "${normalizedKey}" มีอยู่ในระบบแล้ว`);
  }

  const fullCaps = makeCapMap(
    ALL_SYSTEM_CAPABILITIES.filter((c) => Boolean(input.capabilities[c]))
  );
  const now = new Date().toISOString();

  const newRole: RoleDefinitionDto = {
    roleKey: normalizedKey,
    nameTh: input.nameTh.trim(),
    nameEn: input.nameEn.trim(),
    isSystemCore: false,
    defaultScope: input.defaultScope,
    capabilities: fullCaps,
    updatedAt: now,
    updatedBy: actorName,
  };

  return {
    ...state,
    roles: [...state.roles, newRole],
    auditLog: [
      {
        timestamp: now,
        actor: actorName,
        action: `Created Custom Role [${normalizedKey}] (${newRole.nameTh}, Scope=${newRole.defaultScope})`,
      },
      ...state.auditLog,
    ].slice(0, 50),
  };
}

export function deleteCustomRole(
  state: RoleMatrixState,
  roleKey: UserRole,
  actorName: string
): RoleMatrixState {
  const target = state.roles.find((r) => r.roleKey === roleKey);
  if (!target) return state;
  if (target.isSystemCore) {
    throw new Error(`BR-RM-01: ไม่สามารถลบ Core System Role "${roleKey}" ได้`);
  }
  const now = new Date().toISOString();
  return {
    ...state,
    roles: state.roles.filter((r) => r.roleKey !== roleKey),
    auditLog: [
      {
        timestamp: now,
        actor: actorName,
        action: `Deleted Custom Role [${roleKey}]`,
      },
      ...state.auditLog,
    ].slice(0, 50),
  };
}

export function hasCapability(
  matrix: RoleMatrixState,
  roleKey: UserRole,
  capability: SystemCapability
): boolean {
  const role = matrix.roles.find((r) => r.roleKey === roleKey);
  if (!role) return false;
  return Boolean(role.capabilities[capability]);
}
