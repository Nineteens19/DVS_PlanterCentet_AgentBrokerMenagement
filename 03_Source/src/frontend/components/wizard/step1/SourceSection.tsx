'use client';

import React from 'react';
import { Info } from 'lucide-react';
import {
  BrokerLicenceFlag,
  SourceRegistrationDto,
  SourceTitleCategory,
} from '../../../types/domain';
import {
  AutoField,
  GroupHeading,
  MissingFieldsNotice,
  NumberField,
  RadioField,
  SelectField,
  TextField,
} from './Fields';
import {
  BRANCHES,
  BROKER_TYPES,
  COMPANY_CHANNELS,
  CREDIT_TERMS,
  DEPARTMENT_CODES,
  HANDLE_CODES,
  OIC_CHANNELS,
  SOURCE_DATA_STATUSES,
  SOURCE_GROUPS,
  SOURCE_TITLE_CATEGORIES,
  SOURCE_TYPES,
  TITLES_CORPORATE,
  TITLES_PERSONAL,
} from './masterData';

interface Props {
  source: SourceRegistrationDto;
  setSource: React.Dispatch<React.SetStateAction<SourceRegistrationDto>>;
}

/** ข้อ 6: ชื่อ field เปลี่ยนตามประเภทคำนำหน้า (ข้อ 5) */
const titleFieldLabel = (category?: SourceTitleCategory): string => {
  switch (category) {
    case 'Corporate':
      return 'คำนำหน้า (นิติบุคคล)';
    case 'DevesStaff':
      return 'รหัสพนักงานเทเวศ';
    case 'Personal':
      return 'คำนำหน้า (บุคคล)';
    default:
      return 'คำนำหน้า / รหัสพนักงาน';
  }
};

export const getSourceMissingFields = (s: SourceRegistrationDto): string[] => {
  const missing: string[] = [];
  const need = (v: unknown, label: string) => {
    if (typeof v === 'number') {
      if (v === undefined || v === null || Number.isNaN(v)) missing.push(label);
      return;
    }
    if (!String(v ?? '').trim()) missing.push(label);
  };

  need(s.sourceType, 'Source Type');
  need(s.sourceDataStatus, 'Status (Source data)');
  need(s.effectiveDate, 'วันที่มีผล');
  need(s.titleCategory, 'ประเภทคำนำหน้า');
  need(s.titleOrStaffCode, titleFieldLabel(s.titleCategory));
  need(s.firstName, 'ชื่อ');
  need(s.branchCode, 'รหัสสาขา');
  need(s.handle, 'Handle');
  need(s.departmentCode, 'รหัสฝ่าย (SDept)');
  need(s.requestingDepartment, 'ฝ่ายที่ขอเปิด Source');
  need(s.oicChannel, 'ช่องทางการจำหน่ายตาม คปภ.');
  need(s.companyChannel, 'ช่องทางการจำหน่ายของบริษัท');
  need(s.creditTerm, 'Credit Term');
  need(s.creditTermMotor, 'Credit Term Motor');
  need(s.creditTermFire, 'Credit Term Fire');
  need(s.creditTermMisc, 'Credit Term Misc');
  need(s.creditTermCargo, 'Credit Term Cargo');
  need(s.creditTermMarine, 'Credit Term Marine');
  need(s.brokerLicence, 'ใบอนุญาตนายหน้า');

  if (s.creditLimit === undefined || s.creditLimit === null) missing.push('วงเงินเครดิต');

  return missing;
};

export const SourceSection: React.FC<Props> = ({ source, setSource }) => {
  const set = <K extends keyof SourceRegistrationDto>(field: K, value: SourceRegistrationDto[K]) =>
    setSource((prev) => ({ ...prev, [field]: value }));

  const missing = getSourceMissingFields(source);
  const hasLicence = source.brokerLicence === 'HasLicence';

  const titleOptions =
    source.titleCategory === 'Corporate'
      ? TITLES_CORPORATE
      : source.titleCategory === 'Personal'
      ? TITLES_PERSONAL
      : [];

  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-[#BEE5EB] bg-[#D1ECF1] px-3 py-2 flex items-start space-x-2">
        <Info className="w-3.5 h-3.5 text-[#0C5460] flex-shrink-0 mt-0.5" />
        <p className="text-[11px] text-[#0C5460] leading-snug">
          ส่วน Source ต้องกรอกรายละเอียดเพื่อสร้าง Source ใหม่ทุกครั้ง ไม่มีทางเลือกระบุรหัสเดิม
        </p>
      </div>

      {/* ข้อ 1-4 */}
      <div>
        <GroupHeading title="ข้อมูลทะเบียน Source (ข้อ 1-4)" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <SelectField
            label="Source Group"
            no={1}
            options={SOURCE_GROUPS}
            value={source.sourceGroup}
            onChange={(v) => set('sourceGroup', v)}
          />
          <SelectField
            label="Source Type"
            no={2}
            required
            options={SOURCE_TYPES}
            value={source.sourceType}
            onChange={(v) => set('sourceType', v)}
          />
          <SelectField
            label="Status (Source data)"
            no={3}
            required
            options={SOURCE_DATA_STATUSES}
            value={source.sourceDataStatus}
            onChange={(v) => set('sourceDataStatus', v)}
          />
          <TextField
            label="วันที่มีผล"
            no={4}
            required
            type="date"
            value={source.effectiveDate}
            onChange={(v) => set('effectiveDate', v)}
          />
        </div>
      </div>

      {/* ข้อ 5-9 */}
      <div>
        <GroupHeading
          title="ข้อมูลผู้ถือ Source (ข้อ 5-9)"
          note="ชื่อ field ข้อ 6 เปลี่ยนตามประเภทคำนำหน้าที่เลือกในข้อ 5"
        />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <SelectField
            label="ประเภทคำนำหน้า"
            no={5}
            required
            options={SOURCE_TITLE_CATEGORIES}
            value={source.titleCategory}
            onChange={(v) =>
              setSource((prev) => ({
                ...prev,
                titleCategory: (v || undefined) as SourceTitleCategory | undefined,
                titleOrStaffCode: '',
              }))
            }
          />

          {source.titleCategory === 'DevesStaff' ? (
            <TextField
              label={titleFieldLabel(source.titleCategory)}
              no={6}
              required
              mono
              value={source.titleOrStaffCode}
              onChange={(v) => set('titleOrStaffCode', v)}
              placeholder="เช่น EMP00123"
            />
          ) : (
            <SelectField
              label={titleFieldLabel(source.titleCategory)}
              no={6}
              required
              options={titleOptions}
              value={source.titleOrStaffCode}
              onChange={(v) => set('titleOrStaffCode', v)}
              disabled={!source.titleCategory}
              placeholder={source.titleCategory ? '-- เลือก --' : '-- เลือกประเภทคำนำหน้าก่อน --'}
            />
          )}

          <TextField
            label="ชื่อ"
            no={7}
            required
            value={source.firstName}
            onChange={(v) => set('firstName', v)}
          />
          <TextField
            label="นามสกุล"
            no={8}
            value={source.lastName}
            onChange={(v) => set('lastName', v)}
          />
          <SelectField
            label="รหัสสาขา"
            no={9}
            required
            options={BRANCHES}
            value={source.branchCode}
            onChange={(v) => set('branchCode', v)}
          />
        </div>
      </div>

      {/* ข้อ 10-16 */}
      <div>
        <GroupHeading title="โครงสร้างและช่องทางจำหน่าย (ข้อ 10-16)" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <SelectField
            label="Handle"
            no={10}
            required
            options={HANDLE_CODES}
            value={source.handle}
            onChange={(v) => set('handle', v)}
          />
          <SelectField
            label="รหัสฝ่าย (SDept)"
            no={11}
            required
            options={DEPARTMENT_CODES}
            value={source.departmentCode}
            onChange={(v) => set('departmentCode', v)}
          />
          <SelectField
            label="ฝ่ายที่ขอเปิด Source"
            no={12}
            required
            options={DEPARTMENT_CODES}
            value={source.requestingDepartment}
            onChange={(v) => set('requestingDepartment', v)}
          />
          <SelectField
            label="ช่องทางการจำหน่ายตาม คปภ."
            no={13}
            required
            options={OIC_CHANNELS}
            value={source.oicChannel}
            onChange={(v) => set('oicChannel', v)}
          />
          <SelectField
            label="ช่องทางการจำหน่ายของบริษัท"
            no={14}
            required
            options={COMPANY_CHANNELS}
            value={source.companyChannel}
            onChange={(v) => set('companyChannel', v)}
          />
          <TextField
            label="หมายเหตุ"
            no={15}
            value={source.remark}
            onChange={(v) => set('remark', v)}
          />
          <AutoField
            label="Status"
            no={16}
            required
            value="ใช้งาน"
            hint="fix เป็น ใช้งาน ตามหมายเหตุในชีท"
          />
        </div>
      </div>

      {/* ข้อ 17-23 */}
      <div>
        <GroupHeading title="วงเงินเครดิตและเงื่อนไขชำระ (ข้อ 17-23)" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <NumberField
            label="วงเงินเครดิต (บาท)"
            no={17}
            required
            value={source.creditLimit}
            onChange={(v) => set('creditLimit', v)}
          />
          <TextField
            label="Credit Term"
            no={18}
            required
            value={source.creditTerm}
            onChange={(v) => set('creditTerm', v)}
            placeholder="เช่น 30 วัน หรือ 30 วันนับจากวันทำสัญญา"
          />
          <TextField
            label="Credit Term Motor"
            no={19}
            required
            value={source.creditTermMotor}
            onChange={(v) => set('creditTermMotor', v)}
            placeholder="เช่น 30 วัน หรือ 30 วันนับจากวันทำสัญญา"
          />
          <TextField
            label="Credit Term Fire"
            no={20}
            required
            value={source.creditTermFire}
            onChange={(v) => set('creditTermFire', v)}
            placeholder="เช่น 30 วัน หรือ 30 วันนับจากวันทำสัญญา"
          />
          <TextField
            label="Credit Term Misc"
            no={21}
            required
            value={source.creditTermMisc}
            onChange={(v) => set('creditTermMisc', v)}
            placeholder="เช่น 30 วัน หรือ 30 วันนับจากวันทำสัญญา"
          />
          <TextField
            label="Credit Term Cargo"
            no={22}
            required
            value={source.creditTermCargo}
            onChange={(v) => set('creditTermCargo', v)}
            placeholder="เช่น 30 วัน หรือ 30 วันนับจากวันทำสัญญา"
          />
          <TextField
            label="Credit Term Marine"
            no={23}
            required
            value={source.creditTermMarine}
            onChange={(v) => set('creditTermMarine', v)}
            placeholder="เช่น 30 วัน หรือ 30 วันนับจากวันทำสัญญา"
          />
        </div>
      </div>

      {/* ข้อ 24-30 */}
      <div>
        <GroupHeading
          title="ใบอนุญาตนายหน้า (ข้อ 24-30)"
          note="ข้อ 25-30 แสดงเมื่อเลือกว่ามีใบอนุญาตนายหน้า"
        />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <RadioField
            label="ใบอนุญาตนายหน้า"
            no={24}
            required
            value={source.brokerLicence}
            onChange={(v) => set('brokerLicence', v as BrokerLicenceFlag)}
            options={[
              { value: 'HasLicence', label: 'มี' },
              { value: 'NoLicence', label: 'ไม่มี' },
            ]}
          />
        </div>

        {hasLicence && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4 pt-4 border-t border-dashed border-[#DEE2E6]">
            <SelectField
              label="คำนำหน้า ไทย"
              no={25}
              options={[...TITLES_PERSONAL, ...TITLES_CORPORATE]}
              value={source.licenceTitleTh}
              onChange={(v) => set('licenceTitleTh', v)}
            />
            <TextField
              label="ชื่อ - นามสกุล ไทย"
              no={26}
              value={source.licenceFullNameTh}
              onChange={(v) => set('licenceFullNameTh', v)}
            />
            <TextField
              label="เลขที่ใบอนุญาตนายหน้า / ตัวแทน"
              no={27}
              mono
              value={source.brokerLicenceNo}
              onChange={(v) => set('brokerLicenceNo', v)}
            />
            <SelectField
              label="ประเภท Broker"
              no={28}
              options={BROKER_TYPES}
              value={source.brokerType}
              onChange={(v) => set('brokerType', v)}
            />
            <TextField
              label="เลขที่รันนิ่งใบอนุญาต"
              no={29}
              mono
              value={source.licenceRunningNo}
              onChange={(v) => set('licenceRunningNo', v)}
            />
            <NumberField
              label="จำนวนเครดิต"
              no={30}
              value={source.creditAmount}
              onChange={(v) => set('creditAmount', v)}
            />
          </div>
        )}
      </div>

      <MissingFieldsNotice missing={missing} />
    </div>
  );
};
