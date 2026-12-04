'use client';

import React from 'react';
import { Truck, Mail, Wallet, CheckCircle2, XCircle } from 'lucide-react';
import { DocumentTrackingDto, NotificationLogDto, SourceRegistrationDto } from '../../types/domain';
import {
  LEGAL_DEADLINE_30_DAYS,
  LEGAL_DEADLINE_90_DAYS,
  SOURCE_CREDIT_FIELDS,
  addDaysIso,
  fmtDateTh,
  fmtTerm,
} from '../../services/displayLabels';

// ---------------------------------------------------------------- เส้นทางเอกสารต้นฉบับ

const STEPS: { key: keyof DocumentTrackingDto; label: string; short: string }[] = [
  { key: 'premiumReceivedAt', label: 'ฝ่ายบริหารจัดการเบี้ยได้รับเอกสาร', short: 'เบี้ยรับ' },
  { key: 'premiumSentToLegalAt', label: 'ฝ่ายบริหารจัดการเบี้ยส่งเอกสารให้นิติกรรม', short: 'เบี้ยส่งนิติฯ' },
  { key: 'legalReceivedAt', label: 'นิติกรรมได้รับเอกสารต้นฉบับ', short: 'นิติฯ รับ' },
  { key: 'legalDecisionAt', label: 'นิติกรรมตรวจผ่าน / Reject', short: 'นิติฯ ตรวจ' },
];

const decisionText = (t?: DocumentTrackingDto) =>
  t?.legalDecision === 'Passed' ? 'ผ่าน' : t?.legalDecision === 'Rejected' ? 'Reject' : '';

/** แสดงในตาราง: 4 วันที่แบบย่อ ให้ทุกขั้นตอนเห็นเหมือนกัน */
export const DocumentTrackingCell: React.FC<{ tracking?: DocumentTrackingDto }> = ({ tracking }) => (
  <div className="grid grid-cols-[auto_auto] gap-x-2 gap-y-0.5 text-[10px] leading-tight whitespace-nowrap">
    {STEPS.map((s) => {
      const v = tracking?.[s.key] as string | undefined;
      const isDecision = s.key === 'legalDecisionAt';
      return (
        <React.Fragment key={s.key}>
          <span className="text-[#6C757D]">{s.short}</span>
          <span
            className={`font-mono ${
              !v
                ? 'text-gray-300'
                : isDecision && tracking?.legalDecision === 'Rejected'
                ? 'text-red-700 font-semibold'
                : isDecision
                ? 'text-green-700 font-semibold'
                : 'text-[#212529]'
            }`}
          >
            {v ? fmtDateTh(v) : '-'}
            {isDecision && v ? ` ${decisionText(tracking)}` : ''}
          </span>
        </React.Fragment>
      );
    })}
  </div>
);

/** แสดงในหน้าต่างรายละเอียด */
type CardStep = { key: string; label: string; value?: string; isDecision?: boolean };

export const DocumentTrackingCard: React.FC<{
  tracking?: DocumentTrackingDto;
  legalRejectReason?: string;
  /** วันที่ฝ่ายบริหารจัดการเบี้ยอนุมัติรายการสร้าง Agent / Source (ISO) */
  premiumApprovedAt?: string;
}> = ({ tracking, legalRejectReason, premiumApprovedAt }) => {
  const received = tracking?.legalReceivedAt;
  const cardSteps: CardStep[] = [
    { key: 'buSentToPmAt', label: 'วันที่ BU ส่งงานให้ PM', value: tracking?.buSentToPmAt },
    {
      key: 'pmApprovedAt',
      label: 'วันที่ PM อนุมัติ Add Code (Agent & Source)',
      value: premiumApprovedAt,
    },
    { key: 'premiumReceivedAt', label: 'ฝ่ายบริหารจัดการเบี้ยได้รับเอกสาร', value: tracking?.premiumReceivedAt },
    {
      key: 'premiumSentToLegalAt',
      label: 'ฝ่ายบริหารจัดการเบี้ยส่งเอกสารให้นิติกรรม',
      value: tracking?.premiumSentToLegalAt,
    },
    { key: 'legalReceivedAt', label: 'วันที่ LG รับงานจาก PM (ครั้งแรก)', value: tracking?.legalReceivedAt },
    {
      key: 'legalDecisionAt',
      label: tracking?.legalDecision === 'Rejected' ? 'วันที่ Reject ส่งคืนฝ่ายเบี้ย' : 'วันที่สัญญาตรวจผ่าน',
      value: tracking?.legalDecisionAt,
      isDecision: true,
    },
  ];
  return (
    <div className="deves-card p-4 space-y-3">
      <div className="flex items-center space-x-2 text-[#012169] pb-2 border-b border-[#DEE2E6]">
        <Truck className="w-4 h-4" />
        <h4 className="text-xs font-bold text-[#212529]">เส้นทางเอกสารต้นฉบับ</h4>
      </div>
      <ol className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {cardSteps.map((s, i) => {
          const v = s.value;
          const isDecision = Boolean(s.isDecision);
          return (
            <li
              key={s.key}
              className={`p-2.5 rounded-lg border text-xs ${
                v ? 'bg-white border-[#012169]/20' : 'bg-[#F8F9FA] border-[#DEE2E6]'
              }`}
            >
              <span className="text-[10px] text-[#6C757D] block">
                {i + 1}. {s.label}
              </span>
              <span className={`font-mono font-bold ${v ? 'text-[#012169]' : 'text-gray-400'}`}>
                {v ? fmtDateTh(v) : 'ยังไม่บันทึก'}
              </span>
              {isDecision && tracking?.legalDecision && (
                <span
                  className={`ml-1.5 inline-flex items-center gap-0.5 text-[10px] font-bold ${
                    tracking.legalDecision === 'Passed' ? 'text-green-700' : 'text-red-700'
                  }`}
                >
                  {tracking.legalDecision === 'Passed' ? (
                    <CheckCircle2 className="w-3 h-3" />
                  ) : (
                    <XCircle className="w-3 h-3" />
                  )}
                  {decisionText(tracking)}
                </span>
              )}
            </li>
          );
        })}
      </ol>
      {received ? (
        <p className="text-[11px] text-[#6C757D]">
          เริ่มนับ SLA จากวันรับเอกสารจริง ({fmtDateTh(received)}): ครบกำหนด 31 วัน{' '}
          <span className="font-semibold text-[#212529]">{fmtDateTh(addDaysIso(received, LEGAL_DEADLINE_30_DAYS))}</span>
          , ครบกำหนด 91 วัน{' '}
          <span className="font-semibold text-[#212529]">{fmtDateTh(addDaysIso(received, LEGAL_DEADLINE_90_DAYS))}</span>
        </p>
      ) : (
        <p className="text-[11px] text-slate-600 italic">
          ยังไม่เริ่มนับ SLA (รอฝ่ายนิติกรรมบันทึกวันรับเอกสารฉบับจริง)
        </p>
      )}
      {tracking?.legalCorrectionDates && tracking.legalCorrectionDates.length > 0 && (
        <p className="text-[11px] text-[#6C757D]">
          {tracking.legalCorrectionDates.map((d, i) => (
            <span key={d + i} className="mr-3">
              วันที่ส่งแก้ไขครั้งที่ ({i + 1}) <span className="font-semibold text-[#212529]">{fmtDateTh(d)}</span>
            </span>
          ))}
        </p>
      )}
      {tracking?.legalDecision === 'Rejected' && legalRejectReason && (
        <p className="text-[11px] text-red-700 font-medium">
          แจ้งเตือนคู่ขนาน (เบี้ย + สนญ.) — เหตุผลที่นิติกรรม Reject: {legalRejectReason}
        </p>
      )}
    </div>
  );
};

// ---------------------------------------------------------------- วงเงินและ Credit Term (ตาม field ใน Source)

export const SourceCreditView: React.FC<{ source?: SourceRegistrationDto; title?: string }> = ({
  source,
  title = 'วงเงินเครดิตและ Credit Term (ตามข้อมูล Source)',
}) => (
  <div className="deves-card p-4 space-y-3">
    <div className="flex items-center space-x-2 text-[#012169] pb-2 border-b border-[#DEE2E6]">
      <Wallet className="w-4 h-4" />
      <h4 className="text-xs font-bold text-[#212529]">{title}</h4>
    </div>
    {source ? (
      <div className="text-xs space-y-1.5 text-[#212529]">
        <div className="flex justify-between">
          <span className="text-[#6C757D]">วงเงินเครดิต</span>
          <span className="font-mono font-bold text-[#012169]">
            {source.creditLimit !== undefined ? `฿${source.creditLimit.toLocaleString('th-TH')}` : '-'}
          </span>
        </div>
        {SOURCE_CREDIT_FIELDS.map((f) => (
          <div key={f.key} className="flex justify-between gap-3">
            <span className="text-[#6C757D]">{f.label}</span>
            <span className="font-semibold text-right">{fmtTerm(source[f.key] as string | undefined)}</span>
          </div>
        ))}
      </div>
    ) : (
      <p className="text-xs text-[#6C757D] italic">ไม่มีข้อมูล Source</p>
    )}
  </div>
);

/** แสดงในตาราง: Credit Term แบบย่อ */
export const SourceCreditCell: React.FC<{ terms?: Partial<SourceRegistrationDto> }> = ({ terms }) => {
  if (!terms) return <span className="text-[11px] text-[#6C757D]">-</span>;
  return (
    <div className="text-[10px] leading-tight space-y-0.5">
      {SOURCE_CREDIT_FIELDS.map((f) => (
        <div key={f.key} className="flex gap-1.5 whitespace-nowrap">
          <span className="text-[#6C757D]">{f.label.replace('Credit Term ', '') || f.label}</span>
          <span className="font-semibold text-[#212529]">{fmtTerm(terms[f.key] as string | undefined)}</span>
        </div>
      ))}
    </div>
  );
};

// ---------------------------------------------------------------- อีเมลแจ้งเตือน

export const NotificationLogView: React.FC<{ log?: NotificationLogDto[] }> = ({ log }) => (
  <div className="deves-card p-4 space-y-3">
    <div className="flex items-center justify-between pb-2 border-b border-[#DEE2E6]">
      <div className="flex items-center space-x-2 text-[#012169]">
        <Mail className="w-4 h-4" />
        <h4 className="text-xs font-bold text-[#212529]">ประวัติอีเมลแจ้งเตือน (ผู้รับผิดชอบ / นิติกรรม / ฝ่ายเบี้ย)</h4>
      </div>
      <span className="text-[10px] text-[#856404] bg-[#FFF3CD] border border-[#FFEEBA] px-1.5 py-0.5 rounded">
        จำลอง ไม่ได้ส่งอีเมลจริง
      </span>
    </div>
    {log && log.length > 0 ? (
      <ul className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
        {log.map((n) => (
          <li key={n.id} className="p-2 rounded-lg bg-[#F8F9FA] border border-[#DEE2E6] text-xs">
            <div className="flex justify-between gap-2">
              <span className="font-semibold text-[#212529]">{n.subject}</span>
              <span className="text-[10px] text-[#6C757D] font-mono whitespace-nowrap">
                {new Date(n.sentAt).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' })}
              </span>
            </div>
            <span className="text-[11px] text-[#6C757D]">
              ถึง {n.toName} ({n.to})
            </span>
            {n.detail && <p className="text-[11px] text-[#212529] mt-0.5">{n.detail}</p>}
          </li>
        ))}
      </ul>
    ) : (
      <p className="text-xs text-[#6C757D] italic">ยังไม่มีการแจ้งเตือน</p>
    )}
  </div>
);
