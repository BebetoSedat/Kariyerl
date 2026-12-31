import { createApp } from "./app.js";
import { mkdirSync } from "node:fs";
import { exportDatabase } from "./export-database.js";

if (!process.argv.includes("--confirm")) {
  console.error(
    "Bu komut tüm ilan, başvuru ve kullanıcı verilerini temizler; tek admin hesabını korur. Çalıştırmak için --confirm ekle.",
  );
  process.exitCode = 1;
} else {
  const { db } = createApp(undefined, { seedDemo: false });
  try {
    const admin = db
      .prepare(
        "SELECT id,email FROM users WHERE username='admin' AND role='admin'",
      )
      .get();
    if (!admin)
      throw Error("admin adlı yönetici bulunamadı. Hiçbir veri silinmedi.");
    mkdirSync("data/backups", { recursive: true });
    const backup = "data/backups/before-reset-" + Date.now() + ".sqlite";
    db.prepare("VACUUM INTO ?").run(backup);
    db.exec("PRAGMA foreign_keys=OFF; BEGIN IMMEDIATE");
    try {
      const tables = db
        .prepare(
          "SELECT name FROM sqlite_schema WHERE type='table' AND name NOT LIKE 'sqlite_%'",
        )
        .all();
      for (const { name } of tables) {
        if (name === "users")
          db.prepare("DELETE FROM users WHERE id<>?").run(admin.id);
        else db.exec('DELETE FROM "' + name.replaceAll('"', '""') + '"');
      }
      db.prepare(
        "UPDATE users SET name='Yönetici',accountType='candidate' WHERE id=?",
      ).run(admin.id);
      const profile = JSON.stringify({
        name: "Yönetici",
        email: admin.email,
        title: "Yönetici",
        location: "Belirtilmedi",
        bio: "",
        skills: [],
      });
      db.prepare("INSERT INTO profile(id,data) VALUES(1,?)").run(profile);
      db.prepare("INSERT INTO account_profiles(userId,data) VALUES(?,?)").run(
        admin.id,
        profile,
      );
      db.exec("COMMIT; PRAGMA foreign_keys=ON");
    } catch (error) {
      db.exec("ROLLBACK; PRAGMA foreign_keys=ON");
      throw error;
    }
    if (db.prepare("PRAGMA foreign_key_check").all().length)
      throw Error("İlişki kontrolü başarısız.");
    db.exec("VACUUM; PRAGMA wal_checkpoint(TRUNCATE)");
    await exportDatabase("data/kariyerly.sqlite", "veritabani");
    console.log(
      "Veritabanı sıfırlandı. Yalnızca admin hesabı ve boş profili kaldı. Yönetici şifresi korundu. Yerel yedek: " +
        backup,
    );
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    db.close();
  }
}
