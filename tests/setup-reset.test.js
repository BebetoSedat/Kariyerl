import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
test("temiz kurulum tek admin oluşturur; sıfırlama şifreyi korur ve diğer verileri temizler", () => {
  const root = process.cwd(),
    dir = mkdtempSync(path.join(tmpdir(), "kariyerly-setup-"));
  const run = (script, args = []) =>
    spawnSync(process.execPath, [path.join(root, "server", script), ...args], {
      cwd: dir,
      encoding: "utf8",
      timeout: 20000,
      env: { ...process.env, KARIYERLY_ADMIN_PASSWORD: "SetupTestParola123!" },
    });
  let db;
  try {
    let r = run("setup-admin.js");
    assert.equal(r.status, 0, r.stderr);
    db = new DatabaseSync(path.join(dir, "data/kariyerly.sqlite"));
    const admin = db.prepare("SELECT * FROM users").get();
    assert.equal(admin.username, "admin");
    assert.equal(admin.role, "admin");
    assert.equal(db.prepare("SELECT count(*) n FROM jobs").get().n, 0);
    const query = db.prepare(
      "INSERT INTO users(name,email,username,passwordHash,salt,createdAt,accountType) VALUES('Silinecek','delete@example.test','deleted',?,?,?,'candidate')",
    );
    query.run(admin.passwordHash, admin.salt, new Date().toISOString());
    db.prepare("INSERT INTO jobs(data,ownerId) VALUES(?,?)").run(
      JSON.stringify({ title: "Silinecek ilan" }),
      admin.id,
    );
    db.close();
    db = null;
    r = run("reset-database.js");
    assert.notEqual(r.status, 0);
    r = run("reset-database.js", ["--confirm"]);
    assert.equal(r.status, 0, r.stderr);
    db = new DatabaseSync(path.join(dir, "data/kariyerly.sqlite"));
    assert.equal(db.prepare("SELECT count(*) n FROM users").get().n, 1);
    assert.equal(
      db.prepare("SELECT passwordHash FROM users").get().passwordHash,
      admin.passwordHash,
    );
    for (const name of [
      "jobs",
      "sessions",
      "account_applications",
      "contact_messages",
      "employer_profiles",
    ])
      assert.equal(db.prepare("SELECT count(*) n FROM " + name).get().n, 0);
    assert.equal(
      db.prepare("PRAGMA integrity_check").get().integrity_check,
      "ok",
    );
    assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(), []);
    assert.equal(readdirSync(path.join(dir, "data/backups")).length, 1);
    const sql = new DatabaseSync(":memory:");
    sql.exec(readFileSync(path.join(dir, "veritabani/kariyerly.sql"), "utf8"));
    assert.equal(sql.prepare("SELECT count(*) n FROM users").get().n, 1);
    sql.close();
    db.close();
    db = null;
    r = run("setup-admin.js");
    assert.notEqual(r.status, 0);
  } finally {
    db?.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
