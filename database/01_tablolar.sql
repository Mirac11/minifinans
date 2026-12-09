-- ============================================================
--  Mini Finans Yönetim Sistemi — 1. Tablolar
--  Supabase (PostgreSQL). Çalıştırma sırası: 01 → 02 → 03 → 04
-- ============================================================

-- Kategoriler: hareketin türü (ör. "Müşteri Tahsilatı", "Kira")
create table kategoriler (
  id   bigint generated always as identity primary key,
  ad   text not null unique,
  tur  text not null check (tur in ('GIRIS', 'CIKIS'))
);

-- Hesaplar: kasa veya banka hesabı.
-- Bakiye tabloda tutulmaz, hareketlerden hesaplanır (hesap_bakiyeleri View'ı).
create table hesaplar (
  id               bigint generated always as identity primary key,
  ad               text not null,
  tur              text not null check (tur in ('KASA', 'BANKA')),
  banka_adi        text,
  acilis_bakiyesi  numeric(18, 2) not null default 0,
  olusturma_tarihi timestamptz not null default now()
);

-- Cariler: müşteriler ve tedarikçiler
create table cariler (
  id               bigint generated always as identity primary key,
  ad               text not null,
  tur              text not null check (tur in ('MUSTERI', 'TEDARIKCI')),
  telefon          text,
  eposta           text,
  olusturma_tarihi timestamptz not null default now()
);

-- Hareketler: hesaba giren veya çıkan para.
-- Tutar her zaman pozitif, yönü "yon" sütunu belirler.
create table hareketler (
  id               bigint generated always as identity primary key,
  hesap_id         bigint not null references hesaplar (id),
  cari_id          bigint references cariler (id),
  kategori_id      bigint not null references kategoriler (id),
  tarih            date not null default current_date,
  yon              text not null check (yon in ('GIRIS', 'CIKIS')),
  tutar            numeric(18, 2) not null check (tutar > 0),
  aciklama         text,
  olusturma_tarihi timestamptz not null default now()
);

-- Planlar: ileri tarihli tahsilat (alacak) ve ödeme (borç) kalemleri
create table planlar (
  id               bigint generated always as identity primary key,
  tur              text not null check (tur in ('TAHSILAT', 'ODEME')),
  cari_id          bigint not null references cariler (id),
  vade_tarihi      date not null,
  tutar            numeric(18, 2) not null check (tutar > 0),
  aciklama         text,
  durum            text not null default 'BEKLIYOR' check (durum in ('BEKLIYOR', 'TAMAMLANDI')),
  olusturma_tarihi timestamptz not null default now()
);
