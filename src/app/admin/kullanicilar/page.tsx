import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Alert, Badge, Button, EmptyState, Input, LinkButton, PageHeader, Pagination, Select, Table, Td, Th, focusRing, formatDateTime, formatNumber } from "@/components/admin/ui";
import { Avatar, BanStatus, FilterLabel, ROLE_OPTIONS, RoleBadge, totalPages } from "@/components/admin-ops/format";
import { USERS_PER_PAGE, listUsers, pageParam, strParam } from "@/components/admin-ops/queries";
import { requirePermission } from "@/lib/session";

export const metadata: Metadata = { title: "Kullanıcılar" };

type SP = Promise<Record<string, string | string[] | undefined>>;

export default function UsersPage({ searchParams }: { searchParams: SP }) {
  return (
    <>
      <PageHeader title="Kullanıcılar" description="Rol, yasak ve oturum yönetimi." />
      <Suspense fallback={<p className="text-sm text-neutral-500">Yükleniyor…</p>}>
        <UsersContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function UsersContent({ searchParams }: { searchParams: SP }) {
  await requirePermission("users.manage", "/admin/kullanicilar");
  const sp = await searchParams;
  const q = strParam(sp.q);
  const role = strParam(sp.role);
  const banned = strParam(sp.banned);
  const page = pageParam(sp.page);
  const { rows, total, now } = await listUsers({ q, role, banned, page });
  const filtered = !!(q || role || banned);

  return (
    <div className="space-y-4">
      {sp.silindi ? <Alert tone="success">Kullanıcı silindi.</Alert> : null}
      <form method="get" role="search" aria-label="Kullanıcı ara" className="flex flex-wrap items-end gap-3">
        <div className="min-w-56 flex-1">
          <FilterLabel htmlFor="u-q">Ad veya e-posta</FilterLabel>
          <Input id="u-q" name="q" type="search" defaultValue={q} placeholder="Ara…" />
        </div>
        <div>
          <FilterLabel htmlFor="u-role">Rol</FilterLabel>
          <Select id="u-role" name="role" defaultValue={role}>
            <option value="">Tümü</option>
            {ROLE_OPTIONS.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <FilterLabel htmlFor="u-banned">Durum</FilterLabel>
          <Select id="u-banned" name="banned" defaultValue={banned}>
            <option value="">Tümü</option>
            <option value="no">Aktif</option>
            <option value="yes">Yasaklı</option>
          </Select>
        </div>
        <Button type="submit">Filtrele</Button>
        {filtered ? (
          <LinkButton href="/admin/kullanicilar" variant="ghost">
            Temizle
          </LinkButton>
        ) : null}
      </form>

      <p className="text-sm text-neutral-600 dark:text-neutral-400" aria-live="polite">
        {formatNumber(total)} kullanıcı
      </p>

      {rows.length === 0 ? (
        <EmptyState title="Kullanıcı bulunamadı" description={filtered ? "Filtreleri değiştirmeyi deneyin." : undefined} />
      ) : (
        <Table caption="Kullanıcı listesi">
          <thead>
            <tr>
              <Th>
                <span className="sr-only">Avatar</span>
              </Th>
              <Th>Ad</Th>
              <Th>E-posta</Th>
              <Th>Doğrulandı</Th>
              <Th>Rol</Th>
              <Th>Durum</Th>
              <Th>Katılma</Th>
            </tr>
          </thead>
          <tbody>
            {rows.map((u) => (
              <tr key={u.id} className="hover:bg-neutral-50 dark:hover:bg-neutral-800/50">
                <Td>
                  <Avatar name={u.name} image={u.image} />
                </Td>
                <Td className="font-medium">
                  <Link href={`/admin/kullanicilar/${u.id}`} className={`rounded hover:underline ${focusRing}`}>
                    {u.name}
                  </Link>
                </Td>
                <Td className="break-all">{u.email}</Td>
                <Td>{u.emailVerified ? <Badge tone="green">Evet</Badge> : <Badge>Hayır</Badge>}</Td>
                <Td>
                  <RoleBadge role={u.role} />
                </Td>
                <Td>
                  <BanStatus banned={u.banned} banExpires={u.banExpires} now={now} />
                </Td>
                <Td className="whitespace-nowrap">{formatDateTime(u.createdAt)}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      <Pagination page={page} totalPages={totalPages(total, USERS_PER_PAGE)} basePath="/admin/kullanicilar" query={{ q, role, banned }} />
    </div>
  );
}
