// Small DOM helpers.

/** First element matching the selector. */
export const $ = (selector, root = document) => root.querySelector(selector);

/** All elements matching the selector, as an array. */
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Make text safe to put inside an HTML template. */
export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => HTML_ESCAPES[char]);
}
