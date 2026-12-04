import {
  AgentApplicationDetailDto,
  ApplicationListItemDto,
  SlaDashboardMetricsDto,
  ApplicationStatus,
  IntakeOpeningDto,
  DocumentLinkGroupDto,
  NotificationEvent,
  ResponsibleReviewerDto,
  SlaDueType,
} from '../types/domain';
import {
  ACTIVE_TEMPORARY_LABEL_TH,
  HO_REVIEWERS,
  LEGAL_DEADLINE_30_DAYS,
  LEGAL_DEADLINE_90_DAYS,
  addDaysIso,
  formatCentralContractNo,
  todayIso,
} from './displayLabels';
import {
  applyBranchResubmitLegalReject,
  applyConfirmReworkAtPremium,
  applyHoTriageLegalReject,
  applyLegalPhysicalReceiptStartSla,
  applyLegalRejectParallel,
  applyMdExecutiveDecision,
  applyMdOptionalDecisionOnRework,
  applyProvisionProvisionalCodes,
  applyResubmitPostRework,
} from './workflowTransitions';
import { resetRoleMatrixState } from './permissionMatrix';

export const STATUS_LABELS_TH: Record<ApplicationStatus, string> = {
  Draft: 'แบบร่าง',
  // Submitted กับ PendingHeadOfficeReview แสดงเป็นสถานะเดียวกัน "รอตรวจสอบ"
  Submitted: 'รอตรวจสอบ',
  PendingHeadOfficeReview: 'รอตรวจสอบ',
  DeficiencyPendingBranch: 'ส่งกลับแก้ไข',
  PendingExecutiveApproval: 'รอผู้บริหารอนุมัติ',
  ExecutiveRejected: 'ไม่อนุมัติ (ยกเลิก)',
  ReviewPremium: 'รอฝ่ายบริหารจัดการเบี้ย',
  CoreAutoProvisioning: 'กำลังเปิดรหัสระบบหลัก',
  ActiveTemporary: ACTIVE_TEMPORARY_LABEL_TH,
  Suspended30D: 'ระงับสิทธิ์ชั่วคราว (เกินกำหนด SLA)',
  Terminated90D: 'ปิดรหัสถาวร (เกินกำหนด SLA สูงสุด)',
  ActivePermanent: 'เปิดขายถาวร (สัญญาครบถ้วน)',
  // ใช้เป็นผลการตรวจของฝ่ายบริหารเบี้ย
  Approved: 'Approved (กำลังสร้าง Agent / Source ที่ DEVES Master)',
  Active: 'เปิดใช้งาน',
  Rejected: 'Rejected (รอ สนญ. ตรวจซ้ำ)',
};

/** รายชื่อทดสอบ: ผลคัดกรองไม่ผ่าน (ใช้สาธิตกฎบล็อกการส่งต่อผู้บริหาร) */
const DEMO_AMLO_HIT_IDS = ['3100500777001'];
const DEMO_OIC_HIT_IDS = ['3100500777002'];


let MOCK_APPLICATIONS: AgentApplicationDetailDto[] = [
  {
    id: 'app-001-draft',
    applicationNumber: 'APP-20260830-0001',
    agentType: 'Individual',
    branchCode: '001',
    branchName: 'สำนักงานใหญ่ (Headquarters)',
    status: 'Draft',
    statusDisplayNameTh: STATUS_LABELS_TH['Draft'],
    requestedCreditLimit: 500000,
    paymentTermMotorDays: 30,
    paymentTermNonMotorDays: 45,
    createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    profile: {
      titleTh: 'นาย',
      firstNameTh: 'สมชาย',
      lastNameTh: 'ใจดีมั่นคง',
      firstNameEn: 'Somchai',
      lastNameEn: 'Jaidee',
      nationalIdOrTaxId: '1100400892348',
      dateOfBirth: '1985-05-15',
      phoneNumber: '0812345678',
      email: 'somchai.j@example.com',
      address: '123/45 ถนนรัชดาภิเษก แขวงดินแดง เขตดินแดง กรุงเทพฯ 10400',
      bankName: 'ธนาคารกสิกรไทย',
      bankAccountNumber: '0452345678',
      bankAccountName: 'นายสมชาย ใจดีมั่นคง',
      licenseNumber: 'AG-6701-0987',
      licenseExpiryDate: '2027-12-31',
    },
    guarantor: {
      titleTh: 'นาง',
      firstNameTh: 'สมศรี',
      lastNameTh: 'ใจดีมั่นคง',
      nationalId: '1100400022334',
      relationship: 'ภรรยา',
      employerName: 'บริษัท ทีพีเจ แอสเซท จำกัด',
      position: 'ผู้จัดการฝ่ายการเงิน',
      monthlySalary: 65000,
      contactPhone: '0898765432',
    },
    collateral: {
      type: 'LandTitleDeed',
      documentRefNumber: 'โฉนดที่ดิน 45892 อ.บางพลี',
      appraisedValue: 1200000,
      description: 'ที่ดินพร้อมสิ่งปลูกสร้าง 50 ตร.ว.',
    },
    attachments: [
      { id: 'att-1', fileName: 'id_card_somchai.pdf', fileSizeBytes: 1048576, contentType: 'application/pdf', documentType: 'IdCardCopy', uploadedAt: new Date().toISOString() },
      { id: 'att-2', fileName: 'bank_book_kbank.jpg', fileSizeBytes: 2048576, contentType: 'image/jpeg', documentType: 'BankBook', uploadedAt: new Date().toISOString() },
    ],
    syncTransactions: []
  },
  {
    id: 'app-002-submitted',
    applicationNumber: 'APP-20260830-0002',
    agentType: 'Individual',
    branchCode: '002',
    branchName: 'สาขาเชียงใหม่ (Chiang Mai)',
    status: 'Submitted',
    statusDisplayNameTh: STATUS_LABELS_TH['Submitted'],
    requestedCreditLimit: 300000,
    paymentTermMotorDays: 15,
    paymentTermNonMotorDays: 30,
    createdAt: new Date(Date.now() - 3600000 * 12).toISOString(),
    submittedAt: new Date(Date.now() - 3600000 * 10).toISOString(),
    profile: {
      titleTh: 'นางสาว',
      firstNameTh: 'พรทิพย์',
      lastNameTh: 'สง่างาม',
      nationalIdOrTaxId: '3501200045678',
      phoneNumber: '0861112233',
      email: 'porntip.s@example.com',
      address: '99/1 ถนนนิมมานเหมินท์ ต.สุเทพ อ.เมือง จ.เชียงใหม่ 50200',
      bankName: 'ธนาคารไทยพาณิชย์',
      bankAccountNumber: '4012349999',
      bankAccountName: 'น.ส. พรทิพย์ สง่างาม',
      licenseNumber: 'AG-6702-5544',
    },
    attachments: [
      { id: 'att-3', fileName: 'id_card_porntip.pdf', fileSizeBytes: 890000, contentType: 'application/pdf', documentType: 'IdCardCopy', uploadedAt: new Date().toISOString() }
    ],
    syncTransactions: []
  },
  {
    id: 'app-003-pending-approval',
    applicationNumber: 'APP-20260830-0003',
    agentType: 'Corporate',
    branchCode: '001',
    branchName: 'สำนักงานใหญ่ (Headquarters)',
    status: 'PendingExecutiveApproval',
    statusDisplayNameTh: STATUS_LABELS_TH['PendingExecutiveApproval'],
    requestedCreditLimit: 2000000,
    paymentTermMotorDays: 31,
    paymentTermNonMotorDays: 45,
    createdAt: new Date(Date.now() - 3600000 * 24).toISOString(),
    submittedAt: new Date(Date.now() - 3600000 * 20).toISOString(),
    profile: {
      titleTh: 'บจก.',
      firstNameTh: 'สยามอินชัวร์ อินชัวรันส์ โบรกเกอร์',
      lastNameTh: '(สำนักงานใหญ่)',
      nationalIdOrTaxId: '0105558099881',
      phoneNumber: '022345678',
      email: 'contact@siaminsure-broker.co.th',
      address: '888 อาคารสยามทาวเวอร์ ชั้น 18 ถนนสีลม เขตบางรัก กรุงเทพฯ 10500',
      bankName: 'ธนาคารกรุงเทพ',
      bankAccountNumber: '1010998877',
      bankAccountName: 'บจก. สยามอินชัวร์ อินชัวรันส์ โบรกเกอร์',
      licenseNumber: 'BR-6701-0012',
    },
    complianceRecord: {
      amloStatus: 'PepOrange',
      oicBlacklistStatus: 'Clear',
      requiresDirectorApproval: true,
      screenedAt: new Date(Date.now() - 3600000 * 18).toISOString(),
      screenedBy: 'ho.reviewer'
    },
    attachments: [
      { id: 'att-4', fileName: 'company_affidavit.pdf', fileSizeBytes: 3100000, contentType: 'application/pdf', documentType: 'CompanyAffidavit', uploadedAt: new Date().toISOString() },
      { id: 'att-5', fileName: 'director_id_card.pdf', fileSizeBytes: 1200000, contentType: 'application/pdf', documentType: 'IdCardCopy', uploadedAt: new Date().toISOString() }
    ],
    syncTransactions: []
  },
  {
    id: 'app-004-review-premium',
    applicationNumber: 'APP-20260830-0004',
    agentType: 'Individual',
    branchCode: '003',
    branchName: 'สาขาขอนแก่น (Khon Kaen)',
    status: 'ReviewPremium',
    statusDisplayNameTh: STATUS_LABELS_TH['ReviewPremium'],
    requestedCreditLimit: 1000000,
    approvedCreditLimit: 1000000,
    commissionPercentage: 18.0,
    paymentTermMotorDays: 30,
    paymentTermNonMotorDays: 45,
    createdAt: new Date(Date.now() - 3600000 * 48).toISOString(),
    profile: {
      titleTh: 'นาย',
      firstNameTh: 'เกียรติศักดิ์',
      lastNameTh: 'รุ่งเรืองกิจ',
      nationalIdOrTaxId: '1409900012345',
      phoneNumber: '0819998888',
      email: 'kiattisak.r@example.com',
      bankName: 'ธนาคารกรุงไทย',
      bankAccountNumber: '5012345678',
      bankAccountName: 'นายเกียรติศักดิ์ รุ่งเรืองกิจ',
      licenseNumber: 'AG-6703-1200',
    },
    complianceRecord: {
      amloStatus: 'Clear',
      oicBlacklistStatus: 'Clear',
      requiresDirectorApproval: false,
      screenedAt: new Date(Date.now() - 3600000 * 40).toISOString(),
      screenedBy: 'ho.reviewer'
    },
    attachments: [],
    syncTransactions: []
  },
  {
    id: 'app-005-active-temporary',
    applicationNumber: 'APP-20260830-0005',
    agentType: 'Individual',
    branchCode: '005',
    branchName: 'สาขาบางรัก (005)',
    createdById: 'usr-branch-01',
    createdByName: 'นารี (BU สาขาบางรัก - User A)',
    departmentCode: 'DEPT-SALES-1',
    hasMdSignedBefore: true,
    assignedMdId: 'usr-md-01',
    legalReworkStage: 'None',
    status: 'ActiveTemporary',
    statusDisplayNameTh: STATUS_LABELS_TH['ActiveTemporary'],
    requestedCreditLimit: 500000,
    approvedCreditLimit: 500000,
    commissionPercentage: 15.0,
    paymentTermMotorDays: 30,
    paymentTermNonMotorDays: 45,
    agentCode: 'AG202600015',
    sourceCode: 'SRC-B005-0015',
    unitExecutiveCode: 'UE-B005-01',
    // Pre-SLA: นิติกรรมยังไม่บันทึกวันรับเอกสารฉบับจริง
    legalReceivedAt: undefined,
    slaDueDate: undefined,
    sla30DayDeadline: undefined,
    sla90DayDeadline: undefined,
    slaDaysRemaining: undefined,
    createdAt: new Date(Date.now() - 86400000 * 6).toISOString(),
    profile: {
      titleTh: 'นาย',
      firstNameTh: 'ธนากร',
      lastNameTh: 'เจริญทรัพย์',
      nationalIdOrTaxId: '1100500098765',
      phoneNumber: '0854443322',
      email: 'thanakorn.c@example.com',
      bankName: 'ธนาคารกสิกรไทย',
      bankAccountNumber: '0331234567',
      bankAccountName: 'นายธนากร เจริญทรัพย์',
      licenseNumber: 'AG-6701-4455',
    },
    attachments: [],
    syncTransactions: [
      { id: 'sync-1', targetSystem: 'AS400', status: 'Success', completedAt: new Date(Date.now() - 86400000 * 6).toISOString() },
      { id: 'sync-2', targetSystem: 'APAR', status: 'Success', completedAt: new Date(Date.now() - 86400000 * 6).toISOString() },
      { id: 'sync-3', targetSystem: 'SAP', status: 'Success', completedAt: new Date(Date.now() - 86400000 * 6).toISOString() },
      { id: 'sync-4', targetSystem: 'PCSDIS', status: 'Success', completedAt: new Date(Date.now() - 86400000 * 6).toISOString() }
    ],
    physicalContractRecord: {
      status: 'Pending'
    }
  },
  {
    id: 'app-006-suspended-30d',
    applicationNumber: 'APP-20260830-0006',
    agentType: 'Individual',
    branchCode: '004',
    branchName: 'สาขาหาดใหญ่ (Hat Yai)',
    status: 'Suspended30D',
    statusDisplayNameTh: STATUS_LABELS_TH['Suspended30D'],
    requestedCreditLimit: 400000,
    approvedCreditLimit: 400000,
    commissionPercentage: 14.0,
    paymentTermMotorDays: 15,
    paymentTermNonMotorDays: 30,
    agentCode: 'AG202600008',
    sourceCode: 'SRC-B004-0008',
    unitExecutiveCode: 'UE-B004-01',
    // ฝ่ายเบี้ยระงับสิทธิ์ไปแล้ว (SLA 30) และตอนนี้ครบ SLA 90 รอฝ่ายเบี้ยพิจารณาปิดรหัสถาวร
    sla30DayDeadline: new Date(Date.now() - 86400000 * 62).toISOString(),
    sla90DayDeadline: new Date(Date.now() - 86400000 * 2).toISOString(),
    slaDaysRemaining: -62,
    suspendedAt: new Date(Date.now() - 86400000 * 61).toISOString(),
    suspensionReason: 'ฝ่ายบริหารจัดการเบี้ยระงับสิทธิ์ชั่วคราว: ครบ SLA 30 วัน ยังไม่ได้รับสัญญาตัวจริง',
    slaDue30NotifiedAt: new Date(Date.now() - 86400000 * 62).toISOString(),
    createdAt: new Date(Date.now() - 86400000 * 95).toISOString(),
    profile: {
      titleTh: 'นาย',
      firstNameTh: 'วิชาญ',
      lastNameTh: 'แซ่ลิ้ม',
      nationalIdOrTaxId: '1909800045612',
      phoneNumber: '0875556677',
      email: 'wichan.s@example.com',
      bankName: 'ธนาคารไทยพาณิชย์',
      bankAccountNumber: '5552341234',
      bankAccountName: 'นายวิชาญ แซ่ลิ้ม',
      licenseNumber: 'AG-6704-0033',
    },
    attachments: [],
    syncTransactions: [
      { id: 'sync-5', targetSystem: 'AS400', status: 'Success' },
      { id: 'sync-6', targetSystem: 'APAR', status: 'Success' },
      { id: 'sync-7', targetSystem: 'SAP', status: 'Success' },
      { id: 'sync-8', targetSystem: 'PCSDIS', status: 'Success' }
    ],
    physicalContractRecord: {
      status: 'Pending'
    }
  },
  {
    id: 'app-007-active-permanent',
    applicationNumber: 'APP-20260830-0007',
    agentType: 'Individual',
    branchCode: '001',
    branchName: 'สำนักงานใหญ่ (Headquarters)',
    status: 'ActivePermanent',
    statusDisplayNameTh: STATUS_LABELS_TH['ActivePermanent'],
    requestedCreditLimit: 1500000,
    approvedCreditLimit: 1500000,
    commissionPercentage: 18.0,
    paymentTermMotorDays: 30,
    paymentTermNonMotorDays: 45,
    agentCode: 'AG202600001',
    sourceCode: 'SRC-B001-0001',
    unitExecutiveCode: 'UE-B001-01',
    createdAt: new Date(Date.now() - 86400000 * 60).toISOString(),
    profile: {
      titleTh: 'นาย',
      firstNameTh: 'ประเสริฐ',
      lastNameTh: 'ศรีสวัสดิ์',
      nationalIdOrTaxId: '1100200055443',
      phoneNumber: '0818887766',
      email: 'prasert.s@example.com',
      bankName: 'ธนาคารกสิกรไทย',
      bankAccountNumber: '0981234567',
      bankAccountName: 'นายประเสริฐ ศรีสวัสดิ์',
      licenseNumber: 'AG-6701-0001',
    },
    attachments: [],
    syncTransactions: [],
    physicalContractRecord: {
      status: 'Archived',
      archiveBoxNumber: 'AGC-2026-0001',
      legalAuditorNotes: 'เอกสารสัญญาฉบับจริงพร้อมสำเนาบัตรและหลักค้ำประกันตรวจรับเรียบร้อย',
      receivedAtLegalAt: new Date(Date.now() - 86400000 * 45).toISOString()
    }
  },
  {
    // ใบสมัครทดสอบ: คัดกรองแล้ว ปปง. ไม่ผ่าน (สาธิตกฎบล็อก)
    id: 'app-008-amlo-hit',
    applicationNumber: 'APP-20260830-0008',
    agentType: 'Individual',
    branchCode: '002',
    branchName: 'สาขาเชียงใหม่ (Chiang Mai)',
    status: 'Submitted',
    statusDisplayNameTh: STATUS_LABELS_TH['Submitted'],
    requestedCreditLimit: 800000,
    paymentTermMotorDays: 30,
    paymentTermNonMotorDays: 45,
    createdAt: new Date(Date.now() - 3600000 * 30).toISOString(),
    submittedAt: new Date(Date.now() - 3600000 * 28).toISOString(),
    profile: {
      titleTh: 'นาย',
      firstNameTh: 'สมปอง',
      lastNameTh: 'ทดสอบรายชื่อ',
      nationalIdOrTaxId: '3100500777001',
      phoneNumber: '0891112222',
      email: 'sompong.t@example.com',
      address: '45 ถนนห้วยแก้ว ต.สุเทพ อ.เมือง จ.เชียงใหม่ 50200',
      bankName: 'ธนาคารกรุงไทย',
      bankAccountNumber: '6781234567',
      bankAccountName: 'นายสมปอง ทดสอบรายชื่อ',
      licenseNumber: 'AG-6702-7001',
    },
    attachments: [],
    syncTransactions: []
  },
  {
    // ใบสมัครทดสอบ: คัดกรองแล้ว คปภ. ไม่ผ่าน (สาธิตกฎบล็อก)
    id: 'app-009-oic-hit',
    applicationNumber: 'APP-20260830-0009',
    agentType: 'Individual',
    branchCode: '003',
    branchName: 'สาขาขอนแก่น (Khon Kaen)',
    status: 'Submitted',
    statusDisplayNameTh: STATUS_LABELS_TH['Submitted'],
    requestedCreditLimit: 350000,
    paymentTermMotorDays: 15,
    paymentTermNonMotorDays: 30,
    createdAt: new Date(Date.now() - 3600000 * 6).toISOString(),
    submittedAt: new Date(Date.now() - 3600000 * 5).toISOString(),
    profile: {
      titleTh: 'นางสาว',
      firstNameTh: 'มาลี',
      lastNameTh: 'ทดสอบใบอนุญาต',
      nationalIdOrTaxId: '3100500777002',
      phoneNumber: '0893334444',
      email: 'malee.t@example.com',
      address: '12 ถนนมิตรภาพ ต.ในเมือง อ.เมือง จ.ขอนแก่น 40000',
      bankName: 'ธนาคารไทยพาณิชย์',
      bankAccountNumber: '4561237890',
      bankAccountName: 'น.ส. มาลี ทดสอบใบอนุญาต',
      licenseNumber: 'AG-6703-7002',
    },
    attachments: [],
    syncTransactions: []
  }
];

// ============================================================================
// ข้อมูลตัวอย่าง Client / Agent / Source สำหรับใบสมัครชุดเริ่มต้น
// สร้างจาก profile เดิม เพื่อให้ทุกหน้าจอมีข้อมูล 3 ส่วนนี้แสดงตอน demo
// ============================================================================

const BRANCH_MAP: Record<string, string> = { '001': '000', '002': '201', '003': '301', '004': '401' };
const AREA_MAP: Record<string, string> = { '000': 'BKK', '201': 'NTH', '301': 'NE', '401': 'STH' };
const BANK_MAP: Record<string, string> = {
  'ธนาคารกสิกรไทย': 'KBANK',
  'ธนาคารไทยพาณิชย์': 'SCB',
  'ธนาคารกรุงเทพ': 'BBL',
  'ธนาคารกรุงไทย': 'KTB',
  'ธนาคารกรุงศรีอยุธยา': 'BAY',
  'ธนาคารทหารไทยธนชาต': 'TTB',
};

const deriveSeedOpening = (app: AgentApplicationDetailDto): IntakeOpeningDto => {
  const p = app.profile;
  const isCorp = app.agentType === 'Corporate';
  const branch = BRANCH_MAP[app.branchCode] || '000';
  const effective = app.createdAt.slice(0, 10);
  const accountType = isCorp ? 'BR' : 'AG';
  const [addressNo, ...addressRest] = (p.address || '').split(' ');
  const isProvisioned = Boolean(app.agentCode);

  return {
    clientMode: 'create',
    agentMode: 'create',
    client: {
      clientType: isCorp ? 'Corporate' : 'Personal',
      clientNo: isProvisioned ? `CL-${app.agentCode!.slice(-7)}` : undefined,
      branchCode: branch,
      clientStatus: 'Active',
      effectiveDate: effective,
      corporateRegistrationNo: isCorp ? p.nationalIdOrTaxId : undefined,
      companyNameTh: isCorp ? p.firstNameTh : undefined,
      nationalId: isCorp ? undefined : p.nationalIdOrTaxId,
      titleTh: p.titleTh,
      firstNameTh: isCorp ? undefined : p.firstNameTh,
      lastNameTh: isCorp ? undefined : p.lastNameTh,
      birthDate: isCorp ? undefined : p.dateOfBirth || '1985-01-01',
      gender: isCorp ? undefined : p.titleTh === 'นาย' ? 'ชาย' : 'หญิง',
      maritalStatus: isCorp ? undefined : 'โสด',
      nationality: isCorp ? undefined : 'ไทย',
      nameFormat: isCorp ? undefined : 'GNS',
      companyDoctor: isCorp ? undefined : '-',
      country: 'TH',
      language: 'Thai',
      phone1: p.phoneNumber,
      addressNo: addressNo || '-',
      road: addressRest.join(' ') || undefined,
    },
    agent: {
      agentNo: app.agentCode,
      accountType,
      agentGroup: isCorp ? 'G4' : 'G1',
      effectiveDate: effective,
      titleCategory: isCorp ? 'นิติบุคคล' : 'บุคคลธรรมดา',
      titleTh: p.titleTh,
      firstNameTh: p.firstNameTh,
      lastNameTh: isCorp ? '' : p.lastNameTh,
      branchCode: branch,
      taxPayerNo: p.nationalIdOrTaxId,
      daysCredit: '30',
      statementRequired: 'Y',
      distributionChannel: accountType,
      renewalList: 'Y',
      settlementBasis: 'Gross',
      email: p.email,
      status: 'Active',
      terminated: 'N',
      agentLicenceNo: p.licenseNumber,
      reportingLevel: 'L1',
      bank: BANK_MAP[p.bankName || ''] || 'KBANK',
      bankAccountNo: p.bankAccountNumber,
      bankAccountName: p.bankAccountName,
      branchAgent: app.branchName,
      statementOs: 'Y',
      dbNoteToAgent: 'N',
      area: AREA_MAP[branch] || 'BKK',
      sourceOfBusiness: isCorp ? 'BROKER' : 'AGENT',
      creditLimit: app.requestedCreditLimit,
      licenceExpiryDate: p.licenseExpiryDate,
      departmentCode: isCorp ? 'D05' : 'D04',
    },
    source: {
      sourceGroup: isCorp ? 'S2' : 'S1',
      sourceType: accountType,
      sourceDataStatus: 'Active',
      effectiveDate: effective,
      titleCategory: isCorp ? 'Corporate' : 'Personal',
      titleOrStaffCode: p.titleTh,
      firstName: p.firstNameTh,
      lastName: isCorp ? '' : p.lastNameTh,
      branchCode: branch,
      handle: branch === '000' ? 'H03' : 'H02',
      departmentCode: isCorp ? 'D05' : 'D04',
      requestingDepartment: 'D01',
      oicChannel: isCorp ? 'OIC-BR' : 'OIC-AG',
      companyChannel: isCorp ? 'C-BR' : 'C-AG',
      status: 'ใช้งาน',
      creditLimit: app.requestedCreditLimit,
      creditTerm: String(app.paymentTermMotorDays),
      creditTermMotor: String(app.paymentTermMotorDays),
      creditTermFire: String(app.paymentTermNonMotorDays),
      creditTermMisc: String(app.paymentTermNonMotorDays),
      creditTermCargo: String(app.paymentTermNonMotorDays),
      creditTermMarine: String(app.paymentTermNonMotorDays),
      brokerLicence: isCorp ? 'HasLicence' : 'NoLicence',
      licenceTitleTh: isCorp ? p.titleTh : undefined,
      licenceFullNameTh: isCorp ? p.firstNameTh : undefined,
      brokerLicenceNo: isCorp ? p.licenseNumber : undefined,
      brokerType: isCorp ? 'B-CORP' : undefined,
      phoneNumber: p.phoneNumber,
      email: p.email,
      addressLine1: p.address,
    },
  };
};

/** ลิงก์เอกสารตัวอย่างบน SharePoint สำหรับใบสมัครชุดเริ่มต้น */
const deriveSeedDocumentLinks = (app: AgentApplicationDetailDto): DocumentLinkGroupDto[] => {
  const base = `https://dvsins.sharepoint.com/sites/AgentDocuments/Shared%20Documents/${app.applicationNumber}`;
  const fromFiles = app.attachments.map((att, i) => ({
    id: `lnk-${app.id}-${i}`,
    title: att.documentType,
    url: `${base}/${encodeURIComponent(att.fileName)}`,
  }));
  const links =
    fromFiles.length > 0
      ? fromFiles
      : [
          { id: `lnk-${app.id}-a`, title: 'สำเนาบัตรประจำตัวประชาชน', url: `${base}/ID_Card.pdf` },
          { id: `lnk-${app.id}-b`, title: 'สำเนาหน้าสมุดเงินฝากธนาคาร', url: `${base}/Bank_Book.pdf` },
        ];
  const groups: DocumentLinkGroupDto[] = [{ id: `grp-${app.id}-main`, header: 'เอกสารแนบ', links }];
  if (app.guarantor) {
    groups.push({
      id: `grp-${app.id}-guarantor`,
      header: 'เอกสารผู้ค้ำประกัน',
      links: [{ id: `lnk-${app.id}-g`, title: 'สำเนาบัตรประชาชนผู้ค้ำประกัน', url: `${base}/Guarantor_ID.pdf` }],
    });
  }
  return groups;
};

MOCK_APPLICATIONS.forEach((app) => {
  if (!app.opening) app.opening = deriveSeedOpening(app);
  if (!app.documentLinks) app.documentLinks = deriveSeedDocumentLinks(app);
  if (!app.submittedAt && app.status !== 'Draft') app.submittedAt = app.createdAt;
  // ผลคัดกรองของใบสมัครทดสอบ
  if (DEMO_AMLO_HIT_IDS.includes(app.profile.nationalIdOrTaxId) || DEMO_OIC_HIT_IDS.includes(app.profile.nationalIdOrTaxId)) {
    app.complianceRecord = {
      amloStatus: DEMO_AMLO_HIT_IDS.includes(app.profile.nationalIdOrTaxId) ? 'DesignatedSanction' : 'Clear',
      oicBlacklistStatus: DEMO_OIC_HIT_IDS.includes(app.profile.nationalIdOrTaxId) ? 'Found' : 'Clear',
      requiresDirectorApproval: false,
      screenedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
      screenedBy: 'ho.reviewer',
    };
  }
});

// ---------------------------------------------------------------- รอบ 4: ผู้ค้ำหลายคน ผู้รับผิดชอบ วันที่เส้นทางเอกสาร

const isoDaysAgo = (n: number) => new Date(Date.now() - 86400000 * n).toISOString().slice(0, 10);

MOCK_APPLICATIONS.forEach((app, i) => {
  // ผู้ค้ำ: แปลงผู้ค้ำคนเดียวเป็นรายการ
  if (!app.guarantors) {
    app.guarantors = app.guarantor
      ? [{ guarantorGroup: 'PrivateEmployee', liabilityLimit: app.requestedCreditLimit, ...app.guarantor }]
      : [];
  }
  // ผู้รับผิดชอบ สนญ.
  if (!app.responsibleReviewer && app.status !== 'Draft') {
    app.responsibleReviewer = HO_REVIEWERS[i % HO_REVIEWERS.length];
  }
  if (!app.notificationLog) app.notificationLog = [];
});

const seed = (id: string, fn: (a: AgentApplicationDetailDto) => void) => {
  const a = MOCK_APPLICATIONS.find((x) => x.id === id);
  if (a) fn(a);
};

seed('app-001-draft', (a) => {
  a.guarantors = [
    { ...a.guarantors![0], guarantorGroup: 'PrivateEmployee', liabilityLimit: 300000, remark: 'ภรรยา ทำงานบริษัทเอกชน 8 ปี' },
    {
      titleTh: 'นาย',
      firstNameTh: 'สมศักดิ์',
      lastNameTh: 'ใจดีมั่นคง',
      nationalId: '1100400033445',
      relationship: 'พี่น้อง',
      guarantorGroup: 'BusinessOwner',
      liabilityLimit: 200000,
      contactPhone: '0811112233',
      remark: 'เจ้าของร้านวัสดุก่อสร้าง',
    },
  ];
  a.guarantor = a.guarantors[0];
  if (a.collateral) a.collateral.remark = 'ที่ดินปลอดภาระจำนอง';
});

seed('app-005-active-temporary', (a) => {
  a.documentTracking = { premiumReceivedAt: isoDaysAgo(6), premiumSentToLegalAt: isoDaysAgo(3) };
});

seed('app-006-suspended-30d', (a) => {
  a.documentTracking = { premiumReceivedAt: isoDaysAgo(93), premiumSentToLegalAt: isoDaysAgo(91) };
});

// ใบสมัครทดสอบ: ครบ SLA 30 วันแล้ว ยังเปิดขายชั่วคราว รอฝ่ายเบี้ยพิจารณาระงับสิทธิ์
{
  const base = MOCK_APPLICATIONS.find((x) => x.id === 'app-005-active-temporary');
  if (base && !MOCK_APPLICATIONS.some((x) => x.id === 'app-010-sla30-due')) {
    const a: AgentApplicationDetailDto = JSON.parse(JSON.stringify(base));
    a.id = 'app-010-sla30-due';
    a.applicationNumber = 'APP-20260830-0010';
    a.branchCode = '002';
    a.branchName = 'สาขาเชียงใหม่ (Chiang Mai)';
    a.agentCode = 'AG202600021';
    a.sourceCode = 'SRC-B002-0021';
    a.createdAt = new Date(Date.now() - 86400000 * 40).toISOString();
    a.submittedAt = a.createdAt;
    a.sla30DayDeadline = new Date(Date.now() - 86400000 * 3).toISOString();
    a.sla90DayDeadline = new Date(Date.now() + 86400000 * 57).toISOString();
    a.slaDaysRemaining = -3;
    a.profile = {
      ...a.profile,
      titleTh: 'นางสาว',
      firstNameTh: 'ปิยะนุช',
      lastNameTh: 'ศรีสวัสดิ์',
      nationalIdOrTaxId: '1509900123457',
      phoneNumber: '0812223344',
      email: 'piyanuch.s@example.com',
      bankAccountName: 'นางสาวปิยะนุช ศรีสวัสดิ์',
    };
    if (a.opening) {
      a.opening.agent.firstNameTh = 'ปิยะนุช';
      a.opening.agent.lastNameTh = 'ศรีสวัสดิ์';
    }
    a.documentTracking = {
      buSentToPmAt: isoDaysAgo(38),
      premiumReceivedAt: isoDaysAgo(37),
      premiumSentToLegalAt: isoDaysAgo(34),
    };
    a.premiumDecisionAt = new Date(Date.now() - 86400000 * 36).toISOString();
    a.notificationLog = [];
    a.documentLinks = (a.documentLinks || []).map((g) => ({
      ...g,
      links: g.links.map((l) => ({ ...l, url: l.url.replace('APP-20260830-0005', 'APP-20260830-0010') })),
    }));
    MOCK_APPLICATIONS.push(a);
  }
}

seed('app-007-active-permanent', (a) => {
  a.documentTracking = {
    premiumReceivedAt: isoDaysAgo(58),
    premiumSentToLegalAt: isoDaysAgo(55),
    legalReceivedAt: isoDaysAgo(50),
    legalDecisionAt: isoDaysAgo(45),
    legalDecision: 'Passed',
  };
  if (a.physicalContractRecord) {
    a.physicalContractRecord.contractNumber = 'B7O-2-0001-69';
    a.physicalContractRecord.archiveBoxNumber = 'B7O-2-0001-69';
    a.physicalContractRecord.contractStatus = 'Active';
  }
  a.documentTracking = {
    ...a.documentTracking,
    buSentToPmAt: isoDaysAgo(60),
    legalLatestReceivedAt: isoDaysAgo(47),
    legalCorrectionDates: [isoDaysAgo(48)],
  };
  a.premiumDecisionAt = new Date(Date.now() - 86400000 * 59).toISOString();
});

// ---------------------------------------------------------------- รอบ 5: ฟิลด์ตาม "ร่างรายงาน EXCEL" (เลขที่สัญญากลาง ฝ่าย ผู้ค้ำ หลักประกัน)

const SEED_DEPARTMENTS: Record<string, string> = {
  'app-001-draft': 'ธุรกิจสาขาฯ',
  'app-002-submitted': 'ธุรกิจนายหน้า',
  'app-003-pending-approval': 'ธุรกิจสาขาฯ',
  'app-004-review-premium': 'ธุรกิจตัวแทน',
  'app-005-active-temporary': 'ธุรกิจสาขาฯ',
  'app-006-suspended-30d': 'ธุรกิจสถาบันการเงิน',
  'app-010-sla30-due': 'ธุรกิจตัวแทน',
  'app-007-active-permanent': 'ธุรกิจสาขาฯ',
  'app-008-amlo-hit': 'ธุรกิจสาขาฯ',
  'app-009-oic-hit': 'ธุรกิจนายหน้า',
};

MOCK_APPLICATIONS.forEach((app) => {
  const dept = SEED_DEPARTMENTS[app.id] || 'ธุรกิจสาขาฯ';
  if (!app.submittingDepartment) app.submittingDepartment = dept;
  if (!app.submittingBranchName && dept === 'ธุรกิจสาขาฯ') app.submittingBranchName = app.branchName;
  if (!app.createdById) app.createdById = 'usr-branch-01';
  if (!app.departmentCode) {
    app.departmentCode = ['012', '10', '004'].includes(app.branchCode) ? 'DEPT-SALES-2' : 'DEPT-SALES-1';
  }
  if (app.branchCode === '001' && app.id !== 'app-007-active-permanent') {
    app.branchCode = '005';
    app.branchName = 'สาขาบางรัก (005)';
  }
});

// เพิ่ม Seed Cases ครบ Role Visibility, Legal Reject Parallel Rework + Bypass MD, และ Active vs Pre-SLA (v6)
{
  const seedBaseProfile = MOCK_APPLICATIONS[1]?.profile || MOCK_APPLICATIONS[0].profile;
  const nowIsoStr = new Date().toISOString();
  const extraSeeds: AgentApplicationDetailDto[] = [
    {
      id: 'app-009-branch-peer',
      applicationNumber: 'APP-20261204-0009',
      agentType: 'Individual',
      branchCode: '005',
      branchName: 'สาขาบางรัก (005)',
      createdById: 'usr-branch-02',
      createdByName: 'วีระ (BU สาขาบางรัก - User B)',
      departmentCode: 'DEPT-SALES-1',
      status: 'Submitted',
      statusDisplayNameTh: STATUS_LABELS_TH['Submitted'],
      requestedCreditLimit: 350000,
      paymentTermMotorDays: 30,
      paymentTermNonMotorDays: 45,
      createdAt: new Date(Date.now() - 86400000 * 1).toISOString(),
      submittedAt: new Date(Date.now() - 3600000 * 4).toISOString(),
      profile: {
        ...seedBaseProfile,
        titleTh: 'นาย',
        firstNameTh: 'วีระชัย',
        lastNameTh: 'ร่วมสาขาบางรัก',
        nationalIdOrTaxId: '1100500112239',
      },
      attachments: [],
      syncTransactions: [],
      documentTracking: {},
    },
    {
      id: 'app-010-north-cm',
      applicationNumber: 'APP-20261204-0010',
      agentType: 'Corporate',
      branchCode: '012',
      branchName: 'สาขาเชียงใหม่ (012)',
      createdById: 'usr-branch-03',
      createdByName: 'ธนา (BU สาขาเชียงใหม่)',
      departmentCode: 'DEPT-SALES-2',
      status: 'PendingHeadOfficeReview',
      statusDisplayNameTh: STATUS_LABELS_TH['PendingHeadOfficeReview'],
      requestedCreditLimit: 800000,
      paymentTermMotorDays: 30,
      paymentTermNonMotorDays: 45,
      createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      submittedAt: new Date(Date.now() - 86400000 * 1).toISOString(),
      profile: {
        ...seedBaseProfile,
        titleTh: 'บริษัท',
        firstNameTh: 'ล้านนาประกันภัยโบรกเกอร์',
        lastNameTh: 'จำกัด',
        nationalIdOrTaxId: '0505561001234',
      },
      attachments: [],
      syncTransactions: [],
      documentTracking: {},
    },
    {
      id: 'app-011-legal-reject-rework',
      applicationNumber: 'APP-20261204-0011',
      agentType: 'Individual',
      branchCode: '005',
      branchName: 'สาขาบางรัก (005)',
      createdById: 'usr-branch-01',
      createdByName: 'นารี (BU สาขาบางรัก - User A)',
      departmentCode: 'DEPT-SALES-1',
      status: 'ActiveTemporary',
      statusDisplayNameTh: STATUS_LABELS_TH['ActiveTemporary'],
      requestedCreditLimit: 600000,
      approvedCreditLimit: 600000,
      commissionPercentage: 15,
      paymentTermMotorDays: 30,
      paymentTermNonMotorDays: 45,
      agentCode: 'AG20268801',
      sourceCode: 'SRC-B005-8801',
      hasMdSignedBefore: true,
      mdSignedAt: new Date(Date.now() - 86400000 * 10).toISOString(),
      assignedMdId: 'usr-md-01',
      legalReworkStage: 'HoTriage',
      reworkRoundCount: 1,
      legalRejectNotifiedPremiumAt: nowIsoStr,
      legalRejectNotifiedHoAt: nowIsoStr,
      legalRejectMissingDocs: [
        'ขาดสัญญาแต่งตั้งตัวแทน/นายหน้าฉบับจริง (F-CM-018)',
        'ลายเซ็นคู่สัญญา / ผู้ค้ำประกันไม่ครบถ้วนหรือลงนามไม่ตรงบัตร',
      ],
      legalRejectRemarks: 'ขาดลายเซ็นผู้ค้ำประกันหน้า 3 — นิติกรรมแจ้งคู่ขนานเบี้ย + สนญ.',
      legalRejectReason: 'ขาดลายเซ็นผู้ค้ำประกันหน้า 3',
      legalReceivedAt: undefined,
      slaDueDate: undefined,
      createdAt: new Date(Date.now() - 86400000 * 12).toISOString(),
      profile: {
        ...seedBaseProfile,
        titleTh: 'นาง',
        firstNameTh: 'พิมพา',
        lastNameTh: 'นิติกรรมรีเจค',
        nationalIdOrTaxId: '1100500998877',
      },
      attachments: [],
      documentTracking: {
        premiumReceivedAt: isoDaysAgo(5),
        premiumSentToLegalAt: isoDaysAgo(3),
        legalDecision: 'Rejected',
        legalDecisionAt: isoDaysAgo(1),
        legalCorrectionDates: [isoDaysAgo(1)],
      },
      physicalContractRecord: { status: 'Pending' },
      syncTransactions: [{ id: 'sync-rw-1', targetSystem: 'Deves Master', status: 'Success' }],
    },
    {
      id: 'app-012-sla-counting',
      applicationNumber: 'APP-20261204-0012',
      agentType: 'Individual',
      branchCode: '005',
      branchName: 'สาขาบางรัก (005)',
      createdById: 'usr-branch-01',
      createdByName: 'นารี (BU สาขาบางรัก - User A)',
      departmentCode: 'DEPT-SALES-1',
      status: 'ActiveTemporary',
      statusDisplayNameTh: STATUS_LABELS_TH['ActiveTemporary'],
      requestedCreditLimit: 450000,
      approvedCreditLimit: 450000,
      commissionPercentage: 15,
      paymentTermMotorDays: 30,
      paymentTermNonMotorDays: 45,
      agentCode: 'AG20267701',
      sourceCode: 'SRC-B005-7701',
      hasMdSignedBefore: true,
      assignedMdId: 'usr-md-01',
      legalReworkStage: 'None',
      legalReceivedAt: isoDaysAgo(26),
      slaTargetDays: 31,
      slaDueDate: `${addDaysIso(isoDaysAgo(26), LEGAL_DEADLINE_30_DAYS)}T23:59:59`,
      sla30DayDeadline: `${addDaysIso(isoDaysAgo(26), LEGAL_DEADLINE_30_DAYS)}T23:59:59`,
      sla90DayDeadline: `${addDaysIso(isoDaysAgo(26), LEGAL_DEADLINE_90_DAYS)}T23:59:59`,
      createdAt: new Date(Date.now() - 86400000 * 30).toISOString(),
      profile: {
        ...seedBaseProfile,
        titleTh: 'นาย',
        firstNameTh: 'กฤตภาส',
        lastNameTh: 'เริ่มนับเอสแอลเอ',
        nationalIdOrTaxId: '1100500776655',
      },
      attachments: [],
      documentTracking: {
        premiumReceivedAt: isoDaysAgo(28),
        premiumSentToLegalAt: isoDaysAgo(27),
        legalReceivedAt: isoDaysAgo(26),
      },
      physicalContractRecord: { status: 'Pending' },
      syncTransactions: [{ id: 'sync-sla-1', targetSystem: 'Deves Master', status: 'Success' }],
    },
  ];
  for (const s of extraSeeds) {
    if (!MOCK_APPLICATIONS.some((x) => x.id === s.id)) {
      MOCK_APPLICATIONS.push(s);
    }
  }
}

// เลขที่สัญญากลาง: รันตามลำดับการยื่นใบสมัครในปี (ข้ามแบบร่าง)
{
  const year = new Date().getFullYear() + 543;
  [...MOCK_APPLICATIONS]
    .filter((a) => a.status !== 'Draft')
    .sort((a, b) => new Date(a.submittedAt || a.createdAt).getTime() - new Date(b.submittedAt || b.createdAt).getTime())
    .forEach((a, i) => {
      if (!a.centralContractNo) a.centralContractNo = formatCentralContractNo(i + 1, year);
    });
}

seed('app-001-draft', (a) => {
  a.guarantors = (a.guarantors || []).map((g, i) =>
    i === 0
      ? { ...g, idCardExpiryDate: '2032-03-22' }
      : { ...g, idCardExpiryDate: '2030-08-14' }
  );
  a.guarantor = a.guarantors[0];
});

seed('app-003-pending-approval', (a) => {
  a.guarantors = [
    {
      titleTh: 'นาย',
      firstNameTh: 'วิชัย',
      lastNameTh: 'รักษ์ราชการ',
      nationalId: '1100400044556',
      relationship: 'พี่น้อง',
      guarantorGroup: 'GovernmentOfficer',
      liabilityLimit: 200000,
      idCardExpiryDate: '2031-05-13',
      officialCardNo: '1986/2565',
      officialCardExpiryDate: '2032-05-13',
    },
  ];
  a.guarantor = a.guarantors[0];
  a.collateral = {
    type: 'BankGuarantee',
    documentRefNumber: 'BG-2026-00123',
    appraisedValue: 100000,
    issuingBank: 'SCB',
    issuingBranch: 'สาขาสีลม',
    expiryDate: '2027-04-22',
  };
});

seed('app-004-review-premium', (a) => {
  a.collateral = { type: 'CashDeposit', appraisedValue: 50000, remark: 'โอนเข้าบัญชีบริษัท' };
});

seed('app-005-active-temporary', (a) => {
  a.documentTracking = { ...a.documentTracking, buSentToPmAt: isoDaysAgo(8) };
  a.premiumDecisionAt = new Date(Date.now() - 86400000 * 6).toISOString();
});

seed('app-006-suspended-30d', (a) => {
  a.documentTracking = { ...a.documentTracking, buSentToPmAt: isoDaysAgo(95) };
  a.premiumDecisionAt = new Date(Date.now() - 86400000 * 94).toISOString();
  a.guarantors = [];
  a.guarantor = undefined;
  a.collateral = { type: 'None', waivedByInternalMemo: true };
});

// ============================================================================
// เก็บข้อมูล demo ไว้ใน localStorage เพื่อไม่ให้หายเมื่อกด Refresh
// (v3: ผู้ค้ำหลายคน ผู้รับผิดชอบ อีเมลแจ้งเตือน และวันที่เส้นทางเอกสาร)
// ============================================================================

const DEMO_STORAGE_KEY = 'mab_demo_applications_v6';
const SEED_APPLICATIONS: AgentApplicationDetailDto[] = JSON.parse(JSON.stringify(MOCK_APPLICATIONS));

const canUseStorage = () => typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';

const loadDemoData = () => {
  if (!canUseStorage()) return;
  try {
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) MOCK_APPLICATIONS = parsed;
  } catch {
    // ข้อมูลเสีย ใช้ชุดเริ่มต้นแทน
  }
};

const saveDemoData = () => {
  if (!canUseStorage()) return;
  try {
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(MOCK_APPLICATIONS));
  } catch {
    // พื้นที่เต็มหรือถูกปิด ใช้งานต่อได้แต่ข้อมูลจะหายเมื่อ Refresh
  }
};

/** คืนข้อมูล demo เป็นชุดเริ่มต้นและล้างข้อมูลที่บันทึกไว้ */
export const resetDemoData = () => {
  MOCK_APPLICATIONS = JSON.parse(JSON.stringify(SEED_APPLICATIONS));
  resetRoleMatrixState();
  if (canUseStorage()) {
    try {
      window.localStorage.removeItem(DEMO_STORAGE_KEY);
      window.localStorage.removeItem('mab_demo_applications_v1');
      window.localStorage.removeItem('mab_demo_applications_v2');
      window.localStorage.removeItem('mab_demo_applications_v3');
      window.localStorage.removeItem('mab_demo_applications_v4');
      window.localStorage.removeItem('mab_demo_applications_v5');
      window.localStorage.removeItem('agent_broker_intake_draft');
    } catch {
      // ignore
    }
  }
};

loadDemoData();

/**
 * Sanction Blocking Rule: ต้องคัดกรองแล้ว และ AMLO / OIC ต้องไม่ "ไม่ผ่าน"
 * จึงจะส่งต่อผู้บริหารได้
 */
const assertScreeningPassed = (app: AgentApplicationDetailDto) => {
  const rec = app.complianceRecord;
  if (!rec) throw new Error('ยังไม่ได้คัดกรอง ปปง./คปภ. กรุณากดคัดกรองก่อนส่งต่อผู้บริหาร');
  if (rec.amloStatus === 'DesignatedSanction' || rec.oicBlacklistStatus === 'Found') {
    throw new Error('ผลคัดกรอง ปปง./คปภ. ไม่ผ่าน ระบบบล็อกการส่งต่อผู้บริหารตามกฎหมายป้องกันการฟอกเงิน');
  }
};

const setStatus = (app: AgentApplicationDetailDto, status: ApplicationStatus) => {
  app.status = status;
  app.statusDisplayNameTh = STATUS_LABELS_TH[status];
  app.updatedAt = new Date().toISOString();
};

/** อีเมลแจ้งเตือนถึงผู้รับผิดชอบใบคำขอ (จำลอง: บันทึกลงประวัติ ไม่ได้ส่งจริง) */
const notify = (app: AgentApplicationDetailDto, event: NotificationEvent, subject: string, detail?: string) => {
  const to = app.responsibleReviewer;
  if (!to) return;
  app.notificationLog = [
    {
      id: `ntf-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      event,
      to: to.email,
      toName: to.name,
      subject: `[${app.applicationNumber}] ${subject}`,
      detail,
      sentAt: new Date().toISOString(),
    },
    ...(app.notificationLog || []),
  ];
};

/** ผู้รับแจ้งเตือนเมื่อครบ SLA: สำนักนิติกรรม และฝ่ายบริหารจัดการเบี้ย (อีเมลกลางจำลอง) */
export const SLA_ALERT_RECIPIENTS = [
  { name: 'สำนักนิติกรรม', email: 'legal.office@deves.co.th' },
  { name: 'ฝ่ายบริหารจัดการเบี้ย', email: 'premium.mgmt@deves.co.th' },
];

const notifySlaTeams = (app: AgentApplicationDetailDto, event: NotificationEvent, subject: string, detail?: string) => {
  const now = new Date().toISOString();
  app.notificationLog = [
    ...SLA_ALERT_RECIPIENTS.map((r, i) => ({
      id: `ntf-${Date.now()}-${i}-${Math.floor(Math.random() * 1000)}`,
      event,
      to: r.email,
      toName: r.name,
      subject: `[${app.applicationNumber}] ${subject}`,
      detail,
      sentAt: now,
    })),
    ...(app.notificationLog || []),
  ];
};

/**
 * รายการที่ครบ SLA และรอฝ่ายบริหารจัดการเบี้ยดำเนินการ (ระบบไม่ระงับ / ปิดรหัสเอง)
 * - SLA90: ยังเปิดขายชั่วคราวหรือถูกระงับอยู่ และเลยวันครบกำหนด 90 วัน
 * - SLA30: ยังเปิดขายชั่วคราว และเลยวันครบกำหนด 30 วัน
 * นิติกรรมตรวจผ่านแล้ว (บันทึกจัดเก็บ) ไม่นับว่าครบ SLA
 */
const slaDueOf = (app: AgentApplicationDetailDto): SlaDueType | undefined => {
  if (app.documentTracking?.legalDecision === 'Passed') return undefined;
  if (!app.legalReceivedAt && !app.documentTracking?.legalReceivedAt) return undefined;
  if (app.status !== 'ActiveTemporary' && app.status !== 'Suspended30D') return undefined;
  const now = Date.now();
  if (app.sla90DayDeadline && new Date(app.sla90DayDeadline).getTime() < now) return 'SLA90';
  if (app.status === 'ActiveTemporary' && app.sla30DayDeadline && new Date(app.sla30DayDeadline).getTime() < now) {
    return 'SLA30';
  }
  return undefined;
};

/** ตรวจรายการที่ครบ SLA แล้วแจ้งเตือนนิติกรรมและฝ่ายเบี้ย (ครั้งเดียวต่อรอบ 30 / 90 วัน) */
const checkSlaDue = () => {
  MOCK_APPLICATIONS.forEach((app) => {
    const due = slaDueOf(app);
    if (due === 'SLA30' && !app.slaDue30NotifiedAt) {
      app.slaDue30NotifiedAt = new Date().toISOString();
      notifySlaTeams(
        app,
        'SlaDue30',
        'ครบกำหนด SLA 30 วัน ยังไม่ได้รับสัญญาตัวจริง',
        'ฝ่ายบริหารจัดการเบี้ยพิจารณาระงับสิทธิ์ขายชั่วคราว (SLA 30) ที่เมนูฝ่ายบริหารจัดการเบี้ย'
      );
    }
    if (due === 'SLA90' && !app.slaDue90NotifiedAt) {
      app.slaDue90NotifiedAt = new Date().toISOString();
      notifySlaTeams(
        app,
        'SlaDue90',
        'ครบกำหนด SLA 90 วัน ยังไม่ได้รับสัญญาตัวจริง',
        'ฝ่ายบริหารจัดการเบี้ยพิจารณาปิดรหัส Agent / Source ถาวร (SLA 90) ที่เมนูฝ่ายบริหารจัดการเบี้ย'
      );
    }
  });
};

const assertDateNotFuture = (iso: string, label: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) throw new Error(`กรุณาระบุ${label}`);
  if (iso > todayIso()) throw new Error(`${label}ต้องไม่เป็นวันในอนาคต`);
};

/** เลขที่สัญญากลางถัดไปของปี พ.ศ. ปัจจุบัน (ลำดับ/พ.ศ.) */
const nextCentralContractNo = (): string => {
  const year = new Date().getFullYear() + 543;
  const used = MOCK_APPLICATIONS.map((a) => a.centralContractNo || '')
    .filter((n) => n.endsWith(`/${year}`))
    .map((n) => parseInt(n.split('/')[0], 10) || 0);
  return formatCentralContractNo((used.length ? Math.max(...used) : 0) + 1, year);
};

const RawMockDataEngine = {
  getApplications: async (role?: string, branchCode?: string): Promise<ApplicationListItemDto[]> => {
    checkSlaDue();
    return MOCK_APPLICATIONS.map(app => {
      let slaDaysRemaining: number | undefined = undefined;
      const effectiveDue = app.slaDueDate || app.sla30DayDeadline;
      if (app.legalReceivedAt && effectiveDue && app.status !== 'ActivePermanent') {
        const diffMs = new Date(effectiveDue).getTime() - Date.now();
        slaDaysRemaining = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
      }

      return {
        id: app.id,
        applicationNumber: app.applicationNumber,
        agentType: app.agentType,
        applicantName: `${app.profile.titleTh || ''} ${app.profile.firstNameTh} ${app.profile.lastNameTh}`.trim(),
        nationalIdOrTaxId: app.profile.nationalIdOrTaxId,
        branchCode: app.branchCode,
        branchName: app.branchName,
        createdById: app.createdById || 'usr-branch-01',
        createdByName: app.createdByName,
        departmentCode: app.departmentCode || 'DEPT-SALES-1',
        hasMdSignedBefore: app.hasMdSignedBefore,
        assignedMdId: app.assignedMdId,
        bypassMdApproval: app.bypassMdApproval,
        legalReworkStage: app.legalReworkStage || 'None',
        reworkRoundCount: app.reworkRoundCount || 0,
        legalRejectNotifiedPremiumAt: app.legalRejectNotifiedPremiumAt,
        legalRejectNotifiedHoAt: app.legalRejectNotifiedHoAt,
        legalRejectMissingDocs: app.legalRejectMissingDocs,
        legalRejectRemarks: app.legalRejectRemarks,
        legalReceivedAt: app.legalReceivedAt || app.documentTracking?.legalReceivedAt,
        slaDueDate: app.slaDueDate,
        slaTargetDays: app.slaTargetDays,
        requestedCreditLimit: app.requestedCreditLimit,
        approvedCreditLimit: app.approvedCreditLimit,
        status: app.status,
        statusDisplayNameTh: STATUS_LABELS_TH[app.status] || app.status,
        sla30DayDeadline: app.sla30DayDeadline,
        slaDaysRemaining,
        requiresDirectorApproval: app.complianceRecord?.requiresDirectorApproval,
        agentCode: app.agentCode,
        sourceCode: app.sourceCode,
        createdAt: app.createdAt,
        updatedAt: app.updatedAt || app.createdAt,
        submittedAt: app.submittedAt,
        sourceCreditLimit: app.opening?.source.creditLimit,
        sourceCreditTerms: app.opening
          ? {
              creditTerm: app.opening.source.creditTerm,
              creditTermMotor: app.opening.source.creditTermMotor,
              creditTermFire: app.opening.source.creditTermFire,
              creditTermMisc: app.opening.source.creditTermMisc,
              creditTermCargo: app.opening.source.creditTermCargo,
              creditTermMarine: app.opening.source.creditTermMarine,
            }
          : undefined,
        responsibleReviewerName: app.responsibleReviewer?.name,
        documentTracking: app.documentTracking,
        contractNumber: app.physicalContractRecord?.contractNumber,
        sla90DayDeadline: app.sla90DayDeadline,
        slaDue: slaDueOf(app),
      };
    });
  },

  getApplicationById: async (id: string): Promise<AgentApplicationDetailDto | null> => {
    checkSlaDue();
    const found = MOCK_APPLICATIONS.find(a => a.id === id);
    return found ? JSON.parse(JSON.stringify(found)) : null;
  },

  saveDraft: async (data: Partial<AgentApplicationDetailDto>): Promise<AgentApplicationDetailDto> => {
    if (data.id) {
      const existingIdx = MOCK_APPLICATIONS.findIndex((a) => a.id === data.id);
      if (existingIdx >= 0) {
        const existing = MOCK_APPLICATIONS[existingIdx];
        const updated: AgentApplicationDetailDto = {
          ...existing,
          agentType: data.agentType || existing.agentType,
          requestedCreditLimit: data.requestedCreditLimit ?? existing.requestedCreditLimit,
          paymentTermMotorDays: data.paymentTermMotorDays ?? existing.paymentTermMotorDays,
          paymentTermNonMotorDays: data.paymentTermNonMotorDays ?? existing.paymentTermNonMotorDays,
          profile: data.profile ? { ...existing.profile, ...data.profile } : existing.profile,
          opening: data.opening !== undefined ? data.opening : existing.opening,
          documentLinks: data.documentLinks !== undefined ? data.documentLinks : existing.documentLinks,
          updatedAt: new Date().toISOString(),
          guarantors: data.guarantors !== undefined ? data.guarantors : existing.guarantors,
          responsibleReviewer:
            data.responsibleReviewer !== undefined ? data.responsibleReviewer : existing.responsibleReviewer,
          guarantor: data.guarantor !== undefined ? data.guarantor : existing.guarantor,
          collateral: data.collateral !== undefined ? data.collateral : existing.collateral,
          attachments: data.attachments || existing.attachments,
        };
        // เปลี่ยนผู้รับผิดชอบหลังยื่นแล้ว: แจ้งผู้รับผิดชอบคนใหม่
        if (
          updated.status !== 'Draft' &&
          updated.responsibleReviewer &&
          updated.responsibleReviewer.email !== existing.responsibleReviewer?.email
        ) {
          notify(updated, 'ResponsibleAssigned', 'คุณได้รับมอบหมายเป็นผู้รับผิดชอบใบคำขอ');
        }
        MOCK_APPLICATIONS[existingIdx] = updated;
        return JSON.parse(JSON.stringify(updated));
      }
    }

    const newId = `app-${Date.now()}`;
    const newAppNumber = `APP-20260830-${String(MOCK_APPLICATIONS.length + 1).padStart(4, '0')}`;
    const newApp: AgentApplicationDetailDto = {
      id: newId,
      applicationNumber: newAppNumber,
      agentType: data.agentType || 'Individual',
      branchCode: data.branchCode || '001',
      branchName: data.branchName || 'สำนักงานใหญ่ (Headquarters)',
      status: 'Draft',
      statusDisplayNameTh: STATUS_LABELS_TH['Draft'],
      requestedCreditLimit: data.requestedCreditLimit || 0,
      createdById: data.createdById || 'usr-branch-01',
      createdByName: data.createdByName,
      departmentCode: data.departmentCode || 'DEPT-SALES-1',
      paymentTermMotorDays: data.paymentTermMotorDays || 30,
      paymentTermNonMotorDays: data.paymentTermNonMotorDays || 45,
      createdAt: new Date().toISOString(),
      profile: data.profile || { firstNameTh: '', lastNameTh: '', nationalIdOrTaxId: '' },
      opening: data.opening,
      documentLinks: data.documentLinks,
      guarantors: data.guarantors,
      responsibleReviewer: data.responsibleReviewer,
      notificationLog: [],
      guarantor: data.guarantor,
      collateral: data.collateral,
      submittingDepartment: data.submittingDepartment,
      submittingBranchName: data.submittingBranchName,
      attachments: data.attachments || [],
      syncTransactions: [],
    };

    MOCK_APPLICATIONS.unshift(newApp);
    return JSON.parse(JSON.stringify(newApp));
  },

  submitApplication: async (id: string): Promise<AgentApplicationDetailDto> => {
    const app = MOCK_APPLICATIONS.find((a) => a.id === id);
    if (!app) throw new Error('Application not found');
    if (!app.responsibleReviewer) throw new Error('กรุณาระบุผู้รับผิดชอบ (ผู้ตรวจสอบโดยสำนักงานใหญ่)');
    const isResubmit = app.status === 'DeficiencyPendingBranch';
    app.status = 'Submitted';
    app.statusDisplayNameTh = STATUS_LABELS_TH['Submitted'];
    app.submittedAt = new Date().toISOString();
    // เลขที่สัญญากลาง: รันตามลำดับการยื่นใบสมัครในปี (ยื่นใหม่หลังแก้ไขใช้เลขเดิม)
    if (!app.centralContractNo) app.centralContractNo = nextCentralContractNo();
    // ยื่นใหม่หลังแก้ไข: ล้างผลคัดกรองเดิม ให้ สนญ. คัดกรองใหม่
    app.complianceRecord = undefined;
    notify(
      app,
      'NewApplication',
      isResubmit ? 'สาขาแก้ไขและยื่นใบคำขอใหม่แล้ว' : 'มีใบคำขอเปิดตัวแทนใหม่รอตรวจสอบ',
      `สาขา ${app.branchName}`
    );
    return JSON.parse(JSON.stringify(app));
  },

  runComplianceScreen: async (id: string): Promise<AgentApplicationDetailDto> => {
    const app = MOCK_APPLICATIONS.find(a => a.id === id);
    if (!app) throw new Error('Application not found');

    // Simulate AMLO / OIC Sanctions Screen
    const taxId = app.profile.nationalIdOrTaxId;
    const amloHit = DEMO_AMLO_HIT_IDS.includes(taxId);
    const oicHit = DEMO_OIC_HIT_IDS.includes(taxId);
    const isPep = !amloHit && (app.profile.firstNameTh.includes('สยาม') || app.requestedCreditLimit > 1000000);
    app.complianceRecord = {
      amloStatus: amloHit ? 'DesignatedSanction' : isPep ? 'PepOrange' : 'Clear',
      oicBlacklistStatus: oicHit ? 'Found' : 'Clear',
      requiresDirectorApproval: isPep,
      screenedAt: new Date().toISOString(),
      screenedBy: 'ho.reviewer'
    };
    if (app.status === 'Submitted') {
      app.status = 'PendingHeadOfficeReview';
      app.statusDisplayNameTh = STATUS_LABELS_TH['PendingHeadOfficeReview'];
    }
    return app;
  },

  forwardToExecutive: async (id: string, notes?: string): Promise<AgentApplicationDetailDto> => {
    const app = MOCK_APPLICATIONS.find(a => a.id === id);
    if (!app) throw new Error('Application not found');
    assertScreeningPassed(app);
    app.status = 'PendingExecutiveApproval';
    app.statusDisplayNameTh = STATUS_LABELS_TH['PendingExecutiveApproval'];
    return app;
  },

  processExecutiveDecision: async (id: string, isApproved: boolean, remarks: string): Promise<AgentApplicationDetailDto> => {
    const idx = MOCK_APPLICATIONS.findIndex((a) => a.id === id);
    if (idx < 0) throw new Error('Application not found');
    const app = MOCK_APPLICATIONS[idx];
    const updated =
      app.legalReworkStage === 'MdOptionalEscalation'
        ? applyMdOptionalDecisionOnRework(app, isApproved, app.assignedMdId || 'usr-md-01', remarks)
        : applyMdExecutiveDecision(app, isApproved, app.assignedMdId || 'usr-md-01', remarks);
    MOCK_APPLICATIONS[idx] = updated;
    return JSON.parse(JSON.stringify(updated));
  },

  triggerProvisioning: async (id: string, approvedLimit: number, commission: number): Promise<AgentApplicationDetailDto> => {
    const idx = MOCK_APPLICATIONS.findIndex((a) => a.id === id);
    if (idx < 0) throw new Error('Application not found');
    const app = MOCK_APPLICATIONS[idx];
    if (app.status !== 'Approved' && app.status !== 'ReviewPremium') {
      throw new Error('เปิดรหัสได้เฉพาะใบสมัครที่ฝ่ายบริหารเบี้ย Approved แล้ว');
    }

    const seq = String(Math.floor(Math.random() * 9000) + 1000);
    const opening = app.opening;
    const existingAgentNo =
      opening?.agentMode === 'existing' ? (opening.agent.agentNo || '').trim() : '';
    const agentCode =
      existingAgentNo || (app.agentType === 'Corporate' ? `BR2026${seq}` : `AG2026${seq}`);
    const sourceCode = `SRC-B${app.branchCode}-${seq}`;
    if (opening) {
      if (opening.agentMode === 'create') opening.agent.agentNo = agentCode;
      if (opening.clientMode === 'create' && !opening.client.clientNo) {
        opening.client.clientNo = `CL-2026${seq}`;
      }
    }

    const provisioned = applyProvisionProvisionalCodes(app, agentCode, sourceCode, approvedLimit, commission);
    provisioned.unitExecutiveCode = `UE-B${app.branchCode}-01`;
    provisioned.syncTransactions = [
      { id: `sync-${Date.now()}-0`, targetSystem: 'Deves Master', status: 'Success', completedAt: new Date().toISOString() },
      { id: `sync-${Date.now()}-1`, targetSystem: 'AS400', status: 'Success', completedAt: new Date().toISOString() },
      { id: `sync-${Date.now()}-2`, targetSystem: 'APAR', status: 'Success', completedAt: new Date().toISOString() },
      { id: `sync-${Date.now()}-3`, targetSystem: 'SAP', status: 'Success', completedAt: new Date().toISOString() },
      { id: `sync-${Date.now()}-4`, targetSystem: 'PCSDIS', status: 'Success', completedAt: new Date().toISOString() },
    ];
    MOCK_APPLICATIONS[idx] = provisioned;
    return JSON.parse(JSON.stringify(provisioned));
  },

  recordLegalPhysicalReceiptStartSla: async (
    id: string,
    receivedDateIso: string,
    hasCollateralWaiver = false
  ): Promise<AgentApplicationDetailDto> => {
    const idx = MOCK_APPLICATIONS.findIndex((a) => a.id === id);
    if (idx < 0) throw new Error('Application not found');
    const updated = applyLegalPhysicalReceiptStartSla(MOCK_APPLICATIONS[idx], receivedDateIso, hasCollateralWaiver);
    MOCK_APPLICATIONS[idx] = updated;
    return JSON.parse(JSON.stringify(updated));
  },

  rejectLegalPhysicalParallel: async (
    id: string,
    missingDocs: string[],
    remarks: string
  ): Promise<AgentApplicationDetailDto> => {
    const idx = MOCK_APPLICATIONS.findIndex((a) => a.id === id);
    if (idx < 0) throw new Error('Application not found');
    const updated = applyLegalRejectParallel(MOCK_APPLICATIONS[idx], missingDocs, remarks);
    MOCK_APPLICATIONS[idx] = updated;
    return JSON.parse(JSON.stringify(updated));
  },

  triageLegalReject: async (
    id: string,
    returnToBranch: boolean,
    notes?: string
  ): Promise<AgentApplicationDetailDto> => {
    const idx = MOCK_APPLICATIONS.findIndex((a) => a.id === id);
    if (idx < 0) throw new Error('Application not found');
    const updated = applyHoTriageLegalReject(MOCK_APPLICATIONS[idx], returnToBranch, notes);
    MOCK_APPLICATIONS[idx] = updated;
    return JSON.parse(JSON.stringify(updated));
  },

  branchResubmitLegalReject: async (id: string, notes?: string): Promise<AgentApplicationDetailDto> => {
    const idx = MOCK_APPLICATIONS.findIndex((a) => a.id === id);
    if (idx < 0) throw new Error('Application not found');
    const updated = applyBranchResubmitLegalReject(MOCK_APPLICATIONS[idx], notes);
    MOCK_APPLICATIONS[idx] = updated;
    return JSON.parse(JSON.stringify(updated));
  },

  resubmitPostRework: async (
    id: string,
    escalateToMd: boolean,
    notes?: string
  ): Promise<AgentApplicationDetailDto> => {
    const idx = MOCK_APPLICATIONS.findIndex((a) => a.id === id);
    if (idx < 0) throw new Error('Application not found');
    const updated = applyResubmitPostRework(MOCK_APPLICATIONS[idx], escalateToMd, notes);
    MOCK_APPLICATIONS[idx] = updated;
    return JSON.parse(JSON.stringify(updated));
  },

  confirmReworkAtPremium: async (id: string, note?: string): Promise<AgentApplicationDetailDto> => {
    const idx = MOCK_APPLICATIONS.findIndex((a) => a.id === id);
    if (idx < 0) throw new Error('Application not found');
    const updated = applyConfirmReworkAtPremium(MOCK_APPLICATIONS[idx], note);
    MOCK_APPLICATIONS[idx] = updated;
    return JSON.parse(JSON.stringify(updated));
  },

  archivePhysicalContract: async (id: string, boxNumber: string, notes?: string): Promise<AgentApplicationDetailDto> => {
    const app = MOCK_APPLICATIONS.find(a => a.id === id);
    if (!app) throw new Error('Application not found');
    
    app.status = 'ActivePermanent';
    app.statusDisplayNameTh = STATUS_LABELS_TH['ActivePermanent'];
    app.suspendedAt = undefined;
    app.suspensionReason = undefined;
    app.physicalContractRecord = {
      status: 'Archived',
      archiveBoxNumber: boxNumber,
      legalAuditorNotes: notes,
      receivedAtLegalAt: new Date().toISOString()
    };
    return app;
  },

  getSlaMetrics: async (): Promise<SlaDashboardMetricsDto> => {
    checkSlaDue();
    const apps = MOCK_APPLICATIONS;
    return {
      slaDue30Count: apps.filter((a) => slaDueOf(a) === 'SLA30').length,
      slaDue90Count: apps.filter((a) => slaDueOf(a) === 'SLA90').length,
      totalApplications: apps.length,
      activeTemporaryCount: apps.filter(a => a.status === 'ActiveTemporary').length,
      nearDeadline7DaysCount: apps.filter(a => a.status === 'ActiveTemporary' && (a.slaDaysRemaining || 0) <= 7 && (a.slaDaysRemaining || 0) >= 0).length,
      suspended30DCount: apps.filter(a => a.status === 'Suspended30D').length,
      terminated90DCount: apps.filter(a => a.status === 'Terminated90D').length,
      activePermanentCount: apps.filter(a => a.status === 'ActivePermanent').length,
    };
  },

  recordDeficiency: async (
    id: string,
    reason: string,
    checklist: string[] = []
  ): Promise<AgentApplicationDetailDto> => {
    const app = MOCK_APPLICATIONS.find((a) => a.id === id);
    if (!app) throw new Error('Application not found');
    setStatus(app, 'DeficiencyPendingBranch');
    app.deficiencyReasons = checklist;
    app.deficiencyNote = reason;
    app.deficiencyAt = new Date().toISOString();
    notify(app, 'HoDeficiency', 'สนญ. ส่งกลับแก้ไข (Reject Checklist)', [...checklist, reason].filter(Boolean).join(' / '));
    return app;
  },

  /** เปลี่ยนผู้รับผิดชอบใบคำขอ (สนญ.) */
  setResponsibleReviewer: async (id: string, reviewer: ResponsibleReviewerDto): Promise<AgentApplicationDetailDto> => {
    const app = MOCK_APPLICATIONS.find((a) => a.id === id);
    if (!app) throw new Error('Application not found');
    const changed = app.responsibleReviewer?.email !== reviewer.email;
    app.responsibleReviewer = reviewer;
    app.updatedAt = new Date().toISOString();
    if (changed) notify(app, 'ResponsibleAssigned', 'คุณได้รับมอบหมายเป็นผู้รับผิดชอบใบคำขอ');
    return app;
  },

  /** ฝ่ายบริหารจัดการเบี้ย: บันทึกวันที่ได้รับเอกสาร และวันที่ส่งเอกสารให้นิติกรรม */
  recordPremiumDocDates: async (
    id: string,
    receivedAt?: string,
    sentToLegalAt?: string
  ): Promise<AgentApplicationDetailDto> => {
    const app = MOCK_APPLICATIONS.find((a) => a.id === id);
    if (!app) throw new Error('Application not found');
    const t = { ...(app.documentTracking || {}) };
    // หลังนิติกรรม Reject ส่งคืนฝ่ายเบี้ย ฝ่ายเบี้ยบันทึกวันที่ส่งใหม่ได้
    if (t.legalReceivedAt && t.legalDecision !== 'Rejected') {
      throw new Error('นิติกรรมรับเอกสารแล้ว แก้วันที่ของฝ่ายเบี้ยไม่ได้');
    }
    if (receivedAt) {
      assertDateNotFuture(receivedAt, 'วันที่ได้รับเอกสาร');
      t.premiumReceivedAt = receivedAt;
    }
    if (sentToLegalAt) {
      assertDateNotFuture(sentToLegalAt, 'วันที่ส่งเอกสารให้นิติกรรม');
      if (!t.premiumReceivedAt) throw new Error('ต้องบันทึกวันที่ได้รับเอกสารก่อน');
      if (sentToLegalAt < t.premiumReceivedAt) throw new Error('วันที่ส่งให้นิติกรรมต้องไม่ก่อนวันที่ได้รับเอกสาร');
      t.premiumSentToLegalAt = sentToLegalAt;
    }
    app.documentTracking = t;
    app.updatedAt = new Date().toISOString();
    return app;
  },

  /** นิติกรรม: บันทึกวันที่ได้รับเอกสารต้นฉบับ (เริ่มนับ 30 / 90 วัน โดยวันรุ่งขึ้นเป็นวันที่ 1) */
  recordLegalReceipt: async (id: string, receivedAt: string): Promise<AgentApplicationDetailDto> => {
    const app = MOCK_APPLICATIONS.find((a) => a.id === id);
    if (!app) throw new Error('Application not found');
    assertDateNotFuture(receivedAt, 'วันที่นิติกรรมได้รับเอกสารต้นฉบับ');
    const t = { ...(app.documentTracking || {}) };
    if (!t.premiumSentToLegalAt) throw new Error('ฝ่ายบริหารจัดการเบี้ยยังไม่ได้บันทึกวันที่ส่งเอกสารให้นิติกรรม');
    if (receivedAt < t.premiumSentToLegalAt) throw new Error('วันที่รับเอกสารต้องไม่ก่อนวันที่ฝ่ายเบี้ยส่ง');
    const received = app.legalReceivedAt || t.legalReceivedAt;
    if (!received) {
      return JSON.parse(
        JSON.stringify(
          applyLegalPhysicalReceiptStartSla(
            app,
            receivedAt,
            Boolean(app.collateral?.waivedByInternalMemo)
          )
        )
      );
    }
    t.legalLatestReceivedAt = receivedAt;
    t.legalDecision = undefined;
    t.legalDecisionAt = undefined;
    app.documentTracking = t;
    app.updatedAt = new Date().toISOString();
    return app;
  },

  /** นิติกรรม: บันทึกผลตรวจ ผ่าน (บันทึกจัดเก็บพร้อมเลขที่สัญญา) หรือ Reject */
  recordLegalDecision: async (
    id: string,
    input: { decision: 'Passed' | 'Rejected'; decidedAt: string; contractNumber?: string; notes?: string; reason?: string }
  ): Promise<AgentApplicationDetailDto> => {
    const app = MOCK_APPLICATIONS.find((a) => a.id === id);
    if (!app) throw new Error('Application not found');
    const t = { ...(app.documentTracking || {}) };
    if (!t.legalReceivedAt) throw new Error('ต้องบันทึกวันที่ได้รับเอกสารต้นฉบับก่อน');
    assertDateNotFuture(input.decidedAt, 'วันที่ตรวจ');
    if (input.decidedAt < (t.legalLatestReceivedAt || t.legalReceivedAt)) {
      throw new Error('วันที่ตรวจต้องไม่ก่อนวันที่ได้รับเอกสาร');
    }
    t.legalDecision = input.decision;
    t.legalDecisionAt = input.decidedAt;
    app.documentTracking = t;

    if (input.decision === 'Passed') {
      const no = (input.contractNumber || '').trim();
      if (!no) throw new Error('กรุณาระบุเลขที่สัญญา');
      app.physicalContractRecord = {
        status: 'Archived',
        contractNumber: no,
        archiveBoxNumber: no,
        legalAuditorNotes: input.notes,
        receivedAtLegalAt: t.legalReceivedAt,
        contractStatus: 'Active',
      };
      app.legalRejectReason = undefined;
      // ผลต่อสถานะตัวแทนเป็นไปตามกฎระบบ ไม่ใช่การกดเปิดสิทธิ์ของนิติกรรม (ดู Open Issue R4)
      setStatus(app, 'ActivePermanent');
      app.suspendedAt = undefined;
      app.suspensionReason = undefined;
    } else {
      const reason = (input.reason || '').trim();
      if (!reason) throw new Error('กรุณาระบุเหตุผลที่ Reject');
      app.legalRejectReason = reason;
      // Reject ส่งคืนฝ่ายบริหารจัดการเบี้ย: บันทึกวันที่ส่งแก้ไข และให้ฝ่ายเบี้ยบันทึกวันที่ส่งเอกสารใหม่
      t.legalCorrectionDates = [...(t.legalCorrectionDates || []), input.decidedAt];
      t.premiumSentToLegalAt = undefined;
      app.documentTracking = t;
      app.physicalContractRecord = { ...(app.physicalContractRecord || {}), status: 'Pending' };
      notify(app, 'LegalRejected', 'นิติกรรม Reject เอกสารสัญญาต้นฉบับ', reason);
    }
    app.updatedAt = new Date().toISOString();
    return app;
  },

  /** สนญ. ตรวจรับ: บันทึกวันที่ BU ส่งงาน (เอกสารตัวจริง) ให้ PM */
  recordBuSentToPm: async (id: string, sentAt: string): Promise<AgentApplicationDetailDto> => {
    const app = MOCK_APPLICATIONS.find((a) => a.id === id);
    if (!app) throw new Error('Application not found');
    if (!sentAt) throw new Error('กรุณาระบุวันที่ BU ส่งงานให้ PM');
    assertDateNotFuture(sentAt, 'วันที่ BU ส่งงานให้ PM');
    app.documentTracking = { ...(app.documentTracking || {}), buSentToPmAt: sentAt };
    app.updatedAt = new Date().toISOString();
    return app;
  },

  /** นิติกรรม: เปลี่ยนสถานะสัญญา Active / Close (Close ต้องระบุวันที่ปิด) */
  setContractStatus: async (
    id: string,
    status: 'Active' | 'Close',
    closedAt?: string
  ): Promise<AgentApplicationDetailDto> => {
    const app = MOCK_APPLICATIONS.find((a) => a.id === id);
    if (!app) throw new Error('Application not found');
    if (app.physicalContractRecord?.status !== 'Archived') {
      throw new Error('เปลี่ยนสถานะสัญญาได้หลังนิติกรรมตรวจผ่านและบันทึกจัดเก็บแล้ว');
    }
    if (status === 'Close') {
      if (!closedAt) throw new Error('กรุณาระบุวันที่ปิดสัญญา');
      assertDateNotFuture(closedAt, 'วันที่ปิดสัญญา');
    }
    app.physicalContractRecord = {
      ...app.physicalContractRecord,
      contractStatus: status,
      closedAt: status === 'Close' ? closedAt : undefined,
    };
    app.updatedAt = new Date().toISOString();
    return app;
  },

  /** ฝ่ายบริหารจัดการเบี้ย: ระงับสิทธิ์ขายชั่วคราว เมื่อครบ SLA 30 วัน */
  premiumSuspendSla: async (id: string, note?: string): Promise<AgentApplicationDetailDto> => {
    checkSlaDue();
    const app = MOCK_APPLICATIONS.find((a) => a.id === id);
    if (!app) throw new Error('Application not found');
    if (app.status !== 'ActiveTemporary' || !slaDueOf(app)) {
      throw new Error('ระงับสิทธิ์ได้เฉพาะรายการเปิดขายชั่วคราวที่ครบ SLA 30 วันแล้ว');
    }
    const reason = (note || '').trim() || 'ครบ SLA 30 วัน ยังไม่ได้รับสัญญาตัวจริง';
    setStatus(app, 'Suspended30D');
    app.suspendedAt = new Date().toISOString();
    app.suspensionReason = `ฝ่ายบริหารจัดการเบี้ยระงับสิทธิ์ชั่วคราว: ${reason}`;
    notifySlaTeams(app, 'SlaSuspended', 'ฝ่ายบริหารจัดการเบี้ยระงับสิทธิ์ขายชั่วคราว (SLA 30)', reason);
    notify(app, 'SlaSuspended', 'ฝ่ายบริหารจัดการเบี้ยระงับสิทธิ์ขายชั่วคราว (SLA 30)', reason);
    return app;
  },

  /** ฝ่ายบริหารจัดการเบี้ย: ปิดรหัส Agent / Source ถาวร เมื่อครบ SLA 90 วัน */
  premiumTerminateSla: async (id: string, note?: string): Promise<AgentApplicationDetailDto> => {
    checkSlaDue();
    const app = MOCK_APPLICATIONS.find((a) => a.id === id);
    if (!app) throw new Error('Application not found');
    if (slaDueOf(app) !== 'SLA90') {
      throw new Error('ปิดรหัสถาวรได้เฉพาะรายการที่ครบ SLA 90 วันแล้ว');
    }
    const reason = (note || '').trim() || 'ครบ SLA 90 วัน ยังไม่ได้รับสัญญาตัวจริง';
    setStatus(app, 'Terminated90D');
    app.terminatedAt = new Date().toISOString();
    app.terminationReason = `ฝ่ายบริหารจัดการเบี้ยปิดรหัสถาวร: ${reason}`;
    notifySlaTeams(app, 'SlaTerminated', 'ฝ่ายบริหารจัดการเบี้ยปิดรหัส Agent / Source ถาวร (SLA 90)', reason);
    notify(app, 'SlaTerminated', 'ฝ่ายบริหารจัดการเบี้ยปิดรหัส Agent / Source ถาวร (SLA 90)', reason);
    return app;
  },

  /**
   * ฝ่ายบริหารจัดการเบี้ย Approve: ระบบส่งข้อมูลเข้า DEVES Master เพื่อสร้าง Agent / Source อัตโนมัติทันที
   * (ไม่มีขั้นตอน IT) วันเวลาที่กด Approve = "วันที่ PM อนุมัติ Add Code (Agent & Source)"
   */
  premiumApprove: async (id: string): Promise<AgentApplicationDetailDto> => {
    const app = MOCK_APPLICATIONS.find((a) => a.id === id);
    if (!app) throw new Error('Application not found');
    if (app.status !== 'ReviewPremium') throw new Error('อนุมัติได้เฉพาะใบสมัครสถานะ รอฝ่ายบริหารจัดการเบี้ย');
    app.premiumDecisionAt = new Date().toISOString();
    app.premiumRejectReason = undefined;
    const limit = app.opening?.source.creditLimit ?? app.approvedCreditLimit ?? app.requestedCreditLimit;
    return await RawMockDataEngine.triggerProvisioning(id, limit, app.commissionPercentage ?? 12);
  },

  /** ฝ่ายบริหารเบี้ย: ตีกลับพร้อมเหตุผล ให้ สนญ. ตรวจซ้ำ */
  premiumReject: async (id: string, reason: string): Promise<AgentApplicationDetailDto> => {
    const app = MOCK_APPLICATIONS.find((a) => a.id === id);
    if (!app) throw new Error('Application not found');
    if (app.status !== 'ReviewPremium') throw new Error('Reject ได้เฉพาะใบสมัครสถานะ รอฝ่ายบริหารจัดการเบี้ย');
    if (!reason.trim()) throw new Error('กรุณาระบุเหตุผล');
    setStatus(app, 'Rejected');
    app.premiumRejectReason = reason.trim();
    app.premiumDecisionAt = new Date().toISOString();
    notify(app, 'PremiumRejected', 'ฝ่ายบริหารจัดการเบี้ย Reject ให้ สนญ. ตรวจซ้ำ', reason.trim());
    return app;
  },

  /** สนญ. ตรวจซ้ำแล้ว ส่งกลับฝ่ายบริหารเบี้ย */
  returnToPremium: async (id: string, note: string): Promise<AgentApplicationDetailDto> => {
    const app = MOCK_APPLICATIONS.find((a) => a.id === id);
    if (!app) throw new Error('Application not found');
    if (app.status !== 'Rejected') throw new Error('ส่งกลับฝ่ายเบี้ยได้เฉพาะใบสมัครที่ฝ่ายเบี้ยตีกลับ');
    setStatus(app, 'ReviewPremium');
    app.hoRecheckNote = note.trim() || undefined;
    return app;
  },

  approveApplication: async (
    id: string,
    approvedLimit?: number,
    commissionPct?: number,
    notes?: string
  ): Promise<AgentApplicationDetailDto> => {
    const app = MOCK_APPLICATIONS.find((a) => a.id === id);
    if (!app) throw new Error('Application not found');
    app.status = 'ReviewPremium';
    app.statusDisplayNameTh = STATUS_LABELS_TH['ReviewPremium'];
    if (approvedLimit) app.approvedCreditLimit = approvedLimit;
    return app;
  },

  rejectApplication: async (id: string, reason: string): Promise<AgentApplicationDetailDto> => {
    const app = MOCK_APPLICATIONS.find((a) => a.id === id);
    if (!app) throw new Error('Application not found');
    app.status = 'ExecutiveRejected';
    app.statusDisplayNameTh = STATUS_LABELS_TH['ExecutiveRejected'];
    return app;
  },

  retryProvisioning: async (id: string, targetSystem: string): Promise<AgentApplicationDetailDto> => {
    const app = MOCK_APPLICATIONS.find((a) => a.id === id);
    if (!app) throw new Error('Application not found');
    return app;
  },

  archiveContract: async (
    id: string,
    boxNumber: string,
    notes?: string
  ): Promise<AgentApplicationDetailDto> => {
    const app = MOCK_APPLICATIONS.find((a) => a.id === id);
    if (!app) throw new Error('Application not found');
    app.status = 'ActivePermanent';
    app.statusDisplayNameTh = STATUS_LABELS_TH['ActivePermanent'];
    return app;
  },

  triggerDaemonSimulation: async (action: 'check30D' | 'check90D' | 'resetDemo'): Promise<void> => {
    if (action === 'resetDemo') resetDemoData();
    return Promise.resolve();
  },

  searchDirectoryUsers: async (query: string) => {
    const q = (query || '').toLowerCase().trim();
    const MOCK_DIRECTORY_USERS = [
      {
        id: 'usr-001',
        displayNameTh: 'นายมนตรี สุขเกษม',
        displayNameEn: 'Montree Sukkasem',
        displayName: 'นายมนตรี สุขเกษม',
        email: 'montree.s@deves.co.th',
        userPrincipalName: 'montree.s@deves.co.th',
        department: 'สายงานบริหารตัวแทนนายหน้า',
        jobTitle: 'ผู้จัดการฝ่าย (BU Department Manager)',
        isExecutive: true,
      },
      {
        id: 'usr-002',
        displayNameTh: 'นางสาวกุลภัทร นิติสาร',
        displayNameEn: 'Kulapat Nitisarn',
        displayName: 'นางสาวกุลภัทร นิติสาร',
        email: 'kulapat.n@deves.co.th',
        userPrincipalName: 'kulapat.n@deves.co.th',
        department: 'ฝ่ายกฎหมายและกำกับดูแล',
        jobTitle: 'ผู้อำนวยการฝ่ายกฎหมาย (Legal Director)',
        isExecutive: true,
      },
      {
        id: 'usr-003',
        displayNameTh: 'นายธนภัทร วิจิตรการ',
        displayNameEn: 'Thanapat Wijitkarn',
        displayName: 'นายธนภัทร วิจิตรการ',
        email: 'thanapat.v@deves.co.th',
        userPrincipalName: 'thanapat.v@deves.co.th',
        department: 'สายงานธุรกิจประกันวินาศภัย',
        jobTitle: 'ผู้ช่วยกรรมการผู้จัดการใหญ่ (Executive Vice President)',
        isExecutive: true,
      },
      {
        id: 'usr-004',
        displayNameTh: 'ดร. ธีรเดช เจริญพงษ์',
        displayNameEn: 'Dr. Theeradej Charoenpong',
        displayName: 'ดร. ธีรเดช เจริญพงษ์',
        email: 'theeradej.c@deves.co.th',
        userPrincipalName: 'theeradej.c@deves.co.th',
        department: 'สำนักกรรมการผู้จัดการ',
        jobTitle: 'กรรมการผู้จัดการใหญ่ (Managing Director)',
        isExecutive: true,
      },
      {
        id: 'usr-005',
        displayNameTh: 'นางศิริพร ธรรมรักษา',
        displayNameEn: 'Siriporn Thammarak',
        displayName: 'นางศิริพร ธรรมรักษา',
        email: 'siriporn.t@deves.co.th',
        userPrincipalName: 'siriporn.t@deves.co.th',
        department: 'ฝ่ายบริหารเบี้ยและสินเชื่อ',
        jobTitle: 'ผู้จัดการส่วนพิจารณาสินเชื่อ (Credit Manager)',
        isExecutive: false,
      },
    ];

    if (!q) return MOCK_DIRECTORY_USERS;
    return MOCK_DIRECTORY_USERS.filter(
      (u) =>
        u.displayNameTh.toLowerCase().includes(q) ||
        u.displayNameEn.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.department.toLowerCase().includes(q) ||
        u.jobTitle.toLowerCase().includes(q)
    );
  },

  autoGenerateSharePointContract: async (applicationId: string) => {
    const app = MOCK_APPLICATIONS.find((a) => a.id === applicationId);
    const appNum = app ? app.applicationNumber : 'APP-2026-0001';
    const year = new Date().getFullYear();
    const cleanNum = appNum.replace(/[^a-zA-Z0-9-]/g, '');
    const webUrl = `https://dvsins.sharepoint.com/:w:/r/sites/ContractManagement/Shared%20Documents/Contracts/${year}/${cleanNum}/${cleanNum}_Contract_F-CM-018.docx?action=edit`;
    const hash = 'a1b2c3d4e5f60718293a4b5c6d7e8f901234567890abcdef1234567890abcdef';

    if (app) {
      app.signingDocumentUrl = webUrl;
      app.signingDocumentSource = 'AutoGeneratedSharePoint';
      app.signingDocumentSha256 = hash;
    }

    return {
      applicationId,
      sharePointWebUrl: webUrl,
      wordOnlineEditUrl: webUrl,
      sha256Checksum: hash,
      driveItemId: `SP-ITEM-${Date.now()}`,
      folderPath: `Contracts/${year}/${cleanNum}`,
      fileName: `${cleanNum}_Contract_F-CM-018.docx`,
      generatedAt: new Date().toISOString(),
    };
  },

  replaceSharePointContract: async (applicationId: string, fileName: string) => {
    const app = MOCK_APPLICATIONS.find((a) => a.id === applicationId);
    const appNum = app ? app.applicationNumber : 'APP-2026-0001';
    const year = new Date().getFullYear();
    const cleanNum = appNum.replace(/[^a-zA-Z0-9-]/g, '');
    const webUrl = `https://dvsins.sharepoint.com/:w:/r/sites/ContractManagement/Shared%20Documents/Contracts/${year}/${cleanNum}/${fileName}?action=edit`;
    const newHash = 'f9e8d7c6b5a41234567890abcdef1234567890abcdef1234567890abcdef1234';

    if (app) {
      app.signingDocumentUrl = webUrl;
      app.signingDocumentSource = 'ManualSharePointUpload';
      app.signingDocumentSha256 = newHash;
    }

    return {
      applicationId,
      sharePointWebUrl: webUrl,
      wordOnlineEditUrl: webUrl,
      sha256Checksum: newHash,
      driveItemId: `SP-ITEM-REPLACED-${Date.now()}`,
      folderPath: `Contracts/${year}/${cleanNum}`,
      fileName,
      generatedAt: new Date().toISOString(),
    };
  },

  validateSharePointLink: async (url: string) => {
    const u = (url || '').trim().toLowerCase();
    if (!u.startsWith('https://')) {
      return {
        isValid: false,
        validatedUrl: url,
        httpStatusCode: 400,
        isAccessible: false,
        errorMessage: 'URL ต้องขึ้นต้นด้วย https://',
        validatedAt: new Date().toISOString(),
      };
    }
    if (!u.includes('dvsins.sharepoint.com')) {
      return {
        isValid: false,
        validatedUrl: url,
        httpStatusCode: 403,
        isAccessible: false,
        errorMessage: 'URL ต้องอยู่ภายใต้โดเมนองค์กร dvsins.sharepoint.com',
        validatedAt: new Date().toISOString(),
      };
    }
    if (!u.endsWith('.docx') && !u.endsWith('.doc') && !u.includes('/:w:/')) {
      return {
        isValid: false,
        validatedUrl: url,
        httpStatusCode: 400,
        isAccessible: false,
        errorMessage: 'ไฟล์สัญญาต้องเป็นประเภทเอกสาร Word (.docx หรือ .doc)',
        validatedAt: new Date().toISOString(),
      };
    }

    return {
      isValid: true,
      validatedUrl: url,
      httpStatusCode: 200,
      isAccessible: true,
      tenantName: 'dvsins.sharepoint.com',
      validatedAt: new Date().toISOString(),
    };
  },

  triggerTeamsApproval: async (command: any) => {
    const app = MOCK_APPLICATIONS.find((a) => a.id === command.applicationId);
    if (app) assertScreeningPassed(app);
    const ordered = Array.isArray(command.approvers) ? command.approvers : [];
    const firstApprover = ordered[0]?.user;
    const secondApprover = ordered[1]?.user;
    const a1Email = command.approver1Email || firstApprover?.email || firstApprover?.userPrincipalName || ordered[0]?.email || '';
    const a1Name = command.approver1Name || firstApprover?.displayNameTh || firstApprover?.displayName || ordered[0]?.name || '';
    const a2Email = command.approver2Email || secondApprover?.email || secondApprover?.userPrincipalName || ordered[1]?.email;
    const a2Name = command.approver2Name || secondApprover?.displayNameTh || secondApprover?.displayName || ordered[1]?.name;
    if (app) {
      app.status = 'PendingExecutiveApproval';
      app.statusDisplayNameTh = STATUS_LABELS_TH['PendingExecutiveApproval'];
      app.approver1Email = a1Email;
      app.approver1Name = a1Name;
      app.approver2Email = a2Email;
      app.approver2Name = a2Name;
      app.signingDocumentUrl = command.signingDocumentUrl;
      app.currentApprovalStage = 'PendingApprover1';
    }

    return {
      applicationId: command.applicationId,
      trackingId: `TRK-${Date.now()}`,
      initialStage: 2,
      status: 'PendingExecutiveApproval',
      approver1Email: a1Email,
      dispatchedAt: new Date().toISOString(),
      isSuccessful: true,
    };
  },

  getApprovalAuditTimeline: async (applicationId: string) => {
    const app = MOCK_APPLICATIONS.find((a) => a.id === applicationId);
    const appNum = app ? app.applicationNumber : 'APP-2026-0001';

    return {
      applicationId,
      applicationNumber: appNum,
      currentStage: app?.currentApprovalStage || 'Completed',
      status: app?.status || 'ActiveTemporary',
      timeline: [
        {
          id: 'txn-1',
          applicationId,
          stageNumber: 0,
          stageName: 'ยื่นคำขอจากสาขา (Branch Submission)',
          approverName: 'นายพิทักษ์ สาขาดี',
          approverEmail: 'branch.officer@deves.co.th',
          approverPosition: 'เจ้าหน้าที่บริหารงานสาขา',
          approverIpAddress: '192.168.10.25',
          decision: 'Approved' as const,
          decisionNotes: 'ตรวจสอบหลักฐานผู้สมัครและเอกสารค้ำประกันเบื้องต้นครบถ้วน',
          teamsMessageId: 'N/A',
          flowRunId: 'INIT-BRANCH-001',
          reviewedDocumentUrl: 'N/A',
          reviewedDocumentSha256: 'N/A',
          decidedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
        },
        {
          id: 'txn-2',
          applicationId,
          stageNumber: 1,
          stageName: 'สำนักงานใหญ่ตรวจสอบและส่งเข้า Teams (HO BU Review)',
          approverName: 'นางสาวรัตนา มั่นคง',
          approverEmail: 'ho.reviewer@deves.co.th',
          approverPosition: 'เจ้าหน้าที่พิจารณาคำขอ สำนักงานใหญ่',
          approverIpAddress: '10.20.1.15',
          decision: 'Approved' as const,
          decisionNotes: 'ผลตรวจ ปปง. และ คปภ. ผ่านเกณฑ์ จัดทำร่างสัญญา F-CM-018 บน SharePoint เรียบร้อย',
          teamsMessageId: 'TEAMS-MSG-001',
          flowRunId: 'FLOW-DISPATCH-991',
          reviewedDocumentUrl: app?.signingDocumentUrl || 'https://dvsins.sharepoint.com/contracts/F-CM-018.docx?action=edit',
          reviewedDocumentSha256: app?.signingDocumentSha256 || 'a1b2c3d4e5f60718293a4b5c6d7e8f901234567890abcdef1234567890abcdef',
          decidedAt: new Date(Date.now() - 3600000 * 5).toISOString(),
        },
        {
          id: 'txn-3',
          applicationId,
          stageNumber: 2,
          stageName: 'ผู้จัดการฝ่ายพิจารณาลงนาม (Stage 1 Approver)',
          approverName: 'นายมนตรี สุขเกษม',
          approverEmail: 'montree.s@deves.co.th',
          approverPosition: 'ผู้จัดการฝ่าย สายงานบริหารตัวแทนนายหน้า',
          approverIpAddress: '10.20.1.8',
          decision: 'Approved' as const,
          decisionNotes: 'ตรวจสัญญาแต่งตั้งบน Word Online เรียบร้อย มีคุณสมบัติเหมาะสม อนุมัติสิทธิ์ขายชั่วคราว',
          teamsMessageId: 'TEAMS-MSG-002',
          flowRunId: 'FLOW-CALLBACK-102',
          reviewedDocumentUrl: app?.signingDocumentUrl || 'https://dvsins.sharepoint.com/contracts/F-CM-018.docx?action=edit',
          reviewedDocumentSha256: app?.signingDocumentSha256 || 'a1b2c3d4e5f60718293a4b5c6d7e8f901234567890abcdef1234567890abcdef',
          decidedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
        },
      ],
    };
  }
};

type Engine = typeof RawMockDataEngine;

/**
 * ทุกคำสั่งของ mock engine จะบันทึกข้อมูลลง localStorage หลังทำงานเสร็จ
 * (ยกเว้น resetDemo ที่ล้างข้อมูลเอง)
 */
export const MockDataEngine: Engine = Object.fromEntries(
  Object.entries(RawMockDataEngine).map(([name, fn]) => [
    name,
    async (...args: unknown[]) => {
      const result = await (fn as (...a: unknown[]) => Promise<unknown>)(...args);
      const isReset = name === 'triggerDaemonSimulation' && args[0] === 'resetDemo';
      if (!isReset) saveDemoData();
      return result;
    },
  ])
) as Engine;
