const rtf = new Intl.RelativeTimeFormat("tr", { numeric: "auto" });

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 365 * 24 * 3600],
  ["month", 30 * 24 * 3600],
  ["week", 7 * 24 * 3600],
  ["day", 24 * 3600],
  ["hour", 3600],
  ["minute", 60],
];

/** Yalnızca istemcide (monte sonrası) çağrılır. */
export function formatRelative(timestamp: number, now: number = Date.now()): string {
  const diff = Math.round((timestamp - now) / 1000);
  for (const [unit, sec] of UNITS) {
    if (Math.abs(diff) >= sec) return rtf.format(Math.round(diff / sec), unit);
  }
  return "az önce";
}
