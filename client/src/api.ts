import type { AnalyticsData, AuditEvent, HealthInfo, InvoiceRecord } from './types';

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(body.error || `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  health: () => requestJson<HealthInfo>('/api/health'),

  listInvoices: (params?: { status?: string; riskLevel?: string; search?: string }) => {
    const qs = new URLSearchParams();
    if (params?.status && params.status !== 'all') qs.set('status', params.status);
    if (params?.riskLevel && params.riskLevel !== 'all') qs.set('riskLevel', params.riskLevel);
    if (params?.search) qs.set('search', params.search);
    const query = qs.toString();
    return requestJson<{ invoices: InvoiceRecord[]; total: number }>(
      `/api/invoices${query ? `?${query}` : ''}`,
    );
  },

  getInvoice: (id: string) =>
    requestJson<{ invoice: InvoiceRecord; auditEvents: AuditEvent[] }>(`/api/invoices/${id}`),

  uploadInvoice: async (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return requestJson<{ invoice: InvoiceRecord }>('/api/invoices/upload', {
      method: 'POST',
      body: form,
    });
  },

  generateSample: (preset: 'saas' | 'hardware' | 'anomaly') =>
    requestJson<{ invoice: InvoiceRecord }>('/api/invoices/sample', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ preset }),
    }),

  updateInvoice: (id: string, patch: Partial<InvoiceRecord> & { correctionReason?: string }) =>
    requestJson<{ invoice: InvoiceRecord }>(`/api/invoices/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    }),

  approveInvoice: (id: string, note?: string, reviewer?: string) =>
    requestJson<{ invoice: InvoiceRecord }>(`/api/invoices/${id}/approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ note, reviewer }),
    }),

  rejectInvoice: (id: string, note?: string, reviewer?: string) =>
    requestJson<{ invoice: InvoiceRecord }>(`/api/invoices/${id}/reject`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ note, reviewer }),
    }),

  askCopilot: (id: string, question: string, previousInteractionId?: string) =>
    requestJson<{ answer: string; interactionId?: string; engine: string }>(
      `/api/invoices/${id}/ask`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, previousInteractionId }),
      },
    ),

  analytics: () => requestJson<AnalyticsData>('/api/analytics'),

  auditLog: (invoiceId?: string) =>
    requestJson<{ events: AuditEvent[] }>(
      `/api/audit-log${invoiceId ? `?invoiceId=${encodeURIComponent(invoiceId)}` : ''}`,
    ),
};
