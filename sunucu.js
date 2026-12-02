// Uygulamayı http://localhost:3000 adresinde açan basit sunucu.
// Çalıştırmak için: node sunucu.js
const http = require("http");
const fs = require("fs");
const path = require("path");

const klasor = path.join(__dirname, "web");
const port = 3000;
const turler = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".ico": "image/x-icon",
  ".svg": "image/svg+xml",
};

http.createServer((istek, cevap) => {
  let dosya = decodeURIComponent(istek.url.split("?")[0]);
  if (dosya === "/") dosya = "/index.html";
  const tamYol = path.join(klasor, path.normalize(dosya));

  if (!tamYol.startsWith(klasor)) {
    cevap.writeHead(403);
    return cevap.end();
  }

  fs.readFile(tamYol, (hata, icerik) => {
    if (hata) {
      cevap.writeHead(404);
      return cevap.end("Bulunamadı");
    }
    cevap.writeHead(200, { "Content-Type": turler[path.extname(tamYol)] || "application/octet-stream" });
    cevap.end(icerik);
  });
}).listen(port, () => console.log("Uygulama açık: http://localhost:" + port));
