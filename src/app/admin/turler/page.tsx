import type { Metadata } from "next";
import { Suspense } from "react";
import { asc, sql } from "drizzle-orm";
import { PageSkeleton } from "@/components/admin/page-skeleton";
import { ActionForm, Card, ConfirmButton, EmptyState, Field, Input, PageHeader, SubmitButton, Table, Td, Th, formatNumber } from "@/components/admin/ui";
import { db, schema } from "@/db";
import { createGenre, deleteGenre, renameGenre } from "@/lib/actions/admin-content";
import { can, requirePermission } from "@/lib/session";

export const metadata: Metadata = { title: "Türler" };

export default function GenresPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Genres />
    </Suspense>
  );
}

async function Genres() {
  const s = await requirePermission("content.manage", "/admin/turler");
  const { genre, seriesGenre } = schema;
  const rows = await db
    .select({
      id: genre.id,
      name: genre.name,
      slug: genre.slug,
      used: sql<number>`(select count(*) from ${seriesGenre} where ${seriesGenre.genreId} = ${genre.id})`,
    })
    .from(genre)
    .orderBy(asc(genre.name));
  const canDelete = can(s.user.role, "content.delete");

  return (
    <>
      <PageHeader title="Türler" description={`${formatNumber(rows.length)} tür`} />

      <Card title="Yeni tür" className="mb-6">
        <ActionForm action={createGenre} className="flex flex-wrap items-end gap-3" resetOnSuccess>
          <Field label="Tür adı" name="name" required className="min-w-56 flex-1" hint="Slug addan otomatik üretilir.">
            <Input name="name" required maxLength={50} placeholder="ör. Bilim Kurgu" />
          </Field>
          <div className="pb-5">
            <SubmitButton pendingLabel="Ekleniyor…">Ekle</SubmitButton>
          </div>
        </ActionForm>
      </Card>

      {rows.length === 0 ? (
        <EmptyState title="Henüz tür yok." />
      ) : (
        <Table caption="Türler">
          <thead>
            <tr>
              <Th>Ad (yeniden adlandır)</Th>
              <Th>Slug</Th>
              <Th align="right">Kullanım</Th>
              {canDelete ? (
                <Th>
                  <span className="sr-only">Sil</span>
                </Th>
              ) : null}
            </tr>
          </thead>
          <tbody>
            {rows.map((g) => {
              const used = Number(g.used);
              return (
                <tr key={g.id}>
                  <Td>
                    <ActionForm action={renameGenre} className="flex items-start gap-2">
                      <input type="hidden" name="id" value={g.id} />
                      <Field label={<span className="sr-only">{g.name} için yeni ad</span>} name="name" htmlFor={`genre-${g.id}`} className="flex-1 space-y-0!">
                        <Input name="name" defaultValue={g.name} required maxLength={50} />
                      </Field>
                      <SubmitButton variant="secondary" pendingLabel="…">
                        Kaydet
                      </SubmitButton>
                    </ActionForm>
                  </Td>
                  <Td className="font-mono text-xs">{g.slug}</Td>
                  <Td align="right" className="whitespace-nowrap tabular-nums">
                    {formatNumber(used)} seri
                  </Td>
                  {canDelete ? (
                    <Td align="right">
                      <ConfirmButton
                        action={deleteGenre}
                        fields={{ id: g.id }}
                        prompt={used ? `${used} seriden kaldırılacak. Silinsin mi?` : "Silinsin mi?"}
                        confirmLabel="Evet, sil"
                        label={`${g.name} türünü sil`}
                      >
                        Sil
                      </ConfirmButton>
                    </Td>
                  ) : null}
                </tr>
              );
            })}
          </tbody>
        </Table>
      )}
    </>
  );
}
