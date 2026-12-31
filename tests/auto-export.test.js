import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createApp } from "../server/app.js";

test("eşzamanlı yeni üyelikler SQL dosyasına otomatik yazılır; eski hesaba tekrar girilir", async () => {
  const dir = mkdtempSync(path.join(tmpdir(), "kariyerly-auto-"));
  const exportDirectory = path.join(dir, "review");
  const { app, db } = createApp(path.join(dir, "source.sqlite"), {
    exportDirectory,
  });
  const server = app.listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  const base = `http://127.0.0.1:${server.address().port}/api`;
  try {
    const register = async (name, email) => {
      const r = await fetch(base + "/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password: "KayitParola123!" }),
      });
      assert.equal(r.status, 201);
      assert.equal((await r.json()).exportWarning, undefined);
      return r.headers.get("set-cookie").split(";")[0];
    };
    const firstCookie = await register(
      "Birinci Kullanıcı",
      "first@example.com",
    );
    let restored = new DatabaseSync(":memory:");
    restored.exec(
      readFileSync(path.join(exportDirectory, "kariyerly.sql"), "utf8"),
    );
    assert.equal(
      restored.prepare("SELECT COUNT(*) AS n FROM users").get().n,
      1,
    );
    restored.close();
    await fetch(base + "/auth/logout", {
      method: "POST",
      headers: { Cookie: firstCookie },
    });
    await Promise.all([
      register("İkinci Kullanıcı", "second@example.com"),
      register("Üçüncü Kullanıcı", "third@example.com"),
    ]);
    restored = new DatabaseSync(":memory:");
    try {
      restored.exec(
        readFileSync(path.join(exportDirectory, "kariyerly.sql"), "utf8"),
      );
      assert.equal(
        restored.prepare("SELECT COUNT(*) AS n FROM users").get().n,
        3,
      );
      assert.equal(
        restored.prepare("SELECT COUNT(*) AS n FROM sessions").get().n,
        0,
      );
      assert.deepEqual(restored.prepare("PRAGMA foreign_key_check").all(), []);
    } finally {
      restored.close();
    }
    const login = await fetch(base + "/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "first@example.com",
        password: "KayitParola123!",
      }),
    });
    assert.equal(login.status, 200);
    assert.equal((await login.json()).user.name, "Birinci Kullanıcı");
  } finally {
    await new Promise((r) => server.close(r));
    db.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test("SQL çıktı yolu yazılamazsa üyelik kaybolmaz ve açık uyarı döner", async () => {
  const dir = mkdtempSync(path.join(tmpdir(), "kariyerly-export-error-"));
  const blocked = path.join(dir, "blocked");
  writeFileSync(blocked, "dosya");
  const { app, db } = createApp(path.join(dir, "source.sqlite"), {
    exportDirectory: blocked,
  });
  const server = app.listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  try {
    const r = await fetch(
      `http://127.0.0.1:${server.address().port}/api/auth/register`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Test Kullanıcısı",
          email: "fail@example.com",
          password: "KayitParola123!",
        }),
      },
    );
    assert.equal(r.status, 201);
    const body = await r.json();
    assert.ok(body.exportWarning);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM users").get().n, 1);
  } finally {
    await new Promise((r) => server.close(r));
    db.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
