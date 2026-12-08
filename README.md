# manga-reader2

Next.js 16 ile yapılan bir manga okuma sitesi. Kullanıcı paneli ve admin paneli içerir.

- **Okuyucu:** Sağdan sola, soldan sağa ve dikey (webtoon) mod. Klavye, dokunma ve kaydırmayla sayfa çevirme. Okuma ilerlemesi kaydedilir.
- **Kullanıcı:** Kayıt, e-posta doğrulama, şifre sıfırlama. Kütüphane, takip bildirimleri, geçmiş, puanlama, yorumlar ve şikâyet. Profil ve güvenlik ayarları (oturumlar, hesap silme).
- **Admin:** Seri, bölüm ve tür yönetimi. Görsel veya CBZ ile sayfa yükleme, zamanlanmış bölümler. Yorum moderasyonu, kullanıcı yönetimi (rol, yasak, oturum), denetim kaydı, site ayarları (duyuru, bakım modu, kayıt açma/kapama).
- **Roller:** `user`, `moderator` (içerik ve yorum moderasyonu), `admin` (her şey). Ayrıntılar: `docs/plans/paneller.md`.

## Kurulum
```bash
npm install
cp .env.example .env.local   # BETTER_AUTH_SECRET için rastgele değer yazın: openssl rand -hex 32
SEED_ADMIN_PASSWORD='güçlü-bir-şifre' npm run setup   # tablolar + örnek veri + ilk yönetici
npm run dev
```
- `SEED_ADMIN_PASSWORD` verilmezse seed betiği geçici bir şifre üretir ve konsola yazar.
- Yönetici hesabıyla `/giris` üzerinden girin. Panel adresi `/admin`.
- **Geliştirme ortamında e-posta:** Gerçek e-posta gönderilmez; doğrulama ve sıfırlama bağlantıları `/dev/posta` sayfasında görünür. Üretim için `src/lib/mail.ts` içine bir e-posta servisi bağlanmalı.

## Veri
- **Veritabanı:** SQLite (`data/app.db`), Drizzle ORM. Şema değişince `npm run db:push` çalıştırın. Postgres veya Turso'ya geçmek için `DATABASE_URL` değiştirilir; Postgres için şemanın uyarlanması gerekir.
- **Yüklenen görseller:** `data/uploads` klasörüne kaydedilir ve `/media/...` adresinden sunulur. `data/` klasörü git'e eklenmez.
- **Örnek içerik:** `public/manga` altındaki özgün, telifsiz yer tutucu çizimler.
- **Barındırma:** Vercel gibi sunucusuz ortamlarda dosya sistemi kalıcı değildir. Orada uzak bir veritabanı ve nesne depolama gerekir; kendi sunucunuzda olduğu gibi çalışır.

## Komutlar
| Komut | İş |
|---|---|
| `npm run dev` / `build` / `start` | Geliştirme sunucusu / derleme / üretim sunucusu |
| `npm run db:push` | Şemayı veritabanına uygular |
| `npm run db:seed` | Örnek veri ve ilk yöneticiyi ekler (tekrar çalıştırmak güvenli) |
| `npm run db:studio` | Drizzle Studio (veritabanı arayüzü) |

## Önizleme
`preview/index.html`: Sitenin tek dosyalık, tıklanabilir demosu (Yapıtlar'da yayınlanan sürüm). Veriler yalnızca tarayıcıda tutulur.

## İş akışı
`docs/WORKFLOW.md` (Superpowers + Caveman), skill'ler `.claude/skills/` altında.
