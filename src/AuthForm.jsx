import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Check,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  Mail,
  UserRound,
} from "lucide-react";
export default function AuthForm({
  mode,
  onSwitch,
  onSuccess,
  initialAccountType = "candidate",
}) {
  const [accountType, setAccountType] = useState(initialAccountType),
    [companyName, setCompanyName] = useState("");
  const register = mode === "register";
  const admin = mode === "admin-login";
  const [name, setName] = useState(""),
    [email, setEmail] = useState(""),
    [username, setUsername] = useState(""),
    [password, setPassword] = useState(""),
    [confirm, setConfirm] = useState(""),
    [visible, setVisible] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const errorRef = useRef(null);
  useEffect(() => {
    setError("");
    setPassword("");
    setConfirm("");
    setVisible(false);
  }, [mode]);
  useEffect(() => {
    if (error) errorRef.current?.focus();
  }, [error]);
  async function submit(e) {
    e.preventDefault();
    setError("");
    if (register && password !== confirm) {
      setError("Şifrelerin birbiriyle aynı olmalı.");
      return;
    }
    setBusy(true);
    try {
      const r = await fetch(`/api/auth/${register ? "register" : "login"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          password,
          ...(register
            ? {
                name,
                email,
                accountType,
                ...(accountType === "employer" ? { companyName } : {}),
                ...(username.trim() ? { username: username.trim() } : {}),
              }
            : { identifier: email }),
          ...(admin ? { admin: true } : {}),
        }),
      });
      const result = await r.json();
      if (!r.ok) throw Error(result.error || "İşlem tamamlanamadı.");
      onSuccess(result.user, result.exportWarning);
    } catch (e) {
      setError(
        e instanceof TypeError
          ? "Sunucuya ulaşılamıyor. Bağlantını kontrol edip yeniden dene."
          : e.message,
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="auth-layout">
      <aside className="auth-story">
        <span className="auth-story-mark">✳</span>
        <h2>
          Bir fırsat,
          <br />
          her şeyi
          <br />
          değiştirebilir.
        </h2>
        <p>
          Kendini anlat. Yeteneklerini keşfet.
          <br />
          Kariyerinde yeni bir sayfa aç.
        </p>
        <div className="auth-story-bottom">
          <span>
            <LockKeyhole size={19} />
          </span>
          <div>
            <strong>Sana ait bir alan.</strong>
            <p>Profilin, kaydettiklerin ve başvuruların hesabına özel.</p>
          </div>
        </div>
      </aside>
      <section className="auth-form-panel">
        <button
          className="back-home"
          disabled={busy}
          onClick={() => onSwitch("home")}
        >
          ← Ana sayfaya dön
        </button>
        <h1 id="public-heading" tabIndex={-1}>
          {admin
            ? "Yönetici girişi"
            : register
              ? "Hikâyen burada başlıyor."
              : "Yeniden merhaba."}
        </h1>
        <p>
          {admin
            ? "İlanları, aday ve işveren hesaplarını, başvuruları ve destek görüşmelerini yönet."
            : register
              ? "Bir hesap oluştur, bir sonraki adımını birlikte bulalım."
              : "Kullanıcı adın veya kayıtlı e-posta adresinle giriş yap."}
        </p>
        <div
          className="auth-mode-tabs"
          style={admin ? { display: "none" } : undefined}
          role="group"
          aria-label="Hesap işlemi"
        >
          <button
            disabled={busy}
            aria-pressed={!register}
            className={!register ? "active" : ""}
            onClick={() => onSwitch("login")}
          >
            Giriş yap
          </button>
          <button
            disabled={busy}
            aria-pressed={register}
            className={register ? "active" : ""}
            onClick={() => onSwitch("register")}
          >
            Hesap oluştur
          </button>
        </div>
        <form className="stack-form" onSubmit={submit}>
          {register && (
            <fieldset className="account-type-choice">
              <legend>Hesap türün</legend>
              <label>
                <input
                  type="radio"
                  name="accountType"
                  value="candidate"
                  checked={accountType === "candidate"}
                  onChange={() => setAccountType("candidate")}
                />
                İş arıyorum<span>Profil oluştur, ilanlara başvur.</span>
              </label>
              <label>
                <input
                  type="radio"
                  name="accountType"
                  value="employer"
                  checked={accountType === "employer"}
                  onChange={() => setAccountType("employer")}
                />
                İşverenim<span>İlan yayınla, adayları değerlendir.</span>
              </label>
            </fieldset>
          )}
          {error && (
            <div
              className="auth-error"
              role="alert"
              tabIndex={-1}
              ref={errorRef}
            >
              {error}
            </div>
          )}
          {register && (
            <label>
              Ad soyad
              <div className="auth-input">
                <UserRound size={17} />
                <input
                  required
                  autoComplete="name"
                  minLength={2}
                  maxLength={60}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Adın ve soyadın"
                  disabled={busy}
                />
              </div>
            </label>
          )}
          {register && accountType === "employer" && (
            <label>
              Şirket adı
              <div className="auth-input">
                <input
                  required
                  minLength={2}
                  maxLength={90}
                  autoComplete="organization"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                />
              </div>
            </label>
          )}
          <label>
            {register ? "E-posta adresi" : "E-posta veya kullanıcı adı"}
            <div className="auth-input">
              <Mail size={17} />
              <input
                required
                type={register ? "email" : "text"}
                autoComplete={register ? "email" : "username"}
                maxLength={120}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={
                  register
                    ? "ornek@eposta.com"
                    : "Kullanıcı adın veya e-posta adresin"
                }
                disabled={busy}
              />
            </div>
          </label>
          {register && (
            <label>
              Kullanıcı adı (isteğe bağlı)
              <div className="auth-input">
                <UserRound size={17} />
                <input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  autoComplete="username"
                  minLength={3}
                  maxLength={32}
                  placeholder="Örn. sedos12"
                  disabled={busy}
                />
              </div>
              <small>
                3–32 karakter; İngilizce harf, rakam, nokta, alt çizgi veya
                tire.
              </small>
            </label>
          )}
          <label>
            Şifre
            <div className="auth-input">
              <LockKeyhole size={17} />
              <input
                required
                type={visible ? "text" : "password"}
                aria-label="Şifre"
                autoComplete={register ? "new-password" : "current-password"}
                minLength={register ? 10 : 1}
                maxLength={128}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={register ? "En az 10 karakter" : "Şifreni gir"}
                disabled={busy}
              />
              <button
                type="button"
                disabled={busy}
                aria-label={visible ? "Şifreyi gizle" : "Şifreyi göster"}
                onClick={() => setVisible(!visible)}
              >
                {visible ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
            {register && (
              <small>
                En az 10 karakter. Güçlü ve benzersiz bir şifre seç.
              </small>
            )}
          </label>
          {register && (
            <label>
              Şifreyi tekrar gir
              <div className="auth-input">
                <Check size={17} />
                <input
                  required
                  type={visible ? "text" : "password"}
                  autoComplete="new-password"
                  minLength={10}
                  maxLength={128}
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="Şifreni tekrar gir"
                  disabled={busy}
                />
              </div>
            </label>
          )}
          <button className="primary-button auth-submit" disabled={busy}>
            {busy ? (
              <LoaderCircle className="spin" size={18} />
            ) : (
              <ArrowUpRight size={18} />
            )}{" "}
            {busy
              ? "Lütfen bekle…"
              : register
                ? "Hesabımı oluştur"
                : "Giriş yap"}
          </button>
        </form>
        <p className="auth-footnote">
          <LockKeyhole size={13} />
          {register
            ? "Kayıt tamamlandığında hesabın otomatik açılır."
            : "Bu cihazda oturumun 7 gün boyunca açık kalır."}
        </p>
      </section>
    </main>
  );
}
