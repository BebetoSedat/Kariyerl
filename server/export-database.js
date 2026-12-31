import { DatabaseSync, backup } from "node:sqlite";
import {
  mkdirSync,
  writeFileSync,
  renameSync,
  unlinkSync,
  existsSync,
} from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";

const identifier = (value) => '"' + value.replaceAll('"', '""') + '"';
function literal(value) {
  if (value === null) return "NULL";
  if (typeof value === "number" || typeof value === "bigint")
    return String(value);
  if (value instanceof Uint8Array)
    return "X'" + Buffer.from(value).toString("hex") + "'";
  const str = String(value);
  // A text literal cannot safely contain a NUL in an SQL script.
  if (str.includes("\0"))
    return "CAST(X'" + Buffer.from(str).toString("hex") + "' AS TEXT)";
  return "'" + str.replaceAll("'", "''") + "'";
}

export async function exportDatabase(
  sourcePath,
  outputDirectory,
  { sqlOnly = false } = {},
) {
  const source = path.resolve(sourcePath),
    directory = path.resolve(outputDirectory);
  mkdirSync(directory, { recursive: true });
  const databasePath = path.join(directory, "kariyerly.sqlite");
  const sqlPath = path.join(directory, "kariyerly.sql");
  if (source === databasePath)
    throw new Error("İnceleme kopyası kaynak veritabanının üzerine yazılamaz.");
  const temporary = path.join(directory, `.snapshot-${randomUUID()}.sqlite`);
  const original = new DatabaseSync(source, { readOnly: true });
  try {
    await backup(original, temporary);
  } finally {
    original.close();
  }
  const snapshot = new DatabaseSync(temporary);
  let counts;
  try {
    // Make this a self-contained file, independent of -wal / -shm companions.
    snapshot.exec("PRAGMA journal_mode=DELETE;");
    // A review copy must never allow reuse of live authentication sessions.
    if (
      snapshot
        .prepare("SELECT name FROM sqlite_schema WHERE name='sessions'")
        .get()
    )
      snapshot.exec("DELETE FROM sessions;");
    if (
      snapshot.prepare("PRAGMA integrity_check").get().integrity_check !== "ok"
    )
      throw new Error("Veritabanı bütünlük kontrolü başarısız.");
    if (snapshot.prepare("PRAGMA foreign_key_check").all().length)
      throw new Error("İlişkisel bütünlük kontrolü başarısız.");
    const tables = snapshot
      .prepare(
        "SELECT name,sql FROM sqlite_schema WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
      )
      .all();
    const extra = snapshot
      .prepare(
        "SELECT sql FROM sqlite_schema WHERE type IN ('index','view','trigger') AND sql IS NOT NULL ORDER BY CASE type WHEN 'index' THEN 0 WHEN 'view' THEN 1 ELSE 2 END,name",
      )
      .all();
    const lines = [
      "-- Kariyerly: SQLite SQL yedeği",
      "-- Boş bir SQLite veritabanına aktarılabilir. Kişisel profil ve başvuru verileri içerebilir.",
      `-- Oluşturulma: ${new Date().toISOString()}`,
      "PRAGMA foreign_keys=OFF;",
      "BEGIN TRANSACTION;",
    ];
    for (const table of tables) lines.push(table.sql + ";");
    counts = {};
    for (const table of tables) {
      const columns = snapshot
        .prepare(`PRAGMA table_info(${identifier(table.name)})`)
        .all()
        .map((c) => c.name);
      const rows = snapshot
        .prepare(`SELECT * FROM ${identifier(table.name)} ORDER BY rowid`)
        .all();
      counts[table.name] = rows.length;
      for (const row of rows)
        lines.push(
          `INSERT INTO ${identifier(table.name)} (${columns.map(identifier).join(", ")}) VALUES (${columns.map((c) => literal(row[c])).join(", ")});`,
        );
    }
    // Preserve AUTOINCREMENT high-water marks, including previously deleted IDs.
    if (
      snapshot
        .prepare("SELECT name FROM sqlite_schema WHERE name='sqlite_sequence'")
        .get()
    ) {
      lines.push("DELETE FROM sqlite_sequence;");
      for (const row of snapshot
        .prepare("SELECT name,seq FROM sqlite_sequence")
        .all())
        lines.push(
          `INSERT INTO sqlite_sequence(name,seq) VALUES(${literal(row.name)},${literal(row.seq)});`,
        );
    }
    for (const item of extra) lines.push(item.sql + ";");
    lines.push("COMMIT;", "PRAGMA foreign_keys=ON;", "");
    const sqlTemporary = path.join(directory, `.snapshot-${randomUUID()}.sql`);
    try {
      writeFileSync(sqlTemporary, lines.join("\n"), "utf8");
      renameSync(sqlTemporary, sqlPath);
    } finally {
      if (existsSync(sqlTemporary)) unlinkSync(sqlTemporary);
    }
  } finally {
    snapshot.close();
  }
  if (sqlOnly) {
    unlinkSync(temporary);
    return { databasePath: null, sqlPath, counts };
  }
  try {
    renameSync(temporary, databasePath);
  } catch (error) {
    if (existsSync(temporary)) unlinkSync(temporary);
    throw error;
  }
  return { databasePath, sqlPath, counts };
}
