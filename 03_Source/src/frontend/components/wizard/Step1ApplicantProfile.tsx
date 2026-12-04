'use client';

import React, { useEffect, useState } from 'react';
import {
  AgentEntryMode,
  AgentProfileDto,
  AgentRegistrationDto,
  AgentType,
  ClientEntryMode,
  ClientRegistrationDto,
  IntakeOpeningDto,
  SourceRegistrationDto,
} from '../../types/domain';
import {
  ArrowRight,
  Users,
  IdCard,
  Network,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Lock,
  SkipForward,
} from 'lucide-react';
import { ClientSection, getClientMissingFields } from './step1/ClientSection';
import { AgentSection, getAgentMissingFields } from './step1/AgentSection';
import { SourceSection, getSourceMissingFields } from './step1/SourceSection';
import { bankNameFromCode } from '../../services/displayLabels';

interface Step1ApplicantProfileProps {
  agentType: AgentType;
  setAgentType: (type: AgentType) => void;
  profile: AgentProfileDto;
  setProfile: React.Dispatch<React.SetStateAction<AgentProfileDto>>;
  opening: IntakeOpeningDto;
  setOpening: React.Dispatch<React.SetStateAction<IntakeOpeningDto>>;
  onNext: () => void;
}

type SectionKey = 'client' | 'agent' | 'source';
/** '' = ย่อทุก section */
type OpenSection = SectionKey | '';

const composeAddress = (c: ClientRegistrationDto): string =>
  [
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
    .filter((part) => (part || '').toString().trim() !== '')
    .join(' ');

export const Step1ApplicantProfile: React.FC<Step1ApplicantProfileProps> = ({
  setAgentType,
  setProfile,
  opening,
  setOpening,
  onNext,
}) => {
  const [openSection, setOpenSection] = useState<OpenSection>('client');

  const { clientMode, agentMode, client, agent, source } = opening;

  // ---------- setters ที่ส่งต่อให้ section ย่อย ----------
  const setClient: React.Dispatch<React.SetStateAction<ClientRegistrationDto>> = (updater) =>
    setOpening((prev) => ({
      ...prev,
      client:
        typeof updater === 'function'
          ? (updater as (p: ClientRegistrationDto) => ClientRegistrationDto)(prev.client)
          : updater,
    }));

  const setAgent: React.Dispatch<React.SetStateAction<AgentRegistrationDto>> = (updater) =>
    setOpening((prev) => ({
      ...prev,
      agent:
        typeof updater === 'function'
          ? (updater as (p: AgentRegistrationDto) => AgentRegistrationDto)(prev.agent)
          : updater,
    }));

  const setSource: React.Dispatch<React.SetStateAction<SourceRegistrationDto>> = (updater) =>
    setOpening((prev) => ({
      ...prev,
      source:
        typeof updater === 'function'
          ? (updater as (p: SourceRegistrationDto) => SourceRegistrationDto)(prev.source)
          : updater,
    }));

  const setClientMode = (m: ClientEntryMode) =>
    setOpening((prev) => ({
      ...prev,
      clientMode: m,
      // ข้าม Client แล้วสร้าง Agent ใหม่ไม่ได้ เพราะ Agent อ้างอิงข้อมูล Client
      agentMode: m === 'skip' ? 'existing' : prev.agentMode,
    }));

  const setAgentMode = (m: AgentEntryMode) => setOpening((prev) => ({ ...prev, agentMode: m }));

  // ---------- สถานะความครบถ้วนของแต่ละส่วน ----------
  const clientMissing = getClientMissingFields(clientMode, client);
  const agentMissing = getAgentMissingFields(agentMode, agent);
  const sourceMissing = getSourceMissingFields(source);

  const clientDone = clientMissing.length === 0;
  const agentDone = clientDone && agentMissing.length === 0;
  const sourceDone = agentDone && sourceMissing.length === 0;
  const isStepValid = clientDone && agentDone && sourceDone;

  // ---------- ซิงก์ประเภทผู้สมัครกับประเภท Client ----------
  useEffect(() => {
    setAgentType(client.clientType === 'Corporate' ? 'Corporate' : 'Individual');
  }, [client.clientType, setAgentType]);

  // ---------- เติมข้อมูล Agent จากทะเบียน Client (เฉพาะช่องที่ยังว่าง) ----------
  useEffect(() => {
    if (agentMode !== 'create') return;

    const isCorp = client.clientType === 'Corporate';
    const nameFromClient = isCorp ? client.companyNameTh : client.firstNameTh;
    const lastNameFromClient = isCorp ? '' : client.lastNameTh;
    const taxFromClient = isCorp ? client.corporateRegistrationNo : client.nationalId;

    setOpening((prev) => {
      const next: AgentRegistrationDto = { ...prev.agent };
      let changed = false;
      const fill = (key: keyof AgentRegistrationDto, value?: string) => {
        if (value && !String(next[key] ?? '').trim()) {
          (next[key] as string) = value;
          changed = true;
        }
      };
      fill('titleTh', client.titleTh);
      fill('firstNameTh', nameFromClient);
      fill('lastNameTh', lastNameFromClient);
      fill('branchCode', client.branchCode);
      fill('taxPayerNo', taxFromClient);
      return changed ? { ...prev, agent: next } : prev;
    });
  }, [
    agentMode,
    client.clientType,
    client.titleTh,
    client.firstNameTh,
    client.lastNameTh,
    client.companyNameTh,
    client.corporateRegistrationNo,
    client.nationalId,
    client.branchCode,
    setOpening,
  ]);

  // ---------- ซิงก์ข้อมูลเข้า profile เพื่อให้ขั้นตอน 2-4 ใช้ต่อได้ ----------
  useEffect(() => {
    const isCorp = client.clientType === 'Corporate';

    const displayFirstName =
      (isCorp ? client.companyNameTh : client.firstNameTh) ||
      agent.firstNameTh ||
      client.resolvedDisplayName ||
      agent.resolvedDisplayName ||
      '';
    const displayLastName = (isCorp ? '' : client.lastNameTh) || agent.lastNameTh || '';
    const taxId =
      (isCorp ? client.corporateRegistrationNo : client.nationalId) || agent.taxPayerNo || '';

    setProfile((prev) => {
      const next: AgentProfileDto = {
        ...prev,
        titleTh: client.titleTh || agent.titleTh || prev.titleTh,
        firstNameTh: displayFirstName,
        lastNameTh: displayLastName,
        nationalIdOrTaxId: taxId,
        phoneNumber: client.phone1 || source.phoneNumber || '',
        email: agent.email || source.email || '',
        address: composeAddress(client) || [source.addressLine1, source.addressLine2, source.addressLine3].filter(Boolean).join(' '),
        bankName: bankNameFromCode(agent.bank),
        bankAccountNumber: agent.bankAccountNo || '',
        bankAccountName: agent.bankAccountName || '',
        licenseNumber: agent.agentLicenceNo || source.brokerLicenceNo || '',
        licenseExpiryDate: agent.licenceExpiryDate || '',
      };

      const sameAsBefore =
        prev.titleTh === next.titleTh &&
        prev.firstNameTh === next.firstNameTh &&
        prev.lastNameTh === next.lastNameTh &&
        prev.nationalIdOrTaxId === next.nationalIdOrTaxId &&
        prev.phoneNumber === next.phoneNumber &&
        prev.email === next.email &&
        prev.address === next.address &&
        prev.bankName === next.bankName &&
        prev.bankAccountNumber === next.bankAccountNumber &&
        prev.bankAccountName === next.bankAccountName &&
        prev.licenseNumber === next.licenseNumber &&
        prev.licenseExpiryDate === next.licenseExpiryDate;

      return sameAsBefore ? prev : next;
    });
  }, [client, agent, source, setProfile]);

  // ---------- หัวข้อ section แบบย่อ/ขยาย ----------
  const sections: {
    key: SectionKey;
    order: number;
    title: string;
    subtitle: string;
    icon: React.ReactNode;
    enabled: boolean;
    done: boolean;
    skipped: boolean;
    missingCount: number;
    lockReason?: string;
  }[] = [
    {
      key: 'client',
      order: 1,
      title: 'ส่วน Client',
      subtitle:
        clientMode === 'existing'
          ? 'ระบุเลข Client ที่มีอยู่แล้ว'
          : clientMode === 'create'
          ? `สร้าง Client ใหม่ (${client.clientType === 'Corporate' ? 'Corporate' : 'Personal'})`
          : 'ข้ามไปกรอกเลข Agent',
      icon: <Users className="w-4 h-4" />,
      enabled: true,
      done: clientDone,
      skipped: clientMode === 'skip',
      missingCount: clientMissing.length,
    },
    {
      key: 'agent',
      order: 2,
      title: 'ส่วน Agent',
      subtitle:
        agentMode === 'existing' ? 'ระบุเลข Agent ที่มีอยู่แล้ว' : 'กรอกรายละเอียดเพื่อสร้าง Agent',
      icon: <IdCard className="w-4 h-4" />,
      enabled: clientDone,
      done: agentDone,
      skipped: false,
      missingCount: agentMissing.length,
      lockReason: 'กรอกส่วน Client ให้ครบก่อน',
    },
    {
      key: 'source',
      order: 3,
      title: 'ส่วน Source',
      subtitle: 'กรอกรายละเอียดเพื่อสร้าง Source',
      icon: <Network className="w-4 h-4" />,
      enabled: agentDone,
      done: sourceDone,
      skipped: false,
      missingCount: sourceMissing.length,
      lockReason: 'กรอกส่วน Client และ Agent ให้ครบก่อน',
    },
  ];

  const flowSteps = [
    { label: 'ระบุเลข Client', active: clientMode === 'existing' },
    { label: 'สร้าง Client', active: clientMode === 'create' },
    { label: 'ข้าม Client', active: clientMode === 'skip' },
  ];

  return (
    <div className="space-y-4">
      {/* แถบสรุปเส้นทางการทำงาน */}
      <div className="deves-card p-4">
        <div className="flex items-center justify-between flex-wrap gap-y-2">
          <div>
            <h4 className="text-xs font-bold text-[#012169]">
              ลำดับการเปิดรายการ: Client &rarr; Agent &rarr; Source
            </h4>
            <p className="text-[11px] text-[#6C757D] mt-0.5">
              ต้องทำครบทั้ง 3 ส่วนจึงจะไปขั้นตอนถัดไปได้
            </p>
          </div>
          <div className="flex items-center space-x-1.5 text-[11px]">
            {flowSteps.map((f) => (
              <span
                key={f.label}
                className={`px-2 py-0.5 rounded border font-medium ${
                  f.active
                    ? 'bg-[#012169] text-white border-[#012169]'
                    : 'bg-[#F8F9FA] text-[#6C757D] border-[#DEE2E6]'
                }`}
              >
                {f.label}
              </span>
            ))}
            <ArrowRight className="w-3.5 h-3.5 text-[#6C757D]" />
            <span
              className={`px-2 py-0.5 rounded border font-medium ${
                agentMode === 'existing'
                  ? 'bg-[#012169] text-white border-[#012169]'
                  : 'bg-[#F8F9FA] text-[#6C757D] border-[#DEE2E6]'
              }`}
            >
              ระบุเลข Agent
            </span>
            <span
              className={`px-2 py-0.5 rounded border font-medium ${
                agentMode === 'create'
                  ? 'bg-[#012169] text-white border-[#012169]'
                  : 'bg-[#F8F9FA] text-[#6C757D] border-[#DEE2E6]'
              }`}
            >
              สร้าง Agent
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-[#6C757D]" />
            <span className="px-2 py-0.5 rounded border font-medium bg-[#012169] text-white border-[#012169]">
              สร้าง Source
            </span>
          </div>
        </div>
      </div>

      {/* 3 section ย่อย */}
      {sections.map((s) => {
        const isOpen = openSection === s.key && s.enabled;
        return (
          <div key={s.key} className="deves-card overflow-hidden">
            <button
              type="button"
              onClick={() => s.enabled && setOpenSection(isOpen ? '' : s.key)}
              disabled={!s.enabled}
              title={!s.enabled ? s.lockReason : undefined}
              className={`w-full flex items-center justify-between px-5 py-3.5 text-left transition-colors ${
                s.enabled ? 'hover:bg-[#F8F9FA]' : 'opacity-60 cursor-not-allowed'
              }`}
            >
              <div className="flex items-center space-x-3">
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                    s.done
                      ? 'bg-[#28A745] text-white'
                      : isOpen
                      ? 'bg-[#012169] text-[#FFCD00]'
                      : 'bg-[#F8F9FA] text-[#6C757D] border border-[#DEE2E6]'
                  }`}
                >
                  {s.enabled ? s.icon : <Lock className="w-4 h-4" />}
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-bold text-[#212529]">
                      {s.order}. {s.title}
                    </span>
                    {s.skipped ? (
                      <span className="inline-flex items-center space-x-1 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#E2E3E5] text-[#383D41] border border-[#D6D8DB]">
                        <SkipForward className="w-2.5 h-2.5" />
                        <span>ข้าม</span>
                      </span>
                    ) : s.done ? (
                      <span className="inline-flex items-center space-x-1 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#D4EDDA] text-[#155724] border border-[#C3E6CB]">
                        <CheckCircle2 className="w-2.5 h-2.5" />
                        <span>ครบถ้วน</span>
                      </span>
                    ) : s.enabled ? (
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#FFF3CD] text-[#856404] border border-[#FFEEBA]">
                        ยังขาด {s.missingCount} รายการ
                      </span>
                    ) : (
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#E2E3E5] text-[#383D41] border border-[#D6D8DB]">
                        {s.lockReason}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#6C757D] mt-0.5">{s.subtitle}</p>
                </div>
              </div>
              {s.enabled &&
                (isOpen ? (
                  <ChevronDown className="w-4 h-4 text-[#6C757D] flex-shrink-0" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-[#6C757D] flex-shrink-0" />
                ))}
            </button>

            {isOpen && (
              <div className="px-5 pb-5 pt-1 border-t border-[#DEE2E6]">
                {s.key === 'client' && (
                  <ClientSection
                    mode={clientMode}
                    setMode={setClientMode}
                    client={client}
                    setClient={setClient}
                  />
                )}
                {s.key === 'agent' && (
                  <AgentSection
                    mode={agentMode}
                    setMode={setAgentMode}
                    agent={agent}
                    setAgent={setAgent}
                    clientMode={clientMode}
                    clientType={client.clientType}
                  />
                )}
                {s.key === 'source' && <SourceSection source={source} setSource={setSource} />}

                <div className="flex justify-end pt-4 mt-4 border-t border-[#DEE2E6]">
                  {s.key !== 'source' ? (
                    <button
                      type="button"
                      onClick={() => setOpenSection(s.key === 'client' ? 'agent' : 'source')}
                      disabled={!s.done}
                      className="btn-outline flex items-center space-x-1.5 text-xs disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <span>
                        ไปส่วน {s.key === 'client' ? 'Agent' : 'Source'}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  ) : null}
                </div>
              </div>
            )}
          </div>
        );
      })}

      {/* ปุ่มไปขั้นตอนถัดไป */}
      <div className="flex items-center justify-end space-x-3 pt-1">
        {!isStepValid && (
          <span className="text-[11px] text-[#856404]">
            ยังกรอกไม่ครบ: Client {clientMissing.length} / Agent {agentMissing.length} / Source{' '}
            {sourceMissing.length} รายการ
          </span>
        )}
        <button
          type="button"
          onClick={onNext}
          disabled={!isStepValid}
          className="btn-primary flex items-center space-x-2 text-xs disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <span>ถัดไป: ผู้ค้ำประกันและสินเชื่อ</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
