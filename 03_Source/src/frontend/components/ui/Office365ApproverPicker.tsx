'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Users,
  Search,
  Check,
  X,
  Mail,
  Building,
  Plus,
  Send,
  Loader2,
  AlertCircle,
  Trash2,
  ArrowDown,
  UserCheck,
} from 'lucide-react';
import { apiClient } from '../../services/apiClient';
import { DirectoryUser, ApproverPickerSelection, ApproverStep } from '../../types/domain';

interface Office365ApproverPickerProps {
  value: ApproverPickerSelection;
  onChange: (value: ApproverPickerSelection) => void;
  onSubmitToTeams: () => void;
  isSubmitting?: boolean;
  canSubmit?: boolean;
  disabledReason?: string;
}

interface InternalStep {
  id: string;
  stepNumber: number;
  title: string;
  user: DirectoryUser | null;
  searchQuery: string;
  searchResults: DirectoryUser[];
  isDropdownOpen: boolean;
}

export const Office365ApproverPicker: React.FC<Office365ApproverPickerProps> = ({
  value,
  onChange,
  onSubmitToTeams,
  isSubmitting = false,
  canSubmit = true,
  disabledReason,
}) => {
  // Initialize steps from value or default to Step 1 & Step 2
  const [steps, setSteps] = useState<InternalStep[]>(() => {
    if (value.approvers && value.approvers.length > 0) {
      return value.approvers.map((s, idx) => ({
        id: `step-${idx + 1}-${Date.now()}`,
        stepNumber: idx + 1,
        title: s.title || `ผู้อนุมัติลำดับที่ ${idx + 1}`,
        user: s.user,
        searchQuery: '',
        searchResults: [],
        isDropdownOpen: false,
      }));
    }

    const initialSteps: InternalStep[] = [
      {
        id: 'step-1',
        stepNumber: 1,
        title: 'ผู้อนุมัติลำดับที่ 1 (ผู้จัดการฝ่าย / ผู้บังคับบัญชา)',
        user: value.approver1 || null,
        searchQuery: '',
        searchResults: [],
        isDropdownOpen: false,
      },
    ];

    if (value.isApprover2Required || value.approver2) {
      initialSteps.push({
        id: 'step-2',
        stepNumber: 2,
        title: 'ผู้อนุมัติลำดับที่ 2 (ผู้บริหารสายงาน / MD)',
        user: value.approver2 || null,
        searchQuery: '',
        searchResults: [],
        isDropdownOpen: false,
      });
    }

    return initialSteps;
  });

  const [ccInput, setCcInput] = useState('');
  const dropdownRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});

  // Sync internal steps to parent onChange
  const syncToParent = (updatedSteps: InternalStep[], updatedCc?: string[], updatedRemarks?: string) => {
    const approverSteps: ApproverStep[] = updatedSteps.map((s) => ({
      stepNumber: s.stepNumber,
      title: s.title,
      user: s.user,
    }));

    onChange({
      ...value,
      approvers: approverSteps,
      approver1: updatedSteps[0]?.user || null,
      approver2: updatedSteps[1]?.user || null,
      isApprover2Required: updatedSteps.length > 1,
      ccEmails: updatedCc !== undefined ? updatedCc : value.ccEmails,
      remarks: updatedRemarks !== undefined ? updatedRemarks : value.remarks,
    });
  };

  // Directory search per step
  const handleSearchChange = async (stepId: string, query: string) => {
    setSteps((prev) =>
      prev.map((s) =>
        s.id === stepId
          ? { ...s, searchQuery: query, isDropdownOpen: true }
          : s
      )
    );

    const list = await apiClient.searchDirectoryUsers(query);
    setSteps((prev) =>
      prev.map((s) =>
        s.id === stepId ? { ...s, searchResults: list } : s
      )
    );
  };

  const handleSelectUser = (stepId: string, user: DirectoryUser) => {
    const updated = steps.map((s) =>
      s.id === stepId
        ? { ...s, user, searchQuery: '', searchResults: [], isDropdownOpen: false }
        : s
    );
    setSteps(updated);
    syncToParent(updated);
  };

  const handleClearUser = (stepId: string) => {
    const updated = steps.map((s) =>
      s.id === stepId
        ? { ...s, user: null, searchQuery: '', searchResults: [], isDropdownOpen: false }
        : s
    );
    setSteps(updated);
    syncToParent(updated);
  };

  const handleAddStep = () => {
    const nextNumber = steps.length + 1;
    const newStep: InternalStep = {
      id: `step-${nextNumber}-${Date.now()}`,
      stepNumber: nextNumber,
      title: `ผู้อนุมัติลำดับที่ ${nextNumber} (ผู้มีอำนาจลงนาม)`,
      user: null,
      searchQuery: '',
      searchResults: [],
      isDropdownOpen: false,
    };
    const updated = [...steps, newStep];
    setSteps(updated);
    syncToParent(updated);
  };

  const handleRemoveStep = (stepId: string) => {
    if (steps.length <= 1) return; // Keep at least 1 step
    const remaining = steps.filter((s) => s.id !== stepId);
    const renumbered = remaining.map((s, idx) => ({
      ...s,
      stepNumber: idx + 1,
      title: idx === 0 ? 'ผู้อนุมัติลำดับที่ 1 (ผู้จัดการฝ่าย / ผู้บังคับบัญชา)' : `ผู้อนุมัติลำดับที่ ${idx + 1} (ผู้มีอำนาจลงนาม)`,
    }));
    setSteps(renumbered);
    syncToParent(renumbered);
  };

  // CC Handlers
  const handleAddCc = () => {
    const trimmed = ccInput.trim().toLowerCase();
    if (trimmed && trimmed.includes('@') && !(value.ccEmails || []).includes(trimmed)) {
      const updatedCc = [...(value.ccEmails || []), trimmed];
      syncToParent(steps, updatedCc);
      setCcInput('');
    }
  };

  const handleRemoveCc = (emailToRemove: string) => {
    const updatedCc = (value.ccEmails || []).filter((e) => e !== emailToRemove);
    syncToParent(steps, updatedCc);
  };

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      let isInsideAny = false;
      Object.values(dropdownRefs.current).forEach((ref) => {
        if (ref && ref.contains(e.target as Node)) {
          isInsideAny = true;
        }
      });
      if (!isInsideAny) {
        setSteps((prev) => prev.map((s) => ({ ...s, isDropdownOpen: false })));
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Validate form readiness (all configured steps must have an assigned approver)
  const allStepsAssigned = steps.every((s) => Boolean(s.user));
  const isFormReady = allStepsAssigned && canSubmit && !isSubmitting;

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-6">
      {/* Title */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-200">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center font-semibold">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              กำหนดผู้ลงนามและการแจ้งเตือน (Office 365 / Active Directory)
            </h3>
            <p className="text-xs text-slate-500">
              กำหนดลำดับสายการอนุมัติและค้นหาผู้บริหารจาก Active Directory / LDAP เพื่อส่งคำขอพิจารณาอนุมัติผ่าน Microsoft Teams
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleAddStep}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>เพิ่มลำดับผู้อนุมัติถัดไป</span>
        </button>
      </div>

      {/* Dynamic Approver Sequence */}
      <div className="space-y-4">
        {steps.map((step, idx) => (
          <div key={step.id} className="relative">
            {/* Step Arrow Divider */}
            {idx > 0 && (
              <div className="flex items-center justify-center -my-2 relative z-10">
                <div className="w-6 h-6 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400">
                  <ArrowDown className="w-3.5 h-3.5" />
                </div>
              </div>
            )}

            <div
              className="p-4 bg-slate-50/80 rounded-xl border border-slate-200 space-y-2 relative"
              ref={(el) => {
                dropdownRefs.current[step.id] = el;
              }}
            >
              {/* Step Header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs font-bold">
                    {step.stepNumber}
                  </span>
                  <label className="text-xs font-semibold text-slate-800">
                    {step.title} {step.stepNumber === 1 && <span className="text-rose-500">*</span>}
                  </label>
                </div>

                {steps.length > 1 && step.stepNumber > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveStep(step.id)}
                    className="text-xs text-rose-600 hover:text-rose-700 flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>ลบลำดับ</span>
                  </button>
                )}
              </div>

              {/* Step User Selection / Input */}
              {step.user ? (
                <div className="flex items-center justify-between p-3 bg-white border border-blue-200 rounded-lg shadow-2xs">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-blue-600 text-white flex items-center justify-center font-semibold text-sm">
                      {step.user.displayNameTh.charAt(0) || 'U'}
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-slate-900">{step.user.displayNameTh}</div>
                      <div className="text-xs text-slate-500 flex items-center gap-2">
                        <span className="flex items-center gap-1">
                          <Mail className="w-3 h-3 text-slate-400" />
                          {step.user.email}
                        </span>
                        <span>•</span>
                        <span>{step.user.jobTitle}</span>
                        <span>•</span>
                        <span>{step.user.department}</span>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleClearUser(step.id)}
                    className="text-slate-400 hover:text-rose-600 p-1"
                    title="เปลี่ยนผู้อนุมัติ"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="relative">
                  <div className="relative">
                    <input
                      type="text"
                      placeholder={`พิมพ์ค้นหาชื่อภาษาไทย, อังกฤษ, อีเมล หรือตำแหน่งจาก AD สำหรับลำดับที่ ${step.stepNumber}...`}
                      value={step.searchQuery}
                      onChange={(e) => handleSearchChange(step.id, e.target.value)}
                      onFocus={() => {
                        setSteps((prev) =>
                          prev.map((s) => (s.id === step.id ? { ...s, isDropdownOpen: true } : s))
                        );
                        if (!step.searchQuery) {
                          handleSearchChange(step.id, '');
                        }
                      }}
                      className="w-full text-xs pl-9 pr-3 py-2.5 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-normal"
                    />
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  </div>

                  {step.isDropdownOpen && (
                    <div className="absolute z-30 mt-1 w-full bg-white border border-slate-200 rounded-lg shadow-lg max-h-56 overflow-y-auto">
                      {step.searchResults.length === 0 ? (
                        <div className="p-3 text-xs text-slate-400 text-center">ไม่พบรายชื่อในไดเรกทอรี</div>
                      ) : (
                        step.searchResults.map((user) => (
                          <div
                            key={user.id}
                            onClick={() => handleSelectUser(step.id, user)}
                            className="p-2.5 hover:bg-slate-50 cursor-pointer border-b border-slate-100 last:border-b-0 flex items-center justify-between"
                          >
                            <div>
                              <div className="text-xs font-medium text-slate-800">{user.displayNameTh}</div>
                              <div className="text-[11px] text-slate-500">
                                {user.email} • {user.jobTitle} • {user.department}
                              </div>
                            </div>
                            {user.isExecutive && (
                              <span className="text-[10px] bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded font-medium">
                                ผู้บริหาร
                              </span>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* CC List & Remarks */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-slate-100">
        {/* CC Emails */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-700">
            อีเมลสำหรับแจ้งเตือนสำเนา (CC Notification List)
          </label>
          <div className="flex gap-2">
            <input
              type="email"
              placeholder="กรอกอีเมลแล้วกดเพิ่ม เช่น branch.manager@deves.co.th"
              value={ccInput}
              onChange={(e) => setCcInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddCc();
                }
              }}
              className="flex-1 text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="button"
              onClick={handleAddCc}
              className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-medium flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              เพิ่ม
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5 pt-1">
            {(value.ccEmails || []).map((email) => (
              <span
                key={email}
                className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 text-slate-700 rounded-md text-xs font-mono"
              >
                {email}
                <button
                  type="button"
                  onClick={() => handleRemoveCc(email)}
                  className="hover:text-rose-600"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        </div>

        {/* Remarks */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-700">
            หมายเหตุหรือข้อความเพิ่มเติมถึงผู้อนุมัติ (Remarks)
          </label>
          <textarea
            rows={2}
            placeholder="ระบุข้อความประกอบการพิจารณา (จะแสดงบน Teams Adaptive Card)..."
            value={value.remarks}
            onChange={(e) => {
              const updatedRemarks = e.target.value;
              onChange({ ...value, remarks: updatedRemarks });
            }}
            className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Action Submit Button */}
      <div className="pt-4 border-t border-slate-200 flex items-center justify-between flex-wrap gap-3">
        <div>
          {!canSubmit && disabledReason && (
            <div className="flex items-center gap-1.5 text-xs text-amber-600">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{disabledReason}</span>
            </div>
          )}
          {!allStepsAssigned && (
            <div className="text-xs text-slate-400">
              * กรุณาระบุรายชื่อผู้อนุมัติให้ครบทุกขั้นตอนที่กำหนดเพื่อเปิดใช้งานปุ่มส่งคำขอเข้า Teams
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onSubmitToTeams}
          disabled={!isFormReady}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSubmitting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Send className="w-4 h-4" />
          )}
          <span>{isSubmitting ? 'กำลังส่งคำขอเข้า Teams...' : 'ส่งขออนุมัติผ่าน Microsoft Teams'}</span>
        </button>
      </div>
    </div>
  );
};
