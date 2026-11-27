// POST /api/generate
// Renders gig designs from design/ to PNGs in export/.
//
// Body (one of):
//   { "all": true }                                                     every gig
//   { "dir": "design/santo/develop-ai-website-webapp-saas-software" }   one gig folder
//   { "files": ["design/saria/ai-powered-vue-nuxt/gig-1.html"] }        specific files
// Optional: "scale": 1 (default, 1280x769) or 2 (2560x1538, saved as gig-N@2x.png)
//
// Response: { scale, ms, results: [{ html, png, ok, ms, bytes?, error? }] }
//   e.g. html "design/saria/ai-powered-vue-nuxt/gig-1.html" -> png "export/saria/ai-powered-vue-nuxt/gig-1.png"
import { Router } from 'express';
import { SCALES } from '../config.mjs';
import { listGigs } from '../services/gig-catalog.mjs';
import { renderImages } from '../services/image-renderer.mjs';
import { HttpError } from '../lib/http-errors.mjs';
import { statOrNull } from '../lib/fs-helpers.mjs';
import { resolveDesignHtml, toProjectPath } from '../lib/paths.mjs';

export const generateRouter = Router();

generateRouter.post('/', async (req, res) => {
  const body = req.body ?? {};
  const scale = parseScale(body.scale);
  const targets = await resolveTargets(body);

  const startedAt = Date.now();
  const results = await renderImages(targets, scale);
  const ms = Date.now() - startedAt;

  const failed = results.filter((result) => !result.ok).length;
  console.log(`Generated ${results.length - failed}/${results.length} image(s) at ${scale}x in ${ms}ms`);

  res.json({
    scale,
    ms,
    results: results.map((result) => ({
      ...result,
      html: toProjectPath(result.html),
      png: toProjectPath(result.png),
    })),
  });
});

function parseScale(value) {
  const scale = Number(value);
  return SCALES.includes(scale) ? scale : 1;
}

/**
 * Work out which HTML files the request asks for, as absolute paths.
 * Throws a 400 for an empty or unsafe request and a 404 for a missing file.
 */
async function resolveTargets({ all, dir, files }) {
  let projectPaths = [];
  if (all || dir) {
    const gigs = await listGigs();
    projectPaths = gigs
      .filter((gig) => all || gig.dir === dir)
      .flatMap((gig) => gig.files.map((file) => file.html));
  } else if (Array.isArray(files)) {
    projectPaths = files;
  }
  if (!projectPaths.length) throw new HttpError(400, 'Nothing to generate.');

  const absolutePaths = projectPaths.map(resolveDesignHtml);
  if (absolutePaths.some((absolutePath) => !absolutePath)) {
    throw new HttpError(400, 'Invalid file path in request.');
  }
  for (const absolutePath of absolutePaths) {
    if (!(await statOrNull(absolutePath))) {
      throw new HttpError(404, `Not found: ${toProjectPath(absolutePath)}`);
    }
  }
  return absolutePaths;
}
