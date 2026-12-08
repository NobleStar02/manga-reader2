import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ActionButton, Badge, Button, ConfirmButton, EmptyState, Input, LinkButton, PageHeader, Pagination, Select, Table, Td, Th, focusRing, formatDateTime, formatNumber } from "@/components/admin/ui";
import { COMMENT_STATUS_OPTIONS, CommentBody, CommentStatusBadge, CommentTarget, FilterLabel, reasonLabel, totalPages } from "@/components/admin-ops/format";
import { COMMENTS_PER_PAGE, countOpenReportedComments, listAllComments, listClosedReports, listOpenReportGroups, pageParam, strParam } from "@/components/admin-ops/queries";
import { deleteComment, dismissReports, hideComment, unhideComment } from "@/lib/actions/admin-ops";
import { can, requirePermission } from "@/lib/session";

export const metadata: Metadata = { title: "Yorumlar ve şikâyetler" };

type SP = Promise<Record<string, string | string[] | undefined>>;
type Tab = "sikayetler" | "tum" | "cozulmus";

export default function CommentsPage({ searchParams }: { searchParams: SP }) {
  return (
    <>
      <PageHeader title="Yorumlar ve şikâyetler" description="Şikâyet kuyruğu, yorum arama ve moderasyon." />
      <Suspense fallback={<p className="text-sm text-neutral-500">Yükleniyor…</p>}>
        <CommentsContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function CommentsContent({ searchParams }: { searchParams: SP }) {
  const s = await requirePermission("comments.moderate", "/admin/yorumlar");
  const sp = await searchParams;
  const raw = strParam(sp.tab);
  const tab: Tab = raw === "tum" || raw === "cozulmus" ? raw : "sikayetler";
  const page = pageParam(sp.page);
  const ctx = { canDelete: can(s.user.role, "content.delete"), canSeeUsers: can(s.user.role, "users.manage") };
  const openCount = await countOpenReportedComments();

  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: "sikayetler", label: "Şikâyetler", count: openCount },
    { id: "tum", label: "Tüm yorumlar" },
    { id: "cozulmus", label: "Çözülmüş" },
  ];

  return (
    <div className="space-y-4">
      <nav aria-label="Yorum sekmeleri" className="flex flex-wrap gap-1 border-b border-neutral-200 dark:border-neutral-800">
        {tabs.map((t) => (
          <Link
            key={t.id}
            href={t.id === "sikayetler" ? "/admin/yorumlar" : `/admin/yorumlar?tab=${t.id}`}
            aria-current={tab === t.id ? "page" : undefined}
            className={`-mb-px inline-flex items-center gap-2 rounded-t-lg border-b-2 px-3 py-2 text-sm font-medium ${focusRing} ${
              tab === t.id
                ? "border-amber-500 text-neutral-900 dark:text-neutral-100"
                : "border-transparent text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100"
            }`}
          >
            {t.label}
            {t.count ? <Badge tone="red">{formatNumber(t.count)}</Badge> : null}
          </Link>
        ))}
      </nav>
      {tab === "sikayetler" ? <ReportsTab page={page} {...ctx} /> : null}
      {tab === "tum" ? <AllCommentsTab sp={sp} page={page} {...ctx} /> : null}
      {tab === "cozulmus" ? <ClosedTab page={page} /> : null}
    </div>
  );
}

type Ctx = { canDelete: boolean; canSeeUsers: boolean };

function AuthorLink({ id, name, canSeeUsers }: { id: string; name: string; canSeeUsers: boolean }) {
  return canSeeUsers ? (
    <Link href={`/admin/kullanicilar/${id}`} className={`rounded font-medium hover:underline ${focusRing}`}>
      {name}
    </Link>
  ) : (
    <span className="font-medium">{name}</span>
  );
}

function DeleteButton({ commentId }: { commentId: number }) {
  return (
    <ConfirmButton action={deleteComment} fields={{ commentId }} prompt="Yorum ve yanıtları kalıcı silinsin mi?" confirmLabel="Evet, kalıcı sil">
      Kalıcı sil
    </ConfirmButton>
  );
}

async function ReportsTab({ page, canDelete, canSeeUsers }: { page: number } & Ctx) {
  const { groups, total } = await listOpenReportGroups(page);
  if (!groups.length) return <EmptyState title="Açık şikâyet yok" description="Yeni şikâyetler burada görünür." />;
  return (
    <>
      <p className="text-sm text-neutral-600 dark:text-neutral-400">{formatNumber(total)} yorum hakkında açık şikâyet var.</p>
      <ul className="space-y-4">
        {groups.map((g) => (
          <li key={g.id}>
            <article
              aria-labelledby={`c-${g.id}-h`}
              className="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900"
            >
              <header className="mb-2 flex flex-wrap items-center gap-2 text-xs text-neutral-600 dark:text-neutral-400">
                <h2 id={`c-${g.id}-h`} className="text-sm">
                  <AuthorLink id={g.authorId} name={g.authorName} canSeeUsers={canSeeUsers} />
                </h2>
                <span aria-hidden="true">·</span>
                <CommentTarget slug={g.slug} seriesTitle={g.seriesTitle} chapterNumber={g.chapterNumber} />
                <span aria-hidden="true">·</span>
                <time dateTime={g.createdAt.toISOString()}>{formatDateTime(g.createdAt)}</time>
                <CommentStatusBadge status={g.status} />
                <Badge tone="red">{formatNumber(g.reportCount)} şikâyet</Badge>
              </header>
              <CommentBody body={g.body} spoiler={g.spoiler} clamp={false} />
              <details className="mt-3 text-sm">
                <summary className={`cursor-pointer rounded text-neutral-700 dark:text-neutral-300 ${focusRing}`}>
                  Şikâyetler: {[...new Set(g.reports.map((r) => reasonLabel(r.reason)))].join(", ")}
                </summary>
                <ul className="mt-2 space-y-1.5 border-l-2 border-neutral-200 pl-3 dark:border-neutral-700">
                  {g.reports.map((r) => (
                    <li key={r.id}>
                      <Badge>{reasonLabel(r.reason)}</Badge> <span className="font-medium">{r.reporterName}</span>{" "}
                      <span className="text-xs text-neutral-500">{formatDateTime(r.createdAt)}</span>
                      {r.note ? <p className="mt-0.5 whitespace-pre-wrap break-words text-neutral-700 dark:text-neutral-300">{r.note}</p> : null}
                    </li>
                  ))}
                </ul>
              </details>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <ActionButton action={hideComment} fields={{ commentId: g.id, resolveReports: 1 }} variant="primary">
                  {g.status === "visible" ? "Yorumu gizle + çöz" : "Çözüldü olarak işaretle"}
                </ActionButton>
                <ActionButton action={dismissReports} fields={{ commentId: g.id }}>
                  Reddet
                </ActionButton>
                {canDelete ? <DeleteButton commentId={g.id} /> : null}
              </div>
            </article>
          </li>
        ))}
      </ul>
      <Pagination page={page} totalPages={totalPages(total, COMMENTS_PER_PAGE)} basePath="/admin/yorumlar" />
    </>
  );
}

async function AllCommentsTab({ sp, page, canDelete, canSeeUsers }: { sp: Record<string, string | string[] | undefined>; page: number } & Ctx) {
  const q = strParam(sp.q);
  const user = strParam(sp.user);
  const status = strParam(sp.status);
  const { rows, total } = await listAllComments({ q, user, status, page });
  const filtered = !!(q || user || status);
  return (
    <>
      <form method="get" role="search" aria-label="Yorum ara" className="flex flex-wrap items-end gap-3">
        <input type="hidden" name="tab" value="tum" />
        <div className="min-w-48 flex-1">
          <FilterLabel htmlFor="c-q">Metin</FilterLabel>
          <Input id="c-q" name="q" type="search" defaultValue={q} placeholder="Yorumda ara…" />
        </div>
        <div className="min-w-48 flex-1">
          <FilterLabel htmlFor="c-user">Kullanıcı</FilterLabel>
          <Input id="c-user" name="user" type="search" defaultValue={user} placeholder="Ad veya e-posta" />
        </div>
        <div>
          <FilterLabel htmlFor="c-status">Durum</FilterLabel>
          <Select id="c-status" name="status" defaultValue={status}>
            <option value="">Tümü</option>
            {COMMENT_STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
        </div>
        <Button type="submit">Filtrele</Button>
        {filtered ? (
          <LinkButton href="/admin/yorumlar?tab=tum" variant="ghost">
            Temizle
          </LinkButton>
        ) : null}
      </form>
      <p className="text-sm text-neutral-600 dark:text-neutral-400">{formatNumber(total)} yorum</p>
      {rows.length === 0 ? (
        <EmptyState title="Yorum bulunamadı" description={filtered ? "Filtreleri değiştirmeyi deneyin." : undefined} />
      ) : (
        <Table caption="Tüm yorumlar">
          <thead>
            <tr>
              <Th className="w-1/2">Yorum</Th>
              <Th>Yazar</Th>
              <Th>Yer</Th>
              <Th>Tarih</Th>
              <Th>Durum</Th>
              <Th align="right">İşlemler</Th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id} className="align-top">
                <Td>
                  <CommentBody body={c.body} spoiler={c.spoiler} />
                  {c.parentId ? <p className="mt-1 text-xs text-neutral-500">Yanıt</p> : null}
                </Td>
                <Td>
                  <AuthorLink id={c.authorId} name={c.authorName} canSeeUsers={canSeeUsers} />
                </Td>
                <Td>
                  <CommentTarget slug={c.slug} seriesTitle={c.seriesTitle} chapterNumber={c.chapterNumber} />
                </Td>
                <Td className="whitespace-nowrap">{formatDateTime(c.createdAt)}</Td>
                <Td>
                  <div className="flex flex-col items-start gap-1">
                    <CommentStatusBadge status={c.status} />
                    {c.openReports ? <Badge tone="red">{formatNumber(c.openReports)} açık şikâyet</Badge> : null}
                  </div>
                </Td>
                <Td align="right">
                  <div className="flex flex-wrap justify-end gap-2">
                    {c.status === "visible" ? (
                      <ActionButton action={hideComment} fields={{ commentId: c.id }} label={`Yorumu gizle (#${c.id})`}>
                        Gizle
                      </ActionButton>
                    ) : null}
                    {c.status === "hidden" ? (
                      <ActionButton action={unhideComment} fields={{ commentId: c.id }} label={`Yorumu geri aç (#${c.id})`}>
                        Geri aç
                      </ActionButton>
                    ) : null}
                    {canDelete ? <DeleteButton commentId={c.id} /> : null}
                  </div>
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      <Pagination page={page} totalPages={totalPages(total, COMMENTS_PER_PAGE)} basePath="/admin/yorumlar" query={{ tab: "tum", q, user, status }} />
    </>
  );
}

async function ClosedTab({ page }: { page: number }) {
  const { rows, total } = await listClosedReports(page);
  if (!rows.length) return <EmptyState title="Henüz çözülmüş şikâyet yok" />;
  return (
    <>
      <Table caption="Çözülmüş şikâyetler">
        <thead>
          <tr>
            <Th className="w-2/5">Yorum</Th>
            <Th>Gerekçe</Th>
            <Th>Şikâyet eden</Th>
            <Th>Sonuç</Th>
            <Th>İşleyen</Th>
            <Th>Tarih</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="align-top">
              <Td>
                <p className="line-clamp-3 text-sm whitespace-pre-wrap break-words">{r.commentBody}</p>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                  <CommentTarget slug={r.slug} seriesTitle={r.seriesTitle} chapterNumber={r.chapterNumber} />
                  <CommentStatusBadge status={r.commentStatus} />
                </div>
              </Td>
              <Td>
                <Badge>{reasonLabel(r.reason)}</Badge>
                {r.note ? <p className="mt-1 text-xs break-words text-neutral-600 dark:text-neutral-400">{r.note}</p> : null}
              </Td>
              <Td>{r.reporterName}</Td>
              <Td>{r.status === "resolved" ? <Badge tone="green">Çözüldü</Badge> : <Badge>Reddedildi</Badge>}</Td>
              <Td>{r.resolverName ?? "—"}</Td>
              <Td className="whitespace-nowrap">{formatDateTime(r.resolvedAt)}</Td>
            </tr>
          ))}
        </tbody>
      </Table>
      <Pagination page={page} totalPages={totalPages(total, COMMENTS_PER_PAGE)} basePath="/admin/yorumlar" query={{ tab: "cozulmus" }} />
    </>
  );
}
