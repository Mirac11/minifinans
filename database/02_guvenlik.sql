-- ============================================================
--  2. Güvenlik: RLS (Row Level Security)
--  Kural: Verileri sadece giriş yapmış kullanıcılar (authenticated)
--  görebilir ve değiştirebilir. Giriş yapmamış kullanıcı (anon)
--  hiçbir veriye erişemez.
-- ============================================================

alter table kategoriler enable row level security;
alter table hesaplar    enable row level security;
alter table cariler     enable row level security;
alter table hareketler  enable row level security;
alter table planlar     enable row level security;

-- Kategoriler sabit: giriş yapan sadece okuyabilir
create policy "Giris yapan okuyabilir" on kategoriler for select to authenticated using (true);

-- Diğer tablolar: giriş yapan okuyabilir, ekleyebilir, güncelleyebilir, silebilir
create policy "Giris yapan erisebilir" on hesaplar   for all to authenticated using (true) with check (true);
create policy "Giris yapan erisebilir" on cariler    for all to authenticated using (true) with check (true);
create policy "Giris yapan erisebilir" on hareketler for all to authenticated using (true) with check (true);
create policy "Giris yapan erisebilir" on planlar    for all to authenticated using (true) with check (true);

-- Tablo yetkileri (GRANT)
revoke all on kategoriler, hesaplar, cariler, hareketler, planlar from anon;
grant select on kategoriler to authenticated;
grant select, insert, update, delete on hesaplar, cariler, hareketler, planlar to authenticated;
