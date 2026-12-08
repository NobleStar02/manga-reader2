export const THEME_KEY = "theme";

/** <head> içinde ilk boyamadan önce çalışır; "dark" sınıfını ayarlar. */
export const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem("${THEME_KEY}");var d=t?t==="dark":window.matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.classList.toggle("dark",d)}catch(e){}})()`;

export function applyStoredTheme(): void {
  try {
    const t = localStorage.getItem(THEME_KEY);
    const dark = t ? t === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
    document.documentElement.classList.toggle("dark", dark);
  } catch {
    // localStorage erişilemez olabilir
  }
}
