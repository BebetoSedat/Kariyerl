import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createApp } from "../server/app.js";
import { register } from "./helpers.js";

test("hesap, oturum, profil ve kişisel kayıtlar yeniden başlatmada korunur", async () => {
  const dir = mkdtempSync(path.join(tmpdir(), "kariyerly-persist-"));
  const file = path.join(dir, "test.sqlite");
  let instance, server, base, cookie;
  async function open() {
    instance = createApp(file);
    server = instance.app.listen(0, "127.0.0.1");
    await new Promise((r) => server.once("listening", r));
    base = `http://127.0.0.1:${server.address().port}/api`;
  }
  async function close() {
    await new Promise((r) => server.close(r));
    instance.db.close();
  }
  const request = (url, method = "GET", body) =>
    fetch(base + url, {
      method,
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  try {
    await open();
    cookie = await register(base);
    const profile = {
      name: "Kalıcı Kullanıcı",
      email: "test@example.com",
      title: "Geliştirici",
      location: "Ankara",
      bio: "Kalıcı profil",
      skills: ["JavaScript"],
    };
    assert.equal((await request("/profile", "PUT", profile)).status, 200);
    await request("/saved/1", "PUT");
    await request("/applications/1", "POST", { note: "Kalıcı not" });
    await close();
    await open();
    const response = await request("/state");
    assert.equal(response.status, 200);
    const state = await response.json();
    assert.equal(state.profile.name, profile.name);
    assert.deepEqual(state.saved, [1]);
    assert.equal(state.applications[0].note, "Kalıcı not");
    instance.db.exec("DELETE FROM jobs;");
    await close();
    await open();
    assert.equal(
      instance.db.prepare("SELECT COUNT(*) AS n FROM jobs").get().n,
      0,
    );
  } finally {
    if (server?.listening) await close();
    rmSync(dir, { recursive: true, force: true });
  }
});
