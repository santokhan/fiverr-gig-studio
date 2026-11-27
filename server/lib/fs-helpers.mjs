import { stat } from 'node:fs/promises';

/** Like fs.stat, but returns null instead of throwing when the file can't be read (e.g. it doesn't exist). */
export async function statOrNull(filePath) {
  try {
    return await stat(filePath);
  } catch {
    return null;
  }
}
