# Mini Finans Yönetim Sistemi

Küçük işletmeler için basit bir finans takip uygulaması: kasa ve banka hesapları, para giriş/çıkış hareketleri, müşteri/tedarikçi (cari) kayıtları ve ileri tarihli ödeme/tahsilat planları.

- **Canlı uygulama:** _(yayınlanınca eklenecek)_
- **Veritabanı:** Supabase (PostgreSQL)
- **Arayüz:** HTML, CSS, JavaScript (supabase-js)
- **Proje yönetimi:** Jira (Scrum, 4 haftalık sprint)

## Özellikler

- Listeleme: hesaplar, cariler, hareketler, ödeme/tahsilat planı
- Ekleme formları
- Güncelleme (hesap, cari, planı "tamamlandı" yapma) ve silme
- View'dan beslenen ekranlar: hesap bakiyeleri, cari bakiyeleri, aylık rapor
- Kullanıcı girişi (Supabase Auth): verileri herkes görebilir, değişiklik için giriş gerekir

## Veritabanı

![ER diyagramı](docs/er-diyagrami.svg)

| Tablo | Açıklama |
|---|---|
| `kategoriler` | Hareket türleri (Müşteri Tahsilatı, Kira, Maaş...) |
| `hesaplar` | Kasa ve banka hesapları |
| `cariler` | Müşteriler ve tedarikçiler |
| `hareketler` | Hesaplara giren/çıkan para |
| `planlar` | İleri tarihli tahsilat ve ödemeler |

- **View'lar:** `hesap_bakiyeleri`, `cari_bakiyeleri`, `aylik_ozet`
- **CHECK kuralları:** `tutar > 0`, `tur`, `yon`, `durum` değerleri
- **RLS:** Tüm tablolarda açık. Herkes okuyabilir; ekleme, güncelleme, silme sadece giriş yapan kullanıcılar.
- **Örnek veri:** 66 satır (14 kategori, 4 hesap, 8 cari, 30 hareket, 10 plan)

### SQL dosyaları (`database/`)

| Dosya | İçerik |
|---|---|
| `01_tablolar.sql` | Tablolar, PK, FK, CHECK |
| `02_guvenlik.sql` | RLS ve politikalar |
| `03_viewlar.sql` | View'lar |
| `04_ornek_veri.sql` | Örnek veri |
| `05_sorgular.sql` | 8 sorgu: JOIN, GROUP BY + HAVING, CASE, alt sorgu, CTE, ORDER BY + LIMIT |
| `06_kontroller.sql` | RLS ve CHECK kurallarının denemeleri |

Sorgular ve kontroller Supabase'de **SQL Sorguları** ve **RLS ve CHECK Kontrolleri** notebook'larında da kayıtlı.

## Kurulum

1. Supabase SQL Editor'da `database` klasöründeki `01`–`04` dosyalarını sırayla çalıştırın.
2. `app.js` dosyasının başındaki `SUPABASE_URL` ve `SUPABASE_KEY` (publishable key) değerlerini kendi projenizinkiyle değiştirin.
3. `index.html` dosyasını bir web sunucusunda açın (ör. `python -m http.server`) ya da bir statik barındırma servisine yükleyin.

## Dosyalar

```
index.html   Ekranlar
style.css    Görünüm
app.js       Supabase bağlantısı ve ekranların kodu
database/    SQL dosyaları
docs/        ER diyagramı
```
