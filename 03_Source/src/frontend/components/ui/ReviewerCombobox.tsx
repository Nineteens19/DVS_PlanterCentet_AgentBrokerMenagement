'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Search, X } from 'lucide-react';
import { ResponsibleReviewerDto } from '../../types/domain';

/** Dropdown ค้นหาได้ (พิมพ์กรองตามชื่อ/ตำแหน่ง/อีเมล) */
export const ReviewerCombobox: React.FC<{
  value?: ResponsibleReviewerDto;
  options: ResponsibleReviewerDto[];
  onChange: (r: ResponsibleReviewerDto | undefined) => void;
  disabled?: boolean;
  /** แสดงปุ่ม X ล้างค่า (ค่าเริ่มต้น true) */
  clearable?: boolean;
}> = ({ value, options, onChange, disabled = false, clearable = true }) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const q = query.trim().toLowerCase();
  const filtered = q
    ? options.filter((r) => `${r.name} ${r.position} ${r.email}`.toLowerCase().includes(q))
    : options;
  const display = open ? query : value ? `${value.name} (${value.position})` : '';

  return (
    <div className="relative" ref={ref}>
      <input
        type="text"
        className="deves-input pr-8"
        aria-label="ผู้รับผิดชอบ"
        placeholder="-- พิมพ์ค้นหาหรือเลือกผู้รับผิดชอบ --"
        value={display}
        disabled={disabled}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
      />
      {value && clearable ? (
        <button
          type="button"
          aria-label="ล้างค่า"
          onClick={() => {
            onChange(undefined);
            setQuery('');
          }}
          className="absolute right-2 top-2.5 text-[#6C757D] hover:text-red-600"
        >
          <X className="w-4 h-4" />
        </button>
      ) : (
        <Search className="w-4 h-4 text-[#6C757D] absolute right-2 top-2.5 pointer-events-none" />
      )}
      {open && (
        <div className="absolute z-30 mt-1 w-full bg-white border border-[#DEE2E6] rounded-lg shadow-lg max-h-56 overflow-y-auto">
          {filtered.length === 0 ? (
            <div className="p-3 text-xs text-[#6C757D] text-center">ไม่พบรายชื่อ</div>
          ) : (
            filtered.map((r) => (
              <div
                key={r.id}
                onClick={() => {
                  onChange(r);
                  setOpen(false);
                  setQuery('');
                }}
                className={`px-3 py-2 text-xs cursor-pointer hover:bg-slate-50 border-b border-slate-100 last:border-b-0 ${
                  value?.id === r.id ? 'bg-blue-50' : ''
                }`}
              >
                <div className="font-medium text-[#212529]">{r.name}</div>
                <div className="text-[11px] text-[#6C757D]">
                  {r.position} • {r.email}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
