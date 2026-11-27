// Renders gig HTML pages to PNG screenshots with the shared headless browser.
import path from 'node:path';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { IMAGE_WIDTH, IMAGE_HEIGHT, PAGE_TIMEOUT_MS } from '../config.mjs';
import { getBrowser } from './browser.mjs';
import { createSerialQueue } from '../lib/serial-queue.mjs';
import { statOrNull } from '../lib/fs-helpers.mjs';
import { exportPathFor } from '../lib/paths.mjs';

/**
 * @typedef {object} RenderResult
 * @property {string} html      absolute path of the source HTML
 * @property {string} png       absolute path of the PNG written
 * @property {boolean} ok
 * @property {number} ms        time taken for this file
 * @property {number} [bytes]   PNG size, when ok
 * @property {string} [error]   first line of the error, when not ok
 */

// One render job at a time, so two clicks never write the same file at once.
const enqueue = createSerialQueue();

/**
 * Render each design to its PNG in export/:
 * design/<seller>/<gig>/gig-1.html -> export/<seller>/<gig>/gig-1.png (gig-1@2x.png at scale 2).
 * A file that fails doesn't stop the others.
 * @param {string[]} htmlPaths  absolute paths
 * @param {1|2} scale
 * @returns {Promise<RenderResult[]>}
 */
export function renderImages(htmlPaths, scale = 1) {
  return enqueue(async () => {
    const browser = await getBrowser();
    const context = await browser.newContext({
      viewport: { width: IMAGE_WIDTH, height: IMAGE_HEIGHT },
      deviceScaleFactor: scale,
    });
    try {
      const page = await context.newPage();
      const results = [];
      for (const htmlPath of htmlPaths) {
        results.push(await renderOne(page, htmlPath, scale));
      }
      return results;
    } finally {
      await context.close();
    }
  });
}

/** @returns {Promise<RenderResult>} */
async function renderOne(page, htmlPath, scale) {
  const pngPath = exportPathFor(htmlPath, scale);
  const startedAt = Date.now();
  try {
    await page.goto(pathToFileURL(htmlPath).href, { waitUntil: 'load', timeout: PAGE_TIMEOUT_MS });
    await page.evaluate(async () => { await document.fonts.ready; });
    await mkdir(path.dirname(pngPath), { recursive: true });   // first render of a gig creates its export folder
    await page.screenshot({
      path: pngPath,
      clip: { x: 0, y: 0, width: IMAGE_WIDTH, height: IMAGE_HEIGHT },
    });
    const stats = await statOrNull(pngPath);
    return { html: htmlPath, png: pngPath, ok: true, ms: Date.now() - startedAt, bytes: stats?.size ?? 0 };
  } catch (error) {
    const firstLine = error.message.split('\n')[0];
    return { html: htmlPath, png: pngPath, ok: false, ms: Date.now() - startedAt, error: firstLine };
  }
}
