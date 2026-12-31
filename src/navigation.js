const routes = {
  home: "ana-sayfa",
  login: "giris",
  register: "kayit",
  "admin-login": "admin-giris",
  career: "panel",
  profile: "profil",
  settings: "hesap-ayarlari",
  saved: "kaydedilenler",
  applications: "basvurularim",
  jobs: "is-ilanlari",
  internships: "stajlar",
  employer: "isveren-paneli",
  "employer-jobs": "ilanlarim",
  "employer-applications": "gelen-basvurular",
  company: "sirket-profili",
  admin: "yonetim",
  guide: "rehber",
  about: "hakkimizda",
  contact: "iletisim",
  employers: "isverenler",
  faq: "sss",
  privacy: "gizlilik",
  terms: "kullanim-kosullari",
  "post-job": "ilan-ekle",
};
export const protectedPages = new Set([
  "career",
  "profile",
  "settings",
  "saved",
  "applications",
  "jobs",
  "internships",
  "employer",
  "employer-jobs",
  "employer-applications",
  "company",
  "admin",
  "post-job",
]);
export const publicPages = new Set([
  "home",
  "guide",
  "about",
  "contact",
  "employers",
  "faq",
  "privacy",
  "terms",
  "guide/cv-hazirlama",
  "guide/mulakat-hazirligi",
  "guide/staj-rehberi",
]);
export function readRoute(hash = "") {
  const raw = hash.replace(/^#/, "");
  const [path, search = ""] = raw.split("?");
  const params = new URLSearchParams(search);
  let key =
    Object.keys(routes).find((k) => routes[k] === path) ||
    (!path
      ? "home"
      : ["egitimler", "magaza", "siparislerim"].includes(path)
        ? "guide"
        : path === "ilan-ver"
          ? "post-job"
          : path.startsWith("rehber/")
            ? "guide/" + path.slice(7)
            : "not-found");
  if (key.startsWith("guide/") && !publicPages.has(key)) key = "not-found";
  return {
    key,
    args: {
      query: params.get("q") || "",
      location: params.get("konum") || "",
      next: params.get("sonra") || "",
      accountType: params.get("tur") === "employer" ? "employer" : "candidate",
    },
  };
}
export function hashFor(key, args = {}) {
  const path =
    routes[key] ||
    (key.startsWith("guide/") ? "rehber/" + key.slice(6) : "bulunamadi");
  const params = new URLSearchParams();
  if (args.query) params.set("q", args.query);
  if (args.location) params.set("konum", args.location);
  if (args.next) params.set("sonra", args.next);
  if (args.accountType === "employer") params.set("tur", "employer");
  return "#" + path + (params.size ? "?" + params : "");
}
