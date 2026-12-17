

export const SUPPORT_LIMITS = {
  MESSAGE_MAX: 2000,
  CONTACT_MAX: 200,
  FILES_MAX: 5,
  FILE_MAX_BYTES: 10 * 1024 * 1024,
  TOTAL_MAX_BYTES: 16 * 1024 * 1024,
  TIMEOUT_MS: 60000,
}

const MIME_BY_EXT = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  pdf: 'application/pdf',
  mp4: 'video/mp4',
  mov: 'video/quicktime',
  m4a: 'audio/mp4',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  txt: 'text/plain',
  log: 'text/plain',
  json: 'application/json',
  zip: 'application/zip',
}

export function guessMimeFromName(name) {
  const m = String(name || '').toLowerCase().match(/\.([a-z0-9]+)$/)
  return (m && MIME_BY_EXT[m[1]]) || 'application/octet-stream'
}
