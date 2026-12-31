import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../server/app.js";

test("üyelik, oturum koruması, hesap izolasyonu, ilan yetkisi ve çıkış", async (t) => {
  const { app, db } = createApp(":memory:");
  const server = app.listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  t.after(() => {
    server.close();
    db.close();
  });
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const client = () => {
    let cookie = "";
    return async (p, m = "GET", b) => {
      const r = await fetch(base + p, {
        method: m,
        headers: { "Content-Type": "application/json", Cookie: cookie },
        body: b === undefined ? undefined : JSON.stringify(b),
      });
      if (r.headers.get("set-cookie"))
        cookie = r.headers.get("set-cookie").split(";")[0];
      return { status: r.status, body: await r.json(), headers: r.headers };
    };
  };
  const a = client(),
    b = client(),
    guest = client();
  for (const [p, m, body] of [
    ["/state", "GET"],
    ["/profile", "PUT", {}],
    ["/jobs", "POST", {}],
    ["/saved/1", "PUT"],
    ["/applications/1", "POST", {}],
    ["/ai/match", "POST", {}],
    ["/ai/status", "GET"],
  ])
    assert.equal((await guest(p, m, body)).status, 401);
  assert.equal(
    (
      await a("/auth/register", "POST", {
        name: "Ali Test",
        email: "ali@example.com",
        password: "short",
      })
    ).status,
    400,
  );
  let registered = await a("/auth/register", "POST", {
    name: "Ali Test",
    email: "ALI@example.com",
    password: "GucluParola123!",
  });
  assert.equal(registered.status, 201);
  assert.match(registered.headers.get("set-cookie"), /HttpOnly/);
  assert.match(registered.headers.get("set-cookie"), /SameSite=Strict/);
  assert.equal(
    (
      await guest("/auth/register", "POST", {
        name: "Ali Test",
        email: "ali@example.com",
        password: "GucluParola123!",
      })
    ).status,
    409,
  );
  assert.equal(
    (
      await b("/auth/register", "POST", {
        name: "Ayşe Test",
        email: "ayse@example.com",
        password: "GucluParola123!",
      })
    ).status,
    201,
  );
  await a("/saved/1", "PUT");
  await a("/applications/1", "POST", { note: "Özel başvuru" });
  let state = (await b("/state")).body;
  assert.deepEqual(state.saved, []);
  assert.deepEqual(state.applications, []);
  assert.equal(state.profile.name, "Ayşe Test");
  assert.equal(
    (await b("/applications/1", "PATCH", { status: "Mülakat" })).status,
    403,
  );
  assert.equal((await b("/applications/1", "DELETE")).status, 404);
  const job = {
    title: "Test Yazılımcı",
    company: "Test",
    location: "Ankara",
    type: "Tam zamanlı",
    mode: "Uzaktan",
    level: "Junior",
    salary: 50000,
    skills: ["JavaScript"],
    description: "Test için yeterli uzunlukta bir açıklama.",
  };
  db.prepare(
    "UPDATE users SET accountType='employer' WHERE email='ali@example.com'",
  ).run();
  const created = await a("/jobs", "POST", job);
  assert.equal(created.status, 201);
  assert.equal((await b(`/jobs/${created.body.id}`, "PATCH", job)).status, 403);
  assert.equal((await b(`/jobs/${created.body.id}`, "DELETE")).status, 403);
  assert.equal((await a("/jobs/1", "DELETE")).status, 403);
  assert.equal((await a(`/jobs/${created.body.id}`, "DELETE")).status, 200);
  db.prepare(
    "UPDATE users SET accountType='candidate' WHERE email='ali@example.com'",
  ).run();
  assert.equal((await a("/auth/logout", "POST", {})).status, 200);
  const replay = await fetch(base + "/state", {
    headers: { Cookie: registered.headers.get("set-cookie").split(";")[0] },
  });
  assert.equal(replay.status, 401);
  assert.equal((await a("/state")).status, 401);
  assert.equal(
    (
      await a("/auth/login", "POST", {
        email: "ali@example.com",
        password: "yanlisparola",
      })
    ).status,
    401,
  );
  assert.equal(
    (
      await a("/auth/login", "POST", {
        email: "ali@example.com",
        password: "GucluParola123!",
      })
    ).status,
    200,
  );
  state = (await a("/state")).body;
  assert.deepEqual(state.saved, [1]);
  assert.equal(state.applications[0].note, "Özel başvuru");
  const user = db
    .prepare("SELECT * FROM users WHERE email=?")
    .get("ali@example.com");
  assert.ok(!JSON.stringify(user).includes("GucluParola123!"));
  db.prepare("UPDATE sessions SET expiresAt=0").run();
  assert.equal((await a("/state")).status, 401);
  const cross = await fetch(base + "/auth/login", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: "https://foreign.example",
    },
    body: JSON.stringify({
      email: "ali@example.com",
      password: "GucluParola123!",
    }),
  });
  assert.equal(cross.status, 403);
});

test("giriş denemeleri sınırlandırılır, bozuk JSON reddedilir", async (t) => {
  const { app, db } = createApp(":memory:");
  const server = app.listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  t.after(() => {
    server.close();
    db.close();
  });
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const malformed = await fetch(base + "/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{bad",
  });
  assert.equal(malformed.status, 400);
  for (let i = 0; i < 20; i++) {
    const response = await fetch(base + "/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "unknown@example.com",
        password: "LongPassword123!",
      }),
    });
    assert.equal(response.status, 401);
  }
  const limited = await fetch(base + "/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  });
  assert.equal(limited.status, 429);
  assert.ok(Number(limited.headers.get("retry-after")) > 0);
});
