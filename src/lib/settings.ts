import "server-only";
import { cache } from "react";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";

export interface SiteSettings {
  siteName: string;
  announcement: string; // boşsa banner gösterilmez
  registrationOpen: boolean;
  commentsEnabled: boolean;
  maintenanceMode: boolean; // açıkken yalnızca admin/moderatör siteyi görür
  maxUploadMb: number; // tek dosya sınırı
}

export const DEFAULT_SETTINGS: SiteSettings = {
  siteName: "Manga Okuyucu",
  announcement: "",
  registrationOpen: true,
  commentsEnabled: true,
  maintenanceMode: false,
  maxUploadMb: 20,
};

/** İstek başına bir kez okunur (React cache). */
export const getSettings = cache(async function getSettings(): Promise<SiteSettings> {
  const rows = await db.select().from(schema.siteSetting);
  const out: Record<string, unknown> = { ...DEFAULT_SETTINGS };
  for (const r of rows) {
    try {
      out[r.key] = JSON.parse(r.value);
    } catch {
      /* bozuk değer: varsayılan kalır */
    }
  }
  return out as unknown as SiteSettings;
});

export async function setSetting<K extends keyof SiteSettings>(key: K, value: SiteSettings[K]) {
  const v = JSON.stringify(value);
  const existing = await db.select().from(schema.siteSetting).where(eq(schema.siteSetting.key, key));
  if (existing.length) {
    await db.update(schema.siteSetting).set({ value: v, updatedAt: new Date() }).where(eq(schema.siteSetting.key, key));
  } else {
    await db.insert(schema.siteSetting).values({ key, value: v });
  }
}
