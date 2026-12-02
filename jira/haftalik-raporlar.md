# Haftalık Raporlar

Proje süresi: 4 hafta (9 Kasım – 6 Aralık 2026)

---

## 1. Hafta — Sprint 1 (9–15 Kasım 2026)

**Sprint hedefi:** Proje konusunu belirlemek, Jira ve Supabase'i tanımak.
**Yapılanlar:** Bu hafta proje üzerinde çalışma yapılmadı.
**Yapılamayanlar:** Proje konusu, Jira projesi, Supabase hesabı (MF-5, MF-6, MF-7).
**Sonraki hafta:** Yapılamayan işler Sprint 2'ye aktarıldı.

---

## 2. Hafta — Sprint 2 (16–22 Kasım 2026)

**Sprint hedefi:** Gereksinimleri çıkarmak ve veritabanı taslağını hazırlamak.
**Yapılanlar:** Bu hafta proje üzerinde çalışma yapılmadı.
**Yapılamayanlar:** Sprint 1'den gelen işler, gereksinimler ve tablo tasarımı (MF-5 – MF-9).
**Sonraki hafta:** Yapılamayan işler Sprint 3'e aktarıldı.

---

## 3. Hafta — Sprint 3 (23–29 Kasım 2026)

**Sprint hedefi:** Veritabanı tasarımını bitirmek ve tabloları oluşturmak.
**Yapılanlar:** Bu hafta proje üzerinde çalışma yapılmadı.
**Yapılamayanlar:** Önceki sprintlerden gelen işler, tabloların oluşturulması, güvenlik kuralları ve görünümler (MF-5 – MF-12).
**Sonraki hafta:** Geride kalınan işlerin hepsi son sprint olan Sprint 4'e aktarıldı.

---

## 4. Hafta — Sprint 4 (30 Kasım – 6 Aralık 2026) — Son sprint

**Sprint hedefi:** Geride kalınan işleri yetiştirmek: veritabanı, arayüz, test, rapor ve sunum.

**Yapılanlar:**
- Proje konusu belirlendi: küçük işletmeler için mini finans yönetim sistemi (kasa, banka, cari, ödeme/tahsilat planı).
- Jira'da Scrum projesi, epic'ler, görevler ve sprintler oluşturuldu.
- Supabase projesi açıldı.
- Veritabanı tasarlandı ve oluşturuldu: `kategoriler`, `hesaplar`, `cariler`, `hareketler`, `planlar` (birincil anahtar, yabancı anahtar, CHECK kısıtları ve indeksler).
- RLS kuralları yazıldı: her kullanıcı sadece kendi verisini görebiliyor.
- Görünümler yazıldı: `hesap_bakiyeleri`, `cari_bakiyeleri`, `aylik_ozet`.
- `plan_tamamla` fonksiyonu ve hareket silinince planı tekrar açan tetikleyici yazıldı.
- Web arayüzü yapıldı: giriş/kayıt, panel, hesaplar, cariler, hareketler, planlar, aylık rapor.
- Test edildi: veritabanında 19 test (hepsi geçti), arayüzde tüm sayfalar örnek veriyle denendi.
- Testte bulunan 4 hata düzeltildi (dar ekranda taşma, örnek veride bu ayın boş olması, oturum yenilenince sayfanın sıfırlanması, İngilizce yetki hatası).
- ER diyagramı çizildi (`docs/er-diyagrami.svg`).

**Kalanlar (bu hafta içinde):** Gerçek hesapla giriş denemesi, proje raporu, sunum slaytları, teslim ve sunum.

**Backlog'a bırakılanlar:** Hareket düzenleme, tarih aralığı filtresi, CSV indirme (MF-25, MF-26, MF-27). Süre yetmediği için bu projeye alınmadı.

**Karşılaşılan sorunlar:** İlk 3 haftada çalışma yapılmadığı için tüm işler son haftaya kaldı. Kapsam küçük tutularak yetiştirildi.
