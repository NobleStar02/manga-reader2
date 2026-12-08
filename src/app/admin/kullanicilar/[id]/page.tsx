import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { db, schema } from "@/db";
import { eq } from "drizzle-orm";
import { ActionButton, Alert, Badge, Card, ConfirmButton, EmptyState, PageHeader, StatCard, Table, Td, Th, formatDateTime, formatNumber } from "@/components/admin/ui";
import { Avatar, BanStatus, CommentBody, CommentStatusBadge, CommentTarget, RoleBadge, isActivelyBanned } from "@/components/admin-ops/format";
import { getUserDetail } from "@/components/admin-ops/queries";
import { BanForm, RoleForm } from "@/components/admin-ops/user-forms";
import { banUser, deleteUser, revokeAllUserSessions, revokeUserSession, setUserRole, unbanUser } from "@/lib/actions/admin-ops";
import { requirePermission } from "@/lib/session";

export const metadata: Metadata = { title: "Kullanıcı ayrıntısı" };

type Params = Promise<{ id: string }>;

export default function UserDetailPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<p className="text-sm text-neutral-500">Yükleniyor…</p>}>
      <UserDetail params={params} />
    </Suspense>
  );
}

function describeAgent(ua: string | null) {
  if (!ua) return "Bilinmeyen cihaz";
  const browser = /Edg\//.test(ua) ? "Edge" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "Tarayıcı";
  const os = /Windows/.test(ua) ? "Windows" : /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : /Mac OS/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "";
  return os ? `${browser} · ${os}` : browser;
}

async function UserDetail({ params }: { params: Params }) {
  const { id } = await params;
  const s = await requirePermission("users.manage", `/admin/kullanicilar/${id}`);
  const detail = await getUserDetail(id);
  if (!detail) notFound();
  const { user: u, stats, recentComments, sessions, now } = detail;
  const isSelf = u.id === s.user.id;
  const banned = isActivelyBanned(u, now);

  // Son yönetici koruması (arayüz ipucu; asıl kontrol aksiyonda).
  let lastAdmin = false;
  if (u.role === "admin" && !banned) {
    const admins = await db.select({ id: schema.user.id, banned: schema.user.banned, banExpires: schema.user.banExpires }).from(schema.user).where(eq(schema.user.role, "admin"));
    lastAdmin = admins.filter((a) => !isActivelyBanned(a, now)).length <= 1;
  }
  const roleLock = isSelf ? "Kendi rolünüzü değiştiremezsiniz." : lastAdmin ? "Son yöneticinin rolü düşürülemez." : undefined;

  return (
    <div className="space-y-6">
      <PageHeader
        back={{ href: "/admin/kullanicilar", label: "Kullanıcılar" }}
        title={
          <span className="flex items-center gap-3">
            <Avatar name={u.name} image={u.image} size={40} />
            <span className="min-w-0 break-words">{u.name}</span>
          </span>
        }
        description={u.email}
        actions={
          <>
            <RoleBadge role={u.role} />
            <BanStatus banned={u.banned} banExpires={u.banExpires} now={now} />
          </>
        }
      />

      {isSelf ? <Alert tone="info">Bu sizin hesabınız. Rol değiştirme, yasaklama ve silme kendi hesabınızda kapalıdır.</Alert> : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Favoriler" value={formatNumber(stats.favorites)} />
        <StatCard label="Yorumlar" value={formatNumber(stats.comments)} href={`/admin/yorumlar?tab=tum&user=${encodeURIComponent(u.id)}`} />
        <StatCard label="Yaptığı şikâyetler" value={formatNumber(stats.reportsMade)} />
        <StatCard label="Aldığı şikâyetler" value={formatNumber(stats.reportsReceived)} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Profil">
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
            <dt className="text-neutral-500 dark:text-neutral-400">Kimlik</dt>
            <dd className="font-mono text-xs break-all">{u.id}</dd>
            <dt className="text-neutral-500 dark:text-neutral-400">E-posta</dt>
            <dd className="break-all">
              {u.email} {u.emailVerified ? <Badge tone="green">Doğrulandı</Badge> : <Badge>Doğrulanmadı</Badge>}
            </dd>
            <dt className="text-neutral-500 dark:text-neutral-400">Katılma</dt>
            <dd>{formatDateTime(u.createdAt)}</dd>
            <dt className="text-neutral-500 dark:text-neutral-400">Güncelleme</dt>
            <dd>{formatDateTime(u.updatedAt)}</dd>
            {u.banned ? (
              <>
                <dt className="text-neutral-500 dark:text-neutral-400">Yasak gerekçesi</dt>
                <dd className="break-words">{u.banReason || "—"}</dd>
                <dt className="text-neutral-500 dark:text-neutral-400">Yasak bitişi</dt>
                <dd>{u.banExpires ? formatDateTime(u.banExpires) : "Süresiz"}</dd>
              </>
            ) : null}
          </dl>
        </Card>

        <Card title="Rol">
          <RoleForm action={setUserRole} userId={u.id} role={u.role} disabledReason={roleLock} />
        </Card>
      </div>

      <Card
        title={`Açık oturumlar (${sessions.length})`}
        actions={
          sessions.length && !isSelf ? (
            <ConfirmButton action={revokeAllUserSessions} fields={{ userId: u.id }} prompt="Tüm oturumlar kapatılsın mı?" confirmLabel="Evet, hepsini kapat">
              Tümünü kapat
            </ConfirmButton>
          ) : null
        }
        padded={false}
      >
        {sessions.length === 0 ? (
          <p className="p-4 text-sm text-neutral-600 dark:text-neutral-400">Açık oturum yok.</p>
        ) : (
          <Table caption="Açık oturumlar">
            <thead>
              <tr>
                <Th>Cihaz</Th>
                <Th>IP</Th>
                <Th>Açılış</Th>
                <Th>Son etkinlik</Th>
                <Th>Bitiş</Th>
                <Th>
                  <span className="sr-only">İşlem</span>
                </Th>
              </tr>
            </thead>
            <tbody>
              {sessions.map((ses) => (
                <tr key={ses.id}>
                  <Td>
                    <span title={ses.userAgent ?? undefined}>{describeAgent(ses.userAgent)}</span>
                    {ses.id === s.session.id ? (
                      <>
                        {" "}
                        <Badge tone="blue">Bu oturum</Badge>
                      </>
                    ) : null}
                  </Td>
                  <Td className="font-mono text-xs">{ses.ipAddress || "—"}</Td>
                  <Td className="whitespace-nowrap">{formatDateTime(ses.createdAt)}</Td>
                  <Td className="whitespace-nowrap">{formatDateTime(ses.updatedAt)}</Td>
                  <Td className="whitespace-nowrap">{formatDateTime(ses.expiresAt)}</Td>
                  <Td align="right">
                    {ses.id === s.session.id ? null : (
                      <ActionButton action={revokeUserSession} fields={{ userId: u.id, sessionId: ses.id }} label={`Oturumu kapat: ${describeAgent(ses.userAgent)}`}>
                        Kapat
                      </ActionButton>
                    )}
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>

      <Card title="Son yorumlar" padded={false}>
        {recentComments.length === 0 ? (
          <div className="p-4">
            <EmptyState title="Yorum yok" />
          </div>
        ) : (
          <ul className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {recentComments.map((c) => (
              <li key={c.id} className="space-y-1 p-4">
                <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-600 dark:text-neutral-400">
                  <CommentTarget slug={c.slug} seriesTitle={c.seriesTitle} chapterNumber={c.chapterNumber} />
                  <span aria-hidden="true">·</span>
                  <time dateTime={c.createdAt.toISOString()}>{formatDateTime(c.createdAt)}</time>
                  <CommentStatusBadge status={c.status} />
                </div>
                <CommentBody body={c.body} spoiler={c.spoiler} />
              </li>
            ))}
          </ul>
        )}
      </Card>

      {isSelf ? null : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card title={banned ? "Yasak" : "Yasakla"}>
            {banned ? (
              <div className="space-y-3 text-sm">
                <p>
                  Bu kullanıcı {u.banExpires ? `${formatDateTime(u.banExpires)} tarihine dek` : "süresiz"} yasaklı. Gerekçe: {u.banReason || "—"}
                </p>
                <ConfirmButton action={unbanUser} fields={{ userId: u.id }} variant="primary" prompt="Yasak kaldırılsın mı?" confirmLabel="Evet, kaldır">
                  Yasağı kaldır
                </ConfirmButton>
              </div>
            ) : lastAdmin ? (
              <p className="text-sm text-neutral-600 dark:text-neutral-400">Son yönetici yasaklanamaz.</p>
            ) : (
              <BanForm action={banUser} userId={u.id} />
            )}
          </Card>

          <Card title="Tehlikeli bölge" className="border-red-300 dark:border-red-900">
            {lastAdmin ? (
              <p className="text-sm text-neutral-600 dark:text-neutral-400">Son yönetici silinemez.</p>
            ) : (
              <div className="space-y-3 text-sm">
                <p className="text-neutral-700 dark:text-neutral-300">
                  Kullanıcı ve tüm verileri (yorumlar, favoriler, geçmiş, bildirimler) kalıcı olarak silinir. Bu işlem geri alınamaz.
                </p>
                <ConfirmButton action={deleteUser} fields={{ userId: u.id }} prompt={`${u.email} kalıcı olarak silinsin mi?`} confirmLabel="Evet, kalıcı sil">
                  Kullanıcıyı sil
                </ConfirmButton>
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
