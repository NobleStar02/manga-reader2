import { and, desc, eq, gt } from "drizzle-orm";
import type { Metadata } from "next";
import { describeUserAgent, formatDateTime } from "@/components/account/format";
import PageHeader from "@/components/account/PageHeader";
import { ChangeEmailForm, ChangePasswordForm, DeleteAccountForm, SessionList } from "@/components/account/SecurityForms";
import { cardCls } from "@/components/account/ui";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Güvenlik" };

const h2 = "mb-4 text-lg font-semibold text-stone-900 dark:text-stone-100";

export default async function SecurityPage() {
  const s = await requireUser("/hesap/guvenlik");
  // Oturumlar doğrudan okunur; Better Auth list-sessions "taze oturum" ister. Token istemciye gönderilmez.
  const sessions = await db
    .select({
      id: schema.session.id,
      userAgent: schema.session.userAgent,
      ipAddress: schema.session.ipAddress,
      createdAt: schema.session.createdAt,
      updatedAt: schema.session.updatedAt,
    })
    .from(schema.session)
    .where(and(eq(schema.session.userId, s.user.id), gt(schema.session.expiresAt, new Date())))
    .orderBy(desc(schema.session.updatedAt));

  return (
    <>
      <PageHeader title="Güvenlik" description="Şifre, e-posta, açık oturumlar ve hesap silme." />
      <div className="space-y-6">
        <section aria-labelledby="pw-heading" className={cardCls}>
          <h2 id="pw-heading" className={h2}>
            Şifre değiştir
          </h2>
          <ChangePasswordForm />
        </section>
        <section aria-labelledby="email-heading" className={cardCls}>
          <h2 id="email-heading" className={h2}>
            E-posta adresi
          </h2>
          <ChangeEmailForm currentEmail={s.user.email} verified={s.user.emailVerified} />
        </section>
        <section aria-labelledby="sessions-heading" className={cardCls}>
          <h2 id="sessions-heading" className={h2}>
            Açık oturumlar
          </h2>
          <SessionList
            sessions={sessions.map((x) => ({
              id: x.id,
              device: describeUserAgent(x.userAgent),
              ip: x.ipAddress ?? "",
              createdAt: formatDateTime(x.createdAt),
              updatedAt: formatDateTime(x.updatedAt),
              current: x.id === s.session.id,
            }))}
          />
        </section>
        <section aria-labelledby="delete-heading" className={`${cardCls} border-red-300 dark:border-red-900`}>
          <h2 id="delete-heading" className={`${h2} text-red-700 dark:text-red-400`}>
            Hesabı sil
          </h2>
          <DeleteAccountForm />
        </section>
      </div>
    </>
  );
}
