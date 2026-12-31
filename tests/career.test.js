import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../server/app.js";
import { DatabaseSync } from "node:sqlite";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
test("aday–işveren süreci: hesap türleri, sahiplik, gerçek başvuru, değerlendirme geçmişi ve satış API yokluğu", async (t) => {
  const { app, db } = createApp(":memory:");
  const server = app.listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  t.after(() => {
    server.close();
    db.close();
  });
  const base = "http://127.0.0.1:" + server.address().port + "/api";
  function client() {
    let cookie = "";
    return async (p, m = "GET", b) => {
      const r = await fetch(base + p, {
        method: m,
        headers: { "Content-Type": "application/json", Cookie: cookie },
        body: b === undefined ? undefined : JSON.stringify(b),
      });
      if (r.headers.get("set-cookie"))
        cookie = r.headers.get("set-cookie").split(";")[0];
      return { status: r.status, data: await r.json() };
    };
  }
  const a = client(),
    b = client(),
    e = client(),
    other = client(),
    admin = client(),
    guest = client();
  assert.equal(
    (
      await guest("/auth/register", "POST", {
        name: "Employer",
        email: "bad@example.com",
        password: "TestSifre123!",
        accountType: "employer",
      })
    ).status,
    400,
  );
  const register = (c, name, accountType = "candidate") =>
    c("/auth/register", "POST", {
      name,
      username: name,
      email: name + "@example.com",
      password: "TestSifre123!",
      accountType,
      ...(accountType === "employer" ? { companyName: name + " Şirketi" } : {}),
      role: "admin",
    });
  const ar = await register(a, "adaybir");
  await register(b, "adayiki");
  const er = await register(e, "isverenbir", "employer");
  await register(other, "isvereniki", "employer");
  await register(admin, "yonetici");
  db.prepare("UPDATE users SET role='admin' WHERE username='yonetici'").run();
  assert.equal(ar.data.user.accountType, "candidate");
  assert.equal(er.data.user.accountType, "employer");
  assert.equal(er.data.user.role, "user");
  assert.equal(
    db.prepare("SELECT count(*) n FROM employer_profiles").get().n,
    2,
  );
  const job = {
    title: "SQL Geliştirici",
    company: "Örnek Şirket",
    location: "Ankara",
    type: "Tam zamanlı",
    mode: "Hibrit",
    level: "Junior",
    salary: 45000,
    skills: ["SQL", "JavaScript"],
    description:
      "Veritabanı ve kariyer platformu üzerinde çalışacak ekip arkadaşı.",
  };
  assert.equal((await a("/jobs", "POST", job)).status, 403);
  const created = await e("/jobs", "POST", job);
  assert.equal(created.status, 201);
  const id = created.data.id;
  assert.equal((await a("/employer/applications")).status, 403);
  assert.equal((await e("/admin/career/users")).status, 403);
  assert.equal((await other("/jobs/" + id, "PATCH", job)).status, 403);
  assert.equal((await e("/applications/" + id, "POST", {})).status, 403);
  const profile = (await a("/state")).data.profile;
  await a("/profile", "PUT", {
    ...profile,
    title: "Yazılım Geliştirici",
    skills: ["SQL"],
    bio: "SQL odaklı aday profili.",
  });
  assert.equal(
    (
      await a("/applications/" + id, "POST", {
        note: "Ekibinizde çalışmak isterim.",
      })
    ).status,
    201,
  );
  assert.equal((await a("/applications/" + id, "POST", {})).status, 409);
  assert.equal(
    (await a("/applications/" + id, "PATCH", { status: "Teklif" })).status,
    403,
  );
  assert.equal(
    (await other("/employer/applications")).data.applications.length,
    0,
  );
  const inbox = (await e("/employer/applications")).data.applications;
  assert.equal(inbox.length, 1);
  assert.equal(inbox[0].note, "Ekibinizde çalışmak isterim.");
  assert.deepEqual(inbox[0].profile.skills, ["SQL"]);
  await a("/profile", "PUT", {
    ...profile,
    title: "Değişen profil",
    skills: ["CSS"],
  });
  assert.deepEqual(
    (await e("/employer/applications")).data.applications[0].profile.skills,
    ["SQL"],
    "Başvuru anındaki profil korunur",
  );
  assert.equal(
    (
      await other(
        `/employer/jobs/${id}/applications/${ar.data.user.id}`,
        "PATCH",
        { status: "Mülakat" },
      )
    ).status,
    404,
  );
  assert.equal(
    (
      await e(`/employer/jobs/${id}/applications/${ar.data.user.id}`, "PATCH", {
        status: "Mülakat",
        message: "Görüşme için sizinle iletişime geçeceğiz.",
      })
    ).status,
    200,
  );
  const state = (await a("/state")).data;
  assert.equal(state.applications[0].status, "Mülakat");
  assert.equal(
    state.applications[0].employerMessage,
    "Görüşme için sizinle iletişime geçeceğiz.",
  );
  assert.equal(state.applications[0].history.length, 2);
  assert.equal((await b("/state")).data.applications.length, 0);
  await e("/employer/jobs/" + id + "/status", "PATCH", { status: "Kapalı" });
  assert.equal((await b("/applications/" + id, "POST", {})).status, 409);
  assert.ok(!(await b("/state")).data.jobs.some((j) => j.id === id));
  assert.ok(
    (await a("/state")).data.jobs.some((j) => j.id === id),
    "Başvurulan kapalı ilan geçmişte kalır",
  );
  const overview = (await admin("/admin/career/overview")).data;
  assert.equal(overview.employers, 2);
  assert.equal(overview.applications, 1);
  assert.equal(
    (await admin("/employer/applications")).data.applications.length,
    1,
  );
  for (const p of [
    "/shop/catalog",
    "/shop/state",
    "/admin/products",
    "/admin/orders",
  ])
    assert.equal((await admin(p)).status, 404, p);
  assert.equal(
    db
      .prepare(
        "SELECT count(*) n FROM sqlite_schema WHERE type='table' AND name LIKE 'shop_%'",
      )
      .get().n,
    0,
  );
  assert.equal((await a("/applications/" + id, "DELETE")).status, 200);
  assert.equal((await e("/employer/applications")).data.applications.length, 0);
  assert.equal(
    db.prepare("SELECT count(*) n FROM application_events").get().n,
    0,
  );
  assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(), []);
});
test("eski satış verileri doğrulanmış yedeğe alınır, hesap kimliği ve parola korunur", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "kariyerly-retire-")),
    file = path.join(dir, "legacy.sqlite");
  let db;
  try {
    ({ db } = createApp(file));
    db.prepare(
      "INSERT INTO users(email,name,passwordHash,salt,createdAt,username,role) VALUES('old@example.com','Eski Hesap','unchanged-hash','unchanged-salt','2026-01-01','eski','admin')",
    ).run();
    db.exec(
      "CREATE TABLE shop_products(id INTEGER PRIMARY KEY,data TEXT);INSERT INTO shop_products VALUES(1,'old product');CREATE TABLE shop_orders(id INTEGER PRIMARY KEY,userId INTEGER REFERENCES users(id),data TEXT);INSERT INTO shop_orders VALUES(1,1,'old order');",
    );
    db.close();
    ({ db } = createApp(file));
    const row = db
      .prepare(
        "SELECT id,passwordHash,salt,role,accountType FROM users WHERE id=1",
      )
      .get();
    assert.equal(row.passwordHash, "unchanged-hash");
    assert.equal(row.role, "admin");
    assert.equal(row.accountType, "candidate");
    assert.equal(
      db
        .prepare(
          "SELECT count(*) n FROM sqlite_schema WHERE name LIKE 'shop_%'",
        )
        .get().n,
      0,
    );
    const backup = path.join(
        dir,
        "backups",
        readdirSync(path.join(dir, "backups"))[0],
      ),
      copy = new DatabaseSync(backup, { readOnly: true });
    assert.equal(
      copy.prepare("SELECT count(*) n FROM shop_products").get().n,
      1,
    );
    assert.equal(copy.prepare("SELECT count(*) n FROM shop_orders").get().n, 1);
    assert.equal(
      copy.prepare("PRAGMA integrity_check").get().integrity_check,
      "ok",
    );
    copy.close();
  } finally {
    db?.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
