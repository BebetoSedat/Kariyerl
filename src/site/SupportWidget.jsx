import { useEffect, useRef, useState } from "react";
import {
  MessageCircle,
  X,
  Send,
  ArrowLeft,
  Plus,
  Headphones,
  BookOpen,
} from "lucide-react";
import "./support.css";
import { BrandMark } from "./Brand.jsx";
const answers = [
  [
    "Hesabıma giremiyorum",
    "Kullanıcı adın veya kayıtlı e-postanla, mevcut şifreni kullanarak giriş yapabilirsin. Kullanıcı adı büyük/küçük harfe duyarlı değildir. Şifreni hatırlamıyorsan destek ekibine mesaj bırak.",
  ],
  [
    "İlana nasıl başvururum?",
    "İş arayan hesabınla ilan ayrıntısını açıp Başvur seçeneğini kullan. Başvuru anındaki profilin ve notun ilan sahibine görünür. Durumu Başvurularım alanından takip edebilirsin.",
  ],
  [
    "Başvuru sonucumu nereden takip ederim?",
    "Hesap menüsünden Başvurularım alanını aç. İşverenin verdiği durum, mesaj ve süreç geçmişi burada görünür. İşverenler de Gelen başvurular ekranından değerlendirme yapabilir.",
  ],
  [
    "Yapay zekâ nasıl çalışıyor?",
    "Kariyer profilindeki yeteneklerini doldurup eşleştirmeyi başlat. Yerel dil modeli profilin ile ilanların metin benzerliğini hesaplar. Sonuç işe alınma olasılığı değildir.",
  ],
];
async function request(path, body) {
  const r = await fetch("/api/" + path, {
    method: body ? "POST" : "GET",
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const d = await r.json();
  if (!r.ok)
    throw Error(d.message || d.error || "Bağlantı kurulamadı. Yeniden dene.");
  return d;
}
export default function SupportWidget({ user }) {
  const [open, setOpen] = useState(false),
    [mode, setMode] = useState("help"),
    [answer, setAnswer] = useState(null),
    [messages, setMessages] = useState([]),
    [thread, setThread] = useState(null),
    [content, setContent] = useState(null),
    [text, setText] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const close = useRef(null),
    lastFocus = useRef(null),
    end = useRef(null),
    panel = useRef(null);
  useEffect(() => {
    setThread(null);
    setContent(null);
    setMessages([]);
    setText("");
    setError("");
    setMode("help");
  }, [user?.id]);
  useEffect(() => {
    if (!user) return;
    const ping = () => {
      if (document.visibilityState === "visible")
        request("support/presence", {
          page: location.hash.slice(1).split(/[?/]/)[0] || "ana-sayfa",
        }).catch(() => {});
    };
    ping();
    const timer = setInterval(ping, 30000);
    window.addEventListener("hashchange", ping);
    document.addEventListener("visibilitychange", ping);
    return () => {
      clearInterval(timer);
      window.removeEventListener("hashchange", ping);
      document.removeEventListener("visibilitychange", ping);
    };
  }, [user?.id]);
  useEffect(() => {
    if (open) {
      lastFocus.current = document.activeElement;
      close.current?.focus();
      const escape = (event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          setOpen(false);
        }
      };
      window.addEventListener("keydown", escape, true);
      return () => window.removeEventListener("keydown", escape, true);
    } else lastFocus.current?.focus();
  }, [open]);
  useEffect(() => {
    if (!open || !user || mode !== "team") return;
    let disposed = false;
    async function refresh() {
      if (document.visibilityState !== "visible") return;
      try {
        const list = await request("contact/mine");
        if (disposed) return;
        setMessages(list.messages);
        if (thread) {
          const data = await request("support/threads/" + thread);
          if (!disposed) setContent(data);
        }
        setError("");
      } catch (e) {
        if (!disposed) setError(e.message);
      }
    }
    refresh();
    const timer = setInterval(refresh, 5000);
    return () => {
      disposed = true;
      clearInterval(timer);
    };
  }, [open, user?.id, thread, mode]);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest", behavior: "instant" });
  }, [content?.replies?.length, thread]);
  async function send(e) {
    e.preventDefault();
    if (text.trim().length < 3 || busy) return;
    setBusy(true);
    setError("");
    try {
      if (thread) {
        await request("support/threads/" + thread + "/replies", {
          message: text,
        });
        setContent(await request("support/threads/" + thread));
      } else {
        const d = await request("support/threads", { message: text });
        setThread(d.id);
        setContent(await request("support/threads/" + d.id));
      }
      setText("");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  function keys(e) {
    if (e.key === "Escape") {
      e.stopPropagation();
      setOpen(false);
    }
    if (e.key === "Tab") {
      const nodes = [
        ...panel.current.querySelectorAll("button,a,input,textarea"),
      ].filter((n) => !n.disabled && n.getClientRects().length);
      if (e.shiftKey && document.activeElement === nodes[0]) {
        e.preventDefault();
        nodes.at(-1)?.focus();
      } else if (!e.shiftKey && document.activeElement === nodes.at(-1)) {
        e.preventDefault();
        nodes[0]?.focus();
      }
    }
  }
  return (
    <div className="support-root">
      {open && (
        <section
          ref={panel}
          className="support-panel"
          role="dialog"
          aria-label="Kariyerly destek"
          onKeyDown={keys}
        >
          <header className="support-head">
            <span className="support-symbol">
              <BrandMark />
            </span>
            <div>
              <strong>Birlikte çözelim.</strong>
              <small>Kariyerly destek</small>
            </div>
            <button
              ref={close}
              aria-label="Desteği kapat"
              onClick={() => setOpen(false)}
            >
              <X size={20} />
            </button>
          </header>
          <nav className="support-tabs" aria-label="Destek türü">
            <button
              aria-pressed={mode === "help"}
              onClick={() => {
                setMode("help");
                setError("");
              }}
            >
              Hızlı yanıtlar
            </button>
            <button
              aria-pressed={mode === "team"}
              onClick={() => setMode("team")}
            >
              Ekibe yaz
            </button>
          </nav>
          <div
            className={
              "support-body " + (mode === "team" && user ? "is-team" : "")
            }
          >
            {mode === "help" ? (
              <>
                <span className="support-kicker">
                  <BookOpen size={16} /> Yardım kütüphanesi
                </span>
                <h2>Nereden başlayalım?</h2>
                <p>Sık sorulan konulardan birini seç, hemen yanıtını gör.</p>
                <div className="support-questions">
                  {answers.map(([q, a]) => (
                    <button key={q} onClick={() => setAnswer({ q, a })}>
                      {q}
                      <span>↗</span>
                    </button>
                  ))}
                </div>
                {answer && (
                  <div className="support-answer" key={answer.q}>
                    <strong>{answer.q}</strong>
                    <p>{answer.a}</p>
                    <small>Hazır bilgilendirme yanıtı</small>
                  </div>
                )}
                <a href="#sss" onClick={() => setOpen(false)}>
                  Tüm sıkça sorulan sorular →
                </a>
              </>
            ) : !user ? (
              <div className="support-empty">
                <Headphones size={34} />
                <h2>Mesajın kaybolmasın.</h2>
                <p>
                  Destek ekibine yazmak ve yanıtlarını takip etmek için hesabına
                  giriş yap.
                </p>
                <a
                  className="support-primary"
                  href="#giris"
                  onClick={() => setOpen(false)}
                >
                  Giriş yap
                </a>
                <small>Hızlı yanıtları hesap açmadan okuyabilirsin.</small>
              </div>
            ) : (
              <>
                <p className="support-note">
                  Mesajlar yönetici paneline iletilir. Ekip yanıtladığında bu
                  alanda görünür; anında yanıt garantisi yoktur.
                </p>
                {thread ? (
                  <>
                    <button
                      className="support-back"
                      onClick={() => {
                        setThread(null);
                        setContent(null);
                        setText("");
                      }}
                    >
                      <ArrowLeft size={15} /> Görüşmelerim
                    </button>
                    {content && (
                      <div className="support-conversation" aria-live="polite">
                        <div className="support-bubble mine">
                          <small>Sen</small>
                          <p>{content.thread.message}</p>
                        </div>
                        {content.replies.map((r) => (
                          <div
                            key={r.id}
                            className={
                              "support-bubble " +
                              (r.role === "admin" ? "team" : "mine")
                            }
                          >
                            <small>
                              {r.role === "admin" ? "Destek ekibi" : "Sen"} ·{" "}
                              {new Date(r.createdAt).toLocaleTimeString(
                                "tr-TR",
                                { hour: "2-digit", minute: "2-digit" },
                              )}
                            </small>
                            <p>{r.message}</p>
                          </div>
                        ))}
                        {!content.replies.length && (
                          <p className="support-wait">
                            Mesajın alındı. Yanıtları burada takip edebilirsin.
                          </p>
                        )}
                        <div ref={end} />
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    {messages.length > 0 && (
                      <div className="support-thread-list">
                        <h3>Görüşmelerim</h3>
                        {messages.map((m) => (
                          <button
                            key={m.id}
                            onClick={() => {
                              setThread(m.id);
                              setContent(null);
                              setText("");
                            }}
                          >
                            <span>{m.subject}</span>
                            <small>
                              {new Date(m.createdAt).toLocaleDateString(
                                "tr-TR",
                              )}{" "}
                              ↗
                            </small>
                          </button>
                        ))}
                      </div>
                    )}
                    <h3 className="support-new">
                      <Plus size={15} /> Yeni görüşme
                    </h3>
                  </>
                )}
                <form onSubmit={send} className="support-compose">
                  <label htmlFor="support-message">
                    {thread ? "Yanıtın" : "Destek mesajın"}
                  </label>
                  <textarea
                    id="support-message"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    minLength={3}
                    maxLength={2000}
                    required
                    placeholder="Sana nasıl yardımcı olabiliriz?"
                    rows={3}
                  />
                  <button
                    className="support-primary"
                    disabled={busy || text.trim().length < 3}
                  >
                    {busy ? "Gönderiliyor…" : "Mesajı gönder"}
                    <Send size={15} />
                  </button>
                </form>
              </>
            )}
            {error && (
              <p className="support-error" role="alert">
                {error}
              </p>
            )}
          </div>
          <footer className="support-foot">Sorularına bir sonraki adım.</footer>
        </section>
      )}
      <button
        className={"support-launch " + (open ? "active" : "")}
        aria-label={open ? "Destek kutusunu kapat" : "Destek kutusunu aç"}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? <X size={23} /> : <MessageCircle size={23} />}
        <span>{open ? "Kapat" : "Yardım ister misin?"}</span>
      </button>
    </div>
  );
}
