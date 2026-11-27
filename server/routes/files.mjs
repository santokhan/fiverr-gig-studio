// GET /files/<project path>
// Serves files so the UI can show previews:
//   /files/design/<seller>/<gig>/gig-1.html   a design and the CSS/JS/images it loads
//   /files/export/<seller>/<gig>/gig-1.png    a rendered image
// Nothing else in the project is served.
import { Router } from 'express';
import { statOrNull } from '../lib/fs-helpers.mjs';
import { resolveDesignFile, resolveExportFile } from '../lib/paths.mjs';

export const filesRouter = Router();

filesRouter.get('/*path', async (req, res) => {
  const projectPath = [].concat(req.params.path).join('/');
  const absolutePath = resolveDesignFile(projectPath) ?? resolveExportFile(projectPath);
  if (!absolutePath || !(await statOrNull(absolutePath))) {
    return res.status(404).end();
  }
  res.set('Cache-Control', 'no-store');   // always show the latest render
  res.sendFile(absolutePath);
});
