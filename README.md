# Mini Finans Yönetim Sistemi

Küçük işletmeler için basit bir finans takip uygulaması. Kasa ve banka hesapları, para giriş/çıkışları, müşteri ve tedarikçiler (cariler) ile ödeme/tahsilat planı tutulur.

- Canlı: https://minifinans-murex.vercel.app
- Veritabanı: Supabase (PostgreSQL)
- Arayüz: HTML, CSS, JavaScript

## Dosyalar

- `index.html`, `style.css`, `app.js`: uygulama
- `database/`: SQL dosyaları

## Veritabanı

- Tablolar: kategoriler, hesaplar, cariler, hareketler, planlar
- View'lar: hesap_bakiyeleri, cari_bakiyeleri, aylik_ozet
- RLS: verileri sadece giriş yapan kullanıcılar görebilir ve değiştirebilir

## Çalıştırma

1. `database` klasöründeki 01–04 dosyalarını Supabase SQL Editor'da sırayla çalıştırın.
2. `index.html` dosyasını tarayıcıda açın, "Kayıt Ol" ile hesap açıp giriş yapın.
