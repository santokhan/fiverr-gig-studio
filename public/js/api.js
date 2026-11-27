// Calls to the local server (see server/routes/).

/** Fetch JSON; throws with the server's error message when the request fails. */
async function request(url, options) {
  const response = await fetch(url, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || response.statusText);
  return data;
}

/** Every gig folder with its image files (GET /api/gigs). */
export async function fetchGigs() {
  const { groups } = await request('/api/gigs');
  return groups;
}

/**
 * Render images on the server (POST /api/generate).
 * @param {{all?: boolean, dir?: string, files?: string[], scale: 1|2}} body
 * @returns {Promise<{scale: number, ms: number, results: object[]}>}
 */
export function generateImages(body) {
  return request('/api/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}
