import { useEffect, useRef, useState } from "react";
import {
  X,
  ArrowUpRight,
  MapPin,
  BriefcaseBusiness,
  Clock3,
  Check,
  Bookmark,
  Sparkles,
  CheckCircle2,
  Plus,
  Trash2,
  Pencil,
  ArrowRight,
  LoaderCircle,
} from "lucide-react";

export const money = (n) => new Intl.NumberFormat("tr-TR").format(n);
export const timeAgo = (date) => {
  const h = Math.max(1, Math.floor((Date.now() - new Date(date)) / 3600000));
  return h < 24 ? `${h} saat önce` : `${Math.floor(h / 24)} gün önce`;
};
export function Logo({ job, large = false }) {
  return (
    <span
      className={`company-logo ${job.color} ${large ? "large" : ""}`}
      aria-hidden="true"
    >
      {job.logo === "figma" ? (
        <svg viewBox="0 0 24 36">
          <path d="M12 18a6 6 0 1 0 0-12" fill="#1abcfe" />
          <path d="M6 0a6 6 0 0 0 0 12h6V0" fill="#f24e1e" />
          <path d="M12 0h6a6 6 0 0 1 0 12h-6" fill="#ff7262" />
          <path d="M6 12a6 6 0 0 0 0 12h6V12" fill="#a259ff" />
          <path d="M6 24a6 6 0 1 0 6 6v-6" fill="#0acf83" />
        </svg>
      ) : job.logo === "spotify" ? (
        <svg viewBox="0 0 32 32">
          <circle cx="16" cy="16" r="15" fill="#1ed760" />
          <path
            d="M8 12q9-4 17 1M9 17q8-3 14 1M10 22q6-2 11 0"
            fill="none"
            stroke="#161c18"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
      ) : job.logo === "microsoft" ? (
        <span className="ms-grid">
          <i />
          <i />
          <i />
          <i />
        </span>
      ) : job.logo === "linear" ? (
        <span className="linear-mark" />
      ) : job.logo === "airbnb" ? (
        <svg viewBox="0 0 32 32">
          <path
            d="M16 5c-2 0-3 3-5 7L5 25c-2 6 6 5 11-3 5 8 13 9 11 3l-6-13c-2-4-3-7-5-7Zm0 10c-6 0-5 6 0 7 5-1 6-7 0-7Z"
            fill="none"
            stroke="white"
            strokeWidth="2"
          />
        </svg>
      ) : job.logo === "getir" ? (
        <b className="getir-text">getir</b>
      ) : job.logo === "hb" ? (
        <b className="hb-text">hb</b>
      ) : (
        job.logo
      )}
    </span>
  );
}
export function Modal({ title, subtitle, onClose, children, wide = false }) {
  const panel = useRef(null);
  const previous = useRef(document.activeElement);
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.current?.focus();
    const key = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab") {
        const nodes = panel.current.querySelectorAll(
          'button, input, select, textarea, a[href], [tabindex="0"]',
        );
        const first = nodes[0],
          last = nodes[nodes.length - 1];
        if (
          e.shiftKey &&
          (document.activeElement === first ||
            document.activeElement === panel.current)
        ) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", key);
      previous.current?.focus();
    };
  }, [onClose]);
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        className={`modal ${wide ? "wide" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        tabIndex={-1}
        ref={panel}
      >
        <header className="modal-header">
          <div>
            <h2 id="modal-title">{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button
            className="icon-button"
            onClick={onClose}
            aria-label="Pencereyi kapat"
          >
            <X size={21} />
          </button>
        </header>
        {children}
      </section>
    </div>
  );
}
export function JobCard({
  job,
  saved,
  onSave,
  onDetails,
  score,
  list = false,
}) {
  return (
    <article
      className={`job-card ${job.featured ? "featured" : ""} ${list ? "list-card" : ""}`}
    >
      <div className="job-card-top">
        <Logo job={job} />
        <span className="job-time">{timeAgo(job.createdAt)}</span>
        <button
          className={`save-button ${saved ? "is-saved" : ""}`}
          aria-label={
            saved
              ? `${job.title} kaydını kaldır`
              : `${job.title} ilanını kaydet`
          }
          aria-pressed={saved}
          onClick={() => onSave(job.id)}
        >
          <Bookmark size={19} fill={saved ? "currentColor" : "none"} />
        </button>
      </div>
      <div className="job-card-content">
        <div className="company-name">
          {job.company}
          <CheckCircle2 size={13} />
          {job.featured && <span className="featured-label">Öne çıkan</span>}
        </div>
        <button className="job-title" onClick={() => onDetails(job)}>
          {job.title}
        </button>
        <div className="job-location">
          <MapPin size={13} />
          {job.location}
          <span>·</span>
          {job.mode}
        </div>
        <div className="job-tags">
          <span>{job.type}</span>
          <span>{job.level}</span>
          {score !== undefined && (
            <span className="match-tag">
              <Sparkles size={10} />%{score} benzerlik
            </span>
          )}
        </div>
      </div>
      <div className="job-card-bottom">
        <div className="salary">
          ₺{money(job.salary)}
          <span>/ ay</span>
        </div>
        <button className="details-button" onClick={() => onDetails(job)}>
          İncele <ArrowUpRight size={14} />
        </button>
      </div>
    </article>
  );
}
export function ProfileForm({ profile, onSubmit, busy }) {
  const [value, setValue] = useState({
    ...profile,
    skills: profile.skills.join(", "),
  });
  const set = (key, v) => setValue((old) => ({ ...old, [key]: v }));
  return (
    <form
      className="stack-form"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({
          ...value,
          skills: value.skills
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
        });
      }}
    >
      <div className="profile-intro">
        <span className="avatar large-avatar">{value.name[0]}</span>
        <div>
          <strong>Bir sonraki fırsatın seni tanısın.</strong>
          <p>Profilin, yapay zekâ eşleştirmesinin temelidir.</p>
        </div>
      </div>
      <div className="form-grid">
        <label>
          Ad soyad
          <input
            required
            minLength={2}
            maxLength={60}
            value={value.name}
            onChange={(e) => set("name", e.target.value)}
          />
        </label>
        <label>
          E-posta
          <input
            type="email"
            readOnly
            required
            value={value.email}
            aria-description="Giriş e-postan bu ekrandan değiştirilemez."
          />
        </label>
        <label>
          Uzmanlık alanı
          <input
            required
            minLength={2}
            maxLength={90}
            value={value.title}
            onChange={(e) => set("title", e.target.value)}
          />
        </label>
        <label>
          Konum
          <input
            required
            minLength={2}
            maxLength={50}
            value={value.location}
            onChange={(e) => set("location", e.target.value)}
          />
        </label>
      </div>
      <label>
        Yetenekler
        <input
          required
          value={value.skills}
          onChange={(e) => set("skills", e.target.value)}
          placeholder="Figma, UI Tasarım, React"
        />
        <small>
          Yeteneklerini virgülle ayır. En fazla 20 yetenek ekleyebilirsin.
        </small>
      </label>
      <label>
        Hakkında
        <textarea
          rows={4}
          maxLength={3000}
          value={value.bio}
          onChange={(e) => set("bio", e.target.value)}
        />
      </label>
      <button className="primary-button full-width" disabled={busy}>
        {busy ? (
          <LoaderCircle size={17} className="spin" />
        ) : (
          <Check size={17} />
        )}
        Profili kaydet
      </button>
    </form>
  );
}
const emptyJob = {
  title: "",
  company: "",
  location: "İstanbul",
  type: "Tam zamanlı",
  mode: "Hibrit",
  level: "Junior",
  salary: 45000,
  skills: "",
  description: "",
};
export function JobForm({
  job,
  onSubmit,
  onCancel,
  busy,
  defaultCompany = "",
}) {
  const [v, setV] = useState(
    job
      ? { ...job, skills: job.skills.join(", ") }
      : { ...emptyJob, company: defaultCompany },
  );
  const set = (key, value) => setV((o) => ({ ...o, [key]: value }));
  return (
    <form
      className="stack-form"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({
          ...v,
          salary: Number(v.salary),
          skills: v.skills
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
        });
      }}
    >
      <div className="form-grid">
        <label>
          İlan başlığı
          <input
            required
            minLength={3}
            maxLength={90}
            value={v.title}
            onChange={(e) => set("title", e.target.value)}
          />
        </label>
        <label>
          Şirket
          <input
            required
            minLength={2}
            maxLength={60}
            value={v.company}
            onChange={(e) => set("company", e.target.value)}
          />
        </label>
        <label>
          Konum
          <input
            required
            minLength={2}
            maxLength={50}
            value={v.location}
            onChange={(e) => set("location", e.target.value)}
          />
        </label>
        <label>
          Aylık ücret (₺)
          <input
            type="number"
            min="0"
            max="1000000"
            required
            value={v.salary}
            onChange={(e) => set("salary", e.target.value)}
          />
        </label>
        {[
          [
            "type",
            "Çalışma türü",
            ["Tam zamanlı", "Yarı zamanlı", "Staj", "Sözleşmeli"],
          ],
          ["mode", "Çalışma modeli", ["Uzaktan", "Hibrit", "Ofiste"]],
          ["level", "Deneyim", ["Stajyer", "Junior", "Mid-level", "Senior"]],
        ].map(([key, label, opts]) => (
          <label key={key}>
            {label}
            <select value={v[key]} onChange={(e) => set(key, e.target.value)}>
              {opts.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <label>
        Yetenekler
        <input
          required
          value={v.skills}
          onChange={(e) => set("skills", e.target.value)}
          placeholder="React, JavaScript, CSS"
        />
      </label>
      <label>
        İş tanımı
        <textarea
          required
          minLength={20}
          maxLength={5000}
          rows={4}
          value={v.description}
          onChange={(e) => set("description", e.target.value)}
        />
      </label>
      <div className="form-actions">
        <button type="button" className="secondary-button" onClick={onCancel}>
          Vazgeç
        </button>
        <button className="primary-button" disabled={busy}>
          {busy ? (
            <LoaderCircle className="spin" size={16} />
          ) : (
            <Check size={16} />
          )}{" "}
          {job ? "Değişiklikleri kaydet" : "İlanı yayınla"}
        </button>
      </div>
    </form>
  );
}
export function JobDetail({
  job,
  saved,
  application,
  onSave,
  onApply,
  onClose,
  busy,
  score,
}) {
  const [note, setNote] = useState("");
  const [applying, setApplying] = useState(false);
  return (
    <Modal
      title="Fırsatı yakından tanı"
      subtitle="Bir sonraki adımın burada olabilir."
      onClose={onClose}
    >
      <div className="detail-heading">
        <Logo job={job} large />
        <div>
          <div className="company-name">
            {job.company}
            <CheckCircle2 size={14} />
          </div>
          <h2>{job.title}</h2>
          <p>
            <MapPin size={14} />
            {job.location} · {job.mode}
          </p>
        </div>
      </div>
      <div className="detail-facts">
        <span>
          <BriefcaseBusiness size={16} />
          {job.type}
        </span>
        <span>
          <Clock3 size={16} />
          {job.level}
        </span>
        <span>₺{money(job.salary)} / ay</span>
      </div>
      {score !== undefined && (
        <div className="detail-match">
          <Sparkles size={17} />
          <strong>%{score} semantik benzerlik</strong>
          <span>Profilinle model tarafından karşılaştırıldı.</span>
        </div>
      )}
      <div className="detail-body">
        <h3>Bu rolde neler yapacaksın?</h3>
        <p>{job.description}</p>
        <h3>Aranan yetenekler</h3>
        <div className="skill-tags">
          {job.skills.map((s) => (
            <span key={s}>{s}</span>
          ))}
        </div>
        <h3>Seni neler bekliyor?</h3>
        <ul>
          {job.benefits.map((b) => (
            <li key={b}>
              <CheckCircle2 size={15} />
              {b}
            </li>
          ))}
        </ul>
      </div>
      <div className="demo-notice">
        Başvurun bu ilanı yöneten işverenin panelinde görünür. Başvuru anındaki
        kariyer profilin ve notun paylaşılır.{" "}
        {job.ownerId == null
          ? "Bu örnek ilan platform yönetimine bağlıdır; gerçek şirkete harici gönderim yapılmaz."
          : ""}
      </div>
      {applying && !application && (
        <label className="application-note">
          Başvuru notun (isteğe bağlı)
          <textarea
            rows={3}
            maxLength={3000}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Bu rol neden ilgini çekiyor?"
          />
        </label>
      )}
      <div className="detail-actions">
        <button className="secondary-button" onClick={() => onSave(job.id)}>
          <Bookmark size={17} fill={saved ? "currentColor" : "none"} />
          {saved ? "Kaydedildi" : "Kaydet"}
        </button>
        <button
          className="primary-button"
          disabled={busy || !!application}
          onClick={() => (applying ? onApply(job.id, note) : setApplying(true))}
        >
          {busy ? (
            <LoaderCircle size={17} className="spin" />
          ) : application ? (
            <Check size={17} />
          ) : (
            <ArrowUpRight size={17} />
          )}{" "}
          {application
            ? "Başvurun iletildi"
            : applying
              ? "Başvuruyu gönder"
              : "Başvur"}
        </button>
      </div>
    </Modal>
  );
}
export function Manager({ jobs, onClose, onSave, onDelete, busy }) {
  const [editing, setEditing] = useState(null);
  const [confirm, setConfirm] = useState(null);
  return (
    <Modal
      title={
        editing
          ? editing.id
            ? "İlanı düzenle"
            : "Yeni fırsat ekle"
          : "İlan yönetimi"
      }
      subtitle="İlanlarını ekle, güncelle ve yönet."
      onClose={onClose}
      wide
    >
      {editing ? (
        <JobForm
          key={editing.id || "new"}
          job={editing.id ? editing : null}
          busy={busy}
          onCancel={() => setEditing(null)}
          onSubmit={async (data) => {
            if (await onSave(data, editing.id)) setEditing(null);
          }}
        />
      ) : (
        <>
          <div className="manager-toolbar">
            <p>{jobs.length} aktif ilan</p>
            <button className="primary-button" onClick={() => setEditing({})}>
              <Plus size={17} />
              Yeni ilan
            </button>
          </div>
          <div className="manage-list">
            {jobs.map((job) => (
              <div className="manage-row" key={job.id}>
                <Logo job={job} />
                <div>
                  <strong>{job.title}</strong>
                  <small>
                    {job.company} · {job.location}
                  </small>
                </div>
                {confirm === job.id ? (
                  <div className="delete-confirm">
                    <span>Silinsin mi?</span>
                    <button
                      className="danger-button"
                      disabled={busy}
                      onClick={async () => {
                        await onDelete(job.id);
                        setConfirm(null);
                      }}
                    >
                      Sil
                    </button>
                    <button
                      className="icon-button"
                      onClick={() => setConfirm(null)}
                      aria-label="Silmeyi iptal et"
                    >
                      <X size={17} />
                    </button>
                  </div>
                ) : (
                  <>
                    <button
                      className="icon-button"
                      onClick={() => setEditing(job)}
                      aria-label={`${job.title} düzenle`}
                    >
                      <Pencil size={17} />
                    </button>
                    <button
                      className="icon-button danger"
                      onClick={() => setConfirm(job.id)}
                      aria-label={`${job.title} sil`}
                    >
                      <Trash2 size={17} />
                    </button>
                  </>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </Modal>
  );
}
export function AiModal({
  profile,
  result,
  loading,
  error,
  onRun,
  onProfile,
  onDetails,
  jobs,
  onClose,
}) {
  return (
    <Modal
      title="Sana uygun olanı keşfet."
      subtitle="Yeteneklerinle fırsatlar arasında akıllı bir köprü."
      onClose={onClose}
      wide
    >
      <div className="ai-modal-hero">
        <span className="ai-orb">
          <Sparkles size={29} />
        </span>
        <div>
          <h3>Bir profil. Yepyeni olasılıklar.</h3>
          <p>
            Çok dilli yapay zekâ modeli, deneyimini ve yeteneklerini ilanlarla
            anlam düzeyinde karşılaştırır.
          </p>
        </div>
      </div>
      <div className="ai-profile">
        <div>
          <strong>{profile.name}</strong>
          <p>
            {profile.title} · {profile.skills.join(", ")}
          </p>
        </div>
        <button className="text-button" onClick={onProfile}>
          Profili düzenle <ArrowUpRight size={14} />
        </button>
      </div>
      {loading ? (
        <div className="ai-loading" role="status">
          <LoaderCircle className="spin" size={30} />
          <h3>Senin için fırsatları inceliyoruz…</h3>
          <p>
            İlk kullanımda model indirilir. Bu işlem bağlantına göre birkaç
            dakika sürebilir.
          </p>
        </div>
      ) : error ? (
        <div className="inline-error" role="alert">
          {error}
        </div>
      ) : result ? (
        <>
          <div className="ai-result-heading">
            <h3>Seninle en çok örtüşen fırsatlar</h3>
            <span>{result.results.length} ilan karşılaştırıldı</span>
          </div>
          <div className="ai-results">
            {result.results.slice(0, 5).map((r, i) => {
              const job = jobs.find((j) => j.id === r.jobId);
              if (!job) return null;
              return (
                <button
                  key={r.jobId}
                  className="ai-result"
                  onClick={() => onDetails(job)}
                >
                  <span className="result-rank">{i + 1}</span>
                  <Logo job={job} />
                  <div>
                    <strong>{job.title}</strong>
                    <p>
                      {job.company} · {job.location}
                    </p>
                    <small>
                      {r.common.length
                        ? `Ortak yetenekler: ${r.common.join(", ")}`
                        : "Profilin ve ilan açıklaması karşılaştırıldı."}
                    </small>
                  </div>
                  <span className="result-score">
                    %{r.score}
                    <small>benzerlik</small>
                  </span>
                  <ArrowUpRight size={18} />
                </button>
              );
            })}
          </div>
          <p className="ai-note">{result.note}</p>
        </>
      ) : null}
      <button
        className="primary-button full-width"
        disabled={loading}
        onClick={onRun}
      >
        <Sparkles size={17} />
        {result ? "Eşleştirmeyi yenile" : "Bana uygun fırsatları bul"}
      </button>
      <p className="privacy-note">
        <CheckCircle2 size={13} /> Profilin dışarı gönderilmez. Model bu
        bilgisayarda çalışır.
      </p>
    </Modal>
  );
}
