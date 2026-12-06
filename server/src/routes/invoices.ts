import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import multer from 'multer';
import { z } from 'zod';
import {
  askInvoiceCopilot,
  extractInvoiceWithGemini,
  getActiveModelName,
  isGeminiConfigured,
} from '../ai/geminiExtractor.js';
import type { InvoiceStore } from '../db/store.js';
import { auditInvoice } from '../services/auditor.js';
import { fromMinorUnits, sumMinorUnits, toMinorUnits } from '../services/money.js';
import {
  computeSha256,
  extractTextFromBuffer,
  generateSampleInvoicePdf,
  type SamplePreset,
} from '../services/pdfService.js';
import type { CorrectionRecord, InvoiceRecord, LineItem } from '../types/invoice.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 },
});

const decisionSchema = z.object({
  note: z.string().max(1000).optional(),
  reviewer: z.string().min(1).max(120).optional(),
});

const patchInvoiceSchema = z.object({
  vendorName: z.string().min(1).optional(),
  vendorEmail: z.string().optional(),
  vendorCategory: z.string().optional(),
  invoiceNumber: z.string().min(1).optional(),
  invoiceDate: z.string().optional(),
  dueDate: z.string().optional(),
  subtotal: z.number().optional(),
  taxAmount: z.number().optional(),
  totalAmount: z.number().optional(),
  correctionReason: z.string().min(2).max(500).optional(),
  reviewer: z.string().min(1).max(120).optional(),
  lineItems:
    z
      .array(
        z.object({
          id: z.string().optional(),
          description: z.string().min(1),
          quantity: z.number().positive(),
          unitPrice: z.number(),
          amount: z.number(),
        }),
      )
      .optional(),
});

function getTenantId(req: express.Request): string {
  const raw = req.header('x-tenant-id')?.trim();
  if (!raw) return 'default-tenant';
  return raw.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 64) || 'default-tenant';
}

const askSchema = z.object({
  question: z.string().min(2).max(1000),
  previousInteractionId: z.string().optional(),
});

const sampleSchema = z.object({
  preset: z.enum(['saas', 'hardware', 'anomaly']).default('saas'),
});

export function createApiRouter(store: InvoiceStore): express.Router {
  const router = express.Router();

  router.get('/health', (req, res) => {
    const tenantId = getTenantId(req);
    const invoices = store.listInvoices(tenantId);
    res.json({
      status: 'ok',
      service: 'clearithm-api',
      version: '2.0.0',
      tenantId,
      geminiConfigured: isGeminiConfigured(),
      geminiModel: getActiveModelName(),
      genkitFlows: ['extractInvoiceFlow', 'auditInvoiceRiskFlow', 'approvalPolicyRouterFlow'],
      invoiceCount: invoices.length,
      timestamp: new Date().toISOString(),
    });
  });

  router.get('/ready', (_req, res) => {
    try {
      const uploadsOk = fs.existsSync(store.getUploadsDir());
      res.status(uploadsOk ? 200 : 503).json({
        ready: uploadsOk,
        storage: uploadsOk ? 'ok' : 'unavailable',
        timestamp: new Date().toISOString(),
      });
    } catch {
      res.status(503).json({ ready: false });
    }
  });

  router.get('/invoices', (req, res) => {
    const tenantId = getTenantId(req);
    const { status, riskLevel, search, vendor } = req.query as Record<string, string | undefined>;
    let items = store.listInvoices(tenantId);

    if (status && status !== 'all') {
      items = items.filter((inv) => inv.status === status);
    }
    if (riskLevel && riskLevel !== 'all') {
      items = items.filter((inv) => inv.riskLevel === riskLevel);
    }
    if (vendor) {
      const vLower = vendor.toLowerCase();
      items = items.filter((inv) => inv.vendorName.toLowerCase().includes(vLower));
    }
    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      items = items.filter(
        (inv) =>
          inv.id.toLowerCase().includes(q) ||
          inv.invoiceNumber.toLowerCase().includes(q) ||
          inv.vendorName.toLowerCase().includes(q) ||
          inv.vendorCategory.toLowerCase().includes(q),
      );
    }

    res.json({ invoices: items, total: items.length });
  });

  router.get('/invoices/export/csv', (req, res) => {
    const tenantId = getTenantId(req);
    const invoices = store.listInvoices(tenantId);
    const header = [
      'ID',
      'TenantId',
      'DocumentKind',
      'InvoiceNumber',
      'Vendor',
      'Category',
      'InvoiceDate',
      'DueDate',
      'Currency',
      'Subtotal',
      'Tax',
      'TotalAmount',
      'Status',
      'ApprovalTier',
      'RoutingDecision',
      'RiskLevel',
      'RiskScore',
      'Confidence',
      'Engine',
      'DocumentSHA256',
    ].join(',');

    const escapeCsv = (val: string | number) => {
      const s = String(val ?? '');
      return s.includes(',') || s.includes('"') || s.includes('\n')
        ? `"${s.replace(/"/g, '""')}"`
        : s;
    };

    const rows = invoices.map((inv) =>
      [
        inv.id,
        inv.tenantId ?? 'default-tenant',
        inv.documentKind ?? 'invoice',
        inv.invoiceNumber,
        inv.vendorName,
        inv.vendorCategory,
        inv.invoiceDate,
        inv.dueDate,
        inv.currency,
        inv.subtotal.toFixed(2),
        inv.taxAmount.toFixed(2),
        inv.totalAmount.toFixed(2),
        inv.status,
        inv.approvalTier,
        inv.routingDecision ?? 'human_review',
        inv.riskLevel,
        inv.riskScore,
        Math.round(inv.confidence * 100) + '%',
        inv.extractionEngine,
        inv.documentHash,
      ]
        .map(escapeCsv)
        .join(','),
    );

    const payload = [header, ...rows].join('\n');
    const exportSha256 = crypto.createHash('sha256').update(payload, 'utf-8').digest('hex');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="clearithm-invoices.csv"');
    res.setHeader('X-Clearithm-Export-SHA256', exportSha256);
    res.send(payload);
  });

  router.get('/invoices/:id', (req, res) => {
    const tenantId = getTenantId(req);
    const invoice = store.getInvoice(req.params.id, tenantId);
    if (!invoice) {
      res.status(404).json({ error: 'Invoice not found' });
      return;
    }
    const auditEvents = store.listAuditLog(invoice.id, tenantId);
    res.json({ invoice, auditEvents });
  });

  router.get('/invoices/:id/file', (req, res) => {
    const tenantId = getTenantId(req);
    const invoice = store.getInvoice(req.params.id, tenantId);
    if (!invoice || !invoice.filePath || !fs.existsSync(invoice.filePath)) {
      res.status(404).json({ error: 'Source document file not available on disk for this record' });
      return;
    }
    res.setHeader('Content-Type', invoice.mimeType || 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${invoice.fileName}"`);
    fs.createReadStream(invoice.filePath).pipe(res);
  });

  async function ingestDocumentBuffer(params: {
    buffer: Buffer;
    fileName: string;
    mimeType: string;
    actor: string;
    tenantId: string;
  }): Promise<InvoiceRecord> {
    const id = `INV-${Math.floor(1025 + Math.random() * 8900)}-${crypto.randomBytes(2).toString('hex')}`;
    const documentHash = computeSha256(params.buffer);
    const safeName = `${id}-${params.fileName.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const savedPath = path.join(store.getUploadsDir(), safeName);
    fs.writeFileSync(savedPath, params.buffer);

    const rawText = await extractTextFromBuffer(params.buffer, params.mimeType, params.fileName);
    const extracted = await extractInvoiceWithGemini({
      rawText,
      fileName: params.fileName,
      mimeType: params.mimeType,
      fileBuffer: params.buffer,
    });

    const existing = store.listInvoices(params.tenantId);
    const audit = auditInvoice(
      {
        id,
        invoiceNumber: extracted.invoiceNumber,
        vendorName: extracted.vendorName,
        dueDate: extracted.dueDate,
        currency: extracted.currency,
        subtotal: extracted.subtotal,
        taxAmount: extracted.taxAmount,
        totalAmount: extracted.totalAmount,
        confidence: extracted.confidence,
        documentHash,
        rawText,
        lineItems: extracted.lineItems,
        fieldProvenance: extracted.fieldProvenance,
      },
      existing,
    );

    const now = new Date().toISOString();
    const record: InvoiceRecord = {
      id,
      tenantId: params.tenantId,
      invoiceNumber: extracted.invoiceNumber,
      vendorName: extracted.vendorName,
      vendorEmail: extracted.vendorEmail,
      vendorCategory: extracted.vendorCategory,
      invoiceDate: extracted.invoiceDate,
      dueDate: extracted.dueDate,
      currency: extracted.currency,
      subtotal: extracted.subtotal,
      taxAmount: extracted.taxAmount,
      totalAmount: extracted.totalAmount,
      status: audit.recommendedStatus,
      approvalTier: audit.approvalTier,
      routingDecision: audit.routingDecision,
      documentKind: audit.documentKind,
      confidenceBreakdown: audit.confidenceBreakdown,
      bankFingerprint: audit.bankFingerprint,
      reprocessingCount: 0,
      corrections: [],
      riskScore: audit.riskScore,
      riskLevel: audit.riskLevel,
      confidence: extracted.confidence,
      extractionEngine: extracted.extractionEngine,
      interactionId: extracted.interactionId,
      documentHash,
      fileName: params.fileName,
      filePath: savedPath,
      mimeType: params.mimeType,
      rawText,
      lineItems: extracted.lineItems,
      fieldProvenance: extracted.fieldProvenance,
      anomalies: audit.anomalies,
      createdAt: now,
      updatedAt: now,
    };

    store.saveInvoice(record);
    store.appendAuditEvent({
      tenantId: params.tenantId,
      invoiceId: record.id,
      invoiceNumber: record.invoiceNumber,
      action: 'uploaded',
      actor: params.actor,
      details: `Ingested ${params.fileName} (${params.buffer.byteLength} bytes).`,
      documentHash,
    });
    store.appendAuditEvent({
      tenantId: params.tenantId,
      invoiceId: record.id,
      invoiceNumber: record.invoiceNumber,
      action: 'extracted',
      actor: record.extractionEngine,
      details: `Extracted $${record.totalAmount.toFixed(2)} for ${record.vendorName} (${Math.round(record.confidence * 100)}% confidence).`,
      documentHash,
    });
    store.appendAuditEvent({
      tenantId: params.tenantId,
      invoiceId: record.id,
      invoiceNumber: record.invoiceNumber,
      action: 'audited',
      actor: 'clearithm-auditor',
      details:
        audit.anomalies.length > 0
          ? `Detected ${audit.anomalies.length} anomaly flag(s); risk ${audit.riskScore}/100 (${audit.riskLevel}); route ${audit.routingDecision}.`
          : `Passed deterministic audit (risk ${audit.riskScore}/100); routed to ${audit.routingDecision}.`,
      documentHash,
    });

    return record;
  }

  router.post('/invoices/upload', upload.single('file'), async (req, res) => {
    try {
      const tenantId = getTenantId(req);
      const idempotencyKey = req.header('idempotency-key')?.trim();
      if (idempotencyKey) {
        const replayed = store.getIdempotentInvoice(idempotencyKey, tenantId);
        if (replayed) {
          res.setHeader('X-Idempotent-Replay', 'true');
          res.status(200).json({
            invoice_id: replayed.id,
            vendor: replayed.vendorName,
            amount: replayed.totalAmount,
            status: replayed.status,
            invoice: replayed,
          });
          return;
        }
      }

      if (!req.file) {
        res.status(400).json({ error: 'Missing multipart file field "file"' });
        return;
      }

      const record = await ingestDocumentBuffer({
        buffer: req.file.buffer,
        fileName: req.file.originalname || 'invoice.pdf',
        mimeType: req.file.mimetype || 'application/pdf',
        actor: 'Finance Operator',
        tenantId,
      });

      if (idempotencyKey) {
        store.saveIdempotencyKey(idempotencyKey, tenantId, record.id);
      }

      res.status(201).json({
        invoice_id: record.id,
        vendor: record.vendorName,
        amount: record.totalAmount,
        status: record.status,
        invoice: record,
      });
    } catch (error) {
      res.status(500).json({
        error: 'Failed to process uploaded invoice',
        detail: error instanceof Error ? error.message : String(error),
      });
    }
  });

  router.post('/invoices/sample', async (req, res) => {
    try {
      const tenantId = getTenantId(req);
      const idempotencyKey = req.header('idempotency-key')?.trim();
      if (idempotencyKey) {
        const replayed = store.getIdempotentInvoice(idempotencyKey, tenantId);
        if (replayed) {
          res.setHeader('X-Idempotent-Replay', 'true');
          res.status(200).json({
            invoice_id: replayed.id,
            vendor: replayed.vendorName,
            amount: replayed.totalAmount,
            status: replayed.status,
            invoice: replayed,
          });
          return;
        }
      }

      const parsed = sampleSchema.safeParse(req.body ?? {});
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid sample preset', issues: parsed.error.issues });
        return;
      }
      const preset: SamplePreset = parsed.data.preset;
      const generated = await generateSampleInvoicePdf(preset);
      const record = await ingestDocumentBuffer({
        buffer: generated.buffer,
        fileName: generated.fileName,
        mimeType: 'application/pdf',
        actor: `Sample Generator (${preset})`,
        tenantId,
      });

      if (idempotencyKey) {
        store.saveIdempotencyKey(idempotencyKey, tenantId, record.id);
      }

      res.status(201).json({
        invoice_id: record.id,
        vendor: record.vendorName,
        amount: record.totalAmount,
        status: record.status,
        invoice: record,
      });
    } catch (error) {
      res.status(500).json({
        error: 'Failed to generate sample invoice',
        detail: error instanceof Error ? error.message : String(error),
      });
    }
  });

  router.patch('/invoices/:id', (req, res) => {
    const tenantId = getTenantId(req);
    const existing = store.getInvoice(req.params.id, tenantId);
    if (!existing) {
      res.status(404).json({ error: 'Invoice not found' });
      return;
    }

    const parsed = patchInvoiceSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid invoice update payload', issues: parsed.error.issues });
      return;
    }

    const { correctionReason, reviewer, ...data } = parsed.data;
    const mutatedProtectedFields: Array<[string, unknown, unknown]> = [];
    for (const field of [
      'vendorName',
      'invoiceNumber',
      'subtotal',
      'taxAmount',
      'totalAmount',
      'lineItems',
    ] as const) {
      if (data[field] !== undefined && JSON.stringify(data[field]) !== JSON.stringify(existing[field])) {
        mutatedProtectedFields.push([field, existing[field], data[field]]);
      }
    }

    if (mutatedProtectedFields.length > 0 && !correctionReason?.trim()) {
      res.status(400).json({
        error: 'correctionReason is required when modifying extracted financial or vendor fields.',
      });
      return;
    }

    const now = new Date().toISOString();
    const actor = reviewer ?? 'Finance Reviewer';
    const newCorrections: CorrectionRecord[] = mutatedProtectedFields.map(([field, prev, next]) => ({
      field,
      previousValue: prev,
      newValue: next,
      reason: correctionReason ?? 'Manual update',
      actor,
      timestamp: now,
    }));

    const nextProvenance = { ...existing.fieldProvenance };
    for (const [field, , next] of mutatedProtectedFields) {
      if (field === 'vendorName' || field === 'invoiceNumber' || field === 'totalAmount') {
        const cur = nextProvenance[field];
        nextProvenance[field] = {
          value: next as string | number,
          rawValue: cur?.rawValue ?? cur?.value ?? (next as string | number),
          normalizedValue: next as string | number,
          confidence: 1,
          sourceSnippet: cur?.sourceSnippet ?? 'Human-corrected',
          extractor: cur?.extractor ?? existing.extractionEngine,
          modelVersion: cur?.modelVersion,
          promptVersion: cur?.promptVersion,
          page: cur?.page ?? 1,
          validationStatus: 'corrected',
          humanCorrectedAt: now,
        };
      }
    }

    const lineItems: LineItem[] = data.lineItems
      ? data.lineItems.map((li) => ({
          id: li.id || `li-${crypto.randomBytes(3).toString('hex')}`,
          description: li.description,
          quantity: li.quantity,
          unitPrice: li.unitPrice,
          amount: li.amount,
          confidence: 1,
        }))
      : existing.lineItems;

    const updatedCandidate: InvoiceRecord = {
      ...existing,
      ...data,
      lineItems,
      fieldProvenance: nextProvenance,
      corrections: [...(existing.corrections ?? []), ...newCorrections],
      updatedAt: now,
    };

    const reaudit = auditInvoice(updatedCandidate, store.listInvoices(tenantId));
    const saved: InvoiceRecord = {
      ...updatedCandidate,
      anomalies: reaudit.anomalies,
      riskScore: reaudit.riskScore,
      riskLevel: reaudit.riskLevel,
      approvalTier: reaudit.approvalTier,
      routingDecision: reaudit.routingDecision,
      confidenceBreakdown: reaudit.confidenceBreakdown,
      bankFingerprint: reaudit.bankFingerprint,
      status:
        existing.status === 'approved' || existing.status === 'rejected'
          ? existing.status
          : reaudit.recommendedStatus,
    };

    store.saveInvoice(saved);
    store.appendAuditEvent({
      tenantId,
      invoiceId: saved.id,
      invoiceNumber: saved.invoiceNumber,
      action: 'edited',
      actor,
      details: `Updated ${mutatedProtectedFields.length} field(s) (${correctionReason ?? 'metadata update'}) and re-ran deterministic audit (risk ${saved.riskScore}/100).`,
      documentHash: saved.documentHash,
    });

    res.json({ invoice: saved });
  });

  router.post('/invoices/:id/reprocess', async (req, res) => {
    const tenantId = getTenantId(req);
    const existing = store.getInvoice(req.params.id, tenantId);
    if (!existing) {
      res.status(404).json({ error: 'Invoice not found' });
      return;
    }

    const buffer =
      existing.filePath && fs.existsSync(existing.filePath)
        ? fs.readFileSync(existing.filePath)
        : Buffer.from(existing.rawText, 'utf-8');
    const extracted = await extractInvoiceWithGemini({
      rawText: existing.rawText,
      fileName: existing.fileName,
      mimeType: existing.mimeType,
      fileBuffer: buffer,
    });

    const reaudit = auditInvoice(
      {
        id: existing.id,
        invoiceNumber: extracted.invoiceNumber,
        vendorName: extracted.vendorName,
        dueDate: extracted.dueDate,
        currency: extracted.currency,
        subtotal: extracted.subtotal,
        taxAmount: extracted.taxAmount,
        totalAmount: extracted.totalAmount,
        confidence: extracted.confidence,
        documentHash: existing.documentHash,
        rawText: existing.rawText,
        lineItems: extracted.lineItems,
        fieldProvenance: extracted.fieldProvenance,
      },
      store.listInvoices(tenantId),
    );

    const updated: InvoiceRecord = {
      ...existing,
      ...extracted,
      anomalies: reaudit.anomalies,
      riskScore: reaudit.riskScore,
      riskLevel: reaudit.riskLevel,
      approvalTier: reaudit.approvalTier,
      routingDecision: reaudit.routingDecision,
      documentKind: reaudit.documentKind,
      confidenceBreakdown: reaudit.confidenceBreakdown,
      bankFingerprint: reaudit.bankFingerprint,
      reprocessingCount: (existing.reprocessingCount ?? 0) + 1,
      status: reaudit.recommendedStatus,
      updatedAt: new Date().toISOString(),
    };

    store.saveInvoice(updated);
    store.appendAuditEvent({
      tenantId,
      invoiceId: updated.id,
      invoiceNumber: updated.invoiceNumber,
      action: 'reprocessed',
      actor: updated.extractionEngine,
      details: `Reprocessed document (attempt #${updated.reprocessingCount}); risk ${updated.riskScore}/100, route ${updated.routingDecision}.`,
      documentHash: updated.documentHash,
    });

    res.json({ invoice: updated });
  });

  router.post('/invoices/:id/approve', (req, res) => {
    const tenantId = getTenantId(req);
    const existing = store.getInvoice(req.params.id, tenantId);
    if (!existing) {
      res.status(404).json({ error: 'Invoice not found' });
      return;
    }

    const parsed = decisionSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid approval payload' });
      return;
    }

    const reviewer = parsed.data.reviewer ?? 'Elena Vance (AP Lead)';
    const now = new Date().toISOString();
    const updated: InvoiceRecord = {
      ...existing,
      status: 'approved',
      reviewerNote: parsed.data.note ?? existing.reviewerNote,
      reviewedBy: reviewer,
      reviewedAt: now,
      updatedAt: now,
    };

    store.saveInvoice(updated);
    store.appendAuditEvent({
      tenantId,
      invoiceId: updated.id,
      invoiceNumber: updated.invoiceNumber,
      action: 'approved',
      actor: reviewer,
      details: parsed.data.note
        ? `Approved $${updated.totalAmount.toFixed(2)}: ${parsed.data.note}`
        : `Approved $${updated.totalAmount.toFixed(2)} (${updated.approvalTier}).`,
      documentHash: updated.documentHash,
    });

    res.json({ invoice: updated });
  });

  router.post('/invoices/:id/reject', (req, res) => {
    const tenantId = getTenantId(req);
    const existing = store.getInvoice(req.params.id, tenantId);
    if (!existing) {
      res.status(404).json({ error: 'Invoice not found' });
      return;
    }

    const parsed = decisionSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid rejection payload' });
      return;
    }

    const reviewer = parsed.data.reviewer ?? 'Elena Vance (AP Lead)';
    const now = new Date().toISOString();
    const updated: InvoiceRecord = {
      ...existing,
      status: 'rejected',
      reviewerNote: parsed.data.note ?? existing.reviewerNote,
      reviewedBy: reviewer,
      reviewedAt: now,
      updatedAt: now,
    };

    store.saveInvoice(updated);
    store.appendAuditEvent({
      tenantId,
      invoiceId: updated.id,
      invoiceNumber: updated.invoiceNumber,
      action: 'rejected',
      actor: reviewer,
      details: parsed.data.note
        ? `Rejected $${updated.totalAmount.toFixed(2)}: ${parsed.data.note}`
        : `Rejected $${updated.totalAmount.toFixed(2)}.`,
      documentHash: updated.documentHash,
    });

    res.json({ invoice: updated });
  });

  router.post('/invoices/:id/ask', async (req, res) => {
    const tenantId = getTenantId(req);
    const existing = store.getInvoice(req.params.id, tenantId);
    if (!existing) {
      res.status(404).json({ error: 'Invoice not found' });
      return;
    }

    const parsed = askSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Provide a valid question (min 2 chars).' });
      return;
    }

    const result = await askInvoiceCopilot(
      existing,
      parsed.data.question,
      parsed.data.previousInteractionId,
    );

    store.appendAuditEvent({
      tenantId,
      invoiceId: existing.id,
      invoiceNumber: existing.invoiceNumber,
      action: 'ai_copilot_query',
      actor: result.engine,
      details: `Copilot query: "${parsed.data.question.slice(0, 80)}"`,
      documentHash: existing.documentHash,
    });

    res.json(result);
  });

  router.get('/analytics', (req, res) => {
    const tenantId = getTenantId(req);
    const invoices = store.listInvoices(tenantId);
    const totalVolumeMinor = sumMinorUnits(
      invoices.map((inv) => toMinorUnits(inv.totalAmount, inv.currency)),
    );
    const pendingCount = invoices.filter(
      (i) => i.status === 'pending_review' || i.status === 'needs_attention',
    ).length;
    const flaggedCount = invoices.filter((i) => i.anomalies.length > 0).length;
    const approvedCount = invoices.filter((i) => i.status === 'approved').length;
    const avgConfidence =
      invoices.length > 0
        ? invoices.reduce((s, i) => s + i.confidence, 0) / invoices.length
        : 0;

    const byVendorMap = new Map<string, { vendor: string; totalMinor: number; count: number }>();
    const byCategoryMap = new Map<string, { category: string; totalMinor: number; count: number }>();
    const statusMap = new Map<string, number>();

    for (const inv of invoices) {
      const invMinor = toMinorUnits(inv.totalAmount, inv.currency);
      const v = byVendorMap.get(inv.vendorName) ?? { vendor: inv.vendorName, totalMinor: 0, count: 0 };
      v.totalMinor += invMinor;
      v.count += 1;
      byVendorMap.set(inv.vendorName, v);

      const c = byCategoryMap.get(inv.vendorCategory) ?? {
        category: inv.vendorCategory,
        totalMinor: 0,
        count: 0,
      };
      c.totalMinor += invMinor;
      c.count += 1;
      byCategoryMap.set(inv.vendorCategory, c);

      statusMap.set(inv.status, (statusMap.get(inv.status) ?? 0) + 1);
    }

    res.json({
      summary: {
        totalInvoices: invoices.length,
        totalVolume: fromMinorUnits(totalVolumeMinor, 'USD'),
        pendingCount,
        flaggedCount,
        approvedCount,
        avgConfidence: Math.round(avgConfidence * 1000) / 10,
        straightThroughRate:
          invoices.length > 0
            ? Math.round(
                (invoices.filter((i) => i.anomalies.length === 0 && i.riskLevel === 'low').length /
                  invoices.length) *
                  100,
              )
            : 0,
      },
      spendByVendor: Array.from(byVendorMap.values())
        .map((v) => ({ vendor: v.vendor, total: fromMinorUnits(v.totalMinor, 'USD'), count: v.count }))
        .sort((a, b) => b.total - a.total),
      spendByCategory: Array.from(byCategoryMap.values())
        .map((c) => ({ category: c.category, total: fromMinorUnits(c.totalMinor, 'USD'), count: c.count }))
        .sort((a, b) => b.total - a.total),
      statusBreakdown: Array.from(statusMap.entries()).map(([status, count]) => ({
        status,
        count,
      })),
    });
  });

  router.get('/audit-log', (req, res) => {
    const tenantId = getTenantId(req);
    const invoiceId = req.query.invoiceId as string | undefined;
    res.json({ events: store.listAuditLog(invoiceId, tenantId) });
  });

  return router;
}
