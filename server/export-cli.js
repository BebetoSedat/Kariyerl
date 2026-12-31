import { createApp } from "./app.js";
import { exportDatabase } from "./export-database.js";

try {
  const { db } = createApp(undefined, { seedDemo: false });
  db.close();
  const result = await exportDatabase("data/kariyerly.sqlite", "veritabani");
  console.log("İnceleme veritabanı:", result.databasePath);
  console.log("SQL yedeği:", result.sqlPath);
  console.log("Kayıt sayıları:", JSON.stringify(result.counts));
} catch (error) {
  console.error("Veritabanı dışa aktarılamadı:", error.message);
  process.exitCode = 1;
}
