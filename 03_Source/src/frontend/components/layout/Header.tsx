'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import { Building2, ChevronRight, UserCheck, ShieldCheck } from 'lucide-react';

export const Header: React.FC = () => {
  const pathname = usePathname();
  const { currentUser, effectiveScopeReason } = useAuth();

  if (pathname === '/login') return null;

  const getPageTitle = (path: string) => {
    switch (path) {
      case '/':
        return 'ภาพรวมระบบ (แดชบอร์ดสรุปงาน)';
      case '/intake/new':
        return 'ยื่นใบสมัครตัวแทน/นายหน้าใหม่';
      case '/review':
        return 'สนญ. ตรวจรับเอกสาร, คัดกรอง ปปง./คปภ. & จัดการเคส Reject';
      case '/approval':
        return 'ผู้บริหารพิจารณาอนุมัติคำขอ (MD)';
      case '/provisioning':
        return 'ฝ่ายบริหารจัดการเบี้ย: เปิดรหัส Agent / Source อัตโนมัติ & ยืนยันส่งต่อนิติกรรม';
      case '/archive':
        return 'ฝ่ายนิติกรรม: บันทึกวันรับเอกสารจริง (Start SLA) / Reject / จัดเก็บสัญญา';
      case '/sla-dashboard':
        return 'ติดตามสถานะเอกสารสัญญาและกำหนด SLA (นับหลังนิติกรรมรับเอกสารจริง)';
      case '/admin/permissions':
        return 'Master Setting Permission — จัดการสิทธิ์ Role Matrix & สร้าง Role ใหม่';
      default:
        return 'ระบบบริหารจัดการตัวแทนและนายหน้า';
    }
  };

  return (
    <header className="bg-white border-b border-[#DEE2E6] px-6 py-3 shadow-header sticky top-0 z-20 transition-all">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center space-x-2 text-xs min-w-0">
          <Link href="/" className="text-[#6C757D] hover:text-[#012169] transition-colors font-medium whitespace-nowrap">
            หน้าหลัก
          </Link>
          {pathname !== '/' && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-[#6C757D] flex-shrink-0" />
              <span className="text-[#012169] font-bold text-xs sm:text-sm truncate">
                {getPageTitle(pathname)}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center space-x-2.5 flex-shrink-0">
          <div
            data-testid="header-scope-pill"
            className="hidden 2xl:flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-blue-50 border border-blue-200 text-[11px] text-blue-900 whitespace-nowrap"
            title={effectiveScopeReason}
          >
            <ShieldCheck className="w-3.5 h-3.5 text-blue-700 flex-shrink-0" />
            <span className="max-w-[260px] truncate">{effectiveScopeReason}</span>
          </div>

          <div className="hidden md:flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-[#F8F9FA] border border-[#DEE2E6] text-xs text-[#212529] whitespace-nowrap">
            <Building2 className="w-3.5 h-3.5 text-[#012169] flex-shrink-0" />
            <span className="font-semibold max-w-[200px] truncate">{currentUser.branchName}</span>
          </div>

          {/* Quick Switch Role Link to Login */}
          <Link
            href="/login"
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#012169] hover:bg-[#F8F9FA] border border-[#012169]/30 transition-colors whitespace-nowrap"
          >
            <UserCheck className="w-3.5 h-3.5 text-[#012169] flex-shrink-0" />
            <span>สลับบทบาท</span>
          </Link>

          {/* User Menu Avatar */}
          <div className="flex items-center space-x-2.5 pl-3 border-l border-[#DEE2E6] whitespace-nowrap">
            <div className="w-8 h-8 rounded-full bg-[#012169] flex items-center justify-center text-white text-xs font-bold shadow-sm flex-shrink-0">
              {currentUser.fullName.charAt(0)}
            </div>
            <div className="text-left hidden sm:block max-w-[180px]">
              <p className="text-xs font-bold text-[#212529] leading-tight truncate">{currentUser.fullName}</p>
              <p className="text-[11px] text-[#6C757D] truncate">{currentUser.roleDisplayName}</p>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
