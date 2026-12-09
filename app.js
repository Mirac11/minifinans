// Mini Finans - uygulama kodu

// Supabase bağlantısı. Publishable key tarayıcıda durabilir, verileri RLS kuralları korur.
const SUPABASE_URL = "https://gpvmtldcxgwkpssrjqce.supabase.co";
const SUPABASE_KEY = "sb_publishable_loC4uLVFpazm89Ns4qKGUg_Crodo9Jd";
const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

let kullanici = null; // giriş yapan kullanıcı, yoksa null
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

// Bugünün tarihi "YYYY-AA-GG" biçiminde
function bugun() {
  return new Date().toLocaleDateString("sv-SE");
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
  if (m.includes("Email not confirmed")) return "E-posta adresin henüz doğrulanmamış.";
  if (m.includes("User already registered")) return "Bu e-posta ile zaten kayıt olunmuş.";
  if (m.includes("Password should be")) return "Şifre en az 6 karakter olmalı.";
  if (hata.code === "23503") return "Bu kayda bağlı başka kayıtlar var, önce onları silmelisin.";
  if (hata.code === "23514") return "Girilen değer kurala uymuyor (ör. tutar 0'dan büyük olmalı).";
  if (hata.code === "42501") return "Bu işlem için giriş yapmalısın.";
  return m || "Bir hata oluştu.";
}

// Ekleme, güncelleme ve silmeden önce çağrılır
function girisGerekli() {
  if (kullanici) return false;
  bildir("Bu işlem için giriş yapmalısın.", true);
  return true;
}

function satirYoksa(tbody, kolonSayisi, mesaj) {
  tbody.innerHTML = `<tr><td colspan="${kolonSayisi}" class="bos">${mesaj}</td></tr>`;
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

const turAdlari = {
  KASA: "Kasa", BANKA: "Banka",
  MUSTERI: "Müşteri", TEDARIKCI: "Tedarikçi",
  TAHSILAT: "Tahsilat", ODEME: "Ödeme",
  BEKLIYOR: "Bekliyor", TAMAMLANDI: "Tamamlandı",
};

// ---------------- Giriş / Kayıt / Çıkış ----------------

const girisDialog = document.getElementById("giris-dialog");
const girisForm = document.getElementById("giris-form");
const girisMesaj = document.getElementById("giris-mesaj");

document.getElementById("giris-ac").addEventListener("click", () => {
  girisMesaj.textContent = "";
  girisDialog.showModal();
});
document.getElementById("giris-kapat").addEventListener("click", () => girisDialog.close());
document.getElementById("cikis").addEventListener("click", () => db.auth.signOut());

girisForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const islem = e.submitter.value; // "giris" ya da "kayit"
  const { eposta, sifre } = formOku(girisForm);
  girisMesaj.textContent = "Bekleyin...";

  if (islem === "giris") {
    const { error } = await db.auth.signInWithPassword({ email: eposta, password: sifre });
    if (error) return (girisMesaj.textContent = hataMesaji(error));
  } else {
    const { data, error } = await db.auth.signUp({ email: eposta, password: sifre });
    if (error) return (girisMesaj.textContent = hataMesaji(error));
    if (!data.session) return (girisMesaj.textContent = "Kayıt oluşturuldu. E-postana gelen linke tıkla, sonra giriş yap.");
  }
  girisForm.reset();
  girisDialog.close();
  bildir("Giriş yapıldı.");
});

// Oturum açılınca / kapanınca menüdeki kullanıcı alanını güncelle
db.auth.onAuthStateChange((olay, oturum) => {
  kullanici = oturum ? oturum.user : null;
  document.getElementById("kullanici-eposta").textContent = kullanici ? kullanici.email : "Giriş yapılmadı";
  document.getElementById("giris-ac").hidden = !!kullanici;
  document.getElementById("cikis").hidden = !kullanici;
});

// ---------------- Menü ----------------

const sayfaYukleyiciler = {
  hesaplar: hesaplarYukle,
  cariler: carilerYukle,
  hareketler: hareketlerYukle,
  planlar: planlarYukle,
  rapor: raporYukle,
};

function sayfaAc(ad) {
  document.querySelectorAll(".sayfa").forEach((s) => (s.hidden = s.id !== "sayfa-" + ad));
  document.querySelectorAll(".menu-oge").forEach((b) => b.classList.toggle("aktif", b.dataset.sayfa === ad));
  sayfaYukleyiciler[ad]();
}

document.querySelectorAll(".menu-oge").forEach((buton) => {
  buton.addEventListener("click", () => sayfaAc(buton.dataset.sayfa));
});

// ---------------- Açılır listeler için ortak veriler ----------------

async function ortakVerileriYukle() {
  const [k, h, c] = await Promise.all([
    db.from("kategoriler").select("id, ad, tur").order("ad"),
    db.from("hesaplar").select("id, ad").order("ad"),
    db.from("cariler").select("id, ad").order("ad"),
  ]);
  kategoriler = k.data || [];
  hesaplar = h.data || [];
  cariler = c.data || [];

  const hareketForm = document.getElementById("hareket-form");
  secenekDoldur(hareketForm.hesap_id, hesaplar);
  secenekDoldur(hareketForm.cari_id, cariler, "— Yok —");
  kategoriSecenekleri();
  secenekDoldur(document.getElementById("hareket-filtre"), hesaplar, "Tüm hesaplar");
  secenekDoldur(document.getElementById("plan-form").cari_id, cariler);
}

// Hareketin yönüne göre (giriş/çıkış) sadece uygun kategorileri göster
function kategoriSecenekleri() {
  const form = document.getElementById("hareket-form");
  secenekDoldur(form.kategori_id, kategoriler.filter((k) => k.tur === form.yon.value));
}
document.getElementById("hareket-form").yon.addEventListener("change", kategoriSecenekleri);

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
  form.querySelector(".iptal").hidden = true;
}

document.querySelectorAll(".iptal").forEach((b) => {
  b.addEventListener("click", () => formuSifirla(b.closest("form")));
});

// ---------------- Hesaplar ----------------

async function hesaplarYukle() {
  // hesap_bakiyeleri bir View: bakiyeyi veritabanı hesaplar
  const { data, error } = await db.from("hesap_bakiyeleri").select("*").order("id");
  if (error) return bildir(hataMesaji(error), true);
  const tablo = document.getElementById("hesap-liste");
  if (data.length === 0) return satirYoksa(tablo, 8, "Henüz hesap yok.");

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
  if (girisGerekli()) return;
  const veri = formOku(hesapForm);
  veri.acilis_bakiyesi = Number(veri.acilis_bakiyesi || 0);
  if (veri.tur === "KASA") veri.banka_adi = null;

  const id = hesapForm.dataset.id;
  const { error } = id
    ? await db.from("hesaplar").update(veri).eq("id", id)
    : await db.from("hesaplar").insert(veri);
  if (error) return bildir(hataMesaji(error), true);

  bildir(id ? "Hesap güncellendi." : "Hesap eklendi.");
  formuSifirla(hesapForm);
  await ortakVerileriYukle();
  hesaplarYukle();
});

document.getElementById("hesap-liste").addEventListener("click", async (e) => {
  const buton = e.target.closest("button");
  if (!buton) return;
  const id = buton.dataset.id;

  if (buton.dataset.islem === "duzenle") {
    const { data } = await db.from("hesaplar").select("*").eq("id", id).single();
    hesapForm.ad.value = data.ad;
    hesapForm.tur.value = data.tur;
    hesapForm.banka_adi.value = data.banka_adi || "";
    hesapForm.acilis_bakiyesi.value = data.acilis_bakiyesi;
    duzenlemeModu(hesapForm, id);
  }

  if (buton.dataset.islem === "sil") {
    if (girisGerekli() || !confirm("Bu hesap silinsin mi?")) return;
    const { error } = await db.from("hesaplar").delete().eq("id", id);
    if (error) return bildir(hataMesaji(error), true);
    bildir("Hesap silindi.");
    await ortakVerileriYukle();
    hesaplarYukle();
  }
});

// ---------------- Cariler ----------------

async function carilerYukle() {
  // cari_bakiyeleri bir View: bekleyen alacak/borcu veritabanı hesaplar
  const { data, error } = await db.from("cari_bakiyeleri").select("*").order("ad");
  if (error) return bildir(hataMesaji(error), true);
  const tablo = document.getElementById("cari-liste");
  if (data.length === 0) return satirYoksa(tablo, 7, "Henüz cari yok.");

  tablo.innerHTML = data.map((c) => `<tr>
      <td>${temizle(c.ad)}${c.geciken_kalem > 0 ? ` <span class="etiket kirmizi">${c.geciken_kalem} gecikmiş</span>` : ""}</td>
      <td>${turAdlari[c.tur]}</td>
      <td>${temizle(c.telefon)}</td>
      <td>${temizle(c.eposta)}</td>
      <td class="sag pozitif">${para(c.bekleyen_alacak)}</td>
      <td class="sag negatif">${para(c.bekleyen_borc)}</td>
      <td class="islemler">
        <button class="btn btn-kucuk" data-islem="duzenle" data-id="${c.id}">Düzenle</button>
        <button class="btn btn-kucuk btn-sil" data-islem="sil" data-id="${c.id}">Sil</button>
      </td></tr>`).join("");
}

const cariForm = document.getElementById("cari-form");

cariForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (girisGerekli()) return;
  const veri = formOku(cariForm);
  const id = cariForm.dataset.id;
  const { error } = id
    ? await db.from("cariler").update(veri).eq("id", id)
    : await db.from("cariler").insert(veri);
  if (error) return bildir(hataMesaji(error), true);

  bildir(id ? "Cari güncellendi." : "Cari eklendi.");
  formuSifirla(cariForm);
  await ortakVerileriYukle();
  carilerYukle();
});

document.getElementById("cari-liste").addEventListener("click", async (e) => {
  const buton = e.target.closest("button");
  if (!buton) return;
  const id = buton.dataset.id;

  if (buton.dataset.islem === "duzenle") {
    const { data } = await db.from("cariler").select("*").eq("id", id).single();
    cariForm.ad.value = data.ad;
    cariForm.tur.value = data.tur;
    cariForm.telefon.value = data.telefon || "";
    cariForm.eposta.value = data.eposta || "";
    duzenlemeModu(cariForm, id);
  }

  if (buton.dataset.islem === "sil") {
    if (girisGerekli() || !confirm("Bu cari silinsin mi?")) return;
    const { error } = await db.from("cariler").delete().eq("id", id);
    if (error) return bildir(hataMesaji(error), true);
    bildir("Cari silindi.");
    await ortakVerileriYukle();
    carilerYukle();
  }
});

// ---------------- Hareketler ----------------

async function hareketlerYukle() {
  const form = document.getElementById("hareket-form");
  if (!form.tarih.value) form.tarih.value = bugun();

  // İlişkili tablolardan ad çekmek = SQL'deki JOIN
  let sorgu = db
    .from("hareketler")
    .select("id, tarih, yon, tutar, aciklama, hesaplar(ad), cariler(ad), kategoriler(ad)")
    .order("tarih", { ascending: false })
    .order("id", { ascending: false });

  const filtre = document.getElementById("hareket-filtre").value;
  if (filtre) sorgu = sorgu.eq("hesap_id", filtre); // = WHERE hesap_id = ...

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
  if (girisGerekli()) return;
  const veri = formOku(e.target);
  veri.tutar = Number(veri.tutar);

  const { error } = await db.from("hareketler").insert(veri);
  if (error) return bildir(hataMesaji(error), true);

  bildir("Hareket eklendi.");
  e.target.tutar.value = "";
  e.target.aciklama.value = "";
  hareketlerYukle();
});

document.getElementById("hareket-liste").addEventListener("click", async (e) => {
  const buton = e.target.closest("button");
  if (!buton) return;
  if (girisGerekli() || !confirm("Bu hareket silinsin mi?")) return;
  const { error } = await db.from("hareketler").delete().eq("id", buton.dataset.id);
  if (error) return bildir(hataMesaji(error), true);
  bildir("Hareket silindi.");
  hareketlerYukle();
});

// ---------------- Ödeme / Tahsilat Planı ----------------

async function planlarYukle() {
  const form = document.getElementById("plan-form");
  if (!form.vade_tarihi.value) form.vade_tarihi.value = bugun();

  let sorgu = db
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
    let etiket = `<span class="etiket ${p.durum === "TAMAMLANDI" ? "yesil" : "gri"}">${turAdlari[p.durum]}</span>`;
    if (gecikti) etiket = '<span class="etiket kirmizi">Gecikti</span>';
    return `<tr>
      <td>${tarihYaz(p.vade_tarihi)}</td>
      <td>${temizle(p.cariler?.ad)}</td>
      <td>${turAdlari[p.tur]}</td>
      <td>${temizle(p.aciklama)}</td>
      <td>${etiket}</td>
      <td class="sag ${p.tur === "TAHSILAT" ? "pozitif" : "negatif"}">${para(p.tutar)}</td>
      <td class="islemler">
        ${p.durum === "BEKLIYOR" ? `<button class="btn btn-kucuk btn-ana" data-islem="tamamla" data-id="${p.id}">Tamamlandı</button>` : ""}
        <button class="btn btn-kucuk btn-sil" data-islem="sil" data-id="${p.id}">Sil</button>
      </td></tr>`;
  }).join("");
}

document.getElementById("plan-filtre").addEventListener("change", planlarYukle);

document.getElementById("plan-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (girisGerekli()) return;
  const veri = formOku(e.target);
  veri.tutar = Number(veri.tutar);

  const { error } = await db.from("planlar").insert(veri);
  if (error) return bildir(hataMesaji(error), true);

  bildir("Plan eklendi.");
  e.target.tutar.value = "";
  e.target.aciklama.value = "";
  planlarYukle();
});

document.getElementById("plan-liste").addEventListener("click", async (e) => {
  const buton = e.target.closest("button");
  if (!buton || girisGerekli()) return;
  const id = buton.dataset.id;

  if (buton.dataset.islem === "tamamla") {
    // = UPDATE planlar SET durum = 'TAMAMLANDI' WHERE id = ...
    const { error } = await db.from("planlar").update({ durum: "TAMAMLANDI" }).eq("id", id);
    if (error) return bildir(hataMesaji(error), true);
    bildir("Plan tamamlandı olarak işaretlendi.");
    planlarYukle();
  }

  if (buton.dataset.islem === "sil" && confirm("Bu plan silinsin mi?")) {
    const { error } = await db.from("planlar").delete().eq("id", id);
    if (error) return bildir(hataMesaji(error), true);
    bildir("Plan silindi.");
    planlarYukle();
  }
});

// ---------------- Aylık rapor ----------------

const ayAdlari = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];

async function raporYukle() {
  // aylik_ozet bir View: aylara göre toplamları veritabanı hesaplar
  const { data, error } = await db.from("aylik_ozet").select("*").order("ay", { ascending: false });
  if (error) return bildir(hataMesaji(error), true);
  const tablo = document.getElementById("rapor-liste");
  if (data.length === 0) return satirYoksa(tablo, 5, "Rapor için hareket yok.");

  tablo.innerHTML = data.map((r) => {
    const [yil, ay] = r.ay.split("-");
    return `<tr>
      <td>${ayAdlari[Number(ay) - 1]} ${yil}</td>
      <td class="sag">${r.hareket_sayisi}</td>
      <td class="sag pozitif">${para(r.toplam_giris)}</td>
      <td class="sag negatif">${para(r.toplam_cikis)}</td>
      <td class="sag ${r.net >= 0 ? "pozitif" : "negatif"}"><b>${para(r.net)}</b></td>
    </tr>`;
  }).join("");
}

// ---------------- Başlangıç ----------------

// Adreste #rapor gibi bir sayfa adı varsa doğrudan o sayfa açılır
const ilkSayfa = location.hash.slice(1);
ortakVerileriYukle().then(() => sayfaAc(sayfaYukleyiciler[ilkSayfa] ? ilkSayfa : "hesaplar"));
