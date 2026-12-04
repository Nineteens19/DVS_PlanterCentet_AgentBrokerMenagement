import React from 'react';
import { Clock, AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import { ApplicationStatus, SlaDueType } from '../../types/domain';

interface SlaCountdownBadgeProps {
  status: ApplicationStatus;
  daysRemaining?: number;
  slaDeadline?: string;
  /** ครบ SLA แล้ว รอฝ่ายบริหารจัดการเบี้ยดำเนินการ */
  slaDue?: SlaDueType;
}

export const SlaCountdownBadge: React.FC<SlaCountdownBadgeProps> = ({
  status,
  daysRemaining,
  slaDue,
}) => {
  if (slaDue === 'SLA90') {
    return (
      <span className="inline-flex items-center text-xs text-white bg-[#343A40] px-2.5 py-1 rounded-md font-semibold shadow-sm">
        <AlertTriangle className="w-3.5 h-3.5 mr-1" />
        ครบ SLA 90 วัน: รอฝ่ายเบี้ยพิจารณาปิดรหัสถาวร
      </span>
    );
  }

  if (slaDue === 'SLA30') {
    return (
      <span className="inline-flex items-center text-xs text-red-800 bg-red-100 px-2.5 py-1 rounded-md border border-red-300 font-bold">
        <AlertTriangle className="w-3.5 h-3.5 mr-1 text-red-600" />
        ครบ SLA 30 วัน: รอฝ่ายเบี้ยพิจารณาระงับสิทธิ์
      </span>
    );
  }

  if (status === 'ActivePermanent') {
    return (
      <span className="inline-flex items-center text-xs text-green-700 bg-green-50 px-2.5 py-1 rounded-md border border-green-200">
        <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-green-600" />
        จัดเก็บสัญญาแล้ว (เปิดขายถาวร)
      </span>
    );
  }

  if (status === 'Suspended30D') {
    return (
      <span className="inline-flex items-center text-xs text-white bg-red-600 px-2.5 py-1 rounded-md font-semibold shadow-sm">
        <XCircle className="w-3.5 h-3.5 mr-1" />
        ฝ่ายเบี้ยระงับสิทธิ์ชั่วคราวแล้ว (SLA 30)
      </span>
    );
  }

  if (status === 'Terminated90D') {
    return (
      <span className="inline-flex items-center text-xs text-gray-700 bg-gray-200 px-2.5 py-1 rounded-md font-bold">
        ฝ่ายเบี้ยปิดรหัสถาวรแล้ว (SLA 90)
      </span>
    );
  }

  if (status === 'ActiveTemporary') {
    if (daysRemaining === undefined || daysRemaining === null) {
      return (
        <span
          data-testid="sla-pre-receipt-badge"
          className="inline-flex items-center text-xs text-slate-700 bg-slate-100 px-2.5 py-1 rounded-md border border-slate-300 font-medium"
        >
          <Clock className="w-3.5 h-3.5 mr-1 text-slate-500" />
          รอรับเอกสารฉบับจริงจากนิติกรรม (ยังไม่เริ่มนับ SLA)
        </span>
      );
    }

    if (daysRemaining <= 3) {
      return (
        <span className="inline-flex items-center text-xs text-red-800 bg-red-100 px-2.5 py-1 rounded-md border border-red-300 font-bold animate-pulse">
          <AlertTriangle className="w-3.5 h-3.5 mr-1 text-red-600" />
          วิกฤต: เหลือเวลาอีก {daysRemaining} วัน (หลังนิติกรรมรับเอกสาร)
        </span>
      );
    }

    if (daysRemaining <= 7) {
      return (
        <span className="inline-flex items-center text-xs text-amber-900 bg-amber-100 px-2.5 py-1 rounded-md border border-amber-300 font-semibold">
          <Clock className="w-3.5 h-3.5 mr-1 text-amber-600" />
          แจ้งเตือน: เหลือเวลาอีก {daysRemaining} วัน (อยู่ระหว่างตรวจสัญญา)
        </span>
      );
    }

    return (
      <span className="inline-flex items-center text-xs text-blue-800 bg-blue-50 px-2.5 py-1 rounded-md border border-blue-200">
        <Clock className="w-3.5 h-3.5 mr-1 text-blue-600" />
        เหลือเวลาอีก {daysRemaining} วัน (อยู่ระหว่างตรวจสัญญา)
      </span>
    );
  }

  return null;
};
