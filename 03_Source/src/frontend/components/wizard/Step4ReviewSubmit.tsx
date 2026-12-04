'use client';

import React, { useState } from 'react';
import {
  AgentType,
  AgentProfileDto,
  GuarantorDto,
  CollateralDto,
  DocumentLinkGroupDto,
  IntakeOpeningDto,
  ResponsibleReviewerDto,
} from '../../types/domain';
import { PiiMaskedField } from '../ui/PiiMaskedField';
import { OpeningSummary } from '../ui/OpeningSummary';
import { ReviewerCombobox } from '../ui/ReviewerCombobox';
import { DocumentLinksView } from '../ui/DocumentLinksView';
import { GuarantorCollateralView } from '../ui/GuarantorCollateralView';
import {
  HO_REVIEWERS,
  SOURCE_CREDIT_FIELDS,
  bankNameFromCode,
  countDocumentLinks,
  fmtTerm,
} from '../../services/displayLabels';
import { BRANCHES } from './step1/masterData';
import {
  CheckCircle2,
  User,
  UserCheck,
  Mail,
  Send,
  Save,
  ArrowLeft,
  Wallet,
  Link2,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';

interface Step4ReviewSubmitProps {
  agentType: AgentType;
  profile: AgentProfileDto;
  opening?: IntakeOpeningDto;
  guarantors: GuarantorDto[];
  collateral?: CollateralDto;
  documentLinks: DocumentLinkGroupDto[];
  requestedCreditLimit: number;
  paymentTermMotor: 15 | 30 | 31;
  paymentTermNonMotor: number;
  branchName: string;
  responsibleReviewer?: ResponsibleReviewerDto;
  setResponsibleReviewer: (r: ResponsibleReviewerDto | undefined) => void;
  /** สนญ. แก้ไขคำร้อง: ซ่อนบันทึกแบบร่าง ปุ่มหลักเป็น บันทึกการแก้ไข */
  hoEditMode?: boolean;
  onBack: () => void;
  onSaveDraft: () => void;
  onSubmit: () => void;
  isSubmitting: boolean;
  isSavingDraft: boolean;
}

const Row: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div className="flex items-start justify-between gap-3 py-1.5 border-b border-dashed border-[#DEE2E6] last:border-b-0">
    <span className="text-[#6C757D] flex-shrink-0">{label}</span>
    <span className="font-semibold text-[#212529] text-right break-words min-w-0">{children}</span>
  </div>
);

const Card: React.FC<{ title: string; icon: React.ReactNode; children: React.ReactNode }> = ({
  title,
  icon,
  children,
}) => (
  <div className="deves-card p-5 space-y-3">
    <div className="flex items-center space-x-2 text-[#012169] pb-2 border-b border-[#DEE2E6]">
      {icon}
      <h5 className="text-xs font-bold text-[#212529]">{title}</h5>
    </div>
    <div className="text-xs">{children}</div>
  </div>
);



export const Step4ReviewSubmit: React.FC<Step4ReviewSubmitProps> = ({
  agentType,
  profile,
  opening,
  guarantors,
  collateral,
  documentLinks,
  responsibleReviewer,
  setResponsibleReviewer,
  hoEditMode = false,
  requestedCreditLimit,
  paymentTermMotor,
  paymentTermNonMotor,
  branchName,
  onBack,
  onSaveDraft,
  onSubmit,
  isSubmitting,
  isSavingDraft,
}) => {
  const [showOpening, setShowOpening] = useState(false);

  const agent = opening?.agent;
  const source = opening?.source;
  const agentName =
    [profile.titleTh, profile.firstNameTh, profile.lastNameTh].filter(Boolean).join(' ') ||
    agent?.resolvedDisplayName ||
    '-';
  const agentBranch = agent?.branchCode
    ? BRANCHES.find((b) => b.value === agent.branchCode)?.label || agent.branchCode
    : undefined;
  const bankName = profile.bankName || bankNameFromCode(agent?.bank);
  const accountNo = profile.bankAccountNumber || agent?.bankAccountNo;
  const linkCount = countDocumentLinks(documentLinks);

  return (
    <div className="space-y-5">
      {/* ข้อความแจ้ง */}
      <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 flex items-start space-x-3 text-xs text-[#012169]">
        <CheckCircle2 className="w-5 h-5 text-[#012169] flex-shrink-0 mt-0.5" />
        <div>
          <h4 className="font-bold">กรุณาตรวจสอบความถูกต้องของข้อมูลก่อนยื่นใบสมัคร</h4>
          <p className="mt-0.5 text-blue-900/80">
            เมื่อยื่นแล้ว ใบสมัครจะเข้าคิว &quot;รอตรวจสอบ&quot; ของสำนักงานใหญ่ เพื่อตรวจเอกสารและคัดกรองรายชื่อ ปปง. / คปภ.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* 1. สรุปข้อมูลผู้สมัคร */}
        <Card title="สรุปข้อมูลผู้สมัคร" icon={<User className="w-4 h-4" />}>
          <Row label="ชื่อตัวแทน">{agentName}</Row>
          <Row label="ประเภท">
            {agentType === 'Individual' ? 'บุคคลธรรมดา (Personal)' : 'นิติบุคคล (Corporate)'}
          </Row>
          <Row label="เลขประจำตัว 13 หลัก">
            <PiiMaskedField value={profile.nationalIdOrTaxId} />
          </Row>
          <Row label="สาขาที่ยื่น">{branchName}</Row>
          {agentBranch && <Row label="สาขาของ Agent">{agentBranch}</Row>}
          <Row label="วงเงินที่ขอ">
            <span className="font-mono text-[#012169]">฿{requestedCreditLimit.toLocaleString('th-TH')}</span>
          </Row>
          <Row label="เทอมชำระเบี้ย">
            Motor {paymentTermMotor} วัน / Non-Motor {paymentTermNonMotor} วัน
          </Row>
          <Row label="บัญชีธนาคาร">
            {bankName || accountNo ? (
              <span className="inline-flex items-center gap-1.5 flex-wrap justify-end">
                <span>{bankName || '-'}</span>
                {accountNo ? <PiiMaskedField value={accountNo} type="bankAccount" /> : <span>(ไม่ระบุเลขบัญชี)</span>}
              </span>
            ) : (
              '-'
            )}
          </Row>
          {opening && (
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setShowOpening((v) => !v)}
                className="text-[11px] font-semibold text-[#012169] inline-flex items-center gap-1 hover:underline"
              >
                {showOpening ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                <span>{showOpening ? 'ซ่อน' : 'ดู'}รายละเอียด Client / Agent / Source</span>
              </button>
            </div>
          )}
        </Card>

        {/* 2. สรุปข้อมูลวงเงินและ Credit Term (Source) */}
        <Card title="สรุปข้อมูลวงเงินและ Credit Term (Source)" icon={<Wallet className="w-4 h-4" />}>
          <Row label="วงเงินเครดิต (Source)">
            <span className="font-mono text-[#012169]">
              {source?.creditLimit !== undefined ? `฿${source.creditLimit.toLocaleString('th-TH')}` : '-'}
            </span>
          </Row>
          {SOURCE_CREDIT_FIELDS.map((f) => (
            <Row key={f.key} label={f.label}>
              {fmtTerm(source?.[f.key] as string | undefined)}
            </Row>
          ))}
        </Card>
      </div>

      {showOpening && opening && <OpeningSummary opening={opening} />}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* 3. สรุปข้อมูลผู้ค้ำประกันและหลักทรัพย์ */}
        <GuarantorCollateralView guarantors={guarantors} collateral={collateral} />

        {/* 4. เอกสารแนบ */}
        <Card title={`เอกสารแนบ (${linkCount} ลิงก์)`} icon={<Link2 className="w-4 h-4" />}>
          <DocumentLinksView groups={documentLinks} compact />
        </Card>
      </div>

      {/* 5. ผู้รับผิดชอบ (ผู้ตรวจสอบโดยสำนักงานใหญ่) */}
      <div className="deves-card p-5 space-y-3">
        <div className="flex items-center space-x-2 text-[#012169] pb-2 border-b border-[#DEE2E6]">
          <UserCheck className="w-4 h-4" />
          <h5 className="text-xs font-bold text-[#212529]">
            ผู้รับผิดชอบ (ผู้ตรวจสอบโดยสำนักงานใหญ่) <span className="text-red-500">*</span>
          </h5>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
          <div>
            {/* หมายเหตุสำหรับเอกสาร: รายชื่อผู้รับผิดชอบดึงตามระบบ EAS (Demo ใช้ HO_REVIEWERS จำลอง) */}
            <ReviewerCombobox
              value={responsibleReviewer}
              options={HO_REVIEWERS}
              onChange={setResponsibleReviewer}
            />
            {responsibleReviewer && (
              <p className="text-[11px] text-[#6C757D] mt-1 flex items-center gap-1">
                <Mail className="w-3 h-3" />
                {responsibleReviewer.email}
              </p>
            )}
          </div>
          <p className="text-[11px] text-[#6C757D] leading-relaxed">
            ผู้รับผิดชอบจะได้รับอีเมลแจ้งเตือนของใบคำขอนี้ ได้แก่ เมื่อเปิดใบคำขอใหม่ และเมื่อมีการ Reject
            ในขั้นตอนใดของ workflow (สนญ. ส่งกลับแก้ไข, ผู้บริหารไม่อนุมัติ, ฝ่ายเบี้ย Reject, นิติกรรม Reject)
          </p>
        </div>
      </div>

      {/* ปุ่ม */}
      <div className="flex items-center justify-between pt-4 border-t border-[#DEE2E6]">
        <button type="button" onClick={onBack} className="btn-outline flex items-center space-x-1.5 text-xs">
          <ArrowLeft className="w-4 h-4" />
          <span>ย้อนกลับ</span>
        </button>

        <div className="flex items-center space-x-3">
          {!responsibleReviewer && (
            <span className="text-[11px] text-[#856404]">กรุณาเลือกผู้รับผิดชอบก่อน</span>
          )}
          {!hoEditMode && (
            <button
              type="button"
              onClick={onSaveDraft}
              disabled={isSavingDraft || isSubmitting}
              className="btn-secondary flex items-center space-x-1.5 text-xs disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{isSavingDraft ? 'กำลังบันทึก...' : 'บันทึกแบบร่าง (Save Draft)'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onSubmit}
            disabled={isSubmitting || isSavingDraft || linkCount === 0 || !responsibleReviewer}
            title={linkCount === 0 ? 'ต้องมีลิงก์เอกสารแนบอย่างน้อย 1 ลิงก์' : undefined}
            className="btn-primary flex items-center space-x-2 text-xs disabled:opacity-50 shadow-md"
          >
            <Send className="w-4 h-4" />
            <span>
              {isSubmitting
                ? 'กำลังบันทึก...'
                : hoEditMode
                ? 'บันทึกการแก้ไข (สนญ.)'
                : 'ยืนยันและยื่นใบสมัคร (Submit)'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
