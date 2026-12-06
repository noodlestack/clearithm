import React from 'react';
import { FilePlus2 } from 'lucide-react';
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
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#1f1b16]/10 pb-5 md:flex-row md:items-center">
        <div>
          <h1 className="text-2xl font-medium tracking-tight text-[#1f1b16]">
            Accounts payable
          </h1>
          <p className="mt-1 text-sm text-[#5e554a]">
            PDF extraction, minor-unit math reconciliation, duplicate checks, and policy-routed approvals.
          </p>
        </div>
        <button
          onClick={onGoUpload}
          className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg bg-[#166534] px-4 text-sm font-medium text-white transition-colors duration-150 hover:bg-[#14532d]"
        >
          <FilePlus2 className="h-4 w-4 stroke-[1.5]" />
          Process invoice
        </button>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-[#1f1b16]/10 bg-white p-5">
          <div className="text-xs font-medium text-[#7b7266]">Pipeline volume</div>
          <div className="mt-2 text-[28px] leading-none font-medium tracking-tight text-[#1f1b16] tabular-nums">
            {formatMoney(summary.totalVolume)}
          </div>
          <p className="mt-2 text-xs text-[#7b7266] tabular-nums">
            {summary.totalInvoices} ingested documents
          </p>
        </div>

        <div className="rounded-xl border border-[#1f1b16]/10 bg-white p-5">
          <div className="text-xs font-medium text-[#7b7266]">Awaiting decision</div>
          <div className="mt-2 text-[28px] leading-none font-medium tracking-tight text-[#1f1b16] tabular-nums">
            {summary.pendingCount}
          </div>
          <p className="mt-2 text-xs text-[#7b7266]">Queued for finance review</p>
        </div>

        <div className="rounded-xl border border-[#1f1b16]/10 bg-white p-5">
          <div className="text-xs font-medium text-[#7b7266]">Flagged anomalies</div>
          <div className="mt-2 text-[28px] leading-none font-medium tracking-tight text-[#b91c1c] tabular-nums">
            {summary.flaggedCount}
          </div>
          <p className="mt-2 text-xs text-[#7b7266]">Math, duplicate, or bank alerts</p>
        </div>

        <div className="rounded-xl border border-[#1f1b16]/10 bg-white p-5">
          <div className="text-xs font-medium text-[#7b7266]">Average confidence</div>
          <div className="mt-2 text-[28px] leading-none font-medium tracking-tight text-[#1f1b16] tabular-nums">
            {summary.avgConfidence}%
          </div>
          <p className="mt-2 text-xs text-[#7b7266] tabular-nums">
            {summary.straightThroughRate}% clean rate
          </p>
        </div>
      </div>

      {/* Charts + Action Queue */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-[#1f1b16]/10 bg-white p-5 lg:col-span-5">
          <div className="mb-4">
            <h2 className="text-sm font-medium text-[#1f1b16]">Spend by vendor</h2>
            <p className="text-xs text-[#7b7266]">Top accounts payable concentration (USD)</p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={vendorData} margin={{ top: 8, right: 8, left: -10, bottom: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(31,27,22,0.08)" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: '#7b7266' }}
                  interval={0}
                  angle={-12}
                  textAnchor="end"
                  height={48}
                />
                <YAxis tick={{ fontSize: 11, fill: '#7b7266' }} />
                <Tooltip
                  formatter={(value: number) => [formatMoney(value), 'Spend']}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid rgba(31,27,22,0.12)',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="total" radius={[4, 4, 0, 0]}>
                  {vendorData.map((entry, idx) => (
                    <Cell
                      key={entry.name}
                      fill={idx === 0 ? '#166534' : '#cfc8bc'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-[#1f1b16]/10 bg-white p-5 lg:col-span-7">
          <div className="mb-4">
            <h2 className="text-sm font-medium text-[#1f1b16] tabular-nums">
              Review queue ({pendingQueue.length})
            </h2>
            <p className="text-xs text-[#7b7266]">
              Select an invoice to inspect source PDF, verify minor-unit math, or query the audit copilot.
            </p>
          </div>
          {pendingQueue.length === 0 ? (
            <div className="flex h-52 flex-col items-center justify-center rounded-lg border border-dashed border-[#1f1b16]/15 bg-[#f7f4ee] text-center">
              <p className="text-sm font-medium text-[#1f1b16]">No pending invoices</p>
              <p className="mt-1 text-xs text-[#7b7266]">
                All queued invoices have been reviewed and dispositioned.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#1f1b16]/10">
              {pendingQueue.slice(0, 6).map((inv) => (
                <button
                  key={inv.id}
                  onClick={() => onSelectInvoice(inv)}
                  className="flex w-full items-center justify-between gap-3 rounded-lg px-2 py-3 text-left transition-colors duration-150 hover:bg-[#f7f4ee]"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-medium text-[#166534]">
                        {inv.invoiceNumber}
                      </span>
                      <span className="truncate text-sm font-medium text-[#1f1b16]">
                        {inv.vendorName}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <StatusBadge status={inv.status} />
                      <RiskBadge riskLevel={inv.riskLevel} score={inv.riskScore} />
                      <TierBadge tier={inv.approvalTier} />
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <div className="text-right">
                      <div className="text-sm font-medium text-[#1f1b16] tabular-nums">
                        {formatMoney(inv.totalAmount, inv.currency)}
                      </div>
                      <div className="text-xs text-[#7b7266] tabular-nums">Due {inv.dueDate}</div>
                    </div>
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
