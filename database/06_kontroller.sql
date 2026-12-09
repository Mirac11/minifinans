-- ============================================================
--  6. RLS ve CHECK kontrolleri
--  Supabase SQL Editor'da her bloğu seçip AYRI AYRI çalıştırın.
--  "Beklenen: HATA" yazanlar hata vermeli; hata vermesi kuralın çalıştığını gösterir.
-- ============================================================


-- ---------- A) CHECK kuralları ----------

-- Tablolardaki tüm CHECK kurallarının listesi
select conrelid::regclass as tablo, conname as kural, pg_get_constraintdef(oid) as tanim
from pg_constraint
where contype = 'c' and connamespace = 'public'::regnamespace
order by 1;

-- A1) Negatif tutar  →  Beklenen: HATA (hareketler_tutar_check)
insert into hareketler (hesap_id, kategori_id, yon, tutar) values (1, 1, 'GIRIS', -500);

-- A2) Geçersiz hesap türü  →  Beklenen: HATA (hesaplar_tur_check)
insert into hesaplar (ad, tur) values ('Deneme', 'KREDI_KARTI');

-- A3) Geçersiz plan durumu  →  Beklenen: HATA (planlar_durum_check)
update planlar set durum = 'IPTAL' where id = 1;


-- ---------- B) Yabancı anahtar (FK) kuralları ----------

-- B1) Olmayan hesaba hareket  →  Beklenen: HATA (foreign key)
insert into hareketler (hesap_id, kategori_id, yon, tutar) values (999, 1, 'GIRIS', 100);

-- B2) Hareketi olan hesabı silmek  →  Beklenen: HATA (foreign key)
delete from hesaplar where id = 1;


-- ---------- C) RLS kuralları ----------

-- Hangi tabloda RLS açık?
select relname as tablo, relrowsecurity as rls_acik
from pg_class
where relnamespace = 'public'::regnamespace and relkind = 'r'
order by 1;

-- Tanımlı politikalar
select tablename as tablo, policyname as politika, cmd as islem, roles as roller
from pg_policies
where schemaname = 'public'
order by 1, 2;

-- C1) Giriş yapmamış kullanıcı (anon) OKUYABİLİR  →  Beklenen: 4
begin;
set local role anon;
select count(*) as anon_gorebildigi_hesap from hesaplar;
rollback;

-- C2) Giriş yapmamış kullanıcı (anon) EKLEYEMEZ  →  Beklenen: HATA (row-level security)
begin;
set local role anon;
insert into cariler (ad, tur) values ('Yetkisiz Cari', 'MUSTERI');
rollback;

-- C3) Giriş yapmamış kullanıcı (anon) GÜNCELLEYEMEZ  →  Beklenen: 0 satır güncellenir (RLS satırı göstermez)
begin;
set local role anon;
update hesaplar set ad = 'Değiştirildi' where id = 1;
rollback;

-- C4) Giriş yapmış kullanıcı (authenticated) EKLEYEBİLİR  →  Beklenen: 1 satır (sonra geri alınır)
begin;
set local role authenticated;
insert into cariler (ad, tur) values ('Deneme Cari', 'MUSTERI') returning id, ad;
rollback;
