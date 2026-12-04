export type CoreUserRole =
  | 'branch_officer'
  | 'ho_reviewer'
  | 'approver_md'
  | 'premium_reviewer'
  | 'auditor_legal'
  | 'admin';

export type UserRole = CoreUserRole | (string & {});

export type DataVisibilityScope =
  | 'OwnOnly'
  | 'SameBranchAllowed'
  | 'DepartmentHierarchy'
  | 'AssignedQueue'
  | 'Global';

export type SystemCapability =
  | 'ViewWorklist'
  | 'ViewSameBranch'
  | 'CreateIntake'
  | 'ReviewHeadOffice'
  | 'TriageLegalReject'
  | 'EscalateMdOptional'
  | 'ApproveMd'
  | 'ProvisionAgentSource'
  | 'ConfirmReworkToLegal'
  | 'VerifyLegalStartSla'
  | 'RejectLegalPhysical'
  | 'ViewSlaDashboard'
  | 'ManageRoleMatrix';

export type LegalReworkStage =
  | 'None'
  | 'HoTriage'
  | 'ReturnedToBranch'
  | 'MdOptionalEscalation'
  | 'PremiumConfirmPending';

export interface RoleDefinitionDto {
  roleKey: UserRole;
  nameTh: string;
  nameEn: string;
  isSystemCore: boolean;
  defaultScope: DataVisibilityScope;
  capabilities: Record<SystemCapability, boolean>;
  updatedAt: string;
  updatedBy: string;
}

export interface BranchSharingPolicyDto {
  branchCode: string;
  branchName: string;
  departmentCode: string;
  departmentNameTh: string;
  sameBranchAllowed: boolean;
}

export interface RoleMatrixState {
  version: number;
  roles: RoleDefinitionDto[];
  branchPolicies: BranchSharingPolicyDto[];
  auditLog: { timestamp: string; actor: string; action: string }[];
}

export interface LdapDevesLookupTrace {
  username: string;
  ldapMatched: boolean;
  departmentCode: string;
  departmentNameTh: string;
  subordinateBranchCodes: string[];
  roleKey: UserRole;
  requiresDevesMasterLookup: boolean;
  devesMasterBranchCode?: string;
  devesMasterBranchName?: string;
  effectiveScope: DataVisibilityScope;
  lookupSucceeded: boolean;
}

export interface UserProfile {
  personaId?: string;
  userId: string;
  username: string;
  fullName: string;
  role: UserRole;
  roleDisplayName: string;
  branchCode: string;
  branchName: string;
  email: string;
  /** ฝ่าย/หน่วยงานตามข้อมูลผู้ใช้ใน LDAP AD */
  department?: string;
  departmentCode?: string;
  subordinateBranchCodes?: string[];
}

export type AgentType = 'Individual' | 'Corporate';

export type ApplicationStatus =
  | 'Draft'
  | 'Submitted'
  | 'PendingHeadOfficeReview'
  | 'DeficiencyPendingBranch'
  | 'PendingExecutiveApproval'
  | 'ExecutiveRejected'
  | 'ReviewPremium'
  | 'CoreAutoProvisioning'
  | 'ActiveTemporary'
  | 'Suspended30D'
  | 'Terminated90D'
  | 'ActivePermanent'
  | 'Approved'
  | 'Active'
  | 'Rejected';

/** LandTitleDeed / GovernmentBond เป็นค่าเดิม ปัจจุบันจัดเป็น Other (หลักประกันอื่นๆ) */
export type CollateralType =
  | 'None'
  | 'LandTitleDeed'
  | 'BankGuarantee'
  | 'CashDeposit'
  | 'GovernmentBond'
  | 'Other';

// ==========================================================================
// Intake Wizard Step 1: Client / Agent / Source
// Field spec: "Field จอเปิดรายการ.xlsx"
//   - sheet "Client Personal"  -> ClientRegistrationDto (Personal)
//   - sheet "Client Corporate" -> ClientRegistrationDto (Corporate)
//   - sheet "Agent"            -> AgentRegistrationDto  (ลำดับข้อ 1-39)
//   - sheet "Source"           -> SourceRegistrationDto (ลำดับข้อ 1-38)
// ==========================================================================

export type ClientType = 'Personal' | 'Corporate';

/** ทางเลือกของผู้ใช้ในส่วน Client ตาม work flow */
export type ClientEntryMode =
  | 'existing' // ระบุเลข Client ที่มีอยู่แล้ว
  | 'create' // ไม่ระบุ และต้องการสร้าง Client ใหม่
  | 'skip'; // ไม่ระบุ ข้ามไปกรอกเลข Agent

/** ทางเลือกของผู้ใช้ในส่วน Agent ตาม work flow */
export type AgentEntryMode =
  | 'existing' // ระบุเลข Agent ที่มีอยู่แล้ว
  | 'create'; // ระบุรายละเอียดเพื่อสร้าง Agent ใหม่

/** Source ข้อ 5: ประเภทคำนำหน้า */
export type SourceTitleCategory = 'Corporate' | 'Personal' | 'DevesStaff';

/** Source ข้อ 24: ใบอนุญาตนายหน้า */
export type BrokerLicenceFlag = 'HasLicence' | 'NoLicence';

export interface ClientRegistrationDto {
  clientType: ClientType;
  clientNo?: string;
  branchCode?: string;
  clientStatus?: string;
  effectiveDate?: string;

  // Corporate
  corporateRegistrationNo?: string;
  /** หมายเหตุ: ไม่มีในชีท Excel แต่จำเป็นเพราะ Agent ข้อ 7 อ้าง "ตามข้อมูล Client" */
  companyNameTh?: string;
  staffNumber?: string;

  // Personal
  nationalId?: string;
  titleTh?: string;
  firstNameTh?: string;
  lastNameTh?: string;
  birthDate?: string;
  gender?: string;
  maritalStatus?: string;
  nationality?: string;
  nameFormat?: string;
  companyDoctor?: string;

  // ใช้ร่วมกันทั้ง 2 ประเภท
  country?: string;
  language?: string;
  isVip?: boolean;
  phone1?: string;
  phone2?: string;
  addressNo?: string;
  building?: string;
  moo?: string;
  soi?: string;
  road?: string;
  province?: string;
  district?: string;
  subDistrict?: string;
  postalCode?: string;

  /** ชื่อที่ได้จากการค้นหาด้วยเลข Client (โหมด existing) */
  resolvedDisplayName?: string;
}

export interface AgentRegistrationDto {
  agentNo?: string; // 1 (auto / กรอกเองเมื่อเลือกโหมด existing)
  accountType?: string; // 2
  agentGroup?: string; // 3
  effectiveDate?: string; // 4
  titleCategory?: string; // 5 (auto ตามประเภท Client)
  titleTh?: string; // 6
  firstNameTh?: string; // 7 (ตามข้อมูล Client)
  lastNameTh?: string; // 8 (ตามข้อมูล Client)
  branchCode?: string; // 9 (ตามข้อมูล Client)
  taxPayerNo?: string; // 10 (ตามข้อมูล Client)
  daysCredit?: string; // 11
  statementRequired?: string; // 12
  distributionChannel?: string; // 13 D / Channel
  renewalList?: string; // 14
  settlementBasis?: string; // 15
  email?: string; // 16
  agentType?: string; // 18 (auto จาก Account Type)
  status?: string; // 19
  terminated?: string; // 20
  agentLicenceNo?: string; // 21
  lossRecoveryAcc?: string; // 22 (auto)
  staffId?: string; // 23 (auto)
  reportingLevel?: string; // 24
  bank?: string; // 25
  /** 25.1 เพิ่มใหม่ (รอยืนยัน): ไม่มีในชีท Agent แต่หน้าตรวจสอบต้องแสดงเลขบัญชี */
  bankAccountNo?: string;
  /** 25.2 เพิ่มใหม่ (รอยืนยัน) */
  bankAccountName?: string;
  branchAgent?: string; // 26
  statementOs?: string; // 27
  dbNoteToAgent?: string; // 28
  area?: string; // 29
  sourceOfBusiness?: string; // 30
  credit?: string; // 31 (auto)
  creditLimit?: number; // 32
  sourceCode?: string; // 33
  handleCode?: string; // 34
  licenceIssueDate?: string; // 35
  licenceExpiryDate?: string; // 36
  licenceNo?: string; // 37 (auto)
  taxIdNo?: string; // 38 (auto)
  departmentCode?: string; // 39

  /** ชื่อที่ได้จากการค้นหาด้วยเลข Agent (โหมด existing) */
  resolvedDisplayName?: string;
}

export interface SourceRegistrationDto {
  sourceGroup?: string; // 1
  sourceType?: string; // 2
  sourceDataStatus?: string; // 3
  effectiveDate?: string; // 4
  titleCategory?: SourceTitleCategory; // 5
  titleOrStaffCode?: string; // 6 (ชื่อ field เปลี่ยนตามข้อ 5)
  firstName?: string; // 7
  lastName?: string; // 8
  branchCode?: string; // 9
  handle?: string; // 10
  departmentCode?: string; // 11 รหัสฝ่าย (SDept)
  requestingDepartment?: string; // 12
  oicChannel?: string; // 13
  companyChannel?: string; // 14
  remark?: string; // 15
  status?: string; // 16 (fix = ใช้งาน)
  creditLimit?: number; // 17
  creditTerm?: string; // 18
  creditTermMotor?: string; // 19
  creditTermFire?: string; // 20
  creditTermMisc?: string; // 21
  creditTermCargo?: string; // 22
  creditTermMarine?: string; // 23
  brokerLicence?: BrokerLicenceFlag; // 24
  licenceTitleTh?: string; // 25
  licenceFullNameTh?: string; // 26
  brokerLicenceNo?: string; // 27
  brokerType?: string; // 28
  licenceRunningNo?: string; // 29
  creditAmount?: number; // 30
  phoneNumber?: string; // 31
  email?: string; // 32
  licenceTitleEn?: string; // 33
  licenceFullNameEn?: string; // 34
  addressLine1?: string; // 35
  addressLine2?: string; // 36
  addressLine3?: string; // 37
  bAmch?: string; // 38
}

/** ข้อมูลรวมของขั้นตอน "เปิดรายการ" (Client -> Agent -> Source) */
export interface IntakeOpeningDto {
  clientMode: ClientEntryMode;
  agentMode: AgentEntryMode;
  client: ClientRegistrationDto;
  agent: AgentRegistrationDto;
  source: SourceRegistrationDto;
}

export interface AgentProfileDto {
  id?: string;
  titleTh?: string;
  titleEn?: string;
  firstNameTh: string;
  lastNameTh: string;
  firstNameEn?: string;
  lastNameEn?: string;
  nationalIdOrTaxId: string;
  dateOfBirth?: string;
  birthDate?: string;
  phoneNumber?: string;
  email?: string;
  address?: string;
  bankName?: string;
  bankAccountNumber?: string;
  bankAccountName?: string;
  licenseNumber?: string;
  licenseExpiryDate?: string;
}

/** กลุ่มผู้ค้ำประกัน: แต่ละกลุ่มมีหลักเกณฑ์รายได้และเอกสารประกอบต่างกัน */
export type GuarantorGroup = 'PrivateEmployee' | 'GovernmentOfficer' | 'StateEnterprise' | 'BusinessOwner' | 'Other';

export interface GuarantorDto {
  id?: string;
  /** กลุ่มผู้ค้ำ */
  guarantorGroup?: GuarantorGroup;
  /** วงเงินค้ำประกันที่ผู้ค้ำรายนี้รับผิด (บาท) */
  liabilityLimit?: number;
  /** หมายเหตุ (free text) */
  remark?: string;
  titleTh?: string;
  titleEn?: string;
  firstNameTh: string;
  lastNameTh: string;
  nationalId: string;
  relationship?: string;
  employerName?: string;
  position?: string;
  monthlySalary?: number;
  contactPhone?: string;
  /** วันที่บัตรประชาชนหมดอายุ (YYYY-MM-DD) */
  idCardExpiryDate?: string;
  /** เลขที่บัตรข้าราชการ (เมื่ออาชีพเป็นข้าราชการ / รัฐวิสาหกิจ) */
  officialCardNo?: string;
  /** วันที่บัตรข้าราชการหมดอายุ (YYYY-MM-DD) */
  officialCardExpiryDate?: string;
}

export interface CollateralDto {
  type: CollateralType;
  documentRefNumber?: string;
  appraisedValue?: number;
  description?: string;
  /** หมายเหตุ (free text) */
  remark?: string;
  /** หนังสือค้ำประกันธนาคาร: ธนาคารที่ออกหนังสือ (รหัสธนาคาร) */
  issuingBank?: string;
  /** หนังสือค้ำประกันธนาคาร: สาขาที่ออกหนังสือ */
  issuingBranch?: string;
  /** หนังสือค้ำประกันธนาคาร: วันที่หมดอายุ (YYYY-MM-DD) */
  expiryDate?: string;
  /** ไม่มีหลักประกัน: มีบันทึกภายในอนุโลมไม่ต้องมีผู้ค้ำประกัน */
  waivedByInternalMemo?: boolean;
}

/** ผู้รับผิดชอบใบคำขอ (ผู้ตรวจสอบโดยสำนักงานใหญ่) รับอีเมลแจ้งเตือนทุกเหตุการณ์ของใบคำขอ */
export interface ResponsibleReviewerDto {
  id: string;
  name: string;
  email: string;
  position?: string;
}

export type NotificationEvent =
  | 'NewApplication'
  | 'ResponsibleAssigned'
  | 'HoDeficiency'
  | 'ExecutiveRejected'
  | 'PremiumRejected'
  | 'LegalRejected'
  /** ครบ SLA 30 / 90 วัน: แจ้งนิติกรรมและฝ่ายบริหารจัดการเบี้ย */
  | 'SlaDue30'
  | 'SlaDue90'
  /** ฝ่ายบริหารจัดการเบี้ยระงับสิทธิ์ชั่วคราว / ปิดรหัสถาวร */
  | 'SlaSuspended'
  | 'SlaTerminated';

/** รายการที่ครบ SLA และรอฝ่ายบริหารจัดการเบี้ยดำเนินการ */
export type SlaDueType = 'SLA30' | 'SLA90';

/** บันทึกอีเมลแจ้งเตือน (จำลอง) */
export interface NotificationLogDto {
  id: string;
  event: NotificationEvent;
  to: string;
  toName?: string;
  subject: string;
  detail?: string;
  sentAt: string;
}

/** วันที่ติดตามเส้นทางเอกสารต้นฉบับ (YYYY-MM-DD) แสดงให้เห็นทุกขั้นตอน */
export interface DocumentTrackingDto {
  /** สนญ. ตรวจรับ: วันที่ BU ส่งงาน (เอกสารตัวจริง) ให้ PM */
  buSentToPmAt?: string;
  /** ฝ่ายบริหารจัดการเบี้ยได้รับเอกสาร */
  premiumReceivedAt?: string;
  /** ฝ่ายบริหารจัดการเบี้ยส่งเอกสารให้นิติกรรม */
  premiumSentToLegalAt?: string;
  /** นิติกรรมได้รับเอกสารต้นฉบับ (จุดเริ่มนับ 30 / 90 วัน โดยวันรุ่งขึ้นเป็นวันที่ 1) */
  legalReceivedAt?: string;
  /** นิติกรรมตรวจผ่านหรือ Reject */
  legalDecisionAt?: string;
  legalDecision?: 'Passed' | 'Rejected';
  /** วันที่นิติกรรมได้รับเอกสารรอบล่าสุด (กรณีถูก Reject แล้วส่งใหม่) */
  legalLatestReceivedAt?: string;
  /** วันที่ส่งแก้ไข (Reject ส่งคืนฝ่ายบริหารจัดการเบี้ย) เรียงตามครั้งที่ */
  legalCorrectionDates?: string[];
}

export interface AttachmentDto {
  id: string;
  fileName: string;
  fileSizeBytes: number;
  contentType: string;
  documentType: string;
  uploadedAt?: string;
  isVerified?: boolean;
}

export interface ComplianceRecordDto {
  amloStatus: 'Clear' | 'PepOrange' | 'DesignatedSanction';
  oicBlacklistStatus: 'Clear' | 'Found';
  requiresDirectorApproval: boolean;
  screenedAt: string;
  screenedBy: string;
}

export interface CoreSyncTransactionDto {
  id: string;
  targetSystem: 'Deves Master' | 'AS400' | 'APAR' | 'SAP' | 'PCSDIS';
  status: 'Pending' | 'Success' | 'Failed';
  errorMessage?: string;
  completedAt?: string;
}

export interface PhysicalContractRecordDto {
  status: 'Pending' | 'Archived';
  /** เลขที่สัญญานายหน้า / ตัวแทน */
  contractNumber?: string;
  /** เดิมใช้เก็บหมายเลขกล่อง ปัจจุบันเก็บค่าเดียวกับ contractNumber เพื่อความเข้ากันได้ */
  archiveBoxNumber?: string;
  legalAuditorNotes?: string;
  receivedAtLegalAt?: string;
  /** สถานะสัญญา (Excel: Active / Close) */
  contractStatus?: 'Active' | 'Close';
  /** วันที่ปิดสัญญา (YYYY-MM-DD) เมื่อสถานะ = Close */
  closedAt?: string;
}

// ==========================================
// Intake Wizard Step 3: เอกสารแนบแบบวางลิงก์
// ==========================================

export interface DocumentLinkDto {
  id: string;
  /** ชื่อเอกสาร (ไม่บังคับ) */
  title?: string;
  url: string;
}

export interface DocumentLinkGroupDto {
  id: string;
  /** หัวข้อกลุ่มเอกสาร ค่าเริ่มต้นคือ "เอกสารแนบ" */
  header: string;
  links: DocumentLinkDto[];
}

export interface AgentApplicationDetailDto {
  id: string;
  applicationNumber: string;
  applicantName?: string;
  agentType: AgentType;
  branchCode: string;
  branchName: string;
  status: ApplicationStatus;
  statusDisplayNameTh: string;
  requestedCreditLimit: number;
  approvedCreditLimit?: number;
  commissionPercentage?: number;
  paymentTermMotorDays: number;
  paymentTermNonMotorDays: number;
  agentCode?: string;
  sourceCode?: string;
  /** เลขที่สัญญากลาง (ลำดับ/พ.ศ.) ระบบรันตามลำดับการยื่นใบสมัครในปี */
  centralContractNo?: string;
  /** ฝ่ายที่ส่งสัญญามาตรวจ (ดึงจาก AD ของผู้สร้างรายการ) */
  submittingDepartment?: string;
  /** สาขา (เฉพาะกรณีฝ่ายเป็นธุรกิจสาขาฯ) */
  submittingBranchName?: string;
  /** Visibility & Identity Anchors (P2026-009) */
  createdById?: string;
  createdByName?: string;
  departmentCode?: string;
  /** MD Sign-Off & Default Bypass Tracking */
  hasMdSignedBefore?: boolean;
  mdSignedAt?: string;
  assignedMdId?: string;
  bypassMdApproval?: boolean;
  /** Legal Reject Parallel Rework State while retaining ActiveTemporary + Agent/Source Codes */
  legalReworkStage?: LegalReworkStage;
  reworkRoundCount?: number;
  legalRejectNotifiedPremiumAt?: string;
  legalRejectNotifiedHoAt?: string;
  legalRejectMissingDocs?: string[];
  legalRejectRemarks?: string;
  reworkModeSelected?: 'HoSelfEdit' | 'ReturnToBranch';
  /** Deferred SLA Start Anchored on legalReceivedAt (+31 / +91 days) */
  legalReceivedAt?: string;
  slaDueDate?: string;
  slaTargetDays?: 31 | 91;
  hasCollateralWaiver?: boolean;
  unitExecutiveCode?: string;
  sla30DayDeadline?: string;
  sla90DayDeadline?: string;
  slaDaysRemaining?: number;
  suspendedAt?: string;
  suspensionReason?: string;
  /** ฝ่ายบริหารจัดการเบี้ยปิดรหัสถาวร (SLA 90) */
  terminatedAt?: string;
  terminationReason?: string;
  /** วันเวลาที่ระบบแจ้งเตือนนิติกรรมและฝ่ายเบี้ยว่าครบ SLA 30 / 90 วัน (แจ้งครั้งเดียว) */
  slaDue30NotifiedAt?: string;
  slaDue90NotifiedAt?: string;
  createdAt: string;
  submittedAt?: string;
  updatedAt?: string;
  profile: AgentProfileDto;
  /** ข้อมูลเปิดรายการ Client / Agent / Source (Intake Step 1) */
  opening?: IntakeOpeningDto;
  /** ผู้ค้ำคนแรก (คงไว้เพื่อความเข้ากันได้ ให้ใช้ guarantors) */
  guarantor?: GuarantorDto;
  /** ผู้ค้ำประกันทั้งหมด (มีได้หลายคน) */
  guarantors?: GuarantorDto[];
  collateral?: CollateralDto;
  responsibleReviewer?: ResponsibleReviewerDto;
  notificationLog?: NotificationLogDto[];
  documentTracking?: DocumentTrackingDto;
  legalRejectReason?: string;
  complianceRecord?: ComplianceRecordDto;
  physicalContractRecord?: PhysicalContractRecordDto;
  attachments: AttachmentDto[];
  /** เอกสารแนบแบบลิงก์ จัดกลุ่มตามหัวข้อ (ใช้แทนการอัปโหลดไฟล์) */
  documentLinks?: DocumentLinkGroupDto[];
  /** สนญ. ส่งกลับแก้ไข: รายการจาก Reject Checklist */
  deficiencyReasons?: string[];
  /** สนญ. ส่งกลับแก้ไข: รายละเอียดเพิ่มเติม */
  deficiencyNote?: string;
  deficiencyAt?: string;
  /** ฝ่ายบริหารเบี้ยตีกลับ: เหตุผลที่แจ้ง สนญ. ให้ตรวจซ้ำ */
  premiumRejectReason?: string;
  premiumDecisionAt?: string;
  /** สนญ. ตรวจซ้ำแล้วส่งกลับฝ่ายเบี้ย: บันทึกของ สนญ. */
  hoRecheckNote?: string;
  syncTransactions: CoreSyncTransactionDto[];
  signingDocumentUrl?: string;
  signingDocumentSource?: DocumentSourceType;
  signingDocumentType?: DocumentSourceType;
  signingDocumentSha256?: string;
  currentApprovalStage?: string;
  approver1Email?: string;
  approver1Name?: string;
  approver2Email?: string;
  approver2Name?: string;
}

export interface ApplicationListItemDto {
  id: string;
  applicationNumber: string;
  agentType: AgentType;
  applicantName: string;
  nationalIdOrTaxId: string;
  branchCode: string;
  branchName: string;
  requestedCreditLimit: number;
  approvedCreditLimit?: number;
  status: ApplicationStatus;
  statusDisplayNameTh: string;
  sla30DayDeadline?: string;
  sla90DayDeadline?: string;
  slaDaysRemaining?: number;
  /** ครบ SLA แล้วรอฝ่ายบริหารจัดการเบี้ยระงับสิทธิ์ (SLA30) หรือปิดรหัส (SLA90) */
  slaDue?: SlaDueType;
  requiresDirectorApproval?: boolean;
  createdById?: string;
  createdByName?: string;
  departmentCode?: string;
  hasMdSignedBefore?: boolean;
  assignedMdId?: string;
  bypassMdApproval?: boolean;
  legalReworkStage?: LegalReworkStage;
  reworkRoundCount?: number;
  legalRejectNotifiedPremiumAt?: string;
  legalRejectNotifiedHoAt?: string;
  legalRejectMissingDocs?: string[];
  legalRejectRemarks?: string;
  legalReceivedAt?: string;
  slaDueDate?: string;
  slaTargetDays?: 31 | 91;
  agentCode?: string;
  sourceCode?: string;
  createdAt: string;
  updatedAt: string;
  /** วันเวลาที่สาขากดยื่น (ใช้เรียงคิว สนญ.) */
  submittedAt?: string;
  /** วงเงินเครดิตตามข้อมูล Source (Source ข้อ 17) */
  sourceCreditLimit?: number;
  /** Credit Term ตามข้อมูล Source (ข้อ 18-23) */
  sourceCreditTerms?: Pick<
    SourceRegistrationDto,
    'creditTerm' | 'creditTermMotor' | 'creditTermFire' | 'creditTermMisc' | 'creditTermCargo' | 'creditTermMarine'
  >;
  responsibleReviewerName?: string;
  documentTracking?: DocumentTrackingDto;
  contractNumber?: string;
}

export interface SlaDashboardMetricsDto {
  totalApplications: number;
  activeTemporaryCount: number;
  nearDeadline7DaysCount: number;
  suspended30DCount: number;
  terminated90DCount: number;
  /** ครบ SLA 30 / 90 วัน รอฝ่ายบริหารจัดการเบี้ยดำเนินการ */
  slaDue30Count: number;
  slaDue90Count: number;
  activePermanentCount: number;
}

// ==========================================
// Enhancement Units 2, 3, 4 Domain Models
// ==========================================

export type DocumentSourceType = 'AutoGeneratedSharePoint' | 'ManualSharePointUpload' | 'ExternalReference';

export interface DirectoryUser {
  id: string;
  displayNameTh: string;
  displayNameEn: string;
  email: string;
  department: string;
  jobTitle: string;
  isExecutive: boolean;
  displayName?: string;
  userPrincipalName?: string;
}

export interface ApproverStep {
  stepNumber: number;
  title?: string;
  user: DirectoryUser | null;
}

export interface ApproverPickerSelection {
  approvers?: ApproverStep[];
  approver1: DirectoryUser | null;
  approver2: DirectoryUser | null;
  isApprover2Required: boolean;
  requiresStage2?: boolean;
  ccEmails?: string[];
  remarks: string;
}

export interface SharePointAutoDraftResult {
  applicationId: string;
  sharePointWebUrl: string;
  wordOnlineEditUrl: string;
  sha256Checksum: string;
  driveItemId: string;
  folderPath: string;
  fileName: string;
  generatedAt: string;
}

export interface SharePointValidationResult {
  isValid: boolean;
  validatedUrl: string;
  httpStatusCode: number;
  isAccessible: boolean;
  tenantName?: string;
  errorMessage?: string;
  validatedAt: string;
}

export type ApprovalDecision = 'Approved' | 'Rejected';

export interface AuditTimelineItem {
  id: string;
  applicationId: string;
  stageNumber: number;
  stageName: string;
  approverName: string;
  approverEmail: string;
  approverPosition?: string;
  approverIpAddress: string;
  decision: ApprovalDecision;
  decisionNotes?: string;
  teamsMessageId: string;
  flowRunId: string;
  reviewedDocumentUrl: string;
  reviewedDocumentSha256: string;
  decidedAt: string;
}

export interface AuditTimelineResponse {
  applicationId: string;
  applicationNumber: string;
  applicantName?: string;
  currentStage: string;
  status: string;
  approver1Email?: string;
  timeline: AuditTimelineItem[];
}

export interface TriggerTeamsApprovalCommand {
  applicationId: string;
  subject?: string;
  detail?: string;
  approvers?: ApproverStep[];
  approver1Email: string;
  approver1Name: string;
  approver1Position?: string;
  approver2Email?: string;
  approver2Name?: string;
  approver2Position?: string;
  ccEmails?: string[];
  signingDocumentUrl: string;
  signingDocumentSource?: DocumentSourceType;
  contractSha256Checksum?: string;
  requiresStage2Approval?: boolean;
  notes?: string;
  remarks?: string;
}

export interface TriggerApprovalResponse {
  applicationId: string;
  trackingId: string;
  initialStage: number;
  status: string;
  approver1Email?: string;
  dispatchedAt: string;
  isSuccessful: boolean;
  errorMessage?: string;
}
