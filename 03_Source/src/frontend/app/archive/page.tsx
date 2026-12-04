'use client';

import React, { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../services/apiClient';
import { ApplicationListItemDto, AgentApplicationDetailDto } from '../../types/domain';
import { DataTable, Column } from '../../components/ui/DataTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { SlaCountdownBadge } from '../../components/ui/SlaCountdownBadge';
import { Modal } from '../../components/ui/Modal';
import { ApplicationDetailModal } from '../../components/ui/ApplicationDetailModal';
import { DocumentTrackingCell } from '../../components/ui/TrackingViews';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { filterApplicationsForUser } from '../../services/visibilityEvaluator';
import {
  LEGAL_DEADLINE_30_DAYS,
  LEGAL_DEADLINE_90_DAYS,
  LEGAL_REJECT_CHECKLIST,
  LEGAL_REWORK_STAGE_LABELS_TH,
  addDaysIso,
  fmtDateTh,
  todayIso,
} from '../../services/displayLabels';
import { Archive, CheckCircle2, XCircle, Eye, Inbox, FileSignature, Settings2 } from 'lucide-react';

type LegalStep = 'awaitDocs' | 'awaitReceive' | 'awaitCheck' | 'rejected' | 'archived';

/** ขั้นตอนของนิติกรรม คำนวณจากวันที่เส้นทางเอกสาร */
const legalStep = (a: ApplicationListItemDto): LegalStep => {
  const t = a.documentTracking || {};
  if (t.legalDecision === 'Passed') return 'archived';
  // Reject แล้วส่งคืน BU สนญ. แก้ไขแบบ Parallel (คงรหัสขายชั่วคราวเดิม)
  if (a.legalReworkStage && a.legalReworkStage !== 'None') {
    return a.legalReworkStage === 'HoTriage' || a.legalReworkStage === 'ReturnedToBranch' || a.legalReworkStage === 'MdOptionalEscalation'
      ? 'rejected'
      : 'awaitReceive';
  }
  if (t.legalDecision === 'Rejected') return t.premiumSentToLegalAt ? 'awaitReceive' : 'rejected';
  if (t.legalReceivedAt) return 'awaitCheck';
  if (t.premiumSentToLegalAt) return 'awaitReceive';
  return 'awaitDocs';
};

const STEP_LABEL: Record<LegalStep, string> = {
  awaitDocs: 'รอฝ่ายเบี้ยส่งเอกสาร',
  awaitReceive: 'รอบันทึกรับเอกสาร',
  awaitCheck: 'รอยืนยันความถูกต้องเอกสารตัวจริง',
  rejected: 'Reject ส่งคืนฝ่ายเบี้ย (รอส่งเอกสารใหม่)',
  archived: 'บันทึกจัดเก็บแล้ว',
};

const STEP_CLASS: Record<LegalStep, string> = {
  awaitDocs: 'bg-[#E2E3E5] text-[#383D41] border-[#D6D8DB]',
  awaitReceive: 'bg-[#D1ECF1] text-[#0C5460] border-[#BEE5EB]',
  awaitCheck: 'bg-[#FFF3CD] text-[#856404] border-[#FFEEBA]',
  rejected: 'bg-[#F8D7DA] text-[#721C24] border-[#F5C6CB]',
  archived: 'bg-[#D4EDDA] text-[#155724] border-[#C3E6CB]',
};

export default function LegalContractPage() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const { currentUser, roleMatrix } = useAuth();

  const [stepFilter, setStepFilter] = useState<'all' | LegalStep>('all');
  const [active, setActive] = useState<AgentApplicationDetailDto | null>(null);
  const [isActionOpen, setIsActionOpen] = useState(false);
  const [detailApp, setDetailApp] = useState<AgentApplicationDetailDto | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  const [receivedAt, setReceivedAt] = useState('');
  const [hasCollateralWaiver, setHasCollateralWaiver] = useState(false);
  const [decision, setDecision] = useState<'Passed' | 'Rejected'>('Passed');
  const [decidedAt, setDecidedAt] = useState('');
  const [contractNumber, setContractNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [missingDocs, setMissingDocs] = useState<string[]>([]);

  // สถานะสัญญา Active / Close (หลังตรวจผ่านและบันทึกจัดเก็บแล้ว)
  const [statusApp, setStatusApp] = useState<AgentApplicationDetailDto | null>(null);
  const [contractStatus, setContractStatus] = useState<'Active' | 'Close'>('Active');
  const [closedAt, setClosedAt] = useState('');

  const { data: rawApplications = [] } = useQuery({
    queryKey: ['applications'],
    queryFn: () => apiClient.getApplications(),
  });

  const applications = useMemo(
    () => filterApplicationsForUser(rawApplications, currentUser, roleMatrix),
    [rawApplications, currentUser, roleMatrix]
  );

  const list = useMemo(
    () =>
      applications
        .filter((a) => ['ActiveTemporary', 'Suspended30D', 'Terminated90D', 'ActivePermanent'].includes(a.status))
        .filter((a) => stepFilter === 'all' || legalStep(a) === stepFilter),
    [applications, stepFilter]
  );

  const countStep = (s: LegalStep) =>
    applications
      .filter((a) => ['ActiveTemporary', 'Suspended30D', 'Terminated90D', 'ActivePermanent'].includes(a.status))
      .filter((a) => legalStep(a) === s).length;

  const reloadActive = async (id: string) => {
    await queryClient.invalidateQueries({ queryKey: ['applications'] });
    setActive(await apiClient.getApplicationById(id));
  };

  const receiptMutation = useMutation({
    mutationFn: () => apiClient.recordLegalPhysicalReceiptStartSla(active!.id, receivedAt, hasCollateralWaiver),
    onSuccess: async (app) => {
      await reloadActive(app.id);
      setDecidedAt(todayIso());
      showToast({
        type: 'success',
        title: 'บันทึกรับเอกสารตัวจริง & เริ่มนับ SLA (+31/+91 วัน) แล้ว',
        message: `ครบกำหนด SLA 30 วัน ${fmtDateTh(addDaysIso(app.documentTracking?.legalReceivedAt || receivedAt, LEGAL_DEADLINE_30_DAYS))}`,
      });
    },
    onError: (err: Error) => showToast({ type: 'error', title: 'บันทึกไม่สำเร็จ', message: err.message }),
  });

  const decisionMutation = useMutation({
    mutationFn: () => {
      if (decision === 'Rejected') {
        return apiClient.rejectLegalPhysicalParallel(active!.id, missingDocs, rejectReason.trim());
      }
      return apiClient.recordLegalDecision(active!.id, {
        decision,
        decidedAt,
        contractNumber,
        notes,
        reason: rejectReason,
      });
    },
    onSuccess: async (app) => {
      await queryClient.invalidateQueries({ queryKey: ['applications'] });
      setIsActionOpen(false);
      showToast({
        type: decision === 'Passed' ? 'success' : 'warning',
        title:
          decision === 'Passed'
            ? 'ยืนยันความถูกต้องและบันทึกจัดเก็บสัญญาแล้ว'
            : 'Reject คู่ขนานแล้ว (แจ้งเตือนฝ่ายเบี้ย & BU สนญ.)',
        message:
          decision === 'Passed'
            ? `เลขที่สัญญาหน่วยงาน ${contractNumber} (${app.applicationNumber})`
            : `คงรหัส ${app.agentCode || '-'} / ${app.sourceCode || '-'} ไว้ระหว่างแก้ไขเอกสาร`,
      });
    },
    onError: (err: Error) => showToast({ type: 'error', title: 'บันทึกไม่สำเร็จ', message: err.message }),
  });

  const statusMutation = useMutation({
    mutationFn: () => apiClient.setContractStatus(statusApp!.id, contractStatus, closedAt || undefined),
    onSuccess: async (app) => {
      await queryClient.invalidateQueries({ queryKey: ['applications'] });
      setStatusApp(null);
      showToast({
        type: 'success',
        title: 'บันทึกสถานะสัญญาแล้ว',
        message: `${app.applicationNumber}: ${contractStatus}`,
      });
    },
    onError: (err: Error) => showToast({ type: 'error', title: 'บันทึกไม่สำเร็จ', message: err.message }),
  });

  const openAction = async (row: ApplicationListItemDto) => {
    const app = await apiClient.getApplicationById(row.id);
    if (!app) return;
    setActive(app);
    const t = app.documentTracking || {};
    setReceivedAt(t.legalDecision === 'Rejected' ? '' : t.legalLatestReceivedAt || t.legalReceivedAt || todayIso());
    setHasCollateralWaiver(Boolean(app.hasCollateralWaiver));
    setDecision('Passed');
    setDecidedAt(todayIso());
    setContractNumber(app.physicalContractRecord?.contractNumber || '');
    setNotes('');
    setRejectReason('');
    setMissingDocs(app.legalRejectMissingDocs || []);
    setIsActionOpen(true);
  };

  const openStatus = async (row: ApplicationListItemDto) => {
    const app = await apiClient.getApplicationById(row.id);
    if (!app) return;
    setStatusApp(app);
    setContractStatus(app.physicalContractRecord?.contractStatus === 'Close' ? 'Close' : 'Active');
    setClosedAt(app.physicalContractRecord?.closedAt || todayIso());
  };

  const openDetail = async (id: string) => {
    const app = await apiClient.getApplicationById(id);
    if (app) {
      setDetailApp(app);
      setIsDetailOpen(true);
    }
  };

  const columns: Column<ApplicationListItemDto>[] = [
    {
      header: 'เลขที่ใบสมัคร / รหัสตัวแทน',
      cell: (row) => (
        <div>
          <span className="font-mono font-bold text-[#012169] block">{row.applicationNumber}</span>
          <span className="font-mono text-xs text-green-700 font-semibold">{row.agentCode || '-'}</span>
          <span className="text-[10px] text-[#6C757D] block">สร้าง {new Date(row.createdAt).toLocaleDateString('th-TH')}</span>
        </div>
      ),
    },
    {
      header: 'ชื่อตัวแทน / สาขา',
      accessorKey: 'applicantName',
      sortable: true,
      cell: (row) => (
        <div>
          <span className="font-semibold text-[#212529] block">{row.applicantName}</span>
          <span className="text-[11px] text-[#6C757D]">{row.branchName}</span>
        </div>
      ),
    },
    {
      header: 'สถานะตัวแทน',
      cell: (row) => (
        <div className="space-y-1">
          <StatusBadge status={row.status} />
          <SlaCountdownBadge status={row.status} daysRemaining={row.slaDaysRemaining} slaDue={row.slaDue} />
        </div>
      ),
    },
    {
      header: 'เส้นทางเอกสารต้นฉบับ',
      cell: (row) => <DocumentTrackingCell tracking={row.documentTracking} />,
    },
    {
      header: 'นิติกรรม',
      cell: (row) => {
        const s = legalStep(row);
        return (
          <div className="space-y-1">
            <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border inline-block ${STEP_CLASS[s]}`}>
              {STEP_LABEL[s]}
            </span>
            {row.legalReworkStage && row.legalReworkStage !== 'None' && (
              <span className="text-[10px] font-bold text-amber-800 block">
                {LEGAL_REWORK_STAGE_LABELS_TH[row.legalReworkStage]}
              </span>
            )}
            {row.contractNumber && (
              <span className="font-mono text-[10px] text-[#212529] block">สัญญาหน่วยงาน {row.contractNumber}</span>
            )}
          </div>
        );
      },
    },
    {
      header: 'การทำงาน',
      cell: (row) => {
        const s = legalStep(row);
        return (
          <div className="inline-flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => openDetail(row.id)}
              className="btn-outline !h-7 !px-2.5 !py-0 text-[11px] whitespace-nowrap inline-flex items-center gap-1"
            >
              <Eye className="w-3 h-3" />
              <span>ดูข้อมูล</span>
            </button>
            {(s === 'awaitReceive' || s === 'awaitCheck') && (
              <button
                type="button"
                onClick={() => openAction(row)}
                className="btn-primary !h-7 !px-2.5 !py-0 text-[11px] whitespace-nowrap inline-flex items-center gap-1 shadow-xs"
              >
                <FileSignature className="w-3 h-3" />
                <span>{s === 'awaitCheck' ? 'ยืนยันความถูกต้อง' : 'บันทึกรับเอกสาร'}</span>
              </button>
            )}
            {s === 'archived' && (
              <button
                type="button"
                onClick={() => openStatus(row)}
                className="btn-outline !h-7 !px-2.5 !py-0 text-[11px] whitespace-nowrap inline-flex items-center gap-1"
              >
                <Settings2 className="w-3 h-3" />
                <span>สถานะสัญญา</span>
              </button>
            )}
          </div>
        );
      },
    },
  ];

  const t = active?.documentTracking || {};
  const hasReceipt = Boolean(t.legalReceivedAt) && t.legalDecision !== 'Rejected';

  return (
    <div className="space-y-5">
      <div className="deves-card p-5 flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center space-x-3.5">
          <div className="p-2.5 rounded-lg bg-[#012169]/10 text-[#012169] flex-shrink-0">
            <Archive className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#212529]">สำนักนิติกรรมตรวจสอบสัญญา</h2>
            <p className="text-xs text-[#6C757D] mt-0.5">
              บันทึกรับเอกสารตัวจริง แล้วยืนยันความถูกต้องเอกสารตัวจริงพร้อมเลขที่สัญญาหน่วยงาน
              หรือ Reject ส่งคืนฝ่ายบริหารจัดการเบี้ยพร้อมเหตุผล
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs font-bold flex-wrap">
          <span className="text-[#0C5460] bg-[#D1ECF1] px-3 py-1.5 rounded-lg border border-[#BEE5EB]">
            รอบันทึกรับ: {countStep('awaitReceive')}
          </span>
          <span className="text-[#856404] bg-[#FFF3CD] px-3 py-1.5 rounded-lg border border-[#FFEEBA]">
            รอยืนยันความถูกต้อง: {countStep('awaitCheck')}
          </span>
          <span className="text-[#721C24] bg-[#F8D7DA] px-3 py-1.5 rounded-lg border border-[#F5C6CB]">
            Reject: {countStep('rejected')}
          </span>
          <span
            className="text-red-800 bg-red-100 px-3 py-1.5 rounded-lg border border-red-300"
            title="ระบบแจ้งเตือนนิติกรรมและฝ่ายบริหารจัดการเบี้ยแล้ว ฝ่ายเบี้ยเป็นผู้ระงับสิทธิ์หรือปิดรหัส"
          >
            ครบ SLA: {applications.filter((a) => a.slaDue).length}
          </span>
        </div>
      </div>

      <div className="rounded-lg border border-[#BEE5EB] bg-[#D1ECF1] px-3 py-2 text-[11px] text-[#0C5460]">
        กรอบเวลา 30 วันและ 90 วัน นับจากวันที่ LG รับงานจาก PM ครั้งแรก (ครั้งแรก + 1 วัน แล้วนับต่ออีก 30 / 90 วัน)
        การรับเอกสารตัวจริงกับการยืนยันความถูกต้องเป็นคนละขั้นตอน
        การเปิด ปิด หรือระงับ Agent เป็นอำนาจของฝ่ายบริหารจัดการเบี้ยและหน่วยงานที่เกี่ยวข้อง
      </div>

      <DataTable
        data={list}
        columns={columns}
        onRowClick={(row) => openDetail(row.id)}
        searchPlaceholder="ค้นหาตามเลขที่ใบสมัคร, รหัสตัวแทน, สาขา..."
        actions={
          <select
            value={stepFilter}
            onChange={(e) => setStepFilter(e.target.value as 'all' | LegalStep)}
            className="deves-input !h-[42px] !w-auto text-xs"
            aria-label="กรองขั้นตอนนิติกรรม"
          >
            <option value="all">ทุกขั้นตอน</option>
            {(Object.keys(STEP_LABEL) as LegalStep[]).map((k) => (
              <option key={k} value={k}>
                {STEP_LABEL[k]}
              </option>
            ))}
          </select>
        }
      />

      <Modal
        isOpen={isActionOpen}
        onClose={() => setIsActionOpen(false)}
        title={`ยืนยันความถูกต้องเอกสารตัวจริง: ${active?.applicationNumber || ''}`}
        maxWidth="lg"
      >
        {active ? (
          <div className="space-y-5 text-xs">
            <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 space-y-1.5">
              <div className="flex justify-between">
                <span className="text-gray-500">ชื่อตัวแทน/นายหน้า</span>
                <span className="font-bold text-gray-900">
                  {active.profile.titleTh} {active.profile.firstNameTh} {active.profile.lastNameTh}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">รหัสตัวแทน</span>
                <span className="font-mono text-green-700 font-bold">{active.agentCode || '-'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">เลขที่สัญญากลาง (ระบบรันให้)</span>
                <span className="font-mono font-bold text-[#012169]">{active.centralContractNo || '-'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">ฝ่ายเบี้ยส่งเอกสารให้นิติกรรม</span>
                <span className="font-semibold">{fmtDateTh(t.premiumSentToLegalAt)}</span>
              </div>
              {t.legalDecision === 'Rejected' && (
                <p className="text-red-700 pt-1">Reject ครั้งก่อน: {active.legalRejectReason || '-'}</p>
              )}
            </div>

            {/* 1. บันทึกรับเอกสารตัวจริง */}
            <div className="space-y-2">
              <label className="block font-semibold text-gray-700">
                1. บันทึกรับเอกสารตัวจริง (วันที่ LG รับงานจาก PM) <span className="text-red-500">*</span>
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  max={todayIso()}
                  min={t.premiumSentToLegalAt}
                  value={receivedAt}
                  onChange={(e) => setReceivedAt(e.target.value)}
                  disabled={hasReceipt}
                  className="deves-input !w-auto"
                  aria-label="วันที่ LG รับงานจาก PM"
                />
                {!hasReceipt && (
                  <button
                    type="button"
                    data-testid="legal-receive-start-sla-btn"
                    onClick={() => receiptMutation.mutate()}
                    disabled={!receivedAt || receiptMutation.isPending}
                    className="btn-primary text-xs !h-[38px] disabled:opacity-50 inline-flex items-center gap-1.5"
                  >
                    <Inbox className="w-4 h-4" />
                    <span>บันทึกรับเอกสาร &amp; เริ่มนับ SLA</span>
                  </button>
                )}
              </div>
              {!hasReceipt && (
                <label className="inline-flex items-center gap-2 text-[11px] text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasCollateralWaiver}
                    onChange={(e) => setHasCollateralWaiver(e.target.checked)}
                    className="h-3.5 w-3.5 text-[#012169] rounded"
                  />
                  <span>ได้รับการอนุโลม/ยกเว้นหลักทรัพย์ค้ำประกัน (Collateral Waiver)</span>
                </label>
              )}
              {(t.legalReceivedAt || receivedAt) && (
                <p className="text-[11px] text-[#6C757D]">
                  ครบกำหนด 30 วัน ={' '}
                  {fmtDateTh(addDaysIso(t.legalReceivedAt || receivedAt, LEGAL_DEADLINE_30_DAYS))} | ครบกำหนด 90 วัน ={' '}
                  {fmtDateTh(addDaysIso(t.legalReceivedAt || receivedAt, LEGAL_DEADLINE_90_DAYS))} (นับจากการรับครั้งแรก)
                </p>
              )}
            </div>

            {/* 2. ยืนยันความถูกต้องเอกสารตัวจริง */}
            {hasReceipt && (
              <div className="space-y-3 pt-3 border-t border-gray-200">
                <label className="block font-semibold text-gray-700">2. ยืนยันความถูกต้องเอกสารตัวจริง</label>
                <div className="flex items-center gap-5">
                  {(['Passed', 'Rejected'] as const).map((d) => (
                    <label key={d} className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="radio"
                        checked={decision === d}
                        onChange={() => setDecision(d)}
                        className="h-4 w-4 text-[#012169]"
                      />
                      <span className={d === 'Passed' ? 'text-green-700 font-semibold' : 'text-red-700 font-semibold'}>
                        {d === 'Passed' ? 'ตรวจผ่าน' : 'Reject ส่งคืนฝ่ายบริหารจัดการเบี้ย'}
                      </span>
                    </label>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">
                      {decision === 'Passed' ? 'วันที่สัญญาตรวจผ่าน' : 'วันที่ส่งแก้ไข (Reject)'}{' '}
                      <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="date"
                      max={todayIso()}
                      min={t.legalLatestReceivedAt || t.legalReceivedAt}
                      value={decidedAt}
                      onChange={(e) => setDecidedAt(e.target.value)}
                      className="deves-input"
                      aria-label="วันที่ตรวจผ่านหรือส่งแก้ไข"
                    />
                  </div>
                  {decision === 'Passed' && (
                    <div>
                      <label className="block font-semibold text-gray-700 mb-1">
                        เลขที่สัญญาหน่วยงาน <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={contractNumber}
                        onChange={(e) => setContractNumber(e.target.value)}
                        placeholder="เช่น B7O-2-0001-69"
                        className="deves-input font-mono font-bold text-primary"
                        aria-label="เลขที่สัญญาหน่วยงาน"
                      />
                    </div>
                  )}
                </div>

                {decision === 'Passed' ? (
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="บันทึกการตรวจสอบ (ไม่บังคับ)"
                    className="deves-input"
                  />
                ) : (
                  <div className="space-y-2.5">
                    <div
                      data-testid="legal-reject-checklist"
                      className="p-3 rounded-lg border border-red-200 bg-red-50/60 space-y-1.5"
                    >
                      <p className="font-bold text-red-900">รายการเอกสาร/จุดบกพร่องที่พบ (เลือกได้หลายข้อ):</p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5">
                        {LEGAL_REJECT_CHECKLIST.map((item) => (
                          <label key={item} className="flex items-start gap-2 text-xs text-slate-800 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={missingDocs.includes(item)}
                              onChange={(e) =>
                                setMissingDocs((prev) =>
                                  e.target.checked ? [...prev, item] : prev.filter((x) => x !== item)
                                )
                              }
                              className="mt-0.5 rounded border-slate-300 text-red-600 h-3.5 w-3.5"
                            />
                            <span>{item}</span>
                          </label>
                        ))}
                      </div>
                      <p className="text-[11px] text-red-800 pt-1">
                        หมายเหตุ: ระบบจะส่งแจ้งเตือนคู่ขนานไปยัง <b>ฝ่ายเบี้ย</b> และ <b>BU สนญ.</b> ทันที โดยยังคงรหัส Agent / Source เดิมไว้
                      </p>
                    </div>
                    <textarea
                      rows={3}
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      placeholder="เหตุผลที่ Reject เช่น ลายมือชื่อไม่ครบ เอกสารไม่ตรงกับข้อมูลในระบบ"
                      className="deves-input"
                      aria-label="เหตุผลที่ Reject"
                    />
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-200">
              <button type="button" onClick={() => setIsActionOpen(false)} className="btn-outline text-xs !h-9">
                ปิด
              </button>
              {hasReceipt && (
                <button
                  type="button"
                  data-testid="legal-decision-submit-btn"
                  onClick={() => decisionMutation.mutate()}
                  disabled={
                    decisionMutation.isPending ||
                    !decidedAt ||
                    (decision === 'Passed'
                      ? !contractNumber.trim()
                      : missingDocs.length === 0 && !rejectReason.trim())
                  }
                  className={`text-xs !h-9 px-4 rounded-lg inline-flex items-center gap-2 font-bold shadow-md disabled:opacity-40 ${
                    decision === 'Passed' ? 'btn-primary' : 'bg-red-600 hover:bg-red-700 text-white'
                  }`}
                >
                  {decision === 'Passed' ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                  <span>
                    {decision === 'Passed' ? 'ยืนยันความถูกต้องและบันทึกจัดเก็บ' : 'บันทึก Reject คู่ขนาน (แจ้งเบี้ย & สนญ.)'}
                  </span>
                </button>
              )}
            </div>
          </div>
        ) : null}
      </Modal>

      {/* สถานะสัญญา Active / Close */}
      <Modal
        isOpen={Boolean(statusApp)}
        onClose={() => setStatusApp(null)}
        title={`สถานะสัญญา: ${statusApp?.applicationNumber || ''}`}
        maxWidth="md"
      >
        {statusApp ? (
          <div className="space-y-4 text-xs">
            <p className="text-[#6C757D]">
              เลขที่สัญญาหน่วยงาน{' '}
              <span className="font-mono font-bold text-[#212529]">
                {statusApp.physicalContractRecord?.contractNumber || '-'}
              </span>
              {' | '}เลขที่สัญญากลาง{' '}
              <span className="font-mono font-bold text-[#212529]">{statusApp.centralContractNo || '-'}</span>
            </p>
            <div className="flex items-center gap-5">
              {(['Active', 'Close'] as const).map((s) => (
                <label key={s} className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    checked={contractStatus === s}
                    onChange={() => setContractStatus(s)}
                    className="h-4 w-4 text-[#012169]"
                  />
                  <span className="font-semibold">{s}</span>
                </label>
              ))}
            </div>
            {contractStatus === 'Close' && (
              <div>
                <label className="block font-semibold text-gray-700 mb-1">
                  วันที่ปิดสัญญา <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  max={todayIso()}
                  value={closedAt}
                  onChange={(e) => setClosedAt(e.target.value)}
                  className="deves-input !w-auto"
                  aria-label="วันที่ปิดสัญญา"
                />
              </div>
            )}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-200">
              <button type="button" onClick={() => setStatusApp(null)} className="btn-outline text-xs !h-9">
                ปิด
              </button>
              <button
                type="button"
                onClick={() => statusMutation.mutate()}
                disabled={statusMutation.isPending || (contractStatus === 'Close' && !closedAt)}
                className="btn-primary text-xs !h-9 disabled:opacity-40"
              >
                บันทึกสถานะสัญญา
              </button>
            </div>
          </div>
        ) : null}
      </Modal>

      <ApplicationDetailModal isOpen={isDetailOpen} onClose={() => setIsDetailOpen(false)} application={detailApp} />
    </div>
  );
}
