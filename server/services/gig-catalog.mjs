// Finds the gigs in design/: every design/<seller>/<gig>/ folder, the gig-N.html
// designs inside it, and the PNGs already rendered from them into export/.
import path from 'node:path';
import { readdir } from 'node:fs/promises';
import { DESIGN_DIR } from '../config.mjs';
import { statOrNull } from '../lib/fs-helpers.mjs';
import { toProjectPath, exportPathFor, HTML_EXTENSIONS } from '../lib/paths.mjs';

/**
 * @typedef {object} PngInfo
 * @property {string} path    project path, e.g. "export/saria/ai-powered-vue-nuxt-1.png"
 * @property {number} mtime   last generated (ms since epoch)
 * @property {number} bytes
 *
 * @typedef {object} GigImage
 * @property {string} name          "gig-1.html"
 * @property {string} html          project path of the design, e.g. "design/saria/ai-powered-vue-nuxt/gig-1.html"
 * @property {PngInfo|null} png     1x render, if generated
 * @property {PngInfo|null} png2x   2x render, if generated
 *
 * @typedef {object} Gig
 * @property {string} seller      "saria"
 * @property {string} gig         "ai-powered-vue-nuxt"
 * @property {string} dir             gig folder: "design/saria/ai-powered-vue-nuxt"
 * @property {string} exportPattern   where its PNGs go: "export/saria/ai-powered-vue-nuxt-N.png"
 * @property {GigImage[]} files
 */

/**
 * List every gig folder that has at least one .html design, sorted by seller and gig.
 * @returns {Promise<Gig[]>}
 */
export async function listGigs() {
  const gigs = [];

  for (const seller of await subfolders(DESIGN_DIR)) {
    for (const gig of await subfolders(path.join(DESIGN_DIR, seller))) {
      const gigDir = path.join(DESIGN_DIR, seller, gig);
      const htmlNames = (await readdir(gigDir)).filter((name) => HTML_EXTENSIONS.test(name)).sort();
      if (!htmlNames.length) continue;   // no designs yet, e.g. a new, empty gig folder

      gigs.push({
        seller,
        gig,
        dir: toProjectPath(gigDir),
        exportPattern: toProjectPath(exportPathFor(path.join(gigDir, 'gig-N.html'))),
        files: await Promise.all(htmlNames.map((name) => describeImage(gigDir, name))),
      });
    }
  }
  return gigs;
}

/** Names of the folders directly inside `dir`, sorted, skipping hidden ones. A missing `dir` has none. */
async function subfolders(dir) {
  const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
  return entries
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
    .map((entry) => entry.name)
    .sort();
}

/** @returns {Promise<GigImage>} */
async function describeImage(gigDir, fileName) {
  const htmlPath = path.join(gigDir, fileName);
  const [png, png2x] = await Promise.all([
    describePng(exportPathFor(htmlPath, 1)),
    describePng(exportPathFor(htmlPath, 2)),
  ]);
  return { name: fileName, html: toProjectPath(htmlPath), png, png2x };
}

/** @returns {Promise<PngInfo|null>} null when the PNG hasn't been generated yet */
async function describePng(pngPath) {
  const stats = await statOrNull(pngPath);
  return stats ? { path: toProjectPath(pngPath), mtime: stats.mtimeMs, bytes: stats.size } : null;
}
