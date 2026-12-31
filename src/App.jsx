import { useCallback, useEffect, useMemo, useState } from "react";
import { BrandMark } from "./site/Brand.jsx";
import Avatar from "./site/Avatar.jsx";
import {
  ArrowUpRight,
  ArrowRight,
  Search,
  MapPin,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  LayoutGrid,
  List,
  Bookmark,
  BriefcaseBusiness,
  Sparkles,
  Bell,
  HelpCircle,
  Settings2,
  LogOut,
  PanelLeft,
  Check,
  CheckCircle2,
  TrendingUp,
  Plus,
  X,
  LoaderCircle,
  FileText,
  Send,
  CalendarDays,
  Target,
  Command,
  Globe2,
  Mail,
  ExternalLink,
  BookOpen,
  ShieldCheck,
} from "lucide-react";
import {
  AiModal,
  JobCard,
  JobDetail,
  Logo,
  Modal,
  ProfileForm,
  money,
} from "./components.jsx";

async function api(path, method = "GET", body) {
  const response = await fetch("/api" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await response.json();
  if (response.status === 401)
    window.dispatchEvent(new Event("session-expired"));
  if (!response.ok) throw new Error(data.error || "İşlem tamamlanamadı.");
  return data;
}
const initialFilters = { type: [], mode: [], level: [], salary: 0 };
const navItems = [
  ["jobs", "İş keşfet"],
  ["applications", "Başvurularım"],
  ["saved", "Kaydedilenler"],
  ["ai", "AI eşleştirme"],
];
export default function App({
  user,
  onLogout,
  onGuide,
  onEmployer,
  onAdmin,
  initialCategory = "Tüm ilanlar",
  initialSearch = { query: "", location: "" },
  initialModal = null,
  initialView = "jobs",
}) {
  const [data, setData] = useState(null),
    [fatal, setFatal] = useState(""),
    [view, setView] = useState(initialView),
    [modal, setModal] = useState(initialModal),
    [selected, setSelected] = useState(null);
  const [query, setQuery] = useState(initialSearch.query),
    [location, setLocation] = useState(initialSearch.location),
    [search, setSearch] = useState(initialSearch);
  const [filters, setFilters] = useState(initialFilters),
    [category, setCategory] = useState(initialCategory),
    [sort, setSort] = useState("recommended"),
    [page, setPage] = useState(1),
    [layout, setLayout] = useState("grid"),
    [mobileFilters, setMobileFilters] = useState(false);
  const [toast, setToast] = useState(null),
    [busy, setBusy] = useState(false),
    [aiLoading, setAiLoading] = useState(false),
    [aiError, setAiError] = useState(""),
    [aiResult, setAiResult] = useState(null),
    [noticeOpen, setNoticeOpen] = useState(false);
  const closeModal = useCallback(() => setModal(null), []);
  const reload = useCallback(async () => {
    const state = await api("/state");
    setData(state);
    return state;
  }, []);
  useEffect(() => {
    reload().catch((e) => setFatal(e.message));
  }, [reload]);
  useEffect(() => {
    const update = () => {
      if (document.visibilityState === "visible") reload().catch(() => {});
    };
    const timer = setInterval(update, 15000);
    window.addEventListener("focus", update);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", update);
    };
  }, [reload]);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(id);
  }, [toast]);
  useEffect(() => {
    setPage(1);
  }, [search, filters, category, view, sort]);
  useEffect(() => {
    const handler = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        document.getElementById("job-search")?.focus();
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, []);
  const notify = (message, error = false) => setToast({ message, error });
  useEffect(() => {
    const show = () => setModal("profile");
    window.addEventListener("open-career-profile", show);
    return () => window.removeEventListener("open-career-profile", show);
  }, []);
  async function mutate(path, method, body, success) {
    setBusy(true);
    try {
      await api(path, method, body);
      await reload();
      if (success) notify(success);
      return true;
    } catch (e) {
      notify(e.message, true);
      return false;
    } finally {
      setBusy(false);
    }
  }
  async function toggleSave(id) {
    const saved = data.saved.includes(id);
    await mutate(
      `/saved/${id}`,
      saved ? "DELETE" : "PUT",
      undefined,
      saved ? "İlan kaydedilenlerden kaldırıldı." : "İlan kaydedildi.",
    );
  }
  function navigate(v) {
    if (v === "ai") {
      setModal("ai");
      return;
    }
    setView(v);
    setSearch({ query: "", location: "" });
    setQuery("");
    setLocation("");
    setFilters(initialFilters);
    setCategory("Tüm ilanlar");
  }
  function openDetails(job) {
    setSelected(job);
    setModal("detail");
  }
  async function runAI() {
    setAiLoading(true);
    setAiError("");
    try {
      const result = await api("/ai/match", "POST", {});
      setAiResult(result);
      notify("Sana uygun fırsatlar eşleştirildi.");
    } catch (e) {
      setAiError(e.message);
    } finally {
      setAiLoading(false);
    }
  }
  const filtered = useMemo(() => {
    if (!data) return [];
    const lower = (s) => s.toLocaleLowerCase("tr");
    const q = lower(search.query),
      loc = lower(search.location);
    let jobs = data.jobs.filter(
      (j) =>
        j.publicationStatus !== "Kapalı" &&
        (!q ||
          lower([j.title, j.company, ...j.skills].join(" ")).includes(q)) &&
        (!loc || lower(j.location).includes(loc)) &&
        Object.entries(filters).every(([k, v]) =>
          k === "salary" ? j.salary >= v : !v.length || v.includes(j[k]),
        ) &&
        (view !== "saved" || data.saved.includes(j.id)) &&
        (category !== "Staj fırsatları" || j.type === "Staj") &&
        (category !== "Uzaktan işler" || j.mode === "Uzaktan") &&
        (category !== "Sana özel" ||
          !aiResult ||
          aiResult.results.slice(0, 6).some((r) => r.jobId === j.id)),
    );
    const score = (id) =>
      aiResult?.results.find((r) => r.jobId === id)?.score || 0;
    if (sort === "salary") jobs.sort((a, b) => b.salary - a.salary);
    else if (sort === "newest")
      jobs.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    else if (aiResult) jobs.sort((a, b) => score(b.id) - score(a.id));
    return jobs;
  }, [data, search, filters, view, category, sort, aiResult]);
  function changeFilter(key, value) {
    setFilters((f) => ({
      ...f,
      [key]: f[key].includes(value)
        ? f[key].filter((v) => v !== value)
        : [...f[key], value],
    }));
  }
  const activeCount =
    filters.type.length +
    filters.mode.length +
    filters.level.length +
    (filters.salary ? 1 : 0);
  const pageCount = Math.max(1, Math.ceil(filtered.length / 6)),
    safePage = Math.min(page, pageCount),
    pageJobs = filtered.slice((safePage - 1) * 6, safePage * 6);
  if (fatal)
    return (
      <div className="boot-screen">
        <span className="brand">
          kariyerly<span>®</span>
        </span>
        <h1>Bağlantı kurulamadı.</h1>
        <p>{fatal}</p>
        <p>
          Uygulamayı başlatmak için proje klasöründe <code>npm run dev</code>{" "}
          çalıştır.
        </p>
        <button
          className="primary-button"
          onClick={() => window.location.reload()}
        >
          Tekrar dene
        </button>
      </div>
    );
  if (!data)
    return (
      <div className="boot-screen">
        <span className="brand">
          kariyerly<span>®</span>
        </span>
        <LoaderCircle className="spin" />
        <p>Yeni fırsatlar hazırlanıyor…</p>
      </div>
    );
  const { profile, jobs, applications, saved } = data;
  const interviews = applications.filter((a) => a.status === "Mülakat").length;
  const completion = Math.round(
    ([
      profile.name,
      profile.title,
      profile.bio,
      profile.location,
      profile.email,
      profile.skills.length >= 3,
    ].filter(Boolean).length /
      6) *
      100,
  );
  const sidebar = (
    <>
      <div className="filter-title">
        <h3>
          Filtreler <span>{activeCount || ""}</span>
        </h3>
        <button onClick={() => setFilters(initialFilters)}>Temizle</button>
      </div>
      {[
        [
          "type",
          "Çalışma türü",
          ["Tam zamanlı", "Yarı zamanlı", "Staj", "Sözleşmeli"],
        ],
        ["mode", "Çalışma modeli", ["Uzaktan", "Hibrit", "Ofiste"]],
        [
          "level",
          "Deneyim seviyesi",
          ["Stajyer", "Junior", "Mid-level", "Senior"],
        ],
      ].map(([key, title, options]) => (
        <fieldset className="filter-group" key={key}>
          <legend>
            {title}
            <ChevronDown size={14} />
          </legend>
          {options.map((option) => (
            <label className="checkbox-row" key={option}>
              <input
                type="checkbox"
                checked={filters[key].includes(option)}
                onChange={() => changeFilter(key, option)}
              />
              <span>{option}</span>
              <small>{jobs.filter((j) => j[key] === option).length}</small>
            </label>
          ))}
        </fieldset>
      ))}
      <fieldset className="filter-group salary-filter">
        <legend>Aylık minimum ücret</legend>
        <div className="salary-range-label">
          <span>₺{money(filters.salary)}</span>
          <small>₺120.000+</small>
        </div>
        <input
          type="range"
          aria-label="Aylık minimum ücret"
          min="0"
          max="120000"
          step="5000"
          value={filters.salary}
          onChange={(e) =>
            setFilters((f) => ({ ...f, salary: Number(e.target.value) }))
          }
        />
        <p>İlanlarda belirtilen aylık tutar</p>
      </fieldset>
      <div className="help-card">
        <span className="help-icon">
          <Globe2 size={20} />
        </span>
        <h4>Birlikte daha ileride.</h4>
        <p>Yeni fırsatlardan haberdar olmak için profilini güncel tut.</p>
        <button onClick={() => setModal("profile")}>
          Profilime git <ArrowUpRight size={14} />
        </button>
      </div>
    </>
  );
  return (
    <div className="app-shell">
      <aside className="icon-rail">
        <a
          href="#"
          className="rail-logo"
          aria-label="Kariyerly ana sayfa"
          onClick={(e) => {
            e.preventDefault();
            navigate("jobs");
          }}
        >
          <BrandMark />
        </a>
        <div className="rail-main">
          {[
            [BriefcaseBusiness, "jobs", "İş keşfet"],
            [FileText, "applications", "Başvurularım"],
            [Bookmark, "saved", "Kaydedilenler"],
            [Sparkles, "ai", "AI eşleştirme"],
          ].map(([Icon, key, label]) => (
            <button
              key={key}
              title={label}
              aria-label={label}
              className={`rail-button ${view === key ? "active" : ""}`}
              onClick={() => navigate(key)}
            >
              <Icon size={20} />
              {key === "saved" && saved.length > 0 && (
                <span className="rail-dot" />
              )}
            </button>
          ))}
        </div>
        <div className="rail-bottom">
          <button
            className="rail-button"
            aria-label="Çıkış yap"
            title="Çıkış yap"
            onClick={onLogout}
          >
            <LogOut size={20} />
          </button>
          <button
            className="rail-button"
            aria-label="Kullanım kılavuzu"
            title="Kullanım kılavuzu"
            onClick={() => setModal("help")}
          >
            <HelpCircle size={20} />
          </button>
          <button
            className="rail-button"
            aria-label="Profil ayarları"
            title="Profil ayarları"
            onClick={() => setModal("profile")}
          >
            <Settings2 size={20} />
          </button>
          <button
            className="rail-avatar"
            aria-label="Profilimi aç"
            onClick={() => setModal("profile")}
          >
            <Avatar user={user} />
          </button>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <a
            className="brand"
            href="#"
            onClick={(e) => {
              e.preventDefault();
              navigate("jobs");
            }}
          >
            kariyerly<span>®</span>
          </a>
          <nav aria-label="Ana menü">
            {navItems.map(([key, label]) => (
              <button
                className={view === key ? "nav-active" : ""}
                key={key}
                onClick={() => navigate(key)}
              >
                {key === "ai" && <Sparkles size={14} />} {label}
                {key === "applications" && applications.length > 0 && (
                  <span>{applications.length}</span>
                )}
              </button>
            ))}
          </nav>
          <div className="topbar-actions">
            <button
              className="icon-button"
              aria-label="Kariyer rehberi"
              title="Kariyer rehberi"
              onClick={onGuide}
            >
              <BookOpen size={19} />
            </button>
            {user.role === "admin" && (
              <button
                className="icon-button"
                aria-label="Yönetim paneli"
                title="Yönetim paneli"
                onClick={onAdmin}
              >
                <ShieldCheck size={19} />
              </button>
            )}
            <button
              className="icon-button logout-button"
              aria-label="Hesabımdan çıkış yap"
              title="Çıkış yap"
              onClick={onLogout}
            >
              <LogOut size={18} />
            </button>
            <span className="availability">
              <span />
              Fırsatlara açığım
            </span>
            <div className="notification-wrap">
              <button
                className={`icon-button ${noticeOpen ? "selected" : ""}`}
                aria-label="Bildirimler"
                aria-expanded={noticeOpen}
                onClick={() => setNoticeOpen(!noticeOpen)}
              >
                <Bell size={19} />
                <i className="notification-dot" />
              </button>
              {noticeOpen && (
                <div className="notifications">
                  <strong>Günün güzel haberleri</strong>
                  <p>
                    <Sparkles size={18} />
                    {jobs.length} fırsat seni bekliyor.
                  </p>
                  <p>
                    <CheckCircle2 size={18} />
                    {applications.length
                      ? `${applications.length} başvurunu tek yerden takip et.`
                      : "Profilini tamamla, ilk adımını at."}
                  </p>
                  <button
                    className="text-button"
                    onClick={() => {
                      setNoticeOpen(false);
                      setModal("ai");
                    }}
                  >
                    Fırsatlarımı keşfet <ArrowUpRight size={14} />
                  </button>
                </div>
              )}
            </div>
            <button
              className="avatar"
              aria-label="Profili düzenle"
              onClick={() => setModal("profile")}
            >
              <Avatar user={user} />
            </button>
          </div>
        </header>
        <main>
          <section className="welcome-row">
            <div>
              <div className="date-label">Kariyerinde yeni bir sayfa</div>
              <h1>
                {view === "applications"
                  ? "Her başvuru, yeni bir olasılık."
                  : view === "saved"
                    ? "Aklında kalan fırsatlar."
                    : `Yeniden merhaba, ${profile.name.split(" ")[0]}`}
                <span className="hello-dot">✳</span>
              </h1>
              <p>
                {view === "applications"
                  ? "Adımlarını takip et, bir sonraki fırsata hazır ol."
                  : view === "saved"
                    ? "Kaydettiğin ilanlara dön, sonraki adımını planla."
                    : "Yeteneklerinle buluşmayı bekleyen yepyeni fırsatlar var."}
              </p>
            </div>
            <button className="secondary-button new-job" onClick={onGuide}>
              <Plus size={16} />
              Kariyer rehberi
            </button>
          </section>
          <section className="career-resource-promo">
            <div>
              <span className="promo-symbol">✳</span>
              <div>
                <strong>Bir sonraki adımına yatırım yap.</strong>
                <p>
                  Özgeçmiş hazırlama, mülakat ve staj rehberleriyle başvurunu
                  güçlendir.
                </p>
              </div>
            </div>
            <button className="primary-button" onClick={onGuide}>
              Rehberi keşfet <BookOpen size={16} />
            </button>
          </section>
          <section className="overview" aria-label="Kariyer özeti">
            <div className="overview-intro">
              <span className="overview-icon">
                <TrendingUp size={22} />
              </span>
              <div>
                <span>Geleceğin için</span>
                <strong>güzel bir gün.</strong>
              </div>
            </div>
            <button className="stat" onClick={() => navigate("jobs")}>
              <span>
                Aktif fırsatlar
                <ArrowUpRight size={14} />
              </span>
              <div>
                <strong>{jobs.length.toString().padStart(2, "0")}</strong>
                <small>
                  <i />
                  Keşfetmeye hazır
                </small>
              </div>
            </button>
            <button className="stat" onClick={() => navigate("applications")}>
              <span>
                Başvurularım
                <ArrowUpRight size={14} />
              </span>
              <div>
                <strong>
                  {applications.length.toString().padStart(2, "0")}
                </strong>
                <small>
                  {interviews
                    ? `${interviews} mülakat aşamasında`
                    : "İlk adım seninle başlar"}
                </small>
              </div>
            </button>
            <button className="stat" onClick={() => navigate("saved")}>
              <span>
                Kaydedilenler
                <ArrowUpRight size={14} />
              </span>
              <div>
                <strong>{saved.length.toString().padStart(2, "0")}</strong>
                <small>Sonrası için bir kenarda</small>
              </div>
            </button>
            <div className="profile-stat">
              <div>
                <span>Profil gücün</span>
                <strong>%{completion}</strong>
              </div>
              <div className="progress-track">
                <span style={{ width: completion + "%" }} />
              </div>
              <button onClick={() => setModal("profile")}>
                {completion === 100
                  ? "Harika, keşfetmeye hazırsın"
                  : "Profilini tamamla"}
                <ArrowUpRight size={13} />
              </button>
            </div>
          </section>
          {view !== "applications" && (
            <form
              className="search-bar"
              onSubmit={(e) => {
                e.preventDefault();
                setSearch({ query, location });
              }}
            >
              <label className="search-field">
                <Search size={20} />
                <input
                  id="job-search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Pozisyon, şirket veya yetenek ara"
                  aria-label="Pozisyon, şirket veya yetenek ara"
                />
                <kbd>Ctrl K</kbd>
              </label>
              <label className="location-field">
                <MapPin size={19} />
                <input
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Şehir veya uzaktan"
                  aria-label="Şehir veya uzaktan"
                />
                <ChevronDown size={15} />
              </label>
              <button className="primary-button search-submit">
                Fırsatları bul <ArrowUpRight size={16} />
              </button>
            </form>
          )}
          {view === "applications" ? (
            <section className="application-section">
              <div className="section-heading">
                <div>
                  <h2>
                    Başvuru yolculuğun <span>{applications.length}</span>
                  </h2>
                  <p>
                    İşverenin değerlendirmelerini ve mesajlarını buradan takip
                    et.
                  </p>
                </div>
                <button
                  className="secondary-button"
                  onClick={() => navigate("jobs")}
                >
                  Yeni fırsatlar <ArrowUpRight size={15} />
                </button>
              </div>
              {applications.length ? (
                <div className="applications-list">
                  {applications.map((a) => {
                    const job = jobs.find((j) => j.id === a.jobId);
                    return (
                      <article className="application-card" key={a.jobId}>
                        <Logo job={job} />
                        <div className="application-info">
                          <button
                            className="job-title"
                            onClick={() => openDetails(job)}
                          >
                            {job.title}
                          </button>
                          <p>
                            {job.company} · {job.location}
                          </p>
                          {a.note && <small>{a.note}</small>}
                        </div>
                        <span className="application-date">
                          <CalendarDays size={14} />
                          {new Date(a.createdAt).toLocaleDateString("tr-TR")}
                        </span>
                        <div className="application-status">
                          <span>İşveren değerlendirmesi</span>
                          <strong>{a.status}</strong>
                          {a.employerMessage && <p>{a.employerMessage}</p>}
                          {a.history?.length > 0 && (
                            <details>
                              <summary>Süreç geçmişi</summary>
                              {a.history.map((event, i) => (
                                <p key={i}>
                                  {new Date(event.createdAt).toLocaleDateString(
                                    "tr-TR",
                                  )}{" "}
                                  · {event.status}
                                  {event.message ? " — " + event.message : ""}
                                </p>
                              ))}
                            </details>
                          )}
                        </div>
                        <button
                          className="icon-button danger"
                          aria-label={`${job.title} başvurusunu kaldır`}
                          onClick={() => {
                            setSelected(job);
                            setModal("withdraw");
                          }}
                        >
                          <X size={18} />
                        </button>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="empty-state">
                  <span>
                    <Send size={28} />
                  </span>
                  <h3>Bir yolculuk, ilk adımla başlar.</h3>
                  <p>
                    İlgini çeken bir ilanı incele ve başvurunu takip listene
                    ekle.
                  </p>
                  <button
                    className="primary-button"
                    onClick={() => navigate("jobs")}
                  >
                    Fırsatları keşfet <ArrowUpRight size={16} />
                  </button>
                </div>
              )}
            </section>
          ) : (
            <div className="discovery-layout">
              <aside
                className={`filters-column ${mobileFilters ? "filters-open" : ""}`}
              >
                <section className="ai-card">
                  <div className="ai-card-symbol">
                    <Sparkles size={24} />
                    <span>Senin için, akıllıca.</span>
                  </div>
                  <h2>
                    İş arama.
                    <br />
                    Doğru işi bul.
                  </h2>
                  <p>
                    Yeteneklerini tanıyan yapay zekâ ile sana uygun fırsatları
                    keşfet.
                  </p>
                  <button onClick={() => setModal("ai")}>
                    Benimle eşleştir <ArrowUpRight size={16} />
                  </button>
                  <div className="ai-card-footer">
                    <i />
                    Yapay zekâ destekli eşleştirme
                  </div>
                </section>
                <div className="filter-panel">
                  {mobileFilters && (
                    <button
                      className="mobile-filter-close icon-button"
                      aria-label="Filtreleri kapat"
                      onClick={() => setMobileFilters(false)}
                    >
                      <X size={20} />
                    </button>
                  )}
                  {sidebar}
                  {mobileFilters && (
                    <button
                      className="primary-button full-width"
                      onClick={() => setMobileFilters(false)}
                    >
                      {filtered.length} fırsatı göster
                    </button>
                  )}
                </div>
              </aside>
              <section className="jobs-section">
                <div className="section-heading">
                  <div>
                    <h2>
                      {view === "saved"
                        ? "Kaydettiğin fırsatlar"
                        : "Bir sonraki adımın burada."}
                      <span>{filtered.length}</span>
                    </h2>
                    <p>
                      {view === "saved"
                        ? "İlgini çeken ilanlar, kararını bekliyor."
                        : "Bir işten fazlası. Sana iyi gelecek bir başlangıç."}
                    </p>
                  </div>
                  <span className="live-label">
                    <i />
                    Yeni fırsatlar
                  </span>
                </div>
                <div className="jobs-toolbar">
                  <div
                    className="category-tabs"
                    role="group"
                    aria-label="İlan kategorisi"
                  >
                    {[
                      "Tüm ilanlar",
                      "Sana özel",
                      "Staj fırsatları",
                      "Uzaktan işler",
                    ].map((c) => (
                      <button
                        className={category === c ? "selected" : ""}
                        key={c}
                        onClick={() => {
                          setCategory(c);
                          if (c === "Sana özel" && !aiResult) setModal("ai");
                        }}
                      >
                        {c === "Sana özel" && <Sparkles size={13} />} {c}
                      </button>
                    ))}
                  </div>
                  <div className="layout-toggle">
                    <button
                      aria-label="Kart görünümü"
                      aria-pressed={layout === "grid"}
                      className={layout === "grid" ? "selected" : ""}
                      onClick={() => setLayout("grid")}
                    >
                      <LayoutGrid size={16} />
                    </button>
                    <button
                      aria-label="Liste görünümü"
                      aria-pressed={layout === "list"}
                      className={layout === "list" ? "selected" : ""}
                      onClick={() => setLayout("list")}
                    >
                      <List size={17} />
                    </button>
                  </div>
                </div>
                <div className="results-row">
                  <p>
                    {search.query ? (
                      <>
                        <strong>“{search.query}”</strong> için{" "}
                      </>
                    ) : null}
                    <strong>{filtered.length}</strong> fırsat bulundu{" "}
                    {activeCount > 0 && (
                      <button
                        className="clear-filter"
                        onClick={() => setFilters(initialFilters)}
                      >
                        Filtreleri temizle <X size={12} />
                      </button>
                    )}
                  </p>
                  <div className="sort-controls">
                    <button
                      className="mobile-filter-button secondary-button"
                      onClick={() => setMobileFilters(!mobileFilters)}
                    >
                      <SlidersHorizontal size={15} />
                      Filtrele {activeCount > 0 && `(${activeCount})`}
                    </button>
                    <label>
                      Sırala:
                      <select
                        value={sort}
                        onChange={(e) => setSort(e.target.value)}
                        aria-label="İlanları sırala"
                      >
                        <option value="recommended">Önerilenler</option>
                        <option value="newest">En yeni</option>
                        <option value="salary">En yüksek ücret</option>
                      </select>
                    </label>
                  </div>
                </div>
                {pageJobs.length ? (
                  <div
                    className={`job-grid ${layout === "list" ? "list-view" : ""}`}
                  >
                    {pageJobs.map((job) => (
                      <JobCard
                        key={job.id}
                        job={job}
                        saved={saved.includes(job.id)}
                        onSave={toggleSave}
                        onDetails={openDetails}
                        score={
                          aiResult?.results.find((r) => r.jobId === job.id)
                            ?.score
                        }
                        list={layout === "list"}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="empty-state">
                    <span>
                      {view === "saved" ? (
                        <Bookmark size={26} />
                      ) : (
                        <Search size={26} />
                      )}
                    </span>
                    <h3>
                      {view === "saved" && !saved.length
                        ? "Güzel fırsatları biriktir."
                        : "Henüz tam bir eşleşme yok."}
                    </h3>
                    <p>
                      {view === "saved" && !saved.length
                        ? "İlanlardaki kaydet simgesine dokun, daha sonra buradan ulaş."
                        : "Aramanı veya filtrelerini değiştirerek daha fazla fırsata ulaşabilirsin."}
                    </p>
                    <button
                      className="secondary-button"
                      onClick={() => navigate("jobs")}
                    >
                      Tüm fırsatları keşfet <ArrowUpRight size={15} />
                    </button>
                  </div>
                )}
                <div className="pagination">
                  <span>
                    {filtered.length
                      ? `${(safePage - 1) * 6 + 1}–${Math.min(safePage * 6, filtered.length)}`
                      : "0"}{" "}
                    / {filtered.length} fırsat
                  </span>
                  <div>
                    <button
                      className="page-arrow"
                      aria-label="Önceki sayfa"
                      disabled={safePage === 1}
                      onClick={() => setPage(safePage - 1)}
                    >
                      <ChevronLeft size={17} />
                    </button>
                    {Array.from({ length: pageCount }, (_, i) => (
                      <button
                        className={safePage === i + 1 ? "current" : ""}
                        key={i}
                        onClick={() => setPage(i + 1)}
                        aria-label={`${i + 1}. sayfa`}
                        aria-current={safePage === i + 1 ? "page" : undefined}
                      >
                        {i + 1}
                      </button>
                    ))}
                    <button
                      className="page-arrow"
                      aria-label="Sonraki sayfa"
                      disabled={safePage === pageCount}
                      onClick={() => setPage(safePage + 1)}
                    >
                      <ChevronRight size={17} />
                    </button>
                  </div>
                </div>
                <div className="bottom-banner">
                  <span className="banner-spark">✳</span>
                  <div>
                    <strong>Doğru fırsat, seni tanımakla başlar.</strong>
                    <p>
                      Profiline yeteneklerini ekle, sana uygun ilanları keşfet.
                    </p>
                  </div>
                  <button onClick={() => setModal("profile")}>
                    Profilimi güçlendir <ArrowUpRight size={16} />
                  </button>
                </div>
              </section>
            </div>
          )}
          <footer className="footer">
            <span>
              © {new Date().getFullYear()} Kariyerly. Geleceğine bir adım daha
              yakın.
            </span>
            <div>
              <span className="demo-label">Eğitim projesi · Örnek ilanlar</span>
              <button onClick={() => setModal("help")}>
                Yardım & kullanım
              </button>
            </div>
          </footer>
        </main>
      </div>
      {modal === "profile" && (
        <Modal
          title="Profilin, hikâyenin başlangıcı."
          subtitle="Seni tanıyalım, doğru fırsatlarla buluşturalım."
          onClose={closeModal}
        >
          <ProfileForm
            profile={profile}
            busy={busy}
            onSubmit={async (value) => {
              if (
                await mutate("/profile", "PUT", value, "Profilin güncellendi.")
              ) {
                setAiResult(null);
                window.dispatchEvent(new Event("account-updated"));
                closeModal();
              }
            }}
          />
        </Modal>
      )}
      {modal === "detail" && selected && (
        <JobDetail
          job={selected}
          saved={saved.includes(selected.id)}
          application={applications.find((a) => a.jobId === selected.id)}
          onSave={toggleSave}
          onApply={async (id, note) => {
            await mutate(
              `/applications/${id}`,
              "POST",
              { note },
              "Başvurun işverene iletildi.",
            );
          }}
          onClose={closeModal}
          busy={busy}
          score={aiResult?.results.find((r) => r.jobId === selected.id)?.score}
        />
      )}
      {modal === "ai" && (
        <AiModal
          profile={profile}
          jobs={jobs}
          result={aiResult}
          loading={aiLoading}
          error={aiError}
          onRun={runAI}
          onClose={closeModal}
          onProfile={() => setModal("profile")}
          onDetails={openDetails}
        />
      )}
      {modal === "withdraw" && (
        <Modal
          title="Başvurunu geri çek?"
          subtitle={selected.title + " · " + selected.company}
          onClose={closeModal}
        >
          <p className="confirm-copy">
            Bu başvuru, notu ve değerlendirme geçmişi silinir; işverenin
            listesinden de kaldırılır. İlanı daha sonra yeniden ekleyebilirsin.
          </p>
          <div className="form-actions">
            <button className="secondary-button" onClick={closeModal}>
              Vazgeç
            </button>
            <button
              className="danger-button"
              disabled={busy}
              onClick={async () => {
                if (
                  await mutate(
                    `/applications/${selected.id}`,
                    "DELETE",
                    undefined,
                    "Başvurun geri çekildi.",
                  )
                )
                  closeModal();
              }}
            >
              Takipten kaldır
            </button>
          </div>
        </Modal>
      )}
      {modal === "help" && (
        <Modal
          title="Kariyerly ile ilk adımlar"
          subtitle="Fırsatlarını keşfet, kariyerinin kontrolünü eline al."
          onClose={closeModal}
        >
          <div className="guide-list">
            {[
              [
                Search,
                "Fırsatlarını keşfet",
                "Pozisyon, şirket ya da yetenek ara. Konum, çalışma modeli ve ücretle sonuçları daralt.",
              ],
              [
                Sparkles,
                "Yapay zekâ ile eşleş",
                "Profilini güncelle, AI eşleştirmeyi başlat. Model profilinle ilanların anlam benzerliğini hesaplar.",
              ],
              [
                Bookmark,
                "İlgini çekenleri kaydet",
                "İlan kartındaki kaydet simgesine dokun. Kaydedilenler bölümünden her zaman geri dön.",
              ],
              [
                Send,
                "Başvurularını takip et",
                "İlan detayından başvuru oluştur. İşverenin yanıtını ve değerlendirme durumunu Başvurularım bölümünden takip et.",
              ],
              [
                Plus,
                "İşverenlerle buluş",
                "Aday profilini tamamlayıp başvurunu gönder. İşverenin değerlendirmesini Başvurularım alanından takip et.",
              ],
            ].map(([Icon, title, text]) => (
              <div key={title}>
                <span>
                  <Icon size={21} />
                </span>
                <section>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </section>
              </div>
            ))}
          </div>
          <div className="demo-notice">
            Hesap tabanlı yerel kariyer uygulaması. Yeni başvurular ilanı
            yöneten işveren paneline iletilir. Örnek şirket ilanları harici
            sistemlere bağlı değildir. Verilerin bu bilgisayardaki SQLite
            veritabanında saklanır.
          </div>
          <button className="primary-button full-width" onClick={closeModal}>
            Keşfetmeye hazırım <ArrowUpRight size={16} />
          </button>
        </Modal>
      )}
      {toast && (
        <div
          className={`toast ${toast.error ? "error" : ""}`}
          role={toast.error ? "alert" : "status"}
        >
          {toast.error ? <X size={18} /> : <CheckCircle2 size={18} />}
          <span>{toast.message}</span>
          <button aria-label="Bildirimi kapat" onClick={() => setToast(null)}>
            <X size={15} />
          </button>
        </div>
      )}
    </div>
  );
}
