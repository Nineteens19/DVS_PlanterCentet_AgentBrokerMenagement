'use client';

import React from 'react';
import { ExternalLink, FolderOpen, Link2 } from 'lucide-react';
import { DocumentLinkGroupDto } from '../../types/domain';
import { filledLinkGroups } from '../../services/displayLabels';

interface DocumentLinksViewProps {
  groups?: DocumentLinkGroupDto[];
  /** ข้อความเมื่อไม่มีลิงก์ */
  emptyText?: string;
  compact?: boolean;
}

/** แสดงลิงก์เอกสารแนบแบบอ่านอย่างเดียว จัดกลุ่มตามหัวข้อ */
export const DocumentLinksView: React.FC<DocumentLinksViewProps> = ({
  groups,
  emptyText = 'ไม่มีลิงก์เอกสารแนบ',
  compact = false,
}) => {
  const visible = filledLinkGroups(groups);

  if (visible.length === 0) {
    return <p className="text-xs text-[#6C757D] italic">{emptyText}</p>;
  }

  return (
    <div className={compact ? 'space-y-2' : 'space-y-3'}>
      {visible.map((g) => (
        <div key={g.id} className="space-y-1.5">
          <div className="flex items-center space-x-1.5 text-[11px] font-bold text-[#012169]">
            <FolderOpen className="w-3.5 h-3.5" />
            <span>{g.header || 'เอกสารแนบ'}</span>
            <span className="font-normal text-[#6C757D]">({g.links.length} ลิงก์)</span>
          </div>
          <div className="space-y-1">
            {g.links.map((l, i) => (
              <a
                key={l.id}
                href={l.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#F8F9FA] border border-[#DEE2E6] hover:border-[#012169] hover:bg-blue-50/40 transition-colors text-xs group"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Link2 className="w-3.5 h-3.5 text-[#012169] flex-shrink-0" />
                  <div className="min-w-0">
                    <span className="font-semibold text-[#212529] block truncate">
                      {l.title?.trim() || `เอกสาร ${i + 1}`}
                    </span>
                    <span className="text-[10px] text-[#6C757D] font-mono block truncate">{l.url}</span>
                  </div>
                </div>
                <span className="flex items-center gap-1 text-[11px] font-semibold text-[#012169] flex-shrink-0 group-hover:underline">
                  <span>เปิดเอกสาร</span>
                  <ExternalLink className="w-3 h-3" />
                </span>
              </a>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};
