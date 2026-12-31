import test from "node:test";
import assert from "node:assert/strict";
import { cosine, matchJobs, aiStatus } from "../server/ai.js";

test("kosinüs benzerliği boş ve dik vektörleri doğru işler", () => {
  assert.equal(cosine([1, 0], [1, 0]), 1);
  assert.equal(cosine([1, 0], [0, 1]), 0);
  assert.equal(cosine([0, 0], [0, 0]), 0);
});

test(
  "gerçek çok dilli model, tasarım ve yazılım profillerini farklı sıralar",
  { skip: process.env.TEST_AI !== "1", timeout: 180000 },
  async () => {
    const jobs = [
      {
        id: 1,
        title: "UI UX Designer",
        description:
          "Design user interfaces and user experience. User research, visual design and prototyping.",
        skills: ["Figma", "Prototipleme"],
      },
      {
        id: 2,
        title: "Backend Software Engineer",
        description:
          "Develop server software, REST APIs, SQL databases and backend services with Java and Spring.",
        skills: ["Java", "SQL", "Spring"],
      },
    ];
    const design = await matchJobs(
      {
        title: "Arayüz ve deneyim tasarımcısı",
        bio: "Kullanıcı araştırması, görsel tasarım ve prototipleme yapıyorum.",
        skills: ["Figma", "Prototipleme"],
      },
      jobs,
    );
    const backend = await matchJobs(
      {
        title: "Backend Software Engineer",
        bio: "I build backend REST API services and SQL databases using Java and Spring.",
        skills: ["Java", "SQL", "Spring"],
      },
      jobs,
    );
    assert.equal(design.results[0].jobId, 1);
    assert.equal(backend.results[0].jobId, 2);
    assert.equal(aiStatus().status, "ready");
    assert.ok(design.results.every((r) => r.score >= 0 && r.score <= 100));
    console.log(
      "Gerçek model sonuçları:",
      JSON.stringify({ design: design.results, backend: backend.results }),
    );
  },
);
