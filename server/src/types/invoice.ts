export type InvoiceStatus =
  | 'pending_review'
  | 'approved'
  | 'rejected'
  | 'needs_attention';

export type ApprovalTier = 'auto_ready' | 'finance_manager' | 'vp_finance';

export type RiskLevel = 'low' | 'medium' | 'high';

export type ExtractionEngine = 'gemini-4-hydrogen' | 'local-deterministic';
export type DocumentKind = 'invoice' | 'credit_note';
export type RoutingDecision =
  | 'auto_approved'
  | 'human_review'
  | 'rules_error'
  | 'ocr_failure'
  | 'duplicate'
  | 'supplier_unknown'
  | 'total_mismatch'
  | 'policy_exception'
  | 'reprocess';

export interface ConfidenceBreakdown {
  fieldMin: number;
  document: number;
  supplier: number;
  rule: number;
  model: number;
}

export interface CorrectionRecord {
  field: string;
  previousValue: unknown;
  newValue: unknown;
  reason: string;
  actor: string;
  timestamp: string;
}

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

export interface InvoiceAnomaly {
  code:
    | 'MATH_MISMATCH'
    | 'DUPLICATE_INVOICE'
    | 'PROMPT_INJECTION'
    | 'HIGH_VALUE'
    | 'OVERDUE'
    | 'LOW_CONFIDENCE'
    | 'BANK_DETAIL_CHANGE'
    | 'CREDIT_NOTE'
    | 'SUSPICIOUS_UNICODE';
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
  extractionEngine: ExtractionEngine;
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
  documentKind?: DocumentKind;
  routingDecision?: RoutingDecision;
  confidenceBreakdown?: ConfidenceBreakdown;
  bankFingerprint?: string;
  reprocessingCount?: number;
  corrections?: CorrectionRecord[];
  reviewerNote?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuditEvent {
  id: string;
  tenantId?: string;
  invoiceId: string;
  invoiceNumber: string;
  action:
    | 'uploaded'
    | 'extracted'
    | 'audited'
    | 'edited'
    | 'approved'
    | 'rejected'
    | 'reprocessed'
    | 'ai_copilot_query';
  actor: string;
  details: string;
  documentHash: string;
  timestamp: string;
}

export interface IdempotencyRecord {
  tenantId: string;
  invoiceId: string;
  createdAt: string;
}

export interface DatabaseSnapshot {
  invoices: InvoiceRecord[];
  auditLog: AuditEvent[];
  idempotencyKeys?: Record<string, IdempotencyRecord>;
}
