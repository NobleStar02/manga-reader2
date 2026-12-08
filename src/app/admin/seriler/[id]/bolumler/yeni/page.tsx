import type { Metadata } from "next";
import { Suspense } from "react";
import { eq, max } from "drizzle-orm";
import { notFound } from "next/navigation";
import { ChapterForm } from "@/components/admin/chapter-form";
import { toIstanbulInput } from "@/components/admin/content-options";
import { PageSkeleton } from "@/components/admin/page-skeleton";
import { Card, PageHeader } from "@/components/admin/ui";
import { db, schema } from "@/db";
import { createChapter } from "@/lib/actions/admin-content";
import { requirePermission } from "@/lib/session";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Yeni bölüm" };

type Props = { params: Promise<{ id: string }> };

export default function NewChapterPage(props: Props) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <NewChapter {...props} />
    </Suspense>
  );
}

async function NewChapter({ params }: Props) {
  const { id: raw } = await params;
  await requirePermission("content.manage", `/admin/seriler/${raw}/bolumler/yeni`);
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const [s] = await db.select({ id: schema.series.id, title: schema.series.title }).from(schema.series).where(eq(schema.series.id, id));
  if (!s) notFound();
  const [[last], settings] = await Promise.all([
    db.select({ n: max(schema.chapter.number) }).from(schema.chapter).where(eq(schema.chapter.seriesId, id)),
    getSettings(),
  ]);
  const next = last?.n != null ? Math.floor(last.n) + 1 : 1;

  return (
    <>
      <PageHeader title="Yeni bölüm" description={s.title} back={{ href: `/admin/seriler/${id}/bolumler`, label: "Bölümler" }} />
      <Card>
        <ChapterForm
          action={createChapter}
          maxUploadMb={settings.maxUploadMb}
          values={{ seriesId: id, number: String(next), title: "", publishAt: toIstanbulInput(new Date()) }}
        />
      </Card>
    </>
  );
}
