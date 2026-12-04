'use client';

import React, { useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Send } from 'lucide-react';
import { apiClient } from '../../services/apiClient';
import { useToast } from '../../context/ToastContext';
import { fmtDateTh, todayIso } from '../../services/displayLabels';

interface Props {
  applicationId: string;
  /** วันที่ที่บันทึกไว้แล้ว (YYYY-MM-DD) */
  value?: string;
  /** กรอกได้หรือไม่ (เฉพาะช่วงที่ สนญ. ตรวจรับ) */
  editable: boolean;
  onSaved: () => void;
}

/** สนญ. ตรวจรับ: บันทึกวันที่ BU ส่งงาน (เอกสารตัวจริง) ให้ PM */
export const BuSentToPmField: React.FC<Props> = ({ applicationId, value, editable, onSaved }) => {
  const { showToast } = useToast();
  const [date, setDate] = useState(value || '');

  useEffect(() => {
    setDate(value || '');
  }, [value, applicationId]);

  const mutation = useMutation({
    mutationFn: () => apiClient.recordBuSentToPm(applicationId, date),
    onSuccess: () => {
      onSaved();
      showToast({ type: 'success', title: 'บันทึกวันที่ BU ส่งงานให้ PM แล้ว', message: fmtDateTh(date) });
    },
    onError: (err: Error) => showToast({ type: 'error', title: 'บันทึกไม่สำเร็จ', message: err.message }),
  });

  return (
    <div className="p-3 rounded-xl border border-[#DEE2E6] flex items-center gap-3 flex-wrap text-xs">
      <Send className="w-4 h-4 text-[#012169]" />
      <div>
        <span className="font-semibold text-[#212529] block">วันที่ BU ส่งงานให้ PM</span>
        <span className="text-[11px] text-[#6C757D]">วันที่ส่งเอกสารตัวจริงให้ฝ่ายบริหารจัดการเบี้ย</span>
      </div>
      <input
        type="date"
        max={todayIso()}
        value={date}
        onChange={(e) => setDate(e.target.value)}
        disabled={!editable}
        className="deves-input !h-8 !w-auto text-xs"
        aria-label="วันที่ BU ส่งงานให้ PM"
      />
      {editable && (
        <button
          type="button"
          onClick={() => mutation.mutate()}
          disabled={!date || date === value || mutation.isPending}
          className="btn-primary !h-8 text-xs disabled:opacity-50"
        >
          บันทึกวันที่
        </button>
      )}
      {!editable && !value && <span className="text-[11px] text-[#6C757D]">ยังไม่บันทึก</span>}
    </div>
  );
};
