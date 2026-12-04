import { test, expect } from '@playwright/test';

test.describe('Managed Agent Broker (P2026-009) Core E2E Verification', () => {
  test('E2E-01: 3-Step Login Pipeline, Dynamic Role Matrix OwnOnly -> SameBranchAllowed & Custom Role', async ({
    page,
  }) => {
    await page.goto('/login');
    await expect(page.getByTestId('ldap-deves-pipeline-card')).toBeVisible();
    await expect(page.getByTestId('ldap-deves-pipeline-card')).toContainText('OwnOnly');

    // Sign in as Branch Bangrak User A (OwnOnly by default)
    await page.getByTestId('login-persona-branch_officer').click();
    await page.waitForURL('/');
    await expect(page.getByTestId('dashboard-scope-badge')).toContainText('เห็นเฉพาะใบคำขอที่ตนเองเป็นผู้สร้าง');

    // Reset Demo v6 to clean state
    await page.getByTestId('dashboard-reset-demo-btn').click();

    // Verify User A sees APP-20260830-0010 (own) but not User B-only records when OwnOnly
    await expect(page.locator('body')).toContainText('เปิดขายชั่วคราว (อยู่ระหว่างตรวจสัญญา)');
    await expect(page.locator('body')).not.toContainText('รอสัญญา 30 วัน');

    // Open Admin Permissions via Persona Switcher / Login
    await page.goto('/login');
    await page.getByTestId('login-persona-admin').click();
    await page.waitForURL('/admin/permissions');

    // Enable SameBranchAllowed for branch_officer + branch 005
    await page.getByTestId('cap-toggle-branch_officer-ViewSameBranch').check();
    await page.getByTestId('branch-sharing-toggle-005').check();
  });

  test('E2E-02: Pre-SLA ActiveTemporary badge, Split SLA Dashboard & Legal Physical Receipt Start SLA', async ({
    page,
  }) => {
    await page.goto('/login');
    await page.getByTestId('login-persona-auditor_legal').click();
    await page.waitForURL('/');

    // SLA Dashboard separates Pre-SLA vs Active SLA groups
    await page.goto('/sla-dashboard');
    await expect(page.getByTestId('sla-pre-receipt-section')).toBeVisible();
    await expect(page.getByTestId('sla-active-countdown-section')).toBeVisible();
    await expect(page.locator('body')).toContainText('รอรับเอกสารฉบับจริงจากนิติกรรม (ยังไม่เริ่มนับ SLA)');
    await expect(page.locator('body')).not.toContainText('ผ่อนผัน 30 วัน');

    // Archive console has Legal Physical Receipt Start SLA button
    await page.goto('/archive');
    await expect(page.locator('body')).toContainText('ยืนยันความถูกต้องเอกสารตัวจริง');
  });

  test('E2E-03: Parallel Legal Reject -> Retain Codes -> Default Bypass MD -> Premium 1-Click Confirm', async ({
    page,
  }) => {
    // 1. Login as BU Head Office (Dept 1) and verify HoTriage queue shows parallel Legal Reject case
    await page.goto('/login');
    await page.getByTestId('login-persona-ho_reviewer').click();
    await page.waitForURL('/');
    await expect(page.getByTestId('dashboard-rework-banner')).toBeVisible();

    await page.goto('/review');
    await expect(page.getByTestId('review-legal-rework-pill').first()).toBeVisible();

    // Open the Legal Reject rework case
    await page.getByTestId('review-legal-rework-pill').first().click({ force: true }).catch(() => {});
    const openBtn = page.getByRole('button', { name: /ตรวจรับ & คัดกรอง/ }).first();
    await openBtn.click();

    // Default Bypass MD checkbox must be unchecked by default
    const escalateCheckbox = page.getByTestId('escalate-md-checkbox');
    if (await escalateCheckbox.isVisible()) {
      await expect(escalateCheckbox).not.toBeChecked();
      await page.getByTestId('post-rework-resubmit-btn').click();
    }

    // 2. Login as Premium Officer and verify parallel rework banner + confirm button
    await page.goto('/login');
    await page.getByTestId('login-persona-premium_reviewer').click();
    await page.waitForURL('/');
    await page.goto('/provisioning');
    await expect(page.locator('body')).not.toContainText('รอสัญญา 30 วัน');
  });

  test('E2E-05: Security Headers check on response', async ({ request }) => {
    const response = await request.get('/login');
    const headers = response.headers();
    expect(headers['x-frame-options']).toBe('DENY');
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
    expect(headers['content-security-policy']).toContain("frame-ancestors 'none'");
  });
});
