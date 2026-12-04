'use client';

import React, { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../services/apiClient';
import { ApplicationListItemDto, AgentApplicationDetailDto, ApplicationStatus } from '../../types/domain';
import { DataTable, Column } from '../../components/ui/DataTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Modal } from '../../components/ui/Modal';
import { ApplicationDetailModal } from '../../components/ui/ApplicationDetailModal';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { Server, Eye, ThumbsUp, ThumbsDown, PauseCircle, Ban, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { SlaCountdownBadge } from '../../components/ui/SlaCountdownBadge';
import { DocumentTrackingCell, SourceCreditCell } from '../../components/ui/TrackingViews';
import { ACTIVE_TEMPORARY_LABEL_TH, LEGAL_REWORK_STAGE_LABELS_TH, todayIso } from '../../services/displayLabels';
import { filterApplicationsForUser } from '../../services/visibilityEvaluator';

/**
 * คิวฝ่ายบริหารเบี้ย: รอฝ่ายเบี้ย, Rejected (+ สร้างรหัสแล้วแต่ยังไม่ส่งเอกสารให้นิติกรรม, ครบ SLA)
 * Approve แล้วระบบส่งเข้า DEVES Master สร้าง Agent / Source อัตโนมัติ จึงไม่มีสถานะค้าง "รอ IT"
 */
const QUEUE_STATUSES: ApplicationStatus[] = ['ReviewPremium', 'Approved', 'Rejected'];

export default function ProvisioningPage() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const { currentUser, roleMatrix, checkCapability } = useAuth();
  const isPremiumOfficer =
    checkCapability('ProvisionAgentSource') ||
    checkCapability('ConfirmReworkToLegal') ||
    currentUser.role === 'admin';

  const [statusFilter, setStatusFilter] = useState<string>('all');

  const [detailApp, setDetailApp] = useState<AgentApplicationDetailDto | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  /** ครบ SLA: ระงับสิทธิ์ชั่วคราว (SLA 30) หรือปิดรหัสถาวร (SLA 90) */
  const [slaAction, setSlaAction] = useState<'suspend' | 'terminate' | null>(null);
  const [slaNote, setSlaNote] = useState('');

  const [isRejectOpen, setIsRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');

  const { data: rawApplications = [] } = useQuery({
    queryKey: ['applications'],
    queryFn: () => apiClient.getApplications(),
  });

  const applications = useMemo(
    () => filterApplicationsForUser(rawApplications, currentUser, roleMatrix),
    [rawApplications, currentUser, roleMatrix]
  );

  // ค้นหาจากวันที่สร้างรายการ
  const [createdFrom, setCreatedFrom] = useState('');
  const [createdTo, setCreatedTo] = useState('');

  // บันทึกวันที่เอกสาร (ในหน้าต่างรายละเอียด)
  const [docReceivedAt, setDocReceivedAt] = useState('');
  const [docSentAt, setDocSentAt] = useState('');

  /** เปิดรหัสแล้วแต่ยังไม่ได้ส่งเอกสารให้นิติกรรม: ยังอยู่ในคิวฝ่ายเบี้ย */
  const isAwaitingSendToLegal = (a: ApplicationListItemDto) =>
    (a.status === 'ActiveTemporary' || a.status === 'Suspended30D') && !a.documentTracking?.premiumSentToLegalAt;

  const isParallelRework = (a: ApplicationListItemDto) =>
    Boolean(a.legalReworkStage && a.legalReworkStage !== 'None');

  const queue = useMemo(() => {
    const createdDay = (a: ApplicationListItemDto) => a.createdAt.slice(0, 10);
    return applications
      .filter((a) => {
        if (statusFilter === 'all') {
          return QUEUE_STATUSES.includes(a.status) || isAwaitingSendToLegal(a) || isParallelRework(a) || Boolean(a.slaDue);
        }
        if (statusFilter === 'awaitSend') return isAwaitingSendToLegal(a);
        if (statusFilter === 'reworkConfirm') return a.legalReworkStage === 'PremiumConfirmPending';
        if (statusFilter === 'reworkParallel') return isParallelRework(a);
        if (statusFilter === 'SLA30' || statusFilter === 'SLA90') return a.slaDue === statusFilter;
        return a.status === statusFilter;
      })
      .filter((a) => (!createdFrom || createdDay(a) >= createdFrom) && (!createdTo || createdDay(a) <= createdTo));
  }, [applications, statusFilter, createdFrom, createdTo]);

  const countOf = (s: ApplicationStatus) => applications.filter((a) => a.status === s).length;
  const slaDueCount = (d: 'SLA30' | 'SLA90') => applications.filter((a) => a.slaDue === d).length;

  const reload = async (id?: string) => {
    await queryClient.invalidateQueries({ queryKey: ['applications'] });
    if (id) {
      const fresh = await apiClient.getApplicationById(id);
      setDetailApp(fresh);
    }
  };

  const openDetail = async (appId: string) => {
    const detail = await apiClient.getApplicationById(appId);
    if (detail) {
      setDetailApp(detail);
      setDocReceivedAt(detail.documentTracking?.premiumReceivedAt || '');
      setDocSentAt(detail.documentTracking?.premiumSentToLegalAt || '');
      setIsDetailModalOpen(true);
    }
  };

  const docDatesMutation = useMutation({
    mutationFn: ({ id, received, sent }: { id: string; received?: string; sent?: string }) =>
      apiClient.recordPremiumDocDates(id, received || undefined, sent || undefined),
    onSuccess: async (app) => {
      await reload(app.id);
      showToast({ type: 'success', title: 'บันทึกวันที่เอกสารแล้ว', message: `ใบสมัคร ${app.applicationNumber}` });
    },
    onError: (err: Error) => showToast({ type: 'error', title: 'บันทึกวันที่ไม่สำเร็จ', message: err.message }),
  });

  const approveMutation = useMutation({
    mutationFn: (id: string) => apiClient.premiumApprove(id),
    onSuccess: async (app) => {
      await reload(app.id);
      showToast({
        type: 'success',
        title: 'Approve สำเร็จ: สร้าง Agent / Source ที่ DEVES Master อัตโนมัติแล้ว',
        message: `ใบสมัคร ${app.applicationNumber} ได้ Agent ${app.agentCode || '-'} / Source ${app.sourceCode || '-'} (${ACTIVE_TEMPORARY_LABEL_TH})`,
      });
    },
    onError: (err: Error) => showToast({ type: 'error', title: 'Approve ไม่สำเร็จ', message: err.message }),
  });

  const confirmReworkMutation = useMutation({
    mutationFn: ({ id, note }: { id: string; note?: string }) => apiClient.confirmReworkAtPremium(id, note),
    onSuccess: async (app) => {
      await reload(app.id);
      showToast({
        type: 'success',
        title: 'ยืนยันใช้รหัส Agent/Source เดิม & ส่งต่อนิติกรรมแล้ว',
        message: `ใบสมัคร ${app.applicationNumber} ยังใช้ ${app.agentCode || '-'} / ${app.sourceCode || '-'} ต่อเนื่อง พร้อมเข้าคิวนิติกรรม`,
      });
    },
    onError: (err: Error) => showToast({ type: 'error', title: 'ยืนยันรหัสเดิมไม่สำเร็จ', message: err.message }),
  });

  const slaMutation = useMutation({
    mutationFn: ({ id, action, note }: { id: string; action: 'suspend' | 'terminate'; note: string }) =>
      action === 'suspend' ? apiClient.premiumSuspendSla(id, note) : apiClient.premiumTerminateSla(id, note),
    onSuccess: async (app, vars) => {
      await reload(app.id);
      await queryClient.invalidateQueries({ queryKey: ['slaMetrics'] });
      setSlaAction(null);
      setSlaNote('');
      showToast({
        type: 'warning',
        title: vars.action === 'suspend' ? 'ระงับสิทธิ์ขายชั่วคราวแล้ว (SLA 30)' : 'ปิดรหัสถาวรแล้ว (SLA 90)',
        message: `ใบสมัคร ${app.applicationNumber} แจ้งนิติกรรมและผู้รับผิดชอบทางอีเมลแล้ว (จำลอง)`,
      });
    },
    onError: (err: Error) => showToast({ type: 'error', title: 'บันทึกไม่สำเร็จ', message: err.message }),
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => apiClient.premiumReject(id, reason),
    onSuccess: async (app) => {
      await reload(app.id);
      setIsRejectOpen(false);
      setRejectReason('');
      showToast({
        type: 'warning',
        title: 'Rejected: แจ้ง สนญ. ตรวจซ้ำแล้ว',
        message: `ใบสมัคร ${app.applicationNumber} ไปอยู่ในคิวงานของสำนักงานใหญ่`,
      });
    },
    onError: (err: Error) => showToast({ type: 'error', title: 'Reject ไม่สำเร็จ', message: err.message }),
  });

  const columns: Column<ApplicationListItemDto>[] = [
    {
      header: 'เลขที่ใบสมัคร',
      accessorKey: 'applicationNumber',
      sortable: true,
      cell: (row) => (
        <div>
          <span className="font-mono font-bold text-[#012169] block">{row.applicationNumber}</span>
          <span className="text-[10px] text-[#6C757D] block">
            สร้าง {new Date(row.createdAt).toLocaleDateString('th-TH')}
          </span>
        </div>
      ),
    },
    {
      header: 'ชื่อผู้สมัคร / สาขา',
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
      header: 'วงเงินเครดิต (Source)',
      cell: (row) =>
        row.sourceCreditLimit !== undefined ? (
          <span className="font-mono text-[#012169] font-semibold">฿{row.sourceCreditLimit.toLocaleString('th-TH')}</span>
        ) : (
          <span className="text-[11px] text-[#6C757D]">-</span>
        ),
    },
    {
      header: 'Credit Term (Source)',
      cell: (row) => <SourceCreditCell terms={row.sourceCreditTerms} />,
    },
    {
      header: 'เส้นทางเอกสารต้นฉบับ',
      cell: (row) => <DocumentTrackingCell tracking={row.documentTracking} />,
    },
    {
      header: 'สถานะ',
      cell: (row) => (
        <div className="space-y-1">
          <StatusBadge status={row.status} />
          {row.legalReworkStage && row.legalReworkStage !== 'None' && (
            <span className="block text-[10px] font-bold text-amber-800 bg-amber-100 border border-amber-300 rounded px-1.5 py-0.5">
              {LEGAL_REWORK_STAGE_LABELS_TH[row.legalReworkStage]}
            </span>
          )}
          {(row.slaDue || row.status === 'Suspended30D' || row.status === 'Terminated90D') && (
            <SlaCountdownBadge status={row.status} daysRemaining={row.slaDaysRemaining} slaDue={row.slaDue} />
          )}
        </div>
      ),
    },
    {
      header: 'การทำงาน',
      cell: (row) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            openDetail(row.id);
          }}
          className="btn-primary !h-7 !px-3 !py-0 text-[11px] whitespace-nowrap inline-flex items-center space-x-1 shadow-xs"
        >
          <Eye className="w-3 h-3" />
          <span>ดูข้อมูล</span>
        </button>
      ),
    },
  ];

  const detailSlaDue = detailApp ? applications.find((a) => a.id === detailApp.id)?.slaDue : undefined;

  // ---------- ปุ่มในหน้าต่างรายละเอียด ----------
  const footerActions = detailApp ? (
    <>
      {detailApp.status === 'ReviewPremium' && isPremiumOfficer && (
        <>
          <button
            type="button"
            onClick={() => {
              setRejectReason('');
              setIsRejectOpen(true);
            }}
            className="px-4 h-9 rounded-lg text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-600 hover:text-white border border-red-200 inline-flex items-center gap-1.5 transition-colors"
          >
            <ThumbsDown className="w-4 h-4" />
            <span>Reject</span>
          </button>
          <button
            type="button"
            onClick={() => approveMutation.mutate(detailApp.id)}
            disabled={approveMutation.isPending}
            className="btn-primary text-xs !h-9 inline-flex items-center gap-1.5 shadow-sm disabled:opacity-50"
          >
            <ThumbsUp className="w-4 h-4" />
            <span>{approveMutation.isPending ? 'กำลังสร้าง Agent / Source ที่ DEVES Master...' : 'Approve (สร้าง Agent / Source อัตโนมัติ)'}</span>
          </button>
        </>
      )}
      {isPremiumOfficer && detailSlaDue === 'SLA30' && detailApp.status === 'ActiveTemporary' && (
        <button
          type="button"
          onClick={() => {
            setSlaNote('');
            setSlaAction('suspend');
          }}
          className="px-4 h-9 rounded-lg text-xs font-semibold text-white bg-red-600 hover:bg-red-700 inline-flex items-center gap-1.5 shadow-sm"
        >
          <PauseCircle className="w-4 h-4" />
          <span>ระงับสิทธิ์ชั่วคราว (SLA 30)</span>
        </button>
      )}
      {isPremiumOfficer && detailSlaDue === 'SLA90' && (
        <button
          type="button"
          onClick={() => {
            setSlaNote('');
            setSlaAction('terminate');
          }}
          className="px-4 h-9 rounded-lg text-xs font-semibold text-white bg-[#343A40] hover:bg-black inline-flex items-center gap-1.5 shadow-sm"
        >
          <Ban className="w-4 h-4" />
          <span>ปิดรหัสถาวร (SLA 90)</span>
        </button>
      )}
      {isPremiumOfficer && detailApp.legalReworkStage === 'PremiumConfirmPending' && (
        <button
          type="button"
          data-testid="confirm-rework-premium-btn"
          onClick={() =>
            confirmReworkMutation.mutate({
              id: detailApp.id,
              note: 'ฝ่ายเบี้ยยืนยันคงรหัสเดิมและส่งเอกสารที่แก้ไขต่อให้นิติกรรม',
            })
          }
          disabled={confirmReworkMutation.isPending}
          className="btn-primary text-xs !h-9 inline-flex items-center gap-1.5 shadow-sm disabled:opacity-50"
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>{confirmReworkMutation.isPending ? 'กำลังยืนยัน...' : 'ยืนยันรหัสเดิม & ส่งต่อนิติกรรม'}</span>
        </button>
      )}
      {detailApp.status === 'Rejected' && (
        <span className="text-[11px] text-[#721C24] bg-[#F8D7DA] border border-[#F5C6CB] px-3 py-2 rounded-lg">
          รอ สนญ. ตรวจซ้ำ
        </span>
      )}
    </>
  ) : null;

  return (
    <div className="space-y-5">
      <div className="deves-card p-5 flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center space-x-3.5">
          <div className="p-2.5 rounded-lg bg-[#012169]/10 text-[#012169] flex-shrink-0">
            <Server className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#212529]">คิวงานฝ่ายบริหารจัดการเบี้ย</h2>
            <p className="text-xs text-[#6C757D] mt-0.5">
              ตรวจใบสมัครที่ผู้บริหารอนุมัติแล้ว กด Approve แล้วระบบส่งข้อมูลเข้า DEVES Master สร้าง Agent / Source อัตโนมัติ
              หรือ Reject พร้อมเหตุผลให้ สนญ. ตรวจซ้ำ
              และบันทึกวันที่รับ / ส่งเอกสารต้นฉบับให้นิติกรรม รายการที่ครบ SLA ให้ฝ่ายเบี้ยพิจารณาระงับสิทธิ์ชั่วคราว (SLA 30)
              หรือปิดรหัสถาวร (SLA 90)
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs font-bold flex-wrap">
          <span className="text-[#012169] bg-[#012169]/5 px-3 py-1.5 rounded-lg border border-[#012169]/15 whitespace-nowrap">
            รอฝ่ายเบี้ย: {countOf('ReviewPremium')}
          </span>
          <span className="text-[#0C5460] bg-[#D1ECF1] px-3 py-1.5 rounded-lg border border-[#BEE5EB] whitespace-nowrap">
            รอส่งเอกสารให้นิติกรรม: {applications.filter(isAwaitingSendToLegal).length}
          </span>
          <span className="text-amber-900 bg-amber-100 px-3 py-1.5 rounded-lg border border-amber-300 whitespace-nowrap">
            Legal Reject (คู่ขนาน): {applications.filter(isParallelRework).length}
          </span>
          <span className="text-[#721C24] bg-[#F8D7DA] px-3 py-1.5 rounded-lg border border-[#F5C6CB] whitespace-nowrap">
            Rejected: {countOf('Rejected')}
          </span>
          <span className="text-red-800 bg-red-100 px-3 py-1.5 rounded-lg border border-red-300 whitespace-nowrap">
            ครบ SLA 30: {slaDueCount('SLA30')}
          </span>
          <span className="text-white bg-[#343A40] px-3 py-1.5 rounded-lg border border-[#343A40] whitespace-nowrap">
            ครบ SLA 90: {slaDueCount('SLA90')}
          </span>
        </div>
      </div>

      {applications.filter(isParallelRework).length > 0 && (
        <div
          data-testid="provisioning-parallel-rework-banner"
          className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 flex items-start space-x-2"
        >
          <AlertTriangle className="w-4 h-4 text-amber-700 flex-shrink-0 mt-0.5" />
          <p className="text-[11px] text-amber-900">
            <b>แจ้งเตือนคู่ขนานจากนิติกรรม ({applications.filter(isParallelRework).length} รายการ):</b>{' '}
            นิติกรรมส่งคืนเอกสารให้ BU สนญ./สาขา แก้ไขโดย <b>ยังคงรหัส Agent / Source ชั่วคราวเดิม</b> ไว้ระหว่างแก้ไข
            เมื่อแก้ไขเสร็จ (รอยืนยันรหัสเดิม) ฝ่ายเบี้ยกด <b>&quot;ยืนยันรหัสเดิม &amp; ส่งต่อนิติกรรม&quot;</b> 1 คลิกโดยไม่ต้อง Provision ใหม่
          </p>
        </div>
      )}
      {slaDueCount('SLA30') + slaDueCount('SLA90') > 0 && (
        <div className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 flex items-start space-x-2">
          <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
          <p className="text-[11px] text-red-800">
            มีรายการครบ SLA ที่ยังไม่ได้รับสัญญาตัวจริง ระบบแจ้งเตือนนิติกรรมและฝ่ายบริหารจัดการเบี้ยแล้ว
            กรุณาเปิดรายการเพื่อพิจารณา <b>ระงับสิทธิ์ชั่วคราว (SLA 30)</b> หรือ <b>ปิดรหัสถาวร (SLA 90)</b>
            ระบบไม่ระงับหรือปิดรหัสให้อัตโนมัติ
          </p>
        </div>
      )}

      <DataTable
        data={queue}
        columns={columns}
        onRowClick={(row) => openDetail(row.id)}
        searchPlaceholder="ค้นหาตามเลขที่ใบสมัคร หรือ ชื่อผู้สมัคร..."
        actions={
          <>
            <div className="flex items-center gap-1.5 text-xs text-[#6C757D]">
              <span className="whitespace-nowrap">วันที่สร้างรายการ</span>
              <input
                type="date"
                value={createdFrom}
                onChange={(e) => setCreatedFrom(e.target.value)}
                className="deves-input !h-[42px] !w-auto text-xs"
                aria-label="วันที่สร้างรายการ ตั้งแต่"
              />
              <span>ถึง</span>
              <input
                type="date"
                value={createdTo}
                onChange={(e) => setCreatedTo(e.target.value)}
                className="deves-input !h-[42px] !w-auto text-xs"
                aria-label="วันที่สร้างรายการ ถึง"
              />
              {(createdFrom || createdTo) && (
                <button
                  type="button"
                  onClick={() => {
                    setCreatedFrom('');
                    setCreatedTo('');
                  }}
                  className="text-[11px] text-[#012169] hover:underline"
                >
                  ล้าง
                </button>
              )}
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="deves-input !h-[42px] !w-auto text-xs"
              aria-label="กรองสถานะ"
            >
              <option value="all">ทุกสถานะในคิว</option>
              <option value="ReviewPremium">รอฝ่ายบริหารจัดการเบี้ย</option>
              <option value="reworkConfirm">รอยืนยันรหัสเดิมส่งต่อนิติกรรม (Rework)</option>
              <option value="reworkParallel">แจ้งเตือนคู่ขนาน Legal Reject</option>
              <option value="Rejected">Rejected</option>
              <option value="awaitSend">รอส่งเอกสารให้นิติกรรม</option>
              <option value="SLA30">ครบ SLA 30 วัน (รอระงับสิทธิ์)</option>
              <option value="SLA90">ครบ SLA 90 วัน (รอปิดรหัส)</option>
              <option value="Suspended30D">ระงับสิทธิ์ชั่วคราวแล้ว</option>
              <option value="Terminated90D">ปิดรหัสถาวรแล้ว</option>
            </select>
          </>
        }
      />

      {/* รายละเอียด + ปุ่ม Approve / Reject + บันทึกวันที่เอกสาร */}
      <ApplicationDetailModal
        isOpen={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
        application={detailApp}
        footerActions={footerActions}
        extraContent={
          detailApp &&
    isPremiumOfficer &&
    (!detailApp.documentTracking?.legalReceivedAt || detailApp.documentTracking?.legalDecision === 'Rejected') ? (
            <div className="deves-card p-4 space-y-3 border-[#012169]/30">
              <h4 className="text-xs font-bold text-[#012169] pb-2 border-b border-[#DEE2E6]">
                ฝ่ายบริหารจัดการเบี้ย: บันทึกวันที่เอกสารต้นฉบับ
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
                <div>
                  <label className="block text-xs font-semibold text-[#212529] mb-1">วันที่ฝ่ายเบี้ยได้รับเอกสาร</label>
                  <input
                    type="date"
                    max={todayIso()}
                    value={docReceivedAt}
                    onChange={(e) => setDocReceivedAt(e.target.value)}
                    className="deves-input"
                    aria-label="วันที่ฝ่ายเบี้ยได้รับเอกสาร"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#212529] mb-1">วันที่ส่งเอกสารให้นิติกรรม</label>
                  <input
                    type="date"
                    max={todayIso()}
                    min={docReceivedAt || undefined}
                    value={docSentAt}
                    onChange={(e) => setDocSentAt(e.target.value)}
                    className="deves-input"
                    aria-label="วันที่ส่งเอกสารให้นิติกรรม"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => docDatesMutation.mutate({ id: detailApp.id, received: docReceivedAt, sent: docSentAt })}
                  disabled={docDatesMutation.isPending || (!docReceivedAt && !docSentAt)}
                  className="btn-primary text-xs !h-[38px] disabled:opacity-50"
                >
                  บันทึกวันที่เอกสาร
                </button>
              </div>
              <p className="text-[11px] text-[#6C757D]">
                ใช้เป็นหลักฐานติดตามเส้นทางเอกสารก่อนส่งให้นิติกรรม การ Approve (สร้าง Agent / Source อัตโนมัติ) กับการส่งเอกสารให้นิติกรรม
                บันทึกคนละวันได้
              </p>
            </div>
          ) : null
        }
      />

      {/* ครบ SLA: ระงับสิทธิ์ชั่วคราว / ปิดรหัสถาวร */}
      <Modal
        isOpen={slaAction !== null}
        onClose={() => setSlaAction(null)}
        title={`${slaAction === 'terminate' ? 'ปิดรหัสถาวร (SLA 90)' : 'ระงับสิทธิ์ชั่วคราว (SLA 30)'}: ${detailApp?.applicationNumber || ''}`}
        maxWidth="md"
      >
        <div className="space-y-4">
          <p className="text-xs text-[#6C757D]">
            {slaAction === 'terminate'
              ? 'ครบกำหนด 90 วันแล้วยังไม่ได้รับสัญญาตัวจริง เมื่อยืนยัน ระบบเปลี่ยนสถานะเป็น "ปิดรหัสถาวร (SLA 90)" และแจ้งนิติกรรมกับผู้รับผิดชอบทางอีเมล'
              : 'ครบกำหนด 30 วันแล้วยังไม่ได้รับสัญญาตัวจริง เมื่อยืนยัน ระบบเปลี่ยนสถานะเป็น "ระงับสิทธิ์ชั่วคราว (SLA 30)" และแจ้งนิติกรรมกับผู้รับผิดชอบทางอีเมล'}
          </p>
          <div>
            <label className="block text-xs font-semibold text-[#212529] mb-1">หมายเหตุ (ไม่บังคับ)</label>
            <textarea
              rows={3}
              value={slaNote}
              onChange={(e) => setSlaNote(e.target.value)}
              placeholder="เช่น ติดตามสาขาแล้ว ยังไม่ได้รับสัญญาตัวจริง"
              className="deves-input"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setSlaAction(null)} className="btn-outline text-xs !h-8">
              ยกเลิก
            </button>
            <button
              type="button"
              onClick={() => detailApp && slaAction && slaMutation.mutate({ id: detailApp.id, action: slaAction, note: slaNote })}
              disabled={slaMutation.isPending}
              className={`px-4 py-2 rounded-lg text-xs font-bold text-white shadow-sm disabled:opacity-50 ${
                slaAction === 'terminate' ? 'bg-[#343A40] hover:bg-black' : 'bg-red-600 hover:bg-red-700'
              }`}
            >
              {slaAction === 'terminate' ? 'ยืนยันปิดรหัสถาวร' : 'ยืนยันระงับสิทธิ์ชั่วคราว'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Reject */}
      <Modal
        isOpen={isRejectOpen}
        onClose={() => setIsRejectOpen(false)}
        title={`Reject ใบสมัคร ${detailApp?.applicationNumber || ''}`}
        maxWidth="md"
      >
        <div className="space-y-4">
          <p className="text-xs text-[#6C757D]">
            ระบุเหตุผล ระบบจะแจ้งกลับไปที่คิวงานของสำนักงานใหญ่ให้ตรวจสอบซ้ำ
          </p>
          <textarea
            rows={4}
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="เช่น วงเงิน Source สูงกว่าหลักทรัพย์ค้ำประกัน กรุณาตรวจสอบกับสาขา"
            className="deves-input"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setIsRejectOpen(false)} className="btn-outline text-xs !h-8">
              ยกเลิก
            </button>
            <button
              type="button"
              onClick={() => detailApp && rejectMutation.mutate({ id: detailApp.id, reason: rejectReason })}
              disabled={!rejectReason.trim() || rejectMutation.isPending}
              className="px-4 py-2 rounded-lg text-xs font-bold text-white bg-red-600 hover:bg-red-700 shadow-sm disabled:opacity-50"
            >
              ยืนยัน Reject
            </button>
          </div>
        </div>
      </Modal>

    </div>
  );
}
