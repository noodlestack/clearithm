import React from 'react';
import type { ApprovalTier, InvoiceStatus, RiskLevel } from '../types';

export function formatMoney(amount: number, currency = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

const STATUS_STYLES: Record<InvoiceStatus, { label: string; cls: string; dot: string }> = {
  pending_review: {
    label: 'Pending review',
    cls: 'bg-[#efe9df] text-[#1f1b16] border-[#1f1b16]/12',
    dot: 'bg-[#166534]',
  },
  needs_attention: {
    label: 'Needs attention',
    cls: 'bg-red-50 text-[#b91c1c] border-red-200',
    dot: 'bg-[#b91c1c]',
  },
  approved: {
    label: 'Approved',
    cls: 'bg-emerald-50 text-[#15803d] border-emerald-200',
    dot: 'bg-[#15803d]',
  },
  rejected: {
    label: 'Rejected',
    cls: 'bg-[#f7f4ee] text-[#5e554a] border-[#1f1b16]/12',
    dot: 'bg-[#7b7266]',
  },
};

export const StatusBadge: React.FC<{ status: InvoiceStatus }> = ({ status }) => {
  const cfg = STATUS_STYLES[status] ?? STATUS_STYLES.pending_review;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium ${cfg.cls}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
};

const RISK_STYLES: Record<RiskLevel, string> = {
  low: 'bg-emerald-50 text-[#15803d] border-emerald-200',
  medium: 'bg-amber-50 text-[#b45309] border-amber-200',
  high: 'bg-red-50 text-[#b91c1c] border-red-200',
};

const RISK_LABELS: Record<RiskLevel, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
};

export const RiskBadge: React.FC<{ riskLevel: RiskLevel; score: number }> = ({
  riskLevel,
  score,
}) => (
  <span
    className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium tabular-nums ${RISK_STYLES[riskLevel]}`}
  >
    {RISK_LABELS[riskLevel]} · {score}
  </span>
);

const TIER_LABELS: Record<ApprovalTier, string> = {
  auto_ready: 'Auto-ready (<$1k)',
  finance_manager: 'Finance manager',
  vp_finance: 'VP finance',
};

export const TierBadge: React.FC<{ tier: ApprovalTier }> = ({ tier }) => (
  <span className="inline-flex items-center rounded-md border border-[#1f1b16]/10 bg-[#f7f4ee] px-2 py-0.5 text-xs font-medium text-[#5e554a]">
    {TIER_LABELS[tier]}
  </span>
);
