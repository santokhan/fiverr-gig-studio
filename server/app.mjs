// Builds the Express app: the web UI, the JSON API and file previews.
import express from 'express';
import { PUBLIC_DIR } from './config.mjs';
import { gigsRouter } from './routes/gigs.mjs';
import { generateRouter } from './routes/generate.mjs';
import { filesRouter } from './routes/files.mjs';
import { errorHandler } from './lib/http-errors.mjs';

export function createApp() {
  const app = express();

  app.use(express.json({ limit: '1mb' }));
  app.use(express.static(PUBLIC_DIR));        // the web UI (public/)

  app.use('/api/gigs', gigsRouter);           // GET   list gigs and their images
  app.use('/api/generate', generateRouter);   // POST  render HTML -> PNG
  app.use('/files', filesRouter);             // GET   PNG / HTML previews for the UI

  app.use(errorHandler);                      // errors -> JSON { error }
  return app;
}
