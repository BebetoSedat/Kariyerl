import express from "express";
import { installContact } from "./contact.js";
import { installSupport } from "./support.js";
import { installCareer } from "./career.js";
import { retireCommerce } from "./retire-commerce.js";
import { installAuth } from "./auth.js";
import { createRegistrationExporter } from "./auto-export.js";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { seedJobs, profile as initialProfile } from "./seed.js";
import { aiStatus, matchJobs } from "./ai.js";
import { inspectionViewsSQL } from "./database-views.js";

const skills = z.array(z.string().trim().min(1).max(60)).min(1).max(20);
const jobSchema = z.object({
  title: z.string().trim().min(3).max(90),
  company: z.string().trim().min(2).max(60),
  location: z.string().trim().min(2).max(50),
  type: z.enum(["Tam zamanlı", "Yarı zamanlı", "Staj", "Sözleşmeli"]),
  mode: z.enum(["Uzaktan", "Hibrit", "Ofiste"]),
  level: z.enum(["Stajyer", "Junior", "Mid-level", "Senior"]),
  salary: z.number().int().min(0).max(1000000),
  skills,
  description: z.string().trim().min(20).max(5000),
});
const profileSchema = z.object({
  name: z.string().trim().min(2).max(60),
  title: z.string().trim().min(2).max(90),
  email: z.email().max(120),
  location: z.string().trim().min(2).max(50),
  bio: z.string().trim().max(3000),
  skills,
});

export function createApp(
  filename = path.resolve("data/kariyerly.sqlite"),
  {
    seedDemo = true,
    exportDirectory = filename === path.resolve("data/kariyerly.sqlite")
      ? path.resolve("veritabani")
      : null,
  } = {},
) {
  if (filename !== ":memory:")
    mkdirSync(path.dirname(filename), { recursive: true });
  const db = new DatabaseSync(filename);
  retireCommerce(db, filename);
  db.exec(`PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL;
 CREATE TABLE IF NOT EXISTS jobs(id INTEGER PRIMARY KEY AUTOINCREMENT,data TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS profile(id INTEGER PRIMARY KEY CHECK(id=1),data TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS saved(jobId INTEGER PRIMARY KEY REFERENCES jobs(id) ON DELETE CASCADE);
 CREATE TABLE IF NOT EXISTS applications(jobId INTEGER PRIMARY KEY REFERENCES jobs(id) ON DELETE CASCADE,status TEXT NOT NULL,note TEXT NOT NULL,createdAt TEXT NOT NULL);`);
  if (!db.prepare("SELECT id FROM profile WHERE id=1").get()) {
    db.prepare("INSERT INTO profile VALUES(1,?)").run(
      JSON.stringify(
        seedDemo
          ? initialProfile
          : {
              name: "Yönetici",
              email: "admin@example.test",
              title: "",
              location: "",
              bio: "",
              skills: [],
            },
      ),
    );
    const insert = db.prepare("INSERT INTO jobs(data) VALUES(?)");
    if (seedDemo) for (const job of seedJobs) insert.run(JSON.stringify(job));
  }
  db.exec(inspectionViewsSQL);
  const getJobs = (includeClosed = false) =>
    db
      .prepare("SELECT * FROM jobs ORDER BY id DESC")
      .all()
      .map((row) => ({
        ...JSON.parse(row.data),
        id: row.id,
        ownerId: row.ownerId,
      }))
      .filter((j) => includeClosed || j.publicationStatus !== "Kapalı")
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const getProfile = (userId) =>
    JSON.parse(
      db.prepare("SELECT data FROM account_profiles WHERE userId=?").get(userId)
        .data,
    );
  const app = express();
  app.disable("x-powered-by");
  app.use((req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "same-origin");
    if (
      ["POST", "PUT", "PATCH", "DELETE"].includes(req.method) &&
      req.headers.origin &&
      ![
        "http://127.0.0.1:5173",
        "http://localhost:5173",
        "http://127.0.0.1:3001",
        "http://localhost:3001",
        ...(/^(127\.0\.0\.1|localhost)(:\d{1,5})?$/.test(req.get("host") || "")
          ? [`${req.protocol}://${req.get("host")}`]
          : []),
      ].includes(req.headers.origin)
    )
      return res
        .status(403)
        .json({ error: "İstek kaynağına izin verilmiyor." });
    next();
  });
  app.use(express.json({ limit: "32kb" }));
  const validate = (schema, req, res) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      res.status(400).json({
        error: "Alanları kontrol et.",
        details: result.error.issues.map(
          (i) => i.path.join(".") + ": " + i.message,
        ),
      });
      return null;
    }
    return result.data;
  };
  const syncSql = exportDirectory
    ? createRegistrationExporter(filename, exportDirectory)
    : null;
  installAuth(app, db, { afterRegister: syncSql });
  installCareer(app, db, { onChange: syncSql });
  installContact(app, db, {
    onChange: syncSql
      ? () => {
          syncSql().catch((error) =>
            console.error("SQL çıktısı yenilenemedi:", error.message),
          );
        }
      : undefined,
  });
  installSupport(app, db, { onChange: syncSql });
  const committed = async (res, data, status = 200) => {
    let warning;
    try {
      await syncSql?.();
    } catch {
      warning = "Veriler kaydedildi; SQL inceleme çıktısı yenilenemedi.";
    }
    res.status(status).json({ ...data, ...(warning ? { warning } : {}) });
  };
  const canPost = (req, res) => {
    if (req.user.role === "admin" || req.user.accountType === "employer")
      return true;
    res
      .status(403)
      .json({ error: "İlan yayınlamak için işveren hesabı oluşturmalısın." });
    return false;
  };
  const candidate = (req, res) => {
    if (req.user.accountType !== "employer") return true;
    res.status(403).json({ error: "Bu işlem iş arayan hesabına aittir." });
    return false;
  };
  const ownsJob = (id, req, res) => {
    if (
      req.user.role !== "admin" &&
      (req.user.accountType !== "employer" ||
        db.prepare("SELECT ownerId FROM jobs WHERE id=?").get(id).ownerId !==
          req.user.id)
    ) {
      res
        .status(403)
        .json({ error: "Yalnızca kendi ilanlarını yönetebilirsin." });
      return false;
    }
    return true;
  };
  const exists = (req, res) => {
    const id = Number(req.params.id);
    if (
      !Number.isSafeInteger(id) ||
      !db.prepare("SELECT id FROM jobs WHERE id=?").get(id)
    ) {
      res.status(404).json({ error: "İlan bulunamadı." });
      return null;
    }
    return id;
  };
  app.get("/api/state", (req, res) =>
    res.json({
      user: req.user,
      profile: getProfile(req.user.id),
      jobs: getJobs(true).filter(
        (j) =>
          j.publicationStatus !== "Kapalı" ||
          db
            .prepare(
              "SELECT 1 FROM account_applications WHERE userId=? AND jobId=?",
            )
            .get(req.user.id, j.id),
      ),
      saved: db
        .prepare("SELECT jobId FROM account_saved WHERE userId=?")
        .all(req.user.id)
        .map((r) => r.jobId),
      applications: db
        .prepare(
          "SELECT jobId,status,note,createdAt,employerMessage,updatedAt FROM account_applications WHERE userId=? ORDER BY createdAt DESC",
        )
        .all(req.user.id)
        .map((a) => ({
          ...a,
          history: db
            .prepare(
              "SELECT status,message,createdAt FROM application_events WHERE userId=? AND jobId=? ORDER BY id",
            )
            .all(req.user.id, a.jobId),
        })),
      ai: aiStatus(),
    }),
  );
  app.put("/api/profile", async (req, res) => {
    const value = validate(profileSchema, req, res);
    if (!value) return;
    value.email = req.user.email;
    db.prepare("UPDATE account_profiles SET data=? WHERE userId=?").run(
      JSON.stringify(value),
      req.user.id,
    );
    db.prepare("UPDATE users SET name=? WHERE id=?").run(
      value.name,
      req.user.id,
    );
    await committed(res, value);
  });
  app.post("/api/jobs", async (req, res) => {
    if (!canPost(req, res)) return;
    const value = validate(jobSchema, req, res);
    if (!value) return;
    const job = {
      ...value,
      logo: value.company[0].toUpperCase(),
      color: "ink",
      featured: false,
      publicationStatus: "Yayında",
      createdAt: new Date().toISOString(),
      benefits: ["Kariyer fırsatı", "Ekip çalışması"],
    };
    const result = db
      .prepare("INSERT INTO jobs(data,ownerId) VALUES(?,?)")
      .run(JSON.stringify(job), req.user.id);
    await committed(res, { ...job, id: Number(result.lastInsertRowid) }, 201);
  });
  app.patch("/api/jobs/:id", async (req, res) => {
    const id = exists(req, res);
    if (!id || !ownsJob(id, req, res)) return;
    const value = validate(jobSchema, req, res);
    if (!value) return;
    const old = JSON.parse(
      db.prepare("SELECT data FROM jobs WHERE id=?").get(id).data,
    );
    db.prepare("UPDATE jobs SET data=? WHERE id=?").run(
      JSON.stringify({ ...old, ...value }),
      id,
    );
    await committed(res, { id, ...old, ...value });
  });
  app.delete("/api/jobs/:id", async (req, res) => {
    const id = exists(req, res);
    if (!id || !ownsJob(id, req, res)) return;
    db.prepare("DELETE FROM jobs WHERE id=?").run(id);
    await committed(res, { ok: true });
  });
  app.put("/api/saved/:id", async (req, res) => {
    if (!candidate(req, res)) return;
    const id = exists(req, res);
    if (!id) return;
    db.prepare("INSERT OR IGNORE INTO account_saved VALUES(?,?)").run(
      req.user.id,
      id,
    );
    await committed(res, { ok: true });
  });
  app.delete("/api/saved/:id", async (req, res) => {
    const id = exists(req, res);
    if (!id) return;
    db.prepare("DELETE FROM account_saved WHERE jobId=? AND userId=?").run(
      id,
      req.user.id,
    );
    await committed(res, { ok: true });
  });
  app.post("/api/applications/:id", async (req, res) => {
    if (!candidate(req, res)) return;
    const id = exists(req, res);
    if (!id) return;
    const jobRow = db
      .prepare("SELECT ownerId,data FROM jobs WHERE id=?")
      .get(id);
    if (jobRow.ownerId === req.user.id)
      return res.status(400).json({ error: "Kendi ilanına başvuramazsın." });
    if (JSON.parse(jobRow.data).publicationStatus === "Kapalı")
      return res
        .status(409)
        .json({ error: "Bu ilan yeni başvurulara kapalı." });
    const value = validate(
      z.object({ note: z.string().trim().max(3000).default("") }),
      req,
      res,
    );
    if (!value) return;
    if (
      db
        .prepare(
          "SELECT jobId FROM account_applications WHERE jobId=? AND userId=?",
        )
        .get(id, req.user.id)
    )
      return res.status(409).json({ error: "Bu ilana zaten başvurdun." });
    const now = new Date().toISOString();
    const p = getProfile(req.user.id),
      snapshot = JSON.stringify({
        name: p.name,
        email: req.user.email,
        title: p.title,
        bio: p.bio,
        location: p.location,
        skills: p.skills,
      });
    db.exec("BEGIN IMMEDIATE");
    try {
      db.prepare(
        "INSERT INTO account_applications(userId,jobId,status,note,createdAt,snapshot,updatedAt) VALUES(?,?,?,?,?,?,?)",
      ).run(req.user.id, id, "Başvuruldu", value.note, now, snapshot, now);
      db.prepare(
        "INSERT INTO application_events(userId,jobId,actorId,status,message,createdAt) VALUES(?,?,?,?,?,?)",
      ).run(
        req.user.id,
        id,
        req.user.id,
        "Başvuruldu",
        "Başvuru işverene iletildi.",
        now,
      );
      db.exec("COMMIT");
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
    await committed(res, { ok: true }, 201);
  });
  app.patch("/api/applications/:id", (req, res) => {
    res.status(403).json({
      error: "Başvuru durumunu yalnızca ilanı yöneten işveren güncelleyebilir.",
    });
  });
  app.delete("/api/applications/:id", async (req, res) => {
    const result = db
      .prepare("DELETE FROM account_applications WHERE jobId=? AND userId=?")
      .run(Number(req.params.id), req.user.id);
    if (!result.changes)
      return res.status(404).json({ error: "Başvuru bulunamadı." });
    await committed(res, { ok: true });
  });
  let aiBusy = false;
  let lastResult = null;
  app.get("/api/ai/status", (_req, res) => res.json(aiStatus()));
  app.post("/api/ai/match", async (req, res) => {
    const profile = getProfile(req.user.id),
      jobs = getJobs();
    if (!profile.skills.length)
      return res.status(400).json({
        error: "Eşleştirmeden önce profiline en az bir yetenek ekle.",
      });
    const key = JSON.stringify({ userId: req.user.id, profile, jobs });
    if (lastResult?.key === key) return res.json(lastResult.value);
    if (aiBusy)
      return res
        .status(429)
        .json({ error: "Bir eşleştirme devam ediyor. Birazdan yeniden dene." });
    aiBusy = true;
    try {
      const value = await matchJobs(profile, jobs);
      lastResult = { key, value };
      res.json(value);
    } catch (error) {
      console.error("AI:", error.message);
      res.status(503).json({
        error:
          "Yapay zekâ modeli yüklenemedi. İnternet bağlantını kontrol et ve npm run ai:download komutunu çalıştır.",
      });
    } finally {
      aiBusy = false;
    }
  });
  app.use("/api", (_req, res) =>
    res.status(404).json({ error: "API adresi bulunamadı." }),
  );
  app.use(express.static(path.resolve("dist")));
  app.get("/{*path}", (_req, res, next) =>
    res.sendFile(path.resolve("dist/index.html"), (error) => {
      if (error) next(error);
    }),
  );
  app.use((error, _req, res, _next) => {
    res
      .status(error.status === 413 ? 413 : error.status === 400 ? 400 : 500)
      .json({
        error:
          error.status === 413
            ? "Yüklenen veri izin verilen boyutu aşıyor."
            : error.status === 400
              ? "Geçersiz JSON verisi."
              : "İşlem tamamlanamadı.",
      });
  });
  return { app, db };
}
