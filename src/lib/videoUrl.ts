/**
 * Utilitários para vídeos exibidos no portal.
 * Suporta YouTube, Vimeo, Google Drive e arquivos diretos (.mp4/.webm/.ogg/.mov).
 */

const DIRECT_VIDEO_REGEX = /\.(mp4|webm|ogg|mov)(\?|$)/i;

const GOOGLE_DRIVE_REGEXES: RegExp[] = [
  /drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/, // /file/d/<ID>/view|preview|edit
  /drive\.google\.com\/(?:open|uc)\?id=([a-zA-Z0-9_-]+)/, // /open?id=<ID> ou /uc?id=<ID>
];

/** Extrai o ID do arquivo no Google Drive a partir de qualquer formato comum, ou null. */
export function extractGoogleDriveFileId(url: string): string | null {
  const u = (url || '').trim();
  if (!u) return null;
  for (const re of GOOGLE_DRIVE_REGEXES) {
    const m = u.match(re);
    if (m && m[1]) return m[1];
  }
  return null;
}

/**
 * Converte uma URL pública (YouTube, Vimeo, Google Drive ou arquivo direto)
 * em uma URL de embed adequada para `<iframe>` ou para usar como `src` em `<video>`.
 */
export function toEmbedVideoUrl(url: string): string {
  const u = (url || '').trim();
  if (!u) return '';

  if (u.includes('/embed/') || u.includes('youtube.com/embed') || u.includes('player.vimeo.com')) {
    return u;
  }

  const yt = u.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]+)/);
  if (yt) return `https://www.youtube.com/embed/${yt[1]}`;

  const vimeo = u.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeo) return `https://player.vimeo.com/video/${vimeo[1]}`;

  const driveId = extractGoogleDriveFileId(u);
  if (driveId) return `https://drive.google.com/file/d/${driveId}/preview`;

  return u;
}

/** Identifica se a URL pode ser embedada (YouTube/Vimeo/Drive) ou é vídeo direto. */
export function isEmbedOrDirectVideo(url: string): boolean {
  const u = (url || '').trim();
  if (!u) return false;
  if (DIRECT_VIDEO_REGEX.test(u)) return true;
  if (/youtube\.com|youtu\.be|vimeo\.com/i.test(u)) return true;
  if (extractGoogleDriveFileId(u)) return true;
  return false;
}

/** Retorna true quando a URL aponta diretamente para um arquivo de vídeo (usar tag <video>). */
export function isDirectVideoFile(url: string): boolean {
  return DIRECT_VIDEO_REGEX.test((url || '').trim());
}
