'use client';

import React from 'react';
import { Landmark, ShieldCheck } from 'lucide-react';
import { CollateralDto, GuarantorDto } from '../../types/domain';
import { PiiMaskedField } from './PiiMaskedField';
import {
  COLLATERAL_LABELS_TH,
  GUARANTOR_GROUP_LABELS,
  bankNameFromCode,
  collateralAmountLabel,
  fmtDateTh,
  needsOfficialCard,
} from '../../services/displayLabels';

const Row: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div className="flex items-start justify-between gap-3 py-1 border-b border-dashed border-[#DEE2E6] last:border-b-0">
    <span className="text-[#6C757D] flex-shrink-0">{label}</span>
    <span className="font-semibold text-[#212529] text-right break-words min-w-0">{children}</span>
  </div>
);

interface Props {
  guarantors: GuarantorDto[];
  collateral?: CollateralDto;
  title?: string;
}

/** สรุปผู้ค้ำประกัน (หลายคน) และหลักทรัพย์ แบบอ่านอย่างเดียว */
export const GuarantorCollateralView: React.FC<Props> = ({
  guarantors,
  collateral,
  title = 'สรุปข้อมูลผู้ค้ำประกันและหลักทรัพย์',
}) => {
  const total = guarantors.reduce((n, g) => n + (g.liabilityLimit || 0), 0);
  return (
    <div className="deves-card p-5 space-y-3">
      <div className="flex items-center justify-between pb-2 border-b border-[#DEE2E6]">
        <div className="flex items-center space-x-2 text-[#012169]">
          <ShieldCheck className="w-4 h-4" />
          <h5 className="text-xs font-bold text-[#212529]">{title}</h5>
        </div>
        {guarantors.length > 0 && (
          <span className="text-[11px] text-[#6C757D]">
            {guarantors.length} คน | วงเงินค้ำรวม{' '}
            <span className="font-mono font-bold text-[#012169]">฿{total.toLocaleString('th-TH')}</span>
          </span>
        )}
      </div>

      <div className="text-xs space-y-3">
        {guarantors.length === 0 ? (
          <p className="text-[#6C757D] italic">
            {collateral?.waivedByInternalMemo
              ? 'ไม่มีหลักประกัน: มีบันทึกภายในอนุโลมไม่ต้องมีผู้ค้ำประกัน'
              : 'ไม่มีผู้ค้ำประกันสัญญา'}
          </p>
        ) : (
          guarantors.map((g, i) => (
            <div key={g.id || i} className="rounded-lg border border-[#DEE2E6] p-2.5">
              <p className="text-[11px] font-bold text-[#012169] mb-1">ผู้ค้ำคนที่ {i + 1}</p>
              <Row label="ชื่อ-นามสกุลผู้ค้ำ">{[g.titleTh, g.firstNameTh, g.lastNameTh].filter(Boolean).join(' ') || '-'}</Row>
              <Row label="บัตรประชาชน">
                <PiiMaskedField value={g.nationalId} />
              </Row>
              {g.idCardExpiryDate && <Row label="วันที่บัตรประชาชนหมดอายุ">{fmtDateTh(g.idCardExpiryDate)}</Row>}
              {needsOfficialCard(g.guarantorGroup) && g.officialCardNo && (
                <Row label="บัตรข้าราชการ">{g.officialCardNo}</Row>
              )}
              {needsOfficialCard(g.guarantorGroup) && g.officialCardExpiryDate && (
                <Row label="วันที่บัตรหมดอายุ">{fmtDateTh(g.officialCardExpiryDate)}</Row>
              )}
              <Row label="ความสัมพันธ์">{g.relationship || '-'}</Row>
              <Row label="อาชีพ">{g.guarantorGroup ? GUARANTOR_GROUP_LABELS[g.guarantorGroup] : '-'}</Row>
              <Row label="วงเงินค้ำประกัน">
                <span className="font-mono">
                  {g.liabilityLimit !== undefined ? `฿${g.liabilityLimit.toLocaleString('th-TH')}` : '-'}
                </span>
              </Row>
              {g.remark && <Row label="หมายเหตุ">{g.remark}</Row>}
            </div>
          ))
        )}

        <div className="pt-1">
          <div className="flex items-center space-x-1.5 text-[#012169] font-bold mb-1">
            <Landmark className="w-3.5 h-3.5" />
            <span>หลักทรัพย์</span>
          </div>
          {collateral && collateral.type !== 'None' ? (
            <>
              <Row label="ประเภท">{COLLATERAL_LABELS_TH[collateral.type] || collateral.type}</Row>
              {collateral.documentRefNumber && <Row label="เลขที่เอกสาร">{collateral.documentRefNumber}</Row>}
              {collateral.type === 'BankGuarantee' && collateral.issuingBank && (
                <Row label="ธนาคารที่ออกหนังสือ">{bankNameFromCode(collateral.issuingBank)}</Row>
              )}
              {collateral.type === 'BankGuarantee' && collateral.issuingBranch && (
                <Row label="สาขาที่ออกหนังสือ">{collateral.issuingBranch}</Row>
              )}
              {collateral.type === 'BankGuarantee' && collateral.expiryDate && (
                <Row label="วันที่หมดอายุ">{fmtDateTh(collateral.expiryDate)}</Row>
              )}
              {(collateral.appraisedValue || 0) > 0 && (
                <Row label={collateralAmountLabel(collateral.type)}>
                  <span className="font-mono">฿{(collateral.appraisedValue || 0).toLocaleString('th-TH')}</span>
                </Row>
              )}
              {collateral.description && <Row label="รายละเอียด">{collateral.description}</Row>}
              {collateral.remark && <Row label="หมายเหตุ">{collateral.remark}</Row>}
            </>
          ) : (
            <p className="text-[#6C757D] italic">ไม่มีหลักประกัน</p>
          )}
        </div>
      </div>
    </div>
  );
};
