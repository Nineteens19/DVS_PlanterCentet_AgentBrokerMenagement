import {
  AgentApplicationDetailDto,
  LegalReworkStage,
  NotificationEvent,
} from '../types/domain';
import {
  ACTIVE_TEMPORARY_LABEL_TH,
  LEGAL_DEADLINE_30_DAYS,
  LEGAL_DEADLINE_90_DAYS,
  addDaysIso,
} from './displayLabels';

export function prependNotification(
  app: AgentApplicationDetailDto,
  event: NotificationEvent,
  toName: string,
  toEmail: string,
  subject: string,
  detail?: string,
  sentAt = new Date().toISOString()
): AgentApplicationDetailDto {
  return {
    ...app,
    notificationLog: [
      {
        id: `ntf-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
        event,
        to: toEmail,
        toName,
        subject: `[${app.applicationNumber}] ${subject}`,
        detail,
        sentAt,
      },
      ...(app.notificationLog || []),
    ],
  };
}

export function applyMdExecutiveDecision(
  app: AgentApplicationDetailDto,
  isApproved: boolean,
  mdApproverId: string,
  remarks?: string,
  nowIso = new Date().toISOString()
): AgentApplicationDetailDto {
  if (isApproved) {
    return {
      ...app,
      status: 'ReviewPremium',
      statusDisplayNameTh: 'รอฝ่ายบริหารจัดการเบี้ย',
      approvedCreditLimit: app.requestedCreditLimit,
      commissionPercentage: app.commissionPercentage || 15.0,
      hasMdSignedBefore: true,
      mdSignedAt: nowIso,
      assignedMdId: mdApproverId,
      updatedAt: nowIso,
    };
  }

  return prependNotification(
    {
      ...app,
      status: 'ExecutiveRejected',
      statusDisplayNameTh: 'ไม่อนุมัติ (ยกเลิก)',
      assignedMdId: mdApproverId,
      updatedAt: nowIso,
    },
    'ExecutiveRejected',
    app.profile?.firstNameTh || 'ผู้ยื่นคำขอ',
    app.profile?.email || 'branch@deves.co.th',
    'MD ไม่อนุมัติใบคำขอ',
    remarks,
    nowIso
  );
}

/**
 * ฝ่ายบริหารจัดการเบี้ย: เปิด Agent/Source ชั่วคราว (`ActiveTemporary`)
 * ตาม Section 8.3: ใช้คำว่า "เปิดขายชั่วคราว (อยู่ระหว่างตรวจสัญญา)" และยังไม่เริ่มนับ SLA
 * จนกว่านิติกรรมจะบันทึกวันรับเอกสารฉบับจริง (`legalReceivedAt`)
 */
export function applyProvisionProvisionalCodes(
  app: AgentApplicationDetailDto,
  agentCode: string,
  sourceCode: string,
  approvedLimit: number,
  commission: number,
  nowIso = new Date().toISOString()
): AgentApplicationDetailDto {
  return {
    ...app,
    agentCode,
    sourceCode,
    approvedCreditLimit: approvedLimit,
    commissionPercentage: commission,
    status: 'ActiveTemporary',
    statusDisplayNameTh: ACTIVE_TEMPORARY_LABEL_TH,
    legalReceivedAt: undefined,
    slaDueDate: undefined,
    sla30DayDeadline: undefined,
    sla90DayDeadline: undefined,
    slaDaysRemaining: undefined,
    legalReworkStage: 'None',
    updatedAt: nowIso,
  };
}

/**
 * นิติกรรม: บันทึกวันรับเอกสารฉบับจริง (Start SLA +31 หรือ +91 วัน)
 */
export function applyLegalPhysicalReceiptStartSla(
  app: AgentApplicationDetailDto,
  receivedDateIso: string,
  hasCollateralWaiver: boolean,
  nowIso = new Date().toISOString()
): AgentApplicationDetailDto {
  if (app.legalReworkStage && app.legalReworkStage !== 'None') {
    throw new Error('ไม่สามารถเริ่มนับ SLA ขณะที่รายการยังอยู่ระหว่างแก้ไขจากคำสั่ง Reject ของนิติกรรม');
  }
  const cleanDate = receivedDateIso.slice(0, 10);
  const slaTargetDays: 31 | 91 = hasCollateralWaiver ? LEGAL_DEADLINE_90_DAYS : LEGAL_DEADLINE_30_DAYS;
  const dueIso = `${addDaysIso(cleanDate, slaTargetDays)}T23:59:59`;
  const sla30 = `${addDaysIso(cleanDate, LEGAL_DEADLINE_30_DAYS)}T23:59:59`;
  const sla90 = `${addDaysIso(cleanDate, LEGAL_DEADLINE_90_DAYS)}T23:59:59`;

  const remainingDays = Math.ceil(
    (new Date(dueIso).getTime() - new Date(nowIso).getTime()) / (1000 * 60 * 60 * 24)
  );

  return {
    ...app,
    legalReceivedAt: cleanDate,
    hasCollateralWaiver,
    slaTargetDays,
    slaDueDate: dueIso,
    sla30DayDeadline: sla30,
    sla90DayDeadline: sla90,
    slaDaysRemaining: remainingDays,
    legalRejectReason: undefined,
    documentTracking: {
      ...(app.documentTracking || {}),
      legalReceivedAt: cleanDate,
      legalDecision: undefined,
      legalDecisionAt: undefined,
    },
    updatedAt: nowIso,
  };
}

/**
 * นิติกรรม: Reject เอกสารฉบับจริง -> แจ้งคู่ขนานทั้งฝ่ายเบี้ยฯ และ สนญ. พร้อมคงรหัส Agent/Source เดิม (`ActiveTemporary`)
 */
export function applyLegalRejectParallel(
  app: AgentApplicationDetailDto,
  missingDocs: string[],
  remarks: string,
  nowIso = new Date().toISOString()
): AgentApplicationDetailDto {
  const cleanDocs = (missingDocs || []).map((s) => s.trim()).filter(Boolean);
  const cleanRemarks = (remarks || '').trim();
  if (cleanDocs.length === 0 && !cleanRemarks) {
    throw new Error('กรุณาระบุเอกสารที่ขาดอย่างน้อย 1 รายการ หรือกรอกหมายเหตุ Reject');
  }

  const combinedReason = [
    cleanDocs.length > 0 ? `เอกสารขาด: ${cleanDocs.join(', ')}` : '',
    cleanRemarks,
  ]
    .filter(Boolean)
    .join(' | ');

  let updated: AgentApplicationDetailDto = {
    ...app,
    // คงสถานะ ActiveTemporary และคงรหัส agentCode/sourceCode เดิมไว้เสมอ (BR-LR-02)
    status: 'ActiveTemporary',
    statusDisplayNameTh: ACTIVE_TEMPORARY_LABEL_TH,
    legalReworkStage: 'HoTriage' as LegalReworkStage,
    reworkRoundCount: (app.reworkRoundCount || 0) + 1,
    legalRejectNotifiedPremiumAt: nowIso,
    legalRejectNotifiedHoAt: nowIso,
    legalRejectMissingDocs: cleanDocs,
    legalRejectRemarks: cleanRemarks,
    legalRejectReason: combinedReason,
    // BR-SLA-03: ไม่เริ่มนับ SLA จนกว่าจะรับเอกสารจริงครบสมบูรณ์
    legalReceivedAt: undefined,
    slaDueDate: undefined,
    sla30DayDeadline: undefined,
    sla90DayDeadline: undefined,
    slaDaysRemaining: undefined,
    documentTracking: {
      ...(app.documentTracking || {}),
      legalReceivedAt: undefined,
      legalDecision: 'Rejected',
      legalDecisionAt: nowIso.slice(0, 10),
      legalCorrectionDates: [...(app.documentTracking?.legalCorrectionDates || []), nowIso.slice(0, 10)],
    },
    physicalContractRecord: {
      ...(app.physicalContractRecord || {}),
      status: 'Pending',
    },
    updatedAt: nowIso,
  };

  // แจ้งเตือนคู่ขนาน 1: ฝ่ายบริหารจัดการเบี้ย
  updated = prependNotification(
    updated,
    'LegalRejected',
    'ฝ่ายบริหารจัดการเบี้ย (แจ้งคู่ขนาน)',
    'premium.mgmt@deves.co.th',
    `[แจ้งคู่ขนาน-เบี้ย] นิติกรรม Reject เอกสาร (คงรหัส ${app.agentCode || '-'}/${app.sourceCode || '-'})`,
    combinedReason,
    nowIso
  );

  // แจ้งเตือนคู่ขนาน 2: สำนักงานใหญ่ (BU สนญ.)
  updated = prependNotification(
    updated,
    'LegalRejected',
    'สำนักงานใหญ่ BU สนญ. (แจ้งคู่ขนาน)',
    app.responsibleReviewer?.email || 'ho.bu@deves.co.th',
    `[แจ้งคู่ขนาน-สนญ.] นิติกรรม Reject — พิจารณาแก้ไขเองหรือส่งกลับสาขา`,
    combinedReason,
    nowIso
  );

  return updated;
}

export function applyHoTriageLegalReject(
  app: AgentApplicationDetailDto,
  returnToBranch: boolean,
  notes?: string,
  nowIso = new Date().toISOString()
): AgentApplicationDetailDto {
  if (app.legalReworkStage !== 'HoTriage') {
    throw new Error('คำขอไม่ได้อยู่ในสถานะรอ สนญ. พิจารณาเคส นิติกรรม Reject');
  }

  return {
    ...app,
    legalReworkStage: returnToBranch ? 'ReturnedToBranch' : 'HoTriage',
    reworkModeSelected: returnToBranch ? 'ReturnToBranch' : 'HoSelfEdit',
    hoRecheckNote: notes || app.hoRecheckNote,
    updatedAt: nowIso,
  };
}

export function applyBranchResubmitLegalReject(
  app: AgentApplicationDetailDto,
  notes?: string,
  nowIso = new Date().toISOString()
): AgentApplicationDetailDto {
  if (app.legalReworkStage !== 'ReturnedToBranch') {
    throw new Error('คำขอไม่ได้ถูกส่งกลับสาขาในรอบ นิติกรรม Reject');
  }
  return {
    ...app,
    legalReworkStage: 'HoTriage',
    hoRecheckNote: notes ? `[สาขาส่งแก้กลับ] ${notes}` : app.hoRecheckNote,
    updatedAt: nowIso,
  };
}

export function applyResubmitPostRework(
  app: AgentApplicationDetailDto,
  escalateToMd: boolean,
  notes?: string,
  nowIso = new Date().toISOString()
): AgentApplicationDetailDto {
  if (app.legalReworkStage !== 'HoTriage') {
    throw new Error('ส่งต่องานหลังแก้ไขได้จากสถานะ HoTriage เท่านั้น');
  }

  const shouldBypassMd = Boolean(app.hasMdSignedBefore) && !escalateToMd;
  const nextStage: LegalReworkStage = shouldBypassMd
    ? 'PremiumConfirmPending'
    : 'MdOptionalEscalation';

  return {
    ...app,
    bypassMdApproval: shouldBypassMd,
    legalReworkStage: nextStage,
    hoRecheckNote: notes || app.hoRecheckNote,
    updatedAt: nowIso,
  };
}

export function applyMdOptionalDecisionOnRework(
  app: AgentApplicationDetailDto,
  isApproved: boolean,
  mdApproverId: string,
  notes?: string,
  nowIso = new Date().toISOString()
): AgentApplicationDetailDto {
  if (app.legalReworkStage !== 'MdOptionalEscalation') {
    throw new Error('คำขอไม่ได้อยู่ในคิวเสนอลงนาม MD เพิ่มเติม');
  }
  if (isApproved) {
    return {
      ...app,
      hasMdSignedBefore: true,
      mdSignedAt: nowIso,
      assignedMdId: mdApproverId,
      legalReworkStage: 'PremiumConfirmPending',
      hoRecheckNote: notes ? `[MD ลงนามเพิ่มเติมแล้ว] ${notes}` : app.hoRecheckNote,
      updatedAt: nowIso,
    };
  }
  return {
    ...app,
    legalReworkStage: 'HoTriage',
    hoRecheckNote: notes ? `[MD ส่งกลับ สนญ.] ${notes}` : app.hoRecheckNote,
    updatedAt: nowIso,
  };
}

export function applyConfirmReworkAtPremium(
  app: AgentApplicationDetailDto,
  note?: string,
  nowIso = new Date().toISOString()
): AgentApplicationDetailDto {
  if (app.legalReworkStage !== 'PremiumConfirmPending') {
    throw new Error('รายการนี้ยังไม่ได้อยู่ในคิวรอยืนยันจากฝ่ายบริหารจัดการเบี้ย');
  }

  return {
    ...app,
    legalReworkStage: 'None',
    hoRecheckNote: note ? `[เบี้ยยืนยันรหัสเดิม ${app.agentCode}/${app.sourceCode}] ${note}` : app.hoRecheckNote,
    documentTracking: {
      ...(app.documentTracking || {}),
      premiumSentToLegalAt: nowIso.slice(0, 10),
    },
    updatedAt: nowIso,
  };
}
