import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Pause, Play, Quote, Star } from "lucide-react";
const firms = ["Google", "Notion", "Spotify", "Apple", "OpenAI", "Dribbble"];
const stories = [
  {
    name: "Ahmet",
    role: "Mühendis",
    text: "İlanları tek yerde incelemek ve başvurularımı takip etmek, nereden başlayacağımı görmemi kolaylaştırdı.",
    initial: "A",
  },
  {
    name: "Mehmet",
    role: "Mühendis",
    text: "Yeteneklerimi profilime ekleyip farklı rollerle karşılaştırdım. Hangi alanlara odaklanabileceğimi daha net gördüm.",
    initial: "M",
  },
  {
    name: "Ali",
    role: "Mühendis",
    text: "Staj fırsatlarına ayrı bir sekmeden ulaşmak ve mülakat rehberini okumak, hazırlığımı daha düzenli yapmamı sağladı.",
    initial: "A",
  },
];
export default function CommunityShowcase() {
  const [index, setIndex] = useState(0),
    [paused, setPaused] = useState(
      () => matchMedia("(prefers-reduced-motion: reduce)").matches,
    ),
    [hover, setHover] = useState(false),
    [reduced, setReduced] = useState(
      () => matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      setReduced(media.matches);
      if (media.matches) setPaused(true);
    };
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    if (paused || hover || reduced) return;
    const timer = setInterval(() => {
      if (document.visibilityState === "visible")
        setIndex((i) => (i + 1) % stories.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [paused, hover, reduced]);
  const move = (step) => {
    setPaused(true);
    setIndex((i) => (i + step + stories.length) % stories.length);
  };
  return (
    <section
      className={"cs-community " + (paused || hover ? "is-paused" : "")}
      aria-label="Firmalar ve örnek kullanıcı deneyimleri"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocusCapture={() => setHover(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setHover(false);
      }}
    >
      <div className="cs-firm-intro">
        <div>
          <p className="cs-eyebrow">FARKLI EKİPLER, YENİ OLASILIKLAR</p>
          <h2>Bir sonraki durak, neresi?</h2>
        </div>
        <button
          className="cs-motion-toggle"
          onClick={() => setPaused(!paused)}
          aria-label={
            paused ? "Otomatik geçişleri başlat" : "Otomatik geçişleri duraklat"
          }
        >
          {paused ? <Play size={14} /> : <Pause size={14} />}
          <span>{paused ? "Oynat" : "Duraklat"}</span>
        </button>
      </div>
      <p className="cs-fine">
        Örnek ilan kataloğundaki firmalar. Bu gösterim bir iş ortaklığı veya
        referans ilişkisi belirtmez.
      </p>
      <div className="cs-firm-window">
        <div className="cs-firm-track">
          {[0, 1].map((copy) => (
            <div className="cs-firm-group" key={copy} aria-hidden={copy === 1}>
              {firms.map((f, i) => (
                <span key={f} className={"cs-firm firm-" + i}>
                  <img src={'/brand-logos/'+f.toLowerCase()+(f==='Google'?'.png':'.svg')} alt="" width="32" height="32" decoding="async" />
                  {f}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="cs-story-layout">
        <div className="cs-story-intro">
          <Quote size={33} />
          <h2>
            Her yolculuk
            <br />
            bir adımla başlar.
          </h2>
          <p>Platformun nasıl kullanılabileceğine dair örnek deneyimler.</p>
          <span className="cs-sample-tag">
            Temsili içerik · Gerçek kullanıcı yorumu değildir
          </span>
        </div>
        <div
          className="cs-story-carousel"
          aria-roledescription="slayt gösterisi"
          aria-label="Örnek kullanıcı deneyimleri"
        >
          <div className="cs-story-window">
            <div
              className="cs-story-track"
              style={{ transform: `translateX(-${index * 100}%)` }}
            >
              {stories.map((s, i) => (
                <figure
                  key={s.name}
                  className="cs-story"
                  aria-hidden={i !== index}
                >
                  <div className="cs-story-stars" aria-label="Temsili 5 yıldız">
                    {Array.from({ length: 5 }, (_, n) => (
                      <Star key={n} size={14} fill="currentColor" />
                    ))}
                  </div>
                  <blockquote>“{s.text}”</blockquote>
                  <figcaption>
                    <span className="cs-story-avatar">{s.initial}</span>
                    <span>
                      <strong>{s.name}</strong>
                      <small>{s.role}</small>
                    </span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
          <div className="cs-story-controls">
            <div className="cs-story-dots">
              {stories.map((s, i) => (
                <button
                  key={s.name}
                  aria-label={`${i + 1}. örnek deneyimi göster`}
                  aria-pressed={i === index}
                  onClick={() => {
                    setPaused(true);
                    setIndex(i);
                  }}
                />
              ))}
            </div>
            <span>{String(index + 1).padStart(2, "0")} / 03</span>
            <button aria-label="Önceki deneyim" onClick={() => move(-1)}>
              <ArrowLeft size={17} />
            </button>
            <button aria-label="Sonraki deneyim" onClick={() => move(1)}>
              <ArrowRight size={17} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
