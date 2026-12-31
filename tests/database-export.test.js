import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { createApp } from "../server/app.js";
import { exportDatabase } from "../server/export-database.js";

test("inceleme kopyası WAL verisini korur, SQL çıktısı aynı verileri ve görünümleri geri yükler", async () => {
  const dir = mkdtempSync(path.join(tmpdir(), "kariyerly-export-"));
  const source = path.join(dir, "source.sqlite");
  const { db } = createApp(source);
  try {
    const userId = Number(
      db
        .prepare(
          "INSERT INTO users(email,name,passwordHash,salt,createdAt) VALUES(?,?,?,?,?)",
        )
        .run(
          "export@example.com",
          "Dışa Aktarım",
          "test-hash",
          "test-salt",
          new Date().toISOString(),
        ).lastInsertRowid,
    );
    db.prepare("INSERT INTO account_profiles VALUES(?,?)").run(
      userId,
      JSON.stringify({ name: "Dışa Aktarım", skills: ["SQL"] }),
    );
    db.prepare("INSERT INTO account_saved VALUES(?,?)").run(userId, 1);
    db.prepare("INSERT INTO sessions VALUES(?,?,?)").run(
      "test-session-hash",
      userId,
      Date.now() + 10000,
    );
    const row = db
      .prepare("SELECT id,data FROM jobs ORDER BY id LIMIT 1")
      .get();
    const job = JSON.parse(row.data);
    job.title = "Öğrencinin 'SQL' denemesi";
    db.prepare("UPDATE jobs SET data=? WHERE id=?").run(
      JSON.stringify(job),
      row.id,
    );
    db.prepare("INSERT INTO saved VALUES(?)").run(row.id);
    db.prepare("INSERT INTO applications VALUES(?,?,?,?)").run(
      row.id,
      "Mülakat",
      "Not: 'sunum'\nikinci satır",
      new Date().toISOString(),
    );
    const result = await exportDatabase(source, path.join(dir, "output"));
    const copy = new DatabaseSync(result.databasePath, { readOnly: true });
    const restored = new DatabaseSync(":memory:");
    try {
      restored.exec(readFileSync(result.sqlPath, "utf8"));
      for (const table of [
        "jobs",
        "profile",
        "saved",
        "applications",
        "users",
        "account_profiles",
        "account_saved",
        "account_applications",
      ])
        assert.deepEqual(
          restored.prepare(`SELECT * FROM ${table} ORDER BY 1`).all(),
          copy.prepare(`SELECT * FROM ${table} ORDER BY 1`).all(),
        );
      assert.equal(
        copy.prepare("SELECT baslik FROM v_ilanlar WHERE ilan_id=?").get(row.id)
          .baslik,
        job.title,
      );
      assert.equal(
        restored.prepare("SELECT durum FROM v_basvurular").get().durum,
        "Mülakat",
      );
      assert.equal(
        copy.prepare("PRAGMA integrity_check").get().integrity_check,
        "ok",
      );
      assert.deepEqual(restored.prepare("PRAGMA foreign_key_check").all(), []);
      assert.equal(
        copy.prepare("SELECT COUNT(*) AS n FROM sessions").get().n,
        0,
      );
      assert.equal(db.prepare("SELECT COUNT(*) AS n FROM sessions").get().n, 1);
      assert.equal(
        restored
          .prepare("SELECT COUNT(*) AS n FROM v_hesap_kaydedilenler")
          .get().n,
        1,
      );
      assert.equal(db.prepare("SELECT COUNT(*) AS n FROM saved").get().n, 1);
      assert.equal(
        restored
          .prepare("SELECT seq FROM sqlite_sequence WHERE name='jobs'")
          .get().seq,
        copy.prepare("SELECT seq FROM sqlite_sequence WHERE name='jobs'").get()
          .seq,
      );
    } finally {
      copy.close();
      restored.close();
    }
  } finally {
    db.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
