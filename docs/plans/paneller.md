# Admin paneli ve kullanıcı paneli: tasarım

Kararlar (kullanıcı onayladı): SQLite + Drizzle (`@libsql/client`), Better Auth ile e-posta ve şifre girişi. Yapıtlar önizlemesi demo olarak güncellenecek.

## Temel katman (ana oturum yazdı; ajanlar değiştirmez)
| Dosya | Görev |
|---|---|
| `src/db/schema.ts` | Tüm tablolar: auth, seri/bölüm/sayfa/tür, favori, ilerleme, geçmiş, puan, yorum, şikâyet, bildirim, denetim, ayar, dev posta |
| `src/db/index.ts` | `db` istemcisi |
| `src/lib/auth.ts`, `auth-client.ts` | Better Auth (e-posta doğrulama, şifre sıfırlama, e-posta değiştirme, hesap silme, admin eklentisi: rol, yasaklama, oturumlar) |
| `src/lib/session.ts` | `getSession`, `requireUser`, `requirePermission`, `checkPermission`, `can`, rol ve izin tablosu |
| `src/lib/settings.ts` | Site ayarları: kayıt açık/kapalı, yorumlar, bakım modu, duyuru, yükleme sınırı |
| `src/lib/storage.ts` | Görsel doğrulama (imza ile tür tespiti), boyut okuma, kaydetme, silme |
| `src/app/media/[...path]` | Yüklenen görselleri sunar |
| `src/lib/notify.ts` | Bildirim oluşturma ve zamanı gelen bölümleri takipçilere duyurma |
| `src/lib/audit.ts` | Denetim kaydı |
| `src/lib/mail.ts` | Geliştirme posta kutusu (`dev_mail` tablosu ve konsol) |
| `src/components/admin/nav.ts` | Admin menüsü ve menüdeki her bağlantının izni |
| `scripts/seed.ts` | Örnek veri ve ilk yönetici |

## Roller
- **user:** Okur, favoriye ekler, puan verir, yorum yazar, şikâyet eder.
- **moderator:** Kullanıcının yapabildikleri, artı içerik yönetimi (silme hariç) ve yorum moderasyonu.
- **admin:** Her şey: silme, kullanıcılar, ayarlar, denetim kaydı.

## Kullanıcı tarafı
- **Kimlik:** Kayıt, giriş, çıkış, e-posta doğrulama, doğrulama e-postasını yeniden gönderme, şifremi unuttum ve sıfırlama. Kayıt kapalıysa uyarı gösterilir. Yasaklı kullanıcıya mesaj gösterilir.
- **Kullanıcı paneli `/hesap`:**
  - Genel bakış.
  - Kütüphanem: favoriler; her seri için bildirim aç/kapa.
  - Okuma geçmişi: silme ve tümünü temizleme.
  - Bildirimler: okundu işaretleme, tümünü okundu yapma, silme.
  - Yorumlarım.
  - Profil: ad, avatar yükleme ve kaldırma, biyografi, herkese açık profil.
  - Okuma ayarları: varsayılan yön, tema.
  - Bildirim tercihleri.
  - Güvenlik: şifre değiştirme, e-posta değiştirme, açık oturumlar ve kapatma, hesabı silme (onaylı).
- **Herkese açık profil `/u/[id]`:** Favoriler ve son yorumlar. Profil gizliyse gösterilmez.
- **Başlık:** Kullanıcı menüsü, okunmamış bildirim sayısı ve admin bağlantısı (yetkisi olana).
- **Seri sayfası:** Favori/takip düğmesi, 1–5 puan ve ortalama, yorumlar.
- **Okuyucu:** Bölüm sonunda yorumlar. Girişli kullanıcının ilerlemesi veritabanına, misafirin ilerlemesi localStorage'a kaydedilir. Girişte misafir ilerlemesi hesaba aktarılır. Bölüm okununca geçmişe eklenir.
- **Yorumlar:** Yazma, yanıtlama (tek seviye), düzenleme ve silme (kendi yorumu), spoiler işareti, şikâyet. Moderatör gizleyebilir. Yanıt gelince yorum sahibine bildirim gider.
- **Görünürlük:** Yayınlanmamış seriler ve zamanı gelmemiş bölümler herkese gizli, yetkiliye önizleme olarak açıktır.
- **Görüntülenme sayacı:** Seri ve bölüm.
- **Duyuru ve bakım:** Duyuru şeridi gösterilir. Bakım modunda yetkisiz kullanıcılar bakım sayfasını görür.

## Admin paneli `/admin`
- **Genel bakış:** Sayılar (kullanıcı, seri, bölüm, yorum, açık şikâyet, son 7 günde yeni kullanıcı), en çok okunanlar, son denetim kayıtları.
- **Seriler:**
  - Liste: arama, durum ve yayın filtresi, sayfalama.
  - Oluşturma ve düzenleme: başlık, slug (otomatik), alternatif adlar, yazar, çizer, açıklama, türler, durum, yön, kapak yükleme, yayınla/taslak.
  - Silme: onaylı ve yalnızca admin.
- **Bölümler:**
  - Liste ve oluşturma/düzenleme: numara (2.5 gibi ondalık olabilir), başlık, yayın zamanı (zamanlanabilir).
  - Sayfa yükleme: çoklu görsel veya CBZ/ZIP, dosya adına göre doğal sıralama.
  - Sayfaları sıralama, tek sayfa silme veya değiştirme, bölüm silme.
  - Yayın zamanı geldiğinde bildirimler gider.
- **Türler:** Ekleme, yeniden adlandırma, silme (kaç seride kullanıldığı gösterilir).
- **Yorumlar ve şikâyetler:**
  - Şikâyet kuyruğu: çözüldü veya reddedildi olarak işaretleme.
  - Yorumu gizleme veya geri açma, kalıcı silme.
  - Tüm yorumlarda arama.
  - Yorum gizlenince sahibine bildirim gider.
- **Kullanıcılar:** Arama, rol değiştirme, süreli veya süresiz yasaklama (gerekçeli), yasak kaldırma, oturumları kapatma, kullanıcı silme. Kendi rolünü düşürme ve kendini yasaklama engellenir.
- **Denetim kaydı:** Kim, ne zaman, hangi işlemi yaptı. Filtreleme ve sayfalama.
- **Site ayarları:** Site adı, duyuru, kayıt açık/kapalı, yorumlar açık/kapalı, bakım modu, en büyük yükleme boyutu.
- **Geliştirme posta kutusu:** `/dev/posta` (yalnızca geliştirme ortamında veya admin için).

## Güvenlik
- Her server action izni kendisi kontrol eder (`checkPermission`); arayüzde gizlemek yeterli sayılmaz.
- Girdiler zod ile doğrulanır.
- Yüklenen dosyanın türü imzadan tespit edilir; boyut sınırı uygulanır; yol geçişi (`../`) engellenir.
- Yetkili her işlem denetim kaydına yazılır.
- Yorum metni düz metin olarak gösterilir, HTML çalıştırılmaz.
- Hız sınırı: Better Auth'unki kullanılır.

## Paralel iş bölümü (dosya sahipliği)
| Ajan | Dosyalar |
|---|---|
| A: Kimlik ve kullanıcı paneli | `src/app/(auth)/**`, `src/app/hesap/**`, `src/app/u/**`, `src/app/dev/**`, `src/components/account/**`, `src/components/layout/**`, `src/lib/actions/account.ts` |
| B: Admin içerik | `src/app/admin/layout.tsx`, `src/app/admin/page.tsx`, `src/app/admin/seriler/**`, `src/app/admin/turler/**`, `src/components/admin/**` (nav.ts hariç), `src/lib/actions/admin-content.ts` |
| C: Admin kullanıcı ve operasyon | `src/app/admin/kullanicilar/**`, `src/app/admin/yorumlar/**`, `src/app/admin/denetim/**`, `src/app/admin/ayarlar/**`, `src/components/admin-ops/**`, `src/lib/actions/admin-ops.ts` |
| D: Herkese açık site | `src/app/page.tsx`, `src/app/series/**`, `src/app/read/**`, `src/app/library/**`, `src/app/not-found.tsx`, `src/components/catalog/**`, `src/components/reader/**`, `src/components/library/**`, `src/components/social/**`, `src/lib/queries.ts`, `src/lib/actions/public.ts`, `src/lib/catalog.ts` |
| E: Yapıtlar önizlemesi | `preview/index.html` |

Ortak dosyalar: `layout.tsx` ve `globals.css` A'ya aittir. Duyuru şeridi ve bakım modu da layout içinde A tarafından yapılır; bakım modunda giriş sayfaları açık kalır ki yöneticiler giriş yapabilsin.
