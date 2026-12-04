'use client';

import React from 'react';
import Link from 'next/link';
import { useAuth } from '../../context/AuthContext';
import { VISIBILITY_SCOPE_LABELS_TH } from '../../services/displayLabels';
import { Users, Shield, CheckCircle, Award, FileSpreadsheet, Lock, LogIn, SlidersHorizontal } from 'lucide-react';

export const PersonaSwitcherBar: React.FC = () => {
  const { currentUser, roleMatrix, effectiveScope, loginAsPersona } = useAuth();

  const corePersonas: { personaKey: string; title: string; icon: React.ReactNode }[] = [
    { personaKey: 'branch_officer', title: 'BU สาขา (005-A)', icon: <Users className="w-3.5 h-3.5" /> },
    { personaKey: 'branch_bangrak_b', title: 'BU สาขา (005-B)', icon: <Users className="w-3.5 h-3.5" /> },
    { personaKey: 'branch_chiangmai', title: 'BU สาขา (012-CM)', icon: <Users className="w-3.5 h-3.5" /> },
    { personaKey: 'ho_reviewer', title: 'BU สนญ. (ฝ่าย 1)', icon: <Shield className="w-3.5 h-3.5" /> },
    { personaKey: 'ho_dept2', title: 'BU สนญ. (ฝ่าย 2)', icon: <Shield className="w-3.5 h-3.5" /> },
    { personaKey: 'approver_md', title: 'MD', icon: <CheckCircle className="w-3.5 h-3.5" /> },
    { personaKey: 'premium_reviewer', title: 'เบี้ย', icon: <Award className="w-3.5 h-3.5" /> },
    { personaKey: 'auditor_legal', title: 'นิติกรรม', icon: <FileSpreadsheet className="w-3.5 h-3.5" /> },
    { personaKey: 'admin', title: 'Admin สิทธิ์', icon: <Lock className="w-3.5 h-3.5" /> },
  ];

  const customRoles = roleMatrix.roles.filter((r) => !r.isSystemCore);

  return (
    <div
      data-testid="persona-switcher-bar"
      className="bg-[#001744] text-white border-b border-[#FFCD00]/30 px-4 py-2 text-xs shadow-sm"
    >
      <div className="max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-block w-2 h-2 rounded-full bg-[#FFCD00]" />
          <span className="font-bold text-[#FFCD00] tracking-wide">
            สลับบทบาท 5 Roles + Test Scope:
          </span>
          <span
            data-testid="persona-scope-badge"
            className="px-2 py-0.5 rounded bg-white/15 text-[11px] text-amber-200 border border-white/10"
            title={VISIBILITY_SCOPE_LABELS_TH[effectiveScope] || effectiveScope}
          >
            Scope: {effectiveScope}
          </span>
          <Link
            href="/login"
            data-testid="persona-bar-login-link"
            className="text-gray-300 hover:text-white underline text-[11px] flex items-center space-x-1"
          >
            <LogIn className="w-3 h-3 text-secondary inline" />
            <span>จำลอง LDAP / DEVES Login</span>
          </Link>
          <Link
            href="/admin/permissions"
            data-testid="persona-bar-admin-link"
            className="text-[#FFCD00] hover:underline text-[11px] flex items-center space-x-1"
          >
            <SlidersHorizontal className="w-3 h-3 inline" />
            <span>ตั้งค่า Role Matrix</span>
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {corePersonas.map((p) => {
            const isActive = (currentUser.personaId || currentUser.role) === p.personaKey;
            return (
              <button
                key={p.personaKey}
                data-testid={`persona-switch-${p.personaKey}`}
                onClick={() => loginAsPersona(p.personaKey)}
                className={`flex items-center space-x-1 px-2.5 py-1 rounded-md text-[11px] font-medium transition-all ${
                  isActive
                    ? 'bg-[#FFCD00] text-[#012169] font-bold shadow-md ring-2 ring-[#FFCD00]/50'
                    : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                {p.icon}
                <span>{p.title}</span>
              </button>
            );
          })}
          {customRoles.map((cr) => {
            const isActive = currentUser.role === cr.roleKey;
            return (
              <button
                key={cr.roleKey}
                data-testid={`persona-switch-custom-${cr.roleKey}`}
                onClick={() => loginAsPersona(cr.roleKey)}
                className={`flex items-center space-x-1 px-2.5 py-1 rounded-md text-[11px] font-medium transition-all ${
                  isActive
                    ? 'bg-emerald-400 text-[#012169] font-bold shadow-md'
                    : 'bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30 border border-emerald-400/40'
                }`}
              >
                <Shield className="w-3 h-3" />
                <span>{cr.nameTh}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
