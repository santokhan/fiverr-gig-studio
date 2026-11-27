/*
 * The converter page (index.html). Uses htmlToImage() from converter.js.
 *
 * Three ways to use it:
 *   A. "Choose project folder" (Chrome/Edge): renders every design/<seller>/<gig>/*.html
 *      and saves it as export/<seller>/<gig>-N.png, creating the seller folder if needed.
 *   B. "Choose files" (any browser): select the .html files and base.css; the PNGs download.
 *   C. URL mode: index.html?file=../../design/saria/<gig>/gig-1.html shows the PNG full-page.
 *      Needs a local server or Chrome's --allow-file-access-from-files flag.
 */

const $ = (selector) => document.querySelector(selector);

window.addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(location.search);
  if (params.get('scale')) $('#scale').value = params.get('scale');

  if (params.get('file')) {
    renderFromUrl(params.get('file')).catch((error) => {
      document.body.textContent = `Error: ${error.message}`;
    });
    return;
  }

  const folderButton = $('#pick-folder');
  if (!window.showDirectoryPicker) {
    folderButton.disabled = true;
    folderButton.title = 'Needs Chrome or Edge. Use "Choose files" instead.';
  }
  folderButton.addEventListener('click', () => renderProject().catch((error) => {
    if (error.name !== 'AbortError') log(error.message, 'err');   // AbortError = picker cancelled
  }));
  $('#files').addEventListener('change', (event) => {
    clearResults();
    renderPickedFiles(event.target.files);
  });
});

/* ---------- A. Project folder (Chrome/Edge) ---------- */

async function renderProject() {
  const project = await window.showDirectoryPicker({ mode: 'readwrite' });
  const design = await project.getDirectoryHandle('design').catch(() => null);
  if (!design) {
    throw new Error(`"${project.name}" has no design/ folder. Pick the project folder: the one that holds design/.`);
  }

  clearResults();
  let rendered = 0;
  for (const seller of await subfolders(design)) {
    for (const gig of await subfolders(seller)) {
      const files = await readFolder(gig);
      if (!Object.keys(files).some(isHtmlFile)) continue;   // no designs yet

      const folder = `${seller.name}/${gig.name}/`;   // "saria/ai-agentic-voice-docs/"
      await renderAll(files, async (pngName, blob) => {
        const exportName = `${gig.name}-${pngName.replace(/^gig-/i, '')}`;   // "ai-agentic-voice-docs-1.png"
        const exportDir = await openFolder(project, ['export', seller.name]);
        await writeFile(exportDir, exportName, blob);
        return `saved export/${seller.name}/${exportName}`;
      }, folder);
      rendered += 1;
    }
  }
  if (!rendered) log('No design/<seller>/<gig>/*.html designs found.', 'err');
}

/** The folders directly inside `dir`, sorted by name, skipping hidden ones. */
async function subfolders(dir) {
  const folders = [];
  for await (const handle of dir.values()) {
    if (handle.kind === 'directory' && !handle.name.startsWith('.')) folders.push(handle);
  }
  return folders.sort((a, b) => a.name.localeCompare(b.name));
}

/** File name -> function that reads its text, for the files directly inside `dir`. */
async function readFolder(dir) {
  const files = {};
  for await (const handle of dir.values()) {
    if (handle.kind === 'file') files[handle.name] = async () => (await handle.getFile()).text();
  }
  return files;
}

/** Open the folder at `parts` under `dir`, creating any folder that's missing. */
async function openFolder(dir, parts) {
  for (const part of parts) dir = await dir.getDirectoryHandle(part, { create: true });
  return dir;
}

async function writeFile(dir, name, blob) {
  const fileHandle = await dir.getFileHandle(name, { create: true });
  const writable = await fileHandle.createWritable();
  await writable.write(blob);
  await writable.close();
}

/* ---------- B. Picked files (any browser) ---------- */

async function renderPickedFiles(fileList) {
  const files = {};
  for (const file of fileList) files[file.name] = () => file.text();
  await renderAll(files, async (pngName, _blob, downloadLink) => {
    downloadLink.click();
    return `downloaded ${pngName}`;
  });
}

/* ---------- C. URL mode ---------- */

async function renderFromUrl(path) {
  const htmlUrl = new URL(path, location.href);
  const fetchText = async (url) => {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${response.status} ${url}`);
    return response.text();
  };
  const { canvas } = await htmlToImage(
    await fetchText(htmlUrl),
    (href) => fetchText(new URL(href, htmlUrl)),
    selectedScale(),
  );

  document.body.innerHTML = '';
  document.body.style.cssText = 'margin:0;padding:0;background:#000';
  const img = new Image();
  img.src = canvas.toDataURL('image/png');
  img.style.cssText = `display:block;width:${IMAGE_WIDTH}px;height:${IMAGE_HEIGHT}px`;
  document.body.appendChild(img);
}

/* ---------- Shared by A and B ---------- */

/**
 * Render every .html file and hand each PNG to `save` (when "Save PNGs" is ticked).
 * @param {Record<string, () => Promise<string>>} files  file name -> reads that file's text
 * @param {(pngName: string, blob: Blob, downloadLink: HTMLAnchorElement) => Promise<string>} save
 *        stores the PNG and returns a short message for the log
 * @param {string} [folder]  shown before file names in the log, e.g. "saria/ai-agentic-voice-docs/"
 */
async function renderAll(files, save, folder = '') {
  const loadCss = async (href) => {
    const read = files[href.split('/').pop()];
    if (!read) {
      log(`Missing stylesheet: ${folder}${href} (it must be in the same folder or selection)`, 'err');
      return '';
    }
    return read();
  };

  const htmlNames = Object.keys(files).filter(isHtmlFile).sort();
  if (!htmlNames.length) return log(`No .html files found${folder ? ` in ${folder}` : ''}.`, 'err');

  for (const name of htmlNames) {
    try {
      const { blob, canvas } = await htmlToImage(await files[name](), loadCss, selectedScale());
      const pngName = pngNameFor(name);
      const downloadLink = addPreview(pngName, blob, canvas, folder);
      const outcome = $('#save').checked ? await save(pngName, blob, downloadLink) : 'rendered';
      log(`✓ ${folder}${name} → ${outcome}`, 'ok');
    } catch (error) {
      log(`✗ ${folder}${name}: ${error.message}`, 'err');
    }
  }
}

/** Show the rendered PNG with a download link. Returns the link. */
function addPreview(pngName, blob, canvas, folder = '') {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = pngName;
  link.textContent = `Download ${pngName}`;

  const caption = document.createElement('figcaption');
  caption.append(`${folder}${pngName} · ${canvas.width}×${canvas.height} `, link);

  const img = document.createElement('img');
  img.src = canvas.toDataURL('image/png');

  const figure = document.createElement('figure');
  figure.append(img, caption);
  $('#previews').appendChild(figure);
  return link;
}

function log(message, kind = '') {
  const item = document.createElement('li');
  item.textContent = message;
  item.className = kind;
  $('#log').appendChild(item);
}

function clearResults() {
  $('#log').innerHTML = '';
  $('#previews').innerHTML = '';
}

const isHtmlFile = (name) => /\.html?$/i.test(name);
/** gig-1.html -> gig-1.png, or gig-1@2x.png at 2x (same names as the server). */
const pngNameFor = (htmlName) => htmlName.replace(/\.html?$/i, selectedScale() === 2 ? '@2x.png' : '.png');
const selectedScale = () => Number($('#scale').value) || 1;
