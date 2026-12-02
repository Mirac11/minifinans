# Mini Finans Yönetim Sistemi

Küçük işletmeler için basit bir finans takip uygulaması. Kasa ve banka hesaplarındaki para giriş-çıkışları, müşteri/tedarikçi (cari) kayıtları ve ileri tarihli ödeme/tahsilat planları takip edilir.

- **Veritabanı:** Supabase (PostgreSQL)
- **Arayüz:** HTML, CSS, JavaScript (supabase-js kütüphanesi)
- **Proje yönetimi:** Jira (Scrum, haftalık sprintler)

## Özellikler

- E-posta ve şifre ile kayıt olma / giriş yapma (Supabase Auth)
- Kasa ve banka hesapları, güncel bakiyeler
- Cariler (müşteri, tedarikçi) ve bekleyen alacak/borç durumları
- Para giriş/çıkış hareketleri (kategori, cari, hesap ile)
- Ödeme ve tahsilat planı, vadesi geçenlerin işaretlenmesi, tek tuşla tamamlama
- Panel: toplam bakiye, bu ayın giriş/çıkışı, yaklaşan ödemeler
- Aylık rapor ve grafik

## Veritabanı

| Tablo | Açıklama |
|---|---|
| `kategoriler` | Hareket türleri (Müşteri Tahsilatı, Kira, Maaş...). Ortak tablo. |
| `hesaplar` | Kasa ve banka hesapları |
| `cariler` | Müşteriler ve tedarikçiler |
| `hareketler` | Hesaplara giren/çıkan para |
| `planlar` | İleri tarihli tahsilat ve ödemeler |

```mermaid
erDiagram
    KULLANICI ||--o{ HESAPLAR : sahip
    KULLANICI ||--o{ CARILER : sahip
    KULLANICI ||--o{ HAREKETLER : sahip
    KULLANICI ||--o{ PLANLAR : sahip
    HESAPLAR ||--o{ HAREKETLER : "hesap_id"
    CARILER |o--o{ HAREKETLER : "cari_id"
    KATEGORILER ||--o{ HAREKETLER : "kategori_id"
    CARILER ||--o{ PLANLAR : "cari_id"
    HAREKETLER |o--o| PLANLAR : "hareket_id"

    HESAPLAR {
        bigint id PK
        uuid kullanici_id FK
        text ad
        text tur "KASA / BANKA"
        text banka_adi
        numeric acilis_bakiyesi
    }
    CARILER {
        bigint id PK
        uuid kullanici_id FK
        text ad
        text tur "MUSTERI / TEDARIKCI"
        text telefon
        text eposta
    }
    KATEGORILER {
        bigint id PK
        text ad
        text tur "GIRIS / CIKIS"
    }
    HAREKETLER {
        bigint id PK
        uuid kullanici_id FK
        bigint hesap_id FK
        bigint cari_id FK
        bigint kategori_id FK
        date tarih
        text yon "GIRIS / CIKIS"
        numeric tutar "> 0"
        text aciklama
    }
    PLANLAR {
        bigint id PK
        uuid kullanici_id FK
        text tur "TAHSILAT / ODEME"
        bigint cari_id FK
        date vade_tarihi
        numeric tutar "> 0"
        text durum "BEKLIYOR / TAMAMLANDI"
        bigint hareket_id FK
    }
```

**Görünümler (VIEW):** `hesap_bakiyeleri`, `cari_bakiyeleri`, `aylik_ozet`
**Fonksiyonlar:** `plan_tamamla()` (planı kapatır ve hareketi ekler), `ornek_veri_yukle()`
**Tetikleyici:** Plandan oluşan hareket silinirse plan tekrar "BEKLIYOR" olur.
**Güvenlik:** Tüm tablolarda RLS açık; her kullanıcı sadece kendi kayıtlarını görür.

## Kurulum

### 1. Veritabanı
Supabase panelinde **SQL Editor**'ü açın ve `database` klasöründeki dosyaları sırayla çalıştırın:

1. `01_tablolar.sql`
2. `02_guvenlik.sql`
3. `03_gorunumler_fonksiyonlar.sql`
4. `04_kategori_verisi.sql`

### 2. Bağlantı bilgileri
Supabase panelinde **Project Settings → API Keys** bölümünden proje adresini ve *publishable* (anon) anahtarı alıp `web/config.js` dosyasına yazın.

### 3. Çalıştırma
```
node sunucu.js
```
Tarayıcıda `http://localhost:3000` adresini açın, kayıt olun ve giriş yapın. İlk girişte panelde **Örnek veri yükle** butonu ile deneme verisi eklenebilir.

## Klasör yapısı

```
database/   SQL dosyaları (tablolar, güvenlik, görünümler, başlangıç verisi)
web/        Arayüz (index.html, style.css, app.js, config.js)
docs/       ER diyagramı (er-diyagrami.svg)
jira/       Sprint planı ve haftalık raporlar
sunucu.js   Uygulamayı yerelde açan küçük sunucu
```
