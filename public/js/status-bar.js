// The message bar under the header: "Generating…", "✓ Generated 3 image(s)", errors.
import { $ } from './dom.js';

const bar = $('#status');

/**
 * @param {string} text
 * @param {'' | 'ok' | 'err'} [kind]  '' = in progress (blue), 'ok' = green, 'err' = red
 */
export function showStatus(text, kind = '') {
  bar.hidden = false;
  bar.textContent = text;
  bar.className = `status ${kind}`.trim();
}

export function clearStatus() {
  bar.hidden = true;
  bar.textContent = '';
}
