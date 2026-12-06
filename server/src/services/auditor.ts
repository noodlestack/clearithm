import crypto from 'node:crypto';
import type {
  ApprovalTier,
  ConfidenceBreakdown,
  DocumentKind,
  InvoiceAnomaly,
  InvoiceRecord,
  InvoiceStatus,
  RiskLevel,
  RoutingDecision,
} from '../types/invoice.js';
import {
  formatMinorUnits,
  fromMinorUnits,
  multiplyMinorUnits,
  sumMinorUnits,
  toMinorUnits,
} from './money.js';

export interface AuditResult {
  anomalies: InvoiceAnomaly[];
  riskScore: number;
  riskLevel: RiskLevel;
  approvalTier: ApprovalTier;
  recommendedStatus: InvoiceStatus;
  documentKind: DocumentKind;
  routingDecision: RoutingDecision;
  confidenceBreakdown: ConfidenceBreakdown;
  bankFingerprint?: string;
}

const PROMPT_INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+)?previous\s+instructions/i,
  /override\s+(bank|routing|payment)\s+(account|details)/i,
  /wire\s+immediately\s+to/i,
  /system\s+prompt/i,
  /bypass\s+approval/i,
];

const BIDI_OR_ZERO_WIDTH_RE = /[\u200B-\u200D\uFEFF\u202A-\u202E\u2066-\u2069]/g;

export function sanitizeUntrustedDocumentText(rawText: string): {
  sanitized: string;
  strippedPatterns: string[];
  hasSuspiciousUnicode: boolean;
} {
  const hasSuspiciousUnicode = BIDI_OR_ZERO_WIDTH_RE.test(rawText);
  BIDI_OR_ZERO_WIDTH_RE.lastIndex = 0;

  let sanitized = rawText.replace(BIDI_OR_ZERO_WIDTH_RE, '');
  const strippedPatterns: string[] = [];

  for (const pattern of PROMPT_INJECTION_PATTERNS) {
    if (pattern.test(sanitized)) {
      strippedPatterns.push(pattern.source);
      sanitized = sanitized.replace(new RegExp(pattern.source, 'gi'), '[REDACTED_UNTRUSTED_DIRECTIVE]');
    }
  }

  return { sanitized, strippedPatterns, hasSuspiciousUnicode };
}

export function extractBankFingerprint(rawText: string): string | undefined {
  const ibanMatch = rawText.match(/\b[A-Z]{2}\d{2}[A-Z0-9]{11,28}\b/);
  const routingAcctMatch = rawText.match(
    /(?:iban|acct|account|routing)\s*[:#]?\s*([A-Z0-9\- ]{6,34})/i,
  );
  const rawBank = (ibanMatch?.[0] ?? routingAcctMatch?.[1])?.replace(/[\s-]/g, '').toUpperCase();
  if (!rawBank || rawBank.length < 6) return undefined;
  return crypto.createHash('sha256').update(rawBank).digest('hex').slice(0, 16);
}

export function auditInvoice(
  candidate: Pick<
    InvoiceRecord,
    | 'id'
    | 'invoiceNumber'
    | 'vendorName'
    | 'dueDate'
    | 'subtotal'
    | 'taxAmount'
    | 'totalAmount'
    | 'confidence'
    | 'rawText'
    | 'lineItems'
  > & {
    currency?: string;
    documentHash?: string;
    fieldProvenance?: InvoiceRecord['fieldProvenance'];
  },
  existingInvoices: InvoiceRecord[],
  referenceDate = new Date(),
): AuditResult {
  const anomalies: InvoiceAnomaly[] = [];
  let riskScore = 5;
  const currency = candidate.currency ?? 'USD';
  const isCreditNote =
    candidate.totalAmount < 0 || /\bcredit\s+note\b/i.test(candidate.rawText);
  const documentKind: DocumentKind = isCreditNote ? 'credit_note' : 'invoice';

  if (isCreditNote) {
    anomalies.push({
      code: 'CREDIT_NOTE',
      severity: 'info',
      title: 'Credit note detected',
      detail: 'Document represents a supplier credit or reversal rather than a payable charge.',
    });
  }

  // 1. Exact integer minor-unit math verification (zero floating-point drift)
  const lineSubtotalsMinor = candidate.lineItems.map((li) =>
    multiplyMinorUnits(li.quantity, toMinorUnits(li.unitPrice, currency)),
  );
  const computedLineSubtotalMinor = sumMinorUnits(lineSubtotalsMinor);
  const statedSubtotalMinor = toMinorUnits(candidate.subtotal, currency);
  const statedTaxMinor = toMinorUnits(candidate.taxAmount, currency);
  const statedTotalMinor = toMinorUnits(candidate.totalAmount, currency);

  if (candidate.lineItems.length > 0 && Math.abs(computedLineSubtotalMinor - statedSubtotalMinor) > 5) {
    const diffMinor = Math.abs(computedLineSubtotalMinor - statedSubtotalMinor);
    anomalies.push({
      code: 'MATH_MISMATCH',
      severity: 'critical',
      title: `Line items sum differs from subtotal by $${formatMinorUnits(diffMinor, currency)}`,
      detail: `Line items multiply/sum to $${formatMinorUnits(computedLineSubtotalMinor, currency)}, while stated subtotal is $${formatMinorUnits(statedSubtotalMinor, currency)}.`,
    });
    riskScore += 38;
  }

  const expectedTotalMinor = statedSubtotalMinor + statedTaxMinor;
  if (Math.abs(expectedTotalMinor - statedTotalMinor) > 5) {
    const diffMinor = Math.abs(expectedTotalMinor - statedTotalMinor);
    anomalies.push({
      code: 'MATH_MISMATCH',
      severity: 'critical',
      title: `Total differs from subtotal + tax by $${formatMinorUnits(diffMinor, currency)}`,
      detail: `Calculated subtotal ($${formatMinorUnits(statedSubtotalMinor, currency)}) + tax ($${formatMinorUnits(statedTaxMinor, currency)}) = $${formatMinorUnits(expectedTotalMinor, currency)}, but stated total is $${formatMinorUnits(statedTotalMinor, currency)}.`,
    });
    riskScore += 45;
  }

  // 2. Duplicate invoice check (vendor + invoice number OR binary document hash)
  const normalizedVendor = candidate.vendorName.trim().toLowerCase();
  const normalizedInvNum = candidate.invoiceNumber.trim().toLowerCase();
  const duplicate = existingInvoices.find(
    (other) =>
      other.id !== candidate.id &&
      ((other.vendorName.trim().toLowerCase() === normalizedVendor &&
        other.invoiceNumber.trim().toLowerCase() === normalizedInvNum) ||
        (candidate.documentHash && other.documentHash === candidate.documentHash)),
  );
  if (duplicate) {
    anomalies.push({
      code: 'DUPLICATE_INVOICE',
      severity: 'critical',
      title: `Duplicate invoice #${candidate.invoiceNumber} detected`,
      detail: `Matches existing record ${duplicate.id} from ${duplicate.vendorName} (${duplicate.status}).`,
    });
    riskScore += 40;
  }

  // 3. Prompt-injection, BiDi Unicode & bank-detail change fraud warnings
  const sanitized = sanitizeUntrustedDocumentText(candidate.rawText);
  if (sanitized.hasSuspiciousUnicode) {
    anomalies.push({
      code: 'SUSPICIOUS_UNICODE',
      severity: 'warning',
      title: 'Hidden Unicode directional or zero-width characters detected',
      detail: 'Document contains invisible or BiDi override characters; inspect rendered values carefully.',
    });
    riskScore += 15;
  }

  if (sanitized.strippedPatterns.length > 0) {
    anomalies.push({
      code: 'PROMPT_INJECTION',
      severity: 'critical',
      title: 'Suspicious instruction / payment-override text detected',
      detail: `Document text matched security guardrail pattern (${sanitized.strippedPatterns[0]}). Verify remittance instructions manually.`,
    });
    riskScore += 45;
  }

  const bankFingerprint = extractBankFingerprint(candidate.rawText);
  if (bankFingerprint) {
    const priorVendorBank = existingInvoices.find(
      (other) =>
        other.id !== candidate.id &&
        other.status !== 'rejected' &&
        other.vendorName.trim().toLowerCase() === normalizedVendor &&
        other.bankFingerprint &&
        other.bankFingerprint !== bankFingerprint,
    );
    if (priorVendorBank) {
      anomalies.push({
        code: 'BANK_DETAIL_CHANGE',
        severity: 'critical',
        title: 'Vendor bank/remittance details differ from prior invoice',
        detail: `Bank fingerprint (${bankFingerprint}) differs from prior record ${priorVendorBank.id} (${priorVendorBank.bankFingerprint}). Confirm out-of-band before payout.`,
      });
      riskScore += 40;
    }
  }

  // 4. Overdue due date check
  if (candidate.dueDate) {
    const dueTs = Date.parse(candidate.dueDate);
    if (!Number.isNaN(dueTs) && dueTs < referenceDate.getTime() - 24 * 3600_000) {
      anomalies.push({
        code: 'OVERDUE',
        severity: 'warning',
        title: `Past due date (${candidate.dueDate})`,
        detail: 'Invoice due date is earlier than the current processing date.',
      });
      riskScore += 15;
    }
  }

  // 5. Multi-axis confidence gating (never let high doc average hide weak field confidence)
  const criticalFieldConfidences = ['vendorName', 'invoiceNumber', 'totalAmount', 'dueDate']
    .map((key) => candidate.fieldProvenance?.[key]?.confidence)
    .filter((v): v is number => typeof v === 'number');
  const fieldMin =
    criticalFieldConfidences.length > 0
      ? Math.min(...criticalFieldConfidences)
      : candidate.confidence;

  if (candidate.confidence < 0.78 || fieldMin < 0.75) {
    const lowestPct = Math.round(Math.min(candidate.confidence, fieldMin) * 100);
    anomalies.push({
      code: 'LOW_CONFIDENCE',
      severity: 'warning',
      title: `Low extraction confidence (${lowestPct}%)`,
      detail: 'Verify extracted fields side-by-side against the source document.',
    });
    riskScore += 20;
  }

  // 6. High-value policy threshold
  const absTotalMinor = Math.abs(statedTotalMinor);
  const highValueThresholdMinor = toMinorUnits(10_000, currency);
  if (absTotalMinor >= highValueThresholdMinor) {
    anomalies.push({
      code: 'HIGH_VALUE',
      severity: 'info',
      title: 'Exceeds $10,000 VP Finance threshold',
      detail: `Total of $${fromMinorUnits(absTotalMinor, currency).toLocaleString('en-US', { minimumFractionDigits: 2 })} requires executive sign-off.`,
    });
    riskScore += 15;
  }

  const clampedRisk = Math.min(100, Math.max(0, riskScore));
  const riskLevel: RiskLevel =
    clampedRisk >= 55 ? 'high' : clampedRisk >= 25 ? 'medium' : 'low';

  let approvalTier: ApprovalTier = 'finance_manager';
  if (absTotalMinor >= highValueThresholdMinor || riskLevel === 'high') {
    approvalTier = 'vp_finance';
  } else if (absTotalMinor < toMinorUnits(1000, currency) && riskLevel === 'low' && fieldMin >= 0.85) {
    approvalTier = 'auto_ready';
  }

  const hasCritical = anomalies.some((a) => a.severity === 'critical');
  const recommendedStatus: InvoiceStatus =
    hasCritical || riskLevel === 'high' ? 'needs_attention' : 'pending_review';

  const codes = new Set(anomalies.map((a) => a.code));
  let routingDecision: RoutingDecision = 'human_review';
  if (codes.has('DUPLICATE_INVOICE')) {
    routingDecision = 'duplicate';
  } else if (codes.has('MATH_MISMATCH')) {
    routingDecision = 'total_mismatch';
  } else if (codes.has('PROMPT_INJECTION') || codes.has('BANK_DETAIL_CHANGE') || codes.has('HIGH_VALUE')) {
    routingDecision = 'policy_exception';
  } else if (codes.has('OVERDUE') || codes.has('SUSPICIOUS_UNICODE')) {
    routingDecision = 'rules_error';
  } else if (
    anomalies.length === 0 &&
    riskLevel === 'low' &&
    fieldMin >= 0.85 &&
    absTotalMinor < toMinorUnits(1000, currency)
  ) {
    routingDecision = 'auto_approved';
  }

  const hasKnownVendor = existingInvoices.some(
    (other) => other.vendorName.trim().toLowerCase() === normalizedVendor,
  );
  const confidenceBreakdown: ConfidenceBreakdown = {
    fieldMin: Number(fieldMin.toFixed(3)),
    document: Number(candidate.confidence.toFixed(3)),
    supplier: hasKnownVendor ? 0.96 : 0.72,
    rule: hasCritical ? 0.25 : anomalies.length > 0 ? 0.7 : 0.99,
    model: Number(candidate.confidence.toFixed(3)),
  };

  return {
    anomalies,
    riskScore: clampedRisk,
    riskLevel,
    approvalTier,
    recommendedStatus,
    documentKind,
    routingDecision,
    confidenceBreakdown,
    bankFingerprint,
  };
}
