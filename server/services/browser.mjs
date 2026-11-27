// One shared headless browser, started on first use and reused for every render.
import { chromium } from 'playwright';

// Try Playwright's own Chromium first, then the Chrome or Edge installed on
// this computer, so `npx playwright install` is optional.
const LAUNCH_OPTIONS = [
  { label: 'Playwright Chromium' },
  { label: 'Google Chrome', channel: 'chrome' },
  { label: 'Microsoft Edge', channel: 'msedge' },
];

let browserPromise = null;

/** The shared browser. Starts it on first call, and again if it has crashed or closed. */
export function getBrowser() {
  if (!browserPromise) {
    browserPromise = launchFirstAvailable()
      .then((browser) => {
        browser.on('disconnected', () => { browserPromise = null; });
        return browser;
      })
      .catch((error) => {
        browserPromise = null;
        throw error;
      });
  }
  return browserPromise;
}

/** Close the shared browser, if it was started. */
export async function closeBrowser() {
  if (!browserPromise) return;
  const browser = await browserPromise.catch(() => null);
  browserPromise = null;
  await browser?.close();
}

async function launchFirstAvailable() {
  let lastError;
  for (const { label, ...options } of LAUNCH_OPTIONS) {
    try {
      const browser = await chromium.launch(options);
      console.log(`Browser ready: ${label}`);
      return browser;
    } catch (error) {
      lastError = error;
    }
  }
  throw new Error(`Could not start Chromium, Chrome or Edge: ${lastError.message}`);
}
