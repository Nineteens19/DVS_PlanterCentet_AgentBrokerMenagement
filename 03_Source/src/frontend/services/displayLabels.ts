import {
  AgentApplicationDetailDto,
  CollateralType,
  ComplianceRecordDto,
  DocumentLinkGroupDto,
  GuarantorDto,
  GuarantorGroup,
  ResponsibleReviewerDto,
  SourceRegistrationDto,
} from '../types/domain';
import { BANKS } from '../components/wizard/step1/masterData';

// ---------------------------------------------------------------- ผู้ค้ำประกัน

export const GUARANTOR_GROUP_LABELS: Record<GuarantorGroup, string> = {
  PrivateEmployee: 'พนักงานเอกชน',
  GovernmentOfficer: 'ข้าราชการ',
  StateEnterprise: 'รัฐวิสาหกิจ',
  BusinessOwner: 'เจ้าของกิจการ',
  Other: 'อื่น ๆ',
};

/** อาชีพที่ต้องระบุบัตรข้าราชการ */
export const needsOfficialCard = (g?: GuarantorGroup): boolean =>
  g === 'GovernmentOfficer' || g === 'StateEnterprise';

/** เอกสารประกอบที่ควรมีตามกลุ่มผู้ค้ำ (ตัวอย่างสำหรับ Demo รอยืนยันหลักเกณฑ์จริง) */
export const GUARANTOR_GROUP_DOC_HINT: Record<GuarantorGroup, string> = {
  PrivateEmployee: 'หนังสือรับรองเงินเดือน และสลิปเงินเดือนย้อนหลัง 3 เดือน',
  GovernmentOfficer: 'หนังสือรับรองจากต้นสังกัด และสลิปเงินเดือนล่าสุด',
  StateEnterprise: 'หนังสือรับรองจากต้นสังกัด และสลิปเงินเดือนล่าสุด',
  BusinessOwner: 'หนังสือรับรองบริษัท / ทะเบียนพาณิชย์ และ Statement ย้อนหลัง 6 เดือน',
  Other: 'เอกสารแสดงรายได้ตามที่ สนญ. กำหนด',
};

/** ผู้ค้ำทั้งหมดของใบสมัคร (รองรับข้อมูลเก่าที่มีผู้ค้ำคนเดียว) */
export const guarantorsOf = (app: Pick<AgentApplicationDetailDto, 'guarantors' | 'guarantor'>): GuarantorDto[] =>
  app.guarantors && app.guarantors.length > 0 ? app.guarantors : app.guarantor ? [app.guarantor] : [];

// ---------------------------------------------------------------- ผู้รับผิดชอบ (สนญ.)

export const HO_REVIEWERS: ResponsibleReviewerDto[] = [
  { id: 'usr-ho-01', name: 'ปิยะชาติ ฝ่ายธุรกิจ สนญ.', email: 'piyachat.ho@deves.co.th', position: 'เจ้าหน้าที่ตรวจรับ สนญ.' },
  { id: 'usr-ho-02', name: 'รัตนา มั่นคง', email: 'ratana.m@deves.co.th', position: 'เจ้าหน้าที่ตรวจรับ สนญ.' },
  { id: 'usr-ho-03', name: 'สุรเชษฐ์ ใจตรง', email: 'surachet.j@deves.co.th', position: 'หัวหน้าส่วนตรวจรับ สนญ.' },
];

// ---------------------------------------------------------------- Credit Term (Source)

/** ชื่อ field ตามชีท Source ข้อ 17-23 */
export const SOURCE_CREDIT_FIELDS: { key: keyof SourceRegistrationDto; label: string }[] = [
  { key: 'creditTerm', label: 'Credit Term' },
  { key: 'creditTermMotor', label: 'Credit Term Motor' },
  { key: 'creditTermFire', label: 'Credit Term Fire' },
  { key: 'creditTermMisc', label: 'Credit Term Misc' },
  { key: 'creditTermCargo', label: 'Credit Term Cargo' },
  { key: 'creditTermMarine', label: 'Credit Term Marine' },
];

/** Credit Term เป็น free text: ถ้าเป็นตัวเลขล้วนให้ต่อท้าย "วัน" */
export const fmtTerm = (v?: string): string => {
  const s = (v || '').trim();
  if (!s) return '-';
  return /^\d+$/.test(s) ? `${s} วัน` : s;
};

// ---------------------------------------------------------------- วันที่

/** แปลง YYYY-MM-DD หรือ ISO เป็นวันที่ไทย เช่น 26 พ.ย. 69 */
export const fmtDateTh = (v?: string): string =>
  v
    ? new Date(v.length === 10 ? `${v}T00:00:00` : v).toLocaleDateString('th-TH', {
        day: 'numeric',
        month: 'short',
        year: '2-digit',
      })
    : '-';

/** วันที่แบบรายงาน Excel: วัน/เดือน/ปี พ.ศ. เช่น 22/3/2575 (รับ YYYY-MM-DD หรือ ISO) */
export const fmtDateBe = (v?: string): string => {
  if (!v) return '';
  const d = new Date(v.length === 10 ? `${v}T00:00:00` : v);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear() + 543}`;
};

export const todayIso = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** บวกวันแบบปฏิทิน (YYYY-MM-DD) */
export const addDaysIso = (iso: string, days: number): string => {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** ชื่อประเภทหลักทรัพย์ภาษาไทย */
export const COLLATERAL_LABELS_TH: Record<CollateralType, string> = {
  None: 'ไม่มีหลักทรัพย์',
  LandTitleDeed: 'หลักประกันอื่นๆ (โฉนดที่ดิน)',
  BankGuarantee: 'หนังสือค้ำประกันธนาคาร',
  CashDeposit: 'เงินสด',
  GovernmentBond: 'หลักประกันอื่นๆ (พันธบัตรรัฐบาล)',
  Other: 'หลักประกันอื่นๆ',
};

/** ป้ายช่องจำนวนเงินของหลักประกัน เปลี่ยนตามประเภท (ชื่อตาม Excel) */
export const collateralAmountLabel = (type?: CollateralType): string =>
  type === 'BankGuarantee'
    ? 'วงเงินค้ำประกัน'
    : type === 'CashDeposit'
    ? 'จำนวนเงินสดที่ใช้ค้ำประกัน'
    : 'มูลค่าประเมิน';

// ---------------------------------------------------------------- เส้นทางเอกสาร / เลขที่สัญญา

/** ครบกำหนด 30 / 90 วัน ตาม Excel: วันที่รับ + 1 วัน แล้วนับต่ออีก 30 / 90 วัน (= +31 / +91) */
export const LEGAL_DEADLINE_30_DAYS = 31;
export const LEGAL_DEADLINE_90_DAYS = 91;

/** เลขที่สัญญากลาง (ลำดับ/พ.ศ.) เช่น 0001/2569 */
export const formatCentralContractNo = (seq: number, buddhistYear: number): string =>
  `${String(seq).padStart(4, '0')}/${buddhistYear}`;

/** ประเภทสัญญาตาม Excel: นายหน้าบุคคลธรรมดา / นิติบุคคล (ตัวแทนบุคคลธรรมดาแสดงเป็นตัวแทน) */
export const contractTypeLabel = (agentType: 'Individual' | 'Corporate', accountType?: string): string => {
  if (agentType === 'Corporate') return 'นิติบุคคล';
  return accountType === 'AG' ? 'ตัวแทนบุคคลธรรมดา' : 'นายหน้าบุคคลธรรมดา';
};

/** แปลงรหัสธนาคาร (Agent ข้อ 25) เป็นชื่อธนาคาร เช่น KBANK -> ธนาคารกสิกรไทย */
export const bankNameFromCode = (code?: string): string => {
  if (!code) return '';
  const label = BANKS.find((b) => b.value === code)?.label;
  if (!label) return code;
  const parts = label.split(' - ');
  return parts.length > 1 ? parts.slice(1).join(' - ') : label;
};

export const isValidDocumentUrl = (url?: string): boolean =>
  /^https:\/\/[^\s/$.?#].[^\s]*$/i.test((url || '').trim());

/** เอกสารลิงก์ที่กรอกแล้ว (ตัดแถวว่างออก) */
export const filledLinkGroups = (groups?: DocumentLinkGroupDto[]): DocumentLinkGroupDto[] =>
  (groups || [])
    .map((g) => ({ ...g, links: g.links.filter((l) => (l.url || '').trim() !== '') }))
    .filter((g) => g.links.length > 0);

export const countDocumentLinks = (groups?: DocumentLinkGroupDto[]): number =>
  filledLinkGroups(groups).reduce((n, g) => n + g.links.length, 0);

// ---------------------------------------------------------------- Compliance

export type ScreeningVerdict = 'notScreened' | 'pass' | 'fail';

/** กฎบล็อก: AMLO = ไม่ผ่าน (ผู้ถูกกำหนด/Sanction) หรือ OIC = ไม่ผ่าน (บัญชีดำ/เพิกถอน) */
export const screeningVerdict = (record?: ComplianceRecordDto): ScreeningVerdict => {
  if (!record) return 'notScreened';
  if (record.amloStatus === 'DesignatedSanction' || record.oicBlacklistStatus === 'Found') return 'fail';
  return 'pass';
};

export const amloResultText = (record?: ComplianceRecordDto) => {
  if (!record) return { pass: undefined as boolean | undefined, text: 'ยังไม่ได้คัดกรอง' };
  if (record.amloStatus === 'DesignatedSanction')
    return { pass: false, text: 'ไม่ผ่าน: พบรายชื่อผู้ถูกกำหนด / มาตรการคว่ำบาตร' };
  if (record.amloStatus === 'PepOrange')
    return { pass: true, text: 'ผ่าน: พบสถานะผู้มีสถานภาพทางการเมือง (PEP) ต้องเสนอผู้บริหาร' };
  return { pass: true, text: 'ผ่าน: ไม่พบรายชื่อผู้ถูกกำหนด' };
};

export const oicResultText = (record?: ComplianceRecordDto) => {
  if (!record) return { pass: undefined as boolean | undefined, text: 'ยังไม่ได้คัดกรอง' };
  if (record.oicBlacklistStatus === 'Found')
    return { pass: false, text: 'ไม่ผ่าน: พบประวัติบัญชีดำ / ถูกเพิกถอนใบอนุญาต' };
  return { pass: true, text: 'ผ่าน: ใบอนุญาตถูกต้อง ไม่พบประวัติเพิกถอน' };
};

// ---------------------------------------------------------------- Reject Checklist

/** รายการข้อบกพร่องสำหรับ สนญ. ส่งกลับแก้ไข */
export const REJECT_CHECKLIST: string[] = [
  'ลิงก์เอกสารเปิดไม่ได้ หรือไม่มีสิทธิ์เข้าถึง',
  'ขาดเอกสารบังคับ',
  'เอกสารไม่ชัดเจน อ่านไม่ออก',
  'ข้อมูล Client ไม่ถูกต้องหรือไม่ครบ',
  'ข้อมูล Agent ไม่ถูกต้องหรือไม่ครบ',
  'ข้อมูล Source ไม่ถูกต้องหรือไม่ครบ',
  'ข้อมูลผู้ค้ำประกัน / หลักทรัพย์ไม่ครบ',
  'ข้อมูลไม่ตรงกับเอกสารแนบ',
];

/** รายการเอกสารขาดสำหรับการ Reject คู่ขนานของฝ่ายนิติกรรม */
export const LEGAL_REJECT_CHECKLIST: string[] = [
  'ขาดสัญญาแต่งตั้งตัวแทน/นายหน้าฉบับจริง (F-CM-018)',
  'ลายเซ็นคู่สัญญา / ผู้ค้ำประกันไม่ครบถ้วนหรือลงนามไม่ตรงบัตร',
  'ขาดหนังสือค้ำประกันธนาคาร (BG) / หลักประกันตัวจริง',
  'ขาดอากรแสตมป์ / เอกสารประกอบการลงนามนิติบุคคลไม่ครบ',
  'สำเนาบัตรประชาชน/ใบอนุญาต คปภ. ไม่ตรงกับต้นฉบับที่แนบ',
];

export const ACTIVE_TEMPORARY_LABEL_TH = 'เปิดขายชั่วคราว (อยู่ระหว่างตรวจสัญญา)';

export const LEGAL_REWORK_STAGE_LABELS_TH: Record<string, string> = {
  None: 'ปกติ',
  HoTriage: 'นิติกรรม Reject — รอ สนญ. พิจารณา (แก้เอง / ส่งกลับสาขา)',
  ReturnedToBranch: 'นิติกรรม Reject — ส่งกลับสาขาต้นทางแก้ไข',
  MdOptionalEscalation: 'รอ MD พิจารณาลงนามเพิ่มเติมหลังแก้ไข',
  PremiumConfirmPending: 'ผ่านแก้ไขแล้ว (ข้าม MD) — รอฝ่ายเบี้ยฯ ยืนยันส่งต่อนิติกรรม',
};

export const VISIBILITY_SCOPE_LABELS_TH: Record<string, string> = {
  OwnOnly: 'เห็นเฉพาะงานของตนเอง (ค่าเริ่มต้น BU สาขา)',
  SameBranchAllowed: 'เห็นงานทั้งหมดในสาขาเดียวกัน (ได้รับอนุญาต)',
  DepartmentHierarchy: 'เห็นงานทั้งหมดของฝ่ายตนเองและสาขาลูกข่าย',
  AssignedQueue: 'เห็นเฉพาะคำขอที่ส่งมาถึงคิวลงนามของตนเอง',
  Global: 'เห็นคิวงานและรายการติดตามทั้งระบบตามบทบาท',
};

export const CAPABILITY_LABELS_TH: Record<string, string> = {
  ViewWorklist: 'ดูรายการงาน',
  ViewSameBranch: 'เห็นงานในสาขาเดียวกัน (BU สาขา)',
  CreateIntake: 'สร้าง/ยื่นคำขอใหม่',
  ReviewHeadOffice: 'ตรวจรับเอกสาร สนญ.',
  TriageLegalReject: 'จัดการเคสนิติกรรม Reject (สนญ.)',
  EscalateMdOptional: 'เลือกเสนอลงนาม MD เพิ่มเติม',
  ApproveMd: 'ลงนามอนุมัติ (MD)',
  ProvisionAgentSource: 'อนุมัติเปิดรหัส Agent/Source (เบี้ย)',
  ConfirmReworkToLegal: 'ยืนยันรหัสเดิมส่งต่อนิติกรรม (เบี้ย)',
  VerifyLegalStartSla: 'บันทึกวันรับเอกสารจริง Start SLA / Archive',
  RejectLegalPhysical: 'Reject เอกสารนิติกรรม (แจ้งคู่ขนาน)',
  ViewSlaDashboard: 'ดู SLA Dashboard',
  ManageRoleMatrix: 'จัดการ Role Matrix & สร้าง Role ใหม่',
};

export const LDAP_DEPARTMENT_CATALOG: {
  departmentCode: string;
  departmentNameTh: string;
  branches: { branchCode: string; branchName: string }[];
}[] = [
  {
    departmentCode: 'DEPT-SALES-1',
    departmentNameTh: 'สายงานขายและพัฒนาตัวแทน 1 (ภาคกลาง/อีสาน)',
    branches: [
      { branchCode: '001', branchName: 'สาขาสีลม (สำนักงานใหญ่)' },
      { branchCode: '005', branchName: 'สาขาบางรัก' },
      { branchCode: '5Q', branchName: 'สาขาอุดรธานี' },
    ],
  },
  {
    departmentCode: 'DEPT-SALES-2',
    departmentNameTh: 'สายงานขายและพัฒนาตัวแทน 2 (ภาคเหนือ/ใต้)',
    branches: [
      { branchCode: '012', branchName: 'สาขาเชียงใหม่' },
      { branchCode: '10', branchName: 'สาขาหาดใหญ่' },
    ],
  },
];
