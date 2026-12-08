import type { Metadata } from "next";
import Link from "next/link";
import AvatarForm from "@/components/account/AvatarForm";
import PageHeader from "@/components/account/PageHeader";
import ProfileForm from "@/components/account/ProfileForm";
import { cardCls, linkCls } from "@/components/account/ui";
import { getUserSettings } from "@/components/account/user-settings";
import { requireUser } from "@/lib/session";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Profil" };

export default async function ProfilePage() {
  const s = await requireUser("/hesap/profil");
  const [prefs, site] = await Promise.all([getUserSettings(s.user.id), getSettings()]);
  const maxMb = Math.min(site.maxUploadMb, 5);

  return (
    <>
      <PageHeader
        title="Profil"
        description={
          <Link href={`/u/${s.user.id}`} className={linkCls}>
            Herkese açık profilimi görüntüle
          </Link>
        }
      />
      <div className="space-y-6">
        <section aria-labelledby="avatar-heading" className={cardCls}>
          <h2 id="avatar-heading" className="mb-4 text-lg font-semibold text-stone-900 dark:text-stone-100">
            Avatar
          </h2>
          <AvatarForm name={s.user.name} image={s.user.image ?? null} maxMb={maxMb} />
        </section>
        <section aria-labelledby="profile-heading" className={cardCls}>
          <h2 id="profile-heading" className="mb-4 text-lg font-semibold text-stone-900 dark:text-stone-100">
            Profil bilgileri
          </h2>
          <ProfileForm initial={{ name: s.user.name, bio: prefs.bio, publicProfile: prefs.publicProfile }} />
        </section>
      </div>
    </>
  );
}
