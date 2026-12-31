import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../server/app.js";
test("destek görüşmeleri hesaba özel kalır; yönetici yanıtı ve geçici aktif kullanıcı listesi çalışır", async (t) => {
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
    return async (path, method = "GET", body) => {
      const res = await fetch(base + path, {
        method,
        headers: { "Content-Type": "application/json", Cookie: cookie },
        body: body ? JSON.stringify(body) : undefined,
      });
      const c = res.headers.get("set-cookie");
      if (c) cookie = c.split(";")[0];
      return { status: res.status, data: await res.json() };
    };
  }
  const a = client(),
    b = client(),
    admin = client(),
    guest = client();
  for (const [c, email] of [
    [a, "one@example.com"],
    [b, "two@example.com"],
    [admin, "desk@example.com"],
  ])
    assert.equal(
      (
        await c("auth/register", "POST", {
          name: email,
          email,
          password: "TestSifre123!",
        })
      ).status,
      201,
    );
  db.prepare(
    "UPDATE users SET role='admin' WHERE email='desk@example.com'",
  ).run();
  assert.equal(
    (await guest("support/threads", "POST", { message: "Yardım istiyorum" }))
      .status,
    401,
  );
  const created = await a("support/threads", "POST", {
    message: "İlan kaydetme hakkında yardım istiyorum.",
  });
  assert.equal(created.status, 201);
  const id = created.data.id;
  assert.equal((await b("support/threads/" + id)).status, 404);
  assert.equal(
    (
      await b("support/threads/" + id + "/replies", "POST", {
        message: "Başkasına yazıyorum",
      })
    ).status,
    404,
  );
  assert.equal(
    (
      await a("support/threads/" + id + "/replies", "POST", {
        message: "sahte",
        role: "admin",
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await admin("support/threads/" + id + "/replies", "POST", {
        message: "İlan kartındaki kaydet simgesini kullanabilirsin.",
      })
    ).status,
    201,
  );
  let content = (await a("support/threads/" + id)).data;
  assert.equal(content.replies[0].role, "admin");
  assert.equal(content.thread.status, "Okundu");
  assert.equal(
    (
      await a("support/threads/" + id + "/replies", "POST", {
        message: "Teşekkürler, şimdi buldum.",
      })
    ).status,
    201,
  );
  content = (await admin("support/threads/" + id)).data;
  assert.equal(content.replies.length, 2);
  assert.equal(content.replies[1].role, "user");
  assert.equal(content.thread.status, "Yeni");
  assert.equal(
    (
      await a("support/threads/" + id + "/replies", "POST", {
        message: "x".repeat(2001),
      })
    ).status,
    400,
  );
  assert.equal((await a("support/threads/0")).status, 400);
  assert.equal(
    (await guest("support/presence", "POST", { page: "panel" })).status,
    401,
  );
  assert.equal(
    (await a("support/presence", "POST", { page: "isveren-paneli" })).status,
    200,
  );
  assert.equal((await b("admin/presence")).status, 403);
  const people = (await admin("admin/presence")).data.users;
  assert.equal(people.length, 1);
  assert.equal(people[0].page, "isveren-paneli");
  assert.equal(people[0].name, "one@example.com");
  assert.equal("email" in people[0], false);
  assert.equal(
    (await b("support/presence", "POST", { page: "panel", name: "fake" }))
      .status,
    400,
  );
  db.prepare("DELETE FROM contact_messages WHERE id=?").run(id);
  assert.equal(db.prepare("SELECT count(*) n FROM support_replies").get().n, 0);
});
