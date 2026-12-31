import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../server/app.js";

test("support messages persist, isolate users, validate input and require admin access", async (t) => {
  const { app, db } = createApp(":memory:", { exportDirectory: null });
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => {
    server.close();
    db.close();
  });
  const base = `http://127.0.0.1:${server.address().port}/api`;
  function client() {
    let cookie = "";
    return async (path, method = "GET", body) => {
      const res = await fetch(base + path, {
        method,
        headers: { "Content-Type": "application/json", Cookie: cookie },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      if (res.headers.get("set-cookie"))
        cookie = res.headers.get("set-cookie").split(";")[0];
      return { status: res.status, body: await res.json() };
    };
  }
  const a = client(),
    b = client(),
    admin = client(),
    guest = client();
  for (const [c, email] of [
    [a, "support-a@example.com"],
    [b, "support-b@example.com"],
    [admin, "support-admin@example.com"],
  ]) {
    assert.equal(
      (
        await c("/auth/register", "POST", {
          name: "Support Test",
          email,
          password: "GucluParola123!",
        })
      ).status,
      201,
    );
  }
  db.prepare("UPDATE users SET role='admin' WHERE email=?").run(
    "support-admin@example.com",
  );
  const payload = {
    subject: "Eğitim sorusu",
    message: "<script>alert('x')</script> Eğitimime nasıl ulaşabilirim?",
  };
  assert.equal((await guest("/contact", "POST", payload)).status, 401);
  assert.equal((await a("/admin/messages")).status, 403);
  for (const invalid of [
    { subject: "aa", message: payload.message },
    { subject: payload.subject, message: "short" },
    { ...payload, email: "forged@example.com" },
    { ...payload, userId: 2 },
    { ...payload, message: "x".repeat(3001) },
    { ...payload, subject: "x".repeat(121) },
  ]) {
    assert.equal((await a("/contact", "POST", invalid)).status, 400);
  }
  const saved = await a("/contact", "POST", payload);
  assert.equal(saved.status, 201);
  assert.equal(saved.body.status, "Yeni");
  assert.equal(saved.body.message, payload.message);
  assert.equal(
    db
      .prepare("SELECT email FROM contact_messages WHERE id=?")
      .get(saved.body.id).email,
    "support-a@example.com",
  );
  assert.equal((await b("/contact/mine")).body.messages.length, 0);
  assert.equal(
    (await a("/contact/mine")).body.messages[0].message,
    payload.message,
  );
  assert.equal(
    (await b(`/admin/messages/${saved.body.id}`, "PATCH", { status: "Okundu" }))
      .status,
    403,
  );
  const inbox = await admin("/admin/messages");
  assert.equal(inbox.status, 200);
  assert.equal(inbox.body.messages[0].userName, "Support Test");
  assert.equal(
    (
      await admin(`/admin/messages/${saved.body.id}`, "PATCH", {
        status: "Silindi",
      })
    ).status,
    400,
  );
  assert.equal(
    (await admin("/admin/messages/999999", "PATCH", { status: "Okundu" }))
      .status,
    404,
  );
  assert.equal(
    (
      await admin(`/admin/messages/${saved.body.id}`, "PATCH", {
        status: "Okundu",
      })
    ).body.message.status,
    "Okundu",
  );
  assert.equal((await a("/contact/mine")).body.messages[0].status, "Okundu");
  assert.equal(
    (
      await admin(`/admin/messages/${saved.body.id}`, "PATCH", {
        status: "Yeni",
      })
    ).body.message.status,
    "Yeni",
  );
  for (let n = 0; n < 4; n++)
    assert.equal((await a("/contact", "POST", payload)).status, 201);
  assert.equal((await a("/contact", "POST", payload)).status, 429);
  assert.equal((await b("/contact", "POST", payload)).status, 201);
  assert.equal(
    db.prepare("SELECT count(*) AS n FROM v_destek_mesajlari").get().n,
    6,
  );
});
