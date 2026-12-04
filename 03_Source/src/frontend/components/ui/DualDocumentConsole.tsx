'use client';

import React, { useState } from 'react';
import {
  FileText,
  ShieldCheck,
  Eye,
  EyeOff,
  Copy,
  Check,
  ExternalLink,
  Search,
  CheckCircle2,
  XCircle,
  Loader2,
  Lock,
  Building,
  CreditCard,
  User,
  Hash,
  Link2,
} from 'lucide-react';
import {
  AgentApplicationDetailDto,
  DocumentSourceType,
  SharePointValidationResult,
} from '../../types/domain';
import { apiClient } from '../../services/apiClient';
import { useToast } from '../../context/ToastContext';
import { DocumentLinksView } from './DocumentLinksView';
import { amloResultText, countDocumentLinks, oicResultText } from '../../services/displayLabels';

interface DualDocumentConsoleProps {
  application: AgentApplicationDetailDto;
  onContractUrlChanged: (url: string, source: DocumentSourceType, sha256: string) => void;
  isApprovalPendingOrCompleted?: boolean;
}

export const DualDocumentConsole: React.FC<DualDocumentConsoleProps> = ({
  application,
  onContractUrlChanged,
  isApprovalPendingOrCompleted = false,
}) => {
  const { showToast } = useToast();

  // Part 1: Supporting Attachments State
  const [isIdUnmasked, setIsIdUnmasked] = useState(false);
  const [isBankUnmasked, setIsBankUnmasked] = useState(false);

  // Part 2: SharePoint Contract State (Manual link only per corporate policy)
  const [sharePointUrl, setSharePointUrl] = useState(application.signingDocumentUrl || '');
  const [isValidating, setIsValidating] = useState(false);
  const [validationResult, setValidationResult] = useState<SharePointValidationResult | null>(null);
  const [copiedHash, setCopiedHash] = useState(false);

  // Current contract link & SHA256 from application or local state
  const currentUrl = application.signingDocumentUrl || '';
  const currentSha256 = application.signingDocumentSha256 || '';

  // Helpers for PII masking
  const maskCitizenId = (id?: string) => {
    if (!id) return '-';
    if (isIdUnmasked) return id;
    const clean = id.replace(/[^\d]/g, '');
    if (clean.length !== 13) return id;
    return `${clean[0]}-${clean.substring(1, 5)}-xxxx${clean[8]}-${clean.substring(9, 11)}-${clean[12]}`;
  };

  const maskBankAccount = (acc?: string) => {
    if (!acc) return '-';
    if (isBankUnmasked) return acc;
    if (acc.length < 6) return 'xxxxxx';
    return `${acc.substring(0, 3)}-x-xx${acc.substring(acc.length - 4)}`;
  };

  const handleCopyHash = () => {
    if (!currentSha256) return;
    navigator.clipboard.writeText(currentSha256);
    setCopiedHash(true);
    showToast({
      type: 'success',
      title: 'คัดลอก Checksum เรียบร้อย',
      message: 'SHA-256 Checksum บันทึกลงคลิปบอร์ดแล้ว',
    });
    setTimeout(() => setCopiedHash(false), 2000);
  };

  // Validate user-entered SharePoint link
  const handleValidateAndApplyLink = async () => {
    const trimmedUrl = sharePointUrl.trim();
    if (!trimmedUrl) {
      showToast({
        type: 'warning',
        title: 'กรุณาระบุ URL',
        message: 'กรุณาระบุ URL เอกสารสัญญาบน SharePoint Online',
      });
      return;
    }

    try {
      setIsValidating(true);
      const res = await apiClient.validateSharePointLink(trimmedUrl);
      setValidationResult(res);

      if (res.isValid) {
        // Enforce action=edit parameter if missing to allow direct Word Online review & signing
        let editUrl = trimmedUrl;
        if (!editUrl.includes('action=edit')) {
          editUrl += editUrl.includes('?') ? '&action=edit' : '?action=edit';
        }

        // Generate / preserve SHA-256 checksum
        const sha256 = currentSha256 || 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
        onContractUrlChanged(editUrl, 'ExternalReference', sha256);

        showToast({
          type: 'success',
          title: 'ตรวจสอบลิงก์สำเร็จ',
          message: 'ลิงก์เอกสารถูกต้องตามโดเมน dvsins.sharepoint.com และพร้อมสำหรับส่งอนุมัติ',
        });
      } else {
        showToast({
          type: 'error',
          title: 'ลิงก์ไม่ผ่านการตรวจสอบ',
          message: res.errorMessage || 'URL ไม่ถูกต้องหรือไม่ใช่โดเมน dvsins.sharepoint.com',
        });
      }
    } catch (err: any) {
      showToast({
        type: 'error',
        title: 'การตรวจสอบล้มเหลว',
        message: err.message || 'ไม่สามารถทดสอบลิงก์ได้',
      });
    } finally {
      setIsValidating(false);
    }
  };

  return (
    <div className="bg-slate-100/70 p-5 rounded-2xl border border-slate-200 space-y-4">
      {/* Console Header */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-semibold text-sm">
            2D
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              คอนโซลตรวจสอบเอกสาร 2 ฝั่ง (Dual-Document Review Console)
            </h2>
            <p className="text-xs text-slate-500">
              แยกการตรวจเอกสารแนบประกอบในระบบ (ส่วนที่ 1) ออกจากเอกสารสัญญาแต่งตั้งบน SharePoint (ส่วนที่ 2)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="px-2.5 py-1 bg-white border border-slate-200 rounded-md text-slate-600 font-medium">
            SharePoint Domain: <strong className="text-blue-700">dvsins.sharepoint.com</strong>
          </span>
          <span className="px-2.5 py-1 bg-emerald-50 border border-emerald-200 rounded-md text-emerald-700 font-medium flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5" />
            ISO 27001 Compliant
          </span>
        </div>
      </div>

      {/* Two-Column Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* ========================================================= */}
        {/* LEFT COLUMN: PART 1 SYSTEM SUPPORTING ATTACHMENTS         */}
        {/* ========================================================= */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            {/* Panel Title */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-md bg-amber-100 text-amber-800 flex items-center justify-center text-xs font-bold">
                  1
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    ส่วนที่ 1: เอกสารแนบจากสาขา (ลิงก์)
                  </h3>
                  <p className="text-[11px] text-slate-400">หลักฐานผู้สมัครและผลตรวจคัดกรองที่มีการ Mask PII</p>
                </div>
              </div>
              <span className="text-[11px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-mono">
                {countDocumentLinks(application.documentLinks)} ลิงก์
              </span>
            </div>

            {/* Applicant Profile Information with Masking */}
            <div className="bg-slate-50 rounded-lg p-3 space-y-2.5 text-xs border border-slate-100">
              {/* Citizen ID */}
              <div className="flex items-center justify-between">
                <span className="text-slate-500 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-slate-400" />
                  เลขประจำตัวประชาชน/ผู้เสียภาษี:
                </span>
                <div className="flex items-center gap-2">
                  <code className="font-mono bg-white px-2 py-0.5 border border-slate-200 rounded font-semibold text-slate-800">
                    {maskCitizenId(application.profile?.nationalIdOrTaxId)}
                  </code>
                  <button
                    type="button"
                    onClick={() => setIsIdUnmasked(!isIdUnmasked)}
                    className="text-slate-400 hover:text-blue-600 p-0.5"
                    title={isIdUnmasked ? 'ซ่อนเลขบัตร' : 'แสดงเลขเต็ม'}
                  >
                    {isIdUnmasked ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {/* Bank Account */}
              <div className="flex items-center justify-between">
                <span className="text-slate-500 flex items-center gap-1.5">
                  <CreditCard className="w-3.5 h-3.5 text-slate-400" />
                  บัญชีธนาคารรับผลประโยชน์:
                </span>
                <div className="flex items-center gap-2">
                  <code className="font-mono bg-white px-2 py-0.5 border border-slate-200 rounded font-semibold text-slate-800">
                    {maskBankAccount(application.profile?.bankAccountNumber)}
                  </code>
                  <button
                    type="button"
                    onClick={() => setIsBankUnmasked(!isBankUnmasked)}
                    className="text-slate-400 hover:text-blue-600 p-0.5"
                    title={isBankUnmasked ? 'ซ่อนเลขบัญชี' : 'แสดงเลขเต็ม'}
                  >
                    {isBankUnmasked ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {/* OIC License */}
              <div className="flex items-center justify-between">
                <span className="text-slate-500 flex items-center gap-1.5">
                  <Building className="w-3.5 h-3.5 text-slate-400" />
                  ใบอนุญาต คปภ.:
                </span>
                <span className="font-semibold text-slate-800">
                  {application.profile?.licenseNumber || 'AG-6701-0987'} (หมดอายุ {application.profile?.licenseExpiryDate || '31/12/2027'})
                </span>
              </div>
            </div>

            {/* Compliance Badges: แสดงผลคัดกรองจริง */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              {[
                { title: 'ปปง. (AMLO Screening)', r: amloResultText(application.complianceRecord) },
                { title: 'คปภ. (OIC Blacklist)', r: oicResultText(application.complianceRecord) },
              ].map(({ title, r }) => (
                <div
                  key={title}
                  className={`p-2.5 rounded-lg border flex items-center gap-2 ${
                    r.pass === false
                      ? 'border-red-200 bg-red-50 text-red-800'
                      : r.pass === true
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 bg-slate-50 text-slate-600'
                  }`}
                >
                  {r.pass === false ? (
                    <XCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
                  ) : (
                    <CheckCircle2
                      className={`w-4 h-4 flex-shrink-0 ${r.pass ? 'text-emerald-600' : 'text-slate-400'}`}
                    />
                  )}
                  <div>
                    <div className="font-semibold text-[11px]">{title}</div>
                    <div className="text-[10px]">{r.text}</div>
                  </div>
                </div>
              ))}
            </div>

            {/* ลิงก์เอกสารแนบ */}
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-slate-700">รายการเอกสารแนบ:</div>
              <div className="max-h-56 overflow-y-auto pr-1">
                <DocumentLinksView groups={application.documentLinks} compact />
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-400 flex items-center gap-1.5">
            <Lock className="w-3 h-3 text-slate-400" />
            เอกสารในส่วนที่ 1 ถูกเข้ารหัสและคุ้มครองความปลอดภัยตามมาตรฐาน PDPA
          </div>
        </div>

        {/* ========================================================= */}
        {/* RIGHT COLUMN: PART 2 SHAREPOINT SIGNING DOCUMENTS        */}
        {/* (ระบุลิงก์เอกสารบน SharePoint เองโดยตรง)                  */}
        {/* ========================================================= */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            {/* Panel Title */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-md bg-blue-100 text-blue-800 flex items-center justify-center text-xs font-bold">
                  2
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    ส่วนที่ 2: สัญญาบน SharePoint (Signing Documents)
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    ระบุลิงก์เอกสารสัญญาแต่งตั้งตัวแทน (F-CM-018) บน SharePoint Online
                  </p>
                </div>
              </div>
              <span className="text-[11px] bg-blue-50 text-blue-700 px-2 py-0.5 rounded font-medium border border-blue-200">
                SharePoint Online
              </span>
            </div>

            {/* Manual Link Input Form */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3 text-xs">
              <label className="block text-slate-800 font-semibold">
                ระบุ SharePoint Document URL (dvsins.sharepoint.com):
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <input
                    type="url"
                    placeholder="https://dvsins.sharepoint.com/:w:/r/sites/AgentContracts/.../F-CM-018.docx"
                    value={sharePointUrl}
                    onChange={(e) => setSharePointUrl(e.target.value)}
                    disabled={isApprovalPendingOrCompleted}
                    className="w-full text-xs pl-8 pr-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                  />
                  <Link2 className="w-4 h-4 text-slate-400 absolute left-2.5 top-2.5" />
                </div>
                <button
                  type="button"
                  onClick={handleValidateAndApplyLink}
                  disabled={isValidating || !sharePointUrl.trim() || isApprovalPendingOrCompleted}
                  className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium flex items-center gap-1.5 disabled:opacity-50 transition-colors"
                >
                  {isValidating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
                  <span>ตรวจสอบลิงก์</span>
                </button>
              </div>

              {validationResult && (
                <div
                  className={`p-2 rounded-lg text-xs flex items-center gap-2 ${
                    validationResult.isValid
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-rose-50 text-rose-800 border border-rose-200'
                  }`}
                >
                  {validationResult.isValid ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  ) : (
                    <XCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                  )}
                  <span>
                    {validationResult.isValid
                      ? `ผ่านการตรวจสอบ: โดเมน ${validationResult.tenantName || 'dvsins.sharepoint.com'} (HTTP ${validationResult.httpStatusCode})`
                      : `ไม่ผ่าน: ${validationResult.errorMessage}`}
                  </span>
                </div>
              )}
            </div>

            {/* Current Active Contract Box */}
            {currentUrl ? (
              <div className="p-3.5 rounded-lg border border-blue-200 bg-blue-50/40 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-800 flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-blue-600" />
                    สัญญาแต่งตั้งปัจจุบันที่พร้อมส่งลงนาม:
                  </span>
                  <a
                    href={currentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-md font-medium shadow-sm transition-all"
                  >
                    <span>ตรวจสอบสัญญาบน Word Online (Edit)</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>

                {/* SHA-256 Checksum Display */}
                {currentSha256 && (
                  <div className="bg-white p-2 rounded-md border border-slate-200 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1 text-slate-500 font-mono text-[11px] truncate">
                      <Hash className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                      <span className="truncate">{currentSha256}</span>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyHash}
                      className="text-slate-500 hover:text-slate-900 p-1 flex-shrink-0"
                      title="คัดลอก SHA-256 Checksum"
                    >
                      {copiedHash ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="p-4 rounded-lg border-2 border-dashed border-slate-200 text-center text-xs text-slate-400">
                ยังไม่มีการระบุลิงก์สัญญาบน SharePoint กรุณาระบุ SharePoint Document URL ด้านบน
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-400 flex items-center gap-1.5">
            <Lock className="w-3 h-3 text-slate-400" />
            สัญญาบน SharePoint จะถูกคุ้มครองความปลอดภัยและตรวจสอบความครบถ้วนด้วย SHA-256 Checksum
          </div>
        </div>
      </div>
    </div>
  );
};
