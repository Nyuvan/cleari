export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const ACCEPTED_TYPES = [
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
] as const;

export type FileLike = { name: string; size: number; type: string };

export type ValidationResult =
  | { ok: true }
  | { ok: false; message: string };

export function validateFile(file: FileLike): ValidationResult {
  if (file.size === 0) {
    return { ok: false, message: `"${file.name}" is empty. Choose a file with content.` };
  }
  if (file.size > MAX_FILE_BYTES) {
    return {
      ok: false,
      message: `"${file.name}" is ${(file.size / 1024 / 1024).toFixed(1)} MB. The limit is 10 MB — compress it or split the document.`,
    };
  }
  if (!(ACCEPTED_TYPES as readonly string[]).includes(file.type)) {
    return {
      ok: false,
      message: `"${file.name}" is not a PDF or image. Upload a PDF, PNG, JPG, WebP or GIF file.`,
    };
  }
  return { ok: true };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
