-- Kariyerly: kişisel veri ve parola içermeyen SQLite şeması
PRAGMA foreign_keys=ON;
CREATE TABLE account_applications(userId INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,jobId INTEGER NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,status TEXT NOT NULL,note TEXT NOT NULL,createdAt TEXT NOT NULL, snapshot TEXT NOT NULL DEFAULT '{}', employerMessage TEXT NOT NULL DEFAULT '', updatedAt TEXT NOT NULL DEFAULT '',PRIMARY KEY(userId,jobId));

CREATE TABLE account_avatars(userId INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,mime TEXT NOT NULL,data BLOB NOT NULL,version TEXT NOT NULL,updatedAt TEXT NOT NULL);

CREATE TABLE account_profiles(userId INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,data TEXT NOT NULL);

CREATE TABLE account_saved(userId INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,jobId INTEGER NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,PRIMARY KEY(userId,jobId));

CREATE TABLE application_events(id INTEGER PRIMARY KEY, userId INTEGER NOT NULL,jobId INTEGER NOT NULL,actorId INTEGER NOT NULL REFERENCES users(id),status TEXT NOT NULL,message TEXT NOT NULL DEFAULT '',createdAt TEXT NOT NULL,FOREIGN KEY(userId,jobId) REFERENCES account_applications(userId,jobId) ON DELETE CASCADE);

CREATE TABLE applications(jobId INTEGER PRIMARY KEY REFERENCES jobs(id) ON DELETE CASCADE,status TEXT NOT NULL,note TEXT NOT NULL,createdAt TEXT NOT NULL);

CREATE TABLE contact_messages(id INTEGER PRIMARY KEY,userId INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,email TEXT NOT NULL,subject TEXT NOT NULL,message TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'Yeni' CHECK(status IN ('Yeni','Okundu')),createdAt TEXT NOT NULL);

CREATE TABLE employer_profiles(userId INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,companyName TEXT NOT NULL,description TEXT NOT NULL DEFAULT '',website TEXT NOT NULL DEFAULT '',location TEXT NOT NULL DEFAULT '',updatedAt TEXT NOT NULL);

CREATE TABLE jobs(id INTEGER PRIMARY KEY AUTOINCREMENT,data TEXT NOT NULL, ownerId INTEGER REFERENCES users(id));

CREATE TABLE profile(id INTEGER PRIMARY KEY CHECK(id=1),data TEXT NOT NULL);

CREATE TABLE saved(jobId INTEGER PRIMARY KEY REFERENCES jobs(id) ON DELETE CASCADE);

CREATE TABLE sessions(tokenHash TEXT PRIMARY KEY,userId INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,expiresAt INTEGER NOT NULL);

CREATE TABLE support_replies(
    id INTEGER PRIMARY KEY, messageId INTEGER NOT NULL REFERENCES contact_messages(id) ON DELETE CASCADE,
    userId INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK(role IN ('user','admin')),message TEXT NOT NULL,createdAt TEXT NOT NULL);

CREATE TABLE users(
  id INTEGER PRIMARY KEY AUTOINCREMENT,email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,passwordHash TEXT NOT NULL,salt TEXT NOT NULL,createdAt TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'user' CHECK(role IN ('user','admin')), username TEXT, accountType TEXT NOT NULL DEFAULT 'candidate' CHECK(accountType IN ('candidate','employer')));

CREATE INDEX idx_application_events ON application_events(userId,jobId,id);

CREATE INDEX idx_applications_job ON account_applications(jobId);

CREATE INDEX idx_contact_user ON contact_messages(userId,createdAt);

CREATE INDEX idx_jobs_owner ON jobs(ownerId);

CREATE INDEX idx_sessions_expiry ON sessions(expiresAt);

CREATE INDEX idx_support_thread ON support_replies(messageId,id);

CREATE UNIQUE INDEX idx_users_username ON users(username COLLATE NOCASE);

CREATE VIEW v_basvuru_gecmisi AS SELECT userId AS kullanici_id,jobId AS ilan_id,status AS durum,message AS mesaj,createdAt AS tarih FROM application_events;

CREATE VIEW v_basvurular AS
SELECT a.jobId AS ilan_id, i.baslik, i.sirket, i.sehir,
 a.status AS durum, a.note AS basvuru_notu, a.createdAt AS basvuru_tarihi
FROM applications a JOIN v_ilanlar i ON i.ilan_id=a.jobId;

CREATE VIEW v_destek_mesajlari AS SELECT m.id AS mesaj_id,m.userId AS kullanici_id,u.name AS ad_soyad,m.email AS eposta,m.subject AS konu,m.message AS mesaj,m.status AS durum,m.createdAt AS tarih FROM contact_messages m JOIN users u ON u.id=m.userId;

CREATE VIEW v_destek_yanitlari AS SELECT r.id,r.messageId AS mesaj_id,u.name AS gonderen,r.role AS rol,r.message AS yanit,r.createdAt AS tarih FROM support_replies r JOIN users u ON u.id=r.userId;

CREATE VIEW v_hesap_basvurulari AS SELECT a.userId AS kullanici_id,a.jobId AS ilan_id,i.baslik,i.sirket,a.status AS durum,a.note AS basvuru_notu,a.employerMessage AS isveren_yaniti,a.createdAt AS basvuru_tarihi,a.updatedAt AS guncelleme_tarihi FROM account_applications a JOIN v_ilanlar i ON i.ilan_id=a.jobId;

CREATE VIEW v_hesap_kaydedilenler AS SELECT s.userId AS kullanici_id,i.* FROM account_saved s JOIN v_ilanlar i ON i.ilan_id=s.jobId;

CREATE VIEW v_hesap_profilleri AS SELECT userId AS kullanici_id,json_extract(data,'$.name') AS ad_soyad,json_extract(data,'$.title') AS uzmanlik,json_extract(data,'$.skills') AS yetenekler FROM account_profiles;

CREATE VIEW v_ilan_yetenekleri AS
SELECT j.id AS ilan_id, json_extract(j.data,'$.title') AS baslik,
 skill.value AS yetenek
FROM jobs j, json_each(j.data,'$.skills') skill;

CREATE VIEW v_ilanlar AS
SELECT id AS ilan_id,
 json_extract(data,'$.title') AS baslik,
 json_extract(data,'$.company') AS sirket,
 json_extract(data,'$.location') AS sehir,
 json_extract(data,'$.type') AS calisma_turu,
 json_extract(data,'$.mode') AS calisma_modeli,
 json_extract(data,'$.level') AS deneyim,
 json_extract(data,'$.salary') AS aylik_ucret,
 json_extract(data,'$.skills') AS yetenekler,
 json_extract(data,'$.description') AS aciklama,
 json_extract(data,'$.createdAt') AS olusturulma_tarihi
FROM jobs;

CREATE VIEW v_isveren_profilleri AS SELECT userId AS kullanici_id,companyName AS sirket,location AS sehir,description AS aciklama,website AS web_adresi FROM employer_profiles;

CREATE VIEW v_kaydedilenler AS
SELECT i.* FROM saved s JOIN v_ilanlar i ON i.ilan_id=s.jobId;

CREATE VIEW v_profil AS
SELECT id AS profil_id,
 json_extract(data,'$.name') AS ad_soyad,
 json_extract(data,'$.email') AS eposta,
 json_extract(data,'$.title') AS uzmanlik,
 json_extract(data,'$.location') AS sehir,
 json_extract(data,'$.bio') AS hakkinda,
 json_extract(data,'$.skills') AS yetenekler
FROM profile;

CREATE VIEW v_uyeler AS SELECT id AS kullanici_id,name AS ad_soyad,email AS eposta,username AS kullanici_adi,role AS rol,accountType AS hesap_turu,createdAt AS kayit_tarihi FROM users;
