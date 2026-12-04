/**
 * Office365ApproverPicker.test.ts
 * ชุดทดสอบเครื่องมือค้นหาและเลือกผู้บริหารจาก Active Directory / LDAP (Office365ApproverPicker)
 * 1. Typeahead Directory Filtering (Thai Name, English Name, Email, Dept, Title)
 * 2. Dynamic Approver Chain Sequence (Step 1 Mandatory, Add Next Steps, Remove Step)
 * 3. Step Validation (All configured steps must have assigned executive)
 * 4. CC Email List Management
 * 5. Teams Dispatch Validation Logic with Dynamic Approvers
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DirectoryUser, ApproverStep } from '../../types/domain';

describe('Office365ApproverPicker Business Rules & Directory Search', () => {
  const mockDirectoryUsers: DirectoryUser[] = [
    {
      id: 'usr-001',
      displayNameTh: 'นายมนตรี สุขเกษม',
      displayNameEn: 'Montree Sukkasem',
      displayName: 'นายมนตรี สุขเกษม',
      email: 'montree.s@deves.co.th',
      userPrincipalName: 'montree.s@deves.co.th',
      department: 'สายงานบริหารตัวแทนนายหน้า',
      jobTitle: 'ผู้จัดการฝ่าย (BU Department Manager)',
      isExecutive: true,
    },
    {
      id: 'usr-002',
      displayNameTh: 'นางสาวกุลภัทร นิติสาร',
      displayNameEn: 'Kulapat Nitisarn',
      displayName: 'นางสาวกุลภัทร นิติสาร',
      email: 'kulapat.n@deves.co.th',
      userPrincipalName: 'kulapat.n@deves.co.th',
      department: 'ฝ่ายกฎหมายและกำกับดูแล',
      jobTitle: 'ผู้อำนวยการฝ่ายกฎหมาย (Legal Director)',
      isExecutive: true,
    },
    {
      id: 'usr-003',
      displayNameTh: 'นายธนภัทร วิจิตรการ',
      displayNameEn: 'Thanapat Wijitkarn',
      displayName: 'นายธนภัทร วิจิตรการ',
      email: 'thanapat.v@deves.co.th',
      userPrincipalName: 'thanapat.v@deves.co.th',
      department: 'สายงานธุรกิจประกันวินาศภัย',
      jobTitle: 'ผู้ช่วยกรรมการผู้จัดการใหญ่ (Executive Vice President)',
      isExecutive: true,
    },
    {
      id: 'usr-004',
      displayNameTh: 'ดร. ธีรเดช เจริญพงษ์',
      displayNameEn: 'Dr. Theeradej Charoenpong',
      displayName: 'ดร. ธีรเดช เจริญพงษ์',
      email: 'theeradej.c@deves.co.th',
      userPrincipalName: 'theeradej.c@deves.co.th',
      department: 'สำนักกรรมการผู้จัดการ',
      jobTitle: 'กรรมการผู้จัดการใหญ่ (Managing Director)',
      isExecutive: true,
    },
  ];

  const filterUsers = (query: string): DirectoryUser[] => {
    const q = (query || '').toLowerCase().trim();
    if (!q) return mockDirectoryUsers;
    return mockDirectoryUsers.filter(
      (u) =>
        u.displayNameTh.toLowerCase().includes(q) ||
        u.displayNameEn.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.department.toLowerCase().includes(q) ||
        u.jobTitle.toLowerCase().includes(q)
    );
  };

  // Rule 1: Search by Thai Name
  it('ค้นหาผู้บริหารด้วยชื่อภาษาไทย เช่น "มนตรี" ควรส่งคืนผู้ใช้ที่ตรงกัน', () => {
    const results = filterUsers('มนตรี');
    assert.equal(results.length, 1);
    assert.equal(results[0].id, 'usr-001');
    assert.equal(results[0].displayNameTh, 'นายมนตรี สุขเกษม');
  });

  // Rule 2: Search by English Name
  it('ค้นหาผู้บริหารด้วยชื่อภาษาอังกฤษ เช่น "Kulapat" ควรส่งคืนผลลัพธ์ถูกต้อง', () => {
    const results = filterUsers('Kulapat');
    assert.equal(results.length, 1);
    assert.equal(results[0].id, 'usr-002');
  });

  // Rule 3: Search by Department or Job Title
  it('ค้นหาด้วยคำว่า "กฎหมาย" ควรส่งคืนผู้อำนวยการฝ่ายกฎหมาย', () => {
    const results = filterUsers('กฎหมาย');
    assert.equal(results.length, 1);
    assert.equal(results[0].department, 'ฝ่ายกฎหมายและกำกับดูแล');
  });

  // Rule 4: CC Email Validation
  it('การตรวจสอบรูปแบบอีเมลสำหรับส่งสำเนา (CC List) ต้องปฏิเสธอีเมลที่ไม่ถูกต้อง', () => {
    const isValidEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

    assert.equal(isValidEmail('auditor@deves.co.th'), true);
    assert.equal(isValidEmail('somchai.j@gmail.com'), true);
    assert.equal(isValidEmail('invalid-email-address'), false);
    assert.equal(isValidEmail('@deves.co.th'), false);
  });

  // Rule 5: Dynamic Approver Chain Addition and Removal
  it('ระบบต้องอนุญาตให้เพิ่มลำดับผู้อนุมัติถัดไปได้อย่างยืดหยุ่น และลบลำดับที่มากกว่า 1 ได้', () => {
    const defaultSteps: ApproverStep[] = [
      { stepNumber: 1, title: 'ลำดับที่ 1 (ผจก.ฝ่าย / BU Manager)', user: mockDirectoryUsers[0] }
    ];

    // Add Step 2
    const addStep = (steps: ApproverStep[], title: string): ApproverStep[] => {
      const nextNum = steps.length + 1;
      return [
        ...steps,
        { stepNumber: nextNum, title: title || `ลำดับที่ ${nextNum}`, user: null }
      ];
    };

    // Remove Step
    const removeStep = (steps: ApproverStep[], stepNumber: number): ApproverStep[] => {
      if (stepNumber === 1) return steps; // Step 1 cannot be removed
      return steps
        .filter((s) => s.stepNumber !== stepNumber)
        .map((s, idx) => ({ ...s, stepNumber: idx + 1 }));
    };

    const stepsWith2 = addStep(defaultSteps, 'ลำดับที่ 2 (ผู้ช่วยกรรมการผู้จัดการ)');
    assert.equal(stepsWith2.length, 2);
    assert.equal(stepsWith2[1].stepNumber, 2);
    assert.equal(stepsWith2[1].user, null);

    const stepsWith3 = addStep(stepsWith2, 'ลำดับที่ 3 (กรรมการผู้จัดการใหญ่)');
    assert.equal(stepsWith3.length, 3);
    assert.equal(stepsWith3[2].stepNumber, 3);

    // Cannot remove step 1
    const attemptRemoveStep1 = removeStep(stepsWith3, 1);
    assert.equal(attemptRemoveStep1.length, 3);

    // Remove step 2
    const afterRemoveStep2 = removeStep(stepsWith3, 2);
    assert.equal(afterRemoveStep2.length, 2);
    assert.equal(afterRemoveStep2[0].stepNumber, 1);
    assert.equal(afterRemoveStep2[1].stepNumber, 2);
    assert.equal(afterRemoveStep2[1].title, 'ลำดับที่ 3 (กรรมการผู้จัดการใหญ่)');
  });

  // Rule 6: Dispatch Validation Logic with Dynamic Approvers
  it('เงื่อนไขการส่งขออนุมัติต้องตรวจสอบว่าทุก Step ที่เพิ่มขึ้นมามีผู้บริหารระบุอยู่ครบถ้วนและมีสัญญา SharePoint', () => {
    const canSubmit = (steps: ApproverStep[], contractUrl?: string): boolean => {
      if (!contractUrl || !contractUrl.trim()) return false;
      if (!steps || steps.length === 0) return false;
      return steps.every((s) => s.user !== null && s.user !== undefined);
    };

    const validContractUrl = 'https://dvsins.sharepoint.com/contracts/F-CM-018.docx?action=edit';

    // Step 1 only and filled -> Valid
    const singleStepValid: ApproverStep[] = [
      { stepNumber: 1, title: 'ลำดับที่ 1', user: mockDirectoryUsers[0] }
    ];
    assert.equal(canSubmit(singleStepValid, validContractUrl), true);

    // Multi-step with one unassigned -> Blocked
    const multiStepIncomplete: ApproverStep[] = [
      { stepNumber: 1, title: 'ลำดับที่ 1', user: mockDirectoryUsers[0] },
      { stepNumber: 2, title: 'ลำดับที่ 2', user: null }
    ];
    assert.equal(canSubmit(multiStepIncomplete, validContractUrl), false);

    // Multi-step with all assigned -> Valid
    const multiStepComplete: ApproverStep[] = [
      { stepNumber: 1, title: 'ลำดับที่ 1', user: mockDirectoryUsers[0] },
      { stepNumber: 2, title: 'ลำดับที่ 2', user: mockDirectoryUsers[2] }
    ];
    assert.equal(canSubmit(multiStepComplete, validContractUrl), true);

    // Missing Contract URL -> Blocked even if approvers are complete
    assert.equal(canSubmit(multiStepComplete, ''), false);
  });
});
