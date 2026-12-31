import { z } from "zod";
import { ensureCareerApplications } from "./career-schema.js";
export const applicationStatuses = [
  "Başvuruldu",
  "İnceleniyor",
  "Mülakat",
  "Teklif",
  "Olumsuz",
];
export function installCareer(app, db, { onChange } = {}) {
  ensureCareerApplications(db);
  const employer = (req, res, next) =>
    req.user.role === "admin" || req.user.accountType === "employer"
      ? next()
      : res.status(403).json({ error: "Bu alan işveren hesabı gerektirir." });
  const admin = (req, res, next) =>
    req.user.role === "admin"
      ? next()
      : res.status(403).json({ error: "Yönetici yetkisi gerekli." });
  const owned = (id, user) =>
    db
      .prepare("SELECT * FROM jobs WHERE id=? AND (?=1 OR ownerId=?)")
      .get(id, user.role === "admin" ? 1 : 0, user.id);
  const idValid = (value) =>
    /^[1-9]\d*$/.test(value) && Number.isSafeInteger(Number(value));
  const changed = async () => {
    try {
      await onChange?.();
      return null;
    } catch {
      return "Değişiklik veritabanına kaydedildi; SQL inceleme çıktısı yenilenemedi.";
    }
  };
  const jobsFor = (user) =>
    db
      .prepare(
        "SELECT j.*,(SELECT count(*) FROM account_applications a WHERE a.jobId=j.id) AS applicationCount FROM jobs j WHERE (?=1 OR ownerId=?) ORDER BY j.id DESC",
      )
      .all(user.role === "admin" ? 1 : 0, user.id)
      .map((j) => ({
        ...JSON.parse(j.data),
        id: j.id,
        ownerId: j.ownerId,
        applicationCount: j.applicationCount,
      }));
  app.get("/api/employer/overview", employer, (req, res) => {
    const jobs = jobsFor(req.user),
      ids = new Set(jobs.map((j) => j.id));
    const rows = db
      .prepare("SELECT jobId,status FROM account_applications")
      .all()
      .filter((a) => ids.has(a.jobId));
    res.json({
      jobCount: jobs.length,
      openCount: jobs.filter((j) => j.publicationStatus !== "Kapalı").length,
      applicationCount: rows.length,
      newCount: rows.filter((a) => a.status === "Başvuruldu").length,
    });
  });
  app.get("/api/employer/jobs", employer, (req, res) =>
    res.json({ jobs: jobsFor(req.user) }),
  );
  app.patch("/api/employer/jobs/:id/status", employer, async (req, res) => {
    const parsed = z
      .object({ status: z.enum(["Yayında", "Kapalı"]) })
      .strict()
      .safeParse(req.body);
    if (!parsed.success || !idValid(req.params.id))
      return res.status(400).json({ error: "Geçersiz ilan durumu." });
    const row = owned(Number(req.params.id), req.user);
    if (!row) return res.status(404).json({ error: "İlan bulunamadı." });
    db.prepare("UPDATE jobs SET data=? WHERE id=?").run(
      JSON.stringify({
        ...JSON.parse(row.data),
        publicationStatus: parsed.data.status,
      }),
      row.id,
    );
    const warning = await changed();
    res.json({ ok: true, warning });
  });
  const companySchema = z
    .object({
      companyName: z.string().trim().min(2).max(90),
      description: z.string().trim().max(3000),
      location: z.string().trim().max(80),
      website: z
        .string()
        .trim()
        .max(250)
        .refine(
          (v) => !v || /^https?:\/\//i.test(v),
          "http veya https adresi kullan.",
        ),
    })
    .strict();
  app.get("/api/employer/company", employer, (req, res) =>
    res.json({
      company: db
        .prepare(
          "SELECT companyName,description,location,website FROM employer_profiles WHERE userId=?",
        )
        .get(req.user.id) || {
        companyName: "",
        description: "",
        location: "",
        website: "",
      },
    }),
  );
  app.put("/api/employer/company", employer, async (req, res) => {
    const parsed = companySchema.safeParse(req.body);
    if (!parsed.success)
      return res
        .status(400)
        .json({ error: "Şirket adını ve geçerli alanları kontrol et." });
    const c = parsed.data;
    db.prepare(
      "INSERT INTO employer_profiles(userId,companyName,description,location,website,updatedAt) VALUES(?,?,?,?,?,?) ON CONFLICT(userId) DO UPDATE SET companyName=excluded.companyName,description=excluded.description,location=excluded.location,website=excluded.website,updatedAt=excluded.updatedAt",
    ).run(
      req.user.id,
      c.companyName,
      c.description,
      c.location,
      c.website,
      new Date().toISOString(),
    );
    const warning = await changed();
    res.json({ company: c, warning });
  });
  app.get("/api/employer/applications", employer, (req, res) => {
    const rows = db
      .prepare(
        "SELECT a.*,u.name,u.email,u.username,p.data AS profileData,j.data AS jobData,j.ownerId FROM account_applications a JOIN users u ON u.id=a.userId JOIN jobs j ON j.id=a.jobId LEFT JOIN account_profiles p ON p.userId=a.userId WHERE (?=1 OR j.ownerId=?) ORDER BY a.createdAt DESC",
      )
      .all(req.user.role === "admin" ? 1 : 0, req.user.id);
    res.json({
      applications: rows.map((a) => {
        const stored = JSON.parse(a.snapshot || "{}"),
          p = Object.keys(stored).length
            ? stored
            : JSON.parse(a.profileData || "{}"),
          j = JSON.parse(a.jobData);
        return {
          userId: a.userId,
          jobId: a.jobId,
          name: p.name || a.name,
          email: p.email || a.email,
          username: a.username,
          profile: {
            title: p.title || "",
            bio: p.bio || "",
            location: p.location || "",
            skills: p.skills || [],
          },
          jobTitle: j.title,
          company: j.company,
          status: a.status,
          note: a.note,
          employerMessage: a.employerMessage,
          createdAt: a.createdAt,
          updatedAt: a.updatedAt,
          history: db
            .prepare(
              "SELECT status,message,createdAt FROM application_events WHERE userId=? AND jobId=? ORDER BY id",
            )
            .all(a.userId, a.jobId),
        };
      }),
    });
  });
  app.patch(
    "/api/employer/jobs/:jobId/applications/:userId",
    employer,
    async (req, res) => {
      const parsed = z
        .object({
          status: z.enum(applicationStatuses),
          message: z.string().trim().max(2000).default(""),
        })
        .strict()
        .safeParse(req.body);
      if (
        !parsed.success ||
        !idValid(req.params.jobId) ||
        !idValid(req.params.userId)
      )
        return res
          .status(400)
          .json({ error: "Geçersiz başvuru veya değerlendirme." });
      const jobId = Number(req.params.jobId),
        userId = Number(req.params.userId);
      if (!owned(jobId, req.user))
        return res.status(404).json({ error: "Başvuru bulunamadı." });
      const application = db
        .prepare(
          "SELECT * FROM account_applications WHERE userId=? AND jobId=?",
        )
        .get(userId, jobId);
      if (!application)
        return res.status(404).json({ error: "Başvuru bulunamadı." });
      const { status, message } = parsed.data,
        now = new Date().toISOString();
      if (
        application.status !== status ||
        application.employerMessage !== message
      ) {
        db.exec("BEGIN IMMEDIATE");
        try {
          db.prepare(
            "UPDATE account_applications SET status=?,employerMessage=?,updatedAt=? WHERE userId=? AND jobId=?",
          ).run(status, message, now, userId, jobId);
          db.prepare(
            "INSERT INTO application_events(userId,jobId,actorId,status,message,createdAt) VALUES(?,?,?,?,?,?)",
          ).run(userId, jobId, req.user.id, status, message, now);
          db.exec("COMMIT");
        } catch (e) {
          db.exec("ROLLBACK");
          throw e;
        }
      }
      const warning = await changed();
      res.json({ ok: true, warning });
    },
  );
  app.get("/api/admin/career/overview", admin, (_req, res) =>
    res.json({
      users: db.prepare("SELECT count(*) n FROM users").get().n,
      candidates: db
        .prepare(
          "SELECT count(*) n FROM users WHERE accountType='candidate' AND role<>'admin'",
        )
        .get().n,
      employers: db
        .prepare("SELECT count(*) n FROM users WHERE accountType='employer'")
        .get().n,
      jobs: db.prepare("SELECT count(*) n FROM jobs").get().n,
      applications: db
        .prepare("SELECT count(*) n FROM account_applications")
        .get().n,
      messages: db
        .prepare("SELECT count(*) n FROM contact_messages WHERE status='Yeni'")
        .get().n,
    }),
  );
  app.get("/api/admin/career/users", admin, (_req, res) =>
    res.json({
      users: db
        .prepare(
          "SELECT u.id,u.name,u.username,u.email,u.role,u.accountType,u.createdAt,e.companyName FROM users u LEFT JOIN employer_profiles e ON e.userId=u.id ORDER BY u.id DESC",
        )
        .all(),
    }),
  );
}
