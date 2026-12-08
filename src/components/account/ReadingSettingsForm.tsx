"use client";

import { useState } from "react";
import { applyStoredTheme, THEME_KEY } from "@/components/layout/theme";
import { updateReadingSettings } from "@/lib/actions/account";
import ActionMessage from "./ActionMessage";
import { useAction } from "./useAction";
import { btnPrimary, inputCls, labelCls } from "./ui";

const THEMES = [
  { value: "system", label: "Sistem" },
  { value: "light", label: "Açık" },
  { value: "dark", label: "Koyu" },
] as const;

/** Temayı ThemeToggle'ın kullandığı localStorage anahtarına da yazar. */
function applyTheme(theme: string) {
  try {
    if (theme === "system") localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, theme);
  } catch {
    // yoksay
  }
  applyStoredTheme();
}

export default function ReadingSettingsForm({ initial }: { initial: { defaultDirection: string | null; theme: string } }) {
  const [direction, setDirection] = useState(initial.defaultDirection ?? "");
  const [theme, setTheme] = useState(initial.theme);
  const { pending, result, run } = useAction();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(() => updateReadingSettings({ defaultDirection: direction || null, theme }), { onSuccess: () => applyTheme(theme) });
      }}
      className="space-y-5"
    >
      <div>
        <label htmlFor="reading-direction" className={labelCls}>
          Varsayılan okuma yönü
        </label>
        <select id="reading-direction" value={direction} onChange={(e) => setDirection(e.target.value)} className={`${inputCls} max-w-xs`}>
          <option value="">Serinin varsayılanı</option>
          <option value="rtl">Sağdan sola (manga)</option>
          <option value="ltr">Soldan sağa</option>
          <option value="vertical">Dikey (webtoon)</option>
        </select>
      </div>
      <fieldset>
        <legend className={labelCls}>Tema</legend>
        <div className="flex flex-wrap gap-4">
          {THEMES.map((t) => (
            <label key={t.value} className="flex items-center gap-2 text-sm text-stone-700 dark:text-stone-300">
              <input type="radio" name="theme" value={t.value} checked={theme === t.value} onChange={() => setTheme(t.value)} className="h-4 w-4 accent-amber-500" />
              {t.label}
            </label>
          ))}
        </div>
        <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">Bu cihazda hemen uygulanır.</p>
      </fieldset>
      <ActionMessage result={result} />
      <button type="submit" disabled={pending} className={btnPrimary}>
        {pending ? "Kaydediliyor…" : "Kaydet"}
      </button>
    </form>
  );
}
