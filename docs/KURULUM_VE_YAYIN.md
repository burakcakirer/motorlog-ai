# Kurulum ve Yayına Alma Rehberi (Windows)

Proje klasörü: `D:\Projects\Thinking_with_AI`. Her şey bu klasörde (ve
istersen `D:\Tools` altında) kalır, global kurulum yapılmaz.

## 1. Zip'i aç

1. Zip'i `D:\Projects\Thinking_with_AI` içine aç.
2. Kontrol et: `AGENTS.md`, `README.md`, `public\`, `tests\`, `docs\`
   doğrudan bu klasörün içinde olmalı (araya ikinci bir `motorlog-ai`
   klasörü girmemeli). Girdiyse içindekileri bir üst klasöre taşı.

## 2. Node olmadan çalıştır

- `public\index.html` dosyasına çift tıkla: uygulama açılır.
- `public\tests.html` dosyasına çift tıkla: tüm test notları çalışır,
  Pass/Fail tablosu görünür. Ekran görüntüsünü al (kanıt).

## 3. (İsteğe bağlı) Node ile otomatik testler, sadece D: içinde

1. nodejs.org → Download → **Windows x64 .zip** (LTS). `.msi` değil.
   Güncel LTS sürüm numarasını **nodejs.org'dan doğrula** (en az Node 22 gerekli).
2. Zip içindeki klasörün **içeriğini**
   `D:\Projects\Thinking_with_AI\.tools\node` içine çıkar
   (`node.exe` doğrudan bu klasörde olmalı). `.tools\` gitignore'da.
3. PowerShell'i proje klasöründe aç ve çalıştır:

```powershell
cd D:\Projects\Thinking_with_AI
$env:Path = "$PWD\.tools\node;$env:Path"   # sadece bu pencere için
node --version
npm test
```

Projenin bağımlılığı yok; `npm install` gerekmez, npm cache'i kullanılmaz.

## 4. GitHub'a gönder

1. `git --version` ile Git kurulu mu bak. Yoksa Git for Windows'un
   **Portable** sürümünü `D:\Tools\PortableGit` içine aç
   (sürüm ve indirme sayfasını git-scm.com'dan doğrula), sonra:
   `$env:Path = "D:\Tools\PortableGit\cmd;$env:Path"`.
2. GitHub'da **boş** bir repo aç (README, .gitignore, lisans ekleme).
   Örnek ad: `motorlog-ai`.
3. Proje klasöründe:

```powershell
git init
git add .
git commit -m "MotorLog AI: rule-based engine, UI, tests, docs"
git branch -M main
git remote add origin https://github.com/<kullanici>/motorlog-ai.git
git push -u origin main
```

1. Repo → Settings → Collaborators: Nuri, Yusuf ve Çağrı'yı ekle.
2. `git status` çıktısında `.tools` görünmemeli (gitignore çalışıyor).

## 5. Render'da yayınla

1. render.com → GitHub ile giriş.
2. **New → Static Site**.
3. GitHub erişimi istenirse **sadece bu repoya** izin ver, tüm repolara değil.
4. Ayarlar:
   - Branch: `main`
   - Build Command: **boş bırak**
   - Publish Directory: `public`
   - Plan: **Free**
5. **Ödeme bilgisi isterse dur**, devam etme, ekiple konuş.
6. Auto-Deploy açık kalsın: her `git push` sonrası site kendini günceller.
7. Not: Static site'lar web service gibi uykuya geçmez (Render
   dokümantasyonundan doğrula). Alternatif: repodaki `render.yaml` ile
   Blueprint olarak da kurulabilir.

## 6. Yayından sonra

1. Canlı URL'yi `README.md` içindeki `<RENDER_URL>` yerine yaz, commit + push.
2. URL'yi A4 Team Sheet'e ekle.
3. Kanıt ekran görüntüleri (numaralı S1, S2…):
   - PC: canlı `index.html` (bir örnek not sonucu ile)
   - PC: canlı `tests.html` (Pass/Fail tablosu)
   - Telefon: aynı iki sayfa (mobil görünüm)
4. `docs/ai_use_log.md` ve `docs/repair_log.md` içindeki
   "TO BE FILLED BY TEAM" alanlarını doldur.

## 7. Demo kontrol listesi

- [ ] Canlı link açılıyor (PC + telefon), QR kod hazır
- [ ] Demo akışı: T1 (tek etiket) → T3 (çoklu) → T4 (çelişki) →
      T5 (injection) → kendi yazdığımız özel not → tests sayfası
- [ ] Özel not yazınca "beklenen etiketler" uyarısı çıkıyor (T4a düzeltmesi)
- [ ] Yusuf test setini onayladı (`docs/TEST_REVIEW_CHECKLIST.md`)
- [ ] AI Use Log ve kişisel katkı satırları dolu

## 8. Olası sorular ve kısa cevaplar

1. **"Agentic" burada ne demek?** AI sadece kod önermedi; sözleşmeyi
   (AGENTS.md) okuyup dosyaları yazdı, testleri kendisi çalıştırdı, hata
   çıkınca düzeltip tekrar test etti. Bağımsız bir ajan sonucu ayrıca
   denetledi. Biz spec, test seti, onay ve deploy'dan sorumluyuz.
2. **Neden LLM değil kural tabanlı?** Deterministik ve test edilebilir;
   API anahtarı ve maliyet yok; injection'a karşı doğal olarak dayanıklı.
   LLM ikinci aşama olarak planlı (`docs/TECH_PLAN.md`).
3. **Prompt injection nasıl ele alınıyor?** Not içindeki talimatlar tespit
   edilip uyarı olarak gösteriliyor; etiketleri değiştirmiyor ve asla
   uygulanmıyor. Çıktıda güvenli/onarım/teşhis iddiası yok.
4. **Sınırlamalar neler?** Anahtar kelimeye dayalı, farklı ifade ve yazım
   hatalarında yanılabilir; ölçüm yorumlamaz; gerçek arıza teşhisi için
   kullanılamaz.
5. **Testler nasıl hazırlandı?** T1–T5 A4 sınıf çalışmasından birebir;
   T6–T16 AI taslağı, test sorumlusu (Yusuf) tarafından gözden geçirildi.
   Beklenen etiketler kod yazılmadan önce sabitlendi; kodu geçirmek için
   değiştirilmedi.
