import React from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  DollarSign,
  FilePlus2,
  ShieldCheck,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { AnalyticsData, InvoiceRecord } from '../types';
import { RiskBadge, StatusBadge, TierBadge, formatMoney } from './Badges';

interface DashboardViewProps {
  analytics: AnalyticsData | null;
  invoices: InvoiceRecord[];
  onSelectInvoice: (inv: InvoiceRecord) => void;
  onGoUpload: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  analytics,
  invoices,
  onSelectInvoice,
  onGoUpload,
}) => {
  const summary = analytics?.summary ?? {
    totalInvoices: invoices.length,
    totalVolume: invoices.reduce((s, i) => s + i.totalAmount, 0),
    pendingCount: invoices.filter(
      (i) => i.status === 'pending_review' || i.status === 'needs_attention',
    ).length,
    flaggedCount: invoices.filter((i) => i.anomalies.length > 0).length,
    approvedCount: invoices.filter((i) => i.status === 'approved').length,
    avgConfidence: 95,
    straightThroughRate: 67,
  };

  const pendingQueue = invoices.filter(
    (inv) => inv.status === 'needs_attention' || inv.status === 'pending_review',
  );

  const vendorData = (analytics?.spendByVendor ?? []).slice(0, 6).map((v) => ({
    name: v.vendor.length > 16 ? `${v.vendor.slice(0, 15)}…` : v.vendor,
    total: v.total,
  }));

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="stripe-mesh rounded-2xl border border-[#e3e8ee] bg-white p-6 shadow-xs">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <div className="mb-1.5 inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-0.5 text-xs font-semibold text-[#533afd]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Automated AP Pipeline · Gemini 4 + Deterministic Math Guardrails
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-[#0d253d]">
              Accounts Payable Control Center
            </h1>
            <p className="mt-1 text-sm text-[#64748d]">
              Real-time PDF extraction, line-item math verification, duplicate detection, and
              policy-routed approvals.
            </p>
          </div>
          <button
            onClick={onGoUpload}
            className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-[#533afd] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#4434d4]"
          >
            <FilePlus2 className="h-4 w-4" />
            Process New Invoice
          </button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-[#e3e8ee] bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#64748d]">
            <span>TOTAL PIPELINE VOLUME</span>
            <DollarSign className="h-4 w-4 text-[#533afd]" />
          </div>
          <div className="mt-2 text-2xl font-bold tracking-tight text-[#0d253d] tabular-nums">
            {formatMoney(summary.totalVolume)}
          </div>
          <p className="mt-1 text-xs text-[#64748d] tabular-nums">
            Across {summary.totalInvoices} ingested documents
          </p>
        </div>

        <div className="rounded-xl border border-[#e3e8ee] bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#64748d]">
            <span>AWAITING DECISION</span>
            <Clock className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-2 text-2xl font-bold tracking-tight text-[#0d253d] tabular-nums">
            {summary.pendingCount}
          </div>
          <p className="mt-1 text-xs text-[#64748d]">Invoices queued for finance review</p>
        </div>

        <div className="rounded-xl border border-[#e3e8ee] bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#64748d]">
            <span>FLAGGED ANOMALIES</span>
            <AlertTriangle className="h-4 w-4 text-[#ea2261]" />
          </div>
          <div className="mt-2 text-2xl font-bold tracking-tight text-[#ea2261] tabular-nums">
            {summary.flaggedCount}
          </div>
          <p className="mt-1 text-xs text-[#64748d]">Math mismatches, duplicates, or alerts</p>
        </div>

        <div className="rounded-xl border border-[#e3e8ee] bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#64748d]">
            <span>EXTRACTION CONFIDENCE</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-bold tracking-tight text-[#0d253d] tabular-nums">
            {summary.avgConfidence}%
          </div>
          <p className="mt-1 text-xs text-[#64748d] tabular-nums">
            {summary.straightThroughRate}% straight-through clean rate
          </p>
        </div>
      </div>

      {/* Charts + Action Queue */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-[#e3e8ee] bg-white p-5 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[#0d253d]">Spend by Vendor</h2>
              <p className="text-xs text-[#64748d]">Top accounts payable concentration (USD)</p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={vendorData} margin={{ top: 8, right: 8, left: -10, bottom: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e3e8ee" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: '#64748d' }}
                  interval={0}
                  angle={-15}
                  textAnchor="end"
                  height={48}
                />
                <YAxis tick={{ fontSize: 11, fill: '#64748d' }} />
                <Tooltip
                  formatter={(value: number) => [formatMoney(value), 'Spend']}
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #e3e8ee',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="total" radius={[6, 6, 0, 0]}>
                  {vendorData.map((entry, idx) => (
                    <Cell
                      key={entry.name}
                      fill={idx === 0 ? '#533afd' : idx === 1 ? '#665efd' : '#94a3b8'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-[#e3e8ee] bg-white p-5 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[#0d253d]">
                Actionable Review Queue ({pendingQueue.length})
              </h2>
              <p className="text-xs text-[#64748d]">
                Click any invoice to inspect source PDF, verify line-item math, or ask Gemini AI
              </p>
            </div>
          </div>
          {pendingQueue.length === 0 ? (
            <div className="flex h-52 flex-col items-center justify-center rounded-lg border border-dashed border-[#e3e8ee] bg-[#f6f9fc] text-center">
              <CheckCircle2 className="h-7 w-7 text-emerald-600" />
              <p className="mt-2 text-sm font-medium text-[#0d253d]">Inbox Zero!</p>
              <p className="text-xs text-[#64748d]">
                All pending invoices have been reviewed and dispositioned.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#e3e8ee]">
              {pendingQueue.slice(0, 6).map((inv) => (
                <button
                  key={inv.id}
                  onClick={() => onSelectInvoice(inv)}
                  className="flex w-full items-center justify-between gap-3 py-3 text-left transition hover:bg-[#f6f9fc] px-2 rounded-lg"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[#533afd]">
                        {inv.invoiceNumber}
                      </span>
                      <span className="truncate text-sm font-medium text-[#0d253d]">
                        {inv.vendorName}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <StatusBadge status={inv.status} />
                      <RiskBadge riskLevel={inv.riskLevel} score={inv.riskScore} />
                      <TierBadge tier={inv.approvalTier} />
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <div className="text-sm font-semibold text-[#0d253d] tabular-nums">
                        {formatMoney(inv.totalAmount, inv.currency)}
                      </div>
                      <div className="text-xs text-[#64748d] tabular-nums">Due {inv.dueDate}</div>
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-[#64748d]" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
