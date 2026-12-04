'use client';

import React, { useState } from 'react';
import { Search, CheckCircle2, AlertCircle, UserPlus, Info } from 'lucide-react';
import {
  AgentEntryMode,
  AgentRegistrationDto,
  ClientEntryMode,
  ClientType,
} from '../../../types/domain';
import {
  AutoField,
  GroupHeading,
  MissingFieldsNotice,
  NumberField,
  SelectField,
  TextField,
} from './Fields';
import {
  AGENT_ACCOUNT_TYPES,
  AGENT_GROUPS,
  AGENT_STATUSES,
  AGENT_TYPE_BY_ACCOUNT_TYPE,
  AREAS,
  BANKS,
  BRANCHES,
  DAYS_CREDIT,
  DEMO_AGENT_DIRECTORY,
  DEPARTMENT_CODES,
  DISTRIBUTION_CHANNELS,
  REPORTING_LEVELS,
  SETTLEMENT_BASES,
  SOURCE_OF_BUSINESS,
  STATEMENT_OS_OPTIONS,
  TITLES_CORPORATE,
  TITLES_PERSONAL,
  YES_NO,
} from './masterData';

interface Props {
  mode: AgentEntryMode;
  setMode: (m: AgentEntryMode) => void;
  agent: AgentRegistrationDto;
  setAgent: React.Dispatch<React.SetStateAction<AgentRegistrationDto>>;
  /** โหมดของส่วน Client ใช้ควบคุมว่าสร้าง Agent ใหม่ได้หรือไม่ */
  clientMode: ClientEntryMode;
  /** ประเภท Client ใช้กำหนด "ประเภท คำนำหน้า" (ข้อ 5) อัตโนมัติ */
  clientType: ClientType;
}

export const getAgentMissingFields = (
  mode: AgentEntryMode,
  a: AgentRegistrationDto
): string[] => {
  if (mode === 'existing') {
    return (a.agentNo || '').trim() === '' ? ['เลข Agent'] : [];
  }

  const missing: string[] = [];
  const need = (v: unknown, label: string) => {
    if (typeof v === 'number' ? Number.isNaN(v) : !String(v ?? '').trim()) missing.push(label);
  };

  need(a.accountType, 'Account Type');
  need(a.effectiveDate, 'วันที่มีผล');
  need(a.titleTh, 'คำนำหน้า');
  need(a.firstNameTh, 'ชื่อ ภาษาไทย');
  need(a.branchCode, 'สาขา');
  need(a.taxPayerNo, 'เลขที่ผู้เสียภาษี');
  need(a.daysCredit, 'Days Credit');
  need(a.statementRequired, 'Statement Reqd');
  need(a.distributionChannel, 'D / Channel');
  need(a.renewalList, 'Renewal List');
  need(a.settlementBasis, 'Settlement Basis');
  need(a.status, 'Status');
  need(a.agentLicenceNo, 'ใบอนุญาตเลขที่');
  need(a.reportingLevel, 'Reporting Level');
  need(a.bank, 'Bank');
  need(a.branchAgent, 'Branch Agent');
  need(a.statementOs, 'Statement OS');
  need(a.dbNoteToAgent, 'DB. Note To Agent');
  need(a.area, 'Area');
  need(a.sourceOfBusiness, 'Source Of Busn');
  need(a.departmentCode, 'รหัสฝ่าย');

  return missing;
};

export const AgentSection: React.FC<Props> = ({
  mode,
  setMode,
  agent,
  setAgent,
  clientMode,
  clientType,
}) => {
  const [lookupError, setLookupError] = useState<string | null>(null);

  const set = <K extends keyof AgentRegistrationDto>(field: K, value: AgentRegistrationDto[K]) =>
    setAgent((prev) => ({ ...prev, [field]: value }));

  const missing = getAgentMissingFields(mode, agent);
  const createDisabled = clientMode === 'skip';
  const titleCategory = clientType === 'Corporate' ? 'นิติบุคคล' : 'บุคคลธรรมดา';
  const agentTypeAuto = agent.accountType
    ? AGENT_TYPE_BY_ACCOUNT_TYPE[agent.accountType] || ''
    : '';

  const handleLookup = () => {
    const found = DEMO_AGENT_DIRECTORY.find(
      (r) => r.agentNo.toUpperCase() === (agent.agentNo || '').trim().toUpperCase()
    );
    if (!found) {
      setLookupError(
        `ไม่พบเลข Agent นี้ในข้อมูลตัวอย่าง (ลองใช้ ${DEMO_AGENT_DIRECTORY.map((r) => r.agentNo).join(', ')})`
      );
      setAgent((prev) => ({ ...prev, resolvedDisplayName: undefined }));
      return;
    }
    setLookupError(null);
    setAgent((prev) => ({
      ...prev,
      resolvedDisplayName: found.displayName,
      accountType: found.accountType,
      branchCode: found.branchCode,
      taxPayerNo: found.taxId,
    }));
  };

  return (
    <div className="space-y-4">
      {/* ทางเลือกตาม work flow */}
      <div>
        <label className="block text-xs font-bold text-[#012169] uppercase tracking-wider mb-2">
          ระบุเลข Agent หรือไม่ <span className="text-red-500">*</span>
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setMode('existing')}
            className={`p-3 rounded-xl border text-left transition-all ${
              mode === 'existing'
                ? 'bg-[#012169]/5 border-[#012169] ring-2 ring-[#012169]/20 shadow-sm'
                : 'bg-white border-[#DEE2E6] hover:border-gray-400'
            }`}
          >
            <div className="flex items-center space-x-2">
              <div
                className={`p-1.5 rounded-lg ${
                  mode === 'existing' ? 'bg-[#012169] text-[#FFCD00]' : 'bg-gray-100 text-gray-600'
                }`}
              >
                <Search className="w-4 h-4" />
              </div>
              <span className="text-xs font-bold text-[#212529]">ระบุเลข Agent</span>
            </div>
            <p className="text-[11px] text-[#6C757D] mt-1.5 leading-snug">
              มี Agent อยู่แล้ว ใช้เลขเดิมและไปส่วน Source
            </p>
          </button>

          <button
            type="button"
            onClick={() => !createDisabled && setMode('create')}
            disabled={createDisabled}
            title={
              createDisabled
                ? 'สร้าง Agent ใหม่ไม่ได้เพราะข้ามการระบุ Client (Agent ต้องอ้างอิงข้อมูล Client)'
                : undefined
            }
            className={`p-3 rounded-xl border text-left transition-all ${
              createDisabled
                ? 'bg-[#F8F9FA] border-[#DEE2E6] opacity-60 cursor-not-allowed'
                : mode === 'create'
                ? 'bg-[#012169]/5 border-[#012169] ring-2 ring-[#012169]/20 shadow-sm'
                : 'bg-white border-[#DEE2E6] hover:border-gray-400'
            }`}
          >
            <div className="flex items-center space-x-2">
              <div
                className={`p-1.5 rounded-lg ${
                  mode === 'create' && !createDisabled
                    ? 'bg-[#012169] text-[#FFCD00]'
                    : 'bg-gray-100 text-gray-600'
                }`}
              >
                <UserPlus className="w-4 h-4" />
              </div>
              <span className="text-xs font-bold text-[#212529]">สร้าง Agent ใหม่</span>
            </div>
            <p className="text-[11px] text-[#6C757D] mt-1.5 leading-snug">
              {createDisabled
                ? 'ใช้ไม่ได้เมื่อข้ามการระบุ Client'
                : 'กรอกรายละเอียด Agent เพื่อสร้างรหัสใหม่'}
            </p>
          </button>
        </div>
      </div>

      {/* โหมด: ระบุเลข Agent */}
      {mode === 'existing' && (
        <div className="rounded-xl border border-[#DEE2E6] bg-[#F8F9FA] p-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <TextField
              label="เลข Agent"
              required
              mono
              value={agent.agentNo}
              onChange={(v) => {
                set('agentNo', v);
                setLookupError(null);
              }}
              placeholder="AG-100045"
              hint="ถ้ากรอกเลข Agent จะไม่ต้องกรอกรายละเอียด Agent"
            />
            <div>
              <button
                type="button"
                onClick={handleLookup}
                disabled={(agent.agentNo || '').trim() === ''}
                className="btn-outline flex items-center space-x-1.5 text-xs disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Search className="w-3.5 h-3.5" />
                <span>ค้นหาข้อมูล Agent</span>
              </button>
            </div>
            <div className="text-xs">
              {agent.resolvedDisplayName && (
                <div className="flex items-center space-x-1.5 text-green-700 font-semibold">
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                  <span>{agent.resolvedDisplayName}</span>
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

      {/* โหมด: สร้าง Agent ใหม่ */}
      {mode === 'create' && (
        <div className="space-y-5">
          <div className="rounded-lg border border-[#BEE5EB] bg-[#D1ECF1] px-3 py-2 flex items-start space-x-2">
            <Info className="w-3.5 h-3.5 text-[#0C5460] flex-shrink-0 mt-0.5" />
            <p className="text-[11px] text-[#0C5460] leading-snug">
              ช่องที่มีรูปกุญแจคือช่องที่ระบบกำหนดค่าให้เอง กรอกไม่ได้
              ตามหมายเหตุ &quot;ไม่ให้กรอก / auto&quot; ในชีท Agent
            </p>
          </div>

          {/* ข้อ 1-5 */}
          <div>
            <GroupHeading title="ข้อมูลบัญชีตัวแทน (ข้อ 1-5)" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <AutoField label="Agent No" no={1} required hint="ระบบสร้างรหัสให้เมื่อบันทึก" />
              <SelectField
                label="Account Type"
                no={2}
                required
                options={AGENT_ACCOUNT_TYPES}
                value={agent.accountType}
                onChange={(v) => set('accountType', v)}
              />
              <SelectField
                label="Agent Group"
                no={3}
                options={AGENT_GROUPS}
                value={agent.agentGroup}
                onChange={(v) => set('agentGroup', v)}
              />
              <TextField
                label="วันที่มีผล"
                no={4}
                required
                type="date"
                value={agent.effectiveDate}
                onChange={(v) => set('effectiveDate', v)}
              />
              <AutoField
                label="ประเภท คำนำหน้า"
                no={5}
                required
                value={titleCategory}
                hint="auto ตามประเภท Client ที่เลือกในส่วน Client"
              />
            </div>
          </div>

          {/* ข้อ 6-10 */}
          <div>
            <GroupHeading
              title="ข้อมูลตัวตน (ข้อ 6-10)"
              note="ข้อ 7-10 ใช้ข้อมูลตามทะเบียน Client แก้ไขได้หากต่างจากทะเบียน"
            />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <SelectField
                label="คำนำหน้า"
                no={6}
                required
                options={clientType === 'Corporate' ? TITLES_CORPORATE : TITLES_PERSONAL}
                value={agent.titleTh}
                onChange={(v) => set('titleTh', v)}
              />
              <TextField
                label="ชื่อ ภาษาไทย"
                no={7}
                required
                value={agent.firstNameTh}
                onChange={(v) => set('firstNameTh', v)}
                hint="ตามข้อมูล Client"
              />
              <TextField
                label="นามสกุล ภาษาไทย"
                no={8}
                value={agent.lastNameTh}
                onChange={(v) => set('lastNameTh', v)}
                hint="ตามข้อมูล Client"
              />
              <SelectField
                label="สาขา"
                no={9}
                required
                options={BRANCHES}
                value={agent.branchCode}
                onChange={(v) => set('branchCode', v)}
                hint="ตามข้อมูล Client"
              />
              <TextField
                label="เลขที่ผู้เสียภาษี"
                no={10}
                required
                mono
                digitsOnly
                maxLength={13}
                value={agent.taxPayerNo}
                onChange={(v) => set('taxPayerNo', v)}
                hint="ตามข้อมูล Client"
              />
            </div>
          </div>

          {/* ข้อ 11-16 */}
          <div>
            <GroupHeading title="เงื่อนไขเครดิตและการวางบิล (ข้อ 11-16)" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <SelectField
                label="Days Credit"
                no={11}
                required
                options={DAYS_CREDIT}
                value={agent.daysCredit}
                onChange={(v) => set('daysCredit', v)}
              />
              <SelectField
                label="Statement Reqd"
                no={12}
                required
                options={YES_NO}
                value={agent.statementRequired}
                onChange={(v) => set('statementRequired', v)}
              />
              <SelectField
                label="D / Channel"
                no={13}
                required
                options={DISTRIBUTION_CHANNELS}
                value={agent.distributionChannel}
                onChange={(v) => set('distributionChannel', v)}
              />
              <SelectField
                label="Renewal List"
                no={14}
                required
                options={YES_NO}
                value={agent.renewalList}
                onChange={(v) => set('renewalList', v)}
              />
              <SelectField
                label="Settlement Basis"
                no={15}
                required
                options={SETTLEMENT_BASES}
                value={agent.settlementBasis}
                onChange={(v) => set('settlementBasis', v)}
              />
              <TextField
                label="Email"
                no={16}
                type="email"
                mono
                value={agent.email}
                onChange={(v) => set('email', v)}
                placeholder="agent@example.com"
              />
            </div>
          </div>

          {/* ข้อ 18-23 */}
          <div>
            <GroupHeading
              title="สถานะและใบอนุญาต (ข้อ 18-23)"
              note="ข้อ 17 รหัส SAP/OIC Code ไม่แสดงในหน้าจอตามชีท"
            />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <AutoField
                label="Agent Type"
                no={18}
                required
                value={agentTypeAuto}
                hint="auto จาก Account Type (ข้อ 2)"
              />
              <SelectField
                label="Status"
                no={19}
                required
                options={AGENT_STATUSES}
                value={agent.status}
                onChange={(v) => set('status', v)}
              />
              <SelectField
                label="Terminated"
                no={20}
                options={YES_NO}
                value={agent.terminated}
                onChange={(v) => set('terminated', v)}
              />
              <TextField
                label="ใบอนุญาตเลขที่"
                no={21}
                required
                mono
                value={agent.agentLicenceNo}
                onChange={(v) => set('agentLicenceNo', v)}
              />
              <AutoField label="Loss Recovery Acc" no={22} value={agent.lossRecoveryAcc} />
              <AutoField label="Staff ID" no={23} required value={agent.staffId} />
            </div>
          </div>

          {/* ข้อ 24-30 */}
          <div>
            <GroupHeading title="โครงสร้างองค์กรและบัญชีธนาคาร (ข้อ 24-30)" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <SelectField
                label="Reporting Level"
                no={24}
                required
                options={REPORTING_LEVELS}
                value={agent.reportingLevel}
                onChange={(v) => set('reportingLevel', v)}
              />
              <SelectField
                label="Bank"
                no={25}
                required
                options={BANKS}
                value={agent.bank}
                onChange={(v) => set('bank', v)}
              />
              <TextField
                label="เลขที่บัญชีธนาคาร"
                no="25.1"
                mono
                digitsOnly
                maxLength={15}
                value={agent.bankAccountNo}
                onChange={(v) => set('bankAccountNo', v)}
                placeholder="0123456789"
                hint="เพิ่มใหม่ (รอยืนยัน): ไม่มีในชีท Agent แต่หน้าตรวจสอบต้องแสดงเลขบัญชี"
              />
              <TextField
                label="ชื่อบัญชี"
                no="25.2"
                value={agent.bankAccountName}
                onChange={(v) => set('bankAccountName', v)}
                hint="เพิ่มใหม่ (รอยืนยัน)"
              />
              <TextField
                label="Branch Agent"
                no={26}
                required
                value={agent.branchAgent}
                onChange={(v) => set('branchAgent', v)}
              />
              <SelectField
                label="Statement OS"
                no={27}
                required
                options={STATEMENT_OS_OPTIONS}
                value={agent.statementOs}
                onChange={(v) => set('statementOs', v)}
              />
              <SelectField
                label="DB. Note To Agent"
                no={28}
                required
                options={YES_NO}
                value={agent.dbNoteToAgent}
                onChange={(v) => set('dbNoteToAgent', v)}
              />
              <SelectField
                label="Area"
                no={29}
                required
                options={AREAS}
                value={agent.area}
                onChange={(v) => set('area', v)}
              />
              <SelectField
                label="Source Of Busn"
                no={30}
                required
                options={SOURCE_OF_BUSINESS}
                value={agent.sourceOfBusiness}
                onChange={(v) => set('sourceOfBusiness', v)}
              />
            </div>
          </div>

          {/* ข้อ 31-39 */}
          <div>
            <GroupHeading
              title="วงเงินและข้อมูลอ้างอิง (ข้อ 31-39)"
              note="ข้อ 40 ขึ้นไปไม่แสดงในหน้าจอตามชีท"
            />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <AutoField label="Credit" no={31} value={agent.credit} />
              <NumberField
                label="Credit Limit (บาท)"
                no={32}
                value={agent.creditLimit}
                onChange={(v) => set('creditLimit', v)}
              />
              <TextField
                label="รหัส Source"
                no={33}
                mono
                value={agent.sourceCode}
                onChange={(v) => set('sourceCode', v)}
              />
              <TextField
                label="รหัส Handle"
                no={34}
                mono
                value={agent.handleCode}
                onChange={(v) => set('handleCode', v)}
              />
              <TextField
                label="วันที่ออกใบอนุญาต"
                no={35}
                type="date"
                value={agent.licenceIssueDate}
                onChange={(v) => set('licenceIssueDate', v)}
              />
              <TextField
                label="วันที่สิ้นสุดใบอนุญาต"
                no={36}
                type="date"
                value={agent.licenceExpiryDate}
                onChange={(v) => set('licenceExpiryDate', v)}
              />
              <AutoField label="เลขที่ใบอนุญาต" no={37} value={agent.licenceNo} />
              <AutoField label="เลขประจำตัวผู้เสียภาษี" no={38} value={agent.taxIdNo} />
              <SelectField
                label="รหัสฝ่าย"
                no={39}
                required
                options={DEPARTMENT_CODES}
                value={agent.departmentCode}
                onChange={(v) => set('departmentCode', v)}
              />
            </div>
          </div>

          <MissingFieldsNotice missing={missing} />
        </div>
      )}
    </div>
  );
};
