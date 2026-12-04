'use client';

import React from 'react';
import Link from 'next/link';
import { AgentApplicationDetailDto } from '../../types/domain';
import { Modal } from './Modal';
import { StatusBadge } from './StatusBadge';
import { PiiMaskedField } from './PiiMaskedField';
import { OpeningSummary } from './OpeningSummary';
import { DocumentLinksView } from './DocumentLinksView';
import { countDocumentLinks, fmtDateTh, guarantorsOf } from '../../services/displayLabels';
import { DocumentTrackingCard, NotificationLogView, SourceCreditView } from './TrackingViews';
import { GuarantorCollateralView } from './GuarantorCollateralView';
import {
  User,
  UserCheck,
  FileText,
  Server,
  Archive,
  Edit3,
  ExternalLink,
  CheckCircle2,
} from 'lucide-react';

interface ApplicationDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  application: AgentApplicationDetailDto | null;
  /** ปุ่มปฏิบัติงานเพิ่มเติมของแต่ละหน้า เช่น Approve / Reject ของฝ่ายเบี้ย */
  footerActions?: React.ReactNode;
  /** เนื้อหาเพิ่มเติมท้ายหน้าต่าง */
  extraContent?: React.ReactNode;
}

export const ApplicationDetailModal: React.FC<ApplicationDetailModalProps> = ({
  isOpen,
  onClose,
  application,
  footerActions,
  extraContent,
}) => {
  if (!application) return null;

  const linkCount = countDocumentLinks(application.documentLinks);

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={`รายละเอียดใบสมัคร: ${application.applicationNumber}`}
        maxWidth="2xl"
      >
        <div className="space-y-5 max-h-[75vh] overflow-y-auto pr-1">
          {/* Top Header Summary Banner */}
          <div className="p-4 rounded-xl bg-[#012169]/5 border border-[#012169]/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-mono text-base font-bold text-[#012169]">
                  {application.applicationNumber}
                </span>
                <StatusBadge status={application.status} />
              </div>
              <p className="text-xs text-[#6C757D] mt-1">
                สาขา: <span className="font-semibold text-[#212529]">{application.branchName} ({application.branchCode})</span> | สร้างรายการ:{' '}
                {new Date(application.createdAt).toLocaleDateString('th-TH')}
                {application.submittedAt && <> | ยื่นเมื่อ: {new Date(application.submittedAt).toLocaleDateString('th-TH')}</>}
              </p>
              <p className="text-xs text-[#6C757D] mt-0.5 flex items-center gap-1">
                <UserCheck className="w-3.5 h-3.5" />
                ผู้รับผิดชอบ (สนญ.):{' '}
                {application.responsibleReviewer ? (
                  <span className="font-semibold text-[#212529]">
                    {application.responsibleReviewer.name} ({application.responsibleReviewer.email})
                  </span>
                ) : (
                  <span>ยังไม่ระบุ</span>
                )}
              </p>
            </div>

            {application.agentCode && (
              <div className="p-2.5 rounded-lg bg-white border border-[#DEE2E6] text-right">
                <div className="text-[10px] text-[#6C757D] uppercase font-bold">รหัสที่ได้รับอนุมัติ</div>
                <div className="font-mono text-xs font-bold text-[#012169]">Agent: {application.agentCode}</div>
                {application.sourceCode && (
                  <div className="font-mono text-[11px] text-[#6C757D]">Src: {application.sourceCode}</div>
                )}
              </div>
            )}
          </div>

          {/* เหตุผลการส่งกลับ / ตีกลับ */}
          {application.status === 'DeficiencyPendingBranch' && (
            <div className="p-3 rounded-xl border border-[#FFEEBA] bg-[#FFF3CD] text-xs text-[#856404] space-y-1">
              <p className="font-bold">สำนักงานใหญ่ส่งกลับแก้ไข (Reject Checklist)</p>
              {(application.deficiencyReasons || []).length > 0 && (
                <ul className="list-disc list-inside">
                  {application.deficiencyReasons!.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              )}
              {application.deficiencyNote && <p>รายละเอียด: {application.deficiencyNote}</p>}
            </div>
          )}
          {application.status === 'Rejected' && (
            <div className="p-3 rounded-xl border border-[#F5C6CB] bg-[#F8D7DA] text-xs text-[#721C24]">
              <p className="font-bold">ฝ่ายบริหารเบี้ยตีกลับให้ สนญ. ตรวจซ้ำ</p>
              <p className="mt-0.5">เหตุผล: {application.premiumRejectReason || '-'}</p>
            </div>
          )}
          {application.hoRecheckNote && application.status === 'ReviewPremium' && (
            <div className="p-3 rounded-xl border border-[#BEE5EB] bg-[#D1ECF1] text-xs text-[#0C5460]">
              <p className="font-bold">สนญ. ตรวจซ้ำแล้วส่งกลับ</p>
              <p className="mt-0.5">บันทึก สนญ.: {application.hoRecheckNote}</p>
            </div>
          )}

          {/* 1. Applicant Profile */}
          <div className="deves-card p-4 space-y-3">
            <div className="flex items-center space-x-2 text-[#012169] pb-2 border-b border-[#DEE2E6]">
              <User className="w-4 h-4" />
              <h4 className="text-xs font-bold text-[#212529]">ข้อมูลผู้สมัครและบัญชีธนาคาร</h4>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-[#212529]">
              <p>
                <span className="text-[#6C757D]">ประเภท:</span>{' '}
                <span className="font-semibold">
                  {application.agentType === 'Individual' ? 'บุคคลธรรมดา (Individual)' : 'นิติบุคคล (Corporate)'}
                </span>
              </p>
              <p>
                <span className="text-[#6C757D]">ชื่อ-นามสกุล:</span>{' '}
                <span className="font-bold">
                  {application.profile.titleTh} {application.profile.firstNameTh} {application.profile.lastNameTh}
                </span>
              </p>
              <div className="flex items-center space-x-1.5">
                <span className="text-[#6C757D]">เลขประจำตัว 13 หลัก:</span>
                <PiiMaskedField value={application.profile.nationalIdOrTaxId} />
              </div>
              <p>
                <span className="text-[#6C757D]">เบอร์โทรศัพท์:</span> {application.profile.phoneNumber || '-'}
              </p>
              <p>
                <span className="text-[#6C757D]">อีเมล:</span> {application.profile.email || '-'}
              </p>
              <p>
                <span className="text-[#6C757D]">เลขที่ใบอนุญาต:</span>{' '}
                <span className="font-mono">{application.profile.licenseNumber || 'อยู่ระหว่างยื่นขอ'}</span>
              </p>
              <p className="md:col-span-2">
                <span className="text-[#6C757D]">บัญชีธนาคาร:</span>{' '}
                <span className="font-semibold">{application.profile.bankName}</span> ({application.profile.bankAccountNumber || '-'})
              </p>
            </div>
          </div>

          {/* 1.1 Client / Agent / Source */}
          <OpeningSummary opening={application.opening} sourceCode={application.sourceCode} />

          {/* P2026-009 Legal Reject & MD Bypass Rework Status Banner */}
          {(application.legalReworkStage && application.legalReworkStage !== 'None') || application.bypassMdApproval ? (
            <div
              data-testid="detail-rework-banner"
              className="p-4 rounded-xl border border-amber-300 bg-amber-50 space-y-1.5 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-amber-900">
                  {application.legalReworkStage && application.legalReworkStage !== 'None'
                    ? 'นิติกรรม Reject — อยู่ระหว่างแก้ไขเอกสาร (คงรหัส Agent/Source เดิม)'
                    : 'ประวัติการแก้ไขเอกสาร (นิติกรรม Reject)'}
                </span>
                {application.bypassMdApproval && (
                  <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 font-bold text-[11px]">
                    ใช้สิทธิ์ข้ามการลงนาม MD โดยอัตโนมัติ (เคยลงนามแล้ว)
                  </span>
                )}
              </div>
              <p className="text-amber-800">
                รหัสที่ยึดไว้: Agent <strong>{application.agentCode || '-'}</strong> | Source{' '}
                <strong>{application.sourceCode || '-'}</strong> | รอบแก้ไขครั้งที่ {application.reworkRoundCount || 1}
              </p>
              {application.legalRejectMissingDocs && application.legalRejectMissingDocs.length > 0 && (
                <p className="text-red-700">
                  เอกสารที่นิติกรรมระบุว่าขาด: {application.legalRejectMissingDocs.join(', ')}
                </p>
              )}
            </div>
          ) : null}

          {/* 2. วงเงินและ Credit Term (อิงข้อมูล Source อย่างเดียว) + ผู้ค้ำ / หลักทรัพย์ */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
            <SourceCreditView source={application.opening?.source} />
            <GuarantorCollateralView guarantors={guarantorsOf(application)} collateral={application.collateral} />
          </div>

          {/* 2.1 เส้นทางเอกสารต้นฉบับ */}
          <DocumentTrackingCard
            tracking={application.documentTracking}
            legalRejectReason={application.legalRejectReason}
            premiumApprovedAt={application.premiumRejectReason ? undefined : application.premiumDecisionAt}
          />

          {/* 3. เอกสารแนบ (ลิงก์) */}
          <div className="deves-card p-4 space-y-3">
            <div className="flex items-center space-x-2 text-[#012169] pb-2 border-b border-[#DEE2E6]">
              <FileText className="w-4 h-4" />
              <h4 className="text-xs font-bold text-[#212529]">เอกสารแนบ ({linkCount} ลิงก์)</h4>
            </div>
            <DocumentLinksView groups={application.documentLinks} />
          </div>

          {/* 4. Core Systems Sync Integration Record */}
          {application.syncTransactions && application.syncTransactions.length > 0 && (
            <div className="deves-card p-4 space-y-3">
              <div className="flex items-center space-x-2 text-[#012169] pb-2 border-b border-[#DEE2E6]">
                <Server className="w-4 h-4" />
                <h4 className="text-xs font-bold text-[#212529]">
                  ประวัติการ Sync ข้อมูลไปยัง 4 ระบบหลัก (Deves Core Systems)
                </h4>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {application.syncTransactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="p-2.5 rounded-lg bg-[#F8F9FA] border border-[#DEE2E6] text-center"
                  >
                    <span className="text-xs font-bold text-[#012169] block font-mono">{tx.targetSystem}</span>
                    <span className="inline-flex items-center text-[11px] text-green-700 font-semibold mt-1">
                      <CheckCircle2 className="w-3 h-3 mr-1 inline" />
                      {tx.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 5. สำนักนิติกรรมตรวจสอบสัญญา */}
          {application.physicalContractRecord && (
            <div className="deves-card p-4 space-y-2 bg-[#F8F9FA]">
              <div className="flex items-center space-x-2 text-[#012169]">
                <Archive className="w-4 h-4" />
                <h4 className="text-xs font-bold text-[#212529]">สำนักนิติกรรมตรวจสอบสัญญา</h4>
              </div>
              <div className="text-xs space-y-1 text-[#212529]">
                <p>
                  <span className="text-[#6C757D]">สถานะ:</span>{' '}
                  <span className="font-bold text-primary">
                    {application.physicalContractRecord.status === 'Archived' ? 'บันทึกจัดเก็บแล้ว' : 'รอตรวจสอบ'}
                  </span>
                </p>
                {(application.physicalContractRecord.contractNumber || application.physicalContractRecord.archiveBoxNumber) && (
                  <p>
                    <span className="text-[#6C757D]">เลขที่สัญญาหน่วยงาน:</span>{' '}
                    <span className="font-mono font-bold text-[#28A745]">
                      {application.physicalContractRecord.contractNumber || application.physicalContractRecord.archiveBoxNumber}
                    </span>
                  </p>
                )}
                {application.centralContractNo && (
                  <p>
                    <span className="text-[#6C757D]">เลขที่สัญญากลาง:</span>{' '}
                    <span className="font-mono font-bold text-[#012169]">{application.centralContractNo}</span>
                  </p>
                )}
                {application.physicalContractRecord.status === 'Archived' && (
                  <p>
                    <span className="text-[#6C757D]">สถานะสัญญา:</span>{' '}
                    <span className="font-semibold">
                      {application.physicalContractRecord.contractStatus === 'Close'
                        ? `Close (ปิดเมื่อ ${fmtDateTh(application.physicalContractRecord.closedAt)})`
                        : 'Active'}
                    </span>
                  </p>
                )}
                {application.physicalContractRecord.legalAuditorNotes && (
                  <p>
                    <span className="text-[#6C757D]">บันทึกเจ้าหน้าที่:</span> {application.physicalContractRecord.legalAuditorNotes}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* 6. อีเมลแจ้งเตือนผู้รับผิดชอบ */}
          <NotificationLogView log={application.notificationLog} />

          {/* ส่วนเพิ่มเติมของแต่ละหน้า เช่น ฝ่ายเบี้ยบันทึกวันที่เอกสาร */}
          {extraContent}
        </div>

        {/* Action Footer */}
        <div className="flex items-center justify-between pt-4 border-t border-[#DEE2E6] mt-4">
          <button
            type="button"
            onClick={onClose}
            className="btn-outline text-xs !h-9"
          >
            ปิดหน้าต่าง
          </button>

          <div className="flex items-center space-x-2">
            {footerActions}

            {/* If Draft / Deficiency -> Edit & Continue */}
            {(application.status === 'Draft' || application.status === 'DeficiencyPendingBranch') && (
              <Link
                href={`/intake/new?id=${application.id}`}
                onClick={onClose}
                className="btn-primary text-xs !h-9 inline-flex items-center space-x-1.5 shadow-sm"
              >
                <Edit3 className="w-4 h-4" />
                <span>เปิดแก้ไขและยื่นต่อ (Edit & Submit)</span>
              </Link>
            )}

            {/* Direct operational deep links based on status (ไม่แสดงเมื่อหน้านั้นส่งปุ่มของตัวเองมา) */}
            {!footerActions && application.status === 'PendingExecutiveApproval' && (
              <Link
                href="/approval"
                onClick={onClose}
                className="btn-primary text-xs !h-9 inline-flex items-center space-x-1.5 shadow-sm"
              >
                <span>ไปที่หน้าผู้บริหารอนุมัติ</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            )}

            {!footerActions && (application.status === 'ReviewPremium' || application.status === 'Approved') && (
              <Link
                href="/provisioning"
                onClick={onClose}
                className="btn-primary text-xs !h-9 inline-flex items-center space-x-1.5 shadow-sm"
              >
                <span>ไปที่หน้าฝ่ายบริหารเบี้ย</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            )}

            {!footerActions && application.status === 'ActiveTemporary' && (
              <Link
                href="/archive"
                onClick={onClose}
                className="btn-primary text-xs !h-9 inline-flex items-center space-x-1.5 shadow-sm"
              >
                <span>ไปที่หน้าสำนักนิติกรรม</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        </div>
      </Modal>
    </>
  );
};
