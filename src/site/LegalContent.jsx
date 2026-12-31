export default function LegalContent({ type }) {
  const sections =
    type === "privacy"
      ? [
          [
            "Hangi veriler tutulur?",
            "Hesabındaki ad, kullanıcı adı, e-posta, yüklediğin profil fotoğrafı; kariyer profili, başvurular, kaydedilen ilanlar ve destek görüşmeleri yerel SQLite veritabanında saklanır. Şifren rastgele salt ile scrypt kullanılarak özetlenir; düz metin tutulmaz. Profil fotoğrafını hesap ayarlarından kaldırabilirsin. Tema tercihin bu tarayıcıda saklanır.",
          ],
          [
            "Oturum ve destek görünürlüğü",
            "Oturum için HttpOnly çerez kullanılır. Giriş yaptığında, görünür sekmedeki sayfanın adı destek amacıyla yöneticilere gösterilir. Aktif hesap listesi son 90 saniyeyi kapsar, sunucu belleğinde geçici tutulur ve sunucu kapanınca silinir. Ziyaretçilerin kimliği takip edilmez.",
          ],
          [
            "Mesajlar ve erişim",
            "Destek mesajların hesabına bağlıdır. Kendi görüşmelerine ve yetkili yöneticiler tüm destek görüşmelerine erişebilir. E-posta veya harici sohbet servisine mesaj gönderilmez. Destek mesajlarına şifreni veya gereksiz kişisel bilgilerini yazma.",
          ],
          [
            "Yerel model ve yedekler",
            "AI eşleştirmesi indirilen modelle bilgisayarda yapılır. İlk model indirmesi internet gerektirir. SQL inceleme dosyası, hesap ve mesajlar dahil veritabanı kayıtlarının kopyasını içerir; erişimi bilgisayar sahibi yönetir.",
          ],
          [
            "Veri talepleri",
            "Hesabın veya verilerin hakkında bir talebin varsa destek kutusundan ya da İletişim sayfasından yöneticiye yazabilirsin. Bu sayfa eğitim projesinin mevcut işleyişini açıklar; bir hukuki uygunluk sertifikası değildir.",
          ],
        ]
      : [
          [
            "Projenin kapsamı",
            "Kariyerly; aday profili, iş/staj ilanı ve işveren değerlendirmesini bir araya getiren yerel bir kariyer platformudur. Başlangıç ilanları örnek veridir. Firma adları iş ortaklığı veya referans beyanı değildir.",
          ],
          [
            "Hesap ve içerik",
            "Hesap bilgilerini gizli tut. İlan, başvuru ve destek mesajlarında başkalarına ait özel bilgileri, yanıltıcı veya hak ihlal eden içerikleri paylaşma. İşveren kendi ilanlarını ve aday başvurularını, yönetici platformdaki ilanları ve destek görüşmelerini yönetir.",
          ],
          [
            "Başvurular ve eşleştirme",
            "Başvurduğunda profilinin o andaki kopyası ve notun ilanı yöneten işverene gösterilir. Değerlendirmeyi işveren yapar. Örnek ilanlar platform yönetimine bağlıdır; gerçek şirketlere harici e-posta gönderilmez. AI eşleştirme puanı metin benzerliğini gösterir; iş bulma veya kabul garantisi değildir.",
          ],
          [
            "Hesap türleri",
            "İş arayan hesapları ilanlara başvurabilir. İşveren hesapları şirket profili oluşturup ilan yayınlayabilir ve yalnızca kendi ilanlarına gelen adayları değerlendirebilir. Başvuru sonucunu aday kendisi değiştiremez.",
          ],
          [
            "Destek ve değişiklikler",
            "Yöneticinin gönderdiği yanıtlar destek kutusuna yansır. Sürekli çevrimiçi operatör veya belirli bir yanıt süresi taahhüt edilmez. Geri bildirimlerini İletişim sayfasından iletebilirsin.",
          ],
        ];
  return (
    <div className="cs-legal">
      {sections.map(([title, text]) => (
        <section key={title}>
          <h2>{title}</h2>
          <p>{text}</p>
        </section>
      ))}
    </div>
  );
}
