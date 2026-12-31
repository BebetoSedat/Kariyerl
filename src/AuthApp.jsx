import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { LoaderCircle, LockKeyhole, ArrowLeft } from "lucide-react";
import AuthForm from "./AuthForm.jsx";
import Brand from "./site/Brand.jsx";
import AccountSettings from "./site/AccountSettings.jsx";
import SupportWidget from "./site/SupportWidget.jsx";
import PageEffects from "./site/PageEffects.jsx";
import CareerSite, { CareerRibbon } from "./site/CareerSite.jsx";
import {
  readRoute,
  hashFor,
  protectedPages,
  publicPages,
} from "./navigation.js";
import "./auth.css";
const Dashboard = lazy(() => import("./App.jsx"));
const ManagementPanel = lazy(() => import("./career/ManagementPanel.jsx"));
const Loading = () => (
  <div className="boot-screen">
    <span className="brand">
      <Brand />
    </span>
    <LoaderCircle className="spin" aria-label="Sayfa hazırlanıyor" />
    <p>Bir sonraki adımın hazırlanıyor…</p>
  </div>
);
const titles = {
  home: "Geleceğine bir adım daha yakın",
  jobs: "İş ilanları",
  internships: "Staj fırsatları",
  career: "Kariyer alanım",
  profile: "Profilim",
  settings: "Hesap ayarları",
  saved: "Kaydedilen ilanlar",
  applications: "Başvurularım",
  employer: "İşveren paneli",
  "employer-jobs": "İlanlarım",
  "employer-applications": "Gelen başvurular",
  company: "Şirket profili",
  guide: "Kariyer rehberi",
  about: "Hakkımızda",
  contact: "İletişim",
  employers: "İşverenler",
  faq: "Sıkça sorulan sorular",
  privacy: "Gizlilik",
  terms: "Kullanım koşulları",
  login: "Giriş yap",
  register: "Hesap oluştur",
  admin: "Yönetim paneli",
  "admin-login": "Yönetici girişi",
};
function PortalContent({ onAccount }) {
  const [user, setUser] = useState(null),
    [checking, setChecking] = useState(true),
    [route, setRoute] = useState(() => readRoute(location.hash)),
    [connectionError, setConnectionError] = useState(""),
    [notice, setNotice] = useState("");
  const pending = useRef(null);
  useEffect(() => {
    onAccount(user);
  }, [user, onAccount]);
  const commit = (key, args = {}) => {
    const hash = hashFor(key, args);
    if (location.hash !== hash) location.hash = hash;
    setRoute({ key, args });
  };
  function navigate(key, args = {}) {
    setNotice("");
    if (publicPages.has(key)) pending.current = null;
    if (
      (key === "login" || key === "register") &&
      args.returnTo &&
      (publicPages.has(args.returnTo) || protectedPages.has(args.returnTo))
    ) {
      pending.current = { key: args.returnTo, args: {} };
      args = { ...args, next: hashFor(args.returnTo) };
    }
    commit(key, args);
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  async function check() {
    setChecking(true);
    setConnectionError("");
    try {
      const r = await fetch("/api/auth/me");
      if (r.ok) setUser((await r.json()).user);
      else if (r.status === 401) setUser(null);
      else throw Error();
    } catch {
      setConnectionError(
        "Sunucuya ulaşılamıyor. Yerel sunucunun açık olduğunu kontrol edip yeniden dene.",
      );
    } finally {
      setChecking(false);
    }
  }
  useEffect(() => {
    check();
    const changed = () => setRoute(readRoute(location.hash));
    const expired = () => {
      const target = readRoute(location.hash);
      if (protectedPages.has(target.key)) pending.current = target;
      setUser(null);
      setNotice(
        "Oturumun sona erdi. Kullanıcı adın veya e-postanla yeniden giriş yap.",
      );
      commit("login", {
        next: protectedPages.has(target.key)
          ? hashFor(target.key, target.args)
          : "",
      });
    };
    window.addEventListener("hashchange", changed);
    const updated = () =>
      fetch("/api/auth/me")
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d?.user) setUser(d.user);
        })
        .catch(() => {});
    window.addEventListener("account-updated", updated);
    window.addEventListener("session-expired", expired);
    return () => {
      window.removeEventListener("hashchange", changed);
      window.removeEventListener("account-updated", updated);
      window.removeEventListener("session-expired", expired);
    };
  }, []);
  useEffect(() => {
    if (!checking && !user && protectedPages.has(route.key)) {
      pending.current = route;
      commit(route.key === "admin" ? "admin-login" : "login", {
        next: hashFor(route.key, route.args),
      });
    }
  }, [checking, user, route.key]);
  useEffect(() => {
    document.title =
      (titles[route.key] ||
        (route.key.startsWith("guide/")
          ? "Kariyer rehberi"
          : "Sayfa bulunamadı")) + " | Kariyerly";
    if (!checking) document.getElementById("public-heading")?.focus();
  }, [route.key, checking]);
  async function logout() {
    try {
      const r = await fetch("/api/auth/logout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
      if (!r.ok) throw Error();
      setUser(null);
      pending.current = null;
      commit("home");
      setNotice("Güvenli bir şekilde çıkış yaptın.");
    } catch {
      setNotice(
        "Çıkış yapılamadı. Sunucu bağlantını kontrol edip yeniden dene.",
      );
    }
  }
  function loggedIn(account, warning) {
    setUser(account);
    setNotice(warning || "");
    let destination = pending.current;
    if (!destination && route.args?.next) {
      const parsed = readRoute(route.args.next);
      if (protectedPages.has(parsed.key) || publicPages.has(parsed.key))
        destination = parsed;
    }
    pending.current = null;
    commit(
      destination?.key ||
        (account.role === "admin"
          ? "admin"
          : account.accountType === "employer"
            ? "employer"
            : "career"),
      destination?.args || {},
    );
  }
  if (checking) return <Loading />;
  const banner = (
    <>
      {connectionError && (
        <div className="portal-status error" role="alert">
          {connectionError}
          <button onClick={check}>Yeniden dene</button>
        </div>
      )}
      {notice && (
        <div className="portal-status" role="status">
          <span>{notice}</span>
          <button onClick={() => setNotice("")} aria-label="Bildirimi kapat">
            Kapat
          </button>
        </div>
      )}
    </>
  );
  if (publicPages.has(route.key))
    return (
      <>
        {banner}
        <CareerSite
          user={user}
          page={route.key}
          onNavigate={navigate}
          onLogout={logout}
        />
      </>
    );
  const ribbon = (
    <CareerRibbon
      user={user}
      active={route.key}
      onNavigate={navigate}
      onLogout={logout}
    />
  );
  if (route.key === "not-found")
    return (
      <>
        {ribbon}
        <main className="boot-screen">
          <h1 id="public-heading" tabIndex={-1}>
            Bu sayfayı bulamadık.
          </h1>
          <p>Yeni bir başlangıç için ana sayfaya dönebilirsin.</p>
          <button className="primary-button" onClick={() => navigate("home")}>
            Ana sayfaya dön
          </button>
        </main>
      </>
    );
  if (!user)
    return (
      <>
        {ribbon}
        {banner}
        <AuthForm
          initialAccountType={route.args?.accountType || "candidate"}
          mode={
            route.key === "register"
              ? "register"
              : route.key === "admin" || route.key === "admin-login"
                ? "admin-login"
                : "login"
          }
          onSwitch={navigate}
          onSuccess={loggedIn}
        />
        <footer className="portal-auth-footer">
          <a
            href="#hakkimizda"
            onClick={(e) => {
              e.preventDefault();
              navigate("about");
            }}
          >
            Hakkımızda
          </a>
          <a
            href="#iletisim"
            onClick={(e) => {
              e.preventDefault();
              navigate("contact");
            }}
          >
            İletişim
          </a>
          <span>© {new Date().getFullYear()} Kariyerly · Eğitim projesi</span>
        </footer>
      </>
    );
  if (
    [
      "admin",
      "admin-login",
      "employer",
      "employer-jobs",
      "employer-applications",
      "company",
      "post-job",
    ].includes(route.key) ||
    (["career", "login", "register", "profile"].includes(route.key) &&
      user.accountType === "employer")
  )
    return (
      <Suspense fallback={<Loading />}>
        {banner}
        {(route.key !== "admin" &&
          route.key !== "admin-login" &&
          (user.accountType === "employer" || user.role === "admin")) ||
        user.role === "admin" ? (
          <ManagementPanel
            key={route.key}
            initialPage={
              route.key === "employer-jobs" || route.key === "post-job"
                ? "jobs"
                : route.key === "employer-applications"
                  ? "applications"
                  : route.key === "company" || route.key === "profile"
                    ? "company"
                    : "overview"
            }
            openJob={route.key === "post-job"}
            user={user}
            onNavigate={navigate}
            onBack={() => navigate("home")}
            onLogout={logout}
          />
        ) : (
          <>
            {ribbon}
            <main className="boot-screen">
              <LockKeyhole size={32} />
              <h1>
                {route.key === "admin" || route.key === "admin-login"
                  ? "Yönetici yetkisi gerekiyor."
                  : "İşveren hesabı gerekiyor."}
              </h1>
              <p>
                İşverenim seçeneğiyle oluşturulan hesaplar ilan yayınlayabilir
                ve gelen başvuruları yönetebilir.
              </p>
              <button
                className="primary-button"
                onClick={() => navigate("home")}
              >
                Ana sayfaya dön
              </button>
            </main>
          </>
        )}
      </Suspense>
    );
  if (route.key === "settings")
    return (
      <>
        {ribbon}
        {banner}
        <AccountSettings user={user} onNavigate={navigate} />
      </>
    );
  return (
    <div className="career-app-frame">
      <div className="protected-site-nav">{ribbon}</div>
      {banner}
      <Suspense fallback={<Loading />}>
        <Dashboard
          key={user.id + "-" + route.key + "-" + JSON.stringify(route.args)}
          user={user}
          onLogout={logout}
          onGuide={() => navigate("guide")}
          onEmployer={() => navigate("employer")}
          onAdmin={() => navigate("admin")}
          initialCategory={
            route.key === "internships" ? "Staj fırsatları" : "Tüm ilanlar"
          }
          initialSearch={{
            query: route.args?.query || "",
            location: route.args?.location || "",
          }}
          initialModal={
            route.key === "post-job"
              ? "manager"
              : route.key === "profile"
                ? "profile"
                : null
          }
          initialView={
            ["saved", "applications"].includes(route.key) ? route.key : "jobs"
          }
        />
      </Suspense>
    </div>
  );
}

export default function AuthApp() {
  const [account, setAccount] = useState(null);
  return (
    <>
      <PageEffects>
        <PortalContent onAccount={setAccount} />
      </PageEffects>
      <SupportWidget user={account} />
    </>
  );
}
