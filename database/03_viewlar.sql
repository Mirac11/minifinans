-- ============================================================
--  3. View'lar
--  security_invoker = true → View, sorguyu yapan kullanıcının yetkisiyle
--  çalışır, yani tablolardaki RLS kuralları View'da da geçerli olur.
-- ============================================================

-- Her hesabın güncel bakiyesi = açılış bakiyesi + girişler − çıkışlar
create view hesap_bakiyeleri
with (security_invoker = true) as
select
  h.id,
  h.ad,
  h.tur,
  h.banka_adi,
  h.acilis_bakiyesi,
  sum(case when x.yon = 'GIRIS' then x.tutar else 0 end) as toplam_giris,
  sum(case when x.yon = 'CIKIS' then x.tutar else 0 end) as toplam_cikis,
  h.acilis_bakiyesi
    + sum(case when x.yon = 'GIRIS' then x.tutar else 0 end)
    - sum(case when x.yon = 'CIKIS' then x.tutar else 0 end) as bakiye
from hesaplar h
left join hareketler x on x.hesap_id = h.id
group by h.id, h.ad, h.tur, h.banka_adi, h.acilis_bakiyesi;

-- Her carinin bekleyen alacağı, bekleyen borcu ve vadesi geçmiş kalem sayısı
create view cari_bakiyeleri
with (security_invoker = true) as
select
  c.id,
  c.ad,
  c.tur,
  c.telefon,
  c.eposta,
  sum(case when p.tur = 'TAHSILAT' and p.durum = 'BEKLIYOR' then p.tutar else 0 end) as bekleyen_alacak,
  sum(case when p.tur = 'ODEME'    and p.durum = 'BEKLIYOR' then p.tutar else 0 end) as bekleyen_borc,
  sum(case when p.durum = 'BEKLIYOR' and p.vade_tarihi < current_date then 1 else 0 end) as geciken_kalem
from cariler c
left join planlar p on p.cari_id = c.id
group by c.id, c.ad, c.tur, c.telefon, c.eposta;

-- Aylara göre toplam giriş, çıkış ve net (rapor ekranı bu View'dan beslenir)
create view aylik_ozet
with (security_invoker = true) as
select
  date_trunc('month', tarih)::date as ay,
  sum(case when yon = 'GIRIS' then tutar else 0 end) as toplam_giris,
  sum(case when yon = 'CIKIS' then tutar else 0 end) as toplam_cikis,
  sum(case when yon = 'GIRIS' then tutar else -tutar end) as net,
  count(*) as hareket_sayisi
from hareketler
group by date_trunc('month', tarih);

revoke all on hesap_bakiyeleri, cari_bakiyeleri, aylik_ozet from anon;
grant select on hesap_bakiyeleri, cari_bakiyeleri, aylik_ozet to authenticated;
