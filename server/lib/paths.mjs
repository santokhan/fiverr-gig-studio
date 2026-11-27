// Path helpers: where a design's PNG goes, converting absolute paths to
// project paths, and checking that a path from a request is safe to use.
import path from 'node:path';
import { ROOT, DESIGN_DIR, EXPORT_DIR } from '../config.mjs';

/** Gig image designs. */
export const HTML_EXTENSIONS = /\.html?$/i;

/** Design files the UI may open through GET /files/design/...: the HTML and what it loads. */
const DESIGN_FILE_EXTENSIONS = /\.(html?|css|m?js|svg|png|jpe?g|webp|gif|woff2?|ttf|otf)$/i;

/** Rendered images the UI may show through GET /files/export/... */
const EXPORT_FILE_EXTENSIONS = /\.png$/i;

/** Absolute path -> project path with forward slashes, e.g. "design/saria/ai-powered-vue-nuxt/gig-1.html". */
export function toProjectPath(absolutePath) {
  return path.relative(ROOT, absolutePath).split(path.sep).join('/');
}

/**
 * Where the PNG for a design goes: one folder per seller, and the file is named
 * after the gig folder plus the design's number.
 *   design/saria/ai-powered-vue-nuxt/gig-1.html -> export/saria/ai-powered-vue-nuxt-1.png     (scale 1)
 *                                               -> export/saria/ai-powered-vue-nuxt-1@2x.png  (scale 2)
 */
export function exportPathFor(htmlPath, scale = 1) {
  const gigDir = path.dirname(htmlPath);
  const seller = path.basename(path.dirname(gigDir));
  const number = path.basename(htmlPath).replace(HTML_EXTENSIONS, '').replace(/^gig-/i, '');   // "gig-1" -> "1"
  const suffix = scale === 2 ? '@2x.png' : '.png';
  return path.join(EXPORT_DIR, seller, `${path.basename(gigDir)}-${number}${suffix}`);
}

/**
 * Turn a project path from a request into the absolute path of a gig design,
 * but only when it is an .html file directly inside a gig folder:
 * design/<seller>/<gig>/<name>.html. Returns null for anything else.
 */
export function resolveDesignHtml(projectPath) {
  const absolutePath = resolveInside(DESIGN_DIR, projectPath, HTML_EXTENSIONS);
  const inGigFolder = absolutePath && path.relative(DESIGN_DIR, absolutePath).split(path.sep).length === 3;
  return inGigFolder ? absolutePath : null;
}

/** Any design file inside design/ (HTML, CSS, JS, images, fonts), or null. */
export function resolveDesignFile(projectPath) {
  return resolveInside(DESIGN_DIR, projectPath, DESIGN_FILE_EXTENSIONS);
}

/** Any PNG inside export/, or null. */
export function resolveExportFile(projectPath) {
  return resolveInside(EXPORT_DIR, projectPath, EXPORT_FILE_EXTENSIONS);
}

/** Absolute path of `projectPath` when it is inside `dir` and has an allowed extension, else null. */
function resolveInside(dir, projectPath, allowedExtensions) {
  if (typeof projectPath !== 'string' || !projectPath) return null;
  const absolutePath = path.resolve(ROOT, projectPath);
  const inside = absolutePath.startsWith(dir + path.sep);
  return inside && allowedExtensions.test(absolutePath) ? absolutePath : null;
}
