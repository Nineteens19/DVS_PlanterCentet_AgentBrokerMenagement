'use client';

import React, { useState } from 'react';
import { Users, IdCard, Network, ChevronDown, ChevronRight, Info } from 'lucide-react';
import { IntakeOpeningDto } from '../../types/domain';
import { PiiMaskedField } from './PiiMaskedField';
import * as MD from '../wizard/step1/masterData';

/**
 * สรุปข้อมูลเปิดรายการ Client / Agent / Source แบบอ่านอย่างเดียว
 * ใช้ในขั้นตอนที่ 4 (ตรวจสอบ & ยื่น), หน้า สนญ. ตรวจรับ, หน้าผู้บริหารอนุมัติ
 * และหน้าต่างรายละเอียดใบสมัคร
 */

type Row = {
  label: string;
  value?: string;
  pii?: string;
  piiType?: 'nationalId' | 'bankAccount';
  mono?: boolean;
};

const labelOf = (options: MD.Option[], value?: string): string | undefined => {
  if (!value) return undefined;
  return options.find((o) => o.value === value)?.label || value;
};

const fmtDate = (d?: string) => (d ? new Date(d).toLocaleDateString('th-TH') : undefined);

const fmtMoney = (n?: number) =>
  n === undefined || n === null ? undefined : `฿${n.toLocaleString('th-TH')}`;

const hasValue = (r: Row) =>
  r.pii !== undefined
    ? r.pii.trim() !== ''
    : r.value !== undefined && r.value !== null && String(r.value).trim() !== '';

const RowsGrid: React.FC<{ rows: Row[] }> = ({ rows }) => {
  const visible = rows.filter(hasValue);
  if (visible.length === 0) {
    return <p className="text-[11px] text-[#6C757D] italic">ไม่มีข้อมูล</p>;
  }
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
      {visible.map((r) => (
        <div key={r.label} className="flex items-start space-x-1.5 min-w-0">
          <span className="text-[#6C757D] flex-shrink-0">{r.label}:</span>
          {r.pii !== undefined ? (
            <PiiMaskedField value={r.pii} type={r.piiType} />
          ) : (
            <span className={`font-semibold text-[#212529] break-words min-w-0 ${r.mono ? 'font-mono' : ''}`}>{r.value}</span>
          )}
        </div>
      ))}
    </div>
  );
};

const ModeBadge: React.FC<{ text: string; tone: 'navy' | 'green' | 'gray' }> = ({ text, tone }) => {
  const cls =
    tone === 'navy'
      ? 'bg-[#012169]/10 text-[#012169] border-[#012169]/20'
      : tone === 'green'
      ? 'bg-[#D4EDDA] text-[#155724] border-[#C3E6CB]'
      : 'bg-[#E2E3E5] text-[#383D41] border-[#D6D8DB]';
  return (
    <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${cls}`}>{text}</span>
  );
};

const Block: React.FC<{
  order: number;
  title: string;
  icon: React.ReactNode;
  badge: React.ReactNode;
  mainRows: Row[];
  moreRows?: Row[];
}> = ({ order, title, icon, badge, mainRows, moreRows = [] }) => {
  const [expanded, setExpanded] = useState(false);
  const moreCount = moreRows.filter(hasValue).length;

  return (
    <div className="rounded-lg border border-[#DEE2E6] p-3.5 space-y-2.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2 text-[#012169]">
          {icon}
          <span className="text-xs font-bold text-[#212529]">
            {order}. {title}
          </span>
        </div>
        {badge}
      </div>

      <RowsGrid rows={mainRows} />

      {moreCount > 0 && (
        <div>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="flex items-center space-x-1 text-[11px] font-semibold text-[#012169] hover:underline"
          >
            {expanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
            <span>{expanded ? 'ซ่อนรายละเอียด' : `ดูรายละเอียดเพิ่มเติม (${moreCount} รายการ)`}</span>
          </button>
          {expanded && (
            <div className="mt-2 pt-2 border-t border-dashed border-[#DEE2E6]">
              <RowsGrid rows={moreRows} />
            </div>
          )}
        </div>
      )}
    </div>
  );
};

interface OpeningSummaryProps {
  opening?: IntakeOpeningDto;
  /** รหัส Source ที่ระบบสร้างแล้ว (มีหลังเปิดรหัสในระบบหลัก) */
  sourceCode?: string;
  /** แสดงหัวการ์ดหรือไม่ (ปิดได้เมื่อวางในการ์ดที่มีหัวอยู่แล้ว) */
  showHeader?: boolean;
  className?: string;
}

export const OpeningSummary: React.FC<OpeningSummaryProps> = ({
  opening,
  sourceCode,
  showHeader = true,
  className = '',
}) => {
  const header = showHeader && (
    <div className="flex items-center space-x-2 text-[#012169] pb-2 border-b border-[#DEE2E6]">
      <Network className="w-4 h-4" />
      <h5 className="text-xs font-bold text-[#212529]">
        ข้อมูลเปิดรายการ Client / Agent / Source
      </h5>
    </div>
  );

  if (!opening) {
    return (
      <div className={`deves-card p-5 space-y-3 ${className}`}>
        {header}
        <div className="flex items-start space-x-2 text-[11px] text-[#6C757D]">
          <Info className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
          <span>ใบสมัครนี้ยังไม่มีข้อมูล Client / Agent / Source (บันทึกก่อนเพิ่มฟีเจอร์นี้)</span>
        </div>
      </div>
    );
  }

  const { clientMode, agentMode, client: c, agent: a, source: s } = opening;
  const isCorp = c.clientType === 'Corporate';

  // ---------------------------------------------------------------- Client
  const clientBadge =
    clientMode === 'existing' ? (
      <ModeBadge text="ใช้เลข Client เดิม" tone="navy" />
    ) : clientMode === 'create' ? (
      <ModeBadge text={`สร้างใหม่ (${isCorp ? 'Corporate' : 'Personal'})`} tone="green" />
    ) : (
      <ModeBadge text="ข้าม" tone="gray" />
    );

  const clientAddress = [
    c.addressNo && `เลขที่ ${c.addressNo}`,
    c.building,
    c.moo && `หมู่ ${c.moo}`,
    c.soi,
    c.road,
    c.subDistrict,
    c.district,
    c.province,
    c.postalCode,
  ]
    .filter(Boolean)
    .join(' ');

  let clientMain: Row[];
  let clientMore: Row[] = [];

  if (clientMode === 'skip') {
    clientMain = [{ label: 'หมายเหตุ', value: 'ไม่ระบุ Client ไปกรอกเลข Agent โดยตรง' }];
  } else if (clientMode === 'existing') {
    clientMain = [
      { label: 'เลข Client', value: c.clientNo, mono: true },
      { label: 'ชื่อ', value: c.resolvedDisplayName },
      { label: 'ประเภท', value: c.clientType },
    ];
  } else if (isCorp) {
    clientMain = [
      { label: 'เลข Client (สร้างแล้ว)', value: c.clientNo, mono: true },
      { label: 'ชื่อนิติบุคคล', value: [c.titleTh, c.companyNameTh].filter(Boolean).join(' ') },
      { label: 'เลขทะเบียนนิติบุคคล', pii: c.corporateRegistrationNo || '' },
      { label: 'เบอร์โทร 1', value: c.phone1 },
      { label: 'ที่อยู่', value: clientAddress },
    ];
    clientMore = [
      { label: 'สาขา', value: labelOf(MD.BRANCHES, c.branchCode) },
      { label: 'Client Status', value: labelOf(MD.CLIENT_STATUSES, c.clientStatus) },
      { label: 'วันที่เริ่มต้น', value: fmtDate(c.effectiveDate) },
      { label: 'ประเทศ', value: labelOf(MD.COUNTRIES, c.country) },
      { label: 'ภาษา', value: labelOf(MD.LANGUAGES, c.language) },
      { label: 'Staff Number', value: c.staffNumber },
      { label: 'VIP', value: c.isVip ? 'ใช่' : undefined },
      { label: 'เบอร์โทร 2', value: c.phone2 },
    ];
  } else {
    clientMain = [
      { label: 'เลข Client (สร้างแล้ว)', value: c.clientNo, mono: true },
      {
        label: 'ชื่อ-นามสกุล',
        value: [c.titleTh, c.firstNameTh, c.lastNameTh].filter(Boolean).join(' '),
      },
      { label: 'เลขบัตรประชาชน', pii: c.nationalId || '' },
      { label: 'เบอร์โทร 1', value: c.phone1 },
      { label: 'ที่อยู่', value: clientAddress },
    ];
    clientMore = [
      { label: 'สาขา', value: labelOf(MD.BRANCHES, c.branchCode) },
      { label: 'Client Status', value: labelOf(MD.CLIENT_STATUSES, c.clientStatus) },
      { label: 'วันที่เริ่มต้น', value: fmtDate(c.effectiveDate) },
      { label: 'วันเกิด', value: fmtDate(c.birthDate) },
      { label: 'เพศ', value: c.gender },
      { label: 'สถานะสมรส', value: c.maritalStatus },
      { label: 'สัญชาติ', value: c.nationality },
      { label: 'ประเทศ', value: labelOf(MD.COUNTRIES, c.country) },
      { label: 'ภาษา', value: labelOf(MD.LANGUAGES, c.language) },
      { label: 'Name Format', value: labelOf(MD.NAME_FORMATS, c.nameFormat) },
      { label: 'Company Doctor', value: c.companyDoctor },
      { label: 'VIP', value: c.isVip ? 'ใช่' : undefined },
      { label: 'เบอร์โทร 2', value: c.phone2 },
    ];
  }

  // ---------------------------------------------------------------- Agent
  const agentBadge =
    agentMode === 'existing' ? (
      <ModeBadge text="ใช้เลข Agent เดิม" tone="navy" />
    ) : (
      <ModeBadge text="สร้างใหม่" tone="green" />
    );

  const agentMain: Row[] =
    agentMode === 'existing'
      ? [
          { label: 'เลข Agent', value: a.agentNo, mono: true },
          { label: 'ชื่อ', value: a.resolvedDisplayName },
          { label: 'Account Type', value: labelOf(MD.AGENT_ACCOUNT_TYPES, a.accountType) },
        ]
      : [
          { label: 'Agent No (สร้างแล้ว)', value: a.agentNo, mono: true },
          {
            label: 'ชื่อ',
            value: [a.titleTh, a.firstNameTh, a.lastNameTh].filter(Boolean).join(' '),
          },
          { label: 'Account Type', value: labelOf(MD.AGENT_ACCOUNT_TYPES, a.accountType) },
          { label: 'Agent Type', value: a.accountType ? MD.AGENT_TYPE_BY_ACCOUNT_TYPE[a.accountType] : undefined },
          { label: 'ใบอนุญาตเลขที่', value: a.agentLicenceNo, mono: true },
          { label: 'วันที่มีผล', value: fmtDate(a.effectiveDate) },
          { label: 'สาขา', value: labelOf(MD.BRANCHES, a.branchCode) },
        ];

  const agentMore: Row[] =
    agentMode === 'existing'
      ? []
      : [
          { label: 'Agent Group', value: labelOf(MD.AGENT_GROUPS, a.agentGroup) },
          { label: 'เลขที่ผู้เสียภาษี', pii: a.taxPayerNo || '' },
          { label: 'Days Credit', value: labelOf(MD.DAYS_CREDIT, a.daysCredit) },
          { label: 'Statement Reqd', value: labelOf(MD.YES_NO, a.statementRequired) },
          { label: 'D / Channel', value: labelOf(MD.DISTRIBUTION_CHANNELS, a.distributionChannel) },
          { label: 'Renewal List', value: labelOf(MD.YES_NO, a.renewalList) },
          { label: 'Settlement Basis', value: labelOf(MD.SETTLEMENT_BASES, a.settlementBasis) },
          { label: 'Email', value: a.email },
          { label: 'Status', value: labelOf(MD.AGENT_STATUSES, a.status) },
          { label: 'Terminated', value: labelOf(MD.YES_NO, a.terminated) },
          { label: 'Reporting Level', value: labelOf(MD.REPORTING_LEVELS, a.reportingLevel) },
          { label: 'Bank', value: labelOf(MD.BANKS, a.bank) },
          { label: 'เลขที่บัญชีธนาคาร', pii: a.bankAccountNo || '', piiType: 'bankAccount' },
          { label: 'ชื่อบัญชี', value: a.bankAccountName },
          { label: 'Branch Agent', value: a.branchAgent },
          { label: 'Statement OS', value: labelOf(MD.STATEMENT_OS_OPTIONS, a.statementOs) },
          { label: 'DB. Note To Agent', value: labelOf(MD.YES_NO, a.dbNoteToAgent) },
          { label: 'Area', value: labelOf(MD.AREAS, a.area) },
          { label: 'Source Of Busn', value: labelOf(MD.SOURCE_OF_BUSINESS, a.sourceOfBusiness) },
          { label: 'Credit Limit', value: fmtMoney(a.creditLimit) },
          { label: 'รหัส Source', value: a.sourceCode },
          { label: 'รหัส Handle', value: a.handleCode },
          { label: 'วันที่ออกใบอนุญาต', value: fmtDate(a.licenceIssueDate) },
          { label: 'วันที่สิ้นสุดใบอนุญาต', value: fmtDate(a.licenceExpiryDate) },
          { label: 'รหัสฝ่าย', value: labelOf(MD.DEPARTMENT_CODES, a.departmentCode) },
        ];

  // ---------------------------------------------------------------- Source
  const titleCategoryLabel = labelOf(MD.SOURCE_TITLE_CATEGORIES, s.titleCategory);
  const sourceMain: Row[] = [
    { label: 'รหัส Source (สร้างแล้ว)', value: sourceCode, mono: true },
    {
      label: 'ชื่อ',
      value:
        s.titleCategory === 'DevesStaff'
          ? [s.firstName, s.lastName].filter(Boolean).join(' ')
          : [s.titleOrStaffCode, s.firstName, s.lastName].filter(Boolean).join(' '),
    },
    { label: 'ประเภทคำนำหน้า', value: titleCategoryLabel },
    {
      label: 'รหัสพนักงานเทเวศ',
      value: s.titleCategory === 'DevesStaff' ? s.titleOrStaffCode : undefined,
    },
    { label: 'Source Type', value: labelOf(MD.SOURCE_TYPES, s.sourceType) },
    { label: 'ช่องทางตาม คปภ.', value: labelOf(MD.OIC_CHANNELS, s.oicChannel) },
    { label: 'วงเงินเครดิต', value: fmtMoney(s.creditLimit) },
    {
      label: 'ใบอนุญาตนายหน้า',
      value: s.brokerLicence === 'HasLicence' ? 'มี' : s.brokerLicence === 'NoLicence' ? 'ไม่มี' : undefined,
    },
  ];

  const sourceMore: Row[] = [
    { label: 'Source Group', value: labelOf(MD.SOURCE_GROUPS, s.sourceGroup) },
    { label: 'Status (Source data)', value: labelOf(MD.SOURCE_DATA_STATUSES, s.sourceDataStatus) },
    { label: 'วันที่มีผล', value: fmtDate(s.effectiveDate) },
    { label: 'รหัสสาขา', value: labelOf(MD.BRANCHES, s.branchCode) },
    { label: 'Handle', value: labelOf(MD.HANDLE_CODES, s.handle) },
    { label: 'รหัสฝ่าย (SDept)', value: labelOf(MD.DEPARTMENT_CODES, s.departmentCode) },
    { label: 'ฝ่ายที่ขอเปิด Source', value: labelOf(MD.DEPARTMENT_CODES, s.requestingDepartment) },
    { label: 'ช่องทางของบริษัท', value: labelOf(MD.COMPANY_CHANNELS, s.companyChannel) },
    { label: 'หมายเหตุ', value: s.remark },
    { label: 'Status', value: s.status },
    { label: 'Credit Term', value: labelOf(MD.CREDIT_TERMS, s.creditTerm) },
    { label: 'Credit Term Motor', value: labelOf(MD.CREDIT_TERMS, s.creditTermMotor) },
    { label: 'Credit Term Fire', value: labelOf(MD.CREDIT_TERMS, s.creditTermFire) },
    { label: 'Credit Term Misc', value: labelOf(MD.CREDIT_TERMS, s.creditTermMisc) },
    { label: 'Credit Term Cargo', value: labelOf(MD.CREDIT_TERMS, s.creditTermCargo) },
    { label: 'Credit Term Marine', value: labelOf(MD.CREDIT_TERMS, s.creditTermMarine) },
    { label: 'คำนำหน้า ไทย (ใบอนุญาต)', value: s.licenceTitleTh },
    { label: 'ชื่อ - นามสกุล ไทย (ใบอนุญาต)', value: s.licenceFullNameTh },
    { label: 'เลขที่ใบอนุญาตนายหน้า / ตัวแทน', value: s.brokerLicenceNo },
    { label: 'ประเภท Broker', value: labelOf(MD.BROKER_TYPES, s.brokerType) },
    { label: 'เลขที่รันนิ่งใบอนุญาต', value: s.licenceRunningNo },
    { label: 'จำนวนเครดิต', value: fmtMoney(s.creditAmount) },
  ];

  return (
    <div className={`deves-card p-5 space-y-3 ${className}`}>
      {header}
      <Block
        order={1}
        title="Client"
        icon={<Users className="w-4 h-4" />}
        badge={clientBadge}
        mainRows={clientMain}
        moreRows={clientMore}
      />
      <Block
        order={2}
        title="Agent"
        icon={<IdCard className="w-4 h-4" />}
        badge={agentBadge}
        mainRows={agentMain}
        moreRows={agentMore}
      />
      <Block
        order={3}
        title="Source"
        icon={<Network className="w-4 h-4" />}
        badge={<ModeBadge text="สร้างใหม่" tone="green" />}
        mainRows={sourceMain}
        moreRows={sourceMore}
      />
    </div>
  );
};
