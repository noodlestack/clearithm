import type { AnalyticsData, AuditEvent, HealthInfo, InvoiceRecord } from './types';
import { demoApi } from './demoData';

async function requestJson<T>(
  url: string,
  init: RequestInit | undefined,
  fallback: () => T,
): Promise<T> {
  try {
    const res = await fetch(url, init);
    const contentType = res.headers.get('content-type') || '';
    if (res.status === 404 || (res.ok && !contentType.includes('application/json'))) {
      return fallback();
    }
    if (!res.ok) {
      const body = await res.json().catch(() => ({ error: res.statusText }));
      throw new Error(body.error || `Request failed (${res.status})`);
    }
    return res.json() as Promise<T>;
  } catch (err) {
    if (err instanceof TypeError) {
      return fallback();
    }
    throw err;
  }
}

export const api = {
  health: () => requestJson<HealthInfo>('/api/health', undefined, () => demoApi.health()),

  listInvoices: (params?: { status?: string; riskLevel?: string; search?: string }) => {
    const qs = new URLSearchParams();
    if (params?.status && params.status !== 'all') qs.set('status', params.status);
    if (params?.riskLevel && params.riskLevel !== 'all') qs.set('riskLevel', params.riskLevel);
    if (params?.search) qs.set('search', params.search);
    const query = qs.toString();
    return requestJson<{ invoices: InvoiceRecord[]; total: number }>(
      `/api/invoices${query ? `?${query}` : ''}`,
      undefined,
      () => demoApi.listInvoices(params),
    );
  },

  getInvoice: (id: string) =>
    requestJson<{ invoice: InvoiceRecord; auditEvents: AuditEvent[] }>(
      `/api/invoices/${id}`,
      undefined,
      () => demoApi.getInvoice(id),
    ),

  uploadInvoice: async (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return requestJson<{ invoice: InvoiceRecord }>(
      '/api/invoices/upload',
      {
        method: 'POST',
        body: form,
      },
      () => demoApi.uploadInvoice(file),
    );
  },

  generateSample: (preset: 'saas' | 'hardware' | 'anomaly') =>
    requestJson<{ invoice: InvoiceRecord }>(
      '/api/invoices/sample',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ preset }),
      },
      () => demoApi.generateSample(preset),
    ),

  updateInvoice: (id: string, patch: Partial<InvoiceRecord> & { correctionReason?: string }) =>
    requestJson<{ invoice: InvoiceRecord }>(
      `/api/invoices/${id}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      },
      () => demoApi.updateInvoice(id, patch),
    ),

  approveInvoice: (id: string, note?: string, reviewer?: string) =>
    requestJson<{ invoice: InvoiceRecord }>(
      `/api/invoices/${id}/approve`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ note, reviewer }),
      },
      () => demoApi.approveInvoice(id, note, reviewer),
    ),

  rejectInvoice: (id: string, note?: string, reviewer?: string) =>
    requestJson<{ invoice: InvoiceRecord }>(
      `/api/invoices/${id}/reject`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ note, reviewer }),
      },
      () => demoApi.rejectInvoice(id, note, reviewer),
    ),

  askCopilot: (id: string, question: string, previousInteractionId?: string) =>
    requestJson<{ answer: string; interactionId?: string; engine: string }>(
      `/api/invoices/${id}/ask`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, previousInteractionId }),
      },
      () => demoApi.askCopilot(id, question),
    ),

  analytics: () => requestJson<AnalyticsData>('/api/analytics', undefined, () => demoApi.analytics()),

  auditLog: (invoiceId?: string) =>
    requestJson<{ events: AuditEvent[] }>(
      `/api/audit-log${invoiceId ? `?invoiceId=${encodeURIComponent(invoiceId)}` : ''}`,
      undefined,
      () => demoApi.auditLog(invoiceId),
    ),
};
