// Server action'ların useActionState ile döndürdüğü ortak sonuç türü.
// Hem "use server" aksiyonları hem istemci bileşenleri bu türü kullanır.
export type ActionResult = {
  ok: boolean;
  /** Başarı mesajı (toast olarak gösterilir). */
  message?: string;
  /** Genel hata mesajı. */
  error?: string;
  /** Alan bazlı hatalar: input name → mesajlar. <Field name="..."> bunları otomatik gösterir. */
  fieldErrors?: Record<string, string[] | undefined>;
};

/** useActionState uyumlu aksiyon imzası. */
export type FormAction = (prev: ActionResult | null, formData: FormData) => Promise<ActionResult>;
