import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { DatabaseSync } from "node:sqlite";
import { scryptSync } from "node:crypto";
import { installAuth } from "../server/auth.js";
import { createApp } from "../server/app.js";

async function serve(t, app, db) {
  const server = app.listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  t.after(() => {
    server.close();
    db.close();
  });
  return async (path, body, method = "POST", cookie = "") => {
    const r = await fetch(
      `http://127.0.0.1:${server.address().port}/api${path}`,
      {
        method,
        headers: { "Content-Type": "application/json", Cookie: cookie },
        body: body === undefined ? undefined : JSON.stringify(body),
      },
    );
    return {
      status: r.status,
      body: await r.json(),
      cookie: r.headers.get("set-cookie")?.split(";")[0],
    };
  };
}

test("legacy migration preserves credentials and creates unique stable Turkish usernames", async (t) => {
  const db = new DatabaseSync(":memory:");
  db.exec(
    "CREATE TABLE jobs(id INTEGER PRIMARY KEY); CREATE TABLE users(id INTEGER PRIMARY KEY,name TEXT,email TEXT,passwordHash TEXT,salt TEXT,createdAt TEXT,role TEXT)",
  );
  const names = [
    "sedos12",
    "Şule Işık",
    "Şule Işık",
    "x".repeat(60),
    "x".repeat(60),
  ];
  const insert = db.prepare("INSERT INTO users VALUES(?,?,?,?,?,?,?)");
  for (let i = 0; i < names.length; i++)
    insert.run(
      i + 1,
      names[i],
      `legacy${i}@example.com`,
      scryptSync("old", "test-salt", 64).toString("hex"),
      "test-salt",
      "2020-01-01",
      i === 0 ? "admin" : "user",
    );
  const before = db
    .prepare("SELECT id,passwordHash,salt FROM users ORDER BY id")
    .all();
  const app = express();
  app.use(express.json());
  installAuth(app, db);
  const rows = db.prepare("SELECT username FROM users ORDER BY id").all();
  assert.deepEqual(
    rows.slice(0, 3).map((r) => r.username),
    ["sedos12", "sule.isik", "sule.isik.2"],
  );
  assert.equal(new Set(rows.map((r) => r.username)).size, 5);
  for (const row of rows)
    assert.match(row.username, /^[a-z0-9][a-z0-9._-]{2,31}$/);
  assert.deepEqual(
    db.prepare("SELECT id,passwordHash,salt FROM users ORDER BY id").all(),
    before,
  );
  const call = await serve(t, app, db);
  for (const body of [
    { identifier: "SEDOS12", password: "old", admin: true },
    { identifier: "legacy0@example.com", password: "old" },
    { email: "legacy0@example.com", password: "old" },
  ]) {
    const response = await call("/auth/login", body);
    assert.equal(response.status, 200);
    assert.equal(response.body.user.username, "sedos12");
    assert.equal(
      (await call("/auth/me", undefined, "GET", response.cookie)).body.user
        .username,
      "sedos12",
    );
  }
  assert.equal(
    (await call("/auth/login", { identifier: "sedos12", password: "bad" }))
      .status,
    401,
  );
  assert.equal(
    (
      await call("/auth/login", {
        identifier: "sule.isik",
        password: "old",
        admin: true,
      })
    ).status,
    403,
  );
  installAuth(express(), db);
  assert.deepEqual(
    db.prepare("SELECT username FROM users ORDER BY id").all(),
    rows,
  );
});

test("registration validates usernames, prevents duplicates and preserves username on profile update", async (t) => {
  const { app, db } = createApp(":memory:");
  const call = await serve(t, app, db);
  const fields = {
    name: "Test Name",
    email: "test@example.com",
    password: "LongPassword123!",
  };
  const registered = await call("/auth/register", {
    ...fields,
    username: "Test.User",
  });
  assert.equal(registered.status, 201);
  assert.equal(registered.body.user.username, "test.user");
  assert.equal(
    (
      await call("/auth/register", {
        ...fields,
        email: "other@example.com",
        username: "TEST.USER",
      })
    ).status,
    409,
  );
  assert.equal(
    (
      await call("/auth/register", {
        ...fields,
        email: "invalid@example.com",
        username: "şule",
      })
    ).status,
    400,
  );
  const automatic = await call("/auth/register", {
    ...fields,
    email: "test.user@example.com",
  });
  assert.equal(automatic.status, 201);
  assert.equal(automatic.body.user.username, "test.user.2");
  const updated = await call(
    "/profile",
    {
      name: "Changed Name",
      title: "Engineer",
      email: fields.email,
      location: "Istanbul",
      bio: "",
      skills: ["JS"],
    },
    "PUT",
    registered.cookie,
  );
  assert.equal(updated.status, 200);
  assert.equal(
    (
      await call("/auth/login", {
        identifier: "TEST.USER",
        password: fields.password,
      })
    ).body.user.username,
    "test.user",
  );
  assert.equal(
    (await call("/auth/me", undefined, "GET", registered.cookie)).body.user
      .username,
    "test.user",
  );
});
