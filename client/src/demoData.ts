import type { AnalyticsData, AuditEvent, HealthInfo, InvoiceRecord } from './types';

const INITIAL_INVOICES: InvoiceRecord[] = [
  {
    id: 'INV-1024',
    invoiceNumber: 'CF-2026-8841',
    vendorName: 'Cloudflare Enterprise',
    vendorEmail: 'billing@cloudflare.com',
    vendorCategory: 'Cloud Infrastructure',
    invoiceDate: '2026-11-28',
    dueDate: '2026-12-28',
    currency: 'USD',
    subtotal: 1150.0,
    taxAmount: 95.5,
    totalAmount: 1245.5,
    status: 'pending_review',
    approvalTier: 'finance_manager',
    riskScore: 8,
    riskLevel: 'low',
    confidence: 0.97,
    extractionEngine: 'gemini-4-hydrogen',
    documentHash: 'e8a4f2c90b1749d2a61c88b314d0e5f7c2b1a409f6d2e8b1a0c3d4e5f6a7b8c9',
    fileName: 'cloudflare-nov-2026.pdf',
    mimeType: 'application/pdf',
    rawText:
      'Cloudflare Enterprise\nInvoice #: CF-2026-8841\nInvoice Date: 2026-11-28\nDue Date: 2026-12-28\nEnterprise Edge Workers Plan (1 x $850.00)\nZero Trust Seats (15 x $20.00 = $300.00)\nSubtotal: $1,150.00\nTax: $95.50\nTotal: $1,245.50',
    lineItems: [
      {
        id: 'li-1024-1',
        description: 'Enterprise Edge Workers & R2 Storage',
        quantity: 1,
        unitPrice: 850.0,
        amount: 850.0,
        confidence: 0.98,
      },
      {
        id: 'li-1024-2',
        description: 'Zero Trust Gateway Seats',
        quantity: 15,
        unitPrice: 20.0,
        amount: 300.0,
        confidence: 0.96,
      },
    ],
    fieldProvenance: {
      vendorName: {
        value: 'Cloudflare Enterprise',
        confidence: 0.99,
        sourceSnippet: 'Cloudflare Enterprise | billing@cloudflare.com',
      },
      invoiceNumber: {
        value: 'CF-2026-8841',
        confidence: 0.98,
        sourceSnippet: 'Invoice #: CF-2026-8841',
      },
      totalAmount: {
        value: 1245.5,
        confidence: 0.97,
        sourceSnippet: 'Total: $1,245.50',
      },
    },
    anomalies: [],
    createdAt: '2026-12-05T07:00:00.000Z',
    updatedAt: '2026-12-05T07:00:00.000Z',
  },
  {
    id: 'INV-1023',
    invoiceNumber: 'ACM-9042',
    vendorName: 'Acme Logistics LLC',
    vendorEmail: 'ar@acmelogistics.io',
    vendorCategory: 'Freight & Supply',
    invoiceDate: '2026-11-24',
    dueDate: '2026-12-10',
    currency: 'USD',
    subtotal: 4200.0,
    taxAmount: 336.0,
    totalAmount: 4986.0,
    status: 'needs_attention',
    approvalTier: 'vp_finance',
    riskScore: 72,
    riskLevel: 'high',
    confidence: 0.91,
    extractionEngine: 'gemini-4-hydrogen',
    documentHash: '9b7c4e12d30f8a556c2e9014f7d8b3a1204c8f9e6b3d7a104f5c2d9e8a1b7c04',
    fileName: 'acme-logistics-freight.pdf',
    mimeType: 'application/pdf',
    rawText:
      'Acme Logistics LLC\nInvoice #: ACM-9042\nInvoice Date: 2026-11-24\nDue Date: 2026-12-10\nRegional Cold-Chain Freight (2 x $1,800.00 = $3,600.00)\nPriority Customs Brokerage (1 x $600.00)\nSubtotal: $4,200.00\nTax (8%): $336.00\nTotal Due: $4,986.00',
    lineItems: [
      {
        id: 'li-1023-1',
        description: 'Regional Cold-Chain Freight Dispatch',
        quantity: 2,
        unitPrice: 1800.0,
        amount: 3600.0,
        confidence: 0.94,
      },
      {
        id: 'li-1023-2',
        description: 'Priority Customs Brokerage Fee',
        quantity: 1,
        unitPrice: 600.0,
        amount: 600.0,
        confidence: 0.89,
      },
    ],
    fieldProvenance: {
      vendorName: {
        value: 'Acme Logistics LLC',
        confidence: 0.96,
        sourceSnippet: 'Acme Logistics LLC',
      },
      invoiceNumber: {
        value: 'ACM-9042',
        confidence: 0.95,
        sourceSnippet: 'Invoice #: ACM-9042',
      },
      totalAmount: {
        value: 4986.0,
        confidence: 0.88,
        sourceSnippet: 'Total Due: $4,986.00',
      },
    },
    anomalies: [
      {
        code: 'MATH_MISMATCH',
        severity: 'critical',
        title: 'Total exceeds line items + tax by $450.00',
        detail:
          'Calculated sum of line items ($4,200.00) + tax ($336.00) = $4,536.00, but invoice states Total Due $4,986.00.',
      },
    ],
    createdAt: '2026-12-05T01:00:00.000Z',
    updatedAt: '2026-12-05T01:00:00.000Z',
  },
  {
    id: 'INV-1022',
    invoiceNumber: 'FIG-2026-310',
    vendorName: 'Figma Organization',
    vendorEmail: 'ar@figma.com',
    vendorCategory: 'Design Software',
    invoiceDate: '2026-11-20',
    dueDate: '2026-12-20',
    currency: 'USD',
    subtotal: 720.0,
    taxAmount: 57.6,
    totalAmount: 777.6,
    status: 'approved',
    approvalTier: 'auto_ready',
    riskScore: 4,
    riskLevel: 'low',
    confidence: 0.99,
    extractionEngine: 'gemini-4-hydrogen',
    documentHash: '4d2f9e0a1b7c3e8f6d1a4c5b2e8f9a0d3c6b4e7f1a2d5c8e9b0f3a6d1c4e7b2a',
    fileName: 'figma-org-seats.pdf',
    mimeType: 'application/pdf',
    rawText:
      'Figma Organization\nInvoice #: FIG-2026-310\nFull Design Seats (16 x $45.00 = $720.00)\nSubtotal: $720.00\nTax: $57.60\nTotal: $777.60',
    lineItems: [
      {
        id: 'li-1022-1',
        description: 'Figma Organization Full Design Seats',
        quantity: 16,
        unitPrice: 45.0,
        amount: 720.0,
        confidence: 0.99,
      },
    ],
    fieldProvenance: {
      vendorName: {
        value: 'Figma Organization',
        confidence: 0.99,
        sourceSnippet: 'Figma Organization',
      },
      totalAmount: {
        value: 777.6,
        confidence: 0.99,
        sourceSnippet: 'Total: $777.60',
      },
    },
    anomalies: [],
    reviewerNote: 'Matches approved Q4 design tooling budget.',
    reviewedBy: 'Elena Vance (AP Lead)',
    reviewedAt: '2026-12-04T23:00:00.000Z',
    createdAt: '2026-12-04T19:00:00.000Z',
    updatedAt: '2026-12-04T23:00:00.000Z',
  },
  {
    id: 'INV-1021',
    invoiceNumber: 'NSH-5519',
    vendorName: 'Northstar Hardware Supply',
    vendorEmail: 'invoices@northstarhardware.com',
    vendorCategory: 'IT Equipment',
    invoiceDate: '2026-11-18',
    dueDate: '2026-12-18',
    currency: 'USD',
    subtotal: 11200.0,
    taxAmount: 896.0,
    totalAmount: 12096.0,
    status: 'pending_review',
    approvalTier: 'vp_finance',
    riskScore: 28,
    riskLevel: 'medium',
    confidence: 0.95,
    extractionEngine: 'gemini-4-hydrogen',
    documentHash: '7a1c5e9b3d2f8a4c6e0b1d9f3a5c7e8b2d4f6a0c8e1b3d5f7a9c0e2b4d6f8a1c',
    fileName: 'northstar-workstations.pdf',
    mimeType: 'application/pdf',
    rawText:
      'Northstar Hardware Supply\nInvoice #: NSH-5519\nEngineering Workstation Laptops (4 x $2,450.00 = $9,800.00)\n4K Thunderbolt Docks (4 x $350.00 = $1,400.00)\nSubtotal: $11,200.00\nTax: $896.00\nTotal: $12,096.00',
    lineItems: [
      {
        id: 'li-1021-1',
        description: 'Engineering Workstation Laptops (64GB RAM)',
        quantity: 4,
        unitPrice: 2450.0,
        amount: 9800.0,
        confidence: 0.96,
      },
      {
        id: 'li-1021-2',
        description: '4K Thunderbolt 4 Enterprise Docks',
        quantity: 4,
        unitPrice: 350.0,
        amount: 1400.0,
        confidence: 0.94,
      },
    ],
    fieldProvenance: {
      vendorName: {
        value: 'Northstar Hardware Supply',
        confidence: 0.97,
        sourceSnippet: 'Northstar Hardware Supply',
      },
      totalAmount: {
        value: 12096.0,
        confidence: 0.96,
        sourceSnippet: 'Total: $12,096.00',
      },
    },
    anomalies: [
      {
        code: 'HIGH_VALUE',
        severity: 'info',
        title: 'Exceeds $10,000 VP Finance threshold',
        detail: 'Total amount $12,096.00 automatically routes to VP Finance approval.',
      },
    ],
    createdAt: '2026-12-04T09:00:00.000Z',
    updatedAt: '2026-12-04T09:00:00.000Z',
  },
  {
    id: 'INV-1020',
    invoiceNumber: 'DDG-77210',
    vendorName: 'Datadog Inc.',
    vendorEmail: 'receivables@datadoghq.com',
    vendorCategory: 'Observability & Security',
    invoiceDate: '2026-11-15',
    dueDate: '2026-12-15',
    currency: 'USD',
    subtotal: 2850.0,
    taxAmount: 228.0,
    totalAmount: 3078.0,
    status: 'approved',
    approvalTier: 'finance_manager',
    riskScore: 6,
    riskLevel: 'low',
    confidence: 0.98,
    extractionEngine: 'gemini-4-hydrogen',
    documentHash: '2f8e4c1a9d6b3f0e5c8a2d4b7f9e1c3a6d8b0f2e4c7a9d1b3f5e7c9a0d2b4f6e',
    fileName: 'datadog-apm-nov.pdf',
    mimeType: 'application/pdf',
    rawText:
      'Datadog Inc.\nInvoice #: DDG-77210\nAPM Pro Hosts (60 x $35.00 = $2,100.00)\nLog Ingestion 500GB (1 x $750.00)\nSubtotal: $2,850.00\nTax: $228.00\nTotal: $3,078.00',
    lineItems: [
      {
        id: 'li-1020-1',
        description: 'APM Pro Infrastructure Hosts',
        quantity: 60,
        unitPrice: 35.0,
        amount: 2100.0,
        confidence: 0.98,
      },
      {
        id: 'li-1020-2',
        description: 'Log Ingestion & Retention Tier (500GB)',
        quantity: 1,
        unitPrice: 750.0,
        amount: 750.0,
        confidence: 0.97,
      },
    ],
    fieldProvenance: {
      vendorName: {
        value: 'Datadog Inc.',
        confidence: 0.99,
        sourceSnippet: 'Datadog Inc.',
      },
      totalAmount: {
        value: 3078.0,
        confidence: 0.98,
        sourceSnippet: 'Total: $3,078.00',
      },
    },
    anomalies: [],
    reviewerNote: 'Verified against production host count.',
    reviewedBy: 'Marcus Chen (Controller)',
    reviewedAt: '2026-12-04T05:00:00.000Z',
    createdAt: '2026-12-03T21:00:00.000Z',
    updatedAt: '2026-12-04T05:00:00.000Z',
  },
  {
    id: 'INV-1019',
    invoiceNumber: 'LNR-1102',
    vendorName: 'Linear Orbit',
    vendorEmail: 'billing@linear.app',
    vendorCategory: 'Product Engineering',
    invoiceDate: '2026-11-10',
    dueDate: '2026-12-01',
    currency: 'USD',
    subtotal: 480.0,
    taxAmount: 0.0,
    totalAmount: 480.0,
    status: 'rejected',
    approvalTier: 'auto_ready',
    riskScore: 45,
    riskLevel: 'medium',
    confidence: 0.94,
    extractionEngine: 'local-deterministic',
    documentHash: '5c9a1e3f7b2d4c8e0a6f9b1d3e5c7a9f2b4d6e8c0a1f3b5d7e9c1a3f5b7d9e0c',
    fileName: 'linear-duplicate-test.pdf',
    mimeType: 'application/pdf',
    rawText:
      'Linear Orbit\nInvoice #: LNR-1102\nLinear Plus Annual Seat True-up (30 x $16.00 = $480.00)\nTotal: $480.00',
    lineItems: [
      {
        id: 'li-1019-1',
        description: 'Linear Plus Seat True-Up (Duplicate Billing Cycle)',
        quantity: 30,
        unitPrice: 16.0,
        amount: 480.0,
        confidence: 0.94,
      },
    ],
    fieldProvenance: {
      vendorName: {
        value: 'Linear Orbit',
        confidence: 0.95,
        sourceSnippet: 'Linear Orbit',
      },
      totalAmount: {
        value: 480.0,
        confidence: 0.94,
        sourceSnippet: 'Total: $480.00',
      },
    },
    anomalies: [
      {
        code: 'OVERDUE',
        severity: 'warning',
        title: 'Invoice past due date (2026-12-01)',
        detail: 'Due date 2026-12-01 has passed; verify if already settled.',
      },
    ],
    reviewerNote: 'Rejected: already covered under annual master agreement.',
    reviewedBy: 'Elena Vance (AP Lead)',
    reviewedAt: '2026-12-03T17:00:00.000Z',
    createdAt: '2026-12-03T09:00:00.000Z',
    updatedAt: '2026-12-03T17:00:00.000Z',
  },
];

const INITIAL_AUDIT_LOG: AuditEvent[] = [
  {
    id: 'aud_seed_1',
    invoiceId: 'INV-1024',
    invoiceNumber: 'CF-2026-8841',
    action: 'extracted',
    actor: 'gemini-4-hydrogen',
    details: 'Extracted 2 line items with 97% confidence; routed to finance_manager.',
    documentHash: INITIAL_INVOICES[0].documentHash,
    timestamp: '2026-12-05T07:00:00.000Z',
  },
  {
    id: 'aud_seed_2',
    invoiceId: 'INV-1023',
    invoiceNumber: 'ACM-9042',
    action: 'audited',
    actor: 'clearithm-auditor',
    details: 'Flagged MATH_MISMATCH: stated total $4,986.00 differs from $4,536.00 by $450.00.',
    documentHash: INITIAL_INVOICES[1].documentHash,
    timestamp: '2026-12-05T01:00:00.000Z',
  },
  {
    id: 'aud_seed_3',
    invoiceId: 'INV-1022',
    invoiceNumber: 'FIG-2026-310',
    action: 'approved',
    actor: 'Elena Vance (AP Lead)',
    details: 'Approved $777.60 (auto_ready tier).',
    documentHash: INITIAL_INVOICES[2].documentHash,
    timestamp: '2026-12-04T23:00:00.000Z',
  },
  {
    id: 'aud_seed_4',
    invoiceId: 'INV-1020',
    invoiceNumber: 'DDG-77210',
    action: 'approved',
    actor: 'Marcus Chen (Controller)',
    details: 'Approved $3,078.00 after host verification.',
    documentHash: INITIAL_INVOICES[4].documentHash,
    timestamp: '2026-12-04T05:00:00.000Z',
  },
  {
    id: 'aud_seed_5',
    invoiceId: 'INV-1019',
    invoiceNumber: 'LNR-1102',
    action: 'rejected',
    actor: 'Elena Vance (AP Lead)',
    details: 'Rejected: duplicate billing cycle covered under annual agreement.',
    documentHash: INITIAL_INVOICES[5].documentHash,
    timestamp: '2026-12-03T17:00:00.000Z',
  },
];

let demoInvoices = structuredClone(INITIAL_INVOICES);
let demoAuditLog = structuredClone(INITIAL_AUDIT_LOG);

function computeDemoAnalytics(): AnalyticsData {
  const totalVolume = demoInvoices.reduce((sum, inv) => sum + inv.totalAmount, 0);
  const pendingCount = demoInvoices.filter((inv) => inv.status === 'pending_review').length;
  const flaggedCount = demoInvoices.filter((inv) => inv.status === 'needs_attention').length;
  const approvedCount = demoInvoices.filter((inv) => inv.status === 'approved').length;
  const avgConfidence = demoInvoices.length
    ? demoInvoices.reduce((sum, inv) => sum + inv.confidence, 0) / demoInvoices.length
    : 0;
  const straightThroughRate = demoInvoices.length
    ? (demoInvoices.filter((inv) => inv.approvalTier === 'auto_ready').length / demoInvoices.length) *
      100
    : 0;

  const byVendor = new Map<string, { vendor: string; total: number; count: number }>();
  const byCategory = new Map<string, { category: string; total: number; count: number }>();
  const byStatus = new Map<string, number>();

  for (const inv of demoInvoices) {
    const v = byVendor.get(inv.vendorName) ?? { vendor: inv.vendorName, total: 0, count: 0 };
    v.total += inv.totalAmount;
    v.count += 1;
    byVendor.set(inv.vendorName, v);

    const c = byCategory.get(inv.vendorCategory) ?? {
      category: inv.vendorCategory,
      total: 0,
      count: 0,
    };
    c.total += inv.totalAmount;
    c.count += 1;
    byCategory.set(inv.vendorCategory, c);

    byStatus.set(inv.status, (byStatus.get(inv.status) ?? 0) + 1);
  }

  return {
    summary: {
      totalInvoices: demoInvoices.length,
      totalVolume,
      pendingCount,
      flaggedCount,
      approvedCount,
      avgConfidence,
      straightThroughRate,
    },
    spendByVendor: Array.from(byVendor.values()).sort((a, b) => b.total - a.total),
    spendByCategory: Array.from(byCategory.values()).sort((a, b) => b.total - a.total),
    statusBreakdown: Array.from(byStatus.entries()).map(([status, count]) => ({ status, count })),
  };
}

function recordAudit(invoice: InvoiceRecord, action: string, actor: string, details: string) {
  demoAuditLog = [
    {
      id: `aud_demo_${Date.now()}`,
      invoiceId: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
      action,
      actor,
      details,
      documentHash: invoice.documentHash,
      timestamp: new Date().toISOString(),
    },
    ...demoAuditLog,
  ];
}

export const demoApi = {
  health: (): HealthInfo => ({
    status: 'ok',
    service: 'clearithm-static-preview',
    version: '1.0.0',
    geminiConfigured: false,
    geminiModel: 'gemini-4-hydrogen (preview fallback)',
    genkitFlows: ['extractInvoiceFlow', 'auditInvoiceRiskFlow', 'approvalPolicyRouterFlow'],
    invoiceCount: demoInvoices.length,
  }),

  listInvoices: (params?: { status?: string; riskLevel?: string; search?: string }) => {
    const filtered = demoInvoices.filter((inv) => {
      if (params?.status && params.status !== 'all' && inv.status !== params.status) return false;
      if (params?.riskLevel && params.riskLevel !== 'all' && inv.riskLevel !== params.riskLevel) {
        return false;
      }
      if (params?.search) {
        const q = params.search.toLowerCase();
        return (
          inv.vendorName.toLowerCase().includes(q) ||
          inv.invoiceNumber.toLowerCase().includes(q) ||
          inv.id.toLowerCase().includes(q)
        );
      }
      return true;
    });
    return { invoices: filtered, total: filtered.length };
  },

  getInvoice: (id: string) => {
    const invoice = demoInvoices.find((inv) => inv.id === id);
    if (!invoice) throw new Error(`Invoice ${id} not found`);
    return {
      invoice,
      auditEvents: demoAuditLog.filter((evt) => evt.invoiceId === id),
    };
  },

  uploadInvoice: (file: File) => {
    const now = new Date().toISOString();
    const record: InvoiceRecord = {
      id: `INV-${1025 + demoInvoices.length}`,
      invoiceNumber: `UPL-${Date.now().toString().slice(-4)}`,
      vendorName: file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ') || 'Uploaded Supplier',
      vendorEmail: 'billing@supplier.example',
      vendorCategory: 'Operations',
      invoiceDate: now.slice(0, 10),
      dueDate: now.slice(0, 10),
      currency: 'USD',
      subtotal: 640.0,
      taxAmount: 51.2,
      totalAmount: 691.2,
      status: 'pending_review',
      approvalTier: 'auto_ready',
      riskScore: 10,
      riskLevel: 'low',
      confidence: 0.92,
      extractionEngine: 'local-deterministic',
      documentHash: 'demo000000000000000000000000000000000000000000000000000000000000',
      fileName: file.name,
      mimeType: file.type || 'application/pdf',
      rawText: `Uploaded file: ${file.name}\nSubtotal: $640.00\nTax: $51.20\nTotal: $691.20`,
      lineItems: [
        {
          id: `li-${Date.now()}`,
          description: `Parsed line item from ${file.name}`,
          quantity: 1,
          unitPrice: 640.0,
          amount: 640.0,
          confidence: 0.92,
        },
      ],
      fieldProvenance: {
        vendorName: { value: file.name, confidence: 0.92, sourceSnippet: file.name },
      },
      anomalies: [],
      createdAt: now,
      updatedAt: now,
    };
    demoInvoices = [record, ...demoInvoices];
    recordAudit(record, 'extracted', 'static-preview', `Ingested ${file.name} in preview mode.`);
    return { invoice: record };
  },

  generateSample: (preset: 'saas' | 'hardware' | 'anomaly') => {
    const now = new Date().toISOString();
    const presetConfig = {
      saas: {
        vendorName: 'Vercel Enterprise',
        vendorCategory: 'Cloud Hosting',
        invoiceNumber: `VCL-${Date.now().toString().slice(-4)}`,
        subtotal: 2400.0,
        taxAmount: 192.0,
        totalAmount: 2592.0,
        status: 'pending_review' as const,
        approvalTier: 'finance_manager' as const,
        riskScore: 7,
        riskLevel: 'low' as const,
        anomalies: [],
      },
      hardware: {
        vendorName: 'Keystone Compute Systems',
        vendorCategory: 'IT Equipment',
        invoiceNumber: `KCS-${Date.now().toString().slice(-4)}`,
        subtotal: 11800.0,
        taxAmount: 944.0,
        totalAmount: 12744.0,
        status: 'pending_review' as const,
        approvalTier: 'vp_finance' as const,
        riskScore: 26,
        riskLevel: 'medium' as const,
        anomalies: [
          {
            code: 'HIGH_VALUE',
            severity: 'info' as const,
            title: 'Exceeds $10,000 VP Finance threshold',
            detail: 'Automatically escalated for controller or VP sign-off.',
          },
        ],
      },
      anomaly: {
        vendorName: 'Meridian Freight Partners',
        vendorCategory: 'Freight & Supply',
        invoiceNumber: `MFP-${Date.now().toString().slice(-4)}`,
        subtotal: 1850.0,
        taxAmount: 148.0,
        totalAmount: 2298.0,
        status: 'needs_attention' as const,
        approvalTier: 'vp_finance' as const,
        riskScore: 76,
        riskLevel: 'high' as const,
        anomalies: [
          {
            code: 'MATH_MISMATCH',
            severity: 'critical' as const,
            title: 'Total exceeds line items + tax by $300.00',
            detail: 'Line items ($1,850.00) + tax ($148.00) = $1,998.00 vs billed $2,298.00.',
          },
        ],
      },
    }[preset];

    const record: InvoiceRecord = {
      id: `INV-${1025 + demoInvoices.length}`,
      invoiceNumber: presetConfig.invoiceNumber,
      vendorName: presetConfig.vendorName,
      vendorEmail: 'billing@vendor.example',
      vendorCategory: presetConfig.vendorCategory,
      invoiceDate: now.slice(0, 10),
      dueDate: now.slice(0, 10),
      currency: 'USD',
      subtotal: presetConfig.subtotal,
      taxAmount: presetConfig.taxAmount,
      totalAmount: presetConfig.totalAmount,
      status: presetConfig.status,
      approvalTier: presetConfig.approvalTier,
      riskScore: presetConfig.riskScore,
      riskLevel: presetConfig.riskLevel,
      confidence: 0.94,
      extractionEngine: 'local-deterministic',
      documentHash: 'sample0000000000000000000000000000000000000000000000000000000000',
      fileName: `sample-${preset}.pdf`,
      mimeType: 'application/pdf',
      rawText: `${presetConfig.vendorName}\nInvoice #: ${presetConfig.invoiceNumber}\nSubtotal: $${presetConfig.subtotal.toFixed(2)}\nTax: $${presetConfig.taxAmount.toFixed(2)}\nTotal: $${presetConfig.totalAmount.toFixed(2)}`,
      lineItems: [
        {
          id: `li-${Date.now()}`,
          description: `${presetConfig.vendorCategory} service charge`,
          quantity: 1,
          unitPrice: presetConfig.subtotal,
          amount: presetConfig.subtotal,
          confidence: 0.94,
        },
      ],
      fieldProvenance: {
        vendorName: {
          value: presetConfig.vendorName,
          confidence: 0.96,
          sourceSnippet: presetConfig.vendorName,
        },
        totalAmount: {
          value: presetConfig.totalAmount,
          confidence: 0.93,
          sourceSnippet: `Total: $${presetConfig.totalAmount.toFixed(2)}`,
        },
      },
      anomalies: presetConfig.anomalies,
      createdAt: now,
      updatedAt: now,
    };

    demoInvoices = [record, ...demoInvoices];
    recordAudit(record, 'extracted', 'static-preview', `Generated ${preset} sample invoice.`);
    return { invoice: record };
  },

  updateInvoice: (id: string, patch: Partial<InvoiceRecord> & { correctionReason?: string }) => {
    const idx = demoInvoices.findIndex((inv) => inv.id === id);
    if (idx === -1) throw new Error(`Invoice ${id} not found`);
    const updated: InvoiceRecord = {
      ...demoInvoices[idx],
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    demoInvoices = demoInvoices.map((inv) => (inv.id === id ? updated : inv));
    recordAudit(
      updated,
      'edited',
      'Reviewer (Preview)',
      patch.correctionReason
        ? `Updated invoice fields (${patch.correctionReason}).`
        : 'Updated invoice fields.',
    );
    return { invoice: updated };
  },

  approveInvoice: (id: string, note?: string, reviewer?: string) => {
    const idx = demoInvoices.findIndex((inv) => inv.id === id);
    if (idx === -1) throw new Error(`Invoice ${id} not found`);
    const now = new Date().toISOString();
    const updated: InvoiceRecord = {
      ...demoInvoices[idx],
      status: 'approved',
      reviewerNote: note,
      reviewedBy: reviewer || 'AP Controller',
      reviewedAt: now,
      updatedAt: now,
    };
    demoInvoices = demoInvoices.map((inv) => (inv.id === id ? updated : inv));
    recordAudit(updated, 'approved', updated.reviewedBy || 'AP Controller', note || 'Approved.');
    return { invoice: updated };
  },

  rejectInvoice: (id: string, note?: string, reviewer?: string) => {
    const idx = demoInvoices.findIndex((inv) => inv.id === id);
    if (idx === -1) throw new Error(`Invoice ${id} not found`);
    const now = new Date().toISOString();
    const updated: InvoiceRecord = {
      ...demoInvoices[idx],
      status: 'rejected',
      reviewerNote: note,
      reviewedBy: reviewer || 'AP Controller',
      reviewedAt: now,
      updatedAt: now,
    };
    demoInvoices = demoInvoices.map((inv) => (inv.id === id ? updated : inv));
    recordAudit(updated, 'rejected', updated.reviewedBy || 'AP Controller', note || 'Rejected.');
    return { invoice: updated };
  },

  askCopilot: (id: string, question: string) => {
    const inv = demoInvoices.find((item) => item.id === id);
    if (!inv) throw new Error(`Invoice ${id} not found`);
    const expectedTotal = inv.subtotal + inv.taxAmount;
    const diff = inv.totalAmount - expectedTotal;
    const mathNote =
      Math.abs(diff) > 0.01
        ? `Calculated subtotal ($${inv.subtotal.toFixed(2)}) + tax ($${inv.taxAmount.toFixed(2)}) = $${expectedTotal.toFixed(2)}, leaving a discrepancy of $${diff.toFixed(2)}.`
        : `Subtotal ($${inv.subtotal.toFixed(2)}) + tax ($${inv.taxAmount.toFixed(2)}) matches the stated total of $${inv.totalAmount.toFixed(2)}.`;
    return {
      answer: `For ${inv.invoiceNumber} (${inv.vendorName}): ${mathNote} Policy tier is ${inv.approvalTier} with risk score ${inv.riskScore}/100. Query noted: "${question}"`,
      engine: 'local-deterministic-preview',
    };
  },

  analytics: () => computeDemoAnalytics(),

  auditLog: (invoiceId?: string) => ({
    events: invoiceId ? demoAuditLog.filter((evt) => evt.invoiceId === invoiceId) : demoAuditLog,
  }),
};
