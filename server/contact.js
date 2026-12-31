import { z } from "zod";
const contactSchema = z
  .object({
    subject: z.string().trim().min(3).max(120),
    message: z.string().trim().min(20).max(3000),
  })
  .strict();
const statusSchema = z.object({ status: z.enum(["Yeni", "Okundu"]) }).strict();
export function installContact(app, db, { onChange } = {}) {
  db.exec(`CREATE TABLE IF NOT EXISTS contact_messages(id INTEGER PRIMARY KEY,userId INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,email TEXT NOT NULL,subject TEXT NOT NULL,message TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'Yeni' CHECK(status IN ('Yeni','Okundu')),createdAt TEXT NOT NULL);
  CREATE INDEX IF NOT EXISTS idx_contact_user ON contact_messages(userId,createdAt);
  CREATE VIEW IF NOT EXISTS v_destek_mesajlari AS SELECT m.id AS mesaj_id,m.userId AS kullanici_id,u.name AS ad_soyad,m.email AS eposta,m.subject AS konu,m.message AS mesaj,m.status AS durum,m.createdAt AS tarih FROM contact_messages m JOIN users u ON u.id=m.userId;`);
  const changed = () => {
    try {
      Promise.resolve(onChange?.()).catch(() => {});
    } catch {}
  };
  const auth = (req, res, next) =>
    req.user
      ? next()
      : res.status(401).json({ message: "Oturum açmalısınız." });
  const admin = (req, res, next) =>
    req.user?.role === "admin"
      ? next()
      : res.status(403).json({ message: "Yönetici yetkisi gerekli." });
  app.post("/api/contact", auth, (req, res) => {
    const parsed = contactSchema.safeParse(req.body);
    if (!parsed.success)
      return res
        .status(400)
        .json({ message: "Konu 3–120, mesaj 20–3000 karakter olmalı." });
    const count = db
      .prepare(
        "SELECT count(*) AS n FROM contact_messages WHERE userId=? AND createdAt>=?",
      )
      .get(req.user.id, new Date(Date.now() - 60000).toISOString()).n;
    if (count >= 5) {
      res.set("Retry-After", "60");
      return res.status(429).json({
        message: "Bir dakika içinde en fazla 5 mesaj gönderebilirsiniz.",
      });
    }
    const createdAt = new Date().toISOString();
    const { subject, message } = parsed.data;
    const result = db
      .prepare(
        "INSERT INTO contact_messages(userId,email,subject,message,createdAt) VALUES(?,?,?,?,?)",
      )
      .run(req.user.id, req.user.email, subject, message, createdAt);
    changed();
    res.status(201).json({
      id: Number(result.lastInsertRowid),
      subject,
      message,
      status: "Yeni",
      createdAt,
    });
  });
  app.get("/api/contact/mine", auth, (req, res) =>
    res.json({
      messages: db
        .prepare(
          "SELECT id,subject,message,status,createdAt FROM contact_messages WHERE userId=? ORDER BY id DESC",
        )
        .all(req.user.id),
    }),
  );
  app.get("/api/admin/messages", auth, admin, (req, res) =>
    res.json({
      messages: db
        .prepare(
          "SELECT m.*,u.name AS userName FROM contact_messages m JOIN users u ON u.id=m.userId ORDER BY m.id DESC",
        )
        .all(),
    }),
  );
  app.patch("/api/admin/messages/:id", auth, admin, (req, res) => {
    const parsed = statusSchema.safeParse(req.body);
    if (
      !parsed.success ||
      !/^[1-9]\d*$/.test(req.params.id) ||
      !Number.isSafeInteger(Number(req.params.id))
    )
      return res.status(400).json({ message: "Geçersiz mesaj veya durum." });
    const result = db
      .prepare("UPDATE contact_messages SET status=? WHERE id=?")
      .run(parsed.data.status, Number(req.params.id));
    if (!result.changes)
      return res.status(404).json({ message: "Mesaj bulunamadı." });
    changed();
    res.json({
      message: db
        .prepare(
          "SELECT m.*,u.name AS userName FROM contact_messages m JOIN users u ON u.id=m.userId WHERE m.id=?",
        )
        .get(Number(req.params.id)),
    });
  });
}
