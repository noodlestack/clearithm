import React from 'react';
import { History } from 'lucide-react';
import type { AuditEvent } from '../types';

export const AuditLogView: React.FC<{ events: AuditEvent[] }> = ({ events }) => (
  <div className="space-y-4">
    <div>
      <h1 className="text-xl font-semibold text-[#1f1b16]">Provenance & Audit Ledger</h1>
      <p className="text-xs text-[#5e554a]">
        Immutable record of document ingestion hashes, AI extractions, audit flags, and approval
        decisions
      </p>
    </div>

    <div className="overflow-hidden rounded-xl border border-[#1f1b16]/10 bg-white">
      <div className="divide-y divide-[#1f1b16]/10">
        {events.map((evt) => (
          <div
            key={evt.id}
            className="flex flex-col justify-between gap-2 px-5 py-3.5 sm:flex-row sm:items-center"
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1 rounded-md bg-[#efe9df] px-2 py-0.5 font-mono font-medium text-[#166534]">
                  <History className="h-3 w-3 stroke-[1.5]" />
                  {evt.action}
                </span>
                <span className="font-mono font-semibold text-[#1f1b16]">
                  {evt.invoiceNumber}
                </span>
                <span className="text-[#5e554a]">by {evt.actor}</span>
              </div>
              <p className="text-xs text-[#4a4238]">{evt.details}</p>
            </div>
            <div className="text-left sm:text-right">
              <div className="font-mono text-[11px] text-[#5e554a]">
                sha256:{evt.documentHash.slice(0, 12)}…
              </div>
              <div className="text-[11px] text-[#5e554a] tabular-nums">
                {new Date(evt.timestamp).toLocaleString()}
              </div>
            </div>
          </div>
        ))}
        {events.length === 0 && (
          <div className="p-8 text-center text-sm text-[#5e554a]">No audit events recorded.</div>
        )}
      </div>
    </div>
  </div>
);
