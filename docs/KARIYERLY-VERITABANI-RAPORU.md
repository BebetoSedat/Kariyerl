# Kariyerly — Veritabanı ve mimari raporu

## Amaç ve teknoloji

Kariyerly, adayların iş bulmasını ve işverenlerin başvuruları değerlendirmesini sağlayan kariyer platformudur. E-ticaret değildir. Ürün/eğitim satışı, sepet, ödeme ve sipariş aktif uygulamadan kaldırılmıştır.

Arayüz HTML/JSX, JavaScript ve CSS ile React üzerinde geliştirilmiştir. Vite geliştirme/derleme işlemlerini, Node.js ve Express sunucu işlemlerini, SQLite kalıcı veriyi yönetir. İstekler Zod ile doğrulanır. AdminKit altyapısı Kariyerly temasına uyarlanmıştır. AI eşleştirme Hugging Face Transformers ile yerel metin modelini kullanır.

## Yeni hesap nereye, nasıl kaydedilir?

Gerçek veri kaynağı **`data/kariyerly.sqlite`** dosyasıdır. Kayıt formu sunucuya gönderilir. Sunucu alanları ve e-posta/kullanıcı adı tekilliğini doğrular; şifreyi rastgele salt ile `scrypt` kullanarak özetler. Kullanıcı ve profil aynı işlem içinde yazılır; işveren hesabında şirket profili de eklenir. Sonrasında oturum açılır.

Kayıtlar yalnızca tarayıcıda veya geçici bir dizide tutulmaz. Site/sunucu kapansa da dosyada kalır. Çıkış yapmak hesabı silmez; aynı kullanıcı adı/e-posta ve şifreyle yeniden girilebilir.

| Dosya                                      | Görevi                                                  |
| ------------------------------------------ | ------------------------------------------------------- |
| `data/kariyerly.sqlite`                    | Canlı site veritabanı                                   |
| `veritabani/kariyerly.sql`                 | Otomatik yenilenen, metin olarak okunabilen SQL çıktısı |
| `veritabani/kariyerly.sqlite`              | `npm.cmd run db:export` ile yenilenen inceleme kopyası  |
| `data/backups/before-career-only-*.sqlite` | Eski satış modülü kaldırılmadan önceki tam yedek        |

Üyelik, profil/şifre/fotoğraf, ilan/kaydetme/başvuru/değerlendirme ve kalıcı destek değişiklikleri SQL çıktısını otomatik yeniler. Dışa aktarmalar sıraya alınır ve geçici çıktı atomik değiştirilir. Çıktıya yazılamazsa canlı veritabanındaki başarılı işlem korunur, uyarı döner. Oturum açma ve çevrimiçi kullanıcı yoklaması gibi geçici olaylar her seferinde çıktı üretmez. İnceleme dosyalarında canlı oturum satırları boşaltılır.

`.sql` dosyası Not Defteri veya VS Code ile okunabilir; düzenlenmesi canlı siteyi değiştirmez. `.sqlite` ikili dosyadır; tabloları incelemek için DB Browser for SQLite veya SQLiteStudio gibi SQLite destekleyen bir araç kullanılır. Mümkünse inceleme kopyası açılır.

## Hesap türleri ve yetkiler

`users.accountType`: `candidate` iş arayan, `employer` işveren. `users.role`: `user` normal yetki, `admin` yönetici yetkisi. İki alan farklı amaçlara sahiptir. Yönetici yetkisi kayıt formunda seçilemez. Önceki hesaplar iş arayan olarak tamamlanmış, kimlikleri/şifreleri/yönetici yetkileri korunmuştur.

- Aday kendi profilini, kaydettiği ilanları ve başvurularını görür. Başvurabilir/geri çekebilir; değerlendirme durumunu değiştiremez.
- İşveren kendi ilanlarını ve bunlara gelen başvuruları görür; şirket profilini ve başvuru değerlendirmelerini yönetir.
- Yönetici tüm ilanları, başvuruları, kullanıcı listesini ve destek görüşmelerini yönetir. Kullanıcı listesinde şifre özetleri gösterilmez.

Bu denetimler API üzerinde yapılır; yalnızca düğmeleri gizlemekle yetinilmez. Başka işverenin ilan kimliğini yazarak adaylarına erişilemez.

## Ana tablolar

| Tablo                  | İçerik ve ilişki                                                               |
| ---------------------- | ------------------------------------------------------------------------------ |
| `users`                | Kimlik, ad, e-posta, kullanıcı adı, şifre özeti/salt, rol, hesap türü          |
| `account_profiles`     | Kullanıcının profili/yetenekleri; `userId → users.id`                          |
| `employer_profiles`    | Şirket adı, açıklaması, konumu ve web adresi; `userId → users.id`              |
| `jobs`                 | İlan ayrıntıları ve sahibi; `ownerId → users.id`                               |
| `account_saved`        | Kullanıcı–ilan kaydetme ilişkisi; çift tekil                                   |
| `account_applications` | Kullanıcı–ilan başvurusu; durum, not, profil kopyası, işveren mesajı, tarihler |
| `application_events`   | Başvuru durum/mesaj geçmişi; başvuru çiftine ve işlemi yapan kullanıcıya bağlı |
| `account_avatars`      | Fotoğraf BLOB verisi, MIME türü ve sürüm                                       |
| `sessions`             | Oturum anahtarının özeti, kullanıcı kimliği ve geçerlilik zamanı               |
| `contact_messages`     | Kullanıcı destek/iletişim talepleri                                            |
| `support_replies`      | Yönetici/kullanıcı destek yanıtları                                            |

Eski `profile`, `saved`, `applications` tabloları ilk tek kullanıcılı sürümün verilerini korur. Güncel hesap işlemleri `account_` tablolarına yazılır. İlan/profil ayrıntılarının bir bölümü JSON metnidir; kimlik ve ilişkiler SQL sütunları/yabancı anahtarlarıdır. Model tamamen normalleştirilmiş değildir; yetenekler gibi alanlar ileride ayrı ilişki tablolarına taşınabilir.

## Başvuru işleyişi

1. İşveren kaydıyla kullanıcı, hesap profili ve şirket profili oluşur.
2. İşveren ilan yayınlar; `jobs.ownerId` onun kullanıcı kimliğidir.
3. Aday profilini tamamlayıp ilana notuyla başvurur. Aynı ilana ikinci başvuru engellenir.
4. `account_applications` ile ilk `application_events` satırı tek işlemde kaydedilir. Profilin o andaki kopyası `snapshot` alanında saklanır; sonradan profil değişse de başvuru bilgisi korunur. Eski sürüm başvurularında kopya yoksa mevcut profil gösterilir.
5. İşveren adayın profilini/notunu inceler; **Başvuruldu, İnceleniyor, Mülakat, Teklif, Olumsuz** durumlarından birini seçer ve mesaj bırakır. Zorunlu bir sıralama yoktur.
6. Güncel durum/mesaj başvuruya, değişiklik geçmişe yazılır. Aynı durum/mesaj tekrarlandığında geçmiş çoğaltılmaz. Aday “Başvurularım” ekranında sonucu görür.
7. İlan kapatılırsa yeni başvuru alınmaz; önceki adayın takip kaydı korunur. İlan silinirse bağlı kayıtlar da silinir; panelde onay istenir.

Hazır örnek şirket ilanları dış şirket sistemlerine bağlı değildir. Sahipsiz örnek ilanların başvurularını yönetici görebilir. Yeni işveren ilanlarının başvuruları ilgili işverenin bu sitedeki paneline gerçekten düşer. Harici e-posta gönderimi yoktur.

## Sunum için SQL

Türkçe sütunlu salt okunur inceleme görünümleri:

```sql
SELECT * FROM v_uyeler;
SELECT * FROM v_isveren_profilleri;
SELECT * FROM v_ilanlar;
SELECT * FROM v_hesap_basvurulari;
SELECT * FROM v_basvuru_gecmisi;
```

İşveren–ilan–aday ilişkisi:

```sql
SELECT u.name AS isveren, j.id AS ilan_id,
       json_extract(j.data, '$.title') AS ilan,
       aday.name AS aday, a.status AS durum, a.employerMessage AS yanit
FROM jobs j
JOIN users u ON u.id = j.ownerId
LEFT JOIN account_applications a ON a.jobId = j.id
LEFT JOIN users aday ON aday.id = a.userId;
```

Bütünlük kontrolü:

```sql
PRAGMA integrity_check;
PRAGMA foreign_key_check;
```

## Güvenlik ve kapsam

Şifreler açık metin tutulmaz; oturum HttpOnly/SameSite çereziyle taşınır. Parametreli SQL, sunucuda girdi doğrulama ve sahiplik denetimleri kullanılır. İnceleme çıktıları canlı oturumları içermez; ancak kişisel veriler ve şifre özetleri içerdiğinden herkese açık paylaşılmaz.

Bu, yerelde çalışan bir kariyer projesidir. E-posta doğrulama, şifre sıfırlama, şirket kimliği doğrulama ve dış ilan sağlayıcısı entegrasyonu yoktur. İnternette HTTPS ve uygun sunucu yapılandırması gerekir. AI benzerlik önerisi üretir; işe alım kararı vermez. Destek hızlı yanıtları hazır metinlerdir.

Satış kodları ve verileri yalnızca tarihsel arşiv/yedektedir; aktif API, arayüz ve veritabanı bunları kullanmaz. Güncel kullanım: [Kariyer portalı kılavuzu](KARIYER-PORTALI.md).

## Son doğrulama

20 otomatik test başarılı; ağır gerçek AI model testi ayrı çalıştırıldığı için varsayılan seride atlandı. Üretim derlemesi başarılı. Chrome üzerinde iki ayrı hesapla kayıt, aday profili, işveren ilanı, başvuru, değerlendirme/mesaj, kapat/aç, şirket profili, yönetici kullanıcı listesi, destek yanıtı, çıkış/yeniden giriş ve 320–1440 piksel görünümler kontrol edildi. Yönetim tablosundaki koyu tema isim kontrastı 13,11:1 ölçüldü.

Taşımada mevcut 4 hesap, 13 ilan ve 3 başvuru korundu; hesap kimlikleri/şifre özetleri/roller ve ilanlar önceki tam yedekle karşılaştırıldı. SQLite bütünlük kontrolü `ok`, yabancı anahtar hatası 0, aktif satış tablosu 0. Bu sayılar taşıma anına aittir; yeni işlemlerle değişir.

## GitHub teslimi için sıfırlama

Teslim öncesinde veritabanı yeniden sıfırlandı. Sadece `admin` yöneticisi ve boş profili korundu; diğer hesaplar, ilanlar, başvurular, destek verileri ve oturumlar temizlendi. Yukarıdaki taşıma sayıları tarihsel kontroldür. Canlı SQLite, veri içeren SQL çıktıları, ekran görüntüleri, arşiv ve yedekler Git deposuna dahil edilmez. Yeni klonda `npm run db:init` ile kendi şifreni kullanarak tek yönetici hesabı oluşturulur. Şema `veritabani/schema.sql` dosyasında verisiz paylaşılır.
