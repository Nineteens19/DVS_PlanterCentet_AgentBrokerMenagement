'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { apiClient } from '../../../services/apiClient';
import {
  AgentType,
  AgentProfileDto,
  GuarantorDto,
  CollateralDto,
  AttachmentDto,
  IntakeOpeningDto,
  DocumentLinkGroupDto,
  ResponsibleReviewerDto,
} from '../../../types/domain';
import { guarantorsOf } from '../../../services/displayLabels';
import { WizardStepper } from '../../../components/wizard/WizardStepper';
import { Step1ApplicantProfile } from '../../../components/wizard/Step1ApplicantProfile';
import { Step2GuarantorCollateral } from '../../../components/wizard/Step2GuarantorCollateral';
import {
  Step3DocumentLinks,
  createDefaultDocumentLinks,
} from '../../../components/wizard/Step3DocumentLinks';
import { Step4ReviewSubmit } from '../../../components/wizard/Step4ReviewSubmit';
import { FilePlus, Edit3, AlertTriangle } from 'lucide-react';

const DRAFT_STORAGE_KEY = 'agent_broker_intake_draft';

const createEmptyOpening = (): IntakeOpeningDto => ({
  clientMode: 'create',
  agentMode: 'create',
  client: {
    clientType: 'Personal',
    clientStatus: 'Active',
    country: 'TH',
    language: 'Thai',
  },
  agent: {
    status: 'Active',
    terminated: 'N',
  },
  source: {
    sourceDataStatus: 'Active',
    status: 'ใช้งาน',
    brokerLicence: 'NoLicence',
  },
});

function IntakeWizardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get('id') || searchParams.get('appId');
  /** สนญ. เปิดแก้ไขคำร้องจากหน้าคิวตรวจสอบ */
  const isHoEdit = Boolean(editId) && searchParams.get('from') === 'review';

  const { currentUser } = useAuth();
  const { showToast } = useToast();

  const [existingAppId, setExistingAppId] = useState<string | null>(editId);
  const [existingAppNumber, setExistingAppNumber] = useState<string | null>(null);

  const stepParam = searchParams.get('step');
  const [currentStep, setCurrentStep] = useState<number>(stepParam ? parseInt(stepParam, 10) : 1);

  useEffect(() => {
    if (stepParam) {
      const parsed = parseInt(stepParam, 10);
      if (parsed >= 1 && parsed <= 4) setCurrentStep(parsed);
    }
  }, [stepParam]);
  const [agentType, setAgentType] = useState<AgentType>('Individual');
  const [profile, setProfile] = useState<AgentProfileDto>({
    titleTh: 'นาย',
    firstNameTh: '',
    lastNameTh: '',
    nationalIdOrTaxId: '',
    phoneNumber: '',
    email: '',
    address: '',
    bankName: '',
    bankAccountNumber: '',
  });
  const [documentLinks, setDocumentLinks] = useState<DocumentLinkGroupDto[]>(createDefaultDocumentLinks);
  const [deficiency, setDeficiency] = useState<{ reasons: string[]; note?: string } | null>(null);
  const [legalReworkInfo, setLegalReworkInfo] = useState<{
    stage: string;
    missingDocs: string[];
    remarks?: string;
    agentCode?: string;
    sourceCode?: string;
    reworkRoundCount?: number;
  } | null>(null);
  const [opening, setOpening] = useState<IntakeOpeningDto>(createEmptyOpening);
  const [guarantors, setGuarantors] = useState<GuarantorDto[]>([]);
  const [responsibleReviewer, setResponsibleReviewer] = useState<ResponsibleReviewerDto | undefined>(undefined);
  const [collateral, setCollateral] = useState<CollateralDto | undefined>(undefined);
  const [attachments, setAttachments] = useState<AttachmentDto[]>([]);
  const [requestedCreditLimit, setRequestedCreditLimit] = useState<number>(500000);
  const [paymentTermMotor, setPaymentTermMotor] = useState<15 | 30 | 31>(30);
  const [paymentTermNonMotor, setPaymentTermNonMotor] = useState<number>(45);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSavingDraft, setIsSavingDraft] = useState(false);

  // วงเงินและเทอมชำระเบี้ยไม่กรอกซ้ำที่ขั้นตอนที่ 2 ดึงจากข้อมูล Source / Agent ที่กรอกในขั้นตอนที่ 1
  useEffect(() => {
    const limit = opening.source.creditLimit ?? opening.agent.creditLimit;
    if (limit && limit > 0) setRequestedCreditLimit(limit);
    const motor = parseInt(opening.source.creditTermMotor || opening.source.creditTerm || '', 10);
    if (motor === 15 || motor === 30 || motor === 31) setPaymentTermMotor(motor);
    const nonMotor = parseInt(opening.source.creditTermMisc || opening.source.creditTerm || '', 10);
    if (nonMotor > 0) setPaymentTermNonMotor(nonMotor);
  }, [
    opening.source.creditLimit,
    opening.agent.creditLimit,
    opening.source.creditTerm,
    opening.source.creditTermMotor,
    opening.source.creditTermMisc,
  ]);

  // 1. If editId is present, load existing application from API/Mock engine
  useEffect(() => {
    if (editId) {
      apiClient.getApplicationById(editId).then((app) => {
        if (app) {
          setExistingAppId(app.id);
          setExistingAppNumber(app.applicationNumber);
          setAgentType(app.agentType);
          if (app.profile) setProfile(app.profile);
          if (app.opening) setOpening(app.opening);
          if (app.documentLinks && app.documentLinks.length > 0) setDocumentLinks(app.documentLinks);
          if (app.status === 'DeficiencyPendingBranch') {
            setDeficiency({ reasons: app.deficiencyReasons || [], note: app.deficiencyNote });
          }
          if (app.legalReworkStage && app.legalReworkStage !== 'None') {
            setLegalReworkInfo({
              stage: app.legalReworkStage,
              missingDocs: app.legalRejectMissingDocs || [],
              remarks: app.legalRejectRemarks,
              agentCode: app.agentCode,
              sourceCode: app.sourceCode,
              reworkRoundCount: app.reworkRoundCount,
            });
          }
          setGuarantors(guarantorsOf(app));
          if (app.responsibleReviewer) setResponsibleReviewer(app.responsibleReviewer);
          if (app.collateral) setCollateral(app.collateral);
          if (app.attachments) setAttachments(app.attachments);
          if (app.requestedCreditLimit) setRequestedCreditLimit(app.requestedCreditLimit);
          if (app.paymentTermMotorDays) {
            setPaymentTermMotor(app.paymentTermMotorDays as 15 | 30 | 31);
          }
          if (app.paymentTermNonMotorDays) {
            setPaymentTermNonMotor(app.paymentTermNonMotorDays);
          }
        }
      });
    } else {
      // 2. Otherwise restore draft from localStorage if available
      try {
        const saved = localStorage.getItem(DRAFT_STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed.profile) setProfile(parsed.profile);
          if (parsed.opening) setOpening(parsed.opening);
          if (Array.isArray(parsed.documentLinks) && parsed.documentLinks.length > 0) {
            setDocumentLinks(parsed.documentLinks);
          }
          if (parsed.agentType) setAgentType(parsed.agentType);
          if (Array.isArray(parsed.guarantors)) setGuarantors(parsed.guarantors);
          else if (parsed.guarantor) setGuarantors([parsed.guarantor]);
          if (parsed.responsibleReviewer) setResponsibleReviewer(parsed.responsibleReviewer);
          if (parsed.collateral) setCollateral(parsed.collateral);
          if (parsed.requestedCreditLimit) setRequestedCreditLimit(parsed.requestedCreditLimit);
        }
      } catch {
        // ignore
      }
    }
  }, [editId]);

  // Autosave to localStorage debounced (only for new unsaved drafts)
  useEffect(() => {
    if (existingAppId) return; // don't overwrite generic local draft if editing an existing ID
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(
          DRAFT_STORAGE_KEY,
          JSON.stringify({
            agentType,
            profile,
            opening,
            documentLinks,
            guarantors,
            responsibleReviewer,
            collateral,
            requestedCreditLimit,
            paymentTermMotor,
            paymentTermNonMotor,
          })
        );
      } catch {
        // ignore
      }
    }, 2000);
    return () => clearTimeout(timer);
  }, [agentType, profile, opening, documentLinks, guarantors, responsibleReviewer, collateral, requestedCreditLimit, paymentTermMotor, paymentTermNonMotor, existingAppId]);

  /** ข้อมูลที่ส่งบันทึก (ใช้ทั้งบันทึกแบบร่าง ยื่น และ สนญ. แก้ไข) */
  const buildPayload = () => ({
    id: existingAppId || undefined,
    agentType,
    branchCode: currentUser.branchCode,
    branchName: currentUser.branchName,
    createdById: existingAppId ? undefined : currentUser.userId,
    createdByName: existingAppId ? undefined : currentUser.fullName,
    departmentCode: existingAppId ? undefined : currentUser.departmentCode,
    // ฝ่ายที่ส่งสัญญามาตรวจ ดึงจาก AD ของผู้สร้างรายการ (ไม่ให้กรอกเอง) ใช้เฉพาะตอนสร้างใหม่
    submittingDepartment: currentUser.department,
    submittingBranchName: currentUser.department === 'ธุรกิจสาขาฯ' ? currentUser.branchName : undefined,
    profile,
    opening,
    guarantors,
    guarantor: guarantors[0],
    responsibleReviewer,
    collateral,
    attachments,
    documentLinks,
    requestedCreditLimit,
    paymentTermMotorDays: paymentTermMotor,
    paymentTermNonMotorDays: paymentTermNonMotor,
  });

  /** สนญ. แก้ไขคำร้อง: บันทึกโดยไม่เปลี่ยนสถานะ แล้วกลับไปหน้าคิว */
  const handleHoSave = async () => {
    setIsSubmitting(true);
    try {
      const saved = await apiClient.saveDraft(buildPayload());
      showToast({
        type: 'success',
        title: 'บันทึกการแก้ไขคำร้องแล้ว',
        message: `ใบสมัคร ${saved.applicationNumber} | ผู้รับผิดชอบ: ${saved.responsibleReviewer?.name || '-'}`,
      });
      router.push('/review');
    } catch (err) {
      showToast({ type: 'error', title: 'บันทึกไม่สำเร็จ', message: String(err) });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveDraft = async () => {
    setIsSavingDraft(true);
    try {
      const saved = await apiClient.saveDraft(buildPayload());

      setExistingAppId(saved.id);
      setExistingAppNumber(saved.applicationNumber);

      showToast({
        type: 'success',
        title: 'บันทึกแบบร่างสำเร็จ',
        message: `บันทึกข้อมูลแบบร่างเลขที่ ${saved.applicationNumber} เรียบร้อยแล้ว`,
      });
      localStorage.removeItem(DRAFT_STORAGE_KEY);
      router.push('/');
    } catch (err) {
      showToast({
        type: 'error',
        title: 'บันทึกแบบร่างไม่สำเร็จ',
        message: String(err),
      });
    } finally {
      setIsSavingDraft(false);
    }
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      // 1. Save draft first to get/update the entity
      const draft = await apiClient.saveDraft(buildPayload());

      // 2. If returned from Legal Rework -> route back to BU สนญ. while preserving existing Agent/Source code
      if (legalReworkInfo?.stage === 'ReturnedToBranch') {
        const reworked = await apiClient.branchResubmitLegalReject(
          draft.id,
          'สาขาแก้ไขเอกสารตามรายการ Legal Reject ครบถ้วนแล้ว'
        );
        showToast({
          type: 'success',
          title: 'ส่งเอกสารที่แก้ไขกลับ BU สนญ. แล้ว',
          message: `ใบสมัคร ${reworked.applicationNumber} ยังคงรหัส ${reworked.agentCode || '-'} / ${reworked.sourceCode || '-'} ไว้ระหว่างตรวจแก้`,
        });
      } else {
        const submitted = await apiClient.submitApplication(draft.id);
        showToast({
          type: 'success',
          title: 'ยื่นใบสมัครสำเร็จ (Submitted)',
          message: `ยื่นใบสมัครเลขที่ ${submitted.applicationNumber} แล้ว ระบบส่งอีเมลแจ้ง ${submitted.responsibleReviewer?.name || 'ผู้รับผิดชอบ'} (จำลอง)`,
        });
      }
      localStorage.removeItem(DRAFT_STORAGE_KEY);
      router.push('/');
    } catch (err) {
      showToast({
        type: 'error',
        title: 'การยื่นใบสมัครล้มเหลว',
        message: String(err),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-5 max-w-4xl mx-auto pb-10">
      {/* 1. Title Banner */}
      <div className="deves-card p-5 flex items-center justify-between">
        <div className="flex items-center space-x-3.5">
          <div className="p-2.5 rounded-lg bg-[#012169]/10 text-[#012169] flex-shrink-0">
            {existingAppNumber ? <Edit3 className="w-6 h-6" /> : <FilePlus className="w-6 h-6" />}
          </div>
          <div>
            <h2 className="text-base font-bold text-[#212529]">
              {isHoEdit
                ? `สนญ. แก้ไขคำร้อง: ${existingAppNumber || ''}`
                : existingAppNumber
                ? `แก้ไขและดำเนินการยื่นต่อ: ${existingAppNumber}`
                : 'ยื่นใบสมัครตัวแทน / โบรกเกอร์ใหม่ (Application Intake Wizard)'}
            </h2>
            <p className="text-xs text-[#6C757D] mt-0.5">
              สาขา: <span className="font-semibold text-[#012169]">{currentUser.branchName}</span> | ตรวจสอบ Modulo 11 บัตร ปชช. และรูปแบบลิงก์เอกสารแบบ Real-time
            </p>
          </div>
        </div>

        {existingAppNumber && (
          <div className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-[#FFF3CD] text-[#856404] border border-[#FFEEBA] flex items-center space-x-1.5">
            <span className="w-2 h-2 rounded-full bg-[#856404]"></span>
            <span>{isHoEdit ? 'สนญ. กำลังแก้ไข (ไม่เปลี่ยนสถานะ)' : 'กำลังแก้ไขแบบร่าง'}</span>
          </div>
        )}
      </div>

      {/* 1.2 นิติกรรม Reject ส่งกลับสาขาแก้ไข (Parallel Rework — คงรหัสเดิม) */}
      {legalReworkInfo?.stage === 'ReturnedToBranch' && (
        <div
          data-testid="intake-legal-rework-banner"
          className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 space-y-1.5"
        >
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center space-x-2 text-xs font-bold text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-700" />
              <span>
                นิติกรรม Reject ส่งกลับสาขาแก้ไข (รอบที่ {legalReworkInfo.reworkRoundCount || 1}) — คงรหัสขายชั่วคราวเดิม
              </span>
            </div>
            <span className="font-mono text-xs font-bold text-green-700 bg-white px-2 py-0.5 rounded border border-green-200">
              Agent: {legalReworkInfo.agentCode || '-'} | Source: {legalReworkInfo.sourceCode || '-'}
            </span>
          </div>
          {legalReworkInfo.missingDocs.length > 0 && (
            <ul className="list-disc list-inside text-xs text-amber-900">
              {legalReworkInfo.missingDocs.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
          {legalReworkInfo.remarks && (
            <p className="text-xs text-amber-800">หมายเหตุจากนิติกรรม/สนญ.: {legalReworkInfo.remarks}</p>
          )}
        </div>
      )}

      {/* 1.1 สนญ. ส่งกลับแก้ไข: แสดงรายการข้อบกพร่องให้สาขา */}
      {deficiency && (
        <div className="rounded-xl border border-[#F5C6CB] bg-[#F8D7DA] px-4 py-3 space-y-1.5">
          <div className="flex items-center space-x-2 text-xs font-bold text-[#721C24]">
            <AlertTriangle className="w-4 h-4" />
            <span>สำนักงานใหญ่ส่งกลับให้แก้ไข (Reject Checklist)</span>
          </div>
          {deficiency.reasons.length > 0 && (
            <ul className="text-[11px] text-[#721C24] list-disc list-inside leading-relaxed">
              {deficiency.reasons.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          )}
          {deficiency.note && (
            <p className="text-[11px] text-[#721C24]">
              <span className="font-semibold">รายละเอียด:</span> {deficiency.note}
            </p>
          )}
        </div>
      )}

      {/* 2. Symmetrical 4-Step Stepper */}
      <WizardStepper currentStep={currentStep} onStepClick={(s) => setCurrentStep(s)} />

      {/* 3. Step Content */}
      <div className="pt-1">
        {currentStep === 1 && (
          <Step1ApplicantProfile
            agentType={agentType}
            setAgentType={setAgentType}
            profile={profile}
            setProfile={setProfile}
            opening={opening}
            setOpening={setOpening}
            onNext={() => setCurrentStep(2)}
          />
        )}

        {currentStep === 2 && (
          <Step2GuarantorCollateral
            guarantors={guarantors}
            setGuarantors={setGuarantors}
            collateral={collateral}
            setCollateral={setCollateral}
            onBack={() => setCurrentStep(1)}
            onNext={() => setCurrentStep(3)}
          />
        )}

        {currentStep === 3 && (
          <Step3DocumentLinks
            documentLinks={documentLinks}
            setDocumentLinks={setDocumentLinks}
            onBack={() => setCurrentStep(2)}
            onNext={() => setCurrentStep(4)}
          />
        )}

        {currentStep === 4 && (
          <Step4ReviewSubmit
            agentType={agentType}
            profile={profile}
            opening={opening}
            guarantors={guarantors}
            collateral={collateral}
            documentLinks={documentLinks}
            requestedCreditLimit={requestedCreditLimit}
            paymentTermMotor={paymentTermMotor}
            paymentTermNonMotor={paymentTermNonMotor}
            branchName={currentUser.branchName}
            responsibleReviewer={responsibleReviewer}
            setResponsibleReviewer={setResponsibleReviewer}
            hoEditMode={isHoEdit}
            onBack={() => setCurrentStep(3)}
            onSaveDraft={handleSaveDraft}
            onSubmit={isHoEdit ? handleHoSave : handleSubmit}
            isSubmitting={isSubmitting}
            isSavingDraft={isSavingDraft}
          />
        )}
      </div>
    </div>
  );
}

export default function NewApplicationIntakePage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-gray-500">กำลังโหลดข้อมูลใบสมัคร...</div>}>
      <IntakeWizardContent />
    </Suspense>
  );
}
