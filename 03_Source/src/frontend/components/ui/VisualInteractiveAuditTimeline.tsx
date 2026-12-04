'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  CheckCircle2,
  XCircle,
  Clock,
  ExternalLink,
  Copy,
  Check,
  ShieldCheck,
  FileText,
  UserCheck,
  Globe,
  Hash,
} from 'lucide-react';
import { apiClient } from '../../services/apiClient';
import { AuditTimelineItem, AuditTimelineResponse } from '../../types/domain';
import { ExportAuditPdfButton } from './ExportAuditPdfButton';
import { useToast } from '../../context/ToastContext';

interface VisualInteractiveAuditTimelineProps {
  applicationId: string;
  applicationNumber: string;
}

export const VisualInteractiveAuditTimeline: React.FC<VisualInteractiveAuditTimelineProps> = ({
  applicationId,
  applicationNumber,
}) => {
  const { showToast } = useToast();
  const [copiedHash, setCopiedHash] = useState<string | null>(null);

  const { data: auditData, isLoading, refetch } = useQuery<AuditTimelineResponse>({
    queryKey: ['auditTimeline', applicationId],
    queryFn: () => apiClient.getApprovalAuditTimeline(applicationId),
    enabled: Boolean(applicationId),
  });

  const handleCopyHash = (hash: string) => {
    navigator.clipboard.writeText(hash);
    setCopiedHash(hash);
    showToast({
      type: 'success',
      title: 'คัดลอกรหัสลายนิ้วมือดิจิทัลแล้ว',
      message: 'SHA-256 Checksum ถูกบันทึกลงในคลิปบอร์ดเรียบร้อย',
    });
    setTimeout(() => setCopiedHash(null), 2500);
  };

  const timelineItems: AuditTimelineItem[] = auditData?.timeline || [];

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center font-semibold">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-slate-800">
              เส้นไทม์ไลน์ประวัติการลงนามและการอนุมัติ (Audit Trail ISO 27001)
            </h3>
            <p className="text-xs text-slate-500">
              บันทึกประวัติการตัดสินใจ ลายนิ้วมือดิจิทัล และหลักฐานเชิงเทคนิคที่ไม่สามารถแก้ไขได้ (WORM Policy)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <ExportAuditPdfButton
            applicationId={applicationId}
            applicationNumber={applicationNumber}
            variant="outline"
            size="sm"
          />
        </div>
      </div>

      {/* Timeline Content */}
      <div className="p-6">
        {isLoading ? (
          <div className="flex items-center justify-center py-10 text-slate-500 text-sm">
            <Clock className="w-4 h-4 animate-spin mr-2" />
            กำลังโหลดข้อมูลประวัติการอนุมัติ...
          </div>
        ) : timelineItems.length === 0 ? (
          <div className="text-center py-10 text-slate-400 text-sm">
            ยังไม่มีประวัติการลงนามสำหรับคำขอนี้
          </div>
        ) : (
          <div className="relative border-l-2 border-emerald-200 ml-4 space-y-8">
            {timelineItems.map((item, idx) => {
              const isApproved = item.decision === 'Approved';
              const isRejected = item.decision === 'Rejected';

              return (
                <div key={item.id || idx} className="relative pl-7 group">
                  {/* Status Circle Badge */}
                  <div
                    className={`absolute -left-[17px] top-1 w-8 h-8 rounded-full border-2 bg-white flex items-center justify-center shadow-sm transition-transform group-hover:scale-110 ${
                      isApproved
                        ? 'border-emerald-500 text-emerald-600'
                        : isRejected
                        ? 'border-rose-500 text-rose-600'
                        : 'border-blue-500 text-blue-600'
                    }`}
                  >
                    {isApproved ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : isRejected ? (
                      <XCircle className="w-4 h-4" />
                    ) : (
                      <Clock className="w-4 h-4" />
                    )}
                  </div>

                  {/* Card Box */}
                  <div className="bg-slate-50 hover:bg-slate-100/80 rounded-xl p-4 border border-slate-200 transition-colors">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm text-slate-900">
                          {item.stageName || `ลำดับขั้นที่ ${item.stageNumber}`}
                        </span>
                        <span
                          className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${
                            isApproved
                              ? 'bg-emerald-100 text-emerald-800'
                              : isRejected
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-blue-100 text-blue-800'
                          }`}
                        >
                          {isApproved ? 'อนุมัติ (Approved)' : isRejected ? 'ปฏิเสธ (Rejected)' : 'อยู่ระหว่างดำเนินการ'}
                        </span>
                      </div>
                      <span className="text-xs text-slate-500 font-mono">
                        {new Date(item.decidedAt).toLocaleString('th-TH', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit',
                        })}
                      </span>
                    </div>

                    {/* Actor Details */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-slate-600 mb-3">
                      <div className="flex items-center gap-1.5">
                        <UserCheck className="w-3.5 h-3.5 text-slate-400" />
                        <span>
                          <strong>ผู้ลงนาม:</strong> {item.approverName} ({item.approverEmail})
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Globe className="w-3.5 h-3.5 text-slate-400" />
                        <span>
                          <strong>Client IP:</strong> <code className="bg-slate-200 px-1 py-0.5 rounded font-mono">{item.approverIpAddress}</code>
                        </span>
                      </div>
                      {item.approverPosition && (
                        <div className="flex items-center gap-1.5 col-span-full">
                          <span>
                            <strong>ตำแหน่ง:</strong> {item.approverPosition}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Decision Notes */}
                    {item.decisionNotes && (
                      <div className="bg-white border border-slate-200 rounded-lg p-2.5 text-xs text-slate-700 mb-3 italic">
                        "{item.decisionNotes}"
                      </div>
                    )}

                    {/* Technical Proofs (Teams Message ID, Flow Run ID, SharePoint URL & SHA-256) */}
                    <div className="border-t border-slate-200 pt-2.5 space-y-1.5 text-xs">
                      {item.reviewedDocumentUrl && item.reviewedDocumentUrl !== 'N/A' && (
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-500 flex items-center gap-1">
                            <FileText className="w-3.5 h-3.5 text-blue-500" />
                            สัญญาที่ตรวจทาน:
                          </span>
                          <a
                            href={item.reviewedDocumentUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:text-blue-800 hover:underline flex items-center gap-1 font-medium truncate max-w-[280px]"
                          >
                            <span>เปิดบน Word Online</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      )}

                      {item.reviewedDocumentSha256 && item.reviewedDocumentSha256 !== 'N/A' && (
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-500 flex items-center gap-1">
                            <Hash className="w-3.5 h-3.5 text-emerald-600" />
                            SHA-256 Checksum:
                          </span>
                          <div className="flex items-center gap-1 font-mono text-[11px] bg-slate-200/80 px-2 py-0.5 rounded text-slate-800">
                            <span className="truncate max-w-[220px]">{item.reviewedDocumentSha256}</span>
                            <button
                              type="button"
                              onClick={() => handleCopyHash(item.reviewedDocumentSha256)}
                              className="text-slate-500 hover:text-slate-800"
                              title="คัดลอก SHA-256 Checksum"
                            >
                              {copiedHash === item.reviewedDocumentSha256 ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </div>
                      )}

                      {(item.flowRunId && item.flowRunId !== 'N/A') && (
                        <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                          <span>Flow Run: {item.flowRunId}</span>
                          {item.teamsMessageId && item.teamsMessageId !== 'N/A' && (
                            <span>Teams Msg: {item.teamsMessageId}</span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

