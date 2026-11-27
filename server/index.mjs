// Entry point:  npm start  ->  http://localhost:4321
import { createApp } from './app.mjs';
import { HOST, PORT, ROOT } from './config.mjs';
import { closeBrowser } from './services/browser.mjs';

const server = createApp().listen(PORT, HOST, () => {
  console.log(`Gig image generator running at http://localhost:${PORT}`);
  console.log(`Project root: ${ROOT}`);
});

// On Ctrl+C, stop the server and close the headless browser with it.
async function shutdown() {
  server.close();
  await closeBrowser();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
