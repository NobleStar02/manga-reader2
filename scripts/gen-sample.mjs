// Örnek içerik üretir: telifsiz, özgün yer tutucu SVG sayfalar.
import { mkdirSync, writeFileSync } from "node:fs";
const series = [
  { slug: "yildiz-yolu", title: "Yıldız Yolu", hue: 210, chapters: 3 },
  { slug: "demir-bahce", title: "Demir Bahçe", hue: 25, chapters: 2 },
  { slug: "sessiz-liman", title: "Sessiz Liman", hue: 150, chapters: 2 },
];
const PAGES = 8;
for (const s of series) {
  for (let c = 1; c <= s.chapters; c++) {
    const dir = `public/manga/${s.slug}/${c}`;
    mkdirSync(dir, { recursive: true });
    for (let p = 1; p <= PAGES; p++) {
      const panels = [
        [40, 40, 720, 360], [40, 420, 340, 520], [420, 420, 340, 250], [420, 690, 340, 250],
      ].map(([x, y, w, h], i) =>
        `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="hsl(${s.hue},30%,${88 - i * 6}%)" stroke="#111" stroke-width="6"/>` +
        `<circle cx="${x + w / 2}" cy="${y + h / 2}" r="${Math.min(w, h) / 5}" fill="hsl(${s.hue},45%,${45 + i * 8}%)"/>`
      ).join("");
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1000" viewBox="0 0 800 1000">` +
        `<rect width="800" height="1000" fill="#fff"/>${panels}` +
        `<text x="400" y="230" font-family="sans-serif" font-size="48" text-anchor="middle" fill="#111">${s.title}</text>` +
        `<text x="400" y="290" font-family="sans-serif" font-size="32" text-anchor="middle" fill="#333">Bölüm ${c} · Sayfa ${p}/${PAGES}</text></svg>`;
      writeFileSync(`${dir}/${p}.svg`, svg);
    }
  }
  const cover = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="900" viewBox="0 0 600 900">` +
    `<rect width="600" height="900" fill="hsl(${s.hue},40%,35%)"/><circle cx="300" cy="380" r="170" fill="hsl(${s.hue},50%,65%)"/>` +
    `<text x="300" y="720" font-family="sans-serif" font-size="56" font-weight="bold" text-anchor="middle" fill="#fff">${s.title}</text></svg>`;
  writeFileSync(`public/manga/${s.slug}/cover.svg`, cover);
}
console.log("ok");
