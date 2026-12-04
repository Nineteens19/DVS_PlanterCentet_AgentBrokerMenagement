'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../services/apiClient';
import { STATUS_LABELS_TH } from '../services/mockDataEngine';
import { filterApplicationsForUser } from '../services/visibilityEvaluator';
import { useToast } from '../context/ToastContext';
import { buildXlsx, downloadBlob } from '../services/xlsxExport';
import { buildReportColumnGuide } from '../services/reportColumnGuide';
import {
  ACTIVE_TEMPORARY_LABEL_TH,
  COLLATERAL_LABELS_TH,
  GUARANTOR_GROUP_LABELS,
  LEGAL_DEADLINE_30_DAYS,
  LEGAL_DEADLINE_90_DAYS,
  LEGAL_REWORK_STAGE_LABELS_TH,
  addDaysIso,
  bankNameFromCode,
  contractTypeLabel,
  fmtDateBe,
  guarantorsOf,
  needsOfficialCard,
} from '../services/displayLabels';
import { DocumentTrackingCell } from '../components/ui/TrackingViews';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/ui/StatusBadge';
import { SlaCountdownBadge } from '../components/ui/SlaCountdownBadge';
import { ApplicationDetailModal } from '../components/ui/ApplicationDetailModal';
import { AgentApplicationDetailDto } from '../types/domain';
import {
  FilePlus,
  Clock,
  TrendingUp,
  ShieldCheck,
  AlertTriangle,
  Edit3,
  Eye,
  Search,
  RotateCcw,
  FileSpreadsheet,
} from 'lucide-react';

const fmtDateTime = (iso?: string) =>
  iso
    ? new Date(iso).toLocaleString('th-TH', {
        day: '2-digit',
        month: 'short',
        year: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '-';

export default function DashboardPage() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const { currentUser, roleMatrix, resetRoleMatrix, effectiveScopeReason, canCreateApplication } = useAuth();

  const [selectedApp, setSelectedApp] = useState<AgentApplicationDetailDto | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  const { data: metrics } = useQuery({
    queryKey: ['slaMetrics'],
    queryFn: () => apiClient.getSlaMetrics(),
  });

  const { data: rawApplications = [] } = useQuery({
    queryKey: ['applications'],
    queryFn: () => apiClient.getApplications(),
  });

  const applications = useMemo(
    () => filterApplicationsForUser(rawApplications, currentUser, roleMatrix),
    [rawApplications, currentUser, roleMatrix]
  );

  const scopedMetrics = useMemo(
    () => ({
      totalApplications: applications.length,
      activeTemporaryCount: applications.filter((a) => a.status === 'ActiveTemporary').length,
      nearDeadline7DaysCount: applications.filter(
        (a) =>
          a.status === 'ActiveTemporary' &&
          Boolean(a.legalReceivedAt) &&
          (a.slaDaysRemaining ?? 999) <= 7 &&
          (a.slaDaysRemaining ?? 999) >= 0
      ).length,
      activePermanentCount: applications.filter((a) => a.status === 'ActivePermanent').length,
    }),
    [applications]
  );

  const reworkAlerts = useMemo(
    () => applications.filter((a) => a.legalReworkStage && a.legalReworkStage !== 'None'),
    [applications]
  );

  const handleResetDemo = async () => {
    setIsResetting(true);
    try {
      await apiClient.triggerDaemonSimulation('resetDemo');
      resetRoleMatrix();
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['applications'] }),
        queryClient.invalidateQueries({ queryKey: ['slaMetrics'] }),
      ]);
      showToast({
        type: 'success',
        title: 'รีเซ็ตข้อมูลเดโม (v6) เรียบร้อย',
        message: 'โหลดชุดข้อมูลตัวอย่าง 5 บทบาท, Parallel Legal Reject, Pre-SLA และ Role Matrix ค่าเริ่มต้นใหม่แล้ว',
      });
    } finally {
      setIsResetting(false);
    }
  };

  // ---------- ช่องค้นหา ----------
  const [fAppNo, setFAppNo] = useState('');
  const [fName, setFName] = useState('');
  const [fBranch, setFBranch] = useState('');
  const [fCode, setFCode] = useState('');
  const [fStatus, setFStatus] = useState('');

  const isFiltering = Boolean(fAppNo || fName || fBranch || fCode || fStatus);

  const branchOptions = useMemo(
    () => Array.from(new Set(applications.map((a) => a.branchName))).sort((a, b) => a.localeCompare(b, 'th')),
    [applications]
  );

  // Submitted กับ PendingHeadOfficeReview ใช้ชื่อเดียวกัน จึงรวมเป็นตัวเลือกเดียว
  const statusOptions = useMemo(
    () =>
      Array.from(new Set(applications.map((a) => STATUS_LABELS_TH[a.status] || a.status))).sort((a, b) =>
        a.localeCompare(b, 'th')
      ),
    [applications]
  );

  const filteredApplications = useMemo(() => {
    const has = (v: string | undefined, q: string) => (v || '').toLowerCase().includes(q.trim().toLowerCase());
    return [...applications]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .filter(
        (a) =>
          (!fAppNo.trim() || has(a.applicationNumber, fAppNo)) &&
          (!fName.trim() || has(a.applicantName, fName)) &&
          (!fBranch || a.branchName === fBranch) &&
          (!fCode.trim() || has(a.agentCode, fCode) || has(a.sourceCode, fCode)) &&
          (!fStatus || (STATUS_LABELS_TH[a.status] || a.status) === fStatus)
      );
  }, [applications, fAppNo, fName, fBranch, fCode, fStatus]);

  const recentApplications = isFiltering ? filteredApplications : filteredApplications.slice(0, 7);

  const clearFilters = () => {
    setFAppNo('');
    setFName('');
    setFBranch('');
    setFCode('');
    setFStatus('');
  };

  // ---------- Export to Excel: รายการที่แสดงในตารางขณะนั้น ----------
  // คอลัมน์เรียงและตั้งชื่อตาม "ร่างรายงาน EXCEL" (A ถึง BA) 1 แถว = 1 ใบสมัคร
  const handleExport = async () => {
    const guarantorHeaders = [1, 2, 3].flatMap((n) => [
      `ชื่อ-นามสกุลผู้ค้ำ (คนที่ ${n})`,
      `บัตรประชาชน (คนที่ ${n})`,
      `วันที่บัตรประชาชนหมดอายุ (คนที่ ${n})`,
      `บัตรข้าราชการ (คนที่ ${n})`,
      `วันที่บัตรหมดอายุ (คนที่ ${n})`,
      `อาชีพ (คนที่ ${n})`,
      `วงเงินค้ำประกัน (คนที่ ${n})`,
    ]);
    const headers = [
      'วันที่ BU ส่งงานให้ PM',
      'วันที่ PM อนุมัติ Add Code (Agent & Source)',
      'Agent',
      'Source',
      'วันที่ LG รับงานจาก PM (ครั้งแรก)',
      'ครบกำหนดระยะเวลา 30 วัน (ครั้งแรก + 1 วัน) *ถ้าเกิน ระงับงานชั่วคราว',
      'ครบกำหนดระยะเวลา 90 วัน (ครั้งแรก + 1 + 90) *ถ้าเกิน ปิดรหัส Agent/Source ถาวร',
      'เลขที่สัญญากลาง (ลำดับ/ปีพ.ศ.)',
      'หน่วยงานธุรกิจที่ส่งสัญญามาตรวจ: ฝ่าย',
      'หน่วยงานธุรกิจที่ส่งสัญญามาตรวจ: สาขา',
      'เลขที่สัญญาหน่วยงาน',
      'ประเภทสัญญา',
      'วันที่ตัวแทน/นายหน้าสมัคร',
      'ชื่อ-นามสกุลตัวแทน/นายหน้า',
      'Credit Limit',
      'ใบอนุญาตเลขที่',
      'วันที่ออกใบอนุญาต',
      'วันที่สิ้นสุดใบอนุญาต',
      'เลขบัตรประชาชน',
      'เลขทะเบียนนิติบุคคล',
      ...guarantorHeaders,
      'หนังสือค้ำประกันธนาคาร (ธนาคาร)',
      'สาขาที่ออกหนังสือ',
      'วงเงินค้ำประกัน (หนังสือค้ำประกัน)',
      'วันที่หมดอายุ (หนังสือค้ำประกัน)',
      'จำนวนเงินสดที่ใช้ค้ำประกัน',
      'หลักประกันอื่นๆ (หากมี)',
      'มีบันทึกภายในอนุโลมไม่ต้องมีผู้ค้ำประกัน',
      'วันที่ส่งแก้ไขครั้งที่ (1)',
      'วันที่ส่งแก้ไขครั้งที่ (2)',
      'วันที่สัญญาตรวจผ่าน',
    ];

    const details = (
      await Promise.all(recentApplications.map((a) => apiClient.getApplicationById(a.id)))
    ).filter((d): d is AgentApplicationDetailDto => Boolean(d));

    const rows = details.map((a) => {
      const t = a.documentTracking || {};
      const op = a.opening;
      const isCorp = a.agentType === 'Corporate';
      const c = a.collateral;
      const received = t.legalReceivedAt;
      const gs = guarantorsOf(a);
      const guarantorCells = [0, 1, 2].flatMap((i) => {
        const g = gs[i];
        if (!g) return ['', '', '', '', '', '', ''];
        return [
          [g.titleTh, g.firstNameTh, g.lastNameTh].filter(Boolean).join(' '),
          g.nationalId || '',
          fmtDateBe(g.idCardExpiryDate),
          needsOfficialCard(g.guarantorGroup) ? g.officialCardNo || '' : '',
          needsOfficialCard(g.guarantorGroup) ? fmtDateBe(g.officialCardExpiryDate) : '',
          g.guarantorGroup ? GUARANTOR_GROUP_LABELS[g.guarantorGroup] : '',
          g.liabilityLimit ?? '',
        ];
      });
      const isOther = c?.type === 'Other' || c?.type === 'LandTitleDeed' || c?.type === 'GovernmentBond';
      const contract = a.physicalContractRecord;
      const passed = t.legalDecision === 'Passed';
      return [
        fmtDateBe(t.buSentToPmAt),
        fmtDateBe(a.premiumRejectReason ? undefined : a.premiumDecisionAt),
        a.agentCode || '',
        a.sourceCode || '',
        fmtDateBe(received),
        received ? fmtDateBe(addDaysIso(received, LEGAL_DEADLINE_30_DAYS)) : '',
        received ? fmtDateBe(addDaysIso(received, LEGAL_DEADLINE_90_DAYS)) : '',
        a.centralContractNo || '',
        a.submittingDepartment || '',
        a.submittingBranchName || '',
        contract?.contractNumber || '',
        contractTypeLabel(a.agentType, op?.agent.accountType),
        fmtDateBe(a.createdAt),
        [a.profile.titleTh, a.profile.firstNameTh, a.profile.lastNameTh].filter(Boolean).join(' '),
        op?.agent.creditLimit ?? op?.source.creditLimit ?? '',
        op?.agent.agentLicenceNo || '',
        fmtDateBe(op?.agent.licenceIssueDate),
        fmtDateBe(op?.agent.licenceExpiryDate),
        isCorp ? '' : a.profile.nationalIdOrTaxId,
        isCorp ? a.profile.nationalIdOrTaxId : '',
        ...guarantorCells,
        c?.type === 'BankGuarantee' ? bankNameFromCode(c.issuingBank) : '',
        c?.type === 'BankGuarantee' ? c.issuingBranch || '' : '',
        c?.type === 'BankGuarantee' ? c.appraisedValue ?? '' : '',
        c?.type === 'BankGuarantee' ? fmtDateBe(c.expiryDate) : '',
        c?.type === 'CashDeposit' ? `เงินสด ${(c.appraisedValue || 0).toLocaleString('th-TH')} บาท` : '',
        isOther ? `${COLLATERAL_LABELS_TH[c!.type]}: ${c?.description || '-'}` : '',
        c?.waivedByInternalMemo ? 'ขออนุโลมไม่มีบุคคลและเอกสารค้ำประกัน' : '',
        fmtDateBe(t.legalCorrectionDates?.[0]),
        fmtDateBe(t.legalCorrectionDates?.[1]),
        passed ? fmtDateBe(t.legalDecisionAt) : '',
      ];
    });
    const widths = headers.map((h, i) => (i === 13 ? 30 : i === 5 || i === 6 ? 24 : Math.max(14, Math.min(26, h.length))));
    const stamp = new Date().toISOString().slice(0, 10);
    downloadBlob(
      buildXlsx('รายงาน Excel', headers, rows, widths, buildReportColumnGuide(headers)),
      `รายงานตัวแทน-นายหน้า_${stamp}.xlsx`
    );
  };

  const handleRowClick = async (appId: string) => {
    const detail = await apiClient.getApplicationById(appId);
    if (detail) {
      setSelectedApp(detail);
      setIsDetailModalOpen(true);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Header Banner */}
      <div className="deves-card p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded bg-[#012169]/10 text-[#012169] text-xs font-semibold mb-1.5">
            <span>บริษัท เทเวศประกันภัย จำกัด (มหาชน)</span>
          </div>
          <h2 className="text-xl font-bold text-[#212529]">
            ยินดีต้อนรับ, คุณ {currentUser.fullName}
          </h2>
          <p className="text-xs text-[#6C757D] mt-0.5">
            บทบาท: <span className="text-[#012169] font-bold">{currentUser.roleDisplayName}</span> | สาขา: <span className="font-semibold text-[#212529]">{currentUser.branchName}</span>
          </p>
          <p data-testid="dashboard-scope-badge" className="text-[11px] text-[#0C5460] bg-[#D1ECF1]/70 border border-[#BEE5EB] rounded px-2 py-0.5 inline-block mt-1">
            ขอบเขตข้อมูล: {effectiveScopeReason}
          </p>
        </div>

        <div className="flex items-center space-x-2.5 flex-wrap gap-y-2">
          {canCreateApplication && (
            <Link
              href="/intake/new"
              className="btn-primary flex items-center space-x-2 text-xs whitespace-nowrap"
            >
              <FilePlus className="w-4 h-4" />
              <span>ยื่นใบสมัครตัวแทนใหม่</span>
            </Link>
          )}
          <Link
            href="/sla-dashboard"
            className="btn-outline flex items-center space-x-1.5 text-xs whitespace-nowrap"
          >
            <Clock className="w-4 h-4" />
            <span>ติดตามกำหนดส่งสัญญา (SLA 30/90 วัน)</span>
          </Link>
          <button
            type="button"
            data-testid="dashboard-reset-demo-btn"
            onClick={handleResetDemo}
            disabled={isResetting}
            className="btn-outline flex items-center space-x-1.5 text-xs whitespace-nowrap !border-amber-300 !text-amber-800 hover:!bg-amber-50 disabled:opacity-50"
            title="ล้างค่า localStorage และรีเซ็ตข้อมูลเดโมเป็นค่าเริ่มต้น v6"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{isResetting ? 'กำลังรีเซ็ต...' : 'รีเซ็ตข้อมูลเดโม (v6)'}</span>
          </button>
        </div>
      </div>

      {/* 2. Deves Standard: 4 SummaryCards with 4px Left Border */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Applications */}
        <div className="deves-summary-card border-l-4 border-l-[#012169]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#6C757D] uppercase tracking-wider">
              ใบสมัครทั้งหมด
            </span>
            <div className="p-2 rounded-lg bg-[#012169]/10 text-[#012169]">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-bold font-mono text-[#012169]">
            {scopedMetrics.totalApplications ?? metrics?.totalApplications ?? 0}
          </div>
          <p className="text-xs text-[#6C757D] mt-1">เฉพาะรายการที่บทบาทนี้มีสิทธิ์เห็น</p>
        </div>

        {/* Card 2: Active Temporary */}
        <div className="deves-summary-card border-l-4 border-l-[#17A2B8]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#6C757D] uppercase tracking-wider">
              {ACTIVE_TEMPORARY_LABEL_TH}
            </span>
            <div className="p-2 rounded-lg bg-[#17A2B8]/10 text-[#17A2B8]">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-bold font-mono text-[#17A2B8]">
            {scopedMetrics.activeTemporaryCount}
          </div>
          <p className="text-xs text-[#6C757D] mt-1">เปิดสิทธิ์ขายชั่วคราวระหว่างตรวจสัญญา (เริ่มนับ SLA เมื่อนิติกรรมรับเอกสาร)</p>
        </div>

        {/* Card 3: Near Deadline */}
        <div className="deves-summary-card border-l-4 border-l-[#FD7E14]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#6C757D] uppercase tracking-wider">
              ใกล้ครบกำหนดส่งสัญญา (≤ 7 วัน)
            </span>
            <div className="p-2 rounded-lg bg-[#FD7E14]/10 text-[#FD7E14]">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-bold font-mono text-[#FD7E14]">
            {scopedMetrics.nearDeadline7DaysCount}
          </div>
          <p className="text-xs text-[#6C757D] mt-1">นับเฉพาะรายการที่นิติกรรมรับเอกสารแล้ว</p>
        </div>

        {/* Card 4: Active Permanent */}
        <div className="deves-summary-card border-l-4 border-l-[#28A745]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#6C757D] uppercase tracking-wider">
              เปิดขายถาวร (สัญญาครบถ้วน)
            </span>
            <div className="p-2 rounded-lg bg-[#28A745]/10 text-[#28A745]">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-bold font-mono text-[#28A745]">
            {scopedMetrics.activePermanentCount}
          </div>
          <p className="text-xs text-[#6C757D] mt-1">จัดเก็บสัญญาตัวจริงเข้าคลังสมบูรณ์</p>
        </div>
      </div>

      {reworkAlerts.length > 0 && (
        <div
          data-testid="dashboard-rework-banner"
          className="deves-card p-4 border-l-4 border-l-amber-500 bg-amber-50/70 space-y-2"
        >
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center space-x-2 text-amber-900 font-bold text-xs">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span>งานนิติกรรม Reject Parallel Rework ({reworkAlerts.length} รายการ) — คงรหัส Agent / Source ชั่วคราวเดิมไว้ระหว่างแก้ไข</span>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {reworkAlerts.map((r) => (
              <div key={r.id} className="bg-white rounded-lg border border-amber-200 px-3 py-2 flex items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-mono font-bold text-[#012169]">{r.applicationNumber}</span>
                  <span className="mx-1.5 text-slate-400">|</span>
                  <span className="font-mono text-green-700 font-semibold">{r.agentCode || '-'}</span>
                  <span className="block text-[11px] text-amber-800 font-semibold mt-0.5">
                    {LEGAL_REWORK_STAGE_LABELS_TH[r.legalReworkStage || 'None']}
                  </span>
                </div>
                {r.legalReworkStage === 'ReturnedToBranch' && canCreateApplication ? (
                  <Link href={`/intake/new?id=${r.id}`} className="btn-primary !h-7 !px-2.5 text-[11px] whitespace-nowrap">
                    สาขาแก้ไขเอกสาร
                  </Link>
                ) : r.legalReworkStage === 'HoTriage' ? (
                  <Link href="/review" className="btn-outline !h-7 !px-2.5 text-[11px] whitespace-nowrap">
                    คัดกรอง / แก้ไข สนญ.
                  </Link>
                ) : r.legalReworkStage === 'MdOptionalEscalation' ? (
                  <Link href="/approval" className="btn-outline !h-7 !px-2.5 text-[11px] whitespace-nowrap">
                    MD ลงนามเพิ่มเติม
                  </Link>
                ) : (
                  <Link href="/provisioning" className="btn-outline !h-7 !px-2.5 text-[11px] whitespace-nowrap">
                    ฝ่ายเบี้ยยืนยันรหัสเดิม
                  </Link>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. Streamlined 5-Column Recent Applications Table (100% Fit Single Screen - Zero Scrollbar) */}
      <div className="deves-card p-5 space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-[#DEE2E6]">
          <div>
            <h3 className="text-sm font-bold text-[#012169]">
              {isFiltering ? 'ผลการค้นหาใบสมัคร' : 'รายการใบสมัครล่าสุด (Recent Applications)'}
            </h3>
            <p className="text-[11px] text-[#6C757D]">คลิกที่แถวเพื่อดูรายละเอียดฉบับเต็ม</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-[#6C757D] font-mono">
              {isFiltering
                ? `พบ ${filteredApplications.length} จาก ${applications.length} รายการ`
                : `${applications.length} รายการ`}
            </span>
            <button
              type="button"
              onClick={handleExport}
              disabled={recentApplications.length === 0}
              className="btn-outline !h-8 !px-3 text-xs inline-flex items-center gap-1.5 disabled:opacity-40"
              title="ดาวน์โหลดรายการที่แสดงในตารางเป็นไฟล์ Excel"
            >
              <FileSpreadsheet className="w-4 h-4 text-[#28A745]" />
              <span>Export to Excel ({recentApplications.length})</span>
            </button>
          </div>
        </div>

        {/* ช่องค้นหา */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
          <div>
            <label className="block text-[11px] font-semibold text-[#6C757D] mb-1">เลขที่ใบสมัคร</label>
            <input
              type="text"
              value={fAppNo}
              onChange={(e) => setFAppNo(e.target.value)}
              placeholder="APP-2026..."
              className="deves-input font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#6C757D] mb-1">ชื่อผู้สมัคร</label>
            <input
              type="text"
              value={fName}
              onChange={(e) => setFName(e.target.value)}
              placeholder="ชื่อ หรือ นามสกุล"
              className="deves-input"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#6C757D] mb-1">สาขา / แผนก</label>
            <select value={fBranch} onChange={(e) => setFBranch(e.target.value)} className="deves-input">
              <option value="">ทั้งหมด</option>
              {branchOptions.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#6C757D] mb-1">รหัส Agent / Source</label>
            <input
              type="text"
              value={fCode}
              onChange={(e) => setFCode(e.target.value)}
              placeholder="AG... หรือ SRC..."
              className="deves-input font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#6C757D] mb-1">สถานะ</label>
            <select value={fStatus} onChange={(e) => setFStatus(e.target.value)} className="deves-input">
              <option value="">ทั้งหมด</option>
              {statusOptions.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-[38px] inline-flex items-center gap-1 text-[11px] text-[#6C757D]">
              <Search className="w-3.5 h-3.5" />
              ค้นหาอัตโนมัติ
            </span>
            <button
              type="button"
              onClick={clearFilters}
              disabled={!isFiltering}
              className="btn-outline !h-[38px] !px-3 text-xs inline-flex items-center gap-1 disabled:opacity-40"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>ล้าง</span>
            </button>
          </div>
        </div>

        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-[#DEE2E6] bg-[#F8F9FA] text-[11px] text-[#6C757D] font-semibold uppercase">
              <th className="py-2.5 px-3">เลขที่ใบสมัคร</th>
              <th className="py-2.5 px-3 whitespace-nowrap">วันที่สร้างรายการ</th>
              <th className="py-2.5 px-3">ชื่อผู้สมัคร / สาขา</th>
              <th className="py-2.5 px-3">รหัส Agent / Source</th>
              <th className="py-2.5 px-3">สถานะ</th>
              <th className="py-2.5 px-3">เส้นทางเอกสารต้นฉบับ</th>
              <th className="py-2.5 px-3 text-right">การดำเนินการ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DEE2E6]/60 text-xs">
            {recentApplications.length === 0 && (
              <tr>
                <td colSpan={7} className="py-10 text-center text-[#6C757D]">
                  ไม่พบใบสมัครที่ตรงกับเงื่อนไขการค้นหา
                </td>
              </tr>
            )}
            {recentApplications.map((app) => (
              <tr
                key={app.id}
                onClick={() => handleRowClick(app.id)}
                className="hover:bg-blue-50/40 transition-colors cursor-pointer group"
              >
                {/* 1. Application Number */}
                <td className="py-3 px-3">
                  <span className="font-mono font-bold text-[#012169] group-hover:underline block">
                    {app.applicationNumber}
                  </span>
                </td>

                {/* 1.1 วันที่สร้างรายการ */}
                <td className="py-3 px-3 font-mono text-[11px] whitespace-nowrap">{fmtDateTime(app.createdAt)}</td>

                {/* 2. Applicant Name & Branch Subtitle */}
                <td className="py-3 px-3">
                  <span className="font-semibold text-[#212529] block">
                    {app.applicantName}
                  </span>
                  <span className="text-[11px] text-[#6C757D]">
                    {app.branchName}
                  </span>
                </td>

                {/* 3. Agent / Source Code or SLA */}
                <td className="py-3 px-3">
                  {app.agentCode ? (
                    <div>
                      <span className="font-mono text-xs font-bold text-[#012169] bg-[#012169]/5 px-1.5 py-0.5 rounded border border-[#012169]/15 inline-block">
                        {app.agentCode}
                      </span>
                      {app.sourceCode && (
                        <span className="font-mono text-[10px] text-[#6C757D] block mt-0.5">
                          {app.sourceCode}
                        </span>
                      )}
                    </div>
                  ) : (
                    <SlaCountdownBadge status={app.status} daysRemaining={app.slaDaysRemaining} />
                  )}
                </td>

                {/* 4. Concise Status Badge */}
                <td className="py-3 px-3">
                  <div className="space-y-1">
                    <StatusBadge status={app.status} />
                    {app.legalReworkStage && app.legalReworkStage !== 'None' && (
                      <span className="block text-[10px] font-semibold text-amber-800 bg-amber-100 border border-amber-300 rounded px-1.5 py-0.5">
                        {LEGAL_REWORK_STAGE_LABELS_TH[app.legalReworkStage]}
                      </span>
                    )}
                  </div>
                </td>

                {/* 4.1 เส้นทางเอกสารต้นฉบับ */}
                <td className="py-3 px-3">
                  <DocumentTrackingCell tracking={app.documentTracking} />
                </td>

                {/* 5. Compact Action */}
                <td className="py-3 px-3 text-right" onClick={(e) => e.stopPropagation()}>
                  <div className="inline-flex items-center space-x-1.5 justify-end">
                    {app.status === 'Draft' ||
                    app.status === 'DeficiencyPendingBranch' ||
                    (app.legalReworkStage === 'ReturnedToBranch' && canCreateApplication) ? (
                      <Link
                        href={`/intake/new?id=${app.id}`}
                        className="btn-primary !h-7 !px-2.5 !py-0 text-[11px] whitespace-nowrap inline-flex items-center space-x-1 shadow-xs"
                        title="เปิดแก้ไขและยื่นต่อ"
                      >
                        <Edit3 className="w-3 h-3" />
                        <span>{app.legalReworkStage === 'ReturnedToBranch' ? 'แก้ไขเอกสาร Legal' : 'แก้ไข / ยื่นต่อ'}</span>
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleRowClick(app.id)}
                        className="btn-outline !h-7 !px-2.5 !py-0 text-[11px] whitespace-nowrap inline-flex items-center space-x-1"
                        title="ดูรายละเอียดฉบับเต็ม"
                      >
                        <Eye className="w-3 h-3" />
                        <span>ดูข้อมูล</span>
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 5. Comprehensive Application Detail Modal */}
      <ApplicationDetailModal
        isOpen={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
        application={selectedApp}
      />
    </div>
  );
}
