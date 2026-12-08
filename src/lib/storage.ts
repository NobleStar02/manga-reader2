import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";

// Yüklenen dosyalar data/uploads altında tutulur ve /media/<yol> ile sunulur.
export const UPLOAD_ROOT = path.resolve(/* turbopackIgnore: true */ process.cwd(), process.env.UPLOAD_DIR ?? "data/uploads");

export const IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

/** İmza (magic bytes) ile gerçek görsel türünü bulur; MIME başlığına güvenilmez. */
export function sniffImage(buf: Uint8Array): string | null {
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return "image/png";
  if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46) return "image/gif";
  if (buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 && buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50)
    return "image/webp";
  return null;
}

/** PNG/JPEG/GIF/WebP boyutlarını başlıktan okur (yoksa null). */
export function imageSize(buf: Uint8Array, type: string): { width: number; height: number } | null {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  try {
    if (type === "image/png") return { width: dv.getUint32(16), height: dv.getUint32(20) };
    if (type === "image/gif") return { width: dv.getUint16(6, true), height: dv.getUint16(8, true) };
    if (type === "image/webp") {
      const chunk = String.fromCharCode(buf[12], buf[13], buf[14], buf[15]);
      if (chunk === "VP8X") return { width: 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16)), height: 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16)) };
      if (chunk === "VP8 ") return { width: dv.getUint16(26, true) & 0x3fff, height: dv.getUint16(28, true) & 0x3fff };
      if (chunk === "VP8L") {
        const b = dv.getUint32(21, true);
        return { width: (b & 0x3fff) + 1, height: ((b >> 14) & 0x3fff) + 1 };
      }
    }
    if (type === "image/jpeg") {
      let i = 2;
      while (i < buf.length) {
        if (buf[i] !== 0xff) return null;
        const marker = buf[i + 1];
        const len = dv.getUint16(i + 2);
        if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker))
          return { height: dv.getUint16(i + 5), width: dv.getUint16(i + 7) };
        i += 2 + len;
      }
    }
  } catch {
    return null;
  }
  return null;
}

/** Görseli doğrular ve kaydeder. Dönen url /media/... biçimindedir. */
export async function saveImage(buf: Uint8Array, folder: string, maxBytes: number) {
  if (buf.byteLength > maxBytes) throw new Error(`Dosya çok büyük (en fazla ${Math.round(maxBytes / 1048576)} MB).`);
  const type = sniffImage(buf);
  if (!type) throw new Error("Desteklenmeyen dosya türü. JPEG, PNG, WebP veya GIF yükleyin.");
  const safeFolder = folder.replace(/[^a-z0-9/_-]/gi, "").replace(/\.\.+/g, "");
  const name = `${randomUUID()}.${IMAGE_TYPES[type]}`;
  const dir = path.join(UPLOAD_ROOT, safeFolder);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(/* turbopackIgnore: true */ dir, name), buf);
  return { url: `/media/${safeFolder}/${name}`, type, ...(imageSize(buf, type) ?? { width: null, height: null }) };
}

/** /media/... url'sine ait dosyayı siler (örnek içerik /manga/... silinmez). */
export async function deleteMedia(url: string) {
  if (!url.startsWith("/media/")) return;
  const p = path.resolve(UPLOAD_ROOT, url.slice("/media/".length));
  if (!p.startsWith(UPLOAD_ROOT + path.sep)) return;
  await rm(p, { force: true });
}
