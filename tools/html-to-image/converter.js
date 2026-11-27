/*
 * HTML -> SVG -> Canvas -> PNG converter.
 *
 * Loaded as a plain <script> (pages opened from file:// can't use ES modules),
 * so everything declared here is a global that page.js uses.
 *
 *   1. buildXhtml   inline the page's CSS and turn the page into one XHTML <div>
 *   2. buildSvg     wrap that <div> in an SVG <foreignObject>
 *   3. svgToCanvas  draw the SVG onto a <canvas>
 *   4. canvasToPng  export the canvas as a PNG Blob
 */

const IMAGE_WIDTH = 1280;   // Fiverr gig image size
const IMAGE_HEIGHT = 769;

/**
 * The whole pipeline.
 * @param {string} htmlText  contents of gig-N.html
 * @param {(href: string) => Promise<string>} loadCss  returns the text of a linked stylesheet
 * @param {number} [scale]   1 = 1280x769, 2 = 2560x1538
 * @returns {Promise<{blob: Blob, canvas: HTMLCanvasElement, svg: string}>}
 */
async function htmlToImage(htmlText, loadCss, scale = 1) {
  const xhtml = await buildXhtml(htmlText, loadCss);
  const svg = buildSvg(xhtml, scale);
  const canvas = await svgToCanvas(svg, scale);
  const blob = await canvasToPng(canvas);
  return { blob, canvas, svg };
}

/* ---------- 1. HTML -> self-contained XHTML ---------- */

async function buildXhtml(htmlText, loadCss) {
  const doc = new DOMParser().parseFromString(htmlText, 'text/html');

  // Collect all CSS in page order: linked stylesheets and <style> blocks.
  let css = '';
  for (const el of doc.head.querySelectorAll('link[rel="stylesheet"], style')) {
    css += (el.tagName === 'LINK' ? await loadCss(el.getAttribute('href')) : el.textContent) + '\n';
  }

  const page = doc.createElement('div');
  page.setAttribute('class', 'gig-page');
  page.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');

  const style = doc.createElement('style');
  style.textContent = scopeCss(css) +
    `\n.gig-page{width:${IMAGE_WIDTH}px;height:${IMAGE_HEIGHT}px;overflow:hidden;}`;
  page.appendChild(style);
  while (doc.body.firstChild) page.appendChild(doc.body.firstChild);

  // XMLSerializer gives well-formed XHTML (closed tags, escaped text, SVG namespace kept).
  return new XMLSerializer().serializeToString(page);
}

// The gig pages style :root / html / body. Inside an SVG those selectors would
// match the wrong elements, so point them at the wrapper div instead.
function scopeCss(css) {
  return css.replace(/(^|[\s,}])(:root|html|body)(?=[\s,{:.])/g, '$1.gig-page');
}

/* ---------- 2. XHTML -> SVG ---------- */

function buildSvg(xhtml, scale) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${IMAGE_WIDTH * scale}" height="${IMAGE_HEIGHT * scale}" viewBox="0 0 ${IMAGE_WIDTH} ${IMAGE_HEIGHT}">` +
    `<foreignObject x="0" y="0" width="${IMAGE_WIDTH}" height="${IMAGE_HEIGHT}">${xhtml}</foreignObject></svg>`;
}

/* ---------- 3. SVG -> Canvas ---------- */

async function svgToCanvas(svg, scale) {
  // A data: URL (not a blob: URL) keeps the canvas untainted in Chrome/Edge.
  const img = await loadImage('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg));
  if (img.decode) await img.decode().catch(() => {});

  const canvas = document.createElement('canvas');
  canvas.width = IMAGE_WIDTH * scale;
  canvas.height = IMAGE_HEIGHT * scale;
  canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas;
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('The browser could not render the SVG.'));
    img.src = src;
  });
}

/* ---------- 4. Canvas -> PNG ---------- */

function canvasToPng(canvas) {
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}
