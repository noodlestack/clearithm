import fs from 'node:fs';
import path from 'node:path';
import cors from 'cors';
import express from 'express';
import { InvoiceStore } from './db/store.js';
import { createApiRouter } from './routes/invoices.js';

export interface AppOptions {
  dbPath?: string;
  uploadsDir?: string;
  seedIfEmpty?: boolean;
  clientDistDir?: string;
}

export function createApp(options?: AppOptions): { app: express.Express; store: InvoiceStore } {
  const app = express();
  const store = new InvoiceStore({
    dbPath: options?.dbPath,
    uploadsDir: options?.uploadsDir,
    seedIfEmpty: options?.seedIfEmpty,
  });

  app.use(cors());
  app.use(express.json({ limit: '5mb' }));
  app.use('/api', createApiRouter(store));

  const distDir = options?.clientDistDir ?? path.resolve(process.cwd(), '../client/dist');
  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) {
        next();
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  return { app, store };
}
