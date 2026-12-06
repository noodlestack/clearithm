import React from 'react';
import { History } from 'lucide-react';
import type { AuditEvent } from '../types';

export const AuditLogView: React.FC<{ events: AuditEvent[] }> = ({ events }) => (
  <div className="space-y-4">
    <div>
      <h1 className="text-xl font-semibold text-[#0d253d]">Provenance & Audit Ledger</h1>
      <p className="text-xs text-[#64748d]">
        Immutable record of document ingestion hashes, AI extractions, audit flags, and approval
        decisions
      </p>
    </div>

    <div className="overflow-hidden rounded-xl border border-[#e3e8ee] bg-white">
      <div className="divide-y divide-[#e3e8ee]">
        {events.map((evt) => (
          <div
            key={evt.id}
            className="flex flex-col justify-between gap-2 px-5 py-3.5 sm:flex-row sm:items-center"
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 font-mono font-semibold uppercase text-[#533afd]">
                  <History className="h-3 w-3" />
                  {evt.action}
                </span>
                <span className="font-mono font-semibold text-[#0d253d]">
                  {evt.invoiceNumber}
                </span>
                <span className="text-[#64748d]">by {evt.actor}</span>
              </div>
              <p className="text-xs text-[#273951]">{evt.details}</p>
            </div>
            <div className="text-left sm:text-right">
              <div className="font-mono text-[11px] text-[#64748d]">
                sha256:{evt.documentHash.slice(0, 12)}…
              </div>
              <div className="text-[11px] text-[#64748d] tabular-nums">
                {new Date(evt.timestamp).toLocaleString()}
              </div>
            </div>
          </div>
        ))}
        {events.length === 0 && (
          <div className="p-8 text-center text-sm text-[#64748d]">No audit events recorded.</div>
        )}
      </div>
    </div>
  </div>
);
