import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import { AgentApplicationDetailDto } from '../../types/domain';
import {
  ACTIVE_TEMPORARY_LABEL_TH,
  LEGAL_DEADLINE_30_DAYS,
  LEGAL_DEADLINE_90_DAYS,
  LEGAL_REWORK_STAGE_LABELS_TH,
  addDaysIso,
} from '../../services/displayLabels';
import {
  applyBranchResubmitLegalReject,
  applyConfirmReworkAtPremium,
  applyHoTriageLegalReject,
  applyLegalPhysicalReceiptStartSla,
  applyLegalRejectParallel,
  applyMdExecutiveDecision,
  applyMdOptionalDecisionOnRework,
  applyProvisionProvisionalCodes,
  applyResubmitPostRework,
} from '../../services/workflowTransitions';

function makeBaseApp(seed: {
  id: string;
  applicationNumber: string;
  agentCode: string;
  sourceCode: string;
  creditLimit: number;
}): AgentApplicationDetailDto {
  return {
    id: seed.id,
    applicationNumber: seed.applicationNumber,
    agentType: 'Individual',
    branchCode: '005',
    branchName: 'สาขาบางรัก (005)',
    createdById: 'usr-branch-01',
    departmentCode: 'DEPT-SALES-1',
    status: 'PendingExecutiveApproval',
    statusDisplayNameTh: 'รออนุมัติ (MD)',
    requestedCreditLimit: seed.creditLimit,
    paymentTermMotorDays: 30,
    paymentTermNonMotorDays: 45,
    createdAt: '2026-08-01T09:00:00Z',
    profile: {
      titleTh: 'นาย',
      firstNameTh: 'สมชาย',
      lastNameTh: 'ใจดี',
      nationalIdOrTaxId: '1100501234567',
      email: 'somchai@deves.co.th',
    },
    responsibleReviewer: {
      id: 'rev-ho-01',
      name: 'ปิยะชาติ (สนญ.)',
      email: 'piyachat.ho@deves.co.th',
    },
    legalReworkStage: 'None',
    reworkRoundCount: 0,
    attachments: [],
    syncTransactions: [],
    notificationLog: [],
  };
}

const seedArb = fc.record({
  id: fc.uuid(),
  applicationNumber: fc.stringMatching(/^APP-2026-[0-9]{4}$/),
  agentCode: fc.stringMatching(/^AG-26-[0-9]{4}$/),
  sourceCode: fc.stringMatching(/^SRC-26-[0-9]{4}$/),
  creditLimit: fc.integer({ min: 50000, max: 5000000 }),
});

const missingDocsArb = fc.array(
  fc.constantFrom(
    'สัญญาค้ำประกันตัวจริงขาดลายเซ็นพยาน',
    'สำเนาบัตรประชาชนผู้ค้ำไม่ชัดเจน',
    'ใบอนุญาตนายหน้าประกันวินาศภัยยังไม่รับรองสำเนา'
  ),
  { minLength: 1, maxLength: 3 }
);

const receiptDateArb = fc
  .integer({ min: 0, max: 365 })
  .map((offset) => addDaysIso('2026-08-01', offset));

describe('Workflow Transitions & Pre-SLA / Parallel Legal Rework PBT (PROP-WF-01..03, PROP-SLA-01..02, PROP-UI-01)', () => {
  it('PROP-SLA-01: Provisioning sets ActiveTemporary (new wording) and leaves SLA dates unset until Legal physical receipt', () => {
    fc.assert(
      fc.property(seedArb, (seed) => {
        const base = makeBaseApp(seed);
        const signed = applyMdExecutiveDecision(base, true, 'usr-md-01', 'Approved');
        assert.equal(signed.hasMdSignedBefore, true);

        const provisioned = applyProvisionProvisionalCodes(
          signed,
          seed.agentCode,
          seed.sourceCode,
          seed.creditLimit,
          15
        );

        assert.equal(provisioned.status, 'ActiveTemporary');
        assert.equal(provisioned.statusDisplayNameTh, ACTIVE_TEMPORARY_LABEL_TH);
        assert.equal(provisioned.agentCode, seed.agentCode);
        assert.equal(provisioned.sourceCode, seed.sourceCode);
        assert.equal(provisioned.legalReceivedAt, undefined);
        assert.equal(provisioned.slaDueDate, undefined);
        assert.equal(provisioned.sla30DayDeadline, undefined);
        assert.equal(provisioned.sla90DayDeadline, undefined);
        assert.equal(provisioned.slaDaysRemaining, undefined);
      }),
      { numRuns: 60 }
    );
  });

  it('PROP-SLA-02: Legal physical receipt starts exact +31/+91 SLA countdown and blocks if Legal rework active', () => {
    fc.assert(
      fc.property(seedArb, receiptDateArb, fc.boolean(), (seed, receivedDate, hasWaiver) => {
        const provisioned = applyProvisionProvisionalCodes(
          applyMdExecutiveDecision(makeBaseApp(seed), true, 'usr-md-01'),
          seed.agentCode,
          seed.sourceCode,
          seed.creditLimit,
          15
        );

        const started = applyLegalPhysicalReceiptStartSla(provisioned, receivedDate, hasWaiver);
        const expectedOffset = hasWaiver ? LEGAL_DEADLINE_90_DAYS : LEGAL_DEADLINE_30_DAYS;
        assert.equal(started.legalReceivedAt, receivedDate);
        assert.equal(started.slaTargetDays, expectedOffset);
        assert.equal(started.slaDueDate, `${addDaysIso(receivedDate, expectedOffset)}T23:59:59`);
        assert.equal(started.sla30DayDeadline, `${addDaysIso(receivedDate, LEGAL_DEADLINE_30_DAYS)}T23:59:59`);
        assert.equal(started.sla90DayDeadline, `${addDaysIso(receivedDate, LEGAL_DEADLINE_90_DAYS)}T23:59:59`);
      }),
      { numRuns: 60 }
    );
  });

  it('PROP-WF-01 & 02 & 03: Parallel Legal Reject retains ActiveTemporary & provisional codes, routes parallel notifications, preserves branch returns, and defaults to MD bypass across rounds', () => {
    fc.assert(
      fc.property(
        seedArb,
        fc.array(
          fc.record({
            missingDocs: missingDocsArb,
            remarks: fc.string({ minLength: 1, maxLength: 60 }),
            returnToBranch: fc.boolean(),
            escalateToMd: fc.boolean(),
          }),
          { minLength: 1, maxLength: 3 }
        ),
        (seed, rounds) => {
          let current = applyProvisionProvisionalCodes(
            applyMdExecutiveDecision(makeBaseApp(seed), true, 'usr-md-01'),
            seed.agentCode,
            seed.sourceCode,
            seed.creditLimit,
            15
          );

          rounds.forEach((round, index) => {
            // 1. Legal parallel reject
            current = applyLegalRejectParallel(current, round.missingDocs, round.remarks);
            assert.equal(current.status, 'ActiveTemporary');
            assert.equal(current.agentCode, seed.agentCode);
            assert.equal(current.sourceCode, seed.sourceCode);
            assert.equal(current.legalReworkStage, 'HoTriage');
            assert.equal(current.reworkRoundCount, index + 1);
            assert.ok(current.legalRejectNotifiedPremiumAt);
            assert.ok(current.legalRejectNotifiedHoAt);
            assert.equal(current.legalReceivedAt, undefined);
            assert.equal(current.slaDueDate, undefined);

            // Legal receipt is blocked during active rework
            assert.throws(() => applyLegalPhysicalReceiptStartSla(current, '2026-09-01', false));

            // 2. BU HO triage (self-edit vs return to branch)
            current = applyHoTriageLegalReject(current, round.returnToBranch, 'Triage note');
            if (round.returnToBranch) {
              assert.equal(current.legalReworkStage, 'ReturnedToBranch');
              assert.equal(current.agentCode, seed.agentCode);
              assert.equal(current.sourceCode, seed.sourceCode);
              assert.equal(current.status, 'ActiveTemporary');

              // Branch submits fix back to HO
              current = applyBranchResubmitLegalReject(current, 'Branch fixed');
              assert.equal(current.legalReworkStage, 'HoTriage');
              assert.equal(current.agentCode, seed.agentCode);
              assert.equal(current.sourceCode, seed.sourceCode);
            }

            // 3. Post-rework resubmit (Default bypass MD vs Optional Escalate MD)
            current = applyResubmitPostRework(current, round.escalateToMd, 'Ready');
            if (!round.escalateToMd) {
              assert.equal(current.bypassMdApproval, true);
              assert.equal(current.legalReworkStage, 'PremiumConfirmPending');
            } else {
              assert.equal(current.bypassMdApproval, false);
              assert.equal(current.legalReworkStage, 'MdOptionalEscalation');
              current = applyMdOptionalDecisionOnRework(current, true, 'usr-md-01', 'Re-signed');
              assert.equal(current.legalReworkStage, 'PremiumConfirmPending');
            }

            // 4. Premium 1-click confirm retains codes and returns to Legal
            current = applyConfirmReworkAtPremium(current, 'Confirmed');
            assert.equal(current.legalReworkStage, 'None');
            assert.equal(current.status, 'ActiveTemporary');
            assert.equal(current.agentCode, seed.agentCode);
            assert.equal(current.sourceCode, seed.sourceCode);
          });
        }
      ),
      { numRuns: 50 }
    );
  });

  it('PROP-UI-01: Thai status & rework labels never contain retired 30-day deferral phrasing', () => {
    const retiredTerms = ['รอสัญญา 30 วัน', 'ผ่อนผันส่งสัญญา', 'ผ่อนผัน 30 วัน'];
    const labelsToCheck = [
      ACTIVE_TEMPORARY_LABEL_TH,
      ...Object.values(LEGAL_REWORK_STAGE_LABELS_TH),
    ];
    for (const label of labelsToCheck) {
      for (const retired of retiredTerms) {
        assert.equal(
          label.includes(retired),
          false,
          `Label "${label}" must not contain retired term "${retired}"`
        );
      }
    }
  });
});
