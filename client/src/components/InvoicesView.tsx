import React, { useMemo, useState } from 'react';
import { Download, Search, ShieldAlert } from 'lucide-react';
import type { InvoiceRecord, InvoiceStatus } from '../types';
import { RiskBadge, StatusBadge, TierBadge, formatMoney } from './Badges';

interface InvoicesViewProps {
  invoices: InvoiceRecord[];
  onSelectInvoice: (inv: InvoiceRecord) => void;
}

const STATUS_TABS: Array<{ key: 'all' | InvoiceStatus; label: string }> = [
  { key: 'all', label: 'All Invoices' },
  { key: 'needs_attention', label: 'Needs Attention' },
  { key: 'pending_review', label: 'Pending Review' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' },
];

export const InvoicesView: React.FC<InvoicesViewProps> = ({ invoices, onSelectInvoice }) => {
  const [statusFilter, setStatusFilter] = useState<'all' | InvoiceStatus>('all');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return invoices.filter((inv) => {
      if (statusFilter !== 'all' && inv.status !== statusFilter) return false;
      if (!q) return true;
      return (
        inv.id.toLowerCase().includes(q) ||
        inv.invoiceNumber.toLowerCase().includes(q) ||
        inv.vendorName.toLowerCase().includes(q) ||
        inv.vendorCategory.toLowerCase().includes(q)
      );
    });
  }, [invoices, statusFilter, search]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold text-[#0d253d]">Invoice Ledger</h1>
          <p className="text-xs text-[#64748d]">
            Centralized view of extracted invoice data, risk scores, and approval status
          </p>
        </div>
        <a
          href="/api/invoices/export/csv"
          className="inline-flex items-center gap-2 rounded-lg border border-[#e3e8ee] bg-white px-3.5 py-2 text-xs font-semibold text-[#0d253d] shadow-2xs transition hover:bg-[#f6f9fc]"
        >
          <Download className="h-3.5 w-3.5 text-[#533afd]" />
          Export CSV Ledger
        </a>
      </div>

      {/* Filters */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#e3e8ee] bg-white p-3 lg:flex-row lg:items-center">
        <div className="flex flex-wrap gap-1">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setStatusFilter(tab.key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'bg-[#533afd] text-white'
                    : 'text-[#64748d] hover:bg-[#f6f9fc] hover:text-[#0d253d]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
        <div className="relative w-full lg:w-72">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#64748d]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search vendor, ID, or invoice #..."
            className="w-full rounded-lg border border-[#e3e8ee] bg-[#f6f9fc] py-1.5 pr-3 pl-9 text-xs text-[#0d253d] outline-none focus:border-[#533afd] focus:bg-white"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-[#e3e8ee] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#e3e8ee] bg-[#f6f9fc] text-[11px] font-semibold uppercase tracking-wider text-[#64748d]">
                <th className="px-4 py-3">Invoice</th>
                <th className="px-4 py-3">Vendor</th>
                <th className="px-4 py-3">Due Date</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Risk</th>
                <th className="px-4 py-3">Routing Tier</th>
                <th className="px-4 py-3 text-right">Confidence</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e3e8ee]">
              {filtered.map((inv) => (
                <tr
                  key={inv.id}
                  onClick={() => onSelectInvoice(inv)}
                  className="cursor-pointer transition hover:bg-[#f6f9fc]"
                >
                  <td className="px-4 py-3.5">
                    <div className="font-mono font-semibold text-[#533afd]">
                      {inv.invoiceNumber}
                    </div>
                    <div className="text-[11px] text-[#64748d]">{inv.id}</div>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="font-medium text-[#0d253d]">{inv.vendorName}</div>
                    <div className="text-[11px] text-[#64748d]">{inv.vendorCategory}</div>
                  </td>
                  <td className="px-4 py-3.5 tabular-nums text-[#273951]">{inv.dueDate}</td>
                  <td className="px-4 py-3.5 text-right font-semibold text-[#0d253d] tabular-nums">
                    {formatMoney(inv.totalAmount, inv.currency)}
                  </td>
                  <td className="px-4 py-3.5">
                    <StatusBadge status={inv.status} />
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-1.5">
                      <RiskBadge riskLevel={inv.riskLevel} score={inv.riskScore} />
                      {inv.anomalies.length > 0 && (
                        <span title={`${inv.anomalies.length} anomaly flag(s)`}>
                          <ShieldAlert className="h-3.5 w-3.5 text-[#ea2261]" />
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <TierBadge tier={inv.approvalTier} />
                  </td>
                  <td className="px-4 py-3.5 text-right tabular-nums">
                    <span className="font-medium text-[#0d253d]">
                      {Math.round(inv.confidence * 100)}%
                    </span>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-sm text-[#64748d]">
                    No invoices match the current filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
