import { desc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { formatDateTime } from "@/components/account/format";
import NotificationList from "@/components/account/NotificationList";
import PageHeader, { EmptyState } from "@/components/account/PageHeader";
import { linkCls } from "@/components/account/ui";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Bildirimler" };

export default async function NotificationsPage() {
  const s = await requireUser("/hesap/bildirimler");
  const rows = await db
    .select()
    .from(schema.notification)
    .where(eq(schema.notification.userId, s.user.id))
    .orderBy(desc(schema.notification.createdAt), desc(schema.notification.id))
    .limit(200);

  return (
    <>
      <PageHeader
        title="Bildirimler"
        description={
          <>
            Yeni bölümler, yanıtlar ve moderasyon bildirimleri.{" "}
            <Link href="/hesap/bildirim-tercihleri" className={linkCls}>
              Tercihler
            </Link>
          </>
        }
      />
      {rows.length === 0 ? (
        <EmptyState>Hiç bildiriminiz yok.</EmptyState>
      ) : (
        <NotificationList
          items={rows.map((n) => ({
            id: n.id,
            type: n.type,
            title: n.title,
            body: n.body,
            link: n.link,
            read: !!n.readAt,
            createdAt: formatDateTime(n.createdAt),
          }))}
        />
      )}
    </>
  );
}
