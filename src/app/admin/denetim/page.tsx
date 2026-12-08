import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Button, EmptyState, Input, LinkButton, PageHeader, Pagination, Select, Table, Td, Th, focusRing, formatDateTime, formatNumber } from "@/components/admin/ui";
import { FilterLabel, totalPages } from "@/components/admin-ops/format";
import { AUDIT_PER_PAGE, auditFilterOptions, listAudit, pageParam, parseDay, strParam } from "@/components/admin-ops/queries";
import { requirePermission } from "@/lib/session";

export const metadata: Metadata = { title: "Denetim kaydı" };

type SP = Promise<Record<string, string | string[] | undefined>>;

export default function AuditPage({ searchParams }: { searchParams: SP }) {
  return (
    <>
      <PageHeader title="Denetim kaydı" description="Yetkili işlemler: kim, ne zaman, ne yaptı." />
      <Suspense fallback={<p className="text-sm text-neutral-500">Yükleniyor…</p>}>
        <AuditContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

function prettyMeta(meta: string): string | null {
  try {
    const v = JSON.parse(meta);
    if (v && typeof v === "object" && Object.keys(v).length === 0) return null;
    return JSON.stringify(v, null, 2);
  } catch {
    return meta || null;
  }
}

function targetHref(type: string, id: string): string | null {
  if (!id) return null;
  if (type === "user") return `/admin/kullanicilar/${encodeURIComponent(id)}`;
  return null;
}

async function AuditContent({ searchParams }: { searchParams: SP }) {
  await requirePermission("audit.view", "/admin/denetim");
  const sp = await searchParams;
  const action = strParam(sp.action);
  const actor = strParam(sp.actor);
  const from = parseDay(strParam(sp.from)) ? strParam(sp.from) : "";
  const to = parseDay(strParam(sp.to)) ? strParam(sp.to) : "";
  const page = pageParam(sp.page);
  const [{ rows, total }, opts] = await Promise.all([listAudit({ action, actor, from, to, page }), auditFilterOptions()]);
  const filtered = !!(action || actor || from || to);

  return (
    <div className="space-y-4">
      <form method="get" aria-label="Denetim kaydını filtrele" className="flex flex-wrap items-end gap-3">
        <div>
          <FilterLabel htmlFor="a-action">İşlem</FilterLabel>
          <Select id="a-action" name="action" defaultValue={action}>
            <option value="">Tümü</option>
            {opts.prefixes.length ? (
              <optgroup label="Gruplar">
                {opts.prefixes.map((p) => (
                  <option key={`p-${p}`} value={p}>
                    {p}.*
                  </option>
                ))}
              </optgroup>
            ) : null}
            <optgroup label="İşlemler">
              {opts.actions.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </optgroup>
          </Select>
        </div>
        <div>
          <FilterLabel htmlFor="a-actor">Yapan</FilterLabel>
          <Select id="a-actor" name="actor" defaultValue={actor}>
            <option value="">Herkes</option>
            <option value="system">Sistem / silinmiş kullanıcı</option>
            {opts.actors.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} ({u.email})
              </option>
            ))}
          </Select>
        </div>
        <div>
          <FilterLabel htmlFor="a-from">Başlangıç</FilterLabel>
          <Input id="a-from" name="from" type="date" defaultValue={from} />
        </div>
        <div>
          <FilterLabel htmlFor="a-to">Bitiş</FilterLabel>
          <Input id="a-to" name="to" type="date" defaultValue={to} />
        </div>
        <Button type="submit">Filtrele</Button>
        {filtered ? (
          <LinkButton href="/admin/denetim" variant="ghost">
            Temizle
          </LinkButton>
        ) : null}
      </form>

      <p className="text-sm text-neutral-600 dark:text-neutral-400">{formatNumber(total)} kayıt</p>

      {rows.length === 0 ? (
        <EmptyState title="Kayıt bulunamadı" description={filtered ? "Filtreleri değiştirmeyi deneyin." : undefined} />
      ) : (
        <Table caption="Denetim kayıtları">
          <thead>
            <tr>
              <Th>Zaman</Th>
              <Th>Yapan</Th>
              <Th>İşlem</Th>
              <Th>Hedef</Th>
              <Th>Ayrıntı</Th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const meta = prettyMeta(r.meta);
              const href = targetHref(r.targetType, r.targetId);
              return (
                <tr key={r.id} className="align-top">
                  <Td className="whitespace-nowrap">
                    <time dateTime={r.createdAt.toISOString()}>{formatDateTime(r.createdAt)}</time>
                  </Td>
                  <Td>
                    {r.actorId && r.actorName ? (
                      <Link href={`/admin/kullanicilar/${encodeURIComponent(r.actorId)}`} className={`rounded hover:underline ${focusRing}`}>
                        {r.actorName}
                      </Link>
                    ) : (
                      <span className="text-neutral-500">Sistem</span>
                    )}
                  </Td>
                  <Td>
                    <code className="rounded bg-neutral-100 px-1.5 py-0.5 text-xs dark:bg-neutral-800">{r.action}</code>
                  </Td>
                  <Td className="text-xs">
                    {r.targetType || r.targetId ? (
                      href ? (
                        <Link href={href} className={`rounded hover:underline ${focusRing}`}>
                          {r.targetType} #{r.targetId}
                        </Link>
                      ) : (
                        <span>
                          {r.targetType}
                          {r.targetId ? ` #${r.targetId}` : ""}
                        </span>
                      )
                    ) : (
                      "—"
                    )}
                  </Td>
                  <Td className="max-w-md">
                    {meta ? (
                      <details>
                        <summary className={`cursor-pointer rounded text-xs text-neutral-700 dark:text-neutral-300 ${focusRing}`}>Göster</summary>
                        <pre className="mt-2 max-h-64 overflow-auto rounded bg-neutral-100 p-2 text-xs whitespace-pre-wrap break-all dark:bg-neutral-950">{meta}</pre>
                      </details>
                    ) : (
                      <span className="text-neutral-500">—</span>
                    )}
                  </Td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      )}
      <Pagination page={page} totalPages={totalPages(total, AUDIT_PER_PAGE)} basePath="/admin/denetim" query={{ action, actor, from, to }} />
    </div>
  );
}
