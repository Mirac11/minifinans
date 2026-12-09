-- ============================================================
--  4. Örnek veri (14 kategori + 4 hesap + 8 cari + 30 hareket + 10 plan = 66 satır)
-- ============================================================

insert into kategoriler (ad, tur) values
  ('Müşteri Tahsilatı',                'GIRIS'),  -- 1
  ('Nakit Tahsilat',                   'GIRIS'),  -- 2
  ('EFT/Havale Tahsilat',              'GIRIS'),  -- 3
  ('Kredi Kullanımı',                  'GIRIS'),  -- 4
  ('Faiz Geliri',                      'GIRIS'),  -- 5
  ('Diğer Giriş',                      'GIRIS'),  -- 6
  ('Tedarikçi Ödemesi',                'CIKIS'),  -- 7
  ('Personel / Maaş',                  'CIKIS'),  -- 8
  ('Vergi / SGK',                      'CIKIS'),  -- 9
  ('Kira',                             'CIKIS'),  -- 10
  ('Fatura (Elektrik, Su, İnternet)',  'CIKIS'),  -- 11
  ('Kredi Taksit Ödemesi',             'CIKIS'),  -- 12
  ('Banka Masrafı',                    'CIKIS'),  -- 13
  ('Diğer Çıkış',                      'CIKIS');  -- 14

insert into hesaplar (ad, tur, banka_adi, acilis_bakiyesi) values
  ('Merkez Kasa',    'KASA',  null,             30000),  -- 1
  ('Ziraat Vadesiz', 'BANKA', 'Ziraat Bankası', 85000),  -- 2
  ('Garanti Ticari', 'BANKA', 'Garanti BBVA',   40000),  -- 3
  ('Şube Kasası',    'KASA',  null,              5000);  -- 4

insert into cariler (ad, tur, telefon, eposta) values
  ('Yıldız Market Ltd.',        'MUSTERI',   '0532 000 00 01', 'muhasebe@yildizmarket.example'),  -- 1
  ('Deniz İnşaat A.Ş.',         'MUSTERI',   '0532 000 00 02', null),                             -- 2
  ('Güneş Otelcilik',           'MUSTERI',   '0232 000 00 04', 'rezervasyon@gunesotel.example'),  -- 3
  ('Kuzey Kafe',                'MUSTERI',   null,             null),                             -- 4
  ('Ak Toptan Gıda',            'TEDARIKCI', '0212 000 00 03', 'satis@aktoptan.example'),         -- 5
  ('Mavi Kırtasiye',            'TEDARIKCI', null,             null),                             -- 6
  ('Ege Lojistik',              'TEDARIKCI', '0232 111 22 33', null),                             -- 7
  ('Yeşil Temizlik Hizmetleri', 'TEDARIKCI', '0216 000 00 05', null);                             -- 8

insert into hareketler (hesap_id, cari_id, kategori_id, tarih, yon, tutar, aciklama) values
  -- Ekim 2026
  (2, 1,    1,  '2026-10-03', 'GIRIS', 42000.00, 'Eylül satış faturası'),
  (1, null, 10, '2026-10-05', 'CIKIS',  9000.00, 'Ekim dükkan kirası'),
  (2, 5,    7,  '2026-10-06', 'CIKIS', 18500.00, 'Mal alımı'),
  (1, 4,    2,  '2026-10-11', 'GIRIS',  3200.00, 'Peşin satış'),
  (2, null, 8,  '2026-10-15', 'CIKIS', 24000.00, 'Ekim maaşları'),
  (3, 3,    3,  '2026-10-18', 'GIRIS', 27500.00, 'Otel tedarik faturası'),
  (2, null, 9,  '2026-10-24', 'CIKIS',  6800.00, 'SGK primi'),
  (1, 6,    7,  '2026-10-27', 'CIKIS',  1250.00, 'Kırtasiye'),
  (3, null, 13, '2026-10-31', 'CIKIS',   175.50, 'Hesap işletim ücreti'),
  -- Kasım 2026
  (2, 1,    1,  '2026-11-03', 'GIRIS', 31000.00, 'Ekim satış faturası'),
  (1, null, 10, '2026-11-05', 'CIKIS',  9000.00, 'Kasım dükkan kirası'),
  (2, 5,    7,  '2026-11-07', 'CIKIS', 16000.00, 'Mal alımı 1. taksit'),
  (1, 2,    2,  '2026-11-10', 'GIRIS',  6500.00, 'Hakediş avansı'),
  (2, null, 8,  '2026-11-15', 'CIKIS', 24000.00, 'Kasım maaşları'),
  (3, null, 4,  '2026-11-17', 'GIRIS', 50000.00, 'İşletme kredisi'),
  (3, 7,    7,  '2026-11-19', 'CIKIS',  4200.00, 'Nakliye'),
  (1, null, 11, '2026-11-21', 'CIKIS',  1850.00, 'Elektrik faturası'),
  (2, 3,    3,  '2026-11-24', 'GIRIS', 18000.00, 'Otel tedarik faturası'),
  (2, null, 9,  '2026-11-25', 'CIKIS',  7100.00, 'Muhtasar ve SGK'),
  (4, 4,    2,  '2026-11-28', 'GIRIS',  2750.00, 'Peşin satış'),
  (3, null, 12, '2026-11-30', 'CIKIS',  4600.00, 'Kredi taksiti'),
  -- Aralık 2026
  (2, 1,    1,  '2026-12-01', 'GIRIS', 29500.00, 'Kasım satış faturası'),
  (1, null, 10, '2026-12-03', 'CIKIS',  9000.00, 'Aralık dükkan kirası'),
  (2, 8,    7,  '2026-12-03', 'CIKIS',  3500.00, 'Temizlik hizmeti'),
  (4, 4,    2,  '2026-12-04', 'GIRIS',  4800.00, 'Peşin satış'),
  (3, null, 5,  '2026-12-05', 'GIRIS',   320.75, 'Mevduat faizi'),
  (2, 5,    7,  '2026-12-07', 'CIKIS', 16000.00, 'Mal alımı 2. taksit'),
  (1, null, 11, '2026-12-08', 'CIKIS',  1350.00, 'Su ve internet faturası'),
  (2, 2,    3,  '2026-12-08', 'GIRIS', 12000.00, 'Hakediş ödemesi'),
  (3, null, 13, '2026-12-09', 'CIKIS',    95.00, 'EFT masrafı');

insert into planlar (tur, cari_id, vade_tarihi, tutar, aciklama, durum) values
  ('TAHSILAT', 1, '2026-12-01', 29500, 'Kasım satış faturası', 'TAMAMLANDI'),
  ('TAHSILAT', 1, '2026-12-15', 27500, 'Aralık satış faturası', 'BEKLIYOR'),
  ('TAHSILAT', 2, '2026-12-01', 15000, 'Hakediş kalanı',        'BEKLIYOR'),
  ('TAHSILAT', 3, '2026-12-20', 21000, 'Kasım tedarik faturası', 'BEKLIYOR'),
  ('TAHSILAT', 4, '2026-11-30',  1800, 'Veresiye satış',        'BEKLIYOR'),
  ('ODEME',    5, '2026-12-07', 16000, 'Mal alımı 2. taksit',   'TAMAMLANDI'),
  ('ODEME',    5, '2027-01-07', 16000, 'Mal alımı 3. taksit',   'BEKLIYOR'),
  ('ODEME',    7, '2026-12-12',  3900, 'Aralık nakliye',        'BEKLIYOR'),
  ('ODEME',    6, '2026-12-28',  2300, 'Yıl sonu kırtasiye',    'BEKLIYOR'),
  ('ODEME',    8, '2026-12-03',  3500, 'Temizlik hizmeti',      'TAMAMLANDI');
