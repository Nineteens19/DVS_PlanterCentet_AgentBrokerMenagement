'use client';

import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../services/apiClient';
import { ApplicationListItemDto, AgentApplicationDetailDto } from '../../types/domain';
import { useAuth } from '../../context/AuthContext';
import { filterApplicationsForUser } from '../../services/visibilityEvaluator';
import { ACTIVE_TEMPORARY_LABEL_TH } from '../../services/displayLabels';
import { DataTable, Column } from '../../components/ui/DataTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { SlaCountdownBadge } from '../../components/ui/SlaCountdownBadge';
import { ApplicationDetailModal } from '../../components/ui/ApplicationDetailModal';
import {
  Clock,
  AlertTriangle,
  AlertOctagon,
  ShieldCheck,
  Activity,
  Eye,
} from 'lucide-react';

export default function SlaDashboardPage() {
  const { currentUser, roleMatrix } = useAuth();
  const [detailApp, setDetailApp] = useState<AgentApplicationDetailDto | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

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

  const preSlaList = useMemo(
    () =>
      applications.filter(
        (app) =>
          app.status === 'ActiveTemporary' &&
          !app.legalReceivedAt &&
          !app.documentTracking?.legalReceivedAt
      ),
    [applications]
  );

  const slaTrackedList = useMemo(
    () =>
      applications.filter(
        (app) =>
          (app.status === 'ActiveTemporary' && Boolean(app.legalReceivedAt || app.documentTracking?.legalReceivedAt)) ||
          app.status === 'Suspended30D' ||
          app.status === 'Terminated90D' ||
          app.status === 'ActivePermanent'
      ),
    [applications]
  );

  const scopedCounts = useMemo(
    () => ({
      activeTemporaryCount: applications.filter((a) => a.status === 'ActiveTemporary').length,
      nearDeadline7DaysCount: slaTrackedList.filter(
        (a) => a.status === 'ActiveTemporary' && (a.slaDaysRemaining ?? 999) <= 7 && (a.slaDaysRemaining ?? 999) >= 0
      ).length,
      slaDue30Count: slaTrackedList.filter((a) => a.slaDue === 'SLA30').length,
      slaDue90Count: slaTrackedList.filter((a) => a.slaDue === 'SLA90').length,
      suspended30DCount: slaTrackedList.filter((a) => a.status === 'Suspended30D').length,
      terminated90DCount: slaTrackedList.filter((a) => a.status === 'Terminated90D').length,
      activePermanentCount: slaTrackedList.filter((a) => a.status === 'ActivePermanent').length,
    }),
    [applications, slaTrackedList]
  );

  const handleRowClick = async (appId: string) => {
    const detail = await apiClient.getApplicationById(appId);
    if (detail) {
      setDetailApp(detail);
      setIsDetailModalOpen(true);
    }
  };

  const columns: Column<ApplicationListItemDto>[] = [
    {
      header: 'เลขที่ใบสมัคร / รหัส Agent',
      cell: (row) => (
        <div>
          <span className="font-mono font-bold text-[#012169] block">{row.applicationNumber}</span>
          <span className="font-mono text-xs text-green-700 font-semibold">{row.agentCode || '-'}</span>
        </div>
      ),
    },
    {
      header: 'ชื่อตัวแทน / สาขา',
      sortable: true,
      cell: (row) => (
        <div>
          <span className="font-semibold text-[#212529] block">{row.applicantName}</span>
          <span className="text-[11px] text-[#6C757D]">{row.branchName}</span>
        </div>
      ),
    },
    {
      header: 'สถานะปัจจุบัน',
      accessorKey: 'status',
      cell: (row) => <StatusBadge status={row.status} />,
    },
    {
      header: 'สถานะกำหนดส่งสัญญาตัวจริง (SLA 30 / 90 วัน)',
      cell: (row) => (
        <SlaCountdownBadge
          status={row.status}
          daysRemaining={row.slaDaysRemaining}
          slaDeadline={row.sla30DayDeadline}
          slaDue={row.slaDue}
        />
      ),
    },
    {
      header: 'การดำเนินการ',
      cell: (row) => (
        <div className="text-right" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => handleRowClick(row.id)}
            className="btn-outline !h-7 !px-2.5 !py-0 text-[11px] whitespace-nowrap inline-flex items-center space-x-1"
            title="ดูรายละเอียดฉบับเต็ม"
          >
            <Eye className="w-3 h-3" />
            <span>ดูข้อมูล</span>
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Title Bar */}
      <div className="deves-card p-5 flex items-center justify-between">
        <div className="flex items-center space-x-3.5">
          <div className="p-2.5 rounded-lg bg-[#012169]/10 text-[#012169] flex-shrink-0">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#212529]">
              ระบบติดตามระยะเวลากำหนดส่งสัญญา (SLA 30 / 90 วัน)
            </h2>
            <p className="text-xs text-[#6C757D] mt-0.5">
              คลิกแถวเพื่อดูรายละเอียดสัญญา เมื่อครบ SLA ระบบแจ้งเตือนนิติกรรมและฝ่ายบริหารจัดการเบี้ย
              ฝ่ายเบี้ยเป็นผู้ระงับสิทธิ์ชั่วคราว (SLA 30) หรือปิดรหัสถาวร (SLA 90) ที่เมนูฝ่ายบริหารจัดการเบี้ย
            </p>
          </div>
        </div>
        <div className="flex items-center space-x-2 text-xs text-[#212529] bg-amber-50 px-3.5 py-1.5 rounded-lg border border-amber-200">
          <Activity className="w-4 h-4 text-amber-600" />
          <span>
            ครบ SLA รอฝ่ายเบี้ยดำเนินการ:{' '}
            <b className="text-amber-800">{scopedCounts.slaDue30Count + scopedCounts.slaDue90Count} รายการ</b>
          </span>
        </div>
      </div>

      {/* SLA Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="deves-summary-card border-l-4 border-l-[#17A2B8]">
          <div className="flex items-center justify-between text-xs font-bold text-gray-500">
            <span>{ACTIVE_TEMPORARY_LABEL_TH}</span>
            <Clock className="w-4 h-4 text-[#17A2B8]" />
          </div>
          <div className="mt-2 text-3xl font-black text-[#17A2B8] font-mono">
            {scopedCounts.activeTemporaryCount ?? metrics?.activeTemporaryCount ?? 0}
          </div>
          <p className="text-xs text-gray-500 mt-1">Pre-SLA {preSlaList.length} | เริ่มนับ SLA แล้ว {slaTrackedList.filter((a) => a.status === 'ActiveTemporary').length}</p>
        </div>

        <div className="deves-summary-card border-l-4 border-l-[#FD7E14]">
          <div className="flex items-center justify-between text-xs font-bold text-gray-500">
            <span>ใกล้ครบกำหนดส่งสัญญา (≤ 7 วัน)</span>
            <AlertTriangle className="w-4 h-4 text-[#FD7E14]" />
          </div>
          <div className="mt-2 text-3xl font-black text-[#FD7E14] font-mono">
            {scopedCounts.nearDeadline7DaysCount}
          </div>
          <p className="text-xs text-gray-500 mt-1">นับเฉพาะรายการที่นิติกรรมรับเอกสารแล้ว</p>
        </div>

        <div className="deves-summary-card border-l-4 border-l-[#DC3545]">
          <div className="flex items-center justify-between text-xs font-bold text-gray-500">
            <span>ครบ SLA รอฝ่ายเบี้ยดำเนินการ</span>
            <AlertOctagon className="w-4 h-4 text-[#DC3545]" />
          </div>
          <div className="mt-2 text-3xl font-black text-[#DC3545] font-mono">
            {scopedCounts.slaDue30Count + scopedCounts.slaDue90Count}
          </div>
          <p className="text-xs text-gray-500 mt-1">
            SLA 30: {scopedCounts.slaDue30Count} | SLA 90: {scopedCounts.slaDue90Count} | ระงับแล้ว {scopedCounts.suspended30DCount} | ปิดรหัสแล้ว{' '}
            {scopedCounts.terminated90DCount}
          </p>
        </div>

        <div className="deves-summary-card border-l-4 border-l-[#28A745]">
          <div className="flex items-center justify-between text-xs font-bold text-gray-500">
            <span>เปิดขายถาวร (สัญญาครบถ้วน)</span>
            <ShieldCheck className="w-4 h-4 text-[#28A745]" />
          </div>
          <div className="mt-2 text-3xl font-black text-[#28A745] font-mono">
            {scopedCounts.activePermanentCount}
          </div>
          <p className="text-xs text-gray-500 mt-1">จัดเก็บสัญญาตัวจริงเข้าคลังสมบูรณ์</p>
        </div>
      </div>

      {/* Group A: Pre-SLA Section */}
      <div data-testid="sla-pre-receipt-section" className="deves-card p-5 space-y-3 border-l-4 border-l-slate-400">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#212529]">
              รอรับเอกสารฉบับจริงจากนิติกรรม (ยังไม่เริ่มนับ SLA) — {preSlaList.length} รายการ
            </h3>
            <p className="text-xs text-[#6C757D]">
              ระบบสร้างรหัส Agent/Source ชั่วคราวแล้ว แต่ SLA 30/90 วัน (+31 / +91 วัน) จะยังไม่เริ่มนับจนกว่านิติกรรมจะกดรับเอกสารฉบับจริง
            </p>
          </div>
        </div>
        <DataTable
          data={preSlaList}
          columns={columns}
          onRowClick={(row) => handleRowClick(row.id)}
          searchPlaceholder="ค้นหารายการ Pre-SLA..."
        />
      </div>

      {/* Group B: Active SLA Countdown Table */}
      <div data-testid="sla-active-countdown-section" className="deves-card p-5 space-y-3">
        <div>
          <h3 className="text-sm font-bold text-[#012169]">
            รายการที่เริ่มนับ SLA 30 / 90 วันแล้ว — {slaTrackedList.length} รายการ
          </h3>
          <p className="text-xs text-[#6C757D]">
            นิติกรรมรับเอกสารฉบับจริงแล้ว กำลังนับถอยหลัง 30 / 90 วัน หรืออยู่ระหว่างรอฝ่ายเบี้ยดำเนินการ / เปิดขายถาวร
          </p>
        </div>
        <DataTable
          data={slaTrackedList}
          columns={columns}
          onRowClick={(row) => handleRowClick(row.id)}
          searchPlaceholder="ค้นหาตามเลขที่ใบสมัคร, รหัสตัวแทน, สาขา..."
        />
      </div>

      {/* Full Detail Modal */}
      <ApplicationDetailModal
        isOpen={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
        application={detailApp}
      />
    </div>
  );
}
