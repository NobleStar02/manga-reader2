"use client";

import { useLayoutEffect } from "react";
import { THEME_KEY, applyStoredTheme } from "./theme";

export default function ThemeToggle() {
  // Geliştirmede Strict Mode <html> sınıflarını sıfırlayabilir; yeniden uygula.
  useLayoutEffect(() => {
    applyStoredTheme();
  }, []);

  function toggle() {
    const next = document.documentElement.classList.contains("dark") ? "light" : "dark";
    document.documentElement.classList.toggle("dark", next === "dark");
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // yoksay
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Açık/koyu temayı değiştir"
      title="Temayı değiştir"
      className="inline-flex h-8 w-8 items-center justify-center rounded-md text-stone-600 hover:bg-stone-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:text-stone-300 dark:hover:bg-stone-800"
    >
      {/* Ay: açık temada görünür */}
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 dark:hidden" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
      </svg>
      {/* Güneş: koyu temada görünür */}
      <svg aria-hidden="true" viewBox="0 0 24 24" className="hidden h-4 w-4 dark:block" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
    </button>
  );
}
