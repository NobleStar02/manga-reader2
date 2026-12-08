"use client";

import { useState } from "react";
import type { FormAction } from "./action-result";
import { inputClass } from "./styles";
import { ActionForm, Field, SubmitButton } from "./ui-client";

const fileClass =
  "block w-full text-sm text-neutral-700 file:mr-3 file:rounded-lg file:border-0 file:bg-neutral-200 file:px-3 file:py-1.5 file:text-sm file:font-medium dark:text-neutral-300 dark:file:bg-neutral-800 dark:file:text-neutral-100";

/** Sayfa yükleme alanları: çoklu görsel ve/veya CBZ/ZIP. */
export function PageUploadFields({ maxUploadMb }: { maxUploadMb: number }) {
  const [count, setCount] = useState(0);
  const [archive, setArchive] = useState("");
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Sayfa görselleri" name="pages" hint={`Birden çok dosya seçebilirsiniz; dosya adına göre doğal sıralanır (2.jpg, 10.jpg'den önce). En fazla ${maxUploadMb} MB/dosya.${count ? ` Seçilen: ${count} dosya.` : ""}`}>
        <input type="file" name="pages" multiple accept="image/jpeg,image/png,image/webp,image/gif" className={fileClass} onChange={(e) => setCount(e.target.files?.length ?? 0)} />
      </Field>
      <Field label="veya CBZ/ZIP arşivi" name="archive" hint={`Arşivdeki görsel olmayan dosyalar ve __MACOSX yok sayılır.${archive ? ` Seçilen: ${archive}` : ""}`}>
        <input type="file" name="archive" accept=".cbz,.zip,application/zip,application/vnd.comicbook+zip" className={fileClass} onChange={(e) => setArchive(e.target.files?.[0]?.name ?? "")} />
      </Field>
    </div>
  );
}

export type ChapterFormValues = { id?: number; seriesId: number; number: string; title: string; publishAt: string };

/** Bölüm oluşturma/düzenleme formu. Oluştururken sayfa yükleme alanlarını da içerir. */
export function ChapterForm({ action, values, maxUploadMb }: { action: FormAction; values: ChapterFormValues; maxUploadMb: number }) {
  const isEdit = values.id !== undefined;
  return (
    <ActionForm action={action} className="space-y-4" encType="multipart/form-data">
      {isEdit ? <input type="hidden" name="id" value={values.id} /> : <input type="hidden" name="seriesId" value={values.seriesId} />}
      <div className="grid gap-4 sm:grid-cols-[10rem_1fr_16rem]">
        <Field label="Bölüm no" name="number" required hint="2.5 gibi ondalık olabilir.">
          <input name="number" type="number" step="any" min={0} required inputMode="decimal" defaultValue={values.number} className={inputClass} />
        </Field>
        <Field label="Başlık" name="title">
          <input name="title" maxLength={200} defaultValue={values.title} className={inputClass} />
        </Field>
        <Field label="Yayın zamanı" name="publishAt" hint="Türkiye saati. İleri tarih → zamanlanmış.">
          <input name="publishAt" type="datetime-local" defaultValue={values.publishAt} className={inputClass} />
        </Field>
      </div>
      {isEdit ? null : <PageUploadFields maxUploadMb={maxUploadMb} />}
      <div className="flex gap-3 border-t border-neutral-200 pt-4 dark:border-neutral-800">
        <SubmitButton pendingLabel={isEdit ? "Kaydediliyor…" : "Yükleniyor…"}>{isEdit ? "Bölümü kaydet" : "Bölümü oluştur"}</SubmitButton>
      </div>
    </ActionForm>
  );
}
