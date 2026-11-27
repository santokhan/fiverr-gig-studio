// Starts the page: loads the gig list and wires up the Generate buttons.
import { fetchGigs, generateImages } from './api.js';
import { $, $$ } from './dom.js';
import { showStatus, clearStatus } from './status-bar.js';
import { renderGigList } from './views/gig-list.js';

const elements = {
  gigList: $('#gigs'),
  scale: $('#scale'),
  refresh: $('#refresh'),
  generateAll: $('#generate-all'),
};

let gigs = [];
let busy = false;

const selectedScale = () => Number(elements.scale.value);

function draw() {
  renderGigList(elements.gigList, gigs, selectedScale());
}

async function reload() {
  gigs = await fetchGigs();
  draw();
}

/* ---------- Generating ---------- */

/**
 * Ask the server to render images, showing "Rendering…" on the affected cards.
 * @param {{all?: boolean, dir?: string, files?: string[]}} request  which images to render
 * @param {Element[]} cards  the image cards those images belong to
 */
async function generate(request, cards) {
  if (busy) return;
  setBusy(true, cards);
  showStatus(`Generating ${cards.length} image(s) at ${selectedScale()}×…`);
  try {
    const { results, ms } = await generateImages({ ...request, scale: selectedScale() });
    await reload();
    reportResults(results, ms);
  } catch (error) {
    showStatus(`Error: ${error.message}`, 'err');
  } finally {
    setBusy(false, cards);
  }
}

function setBusy(isBusy, cards) {
  busy = isBusy;
  $$('button').forEach((button) => { button.disabled = isBusy; });
  cards.forEach((card) => $('.thumb', card)?.classList.toggle('busy', isBusy));
}

function reportResults(results, ms) {
  const failed = results.filter((result) => !result.ok);
  if (!failed.length) {
    showStatus(`✓ Generated ${results.length} image(s) in ${(ms / 1000).toFixed(1)}s`, 'ok');
    return;
  }
  const details = failed.map((result) => `${result.html} (${result.error})`).join('; ');
  showStatus(`${results.length - failed.length} done, ${failed.length} failed: ${details}`, 'err');
}

/* ---------- Events ---------- */

// The list is re-drawn after every render, so listen on its container.
elements.gigList.addEventListener('click', (event) => {
  const imageButton = event.target.closest('[data-action="generate-image"]');
  if (imageButton) {
    const card = imageButton.closest('.image-card');
    generate({ files: [card.dataset.html] }, [card]);
    return;
  }

  const gigButton = event.target.closest('[data-action="generate-gig"]');
  if (gigButton) {
    const gigPanel = gigButton.closest('.gig');
    generate({ dir: gigPanel.dataset.dir }, $$('.image-card', gigPanel));
  }
});

elements.generateAll.addEventListener('click', () => generate({ all: true }, $$('.image-card')));
elements.refresh.addEventListener('click', () => reload().then(clearStatus).catch(showLoadError));
elements.scale.addEventListener('change', draw);

function showLoadError(error) {
  showStatus(`Could not load gigs: ${error.message}`, 'err');
}

reload().catch(showLoadError);
