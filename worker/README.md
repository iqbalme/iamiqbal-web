# rakit-inbox — backend brief proyek

Backend untuk menerima kiriman dari formulir **"Kirim brief singkat"** di situs statis `iamiqbal.web.id`, lengkap dengan halaman inbox admin (status **belum dibaca / sudah dibaca**, cari, balas via WhatsApp/email, hapus).

Folder ini berdiri sendiri dan bisa dijalankan dengan **dua cara** memakai kode API yang sama (`src/index.js` + `src/admin.js`):

| Mode | Runtime | Database | Cocok untuk |
|---|---|---|---|
| **A. Cloudflare Worker** | Cloudflare Workers | D1 | Gratis, tanpa server, skala otomatis |
| **B. VPS** | Node.js 22.5+ (tanpa Docker) | SQLite lokal (`node:sqlite`) | Sudah punya VPS / ingin data di server sendiri |

Endpoint, halaman `/admin`, dan perilakunya identik di kedua mode. Formulir situs cukup diarahkan ke URL mana pun yang dipakai.

## Isi

```
worker/
├── wrangler.toml           # konfigurasi Cloudflare Worker, binding D1, origin
├── package.json            # skrip npm (dev, deploy, migrasi, vps)
├── migrations/
│   ├── 0001_init.sql       # tabel messages
│   └── 0002_email.sql      # kolom subject untuk email masuk
├── src/
│   ├── index.js            # API + routing + handler email (Cloudflare) — dipakai Worker maupun VPS
│   └── admin.js            # halaman inbox admin (HTML tunggal)
├── server/
│   └── vps.mjs             # server Node.js untuk VPS + adapter SQLite
├── .env.example            # contoh isi .env untuk versi VPS (salin jadi .env)
├── .dev.vars.example       # contoh variabel rahasia untuk lokal (wrangler)
├── .gitignore              # .env, .dev.vars, data/, node_modules tidak ikut terunggah
├── guide.md                # panduan langkah demi langkah install di Cloudflare / VPS
└── README.md               # referensi teknis
```

`.env` tidak disertakan di repositori — salin dari `.env.example` lalu isi kredensial Anda sendiri. Di mesin ini `.env` sudah dibuat berisi `ADMIN_USER`, `ADMIN_PASS`, `SESSION_SECRET`, dan `IP_SALT`.

---

## A. Deploy ke Cloudflare Worker (sekali saja)

Syarat: Node.js 18+ dan akun Cloudflare (paket gratis cukup).

```bash
cd worker
npm install

# 1. Buat database D1, salin "database_id" yang muncul
npm run db:create

# 2. Tempel database_id ke wrangler.toml (bagian [[d1_databases]])

# 3. Buat tabel di database remote
npm run db:migrate

# 4. Pasang akun login admin (username & password untuk halaman /admin)
npx wrangler secret put ADMIN_USER
npx wrangler secret put ADMIN_PASS

# 5. Kunci penanda tangan cookie sesi (string acak panjang, rahasia)
npx wrangler secret put SESSION_SECRET

# 6. Opsional: salt untuk hash IP pengunjung & Bearer token untuk skrip
npx wrangler secret put IP_SALT
npx wrangler secret put ADMIN_TOKEN

# 7. Deploy
npm run deploy
```

> Cloudflare tidak membaca file `.env`. Untuk mode Worker, isian rahasia di atas dipasang lewat `wrangler secret put` (atau lewat dashboard Cloudflare → Worker → Settings → Variables and Secrets). File `.env` hanya dipakai mode VPS (`npm run vps`).

Setelah deploy, Wrangler menampilkan URL Worker, misalnya `https://rakit-inbox.<subdomain>.workers.dev` (atau pakai domain VPS Anda bila memilih opsi B di bawah, mis. `https://api.iamiqbal.web.id`). Contoh berikut memakai URL Worker:

Halaman inbox admin ada di:

```
https://rakit-inbox.<subdomain>.workers.dev/admin
```

Masuk dengan `ADMIN_USER` / `ADMIN_PASS` yang Anda pasang. Sesi disimpan di cookie `HttpOnly` bertanda tangan HMAC selama 12 jam, jadi tetap masuk saat halaman dimuat ulang dan otomatis diminta login lagi setelah kedaluwarsa.

---

## B. Jalankan di VPS (Node.js + SQLite)

Tidak perlu `npm install` dan tidak perlu database eksternal — cukup Node.js **22.5 atau lebih baru** (disarankan Node 24 LTS) karena memakai modul bawaan `node:sqlite`. Database otomatis dibuat di `data/rakit-inbox.db` saat pertama dijalankan.

### 1. Unggah folder & konfigurasi

```bash
# dari komputer lokal
scp -r worker/ user@IP_VPS:/opt/rakit-inbox

# di VPS
cd /opt/rakit-inbox
cp .env.example .env
nano .env        # isi ADMIN_USER, ADMIN_PASS, SESSION_SECRET, ALLOWED_ORIGIN
```

Isi `.env` minimal (dibaca saat start oleh `npm run vps` / `node --env-file=.env server/vps.mjs`):

```env
ADMIN_USER=admin
ADMIN_PASS=password-rahasia-anda
SESSION_SECRET=string-acak-panjang-untuk-cookie
ALLOWED_ORIGIN=https://iamiqbal.web.id,https://www.iamiqbal.web.id
```

Buat `SESSION_SECRET` acak dengan:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Ganti password kapan pun cukup dengan mengedit `.env` lalu restart service (`sudo systemctl restart rakit-inbox`). Semua sesi lama otomatis tidak berlaku bila `SESSION_SECRET` ikut diganti.

### 2. Jalankan

```bash
npm run vps
# sama dengan: node --env-file-if-exists=.env server/vps.mjs
```

Uji cepat: `curl http://127.0.0.1:8787/` → `{"ok":true,...}`, lalu buka `http://IP_VPS:8787/admin` (lewat SSH tunnel `ssh -L 8787:127.0.0.1:8787 user@IP_VPS` lebih aman sebelum dipasang di domain).

Variabel yang dikenali:

| Variabel | Default | Keterangan |
|---|---|---|
| `ADMIN_USER` | — (wajib) | Username untuk login ke `/admin` |
| `ADMIN_PASS` | — (wajib, ≥8 karakter) | Password untuk login ke `/admin` |
| `SESSION_SECRET` | `ADMIN_PASS` | Kunci HMAC penanda tangan cookie sesi `rakit_session`; disarankan string acak panjang |
| `ADMIN_TOKEN` | kosong | Opsional — Bearer token untuk skrip/curl (`Authorization: Bearer …`); bukan untuk login halaman |
| `IP_SALT` | kosong | Salt hash IP untuk rate limit (disarankan diisi) |
| `ALLOWED_ORIGIN` | `https://iamiqbal.web.id,https://www.iamiqbal.web.id` | Origin yang boleh mengirim `POST /api/brief`, pisahkan koma; `*` untuk semua |
| `PORT` | `8787` | Port HTTP server |
| `HOST` | `0.0.0.0` | Alamat bind (pakai `127.0.0.1` bila di belakang nginx) |
| `DB_PATH` | `./data/rakit-inbox.db` | Lokasi file SQLite |

### 3. Jalankan permanen dengan systemd

Buat `/etc/systemd/system/rakit-inbox.service` (sesuaikan path `node` dengan hasil `which node`, dan user dengan akun non-root yang punya akses tulis ke folder `data/`):

```ini
[Unit]
Description=rakit-inbox (brief API + admin)
After=network.target

[Service]
WorkingDirectory=/opt/rakit-inbox
ExecStart=/usr/bin/node --env-file=.env server/vps.mjs
Restart=always
RestartSec=3
# ganti dengan user yang sesuai, mis. www-data atau deploy
User=www-data

[Install]
WantedBy=multi-user.target
```

```bash
sudo chown -R www-data:www-data /opt/rakit-inbox
sudo systemctl daemon-reload
sudo systemctl enable --now rakit-inbox
sudo systemctl status rakit-inbox
journalctl -u rakit-inbox -f     # lihat log
```

### 4. Pasang domain + HTTPS dengan nginx

Arahkan DNS `api.iamiqbal.web.id` (A/AAAA) ke IP VPS, lalu buat `/etc/nginx/sites-available/api.iamiqbal.web.id`:

```nginx
server {
    listen 80;
    server_name api.iamiqbal.web.id;

    location / {
        proxy_pass http://127.0.0.1:8787;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        # timpa header ini agar IP asli klien tidak bisa dipalsukan
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header CF-Connecting-IP $remote_addr;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/api.iamiqbal.web.id /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo apt install certbot python3-certbot-nginx -y
sudo certbot --nginx -d api.iamiqbal.web.id
```

Jika memakai nginx, set juga `HOST=127.0.0.1` di `.env` supaya port 8787 tidak terbuka langsung ke internet (cukup bisa diakses nginx di mesin yang sama). Buka port 80/443 di firewall (`ufw allow 'Nginx Full'`), jangan buka 8787.

URL yang dipakai:

- Formulir situs → `data-endpoint="https://api.iamiqbal.web.id/api/brief"`
- Inbox admin → `https://api.iamiqbal.web.id/admin`

### Alternatif: pm2 (tanpa systemd)

Kalau lebih suka pm2 daripada systemd:

```bash
sudo npm install -g pm2
cd /opt/rakit-inbox
pm2 start server/vps.mjs --name rakit-inbox --node-args="--env-file=.env"
pm2 save
pm2 startup        # ikuti perintah yang ditampilkan agar otomatis jalan setelah reboot
pm2 logs rakit-inbox
```

Untuk update: unggah ulang folder (kecuali `data/` dan `.env`), lalu `pm2 restart rakit-inbox`.

### Backup & pindah data

Semua data ada di satu file SQLite `data/rakit-inbox.db` (plus `-wal`/`-shm` saat berjalan). Backup aman:

```bash
sudo systemctl stop rakit-inbox      # atau: pm2 stop rakit-inbox
cp -a /opt/rakit-inbox/data /backup/rakit-inbox-$(date +%F)
sudo systemctl start rakit-inbox
```

### Catatan keamanan di VPS

- Wajib pakai HTTPS di depan (nginx + certbot / Caddy). Password login dan cookie sesi jangan sampai lewat HTTP polos; cookie otomatis diberi flag `Secure` bila request datang lewat HTTPS (`X-Forwarded-Proto: https` dari nginx).
- Simpan `.env` hanya di server dengan izin ketat: `chmod 600 .env`. Jangan unggah `.env` ke repositori publik.
- Login dibatasi 10 percobaan gagal per 15 menit per IP (in-memory). Karena nginx meneruskan `X-Forwarded-For` asli, batas ini bekerja per pengunjung.
- Batasi `/admin` dan `/api/inbox*` bila perlu lewat `allow`/`deny` nginx untuk IP tertentu, atau andalkan password yang kuat.
- Rate limit brief memakai IP dari `CF-Connecting-IP` / `X-Forwarded-For`; pastikan reverse proxy menimpa header tersebut (contoh nginx di atas sudah).
- Halaman `/admin` sudah `noindex`, CSP ketat, dan `no-store`.

---

## Menyambungkan ke situs statis

Buka `index.html` di root proyek, cari `<form ... id="briefForm" data-endpoint="" ...>`, lalu isi:

```html
<form class="brief reveal" id="briefForm" data-endpoint="https://rakit-inbox.<subdomain>.workers.dev/api/brief" novalidate>
```

Selama `data-endpoint` kosong, formulir otomatis memakai cadangan `mailto:` (membuka aplikasi email pengunjung).

Origin situs sudah diizinkan lewat `[vars] ALLOWED_ORIGIN` di `wrangler.toml`:

```toml
ALLOWED_ORIGIN = "https://iamiqbal.web.id,https://www.iamiqbal.web.id"
```

Kalau nanti ada domain lain (mis. preview deploy), tambahkan di situ (pisahkan dengan koma) lalu `npm run deploy` lagi.

### Memakai subdomain sendiri (opsional)

Agar URL-nya `https://api.iamiqbal.web.id`, tambahkan bagian berikut ke `wrangler.toml` (domain harus sudah aktif di akun Cloudflare yang sama):

```toml
routes = [
  { pattern = "api.iamiqbal.web.id", custom_domain = true }
]
```

Lalu endpoint di formulir menjadi `https://api.iamiqbal.web.id/api/brief`.

## API

| Metode | Path | Akses | Keterangan |
|---|---|---|---|
| `POST` | `/api/brief` | publik (CORS) | Menerima brief dari formulir. Body JSON `{ nama, jenis, pesan, kontak, www, sumber }` atau form-urlencoded. |
| `email` | handler Worker | Cloudflare Email Routing | Menerima email yang diteruskan aturan Email Routing, mem-parse isi (postal-mime), lalu menyimpannya ke inbox sebagai **Email masuk** (nama & alamat pengirim, subjek, isi teks, alamat tujuan). Lampiran tidak disimpan, hanya nama berkasnya. Panduan lengkap: [`guide.md` bagian C](guide.md#c-tangkap-email-masuk-via-email-routing-khusus-cloudflare). |
| `GET` | `/` | publik | Info layanan. |
| `GET` | `/admin` | halaman | Halaman inbox admin (login username/password). |
| `POST` | `/api/login` | same-origin | Body `{ "username": "...", "password": "..." }`. Sukses → cookie `rakit_session` (HttpOnly, SameSite=Strict, 12 jam). |
| `POST` | `/api/logout` | same-origin | Menghapus cookie sesi. |
| `GET` | `/api/session` | cookie | Cek sesi aktif: `{ ok: true, user }` atau 401. |
| `GET` | `/api/inbox?status=all\|unread\|read&q=&limit=&offset=` | sesi admin | Daftar brief (terbaru dulu) + jumlah total/belum dibaca/hari ini. |
| `DELETE` | `/api/inbox` | sesi admin | Hapus massal. Body `{ "ids": [1, 2, 3] }` (maks. 100 id per permintaan, duplikat diabaikan). Membalas `{ ok: true, deleted: n }`. |
| `GET` | `/api/inbox/:id` | sesi admin | Detail satu brief. |
| `PATCH` | `/api/inbox/:id` | sesi admin | Body `{ "status": "read" }` atau `{ "status": "unread" }`. |
| `DELETE` | `/api/inbox/:id` | sesi admin | Hapus brief. |
| `GET` | `/api/stats` | sesi admin | Hitungan total, belum dibaca, sudah dibaca. |

**Autentikasi:**

- **Halaman `/admin`** — login dengan `ADMIN_USER` / `ADMIN_PASS`. Server mengirim cookie sesi `rakit_session` (HttpOnly, SameSite=Strict, Max-Age 12 jam, `Secure` saat HTTPS). Cookie tidak bisa dibaca JavaScript dan tidak dikirim ke situs lain.
- **Skrip / curl** — opsional memakai header `Authorization: Bearer <ADMIN_TOKEN>` bila `ADMIN_TOKEN` diisi di env.
- Tanpa sesi/cookie atau token yang benar, semua `/api/inbox*`, `/api/stats`, dan `/api/session` membalas 401. `/api/login` tidak diberi header CORS sehingga tidak bisa dipanggil dari situs lain.

Contoh uji cepat:

```bash
# kirim brief (publik)
curl -X POST https://rakit-inbox.<subdomain>.workers.dev/api/brief \
  -H "content-type: application/json" \
  -d '{"nama":"Toko Rasa","jenis":"Website / Web App","pesan":"Butuh situs katalog produk kopi.","kontak":"0812xxxx","www":""}'

# login → simpan cookie → baca inbox
curl -c cookie.txt -X POST https://rakit-inbox.<subdomain>.workers.dev/api/login \
  -H "content-type: application/json" \
  -d '{"username":"admin","password":"<ADMIN_PASS>"}'
curl -b cookie.txt https://rakit-inbox.<subdomain>.workers.dev/api/inbox

# atau lewat Bearer token (jika ADMIN_TOKEN diisi)
curl https://rakit-inbox.<subdomain>.workers.dev/api/inbox \
  -H "Authorization: Bearer <ADMIN_TOKEN>"
```

## Pengamanan bawaan

- **Validasi**: nama 2–120 karakter, pesan 10–4000 karakter, jenis proyek & kontak dibatasi panjangnya.
- **Honeypot** field `www` — kalau terisi (bot), server membalas sukses palsu tanpa menyimpan.
- **Rate limit** per IP (di-hash SHA-256, bukan disimpan mentah): maksimal 5 brief per 10 menit.
- **Batas ukuran body** 24 KB.
- **Email masuk** (Cloudflare): maksimal 20 MB per email, 40 email per pengirim per 10 menit, tujuan bisa dibatasi lewat `EMAIL_ALLOWED_TO` (opsional, dipisah koma), dan salinan bisa diteruskan ke alamat terverifikasi lewat `EMAIL_FORWARD_TO` (opsional). Teks HTML diubah jadi teks biasa bila email tidak punya bagian teks.
- **Login admin**: username & password dienv dibandingkan constant-time. Berhasil → cookie sesi `rakit_session` bertanda tangan HMAC-SHA256 (HttpOnly, SameSite=Strict, 12 jam, `Secure` di HTTPS). Tidak ada token/password yang disimpan di browser.
- **Batas percobaan login**: 10 kali gagal per 15 menit per IP → 429 "Terlalu banyak percobaan login. Coba lagi 15 menit lagi."
- **Bearer token** (`ADMIN_TOKEN`, opsional) dibandingkan constant-time untuk kebutuhan skrip.
- **CORS** hanya untuk origin di `ALLOWED_ORIGIN`; endpoint login/logout/session tidak diberi CORS.
- Halaman admin memakai CSP ketat, `noindex`, dan `no-store`.

## Pengembangan lokal

```bash
# versi VPS — tanpa wrangler / tanpa npm install:
cp .env.example .env             # isi ADMIN_USER, ADMIN_PASS, SESSION_SECRET
npm run vps                      # http://127.0.0.1:8787/admin

# versi Cloudflare lokal (butuh: npm install):
cp .dev.vars.example .dev.vars   # isi ADMIN_USER, ADMIN_PASS, SESSION_SECRET, IP_SALT
npm run db:migrate:local
npm run dev                      # http://127.0.0.1:8787/admin
```

Untuk mencoba dari situs statis di mesin sendiri, jalankan server statis di port 8000 (mis. `npx serve -l 8000 ..` dari folder ini atau `python -m http.server 8000` di root proyek), pastikan `ALLOWED_ORIGIN` di `.env`/`.dev.vars` memuat `http://localhost:8000`, lalu isi `data-endpoint` sementara dengan `http://127.0.0.1:8787/api/brief`.

## Struktur data

Tabel `messages` (D1 di mode Cloudflare, SQLite di mode VPS — skemanya sama, dari `migrations/0001_init.sql` + `0002_email.sql`). Server VPS menerapkan migrasi yang belum dijalankan secara otomatis saat start (dicatat di tabel `_migrations`); di Cloudflare jalankan `npm run db:migrate`.

| Kolom | Keterangan |
|---|---|
| `id` | ID brief |
| `name`, `project_type`, `message`, `contact` | Isi brief / email |
| `subject` | Subjek email (hanya untuk email masuk; kosong untuk brief formulir) |
| `status` | `unread` atau `read` |
| `created_at`, `read_at` | Waktu masuk & waktu pertama dibaca (UTC, ISO 8601) |
| `source`, `user_agent`, `ip_hash` | Info tambahan untuk audit ringan (`source` email berisi `email → alamat@tujuan`) |

## Biaya

Paket gratis Cloudflare Workers + D1 sudah lebih dari cukup untuk volume formulir kontak situs pribadi (Workers: 100.000 request/hari; D1: 5 juta baris dibaca/hari, 100.000 baris ditulis/hari).
