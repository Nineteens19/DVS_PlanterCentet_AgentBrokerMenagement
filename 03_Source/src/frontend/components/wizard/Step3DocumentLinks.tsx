'use client';

import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Link2,
  Plus,
  Trash2,
  FolderPlus,
  ExternalLink,
  AlertCircle,
  CheckCircle2,
  Info,
} from 'lucide-react';
import { DocumentLinkDto, DocumentLinkGroupDto } from '../../types/domain';
import { countDocumentLinks, isValidDocumentUrl } from '../../services/displayLabels';

export const DEFAULT_LINK_HEADER = 'เอกสารแนบ';

const newId = (p: string) => `${p}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;

export const createDefaultDocumentLinks = (): DocumentLinkGroupDto[] => [
  { id: 'grp-default', header: DEFAULT_LINK_HEADER, links: [{ id: newId('lnk'), title: '', url: '' }] },
];

/** ปัญหาที่ทำให้ไปขั้นถัดไปไม่ได้ */
export const getDocumentLinkIssues = (groups: DocumentLinkGroupDto[]): string[] => {
  const issues: string[] = [];
  if (countDocumentLinks(groups) === 0) issues.push('ต้องวางลิงก์เอกสารอย่างน้อย 1 ลิงก์');
  groups.forEach((g, gi) => {
    if (gi > 0 && !g.header.trim()) issues.push(`หัวข้อเอกสารลำดับที่ ${gi + 1} ยังไม่ได้ตั้งชื่อ`);
    g.links.forEach((l, li) => {
      if (l.url.trim() !== '' && !isValidDocumentUrl(l.url)) {
        issues.push(`${g.header || `หัวข้อที่ ${gi + 1}`} ลิงก์ที่ ${li + 1}: ต้องขึ้นต้นด้วย https://`);
      }
    });
  });
  return issues;
};

interface Props {
  documentLinks: DocumentLinkGroupDto[];
  setDocumentLinks: React.Dispatch<React.SetStateAction<DocumentLinkGroupDto[]>>;
  onBack: () => void;
  onNext: () => void;
}

export const Step3DocumentLinks: React.FC<Props> = ({
  documentLinks,
  setDocumentLinks,
  onBack,
  onNext,
}) => {
  const issues = getDocumentLinkIssues(documentLinks);
  const total = countDocumentLinks(documentLinks);

  const updateGroup = (gid: string, fn: (g: DocumentLinkGroupDto) => DocumentLinkGroupDto) =>
    setDocumentLinks((prev) => prev.map((g) => (g.id === gid ? fn(g) : g)));

  const updateLink = (gid: string, lid: string, patch: Partial<DocumentLinkDto>) =>
    updateGroup(gid, (g) => ({ ...g, links: g.links.map((l) => (l.id === lid ? { ...l, ...patch } : l)) }));

  const addLink = (gid: string) =>
    updateGroup(gid, (g) => ({ ...g, links: [...g.links, { id: newId('lnk'), title: '', url: '' }] }));

  const removeLink = (gid: string, lid: string) =>
    updateGroup(gid, (g) => ({ ...g, links: g.links.filter((l) => l.id !== lid) }));

  const addGroup = () =>
    setDocumentLinks((prev) => [
      ...prev,
      { id: newId('grp'), header: '', links: [{ id: newId('lnk'), title: '', url: '' }] },
    ]);

  const removeGroup = (gid: string) => setDocumentLinks((prev) => prev.filter((g) => g.id !== gid));

  return (
    <div className="space-y-5">
      <div className="deves-card p-5 space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-[#DEE2E6]">
          <div className="flex items-center space-x-2 text-[#012169]">
            <Link2 className="w-4 h-4" />
            <h4 className="text-xs font-bold text-[#212529]">เอกสารแนบประกอบการพิจารณา (วางลิงก์)</h4>
          </div>
          <span className="text-[11px] font-mono text-[#6C757D]">{total} ลิงก์</span>
        </div>

        <div className="rounded-lg border border-[#BEE5EB] bg-[#D1ECF1] px-3 py-2 flex items-start space-x-2">
          <Info className="w-3.5 h-3.5 text-[#0C5460] flex-shrink-0 mt-0.5" />
          <p className="text-[11px] text-[#0C5460] leading-snug">
            วางลิงก์เอกสารที่จัดเก็บไว้ เช่น SharePoint ขององค์กร ลิงก์ต้องขึ้นต้นด้วย https://
            และผู้ตรวจต้องมีสิทธิ์เปิดได้ เพิ่มหัวข้อเอกสารอื่นได้ด้วยปุ่ม &quot;เพิ่มหัวข้อเอกสาร&quot;
          </p>
        </div>

        {documentLinks.map((g, gi) => {
          const isDefault = gi === 0;
          return (
            <div key={g.id} className="rounded-xl border border-[#DEE2E6] p-4 space-y-3">
              {/* หัวข้อกลุ่ม */}
              <div className="flex items-end gap-3">
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-[#212529] mb-1">
                    หัวข้อเอกสาร {!isDefault && <span className="text-red-500">*</span>}
                  </label>
                  {isDefault ? (
                    <div className="deves-input bg-[#F8F9FA] font-bold text-[#012169] flex items-center">
                      {DEFAULT_LINK_HEADER}
                    </div>
                  ) : (
                    <input
                      type="text"
                      value={g.header}
                      onChange={(e) => updateGroup(g.id, (x) => ({ ...x, header: e.target.value }))}
                      placeholder="เช่น เอกสารผู้ค้ำประกัน, เอกสารหลักทรัพย์"
                      className="deves-input"
                    />
                  )}
                </div>
                {!isDefault && (
                  <button
                    type="button"
                    onClick={() => removeGroup(g.id)}
                    className="h-[38px] px-3 rounded-lg text-xs font-semibold text-red-700 bg-red-50 border border-red-200 hover:bg-red-100 inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>ลบหัวข้อ</span>
                  </button>
                )}
              </div>

              {/* ลิงก์ในกลุ่ม */}
              <div className="space-y-2">
                {g.links.map((l, li) => {
                  const hasUrl = l.url.trim() !== '';
                  const valid = isValidDocumentUrl(l.url);
                  return (
                    <div key={l.id} className="grid grid-cols-1 md:grid-cols-12 gap-2 items-start">
                      <div className="md:col-span-4">
                        {li === 0 && (
                          <label className="block text-[11px] font-semibold text-[#6C757D] mb-1">
                            ชื่อเอกสาร (ไม่บังคับ)
                          </label>
                        )}
                        <input
                          type="text"
                          value={l.title || ''}
                          onChange={(e) => updateLink(g.id, l.id, { title: e.target.value })}
                          placeholder={`เอกสาร ${li + 1}`}
                          className="deves-input"
                        />
                      </div>
                      <div className="md:col-span-6">
                        {li === 0 && (
                          <label className="block text-[11px] font-semibold text-[#6C757D] mb-1">
                            ลิงก์เอกสาร (URL) {isDefault && <span className="text-red-500">*</span>}
                          </label>
                        )}
                        <div className="relative">
                          <input
                            type="url"
                            value={l.url}
                            onChange={(e) => updateLink(g.id, l.id, { url: e.target.value })}
                            placeholder="https://dvsins.sharepoint.com/sites/.../เอกสาร.pdf"
                            className={`deves-input font-mono pr-8 ${
                              hasUrl ? (valid ? 'border-green-500' : 'border-red-500') : ''
                            }`}
                          />
                          {hasUrl && (
                            <span className="absolute right-2.5 top-1/2 -translate-y-1/2">
                              {valid ? (
                                <CheckCircle2 className="w-4 h-4 text-green-600" />
                              ) : (
                                <AlertCircle className="w-4 h-4 text-red-600" />
                              )}
                            </span>
                          )}
                        </div>
                        {hasUrl && !valid && (
                          <p className="text-[10px] text-red-600 mt-1">ลิงก์ต้องขึ้นต้นด้วย https://</p>
                        )}
                      </div>
                      <div className={`md:col-span-2 flex gap-1.5 ${li === 0 ? 'md:pt-[22px]' : ''}`}>
                        <a
                          href={valid ? l.url : undefined}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-disabled={!valid}
                          title="เปิดลิงก์ในแท็บใหม่"
                          className={`h-[38px] w-[38px] rounded-lg border inline-flex items-center justify-center ${
                            valid
                              ? 'border-[#012169] text-[#012169] hover:bg-[#012169]/5'
                              : 'border-[#DEE2E6] text-gray-300 pointer-events-none'
                          }`}
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                        <button
                          type="button"
                          onClick={() => removeLink(g.id, l.id)}
                          disabled={g.links.length <= 1}
                          title="ลบลิงก์"
                          className="h-[38px] w-[38px] rounded-lg border border-[#DEE2E6] text-red-600 hover:bg-red-50 inline-flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => addLink(g.id)}
                className="text-xs font-semibold text-[#012169] inline-flex items-center gap-1 hover:underline"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>เพิ่มลิงก์ในหัวข้อนี้</span>
              </button>
            </div>
          );
        })}

        <button
          type="button"
          onClick={addGroup}
          className="w-full py-2.5 rounded-xl border-2 border-dashed border-[#DEE2E6] text-xs font-semibold text-[#012169] hover:border-[#012169] hover:bg-[#012169]/5 inline-flex items-center justify-center gap-1.5 transition-colors"
        >
          <FolderPlus className="w-4 h-4" />
          <span>เพิ่มหัวข้อเอกสาร</span>
        </button>

        {issues.length > 0 && (
          <div className="rounded-lg border border-[#FFEEBA] bg-[#FFF3CD] px-3 py-2.5">
            <ul className="text-[11px] text-[#856404] leading-relaxed list-disc list-inside">
              {issues.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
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
          disabled={issues.length > 0}
          className="btn-primary flex items-center space-x-2 text-xs disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <span>ถัดไป: ตรวจสอบและยื่นใบสมัคร</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
