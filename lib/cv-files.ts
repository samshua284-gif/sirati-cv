import { Directory, File, Paths } from "expo-file-system";

// Durable on-device storage for the resume's binary attachments: the personal
// photo and the PDF pages converted to images. Picker/cache URIs are temporary,
// so everything the resume references is copied into the app's document folder.

const FOLDER = "cv-files";

function folder(): Directory {
  const dir = new Directory(Paths.document, FOLDER);
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  return dir;
}

function stamp(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Copy a picked file (photo or PDF) into the app folder; returns its durable URI. */
export async function persistPickedFile(sourceUri: string, prefix: string, extension: string): Promise<string> {
  const dest = new File(folder(), `${prefix}-${stamp()}.${extension}`);
  await new File(sourceUri).copy(dest, { overwrite: true });
  return dest.uri;
}

const B64_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

function base64ToBytes(value: string): Uint8Array {
  const clean = value.replace(/[^A-Za-z0-9+/=]/g, "");
  const bytes: number[] = [];
  for (let i = 0; i < clean.length; i += 4) {
    const a = B64_ALPHABET.indexOf(clean[i] ?? "A");
    const b = B64_ALPHABET.indexOf(clean[i + 1] ?? "A");
    const hasC = clean[i + 2] !== undefined && clean[i + 2] !== "=";
    const hasD = clean[i + 3] !== undefined && clean[i + 3] !== "=";
    const c = hasC ? B64_ALPHABET.indexOf(clean[i + 2]) : 0;
    const d = hasD ? B64_ALPHABET.indexOf(clean[i + 3]) : 0;
    bytes.push(((a << 2) | (b >> 4)) & 0xff);
    if (hasC) bytes.push((((b & 0x0f) << 4) | (c >> 2)) & 0xff);
    if (hasD) bytes.push((((c & 0x03) << 6) | d) & 0xff);
  }
  return new Uint8Array(bytes);
}

/** Save one converted PDF page (a JPEG data URL from the converter) as a file. */
export async function saveJpegDataUrl(dataUrl: string, prefix: string): Promise<string> {
  const base64 = dataUrl.replace(/^data:image\/[a-z]+;base64,/i, "");
  const file = new File(folder(), `${prefix}-${stamp()}.jpg`);
  file.create({ overwrite: true });
  file.write(base64ToBytes(base64));
  return file.uri;
}

/** Read a stored file as base64 (PDF input for the converter, print inlining). */
export async function readFileBase64(uri: string): Promise<string> {
  return new File(uri).base64();
}

export function deleteFile(uri: string): void {
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    // Best effort only — a missing file must never block the UI.
  }
}

/** Remove every file a resume owns (used when starting a brand-new resume). */
export function deleteResumeFiles(resume: { photoUri: string | null; documentImages: string[] }): void {
  if (resume.photoUri) deleteFile(resume.photoUri);
  resume.documentImages.forEach((uri) => deleteFile(uri));
}
