// Hesap ve kimlik ekranlarında ortak Tailwind sınıfları.
export const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500";

export const inputCls =
  "block w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/40 disabled:opacity-60 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100";

export const labelCls = "mb-1 block text-sm font-medium text-stone-700 dark:text-stone-300";

export const btnPrimary = `inline-flex items-center justify-center gap-2 rounded-md bg-amber-500 px-4 py-2 text-sm font-semibold text-stone-950 hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-60 ${focusRing}`;

export const btnSecondary = `inline-flex items-center justify-center gap-2 rounded-md border border-stone-300 bg-white px-3 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200 dark:hover:bg-stone-800 ${focusRing}`;

export const btnDanger = `inline-flex items-center justify-center gap-2 rounded-md bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-60 ${focusRing}`;

export const btnGhostDanger = `inline-flex items-center justify-center rounded-md px-2 py-1 text-sm text-red-700 hover:bg-red-50 disabled:opacity-60 dark:text-red-400 dark:hover:bg-red-950/40 ${focusRing}`;

export const linkCls = `rounded text-amber-700 underline-offset-2 hover:underline dark:text-amber-400 ${focusRing}`;

export const cardCls = "rounded-lg border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900/60";

export const mutedCls = "text-sm text-stone-600 dark:text-stone-400";
