'use client';

import React, { useState } from 'react';
import { User, Building, Search, CheckCircle2, AlertCircle, SkipForward } from 'lucide-react';
import { ClientEntryMode, ClientRegistrationDto, ClientType } from '../../../types/domain';
import { validateThaiNationalId } from '../../../services/fileValidation';
import {
  AutoField,
  CheckboxField,
  GroupHeading,
  MissingFieldsNotice,
  SelectField,
  TextField,
} from './Fields';
import {
  BRANCHES,
  CLIENT_STATUSES,
  COUNTRIES,
  DEMO_CLIENT_DIRECTORY,
  GENDERS,
  LANGUAGES,
  MARITAL_STATUSES,
  NAME_FORMATS,
  NATIONALITIES,
  PROVINCES,
  TITLES_CORPORATE,
  TITLES_PERSONAL,
  getDistricts,
  getSubDistricts,
  lookupPostalCode,
} from './masterData';

interface Props {
  mode: ClientEntryMode;
  setMode: (m: ClientEntryMode) => void;
  client: ClientRegistrationDto;
  setClient: React.Dispatch<React.SetStateAction<ClientRegistrationDto>>;
}

/** รายการ field ที่บังคับกรอกแต่ยังว่าง (ใช้ทั้งใน UI และตรวจก่อนไปขั้นถัดไป) */
export const getClientMissingFields = (
  mode: ClientEntryMode,
  c: ClientRegistrationDto
): string[] => {
  if (mode === 'skip') return [];

  if (mode === 'existing') {
    return (c.clientNo || '').trim() === '' ? ['เลข Client'] : [];
  }

  const missing: string[] = [];
  const need = (ok: boolean, label: string) => {
    if (!ok) missing.push(label);
  };
  const filled = (v?: string) => (v || '').trim() !== '';

  need(Boolean(c.clientType), 'Client Type');

  if (c.clientType === 'Corporate') {
    need((c.corporateRegistrationNo || '').length === 13, 'เลขทะเบียนนิติบุคคล (13 หลัก)');
    need(filled(c.companyNameTh), 'ชื่อนิติบุคคล');
    need(filled(c.phone1), 'เบอร์โทร 1');
  } else {
    need(validateThaiNationalId(c.nationalId || '').isValid, 'เลขบัตรประชาชน (13 หลัก)');
    need(filled(c.titleTh), 'คำนำหน้า');
    need(filled(c.firstNameTh), 'ชื่อ');
    need(filled(c.lastNameTh), 'นามสกุล');
    need(filled(c.birthDate), 'วันเกิด');
    need(filled(c.gender), 'เพศ');
    need(filled(c.maritalStatus), 'สถานะสมรส');
    need(filled(c.nationality), 'สัญชาติ');
    need(filled(c.nameFormat), 'Name Format');
    need(filled(c.companyDoctor), 'Company Doctor');
  }

  need(filled(c.country), 'ประเทศ');
  need(filled(c.language), 'ภาษา');
  need(filled(c.addressNo), 'เลขที่');
  need(filled(c.province), 'จังหวัด');
  need(filled(c.district), 'อำเภอ/เขต');
  need(filled(c.subDistrict), 'ตำบล/แขวง');
  need(filled(c.postalCode), 'รหัสไปรษณีย์');

  return missing;
};

export const ClientSection: React.FC<Props> = ({ mode, setMode, client, setClient }) => {
  const [lookupError, setLookupError] = useState<string | null>(null);

  const set = <K extends keyof ClientRegistrationDto>(
    field: K,
    value: ClientRegistrationDto[K]
  ) => setClient((prev) => ({ ...prev, [field]: value }));

  const isCorporate = client.clientType === 'Corporate';
  const missing = getClientMissingFields(mode, client);
  const idCheck = validateThaiNationalId(client.nationalId || '');

  const handleLookup = () => {
    const found = DEMO_CLIENT_DIRECTORY.find(
      (r) => r.clientNo.toUpperCase() === (client.clientNo || '').trim().toUpperCase()
    );
    if (!found) {
      setLookupError(
        `ไม่พบเลข Client นี้ในข้อมูลตัวอย่าง (ลองใช้ ${DEMO_CLIENT_DIRECTORY.map((r) => r.clientNo).join(', ')})`
      );
      setClient((prev) => ({ ...prev, resolvedDisplayName: undefined }));
      return;
    }
    setLookupError(null);
    setClient((prev) => ({
      ...prev,
      clientType: found.clientType as ClientType,
      resolvedDisplayName: found.displayName,
      branchCode: found.branchCode,
      titleTh: found.titleTh,
      firstNameTh: found.firstName,
      lastNameTh: found.lastName,
      companyNameTh: found.clientType === 'Corporate' ? found.displayName : prev.companyNameTh,
      corporateRegistrationNo:
        found.clientType === 'Corporate' ? found.taxId : prev.corporateRegistrationNo,
      nationalId: found.clientType === 'Personal' ? found.taxId : prev.nationalId,
      phone1: found.phone,
    }));
  };

  const handleProvince = (province: string) =>
    setClient((prev) => ({
      ...prev,
      province,
      district: '',
      subDistrict: '',
      postalCode: '',
    }));

  const handleDistrict = (district: string) =>
    setClient((prev) => ({ ...prev, district, subDistrict: '', postalCode: '' }));

  const handleSubDistrict = (subDistrict: string) =>
    setClient((prev) => ({
      ...prev,
      subDistrict,
      postalCode: lookupPostalCode(prev.province, prev.district, subDistrict),
    }));

  const modeCards: { value: ClientEntryMode; title: string; desc: string; icon: React.ReactNode }[] =
    [
      {
        value: 'existing',
        title: 'ระบุเลข Client',
        desc: 'มี Client อยู่แล้ว ใช้เลขเดิมและข้ามไปส่วน Agent',
        icon: <Search className="w-4 h-4" />,
      },
      {
        value: 'create',
        title: 'สร้าง Client ใหม่',
        desc: 'ไม่มีเลข Client กรอกรายละเอียดเพื่อสร้าง Client',
        icon: <User className="w-4 h-4" />,
      },
      {
        value: 'skip',
        title: 'ข้ามไปกรอกเลข Agent',
        desc: 'ไม่ระบุ Client ไปที่ส่วน Agent โดยตรง',
        icon: <SkipForward className="w-4 h-4" />,
      },
    ];

  return (
    <div className="space-y-4">
      {/* ทางเลือกตาม work flow */}
      <div>
        <label className="block text-xs font-bold text-[#012169] uppercase tracking-wider mb-2">
          ระบุเลข Client หรือไม่ <span className="text-red-500">*</span>
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {modeCards.map((m) => (
            <button
              key={m.value}
              type="button"
              onClick={() => setMode(m.value)}
              className={`p-3 rounded-xl border text-left transition-all ${
                mode === m.value
                  ? 'bg-[#012169]/5 border-[#012169] ring-2 ring-[#012169]/20 shadow-sm'
                  : 'bg-white border-[#DEE2E6] hover:border-gray-400'
              }`}
            >
              <div className="flex items-center space-x-2">
                <div
                  className={`p-1.5 rounded-lg ${
                    mode === m.value ? 'bg-[#012169] text-[#FFCD00]' : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {m.icon}
                </div>
                <span className="text-xs font-bold text-[#212529]">{m.title}</span>
              </div>
              <p className="text-[11px] text-[#6C757D] mt-1.5 leading-snug">{m.desc}</p>
            </button>
          ))}
        </div>
      </div>

      {/* โหมด 1: ระบุเลข Client */}
      {mode === 'existing' && (
        <div className="rounded-xl border border-[#DEE2E6] bg-[#F8F9FA] p-4 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <TextField
              label="เลข Client"
              required
              mono
              value={client.clientNo}
              onChange={(v) => {
                set('clientNo', v);
                setLookupError(null);
              }}
              placeholder="CL-0001234"
              hint="ถ้ากรอกเลข Client จะไม่ต้องกรอกข้อมูล Client อื่น"
            />
            <div>
              <button
                type="button"
                onClick={handleLookup}
                disabled={(client.clientNo || '').trim() === ''}
                className="btn-outline flex items-center space-x-1.5 text-xs disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Search className="w-3.5 h-3.5" />
                <span>ค้นหาข้อมูล Client</span>
              </button>
            </div>
            <div className="text-xs">
              {client.resolvedDisplayName && (
                <div className="flex items-center space-x-1.5 text-green-700 font-semibold">
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                  <span>{client.resolvedDisplayName}</span>
                </div>
              )}
              {lookupError && (
                <div className="flex items-start space-x-1.5 text-red-600 font-medium">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-px" />
                  <span className="text-[11px] leading-snug">{lookupError}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* โหมด 3: ข้าม */}
      {mode === 'skip' && (
        <div className="rounded-xl border border-[#BEE5EB] bg-[#D1ECF1] px-4 py-3">
          <p className="text-xs text-[#0C5460] leading-relaxed">
            ข้ามการระบุ Client ระบบจะไปที่ส่วน Agent โดยตรง และต้องระบุเลข Agent ที่มีอยู่แล้ว
            เนื่องจากการสร้าง Agent ใหม่ต้องอ้างอิงข้อมูลจาก Client
          </p>
        </div>
      )}

      {/* โหมด 2: สร้าง Client ใหม่ */}
      {mode === 'create' && (
        <div className="space-y-5">
          {/* ประเภท Client */}
          <div>
            <label className="block text-xs font-semibold text-[#212529] mb-1.5">
              <span className="text-[10px] font-mono text-[#6C757D] mr-1">1.</span>
              Client Type <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(
                [
                  {
                    value: 'Personal' as ClientType,
                    title: 'Personal (บุคคลธรรมดา)',
                    icon: <User className="w-4 h-4" />,
                  },
                  {
                    value: 'Corporate' as ClientType,
                    title: 'Corporate (นิติบุคคล)',
                    icon: <Building className="w-4 h-4" />,
                  },
                ]
              ).map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => set('clientType', t.value)}
                  className={`flex items-center space-x-2.5 p-3 rounded-xl border transition-all ${
                    client.clientType === t.value
                      ? 'bg-[#012169]/5 border-[#012169] ring-2 ring-[#012169]/20'
                      : 'bg-white border-[#DEE2E6] hover:border-gray-400'
                  }`}
                >
                  <div
                    className={`p-2 rounded-lg ${
                      client.clientType === t.value
                        ? 'bg-[#012169] text-[#FFCD00]'
                        : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {t.icon}
                  </div>
                  <span className="text-xs font-bold text-[#212529]">{t.title}</span>
                </button>
              ))}
            </div>
          </div>

          {/* กลุ่ม: ข้อมูลทะเบียน */}
          <div>
            <GroupHeading title="ข้อมูลทะเบียน Client" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <AutoField
                label="Client No"
                no={2}
                hint="ระบบสร้างเลข Client ให้อัตโนมัติเมื่อบันทึก"
              />
              <SelectField
                label="สาขา"
                no={3}
                options={BRANCHES}
                value={client.branchCode}
                onChange={(v) => set('branchCode', v)}
              />
              <SelectField
                label="Client Status"
                no={4}
                options={CLIENT_STATUSES}
                value={client.clientStatus}
                onChange={(v) => set('clientStatus', v)}
              />
              <TextField
                label="วันที่เริ่มต้น"
                no={5}
                type="date"
                value={client.effectiveDate}
                onChange={(v) => set('effectiveDate', v)}
              />
            </div>
          </div>

          {/* กลุ่ม: ข้อมูลตัวตน */}
          <div>
            <GroupHeading
              title={isCorporate ? 'ข้อมูลนิติบุคคล' : 'ข้อมูลบุคคล'}
              note={
                isCorporate
                  ? 'ตามชีท Client Corporate'
                  : 'ตามชีท Client Personal (ตรวจเลขบัตรประชาชนด้วย Modulo 11)'
              }
            />

            {isCorporate ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <TextField
                  label="เลขทะเบียนนิติบุคคล"
                  no={6}
                  required
                  mono
                  digitsOnly
                  maxLength={13}
                  value={client.corporateRegistrationNo}
                  onChange={(v) => set('corporateRegistrationNo', v)}
                  placeholder="0105540012345"
                />
                <TextField
                  label="ชื่อนิติบุคคล"
                  no="6.1"
                  required
                  value={client.companyNameTh}
                  onChange={(v) => set('companyNameTh', v)}
                  placeholder="เช่น สยามอินชัวร์ โบรกเกอร์"
                  hint="เพิ่มจากที่ระบุในชีท เพราะ Agent ข้อ 7 ต้องใช้ชื่อตามข้อมูล Client"
                />
                <SelectField
                  label="คำนำหน้า"
                  no="6.2"
                  options={TITLES_CORPORATE}
                  value={client.titleTh}
                  onChange={(v) => set('titleTh', v)}
                />
                <SelectField
                  label="ประเทศ"
                  no={7}
                  required
                  options={COUNTRIES}
                  value={client.country}
                  onChange={(v) => set('country', v)}
                />
                <SelectField
                  label="ภาษา"
                  no={8}
                  required
                  options={LANGUAGES}
                  value={client.language}
                  onChange={(v) => set('language', v)}
                />
                <TextField
                  label="Staff Number"
                  no={9}
                  mono
                  value={client.staffNumber}
                  onChange={(v) => set('staffNumber', v)}
                />
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <TextField
                    label="เลขบัตรประชาชน"
                    no={6}
                    required
                    mono
                    digitsOnly
                    maxLength={13}
                    value={client.nationalId}
                    onChange={(v) => set('nationalId', v)}
                    placeholder="1100400012345"
                  />
                  {(client.nationalId || '').length === 13 && (
                    <p
                      className={`text-[11px] mt-1 flex items-center font-medium ${
                        idCheck.isValid ? 'text-green-700' : 'text-red-600'
                      }`}
                    >
                      {idCheck.isValid ? (
                        <CheckCircle2 className="w-3 h-3 mr-1 flex-shrink-0" />
                      ) : (
                        <AlertCircle className="w-3 h-3 mr-1 flex-shrink-0" />
                      )}
                      {idCheck.isValid ? 'ตรวจสอบหลัก Modulo 11 ถูกต้อง' : idCheck.message}
                    </p>
                  )}
                </div>
                <SelectField
                  label="คำนำหน้า"
                  no={7}
                  required
                  options={TITLES_PERSONAL}
                  value={client.titleTh}
                  onChange={(v) => set('titleTh', v)}
                />
                <TextField
                  label="ชื่อ"
                  no={8}
                  required
                  value={client.firstNameTh}
                  onChange={(v) => set('firstNameTh', v)}
                  placeholder="เช่น สมชาย"
                />
                <TextField
                  label="นามสกุล"
                  no={9}
                  required
                  value={client.lastNameTh}
                  onChange={(v) => set('lastNameTh', v)}
                  placeholder="เช่น ใจดี"
                />
                <TextField
                  label="วันเกิด"
                  no={10}
                  required
                  type="date"
                  value={client.birthDate}
                  onChange={(v) => set('birthDate', v)}
                />
                <SelectField
                  label="เพศ"
                  no={11}
                  required
                  options={GENDERS}
                  value={client.gender}
                  onChange={(v) => set('gender', v)}
                />
                <SelectField
                  label="สถานะสมรส"
                  no={12}
                  required
                  options={MARITAL_STATUSES}
                  value={client.maritalStatus}
                  onChange={(v) => set('maritalStatus', v)}
                />
                <SelectField
                  label="สัญชาติ"
                  no={13}
                  required
                  options={NATIONALITIES}
                  value={client.nationality}
                  onChange={(v) => set('nationality', v)}
                />
                <SelectField
                  label="ประเทศ"
                  no={14}
                  required
                  options={COUNTRIES}
                  value={client.country}
                  onChange={(v) => set('country', v)}
                />
                <SelectField
                  label="ภาษา"
                  no={15}
                  required
                  options={LANGUAGES}
                  value={client.language}
                  onChange={(v) => set('language', v)}
                />
                <SelectField
                  label="Name Format"
                  no={16}
                  required
                  options={NAME_FORMATS}
                  value={client.nameFormat}
                  onChange={(v) => set('nameFormat', v)}
                  hint="รูปแบบการแสดงชื่อตาม Deves Master"
                />
                <TextField
                  label="Company Doctor"
                  no={17}
                  required
                  value={client.companyDoctor}
                  onChange={(v) => set('companyDoctor', v)}
                />
              </div>
            )}
          </div>

          {/* กลุ่ม: ติดต่อ */}
          <div>
            <GroupHeading title="ข้อมูลติดต่อ" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <CheckboxField
                label="VIP"
                no={isCorporate ? 10 : 18}
                checked={client.isVip}
                onChange={(v) => set('isVip', v)}
              />
              <TextField
                label="เบอร์โทร 1"
                no={isCorporate ? 11 : 19}
                required={isCorporate}
                type="tel"
                mono
                value={client.phone1}
                onChange={(v) => set('phone1', v)}
                placeholder="0812345678"
              />
              <TextField
                label="เบอร์โทร 2"
                no={isCorporate ? 12 : 20}
                type="tel"
                mono
                value={client.phone2}
                onChange={(v) => set('phone2', v)}
              />
            </div>
          </div>

          {/* กลุ่ม: ที่อยู่ */}
          <div>
            <GroupHeading title="ที่อยู่" note="รหัสไปรษณีย์กำหนดอัตโนมัติตามตำบล/แขวง" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <TextField
                label="เลขที่"
                no={isCorporate ? 13 : 21}
                required
                value={client.addressNo}
                onChange={(v) => set('addressNo', v)}
              />
              <TextField
                label="หมู่บ้าน/อาคาร"
                no={isCorporate ? 14 : 22}
                value={client.building}
                onChange={(v) => set('building', v)}
              />
              <TextField
                label="หมู่ที่"
                no={isCorporate ? 15 : 23}
                value={client.moo}
                onChange={(v) => set('moo', v)}
              />
              <TextField
                label="ตรอก/ซอย"
                no={isCorporate ? 16 : 24}
                value={client.soi}
                onChange={(v) => set('soi', v)}
              />
              <TextField
                label="ถนน"
                no={isCorporate ? 17 : 25}
                value={client.road}
                onChange={(v) => set('road', v)}
              />
              <SelectField
                label="จังหวัด"
                no={isCorporate ? 18 : 26}
                required
                options={PROVINCES}
                value={client.province}
                onChange={handleProvince}
              />
              <SelectField
                label="อำเภอ/เขต"
                no={isCorporate ? 19 : 27}
                required
                options={getDistricts(client.province)}
                value={client.district}
                onChange={handleDistrict}
                disabled={!client.province}
              />
              <SelectField
                label="ตำบล/แขวง"
                no={isCorporate ? 20 : 28}
                required
                options={getSubDistricts(client.province, client.district)}
                value={client.subDistrict}
                onChange={handleSubDistrict}
                disabled={!client.district}
              />
              <AutoField
                label="รหัสไปรษณีย์"
                no={isCorporate ? 21 : 29}
                required
                value={client.postalCode}
                hint="auto ตามตำบล/แขวงที่เลือก"
              />
            </div>
          </div>

          <MissingFieldsNotice missing={missing} />
        </div>
      )}
    </div>
  );
};
