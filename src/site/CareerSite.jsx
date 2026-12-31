import { useState } from "react";
import {
  ArrowUpRight,
  ArrowRight,
  Search,
  Sparkles,
  Menu,
  X,
  BriefcaseBusiness,
  GraduationCap,
  Compass,
  Check,
  Mail,
} from "lucide-react";
import "./site.css";
import CommunityShowcase from "./CommunityShowcase.jsx";
import LegalContent from "./LegalContent.jsx";
import Brand from "./Brand.jsx";
import AccountMenu from "./AccountMenu.jsx";
import ThemeToggle from "./ThemeToggle.jsx";
const routes = {
  home: "ana-sayfa",
  jobs: "is-ilanlari",
  internships: "stajlar",
  guide: "rehber",
  employers: "isverenler",
  about: "hakkimizda",
  contact: "iletisim",
  faq: "sss",
  privacy: "gizlilik",
  terms: "kullanim-kosullari",
  career: "panel",
  login: "giris",
  register: "kayit",
  admin: "yonetim",
  "post-job": "ilan-ver",
  "guide/cv-hazirlama": "rehber/cv-hazirlama",
  "guide/mulakat-hazirligi": "rehber/mulakat-hazirligi",
  "guide/staj-rehberi": "rehber/staj-rehberi",
};
const nav = [
  ["home", "Ana sayfa"],
  ["jobs", "İş ilanları"],
  ["guide", "Kariyer rehberi"],
  ["employers", "İşverenler"],
  ["about", "Hakkımızda"],
  ["faq", "S.S.S"],
];
function Link({ to, onNavigate, children, className = "", args, ...props }) {
  return (
    <a
      {...props}
      className={className}
      href={"#" + (routes[to] || to)}
      onClick={(e) => {
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
          return;
        e.preventDefault();
        onNavigate(to, args);
      }}
    >
      {children}
    </a>
  );
}
export function CareerRibbon({ user, active = "home", onNavigate, onLogout }) {
  const [open, setOpen] = useState(false);
  const go = (key, args) => {
    setOpen(false);
    onNavigate(key, args);
  };
  return (
    <header className="career-ribbon">
      <div className="cs-header-inner">
        <Link
          to="home"
          onNavigate={go}
          className="cs-brand"
          aria-label="Kariyerly ana sayfa"
        >
          <Brand />
        </Link>
        <button
          className="cs-menu"
          aria-label={open ? "Menüyü kapat" : "Menüyü aç"}
          aria-expanded={open}
          aria-controls="career-navigation"
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
        <div
          id="career-navigation"
          className={"cs-navigation " + (open ? "is-open" : "")}
        >
          <nav aria-label="Ana gezinme">
            {nav.map(([key, label]) => (
              <Link
                key={key}
                to={key}
                onNavigate={go}
                aria-current={
                  active === key ||
                  (key === "guide" && active.startsWith("guide/"))
                    ? "page"
                    : undefined
                }
              >
                {label}
              </Link>
            ))}
          </nav>
          {!user && (
            <div className="cs-account">
              <>
                <Link to="login" onNavigate={go}>
                  Giriş yap
                </Link>
                <Link
                  to="register"
                  onNavigate={go}
                  className="cs-button cs-small"
                >
                  Ücretsiz katıl <ArrowUpRight size={15} />
                </Link>
              </>
            </div>
          )}
        </div>
        <ThemeToggle />
        {user && (
          <AccountMenu user={user} onNavigate={go} onLogout={onLogout} />
        )}
      </div>
    </header>
  );
}
const articles = [
  {
    slug: "cv-hazirlama",
    tag: "BAŞVURU REHBERİ",
    title: "Seni anlatan bir CV hazırla.",
    description:
      "Deneyimini görünür kılan, sade ve güçlü bir özgeçmiş için başlangıç noktası.",
    time: "4 dakika",
    sections: [
      [
        "Önce hedefini belirle",
        "CV’nin görevi bütün hayatını anlatmak değil, başvurduğun rol için ilgili deneyimini anlaşılır kılmaktır. İlanı oku; beklenen becerileri, sorumlulukları ve kullanılan araçları işaretle. Sonra kendi deneyimin içinden bu ihtiyaçlarla gerçekten örtüşen örnekleri seç. Aynı CV’yi her yere göndermek yerine özetini ve deneyim sırasını role göre gözden geçir.",
      ],
      [
        "Deneyimini somutlaştır",
        "Her deneyimin altında ne yaptığını, nasıl yaptığını ve ortaya ne çıktığını anlat. “Sosyal medyayla ilgilendim” yerine hazırladığın içerik takvimini, kullandığın araçları ve yürüttüğün süreci açıklayabilirsin. Sonuçları ölçtüysen gerçek verileri ekle; ölçmediysen sayı üretme. Okul projeleri, gönüllü çalışmalar ve kişisel üretimler de becerilerini gösterebilir.",
      ],
      [
        "Okumayı kolaylaştır",
        "İletişim bilgilerini güncel tut. Açık bölüm başlıkları, tutarlı tarih biçimleri ve kısa paragraflar kullan. Başvuruyla ilgisi olmayan kişisel bilgileri eklemek zorunda değilsin. Portfolyo veya proje bağlantılarının çalıştığını kontrol et. Dosyayı göndermeden önce PDF görünümünü açıp metnin kesilmediğinden emin ol.",
      ],
      [
        "Son kontrolü yap",
        "Yazım hatalarını kontrol et ve bir arkadaşından CV’ni bir dakika incelemesini iste. Hedeflediğin rolü ve güçlü yönlerini anlayabiliyor mu? Dosyana adın ve başvurduğun rolle anlaşılır bir isim ver. Görüşmede açıklayamayacağın hiçbir beceriyi veya deneyimi yazma.",
      ],
    ],
  },
  {
    slug: "mulakat-hazirligi",
    tag: "GÖRÜŞMEYE HAZIRLIK",
    title: "Mülakata ezberle değil, hazırlıkla git.",
    description:
      "Deneyimlerini yapılandır, doğru soruları sor ve görüşmeye daha rahat başla.",
    time: "4 dakika",
    sections: [
      [
        "Rolü ve şirketi araştır",
        "İlandaki günlük sorumlulukları incele. Şirketin ürününü, hizmetini ve kime hitap ettiğini anlamaya çalış. Bilmediğin noktaları not al; görüşmede soru sormak için kullanabilirsin. Her şeyi bilmen gerekmez, ama bu rolün neden ilgini çektiğini kendi cümlelerinle anlatabilmelisin.",
      ],
      [
        "Örneklerini hazırla",
        "Bir sorunu çözdüğün, ekip içinde çalıştığın ve hata yapıp öğrendiğin üç deneyim seç. Her birini durum, sorumluluk, yaptığın eylem ve sonuç sırasıyla anlat. Takımın başarısından söz ederken kendi katkını açıkla. Henüz iş deneyimin yoksa ders, kulüp veya kişisel proje deneyimlerinden yararlan.",
      ],
      [
        "Görüşme iki yönlüdür",
        "Rolde ilk aylarda ne beklendiğini, ekibin nasıl geri bildirim verdiğini ve başarının nasıl değerlendirildiğini sorabilirsin. Çalışma düzeni ve süreç adımları gibi senin için önemli konuları da netleştir. Soru sormak, bu fırsatın ihtiyaçlarınla uyumunu anlamanı sağlar.",
      ],
      [
        "Küçük bir prova yap",
        "Kendini tanıttığın kısa bir anlatımı sesli dene. Çevrim içi görüşmede bağlantını, mikrofonunu ve ortamını önceden kontrol et. Anlamadığın bir soruyu tekrar sormaktan çekinme. Görüşmenin sonunda sonraki adımı öğren ve ardından kendi notlarını çıkar: Hangi örnekler iyi çalıştı, nerede daha net olabilirsin?",
      ],
    ],
  },
  {
    slug: "staj-rehberi",
    tag: "İLK ADIM",
    title: "İlk stajını bilinçli bir adımla seç.",
    description:
      "Başvurudan ilk güne, öğrenme hedeflerini merkeze alan bir staj planı.",
    time: "3 dakika",
    sections: [
      [
        "Ne öğrenmek istediğini yaz",
        "Staj aramaya başlamadan önce ilgini çeken alanları ve geliştirmek istediğin iki ya da üç beceriyi belirle. Bu liste, ilanları değerlendirirken işini kolaylaştırır. Sadece pozisyon adına bakma; günlük görevleri, danışmanlık desteğini ve ekipte nasıl yer alacağını anlamaya çalış.",
      ],
      [
        "Küçük bir portfolyo oluştur",
        "Ders projesi, örnek analiz, tasarım çalışması veya küçük bir uygulama; düşünme ve üretme biçimini gösterebilir. Projenin amacını, senin katkını ve öğrendiklerini kısa bir açıklamayla sun. Başkasının çalışmasını kendininmiş gibi göstermeden yararlandığın kaynakları belirt.",
      ],
      [
        "Başvurularını takip et",
        "Başvurduğun rolü, tarihini ve süreç durumunu bir tabloda tut. Başvuru metninde neden o alanı seçtiğini ve nasıl katkı verebileceğini kısaca anlat. Zorunlu staj gibi okul süreçlerin varsa tarih ve gerekli belgeleri ilgili okul birimiyle netleştir.",
      ],
      [
        "İlk günden öğrenme düzeni kur",
        "Yöneticinle beklentileri konuş; sorularını biriktirip uygun zamanda sor. Her hafta yaptığın işleri ve öğrendiklerini kaydet. Düzenli geri bildirim iste. Stajın sonunda izin verilen çalışmalarını portfolyona ekle ve sonraki adımında geliştirmek istediğin becerileri yeniden değerlendir.",
      ],
    ],
  },
];
function ArticleCards({ onNavigate }) {
  return (
    <div className="cs-article-grid">
      {articles.map((a, i) => (
        <Link
          key={a.slug}
          to={"guide/" + a.slug}
          onNavigate={onNavigate}
          className="cs-article-card"
        >
          <div className={"cs-editorial-art art-" + i}>
            <span>{["Aa", "↗", "✳"][i]}</span>
            <small>kariyer notları / 0{i + 1}</small>
          </div>
          <p className="cs-eyebrow">
            {a.tag} · {a.time}
          </p>
          <h3>{a.title}</h3>
          <p>{a.description}</p>
          <span className="cs-text-link">
            Okumaya başla <ArrowUpRight size={18} />
          </span>
        </Link>
      ))}
    </div>
  );
}
function Footer({ onNavigate }) {
  return (
    <footer className="cs-footer">
      <div>
        <Link to="home" onNavigate={onNavigate} className="cs-brand">
          <Brand />
        </Link>
        <p>
          Yeteneklerinle başla.
          <br />
          Kendi yolunu bul.
        </p>
      </div>
      <div>
        <h3>Keşfet</h3>
        {nav.slice(1, 5).map(([key, label]) => (
          <Link key={key} to={key} onNavigate={onNavigate}>
            {label}
          </Link>
        ))}
      </div>
      <div>
        <h3>Kariyerly</h3>
        {[
          ["about", "Hakkımızda"],
          ["employers", "İşverenler için"],
          ["contact", "İletişim"],
          ["faq", "Sık sorulan sorular"],
          ["privacy", "Gizlilik"],
          ["terms", "Kullanım koşulları"],
        ].map(([key, label]) => (
          <Link key={key} to={key} onNavigate={onNavigate}>
            {label}
          </Link>
        ))}
      </div>
      <div className="cs-footer-bottom">
        <span>© {new Date().getFullYear()} Kariyerly</span>
        <span>Öğrenmek ve üretmek için geliştirilen bir eğitim projesi.</span>
      </div>
    </footer>
  );
}
function Home({ user, onNavigate }) {
  const [query, setQuery] = useState(""),
    [location, setLocation] = useState("");
  return (
    <>
      <section className="cs-hero">
        <div className="cs-hero-copy">
          <p className="cs-eyebrow">
            <span className="cs-dot" /> SENİN YOLUN, SENİN GELECEĞİN
          </p>
          <h1 id="public-heading" tabIndex={-1}>
            Bir sonraki adımın,
            <br />
            <em>kendin gibi olsun.</em>
          </h1>
          <p className="cs-lead">
            Yeteneklerine uyan fırsatları keşfet. İlk stajından yeni kariyerine,
            kendi yolunu Kariyerly ile çiz.
          </p>
          <form
            className="cs-search"
            onSubmit={(e) => {
              e.preventDefault();
              onNavigate("jobs", { query, location });
            }}
          >
            <label>
              <Search size={20} />
              <span className="cs-sr-only">Pozisyon veya anahtar kelime</span>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Pozisyon veya anahtar kelime"
              />
            </label>
            <label>
              <span className="cs-sr-only">Şehir veya çalışma biçimi</span>
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Şehir veya uzaktan"
              />
            </label>
            <button className="cs-button" type="submit">
              İş ara <ArrowUpRight size={18} />
            </button>
          </form>
          <div className="cs-popular">
            Bir yerden başla:{" "}
            {["Tasarım", "Yazılım", "Pazarlama"].map((q) => (
              <Link
                key={q}
                to="jobs"
                onNavigate={onNavigate}
                args={{ query: q }}
              >
                {q} ↗
              </Link>
            ))}
          </div>
        </div>
        <div className="cs-hero-art" aria-hidden="true">
          <span className="cs-orbit orbit-one" />
          <span className="cs-orbit orbit-two" />
          <div className="cs-art-title">
            your next
            <br />
            <span>chapter.</span>
          </div>
          <div className="cs-floating cs-float-top">
            <Sparkles size={20} /> Potansiyelini keşfet
          </div>
          <div className="cs-art-flower">✳</div>
          <div className="cs-floating cs-float-bottom">
            <span className="cs-mini-icon">
              <Check size={22} />
            </span>
            <div>
              <strong>Doğru yerdesin.</strong>
              <small>Geleceğin için bir adım at.</small>
            </div>
          </div>
          <span className="cs-art-note">KENDİ HİKÂYENİ YAZ ↗</span>
        </div>
      </section>
      <CommunityShowcase />
      <section className="cs-section">
        <div className="cs-section-head">
          <div>
            <p className="cs-eyebrow">OLASILIKLARI KEŞFET</p>
            <h2>Hangi alanda iz bırakacaksın?</h2>
          </div>
          <Link to="jobs" onNavigate={onNavigate} className="cs-text-link">
            Tüm iş ilanları <ArrowUpRight size={18} />
          </Link>
        </div>
        <div className="cs-categories">
          {[
            "Tasarım",
            "Yazılım",
            "Veri",
            "Pazarlama",
            "Ürün yönetimi",
            "Müşteri deneyimi",
          ].map((name, i) => (
            <Link
              key={name}
              to="jobs"
              args={{ query: name }}
              onNavigate={onNavigate}
            >
              <span className="cs-category-symbol">
                {["◈", "⌘", "▥", "↗", "⊞", "☏"][i]}
              </span>
              <strong>{name}</strong>
              <ArrowUpRight size={18} />
            </Link>
          ))}
        </div>
      </section>
      <section className="cs-paths">
        <div className="cs-path">
          <BriefcaseBusiness />
          <p className="cs-eyebrow">YENİ BİR SAYFA</p>
          <h2>
            Deneyimini yeni
            <br />
            bir fırsata taşı.
          </h2>
          <p>
            İlgilendiğin rolleri ara, ilan detaylarını incele ve başvurularını
            tek yerden takip et.
          </p>
          <Link to="jobs" onNavigate={onNavigate} className="cs-button">
            İş ilanlarını keşfet <ArrowUpRight size={18} />
          </Link>
        </div>
        <div className="cs-path cs-path-lime">
          <GraduationCap />
          <p className="cs-eyebrow">İLK ADIMIN BURADA</p>
          <h2>
            Öğrenerek başla.
            <br />
            Yaparak geliş.
          </h2>
          <p>
            İlgi alanına uygun stajları keşfet. İlk iş deneyimine giden yolu
            kendi hedeflerinle şekillendir.
          </p>
          <Link to="internships" onNavigate={onNavigate} className="cs-button">
            Staj fırsatlarını gör <ArrowUpRight size={18} />
          </Link>
        </div>
      </section>
      <FaqPreview onNavigate={onNavigate} />
      <section className="cs-match">
        <div className="cs-match-art" aria-hidden="true">
          <span>sen</span>
          <div>
            <Compass size={56} />
          </div>
          <span>bir sonraki adımın ↗</span>
        </div>
        <div>
          <p className="cs-eyebrow">
            <Sparkles size={15} /> YETENEKLERİN YOL GÖSTERSİN
          </p>
          <h2>
            Sadece bir ilan değil,
            <br />
            sana uygun bir yön.
          </h2>
          <p>
            Profiline deneyimlerini ve becerilerini ekle. Yapay zekâ destekli
            eşleştirmeyi kullanarak ilanlarla uyumunu incele, güçlü yanlarını ve
            geliştirebileceğin alanları gör.
          </p>
          <p className="cs-fine">
            Öneriler yol gösterir; başvuru kararı her zaman sende.
          </p>
          <Link to="career" onNavigate={onNavigate} className="cs-text-link">
            {user ? "Profilimi geliştir" : "Profilini oluşturmaya başla"}{" "}
            <ArrowUpRight size={18} />
          </Link>
        </div>
      </section>

      <section className="cs-section">
        <div className="cs-section-head">
          <div>
            <p className="cs-eyebrow">KARİYER NOTLARI</p>
            <h2>Aklındaki sorulara bir başlangıç.</h2>
          </div>
          <Link to="guide" onNavigate={onNavigate} className="cs-text-link">
            Rehbere göz at <ArrowUpRight size={18} />
          </Link>
        </div>
        <ArticleCards onNavigate={onNavigate} />
      </section>
    </>
  );
}
const faqs = [
  [
    "Kariyerly nedir?",
    "İş ve staj fırsatlarını keşfetmeni, aday profilini oluşturmanı ve işverenlerle başvuru sürecini yürütmeni sağlayan bir kariyer platformudur.",
  ],
  [
    "Hangi hesap türünü seçmeliyim?",
    "İlanlara başvurmak için İş arıyorum, ilan yayınlamak ve adayları değerlendirmek için İşverenim seçeneğiyle kayıt ol. Hesap türün sunucuda saklanır ve erişimlerin buna göre belirlenir.",
  ],
  [
    "Yapay zekâ eşleştirmesi ne yapar?",
    "Profilindeki beceri ve deneyimlerin ilan metinleriyle benzerliğini değerlendirir. İşe alım garantisi veya kabul olasılığı vermez.",
  ],
  [
    "İşveren olarak nasıl ilan oluşturabilirim?",
    "İşverenim seçeneğiyle şirket adını girerek hesap aç. İşveren panelinden ilan yayınlayabilir, düzenleyebilir, başvurulara kapatabilir ve adayları değerlendirebilirsin.",
  ],
  [
    "Başvurum işverene ulaşıyor mu?",
    "Yayınlanan bir ilana yaptığın başvuru o ilanı yöneten işverenin gelen başvurularında görünür. Başvuru anındaki kariyer profilin ve notun işverenle paylaşılır. Örnek ilanlar ise platform yönetimine bağlıdır; gerçek şirketlere harici e-posta gönderimi yapılmaz.",
  ],
  [
    "Destek mesajı nasıl gönderebilirim?",
    "Sağ alttaki destek kutusundan hızlı yanıtları okuyabilir, hesabınla ekibe mesaj yazabilir ve yanıtları takip edebilirsin.",
  ],
  [
    "Başvuru durumunu kim günceller?",
    "İlanı yöneten işveren İnceleniyor, Mülakat, Teklif veya Olumsuz durumunu belirler. Sonuç ve işverenin mesajı Başvurularım alanında görünür. Aday kendi başvurusunu geri çekebilir.",
  ],
  [
    "Verilerim nerede saklanıyor?",
    "Hesap, profil, fotoğraf, başvuru ve destek kayıtların bu sunucudaki SQLite dosyasında saklanır. Şifreler düz metin tutulmaz.",
  ],
  [
    "Başka hesabıma tekrar giriş yapabilir miyim?",
    "Çıkış yapmak hesabını silmez. Kullanıcı adın veya kayıtlı e-postan ve mevcut şifrenle tekrar giriş yapabilirsin.",
  ],
];
function FaqPreview({ onNavigate }) {
  return (
    <section
      className="cs-section cs-faq-preview"
      aria-labelledby="faq-preview-heading"
    >
      <div className="cs-section-head">
        <div>
          <p className="cs-eyebrow">SIKÇA SORULAN SORULAR</p>
          <h2 id="faq-preview-heading">Başlamadan önce merak ettiklerin.</h2>
        </div>
        <Link to="faq" onNavigate={onNavigate} className="cs-text-link">
          Tüm soruları gör <ArrowUpRight size={18} />
        </Link>
      </div>
      <div className="cs-faq">
        {[1, 2, 5, 6].map((index) => (
          <details key={faqs[index][0]}>
            <summary>{faqs[index][0]}</summary>
            <p>{faqs[index][1]}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
function Contact({ user, onNavigate }) {
  const [subject, setSubject] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    [feedback, setFeedback] = useState(null);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const r = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          subject: subject.trim(),
          message: message.trim(),
        }),
      });
      const data = await r.json().catch(() => ({}));
      if (r.status === 401) window.dispatchEvent(new Event("session-expired"));
      if (!r.ok)
        throw new Error(
          data.error ||
            data.message ||
            "Mesaj kaydedilemedi. Lütfen yeniden dene.",
        );
      setSubject("");
      setMessage("");
      setFeedback({
        ok: true,
        text: "Mesajın yerel destek kutusuna kaydedildi.",
      });
    } catch (err) {
      setFeedback({ ok: false, text: err.message });
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="cs-contact-layout">
      <div>
        <Mail size={32} />
        <h2>Seni dinliyoruz.</h2>
        <p>
          Bir sorunla mı karşılaştın, bir önerin mi var? Konuyu ve yaşadığın
          durumu açıkça anlatman yardımcı olur.
        </p>
        <p className="cs-fine">
          Bu form proje içindeki destek kutusuna mesaj kaydeder. E-posta
          göndermez. Şifre veya ödeme bilgisi paylaşma.
        </p>
      </div>
      {user ? (
        <form className="cs-contact-form" onSubmit={submit}>
          <p>
            <strong>{user.name || user.fullName || user.email}</strong>{" "}
            hesabıyla mesaj gönderiyorsun.
          </p>
          <label>
            Konu
            <input
              required
              minLength={3}
              maxLength={120}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Nasıl yardımcı olabiliriz?"
            />
          </label>
          <label>
            Mesajın
            <textarea
              required
              minLength={20}
              maxLength={3000}
              rows={7}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="En az 20 karakterle detayları paylaş."
            />
          </label>
          <span className="cs-fine">{message.length}/3000 karakter</span>
          <button className="cs-button" disabled={busy}>
            {busy ? "Kaydediliyor…" : "Mesajı gönder"}{" "}
            <ArrowUpRight size={18} />
          </button>
          {feedback && (
            <p
              role={feedback.ok ? "status" : "alert"}
              className={feedback.ok ? "cs-success" : "cs-error"}
            >
              {feedback.text}
            </p>
          )}
        </form>
      ) : (
        <div className="cs-login-note">
          <h2>Birlikte çözelim.</h2>
          <p>Mesajını hesabınla ilişkilendirebilmek için giriş yap.</p>
          <Link
            to="login"
            args={{ returnTo: "contact" }}
            onNavigate={onNavigate}
            className="cs-button"
          >
            Giriş yap ve mesaj gönder <ArrowUpRight size={18} />
          </Link>
        </div>
      )}
    </div>
  );
}
export default function CareerSite({
  user = null,
  page = "home",
  onNavigate,
  onLogout,
}) {
  const article = articles.find((a) => page === "guide/" + a.slug);
  const headings = {
    guide: [
      "KARİYER REHBERİ",
      "Yolun için küçük, güçlü notlar.",
      "Başvurudan ilk iş gününe, kendi adımını daha bilinçli at.",
    ],
    about: [
      "MERHABA, BİZ KARİYERLY",
      "Geleceğe yer açıyoruz.",
      "Kariyer yolculuğunu daha anlaşılır ve erişilebilir kılmak için.",
    ],
    contact: [
      "İLETİŞİM",
      "Bir mesajla başlayalım.",
      "Soruların, deneyimlerin ve fikirlerin için buradayız.",
    ],
    employers: [
      "İŞVERENLER İÇİN",
      "Yeni yeteneklere alan açın.",
      "İhtiyacınızı açıkça anlatın. Adaylarla ortak bir başlangıç noktası oluşturun.",
    ],
    faq: [
      "SIK SORULAN SORULAR",
      "Aklında soru kalmasın.",
      "Kariyerly’ye başlarken merak edebileceklerin.",
    ],
    privacy: [
      "GİZLİLİK",
      "Verilerin hakkında açık bilgi.",
      "Bu yerel eğitim projesinde hangi bilgilerin kullanıldığını öğren.",
    ],
    terms: [
      "KULLANIM KOŞULLARI",
      "Birlikte, bilinçli kullanalım.",
      "Kariyerly’nin kapsamı ve kullanım esasları.",
    ],
  };
  const h = headings[page] || headings.about;
  return (
    <div className="career-site">
      <a
        className="cs-skip"
        href="#public-heading"
        onClick={(e) => {
          e.preventDefault();
          const heading = document.getElementById("public-heading");
          heading?.focus();
          heading?.scrollIntoView({ block: "start" });
        }}
      >
        İçeriğe geç
      </a>
      <CareerRibbon
        user={user}
        active={page}
        onNavigate={onNavigate}
        onLogout={onLogout}
      />
      <main key={page}>
        {page === "home" ? (
          <Home user={user} onNavigate={onNavigate} />
        ) : article ? (
          <article className="cs-longform">
            <Link to="guide" onNavigate={onNavigate} className="cs-text-link">
              ← Kariyer rehberine dön
            </Link>
            <p className="cs-eyebrow">
              {article.tag} · {article.time}
            </p>
            <h1 id="public-heading" tabIndex={-1}>
              {article.title}
            </h1>
            <p className="cs-lead">{article.description}</p>
            {article.sections.map(([title, text]) => (
              <section key={title}>
                <h2>{title}</h2>
                <p>{text}</p>
              </section>
            ))}
            <aside className="cs-article-next">
              <h2>Hazırlığını bir adım ileri taşı.</h2>
              <Link
                to="career"
                onNavigate={onNavigate}
                className="cs-text-link"
              >
                Kariyer profilini oluştur <ArrowUpRight size={18} />
              </Link>
            </aside>
          </article>
        ) : (
          <>
            <section className="cs-page-intro">
              <p className="cs-eyebrow">{h[0]}</p>
              <h1 id="public-heading" tabIndex={-1}>
                {h[1]}
              </h1>
              <p className="cs-lead">{h[2]}</p>
            </section>
            <section className="cs-page-content">
              {page === "privacy" || page === "terms" ? (
                <LegalContent type={page} />
              ) : page === "guide" ? (
                <ArticleCards onNavigate={onNavigate} />
              ) : page === "contact" ? (
                <Contact user={user} onNavigate={onNavigate} />
              ) : page === "faq" ? (
                <div className="cs-faq">
                  {faqs.map(([q, a]) => (
                    <details key={q}>
                      <summary>{q}</summary>
                      <p>{a}</p>
                    </details>
                  ))}
                </div>
              ) : page === "employers" ? (
                <>
                  <div className="cs-info-grid">
                    {[
                      [
                        "İhtiyacınızı tanımlayın",
                        "Pozisyonun sorumluluklarını, gerekli becerileri ve çalışma biçimini açık bir ilanla paylaşın.",
                      ],
                      [
                        "Başvuruları bir arada değerlendirin",
                        "Adayların paylaştığı deneyimlere ve yeteneklere odaklanarak başvuru sürecinizi takip edin.",
                      ],
                      [
                        "İlk deneyime fırsat verin",
                        "Staj ve başlangıç seviyesi rollerinde öğrenme hedeflerini ve beklediğiniz katkıyı netleştirin.",
                      ],
                    ].map(([t, p], i) => (
                      <div key={t}>
                        <span className="cs-number">0{i + 1}</span>
                        <h2>{t}</h2>
                        <p>{p}</p>
                      </div>
                    ))}
                  </div>
                  <div className="cs-banner">
                    <div>
                      <h2>Doğru başlangıç, açık bir ilan.</h2>
                      <p>
                        Hesabınıza giriş yaparak ilan oluşturma alanına geçin.
                      </p>
                    </div>
                    <Link
                      to={
                        user?.accountType === "employer" ||
                        user?.role === "admin"
                          ? "post-job"
                          : user
                            ? "settings"
                            : "register"
                      }
                      args={{ accountType: "employer" }}
                      onNavigate={onNavigate}
                      className="cs-button"
                    >
                      {user?.accountType === "employer" ||
                      user?.role === "admin"
                        ? "İlan oluşturmaya başla"
                        : user
                          ? "Hesabımı görüntüle"
                          : "İşveren hesabı oluştur"}{" "}
                      <ArrowUpRight size={18} />
                    </Link>
                  </div>
                  <p className="cs-fine">
                    {user &&
                    user.accountType !== "employer" &&
                    user.role !== "admin"
                      ? "İşveren olarak ilan yayınlamak için çıkış yapıp İşverenim seçeneğiyle yeni bir hesap oluştur. "
                      : ""}
                    Kariyerly bir eğitim projesidir. Bu sayfa gerçek müşteri
                    veya işe alım sonuçları iddiası içermez.
                  </p>
                </>
              ) : (
                <div className="cs-about">
                  <div>
                    <h2>
                      Herkesin yolu farklı.
                      <br />
                      İyi bir başlangıç ortak.
                    </h2>
                    <p>
                      İlk stajını ararken de yeni bir alana yönelirken de
                      kendini tanımak, fırsatları anlamak ve öğrenmeye devam
                      etmek önemlidir. Kariyerly bu adımları tek bir deneyimde
                      birleştirmek için tasarlandı.
                    </p>
                    <p>
                      Profilinle becerilerini görünür kılabilir, iş ve staj
                      fırsatlarını inceleyebilir, başvurularını takip edebilir
                      ve kariyer rehberinden yararlanabilirsin.
                    </p>
                  </div>
                  <aside>
                    <p className="cs-eyebrow">PROJE HAKKINDA</p>
                    <h2>Öğrenerek geliştiriyoruz.</h2>
                    <p>
                      Kariyerly bir eğitim projesidir. Hesap oluşturma ve oturum
                      açma işlevleri çalışır; uygulama verileri yerel SQLite
                      veritabanında saklanır. Katalog ve platform içeriği proje
                      deneyiminin parçasıdır.
                    </p>
                    <Link
                      to="contact"
                      onNavigate={onNavigate}
                      className="cs-text-link"
                    >
                      Görüşünü paylaş <ArrowUpRight size={18} />
                    </Link>
                  </aside>
                </div>
              )}
            </section>
          </>
        )}
        {page === "about" && <FaqPreview onNavigate={onNavigate} />}
      </main>
      <Footer onNavigate={onNavigate} />
    </div>
  );
}
