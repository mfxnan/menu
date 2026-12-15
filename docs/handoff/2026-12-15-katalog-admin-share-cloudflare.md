# Handoff Konteks — Web Daftar Menu Rocket Chicken (`mfxnan/menu`)

- **Tanggal:** 2026-12-15
- **Repository:** `mfxnan/menu` (branch aktif: `gh-pages`)
- **Domain Produksi:** `https://menurocketchicken.web.id/`
- **Hosting:** Cloudflare Workers + Workers Static Assets (`wrangler.jsonc` + `worker.js`, auto-deploy dari branch `gh-pages`)

---

## 1. Tujuan & Konteks Awal

Website daftar menu & harga online pribadi yang dikelola supervisor untuk outlet **Rocket Chicken KS Tubun - Rejasari - Purwokerto**, dirancang agar suatu saat mudah dipindah/dikustomisasi penuh jika supervisor pindah ke outlet lain tanpa perlu ubah kode manual.

Ruang lingkup yang dikerjakan sepanjang sesi ini:
1. **Migrasi domain & SEO:** Pindah penuh ke custom domain `https://menurocketchicken.web.id`, pemisahan tabel harga lengkap ke `/daftar-harga`, auto-sync SEO via GitHub Actions, redirect permanen 301 dari `menu.rocketchicken.workers.dev` dan `www.menurocketchicken.web.id`, serta proteksi `noindex` untuk `/admin`.
2. **Panel Admin Statis berbasis GitHub Token:** Menghapus mekanisme import/export JSON manual dan memusatkan seluruh penyimpanan (data menu + upload foto WebP) langsung ke GitHub via Fine-Grained Personal Access Token.
3. **Kustomisasi Penuh Outlet (Multi-Cabang):** Menambahkan pengaturan identitas cabang, foto profil bulat (`320×320`), foto banner hero (`max 1280px`), teks hero (eyebrow/judul/subjudul), kota/provinsi, serta konversi WebP otomatis di browser + upload langsung ke GitHub.
4. **Fitur Share Produk + Dynamic OG Preview (Opsi B):** Menambahkan tombol **Bagikan** di modal detail produk dengan link langsung `/?menu=<slug>` dan injeksi meta tag Open Graph/Twitter dinamis di `worker.js`.
5. **Aktifkan / Nonaktifkan Kategori:** Menambahkan toggle status kategori non-destruktif di `/admin` (`disabled_categories`) yang sinkron ke katalog publik, pencarian, `?menu=`, `/daftar-harga`, Worker OG, dan auto-SEO.
6. **Debugging menyeluruh & pembaruan konten menu:** Perbaikan bug cache browser, overflow mobile, pencarian multi-kata, normalisasi nomor WA, penyimpanan token saat gangguan jaringan, penambahan foto WebP baru, dan pembaruan deskripsi **Murmer 1–4**.

---

## 2. Keputusan Teknis & Desain

- **Arsitektur Tanpa Backend (Static + Edge Worker):**
  - Sumber kebenaran tunggal berada di `data/menu.json` pada branch `gh-pages`.
  - `wrangler.jsonc` menggunakan Workers Static Assets dengan `html_handling: "auto-trailing-slash"`, `not_found_handling: "404-page"`, dan `run_worker_first: ["/*", "!/img/*", "!/css/*", "!/js/*", "!/data/*"]` agar aset statis disajikan langsung oleh edge sementara halaman HTML melewati `worker.js`.
- **Panel Admin Strictly GitHub Token Only:**
  - Sesuai kesepakatan user, tombol manual download/import JSON dihapus permanen. Semua publikasi (`data/menu.json` dan upload foto ke `img/*.webp`) langsung lewat GitHub REST Contents API.
  - Favicon `img/logo.png` dipertahankan universal (tidak dijadikan input upload) karena logo Rocket Chicken berlaku sama di semua outlet; yang bisa diganti di Pengaturan adalah **foto profil bulat** (`logo_image`) dan **foto banner hero** (`hero_image`).
  - Modal edit produk di `/admin` sengaja tidak ditutup saat klik backdrop luar atau tombol `Escape` agar tidak kehilangan input secara tidak sengaja.
- **Caching Aman Anti-Mismatch:**
  - `_headers` menetapkan `Cache-Control: public, max-age=0, must-revalidate` untuk `/css/*`, `/js/*`, `/data/*`, dan `/admin`, serta menambahkan query cache-buster `?v=20261205e` di HTML untuk mencegah browser memuat kombinasi HTML baru + JS lama.
- **Share Link & Dynamic Product OG (Opsi B):**
  - Saat produk dibuka di modal, URL disinkronkan via `history.replaceState` ke `/?menu=<slug>` (tidak mengotori tombol Back browser) dan kembali bersih ke `/` saat modal ditutup.
  - Tombol **Bagikan** memakai Web Share API (`navigator.share`) di HP, dengan fallback salin ke clipboard + toast di desktop.
  - `worker.js` hanya menyuntikkan `og:*`, `twitter:*`, `<title>`, dan `description` produk ketika request masuk ke `/` dengan `?menu=<slug>`, sambil **tetap mempertahankan** `<link rel="canonical" href="https://menurocketchicken.web.id/">` agar tidak menimbulkan duplikasi SEO. Header `etag` dan `content-length` dihapus pada respons dinamis tersebut.
- **Nonaktifkan Kategori Non-Destruktif (`disabled_categories`):**
  - Disimpan di array opsional `disabled_categories: []` pada `data/menu.json` agar status `active` masing-masing produk di dalamnya tetap utuh saat kategori dinonaktifkan lalu diaktifkan kembali nanti.
- **Keamanan Aset & Dokumentasi:**
  - Direktori backup gambar di `img/` **tidak boleh dihapus** sembarangan (komitmen sesi).
  - `.assetsignore` mengecualikan `.git`, `.github`, `.assetsignore`, `worker.js`, `wrangler.jsonc`, `scripts`, `docs`, `README.md`, dan `LICENSE` dari publikasi static assets Cloudflare.
- **SSL/TLS Cloudflare:**
  - Edge certificate aktif & valid hingga 4 Mar 2027 (Universal/Google Trust Services, gratis/auto-renew; tidak perlu mengaktifkan Advanced Certificate Manager berbayar). Mode rekomendasi: **Automatic SSL/TLS** atau **Full (Strict)**.

---

## 3. Perubahan & File Terkait

| File | Ringkasan Fungsi & Perubahan di Sesi Ini |
| --- | --- |
| `index.html` | Katalog utama publik, canonical `menurocketchicken.web.id`, JSON-LD auto-sync, tombol **Bagikan** (`#modalShareBtn`) + WA di `#menuModal`, cache-buster `?v=20261205e`. |
| `js/app.js` | Render katalog + Splide carousel, pencarian multi-kata, normalisasi nomor WA (`08...`/`8...` → `62...`), fitur share (`navigator.share` + clipboard fallback), sinkronisasi URL `?menu=<slug>`, deep-link lintas kategori, dan filter `disabled_categories`. |
| `css/style.css` | Tata letak `.modal-actions` agar tombol **Bagikan** & **WA** rapi sejajar di desktop maupun HP (`390px`, `0px` overflow) dan wrap aman di layar kecil (`320px`). |
| `daftar-harga.html` & `js/daftar-harga.js` | Halaman tabel daftar harga lengkap (SEO-friendly, pre-rendered + sinkron live), pencarian multi-kata, filter `disabled_categories`, fix duplikat label jam buka. |
| `admin.html`, `css/admin.css`, `js/admin.js` | Panel admin GitHub-only: CRUD produk & urutan, multi-word search, preview lokal thumbnail pasca-upload (`uploadedPreviewCache`), proteksi token tersimpan saat gangguan jaringan sementara, toggle **Aktifkan/Nonaktifkan kategori**, dan pengaturan lengkap identitas + upload WebP (profil, hero, produk). |
| `worker.js` & `wrangler.jsonc` | Cloudflare Worker: redirect HTTP 301 `*.workers.dev` & `www.` → `menurocketchicken.web.id` (termasuk query `?menu=`), security headers, `X-Robots-Tag: noindex, nofollow` untuk `/admin`, serta injeksi OG/Twitter dinamis produk yang menghormati `disabled_categories`. |
| `scripts/sync-seo.mjs` & `.github/workflows/sync-seo.yml` | Sinkronisasi otomatis `index.html`, `daftar-harga.html`, JSON-LD (`WebSite`, `FastFoodRestaurant`, `Menu`, `FAQPage`, `BreadcrumbList`), dan `sitemap.xml` setiap kali `data/menu.json` berubah. Mendukung `disabled_categories`, normalisasi nomor `8...`, dan regex replacer aman `\$`. |
| `data/menu.json` | Dataset menu & konfigurasi outlet terbaru (termasuk 4 menu Bundling, foto WebP Es Teh Jumbo & Nasi Daun Jeruk, serta pembaruan deskripsi Take Away & S-Tee untuk Murmer 1–4). |
| `img/*.webp`, `img/apple-touch-icon.png`, `img/icon-192.png` | Seluruh menu aktif kini memiliki foto WebP (ukuran terbesar ~84 KB, aman batas OG WhatsApp 300 KB) + ikon PWA/Apple Touch. |
| `404.html`, `robots.txt`, `sitemap.xml`, `site.webmanifest`, `_headers`, `.assetsignore`, `google11d8c2bf819a3a31.html` | Infrastruktur SEO, PWA, verifikasi Google Search Console, cache/security headers, dan filter aset Cloudflare. |
| `README.md` & `img/README.md` | Dokumentasi proyek & panduan aset gambar yang sudah diselaraskan (catatan: dibuat sebelum fitur Share & toggle kategori ditambahkan). |

---

## 4. Status Terakhir

### Sudah Selesai & Terverifikasi
- **Branch `gh-pages` bersih & sinkron** dengan `origin/gh-pages` (HEAD sebelum handoff: `aef226b`).
- **Live production (`https://menurocketchicken.web.id/`) terverifikasi normal:**
  - Semua endpoint publik (`/`, `/?menu=...`, `/daftar-harga`, `/admin`, `404`, `robots.txt`, `sitemap.xml`, `site.webmanifest`) mengembalikan status HTTP sesuai.
  - Redirect 301 dari `www.` dan `menu.rocketchicken.workers.dev` aktif dan meneruskan query `?menu=`.
  - Dynamic OG tags live bekerja (`?menu=bundling-best-seller`, `?menu=milo`, `?menu=nasi-daun-jeruk`), dan fallback aman untuk slug tidak dikenal maupun kategori nonaktif.
  - DNS Cloudflare (`desi.ns.cloudflare.com`, `johnny.ns.cloudflare.com`), IPv4/IPv6, HTTP/2 + HTTP/3, serta SSL Edge Google Trust Services (valid s.d. 4 Mar 2027) semuanya aktif.
- **Pengujian otomatis lulus:**
  - Syntax check (`node --check`) pada semua berkas JS/MJS.
  - Unit test `worker.js` (termasuk `disabled_categories`, redirect 301, `/admin` noindex).
  - Playwright E2E di `1280×900`, `390×844`, dan `320×568`: `0` error console/page, `0` gambar rusak, `0px` horizontal overflow.
- **Titik rollback aman (jika sewaktu-waktu dibutuhkan):**
  - Sebelum fitur Share + Dynamic OG: commit `8b2779c`.
  - Sebelum toggle Aktif/Nonaktif kategori: commit `ba67ed7`.

### Belum Selesai / Catatan Kecil
- **Belum ada bug aktif yang terbuka.**
- `README.md` terakhir diperbarui pada commit `8b2779c` (belum mencantumkan fitur **Tombol Share / Dynamic OG** dan **Toggle Aktif/Nonaktif Kategori** — bisa diperbarui kapan saja di sesi lokal jika diinginkan).
- Akses langsung ke dashboard privat akun Cloudflare (DNS internal, analitik, log Worker) belum terhubung di sesi Remote Agents karena plugin `/cloudflare` hanya berupa skill dokumentasi tanpa token API.

---

## 5. Setup & Cara Menjalankan (Lokal)

### Prasyarat
- **Node.js 22+** (untuk syntax check, unit test `worker.js`, dan menjalankan `scripts/sync-seo.mjs`).
- **Python 3** (opsional, untuk server statis lokal cepat dan/atau Playwright E2E).
- **Wrangler CLI** (opsional jika ingin simulasi Cloudflare Worker penuh atau inspeksi akun lokal via `npx wrangler`).

### Perintah Penting
```bash
# 1. Jalankan server statis lokal sederhana untuk cek UI
python3 -m http.server 8080

# 2. Atau jalankan simulasi Cloudflare Worker + Static Assets lokal
npx wrangler dev

# 3. Validasi sintaks semua skrip JS/MJS
node --check js/app.js && node --check js/admin.js && node --check js/daftar-harga.js && node --check worker.js && node --check scripts/sync-seo.mjs

# 4. Sinkronisasi manual SEO (index.html, daftar-harga.html, sitemap.xml) dari data/menu.json
node scripts/sync-seo.mjs
```

### Konfigurasi & Kredensial (Tanpa Secret di Repo)
- **Admin Panel (`/admin`):** Login menggunakan GitHub Fine-Grained Personal Access Token milik sendiri dengan izin `Contents: Read and write` khusus untuk repo `mfxnan/menu` (disimpan lokal di `localStorage`/`sessionStorage` browser, **jangan pernah commit token ke repo**).
- **Auto-Deploy:** Setiap `git push origin gh-pages` otomatis memicu:
  1. Cloudflare Workers Builds deploy ke `https://menurocketchicken.web.id/`.
  2. GitHub Actions `.github/workflows/sync-seo.yml` saat `data/menu.json` berubah.
- **Akses Cloudflare CLI di Komputer Lokal (opsional):** Jalankan `npx wrangler login` atau atur environment variable lokal `CLOUDFLARE_API_TOKEN` di terminal lokal (jangan simpan di file yang ter-track Git).

---

## 6. Langkah Selanjutnya (Next Steps)

1. **Pull repo di komputer lokal:**
   ```bash
   git pull origin gh-pages
   ```
2. **Verifikasi cepat di perangkat asli (HP):**
   - Coba bagikan 1 link produk (`https://menurocketchicken.web.id/?menu=murmer-3`) ke WhatsApp pribadi untuk memastikan preview foto, harga, dan deskripsi Take Away + S-Tee tampil sesuai.
   - Uji tombol **Nonaktifkan / Aktifkan** kategori di `/admin` → tab **Kategori** jika diperlukan.
3. **(Opsional) Perbarui `README.md`:** Tambahkan dokumentasi singkat tentang fitur Share Link (`/?menu=<slug>` + Dynamic OG di `worker.js`) dan toggle Aktif/Nonaktif kategori (`disabled_categories`).
4. **(Opsional) Hubungkan Wrangler di lokal:** Jika ingin langsung mengecek DNS, Worker logs, atau pengaturan proyek Cloudflare dari terminal lokal, jalankan `npx wrangler login` lalu `npx wrangler whoami` dan `npx wrangler deployments list`.
