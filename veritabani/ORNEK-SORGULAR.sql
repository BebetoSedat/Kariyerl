-- Bu sorgular kayıtları değiştirmez. Tek tek seçip çalıştırabilirsin.
SELECT * FROM v_uyeler;
SELECT * FROM v_hesap_profilleri;
SELECT * FROM v_hesap_kaydedilenler ORDER BY kullanici_id;
SELECT * FROM v_hesap_basvurulari ORDER BY kullanici_id, basvuru_tarihi DESC;
SELECT baslik,sirket,sehir,aylik_ucret FROM v_ilanlar WHERE calisma_turu='Staj';
SELECT baslik,sirket,aylik_ucret FROM v_ilanlar WHERE calisma_modeli='Uzaktan' ORDER BY aylik_ucret DESC;
SELECT kullanici_id,durum,COUNT(*) AS basvuru_sayisi FROM v_hesap_basvurulari GROUP BY kullanici_id,durum;
SELECT u.name AS ilan_sahibi, json_extract(j.data,'$.title') AS baslik FROM jobs j JOIN users u ON u.id=j.ownerId;
SELECT name,sql FROM sqlite_schema WHERE type='table' AND name NOT LIKE 'sqlite_%';
PRAGMA integrity_check;
PRAGMA foreign_key_check;


SELECT * FROM v_isveren_profilleri;
SELECT * FROM v_basvuru_gecmisi;
SELECT id,name,email,username,role,accountType FROM users;
