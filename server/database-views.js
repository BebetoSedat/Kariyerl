// Read-only projections keep the application's existing storage format intact.
export const inspectionViewsSQL = `
CREATE VIEW IF NOT EXISTS v_ilanlar AS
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

CREATE VIEW IF NOT EXISTS v_profil AS
SELECT id AS profil_id,
 json_extract(data,'$.name') AS ad_soyad,
 json_extract(data,'$.email') AS eposta,
 json_extract(data,'$.title') AS uzmanlik,
 json_extract(data,'$.location') AS sehir,
 json_extract(data,'$.bio') AS hakkinda,
 json_extract(data,'$.skills') AS yetenekler
FROM profile;

CREATE VIEW IF NOT EXISTS v_kaydedilenler AS
SELECT i.* FROM saved s JOIN v_ilanlar i ON i.ilan_id=s.jobId;

CREATE VIEW IF NOT EXISTS v_basvurular AS
SELECT a.jobId AS ilan_id, i.baslik, i.sirket, i.sehir,
 a.status AS durum, a.note AS basvuru_notu, a.createdAt AS basvuru_tarihi
FROM applications a JOIN v_ilanlar i ON i.ilan_id=a.jobId;

CREATE VIEW IF NOT EXISTS v_ilan_yetenekleri AS
SELECT j.id AS ilan_id, json_extract(j.data,'$.title') AS baslik,
 skill.value AS yetenek
FROM jobs j, json_each(j.data,'$.skills') skill;
`;
