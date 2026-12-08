"use client";

// Etkileşimli admin bileşenleri. Doğrudan değil, "@/components/admin/ui" üzerinden içe aktarın.
// Belgeler için ui.tsx dosyasının başına bakın.

import {
  Children,
  cloneElement,
  createContext,
  isValidElement,
  startTransition,
  useActionState,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type FormHTMLAttributes,
  type ReactElement,
  type ReactNode,
} from "react";
import type { ActionResult, FormAction } from "./action-result";
import { buttonClass, type ButtonSize, type ButtonVariant } from "./styles";

type Stamped = ActionResult & { _seq: number };
let seq = 0;

/** useActionState + her sonuca benzersiz sıra numarası (aynı mesaj tekrar gelse de toast yeniden gösterilir). */
function useStampedAction(action: FormAction) {
  return useActionState<Stamped | null, FormData>(async (prev, fd) => {
    const r = await action(prev, fd);
    seq += 1;
    return { ...r, _seq: seq };
  }, null);
}

const ResultContext = createContext<{ result: ActionResult | null; pending: boolean }>({ result: null, pending: false });

/** ActionForm içindeki bileşenler son sonucu ve bekleme durumunu okuyabilir. */
export function useFormResult() {
  return useContext(ResultContext);
}

/**
 * Server action'ı useActionState ile çalıştıran form.
 * - Gönderimde form alanları sıfırlanmaz (hata olursa kullanıcının girdisi kaybolmaz); `resetOnSuccess` ile başarıda sıfırlanır.
 * - Sonuç mesajı toast olarak gösterilir; alan hataları <Field name> içinde görünür.
 */
export function ActionForm({
  action,
  children,
  resetOnSuccess,
  toast = true,
  ...rest
}: {
  action: FormAction;
  children: ReactNode;
  resetOnSuccess?: boolean;
  toast?: boolean;
} & Omit<FormHTMLAttributes<HTMLFormElement>, "action" | "onSubmit" | "children">) {
  const [state, dispatch, pending] = useStampedAction(action);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok && resetOnSuccess) ref.current?.reset();
  }, [state, resetOnSuccess]);
  return (
    <ResultContext value={{ result: state, pending }}>
      <form
        ref={ref}
        {...rest}
        aria-busy={pending || undefined}
        onSubmit={(e) => {
          e.preventDefault();
          if (pending) return;
          const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLElement | null;
          const fd = new FormData(e.currentTarget, submitter);
          startTransition(() => dispatch(fd));
        }}
      >
        {children}
      </form>
      {toast && state ? <Toast key={state._seq} result={state} /> : null}
    </ResultContext>
  );
}

/** ActionForm içinde gönder düğmesi; beklerken devre dışı kalır. */
export function SubmitButton({
  children,
  pendingLabel = "Kaydediliyor…",
  variant = "primary",
  size = "md",
  className = "",
  name,
  value,
}: {
  children: ReactNode;
  pendingLabel?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  name?: string;
  value?: string;
}) {
  const { pending } = useFormResult();
  return (
    <button type="submit" name={name} value={value} disabled={pending} className={buttonClass(variant, size, className)}>
      {pending ? pendingLabel : children}
    </button>
  );
}

/**
 * Etiketli form alanı. `name` verilirse ActionForm sonucundaki fieldErrors[name] otomatik gösterilir;
 * `error` ile elle de verilebilir. Tek çocuk elemana id, aria-invalid ve aria-describedby eklenir.
 */
export function Field({
  label,
  name,
  htmlFor,
  error,
  hint,
  required,
  children,
  className = "",
}: {
  label: ReactNode;
  name?: string;
  htmlFor?: string;
  error?: string;
  hint?: ReactNode;
  required?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const { result } = useFormResult();
  const autoId = useId();
  const id = htmlFor ?? (name ? `f-${name}` : autoId);
  const err = error ?? (name ? result?.fieldErrors?.[name]?.[0] : undefined);
  const hintId = hint ? `${id}-hint` : undefined;
  const errId = err ? `${id}-error` : undefined;
  const describedBy = [hintId, errId].filter(Boolean).join(" ") || undefined;

  let control = children;
  const only = Children.count(children) === 1 ? Children.toArray(children)[0] : null;
  if (only && isValidElement(only)) {
    const el = only as ReactElement<Record<string, unknown>>;
    control = cloneElement(el, {
      id: (el.props.id as string | undefined) ?? id,
      "aria-invalid": err ? true : undefined,
      "aria-describedby": describedBy,
    });
  }

  return (
    <div className={`space-y-1.5 ${className}`}>
      <label htmlFor={id} className="block text-sm font-medium text-neutral-800 dark:text-neutral-200">
        {label}
        {required ? (
          <span className="ml-0.5 text-red-600" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>
      {control}
      {hint ? (
        <p id={hintId} className="text-xs text-neutral-500 dark:text-neutral-400">
          {hint}
        </p>
      ) : null}
      {err ? (
        <p id={errId} className="text-xs font-medium text-red-600 dark:text-red-400">
          {err}
        </p>
      ) : null}
    </div>
  );
}

/** Ekranın sağ altında görünen bildirim. Başarı 4 sn sonra kapanır, hata kullanıcı kapatana kadar kalır. */
export function Toast({ result }: { result: ActionResult }) {
  const [open, setOpen] = useState(true);
  useEffect(() => {
    if (!result.ok) return;
    const t = setTimeout(() => setOpen(false), 4000);
    return () => clearTimeout(t);
  }, [result.ok]);
  const text = result.ok ? result.message : (result.error ?? "İşlem başarısız oldu.");
  if (!open || !text) return null;
  return (
    <div
      role={result.ok ? "status" : "alert"}
      className={`fixed right-4 bottom-4 z-50 flex max-w-sm items-start gap-3 rounded-lg border px-4 py-3 text-sm shadow-lg ${
        result.ok
          ? "border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-100"
          : "border-red-300 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-950 dark:text-red-100"
      }`}
    >
      <span className="flex-1">{text}</span>
      <button
        type="button"
        onClick={() => setOpen(false)}
        className="rounded px-1 leading-none opacity-70 hover:opacity-100"
        aria-label="Bildirimi kapat"
      >
        ×
      </button>
    </div>
  );
}

function HiddenFields({ fields }: { fields?: Record<string, string | number> }) {
  if (!fields) return null;
  return (
    <>
      {Object.entries(fields).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={String(v)} />
      ))}
    </>
  );
}

/** Tek tıkla aksiyon çalıştıran düğme (gizli alanlarla). Sonuç toast olarak gösterilir. */
export function ActionButton({
  action,
  fields,
  children,
  variant = "secondary",
  size = "sm",
  label,
  title,
  disabled,
}: {
  action: FormAction;
  fields?: Record<string, string | number>;
  children: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Ekran okuyucu etiketi (simge düğmeleri için). */
  label?: string;
  title?: string;
  disabled?: boolean;
}) {
  const [state, dispatch, pending] = useStampedAction(action);
  return (
    <form
      className="inline"
      onSubmit={(e) => {
        e.preventDefault();
        if (pending) return;
        const fd = new FormData(e.currentTarget);
        startTransition(() => dispatch(fd));
      }}
    >
      <HiddenFields fields={fields} />
      <button type="submit" disabled={disabled || pending} aria-label={label} title={title ?? label} className={buttonClass(variant, size)}>
        {children}
      </button>
      {state ? <Toast key={state._seq} result={state} /> : null}
    </form>
  );
}

/**
 * İki adımlı onay düğmesi (window.confirm yok): ilk tıklamada satır içinde
 * "Emin misiniz? [Evet] [Vazgeç]" gösterilir, ikinci tıklamada aksiyon çalışır. Esc vazgeçer.
 */
export function ConfirmButton({
  action,
  fields,
  children,
  prompt = "Emin misiniz?",
  confirmLabel = "Evet, onayla",
  cancelLabel = "Vazgeç",
  variant = "danger",
  size = "sm",
  label,
}: {
  action: FormAction;
  fields?: Record<string, string | number>;
  children: ReactNode;
  prompt?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  label?: string;
}) {
  const [state, dispatch, pending] = useStampedAction(action);
  const [armed, setArmed] = useState(false);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const wasArmed = useRef(false);
  useEffect(() => {
    if (armed) confirmRef.current?.focus();
    else if (wasArmed.current) triggerRef.current?.focus();
    wasArmed.current = armed;
  }, [armed]);

  return (
    <form
      className="inline-flex flex-wrap items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (pending) return;
        const fd = new FormData(e.currentTarget);
        startTransition(() => dispatch(fd));
        setArmed(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape" && armed) {
          e.preventDefault();
          setArmed(false);
        }
      }}
    >
      <HiddenFields fields={fields} />
      {armed ? (
        <>
          <span className="text-xs font-medium text-neutral-700 dark:text-neutral-300" role="status">
            {prompt}
          </span>
          <button ref={confirmRef} type="submit" className={buttonClass(variant, size)}>
            {confirmLabel}
          </button>
          <button type="button" onClick={() => setArmed(false)} className={buttonClass("secondary", size)}>
            {cancelLabel}
          </button>
        </>
      ) : (
        <button
          ref={triggerRef}
          type="button"
          disabled={pending}
          aria-label={label}
          title={label}
          onClick={() => setArmed(true)}
          className={buttonClass(variant === "danger" ? "secondary" : variant, size, variant === "danger" ? "text-red-700! dark:text-red-400!" : "")}
        >
          {pending ? "İşleniyor…" : children}
        </button>
      )}
      {state ? <Toast key={state._seq} result={state} /> : null}
    </form>
  );
}
