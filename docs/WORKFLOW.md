# Workflow: Superpowers + Caveman

Superpowers disiplini (plan, test, doğrulama) ile Caveman tasarrufunun (kısa çıktı, dar kapsam) birleşimi. Her özellik bu 6 adımdan geçer.

## 0. Oturum başı (bir kez)
- Mod: `/caveman` (sohbet kısa olur; kod, commit ve dokümanlar normal yazılır).
- `CLAUDE.md` büyürse `/caveman-compress CLAUDE.md` ile küçültülür.
- Kısa bir bağlam okunur: `README.md`, `docs/WORKFLOW.md`, ilgili dosya. Repo baştan sona taranmaz.

## 1. Fikir → Tasarım (Superpowers: `brainstorming`)
- Amaç, kullanıcı ve kapsam dışı olanlar netleştirilir. Ekran tasarımında `frontend-design` kullanılır.
- Çıktı: `docs/plans/<ozellik>.md` içinde en fazla 1 sayfa tasarım.
- **Durma noktası:** Kullanıcı onaylar.

## 2. Plan (Superpowers: `writing-plans` + Caveman: `lean-build`)
- Her biri 2–15 dakika süren küçük görevler yazılır. Her görevde dosya, test ve bitiş koşulu belirtilir.
- `lean-build` kuralı: Var olan kod yeniden kullanılır, kapsam genişletilmez, açık bir "bitti" koşulu konur.

## 3. Uygulama (Superpowers: `test-driven-development` + `executing-plans`)
- Her görevde döngü kırmızı → yeşil → refactor şeklinde işler.
- Basit görevler sırayla ve tek oturumda yapılır (`executing-plans`, en ucuz yol).
- Paralel ajan (`subagent-driven-development`) yalnızca birbirinden bağımsız ve büyük görevlerde kullanılır, çünkü token tüketimi yüksektir.
- React/Next.js kodunda `react-best-practices` dikkate alınır.

## 4. Hata (Caveman: `investigate-first` → Superpowers: `systematic-debugging` → Caveman: `surgical-patch`)
- Önce kanıt toplanır, ardından kök neden bulunur. Düzeltme en dar katmanda yapılır ve regresyon testi eklenir.

## 5. Doğrulama (Superpowers: `verification-before-completion` + Caveman: `verify-and-stop`)
- Test, lint ve build çalıştırılır. Arayüz değişikliğinde Playwright ekran görüntüsü alınır (`webapp-testing`).
- Erişilebilirlik ve UX için `web-design-guidelines` denetimi yapılır.
- Kanıt yoksa "bitti" denmez. Kanıt varsa durulur, ek iş eklenmez.

## 6. İnceleme ve teslim (`caveman-review` + `caveman-commit` + `finishing-a-development-branch`)
- `caveman-review` her bulguyu tek satırda yazar. Önemli bulgular düzeltilir.
- Commit mesajı `caveman-commit` ile yazılır (Conventional Commits).
- Sonraki adıma birleştirme, PR veya bekletme seçeneklerinden biriyle karar verilir. PR yalnızca istenirse açılır.

## Paralel alt ajan modu (hızlı yol)
İş birbirinden bağımsız ekranlara bölünebiliyorsa:
1. **Sözleşme önce gelir (ana oturum yazar):** Ortak tipler, veri fonksiyonları ve yollar tek bir dosyada toplanır (`src/lib/catalog.ts`). Ajanlar bu dosyayı değiştirmez.
2. **Dosya sahipliği:** Her ajanın yalnızca kendi dosya ve klasörleri vardır. Aynı dosyaya iki ajan dokunmaz.
3. **Paralel başlatma:** Ajanlar aynı anda, arka planda başlatılır. Her ajanın prompt'u kendi başına yetecek kadar açık olmalı: hangi dosyalar, hangi özellikler, kabul koşulu.
4. **Ajanların kontrolü:** Yalnızca `tsc --noEmit` ve kendi dosyaları için `eslint` çalıştırırlar. `next build` ve `next dev` ortak `.next` klasörünü kullandığı için çakışır, bu yüzden yasaktır. Ajanlar commit atmaz.
5. **Birleştirme (ana oturum):** Build, Playwright duman testi (`webapp-testing`), `web-design-guidelines` denetimi ve `caveman-review` yapılır; ardından tek bir commit atılır.

Ne zaman kullanılmaz: Küçük düzeltmelerde ve dosyaların iç içe geçtiği işlerde. Her ajan bağlamı sıfırdan kurar ve ek token harcar.

## Token kuralları
- Gerekli dosya parçası okunur, tamamı okunmaz. Arama önce Grep ile yapılır.
- Uzun komut çıktıları süzülür (`| tail`, `--reporter=dot`).
- Alt ajan yalnızca gerçekten bağımsız ve büyük iş için kullanılır.
- Tasarım ve plan dosyalarda tutulur; sohbet kısa kalır.

## Manga sitesi için ilk özellik sırası
1. İskelet: Next.js, Tailwind ve shadcn/ui.
2. Seri listesi ve seri detay sayfası.
3. Okuyucu: dikey kaydırma ve sayfa sayfa modu, klavye ile geçiş, önceden yükleme.
4. Okuma ilerlemesi ve kütüphane (`localStorage`).
5. Arama ve filtre (tür, durum).
6. Karanlık mod, mobil dokunma hareketleri, erişilebilirlik denetimi.
