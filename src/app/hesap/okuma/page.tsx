import type { Metadata } from "next";
import PageHeader from "@/components/account/PageHeader";
import ReadingSettingsForm from "@/components/account/ReadingSettingsForm";
import { cardCls } from "@/components/account/ui";
import { getUserSettings } from "@/components/account/user-settings";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Okuma ayarları" };

export default async function ReadingSettingsPage() {
  const s = await requireUser("/hesap/okuma");
  const prefs = await getUserSettings(s.user.id);
  return (
    <>
      <PageHeader title="Okuma ayarları" description="Okuyucunun varsayılan davranışı ve site teması." />
      <section className={cardCls}>
        <ReadingSettingsForm initial={{ defaultDirection: prefs.defaultDirection, theme: prefs.theme }} />
      </section>
    </>
  );
}
