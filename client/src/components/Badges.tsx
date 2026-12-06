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
    label: 'Pending Review',
    cls: 'bg-indigo-50 text-[#533afd] border-indigo-200',
    dot: 'bg-[#533afd]',
  },
  needs_attention: {
    label: 'Needs Attention',
    cls: 'bg-rose-50 text-[#ea2261] border-rose-200',
    dot: 'bg-[#ea2261]',
  },
  approved: {
    label: 'Approved',
    cls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dot: 'bg-emerald-600',
  },
  rejected: {
    label: 'Rejected',
    cls: 'bg-slate-100 text-slate-600 border-slate-200',
    dot: 'bg-slate-500',
  },
};

export const StatusBadge: React.FC<{ status: InvoiceStatus }> = ({ status }) => {
  const cfg = STATUS_STYLES[status] ?? STATUS_STYLES.pending_review;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${cfg.cls}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
};

const RISK_STYLES: Record<RiskLevel, string> = {
  low: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  medium: 'bg-amber-50 text-amber-700 border-amber-200',
  high: 'bg-rose-50 text-[#ea2261] border-rose-200',
};

export const RiskBadge: React.FC<{ riskLevel: RiskLevel; score: number }> = ({
  riskLevel,
  score,
}) => (
  <span
    className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium tabular-nums ${RISK_STYLES[riskLevel]}`}
  >
    {riskLevel.toUpperCase()} · {score}
  </span>
);

const TIER_LABELS: Record<ApprovalTier, string> = {
  auto_ready: 'Auto-Ready (<$1k)',
  finance_manager: 'Finance Manager',
  vp_finance: 'VP Finance',
};

export const TierBadge: React.FC<{ tier: ApprovalTier }> = ({ tier }) => (
  <span className="inline-flex items-center rounded-md border border-[#e3e8ee] bg-[#f6f9fc] px-2 py-0.5 text-xs font-medium text-[#273951]">
    {TIER_LABELS[tier]}
  </span>
);
