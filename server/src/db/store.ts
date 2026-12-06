import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { AuditEvent, DatabaseSnapshot, InvoiceRecord } from '../types/invoice.js';
import { createInitialSeed } from './seed.js';

export class InvoiceStore {
  private readonly dbPath: string;
  private readonly uploadsDir: string;

  constructor(options?: { dbPath?: string; uploadsDir?: string; seedIfEmpty?: boolean }) {
    const baseDir = path.resolve(process.cwd(), 'data');
    this.dbPath = options?.dbPath ?? path.join(baseDir, 'clearithm-db.json');
    this.uploadsDir = options?.uploadsDir ?? path.resolve(process.cwd(), 'uploads');
    this.ensureDirs();
    if (!fs.existsSync(this.dbPath)) {
      const initial: DatabaseSnapshot =
        options?.seedIfEmpty === false ? { invoices: [], auditLog: [] } : createInitialSeed();
      this.writeSnapshot(initial);
    }
  }

  private ensureDirs(): void {
    fs.mkdirSync(path.dirname(this.dbPath), { recursive: true });
    fs.mkdirSync(this.uploadsDir, { recursive: true });
  }

  getUploadsDir(): string {
    return this.uploadsDir;
  }

  private readSnapshot(): DatabaseSnapshot {
    const raw = fs.readFileSync(this.dbPath, 'utf-8');
    const parsed = JSON.parse(raw) as DatabaseSnapshot;
    return {
      invoices: parsed.invoices ?? [],
      auditLog: parsed.auditLog ?? [],
      idempotencyKeys: parsed.idempotencyKeys ?? {},
    };
  }

  private writeSnapshot(snapshot: DatabaseSnapshot): void {
    const tmpPath = `${this.dbPath}.${crypto.randomUUID()}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(snapshot, null, 2), 'utf-8');
    fs.renameSync(tmpPath, this.dbPath);
  }

  listInvoices(tenantId = 'default-tenant'): InvoiceRecord[] {
    return this.readSnapshot()
      .invoices.filter((inv) => (inv.tenantId ?? 'default-tenant') === tenantId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  getInvoice(id: string, tenantId = 'default-tenant'): InvoiceRecord | undefined {
    const found = this.readSnapshot().invoices.find((inv) => inv.id === id);
    if (!found) return undefined;
    if ((found.tenantId ?? 'default-tenant') !== tenantId) return undefined;
    return found;
  }

  saveInvoice(invoice: InvoiceRecord): InvoiceRecord {
    const snapshot = this.readSnapshot();
    const scoped: InvoiceRecord = {
      ...invoice,
      tenantId: invoice.tenantId ?? 'default-tenant',
    };
    const index = snapshot.invoices.findIndex((item) => item.id === scoped.id);
    if (index >= 0) {
      snapshot.invoices[index] = scoped;
    } else {
      snapshot.invoices.unshift(scoped);
    }
    this.writeSnapshot(snapshot);
    return scoped;
  }

  getIdempotentInvoice(key: string, tenantId = 'default-tenant'): InvoiceRecord | undefined {
    const snapshot = this.readSnapshot();
    const scopedKey = `${tenantId}:${key}`;
    const entry = snapshot.idempotencyKeys?.[scopedKey];
    if (!entry) return undefined;
    return this.getInvoice(entry.invoiceId, tenantId);
  }

  saveIdempotencyKey(key: string, tenantId: string, invoiceId: string): void {
    const snapshot = this.readSnapshot();
    snapshot.idempotencyKeys = snapshot.idempotencyKeys ?? {};
    snapshot.idempotencyKeys[`${tenantId}:${key}`] = {
      tenantId,
      invoiceId,
      createdAt: new Date().toISOString(),
    };
    this.writeSnapshot(snapshot);
  }

  appendAuditEvent(event: Omit<AuditEvent, 'id' | 'timestamp'> & { timestamp?: string }): AuditEvent {
    const snapshot = this.readSnapshot();
    const created: AuditEvent = {
      id: `aud_${crypto.randomBytes(5).toString('hex')}`,
      timestamp: event.timestamp ?? new Date().toISOString(),
      tenantId: event.tenantId ?? 'default-tenant',
      ...event,
    };
    snapshot.auditLog.unshift(created);
    this.writeSnapshot(snapshot);
    return created;
  }

  listAuditLog(invoiceId?: string, tenantId = 'default-tenant'): AuditEvent[] {
    const events = this.readSnapshot().auditLog.filter(
      (e) => (e.tenantId ?? 'default-tenant') === tenantId,
    );
    if (!invoiceId) return events;
    return events.filter((e) => e.invoiceId === invoiceId);
  }
}
