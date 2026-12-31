export function ensureCareerAccounts(db) {
  if (
    !db
      .prepare("PRAGMA table_info(users)")
      .all()
      .some((c) => c.name === "accountType")
  )
    db.exec(
      "ALTER TABLE users ADD COLUMN accountType TEXT NOT NULL DEFAULT 'candidate' CHECK(accountType IN ('candidate','employer'));",
    );
  db.exec(`CREATE TABLE IF NOT EXISTS employer_profiles(userId INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,companyName TEXT NOT NULL,description TEXT NOT NULL DEFAULT '',website TEXT NOT NULL DEFAULT '',location TEXT NOT NULL DEFAULT '',updatedAt TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS idx_jobs_owner ON jobs(ownerId);`);
}
export function ensureCareerApplications(db) {
  const columns = db.prepare("PRAGMA table_info(account_applications)").all();
  for (const [name, definition] of [
    ["snapshot", "TEXT NOT NULL DEFAULT '{}'"],
    ["employerMessage", "TEXT NOT NULL DEFAULT ''"],
    ["updatedAt", "TEXT NOT NULL DEFAULT ''"],
  ])
    if (!columns.some((c) => c.name === name))
      db.exec(
        "ALTER TABLE account_applications ADD COLUMN " +
          name +
          " " +
          definition,
      );
  db.exec(`CREATE TABLE IF NOT EXISTS application_events(id INTEGER PRIMARY KEY, userId INTEGER NOT NULL,jobId INTEGER NOT NULL,actorId INTEGER NOT NULL REFERENCES users(id),status TEXT NOT NULL,message TEXT NOT NULL DEFAULT '',createdAt TEXT NOT NULL,FOREIGN KEY(userId,jobId) REFERENCES account_applications(userId,jobId) ON DELETE CASCADE);
    CREATE INDEX IF NOT EXISTS idx_applications_job ON account_applications(jobId);
    CREATE INDEX IF NOT EXISTS idx_application_events ON application_events(userId,jobId,id);
    DROP VIEW IF EXISTS v_uyeler;
    CREATE VIEW v_uyeler AS SELECT id AS kullanici_id,name AS ad_soyad,email AS eposta,username AS kullanici_adi,role AS rol,accountType AS hesap_turu,createdAt AS kayit_tarihi FROM users;
    CREATE VIEW IF NOT EXISTS v_isveren_profilleri AS SELECT userId AS kullanici_id,companyName AS sirket,location AS sehir,description AS aciklama,website AS web_adresi FROM employer_profiles;
    DROP VIEW IF EXISTS v_hesap_basvurulari;
    CREATE VIEW v_hesap_basvurulari AS SELECT a.userId AS kullanici_id,a.jobId AS ilan_id,i.baslik,i.sirket,a.status AS durum,a.note AS basvuru_notu,a.employerMessage AS isveren_yaniti,a.createdAt AS basvuru_tarihi,a.updatedAt AS guncelleme_tarihi FROM account_applications a JOIN v_ilanlar i ON i.ilan_id=a.jobId;
    CREATE VIEW IF NOT EXISTS v_basvuru_gecmisi AS SELECT userId AS kullanici_id,jobId AS ilan_id,status AS durum,message AS mesaj,createdAt AS tarih FROM application_events;`);
}
