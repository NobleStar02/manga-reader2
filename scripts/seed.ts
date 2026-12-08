// Kullanım: npm run db:seed
// Örnek türleri, serileri, bölümleri ve ilk yönetici hesabını oluşturur. Tekrar çalıştırmak güvenlidir.
import { randomBytes, randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { createClient } from "@libsql/client";
import { hashPassword } from "better-auth/crypto";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "../src/db/schema";

mkdirSync("data", { recursive: true });
const db = drizzle(createClient({ url: process.env.DATABASE_URL ?? "file:./data/app.db" }), { schema });

const PAGES = 8;
const SAMPLE = [
  { slug: "yildiz-yolu", title: "Yıldız Yolu", alt: "Star Road", description: "Uzak bir gezegende kaybolan haritayı arayan iki kaşifin hikâyesi.", genres: ["Macera", "Bilim Kurgu"], status: "ongoing", direction: "rtl", chapters: ["Kalkış", "Toz Fırtınası", "Eski Kule"] },
  { slug: "demir-bahce", title: "Demir Bahçe", alt: "Iron Garden", description: "Makinelerin çiçek yetiştirdiği bir şehirde küçük bir tamircinin günlüğü.", genres: ["Dram", "Gündelik Yaşam"], status: "completed", direction: "rtl", chapters: ["Pas", "İlk Filiz"] },
  { slug: "sessiz-liman", title: "Sessiz Liman", alt: "Silent Harbor", description: "Sisli bir liman kasabasında kaybolan gemilerin sırrı. Dikey (webtoon) formatında.", genres: ["Gizem"], status: "ongoing", direction: "vertical", chapters: ["Sis", "Fener"] },
];
const EXTRA_GENRES = ["Aksiyon", "Komedi", "Romantik", "Fantastik", "Korku", "Spor"];

const slugify = (s: string) =>
  s.toLocaleLowerCase("tr").replace(/ı/g, "i").replace(/ğ/g, "g").replace(/ü/g, "u").replace(/ş/g, "s").replace(/ö/g, "o").replace(/ç/g, "c").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

async function main() {
  // Türler
  const allGenres = [...new Set([...SAMPLE.flatMap((s) => s.genres), ...EXTRA_GENRES])];
  for (const name of allGenres) await db.insert(schema.genre).values({ name, slug: slugify(name) }).onConflictDoNothing();
  const genres = await db.select().from(schema.genre);

  // Seriler, bölümler, sayfalar
  for (const s of SAMPLE) {
    const exists = await db.select({ id: schema.series.id }).from(schema.series).where(eq(schema.series.slug, s.slug));
    if (exists.length) continue;
    const [row] = await db
      .insert(schema.series)
      .values({ slug: s.slug, title: s.title, author: "Örnek Yazar", artist: "Örnek Çizer", altTitles: s.alt, description: s.description, status: s.status, direction: s.direction, coverUrl: `/manga/${s.slug}/cover.svg`, published: true })
      .returning();
    for (const g of s.genres) await db.insert(schema.seriesGenre).values({ seriesId: row.id, genreId: genres.find((x) => x.name === g)!.id });
    for (const [i, title] of s.chapters.entries()) {
      const [ch] = await db.insert(schema.chapter).values({ seriesId: row.id, number: i + 1, title, notifiedAt: new Date() }).returning();
      await db.insert(schema.page).values(Array.from({ length: PAGES }, (_, p) => ({ chapterId: ch.id, position: p + 1, url: `/manga/${s.slug}/${i + 1}/${p + 1}.svg`, width: 800, height: 1000 })));
    }
  }

  // İlk yönetici
  const email = process.env.SEED_ADMIN_EMAIL ?? "admin@example.com";
  const existing = await db.select().from(schema.user).where(eq(schema.user.email, email));
  if (!existing.length) {
    const password = process.env.SEED_ADMIN_PASSWORD || randomBytes(12).toString("base64url");
    const id = randomUUID();
    await db.insert(schema.user).values({ id, name: "Yönetici", email, emailVerified: true, role: "admin" });
    await db.insert(schema.account).values({ id: randomUUID(), accountId: id, providerId: "credential", userId: id, password: await hashPassword(password) });
    console.log(`Yönetici oluşturuldu: ${email}`);
    if (!process.env.SEED_ADMIN_PASSWORD) console.log(`Geçici şifre (giriş yapıp değiştirin): ${password}`);
  } else {
    console.log(`Yönetici zaten var: ${email}`);
  }
  console.log("Seed tamam.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
