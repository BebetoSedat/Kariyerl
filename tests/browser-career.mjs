import { chromium, expect } from "@playwright/test";
import { createApp } from "../server/app.js";
import { mkdtempSync, rmSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import assert from "node:assert/strict";

const temporary = mkdtempSync(path.join(tmpdir(), "kariyerly-career-browser-"));
const { app, db } = createApp(path.join(temporary, "test.sqlite"));
const server = app.listen(3002, "127.0.0.1");
const base = "http://127.0.0.1:3002/";
let browser;
const errors = [];
async function register(page, employer, name, email) {
  await page.goto(base + "#kayit" + (employer ? "?tur=employer" : ""));
  await page.getByLabel("Ad soyad", { exact: true }).fill(name);
  if (employer) {
    await page.getByRole("radio", { name: /İşverenim/ }).check();
    await page
      .getByLabel("Şirket adı", { exact: true })
      .fill("Kariyer Teknoloji");
  }
  await page.getByLabel("E-posta adresi", { exact: true }).fill(email);
  await page.getByLabel("Şifre", { exact: true }).fill("TestSifre123!");
  await page
    .getByLabel("Şifreyi tekrar gir", { exact: true })
    .fill("TestSifre123!");
  await page
    .getByRole("button", { name: "Hesabımı oluştur", exact: true })
    .click();
  await page
    .locator(employer ? ".career-management" : ".job-card")
    .first()
    .waitFor();
}
async function noSales(page) {
  assert.doesNotMatch(
    await page.locator("body").innerText(),
    /sepet|sipariş|ödeme|mağaza|satın al/i,
  );
}
async function widths(page, label) {
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.waitForTimeout(120);
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth + 1,
      ),
      false,
      `${label}: ${width}px yatay taşma`,
    );
  }
}
async function shot(page, name) {
  await page.waitForTimeout(650);
  await page.screenshot({
    path: `docs/screenshots/career-only-${name}.png`,
    fullPage: true,
  });
}
try {
  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  browser = await chromium.launch({ channel: "chrome", headless: true });
  mkdirSync("docs/screenshots", { recursive: true });
  const ec = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
  });
  const cc = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
  });
  const employer = await ec.newPage(),
    candidate = await cc.newPage();
  for (const p of [employer, candidate]) {
    p.setDefaultTimeout(15000);
    p.on("pageerror", (e) => errors.push(e.message));
  }
  await register(employer, true, "İşveren Test", "employer@career.test");
  await noSales(employer);
  await widths(employer, "İşveren paneli");
  await shot(employer, "employer");
  await employer
    .locator(".sidebar")
    .getByRole("button", { name: "İlanlarım", exact: true })
    .click();
  await employer
    .getByRole("button", { name: "İlan oluştur", exact: true })
    .click();
  const job = employer.getByRole("dialog", { name: "Yeni ilan oluştur" });
  await job
    .getByLabel("İlan başlığı", { exact: true })
    .fill("Uçtan Uca Yazılım Mühendisi");
  await job.getByLabel("Konum", { exact: true }).fill("İstanbul");
  await job.getByLabel("Aylık ücret (₺)", { exact: true }).fill("55000");
  await job
    .getByLabel("Yetenekler", { exact: true })
    .fill("JavaScript, React, SQL");
  await job
    .getByLabel("İş tanımı", { exact: true })
    .fill(
      "Yazılım geliştirme ekibimize JavaScript ve SQL bilen mühendis arıyoruz.",
    );
  await job.getByRole("button", { name: "İlanı yayınla", exact: true }).click();
  await expect(job).toBeHidden();
  await expect(employer.locator("tbody")).toContainText(
    "Uçtan Uca Yazılım Mühendisi",
  );
  await register(candidate, false, "Aday Test", "candidate@career.test");
  await candidate.goto(base + "#profil");
  await candidate
    .getByLabel("Uzmanlık alanı", { exact: true })
    .fill("Yazılım Mühendisi");
  await candidate.getByLabel("Konum", { exact: true }).fill("Ankara");
  await candidate.getByLabel(/^Yetenekler/).fill("JavaScript, React, SQL");
  await candidate
    .getByLabel("Hakkında", { exact: true })
    .fill("Kariyerime yazılım geliştirme alanında devam etmek istiyorum.");
  await candidate
    .getByRole("button", { name: "Profili kaydet", exact: true })
    .click();
  await candidate.goto(base + "#is-ilanlari");
  const card = candidate
    .locator(".job-card")
    .filter({ hasText: "Uçtan Uca Yazılım Mühendisi" });
  await card.getByRole("button", { name: "İncele", exact: true }).click();
  const detail = candidate.getByRole("dialog");
  await detail.getByRole("button", { name: "Başvur", exact: true }).click();
  await detail
    .getByLabel("Başvuru notun (isteğe bağlı)", { exact: true })
    .fill("Ekibinizle çalışmak istiyorum.");
  await detail
    .getByRole("button", { name: "Başvuruyu gönder", exact: true })
    .click();
  await expect(
    detail.getByRole("button", { name: "Başvurun iletildi", exact: true }),
  ).toBeVisible();
  assert.equal(
    db.prepare("SELECT COUNT(*) AS n FROM account_applications").get().n,
    1,
  );
  await employer
    .locator(".sidebar")
    .getByRole("button", { name: "Gelen başvurular", exact: true })
    .click();
  await employer
    .getByRole("button", { name: "Adayı incele", exact: true })
    .click();
  const review = employer.getByRole("dialog");
  await expect(review).toContainText("Yazılım Mühendisi");
  await expect(review).toContainText("Ekibinizle çalışmak istiyorum.");
  await review.getByLabel(/^Başvuru durumu/).selectOption("Mülakat");
  await review
    .getByLabel("Adaya mesajın", { exact: true })
    .fill("Salı günü görüşmeye bekliyoruz.");
  await shot(employer, "review");
  await review
    .getByRole("button", { name: "Değerlendirmeyi kaydet", exact: true })
    .click();
  await expect(review).toBeHidden();
  await candidate.goto(base + "#basvurularim");
  await expect(candidate.locator(".application-card")).toContainText("Mülakat");
  await expect(candidate.locator(".application-card")).toContainText(
    "Salı günü görüşmeye bekliyoruz.",
  );
  assert.equal(await candidate.locator(".application-card select").count(), 0);
  await noSales(candidate);
  await widths(candidate, "Aday başvuruları");
  await candidate
    .getByRole("button", { name: "Koyu temaya geç", exact: true })
    .first()
    .click();
  await shot(candidate, "candidate-dark");
  await candidate.setViewportSize({ width: 390, height: 844 });
  await shot(candidate, "candidate-mobile");
  await employer
    .locator(".sidebar")
    .getByRole("button", { name: "İlanlarım", exact: true })
    .click();
  await employer
    .getByRole("button", { name: "Başvuruyu kapat", exact: true })
    .click();
  await expect(
    employer.getByRole("button", { name: "Yayına al", exact: true }),
  ).toBeVisible();
  await employer
    .getByRole("button", { name: "Yayına al", exact: true })
    .click();
  await expect(
    employer.getByRole("button", { name: "Başvuruyu kapat", exact: true }),
  ).toBeVisible();
  await employer
    .locator(".sidebar")
    .getByRole("button", { name: "Şirket profili", exact: true })
    .click();
  await employer.getByLabel("Şehir", { exact: true }).fill("İstanbul");
  await employer.getByRole("button", { name: /kaydet/i }).click();
  await employer
    .getByRole("button", { name: "Koyu temaya geç", exact: true })
    .first()
    .click();
  await employer.setViewportSize({ width: 390, height: 844 });
  await shot(employer, "employer-mobile-dark");
  db.prepare("UPDATE users SET role='admin' WHERE email=?").run(
    "employer@career.test",
  );
  await employer.goto(base + "#yonetim");
  await employer.reload();
  await employer.setViewportSize({ width: 1440, height: 1000 });
  await expect(employer.locator(".ka-kpi")).toHaveCount(6);
  await employer
    .locator(".sidebar")
    .getByRole("button", { name: "Kullanıcılar", exact: true })
    .click();
  await expect(employer.locator("tbody")).toContainText("Aday Test");
  await noSales(employer);
  await shot(employer, "admin-dark");
  await candidate.goto(base + "#iletisim");
  await candidate
    .getByLabel("Konu", { exact: true })
    .fill("Kariyer paneli desteği");
  await candidate
    .getByLabel("Mesajın", { exact: true })
    .fill("Başvurumun değerlendirme süreci hakkında bilgi alabilir miyim?");
  await candidate
    .getByRole("button", { name: "Mesajı gönder", exact: true })
    .click();
  await expect(candidate.getByRole("status")).toContainText(
    "Mesajın yerel destek kutusuna kaydedildi.",
  );
  await employer
    .locator(".sidebar")
    .getByRole("button", { name: "Mesajlar", exact: true })
    .click();
  await employer
    .getByRole("button", { name: "Mesajı aç", exact: true })
    .click();
  const support = employer.getByRole("dialog");
  await support
    .getByLabel("Kullanıcıya yanıtın", { exact: true })
    .fill("İşverenin mesajını Başvurularım sayfanda görebilirsin.");
  await support
    .getByRole("button", { name: "Yanıtı gönder", exact: false })
    .click();
  await expect(support.locator(".ka-conversation article")).toContainText(
    "Başvurularım sayfanda",
  );
  await support
    .getByRole("button", {
      name: "Okundu / yeni durumunu değiştir",
      exact: true,
    })
    .click();
  await support.getByRole("button", { name: "Kapat", exact: true }).click();
  await expect(employer.locator("tbody")).toContainText("Okundu");
  await candidate.goto(base + "#ana-sayfa");
  await noSales(candidate);
  await widths(candidate, "Ana sayfa");
  await shot(candidate, "home");
  await candidate
    .getByRole("button", { name: "Hesap menüsü: Aday Test", exact: true })
    .click();
  await candidate
    .getByRole("menuitem", { name: "Güvenli çıkış", exact: true })
    .click();
  await candidate.goto(base + "#giris");
  await candidate
    .getByLabel("E-posta veya kullanıcı adı", { exact: true })
    .fill("candidate@career.test");
  await candidate.getByLabel("Şifre", { exact: true }).fill("TestSifre123!");
  await candidate
    .locator("form")
    .getByRole("button", { name: "Giriş yap", exact: true })
    .click();
  await candidate.locator(".job-card").first().waitFor();
  await candidate.goto(base + "#basvurularim");
  await expect(candidate.locator(".application-card")).toContainText("Mülakat");
  assert.deepEqual(errors, []);
  console.log(
    "PASS: UI kayıt, işveren ilanı, aday profili/başvurusu, işveren değerlendirmesi ve mesajı, aday takibi, kapat/aç, şirket profili, admin, karanlık tema, 320–1440px ve satış arayüzü yokluğu.",
  );
} catch (error) {
  for (const [i, context] of (browser?.contexts() || []).entries()) {
    const page = context.pages()[0];
    if (page) {
      await shot(page, "failure-" + i);
      console.log((await page.locator("body").innerText()).slice(-4000));
    }
  }
  throw error;
} finally {
  await browser?.close();
  if (server.listening) await new Promise((r) => server.close(r));
  db.close();
  rmSync(temporary, { recursive: true, force: true });
}
