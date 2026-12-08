# Manga okuma sitesi: skill önerileri

Tarih: 2026-12-08. Yıldız ve tasarruf rakamları projelerin kendi beyanıdır, bağımsız olarak doğrulanmadı.
**Kurulum durumu (2026-12-08, kullanıcı onayladı):** 26 skill `.claude/skills/` altına kopyalandı. Plugin, hook, CLI ve proxy kurulmadı. Kaynaklar ve commit'ler `.claude/skills/SOURCES.md` dosyasında. Telemetri `.claude/settings.json` içinde `SUPERPOWERS_DISABLE_TELEMETRY=1` ile kapatıldı.
- Superpowers'tan `diagnosing-superpowers` ve `writing-skills` alınmadı (proje için gereksiz).
- Caveman'den yalnızca şunlar alındı: `caveman`, `caveman-commit`, `caveman-review`, `caveman-compress`, `investigate-first`, `lean-build`, `surgical-patch`, `verify-and-stop` ve `safe-refactor`. Proxy veya Cloud gerektiren skill'ler alınmadı.
- `caveman-compress`, sıkıştırma için `claude` CLI'ını ya da `ANTHROPIC_API_KEY`'i kullanır; yani dosya içeriği modele gönderilir.
- Okuma sırasında üçüncü taraf sunuculara ağ isteği atan bir betik bulunmadı. Superpowers'ın logo isteği yukarıdaki ayarla kapalı.

## Önerilen yığın (stack)
- **Next.js (App Router) + Tailwind + shadcn/ui**: Okuyucu ekranı, kütüphane, arama ve okuma geçmişi gerektiren uygulama tarzı bir site.
- **Görsel**: `next/image`, sayfaların sırayla önceden yüklenmesi (lazy + prefetch).
- **Veri**: Başlangıçta yerel JSON veya SQLite; sonra Postgres. Okuma ilerlemesi önce `localStorage`'da tutulur.
- **Test**: Playwright (bu ortamda kurulu).

## Skill'ler

| Skill | Kaynak | Ne işe yarar | Öneri |
|---|---|---|---|
| Superpowers | obra/superpowers (MIT) | Beyin fırtınası, plan yazma, TDD, sistematik hata ayıklama, bitirmeden doğrulama, alt ajanla geliştirme, kod incelemesi | **Kur**: workflow'un iskeleti |
| Caveman | JuliusBrussee/caveman (Apache-2.0) | Kısa, dolgusuz çıktı; `caveman-commit`, `caveman-review`, `caveman-compress`; `lean-build`, `surgical-patch`, `investigate-first`, `verify-and-stop` | **Yalnızca skill/plugin kısmını kur**; CLI, proxy ve Cloud kısmını kurma |
| frontend-design | anthropics/skills | Sıradan "AI görünümlü" olmayan, özgün arayüz tasarımı | **Kur** |
| webapp-testing | anthropics/skills | Playwright ile arayüz testi ve ekran görüntüsü | Kur (README'de adı geçmiyor; klasör kurulumdan önce kontrol edilecek) |
| react-best-practices | vercel-labs/agent-skills (MIT) | 40'tan fazla React/Next.js performans kuralı | **Kur** |
| web-design-guidelines | vercel-labs/agent-skills | 100'den fazla erişilebilirlik ve UX kuralına göre denetim | **Kur** |
| composition-patterns | vercel-labs/agent-skills | Bileşen mimarisi (compound components) | İsteğe bağlı |
| deploy-to-vercel | vercel-labs/agent-skills | Canlıya alma, herkese açık link üretir | **Şimdilik kurma** (dış hesapta işlem yapar) |
| nextjs-shadcn | laguagu/claude-code-nextjs-skills | Next.js + shadcn iskeleti | Atla (az kullanılıyor, Vercel ve Anthropic skill'leri bu işi karşılıyor) |

### Bu oturumda zaten yüklü olanlar
`caveman-commit`, `caveman-review`, `investigate-first`, `lean-build`, `surgical-patch`, `verify-and-stop`, `systematic-debugging`, `code-review`, `simplify`. Bunlar Caveman ve Superpowers'ın bir kısmını zaten karşılıyor.

## Güvenlik notları
- **Superpowers**: SessionStart hook'u ile her oturumda otomatik yüklenir. Beyin fırtınası ekranı, bir logo isteğiyle sürüm bilgisini dışarı gönderir. Kapatmak için `SUPERPOWERS_DISABLE_TELEMETRY=1`.
- **Caveman**: `npx @caveman-ai/cli`, `curl | bash` kurulumu ve proxy kullanılmamalı. Bunlar giriş bilgilerine erişir, varsayılan olarak telemetri gönderir ve Auto modda içeriği Caveman Cloud'a yollar. Yalnızca `/plugin marketplace add JuliusBrussee/caveman` ve `/plugin install caveman@caveman` kullanılmalı. Proje `DO_NOT_TRACK=1` gibi bir kapatma yolu da sunuyor.
- Her skill'in `SKILL.md` ve `scripts/` içeriği kurulumdan önce okunmalı.

## İçerik ve telif uyarısı
Manga sayfaları telifli içeriktir. Yalnızca izinli içerik kullanılmalı: kendi çizimlerin, açık lisanslı eserler ya da kullanım şartlarına uyulan resmi bir API (ör. MangaDex API, şartları ayrıca okunmalı). Korsan kaynaktan sayfa çeken (scraper) bir yapı kurulmamalı.

## Kaynaklar
- https://github.com/obra/superpowers
- https://github.com/JuliusBrussee/caveman
- https://github.com/anthropics/skills
- https://github.com/vercel-labs/agent-skills
- https://snyk.io/articles/top-claude-skills-ui-ux-engineers/
