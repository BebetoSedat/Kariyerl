# Kariyerly

İş arayanlarla işverenleri buluşturan yerel kariyer platformu. Aktif uygulamada ürün/eğitim satışı, sepet, ödeme ve sipariş yoktur.

## Başlatma

Node.js 22.13 veya üzeri gerekir. PowerShell:

```powershell
cd Kariyerl
npm.cmd install
```

Site http://127.0.0.1:5173, API http://127.0.0.1:3001 adresindedir. Terminalde Ctrl+C ile durdurulur. `BASLAT.cmd` de kullanılabilir.

## İlk yönetici hesabını oluşturma

Yeni klonda kişisel veritabanı ve hazır şifre bulunmaz. Sunucuyu ilk kez başlatmadan önce bağımlılıkları kurup aşağıdaki komutla yönetici oluştur. Şifreyi ekranda göstermeden sorar ve işlemden sonra ortamdan kaldırır:

```powershell
$adminSecret = Read-Host "Yönetici şifresi (en az 10 karakter)" -AsSecureString
$env:KARIYERLY_ADMIN_PASSWORD = [System.Net.NetworkCredential]::new("", $adminSecret).Password
try { npm.cmd run db:init } finally { Remove-Item Env:KARIYERLY_ADMIN_PASSWORD }
npm.cmd run dev
```

Kullanıcı adı `admin`; varsayılan e-posta `admin@example.test`. İstenirse kurulumdan önce `KARIYERLY_ADMIN_EMAIL` ortam değişkeni verilebilir. Var olan hesapların üzerine yazılmaz. Şifre, canlı veritabanı ve SQL veri çıktıları Git'e dahil edilmez. Üretim başlangıcında örnek ilan eklenmez.

## Hesaplar

- **İş arayan:** Kayıtta “İş arıyorum” seçilir. Profil/yetenek düzenleme, ilan arama/filtreleme, kaydetme, AI eşleştirme, başvurma ve işveren yanıtını takip etme.
- **İşveren:** Kayıtta “İşverenim” seçilir, şirket adı girilir. Ayrı panelinde kendi ilanlarını yönetme, başvuru alımını açma/kapatma, adayın başvuru profilini/notunu görme, değerlendirme durumu ve mesajı iletme.
- **Yönetici:** Tüm ilanlar, başvurular, kullanıcı listesi ve destek mesajları. Kayıt formundan yönetici yetkisi alınamaz.

Teslim öncesi yerel veritabanı sıfırlanmış ve yalnızca mevcut admin hesabı korunmuştur. Yeni aday ve işverenler kayıt ekranından oluşturulabilir. Çıkış yapmak hesabı silmez. Kullanıcı adı veya e-postayla tekrar giriş yapılabilir.

## Veriler

- `data/kariyerly.sqlite`: Canlı veritabanı.
- `veritabani/kariyerly.sql`: Üyelik ve kalıcı kariyer/kullanıcı/destek değişikliklerinde otomatik yenilenen metin çıktısı.
- `veritabani/kariyerly.sqlite`: `npm.cmd run db:export` ile yenilenen inceleme kopyası; otomatik güncellenen dosya SQL çıktısıdır.
- [Veritabanı raporu](docs/KARIYERLY-VERITABANI-RAPORU.md)
- [Kullanım ve sunum akışı](docs/KARIYER-PORTALI.md)

SQL dosyasını metin editöründe okuyabilirsin; bu dosyayı düzenlemek çalışan siteyi değiştirmez. SQLite dosyası için SQLite destekleyen bir veritabanı görüntüleyicisi gerekir. İnceleme çıktılarında oturum kayıtları boşaltılır. Yine de kişisel bilgiler ve şifre özetleri bulunduğundan bu dosyalar herkese açık paylaşılmamalıdır.

## Teknik yapı ve kontrol

React, HTML/JSX, JavaScript, CSS, Vite; Node.js/Express; `node:sqlite` ile SQLite. AdminKit altyapısı Kariyerly temasına uyarlanmıştır. Yerel AI eşleştirmesi Hugging Face Transformers kullanır; destek hızlı yanıtları hazır metinlerdir.

```powershell
npm.cmd test
npm.cmd run build
npm.cmd run test:career-browser
```

Tarayıcı testi derlenmiş siteyle, geçici veritabanında 3002 portunda Chrome kullanır. Gerçek hesaplara test verisi yazmaz. AI modeli testi: `npm.cmd run test:ai`; indirme: `npm.cmd run ai:download`.

Yeni işveren ilanlarının başvuruları aynı site içindeki ilgili işveren paneline gerçekten düşer. Başlangıçtaki örnek şirketler dış sistemlere bağlı değildir. E-posta/şirket doğrulama, şifre sıfırlama ve dış ilan servisi entegrasyonu yoktur. İnternete yayınlamadan önce HTTPS ve sunucu yapılandırması ayrıca gerekir.

Eski satış kodu yerelde `archive/commerce` altında olup aktif uygulamaya ve Git deposuna dahil edilmez. Eski görünümü hedefleyen tarayıcı testleri `archive/legacy-browser`, eski açıklamalar `archive/legacy-docs` altında tarihsel kopyadır. Güncel kontrol `tests/browser-career.mjs` dosyasıdır; API testleri `tests/*.test.js` altında korunur. Satış tabloları kaldırılmadan önce `data/backups/before-career-only-*.sqlite` tam yedekleri alınmıştır.

## Veritabanını yeniden sıfırlama

Sunucuyu durdurduktan sonra `npm.cmd run db:reset -- --confirm` tüm ilan/başvuru/kullanıcı verilerini temizler ve yalnızca `admin` adlı mevcut yöneticiyi, şifresiyle birlikte korur. Önce yerel yedek alır. Yedekler repoya gönderilmez. İnceleme için veri içermeyen tablo/görünüm şeması `veritabani/schema.sql` içindedir.
