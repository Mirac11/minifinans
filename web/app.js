// Mini Finans - uygulama kodu
// Supabase bağlantısı config.js dosyasındaki bilgilerle kurulur.
const sb = supabase.createClient(window.SUPABASE_URL, window.SUPABASE_KEY);

// Birden fazla sayfada kullanılan listeler
let kategoriler = [];
let hesaplar = [];
let cariler = [];

// ---------------- Yardımcı fonksiyonlar ----------------

function para(sayi) {
  return Number(sayi || 0).toLocaleString("tr-TR", { style: "currency", currency: "TRY" });
}

// "2026-12-02" -> "02.12.2026"
function tarihYaz(tarih) {
  if (!tarih) return "";
  const [yil, ay, gun] = tarih.slice(0, 10).split("-");
  return gun + "." + ay + "." + yil;
}

// Bugünün tarihi "YYYY-AA-GG" biçiminde (yerel saate göre)
function bugun() {
  return new Date().toLocaleDateString("sv-SE");
}

function gunEkle(tarih, gun) {
  const d = new Date(tarih + "T12:00:00");
  d.setDate(d.getDate() + gun);
  return d.toLocaleDateString("sv-SE");
}

// Kullanıcının yazdığı metni HTML içine güvenli koymak için
function temizle(metin) {
  if (metin === null || metin === undefined) return "";
  return String(metin)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

// Formdaki alanları nesneye çevirir, boş alanlar null olur
function formOku(form) {
  const veri = {};
  for (const [ad, deger] of new FormData(form)) {
    veri[ad] = deger.trim() === "" ? null : deger.trim();
  }
  return veri;
}

let bildirimZamanlayici;
function bildir(mesaj, hataMi = false) {
  const kutu = document.getElementById("bildirim");
  kutu.textContent = mesaj;
  kutu.className = hataMi ? "bildirim hata" : "bildirim";
  kutu.hidden = false;
  clearTimeout(bildirimZamanlayici);
  bildirimZamanlayici = setTimeout(() => (kutu.hidden = true), 3500);
}

// Supabase hatalarını Türkçe mesaja çevirir
function hataMesaji(hata) {
  const m = hata.message || "";
  if (m.includes("Invalid login credentials")) return "E-posta veya şifre hatalı.";
  if (m.includes("Email not confirmed")) return "E-posta adresin henüz doğrulanmamış. Gelen kutunu kontrol et.";
  if (m.includes("User already registered")) return "Bu e-posta ile zaten kayıt olunmuş.";
  if (m.includes("Password should be")) return "Şifre en az 6 karakter olmalı.";
  if (hata.code === "23503") return "Bu kayda bağlı başka kayıtlar var, önce onları silmelisin.";
  if (hata.code === "23514") return "Girilen değer kurala uymuyor (ör. tutar 0'dan büyük olmalı).";
  if (hata.code === "42501") return "Bu işlem için yetkin yok.";
  return m || "Bir hata oluştu.";
}

function satirYoksa(tbody, kolonSayisi, mesaj) {
  tbody.innerHTML = `<tr><td colspan="${kolonSayisi}" class="bos">${mesaj}</td></tr>`;
}

const turAdlari = {
  KASA: "Kasa", BANKA: "Banka",
  MUSTERI: "Müşteri", TEDARIKCI: "Tedarikçi",
  TAHSILAT: "Tahsilat", ODEME: "Ödeme",
  BEKLIYOR: "Bekliyor", TAMAMLANDI: "Tamamlandı",
};

// ---------------- Giriş / Kayıt ----------------

let girisModu = "giris";

document.querySelectorAll(".sekme").forEach((buton) => {
  buton.addEventListener("click", () => {
    girisModu = buton.dataset.mod;
    document.querySelectorAll(".sekme").forEach((b) => b.classList.toggle("aktif", b === buton));
    document.getElementById("giris-buton").textContent = girisModu === "giris" ? "Giriş Yap" : "Kayıt Ol";
    document.getElementById("giris-mesaj").textContent = "";
  });
});

document.getElementById("giris-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const { eposta, sifre } = formOku(e.target);
  const mesaj = document.getElementById("giris-mesaj");
  mesaj.textContent = "Bekleyin...";

  if (girisModu === "giris") {
    const { error } = await sb.auth.signInWithPassword({ email: eposta, password: sifre });
    mesaj.textContent = error ? hataMesaji(error) : "";
  } else {
    const { data, error } = await sb.auth.signUp({ email: eposta, password: sifre });
    if (error) {
      mesaj.textContent = hataMesaji(error);
    } else if (!data.session) {
      mesaj.textContent = "Kayıt oluşturuldu. E-postana gelen doğrulama linkine tıkla, sonra giriş yap.";
    }
  }
});

document.getElementById("cikis-buton").addEventListener("click", () => sb.auth.signOut());

// Oturum açılınca / kapanınca ekranı değiştir
let aktifKullaniciId = null;

sb.auth.onAuthStateChange((olay, oturum) => {
  setTimeout(() => ekranGuncelle(oturum), 0);
});

async function ekranGuncelle(oturum) {
  const yeniId = oturum ? oturum.user.id : null;
  if (yeniId === aktifKullaniciId) return; // aynı kullanıcı (ör. oturum yenilendi), ekranı bozma
  aktifKullaniciId = yeniId;

  document.getElementById("giris-ekrani").hidden = !!oturum;
  document.getElementById("uygulama").hidden = !oturum;
  if (oturum) {
    document.getElementById("kullanici-eposta").textContent = oturum.user.email;
    await ortakVerileriYukle();
    sayfaAc("panel");
  }
}

// ---------------- Menü ----------------

const sayfaYukleyiciler = {
  panel: panelYukle,
  hesaplar: hesaplarYukle,
  cariler: carilerYukle,
  hareketler: hareketlerYukle,
  planlar: planlarYukle,
  raporlar: raporYukle,
};

function sayfaAc(ad) {
  document.querySelectorAll(".sayfa").forEach((s) => (s.hidden = s.id !== "sayfa-" + ad));
  document.querySelectorAll(".menu-oge").forEach((b) => b.classList.toggle("aktif", b.dataset.sayfa === ad));
  sayfaYukleyiciler[ad]();
}

document.querySelectorAll(".menu-oge").forEach((buton) => {
  buton.addEventListener("click", () => sayfaAc(buton.dataset.sayfa));
});

// ---------------- Ortak veriler (açılır listeler için) ----------------

async function ortakVerileriYukle() {
  const [k, h, c] = await Promise.all([
    sb.from("kategoriler").select("id, ad, tur").order("ad"),
    sb.from("hesaplar").select("id, ad").order("ad"),
    sb.from("cariler").select("id, ad, tur").order("ad"),
  ]);
  kategoriler = k.data || [];
  hesaplar = h.data || [];
  cariler = c.data || [];
  listeleriDoldur();
}

function secenekDoldur(select, liste, bosYazi) {
  const eskiDeger = select.value;
  let html = bosYazi !== undefined ? `<option value="">${bosYazi}</option>` : "";
  for (const oge of liste) {
    html += `<option value="${oge.id}">${temizle(oge.ad)}</option>`;
  }
  select.innerHTML = html;
  if (eskiDeger) select.value = eskiDeger;
}

function listeleriDoldur() {
  const hareketForm = document.getElementById("hareket-form");
  secenekDoldur(hareketForm.hesap_id, hesaplar);
  secenekDoldur(hareketForm.cari_id, cariler, "— Yok —");
  kategoriSecenekleri();
  secenekDoldur(document.getElementById("hareket-filtre"), hesaplar, "Tüm hesaplar");
  secenekDoldur(document.getElementById("plan-form").cari_id, cariler);
  secenekDoldur(document.getElementById("tamamla-form").hesap_id, hesaplar);
}

// Hareketin yönüne göre (giriş/çıkış) sadece uygun kategorileri göster
function kategoriSecenekleri() {
  const form = document.getElementById("hareket-form");
  secenekDoldur(form.kategori_id, kategoriler.filter((k) => k.tur === form.yon.value));
}
document.getElementById("hareket-form").yon.addEventListener("change", kategoriSecenekleri);

// ---------------- Panel ----------------

async function panelYukle() {
  const ayBasi = bugun().slice(0, 8) + "01";
  const [hb, ozet, pl] = await Promise.all([
    sb.from("hesap_bakiyeleri").select("*").order("id"),
    sb.from("aylik_ozet").select("*").eq("ay", ayBasi),
    sb.from("planlar").select("id, tur, vade_tarihi, tutar, cariler(ad)").eq("durum", "BEKLIYOR").order("vade_tarihi"),
  ]);
  if (hb.error) return bildir(hataMesaji(hb.error), true);

  const hesapListesi = hb.data;
  const buAy = (ozet.data && ozet.data[0]) || { toplam_giris: 0, toplam_cikis: 0 };
  const bekleyenler = pl.data || [];

  document.getElementById("ornek-veri-kutu").hidden = hesapListesi.length > 0;

  const toplamBakiye = hesapListesi.reduce((t, h) => t + Number(h.bakiye), 0);
  const alacak = bekleyenler.filter((p) => p.tur === "TAHSILAT").reduce((t, p) => t + Number(p.tutar), 0);
  const borc = bekleyenler.filter((p) => p.tur === "ODEME").reduce((t, p) => t + Number(p.tutar), 0);

  document.getElementById("k-bakiye").textContent = para(toplamBakiye);
  document.getElementById("k-giris").textContent = para(buAy.toplam_giris);
  document.getElementById("k-cikis").textContent = para(buAy.toplam_cikis);
  document.getElementById("k-alacak").textContent = para(alacak);
  document.getElementById("k-borc").textContent = para(borc);

  // Vadesi geçmiş veya 7 gün içinde olan planlar
  const sinir = gunEkle(bugun(), 7);
  const yakinlar = bekleyenler.filter((p) => p.vade_tarihi <= sinir);
  const planTablo = document.getElementById("panel-planlar");
  if (yakinlar.length === 0) {
    satirYoksa(planTablo, 4, "Yaklaşan plan yok.");
  } else {
    planTablo.innerHTML = yakinlar.map((p) => {
      const gecikti = p.vade_tarihi < bugun();
      return `<tr class="${gecikti ? "gecikti" : ""}">
        <td>${tarihYaz(p.vade_tarihi)}${gecikti ? ' <span class="etiket kirmizi">Gecikti</span>' : ""}</td>
        <td>${temizle(p.cariler?.ad)}</td>
        <td>${turAdlari[p.tur]}</td>
        <td class="sag ${p.tur === "TAHSILAT" ? "pozitif" : "negatif"}">${para(p.tutar)}</td>
      </tr>`;
    }).join("");
  }

  const hesapTablo = document.getElementById("panel-hesaplar");
  if (hesapListesi.length === 0) {
    satirYoksa(hesapTablo, 3, "Hesap yok.");
  } else {
    hesapTablo.innerHTML = hesapListesi.map((h) => `<tr>
        <td>${temizle(h.ad)}</td><td>${turAdlari[h.tur]}</td>
        <td class="sag"><b>${para(h.bakiye)}</b></td></tr>`).join("");
  }
}

document.getElementById("ornek-veri-buton").addEventListener("click", async () => {
  const { data, error } = await sb.rpc("ornek_veri_yukle");
  if (error) return bildir(hataMesaji(error), true);
  bildir(data);
  await ortakVerileriYukle();
  panelYukle();
});

// ---------------- Hesaplar ----------------

async function hesaplarYukle() {
  const { data, error } = await sb.from("hesap_bakiyeleri").select("*").order("id");
  if (error) return bildir(hataMesaji(error), true);
  const tablo = document.getElementById("hesap-liste");
  if (data.length === 0) return satirYoksa(tablo, 8, "Henüz hesap eklenmedi.");

  tablo.innerHTML = data.map((h) => `<tr>
      <td>${temizle(h.ad)}</td>
      <td>${turAdlari[h.tur]}</td>
      <td>${temizle(h.banka_adi)}</td>
      <td class="sag">${para(h.acilis_bakiyesi)}</td>
      <td class="sag pozitif">${para(h.toplam_giris)}</td>
      <td class="sag negatif">${para(h.toplam_cikis)}</td>
      <td class="sag"><b>${para(h.bakiye)}</b></td>
      <td class="islemler">
        <button class="btn btn-kucuk" data-islem="duzenle" data-id="${h.id}">Düzenle</button>
        <button class="btn btn-kucuk btn-sil" data-islem="sil" data-id="${h.id}">Sil</button>
      </td></tr>`).join("");
}

const hesapForm = document.getElementById("hesap-form");

hesapForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const veri = formOku(hesapForm);
  veri.acilis_bakiyesi = Number(veri.acilis_bakiyesi || 0);
  if (veri.tur === "KASA") veri.banka_adi = null;

  const duzenlenenId = hesapForm.dataset.id;
  const { error } = duzenlenenId
    ? await sb.from("hesaplar").update(veri).eq("id", duzenlenenId)
    : await sb.from("hesaplar").insert(veri);
  if (error) return bildir(hataMesaji(error), true);

  bildir(duzenlenenId ? "Hesap güncellendi." : "Hesap eklendi.");
  formuSifirla(hesapForm);
  await ortakVerileriYukle();
  hesaplarYukle();
});

document.getElementById("hesap-liste").addEventListener("click", async (e) => {
  const buton = e.target.closest("button");
  if (!buton) return;
  const id = buton.dataset.id;

  if (buton.dataset.islem === "duzenle") {
    const { data } = await sb.from("hesaplar").select("*").eq("id", id).single();
    hesapForm.ad.value = data.ad;
    hesapForm.tur.value = data.tur;
    hesapForm.banka_adi.value = data.banka_adi || "";
    hesapForm.acilis_bakiyesi.value = data.acilis_bakiyesi;
    duzenlemeModu(hesapForm, id);
  }

  if (buton.dataset.islem === "sil" && confirm("Bu hesap silinsin mi?")) {
    const { error } = await sb.from("hesaplar").delete().eq("id", id);
    if (error) return bildir(hataMesaji(error), true);
    bildir("Hesap silindi.");
    await ortakVerileriYukle();
    hesaplarYukle();
  }
});

// ---------------- Cariler ----------------

async function carilerYukle() {
  const { data, error } = await sb.from("cari_bakiyeleri").select("*").order("ad");
  if (error) return bildir(hataMesaji(error), true);
  const tablo = document.getElementById("cari-liste");
  if (data.length === 0) return satirYoksa(tablo, 8, "Henüz cari eklenmedi.");

  tablo.innerHTML = data.map((c) => `<tr>
      <td>${temizle(c.ad)}${c.geciken_kalem > 0 ? ` <span class="etiket kirmizi">${c.geciken_kalem} gecikmiş</span>` : ""}</td>
      <td>${turAdlari[c.tur]}</td>
      <td>${temizle(c.telefon)}</td>
      <td>${temizle(c.eposta)}</td>
      <td class="sag">${para(c.bekleyen_alacak)}</td>
      <td class="sag">${para(c.bekleyen_borc)}</td>
      <td class="sag ${c.net >= 0 ? "pozitif" : "negatif"}"><b>${para(c.net)}</b></td>
      <td class="islemler">
        <button class="btn btn-kucuk" data-islem="duzenle" data-id="${c.id}">Düzenle</button>
        <button class="btn btn-kucuk btn-sil" data-islem="sil" data-id="${c.id}">Sil</button>
      </td></tr>`).join("");
}

const cariForm = document.getElementById("cari-form");

cariForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const veri = formOku(cariForm);
  const duzenlenenId = cariForm.dataset.id;
  const { error } = duzenlenenId
    ? await sb.from("cariler").update(veri).eq("id", duzenlenenId)
    : await sb.from("cariler").insert(veri);
  if (error) return bildir(hataMesaji(error), true);

  bildir(duzenlenenId ? "Cari güncellendi." : "Cari eklendi.");
  formuSifirla(cariForm);
  await ortakVerileriYukle();
  carilerYukle();
});

document.getElementById("cari-liste").addEventListener("click", async (e) => {
  const buton = e.target.closest("button");
  if (!buton) return;
  const id = buton.dataset.id;

  if (buton.dataset.islem === "duzenle") {
    const { data } = await sb.from("cariler").select("*").eq("id", id).single();
    cariForm.ad.value = data.ad;
    cariForm.tur.value = data.tur;
    cariForm.telefon.value = data.telefon || "";
    cariForm.eposta.value = data.eposta || "";
    duzenlemeModu(cariForm, id);
  }

  if (buton.dataset.islem === "sil" && confirm("Bu cari silinsin mi?")) {
    const { error } = await sb.from("cariler").delete().eq("id", id);
    if (error) return bildir(hataMesaji(error), true);
    bildir("Cari silindi.");
    await ortakVerileriYukle();
    carilerYukle();
  }
});

// Düzenle'ye basınca formu "güncelle" moduna al
function duzenlemeModu(form, id) {
  form.dataset.id = id;
  form.querySelector("[type=submit]").textContent = "Güncelle";
  form.querySelector(".iptal").hidden = false;
  form.scrollIntoView({ behavior: "smooth" });
}

function formuSifirla(form) {
  form.reset();
  delete form.dataset.id;
  form.querySelector("[type=submit]").textContent = "Ekle";
  const iptal = form.querySelector(".iptal");
  if (iptal) iptal.hidden = true;
}

document.querySelectorAll(".iptal").forEach((b) => {
  b.addEventListener("click", () => formuSifirla(b.closest("form")));
});

// ---------------- Hareketler ----------------

async function hareketlerYukle() {
  const form = document.getElementById("hareket-form");
  if (!form.tarih.value) form.tarih.value = bugun();

  let sorgu = sb
    .from("hareketler")
    .select("id, tarih, yon, tutar, aciklama, hesaplar(ad), cariler(ad), kategoriler(ad)")
    .order("tarih", { ascending: false })
    .order("id", { ascending: false })
    .limit(200);

  const filtre = document.getElementById("hareket-filtre").value;
  if (filtre) sorgu = sorgu.eq("hesap_id", filtre);

  const { data, error } = await sorgu;
  if (error) return bildir(hataMesaji(error), true);
  const tablo = document.getElementById("hareket-liste");
  if (data.length === 0) return satirYoksa(tablo, 7, "Hareket yok.");

  tablo.innerHTML = data.map((x) => `<tr>
      <td>${tarihYaz(x.tarih)}</td>
      <td>${temizle(x.hesaplar?.ad)}</td>
      <td>${temizle(x.kategoriler?.ad)}</td>
      <td>${temizle(x.cariler?.ad)}</td>
      <td>${temizle(x.aciklama)}</td>
      <td class="sag ${x.yon === "GIRIS" ? "pozitif" : "negatif"}">${x.yon === "GIRIS" ? "+" : "−"}${para(x.tutar)}</td>
      <td class="islemler"><button class="btn btn-kucuk btn-sil" data-id="${x.id}">Sil</button></td>
    </tr>`).join("");
}

document.getElementById("hareket-filtre").addEventListener("change", hareketlerYukle);

document.getElementById("hareket-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (hesaplar.length === 0) return bildir("Önce Hesaplar sayfasından bir hesap ekle.", true);
  const veri = formOku(e.target);
  veri.tutar = Number(veri.tutar);

  const { error } = await sb.from("hareketler").insert(veri);
  if (error) return bildir(hataMesaji(error), true);

  bildir("Hareket eklendi.");
  e.target.tutar.value = "";
  e.target.aciklama.value = "";
  hareketlerYukle();
});

document.getElementById("hareket-liste").addEventListener("click", async (e) => {
  const buton = e.target.closest("button");
  if (!buton || !confirm("Bu hareket silinsin mi?")) return;
  const { error } = await sb.from("hareketler").delete().eq("id", buton.dataset.id);
  if (error) return bildir(hataMesaji(error), true);
  bildir("Hareket silindi.");
  hareketlerYukle();
});

// ---------------- Planlar ----------------

async function planlarYukle() {
  const form = document.getElementById("plan-form");
  if (!form.vade_tarihi.value) form.vade_tarihi.value = bugun();

  let sorgu = sb
    .from("planlar")
    .select("id, tur, vade_tarihi, tutar, aciklama, durum, cariler(ad)")
    .order("vade_tarihi");

  const durum = document.getElementById("plan-filtre").value;
  if (durum) sorgu = sorgu.eq("durum", durum);

  const { data, error } = await sorgu;
  if (error) return bildir(hataMesaji(error), true);
  const tablo = document.getElementById("plan-liste");
  if (data.length === 0) return satirYoksa(tablo, 7, "Plan yok.");

  tablo.innerHTML = data.map((p) => {
    const gecikti = p.durum === "BEKLIYOR" && p.vade_tarihi < bugun();
    let durumEtiketi = `<span class="etiket ${p.durum === "TAMAMLANDI" ? "yesil" : "gri"}">${turAdlari[p.durum]}</span>`;
    if (gecikti) durumEtiketi = '<span class="etiket kirmizi">Gecikti</span>';
    return `<tr>
      <td>${tarihYaz(p.vade_tarihi)}</td>
      <td>${temizle(p.cariler?.ad)}</td>
      <td>${turAdlari[p.tur]}</td>
      <td>${temizle(p.aciklama)}</td>
      <td>${durumEtiketi}</td>
      <td class="sag ${p.tur === "TAHSILAT" ? "pozitif" : "negatif"}">${para(p.tutar)}</td>
      <td class="islemler">
        ${p.durum === "BEKLIYOR" ? `<button class="btn btn-kucuk btn-ana" data-islem="tamamla" data-id="${p.id}">Tamamla</button>` : ""}
        <button class="btn btn-kucuk btn-sil" data-islem="sil" data-id="${p.id}">Sil</button>
      </td></tr>`;
  }).join("");
}

document.getElementById("plan-filtre").addEventListener("change", planlarYukle);

document.getElementById("plan-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (cariler.length === 0) return bildir("Önce Cariler sayfasından bir cari ekle.", true);
  const veri = formOku(e.target);
  veri.tutar = Number(veri.tutar);

  const { error } = await sb.from("planlar").insert(veri);
  if (error) return bildir(hataMesaji(error), true);

  bildir("Plan eklendi.");
  e.target.tutar.value = "";
  e.target.aciklama.value = "";
  planlarYukle();
});

const tamamlaDialog = document.getElementById("tamamla-dialog");
const tamamlaForm = document.getElementById("tamamla-form");

document.getElementById("plan-liste").addEventListener("click", async (e) => {
  const buton = e.target.closest("button");
  if (!buton) return;
  const id = buton.dataset.id;

  if (buton.dataset.islem === "tamamla") {
    if (hesaplar.length === 0) return bildir("Önce bir hesap eklemelisin.", true);
    const satir = buton.closest("tr").children;
    document.getElementById("tamamla-bilgi").textContent =
      satir[1].textContent + " - " + satir[2].textContent + " - " + satir[5].textContent;
    tamamlaForm.dataset.id = id;
    tamamlaForm.tarih.value = bugun();
    tamamlaDialog.showModal();
  }

  if (buton.dataset.islem === "sil" && confirm("Bu plan silinsin mi?")) {
    const { error } = await sb.from("planlar").delete().eq("id", id);
    if (error) return bildir(hataMesaji(error), true);
    bildir("Plan silindi.");
    planlarYukle();
  }
});

tamamlaForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const veri = formOku(tamamlaForm);
  // plan_tamamla veritabanı fonksiyonu: hareketi ekler ve planı TAMAMLANDI yapar
  const { error } = await sb.rpc("plan_tamamla", {
    p_plan_id: Number(tamamlaForm.dataset.id),
    p_hesap_id: Number(veri.hesap_id),
    p_tarih: veri.tarih,
  });
  if (error) return bildir(hataMesaji(error), true);
  tamamlaDialog.close();
  bildir("Plan tamamlandı, hesaba hareket eklendi.");
  planlarYukle();
});

document.getElementById("tamamla-iptal").addEventListener("click", () => tamamlaDialog.close());

// ---------------- Aylık rapor ----------------

const ayAdlari = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];

function ayYaz(tarih) {
  const [yil, ay] = tarih.split("-");
  return ayAdlari[Number(ay) - 1] + " " + yil;
}

async function raporYukle() {
  const { data, error } = await sb.from("aylik_ozet").select("*").order("ay", { ascending: false }).limit(12);
  if (error) return bildir(hataMesaji(error), true);
  const tablo = document.getElementById("rapor-liste");
  const grafik = document.getElementById("rapor-grafik");

  if (data.length === 0) {
    grafik.innerHTML = "";
    return satirYoksa(tablo, 5, "Rapor için hareket yok.");
  }

  tablo.innerHTML = data.map((r) => `<tr>
      <td>${ayYaz(r.ay)}</td>
      <td class="sag">${r.hareket_sayisi}</td>
      <td class="sag pozitif">${para(r.toplam_giris)}</td>
      <td class="sag negatif">${para(r.toplam_cikis)}</td>
      <td class="sag ${r.net >= 0 ? "pozitif" : "negatif"}"><b>${para(r.net)}</b></td>
    </tr>`).join("");

  // Basit sütun grafiği: en büyük değer %100 yükseklik
  const enBuyuk = Math.max(...data.map((r) => Math.max(Number(r.toplam_giris), Number(r.toplam_cikis))), 1);
  grafik.innerHTML = [...data].reverse().map((r) => `
    <div class="grafik-ay">
      <div class="cubuklar">
        <div class="cubuk giris" style="height:${(Number(r.toplam_giris) / enBuyuk) * 100}%" title="Giriş: ${para(r.toplam_giris)}"></div>
        <div class="cubuk cikis" style="height:${(Number(r.toplam_cikis) / enBuyuk) * 100}%" title="Çıkış: ${para(r.toplam_cikis)}"></div>
      </div>
      <span>${ayYaz(r.ay).slice(0, 3)} ${r.ay.slice(2, 4)}</span>
    </div>`).join("") +
    '<div class="grafik-aciklama"><span class="nokta giris"></span>Giriş <span class="nokta cikis"></span>Çıkış</div>';
}
