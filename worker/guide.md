# Panduan Install & Deploy `rakit-inbox`

Panduan langkah demi langkah memasang backend inbox brief (folder `worker/`).
Pilih **salah satu** jalur:

| Jalur | Cocok untuk | Database | Biaya |
|---|---|---|---|
| [A. Cloudflare Worker](#a-cloudflare-worker-d1) | Tidak punya server, ingin gratis & tanpa perawatan | Cloudflare D1 | Gratis (paket Free) |
| [B. VPS (Node.js + SQLite)](#b-vps-nodejs--sqlite) | Sudah punya VPS, ingin data di server sendiri | file `data/rakit-inbox.db` | sesuai VPS |

Kode API, halaman `/admin`, dan cara login **sama persis** di kedua jalur. Menangkap email masuk lewat Cloudflare Email Routing hanya tersedia di jalur Cloudflare — lihat [bagian C](#c-tangkap-email-masuk-via-email-routing-khusus-cloudflare).

**Isi folder `worker/`:**

```
worker/
├── src/index.js          # API + routing
├── src/admin.js          # halaman inbox admin (/admin)
├── server/vps.mjs        # server Node.js untuk VPS (opsional, hanya jalur B)
├── migrations/0001_init.sql
├── wrangler.toml         # konfigurasi Cloudflare (jalur A)
├── package.json
├── .env                  # kredensial VPS/lokal (JANGAN di-commit/dibagikan)
├── .env.example          # contoh .env
├── .dev.vars.example     # contoh variabel untuk wrangler dev
├── .gitignore
├── README.md             # referensi teknis
└── guide.md              # panduan ini
```

**Kredensial yang dipakai (sudah ada di `.env`):**

| Variabel | Nilai sekarang | Keterangan |
|---|---|---|
| `ADMIN_USER` | `admin` | Username login `/admin` |
| `ADMIN_PASS` | `password` | Password login `/admin` (boleh diganti) |
| `SESSION_SECRET` | (acak 64 karakter) | Kunci tanda tangan cookie sesi; jangan dibagikan |
| `IP_SALT` | (acak 32 karakter) | Salt hash IP untuk rate limit |
| `ALLOWED_ORIGIN` | `https://iamiqbal.web.id,https://www.iamiqbal.web.id` | Situs yang boleh mengirim brief |

> Disarankan mengganti `ADMIN_PASS` dengan password yang lebih kuat sebelum online. Caranya: edit `.env` (jalur VPS) atau `wrangler secret put ADMIN_PASS` (jalur Cloudflare), lalu restart/deploy ulang.

**Endpoint hasil akhir:**

| Fungsi | URL (contoh) |
|---|---|
| Kirim brief (dipakai formulir situs) | `https://<alamat-backend>/api/brief` |
| Halaman inbox admin | `https://<alamat-backend>/admin` |
| Cek layanan | `https://<alamat-backend>/` → `{"ok":true,...}` |

---

## A. Cloudflare Worker + D1

### A.0 Prasyarat

- Akun Cloudflare (paket **Free** cukup).
- Node.js 18+ dan npm di komputer (Node Anda 24.21.0 sudah memenuhi).
- Domain `iamiqbal.web.id` tidak harus di Cloudflare untuk memakai `*.workers.dev`. Kalau ingin memakai `api.iamiqbal.web.id`, domain harus aktif di akun Cloudflare yang sama.

Semua perintah dijalankan dari folder `worker/`.

### A.1 Install dependensi

```bash
cd worker
npm install
```

> `node_modules/` hanya untuk proses deploy dari komputer ini; tidak perlu diunggah ke mana pun.
>
> Jika muncul `'wrangler' is not recognized as an internal or external command` (Windows) atau `wrangler: command not found`, artinya `npm install` belum dijalankan / gagal di folder `worker/`. Jalankan `npm install` dulu, pastikan selesai tanpa error, lalu ulangi `npm run db:create`. Pastikan juga terminal berada di folder `worker/` (bukan folder root proyek).

### A.2 Login ke Cloudflare

```bash
npx wrangler login
```

Browser akan terbuka → klik **Allow**. Cek dengan:

```bash
npx wrangler whoami
```

Jika tidak bisa membuka browser (mis. server tanpa GUI), buat **API Token** di dashboard Cloudflare (My Profile → API Tokens → Create Token → template *Edit Cloudflare Workers*) lalu jalankan perintah dengan environment variable `CLOUDFLARE_API_TOKEN=<token>`.

### A.3 Buat database D1

```bash
npm run db:create
```

Akan muncul output seperti:

```
database_name: rakit-inbox
database_id:  xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
```

Salin nilai `database_id`.

### A.4 Tempel `database_id` ke `wrangler.toml`

Buka `wrangler.toml`, ganti:

```toml
[[d1_databases]]
binding = "DB"
database_name = "rakit-inbox"
database_id = "GANTI_DENGAN_DATABASE_ID"   # <-- ganti dengan hasil langkah A.3
migrations_dir = "migrations"
```

Pastikan `ALLOWED_ORIGIN` di bagian `[vars]` sudah berisi domain situs:

```toml
[vars]
ALLOWED_ORIGIN = "https://iamiqbal.web.id,https://www.iamiqbal.web.id"
```

### A.5 Buat tabel di database remote

```bash
npm run db:migrate
```

Jika diminta konfirmasi, ketik `y`. Output akhirnya menampilkan `0001_init.sql ✅`.

### A.6 Pasang rahasia (secrets)

Cloudflare **tidak membaca file `.env`**. Isian rahasia dipasang satu per satu:

```bash
npx wrangler secret put ADMIN_USER      # 
npx wrangler secret put ADMIN_PASS      # 
npx wrangler secret put SESSION_SECRET  # tempel string acak 64 karakter dari .env
npx wrangler secret put IP_SALT         # tempel string acak dari .env
```

Opsional:

```bash
npx wrangler secret put ADMIN_TOKEN     # Bearer token untuk curl/skrip, bebas
```

Cara cepat melihat nilai di `.env` (dari folder `worker/`):

```bash
# Linux/macOS
grep -E '^(SESSION_SECRET|IP_SALT)=' .env

# Windows PowerShell
Select-String -Path .env -Pattern '^(SESSION_SECRET|IP_SALT)='
```

Atau buat yang baru:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### A.7 Deploy

```bash
npm run deploy
```

Output menampilkan URL Worker, contoh:

```
https://rakit-inbox.<subdomain>.workers.dev
```

### A.8 Uji

Ganti `rakit-inbox.<subdomain>.workers.dev` dengan URL Worker Anda (hasil `npm run deploy`).

**Linux / macOS / Git Bash / WSL:**

```bash
# health check
curl https://rakit-inbox.<subdomain>.workers.dev/

# kirim brief
curl -X POST https://rakit-inbox.<subdomain>.workers.dev/api/brief \
  -H "content-type: application/json" \
  -d '{"nama":"Tes","jenis":"Website / Web App","pesan":"Ini brief percobaan pertama saya.","kontak":"0812xxxx","www":""}'
```

**Windows PowerShell** (pakai `curl.exe`, bukan `curl` — di PowerShell 5.1 `curl` adalah alias `Invoke-WebRequest`):

```powershell
# health check
curl.exe "https://rakit-inbox.<subdomain>.workers.dev/"

# kirim brief — simpan body ke file agar tanda kutip tidak bermasalah
'{"nama":"Tes","jenis":"Website / Web App","pesan":"Ini brief percobaan pertama saya.","kontak":"0812xxxx","www":""}' | Set-Content -Encoding ascii brief.json
curl.exe -X POST "https://rakit-inbox.<subdomain>.workers.dev/api/brief" -H "content-type: application/json" --data-binary "@brief.json"
Remove-Item brief.json
```

Atau tanpa curl sama sekali di PowerShell:

```powershell
$body = @{ nama='Tes'; jenis='Website / Web App'; pesan='Ini brief percobaan pertama saya.'; kontak='0812xxxx'; www='' } | ConvertTo-Json
Invoke-RestMethod -Uri 'https://rakit-inbox.<subdomain>.workers.dev/api/brief' -Method Post -ContentType 'application/json' -Body $body
```

**Windows CMD (Command Prompt):**

```bat
curl.exe "https://rakit-inbox.<subdomain>.workers.dev/"

curl.exe -X POST "https://rakit-inbox.<subdomain>.workers.dev/api/brief" -H "content-type: application/json" -d "{\"nama\":\"Tes\",\"jenis\":\"Website / Web App\",\"pesan\":\"Ini brief percobaan pertama saya.\",\"kontak\":\"0812xxxx\",\"www\":\"\"}"
```

> **Kenapa `'-d' is not recognized`?** Tanda `\` di akhir baris adalah sambungan baris khas Bash/Linux. Di **CMD** sambungan baris memakai `^`, sedangkan di **PowerShell** memakai backtick `` ` ``. Kalau `\` dipakai di CMD, baris terpotong dan `-d` dianggap perintah terpisah. Paling aman: tulis perintah dalam satu baris seperti contoh Windows di atas.

Atau uji langsung dari browser:

1. Buka `https://rakit-inbox.<subdomain>.workers.dev/admin`.
2. Login.
3. Brief percobaan tadi muncul di daftar dengan status **Belum dibaca**.

### A.9 (Opsional) Pakai domain sendiri `api.iamiqbal.web.id`

Tambahkan ke `wrangler.toml`:

```toml
routes = [
  { pattern = "api.iamiqbal.web.id", custom_domain = true }
]
```

Lalu deploy ulang:

```bash
npm run deploy
```

Cloudflare otomatis membuat DNS record & sertifikat HTTPS selama domain `iamiqbal.web.id` aktif di akun Cloudflare yang sama. Endpoint menjadi `https://api.iamiqbal.web.id/api/brief`.

### A.10 Perawatan

| Kebutuhan | Perintah |
|---|---|
| Lihat log live | `npm run tail` |
| Ganti salah satu secret | `npx wrangler secret put NAMA_VAR` lalu deploy ulang (opsional) |
| Update kode | edit `src/` → `npm run deploy` |
| Deploy ulang | `npm run deploy` |
| Hapus Worker | `npx wrangler delete` (database D1 tetap ada) |

Jika mengubah `ALLOWED_ORIGIN` di `wrangler.toml`, jalankan `npm run deploy` lagi agar berlaku.

### A.11 Selesai — sambungkan ke situs

Lanjut ke bagian [Sambungkan formulir situs ke backend](#sambungkan-formulir-situs-ke-backend).

---

## B. VPS (Node.js + SQLite)

Tanpa Docker, tanpa `npm install` di server — hanya Node.js dan modul bawaan `node:sqlite`.

### B.0 Prasyarat

- VPS Linux (Ubuntu 22.04/24.04, Debian 12, atau serupa) dengan akses SSH dan sudo.
- **Node.js 22.5 atau lebih baru** (disarankan Node 24 LTS). Cek di VPS:

```bash
node -v
```

Kalau belum ada atau masih di bawah 22.5, pasang Node 24 (Ubuntu/Debian):

```bash
curl -fsSL https://deb.nodesource.com/setup_24.x | sudo -E bash -
sudo apt-get install -y nodejs
node -v
```

- Domain (opsional tapi disarankan): subdomain `api.iamiqbal.web.id` diarahkan ke IP VPS lewat DNS record **A** (atau AAAA untuk IPv6).

### B.1 Unggah folder `worker/` ke VPS

Dari komputer lokal (PowerShell / Git Bash / WSL), jalankan dari folder proyek (satu level di atas `worker/`):

```bash
scp -r worker/ user@IP_VPS:/opt/rakit-inbox
```

Atau pakai `rsync` agar lebih rapi (tidak mengirim `node_modules`/`.wrangler`):

```bash
rsync -av --exclude node_modules --exclude .wrangler --exclude data worker/ user@IP_VPS:/opt/rakit-inbox/
```

> `.env` **ikut terunggah** (isinya kredensial Anda). Kalau tidak ingin mengunggahnya, kecualikan `.env` lalu buat ulang di VPS pada langkah B.2.

Di VPS, pastikan folder ada:

```bash
ls -la /opt/rakit-inbox
```

### B.2 Periksa / buat `.env`

Jika `.env` sudah ikut terunggah, cukup periksa:

```bash
cd /opt/rakit-inbox
nano .env
```

Jika belum ada, salin dari contoh lalu isi:

```bash
cp .env.example .env
nano .env
```

Isi minimal yang benar:

```env
ADMIN_USER=admin
ADMIN_PASS=password
SESSION_SECRET=<string acak panjang>
IP_SALT=<string acak>
ALLOWED_ORIGIN=https://iamiqbal.web.id,https://www.iamiqbal.web.id
PORT=8787
HOST=127.0.0.1
DB_PATH=./data/rakit-inbox.db
```

Catatan:
- `HOST=127.0.0.1` dipakai bila nanti dipasang di belakang nginx (disarankan). Untuk uji awal langsung dari internet boleh `HOST=0.0.0.0`, tapi jangan biarkan port 8787 terbuka permanen tanpa HTTPS.
- Buat `SESSION_SECRET` baru kapan pun dengan `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
- `ADMIN_PASS` minimal 8 karakter (server menolak start jika kurang).
- Amankan izin file: `chmod 600 .env`.

### B.3 Jalankan uji coba

```bash
npm run vps
# sama dengan: node --env-file-if-exists=.env server/vps.mjs
```

Output:

```
rakit-inbox (VPS) berjalan di http://127.0.0.1:8787
  Inbox admin : http://127.0.0.1:8787/admin
  Endpoint    : http://127.0.0.1:8787/api/brief
  Database    : /opt/rakit-inbox/data/rakit-inbox.db
  Origin CORS : https://iamiqbal.web.id,https://www.iamiqbal.web.id
```

Database `data/rakit-inbox.db` dan tabelnya dibuat otomatis saat pertama start.

Uji dari dalam VPS:

```bash
curl http://127.0.0.1:8787/
# -> {"ok":true,"service":"rakit-inbox","admin":"/admin"}
```

Untuk mencoba halaman admin dari komputer Anda tanpa membuka port ke publik, pakai SSH tunnel (di komputer lokal):

```bash
ssh -L 8787:127.0.0.1:8787 user@IP_VPS
```

lalu buka `http://127.0.0.1:8787/admin` di browser lokal dan login dengan username dan password. Hentikan uji coba dengan `Ctrl+C` di VPS.

### B.4 Jalankan permanen dengan systemd (disarankan)

Di VPS, buat user layanan dan folder data:

```bash
sudo useradd --system --no-create-home --shell /usr/sbin/nologin rakit 2>/dev/null || true
sudo mkdir -p /opt/rakit-inbox/data
sudo chown -R rakit:rakit /opt/rakit-inbox
sudo chmod 600 /opt/rakit-inbox/.env
```

Buat file service:

```bash
sudo nano /etc/systemd/system/rakit-inbox.service
```

Isi (sesuaikan path `node` dengan hasil `which node`):

```ini
[Unit]
Description=rakit-inbox (brief API + admin)
After=network.target

[Service]
WorkingDirectory=/opt/rakit-inbox
ExecStart=/usr/bin/node --env-file=.env server/vps.mjs
Restart=always
RestartSec=3
User=rakit

[Install]
WantedBy=multi-user.target
```

Aktifkan:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now rakit-inbox
sudo systemctl status rakit-inbox      # harus "active (running)"
journalctl -u rakit-inbox -f           # lihat log (Ctrl+C untuk keluar)
```

Uji lagi: `curl http://127.0.0.1:8787/`.

**Alternatif pm2** (jika tidak memakai systemd):

```bash
sudo npm install -g pm2
cd /opt/rakit-inbox
pm2 start server/vps.mjs --name rakit-inbox --node-args="--env-file=.env"
pm2 save
pm2 startup        # jalankan perintah yang ditampilkan
```

### B.5 Pasang nginx + HTTPS (agar bisa diakses dari internet)

1. Arahkan DNS: buat record **A** `api.iamiqbal.web.id` → IP VPS. Tunggu propagasi (`ping api.iamiqbal.web.id`).

2. Pasang nginx & certbot:

```bash
sudo apt update
sudo apt install -y nginx certbot python3-certbot-nginx
```

3. Buat konfigurasi situs:

```bash
sudo nano /etc/nginx/sites-available/api.iamiqbal.web.id
```

Isi:

```nginx
server {
    listen 80;
    server_name api.iamiqbal.web.id;

    location / {
        proxy_pass http://127.0.0.1:8787;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        # timpa header agar IP asli klien tidak bisa dipalsukan
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header CF-Connecting-IP $remote_addr;
    }
}
```

4. Aktifkan & pasang sertifikat HTTPS:

```bash
sudo ln -s /etc/nginx/sites-available/api.iamiqbal.web.id /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d api.iamiqbal.web.id
```

Certbot otomatis mengubah konfigurasi ke HTTPS dan memperpanjang sertifikat.

5. Firewall (jika memakai UFW):

```bash
sudo ufw allow 'Nginx Full'
sudo ufw allow OpenSSH
sudo ufw enable
```

Jangan buka port 8787 ke publik — cukup diakses nginx di mesin yang sama (`HOST=127.0.0.1` di `.env`).

6. Uji dari komputer lokal:

```
https://api.iamiqbal.web.id/            -> {"ok":true,...}
https://api.iamiqbal.web.id/admin       -> halaman login admin
```

### B.6 Update kode / ganti password

- **Ganti password / variabel**: edit `/opt/rakit-inbox/.env`, lalu `sudo systemctl restart rakit-inbox`.
- **Update kode**: unggah ulang folder dari komputer lokal tanpa menimpa `data/` dan `.env`:

  ```bash
  rsync -av --exclude node_modules --exclude .wrangler --exclude data --exclude .env worker/ user@IP_VPS:/opt/rakit-inbox/
  ```

  Lalu jalankan `sudo systemctl restart rakit-inbox`. Database di `data/` tidak tersentuh.

### B.7 Backup data

Semua data ada di `data/rakit-inbox.db` (plus `-wal`/`-shm` saat server berjalan).

```bash
sudo systemctl stop rakit-inbox
sudo cp -a /opt/rakit-inbox/data /backup/rakit-inbox-$(date +%F)
sudo systemctl start rakit-inbox
```

Salin folder backup ke luar VPS secara berkala (mis. `scp`, rclone, atau penyimpanan objek).

### B.8 Troubleshooting VPS

| Gejala | Penyebab & solusi |
|---|---|
| `ADMIN_USER dan ADMIN_PASS wajib diisi` | `.env` tidak terbaca. Pastikan menjalankan `npm run vps` dari `/opt/rakit-inbox`, atau pakai `node --env-file=.env server/vps.mjs`. |
| `ADMIN_PASS minimal 8 karakter` | Perpanjang `ADMIN_PASS` di `.env`. |
| `EADDRINUSE` port 8787 | Ada proses lain di port itu, atau service lama masih jalan. Cek `sudo ss -ltnp \| grep 8787`, hentikan prosesnya atau ubah `PORT` di `.env` (dan di nginx). |
| `EACCES` saat menulis database | User layanan tidak punya izin ke folder `data/`. Jalankan `sudo chown -R rakit:rakit /opt/rakit-inbox`. |
| nginx 502 Bad Gateway | Service mati atau `HOST`/`PORT` tidak cocok. Cek `sudo systemctl status rakit-inbox` dan `journalctl -u rakit-inbox -n 50`. |
| Login berhasil tapi kembali ke halaman login | Cookie `Secure` tidak terkirim karena situs diakses lewat HTTP polos. Pastikan memakai `https://` (certbot sudah terpasang) dan nginx mengirim `X-Forwarded-Proto $scheme`. |
| `node:sqlite` tidak ditemukan | Node di VPS lebih lama dari 22.5. Pasang Node 24 (lihat B.0). |
| "Terlalu banyak percobaan login" | Batas 10 percobaan gagal / 15 menit per IP. Tunggu 15 menit atau restart service (hitungan disimpan di memori). |
| Formulir situs gagal terkirim (CORS) | Pastikan origin situs ada di `ALLOWED_ORIGIN` `.env` (harus persis, termasuk `https://` dan tanpa garis miring di akhir), lalu restart service. |

---

## C. Tangkap email masuk via Email Routing (khusus Cloudflare)

Selain brief dari formulir situs, Worker bisa menampung **email masuk** ke inbox `/admin` yang sama. Fitur ini hanya tersedia di jalur **Cloudflare Worker** (tidak berjalan di VPS).

Alurnya: pengunjung mengirim email ke alamat domain (mis. `admin@iamiqbal.web.id`) → aturan **Email Routing** meneruskan ke Worker `rakit-inbox` → Worker membaca isi email (pakai pustaka `postal-mime`) → disimpan ke tabel `messages` dengan label **Email masuk**, subjek, dan alamat pengirim sebagai kontak. Di `/admin` tampil seperti brief biasa, lengkap dengan tombol **Balas via email**.

Yang disimpan: nama & alamat pengirim, subjek, isi teks email, alamat tujuan, waktu masuk. **Lampiran tidak disimpan** — hanya nama berkasnya yang dicantumkan di isi pesan.

### C.0 Prasyarat

- Domain `iamiqbal.web.id` memakai **nameserver Cloudflare** (record DNS boleh *DNS only* / awan abu-abu — Email Routing tetap jalan). Kalau nameserver bukan Cloudflare, Email Routing tidak bisa diaktifkan.
- Worker sudah di-deploy dengan kode terbaru (`npm run deploy`) — pastikan `src/index.js` sudah berisi handler `email()`.
- Migrasi kolom `subject` sudah dijalankan:

  ```bash
  npm run db:migrate
  ```

  (Jika database lokal juga ingin ikut: `npm run db:migrate:local`.)

### C.1 Aktifkan Email Routing

1. Cloudflare Dashboard → pilih domain `iamiqbal.web.id` → menu **Email** → **Email Routing**.
2. Klik **Get started** / **Enable Email Routing**.
3. Tambahkan **destination address** (email pribadi Anda, mis. Gmail) lalu klik link verifikasi yang dikirim Cloudflare.
4. Saat diminta menambahkan DNS record, biarkan Cloudflare menambahkan record **MX** dan **TXT (SPF)**. Jika sebelumnya sudah ada MX lain di domain itu, hapus agar email tidak salah arah.

### C.2 Arahkan email ke Worker

Di **Email Routing → Routing rules**:

- **Catch-all address** (menangkap semua alamat di domain, mis. `admin@`, `halo@`, dst.) → **Edit** → Action: **Send to a Worker** → Worker: `rakit-inbox` → **Save**.
- Atau, bila hanya ingin alamat tertentu: **Custom addresses** → **Create address** → `admin@iamiqbal.web.id` → Action: **Send to a Worker** → `rakit-inbox`.

> Jika memakai *Catch-all*, semua email ke alamat apa pun di `@iamiqbal.web.id` ikut masuk inbox. Batasi daftar tujuan yang diterima dengan `EMAIL_ALLOWED_TO` (bagian C.3) bila perlu.

**Alternatif: atur lewat `wrangler.toml` (tanpa dashboard).** Wrangler 4.113+ bisa membuat/menyelaraskan routing rule otomatis saat deploy. Tambahkan di `wrangler.toml` (bagian atas, bukan di dalam `[vars]`):

```toml
# satu atau beberapa alamat
addresses = ["admin@iamiqbal.web.id", "halo@iamiqbal.web.id"]
# atau tangkap semua alamat di domain (khusus apex, bukan subdomain):
# addresses = ["*@iamiqbal.web.id"]
```

Lalu jalankan `npm run deploy`. Wrangler akan menampilkan rencana perubahan rule; jika ada rule lama dengan pengaturan sama, Wrangler menawarkan untuk mengambil alih (ketik `y`). Jika `addresses` tidak ditulis, Wrangler tidak mengubah rule apa pun. Jangan menulis `addresses = []` karena itu akan menghapus semua rule yang dikelola Worker ini.

**Jika dashboard menolak dengan pesan `A routing rule with these settings already exists`** padahal daftar rule terlihat kosong: rule dengan pengaturan itu sebenarnya sudah ada di sisi Cloudflare. Cek lewat API (butuh Zone ID dari halaman Overview domain dan API Token dengan izin *Zone → Email Routing Rules: Edit* + *Zone: Read*):

```powershell
$env:CF_TOKEN = "token-anda"
$zone = "zone-id-anda"
curl.exe -s "https://api.cloudflare.com/client/v4/zones/$zone/email/routing/rules" -H "Authorization: Bearer $env:CF_TOKEN"
curl.exe -s "https://api.cloudflare.com/client/v4/zones/$zone/email/routing/rules/catch_all" -H "Authorization: Bearer $env:CF_TOKEN"
```

Rule yang sudah ada (termasuk catch-all atau rule nonaktif) akan muncul di JSON. Kalau memang sudah mengarah ke Worker `rakit-inbox`, tidak perlu dibuat lagi — langsung uji dengan mengirim email. Kalau ingin dihapus, ambil `id` rule lalu:

```powershell
curl.exe -s -X DELETE "https://api.cloudflare.com/client/v4/zones/$zone/email/routing/rules/<RULE_ID>" -H "Authorization: Bearer $env:CF_TOKEN"
```

Cara paling rapi: pakai `addresses` di `wrangler.toml` di atas agar Wrangler yang menyelaraskan rule yang ada.

### C.3 Opsional: batasi tujuan / teruskan salinan

Tambahkan ke `wrangler.toml` bagian `[vars]`, lalu `npm run deploy`:

```toml
[vars]
ALLOWED_ORIGIN = "https://iamiqbal.web.id,https://www.iamiqbal.web.id"
# Hanya alamat tujuan ini yang disimpan ke inbox (pisahkan koma, huruf kecil). Hapus baris = semua diterima.
EMAIL_ALLOWED_TO = "admin@iamiqbal.web.id"
# Teruskan salinan email ke alamat ini (harus sudah terverifikasi sebagai destination di Email Routing).
# Kosongkan / hapus baris bila tidak perlu.
EMAIL_FORWARD_TO = "email-pribadi-anda@gmail.com"
```

Dengan `EMAIL_FORWARD_TO`, email tetap masuk ke inbox pribadi Anda sekaligus tercatat di `/admin`. Tanpa itu, email hanya tersimpan di `/admin`.

### C.4 Uji coba

**Di Cloudflare (setelah `npm run deploy`):**

1. Kirim email dari akun lain ke `admin@iamiqbal.web.id` dengan subjek dan isi bebas.
2. Buka `https://rakit-inbox.webcracking.workers.dev/admin` (atau domain backend Anda).
3. Email muncul di daftar dengan label **Email masuk**, nama pengirim sebagai judul, subjek di baris cuplikan, dan tombol **Balas via email** di detail. Bagian **Sumber** menampilkan `email → admin@iamiqbal.web.id`.
4. Pantau log: `npm run tail` → cari baris `rakit-inbox email: tersimpan #...`.

**Uji lokal dengan `wrangler dev` (endpoint uji email bawaan Wrangler):**

```bash
npm run db:migrate:local
npm run dev
```

Di terminal lain, siapkan berkas `sample.eml` (wajib ada header `Message-ID`, `From`, `To`, `Subject`):

```eml
From: Budi <budi@example.com>
To: admin@iamiqbal.web.id
Subject: Permintaan pembuatan website toko
Message-ID: <test-001@example.com>
MIME-Version: 1.0
Content-Type: text/plain; charset="UTF-8"

Halo, saya mau membuat website toko online.
```

Lalu kirim ke server lokal:

```powershell
# PowerShell
curl.exe -X POST "http://127.0.0.1:8787/cdn-cgi/handler/email?from=budi@example.com&to=admin@iamiqbal.web.id" -H "content-type: message/rfc822" --data-binary "@sample.eml"

# Linux / macOS / Git Bash (sama, cukup ganti curl.exe -> curl)
```

Buka `http://127.0.0.1:8787/admin` untuk melihat hasilnya.

### C.5 Batasan

| Hal | Keterangan |
|---|---|
| Ukuran email | Maksimal 20 MB (di atas itu ditolak otomatis; batas Cloudflare 25 MiB). |
| Lampiran | Tidak disimpan. Hanya nama berkas + jumlahnya yang ditulis di isi pesan. Minta pengirim mengirim link (Google Drive/Dropbox) atau pakai `EMAIL_FORWARD_TO` untuk menerima lampirannya. |
| Email HTML saja | Diubah otomatis menjadi teks biasa agar mudah dibaca di inbox. |
| Rate limit | Maksimal 40 email per pengirim per 10 menit; lebih dari itu ditolak. |
| Alamat tujuan | Semua alamat di domain ikut tertangkap bila memakai Catch-all. Batasi lewat `EMAIL_ALLOWED_TO`. |
| VPS | Tidak didukung — handler email hanya jalan di Cloudflare Worker. |

### C.6 Troubleshooting email

| Gejala | Penyebab & solusi |
|---|---|
| Email dikirim tapi tidak muncul di `/admin` | Pastikan Worker sudah di-deploy ulang (`npm run deploy`), aturan routing berstatus **Send to a Worker** → `rakit-inbox`, dan domain memakai nameserver Cloudflare. Cek log `npm run tail`. |
| Balasan **Mail Delivery Subsystem — Address not found** (550 5.1.1) | Email ditolak MX Cloudflare sebelum sampai ke Worker: tidak ada rule aktif yang cocok. Pastikan **Catch-all rule** di dashboard (Compute → Email Service → Email Routing → Routing Rules) berstatus **Active** dengan Action *Send to a Worker* → `rakit-inbox`, atau rule alamat kustom untuk alamat tujuan tersebut ada dan aktif. Jika memakai `addresses` di `wrangler.toml`, pastikan `npm run deploy` benar-benar selesai (konfirmasi takeover dijawab `y`) lalu cek lewat API `email/routing/rules/catch_all` bahwa `enabled: true` dan action `worker` → `rakit-inbox`. Kirim ke alamat apex (`admin@iamiqbal.web.id`, bukan `@www.iamiqbal.web.id` atau subdomain lain). Cek `npm run tail`: jika tidak ada log `rakit-inbox email:` sama sekali, email berhenti di routing, bukan di Worker. |
| Log menampilkan error kolom `subject` | Migrasi belum dijalankan: `npm run db:migrate` lalu kirim ulang email. Worker tetap menyimpan email tanpa kolom subject sebagai cadangan, tapi sebaiknya migrasi tetap dijalankan. |
| Email ditolak / bounce | Alamat tujuan tidak ada di `EMAIL_ALLOWED_TO`, ukuran > 20 MB, atau pengirim melebihi 40 email / 10 menit. |
| Ingin salinan di Gmail | Isi `EMAIL_FORWARD_TO` dengan alamat yang sudah terverifikasi di Email Routing, lalu deploy ulang. |
| Lampiran tidak ada di detail | Memang tidak disimpan. Hanya nama berkas yang dicatat; gunakan `EMAIL_FORWARD_TO` atau minta pengirim mengirim link. |

---

## Sambungkan formulir situs ke backend

Setelah backend punya alamat publik (`https://rakit-inbox.<subdomain>.workers.dev` atau `https://api.iamiqbal.web.id`):

1. Buka `index.html` di root proyek.
2. Cari baris formulir brief:

   ```html
   <form class="brief reveal" id="briefForm" data-endpoint="" novalidate>
   ```

3. Isi `data-endpoint` dengan URL `/api/brief`:

   ```html
   <form class="brief reveal" id="briefForm" data-endpoint="https://api.iamiqbal.web.id/api/brief" novalidate>
   ```

4. Unggah ulang situs ke hosting (GitHub Pages / Netlify / Cloudflare Pages, dsb).
5. Uji: buka situs, isi formulir "Kirim brief singkat", kirim → muncul pesan *"Terima kasih! Brief Anda sudah masuk ke inbox saya."* → buka `/admin` dan lihat brief baru berstatus **Belum dibaca**.

Selama `data-endpoint` masih kosong, formulir otomatis memakai cadangan `mailto:` (membuka aplikasi email pengunjung).

**Cek kepemilikan domain / CORS:** `https://iamiqbal.web.id` dan `https://www.iamiqbal.web.id` sudah ada di `ALLOWED_ORIGIN` pada `wrangler.toml` (jalur Cloudflare) dan `.env` (jalur VPS). Kalau situs juga dibuka dari domain lain, tambahkan origin itu ke daftar (pisahkan koma; atau `*` untuk semua — tidak disarankan).

---

## Ringkasan cepat

### Cloudflare Worker

```bash
cd worker
npm install
npx wrangler login
npm run db:create                     # salin database_id ke wrangler.toml
npm run db:migrate
npx wrangler secret put ADMIN_USER
npx wrangler secret put ADMIN_PASS
npx wrangler secret put SESSION_SECRET
npx wrangler secret put IP_SALT
npm run deploy
# -> isi data-endpoint di index.html dengan https://<worker-url>/api/brief
```

### VPS

```bash
# lokal
scp -r worker/ user@IP_VPS:/opt/rakit-inbox

# di VPS
cd /opt/rakit-inbox
nano .env                             # ADMIN_USER, ADMIN_PASS, SESSION_SECRET, dll.
npm run vps                           # uji: curl http://127.0.0.1:8787/
# lalu pasang systemd (B.4) + nginx & certbot (B.5)
# -> isi data-endpoint di index.html dengan https://api.iamiqbal.web.id/api/brief
```

## Daftar periksa akhir

- [ ] `GET /` backend membalas `{"ok":true,"service":"rakit-inbox","admin":"/admin"}`
- [ ] `https://<backend>/admin` bisa login dengan `ADMIN_USER` / `ADMIN_PASS`
- [ ] Kirim brief dari situs → masuk ke inbox sebagai **Belum dibaca**
- [ ] Buka brief → otomatis jadi **Sudah dibaca**; tombol tandai & hapus bekerja
- [ ] `data-endpoint` di `index.html` sudah diisi URL backend dan situs sudah diunggah ulang
- [ ] `.env` tidak ikut ter-commit / terbagikan; `ADMIN_PASS` sudah diganti jika perlu
- [ ] (VPS) `data/rakit-inbox.db` masuk jadwal backup
- [ ] (Cloudflare, opsional) Email ke domain masuk ke inbox `/admin` dengan label **Email masuk** dan subjeknya (bagian C)
