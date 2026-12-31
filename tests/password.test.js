import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../server/app.js";
test("şifre değişikliği mevcut şifreyi doğrular, diğer oturumları kapatır ve kullanıcı yetkisini korur", async (t) => {
  const { app, db } = createApp(":memory:", { exportDirectory: null });
  const server = app.listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  t.after(() => {
    server.close();
    db.close();
  });
  const base = "http://127.0.0.1:" + server.address().port + "/api/";
  function client() {
    let cookie = "";
    return async (path, body) => {
      const r = await fetch(base + path, {
        method: body ? "POST" : "GET",
        headers: { "Content-Type": "application/json", Cookie: cookie },
        body: body ? JSON.stringify(body) : undefined,
      });
      if (r.headers.get("set-cookie"))
        cookie = r.headers.get("set-cookie").split(";")[0];
      return { status: r.status, data: await r.json() };
    };
  }
  const a = client(),
    second = client(),
    other = client(),
    guest = client();
  const account = {
    name: "Test User",
    email: "password@example.com",
    password: "OncekiSifre123!",
  };
  assert.equal((await a("auth/register", account)).status, 201);
  assert.equal(
    (
      await second("auth/login", {
        email: account.email,
        password: account.password,
      })
    ).status,
    200,
  );
  await other("auth/register", { ...account, email: "other@example.com" });
  const payload = {
    currentPassword: account.password,
    password: "YeniSifre456!",
  };
  assert.equal((await guest("auth/password", payload)).status, 401);
  assert.equal(
    (await a("auth/password", { ...payload, currentPassword: "yanlis" }))
      .status,
    400,
  );
  assert.equal(
    (await a("auth/password", { ...payload, role: "admin" })).status,
    400,
  );
  assert.equal(
    (await a("auth/password", { ...payload, password: "short" })).status,
    400,
  );
  assert.equal((await a("auth/password", payload)).status, 200);
  assert.equal((await a("auth/me")).status, 200);
  assert.equal((await second("auth/me")).status, 401);
  assert.equal((await other("auth/me")).status, 200);
  assert.equal(
    (
      await guest("auth/login", {
        email: account.email,
        password: account.password,
      })
    ).status,
    401,
  );
  const login = await guest("auth/login", {
    email: account.email,
    password: payload.password,
  });
  assert.equal(login.status, 200);
  assert.equal(login.data.user.role, "user");
  assert.notEqual(
    db
      .prepare("SELECT passwordHash FROM users WHERE email=?")
      .get(account.email).passwordHash,
    payload.password,
  );
});
