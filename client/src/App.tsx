import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Cpu,
  FileCheck2,
  FilePlus2,
  History,
  LayoutDashboard,
  ShieldCheck,
} from 'lucide-react';
import { api } from './api';
import { AiStackView } from './components/AiStackView';
import { AnalyticsView } from './components/AnalyticsView';
import { AuditLogView } from './components/AuditLogView';
import { DashboardView } from './components/DashboardView';
import { InvoiceReviewModal } from './components/InvoiceReviewModal';
import { InvoicesView } from './components/InvoicesView';
import { UploadView } from './components/UploadView';
import type { AnalyticsData, AuditEvent, HealthInfo, InvoiceRecord } from './types';

type NavTab = 'dashboard' | 'invoices' | 'upload' | 'analytics' | 'audit' | 'ai-stack';

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
  { id: 'invoices', label: 'Invoices', icon: FileCheck2 },
  { id: 'upload', label: 'Upload & Extract', icon: FilePlus2 },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'audit', label: 'Audit Ledger', icon: History },
  { id: 'ai-stack', label: 'Google AI Stack', icon: Cpu },
];

export function App() {
  const [tab, setTab] = useState<NavTab>('dashboard');
  const [health, setHealth] = useState<HealthInfo | null>(null);
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [auditEvents, setAuditEvents] = useState<AuditEvent[]>([]);
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceRecord | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshAll = useCallback(async () => {
    try {
      const [h, invRes, anaRes, audRes] = await Promise.all([
        api.health(),
        api.listInvoices(),
        api.analytics(),
        api.auditLog(),
      ]);
      setHealth(h);
      setInvoices(invRes.invoices);
      setAnalytics(anaRes);
      setAuditEvents(audRes.events);
    } catch (err) {
      console.error('Failed to load Clearithm data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  function handleInvoiceUpdated(updated: InvoiceRecord) {
    setSelectedInvoice(updated);
    void refreshAll();
  }

  function handleProcessedNew(created: InvoiceRecord) {
    setSelectedInvoice(created);
    setTab('invoices');
    void refreshAll();
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#f6f9fc] text-[#0d253d] lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full shrink-0 border-b border-[#e3e8ee] bg-white lg:w-64 lg:border-r lg:border-b-0">
        <div className="flex h-full flex-col justify-between p-4">
          <div>
            <div className="flex items-center gap-2.5 px-2 py-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#533afd] text-white shadow-xs">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <div className="text-base font-bold tracking-tight text-[#0d253d]">Clearithm</div>
                <div className="text-[11px] font-medium text-[#64748d]">Invoice Intelligence</div>
              </div>
            </div>

            <nav className="mt-6 flex flex-wrap gap-1 lg:flex-col">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setTab(item.id)}
                    className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                      active
                        ? 'bg-indigo-50 text-[#533afd]'
                        : 'text-[#64748d] hover:bg-[#f6f9fc] hover:text-[#0d253d]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </div>

          <button
            onClick={() => setTab('ai-stack')}
            className="mt-4 hidden rounded-xl border border-[#e3e8ee] bg-[#f6f9fc] p-3 text-left transition hover:border-[#533afd] lg:block"
          >
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#0d253d]">
              <span>Extraction Engine</span>
              <span
                className={`h-2 w-2 rounded-full ${
                  health?.geminiConfigured ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
            </div>
            <div className="mt-1 font-mono text-[11px] text-[#64748d]">
              {health?.geminiConfigured
                ? `${health.geminiModel} (Live)`
                : 'Local Deterministic Mode'}
            </div>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-5 md:p-8">
        <div className="mx-auto max-w-6xl">
          {loading ? (
            <div className="rounded-xl border border-[#e3e8ee] bg-white p-10 text-center text-sm text-[#64748d]">
              Loading Clearithm workspace…
            </div>
          ) : (
            <>
              {tab === 'dashboard' && (
                <DashboardView
                  analytics={analytics}
                  invoices={invoices}
                  onSelectInvoice={setSelectedInvoice}
                  onGoUpload={() => setTab('upload')}
                />
              )}
              {tab === 'invoices' && (
                <InvoicesView invoices={invoices} onSelectInvoice={setSelectedInvoice} />
              )}
              {tab === 'upload' && <UploadView onProcessed={handleProcessedNew} />}
              {tab === 'analytics' && <AnalyticsView analytics={analytics} />}
              {tab === 'audit' && <AuditLogView events={auditEvents} />}
              {tab === 'ai-stack' && <AiStackView health={health} />}
            </>
          )}
        </div>
      </main>

      {selectedInvoice && (
        <InvoiceReviewModal
          invoice={selectedInvoice}
          onClose={() => setSelectedInvoice(null)}
          onUpdated={handleInvoiceUpdated}
        />
      )}
    </div>
  );
}

export default App;
