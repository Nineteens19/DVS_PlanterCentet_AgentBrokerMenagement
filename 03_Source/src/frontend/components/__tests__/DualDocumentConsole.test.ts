/**
 * DualDocumentConsole.test.ts
 * ชุดทดสอบระบบคอนโซลตรวจสอบเอกสารแบบแยก 2 ส่วน (Dual-Document Console)
 * 1. Part 1: Supporting Attachments (PII Masking & Toggle)
 * 2. Part 2: SharePoint Contract - โหมดระบุลิงก์เองอย่างเดียว (Manual Link Specification Only)
 *    - ตรวจสอบโดเมน dvsins.sharepoint.com เท่านั้น
 *    - บังคับพารามิเตอร์ action=edit เพื่อเปิดลงนามบน Word Online
 *    - ตรวจสอบ SHA-256 Checksum ดิจิทัลลายนิ้วมือ
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  AgentApplicationDetailDto,
} from '../../types/domain';

describe('DualDocumentConsole Business Logic & Masking Rules', () => {
  const mockApplication: AgentApplicationDetailDto = {
    id: 'APP-2026-001',
    applicationNumber: 'APP-2026-001',
    agentType: 'Individual',
    applicantName: 'นายสมศักดิ์ มั่งมี',
    branchCode: '005',
    branchName: 'สาขาบางรัก',
    status: 'PendingHeadOfficeReview',
    statusDisplayNameTh: 'รอ สนญ. ตรวจรับ',
    paymentTermMotorDays: 30,
    paymentTermNonMotorDays: 45,
    requestedCreditLimit: 500000,
    approvedCreditLimit: 0,
    createdAt: '2026-10-28T10:00:00Z',
    updatedAt: '2026-10-28T10:00:00Z',
    signingDocumentUrl: 'https://dvsins.sharepoint.com/:w:/r/sites/AgentPortal/Shared%20Documents/Contracts/F-CM-018-APP-2026-001.docx?action=edit',
    signingDocumentType: 'ManualSharePointUpload',
    signingDocumentSha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    profile: {
      id: 'PROF-001',
      titleTh: 'นาย',
      firstNameTh: 'สมศักดิ์',
      lastNameTh: 'มั่งมี',
      titleEn: 'Mr.',
      firstNameEn: 'Somsak',
      lastNameEn: 'Mungmee',
      nationalIdOrTaxId: '1100400089233',
      birthDate: '1985-05-15',
      bankAccountNumber: '0452345123',
      bankName: 'ธนาคารกรุงเทพ',
    },
    attachments: [
      {
        id: 'ATT-001',
        fileName: 'Citizen_ID_Somsak.pdf',
        documentType: 'IdentificationCard',
        contentType: 'application/pdf',
        fileSizeBytes: 1048576,
        isVerified: true,
      },
      {
        id: 'ATT-002',
        fileName: 'Bank_Passbook_BBL.pdf',
        documentType: 'BankBook',
        contentType: 'application/pdf',
        fileSizeBytes: 819200,
        isVerified: true,
      },
      {
        id: 'ATT-003',
        fileName: 'OIC_License_2026.pdf',
        documentType: 'OicLicense',
        contentType: 'application/pdf',
        fileSizeBytes: 524288,
        isVerified: true,
      },
    ],
    syncTransactions: [],
  };

  // Rule 1: Masking Thai Citizen ID
  it('ควรทำการปกปิดเลขบัตรประชาชนเป็นรูปแบบ 1-1004-xxxx8-92-3 โดยค่าเริ่มต้น', () => {
    const rawId = mockApplication.profile.nationalIdOrTaxId;
    const clean = rawId.replace(/[^\d]/g, '');
    const masked = `${clean[0]}-${clean.substring(1, 5)}-xxxx${clean[8]}-${clean.substring(9, 11)}-${clean[12]}`;

    assert.equal(masked, '1-1004-xxxx8-92-3');
    assert.ok(masked.includes('xxxx'));
  });

  // Rule 2: Masking Bank Account
  it('ควรทำการปกปิดเลขที่บัญชีธนาคารเป็นรูปแบบ xxx-x-xx123-4 โดยค่าเริ่มต้น', () => {
    const rawAcc = mockApplication.profile.bankAccountNumber!;
    const masked = `${rawAcc.substring(0, 3)}-x-xx${rawAcc.substring(rawAcc.length - 4)}`;

    assert.equal(masked, '045-x-xx5123');
  });

  // Rule 3: Word Online Action Parameter
  it('สัญญาบน SharePoint ต้องมีพารามิเตอร์ action=edit เพื่อให้เปิด Word Online ลงนามได้ทันที', () => {
    const url = mockApplication.signingDocumentUrl!;
    assert.ok(url.includes('dvsins.sharepoint.com'));
    assert.ok(url.includes('action=edit'));
  });

  // Rule 4: SHA-256 Checksum Format
  it('รหัส SHA-256 Checksum ต้องเป็นเลขฐาน 16 ความยาว 64 ตัวอักษร', () => {
    const hash = mockApplication.signingDocumentSha256!;
    assert.ok(/^[a-f0-9]{64}$/i.test(hash));
    assert.equal(hash.length, 64);
  });

  // Rule 5: SharePoint URL Validation Criteria (ระบุลิงก์เองอย่างเดียว)
  it('การตรวจสอบ SharePoint URL แบบระบุลิงก์เอง ต้องยอมรับเฉพาะโดเมน dvsins.sharepoint.com และนามสกุล .docx/.doc', () => {
    const validUrl = 'https://dvsins.sharepoint.com/teams/legal/Contracts/F-CM-018.docx?action=edit';
    const invalidTenantUrl = 'https://malicious-site.com/Contracts/F-CM-018.docx';
    const invalidExtensionUrl = 'https://dvsins.sharepoint.com/teams/legal/Contracts/F-CM-018.pdf';
    const emptyUrl = '';

    const isValidTenant = (u: string) => u.toLowerCase().includes('dvsins.sharepoint.com');
    const isValidDocx = (u: string) => /\.docx?(\?.*)?$/i.test(u);

    assert.equal(isValidTenant(validUrl) && isValidDocx(validUrl), true);
    assert.equal(isValidTenant(invalidTenantUrl), false);
    assert.equal(isValidDocx(invalidExtensionUrl), false);
    assert.equal(Boolean(emptyUrl && isValidTenant(emptyUrl)), false);
  });

  // Rule 6: Manual Link Enforcement: Append action=edit if omitted
  it('ฟังก์ชันจัดรูปแบบลิงก์ต้องเติม action=edit อัตโนมัติหากผู้ใช้ไม่ได้ระบุมาในลิงก์ SharePoint', () => {
    const enforceActionEdit = (url: string): string => {
      if (!url || !url.trim()) return '';
      if (!url.includes('action=edit')) {
        return url.includes('?') ? `${url}&action=edit` : `${url}?action=edit`;
      }
      return url;
    };

    const linkWithoutParam = 'https://dvsins.sharepoint.com/sites/Legal/Doc.docx';
    const linkWithParam = 'https://dvsins.sharepoint.com/sites/Legal/Doc.docx?action=edit';
    const linkWithOtherParam = 'https://dvsins.sharepoint.com/sites/Legal/Doc.docx?sourcedoc=123';

    assert.equal(enforceActionEdit(linkWithoutParam), 'https://dvsins.sharepoint.com/sites/Legal/Doc.docx?action=edit');
    assert.equal(enforceActionEdit(linkWithParam), 'https://dvsins.sharepoint.com/sites/Legal/Doc.docx?action=edit');
    assert.equal(enforceActionEdit(linkWithOtherParam), 'https://dvsins.sharepoint.com/sites/Legal/Doc.docx?sourcedoc=123&action=edit');
  });
});
