import {
  randomBytes,
  createHash,
  scrypt as scryptCallback,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";
import { z } from "zod";
import express from "express";
import { ensureCareerAccounts } from "./career-schema.js";
const scrypt = promisify(scryptCallback);
const hash = (value) => createHash("sha256").update(value).digest("hex");
const email = z
  .email()
  .max(120)
  .transform((v) => v.toLowerCase());
const credentials = z.object({
  email: z.string().trim().pipe(email),
  password: z.string().min(10).max(128),
});
const usernameSchema = z
  .string()
  .trim()
  .regex(/^[a-zA-Z0-9][a-zA-Z0-9._-]{2,31}$/)
  .transform((v) => v.toLowerCase());
const loginCredentials = z
  .object({
    identifier: z.string().trim().min(1).max(120).optional(),
    email: z.string().trim().min(1).max(120).optional(),
    password: z.string().min(1).max(128),
  })
  .refine((v) => Boolean(v.identifier || v.email));
const registration = credentials
  .extend({
    username: usernameSchema.optional(),
    name: z.string().trim().min(2).max(60),
    accountType: z.enum(["candidate", "employer"]).default("candidate"),
    companyName: z.string().trim().max(90).optional(),
  })
  .refine((v) => v.accountType !== "employer" || v.companyName?.length >= 2, {
    message: "İşveren için şirket adı gereklidir.",
  });
function usernameBase(value) {
  const slug = value
    .replace(/ı/g, "i")
    .replace(/İ/g, "I")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, ".")
    .replace(/^[._-]+|[._-]+$/g, "")
    .slice(0, 32);
  return slug.length >= 3 ? slug : (slug + "user").slice(0, 32);
}
function availableUsername(db, value) {
  const base = usernameBase(value);
  let candidate = base;
  for (
    let n = 2;
    db
      .prepare("SELECT id FROM users WHERE username=? COLLATE NOCASE")
      .get(candidate);
    n++
  ) {
    const suffix = "." + n;
    candidate = base.slice(0, 32 - suffix.length) + suffix;
  }
  return candidate;
}
const COOKIE = "kariyerly_session";
const LIFETIME = 7 * 24 * 3600 * 1000;

export function installAuth(app, db, { afterRegister = null } = {}) {
  db.exec(
    `CREATE TABLE IF NOT EXISTS account_avatars(userId INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,mime TEXT NOT NULL,data BLOB NOT NULL,version TEXT NOT NULL,updatedAt TEXT NOT NULL);`,
  );
  db.exec(`CREATE TABLE IF NOT EXISTS users(
  id INTEGER PRIMARY KEY AUTOINCREMENT,email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,passwordHash TEXT NOT NULL,salt TEXT NOT NULL,createdAt TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS sessions(tokenHash TEXT PRIMARY KEY,userId INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,expiresAt INTEGER NOT NULL);
 CREATE INDEX IF NOT EXISTS idx_sessions_expiry ON sessions(expiresAt);
 CREATE TABLE IF NOT EXISTS account_profiles(userId INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,data TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS account_saved(userId INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,jobId INTEGER NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,PRIMARY KEY(userId,jobId));
 CREATE TABLE IF NOT EXISTS account_applications(userId INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,jobId INTEGER NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,status TEXT NOT NULL,note TEXT NOT NULL,createdAt TEXT NOT NULL,PRIMARY KEY(userId,jobId));`);
  if (
    !db
      .prepare("PRAGMA table_info(users)")
      .all()
      .some((c) => c.name === "role")
  )
    db.exec(
      "ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'user' CHECK(role IN ('user','admin'));",
    );
  db.exec("BEGIN IMMEDIATE;");
  try {
    if (
      !db
        .prepare("PRAGMA table_info(users)")
        .all()
        .some((c) => c.name === "username")
    )
      db.exec("ALTER TABLE users ADD COLUMN username TEXT;");
    for (const user of db
      .prepare(
        "SELECT id,name,email FROM users WHERE username IS NULL OR username='' ORDER BY id",
      )
      .all()) {
      const username = availableUsername(
        db,
        user.name || user.email.split("@")[0],
      );
      db.prepare("UPDATE users SET username=? WHERE id=?").run(
        username,
        user.id,
      );
    }
    db.exec(
      "CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username ON users(username COLLATE NOCASE); COMMIT;",
    );
  } catch (error) {
    db.exec("ROLLBACK;");
    throw error;
  }
  if (
    !db
      .prepare("PRAGMA table_info(jobs)")
      .all()
      .some((c) => c.name === "ownerId")
  )
    db.exec(
      "ALTER TABLE jobs ADD COLUMN ownerId INTEGER REFERENCES users(id);",
    );
  db.exec(`DROP VIEW IF EXISTS v_uyeler;
 CREATE VIEW v_uyeler AS SELECT id AS kullanici_id,name AS ad_soyad,email AS eposta,username AS kullanici_adi,role AS rol,createdAt AS kayit_tarihi FROM users;
 CREATE VIEW IF NOT EXISTS v_hesap_profilleri AS SELECT userId AS kullanici_id,json_extract(data,'$.name') AS ad_soyad,json_extract(data,'$.title') AS uzmanlik,json_extract(data,'$.skills') AS yetenekler FROM account_profiles;
 CREATE VIEW IF NOT EXISTS v_hesap_kaydedilenler AS SELECT s.userId AS kullanici_id,i.* FROM account_saved s JOIN v_ilanlar i ON i.ilan_id=s.jobId;
 CREATE VIEW IF NOT EXISTS v_hesap_basvurulari AS SELECT a.userId AS kullanici_id,a.jobId AS ilan_id,i.baslik,i.sirket,a.status AS durum,a.note AS basvuru_notu,a.createdAt AS basvuru_tarihi FROM account_applications a JOIN v_ilanlar i ON i.ilan_id=a.jobId;`);
  ensureCareerAccounts(db);
  const getToken = (req) => {
    const raw = (req.headers.cookie || "")
      .split(";")
      .map((s) => s.trim())
      .find((s) => s.startsWith(COOKIE + "="));
    return raw?.slice(COOKIE.length + 1) || "";
  };
  const publicUser = (row) => ({
    id: row.id,
    name: row.name,
    email: row.email,
    username: row.username,
    role: row.role || "user",
    accountType: row.accountType || "candidate",
    companyName:
      db
        .prepare("SELECT companyName FROM employer_profiles WHERE userId=?")
        .get(row.id)?.companyName || null,
    avatarUrl: (() => {
      const photo = db
        .prepare("SELECT version FROM account_avatars WHERE userId=?")
        .get(row.id);
      return photo ? "/api/auth/avatar?v=" + photo.version : null;
    })(),
  });
  function clearCookie(res) {
    res.clearCookie(COOKIE, { httpOnly: true, sameSite: "strict", path: "/" });
  }
  function session(req, res, user) {
    const previous = getToken(req);
    if (previous)
      db.prepare("DELETE FROM sessions WHERE tokenHash=?").run(hash(previous));
    db.prepare("DELETE FROM sessions WHERE expiresAt<=?").run(Date.now());
    const token = randomBytes(32).toString("hex");
    db.prepare("INSERT INTO sessions VALUES(?,?,?)").run(
      hash(token),
      user.id,
      Date.now() + LIFETIME,
    );
    res.cookie(COOKIE, token, {
      httpOnly: true,
      sameSite: "strict",
      secure: req.secure,
      path: "/",
      maxAge: LIFETIME,
    });
  }
  app.use("/api", (_req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    next();
  });
  app.use("/api", (req, _res, next) => {
    const token = getToken(req);
    if (/^[a-f0-9]{64}$/.test(token)) {
      const row = db
        .prepare(
          "SELECT u.id,u.name,u.email,u.username,u.role,u.accountType FROM sessions s JOIN users u ON u.id=s.userId WHERE s.tokenHash=? AND s.expiresAt>?",
        )
        .get(hash(token), Date.now());
      if (row) req.user = publicUser(row);
    }
    next();
  });
  const attempts = new Map();
  function throttle(req, res, next) {
    const now = Date.now();
    for (const [key, value] of attempts)
      if (value.until <= now) attempts.delete(key);
    const key = req.ip;
    const record = attempts.get(key) || { count: 0, until: now + 15 * 60000 };
    record.count++;
    if (attempts.size >= 2000 && !attempts.has(key)) {
      res.setHeader("Retry-After", "60");
      return res
        .status(429)
        .json({ error: "Çok fazla istek var. Biraz sonra yeniden dene." });
    }
    attempts.set(key, record);
    if (record.count > 20) {
      res.setHeader(
        "Retry-After",
        String(Math.ceil((record.until - now) / 1000)),
      );
      return res.status(429).json({
        error: "Çok fazla giriş denemesi. 15 dakika sonra yeniden dene.",
      });
    }
    next();
  }
  app.get("/api/auth/me", (req, res) =>
    req.user
      ? res.json({ user: req.user })
      : res.status(401).json({ error: "Devam etmek için giriş yap." }),
  );
  app.post("/api/auth/register", throttle, async (req, res) => {
    const parsed = registration.safeParse(req.body);
    if (!parsed.success)
      return res.status(400).json({
        error: "Adını, geçerli bir e-posta ve 10–128 karakterli bir şifre gir.",
      });
    const { name, email, password, accountType, companyName } = parsed.data;
    if (db.prepare("SELECT id FROM users WHERE email=?").get(email))
      return res.status(409).json({
        error: "Bu e-posta ile bir hesap zaten var. Giriş yapabilirsin.",
      });
    if (
      parsed.data.username &&
      db
        .prepare("SELECT id FROM users WHERE username=? COLLATE NOCASE")
        .get(parsed.data.username)
    )
      return res
        .status(409)
        .json({ error: "Bu kullanıcı adı zaten kullanılıyor." });
    const salt = randomBytes(16).toString("hex");
    const passwordHash = (await scrypt(password, salt, 64)).toString("hex");
    let user;
    db.exec("BEGIN IMMEDIATE;");
    try {
      const username =
        parsed.data.username || availableUsername(db, email.split("@")[0]);
      const result = db
        .prepare(
          "INSERT INTO users(email,name,passwordHash,salt,createdAt,username,accountType) VALUES(?,?,?,?,?,?,?)",
        )
        .run(
          email,
          name,
          passwordHash,
          salt,
          new Date().toISOString(),
          username,
          accountType,
        );
      user = {
        id: Number(result.lastInsertRowid),
        name,
        email,
        username,
        role: "user",
        accountType,
        companyName: accountType === "employer" ? companyName : null,
      };
      if (accountType === "employer")
        db.prepare(
          "INSERT INTO employer_profiles(userId,companyName,updatedAt) VALUES(?,?,?)",
        ).run(user.id, companyName, new Date().toISOString());
      const profile = {
        name,
        email,
        title: "Kariyerini keşfediyor",
        location: "Belirtilmedi",
        bio: "",
        skills: [],
      };
      db.prepare("INSERT INTO account_profiles VALUES(?,?)").run(
        user.id,
        JSON.stringify(profile),
      );
      db.exec("COMMIT;");
    } catch (error) {
      db.exec("ROLLBACK;");
      if (db.prepare("SELECT id FROM users WHERE email=?").get(email))
        return res
          .status(409)
          .json({ error: "Bu e-posta ile bir hesap zaten var." });
      if (
        parsed.data.username &&
        db
          .prepare("SELECT id FROM users WHERE username=? COLLATE NOCASE")
          .get(parsed.data.username)
      )
        return res
          .status(409)
          .json({ error: "Bu kullanıcı adı zaten kullanılıyor." });
      throw error;
    }
    session(req, res, user);
    let exportWarning;
    if (afterRegister) {
      try {
        await afterRegister();
      } catch (error) {
        console.error("Otomatik SQL çıktısı yenilenemedi:", error.message);
        exportWarning =
          "Hesabın oluşturuldu ve veritabanına kaydedildi; ancak SQL inceleme dosyası yenilenemedi. Dosyanın yazma iznini veya başka bir programda kilitli olup olmadığını kontrol et.";
      }
    }
    res.status(201).json({ user, ...(exportWarning ? { exportWarning } : {}) });
  });
  app.post("/api/auth/login", throttle, async (req, res) => {
    const parsed = loginCredentials.safeParse(req.body);
    if (!parsed.success)
      return res.status(401).json({ error: "E-posta veya şifre hatalı." });
    const identifier = (
      parsed.data.identifier || parsed.data.email
    ).toLowerCase();
    const user = identifier.includes("@")
      ? db
          .prepare("SELECT * FROM users WHERE email=? COLLATE NOCASE")
          .get(identifier)
      : db
          .prepare("SELECT * FROM users WHERE username=? COLLATE NOCASE")
          .get(identifier);
    const computed = await scrypt(
      parsed.data.password,
      user?.salt || "00000000000000000000000000000000",
      64,
    );
    const expected = Buffer.from(user?.passwordHash || "00".repeat(64), "hex");
    if (
      expected.length !== computed.length ||
      !timingSafeEqual(computed, expected) ||
      !user
    )
      return res.status(401).json({ error: "E-posta veya şifre hatalı." });
    if (req.body.admin === true && user.role !== "admin")
      return res
        .status(403)
        .json({ error: "Bu hesap yönetici yetkisine sahip değil." });
    session(req, res, user);
    res.json({ user: publicUser(user) });
  });
  const avatarAuth = (req, res, next) =>
    req.user
      ? next()
      : res.status(401).json({ error: "Profil fotoğrafı için giriş yap." });
  app.get("/api/auth/avatar", avatarAuth, (req, res) => {
    const photo = db
      .prepare("SELECT mime,data FROM account_avatars WHERE userId=?")
      .get(req.user.id);
    if (!photo)
      return res.status(404).json({ error: "Profil fotoğrafı bulunamadı." });
    res
      .set({
        "Content-Type": photo.mime,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      })
      .send(Buffer.from(photo.data));
  });
  app.put(
    "/api/auth/avatar",
    avatarAuth,
    throttle,
    express.raw({
      type: ["image/png", "image/jpeg", "image/webp"],
      limit: "2mb",
    }),
    async (req, res) => {
      const b = req.body,
        mime = req.get("content-type")?.split(";")[0];
      const valid =
        Buffer.isBuffer(b) &&
        b.length >= 24 &&
        ((mime === "image/png" &&
          b
            .subarray(0, 8)
            .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) &&
          b.toString("ascii", 12, 16) === "IHDR" &&
          b.readUInt32BE(16) <= 4096 &&
          b.readUInt32BE(20) <= 4096) ||
          (mime === "image/jpeg" &&
            b[0] === 255 &&
            b[1] === 216 &&
            b[2] === 255) ||
          (mime === "image/webp" &&
            b.toString("ascii", 0, 4) === "RIFF" &&
            b.toString("ascii", 8, 12) === "WEBP"));
      if (!valid)
        return res.status(400).json({
          error: "Geçerli PNG, JPEG veya WebP fotoğraf yükle (en fazla 2 MB).",
        });
      db.prepare(
        "INSERT INTO account_avatars(userId,mime,data,version,updatedAt) VALUES(?,?,?,?,?) ON CONFLICT(userId) DO UPDATE SET mime=excluded.mime,data=excluded.data,version=excluded.version,updatedAt=excluded.updatedAt",
      ).run(
        req.user.id,
        mime,
        b,
        randomBytes(12).toString("hex"),
        new Date().toISOString(),
      );
      let warning;
      try {
        await afterRegister?.();
      } catch {
        warning = "Fotoğraf kaydedildi, ancak SQL çıktısı yenilenemedi.";
      }
      res.json({ user: publicUser(req.user), ...(warning ? { warning } : {}) });
    },
  );
  app.delete("/api/auth/avatar", avatarAuth, async (req, res) => {
    db.prepare("DELETE FROM account_avatars WHERE userId=?").run(req.user.id);
    let warning;
    try {
      await afterRegister?.();
    } catch {
      warning = "Fotoğraf kaldırıldı, ancak SQL çıktısı yenilenemedi.";
    }
    res.json({ user: publicUser(req.user), ...(warning ? { warning } : {}) });
  });
  app.post("/api/auth/password", throttle, async (req, res) => {
    if (!req.user) return res.status(401).json({ error: "Giriş yapmalısın." });
    const parsed = z
      .object({
        currentPassword: z.string().min(1).max(128),
        password: z.string().min(10).max(128),
      })
      .strict()
      .safeParse(req.body);
    if (!parsed.success)
      return res.status(400).json({
        error: "Mevcut şifreni ve en az 10 karakterli yeni şifreni gir.",
      });
    const user = db
      .prepare("SELECT passwordHash,salt FROM users WHERE id=?")
      .get(req.user.id);
    const check = await scrypt(parsed.data.currentPassword, user.salt, 64);
    if (!timingSafeEqual(check, Buffer.from(user.passwordHash, "hex")))
      return res.status(400).json({ error: "Mevcut şifren doğru değil." });
    const salt = randomBytes(16).toString("hex"),
      passwordHash = (await scrypt(parsed.data.password, salt, 64)).toString(
        "hex",
      );
    db.exec("BEGIN IMMEDIATE");
    try {
      db.prepare("UPDATE users SET passwordHash=?,salt=? WHERE id=?").run(
        passwordHash,
        salt,
        req.user.id,
      );
      db.prepare("DELETE FROM sessions WHERE userId=? AND tokenHash<>?").run(
        req.user.id,
        hash(getToken(req)),
      );
      db.exec("COMMIT");
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
    let warning;
    try {
      await afterRegister?.();
    } catch {
      warning = "Şifren değişti, ancak SQL inceleme dosyası yenilenemedi.";
    }
    res.json({ ok: true, ...(warning ? { warning } : {}) });
  });
  app.post("/api/auth/logout", (req, res) => {
    const token = getToken(req);
    if (token)
      db.prepare("DELETE FROM sessions WHERE tokenHash=?").run(hash(token));
    clearCookie(res);
    res.json({ ok: true });
  });
  app.use("/api", (req, res, next) => {
    if (req.path.startsWith("/auth/"))
      return res.status(404).json({ error: "Adres bulunamadı." });
    if (!req.user) {
      clearCookie(res);
      return res
        .status(401)
        .json({ error: "Oturumun sona erdi. Devam etmek için giriş yap." });
    }
    next();
  });
}
