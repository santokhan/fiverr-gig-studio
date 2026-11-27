// The whole list: one section per seller, one panel per gig folder.
import { escapeHtml } from '../dom.js';
import { renderImageCard } from './image-card.js';

/**
 * @param {Element} container
 * @param {object[]} gigs  from GET /api/gigs
 * @param {1|2} scale      which PNG each card shows
 */
export function renderGigList(container, gigs, scale) {
  if (!gigs.length) {
    container.innerHTML = '<p class="muted">No <code>design/&lt;seller&gt;/&lt;gig&gt;/*.html</code> designs found.</p>';
    return;
  }
  const gigsBySeller = Object.groupBy(gigs, (gig) => gig.seller);
  container.innerHTML = Object.entries(gigsBySeller)
    .map(([seller, sellerGigs]) => renderSeller(seller, sellerGigs, scale))
    .join('');
}

function renderSeller(seller, gigs, scale) {
  return `
    <section class="seller">
      <h2>${escapeHtml(seller)}</h2>
      ${gigs.map((gig) => renderGig(gig, scale)).join('')}
    </section>`;
}

function renderGig(gig, scale) {
  return `
    <div class="gig" data-dir="${escapeHtml(gig.dir)}">
      <div class="gig-head">
        <div>
          <h3>${escapeHtml(gig.gig)}</h3>
          <span class="path">${escapeHtml(gig.dir)} → ${escapeHtml(gig.exportPattern)}</span>
        </div>
        <button data-action="generate-gig">Generate folder (${gig.files.length})</button>
      </div>
      <div class="image-grid">
        ${gig.files.map((image) => renderImageCard(image, scale)).join('')}
      </div>
    </div>`;
}
