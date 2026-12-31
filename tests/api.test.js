import { register } from "./helpers.js";
import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../server/app.js";

test("ilan CRUD, kayıt ve başvuru yaşam döngüsü", async (t) => {
  const { app, db } = createApp(":memory:");
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => {
    server.close();
    db.close();
  });
  const base = `http://127.0.0.1:${server.address().port}/api`;
  let cookie = await register(base, "employer@example.com", "Test İşveren", {
    accountType: "employer",
    companyName: "Test Şirketi",
  });
  const employerCookie = cookie;
  const req = async (path, method = "GET", body) => {
    const r = await fetch(base + path, {
      method,
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: r.status, data: await r.json() };
  };
  const initial = await req("/state");
  assert.ok(initial.data.jobs.length >= 9);
  const invalid = await req("/jobs", "POST", { title: "x" });
  assert.equal(invalid.status, 400);
  const job = {
    title: "React Geliştirici",
    company: "Test Şirketi",
    location: "İstanbul",
    type: "Tam zamanlı",
    mode: "Uzaktan",
    level: "Junior",
    salary: 45000,
    skills: ["React", "JavaScript"],
    description: "React ile erişilebilir web uygulamaları geliştirin.",
  };
  const created = await req("/jobs", "POST", job);
  assert.equal(created.status, 201);
  const id = created.data.id;
  assert.equal(
    (
      await req(`/jobs/${id}`, "PATCH", {
        ...job,
        title: "Frontend Geliştirici",
      })
    ).status,
    200,
  );
  cookie = await register(base, "candidate@example.com", "Test Aday");
  const candidateCookie = cookie;
  const candidateId = (await req("/auth/me")).data.user.id;
  assert.equal((await req(`/saved/${id}`, "PUT")).status, 200);
  assert.equal(
    (
      await req(`/applications/${id}`, "POST", {
        note: "Bu pozisyonla ilgileniyorum.",
      })
    ).status,
    201,
  );
  assert.equal((await req(`/applications/${id}`, "POST", {})).status, 409);
  assert.equal(
    (await req(`/applications/${id}`, "PATCH", { status: "Mülakat" })).status,
    403,
  );
  cookie = employerCookie;
  assert.equal(
    (
      await req(`/employer/jobs/${id}/applications/${candidateId}`, "PATCH", {
        status: "Mülakat",
      })
    ).status,
    200,
  );
  assert.equal(
    (
      await req(`/employer/jobs/${id}/applications/${candidateId}`, "PATCH", {
        status: "uygunsuz",
      })
    ).status,
    400,
  );
  cookie = candidateCookie;
  let state = (await req("/state")).data;
  assert.ok(state.saved.includes(id));
  assert.equal(
    state.applications.find((a) => a.jobId === id).status,
    "Mülakat",
  );
  cookie = employerCookie;
  assert.equal((await req(`/jobs/${id}`, "DELETE")).status, 200);
  cookie = candidateCookie;
  state = (await req("/state")).data;
  assert.ok(!state.saved.includes(id));
  assert.ok(!state.applications.some((a) => a.jobId === id));
  assert.equal((await req("/jobs/999999", "DELETE")).status, 404);
});

test("profil güncellenir ve geçersiz girdiler reddedilir", async (t) => {
  const { app, db } = createApp(":memory:");
  const server = app.listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  t.after(() => {
    server.close();
    db.close();
  });
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const cookie = await register(base, "elif@example.com");
  const profile = {
    name: "Elif Yılmaz",
    title: "Frontend Geliştirici",
    location: "İstanbul",
    bio: "Web arayüzleri geliştiriyorum.",
    skills: ["React", "CSS"],
    email: "elif@example.com",
  };
  let r = await fetch(base + "/profile", {
    method: "PUT",
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: JSON.stringify(profile),
  });
  assert.equal(r.status, 200);
  const state = await (
    await fetch(base + "/state", { headers: { Cookie: cookie } })
  ).json();
  assert.equal(state.profile.name, profile.name);
  r = await fetch(base + "/profile", {
    method: "PUT",
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: JSON.stringify({ ...profile, email: "bad" }),
  });
  assert.equal(r.status, 400);
  r = await fetch(base + "/saved/999999", {
    method: "PUT",
    headers: { Cookie: cookie },
  });
  assert.equal(r.status, 404);
});
