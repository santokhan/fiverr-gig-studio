// All settings for the gig image generator in one place.
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const serverDir = path.dirname(fileURLToPath(import.meta.url));

/** Project root. */
export const ROOT = path.resolve(serverDir, '..');

/**
 * Gig designs. Each gig folder, design/<seller>/<gig>/, holds everything for that gig:
 * its .md listings and its image designs (gig-N.html + base.css, and any other assets).
 */
export const DESIGN_DIR = path.join(ROOT, 'design');

/** Rendered images: export/<seller>/<gig>/gig-N.png. Build output, kept out of git. */
export const EXPORT_DIR = path.join(ROOT, 'export');

/** Static files for the web UI. */
export const PUBLIC_DIR = path.join(ROOT, 'public');

/** The server only listens on this computer. */
export const HOST = '127.0.0.1';
export const PORT = Number(process.env.PORT) || 4321;

/** Fiverr gig image size at 1x. */
export const IMAGE_WIDTH = 1280;
export const IMAGE_HEIGHT = 769;

/** Render scales: 1 = 1280x769 (gig-N.png), 2 = 2560x1538 (gig-N@2x.png). */
export const SCALES = [1, 2];

/** Longest time to wait for one gig page to load before giving up. */
export const PAGE_TIMEOUT_MS = 20_000;
