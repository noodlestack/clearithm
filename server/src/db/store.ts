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
    return JSON.parse(raw) as DatabaseSnapshot;
  }

  private writeSnapshot(snapshot: DatabaseSnapshot): void {
    const tmpPath = `${this.dbPath}.${crypto.randomUUID()}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(snapshot, null, 2), 'utf-8');
    fs.renameSync(tmpPath, this.dbPath);
  }

  listInvoices(): InvoiceRecord[] {
    return this.readSnapshot().invoices.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }

  getInvoice(id: string): InvoiceRecord | undefined {
    return this.readSnapshot().invoices.find((inv) => inv.id === id);
  }

  saveInvoice(invoice: InvoiceRecord): InvoiceRecord {
    const snapshot = this.readSnapshot();
    const index = snapshot.invoices.findIndex((item) => item.id === invoice.id);
    if (index >= 0) {
      snapshot.invoices[index] = invoice;
    } else {
      snapshot.invoices.unshift(invoice);
    }
    this.writeSnapshot(snapshot);
    return invoice;
  }

  appendAuditEvent(event: Omit<AuditEvent, 'id' | 'timestamp'> & { timestamp?: string }): AuditEvent {
    const snapshot = this.readSnapshot();
    const created: AuditEvent = {
      id: `aud_${crypto.randomBytes(5).toString('hex')}`,
      timestamp: event.timestamp ?? new Date().toISOString(),
      ...event,
    };
    snapshot.auditLog.unshift(created);
    this.writeSnapshot(snapshot);
    return created;
  }

  listAuditLog(invoiceId?: string): AuditEvent[] {
    const events = this.readSnapshot().auditLog;
    if (!invoiceId) return events;
    return events.filter((e) => e.invoiceId === invoiceId);
  }
}
