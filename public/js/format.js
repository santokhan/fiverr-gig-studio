// Formatting helpers for the image cards.

/** 221800 -> "222 KB", 1144748 -> "1.1 MB" */
export function formatBytes(bytes) {
  return bytes > 1e6 ? `${(bytes / 1e6).toFixed(1)} MB` : `${Math.round(bytes / 1e3)} KB`;
}

/** Timestamp -> short local date and time, e.g. "11/27/26, 1:16 PM". */
export function formatDateTime(ms) {
  return new Date(ms).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' });
}

/**
 * URL that serves a project file through the server (GET /files/...).
 * Pass `version` (e.g. the PNG's mtime) so the browser shows a fresh render instead of a cached one.
 */
export function fileUrl(projectPath, version) {
  const encodedPath = projectPath.split('/').map(encodeURIComponent).join('/');
  return `/files/${encodedPath}${version ? `?v=${version}` : ''}`;
}
