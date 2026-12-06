import type {
  ApprovalTier,
  InvoiceAnomaly,
  InvoiceRecord,
  InvoiceStatus,
  RiskLevel,
} from '../types/invoice.js';

export interface AuditResult {
  anomalies: InvoiceAnomaly[];
  riskScore: number;
  riskLevel: RiskLevel;
  approvalTier: ApprovalTier;
  recommendedStatus: InvoiceStatus;
}

const PROMPT_INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+)?previous\s+instructions/i,
  /override\s+(bank|routing|payment)\s+(account|details)/i,
  /wire\s+immediately\s+to/i,
  /system\s+prompt/i,
  /bypass\s+approval/i,
];

function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100;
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
  >,
  existingInvoices: InvoiceRecord[],
  referenceDate = new Date(),
): AuditResult {
  const anomalies: InvoiceAnomaly[] = [];
  let riskScore = 5;

  // 1. Line-item math verification
  const computedLineSubtotal = roundCurrency(
    candidate.lineItems.reduce((sum, li) => sum + li.quantity * li.unitPrice, 0),
  );
  if (candidate.lineItems.length > 0 && Math.abs(computedLineSubtotal - candidate.subtotal) > 0.05) {
    const diff = roundCurrency(Math.abs(computedLineSubtotal - candidate.subtotal));
    anomalies.push({
      code: 'MATH_MISMATCH',
      severity: 'critical',
      title: `Line items sum differs from subtotal by $${diff.toFixed(2)}`,
      detail: `Line items multiply/sum to $${computedLineSubtotal.toFixed(2)}, while stated subtotal is $${candidate.subtotal.toFixed(2)}.`,
    });
    riskScore += 38;
  }

  const expectedTotal = roundCurrency(candidate.subtotal + candidate.taxAmount);
  if (Math.abs(expectedTotal - candidate.totalAmount) > 0.05) {
    const diff = roundCurrency(Math.abs(expectedTotal - candidate.totalAmount));
    anomalies.push({
      code: 'MATH_MISMATCH',
      severity: 'critical',
      title: `Total differs from subtotal + tax by $${diff.toFixed(2)}`,
      detail: `Calculated subtotal ($${candidate.subtotal.toFixed(2)}) + tax ($${candidate.taxAmount.toFixed(2)}) = $${expectedTotal.toFixed(2)}, but stated total is $${candidate.totalAmount.toFixed(2)}.`,
    });
    riskScore += 45;
  }

  // 2. Duplicate invoice check
  const normalizedVendor = candidate.vendorName.trim().toLowerCase();
  const normalizedInvNum = candidate.invoiceNumber.trim().toLowerCase();
  const duplicate = existingInvoices.find(
    (other) =>
      other.id !== candidate.id &&
      other.vendorName.trim().toLowerCase() === normalizedVendor &&
      other.invoiceNumber.trim().toLowerCase() === normalizedInvNum,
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

  // 3. Prompt-injection / social-engineering scan (from antinet security-scan)
  for (const pattern of PROMPT_INJECTION_PATTERNS) {
    if (pattern.test(candidate.rawText)) {
      anomalies.push({
        code: 'PROMPT_INJECTION',
        severity: 'critical',
        title: 'Suspicious instruction / payment-override text detected',
        detail: `Document text matched security guardrail pattern (${pattern.source}). Verify remittance instructions manually.`,
      });
      riskScore += 45;
      break;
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

  // 5. Low extraction confidence check
  if (candidate.confidence < 0.78) {
    anomalies.push({
      code: 'LOW_CONFIDENCE',
      severity: 'warning',
      title: `Low extraction confidence (${Math.round(candidate.confidence * 100)}%)`,
      detail: 'Verify extracted fields side-by-side against the source document.',
    });
    riskScore += 20;
  }

  // 6. High-value policy threshold
  if (candidate.totalAmount >= 10000) {
    anomalies.push({
      code: 'HIGH_VALUE',
      severity: 'info',
      title: 'Exceeds $10,000 VP Finance threshold',
      detail: `Total of $${candidate.totalAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })} requires executive sign-off.`,
    });
    riskScore += 15;
  }

  const clampedRisk = Math.min(100, Math.max(0, riskScore));
  const riskLevel: RiskLevel =
    clampedRisk >= 55 ? 'high' : clampedRisk >= 25 ? 'medium' : 'low';

  let approvalTier: ApprovalTier = 'finance_manager';
  if (candidate.totalAmount >= 10000 || riskLevel === 'high') {
    approvalTier = 'vp_finance';
  } else if (candidate.totalAmount < 1000 && riskLevel === 'low') {
    approvalTier = 'auto_ready';
  }

  const hasCritical = anomalies.some((a) => a.severity === 'critical');
  const recommendedStatus: InvoiceStatus =
    hasCritical || riskLevel === 'high' ? 'needs_attention' : 'pending_review';

  return {
    anomalies,
    riskScore: clampedRisk,
    riskLevel,
    approvalTier,
    recommendedStatus,
  };
}
