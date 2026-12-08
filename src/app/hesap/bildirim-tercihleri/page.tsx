import type { Metadata } from "next";
import NotificationPrefsForm from "@/components/account/NotificationPrefsForm";
import PageHeader from "@/components/account/PageHeader";
import { cardCls } from "@/components/account/ui";
import { getUserSettings } from "@/components/account/user-settings";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Bildirim tercihleri" };

export default async function NotificationPrefsPage() {
  const s = await requireUser("/hesap/bildirim-tercihleri");
  const prefs = await getUserSettings(s.user.id);
  return (
    <>
      <PageHeader title="Bildirim tercihleri" description="Hangi durumlarda bildirim almak istediğinizi seçin. Moderasyon ve sistem bildirimleri her zaman gönderilir." />
      <section className={cardCls}>
        <NotificationPrefsForm initial={{ notifyNewChapter: prefs.notifyNewChapter, notifyReplies: prefs.notifyReplies }} />
      </section>
    </>
  );
}
