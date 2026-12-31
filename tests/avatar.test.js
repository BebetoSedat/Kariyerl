import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { createApp } from "../server/app.js";
test("profil fotoğrafı doğrulanır, hesaba özel saklanır ve SQL yedeğine BLOB olarak yazılır", async (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), "kariyerly-avatar-"));
  const output = path.join(dir, "exports");
  const { app, db } = createApp(path.join(dir, "test.sqlite"), {
    exportDirectory: output,
  });
  const server = app.listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  t.after(() => {
    server.close();
    db.close();
    rmSync(dir, { recursive: true, force: true });
  });
  const base = "http://127.0.0.1:" + server.address().port + "/api/";
  function client() {
    let cookie = "";
    return async (route, method = "GET", body, type = "application/json") => {
      const r = await fetch(base + route, {
        method,
        headers: { "Content-Type": type, Cookie: cookie },
        body:
          body === undefined
            ? undefined
            : type === "application/json"
              ? JSON.stringify(body)
              : body,
      });
      if (r.headers.get("set-cookie"))
        cookie = r.headers.get("set-cookie").split(";")[0];
      return r;
    };
  }
  const a = client(),
    b = client(),
    guest = client();
  for (const [c, email] of [
    [a, "photo-a@example.com"],
    [b, "photo-b@example.com"],
  ])
    assert.equal(
      (
        await c("auth/register", "POST", {
          name: "Photo Test",
          email,
          password: "TestSifre123!",
        })
      ).status,
      201,
    );
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aF9kAAAAASUVORK5CYII=",
    "base64",
  );
  assert.equal(
    (await guest("auth/avatar", "PUT", png, "image/png")).status,
    401,
  );
  assert.equal(
    (
      await a(
        "auth/avatar",
        "PUT",
        Buffer.from('<svg onload="alert(1)"></svg>'),
        "image/svg+xml",
      )
    ).status,
    400,
  );
  assert.equal(
    (
      await a(
        "auth/avatar",
        "PUT",
        Buffer.from("not-an-image".repeat(5)),
        "image/png",
      )
    ).status,
    400,
  );
  assert.equal(
    (
      await a(
        "auth/avatar",
        "PUT",
        Buffer.alloc(2 * 1024 * 1024 + 1),
        "image/png",
      )
    ).status,
    413,
  );
  const put = await a("auth/avatar", "PUT", png, "image/png");
  assert.equal(put.status, 200);
  const data = await put.json();
  assert.match(data.user.avatarUrl, /^\/api\/auth\/avatar\?v=/);
  const get = await a("auth/avatar");
  assert.equal(get.headers.get("content-type"), "image/png");
  assert.equal(get.headers.get("x-content-type-options"), "nosniff");
  assert.deepEqual(Buffer.from(await get.arrayBuffer()), png);
  assert.equal((await b("auth/avatar")).status, 404);
  assert.equal((await guest("auth/avatar")).status, 401);
  const snapshot = new DatabaseSync(":memory:");
  snapshot.exec(readFileSync(path.join(output, "kariyerly.sql"), "utf8"));
  assert.deepEqual(
    Buffer.from(
      snapshot.prepare("SELECT data FROM account_avatars").get().data,
    ),
    png,
  );
  snapshot.close();
  const version = data.user.avatarUrl;
  const replaced = await (
    await a("auth/avatar", "PUT", png, "image/png")
  ).json();
  assert.notEqual(replaced.user.avatarUrl, version);
  assert.equal(db.prepare("SELECT count(*) n FROM account_avatars").get().n, 1);
  assert.equal((await a("auth/avatar", "DELETE")).status, 200);
  assert.equal((await a("auth/avatar")).status, 404);
  assert.equal((await (await a("auth/me")).json()).user.avatarUrl, null);
});
