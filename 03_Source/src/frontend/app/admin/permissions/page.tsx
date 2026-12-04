'use client';

import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import {
  ALL_SYSTEM_CAPABILITIES,
  createCustomRole,
  deleteCustomRole,
  setBranchSharingPolicy,
  toggleRoleCapability,
  updateRoleVisibilityScope,
} from '../../../services/permissionMatrix';
import {
  CAPABILITY_LABELS_TH,
  LDAP_DEPARTMENT_CATALOG,
  VISIBILITY_SCOPE_LABELS_TH,
} from '../../../services/displayLabels';
import { DataVisibilityScope, SystemCapability } from '../../../types/domain';
import {
  Shield,
  Plus,
  Trash2,
  Lock,
  Building2,
  RotateCcw,
  CheckCircle2,
  Play,
  History,
} from 'lucide-react';

const SCOPE_OPTIONS: { value: DataVisibilityScope; label: string }[] = [
  { value: 'OwnOnly', label: 'OwnOnly — งานใครงานมัน' },
  { value: 'SameBranchAllowed', label: 'SameBranchAllowed — เห็นทั้งสาขาเดียวกัน' },
  { value: 'DepartmentHierarchy', label: 'DepartmentHierarchy — ฝ่าย + สาขาลูกข่าย' },
  { value: 'AssignedQueue', label: 'AssignedQueue — เฉพาะคิวตนเอง (MD)' },
  { value: 'Global', label: 'Global — เห็นทั้งระบบตามบทบาท' },
];

export default function AdminPermissionsPage() {
  const {
    currentUser,
    roleMatrix,
    canManageRoleMatrix,
    updateRoleMatrix,
    resetRoleMatrix,
    loginAsPersona,
  } = useAuth();
  const { showToast } = useToast();

  const [capGroup, setCapGroup] = useState<'all' | 'scope' | 'workflow' | 'legalAdmin'>('all');

  const CAPABILITY_SHORT_LABELS_TH: Record<SystemCapability, string> = {
    ViewWorklist: 'ดูรายการงาน',
    ViewSameBranch: 'ดูทั้งสาขา',
    CreateIntake: 'สร้างคำขอ',
    ReviewHeadOffice: 'ตรวจ สนญ.',
    TriageLegalReject: 'แก้ Reject',
    EscalateMdOptional: 'เสนอ MD เพิ่ม',
    ApproveMd: 'อนุมัติ MD',
    ProvisionAgentSource: 'เปิดรหัส Auto',
    ConfirmReworkToLegal: 'ยืนยัน Rework',
    VerifyLegalStartSla: 'เริ่มนับ SLA',
    RejectLegalPhysical: 'Reject นิติฯ',
    ViewSlaDashboard: 'ดู SLA',
    ManageRoleMatrix: 'ตั้งค่าสิทธิ์',
  };

  const CAPABILITY_GROUPS: Record<'all' | 'scope' | 'workflow' | 'legalAdmin', { label: string; caps: SystemCapability[] }> = {
    all: { label: 'ทั้งหมด (13)', caps: ALL_SYSTEM_CAPABILITIES },
    scope: {
      label: 'ดูงาน & สาขา',
      caps: ['ViewWorklist', 'ViewSameBranch', 'CreateIntake', 'ViewSlaDashboard'],
    },
    workflow: {
      label: 'สนญ. & MD',
      caps: ['ReviewHeadOffice', 'TriageLegalReject', 'EscalateMdOptional', 'ApproveMd'],
    },
    legalAdmin: {
      label: 'เบี้ย, นิติกรรม & Admin',
      caps: ['ProvisionAgentSource', 'ConfirmReworkToLegal', 'VerifyLegalStartSla', 'RejectLegalPhysical', 'ManageRoleMatrix'],
    },
  };
  const visibleCapabilities = CAPABILITY_GROUPS[capGroup].caps;

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [roleKey, setRoleKey] = useState('');
  const [nameTh, setNameTh] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [defaultScope, setDefaultScope] = useState<DataVisibilityScope>('SameBranchAllowed');
  const [selectedCaps, setSelectedCaps] = useState<Partial<Record<SystemCapability, boolean>>>({
    ViewWorklist: true,
    ViewSameBranch: true,
    ViewSlaDashboard: true,
  });

  const handleToggleCap = (rKey: string, cap: SystemCapability, nextVal: boolean) => {
    const next = toggleRoleCapability(roleMatrix, rKey, cap, nextVal, currentUser.fullName);
    updateRoleMatrix(next);
    showToast({ type: 'success', title: `อัปเดตสิทธิ์ ${cap} ของ ${rKey}` });
  };

  const handleScopeChange = (rKey: string, scope: DataVisibilityScope) => {
    const next = updateRoleVisibilityScope(roleMatrix, rKey, scope, currentUser.fullName);
    updateRoleMatrix(next);
    showToast({ type: 'success', title: `เปลี่ยนขอบเขตข้อมูลของ ${rKey} เป็น ${scope}` });
  };

  const handleBranchToggle = (branchCode: string, allow: boolean) => {
    const next = setBranchSharingPolicy(roleMatrix, branchCode, allow, currentUser.fullName);
    updateRoleMatrix(next);
    showToast({
      type: 'info',
      title: `สาขา ${branchCode}`,
      message: allow
        ? 'อนุญาตเห็นงานร่วมกันในสาขา (SameBranchAllowed)'
        : 'ปิดเหลือเฉพาะงานตนเอง (OwnOnly)',
    });
  };

  const handleCreateRole = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const next = createCustomRole(
        roleMatrix,
        {
          roleKey,
          nameTh,
          nameEn: nameEn || roleKey,
          defaultScope,
          capabilities: selectedCaps,
        },
        currentUser.fullName
      );
      updateRoleMatrix(next);
      showToast({ type: 'success', title: `สร้าง Role ใหม่ "${nameTh}" สำเร็จ` });
      setShowCreateModal(false);
      setRoleKey('');
      setNameTh('');
      setNameEn('');
    } catch (err: unknown) {
      showToast({
        type: 'error',
        title: 'ไม่สามารถสร้าง Role ได้',
        message: err instanceof Error ? err.message : undefined,
      });
    }
  };

  const handleDeleteRole = (rKey: string) => {
    try {
      const next = deleteCustomRole(roleMatrix, rKey, currentUser.fullName);
      updateRoleMatrix(next);
      showToast({ type: 'info', title: `ลบ Custom Role "${rKey}" สำเร็จ` });
    } catch (err: unknown) {
      showToast({
        type: 'error',
        title: 'ไม่สามารถลบ Core Role ได้',
        message: err instanceof Error ? err.message : undefined,
      });
    }
  };

  return (
    <div className="space-y-6">
        {/* Top Banner */}
        <div className="deves-card p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 border-l-4 border-l-[#012169]">
          <div>
            <h1 className="text-lg font-black text-[#012169] flex items-center space-x-2">
              <Shield className="w-5 h-5 text-amber-500" />
              <span>Master Setting Permission — Role Matrix Admin</span>
            </h1>
            <p className="text-xs text-gray-600 mt-1">
              กำหนดสิทธิ์เปิด/ปิดรายความสามารถของทุก Role, สร้าง Custom Role ใหม่ และควบคุมสิทธิ์มองเห็นงานภายในสาขาเดียวกันของ <strong>BU สาขา</strong> (OwnOnly default vs SameBranchAllowed)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="role-matrix-reset-button"
              onClick={() => {
                resetRoleMatrix();
                showToast({ type: 'info', title: 'รีเซ็ตตาราง Role Matrix เป็นค่าเริ่มต้นแล้ว' });
              }}
              className="flex items-center space-x-1.5 px-3 py-2 rounded-lg border border-gray-300 text-xs font-semibold text-gray-700 hover:bg-gray-50"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>รีเซ็ตค่าเริ่มต้น</span>
            </button>
            <button
              type="button"
              data-testid="role-matrix-create-button"
              onClick={() => setShowCreateModal(true)}
              className="flex items-center space-x-1.5 px-4 py-2 rounded-lg bg-[#012169] text-white text-xs font-bold hover:bg-blue-900 shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>+ สร้าง Role ใหม่</span>
            </button>
          </div>
        </div>

        {!canManageRoleMatrix && (
          <div
            data-testid="role-matrix-readonly-banner"
            className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center justify-between"
          >
            <span>
              คุณกำลังดูหน้านี้ในบทบาท <strong>{currentUser.roleDisplayName}</strong> — แนะนำสลับเป็น <strong>Admin สิทธิ์</strong> เพื่อจัดการตารางอย่างเต็มรูปแบบ (ยังสามารถทดลองแก้ไขในโหมด Demo ได้)
            </span>
            <button
              type="button"
              onClick={() => loginAsPersona('admin')}
              className="px-3 py-1 rounded bg-amber-600 text-white font-bold hover:bg-amber-700"
            >
              สลับเป็น Admin สิทธิ์
            </button>
          </div>
        )}

        {/* Section 1: Master Role Capability Matrix */}
        <div className="deves-card !p-0 overflow-hidden">
          <div className="px-5 py-3.5 bg-gray-50 border-b border-gray-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-gray-900">1. ตาราง Role Permission Matrix (เปิด/ปิดสิทธิ์ราย Role)</h2>
              <span className="text-[11px] text-gray-500 block mt-0.5">
                <Lock className="w-3 h-3 inline mr-1" />
                Core System Roles 6 บทบาทถูกล็อกไม่ให้ลบ (BR-RM-01) — กรองกลุ่มสิทธิ์ด้านขวาหรือเลื่อนตารางซ้าย-ขวาได้
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {(Object.keys(CAPABILITY_GROUPS) as Array<keyof typeof CAPABILITY_GROUPS>).map((gKey) => (
                <button
                  key={gKey}
                  type="button"
                  onClick={() => setCapGroup(gKey)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors whitespace-nowrap ${
                    capGroup === gKey
                      ? 'bg-[#012169] text-white border-[#012169]'
                      : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-100'
                  }`}
                >
                  {CAPABILITY_GROUPS[gKey].label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table data-testid="role-matrix-table" className="w-full text-xs divide-y divide-gray-200 border-collapse">
              <thead className="bg-[#012169] text-white">
                <tr>
                  <th className="px-3 py-3 text-left font-bold w-[215px] min-w-[205px]">
                    บทบาท (Role) &amp; ขอบเขตข้อมูล
                  </th>
                  {visibleCapabilities.map((cap) => (
                    <th
                      key={cap}
                      title={`${CAPABILITY_LABELS_TH[cap] || cap} (${cap})`}
                      className={`px-1 py-2.5 text-center font-semibold align-top ${
                        capGroup === 'all' ? 'w-[64px]' : 'min-w-[120px]'
                      }`}
                    >
                      <div className="leading-tight text-[11px] font-bold">
                        {capGroup === 'all'
                          ? CAPABILITY_SHORT_LABELS_TH[cap]
                          : CAPABILITY_LABELS_TH[cap] || cap}
                      </div>
                      {capGroup !== 'all' && (
                        <div className="text-[9px] font-mono text-amber-200 mt-0.5 break-all">{cap}</div>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {roleMatrix.roles.map((r) => (
                  <tr key={r.roleKey} data-testid={`role-row-${r.roleKey}`} className="hover:bg-blue-50/30">
                    <td className="px-3 py-2.5 bg-white border-r border-gray-100 align-top">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="font-bold text-gray-900 truncate">{r.nameTh}</span>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          {r.isSystemCore ? (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-gray-100 text-gray-600 font-medium">
                              Core
                            </span>
                          ) : (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold">
                              Custom
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="text-[10px] font-mono text-gray-400 truncate">{r.roleKey}</div>
                      <select
                        data-testid={`role-scope-select-${r.roleKey}`}
                        value={r.defaultScope}
                        onChange={(e) => handleScopeChange(r.roleKey, e.target.value as DataVisibilityScope)}
                        className="mt-1.5 w-full rounded border border-gray-300 px-1.5 py-1 text-[11px] bg-gray-50"
                      >
                        {SCOPE_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                      <div className="mt-1.5 flex items-center gap-1.5">
                        <button
                          type="button"
                          data-testid={`test-role-btn-${r.roleKey}`}
                          onClick={() => {
                            loginAsPersona(r.roleKey);
                            showToast({ type: 'success', title: `สลับใช้งานเป็นบทบาท "${r.nameTh}" แล้ว` });
                          }}
                          className="inline-flex items-center space-x-1 px-2 py-0.5 rounded bg-blue-50 text-blue-800 hover:bg-blue-100 text-[10px] font-semibold border border-blue-200"
                        >
                          <Play className="w-2.5 h-2.5" />
                          <span>ทดลองใช้</span>
                        </button>
                        {!r.isSystemCore && (
                          <button
                            type="button"
                            data-testid={`delete-role-btn-${r.roleKey}`}
                            onClick={() => handleDeleteRole(r.roleKey)}
                            className="inline-flex items-center space-x-1 px-2 py-0.5 rounded bg-red-50 text-red-700 hover:bg-red-100 text-[10px] font-semibold border border-red-200"
                          >
                            <Trash2 className="w-2.5 h-2.5" />
                            <span>ลบ</span>
                          </button>
                        )}
                      </div>
                    </td>

                    {visibleCapabilities.map((cap) => {
                      const checked = Boolean(r.capabilities[cap]);
                      return (
                        <td
                          key={cap}
                          title={`${r.nameTh}: ${CAPABILITY_LABELS_TH[cap] || cap} (${cap})`}
                          className="px-1 py-2.5 text-center align-middle"
                        >
                          <input
                            data-testid={`cap-toggle-${r.roleKey}-${cap}`}
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => handleToggleCap(r.roleKey, cap, e.target.checked)}
                            className="h-4 w-4 rounded border-gray-300 text-[#012169] focus:ring-[#012169] cursor-pointer"
                          />
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Section 2: BU Branch Visibility Grid + LDAP Department Mapping */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="deves-card p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-gray-100 pb-3">
              <h2 className="text-sm font-bold text-gray-900 flex items-center space-x-2">
                <Building2 className="w-4 h-4 text-[#012169] flex-shrink-0" />
                <span>2. การอนุญาตเห็นงานร่วมกันในสาขาเดียวกัน (BU สาขา)</span>
              </h2>
              <span className="text-[11px] px-2.5 py-1 rounded bg-blue-50 text-blue-800 font-semibold whitespace-nowrap flex-shrink-0">
                Default: OwnOnly (งานใครงานมัน)
              </span>
            </div>
            <p className="text-xs text-gray-500">
              ตามข้อกำหนด: เบื้องต้น <strong>BU สาขา</strong> เห็นเฉพาะงานตนเอง หากเปิดทั้ง <strong>สิทธิ์ Role (ViewSameBranch)</strong> และ <strong>สาขาเป้าหมาย</strong> ด้านล่าง เจ้าหน้าที่ในสาขาเดียวกันจะเห็นงานของกันและกันได้
            </p>
            <div className="space-y-2.5">
              {roleMatrix.branchPolicies.map((bp) => (
                <div
                  key={bp.branchCode}
                  data-testid={`branch-policy-row-${bp.branchCode}`}
                  className="p-3 rounded-lg border border-gray-200 flex items-center justify-between bg-gray-50/70"
                >
                  <div>
                    <p className="text-xs font-bold text-gray-900">
                      สาขา {bp.branchCode} — {bp.branchName}
                    </p>
                    <p className="text-[11px] text-gray-500">
                      สังกัด LDAP ฝ่าย: {bp.departmentNameTh} ({bp.departmentCode})
                    </p>
                  </div>
                  <label className="flex items-center space-x-2 cursor-pointer flex-shrink-0 ml-3">
                    <input
                      data-testid={`branch-sharing-toggle-${bp.branchCode}`}
                      type="checkbox"
                      checked={bp.sameBranchAllowed}
                      onChange={(e) => handleBranchToggle(bp.branchCode, e.target.checked)}
                      className="h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-600 flex-shrink-0"
                    />
                    <span
                      className={`text-[11px] font-bold px-2.5 py-1 rounded whitespace-nowrap ${
                        bp.sameBranchAllowed
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-gray-200 text-gray-700'
                      }`}
                    >
                      {bp.sameBranchAllowed ? 'เห็นร่วมกันทั้งสาขา' : 'เฉพาะงานตนเอง'}
                    </span>
                  </label>
                </div>
              ))}
            </div>
          </div>

          {/* LDAP <-> DEVES Reference + Audit Log */}
          <div className="space-y-6">
            <div className="deves-card p-5 space-y-3">
              <h2 className="text-sm font-bold text-gray-900 flex items-center space-x-2 border-b border-gray-100 pb-3">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>3. โครงสร้างอ้างอิง LDAP AD (ฝ่าย) ↔ DEVES Master DB (สาขา)</span>
              </h2>
              <div className="space-y-2">
                {LDAP_DEPARTMENT_CATALOG.map((dept) => (
                  <div key={dept.departmentCode} className="p-3 rounded-lg bg-blue-50/50 border border-blue-100 text-xs">
                    <div className="font-bold text-[#012169]">
                      {dept.departmentNameTh} ({dept.departmentCode})
                    </div>
                    <div className="text-[11px] text-gray-600 mt-1">
                      สาขาลูกข่ายภายใต้สังกัด สนญ.:{' '}
                      {dept.branches.map((b) => `${b.branchCode} ${b.branchName}`).join(', ')}
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-gray-500">
                {VISIBILITY_SCOPE_LABELS_TH.DepartmentHierarchy}
              </p>
            </div>

            <div className="deves-card p-5 space-y-3">
              <h2 className="text-sm font-bold text-gray-900 flex items-center space-x-2 border-b border-gray-100 pb-3">
                <History className="w-4 h-4 text-gray-600" />
                <span>ประวัติการแก้ไข Role Matrix ล่าสุด</span>
              </h2>
              <ul className="space-y-1.5 max-h-48 overflow-y-auto text-[11px]">
                {roleMatrix.auditLog.map((entry, idx) => (
                  <li key={`${entry.timestamp}-${idx}`} className="p-2 rounded bg-gray-50 border border-gray-100">
                    <span className="font-mono text-gray-400 mr-2">
                      {new Date(entry.timestamp).toLocaleTimeString('th-TH')}
                    </span>
                    <strong className="text-gray-800 mr-1">{entry.actor}:</strong>
                    <span className="text-gray-600">{entry.action}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

      {/* Create Custom Role Modal */}
      {showCreateModal && (
        <div
          data-testid="create-role-modal"
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <h3 className="text-base font-black text-[#012169]">สร้าง Role ใหม่ใน Master Role Matrix</h3>
            <form onSubmit={handleCreateRole} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Role Key (ภาษาอังกฤษ A-Z, _)</label>
                  <input
                    data-testid="create-role-key-input"
                    type="text"
                    required
                    value={roleKey}
                    onChange={(e) => setRoleKey(e.target.value)}
                    placeholder="เช่น BRANCH_AUDITOR"
                    className="deves-input font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Default Visibility Scope</label>
                  <select
                    data-testid="create-role-scope-select"
                    value={defaultScope}
                    onChange={(e) => setDefaultScope(e.target.value as DataVisibilityScope)}
                    className="deves-input"
                  >
                    {SCOPE_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">ชื่อบทบาท (ภาษาไทย)</label>
                  <input
                    data-testid="create-role-nameth-input"
                    type="text"
                    required
                    value={nameTh}
                    onChange={(e) => setNameTh(e.target.value)}
                    placeholder="เช่น ผู้ตรวจสอบประจำสาขา"
                    className="deves-input"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">ชื่อบทบาท (English)</label>
                  <input
                    data-testid="create-role-nameen-input"
                    type="text"
                    value={nameEn}
                    onChange={(e) => setNameEn(e.target.value)}
                    placeholder="Branch Auditor"
                    className="deves-input"
                  />
                </div>
              </div>

              <div>
                <p className="font-bold text-gray-800 mb-2">กำหนดสิทธิ์ใน Role Matrix:</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {ALL_SYSTEM_CAPABILITIES.map((cap) => (
                    <label
                      key={cap}
                      className="flex items-center space-x-2 p-2 rounded border border-gray-200 hover:bg-gray-50 cursor-pointer"
                    >
                      <input
                        data-testid={`create-role-cap-${cap}`}
                        type="checkbox"
                        checked={Boolean(selectedCaps[cap])}
                        onChange={(e) =>
                          setSelectedCaps((prev) => ({ ...prev, [cap]: e.target.checked }))
                        }
                        className="h-4 w-4 rounded text-[#012169]"
                      />
                      <span>{CAPABILITY_LABELS_TH[cap] || cap}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-lg border border-gray-300 font-semibold text-gray-700 hover:bg-gray-50"
                >
                  ยกเลิก
                </button>
                <button
                  data-testid="create-role-submit-btn"
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-[#012169] text-white font-bold hover:bg-blue-900"
                >
                  บันทึก Role ใหม่
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
