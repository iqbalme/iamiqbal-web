# Rakit — Website Jasa Pembuatan Aplikasi

Website statis (HTML, CSS, dan JavaScript murni, tanpa framework dan tanpa build step) untuk jasa pembuatan **aplikasi desktop, website, dan aplikasi Android**. Tema gelap editorial dengan aksen hijau limau, satu halaman penuh dengan navigasi anchor.

## Struktur

```
.
├── index.html              # Seluruh halaman: hero, layanan, portofolio, proses, kontak, footer, lightbox
├── ppdb.html               # Landing page produk PPDB Online
├── jurnal-mengajar.html    # Landing page produk Jurnal Mengajar
├── 404.html                # Halaman error
├── assets/
│   ├── css/style.css       # Semua gaya (tema, komponen, lightbox, responsif)
│   ├── css/landing.css     # Gaya tambahan untuk landing page produk
│   ├── js/main.js          # Reveal, menu mobile, filter, lightbox, formulir brief
│   ├── js/demo-modal.js    # Modal akses demo & salin kredensial
│   ├── js/promo-video.js   # Video promosi responsif (landscape/portrait)
│   ├── video/              # Video promosi MP4 PPDB Online & Jurnal Mengajar
│   └── img/                # gambar portofolio + og-cover.png (1200×630)
│       ├── web-arunika-1..4.svg
│       ├── web-ppdb-1..7.png
│       ├── web-sagara-1..4.svg
│       ├── web-jurnal-1..12.png
│       ├── web-ikatan-alumni-1..4.svg
│       ├── android-uslub-araby-1..4.svg
│       ├── android-dapursehat-1..4.svg
│       └── android-kasira-1..4.svg
├── worker/                 # Backend inbox brief, folder terpisah (Cloudflare Worker ATAU VPS)
│   ├── src/index.js        # API: POST /api/brief, inbox admin, status read/unread, handler email (Cloudflare)
│   ├── src/admin.js        # Halaman inbox admin (/admin)
│   ├── server/vps.mjs      # Server Node.js + SQLite untuk VPS
│   ├── migrations/         # Skema tabel (D1 / SQLite)
│   ├── wrangler.toml       # konfigurasi Cloudflare Worker
│   ├── .env.example        # konfigurasi versi VPS (langsung via Node.js)
│   ├── package.json
│   ├── guide.md            # Panduan langkah demi langkah install di Cloudflare Worker / VPS
│   └── README.md           # Referensi teknis + penyambungan ke formulir
├── CNAME                   # iamiqbal.web.id
├── robots.txt
├── sitemap.xml
├── .nojekyll
├── guide.md                # Panduan langkah demi langkah install & deploy ke GitHub Pages
└── README.md
```

## Bagian halaman

| Bagian | Isi |
| --- | --- |
| Hero | Judul, ringkasan layanan, statistik, kolase contoh tampilan web + Android |
| Layanan | Aplikasi Desktop, Website & Web App, Aplikasi Android, plus layanan pendukung |
| Portofolio | 8 proyek (5 website, 3 aplikasi Android), filter kategori, galeri beberapa gambar per proyek |
| Proses | 4 tahap kerja dan prinsip kerja |
| Kontak | Email, WhatsApp (+62 856-9657-5792), jam kerja, formulir brief yang dikirim ke inbox Worker (cadangan: mailto) |
| Footer | Navigasi, layanan, kontak |

## Portofolio & lightbox

- Setiap kartu proyek memiliki 1 gambar sampul dan thumbnail untuk setiap gambar galeri.
- Semua tombol gambar memakai atribut `data-lightbox="<nama-proyek>"`, `data-src`, `data-title`, `data-caption`, dan `data-tag`.
- Klik gambar mana pun → lightbox terbuka pada gambar tersebut. Navigasi: tombol ← →, tombol panah keyboard, tombol thumbnail, atau geser (swipe) di layar sentuh. Tutup dengan tombol ✕, klik latar, atau `Esc`.
- Sebagian gambar adalah mockup SVG; PPDB Online dan Jurnal Mengajar memakai tangkapan layar asli (PNG).
- Video promosi landing page tersedia dalam versi landscape (desktop/tablet) dan portrait (mobile ≤640px) di `assets/video/`, dengan poster di `assets/img/video-*.jpg`.
- Menambah proyek baru: salin satu blok `<article class="project" data-cat="web|android">` di `index.html`, ganti `data-lightbox` dan `data-src`/`data-title`/`data-caption`, lalu tambahkan berkas gambarnya di `assets/img/`.

## Kustomisasi

- **Kontak:** `admin@iamiqbal.web.id` dan `https://wa.me/6285696575792` (ada di `index.html` dan `assets/js/main.js` pada bagian formulir brief).
- **Endpoint brief:** isi atribut `data-endpoint` pada `<form id="briefForm">` di `index.html` dengan URL Worker, mis. `https://rakit-inbox.<subdomain>.workers.dev/api/brief`. Lihat `worker/README.md` untuk langkah deploy. Selama kosong, formulir otomatis memakai `mailto:`.
- **Warna & font:** semua token ada di `:root` pada `assets/css/style.css` (`--lime`, `--bg`, `--surface`, dst.).
- **Teks & angka statistik:** langsung di `index.html`.
- **Meta/SEO:** perbarui `<title>`, `<meta name="description">`, canonical, Open Graph/Twitter, JSON-LD, `sitemap.xml` (termasuk `lastmod`), dan `robots.txt` bila domain atau konten berubah. Gambar bagikan sosial ada di `assets/img/og-cover.png` (1200×630).

## Menjalankan

Cukup buka `index.html` di peramban, atau jalankan server statis lokal:

```bash
npx serve .
# atau
python -m http.server 8080
```

## Deploy ke GitHub Pages

Panduan lengkap langkah demi langkah (dari `git init` sampai domain + HTTPS aktif) ada di [`guide.md`](guide.md). Ringkasnya:

1. Push seluruh berkas ke branch `main`.
2. Settings → Pages → Source: `Deploy from a branch` → `main` / `/ (root)`.
3. Untuk domain kustom, isi `CNAME` dan atur DNS sesuai penyedia domain, lalu centang **Enforce HTTPS**.
4. Setelah backend `worker/` di-deploy, isi `data-endpoint` di `index.html` (lihat [`worker/guide.md`](worker/guide.md)).

## Catatan

- Tanpa dependensi JavaScript; animasi memakai IntersectionObserver dan menghormati `prefers-reduced-motion`.
- Font dimuat dari Google Fonts (Bricolage Grotesque, Inter Tight, JetBrains Mono).
- Formulir kontak mengirim brief ke backend `worker/` (Cloudflare Worker + D1) dan masuk ke inbox admin dengan status belum dibaca / sudah dibaca. Selama `data-endpoint` belum diisi, formulir memakai cadangan membuka aplikasi email pengunjung.

## Lisensi

MIT.
