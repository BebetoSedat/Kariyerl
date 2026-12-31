# Kariyerly — Kullanım ve sunum

Ana sayfa, Hakkımızda, SSS, İşverenler, Kariyer Rehberi, İletişim ve resmi bilgi sayfaları herkese açıktır. İlanlar, profil, kişisel panel ve yönetim alanları giriş gerektirir. Ürün veya eğitim satış sayfası yoktur.

## İki hesapla sunum

1. **Hesap oluştur → İşverenim** seç; şirket adını ve hesap bilgilerini gir.
2. **İlanlarım → İlan oluştur** ile bir ilan yayınla.
3. Ayrı tarayıcı profili veya gizli pencerede **İş arıyorum** türünde hesap oluştur; profilini/yeteneklerini tamamla. Aynı tarayıcı profilindeki sekmeler aynı oturumu paylaşır.
4. Yeni ilanı bul; **İncele → Başvur → Başvuruyu gönder** ile notunu ilet.
5. İşveren panelinde **Gelen başvurular → Adayı incele** alanını aç. Başvuru profili/notunu göster, durumu **Mülakat** yap ve mesaj yaz.
6. Adayın **Başvurularım** sayfasında durum, işveren mesajı ve geçmişi göster. Otomatik yenileme beklenebilir veya sayfa yenilenebilir.
7. İşverenin ilan başvurularını kapatıp açabildiğini ve şirket profilini düzenleyebildiğini göster.
8. Yönetici hesabıyla tüm ilanlar, başvurular, kullanıcılar ve destek mesajlarını göster.
9. Veritabanında `users`, `employer_profiles`, `jobs`, `account_applications`, `application_events` tablolarını aç; kullanıcı–ilan–başvuru ilişkisini anlat.
10. Yeni kayıt sonrasında `veritabani/kariyerly.sql` dosyasını yeniden yükleyerek otomatik yenilendiğini göster.

Mevcut hesaplara aynı kullanıcı adı/e-posta ve şifreyle girilir. Eski aday hesabına işveren yetkisi otomatik verilmez; ayrı işveren hesabı oluşturulabilir. Çıkış hesap silmez.

## Sunumda kısa anlatım

“Kariyerly bir kariyer platformudur. Adaylar ilan bulur, kaydeder ve başvurur; işverenler kendi ilanlarına gelen adayları değerlendirir. Yönetici sistemi ve destek mesajlarını izler. React/JavaScript/CSS arayüzü, Node.js/Express sunucusu ve SQLite veritabanı kullanılmıştır. Başvurular kullanıcı ve ilan kimlikleriyle ilişkilidir; değerlendirmeler ayrıca geçmiş tablosuna yazılır. SQL çıktısı inceleme için otomatik yenilenir.”

## Kontroller

`npm.cmd test` hesap, güvenlik, veri izolasyonu, kalıcılık, destek, fotoğraf, SQL çıktı ve kariyer API testlerini çalıştırır. `npm.cmd run build` üretim derlemesidir. Ardından `npm.cmd run test:career-browser` iki ayrı oturumla yeni işveren–aday akışını, yönetim panelini ve mobil görünümü geçici veritabanında kontrol eder.

Örnek şirketler dış sistemlere bağlı değildir. Yeni işveren ilanlarının başvuruları uygulama içindeki ilgili işverene düşer; dışarıya e-posta gönderilmez. E-posta/şirket doğrulaması ve şifre sıfırlama bulunmaz. Ayrıntılar: [Veritabanı raporu](KARIYERLY-VERITABANI-RAPORU.md).
