import { createApp } from '../server/dist/app.js';

const { app } = createApp({
  dbPath: '/tmp/clearithm-db.json',
  uploadsDir: '/tmp/clearithm-uploads',
  seedIfEmpty: true,
});

export default app;
