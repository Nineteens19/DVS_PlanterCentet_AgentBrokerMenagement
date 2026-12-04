'use client';

import React, { useState } from 'react';
import { GuarantorDto, GuarantorGroup, CollateralDto, CollateralType } from '../../types/domain';
import { validateThaiNationalId } from '../../services/fileValidation';
import {
  GUARANTOR_GROUP_DOC_HINT,
  GUARANTOR_GROUP_LABELS,
  collateralAmountLabel,
  needsOfficialCard,
} from '../../services/displayLabels';
import { BANKS } from './step1/masterData';
import {
  ShieldCheck,
  Landmark,
  CreditCard,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  UserPlus,
  Trash2,
  Info,
} from 'lucide-react';

interface Step2GuarantorCollateralProps {
  guarantors: GuarantorDto[];
  setGuarantors: React.Dispatch<React.SetStateAction<GuarantorDto[]>>;
  collateral?: CollateralDto;
  setCollateral: React.Dispatch<React.SetStateAction<CollateralDto | undefined>>;
  onBack: () => void;
  onNext: () => void;
}

const newGuarantor = (): GuarantorDto => ({
  id: `g-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
  titleTh: 'นาย',
  firstNameTh: '',
  lastNameTh: '',
  nationalId: '',
  relationship: 'บิดา/มารดา',
  guarantorGroup: undefined,
  liabilityLimit: undefined,
  remark: '',
});

/** รายการที่ยังไม่ครบของผู้ค้ำแต่ละคน */
export const guarantorIssues = (g: GuarantorDto): string[] => {
  const out: string[] = [];
  if (!(g.firstNameTh || '').trim()) out.push('ชื่อ');
  if (!(g.lastNameTh || '').trim()) out.push('นามสกุล');
  if (!validateThaiNationalId(g.nationalId || '').isValid) out.push('เลขประจำตัวประชาชนที่ถูกต้อง');
  if (!g.guarantorGroup) out.push('อาชีพ');
  if (!g.liabilityLimit || g.liabilityLimit <= 0) out.push('วงเงินค้ำประกัน');
  return out;
};

export const Step2GuarantorCollateral: React.FC<Step2GuarantorCollateralProps> = ({
  guarantors,
  setGuarantors,
  collateral,
  setCollateral,
  onBack,
  onNext,
}) => {
  const [hasGuarantor, setHasGuarantor] = useState(guarantors.length > 0);
  const [hasCollateral, setHasCollateral] = useState(Boolean(collateral && collateral.type !== 'None'));
  /** ไม่มีหลักประกัน: มีบันทึกภายในอนุโลมไม่ต้องมีผู้ค้ำประกัน */
  const waived = Boolean(collateral?.waivedByInternalMemo);

  const toggleWaiver = (checked: boolean) => {
    if (checked) {
      setHasGuarantor(false);
      setGuarantors([]);
      setHasCollateral(false);
      setCollateral({ type: 'None', waivedByInternalMemo: true });
    } else {
      setCollateral(undefined);
    }
  };

  const updateG = (idx: number, patch: Partial<GuarantorDto>) =>
    setGuarantors((prev) => prev.map((g, i) => (i === idx ? { ...g, ...patch } : g)));

  const handleCollateralChange = (field: keyof CollateralDto, value: unknown) => {
    setCollateral((prev) => ({ type: 'None', ...prev, [field]: value }));
  };

  const totalLiability = guarantors.reduce((n, g) => n + (g.liabilityLimit || 0), 0);
  const allGuarantorsValid = !hasGuarantor || (guarantors.length > 0 && guarantors.every((g) => guarantorIssues(g).length === 0));
  const collateralKind: CollateralType =
    collateral?.type === 'LandTitleDeed' || collateral?.type === 'GovernmentBond'
      ? 'Other'
      : collateral?.type || 'BankGuarantee';
  const collateralValid =
    !hasCollateral ||
    (collateralKind === 'Other' ? Boolean((collateral?.description || '').trim()) : (collateral?.appraisedValue || 0) > 0);
  const isFormValid = allGuarantorsValid && collateralValid;

  return (
    <div className="space-y-5">
      {/* 1.1 ไม่มีหลักประกัน (อนุโลมตามบันทึกภายใน) */}
      <div className="deves-card p-4 space-y-1.5">
        <label className="flex items-center space-x-2 cursor-pointer text-xs font-semibold text-[#212529]">
          <input
            type="checkbox"
            checked={waived}
            onChange={(e) => toggleWaiver(e.target.checked)}
            className="rounded border-[#DEE2E6] text-[#012169] focus:ring-[#012169] h-4 w-4"
          />
          <span>ไม่มีหลักประกัน: มีบันทึกภายในอนุโลมไม่ต้องมีผู้ค้ำประกัน</span>
        </label>
        {waived && (
          <p className="text-[11px] text-[#6C757D]">
            ไม่ต้องกรอกผู้ค้ำประกันและหลักทรัพย์ กรุณาแนบลิงก์บันทึกภายในที่ขั้นตอนที่ 3
          </p>
        )}
      </div>

      {/* 2. ผู้ค้ำประกัน (หลายคน) */}
      <div className="deves-card p-5 space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-[#DEE2E6]">
          <div className="flex items-center space-x-2 text-[#012169]">
            <ShieldCheck className="w-4 h-4" />
            <h4 className="text-xs font-bold text-[#212529]">ข้อมูลผู้ค้ำประกัน (Guarantor)</h4>
          </div>
          <label className="flex items-center space-x-2 cursor-pointer text-xs font-semibold text-[#212529]">
            <input
              type="checkbox"
              checked={hasGuarantor}
              disabled={waived}
              onChange={(e) => {
                setHasGuarantor(e.target.checked);
                setGuarantors(e.target.checked ? [newGuarantor()] : []);
              }}
              className="rounded border-[#DEE2E6] text-[#012169] focus:ring-[#012169] h-4 w-4"
            />
            <span>มีผู้ค้ำประกันสัญญา</span>
          </label>
        </div>

        {hasGuarantor && (
          <div className="space-y-4">
            <div className="rounded-lg border border-[#BEE5EB] bg-[#D1ECF1] px-3 py-2 flex items-start space-x-2">
              <Info className="w-3.5 h-3.5 text-[#0C5460] flex-shrink-0 mt-0.5" />
              <p className="text-[11px] text-[#0C5460] leading-snug">
                ผู้ค้ำไม่ได้เป็นลูกหนี้โดยตรง ต้องระบุวงเงินที่ผู้ค้ำแต่ละรายรับผิด เพิ่มผู้ค้ำได้มากกว่าหนึ่งคน
              </p>
            </div>

            {guarantors.map((g, idx) => {
              const idCheck = g.nationalId ? validateThaiNationalId(g.nationalId) : null;
              const issues = guarantorIssues(g);
              return (
                <div key={g.id || idx} className="rounded-xl border border-[#DEE2E6] p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#012169]">ผู้ค้ำคนที่ {idx + 1}</span>
                    {guarantors.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setGuarantors((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-[11px] font-semibold text-red-700 inline-flex items-center gap-1 hover:underline"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>ลบผู้ค้ำคนนี้</span>
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#212529] mb-1">คำนำหน้าชื่อ</label>
                      <select
                        value={g.titleTh || 'นาย'}
                        onChange={(e) => updateG(idx, { titleTh: e.target.value })}
                        className="deves-input"
                      >
                        <option value="นาย">นาย</option>
                        <option value="นาง">นาง</option>
                        <option value="นางสาว">นางสาว</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#212529] mb-1">
                        ชื่อผู้ค้ำประกัน <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={g.firstNameTh || ''}
                        onChange={(e) => updateG(idx, { firstNameTh: e.target.value })}
                        placeholder="เช่น สมพร"
                        className="deves-input"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#212529] mb-1">
                        นามสกุล <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={g.lastNameTh || ''}
                        onChange={(e) => updateG(idx, { lastNameTh: e.target.value })}
                        placeholder="เช่น ยิ่งเจริญ"
                        className="deves-input"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#212529] mb-1">ความสัมพันธ์</label>
                      <select
                        value={g.relationship || 'บิดา/มารดา'}
                        onChange={(e) => updateG(idx, { relationship: e.target.value })}
                        className="deves-input"
                      >
                        <option value="บิดา/มารดา">บิดา/มารดา</option>
                        <option value="คู่สมรส">คู่สมรส</option>
                        <option value="พี่น้อง">พี่น้อง</option>
                        <option value="กรรมการบริษัท">กรรมการบริษัท</option>
                        <option value="อื่นๆ">อื่นๆ</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#212529] mb-1">
                        บัตรประชาชน (13 หลัก) <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        maxLength={13}
                        value={g.nationalId || ''}
                        onChange={(e) => updateG(idx, { nationalId: e.target.value.replace(/\D/g, '') })}
                        placeholder="1100400056789"
                        className="deves-input font-mono"
                      />
                      {idCheck && !idCheck.isValid && <p className="text-[11px] text-red-600 mt-1">{idCheck.message}</p>}
                      {idCheck?.isValid && (
                        <p className="text-[11px] text-green-700 mt-1 flex items-center">
                          <CheckCircle2 className="w-3.5 h-3.5 mr-1 inline" />
                          Modulo 11 ถูกต้อง
                        </p>
                      )}
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#212529] mb-1">
                        อาชีพ <span className="text-red-500">*</span>
                      </label>
                      <select
                        value={g.guarantorGroup || ''}
                        onChange={(e) => updateG(idx, { guarantorGroup: (e.target.value || undefined) as GuarantorGroup | undefined })}
                        className="deves-input"
                      >
                        <option value="">-- เลือก --</option>
                        {(Object.keys(GUARANTOR_GROUP_LABELS) as GuarantorGroup[]).map((k) => (
                          <option key={k} value={k}>
                            {GUARANTOR_GROUP_LABELS[k]}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#212529] mb-1">
                        วงเงินค้ำประกัน (บาท) <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="10000"
                        value={g.liabilityLimit ?? ''}
                        onChange={(e) => updateG(idx, { liabilityLimit: e.target.value === '' ? undefined : parseFloat(e.target.value) || 0 })}
                        placeholder="เช่น 300000"
                        className="deves-input font-mono font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#212529] mb-1">เบอร์โทรศัพท์</label>
                      <input
                        type="tel"
                        value={g.contactPhone || ''}
                        onChange={(e) => updateG(idx, { contactPhone: e.target.value })}
                        placeholder="0899999999"
                        className="deves-input font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#212529] mb-1">
                        วันที่บัตรประชาชนหมดอายุ
                      </label>
                      <input
                        type="date"
                        value={g.idCardExpiryDate || ''}
                        onChange={(e) => updateG(idx, { idCardExpiryDate: e.target.value || undefined })}
                        className="deves-input"
                      />
                    </div>
                    {needsOfficialCard(g.guarantorGroup) && (
                      <>
                        <div>
                          <label className="block text-xs font-semibold text-[#212529] mb-1">บัตรข้าราชการ</label>
                          <input
                            type="text"
                            value={g.officialCardNo || ''}
                            onChange={(e) => updateG(idx, { officialCardNo: e.target.value })}
                            placeholder="เลขที่บัตร เช่น 1986/2565"
                            className="deves-input font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[#212529] mb-1">
                            วันที่บัตรข้าราชการหมดอายุ
                          </label>
                          <input
                            type="date"
                            value={g.officialCardExpiryDate || ''}
                            onChange={(e) => updateG(idx, { officialCardExpiryDate: e.target.value || undefined })}
                            className="deves-input"
                          />
                        </div>
                      </>
                    )}
                  </div>

                  {g.guarantorGroup && (
                    <p className="text-[11px] text-[#6C757D]">
                      เอกสารประกอบสำหรับกลุ่ม{GUARANTOR_GROUP_LABELS[g.guarantorGroup]}:{' '}
                      {GUARANTOR_GROUP_DOC_HINT[g.guarantorGroup]} (แนบลิงก์ได้ในขั้นตอนที่ 3)
                    </p>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-[#212529] mb-1">หมายเหตุ</label>
                    <textarea
                      rows={2}
                      value={g.remark || ''}
                      onChange={(e) => updateG(idx, { remark: e.target.value })}
                      placeholder="เช่น อายุงาน รายได้ต่อเดือน หรือข้อมูลอื่นที่ สนญ. ควรทราบ"
                      className="deves-input"
                    />
                  </div>

                  {issues.length > 0 && (
                    <p className="text-[11px] text-[#856404]">ยังขาด: {issues.join(', ')}</p>
                  )}
                </div>
              );
            })}

            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setGuarantors((prev) => [...prev, newGuarantor()])}
                className="btn-outline !h-8 text-xs inline-flex items-center gap-1.5"
              >
                <UserPlus className="w-4 h-4" />
                <span>เพิ่มผู้ค้ำประกัน</span>
              </button>
              <span className="text-xs text-[#6C757D]">
                วงเงินค้ำรวม {guarantors.length} คน:{' '}
                <span className="font-mono font-bold text-[#012169]">฿{totalLiability.toLocaleString('th-TH')}</span>
              </span>
            </div>
          </div>
        )}
      </div>

      {/* 3. หลักทรัพย์ */}
      <div className="deves-card p-5 space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-[#DEE2E6]">
          <div className="flex items-center space-x-2 text-[#012169]">
            <Landmark className="w-4 h-4" />
            <h4 className="text-xs font-bold text-[#212529]">ข้อมูลหลักทรัพย์ค้ำประกัน (Collateral)</h4>
          </div>
          <label className="flex items-center space-x-2 cursor-pointer text-xs font-semibold text-[#212529]">
            <input
              type="checkbox"
              checked={hasCollateral}
              disabled={waived}
              onChange={(e) => {
                setHasCollateral(e.target.checked);
                if (!e.target.checked) setCollateral(undefined);
                else setCollateral({ type: 'BankGuarantee', documentRefNumber: '', appraisedValue: 500000, remark: '' });
              }}
              className="rounded border-[#DEE2E6] text-[#012169] focus:ring-[#012169] h-4 w-4"
            />
            <span>มีหลักทรัพย์ค้ำประกัน</span>
          </label>
        </div>

        {hasCollateral && (
          <div className="space-y-4 pt-1">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#212529] mb-1">ประเภทหลักทรัพย์</label>
                <select
                  value={collateralKind}
                  onChange={(e) => {
                    const next = e.target.value as CollateralType;
                    // เปลี่ยนประเภท: เก็บเฉพาะข้อมูลที่ประเภทนั้นใช้
                    setCollateral((prev) => ({
                      type: next,
                      appraisedValue: next === 'Other' ? undefined : prev?.appraisedValue,
                      documentRefNumber: next === 'BankGuarantee' ? prev?.documentRefNumber : undefined,
                      issuingBank: next === 'BankGuarantee' ? prev?.issuingBank : undefined,
                      issuingBranch: next === 'BankGuarantee' ? prev?.issuingBranch : undefined,
                      expiryDate: next === 'BankGuarantee' ? prev?.expiryDate : undefined,
                      description: next === 'Other' ? prev?.description : undefined,
                      remark: next === 'BankGuarantee' ? prev?.remark : undefined,
                    }));
                  }}
                  className="deves-input"
                >
                  <option value="BankGuarantee">หนังสือค้ำประกันธนาคาร</option>
                  <option value="CashDeposit">เงินสด</option>
                  <option value="Other">หลักประกันอื่นๆ (เช่น โฉนดที่ดิน พันธบัตรรัฐบาล)</option>
                </select>
              </div>
              {collateralKind === 'BankGuarantee' && (
                <div>
                  <label className="block text-xs font-semibold text-[#212529] mb-1">เลขที่เอกสารอ้างอิง</label>
                  <input
                    type="text"
                    value={collateral?.documentRefNumber || ''}
                    onChange={(e) => handleCollateralChange('documentRefNumber', e.target.value)}
                    placeholder="เช่น BG-2026-99881"
                    className="deves-input font-mono"
                  />
                </div>
              )}
              {collateralKind !== 'Other' && (
                <div>
                  <label className="block text-xs font-semibold text-[#212529] mb-1">
                    {collateralAmountLabel(collateral?.type)} (บาท)
                  </label>
                  <input
                    type="number"
                    step="1000"
                    min="0"
                    value={collateral?.appraisedValue || ''}
                    onChange={(e) => handleCollateralChange('appraisedValue', parseFloat(e.target.value) || 0)}
                    placeholder="เช่น 500000"
                    className="deves-input font-mono font-semibold"
                  />
                </div>
              )}
            </div>

            {collateralKind === 'BankGuarantee' && (
              <>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#212529] mb-1">
                      ธนาคารที่ออกหนังสือค้ำประกัน
                    </label>
                    <select
                      value={collateral?.issuingBank || ''}
                      onChange={(e) => handleCollateralChange('issuingBank', e.target.value || undefined)}
                      className="deves-input"
                    >
                      <option value="">-- เลือก --</option>
                      {BANKS.map((b) => (
                        <option key={b.value} value={b.value}>
                          {b.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#212529] mb-1">สาขาที่ออกหนังสือ</label>
                    <input
                      type="text"
                      value={collateral?.issuingBranch || ''}
                      onChange={(e) => handleCollateralChange('issuingBranch', e.target.value)}
                      placeholder="เช่น สาขาสีลม"
                      className="deves-input"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#212529] mb-1">วันที่หมดอายุ</label>
                    <input
                      type="date"
                      value={collateral?.expiryDate || ''}
                      onChange={(e) => handleCollateralChange('expiryDate', e.target.value || undefined)}
                      className="deves-input"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#212529] mb-1">หมายเหตุ</label>
                  <textarea
                    rows={2}
                    value={collateral?.remark || ''}
                    onChange={(e) => handleCollateralChange('remark', e.target.value)}
                    placeholder="เช่น ข้อมูลเพิ่มเติมของหนังสือค้ำประกัน"
                    className="deves-input"
                  />
                </div>
              </>
            )}

            {collateralKind === 'Other' && (
              <div>
                <label className="block text-xs font-semibold text-[#212529] mb-1">
                  รายละเอียด <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={collateral?.description || ''}
                  onChange={(e) => handleCollateralChange('description', e.target.value)}
                  placeholder="เช่น โฉนดที่ดินเลขที่ 45892 หรือ พันธบัตรรัฐบาล"
                  className="deves-input"
                />
              </div>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between pt-2">
        <button type="button" onClick={onBack} className="btn-outline flex items-center space-x-1.5 text-xs">
          <ArrowLeft className="w-4 h-4" />
          <span>ย้อนกลับ</span>
        </button>
        <button
          type="button"
          onClick={onNext}
          disabled={!isFormValid}
          className="btn-primary flex items-center space-x-2 text-xs disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <span>ถัดไป: เอกสารแนบ</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
