import test from "node:test";
import assert from "node:assert/strict";
import {
  hashFor,
  readRoute,
  protectedPages,
  publicPages,
} from "../src/navigation.js";
test("kariyer sayfaları ve arama parametreleri yenilenebilir bağlantılara dönüşür", () => {
  for (const key of [
    ...publicPages,
    ...protectedPages,
    "login",
    "register",
    "admin-login",
  ])
    assert.equal(readRoute(hashFor(key)).key, key);
  const link = hashFor("jobs", { query: "UI & UX", location: "İstanbul" });
  assert.equal(readRoute(link).args.query, "UI & UX");
  assert.equal(readRoute(link).args.location, "İstanbul");
  assert.equal(readRoute("#ilan-ver").key, "post-job");
  assert.equal(readRoute("#egitimler").key, "guide");
  assert.equal(readRoute("#bilinmeyen").key, "not-found");
  assert.equal(readRoute("#rehber/bilinmeyen").key, "not-found");
});
