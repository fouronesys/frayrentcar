import { randomUUID } from "crypto";
import fs from "fs";
import fsp from "fs/promises";
import path from "path";

const MIME_BY_EXT: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".avif": "image/avif",
  ".pdf": "application/pdf",
};

export class InvalidUploadPathError extends Error {
  constructor(message = "Invalid upload path") {
    super(message);
    this.name = "InvalidUploadPathError";
    Object.setPrototypeOf(this, InvalidUploadPathError.prototype);
  }
}

export function isLocalStorageEnabled(): boolean {
  return Boolean(
    process.env.UPLOADS_DIR && process.env.UPLOADS_DIR.trim().length > 0,
  );
}

export function getUploadsDir(): string {
  const raw = process.env.UPLOADS_DIR?.trim();
  if (!raw) {
    throw new Error("UPLOADS_DIR is not configured");
  }
  return path.resolve(raw);
}

export function resolveSafeUploadPath(relativePath: string): string {
  const baseDir = getUploadsDir();
  const cleaned = relativePath.replace(/^\/+/, "");
  if (!cleaned || cleaned.endsWith(".meta.json")) {
    throw new InvalidUploadPathError();
  }
  const resolved = path.resolve(baseDir, cleaned);
  if (resolved !== baseDir && !resolved.startsWith(`${baseDir}${path.sep}`)) {
    throw new InvalidUploadPathError();
  }
  return resolved;
}

export function createLocalUploadTarget(
  originalName: string,
  origin: string,
): {
  uploadURL: string;
  objectPath: string;
  relativePath: string;
} {
  const rawExt = path.extname(originalName || "").toLowerCase();
  const safeExt = /^\.[a-z0-9]{1,8}$/.test(rawExt) ? rawExt : "";
  const relativePath = `uploads/${randomUUID()}${safeExt}`;
  const cleanOrigin = origin.replace(/\/+$/, "");
  return {
    relativePath,
    uploadURL: `${cleanOrigin}/api/storage/local-upload/${relativePath}`,
    objectPath: `/objects/${relativePath}`,
  };
}

export async function saveLocalUpload(
  relativePath: string,
  data: Buffer,
  contentType: string,
): Promise<void> {
  const targetPath = resolveSafeUploadPath(relativePath);
  await fsp.mkdir(path.dirname(targetPath), { recursive: true });
  await fsp.writeFile(targetPath, data);
  await fsp.writeFile(
    `${targetPath}.meta.json`,
    JSON.stringify({
      contentType: contentType || "application/octet-stream",
      size: data.length,
    }),
    "utf-8",
  );
}

export async function readLocalUpload(relativePath: string): Promise<{
  stream: fs.ReadStream;
  contentType: string;
  size: number;
} | null> {
  const targetPath = resolveSafeUploadPath(relativePath);

  let stat: fs.Stats;
  try {
    stat = await fsp.stat(targetPath);
    if (!stat.isFile()) return null;
  } catch {
    return null;
  }

  let contentType =
    MIME_BY_EXT[path.extname(targetPath).toLowerCase()] ||
    "application/octet-stream";

  try {
    const rawMeta = await fsp.readFile(`${targetPath}.meta.json`, "utf-8");
    const parsed = JSON.parse(rawMeta) as { contentType?: string };
    if (
      typeof parsed.contentType === "string" &&
      parsed.contentType.length > 0
    ) {
      contentType = parsed.contentType;
    }
  } catch {
    // Fallback to extension-derived MIME type
  }

  return {
    stream: fs.createReadStream(targetPath),
    contentType,
    size: stat.size,
  };
}
