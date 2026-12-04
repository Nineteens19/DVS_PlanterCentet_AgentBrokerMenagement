'use client';

import React from 'react';
import { Lock } from 'lucide-react';
import { Option } from './masterData';

/** ป้ายกำกับ + ดาวบังคับกรอก + หมายเหตุใต้ช่อง */
interface ShellProps {
  label: string;
  required?: boolean;
  hint?: string;
  no?: number | string;
  className?: string;
  children: React.ReactNode;
}

export const FieldShell: React.FC<ShellProps> = ({
  label,
  required,
  hint,
  no,
  className = '',
  children,
}) => (
  <div className={className}>
    <label className="block text-xs font-semibold text-[#212529] mb-1">
      {no !== undefined && (
        <span className="text-[10px] font-mono text-[#6C757D] mr-1">{no}.</span>
      )}
      {label}
      {required && <span className="text-red-500 ml-0.5">*</span>}
    </label>
    {children}
    {hint && <p className="text-[10px] text-[#6C757D] mt-1 leading-snug">{hint}</p>}
  </div>
);

/** หัวข้อกลุ่มย่อยภายในแต่ละ section */
export const GroupHeading: React.FC<{ title: string; note?: string }> = ({ title, note }) => (
  <div className="pt-1 pb-2 border-b border-[#DEE2E6] mb-3">
    <h5 className="text-xs font-bold text-[#012169]">{title}</h5>
    {note && <p className="text-[10px] text-[#6C757D] mt-0.5">{note}</p>}
  </div>
);

interface TextProps {
  label: string;
  value?: string;
  onChange: (v: string) => void;
  required?: boolean;
  hint?: string;
  no?: number | string;
  placeholder?: string;
  maxLength?: number;
  mono?: boolean;
  digitsOnly?: boolean;
  type?: 'text' | 'tel' | 'email' | 'date';
  className?: string;
}

export const TextField: React.FC<TextProps> = ({
  label,
  value,
  onChange,
  required,
  hint,
  no,
  placeholder,
  maxLength,
  mono,
  digitsOnly,
  type = 'text',
  className,
}) => (
  <FieldShell label={label} required={required} hint={hint} no={no} className={className}>
    <input
      type={type}
      value={value || ''}
      maxLength={maxLength}
      placeholder={placeholder}
      onChange={(e) => onChange(digitsOnly ? e.target.value.replace(/\D/g, '') : e.target.value)}
      className={`deves-input ${mono ? 'font-mono' : ''}`}
    />
  </FieldShell>
);

interface NumberProps {
  label: string;
  value?: number;
  onChange: (v: number) => void;
  required?: boolean;
  hint?: string;
  no?: number | string;
  placeholder?: string;
  className?: string;
}

export const NumberField: React.FC<NumberProps> = ({
  label,
  value,
  onChange,
  required,
  hint,
  no,
  placeholder,
  className,
}) => (
  <FieldShell label={label} required={required} hint={hint} no={no} className={className}>
    <input
      type="text"
      inputMode="numeric"
      value={value === undefined || value === null ? '' : value.toLocaleString('th-TH')}
      placeholder={placeholder}
      onChange={(e) => {
        const digits = e.target.value.replace(/[^\d]/g, '');
        onChange(digits === '' ? 0 : parseInt(digits, 10));
      }}
      className="deves-input font-mono text-right"
    />
  </FieldShell>
);

interface SelectProps {
  label: string;
  value?: string;
  onChange: (v: string) => void;
  options: Option[];
  required?: boolean;
  hint?: string;
  no?: number | string;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

export const SelectField: React.FC<SelectProps> = ({
  label,
  value,
  onChange,
  options,
  required,
  hint,
  no,
  placeholder = '-- เลือก --',
  disabled,
  className,
}) => (
  <FieldShell label={label} required={required} hint={hint} no={no} className={className}>
    <select
      value={value || ''}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
      className={`deves-input ${disabled ? 'bg-[#F8F9FA] text-[#6C757D] cursor-not-allowed' : ''}`}
    >
      <option value="">{placeholder}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  </FieldShell>
);

/** ช่องที่ระบบกำหนดค่าให้เอง ผู้ใช้แก้ไม่ได้ (หมายเหตุ "ไม่ให้กรอก" / "auto") */
export const AutoField: React.FC<{
  label: string;
  value?: string;
  hint?: string;
  no?: number | string;
  required?: boolean;
  className?: string;
}> = ({ label, value, hint, no, required, className }) => (
  <FieldShell label={label} required={required} hint={hint} no={no} className={className}>
    <div className="relative">
      <input
        type="text"
        readOnly
        value={value || ''}
        placeholder="ระบบกำหนดอัตโนมัติ"
        className="deves-input bg-[#F8F9FA] text-[#6C757D] font-mono pr-8 cursor-not-allowed"
      />
      <Lock className="w-3.5 h-3.5 text-[#6C757D] absolute right-2.5 top-1/2 -translate-y-1/2" />
    </div>
  </FieldShell>
);

export const CheckboxField: React.FC<{
  label: string;
  checked?: boolean;
  onChange: (v: boolean) => void;
  no?: number | string;
  hint?: string;
  className?: string;
}> = ({ label, checked, onChange, no, hint, className }) => (
  <div className={className}>
    <label className="block text-xs font-semibold text-[#212529] mb-1">
      {no !== undefined && (
        <span className="text-[10px] font-mono text-[#6C757D] mr-1">{no}.</span>
      )}
      {label}
    </label>
    <label className="flex items-center h-[38px] space-x-2 cursor-pointer">
      <input
        type="checkbox"
        checked={Boolean(checked)}
        onChange={(e) => onChange(e.target.checked)}
        className="rounded border-[#DEE2E6] text-[#012169] focus:ring-[#012169] h-4 w-4"
      />
      <span className="text-xs text-[#212529]">{checked ? 'ใช่' : 'ไม่ใช่'}</span>
    </label>
    {hint && <p className="text-[10px] text-[#6C757D] mt-1">{hint}</p>}
  </div>
);

export const RadioField: React.FC<{
  label: string;
  value?: string;
  onChange: (v: string) => void;
  options: Option[];
  required?: boolean;
  no?: number | string;
  hint?: string;
  className?: string;
}> = ({ label, value, onChange, options, required, no, hint, className }) => (
  <FieldShell label={label} required={required} hint={hint} no={no} className={className}>
    <div className="flex items-center h-[38px] space-x-5">
      {options.map((o) => (
        <label key={o.value} className="flex items-center space-x-1.5 cursor-pointer">
          <input
            type="radio"
            checked={value === o.value}
            onChange={() => onChange(o.value)}
            className="border-[#DEE2E6] text-[#012169] focus:ring-[#012169] h-4 w-4"
          />
          <span className="text-xs text-[#212529]">{o.label}</span>
        </label>
      ))}
    </div>
  </FieldShell>
);

/** กล่องแจ้งเตือนรายการที่ยังกรอกไม่ครบ */
export const MissingFieldsNotice: React.FC<{ missing: string[] }> = ({ missing }) => {
  if (missing.length === 0) return null;
  return (
    <div className="rounded-lg border border-[#FFEEBA] bg-[#FFF3CD] px-3 py-2.5">
      <p className="text-[11px] font-bold text-[#856404] mb-1">
        ยังกรอกข้อมูลที่บังคับไม่ครบ ({missing.length} รายการ)
      </p>
      <ul className="text-[11px] text-[#856404] leading-relaxed list-disc list-inside">
        {missing.slice(0, 8).map((m) => (
          <li key={m}>{m}</li>
        ))}
        {missing.length > 8 && <li>และอีก {missing.length - 8} รายการ</li>}
      </ul>
    </div>
  );
};
