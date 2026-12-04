'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, PRESET_PERSONAS } from '../../context/AuthContext';
import { LdapDevesLookupTrace } from '../../types/domain';
import { VISIBILITY_SCOPE_LABELS_TH } from '../../services/displayLabels';
import {
  Users,
  ShieldCheck,
  CheckCircle2,
  Award,
  FileSpreadsheet,
  Lock,
  ArrowRight,
  LogIn,
  KeyRound,
  UserCheck,
  Database,
  Server,
} from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const { roleMatrix, lastLookupTrace, loginAsPersona, loginByLdapUsername } = useAuth();

  const [username, setUsername] = useState('branch.bangrak.a');
  const [password, setPassword] = useState('••••••••');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [activeTrace, setActiveTrace] = useState<LdapDevesLookupTrace>(lastLookupTrace);

  const cards: {
    personaKey: string;
    title: string;
    desc: string;
    ldapDept: string;
    devesBranch: string;
    icon: React.ReactNode;
    color: string;
  }[] = [
    {
      personaKey: 'branch_officer',
      title: 'BU สาขาบางรัก (User A)',
      desc: 'ค่าเริ่มต้น: งานใครงานมัน (OwnOnly) เว้นแต่ Admin เปิดสิทธิ์สาขา',
      ldapDept: 'สายงานขาย 1 (LDAP)',
      devesBranch: 'สาขา 005 (DEVES Master)',
      icon: <Users className="w-5 h-5 text-primary" />,
      color: 'border-blue-200 hover:border-primary hover:bg-blue-50/50',
    },
    {
      personaKey: 'branch_bangrak_b',
      title: 'BU สาขาบางรัก (User B)',
      desc: 'ทดสอบเปรียบเทียบ OwnOnly vs SameBranchAllowed ภายในสาขา 005',
      ldapDept: 'สายงานขาย 1 (LDAP)',
      devesBranch: 'สาขา 005 (DEVES Master)',
      icon: <Users className="w-5 h-5 text-sky-700" />,
      color: 'border-sky-200 hover:border-sky-600 hover:bg-sky-50/50',
    },
    {
      personaKey: 'branch_chiangmai',
      title: 'BU สาขาเชียงใหม่ (012)',
      desc: 'สังกัดสายงานขาย 2 ใช้ทดสอบการแยกขอบเขตสาขา/ฝ่าย',
      ldapDept: 'สายงานขาย 2 (LDAP)',
      devesBranch: 'สาขา 012 (DEVES Master)',
      icon: <Users className="w-5 h-5 text-cyan-700" />,
      color: 'border-cyan-200 hover:border-cyan-600 hover:bg-cyan-50/50',
    },
    {
      personaKey: 'ho_reviewer',
      title: 'BU สนญ. (ฝ่ายขาย 1)',
      desc: 'เห็นงานทั้งหมดของฝ่าย 1 + สาขาลูกข่าย (001, 005, 5Q) และจัดการเคส Reject',
      ldapDept: 'สายงานขาย 1 (LDAP)',
      devesBranch: 'ไม่ต้องผูกสาขาเดี่ยว',
      icon: <ShieldCheck className="w-5 h-5 text-indigo-700" />,
      color: 'border-indigo-200 hover:border-indigo-600 hover:bg-indigo-50/50',
    },
    {
      personaKey: 'ho_dept2',
      title: 'BU สนญ. (ฝ่ายขาย 2)',
      desc: 'เห็นเฉพาะฝ่ายขาย 2 และสาขา 012, 10 (ไม่เห็นงานของฝ่าย 1)',
      ldapDept: 'สายงานขาย 2 (LDAP)',
      devesBranch: 'ไม่ต้องผูกสาขาเดี่ยว',
      icon: <ShieldCheck className="w-5 h-5 text-violet-700" />,
      color: 'border-violet-200 hover:border-violet-600 hover:bg-violet-50/50',
    },
    {
      personaKey: 'approver_md',
      title: 'MD (กรรมการผู้จัดการ)',
      desc: 'เห็นเฉพาะคำขอที่ส่งถึงคิวอนุมัติของตนเอง (รวมเคสขอลงนามเพิ่มเติม)',
      ldapDept: 'สำนัก MD (LDAP)',
      devesBranch: 'HQ / Queue Scope',
      icon: <CheckCircle2 className="w-5 h-5 text-purple-700" />,
      color: 'border-purple-200 hover:border-purple-600 hover:bg-purple-50/50',
    },
    {
      personaKey: 'premium_reviewer',
      title: 'ฝ่ายบริหารจัดการเบี้ย',
      desc: 'เปิด Agent/Source Auto (ยังไม่เริ่ม SLA) และยืนยันรหัสเดิมส่งต่อนิติกรรม',
      ldapDept: 'ฝ่ายเบี้ยฯ (LDAP)',
      devesBranch: 'HQ / Role Queue',
      icon: <Award className="w-5 h-5 text-teal-700" />,
      color: 'border-teal-200 hover:border-teal-600 hover:bg-teal-50/50',
    },
    {
      personaKey: 'auditor_legal',
      title: 'ฝ่ายนิติกรรมตรวจสอบสัญญา',
      desc: 'บันทึกวันรับเอกสารจริง (Start SLA) หรือ Reject แจ้งคู่ขนาน เบี้ย + สนญ.',
      ldapDept: 'ฝ่ายนิติกรรม (LDAP)',
      devesBranch: 'HQ / Role Queue',
      icon: <FileSpreadsheet className="w-5 h-5 text-green-700" />,
      color: 'border-green-200 hover:border-green-600 hover:bg-green-50/50',
    },
    {
      personaKey: 'admin',
      title: 'Admin จัดการ Role Matrix',
      desc: 'เปิด/ปิดสิทธิ์ในตาราง Role Matrix, กำหนดสิทธิ์สาขา และสร้าง Custom Role ใหม่',
      ldapDept: 'ฝ่าย IT / Security (LDAP)',
      devesBranch: 'HQ / Master Admin',
      icon: <Lock className="w-5 h-5 text-amber-700" />,
      color: 'border-amber-300 hover:border-amber-600 hover:bg-amber-50/60',
    },
  ];

  const customRoles = roleMatrix.roles.filter((r) => !r.isSystemCore);

  const runVisualLookupAndRedirect = (key: string, dest = '/') => {
    setIsLoggingIn(true);
    const trace = loginAsPersona(key);
    setActiveTrace(trace);
    const targetUser = PRESET_PERSONAS[key];
    if (targetUser) setUsername(targetUser.username);
    setTimeout(() => {
      router.push(dest);
    }, 350);
  };

  const handleStandardSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoggingIn(true);
    const trace = loginByLdapUsername(username);
    setActiveTrace(trace);
    setTimeout(() => {
      router.push('/');
    }, 350);
  };

  return (
    <div className="min-h-screen bg-[#001744] flex flex-col justify-center py-8 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="sm:mx-auto sm:w-full sm:max-w-6xl">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-secondary text-primary font-black text-2xl shadow-lg mb-3">
            DVS
          </div>
          <h1 className="text-2xl font-black text-white tracking-tight">
            ระบบบริหารจัดการตัวแทนและนายหน้า (P2026-009)
          </h1>
          <p className="text-xs text-gray-300 mt-1">
            LDAP AD Authentication (ฝ่าย) + DEVES Master DB Branch Mapping (สาขา) + Master Role Matrix
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden border border-gray-200 grid grid-cols-1 lg:grid-cols-12">
          {/* Left: Login Form + 3-Step Visual Lookup Pipeline */}
          <div className="lg:col-span-5 p-6 bg-gray-50/90 border-b lg:border-b-0 lg:border-r border-gray-200 flex flex-col justify-between space-y-5">
            <div>
              <div className="flex items-center space-x-2 text-primary pb-3 border-b border-gray-200 mb-4">
                <KeyRound className="w-5 h-5" />
                <h2 className="text-sm font-bold text-gray-900">เข้าสู่ระบบผ่าน LDAP AD (Sign In)</h2>
              </div>

              <form onSubmit={handleStandardSubmit} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    ชื่อผู้ใช้งาน AD (เช่น branch.bangrak.a, branch.bangrak.b, ho.dept1, md.executive)
                  </label>
                  <input
                    data-testid="login-username-input"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                    className="deves-input"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">รหัสผ่าน</label>
                  <input
                    data-testid="login-password-input"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="deves-input font-mono"
                  />
                </div>
                <button
                  data-testid="login-submit-button"
                  type="submit"
                  disabled={isLoggingIn}
                  className="w-full flex items-center justify-center space-x-2 py-2.5 px-4 rounded-lg text-xs font-bold text-white bg-primary hover:bg-primary-light shadow-md transition-all disabled:opacity-50"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{isLoggingIn ? 'กำลังตรวจสอบ LDAP & DEVES Master...' : 'เข้าสู่ระบบ'}</span>
                </button>
              </form>

              {/* Visual 3-Step Lookup Pipeline */}
              <div
                data-testid="ldap-deves-pipeline-card"
                className="mt-5 p-4 rounded-xl bg-white border border-blue-200 shadow-xs space-y-3"
              >
                <p className="text-xs font-bold text-[#012169] flex items-center space-x-1.5">
                  <Server className="w-4 h-4 text-blue-600" />
                  <span>ขั้นตอนจำลอง Identity & Scope Lookup Pipeline</span>
                </p>

                <div className="space-y-2 text-[11px]">
                  <div className="p-2.5 rounded-lg bg-blue-50 border border-blue-100">
                    <span className="font-bold text-blue-900">Step 1 — LDAP Active Directory:</span>
                    <div className="mt-0.5 text-gray-700">
                      User: <strong>{activeTrace.username}</strong> → Role:{' '}
                      <strong className="text-primary">{activeTrace.roleKey}</strong>
                      <br />
                      ฝ่าย (LDAP): <strong>{activeTrace.departmentNameTh}</strong> ({activeTrace.departmentCode})
                    </div>
                  </div>

                  <div
                    className={`p-2.5 rounded-lg border ${
                      activeTrace.requiresDevesMasterLookup
                        ? 'bg-amber-50 border-amber-200'
                        : 'bg-gray-50 border-gray-200 text-gray-500'
                    }`}
                  >
                    <span className="font-bold flex items-center space-x-1">
                      <Database className="w-3.5 h-3.5 text-amber-700" />
                      <span>Step 2 — DEVES Master DB Branch Lookup:</span>
                    </span>
                    <div className="mt-0.5">
                      {activeTrace.requiresDevesMasterLookup ? (
                        <span className="text-amber-900">
                          จับคู่สาขาสำเร็จ: <strong>{activeTrace.devesMasterBranchName}</strong> (Code:{' '}
                          {activeTrace.devesMasterBranchCode})
                        </span>
                      ) : (
                        <span>ไม่บังคับระบุสาขาเดี่ยว (ใช้ขอบเขตฝ่าย / คิวงานตามบทบาท)</span>
                      )}
                    </div>
                  </div>

                  <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900">
                    <span className="font-bold">Step 3 — Effective Visibility Scope:</span>
                    <div className="mt-0.5">
                      <strong>{activeTrace.effectiveScope}</strong> —{' '}
                      {VISIBILITY_SCOPE_LABELS_TH[activeTrace.effectiveScope] || activeTrace.effectiveScope}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-2 text-center">
              <span className="inline-flex items-center text-[11px] text-green-700 font-semibold bg-green-50 px-2.5 py-1 rounded-full border border-green-200">
                <ShieldCheck className="w-3.5 h-3.5 mr-1" />
                Zero-Trust Fail-Closed RBAC & Audit Trail
              </span>
            </div>
          </div>

          {/* Right: Personas + Sub-personas + Custom Roles */}
          <div className="lg:col-span-7 p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200">
              <div className="flex items-center space-x-2 text-primary">
                <UserCheck className="w-5 h-5 text-secondary fill-secondary" />
                <h2 className="text-sm font-bold text-gray-900">
                  เลือกบทบาทเพื่อทดสอบระบบ 5 Roles + Scope Variants
                </h2>
              </div>
              <span className="text-[11px] font-mono text-gray-500">
                {cards.length} Presets{customRoles.length > 0 ? ` + ${customRoles.length} Custom` : ''}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {cards.map((p) => (
                <button
                  key={p.personaKey}
                  data-testid={`login-persona-${p.personaKey}`}
                  type="button"
                  onClick={() =>
                    runVisualLookupAndRedirect(
                      p.personaKey,
                      p.personaKey === 'admin' ? '/admin/permissions' : '/'
                    )
                  }
                  className={`p-3 rounded-xl border text-left transition-all shadow-xs flex flex-col justify-between group ${p.color}`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="p-1.5 rounded-lg bg-white border border-gray-200 shadow-xs">
                        {p.icon}
                      </div>
                      <span className="text-[10px] font-medium text-gray-600 bg-gray-100 px-1.5 py-0.5 rounded">
                        {p.ldapDept}
                      </span>
                    </div>
                    <h3 className="text-xs font-bold text-gray-900 group-hover:text-primary">{p.title}</h3>
                    <p className="text-[11px] text-gray-500 mt-1 leading-snug">{p.desc}</p>
                    <p className="text-[10px] text-blue-700 mt-1 font-medium">{p.devesBranch}</p>
                  </div>
                  <div className="mt-2.5 pt-2 border-t border-gray-100 flex items-center justify-between text-[11px] font-bold text-primary">
                    <span>เข้าใช้งาน</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </div>
                </button>
              ))}

              {customRoles.map((cr) => (
                <button
                  key={cr.roleKey}
                  data-testid={`login-custom-role-${cr.roleKey}`}
                  type="button"
                  onClick={() => runVisualLookupAndRedirect(cr.roleKey, '/')}
                  className="p-3 rounded-xl border border-emerald-300 bg-emerald-50/40 hover:border-emerald-600 hover:bg-emerald-50 text-left transition-all shadow-xs flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded">
                        Custom Role
                      </span>
                      <span className="text-[10px] text-gray-500">{cr.defaultScope}</span>
                    </div>
                    <h3 className="text-xs font-bold text-gray-900">{cr.nameTh}</h3>
                    <p className="text-[11px] text-gray-500 mt-0.5 font-mono">{cr.roleKey}</p>
                  </div>
                  <div className="mt-2.5 pt-2 border-t border-emerald-100 flex items-center justify-between text-[11px] font-bold text-emerald-700">
                    <span>ทดลองใช้งาน Role นี้</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
