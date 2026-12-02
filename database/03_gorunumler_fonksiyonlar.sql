-- ============================================================
--  3. Görünümler (VIEW) ve Fonksiyonlar
--  security_invoker = true → görünüm, sorguyu yapan kullanıcının yetkisiyle çalışır,
--  yani RLS kuralları burada da geçerlidir (herkes sadece kendi verisini görür).
-- ============================================================

-- Her hesabın güncel bakiyesi = açılış bakiyesi + girişler − çıkışlar
create view public.hesap_bakiyeleri
with (security_invoker = true) as
select
  h.id,
  h.ad,
  h.tur,
  h.banka_adi,
  h.acilis_bakiyesi,
  coalesce(sum(x.tutar) filter (where x.yon = 'GIRIS'), 0) as toplam_giris,
  coalesce(sum(x.tutar) filter (where x.yon = 'CIKIS'), 0) as toplam_cikis,
  h.acilis_bakiyesi
    + coalesce(sum(x.tutar) filter (where x.yon = 'GIRIS'), 0)
    - coalesce(sum(x.tutar) filter (where x.yon = 'CIKIS'), 0) as bakiye
from public.hesaplar h
left join public.hareketler x on x.hesap_id = h.id
group by h.id;

-- Her carinin bekleyen alacağı / borcu ve vadesi geçmiş kalem sayısı
create view public.cari_bakiyeleri
with (security_invoker = true) as
select
  c.id,
  c.ad,
  c.tur,
  c.telefon,
  c.eposta,
  coalesce(sum(p.tutar) filter (where p.tur = 'TAHSILAT' and p.durum = 'BEKLIYOR'), 0) as bekleyen_alacak,
  coalesce(sum(p.tutar) filter (where p.tur = 'ODEME'    and p.durum = 'BEKLIYOR'), 0) as bekleyen_borc,
  coalesce(sum(p.tutar) filter (where p.tur = 'TAHSILAT' and p.durum = 'BEKLIYOR'), 0)
    - coalesce(sum(p.tutar) filter (where p.tur = 'ODEME' and p.durum = 'BEKLIYOR'), 0) as net,
  count(p.id) filter (where p.durum = 'BEKLIYOR' and p.vade_tarihi < current_date) as geciken_kalem
from public.cariler c
left join public.planlar p on p.cari_id = c.id
group by c.id;

-- Aylara göre toplam giriş, çıkış ve net nakit akışı
create view public.aylik_ozet
with (security_invoker = true) as
select
  date_trunc('month', tarih)::date as ay,
  coalesce(sum(tutar) filter (where yon = 'GIRIS'), 0) as toplam_giris,
  coalesce(sum(tutar) filter (where yon = 'CIKIS'), 0) as toplam_cikis,
  coalesce(sum(tutar) filter (where yon = 'GIRIS'), 0)
    - coalesce(sum(tutar) filter (where yon = 'CIKIS'), 0) as net,
  count(*) as hareket_sayisi
from public.hareketler
group by 1;

grant select on public.hesap_bakiyeleri, public.cari_bakiyeleri, public.aylik_ozet to authenticated;


-- Bir planı tamamlar: hesaba hareket ekler ve planı TAMAMLANDI yapar.
-- İki işlem tek fonksiyonda olduğu için ya ikisi birden olur ya hiçbiri (transaction).
create function public.plan_tamamla(p_plan_id bigint, p_hesap_id bigint, p_tarih date default current_date)
returns bigint
language plpgsql
set search_path = ''
as $$
declare
  v_plan        public.planlar%rowtype;
  v_kategori_id bigint;
  v_hareket_id  bigint;
begin
  select * into v_plan from public.planlar where id = p_plan_id for update;
  if not found then
    raise exception 'Plan bulunamadı';
  end if;
  if v_plan.durum = 'TAMAMLANDI' then
    raise exception 'Bu plan zaten tamamlanmış';
  end if;

  select id into v_kategori_id
  from public.kategoriler
  where ad = case when v_plan.tur = 'TAHSILAT' then 'Müşteri Tahsilatı' else 'Tedarikçi Ödemesi' end;

  insert into public.hareketler (hesap_id, cari_id, kategori_id, tarih, yon, tutar, aciklama)
  values (
    p_hesap_id,
    v_plan.cari_id,
    v_kategori_id,
    p_tarih,
    case when v_plan.tur = 'TAHSILAT' then 'GIRIS' else 'CIKIS' end,
    v_plan.tutar,
    concat('Plan #', v_plan.id, coalesce(' - ' || v_plan.aciklama, ''))
  )
  returning id into v_hareket_id;

  update public.planlar
  set durum = 'TAMAMLANDI', hareket_id = v_hareket_id
  where id = p_plan_id;

  return v_hareket_id;
end;
$$;


-- TETİKLEYİCİ (trigger): Bir planın oluşturduğu hareket silinirse plan tekrar "BEKLIYOR" olur.
-- Böylece "tamamlandı" görünen ama parası hiç girmemiş/çıkmamış plan kalmaz.
create function public.hareket_silinince_plani_ac()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  update public.planlar
  set durum = 'BEKLIYOR', hareket_id = null
  where hareket_id = old.id;
  return old;
end;
$$;

create trigger hareket_silinince_plani_ac
before delete on public.hareketler
for each row execute function public.hareket_silinince_plani_ac();


-- Yeni kullanıcı için örnek veri yükler (sunumda boş ekranla karşılaşmamak için).
-- Kullanıcının zaten hesabı varsa hiçbir şey yapmaz.
create function public.ornek_veri_yukle()
returns text
language plpgsql
set search_path = ''
as $$
declare
  v_kasa bigint; v_banka bigint;
  v_musteri1 bigint; v_musteri2 bigint; v_tedarikci1 bigint; v_tedarikci2 bigint;
begin
  if auth.uid() is null then
    raise exception 'Önce giriş yapmalısınız';
  end if;
  if exists (select 1 from public.hesaplar where kullanici_id = auth.uid()) then
    return 'Zaten veriniz var, örnek veri eklenmedi.';
  end if;

  insert into public.hesaplar (ad, tur, banka_adi, acilis_bakiyesi)
    values ('Merkez Kasa', 'KASA', null, 15000) returning id into v_kasa;
  insert into public.hesaplar (ad, tur, banka_adi, acilis_bakiyesi)
    values ('Ziraat Vadesiz', 'BANKA', 'Ziraat Bankası', 85000) returning id into v_banka;

  insert into public.cariler (ad, tur, telefon, eposta)
    values ('Yıldız Market Ltd.', 'MUSTERI', '0532 000 00 01', 'muhasebe@yildizmarket.example') returning id into v_musteri1;
  insert into public.cariler (ad, tur, telefon, eposta)
    values ('Deniz İnşaat A.Ş.', 'MUSTERI', '0532 000 00 02', null) returning id into v_musteri2;
  insert into public.cariler (ad, tur, telefon, eposta)
    values ('Ak Toptan Gıda', 'TEDARIKCI', '0212 000 00 03', 'satis@aktoptan.example') returning id into v_tedarikci1;
  insert into public.cariler (ad, tur, telefon, eposta)
    values ('Mavi Kırtasiye', 'TEDARIKCI', null, null) returning id into v_tedarikci2;

  insert into public.hareketler (hesap_id, cari_id, kategori_id, tarih, yon, tutar, aciklama)
  select v.hesap_id, v.cari_id, k.id, v.tarih, k.tur, v.tutar, v.aciklama
  from (values
    (v_banka, v_musteri1,   'Müşteri Tahsilatı',  current_date - 40, 42000.00, 'Ekim satış faturası'),
    (v_banka, v_tedarikci1, 'Tedarikçi Ödemesi',  current_date - 35, 18500.00, 'Mal alımı'),
    (v_kasa,  null::bigint, 'Kira',               current_date - 32,  9000.00, 'Dükkan kirası'),
    (v_kasa,  v_musteri2,   'Nakit Tahsilat',     current_date - 20,  6500.00, null),
    (v_banka, null::bigint, 'Personel / Maaş',    current_date - 15, 24000.00, 'Kasım maaşları'),
    (v_banka, v_musteri1,   'Müşteri Tahsilatı',  current_date - 10, 31000.00, 'Kasım satış faturası'),
    (v_kasa,  v_tedarikci2, 'Tedarikçi Ödemesi',  current_date - 6,   1250.00, 'Kırtasiye'),
    (v_banka, null::bigint, 'Banka Masrafı',      current_date - 3,    175.50, 'Hesap işletim ücreti'),
    (v_kasa,  v_musteri2,   'Nakit Tahsilat',     current_date,       4800.00, 'Peşin satış'),
    (v_banka, null::bigint, 'Fatura (Elektrik, Su, İnternet)', current_date, 1350.00, 'Elektrik faturası')
  ) as v(hesap_id, cari_id, kategori_ad, tarih, tutar, aciklama)
  join public.kategoriler k on k.ad = v.kategori_ad;

  insert into public.planlar (tur, cari_id, vade_tarihi, tutar, aciklama) values
    ('TAHSILAT', v_musteri1,   current_date + 5,  27500, 'Aralık faturası'),
    ('TAHSILAT', v_musteri2,   current_date - 4,  12000, 'Gecikmiş hakediş'),
    ('ODEME',    v_tedarikci1, current_date + 2,  16000, 'Mal alımı 2. taksit'),
    ('ODEME',    v_tedarikci2, current_date + 20,  2300, null);

  return 'Örnek veri yüklendi.';
end;
$$;

-- Fonksiyonları sadece giriş yapmış kullanıcılar çalıştırabilir.
revoke execute on function public.plan_tamamla(bigint, bigint, date) from public, anon;
revoke execute on function public.ornek_veri_yukle() from public, anon;
grant execute on function public.plan_tamamla(bigint, bigint, date) to authenticated;
grant execute on function public.ornek_veri_yukle() to authenticated;
