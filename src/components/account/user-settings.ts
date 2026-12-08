import "server-only";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";

export type UserSettingsRow = typeof schema.userSettings.$inferSelect;

/** Kullanıcının ayar satırı; yoksa varsayılanlar (satır ilk kayıtta action tarafından oluşturulur). */
export async function getUserSettings(userId: string): Promise<UserSettingsRow> {
  const [row] = await db.select().from(schema.userSettings).where(eq(schema.userSettings.userId, userId));
  return (
    row ?? {
      userId,
      bio: "",
      publicProfile: true,
      defaultDirection: null,
      theme: "system",
      notifyNewChapter: true,
      notifyReplies: true,
      updatedAt: new Date(0),
    }
  );
}
