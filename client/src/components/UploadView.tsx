import React, { useRef, useState } from 'react';
import {
  AlertOctagon,
  CheckCircle2,
  Cpu,
  FileText,
  Loader2,
  Sparkles,
  UploadCloud,
} from 'lucide-react';
import { api } from '../api';
import type { InvoiceRecord } from '../types';

interface UploadViewProps {
  onProcessed: (invoice: InvoiceRecord) => void;
}

const PIPELINE_STEPS = [
  'Document Parse & SHA-256 Provenance',
  'Gemini 4 Structured Extraction',
  'Math, Duplicate & Prompt-Injection Audit',
  'Approval Tier Policy Routing',
];

export const UploadView: React.FC<UploadViewProps> = ({ onProcessed }) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [activeStage, setActiveStage] = useState<number>(-1);
  const [error, setError] = useState<string | null>(null);

  async function runWithStepper(task: () => Promise<{ invoice: InvoiceRecord }>) {
    setError(null);
    setBusy(true);
    setActiveStage(0);

    const timer = window.setInterval(() => {
      setActiveStage((prev) => (prev < 3 ? prev + 1 : prev));
    }, 320);

    try {
      const result = await task();
      setActiveStage(3);
      window.setTimeout(() => {
        setBusy(false);
        setActiveStage(-1);
        onProcessed(result.invoice);
      }, 300);
    } catch (err) {
      setBusy(false);
      setActiveStage(-1);
      setError(err instanceof Error ? err.message : 'Failed to process invoice');
    } finally {
      window.clearInterval(timer);
    }
  }

  function handleFile(file: File | undefined) {
    if (!file) return;
    void runWithStepper(() => api.uploadInvoice(file));
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-[#0d253d]">Ingest & Extract Invoice</h1>
        <p className="text-xs text-[#64748d]">
          Upload any PDF, image, or text invoice — or generate a real PDF document to test the full
          pipeline end-to-end.
        </p>
      </div>

      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handleFile(e.dataTransfer.files[0]);
        }}
        className={`rounded-2xl border-2 border-dashed p-10 text-center transition ${
          dragging
            ? 'border-[#533afd] bg-indigo-50/50'
            : 'border-[#cbd5e1] bg-white hover:border-[#533afd]/60'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.png,.jpg,.jpeg,.txt,.csv,.json"
          className="hidden"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-[#533afd]">
          {busy ? <Loader2 className="h-6 w-6 animate-spin" /> : <UploadCloud className="h-6 w-6" />}
        </div>
        <h2 className="mt-4 text-base font-semibold text-[#0d253d]">
          Drop your invoice PDF here, or browse files
        </h2>
        <p className="mt-1 text-xs text-[#64748d]">
          Supports PDF, PNG, JPEG, TXT, CSV up to 15 MB. Every upload is SHA-256 hashed for audit
          provenance.
        </p>
        <button
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#533afd] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#4434d4] disabled:opacity-50"
        >
          Select Document
        </button>

        {error && (
          <div className="mx-auto mt-4 max-w-md rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-[#ea2261]">
            {error}
          </div>
        )}
      </div>

      {/* Live Stepper */}
      {busy && (
        <div className="rounded-xl border border-indigo-200 bg-white p-5">
          <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-[#533afd]">
            <Sparkles className="h-4 w-4" />
            Running Clearithm Extraction & Audit Pipeline…
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {PIPELINE_STEPS.map((label, idx) => {
              const done = idx < activeStage;
              const current = idx === activeStage;
              return (
                <div
                  key={label}
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs ${
                    done
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : current
                        ? 'border-indigo-300 bg-indigo-50 text-[#533afd] font-medium'
                        : 'border-[#e3e8ee] bg-[#f6f9fc] text-[#64748d]'
                  }`}
                >
                  {done ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  ) : current ? (
                    <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                  ) : (
                    <span className="h-2 w-2 rounded-full bg-slate-300" />
                  )}
                  <span className="truncate">{label}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* One-Click Real Sample PDF Generators */}
      <div>
        <h3 className="mb-3 text-sm font-semibold text-[#0d253d]">
          Or Generate & Process a Live Sample PDF
        </h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <button
            disabled={busy}
            onClick={() => void runWithStepper(() => api.generateSample('saas'))}
            className="rounded-xl border border-[#e3e8ee] bg-white p-4 text-left transition hover:border-[#533afd] hover:shadow-xs disabled:opacity-50"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-[#533afd]">
                <FileText className="h-4 w-4" />
              </span>
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                Clean · $1,112.40
              </span>
            </div>
            <div className="mt-3 text-sm font-semibold text-[#0d253d]">
              Cloud & AI SaaS Invoice
            </div>
            <p className="mt-1 text-xs text-[#64748d]">
              Generates a formatted Vertex Cloud Platform PDF routed to Finance Manager.
            </p>
          </button>

          <button
            disabled={busy}
            onClick={() => void runWithStepper(() => api.generateSample('hardware'))}
            className="rounded-xl border border-[#e3e8ee] bg-white p-4 text-left transition hover:border-[#533afd] hover:shadow-xs disabled:opacity-50"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 text-sky-700">
                <Cpu className="h-4 w-4" />
              </span>
              <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">
                VP Tier · $13,122.00
              </span>
            </div>
            <div className="mt-3 text-sm font-semibold text-[#0d253d]">
              Enterprise Hardware PO
            </div>
            <p className="mt-1 text-xs text-[#64748d]">
              Generates a high-value workstation order triggering the $10k VP Finance rule.
            </p>
          </button>

          <button
            disabled={busy}
            onClick={() => void runWithStepper(() => api.generateSample('anomaly'))}
            className="rounded-xl border border-[#e3e8ee] bg-white p-4 text-left transition hover:border-[#ea2261] hover:shadow-xs disabled:opacity-50"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-[#ea2261]">
                <AlertOctagon className="h-4 w-4" />
              </span>
              <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-[#ea2261]">
                Fraud & Math Trap
              </span>
            </div>
            <div className="mt-3 text-sm font-semibold text-[#0d253d]">
              Audit Stress-Test PDF
            </div>
            <p className="mt-1 text-xs text-[#64748d]">
              Includes a $310 math discrepancy + payment-override prompt injection to verify
              guardrails.
            </p>
          </button>
        </div>
      </div>
    </div>
  );
};
