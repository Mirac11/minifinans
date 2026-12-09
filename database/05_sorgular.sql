-- ============================================================
--  5. Sorgular (Supabase SQL Editor'da tek tek çalıştırılabilir)
--  JOIN, GROUP BY + HAVING, CASE, alt sorgu, CTE, ORDER BY + LIMIT
-- ============================================================


-- 1) JOIN: Hareket listesi (hesap, cari ve kategori adlarıyla)
--    Carisi olmayan hareketler de görünsün diye cariler LEFT JOIN
select x.tarih, h.ad as hesap, k.ad as kategori, c.ad as cari, x.yon, x.tutar, x.aciklama
from hareketler x
join hesaplar h      on h.id = x.hesap_id
join kategoriler k   on k.id = x.kategori_id
left join cariler c  on c.id = x.cari_id
order by x.tarih desc;


-- 2) JOIN + GROUP BY: Kategori bazında toplam tutar ve hareket sayısı
select k.ad as kategori, k.tur, count(x.id) as hareket_sayisi, sum(x.tutar) as toplam
from kategoriler k
join hareketler x on x.kategori_id = k.id
group by k.ad, k.tur
order by toplam desc;


-- 3) GROUP BY + HAVING: Toplam hareket tutarı 20.000 TL'yi geçen cariler
select c.ad as cari, c.tur, count(*) as hareket_sayisi, sum(x.tutar) as toplam
from cariler c
join hareketler x on x.cari_id = c.id
group by c.ad, c.tur
having sum(x.tutar) > 20000
order by toplam desc;


-- 4) CASE: Planları vade durumuna göre etiketle
select c.ad as cari, p.tur, p.vade_tarihi, p.tutar,
  case
    when p.durum = 'TAMAMLANDI'                then 'Tamamlandı'
    when p.vade_tarihi < current_date          then 'Gecikti'
    when p.vade_tarihi <= current_date + 7     then 'Bu hafta'
    else 'İleri tarihli'
  end as vade_durumu
from planlar p
join cariler c on c.id = p.cari_id
order by p.vade_tarihi;


-- 5) Alt sorgu (WHERE içinde): Ortalama tutarın üzerindeki hareketler
select tarih, yon, tutar, aciklama
from hareketler
where tutar > (select avg(tutar) from hareketler)
order by tutar desc;


-- 6) Alt sorgu (IN): Vadesi geçmiş ve hâlâ bekleyen planı olan cariler
select ad, tur, telefon
from cariler
where id in (
  select cari_id from planlar
  where durum = 'BEKLIYOR' and vade_tarihi < current_date
);


-- 7) CTE (WITH): Her hesabın net hareketi ve güncel bakiyesi
with hesap_hareket as (
  select hesap_id,
         sum(case when yon = 'GIRIS' then tutar else -tutar end) as net
  from hareketler
  group by hesap_id
)
select h.ad as hesap, h.acilis_bakiyesi, hh.net, h.acilis_bakiyesi + hh.net as guncel_bakiye
from hesaplar h
join hesap_hareket hh on hh.hesap_id = h.id
order by guncel_bakiye desc;


-- 8) ORDER BY + LIMIT: En büyük 5 gider
select x.tarih, k.ad as kategori, x.tutar, x.aciklama
from hareketler x
join kategoriler k on k.id = x.kategori_id
where x.yon = 'CIKIS'
order by x.tutar desc
limit 5;


-- View'lardan okuma (uygulamanın ekranları bunları kullanır)
select * from hesap_bakiyeleri order by id;
select * from cari_bakiyeleri  order by ad;
select * from aylik_ozet       order by ay;
