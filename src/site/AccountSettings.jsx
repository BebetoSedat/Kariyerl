import { useState } from "react";
import AvatarUploader from "./AvatarUploader.jsx";
import { useTheme, setTheme } from "./theme.js";
export default function AccountSettings({ user, onNavigate }) {
  const theme = useTheme();
  const [currentPassword, setCurrent] = useState(""),
    [password, setPassword] = useState(""),
    [confirm, setConfirm] = useState(""),
    [busy, setBusy] = useState(false),
    [feedback, setFeedback] = useState(null);
  async function save(e) {
    e.preventDefault();
    setFeedback(null);
    if (password !== confirm) {
      setFeedback({
        error: true,
        text: "Yeni şifreler birbiriyle eşleşmiyor.",
      });
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/auth/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, password }),
      });
      const d = await res.json();
      if (res.status === 401)
        window.dispatchEvent(new Event("session-expired"));
      if (!res.ok) throw Error(d.error || "Şifre değiştirilemedi.");
      setCurrent("");
      setPassword("");
      setConfirm("");
      setFeedback({
        text:
          d.warning ||
          "Şifren güncellendi. Diğer cihazlardaki oturumların kapatıldı.",
      });
    } catch (e) {
      setFeedback({ error: true, text: e.message });
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="account-settings">
      <h1>Hesap ayarları</h1>
      <p className="account-settings-lead">
        Hesabını tanı, profilini ve güvenliğini yönet.
      </p>
      <div className="account-settings-grid">
        <section className="account-settings-card">
          <h2>Hesap bilgilerin</h2>
          <AvatarUploader user={user} />
          <dl>
            {[
              ["Ad soyad", user.name],
              ["Kullanıcı adı", "@" + user.username],
              ["E-posta", user.email],
              [
                "Hesap türü",
                user.role === "admin"
                  ? "Yönetici"
                  : user.accountType === "employer"
                    ? "İşveren"
                    : "İş arayan",
              ],
            ].map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <button
            onClick={() =>
              onNavigate(
                user.accountType === "employer" ? "company" : "profile",
              )
            }
          >
            {user.accountType === "employer"
              ? "Şirket profilini düzenle"
              : "Kariyer profilini düzenle"}
          </button>
          <p>Kullanıcı adın, profilinde görünen adından bağımsızdır.</p>
          <div className="theme-settings">
            <h3>Görünüm</h3>
            <div role="group" aria-label="Tema seçimi">
              <button
                type="button"
                aria-pressed={theme === "light"}
                onClick={() => setTheme("light")}
              >
                Açık tema
              </button>
              <button
                type="button"
                aria-pressed={theme === "dark"}
                onClick={() => setTheme("dark")}
              >
                Koyu tema
              </button>
            </div>
            <p>Tercihin bu tarayıcıda saklanır.</p>
          </div>
        </section>
        <section className="account-settings-card">
          <h2>Şifreni değiştir</h2>
          <form onSubmit={save}>
            <label>
              Mevcut şifre
              <input
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrent(e.target.value)}
                required
                maxLength={128}
              />
            </label>
            <label>
              Yeni şifre
              <input
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={10}
                maxLength={128}
              />
            </label>
            <label>
              Yeni şifre tekrar
              <input
                type="password"
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                required
                minLength={10}
                maxLength={128}
              />
            </label>
            <p>
              En az 10 karakter kullan. Şifre değişince bu oturum açık kalır,
              diğer oturumların kapatılır.
            </p>
            {feedback && (
              <p
                role={feedback.error ? "alert" : "status"}
                className={
                  "account-settings-feedback " + (feedback.error ? "error" : "")
                }
              >
                {feedback.text}
              </p>
            )}
            <button disabled={busy}>
              {busy ? "Kaydediliyor…" : "Şifreyi güncelle"}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
