"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { ActionResult } from "@/lib/actions/account";

/** Server action'ı çalıştırır ve sonucu (mesaj/hata) tutar. Action'lar revalidatePath çağırdığı için tazeleme genelde gerekmez. */
export function useAction() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<ActionResult | null>(null);

  function run(fn: () => Promise<ActionResult>, opts: { refresh?: boolean; onSuccess?: (r: ActionResult) => void } = {}) {
    startTransition(async () => {
      try {
        const r = await fn();
        setResult(r);
        if (r.ok) {
          opts.onSuccess?.(r);
          if (opts.refresh) router.refresh();
        }
      } catch {
        setResult({ ok: false, error: "Bağlantı hatası. Lütfen tekrar deneyin." });
      }
    });
  }

  return { pending, result, run, setResult };
}
