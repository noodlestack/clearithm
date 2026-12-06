export type InvoiceStatus =
  | 'pending_review'
  | 'approved'
  | 'rejected'
  | 'needs_attention';

export type ApprovalTier = 'auto_ready' | 'finance_manager' | 'vp_finance';
export type RiskLevel = 'low' | 'medium' | 'high';

export interface LineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  amount: number;
  confidence?: number;
}

export interface FieldProvenance {
  value: string | number;
  confidence: number;
  sourceSnippet: string;
  rawValue?: string | number;
  normalizedValue?: string | number;
  extractor?: string;
  modelVersion?: string;
  promptVersion?: string;
  page?: number;
  validationStatus?: 'valid' | 'warning' | 'invalid' | 'corrected';
  humanCorrectedAt?: string;
}

export interface ConfidenceBreakdown {
  fieldMin: number;
  document: number;
  supplier: number;
  rule: number;
  model: number;
}

export interface InvoiceAnomaly {
  code: string;
  severity: 'info' | 'warning' | 'critical';
  title: string;
  detail: string;
}

export interface InvoiceRecord {
  id: string;
  invoiceNumber: string;
  vendorName: string;
  vendorEmail: string;
  vendorCategory: string;
  invoiceDate: string;
  dueDate: string;
  currency: string;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  status: InvoiceStatus;
  approvalTier: ApprovalTier;
  riskScore: number;
  riskLevel: RiskLevel;
  confidence: number;
  extractionEngine: 'gemini-4-hydrogen' | 'local-deterministic';
  interactionId?: string;
  documentHash: string;
  fileName: string;
  filePath?: string;
  mimeType: string;
  rawText: string;
  lineItems: LineItem[];
  fieldProvenance: Record<string, FieldProvenance>;
  anomalies: InvoiceAnomaly[];
  tenantId?: string;
  documentKind?: 'invoice' | 'credit_note';
  routingDecision?: string;
  confidenceBreakdown?: ConfidenceBreakdown;
  bankFingerprint?: string;
  reprocessingCount?: number;
  reviewerNote?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuditEvent {
  id: string;
  invoiceId: string;
  invoiceNumber: string;
  action: string;
  actor: string;
  details: string;
  documentHash: string;
  timestamp: string;
}

export interface HealthInfo {
  status: string;
  service: string;
  version: string;
  geminiConfigured: boolean;
  geminiModel: string;
  genkitFlows: string[];
  invoiceCount: number;
}

export interface AnalyticsData {
  summary: {
    totalInvoices: number;
    totalVolume: number;
    pendingCount: number;
    flaggedCount: number;
    approvedCount: number;
    avgConfidence: number;
    straightThroughRate: number;
  };
  spendByVendor: Array<{ vendor: string; total: number; count: number }>;
  spendByCategory: Array<{ category: string; total: number; count: number }>;
  statusBreakdown: Array<{ status: string; count: number }>;
}
