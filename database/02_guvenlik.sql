-- ============================================================
--  2. Güvenlik: RLS (Row Level Security)
--  Kural: Herkes okuyabilir. Ekleme, güncelleme ve silme
--  sadece giriş yapmış kullanıcılar (authenticated) içindir.
-- ============================================================

alter table kategoriler enable row level security;
alter table hesaplar    enable row level security;
alter table cariler     enable row level security;
alter table hareketler  enable row level security;
alter table planlar     enable row level security;

-- Okuma: giriş yapan da yapmayan da görebilir
create policy "Herkes okuyabilir" on kategoriler for select to anon, authenticated using (true);
create policy "Herkes okuyabilir" on hesaplar    for select to anon, authenticated using (true);
create policy "Herkes okuyabilir" on cariler     for select to anon, authenticated using (true);
create policy "Herkes okuyabilir" on hareketler  for select to anon, authenticated using (true);
create policy "Herkes okuyabilir" on planlar     for select to anon, authenticated using (true);

-- Ekleme / güncelleme / silme: sadece giriş yapanlar (kategoriler sabit, değiştirilemez)
create policy "Giris yapan degistirebilir" on hesaplar   for all to authenticated using (true) with check (true);
create policy "Giris yapan degistirebilir" on cariler    for all to authenticated using (true) with check (true);
create policy "Giris yapan degistirebilir" on hareketler for all to authenticated using (true) with check (true);
create policy "Giris yapan degistirebilir" on planlar    for all to authenticated using (true) with check (true);

-- Tablo yetkileri (GRANT). Kimin hangi satırı okuyup değiştirebileceğine
-- yukarıdaki RLS politikaları karar verir.
grant select on kategoriler to anon, authenticated;
grant select, insert, update, delete on hesaplar, cariler, hareketler, planlar to anon, authenticated;
