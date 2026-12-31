import { z } from "zod";

export function installSupport(app, db, { onChange } = {}) {
  db.exec(`CREATE TABLE IF NOT EXISTS support_replies(
    id INTEGER PRIMARY KEY, messageId INTEGER NOT NULL REFERENCES contact_messages(id) ON DELETE CASCADE,
    userId INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK(role IN ('user','admin')),message TEXT NOT NULL,createdAt TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS idx_support_thread ON support_replies(messageId,id);
    CREATE VIEW IF NOT EXISTS v_destek_yanitlari AS SELECT r.id,r.messageId AS mesaj_id,u.name AS gonderen,r.role AS rol,r.message AS yanit,r.createdAt AS tarih FROM support_replies r JOIN users u ON u.id=r.userId;`);
  const presence = new Map();
  const auth = (req, res, next) =>
    req.user
      ? next()
      : res.status(401).json({ message: "Mesaj göndermek için giriş yap." });
  const body = z
    .object({ message: z.string().trim().min(3).max(2000) })
    .strict();
  const changed = async () => {
    try {
      await onChange?.();
    } catch {}
  };
  const thread = (req, res, next) => {
    if (
      !/^[1-9]\d*$/.test(req.params.id) ||
      !Number.isSafeInteger(Number(req.params.id))
    )
      return res.status(400).json({ message: "Geçersiz görüşme." });
    const row = db
      .prepare("SELECT * FROM contact_messages WHERE id=?")
      .get(Number(req.params.id));
    if (!row || (row.userId !== req.user.id && req.user.role !== "admin"))
      return res.status(404).json({ message: "Görüşme bulunamadı." });
    req.thread = row;
    next();
  };
  const replies = (id) =>
    db
      .prepare(
        "SELECT r.*,u.name AS name FROM support_replies r JOIN users u ON u.id=r.userId WHERE messageId=? ORDER BY r.id",
      )
      .all(id);
  const limited = (id) =>
    db
      .prepare(
        "SELECT count(*) AS n FROM support_replies WHERE userId=? AND createdAt>=?",
      )
      .get(id, new Date(Date.now() - 60000).toISOString()).n >= 20;
  app.post("/api/support/threads", auth, async (req, res) => {
    const parsed = body.safeParse(req.body);
    if (!parsed.success)
      return res.status(400).json({ message: "Mesaj 3–2000 karakter olmalı." });
    const n = db
      .prepare(
        "SELECT count(*) AS n FROM contact_messages WHERE userId=? AND createdAt>=?",
      )
      .get(req.user.id, new Date(Date.now() - 60000).toISOString()).n;
    if (n >= 5)
      return res.status(429).json({
        message: "Çok fazla yeni görüşme. Bir dakika sonra yeniden dene.",
      });
    const text = parsed.data.message,
      createdAt = new Date().toISOString();
    const row = db
      .prepare(
        "INSERT INTO contact_messages(userId,email,subject,message,createdAt) VALUES(?,?,?,?,?)",
      )
      .run(
        req.user.id,
        req.user.email,
        "Destek: " + text.slice(0, 65),
        text,
        createdAt,
      );
    await changed();
    res.status(201).json({ id: Number(row.lastInsertRowid) });
  });
  app.get("/api/support/threads/:id", auth, thread, (req, res) =>
    res.json({ thread: req.thread, replies: replies(req.thread.id) }),
  );
  app.post(
    "/api/support/threads/:id/replies",
    auth,
    thread,
    async (req, res) => {
      const parsed = body.safeParse(req.body);
      if (!parsed.success)
        return res
          .status(400)
          .json({ message: "Yanıt 3–2000 karakter olmalı." });
      if (limited(req.user.id))
        return res
          .status(429)
          .json({ message: "Biraz bekleyip yeniden gönder." });
      db.exec("BEGIN IMMEDIATE");
      try {
        db.prepare(
          "INSERT INTO support_replies(messageId,userId,role,message,createdAt) VALUES(?,?,?,?,?)",
        ).run(
          req.thread.id,
          req.user.id,
          req.user.role,
          parsed.data.message,
          new Date().toISOString(),
        );
        db.prepare("UPDATE contact_messages SET status=? WHERE id=?").run(
          req.user.role === "admin" ? "Okundu" : "Yeni",
          req.thread.id,
        );
        db.exec("COMMIT");
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
      await changed();
      res.status(201).json({ replies: replies(req.thread.id) });
    },
  );
  const pages = new Set([
    "ana-sayfa",
    "giris",
    "kayit",
    "panel",
    "is-ilanlari",
    "stajlar",
    "isveren-paneli",
    "ilanlarim",
    "gelen-basvurular",
    "sirket-profili",
    "hesap-ayarlari",
    "profil",
    "kaydedilenler",
    "basvurularim",
    "yonetim",
    "rehber",
    "hakkimizda",
    "iletisim",
    "isverenler",
    "sss",
    "ilan-ekle",
    "admin-giris",
  ]);
  const prune = () => {
    for (const [id, p] of presence)
      if (p.seen < Date.now() - 90000) presence.delete(id);
  };
  app.post("/api/support/presence", auth, (req, res) => {
    const parsed = z
      .object({ page: z.string().max(40) })
      .strict()
      .safeParse(req.body);
    if (!parsed.success)
      return res.status(400).json({ message: "Geçersiz sayfa." });
    prune();
    presence.set(req.user.id, {
      id: req.user.id,
      name: req.user.name,
      page: pages.has(parsed.data.page) ? parsed.data.page : "rehber",
      seen: Date.now(),
    });
    res.json({ ok: true });
  });
  app.get("/api/admin/presence", auth, (req, res) => {
    if (req.user.role !== "admin")
      return res.status(403).json({ message: "Yönetici yetkisi gerekli." });
    prune();
    res.json({ users: [...presence.values()] });
  });
}
