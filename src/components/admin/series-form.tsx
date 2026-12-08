"use client";

import { useEffect, useState } from "react";
import type { FormAction } from "./action-result";
import { DIRECTIONS, DIRECTION_LABELS, SERIES_STATUSES, STATUS_LABELS } from "./content-options";
import { slugify } from "./slug";
import { focusRing, inputClass } from "./styles";
import { ActionForm, Field, SubmitButton } from "./ui-client";

export type SeriesFormValues = {
  id?: number;
  title: string;
  slug: string;
  altTitles: string;
  author: string;
  artist: string;
  description: string;
  status: string;
  direction: string;
  coverUrl: string;
  published: boolean;
  genreIds: number[];
};

export const EMPTY_SERIES: SeriesFormValues = {
  title: "",
  slug: "",
  altTitles: "",
  author: "",
  artist: "",
  description: "",
  status: "ongoing",
  direction: "rtl",
  coverUrl: "",
  published: false,
  genreIds: [],
};

/** Seri oluşturma/düzenleme formu. Slug, dokunulmadıkça başlıktan otomatik üretilir. */
export function SeriesForm({
  action,
  values,
  genres,
  maxUploadMb,
}: {
  action: FormAction;
  values: SeriesFormValues;
  genres: { id: number; name: string }[];
  maxUploadMb: number;
}) {
  const isEdit = values.id !== undefined;
  const [title, setTitle] = useState(values.title);
  const [slug, setSlug] = useState(values.slug);
  const [slugTouched, setSlugTouched] = useState(isEdit);
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const shownCover = preview ?? (values.coverUrl || null);

  return (
    <ActionForm action={action} className="space-y-6" encType="multipart/form-data">
      {isEdit ? <input type="hidden" name="id" value={values.id} /> : null}

      <div className="grid gap-6 lg:grid-cols-[1fr_16rem]">
        <div className="space-y-4">
          <Field label="Başlık" name="title" required>
            <input
              name="title"
              className={inputClass}
              required
              maxLength={200}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (!slugTouched) setSlug(slugify(e.target.value));
              }}
            />
          </Field>
          <Field label="Slug" name="slug" required hint={`Adres: /series/${slug || "…"} · Boş bırakılırsa başlıktan üretilir.${isEdit ? " Değiştirmek eski bağlantıları bozar." : ""}`}>
            <input
              name="slug"
              className={`${inputClass} font-mono`}
              maxLength={80}
              value={slug}
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(e.target.value);
              }}
              onBlur={() => setSlug((s) => slugify(s))}
            />
          </Field>
          <Field label="Alternatif adlar" name="altTitles" hint="Virgülle ayırın.">
            <input name="altTitles" className={inputClass} defaultValue={values.altTitles} maxLength={1000} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Yazar" name="author">
              <input name="author" className={inputClass} defaultValue={values.author} maxLength={200} />
            </Field>
            <Field label="Çizer" name="artist">
              <input name="artist" className={inputClass} defaultValue={values.artist} maxLength={200} />
            </Field>
          </div>
          <Field label="Açıklama" name="description">
            <textarea name="description" rows={6} className={inputClass} defaultValue={values.description} maxLength={5000} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Durum" name="status">
              <select name="status" className={inputClass} defaultValue={values.status}>
                {SERIES_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABELS[s]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Okuma yönü" name="direction">
              <select name="direction" className={inputClass} defaultValue={values.direction}>
                {DIRECTIONS.map((d) => (
                  <option key={d} value={d}>
                    {DIRECTION_LABELS[d]}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <fieldset>
            <legend className="mb-1.5 text-sm font-medium text-neutral-800 dark:text-neutral-200">Türler</legend>
            {genres.length ? (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {genres.map((g) => (
                  <label key={g.id} className="inline-flex cursor-pointer items-center gap-2 text-sm text-neutral-800 dark:text-neutral-200">
                    <input type="checkbox" name="genres" value={g.id} defaultChecked={values.genreIds.includes(g.id)} className={`size-4 accent-amber-500 ${focusRing}`} />
                    {g.name}
                  </label>
                ))}
              </div>
            ) : (
              <p className="text-sm text-neutral-500">Henüz tür yok. Türler sayfasından ekleyebilirsiniz.</p>
            )}
          </fieldset>
        </div>

        <div className="space-y-4">
          <div>
            <p className="mb-1.5 text-sm font-medium text-neutral-800 dark:text-neutral-200">Kapak</p>
            {shownCover ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={shownCover} alt={preview ? "Seçilen kapak önizlemesi" : "Mevcut kapak"} className="aspect-[2/3] w-full rounded-lg bg-neutral-200 object-cover dark:bg-neutral-800" />
            ) : (
              <div className="flex aspect-[2/3] w-full items-center justify-center rounded-lg border border-dashed border-neutral-300 text-sm text-neutral-500 dark:border-neutral-700">
                Kapak yok
              </div>
            )}
          </div>
          <Field label={values.coverUrl ? "Kapağı değiştir" : "Kapak yükle"} name="cover" hint={`JPEG, PNG, WebP veya GIF · en fazla ${maxUploadMb} MB. Seçilmezse mevcut kapak korunur.`}>
            <input
              type="file"
              name="cover"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="block w-full text-sm text-neutral-700 file:mr-3 file:rounded-lg file:border-0 file:bg-neutral-200 file:px-3 file:py-1.5 file:text-sm file:font-medium dark:text-neutral-300 dark:file:bg-neutral-800 dark:file:text-neutral-100"
              onChange={(e) => {
                const f = e.target.files?.[0];
                setPreview(f ? URL.createObjectURL(f) : null);
              }}
            />
          </Field>
          {isEdit && values.coverUrl ? (
            <label className="inline-flex items-center gap-2 text-sm text-neutral-700 dark:text-neutral-300">
              <input type="checkbox" name="removeCover" className={`size-4 accent-amber-500 ${focusRing}`} />
              Kapağı kaldır
            </label>
          ) : null}
          <label className="flex items-center gap-2 rounded-lg border border-neutral-200 p-3 text-sm font-medium text-neutral-900 dark:border-neutral-800 dark:text-neutral-100">
            <input type="checkbox" name="published" defaultChecked={values.published} className={`size-4 accent-amber-500 ${focusRing}`} />
            Yayınla (işaretli değilse taslak)
          </label>
        </div>
      </div>

      <div className="flex gap-3 border-t border-neutral-200 pt-4 dark:border-neutral-800">
        <SubmitButton>{isEdit ? "Değişiklikleri kaydet" : "Seriyi oluştur"}</SubmitButton>
      </div>
    </ActionForm>
  );
}
