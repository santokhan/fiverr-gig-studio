// One image card: thumbnail, when it was last generated, links and a Generate button.
import { escapeHtml } from '../dom.js';
import { fileUrl, formatBytes, formatDateTime } from '../format.js';

/**
 * @param {object} image  one entry of gig.files from GET /api/gigs
 * @param {1|2} scale     show gig-N.png (1) or gig-N@2x.png (2)
 * @returns {string} HTML
 */
export function renderImageCard(image, scale) {
  const png = scale === 2 ? image.png2x : image.png;
  const title = escapeHtml(image.name.replace(/\.html?$/i, ''));
  const pngUrl = png ? fileUrl(png.path, png.mtime) : null;

  const thumbnail = png
    ? `<img src="${pngUrl}" alt="${title}" loading="lazy">`
    : 'Not generated yet';
  const info = png
    ? `${formatDateTime(png.mtime)} · ${formatBytes(png.bytes)}`
    : '—';

  return `
    <div class="image-card" data-html="${escapeHtml(image.html)}">
      <div class="thumb">${thumbnail}</div>
      <div class="meta">
        <div class="details">
          <div class="name">${title}</div>
          <div class="info">${info}</div>
          <div class="links">
            <a href="${fileUrl(image.html)}" target="_blank">Open HTML</a>
            ${png ? `<a href="${pngUrl}" target="_blank">Open PNG</a>` : ''}
          </div>
        </div>
        <button class="primary" data-action="generate-image">Generate</button>
      </div>
    </div>`;
}
