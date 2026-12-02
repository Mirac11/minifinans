-- ============================================================
--  4. Başlangıç verisi: hareket kategorileri
-- ============================================================

insert into public.kategoriler (ad, tur) values
  ('Müşteri Tahsilatı',  'GIRIS'),
  ('Nakit Tahsilat',     'GIRIS'),
  ('EFT/Havale Tahsilat','GIRIS'),
  ('Kredi Kullanımı',    'GIRIS'),
  ('Faiz Geliri',        'GIRIS'),
  ('Diğer Giriş',        'GIRIS'),
  ('Tedarikçi Ödemesi',  'CIKIS'),
  ('Personel / Maaş',    'CIKIS'),
  ('Vergi / SGK',        'CIKIS'),
  ('Kira',               'CIKIS'),
  ('Fatura (Elektrik, Su, İnternet)', 'CIKIS'),
  ('Kredi Taksit Ödemesi','CIKIS'),
  ('Banka Masrafı',      'CIKIS'),
  ('Diğer Çıkış',        'CIKIS');
