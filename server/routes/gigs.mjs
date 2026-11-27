// GET /api/gigs
// Every gig folder with its image HTML files and the PNGs generated so far.
//
// Response: { root, groups: [{ seller, gig, dir, files: [{ name, html, png, png2x }] }] }
import { Router } from 'express';
import { ROOT } from '../config.mjs';
import { listGigs } from '../services/gig-catalog.mjs';

export const gigsRouter = Router();

gigsRouter.get('/', async (_req, res) => {
  res.json({ root: ROOT, groups: await listGigs() });
});
