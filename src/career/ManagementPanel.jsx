import { useEffect, useRef, useState } from "react";
import {
  BriefcaseBusiness,
  Users,
  FileText,
  LayoutDashboard,
  Building2,
  Mail,
  Plus,
  Pencil,
  Trash2,
  ArrowLeft,
  LogOut,
  Menu,
  X,
  RefreshCw,
  Eye,
} from "lucide-react";
import { JobForm } from "../components.jsx";
import Brand from "../site/Brand.jsx";
import AccountMenu from "../site/AccountMenu.jsx";
import ThemeToggle from "../site/ThemeToggle.jsx";
import { AdminConversation, AdminPresence } from "../admin/SupportDesk.jsx";
import adminStyle from "../admin/admin.css?url";
import "./management.css";
const statuses = ["Başvuruldu", "İnceleniyor", "Mülakat", "Teklif", "Olumsuz"];
const date = (s) => (s ? new Date(s).toLocaleDateString("tr-TR") : "—");
async function api(path, method = "GET", body) {
  const r = await fetch("/api/" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const d = await r.json();
  if (r.status === 401) window.dispatchEvent(new Event("session-expired"));
  if (!r.ok) throw Error(d.error || d.message || "İşlem tamamlanamadı.");
  return d;
}
function Dialog({ title, onClose, children, error }) {
  const panel = useRef(null);
  useEffect(() => {
    const previous = document.activeElement;
    panel.current?.focus();
    const key = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab") {
        const nodes = [
          ...panel.current.querySelectorAll("button,input,textarea,select,a"),
        ].filter((x) => !x.disabled && x.getClientRects().length);
        if (
          e.shiftKey &&
          (document.activeElement === nodes[0] ||
            document.activeElement === panel.current)
        ) {
          e.preventDefault();
          nodes.at(-1)?.focus();
        } else if (!e.shiftKey && document.activeElement === nodes.at(-1)) {
          e.preventDefault();
          nodes[0]?.focus();
        }
      }
    };
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("keydown", key);
      previous?.focus();
    };
  }, []);
  return (
    <div
      className="ka-overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        className="ka-dialog"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        ref={panel}
        tabIndex={-1}
      >
        <header>
          <h2>{title}</h2>
          <button className="btn ka-icon" onClick={onClose} aria-label="Kapat">
            <X size={20} />
          </button>
        </header>
        <div className="ka-form-body">
          {error && (
            <p className="ka-error" role="alert">
              {error}
            </p>
          )}
          {children}
        </div>
      </section>
    </div>
  );
}
export default function ManagementPanel({
  user,
  onNavigate,
  onBack,
  onLogout,
  initialPage = "overview",
  openJob = false,
}) {
  const admin = user.role === "admin",
    [page, setPage] = useState(initialPage),
    [mobile, setMobile] = useState(false),
    [ready, setReady] = useState(false),
    [styleError, setStyleError] = useState(false),
    [data, setData] = useState({}),
    [jobs, setJobs] = useState([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [search, setSearch] = useState(""),
    [filter, setFilter] = useState("all"),
    [dialog, setDialog] = useState(openJob ? { type: "job", job: null } : null),
    [busy, setBusy] = useState(false),
    [company, setCompany] = useState(null),
    [evaluation, setEvaluation] = useState({
      status: "İnceleniyor",
      message: "",
    });
  const loadSequence = useRef(0);
  const nav = [
    ["overview", "Genel bakış", LayoutDashboard],
    ["jobs", admin ? "Tüm ilanlar" : "İlanlarım", BriefcaseBusiness],
    ["applications", admin ? "Tüm başvurular" : "Gelen başvurular", FileText],
    ...(!admin
      ? [["company", "Şirket profili", Building2]]
      : [
          ["users", "Kullanıcılar", Users],
          ["messages", "Mesajlar", Mail],
        ]),
  ];
  useEffect(() => {
    let active = true,
      count = 0;
    const links = ["/vendor/adminkit.css", adminStyle].map((href) => {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = href;
      link.onload = () => {
        if (active && ++count === 2) setReady(true);
      };
      link.onerror = () => {
        if (active) setStyleError(true);
      };
      document.head.append(link);
      return link;
    });
    document.body.classList.add("kariyer-admin-body");
    return () => {
      active = false;
      links.forEach((x) => x.remove());
      document.body.classList.remove("kariyer-admin-body");
    };
  }, []);
  async function load(quiet = false) {
    const sequence = ++loadSequence.current;
    if (!quiet) setLoading(true);
    try {
      const [j, d] = await Promise.all([
        api("employer/jobs"),
        api(
          page === "overview"
            ? admin
              ? "admin/career/overview"
              : "employer/overview"
            : page === "users"
              ? "admin/career/users"
              : page === "messages"
                ? "admin/messages"
                : page === "company"
                  ? "employer/company"
                  : page === "applications"
                    ? "employer/applications"
                    : "employer/jobs",
        ),
      ]);
      if (sequence !== loadSequence.current) return;
      setJobs(j.jobs);
      setData(d);
      if (page === "company" && !quiet) setCompany(d.company);
      setError("");
    } catch (e) {
      if (sequence === loadSequence.current) setError(e.message);
    } finally {
      if (!quiet && sequence === loadSequence.current) setLoading(false);
    }
  }
  useEffect(() => {
    let active = true;
    setSearch("");
    setFilter("all");
    load();
    const interval = setInterval(() => {
      if (
        active &&
        document.visibilityState === "visible" &&
        page !== "company"
      )
        load(true);
    }, 10000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [page]);
  async function act(fn) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await fn();
      setNotice(result?.warning || "Değişiklik kaydedildi.");
      await load(true);
      return true;
    } catch (e) {
      setError(e.message);
      return false;
    } finally {
      setBusy(false);
    }
  }
  const go = (key) => {
    if (key === page) return;
    ++loadSequence.current;
    setData({});
    setLoading(true);
    setPage(key);
    setMobile(false);
    setNotice("");
  };
  const normalized = (s) =>
    JSON.stringify(s)
      .toLocaleLowerCase("tr-TR")
      .includes(search.toLocaleLowerCase("tr-TR"));
  const collection =
    page === "jobs"
      ? jobs
      : page === "applications"
        ? data.applications || []
        : page === "users"
          ? data.users || []
          : data.messages || [];
  const rows = (Array.isArray(collection) ? collection : [])
    .filter(normalized)
    .filter(
      (x) =>
        filter === "all" ||
        (page === "applications"
          ? x.status === filter
          : page === "jobs"
            ? (x.publicationStatus || "Yayında") === filter
            : page === "users"
              ? x.accountType === filter
              : x.status === filter),
    );
  const badge = (s) => (
    <span
      className={
        "ka-badge " +
        (["Yayında", "Teklif", "admin"].includes(s)
          ? "good"
          : s === "Olumsuz" || s === "Kapalı"
            ? "bad"
            : "")
      }
    >
      {s}
    </span>
  );
  if (!ready)
    return (
      <main className="boot-screen">
        <Brand />
        <p role={styleError ? "alert" : "status"}>
          {styleError
            ? "Panel stilleri yüklenemedi. Sayfayı yenileyebilirsin."
            : "Kariyer yönetimi hazırlanıyor…"}
        </p>
      </main>
    );
  return (
    <div className="kariyer-admin">
      <div className="career-management">
        <aside className={"sidebar " + (mobile ? "career-sidebar-open" : "")}>
          <div className="sidebar-content">
            <a
              href="#ana-sayfa"
              className="career-management-brand"
              onClick={(e) => {
                e.preventDefault();
                onBack();
              }}
            >
              <Brand />
            </a>
            <div className="career-workspace-label">
              <Building2 size={18} />
              <span>
                {admin
                  ? "Platform yönetimi"
                  : user.companyName || "İşveren alanı"}
                <small>
                  {admin ? "Kariyerly yöneticisi" : "İşveren hesabı"}
                </small>
              </span>
            </div>
            <nav aria-label="Yönetim gezinmesi">
              {nav.map(([key, label, Icon]) => (
                <button
                  key={key}
                  className={"sidebar-link " + (page === key ? "active" : "")}
                  onClick={() => go(key)}
                >
                  <Icon size={19} />
                  {label}
                </button>
              ))}
            </nav>
            <div className="career-sidebar-bottom">
              <button className="sidebar-link" onClick={onBack}>
                <ArrowLeft size={18} />
                Siteye dön
              </button>
              <button className="sidebar-link" onClick={onLogout}>
                <LogOut size={18} />
                Çıkış yap
              </button>
            </div>
          </div>
        </aside>
        {mobile && (
          <button
            className="career-panel-backdrop"
            aria-label="Menüyü kapat"
            onClick={() => setMobile(false)}
          />
        )}
        <main className="main">
          <header className="ka-topbar">
            <button
              className="career-mobile-toggle"
              aria-label={mobile ? "Menüyü kapat" : "Menüyü aç"}
              onClick={() => setMobile(!mobile)}
            >
              {mobile ? <X /> : <Menu />}
            </button>
            <span>
              Kariyer alanı / <b>{nav.find((n) => n[0] === page)?.[1]}</b>
            </span>
            <ThemeToggle />
            <AccountMenu
              user={user}
              onNavigate={onNavigate}
              onLogout={onLogout}
            />
          </header>
          <div className="content">
            <div className="ka-page-heading">
              <div>
                <p className="ka-eyebrow">
                  {admin ? "PLATFORM YÖNETİMİ" : "İŞVEREN ÇALIŞMA ALANI"}
                </p>
                <h1>{nav.find((n) => n[0] === page)?.[1]}</h1>
                <p>
                  {page === "applications"
                    ? "Başvuran adayları incele, değerlendirmeyi adayın hesabına ilet."
                    : page === "jobs"
                      ? "İlanlarını yayınla, düzenle ve başvuru kabulünü yönet."
                      : "Kariyer süreçlerin tek bir yerde."}
                </p>
              </div>
              <div className="ka-actions">
                <button className="btn ka-secondary" onClick={() => load()}>
                  <RefreshCw size={16} /> Yenile
                </button>
                {page === "jobs" && (
                  <button
                    className="btn ka-primary"
                    onClick={() => setDialog({ type: "job", job: null })}
                  >
                    <Plus size={17} /> İlan oluştur
                  </button>
                )}
              </div>
            </div>
            {error && !dialog && (
              <p className="ka-error" role="alert">
                {error}
              </p>
            )}
            {notice && (
              <p className="ka-notice" role="status">
                {notice}
              </p>
            )}
            {loading ? (
              <p className="ka-loading" role="status">
                Veriler yükleniyor…
              </p>
            ) : page === "overview" ? (
              <>
                <div className="ka-kpis">
                  {(admin
                    ? [
                        ["Toplam hesap", data.users],
                        ["İş arayan", data.candidates],
                        ["İşveren", data.employers],
                        ["İlan", data.jobs],
                        ["Başvuru", data.applications],
                        ["Yeni mesaj", data.messages],
                      ]
                    : [
                        ["İlanlarım", data.jobCount],
                        ["Yayındaki ilanlar", data.openCount],
                        ["Gelen başvuru", data.applicationCount],
                        ["Yeni başvuru", data.newCount],
                      ]
                  ).map(([label, value]) => (
                    <div className="ka-kpi" key={label}>
                      <span>{label}</span>
                      <strong>{value || 0}</strong>
                    </div>
                  ))}
                </div>
                <section className="card career-panel-intro">
                  <h2>
                    {admin
                      ? "Adaylar ve işverenler arasında güvenilir bir süreç."
                      : "Doğru adayla bir sonraki adımı at."}
                  </h2>
                  <p>
                    {admin
                      ? "İlanları, hesap türlerini, başvuruları ve destek görüşmelerini buradan yönet."
                      : "Şirket profilini tamamla, ilanını yayınla ve başvurularını değerlendir. Verdiğin durum ve mesajlar adayların hesaplarında görünür."}
                  </p>
                  <div className="career-panel-actions">
                    <button
                      className="btn ka-primary"
                      onClick={() => go("jobs")}
                    >
                      İlanları yönet
                    </button>
                    <button
                      className="btn ka-secondary"
                      onClick={() => go("applications")}
                    >
                      Başvuruları incele
                    </button>
                  </div>
                </section>
              </>
            ) : page === "company" && company ? (
              <section className="card career-company">
                <h2>Şirket bilgilerin</h2>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    act(async () => {
                      const r = await api("employer/company", "PUT", company);
                      window.dispatchEvent(new Event("account-updated"));
                      return r;
                    });
                  }}
                >
                  {[
                    ["companyName", "Şirket adı"],
                    ["location", "Şehir"],
                    ["website", "Web sitesi"],
                  ].map(([key, label]) => (
                    <label className="ka-field" key={key}>
                      {label}
                      <input
                        className="form-control"
                        value={company[key]}
                        required={key === "companyName"}
                        type={key === "website" ? "url" : "text"}
                        maxLength={key === "website" ? 250 : 90}
                        onChange={(e) =>
                          setCompany({ ...company, [key]: e.target.value })
                        }
                      />
                    </label>
                  ))}
                  <label className="ka-field">
                    Şirket hakkında
                    <textarea
                      className="form-control"
                      rows={5}
                      maxLength={3000}
                      value={company.description}
                      onChange={(e) =>
                        setCompany({ ...company, description: e.target.value })
                      }
                    />
                  </label>
                  <button className="btn ka-primary" disabled={busy}>
                    Şirket profilini kaydet
                  </button>
                </form>
              </section>
            ) : (
              <section className="card">
                <div className="career-table-tools">
                  <label>
                    Listede ara
                    <input
                      className="form-control"
                      placeholder="Ad, ilan veya anahtar kelime"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </label>
                  <label>
                    Filtre
                    <select
                      className="form-select"
                      value={filter}
                      onChange={(e) => setFilter(e.target.value)}
                    >
                      <option value="all">Tümü</option>
                      {(page === "applications"
                        ? statuses
                        : page === "jobs"
                          ? ["Yayında", "Kapalı"]
                          : page === "users"
                            ? ["candidate", "employer"]
                            : ["Yeni", "Okundu"]
                      ).map((s) => (
                        <option key={s} value={s}>
                          {s === "candidate"
                            ? "İş arayan"
                            : s === "employer"
                              ? "İşveren"
                              : s}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                {page === "messages" && <AdminPresence />}
                <div className="ka-table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        {(page === "jobs"
                          ? ["İlan", "Çalışma", "Başvuru", "Durum", "İşlemler"]
                          : page === "applications"
                            ? ["Aday", "İlan", "Tarih", "Durum", "İşlemler"]
                            : page === "users"
                              ? ["Hesap", "Tür", "Şirket", "Tarih"]
                              : [
                                  "Gönderen",
                                  "Konu",
                                  "Durum",
                                  "Tarih",
                                  "İşlemler",
                                ]
                        ).map((t) => (
                          <th key={t}>{t}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((row) =>
                        page === "jobs" ? (
                          <tr key={row.id}>
                            <td>
                              <strong>{row.title}</strong>
                              <small>
                                {row.company} · {row.location}
                              </small>
                            </td>
                            <td>
                              {row.type}
                              <small>{row.mode}</small>
                            </td>
                            <td>
                              <button
                                className="btn ka-secondary"
                                onClick={() => {
                                  go("applications");
                                }}
                              >
                                {row.applicationCount} başvuru
                              </button>
                            </td>
                            <td>{badge(row.publicationStatus || "Yayında")}</td>
                            <td>
                              <div className="career-row-actions">
                                <button
                                  className="btn ka-icon"
                                  aria-label={row.title + " düzenle"}
                                  onClick={() =>
                                    setDialog({ type: "job", job: row })
                                  }
                                >
                                  <Pencil size={16} />
                                </button>
                                <button
                                  className="btn ka-secondary"
                                  disabled={busy}
                                  onClick={() =>
                                    act(() =>
                                      api(
                                        "employer/jobs/" + row.id + "/status",
                                        "PATCH",
                                        {
                                          status:
                                            row.publicationStatus === "Kapalı"
                                              ? "Yayında"
                                              : "Kapalı",
                                        },
                                      ),
                                    )
                                  }
                                >
                                  {row.publicationStatus === "Kapalı"
                                    ? "Yayına al"
                                    : "Başvuruyu kapat"}
                                </button>
                                <button
                                  className="btn ka-icon"
                                  aria-label={row.title + " sil"}
                                  onClick={() =>
                                    setDialog({ type: "delete", job: row })
                                  }
                                >
                                  <Trash2 size={16} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ) : page === "applications" ? (
                          <tr key={row.userId + "-" + row.jobId}>
                            <td>
                              <strong>{row.name}</strong>
                              <small>{row.profile.title || row.email}</small>
                            </td>
                            <td>
                              {row.jobTitle}
                              <small>{row.company}</small>
                            </td>
                            <td>{date(row.createdAt)}</td>
                            <td>{badge(row.status)}</td>
                            <td>
                              <button
                                className="btn ka-secondary"
                                onClick={() => {
                                  setDialog({
                                    type: "application",
                                    application: row,
                                  });
                                  setEvaluation({
                                    status: row.status,
                                    message: row.employerMessage || "",
                                  });
                                }}
                              >
                                <Eye size={16} /> Adayı incele
                              </button>
                            </td>
                          </tr>
                        ) : page === "users" ? (
                          <tr key={row.id}>
                            <td>
                              <strong>{row.name}</strong>
                              <small>
                                @{row.username} · {row.email}
                              </small>
                            </td>
                            <td>
                              {row.role === "admin"
                                ? "Yönetici"
                                : row.accountType === "employer"
                                  ? "İşveren"
                                  : "İş arayan"}
                            </td>
                            <td>{row.companyName || "—"}</td>
                            <td>{date(row.createdAt)}</td>
                          </tr>
                        ) : (
                          <tr key={row.id}>
                            <td>
                              {row.userName}
                              <small>{row.email}</small>
                            </td>
                            <td>{row.subject}</td>
                            <td>{badge(row.status)}</td>
                            <td>{date(row.createdAt)}</td>
                            <td>
                              <button
                                className="btn ka-secondary"
                                onClick={() =>
                                  setDialog({ type: "message", message: row })
                                }
                              >
                                Mesajı aç
                              </button>
                            </td>
                          </tr>
                        ),
                      )}
                    </tbody>
                  </table>
                  {!rows.length && (
                    <p className="ka-empty">Bu görünümde kayıt bulunmuyor.</p>
                  )}
                </div>
              </section>
            )}
            <footer className="ka-footer">
              Kariyerly · Adaylar ve işverenler için kariyer platformu
            </footer>
          </div>
        </main>
      </div>
      {dialog?.type === "job" && (
        <Dialog
          error={error}
          title={dialog.job ? "İlanı düzenle" : "Yeni ilan oluştur"}
          onClose={() => !busy && setDialog(null)}
        >
          <JobForm
            key={dialog.job?.id || "new"}
            job={dialog.job}
            defaultCompany={user.companyName || ""}
            busy={busy}
            onCancel={() => setDialog(null)}
            onSubmit={async (value) => {
              if (
                await act(() =>
                  api(
                    dialog.job ? "jobs/" + dialog.job.id : "jobs",
                    dialog.job ? "PATCH" : "POST",
                    value,
                  ),
                )
              )
                setDialog(null);
            }}
          />
        </Dialog>
      )}
      {dialog?.type === "delete" && (
        <Dialog title="İlanı sil" onClose={() => !busy && setDialog(null)}>
          <p>
            <strong>{dialog.job.title}</strong> ilanı ve ilişkili başvuru
            kayıtları silinecek. İlanı yalnızca başvurulara kapatmak istiyorsan
            Vazgeç seçeneğini kullan.
          </p>
          <div className="career-panel-actions">
            <button
              className="btn ka-secondary"
              onClick={() => setDialog(null)}
            >
              Vazgeç
            </button>
            <button
              className="btn ka-danger"
              disabled={busy}
              onClick={async () => {
                if (await act(() => api("jobs/" + dialog.job.id, "DELETE")))
                  setDialog(null);
              }}
            >
              İlanı sil
            </button>
          </div>
        </Dialog>
      )}
      {dialog?.type === "application" && (
        <Dialog
          error={error}
          title={dialog.application.name + " — Başvuru değerlendirmesi"}
          onClose={() => !busy && setDialog(null)}
        >
          <div className="career-candidate-summary">
            <strong>{dialog.application.name}</strong>
            <p>{dialog.application.profile.title}</p>
            <a href={"mailto:" + dialog.application.email}>
              {dialog.application.email}
            </a>
            <p>{dialog.application.profile.location}</p>
            <p>
              {dialog.application.profile.bio || "Aday açıklama eklememiş."}
            </p>
            <div className="skill-tags">
              {dialog.application.profile.skills.map((s) => (
                <span key={s}>{s}</span>
              ))}
            </div>
            <h3>{dialog.application.jobTitle}</h3>
            <p>
              <b>Başvuru notu:</b>{" "}
              {dialog.application.note || "Not eklenmemiş."}
            </p>
            <small>Başvuru anındaki profil bilgileri gösteriliyor.</small>
          </div>
          <form
            className="career-evaluation"
            onSubmit={async (e) => {
              e.preventDefault();
              const a = dialog.application;
              if (
                await act(() =>
                  api(
                    "employer/jobs/" + a.jobId + "/applications/" + a.userId,
                    "PATCH",
                    evaluation,
                  ),
                )
              )
                setDialog(null);
            }}
          >
            <label className="ka-field">
              Başvuru durumu
              <select
                className="form-select"
                value={evaluation.status}
                onChange={(e) =>
                  setEvaluation({ ...evaluation, status: e.target.value })
                }
              >
                {statuses.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label className="ka-field">
              Adaya mesajın
              <textarea
                className="form-control"
                rows={3}
                value={evaluation.message}
                maxLength={2000}
                onChange={(e) =>
                  setEvaluation({ ...evaluation, message: e.target.value })
                }
              />
            </label>
            <p className="career-panel-note">
              Durum ve mesaj adayın Başvurularım alanında gösterilir.
            </p>
            <button className="btn ka-primary" disabled={busy}>
              Değerlendirmeyi kaydet
            </button>
          </form>
        </Dialog>
      )}
      {dialog?.type === "message" && (
        <Dialog title={dialog.message.subject} onClose={() => setDialog(null)}>
          <p>
            <strong>{dialog.message.userName}</strong> · {dialog.message.email}
          </p>
          <p className="career-message-body">{dialog.message.message}</p>
          <AdminConversation
            id={dialog.message.id}
            onReply={() => load(true)}
          />
          <button
            className="btn ka-secondary"
            onClick={async () => {
              const status =
                dialog.message.status === "Yeni" ? "Okundu" : "Yeni";
              if (
                await act(() =>
                  api("admin/messages/" + dialog.message.id, "PATCH", {
                    status,
                  }),
                )
              )
                setDialog({
                  ...dialog,
                  message: { ...dialog.message, status },
                });
            }}
          >
            Okundu / yeni durumunu değiştir
          </button>
        </Dialog>
      )}
    </div>
  );
}
