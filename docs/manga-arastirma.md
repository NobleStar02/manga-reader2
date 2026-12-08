# Manga okumaya özel araştırma

Tarih: 2026-12-08. Yıldız sayıları ve özellikler ikincil kaynaklardan alınmıştır; kullanmadan önce her projenin kendi README'si kontrol edilmeli.

## Manga için skill var mı?
Okuyucu yapmaya yönelik bir skill **bulunamadı**. Bulunanların hepsi yeni çizgi roman **üretmeye** yönelik:
- `baoyu-comic` (jimliu/baoyu-skills) ve `scenario-comic-creator`: Yapay zekâyla çizgi roman üretir.
- `webtoon-harness` (akillness/jeo-skills): Trend araştırmasından bölüm üretimine kadar giden bir hat. Deneysel agent-teams özelliğini gerektirir.
- `Comi Cog`: CellCog bağımlılığı olan bir üretim skill'i.

Sonuç: Bu skill'ler kurulmayacak. Okuyucu, kurulu genel skill'lerle (frontend-design, react-best-practices, webapp-testing) yapılacak.

## Fikir alınabilecek açık kaynak okuyucular
| Proje | Ne yapar | Lisans | Ne alınabilir |
|---|---|---|---|
| Kavita (Kareadita/Kavita) | Manga, webtoon ve e-kitap sunucusu; web okuyucusu var | GPL-3.0 | Okuyucu ayarları ve kütüphane düzeni (yalnızca fikir, kod kopyalanmaz) |
| Komga | CBZ/CBR/PDF sunucusu, OPDS desteği | MIT (README'den kontrol edilecek) | Seri, cilt ve okuma listesi modeli |
| Suwayomi-Server | Mihon (Tachiyomi) eklentilerini çalıştıran sunucu | MPL-2.0 | Kaynak eklentisi mimarisi |
| LANraragi, Stump, Kamiyomu | Diğer kendi sunucunda barındırılan arşiv okuyucuları | Çeşitli | Alternatif arayüzler |

## İçerik kaynağı seçenekleri
1. **Yerel CBZ/klasör** (önerilen başlangıç): `public/` ya da sunucudaki bir klasöre kendi veya açık lisanslı sayfalar konur. CBZ aslında bir zip dosyasıdır; sunucuda açılabilir ya da tarayıcıda `fflate` veya `JSZip` ile açılabilir.
2. **MangaDex API**: Yalnızca şu koşullarla ücretsiz: MangaDex'e atıf yapılır, okuma özelliği varsa scanlation gruplarına atıf yapılır ve kaldırma talepleri uygulanır, **reklam veya ücretli hizmet olmaz**. Hız sınırı vardır. Ticari bir site için uygun değildir. Kaynak: api.mangadex.org/docs/2-limitations.
3. **Kendi yükleme paneli**: Sanatçılar kendi eserini yükler. Bu seçenek sonraki aşamaya bırakılır.

## Okuyucunun özellik listesi
- Modlar: Sayfa sayfa (soldan sağa ve sağdan sola, manga yönü), dikey kaydırma (webtoon), çift sayfa.
- Gezinme: Klavye oklarıyla, ekrana dokunarak (sol/sağ bölge) ve kaydırarak.
- Performans: Sonraki 2–3 sayfa önceden yüklenir, görseller tembel yüklenir, `next/image` ile boyutlandırılır.
- Yakınlaştırma: Kıstırma (pinch) ve çift dokunma için aday kütüphane `react-zoom-pan-pinch`.
- Karusel: shadcn'in Carousel bileşeni (Embla) sayfa modunda kullanılabilir.
- Okuma durumu: Son okunan sayfa, okundu işareti ve kütüphane. Başta `localStorage`, sonra veritabanı.
- Erişilebilirlik: Alt metin (bölüm ve sayfa numarası), odak yönetimi, `prefers-reduced-motion` desteği.

## Kaynaklar
- https://github.com/Kareadita/Kavita
- https://www.linuxlinks.com/komga-comics-manga-media-server
- https://www.linuxlinks.com/suwayomi-server-manga-reader-server/
- https://alternativeto.net/lists/37338/self-hosted-comic-manga-library
- https://api.mangadex.org/docs/2-limitations
- https://www.skills.sh/akillness/jeo-skills/webtoon-harness
- https://claudemarketplaces.com/skills/jimliu/baoyu-skills/baoyu-comic
