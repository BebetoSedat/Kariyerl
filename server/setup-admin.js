import { createApp } from "./app.js";
import { randomBytes, scryptSync } from "node:crypto";
import { exportDatabase } from "./export-database.js";

const password = process.env.KARIYERLY_ADMIN_PASSWORD;
if (!password || password.length < 10 || password.length > 128) {
  console.error(
    "KARIYERLY_ADMIN_PASSWORD ortam değişkeninde 10–128 karakterlik bir şifre belirt.",
  );
  process.exitCode = 1;
} else {
  const email = (process.env.KARIYERLY_ADMIN_EMAIL || "admin@example.test")
    .trim()
    .toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    throw Error("Geçersiz yönetici e-postası.");
  const { db } = createApp(undefined, { seedDemo: false });
  try {
    if (db.prepare("SELECT count(*) n FROM users").get().n)
      throw Error(
        "Veritabanında hesap var; mevcut hesapların üzerine yazılmadı.",
      );
    const salt = randomBytes(16).toString("hex");
    const passwordHash = scryptSync(password, salt, 64).toString("hex");
    db.exec("BEGIN IMMEDIATE");
    try {
      const result = db
        .prepare(
          "INSERT INTO users(email,name,passwordHash,salt,createdAt,username,role,accountType) VALUES(?,?,?,?,?,'admin','admin','candidate')",
        )
        .run(email, "Yönetici", passwordHash, salt, new Date().toISOString());
      db.prepare("INSERT INTO account_profiles(userId,data) VALUES(?,?)").run(
        Number(result.lastInsertRowid),
        JSON.stringify({
          name: "Yönetici",
          email,
          title: "Yönetici",
          location: "Belirtilmedi",
          bio: "",
          skills: [],
        }),
      );
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
    await exportDatabase("data/kariyerly.sqlite", "veritabani");
    console.log(
      "Yalnızca admin hesabı oluşturuldu. Şifre kodda veya repoda saklanmadı.",
    );
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    db.close();
  }
}
