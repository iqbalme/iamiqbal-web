# Panduan Install & Deploy Situs ke GitHub Pages

Panduan langkah demi langkah mengunggah situs statis ini (`iamiqbal.web.id`) ke **GitHub Pages** — gratis, HTTPS otomatis, tanpa server.

> Backend formulir brief (`worker/`) di-deploy **terpisah** — lihat [`worker/guide.md`](worker/guide.md) untuk Cloudflare Worker atau VPS. Setelah backend punya URL publik, sambungkan lewat atribut `data-endpoint` di `index.html` (langkah 6 di bawah).

---

## 0. Prasyarat

- Akun GitHub (gratis).
- Git terpasang di komputer. Cek:

  ```bash
  git --version
  ```

  Kalau belum ada, pasang dari <https://git-scm.com/downloads>.
- Folder proyek ini berada di komputer Anda (semua perintah dijalankan dari folder root proyek, yang berisi `index.html`, `assets/`, `CNAME`, dst.).

**Isi penting folder root yang akan diunggah:**

```
.
├── index.html
├── 404.html
├── assets/            # css, js, img (32 SVG)
├── CNAME              # iamiqbal.web.id
├── robots.txt
├── sitemap.xml
├── .nojekyll          # agar semua berkas dilayani apa adanya
├── worker/            # backend (kode ikut di repo; .env TIDAK ikut)
├── README.md
├── guide.md           # panduan ini
└── worker/guide.md
```

> **Aman untuk repo publik:** `worker/.gitignore` sudah mengecualikan `.env`, `.dev.vars`, `data/`, dan `node_modules/`, jadi kredensial admin tidak akan ikut ter-push. Tetap cek `git status` sebelum commit pertama (langkah 1).

---

## 1. Inisialisasi Git di folder proyek

Jalankan dari folder root proyek:

```bash
git init -b main
```

Atur identitas Git bila belum pernah (cukup sekali per komputer):

```bash
git config --global user.name "Nama Anda"
git config --global user.email "email-anda@example.com"
```

Periksa daftar berkas yang akan di-commit — pastikan **`worker/.env` tidak muncul**:

```bash
git add .
git status
```

Jika `.env` atau `data/` ikut muncul, hentikan dan periksa `worker/.gitignore` dulu. Jika sudah aman:

```bash
git commit -m "Situs iamiqbal.web.id"
```

---

## 2. Buat repository di GitHub

### Cara A — lewat browser (paling mudah)

1. Buka <https://github.com/new>.
2. **Repository name:** mis. `iamiqbal` (bebas).
3. Pilih **Public** (wajib untuk GitHub Pages di paket gratis).
4. **Jangan** centang "Add a README file", ".gitignore", atau license — repo harus kosong.
5. Klik **Create repository**.

### Cara B — lewat GitHub CLI (opsional)

```bash
gh repo create iamiqbal --public --source=. --remote=origin --push
```

Jika memakai Cara B, langkah 3 di bawah tinggal melewati bagian `remote add` / `push`.

---

## 3. Push ke GitHub

Hubungkan folder lokal ke repo (ganti `<username>` dengan username GitHub Anda):

```bash
git remote add origin https://github.com/<username>/iamiqbal.git
git push -u origin main
```

Saat diminta login:

- **Windows / macOS:** biasanya muncul jendela *Git Credential Manager* / browser → login GitHub → izinkan.
- **Linux / terminal tanpa GUI:** gunakan **Personal Access Token** sebagai password. Buat di GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens (akses repo yang dituju, izin *Contents: Read and write*).
- Alternatif: pakai SSH (`git@github.com:<username>/iamiqbal.git`) bila sudah memasang SSH key.

Setelah berhasil, refresh halaman repo di GitHub — semua berkas muncul.

---

## 4. Aktifkan GitHub Pages

1. Di halaman repo, klik **Settings**.
2. Sidebar kiri: **Pages**.
3. Bagian **Build and deployment**:
   - **Source:** `Deploy from a branch`
   - **Branch:** `main` → folder `/ (root)` → klik **Save**.
4. Tunggu 1–3 menit. Di bagian atas halaman Pages akan muncul:

   ```
   Your site is live at https://<username>.github.io/iamiqbal/
   ```

5. Buka URL itu — situs sudah tampil (sementara tanpa domain kustom).

> Setiap kali Anda `git push` ke branch `main`, GitHub Pages otomatis membangun ulang situs (± 1 menit). Pantau di tab **Actions** repo.

---

## 5. Pasang domain kustom `iamiqbal.web.id`

Berkas `CNAME` di root sudah berisi `iamiqbal.web.id`, jadi tinggal mengatur DNS dan pengaturan di GitHub.

### 5.1 Atur DNS di penyedia domain

Buka panel DNS domain `iamiqbal.web.id` (Cloudflare, Namecheap, Niagahoster, Rumahweb, dsb.), lalu buat record berikut:

| Jenis | Nama / Host | Nilai / Target | Keterangan |
|---|---|---|---|
| `A` | `@` (apex) | `185.199.108.153` | wajib |
| `A` | `@` (apex) | `185.199.109.153` | wajib |
| `A` | `@` (apex) | `185.199.110.153` | wajib |
| `A` | `@` (apex) | `185.199.111.153` | wajib |
| `AAAA` | `@` (apex) | `2606:50c0:8000::153` | opsional (IPv6) |
| `AAAA` | `@` (apex) | `2606:50c0:8001::153` | opsional |
| `AAAA` | `@` (apex) | `2606:50c0:8002::153` | opsional |
| `AAAA` | `@` (apex) | `2606:50c0:8003::153` | opsional |
| `CNAME` | `www` | `<username>.github.io` | agar `www.iamiqbal.web.id` redirect ke apex |

Catatan:
- Hapus record lama yang menunjuk `@` atau `www` ke hosting lain (parkir domain, redirect, dll.).
- Jika memakai **Cloudflare DNS**, aktifkan mode **DNS only (awan abu-abu)** untuk record-record ini, jangan *Proxied (awan oranye)* — GitHub Pages butuh melihat IP langsung untuk menerbitkan sertifikat HTTPS.
- Jangan memakai record wildcard `*`.

### 5.2 Isi custom domain di GitHub

1. Repo → **Settings** → **Pages** → **Custom domain**.
2. Ketik `iamiqbal.web.id` → **Save**.
3. GitHub akan mengecek DNS. Status awal bisa *DNS check unsuccessful* — tunggu propagasi (biasanya beberapa menit, maksimal 24 jam), lalu klik **Check again**.

Karena `CNAME` sudah ada di repo, GitHub akan mendeteksinya; jika GitHub membuat commit tambahan yang mengubah `CNAME`, lakukan `git pull` di komputer lokal sebelum push berikutnya.

### 5.3 Aktifkan HTTPS

Setelah DNS terverifikasi, centang **Enforce HTTPS** di Settings → Pages. Sertifikat biasanya terbit dalam beberapa menit hingga 24 jam.

Situs bisa dibuka di:

- `https://iamiqbal.web.id`
- `https://www.iamiqbal.web.id` (otomatis redirect ke apex)

### 5.4 Verifikasi DNS (opsional)

```bash
# Linux / macOS / Git Bash
dig iamiqbal.web.id +noall +answer -t A
dig www.iamiqbal.web.id +nostats +nocomments +nocmd

# Windows PowerShell
Resolve-DnsName iamiqbal.web.id -Type A
Resolve-DnsName www.iamiqbal.web.id
```

Hasil `A` harus menunjuk ke empat IP GitHub Pages di atas.

---

## 6. Sambungkan formulir "Kirim brief singkat" ke backend

Tanpa langkah ini, formulir memakai cadangan `mailto:` (membuka aplikasi email pengunjung) dan belum masuk ke inbox admin.

1. Deploy backend `worker/` terlebih dahulu — pilih salah satu:
   - **Cloudflare Worker** (gratis) atau **VPS** → ikuti [`worker/guide.md`](worker/guide.md).
2. Setelah dapat URL publik, mis. `https://api.iamiqbal.web.id` atau `https://rakit-inbox.<subdomain>.workers.dev`, buka `index.html` dan cari:

   ```html
   <form class="brief reveal" id="briefForm" data-endpoint="" novalidate>
   ```

3. Isi `data-endpoint` dengan URL `/api/brief`:

   ```html
   <form class="brief reveal" id="briefForm" data-endpoint="https://api.iamiqbal.web.id/api/brief" novalidate>
   ```

4. Commit & push:

   ```bash
   git add index.html
   git commit -m "Sambungkan formulir brief ke backend"
   git push
   ```

5. Tunggu ± 1 menit, buka `https://iamiqbal.web.id` (hard refresh: `Ctrl+F5` / `Cmd+Shift+R`), isi formulir, kirim → muncul pesan *"Terima kasih! Brief Anda sudah masuk ke inbox saya."* → cek inbox di `https://<alamat-backend>/admin`.

Pastikan origin situs (`https://iamiqbal.web.id` dan `https://www.iamiqbal.web.id`) ada di `ALLOWED_ORIGIN` backend agar tidak terkena blokir CORS.

---

## 7. Update situs di kemudian hari

Setelah mengedit `index.html`, CSS, JS, atau gambar:

```bash
git add .
git commit -m "Update konten"
git push
```

GitHub Pages otomatis membangun ulang dalam ± 1 menit. Jika perubahan belum terlihat, tunggu sebentar lalu hard refresh browser (cache CSS/JS kadang tersimpan).

Melihat riwayat deploy: tab **Actions** → workflow *pages build and deployment*.

---

## 8. (Opsional) Deploy lewat GitHub Actions

Cara bawaan (branch `main` → `/ (root)`) sudah cukup untuk situs ini. Jika ingin kontrol lebih (mis. build step), gunakan workflow Actions. Buat `.github/workflows/pages.yml`:

```yaml
name: Deploy ke GitHub Pages

on:
  push:
    branches: [main]

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: true

jobs:
  deploy:
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - uses: actions/checkout@v4
      - uses: actions/configure-pages@v5
      - uses: actions/upload-pages-artifact@v3
        with:
          path: .
      - id: deployment
        uses: actions/deploy-pages@v4
```

Lalu di **Settings → Pages → Source** pilih **GitHub Actions**. Catatan: pada mode Actions, GitHub memakai pengaturan **Custom domain** di Settings → Pages (berkas `CNAME` diabaikan, tapi tidak perlu dihapus).

---

## 9. Troubleshooting

| Gejala | Penyebab & solusi |
|---|---|
| Repo tidak ditemukan saat `git push` (404) | Cek `git remote -v`; pastikan username/nama repo benar dan repo sudah dibuat di GitHub. |
| `Authentication failed` saat push | Gunakan Personal Access Token sebagai password (HTTPS), atau SSH key, atau login lewat Git Credential Manager. |
| Halaman Pages 404 | Pastikan Settings → Pages → Source `Deploy from a branch`, branch `main`, folder `/ (root)`. Cek tab **Actions** apakah deploy sukses. Tunggu 1–3 menit setelah push pertama. |
| Situs jalan di `*.github.io` tapi domain kustom belum | DNS belum terpropagasi atau record salah. Cek dengan `dig`/`Resolve-DnsName`; pastikan memakai IP GitHub Pages di atas dan bukan mode *Proxied* Cloudflare. Lalu klik **Check again** di Settings → Pages. |
| "Domain is already in use" / domain taken | Domain masih terpasang di repo GitHub lain. Lepas dari repo lama (Settings → Pages → Custom domain → Remove) atau dari organisasi lain, lalu pasang lagi. |
| Opsi **Enforce HTTPS** tidak bisa dicentang / abu-abu | Sertifikat belum terbit. Tunggu beberapa menit–24 jam setelah DNS benar. Pastikan record `www` tidak menunjuk ke apex. |
| **Cloudflare error 526 "Invalid SSL certificate"** | DNS domain masih **Proxied (awan oranye)** sehingga Cloudflare meneruskan request ke GitHub Pages dengan mode *Full (strict)*, padahal sertifikat origin (GitHub) tidak valid untuk domain itu. GitHub Pages tidak mendukung berada di belakang proxy Cloudflare. Ubah record `@` dan `www` menjadi **DNS only (awan abu-abu)** yang menunjuk IP GitHub Pages, lalu tunggu GitHub menerbitkan sertifikat dan aktifkan **Enforce HTTPS**. |
| CSS/JS/gambar tidak muncul setelah deploy | Pastikan path relatif (`assets/...`) tidak diubah; cek tab Network browser. Jika baru push, tunggu build Actions selesai lalu hard refresh. |
| Formulir membuka aplikasi email, bukan mengirim ke inbox | `data-endpoint` di `index.html` masih kosong (atau URL backend salah). Ikuti langkah 6. |
| Formulir gagal dengan pesan error + tautan WhatsApp | Backend mati, URL salah, atau origin situs belum ada di `ALLOWED_ORIGIN` backend. Cek `GET https://<alamat-backend>/` dan log backend. |
| `worker/.env` tidak sengaja ter-commit | Segera hapus dari repo (`git rm --cached worker/.env`), commit, push, lalu **ganti** `ADMIN_PASS`, `SESSION_SECRET`, `IP_SALT` dan deploy ulang backend. |

---

## 10. Daftar periksa akhir

- [ ] Repo GitHub berisi `index.html`, `assets/`, `CNAME`, `.nojekyll`, `robots.txt`, `sitemap.xml` (dan `worker/` tanpa `.env`)
- [ ] GitHub Pages aktif dari branch `main` / `/ (root)`
- [ ] `https://iamiqbal.web.id` terbuka dengan HTTPS dan **Enforce HTTPS** tercentang
- [ ] `https://www.iamiqbal.web.id` redirect ke `https://iamiqbal.web.id`
- [ ] Email kontak tampil `admin@iamiqbal.web.id`, WhatsApp `+62 856-9657-5792`
- [ ] Formulir "Kirim brief singkat" terkirim → masuk ke inbox `/admin` backend
- [ ] Setelah update konten: `git add . && git commit && git push` → situs terbarui otomatis
