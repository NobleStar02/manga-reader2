/**
 * Admin arayüzü yapı taşları. Hem sunucu hem istemci bileşenlerinden içe aktarılabilir:
 *   import { PageHeader, Card, Table, Th, Td, Button, LinkButton, Input, Select, Textarea, Checkbox,
 *            Field, Badge, EmptyState, Pagination, Alert, StatCard,
 *            ActionForm, SubmitButton, ActionButton, ConfirmButton, Toast } from "@/components/admin/ui";
 *
 * Server action sözleşmesi (bkz. ./action-result.ts):
 *   async function myAction(prev: ActionResult | null, fd: FormData): Promise<ActionResult>
 *   → { ok: true, message: "Kaydedildi." } | { ok: false, error: "...", fieldErrors: { title: ["Zorunlu"] } }
 *
 * Örnek form:
 *   <ActionForm action={updateThing} className="space-y-4">
 *     <input type="hidden" name="id" value={id} />
 *     <Field label="Başlık" name="title" required><Input name="title" defaultValue={x} /></Field>
 *     <SubmitButton>Kaydet</SubmitButton>
 *   </ActionForm>
 *   - ActionForm sonucu toast olarak gösterir; <Field name> alan hatasını otomatik bağlar (aria-invalid/aria-describedby).
 *   - Gönderimde alanlar sıfırlanmaz; `resetOnSuccess` ile başarıda sıfırlanır.
 *
 * Satır aksiyonları:
 *   <ActionButton action={hideComment} fields={{ id: 5 }}>Gizle</ActionButton>
 *   <ConfirmButton action={deleteThing} fields={{ id: 5 }} prompt="Silinsin mi?" confirmLabel="Evet, sil">Sil</ConfirmButton>
 *     (iki adımlı satır içi onay, window.confirm yok, Esc ile vazgeçilir)
 *
 * Sayfalama (sunucu bileşeni, sorgu parametrelerini korur):
 *   <Pagination page={2} totalPages={7} basePath="/admin/seriler" query={{ q, status }} />
 *
 * Badge tonları: neutral | amber | green | red | blue.
 */
import Link from "next/link";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { buttonClass, focusRing, inputClass, type ButtonSize, type ButtonVariant } from "./styles";

export { ActionForm, ActionButton, ConfirmButton, Field, SubmitButton, Toast, useFormResult } from "./ui-client";
export type { ActionResult, FormAction } from "./action-result";
export { buttonClass, focusRing, inputClass } from "./styles";

// ---------- Düzen ----------

export function PageHeader({
  title,
  description,
  actions,
  back,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  /** Üstte geri bağlantısı: { href, label } */
  back?: { href: string; label: string };
}) {
  return (
    <header className="mb-6">
      {back ? (
        <Link href={back.href} className={`mb-2 inline-block rounded text-sm text-neutral-600 hover:underline dark:text-neutral-400 ${focusRing}`}>
          ← {back.label}
        </Link>
      ) : null}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">{title}</h1>
          {description ? <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">{description}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
    </header>
  );
}

export function Card({
  title,
  actions,
  children,
  className = "",
  padded = true,
}: {
  title?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  padded?: boolean;
}) {
  return (
    <section className={`rounded-xl border border-neutral-200 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-900 ${className}`}>
      {title || actions ? (
        <div className="flex items-center justify-between gap-3 border-b border-neutral-200 px-4 py-3 dark:border-neutral-800">
          {title ? <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">{title}</h2> : <span />}
          {actions}
        </div>
      ) : null}
      <div className={padded ? "p-4" : ""}>{children}</div>
    </section>
  );
}

export function StatCard({ label, value, hint, href }: { label: string; value: ReactNode; hint?: ReactNode; href?: string }) {
  const body = (
    <>
      <p className="text-xs font-medium tracking-wide text-neutral-500 uppercase dark:text-neutral-400">{label}</p>
      <p className="mt-1 text-2xl font-bold text-neutral-900 tabular-nums dark:text-neutral-100">{value}</p>
      {hint ? <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">{hint}</p> : null}
    </>
  );
  const cls = "block rounded-xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900";
  return href ? (
    <Link href={href} className={`${cls} hover:border-amber-400 ${focusRing}`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

// ---------- Tablo ----------

const ALIGN = { left: "text-left", right: "text-right", center: "text-center" } as const;

/** Kaydırılabilir tablo. İçine <thead>/<tbody> ve Th/Td koyun. */
export function Table({ caption, children }: { caption?: string; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900">
      <table className="w-full text-left text-sm">
        {caption ? <caption className="sr-only">{caption}</caption> : null}
        {children}
      </table>
    </div>
  );
}

export function Th({ children, className = "", align = "left" }: { children?: ReactNode; className?: string; align?: "left" | "right" | "center" }) {
  return (
    <th
      scope="col"
      className={`border-b border-neutral-200 bg-neutral-50 px-3 py-2 text-xs font-semibold tracking-wide text-neutral-600 uppercase dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-400 ${ALIGN[align]} ${className}`}
    >
      {children}
    </th>
  );
}

export function Td({ children, className = "", align = "left" }: { children?: ReactNode; className?: string; align?: "left" | "right" | "center" }) {
  return <td className={`border-b border-neutral-100 px-3 py-2 align-middle text-neutral-800 dark:border-neutral-800 dark:text-neutral-200 ${ALIGN[align]} ${className}`}>{children}</td>;
}

// ---------- Düğmeler ----------

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  type = "button",
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return <button type={type} className={buttonClass(variant, size, className)} {...rest} />;
}

export function LinkButton({
  href,
  children,
  variant = "secondary",
  size = "md",
  className = "",
  external,
}: {
  href: string;
  children: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  /** Yeni sekmede aç. */
  external?: boolean;
}) {
  return (
    <Link href={href} className={buttonClass(variant, size, className)} {...(external ? { target: "_blank", rel: "noopener" } : {})}>
      {children}
    </Link>
  );
}

// ---------- Form denetimleri ----------

export function Input({ className = "", ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`${inputClass} ${className}`} {...rest} />;
}

export function Textarea({ className = "", rows = 4, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea rows={rows} className={`${inputClass} ${className}`} {...rest} />;
}

/** `options` ya da <option> çocukları ile kullanılır. */
export function Select({
  className = "",
  options,
  children,
  ...rest
}: SelectHTMLAttributes<HTMLSelectElement> & { options?: { value: string; label: string }[] }) {
  return (
    <select className={`${inputClass} ${className}`} {...rest}>
      {options?.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
      {children}
    </select>
  );
}

/** Etiketiyle birlikte onay kutusu. */
export function Checkbox({ label, className = "", ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: ReactNode }) {
  return (
    <label className={`inline-flex cursor-pointer items-center gap-2 text-sm text-neutral-800 dark:text-neutral-200 ${className}`}>
      <input type="checkbox" className={`size-4 rounded border-neutral-300 accent-amber-500 dark:border-neutral-600 ${focusRing}`} {...rest} />
      <span>{label}</span>
    </label>
  );
}

// ---------- Durum göstergeleri ----------

export type BadgeTone = "neutral" | "amber" | "green" | "red" | "blue";
const BADGE: Record<BadgeTone, string> = {
  neutral: "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300",
  amber: "bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-300",
  green: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300",
  red: "bg-red-100 text-red-800 dark:bg-red-500/20 dark:text-red-300",
  blue: "bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-300",
};

export function Badge({ tone = "neutral", children }: { tone?: BadgeTone; children: ReactNode }) {
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ${BADGE[tone]}`}>{children}</span>;
}

export function Alert({ tone = "info", children }: { tone?: "info" | "success" | "error"; children: ReactNode }) {
  const cls =
    tone === "success"
      ? "border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-100"
      : tone === "error"
        ? "border-red-300 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-950 dark:text-red-100"
        : "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100";
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`mb-4 rounded-lg border px-4 py-3 text-sm ${cls}`}>
      {children}
    </div>
  );
}

export function EmptyState({ title, description, action }: { title: string; description?: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-neutral-300 px-6 py-10 text-center dark:border-neutral-700">
      <p className="font-medium text-neutral-900 dark:text-neutral-100">{title}</p>
      {description ? <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">{description}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

// ---------- Sayfalama ----------

function pageHref(basePath: string, query: Record<string, string | undefined>, pageParam: string, page: number) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) if (v !== undefined && v !== "" && k !== pageParam) sp.set(k, v);
  if (page > 1) sp.set(pageParam, String(page));
  const s = sp.toString();
  return s ? `${basePath}?${s}` : basePath;
}

export function Pagination({
  page,
  totalPages,
  basePath,
  query = {},
  pageParam = "page",
}: {
  page: number;
  totalPages: number;
  basePath: string;
  query?: Record<string, string | undefined>;
  pageParam?: string;
}) {
  if (totalPages <= 1) return null;
  const nums: (number | "…")[] = [];
  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || Math.abs(i - page) <= 2) nums.push(i);
    else if (nums[nums.length - 1] !== "…") nums.push("…");
  }
  const item = `min-w-9 rounded-lg px-3 py-1.5 text-center text-sm ${focusRing}`;
  const link = `${item} border border-neutral-300 text-neutral-800 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800`;
  const disabled = `${item} border border-neutral-200 text-neutral-400 dark:border-neutral-800 dark:text-neutral-600`;
  return (
    <nav aria-label="Sayfalama" className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
      {page > 1 ? (
        <Link href={pageHref(basePath, query, pageParam, page - 1)} className={link} rel="prev">
          ‹ Önceki
        </Link>
      ) : (
        <span className={disabled} aria-hidden="true">
          ‹ Önceki
        </span>
      )}
      {nums.map((n, i) =>
        n === "…" ? (
          <span key={`e${i}`} className="px-1 text-neutral-500" aria-hidden="true">
            …
          </span>
        ) : n === page ? (
          <span key={n} aria-current="page" className={`${item} bg-amber-500 font-semibold text-neutral-950`}>
            {n}
          </span>
        ) : (
          <Link key={n} href={pageHref(basePath, query, pageParam, n)} className={link} aria-label={`Sayfa ${n}`}>
            {n}
          </Link>
        ),
      )}
      {page < totalPages ? (
        <Link href={pageHref(basePath, query, pageParam, page + 1)} className={link} rel="next">
          Sonraki ›
        </Link>
      ) : (
        <span className={disabled} aria-hidden="true">
          Sonraki ›
        </span>
      )}
    </nav>
  );
}

// ---------- Yardımcılar ----------

/** Tarih/saat biçimi (Europe/Istanbul). */
export function formatDateTime(d: Date | number | null | undefined) {
  if (d == null) return "—";
  return new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Istanbul" }).format(d);
}

export function formatNumber(n: number) {
  return new Intl.NumberFormat("tr-TR").format(n);
}
