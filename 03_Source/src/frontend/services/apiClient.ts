import { MockDataEngine } from './mockDataEngine';
import {
  AgentApplicationDetailDto,
  ApplicationListItemDto,
  SlaDashboardMetricsDto,
  DirectoryUser,
  SharePointAutoDraftResult,
  SharePointValidationResult,
  TriggerTeamsApprovalCommand,
  TriggerApprovalResponse,
  AuditTimelineResponse,
  ResponsibleReviewerDto,
} from '../types/domain';

const DIRECT_MOCK_MODE = true;

/**
 * High-Performance API Client with Instant Mock Engine Support
 */
export const apiClient = {
  getApplications: async (role?: string, branchCode?: string): Promise<ApplicationListItemDto[]> => {
    if (DIRECT_MOCK_MODE) {
      return await MockDataEngine.getApplications(role, branchCode);
    }
    const response = await fetch('/api/applications');
    return await response.json();
  },

  getApplicationById: async (id: string): Promise<AgentApplicationDetailDto | null> => {
    if (DIRECT_MOCK_MODE) {
      return await MockDataEngine.getApplicationById(id);
    }
    const response = await fetch(`/api/applications/${id}`);
    return await response.json();
  },

  saveDraft: async (data: Partial<AgentApplicationDetailDto>): Promise<AgentApplicationDetailDto> => {
    if (DIRECT_MOCK_MODE) {
      return await MockDataEngine.saveDraft(data);
    }
    const response = await fetch('/api/applications/draft', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return await response.json();
  },

  submitApplication: async (id: string): Promise<AgentApplicationDetailDto> => {
    if (DIRECT_MOCK_MODE) {
      return await MockDataEngine.submitApplication(id);
    }
    const response = await fetch(`/api/applications/${id}/submit`, { method: 'POST' });
    return await response.json();
  },

  runComplianceScreen: async (id: string): Promise<AgentApplicationDetailDto> => {
    if (DIRECT_MOCK_MODE) {
      return await MockDataEngine.runComplianceScreen(id);
    }
    const response = await fetch(`/api/compliance/screen/${id}`, { method: 'POST' });
    return await response.json();
  },

  forwardToExecutive: async (id: string, notes?: string): Promise<AgentApplicationDetailDto> => {
    if (DIRECT_MOCK_MODE) {
      return await MockDataEngine.forwardToExecutive(id, notes);
    }
    const response = await fetch(`/api/approval/${id}/forward`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ notes }),
    });
    return await response.json();
  },

  recordDeficiency: async (
    id: string,
    reason: string,
    checklist: string[] = []
  ): Promise<AgentApplicationDetailDto> => {
    if (DIRECT_MOCK_MODE) {
      return await MockDataEngine.recordDeficiency(id, reason, checklist);
    }
    const response = await fetch(`/api/approval/${id}/deficiency`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason, checklist }),
    });
    return await response.json();
  },

  // ---------- รอบ 4: ผู้รับผิดชอบ, วันที่เส้นทางเอกสาร, ผลตรวจนิติกรรม (Demo เท่านั้น) ----------

  setResponsibleReviewer: async (id: string, reviewer: ResponsibleReviewerDto): Promise<AgentApplicationDetailDto> => {
    if (DIRECT_MOCK_MODE) return await MockDataEngine.setResponsibleReviewer(id, reviewer);
    const response = await fetch(`/api/applications/${id}/responsible`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(reviewer),
    });
    return await response.json();
  },

  recordPremiumDocDates: async (
    id: string,
    receivedAt?: string,
    sentToLegalAt?: string
  ): Promise<AgentApplicationDetailDto> => {
    if (DIRECT_MOCK_MODE) return await MockDataEngine.recordPremiumDocDates(id, receivedAt, sentToLegalAt);
    const response = await fetch(`/api/premium/${id}/document-dates`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ receivedAt, sentToLegalAt }),
    });
    return await response.json();
  },

  recordBuSentToPm: async (id: string, sentAt: string): Promise<AgentApplicationDetailDto> => {
    if (DIRECT_MOCK_MODE) return await MockDataEngine.recordBuSentToPm(id, sentAt);
    const response = await fetch(`/api/applications/${id}/bu-sent-to-pm`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sentAt }),
    });
    return await response.json();
  },

  setContractStatus: async (
    id: string,
    status: 'Active' | 'Close',
    closedAt?: string
  ): Promise<AgentApplicationDetailDto> => {
    if (DIRECT_MOCK_MODE) return await MockDataEngine.setContractStatus(id, status, closedAt);
    const response = await fetch(`/api/legal/${id}/contract-status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, closedAt }),
    });
    return await response.json();
  },

  recordLegalReceipt: async (id: string, receivedAt: string): Promise<AgentApplicationDetailDto> => {
    if (DIRECT_MOCK_MODE) return await MockDataEngine.recordLegalReceipt(id, receivedAt);
    const response = await fetch(`/api/legal/${id}/receipt`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ receivedAt }),
    });
    return await response.json();
  },

  recordLegalDecision: async (
    id: string,
    input: { decision: 'Passed' | 'Rejected'; decidedAt: string; contractNumber?: string; notes?: string; reason?: string }
  ): Promise<AgentApplicationDetailDto> => {
    if (DIRECT_MOCK_MODE) return await MockDataEngine.recordLegalDecision(id, input);
    const response = await fetch(`/api/legal/${id}/decision`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    return await response.json();
  },

  // ---------- ฝ่ายบริหารเบี้ย (ยังไม่มี API ฝั่ง backend: ใช้ได้เฉพาะโหมด Demo) ----------

  premiumApprove: async (id: string): Promise<AgentApplicationDetailDto> => {
    if (DIRECT_MOCK_MODE) {
      return await MockDataEngine.premiumApprove(id);
    }
    const response = await fetch(`/api/premium/${id}/approve`, { method: 'POST' });
    return await response.json();
  },

  /** ครบ SLA 30 วัน: ฝ่ายบริหารจัดการเบี้ยระงับสิทธิ์ขายชั่วคราว */
  premiumSuspendSla: async (id: string, note?: string): Promise<AgentApplicationDetailDto> => {
    if (DIRECT_MOCK_MODE) return await MockDataEngine.premiumSuspendSla(id, note);
    const response = await fetch(`/api/premium/${id}/sla-suspend`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ note }),
    });
    return await response.json();
  },

  /** ครบ SLA 90 วัน: ฝ่ายบริหารจัดการเบี้ยปิดรหัส Agent / Source ถาวร */
  premiumTerminateSla: async (id: string, note?: string): Promise<AgentApplicationDetailDto> => {
    if (DIRECT_MOCK_MODE) return await MockDataEngine.premiumTerminateSla(id, note);
    const response = await fetch(`/api/premium/${id}/sla-terminate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ note }),
    });
    return await response.json();
  },

  premiumReject: async (id: string, reason: string): Promise<AgentApplicationDetailDto> => {
    if (DIRECT_MOCK_MODE) {
      return await MockDataEngine.premiumReject(id, reason);
    }
    const response = await fetch(`/api/premium/${id}/reject`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason }),
    });
    return await response.json();
  },

  returnToPremium: async (id: string, note: string): Promise<AgentApplicationDetailDto> => {
    if (DIRECT_MOCK_MODE) {
      return await MockDataEngine.returnToPremium(id, note);
    }
    const response = await fetch(`/api/premium/${id}/resubmit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ note }),
    });
    return await response.json();
  },

  approveApplication: async (
    id: string,
    approvedLimit?: number,
    commissionPct?: number,
    notes?: string
  ): Promise<AgentApplicationDetailDto> => {
    if (DIRECT_MOCK_MODE) {
      return await MockDataEngine.approveApplication(id, approvedLimit, commissionPct, notes);
    }
    const response = await fetch(`/api/approval/${id}/approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ approvedLimit, commissionPct, notes }),
    });
    return await response.json();
  },

  rejectApplication: async (id: string, reason: string): Promise<AgentApplicationDetailDto> => {
    if (DIRECT_MOCK_MODE) {
      return await MockDataEngine.rejectApplication(id, reason);
    }
    const response = await fetch(`/api/approval/${id}/reject`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason }),
    });
    return await response.json();
  },

  retryProvisioning: async (id: string, targetSystem: string): Promise<AgentApplicationDetailDto> => {
    if (DIRECT_MOCK_MODE) {
      return await MockDataEngine.retryProvisioning(id, targetSystem);
    }
    const response = await fetch(`/api/provisioning/${id}/retry`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ targetSystem }),
    });
    return await response.json();
  },

  archiveContract: async (
    id: string,
    boxNumber: string,
    notes?: string
  ): Promise<AgentApplicationDetailDto> => {
    if (DIRECT_MOCK_MODE) {
      return await MockDataEngine.archiveContract(id, boxNumber, notes);
    }
    const response = await fetch(`/api/archive/${id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ boxNumber, notes }),
    });
    return await response.json();
  },

  archivePhysicalContract: async (
    id: string,
    boxNumber: string,
    notes?: string
  ): Promise<AgentApplicationDetailDto> => {
    if (DIRECT_MOCK_MODE) {
      return await MockDataEngine.archivePhysicalContract(id, boxNumber, notes);
    }
    return await apiClient.archiveContract(id, boxNumber, notes);
  },

  processExecutiveDecision: async (
    id: string,
    isApproved: boolean,
    remarks: string
  ): Promise<AgentApplicationDetailDto> => {
    if (DIRECT_MOCK_MODE) {
      return await MockDataEngine.processExecutiveDecision(id, isApproved, remarks);
    }
    return isApproved
      ? await apiClient.approveApplication(id, undefined, undefined, remarks)
      : await apiClient.rejectApplication(id, remarks);
  },

  triggerProvisioning: async (
    id: string,
    approvedLimit: number,
    commission: number
  ): Promise<AgentApplicationDetailDto> => {
    if (DIRECT_MOCK_MODE) {
      return await MockDataEngine.triggerProvisioning(id, approvedLimit, commission);
    }
    const response = await fetch(`/api/provisioning/${id}/trigger`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ approvedLimit, commission }),
    });
    return await response.json();
  },

  getSlaMetrics: async (): Promise<SlaDashboardMetricsDto> => {
    if (DIRECT_MOCK_MODE) {
      return await MockDataEngine.getSlaMetrics();
    }
    const response = await fetch('/api/sla/metrics');
    return await response.json();
  },

  searchDirectoryUsers: async (query: string): Promise<DirectoryUser[]> => {
    if (DIRECT_MOCK_MODE) {
      return (await MockDataEngine.searchDirectoryUsers(query)) as DirectoryUser[];
    }
    const response = await fetch(`/api/v1/directory/users?query=${encodeURIComponent(query)}`);
    return await response.json();
  },

  autoGenerateSharePointContract: async (applicationId: string): Promise<SharePointAutoDraftResult> => {
    if (DIRECT_MOCK_MODE) {
      return (await MockDataEngine.autoGenerateSharePointContract(applicationId)) as SharePointAutoDraftResult;
    }
    const response = await fetch(`/api/v1/sharepoint/auto-generate-contract/${applicationId}`, {
      method: 'POST',
    });
    return await response.json();
  },

  replaceSharePointContract: async (applicationId: string, file: File): Promise<SharePointAutoDraftResult> => {
    if (DIRECT_MOCK_MODE) {
      return (await MockDataEngine.replaceSharePointContract(applicationId, file.name)) as SharePointAutoDraftResult;
    }
    const formData = new FormData();
    formData.append('applicationId', applicationId);
    formData.append('file', file);

    const response = await fetch('/api/v1/sharepoint/replace-contract', {
      method: 'POST',
      body: formData,
    });
    return await response.json();
  },

  validateSharePointLink: async (sharePointUrl: string): Promise<SharePointValidationResult> => {
    if (DIRECT_MOCK_MODE) {
      return (await MockDataEngine.validateSharePointLink(sharePointUrl)) as SharePointValidationResult;
    }
    const response = await fetch('/api/v1/sharepoint/validate-link', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sharePointUrl }),
    });
    return await response.json();
  },

  triggerTeamsApproval: async (command: TriggerTeamsApprovalCommand): Promise<TriggerApprovalResponse> => {
    if (DIRECT_MOCK_MODE) {
      return (await MockDataEngine.triggerTeamsApproval(command)) as TriggerApprovalResponse;
    }
    const response = await fetch('/api/v1/approval/trigger', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(command),
    });
    return await response.json();
  },

  getApprovalAuditTimeline: async (applicationId: string): Promise<AuditTimelineResponse> => {
    if (DIRECT_MOCK_MODE) {
      return (await MockDataEngine.getApprovalAuditTimeline(applicationId)) as AuditTimelineResponse;
    }
    const response = await fetch(`/api/v1/approval/audit/${applicationId}`);
    return await response.json();
  },

  exportAuditCertificatePdf: async (applicationId: string): Promise<Blob> => {
    if (DIRECT_MOCK_MODE) {
      // Return a simulated PDF Blob
      const pdfMockBytes = new TextEncoder().encode(
        `%PDF-1.4\n% DEVES ISO 27001 AUDIT CERTIFICATE FOR APPLICATION: ${applicationId}\n%%EOF`
      );
      return new Blob([pdfMockBytes], { type: 'application/pdf' });
    }
    const response = await fetch(`/api/v1/approval/audit/${applicationId}/export-pdf`);
    return await response.blob();
  },

  triggerDaemonSimulation: async (action: 'check30D' | 'check90D' | 'resetDemo'): Promise<void> => {
    if (DIRECT_MOCK_MODE) {
      return await MockDataEngine.triggerDaemonSimulation(action);
    }
    await fetch('/api/daemon/simulate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    });
  },

  recordLegalPhysicalReceiptStartSla: async (
    id: string,
    receivedAtIso: string,
    hasCollateralWaiver = false
  ): Promise<AgentApplicationDetailDto> => {
    if (DIRECT_MOCK_MODE) {
      return await MockDataEngine.recordLegalPhysicalReceiptStartSla(id, receivedAtIso, hasCollateralWaiver);
    }
    const response = await fetch(`/api/archive/${id}/receive-start-sla`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ receivedAt: receivedAtIso, hasCollateralWaiver }),
    });
    return await response.json();
  },

  rejectLegalPhysicalParallel: async (
    id: string,
    missingDocuments: string[],
    remarks: string
  ): Promise<AgentApplicationDetailDto> => {
    if (DIRECT_MOCK_MODE) {
      return await MockDataEngine.rejectLegalPhysicalParallel(id, missingDocuments, remarks);
    }
    const response = await fetch(`/api/archive/${id}/legal-reject`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ missingDocuments, remarks }),
    });
    return await response.json();
  },

  triageLegalReject: async (
    id: string,
    returnToBranch: boolean,
    notes?: string
  ): Promise<AgentApplicationDetailDto> => {
    if (DIRECT_MOCK_MODE) {
      return await MockDataEngine.triageLegalReject(id, returnToBranch, notes);
    }
    const response = await fetch(`/api/review/${id}/legal-rework/triage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ returnToBranch, notes }),
    });
    return await response.json();
  },

  branchResubmitLegalReject: async (id: string, notes?: string): Promise<AgentApplicationDetailDto> => {
    if (DIRECT_MOCK_MODE) {
      return await MockDataEngine.branchResubmitLegalReject(id, notes);
    }
    const response = await fetch(`/api/review/${id}/legal-rework/branch-resubmit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ notes }),
    });
    return await response.json();
  },

  resubmitPostRework: async (
    id: string,
    escalateToMd: boolean,
    notes?: string
  ): Promise<AgentApplicationDetailDto> => {
    if (DIRECT_MOCK_MODE) {
      return await MockDataEngine.resubmitPostRework(id, escalateToMd, notes);
    }
    const response = await fetch(`/api/review/${id}/legal-rework/resubmit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ escalateToMd, notes }),
    });
    return await response.json();
  },

  confirmReworkAtPremium: async (id: string, note?: string): Promise<AgentApplicationDetailDto> => {
    if (DIRECT_MOCK_MODE) {
      return await MockDataEngine.confirmReworkAtPremium(id, note);
    }
    const response = await fetch(`/api/provisioning/${id}/confirm-rework`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ notes: note }),
    });
    return await response.json();
  },
};
