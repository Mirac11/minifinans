-- ============================================================
--  2. Güvenlik: Satır Düzeyinde Güvenlik (Row Level Security - RLS)
--  Her kullanıcı yalnızca kendi kayıtlarını görür ve değiştirir.
--  Giriş yapmamış (anon) kullanıcı hiçbir veriye erişemez.
-- ============================================================

alter table public.kategoriler enable row level security;
alter table public.hesaplar    enable row level security;
alter table public.cariler     enable row level security;
alter table public.hareketler  enable row level security;
alter table public.planlar     enable row level security;

-- Kategoriler: giriş yapan herkes okuyabilir, kimse değiştiremez.
create policy "kategorileri herkes okur"
  on public.kategoriler for select
  to authenticated
  using (true);

-- Hesaplar ve cariler: sadece sahibi.
create policy "kendi hesaplari"
  on public.hesaplar for all
  to authenticated
  using (kullanici_id = (select auth.uid()))
  with check (kullanici_id = (select auth.uid()));

create policy "kendi carileri"
  on public.cariler for all
  to authenticated
  using (kullanici_id = (select auth.uid()))
  with check (kullanici_id = (select auth.uid()));

-- Hareketler: sadece sahibi; ayrıca bağlanan hesap ve cari de kullanıcının kendisine ait olmalı.
create policy "kendi hareketleri"
  on public.hareketler for all
  to authenticated
  using (kullanici_id = (select auth.uid()))
  with check (
    kullanici_id = (select auth.uid())
    and exists (select 1 from public.hesaplar h
                where h.id = hesap_id and h.kullanici_id = (select auth.uid()))
    and (cari_id is null or exists (select 1 from public.cariler c
                where c.id = cari_id and c.kullanici_id = (select auth.uid())))
  );

-- Planlar: sadece sahibi; bağlanan cari de kullanıcının kendisine ait olmalı.
create policy "kendi planlari"
  on public.planlar for all
  to authenticated
  using (kullanici_id = (select auth.uid()))
  with check (
    kullanici_id = (select auth.uid())
    and exists (select 1 from public.cariler c
                where c.id = cari_id and c.kullanici_id = (select auth.uid()))
  );

-- Yetkiler (Data API üzerinden erişim)
revoke all on public.kategoriler, public.hesaplar, public.cariler, public.hareketler, public.planlar from anon;
grant select on public.kategoriler to authenticated;
grant select, insert, update, delete on public.hesaplar, public.cariler, public.hareketler, public.planlar to authenticated;
