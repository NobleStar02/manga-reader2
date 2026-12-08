import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { UPLOAD_ROOT } from "@/lib/storage";

const TYPES: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif" };

// Yüklenen görselleri sunar. Yol geçişi (../) engellenir; yalnızca bilinen uzantılar.
export async function GET(_req: Request, ctx: { params: Promise<{ path: string[] }> }) {
  const { path: parts } = await ctx.params;
  const file = path.resolve(UPLOAD_ROOT, ...parts);
  const ext = file.split(".").pop()?.toLowerCase() ?? "";
  if (!file.startsWith(UPLOAD_ROOT + path.sep) || !TYPES[ext]) return new Response("Bulunamadı", { status: 404 });
  try {
    const info = await stat(file);
    const body = await readFile(file);
    return new Response(body, {
      headers: {
        "Content-Type": TYPES[ext],
        "Content-Length": String(info.size),
        "Cache-Control": "public, max-age=31536000, immutable", // dosya adları UUID, değişmez
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Bulunamadı", { status: 404 });
  }
}
