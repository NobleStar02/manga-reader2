import { and, count, eq, isNull } from "drizzle-orm";
import { db, schema } from "@/db";
import { can, getSession } from "@/lib/session";
import GuestLinks from "./GuestLinks";
import UserMenu from "./UserMenu";

/** Başlığın oturuma bağlı kısmı. Kök düzende <Suspense> içinde render edilir. */
export default async function HeaderAccount() {
  const s = await getSession();
  if (!s) return <GuestLinks />;
  const [{ unread }] = await db
    .select({ unread: count() })
    .from(schema.notification)
    .where(and(eq(schema.notification.userId, s.user.id), isNull(schema.notification.readAt)));
  return (
    <UserMenu
      name={s.user.name}
      email={s.user.email}
      image={s.user.image ?? null}
      unread={unread}
      canAdmin={can(s.user.role, "admin.access")}
    />
  );
}

export function HeaderAccountFallback() {
  return <div aria-hidden="true" className="h-8 w-20 animate-pulse rounded-md bg-stone-200 dark:bg-stone-800" />;
}
