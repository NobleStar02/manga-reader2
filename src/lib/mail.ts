import "server-only";
import { db, schema } from "@/db";

// Geliştirme: e-postalar dev_mail tablosuna yazılır ve konsola basılır (/dev/posta sayfasında görünür).
// Üretimde buraya gerçek bir SMTP/servis bağlanır; gizli anahtarlar ortam değişkeninden okunur.
export async function sendMail(m: { to: string; subject: string; body: string }) {
  await db.insert(schema.devMail).values(m);
  if (process.env.NODE_ENV !== "production") console.log(`[posta] ${m.to} · ${m.subject}\n${m.body}`);
}
