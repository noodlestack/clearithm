import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  FileText,
  Hash,
  Save,
  Send,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import { api } from '../api';
import type { InvoiceRecord } from '../types';
import { RiskBadge, StatusBadge, TierBadge, formatMoney } from './Badges';

interface InvoiceReviewModalProps {
  invoice: InvoiceRecord;
  onClose: () => void;
  onUpdated: (inv: InvoiceRecord) => void;
}

interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
  engine?: string;
}

export const InvoiceReviewModal: React.FC<InvoiceReviewModalProps> = ({
  invoice,
  onClose,
  onUpdated,
}) => {
  const [leftTab, setLeftTab] = useState<'document' | 'provenance'>(
    invoice.filePath ? 'document' : 'provenance',
  );
  const [vendorName, setVendorName] = useState(invoice.vendorName);
  const [invoiceNumber, setInvoiceNumber] = useState(invoice.invoiceNumber);
  const [dueDate, setDueDate] = useState(invoice.dueDate);
  const [subtotal, setSubtotal] = useState(String(invoice.subtotal));
  const [taxAmount, setTaxAmount] = useState(String(invoice.taxAmount));
  const [totalAmount, setTotalAmount] = useState(String(invoice.totalAmount));
  const [note, setNote] = useState(invoice.reviewerNote ?? '');
  const [saving, setSaving] = useState(false);

  const [question, setQuestion] = useState('');
  const [interactionId, setInteractionId] = useState<string | undefined>(invoice.interactionId);
  const [chat, setChat] = useState<ChatTurn[]>([]);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setVendorName(invoice.vendorName);
    setInvoiceNumber(invoice.invoiceNumber);
    setDueDate(invoice.dueDate);
    setSubtotal(String(invoice.subtotal));
    setTaxAmount(String(invoice.taxAmount));
    setTotalAmount(String(invoice.totalAmount));
    setNote(invoice.reviewerNote ?? '');
    setInteractionId(invoice.interactionId);
    setLeftTab(invoice.filePath ? 'document' : 'provenance');
  }, [invoice]);

  const computedSum =
    Math.round((Number(subtotal || 0) + Number(taxAmount || 0)) * 100) / 100;
  const statedTotal = Number(totalAmount || 0);
  const mathValid = Math.abs(computedSum - statedTotal) <= 0.05;

  async function handleSaveEdits() {
    setSaving(true);
    setError(null);
    try {
      const res = await api.updateInvoice(invoice.id, {
        vendorName,
        invoiceNumber,
        dueDate,
        subtotal: Number(subtotal) || 0,
        taxAmount: Number(taxAmount) || 0,
        totalAmount: Number(totalAmount) || 0,
        correctionReason: note.trim() || 'Reviewer field correction in review modal',
      });
      onUpdated(res.invoice);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save edits');
    } finally {
      setSaving(false);
    }
  }

  async function handleDecision(decision: 'approve' | 'reject') {
    setSaving(true);
    setError(null);
    try {
      const res =
        decision === 'approve'
          ? await api.approveInvoice(invoice.id, note || undefined)
          : await api.rejectInvoice(invoice.id, note || undefined);
      onUpdated(res.invoice);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update status');
    } finally {
      setSaving(false);
    }
  }

  async function handleAsk(customQ?: string) {
    const q = (customQ ?? question).trim();
    if (!q) return;
    setAsking(true);
    setChat((prev) => [...prev, { role: 'user', text: q }]);
    if (!customQ) setQuestion('');
    try {
      const res = await api.askCopilot(invoice.id, q, interactionId);
      if (res.interactionId) setInteractionId(res.interactionId);
      setChat((prev) => [
        ...prev,
        { role: 'assistant', text: res.answer, engine: res.engine },
      ]);
    } catch (err) {
      setChat((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: err instanceof Error ? err.message : 'Copilot request failed',
        },
      ]);
    } finally {
      setAsking(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d253d]/55 p-3 backdrop-blur-xs md:p-6">
      <div className="flex h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-xl border border-[#1f1b16]/10 bg-white shadow-lg">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1f1b16]/10 bg-[#f7f4ee] px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-sm font-semibold text-[#166534]">
              {invoice.invoiceNumber}
            </span>
            <span className="text-sm font-semibold text-[#1f1b16]">{invoice.vendorName}</span>
            <StatusBadge status={invoice.status} />
            <RiskBadge riskLevel={invoice.riskLevel} score={invoice.riskScore} />
            <TierBadge tier={invoice.approvalTier} />
          </div>
          <button
            onClick={onClose}
            aria-label="Close invoice review"
            className="rounded-lg border border-[#1f1b16]/10 bg-white p-1.5 text-[#5e554a] hover:text-[#1f1b16]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Split Body */}
        <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-12">
          {/* Left Pane: Document + Provenance */}
          <div className="flex min-h-0 flex-col border-b border-[#1f1b16]/10 bg-[#f7f4ee] lg:col-span-5 lg:border-r lg:border-b-0">
            <div className="flex items-center justify-between border-b border-[#1f1b16]/10 bg-white px-4 py-2">
              <div className="flex gap-1">
                <button
                  onClick={() => setLeftTab('document')}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                    leftTab === 'document'
                      ? 'bg-[#166534] text-white'
                      : 'text-[#5e554a] hover:bg-[#f7f4ee]'
                  }`}
                >
                  Source Document
                </button>
                <button
                  onClick={() => setLeftTab('provenance')}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                    leftTab === 'provenance'
                      ? 'bg-[#166534] text-white'
                      : 'text-[#5e554a] hover:bg-[#f7f4ee]'
                  }`}
                >
                  Text & Provenance
                </button>
              </div>
              <span className="font-mono text-[11px] text-[#5e554a]">
                {invoice.extractionEngine}
              </span>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-3">
              {leftTab === 'document' && invoice.filePath ? (
                <iframe
                  src={`/api/invoices/${invoice.id}/file`}
                  title={invoice.fileName}
                  className="h-full min-h-[380px] w-full rounded-lg border border-[#1f1b16]/10 bg-white"
                />
              ) : (
                <div className="space-y-3">
                  <div className="rounded-lg border border-[#1f1b16]/10 bg-white p-3">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#5e554a]">
                      <Hash className="h-3.5 w-3.5 text-[#166534]" />
                      SHA-256 Document Provenance
                    </div>
                    <div className="mt-1 break-all font-mono text-[11px] text-[#1f1b16]">
                      {invoice.documentHash}
                    </div>
                    <div className="mt-1.5 text-[11px] text-[#5e554a]">
                      File: {invoice.fileName} · Confidence:{' '}
                      {Math.round(invoice.confidence * 100)}%
                    </div>
                  </div>

                  <div className="rounded-lg border border-[#1f1b16]/10 bg-white p-3">
                    <div className="mb-2 text-[11px] font-semibold text-[#5e554a]">
                      Field Grounding Snippets
                    </div>
                    <div className="space-y-2">
                      {Object.entries(invoice.fieldProvenance).map(([field, prov]) => (
                        <div
                          key={field}
                          className="rounded-md border border-[#1f1b16]/10 bg-[#f7f4ee] p-2 text-xs"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono font-semibold text-[#1f1b16]">{field}</span>
                            <span className="text-[11px] text-emerald-700 tabular-nums">
                              {Math.round(prov.confidence * 100)}% match
                            </span>
                          </div>
                          <div className="mt-0.5 font-mono text-[11px] text-[#5e554a]">
                            “{prov.sourceSnippet}”
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-lg border border-[#1f1b16]/10 bg-white p-3">
                    <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-[#5e554a]">
                      <FileText className="h-3.5 w-3.5" />
                      Extracted Document Text
                    </div>
                    <pre className="whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-[#4a4238]">
                      {invoice.rawText || 'No raw text extracted.'}
                    </pre>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Pane: Editable Fields, Audit, Actions & Copilot */}
          <div className="flex min-h-0 flex-col overflow-y-auto p-5 lg:col-span-7 space-y-5">
            {error && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-[#b91c1c]">
                {error}
              </div>
            )}

            {/* Anomalies Card */}
            {invoice.anomalies.length > 0 ? (
              <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold tracking-normal text-[#b91c1c]">
                  <AlertTriangle className="h-4 w-4" />
                  Audit Guardrail Alerts ({invoice.anomalies.length})
                </div>
                <div className="mt-2 space-y-2">
                  {invoice.anomalies.map((anom, i) => (
                    <div
                      key={`${anom.code}-${i}`}
                      className="rounded-lg border border-rose-200 bg-white p-2.5 text-xs"
                    >
                      <div className="flex items-center justify-between font-semibold text-[#1f1b16]">
                        <span>{anom.title}</span>
                        <span className="font-mono text-[10px] text-[#b91c1c]">
                          {anom.code}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[#5e554a]">{anom.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-800">
                <div className="flex items-center gap-2 font-medium">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  Passed all deterministic math, duplicate, and prompt-injection checks.
                </div>
                <span className="font-mono font-semibold tabular-nums">
                  {Math.round(invoice.confidence * 100)}% conf
                </span>
              </div>
            )}

            {/* Editable Extracted Fields */}
            <div className="rounded-xl border border-[#1f1b16]/10 bg-white p-4">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-xs font-semibold tracking-normal text-[#5e554a]">
                  Extracted Invoice Fields
                </h3>
                <button
                  disabled={saving}
                  onClick={() => void handleSaveEdits()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#1f1b16]/10 bg-[#f7f4ee] px-3 py-1 text-xs font-semibold text-[#1f1b16] hover:border-[#166534] hover:text-[#166534]"
                >
                  <Save className="h-3.5 w-3.5" />
                  Save & Re-Audit
                </button>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <label className="block text-xs">
                  <span className="font-medium text-[#5e554a]">Vendor Name</span>
                  <input
                    value={vendorName}
                    onChange={(e) => setVendorName(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#1f1b16]/10 px-2.5 py-1.5 text-xs text-[#1f1b16] focus:border-[#166534] outline-none"
                  />
                </label>
                <label className="block text-xs">
                  <span className="font-medium text-[#5e554a]">Invoice Number</span>
                  <input
                    value={invoiceNumber}
                    onChange={(e) => setInvoiceNumber(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#1f1b16]/10 font-mono px-2.5 py-1.5 text-xs text-[#1f1b16] focus:border-[#166534] outline-none"
                  />
                </label>
                <label className="block text-xs">
                  <span className="font-medium text-[#5e554a]">Due Date</span>
                  <input
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#1f1b16]/10 tabular-nums px-2.5 py-1.5 text-xs text-[#1f1b16] focus:border-[#166534] outline-none"
                  />
                </label>
                <label className="block text-xs">
                  <span className="font-medium text-[#5e554a]">Subtotal (USD)</span>
                  <input
                    type="number"
                    step="0.01"
                    value={subtotal}
                    onChange={(e) => setSubtotal(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#1f1b16]/10 tabular-nums px-2.5 py-1.5 text-xs text-[#1f1b16] focus:border-[#166534] outline-none"
                  />
                </label>
                <label className="block text-xs">
                  <span className="font-medium text-[#5e554a]">Tax (USD)</span>
                  <input
                    type="number"
                    step="0.01"
                    value={taxAmount}
                    onChange={(e) => setTaxAmount(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#1f1b16]/10 tabular-nums px-2.5 py-1.5 text-xs text-[#1f1b16] focus:border-[#166534] outline-none"
                  />
                </label>
                <label className="block text-xs">
                  <span className="font-medium text-[#5e554a]">Stated Total (USD)</span>
                  <input
                    type="number"
                    step="0.01"
                    value={totalAmount}
                    onChange={(e) => setTotalAmount(e.target.value)}
                    className={`mt-1 w-full rounded-lg border tabular-nums px-2.5 py-1.5 text-xs font-semibold outline-none ${
                      mathValid
                        ? 'border-[#1f1b16]/10 text-[#1f1b16] focus:border-[#166534]'
                        : 'border-rose-300 bg-rose-50 text-[#b91c1c]'
                    }`}
                  />
                </label>
              </div>
              <div className="mt-2.5 flex items-center justify-between text-[11px] text-[#5e554a] tabular-nums">
                <span>
                  Computed Subtotal + Tax = <strong>{formatMoney(computedSum)}</strong>
                </span>
                <span className={mathValid ? 'text-emerald-700 font-medium' : 'text-[#b91c1c] font-semibold'}>
                  {mathValid
                    ? 'Math Verified'
                    : `Mismatch: ${formatMoney(Math.abs(statedTotal - computedSum))}`}
                </span>
              </div>
            </div>

            {/* Line Items */}
            <div className="rounded-xl border border-[#1f1b16]/10 bg-white p-4">
              <h3 className="mb-2.5 text-xs font-semibold tracking-normal text-[#5e554a]">
                Line Items ({invoice.lineItems.length})
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#1f1b16]/10 text-[11px] text-[#5e554a]">
                      <th className="py-1.5">Description</th>
                      <th className="py-1.5 text-right">Qty</th>
                      <th className="py-1.5 text-right">Unit Price</th>
                      <th className="py-1.5 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1f1b16]/10">
                    {invoice.lineItems.map((li) => (
                      <tr key={li.id}>
                        <td className="py-2 pr-3 text-[#1f1b16]">{li.description}</td>
                        <td className="py-2 text-right tabular-nums text-[#4a4238]">
                          {li.quantity}
                        </td>
                        <td className="py-2 text-right tabular-nums text-[#4a4238]">
                          {formatMoney(li.unitPrice, invoice.currency)}
                        </td>
                        <td className="py-2 text-right font-medium tabular-nums text-[#1f1b16]">
                          {formatMoney(li.amount, invoice.currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Ask Clearithm AI Copilot */}
            <div className="rounded-xl border border-[#1f1b16]/10 bg-[#f7f4ee] p-4">
              <div className="mb-2 flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1f1b16]">
                  <Bot className="h-4 w-4 text-[#166534]" />
                  Clearithm AI Copilot (Stateful Interactions API)
                </div>
                <div className="flex gap-1.5">
                  {['Check anomalies', 'Verify math', 'Who approves?'].map((preset) => (
                    <button
                      key={preset}
                      disabled={asking}
                      onClick={() => void handleAsk(preset)}
                      className="rounded-md border border-[#1f1b16]/10 bg-white px-2 py-0.5 text-[11px] font-medium text-[#4a4238] hover:border-[#166534] hover:text-[#166534]"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              {chat.length > 0 && (
                <div className="mb-3 max-h-36 space-y-2 overflow-y-auto rounded-lg border border-[#1f1b16]/10 bg-white p-2.5 text-xs">
                  {chat.map((turn, idx) => (
                    <div
                      key={idx}
                      className={
                        turn.role === 'user'
                          ? 'text-right font-medium text-[#166534]'
                          : 'whitespace-pre-line text-[#1f1b16]'
                      }
                    >
                      {turn.text}
                    </div>
                  ))}
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleAsk();
                }}
                className="flex gap-2"
              >
                <input
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Ask about line items, tax discrepancy, or approval policy..."
                  className="flex-1 rounded-lg border border-[#1f1b16]/10 bg-white px-3 py-1.5 text-xs text-[#1f1b16] outline-none focus:border-[#166534]"
                />
                <button
                  type="submit"
                  disabled={asking || !question.trim()}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#0d253d] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1c3654] disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  Ask
                </button>
              </form>
            </div>

            {/* Approval Decision Bar */}
            <div className="rounded-xl border border-[#1f1b16]/10 bg-white p-4">
              <label className="block text-xs">
                <span className="font-medium text-[#5e554a]">Reviewer Audit Note</span>
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Optional justification for approval or rejection audit trail..."
                  className="mt-1 w-full rounded-lg border border-[#1f1b16]/10 px-3 py-2 text-xs text-[#1f1b16] outline-none focus:border-[#166534]"
                />
              </label>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <div className="text-[11px] text-[#5e554a]">
                  {invoice.reviewedBy
                    ? `Last reviewed by ${invoice.reviewedBy}`
                    : 'Pending finance decision'}
                </div>
                <div className="flex gap-2">
                  <button
                    disabled={saving}
                    onClick={() => void handleDecision('reject')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-[#b91c1c] transition-colors duration-150 hover:bg-rose-100 disabled:opacity-50"
                  >
                    <XCircle className="h-4 w-4" />
                    Reject Invoice
                  </button>
                  <button
                    disabled={saving}
                    onClick={() => void handleDecision('approve')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#166534] px-4 py-2 text-xs font-semibold text-white shadow-none transition-colors duration-150 hover:bg-[#14532d] disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Approve for Payment
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
