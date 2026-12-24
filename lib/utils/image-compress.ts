/**
 * Re-encodes a picture as JPEG in the browser: smaller, and WITHOUT the
 * original's metadata (camera, date and GPS position). Throws when it can't, so
 * a caller that needs the metadata gone never sends the original by accident.
 */
export async function reencodeImage(file: File, maxEdge = 1280, quality = 0.8): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas');
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob: Blob | null = await new Promise((resolve) => canvas.toBlob((b) => resolve(b), 'image/jpeg', quality));
  if (!blob) throw new Error('canvas');
  return blob;
}

/**
 * Client-side image compression for verification photo uploads (§11.3).
 * Downscales to a max edge and re-encodes as JPEG to keep Storage + Gemini
 * payloads small. Returns the original file on any failure (never blocks).
 */
export async function compressImage(file: File, maxEdge = 1280, quality = 0.8): Promise<Blob> {
  try {
    if (typeof document === 'undefined') return file;
    return await reencodeImage(file, maxEdge, quality);
  } catch {
    return file;
  }
}
