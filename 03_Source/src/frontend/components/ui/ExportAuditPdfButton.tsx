'use client';

import React, { useState } from 'react';
import { FileDown, Loader2 } from 'lucide-react';
import { apiClient } from '../../services/apiClient';
import { useToast } from '../../context/ToastContext';

interface ExportAuditPdfButtonProps {
  applicationId: string;
  applicationNumber: string;
  variant?: 'primary' | 'outline' | 'secondary';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const ExportAuditPdfButton: React.FC<ExportAuditPdfButtonProps> = ({
  applicationId,
  applicationNumber,
  variant = 'outline',
  size = 'md',
  className = '',
}) => {
  const [isDownloading, setIsDownloading] = useState(false);
  const { showToast } = useToast();

  const handleDownload = async () => {
    if (!applicationId || isDownloading) return;

    try {
      setIsDownloading(true);
      const blob = await apiClient.exportAuditCertificatePdf(applicationId);

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${applicationNumber || 'Contract'}_AuditCertificate.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      showToast({
        type: 'success',
        title: 'ดาวน์โหลดใบรับรองสำเร็จ',
        message: `จัดทำใบรับรองประวัติการลงนาม ISO 27001 สำหรับคำขอ ${applicationNumber} เรียบร้อยแล้ว`,
      });
    } catch (err: any) {
      showToast({
        type: 'error',
        title: 'ดาวน์โหลดใบรับรองไม่สำเร็จ',
        message: err.message || 'เกิดข้อผิดพลาดในการสร้างไฟล์ PDF',
      });
    } finally {
      setIsDownloading(false);
    }
  };

  const sizeClasses = {
    sm: 'px-2.5 py-1.5 text-xs',
    md: 'px-3.5 py-2 text-sm',
    lg: 'px-4 py-2.5 text-base',
  };

  const variantClasses = {
    primary: 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm border border-transparent',
    outline: 'bg-white text-emerald-700 border border-emerald-300 hover:bg-emerald-50 shadow-sm',
    secondary: 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-300',
  };

  return (
    <button
      type="button"
      onClick={handleDownload}
      disabled={isDownloading}
      className={`inline-flex items-center gap-2 rounded-lg font-medium transition-all focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed ${sizeClasses[size]} ${variantClasses[variant]} ${className}`}
      title="ดาวน์โหลดใบรับรองประวัติการตรวจสอบตามมาตรฐาน ISO 27001"
    >
      {isDownloading ? (
        <Loader2 className="w-4 h-4 animate-spin text-current" />
      ) : (
        <FileDown className="w-4 h-4 text-current" />
      )}
      <span>{isDownloading ? 'กำลังสร้างไฟล์ PDF...' : 'ดาวน์โหลดใบรับรอง (PDF)'}</span>
    </button>
  );
};

