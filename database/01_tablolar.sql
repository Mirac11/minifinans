-- ============================================================
--  Mini Finans Yönetim Sistemi — 1. Tablolar
--  Supabase (PostgreSQL) üzerinde çalışır.
--  Sıra: 01_tablolar → 02_guvenlik → 03_gorunumler_fonksiyonlar → 04_kategori_verisi
-- ============================================================

-- Kategoriler: hareketlerin türü (ör. "Müşteri Tahsilatı", "Kira").
-- Tüm kullanıcılar için ortaktır, sadece okunur.
create table public.kategoriler (
  id   bigint generated always as identity primary key,
  ad   text not null unique,
  tur  text not null check (tur in ('GIRIS', 'CIKIS'))   -- para girişi mi çıkışı mı
);

-- Hesaplar: kasa veya banka hesabı.
-- Bakiye tabloda tutulmaz; açılış bakiyesi + hareketlerden hesaplanır (bkz. hesap_bakiyeleri görünümü).
create table public.hesaplar (
  id               bigint generated always as identity primary key,
  kullanici_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  ad               text not null,
  tur              text not null check (tur in ('KASA', 'BANKA')),
  banka_adi        text,
  acilis_bakiyesi  numeric(18, 2) not null default 0,
  olusturma_tarihi timestamptz not null default now()
);

-- Cariler: müşteri ve tedarikçiler.
create table public.cariler (
  id               bigint generated always as identity primary key,
  kullanici_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  ad               text not null,
  tur              text not null check (tur in ('MUSTERI', 'TEDARIKCI')),
  telefon          text,
  eposta           text,
  olusturma_tarihi timestamptz not null default now()
);

-- Hareketler: kasa/banka hesabına giren veya çıkan para.
-- Tutar her zaman pozitiftir; yönü "yon" sütunu belirler.
create table public.hareketler (
  id               bigint generated always as identity primary key,
  kullanici_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  hesap_id         bigint not null references public.hesaplar (id) on delete restrict,
  cari_id          bigint references public.cariler (id) on delete set null,
  kategori_id      bigint not null references public.kategoriler (id),
  tarih            date not null default current_date,
  yon              text not null check (yon in ('GIRIS', 'CIKIS')),
  tutar            numeric(18, 2) not null check (tutar > 0),
  aciklama         text,
  olusturma_tarihi timestamptz not null default now()
);

-- Planlar: ileri tarihli tahsilat (alacak) ve ödeme (borç) kalemleri.
-- Tamamlandığında bir hareket oluşur ve hareket_id ile bağlanır (bkz. plan_tamamla fonksiyonu).
create table public.planlar (
  id               bigint generated always as identity primary key,
  kullanici_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  tur              text not null check (tur in ('TAHSILAT', 'ODEME')),
  cari_id          bigint not null references public.cariler (id) on delete restrict,
  vade_tarihi      date not null,
  tutar            numeric(18, 2) not null check (tutar > 0),
  aciklama         text,
  durum            text not null default 'BEKLIYOR' check (durum in ('BEKLIYOR', 'TAMAMLANDI')),
  hareket_id       bigint references public.hareketler (id) on delete set null,
  olusturma_tarihi timestamptz not null default now()
);

-- İndeksler: sık yapılan sorguları hızlandırır.
create index hesaplar_kullanici_idx   on public.hesaplar (kullanici_id);
create index cariler_kullanici_idx    on public.cariler (kullanici_id);
create index hareketler_kullanici_idx on public.hareketler (kullanici_id, tarih);
create index hareketler_hesap_idx     on public.hareketler (hesap_id);
create index hareketler_cari_idx      on public.hareketler (cari_id);
create index hareketler_kategori_idx  on public.hareketler (kategori_id);
create index planlar_kullanici_idx    on public.planlar (kullanici_id, vade_tarihi);
create index planlar_cari_idx         on public.planlar (cari_id);
create index planlar_hareket_idx      on public.planlar (hareket_id);
