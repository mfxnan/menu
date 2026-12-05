# Menu Rocket Chicken (Statis + Panel Admin GitHub)

Website **daftar menu dan harga online** yang **100% statis** (HTML, CSS, JavaScript, dan satu file JSON) untuk Rocket Chicken — saat ini dikonfigurasi untuk **Outlet KS Tubun, Rejasari, Purwokerto** di **[menurocketchicken.web.id](https://menurocketchicken.web.id/)**, dan dirancang agar mudah diubah ke cabang lain langsung dari panel admin saat supervisor pindah outlet.

Seluruh data menu, harga, urutan kategori, teks hero, foto profil/hero, dan kontak outlet tersimpan di [`data/menu.json`](data/menu.json). Situs di-hosting gratis di **Cloudflare Workers Static Assets** (atau **GitHub Pages**) tanpa server backend dan tanpa database berbayar.

---

## Fitur Utama

### Katalog Publik (`/`) & Daftar Harga Lengkap (`/daftar-harga`)
- **100% dari JSON statis:** memuat 112 menu aktif dalam 16 kategori, lengkap dengan foto WebP, deskripsi, dan informasi outlet dari [`data/menu.json`](data/menu.json).
- **Sticky bar kategori & pencarian multi-kata:** bar kategori (carousel Splide melingkar responsif) dan kotak pencarian tetap menempel saat di-scroll, mendukung pencarian multi-kata lintas semua kategori (misalnya `"paket milkshake"` atau `"nasi strips"`).
- **Modal detail & tombol WhatsApp per menu:** klik kartu menu untuk memperbesar foto utuh, melihat deskripsi/harga, dan klik **Tanya menu ini via WA** dengan pesan yang otomatis mencantumkan nama & harga menu.
- **Halaman khusus `/daftar-harga` ([`daftar-harga.html`](daftar-harga.html)):** menampilkan tabel harga lengkap semua kategori dalam satu halaman dengan navigasi lompat kategori, pencarian instan, ramah cetak, pre-rendered HTML untuk crawler Google, sekaligus live-fetch dari `data/menu.json`.
- **Kontak & media sosial fleksibel:** tombol cepat ke **WhatsApp** (otomatis menormalisasi `08...` → `628...`), **Google Maps**, serta **Instagram / TikTok / Facebook** (link kosong otomatis disembunyikan).
- **SEO & performa optimal:**
  - Auto-sync otomatis lewat GitHub Actions ([`.github/workflows/sync-seo.yml`](.github/workflows/sync-seo.yml) + [`scripts/sync-seo.mjs`](scripts/sync-seo.mjs)) setiap kali `data/menu.json` diterbitkan — memperbarui HTML statis `/daftar-harga`, Schema.org JSON-LD (`WebSite`, `FastFoodRestaurant`, `Menu`, `FAQPage`, `BreadcrumbList`), meta tag, teks hero, dan [`sitemap.xml`](sitemap.xml).
  - Redirect **HTTP 301** otomatis dari domain lama (`menu.rocketchicken.workers.dev`) dan `www.menurocketchicken.web.id` ke `menurocketchicken.web.id` melalui [`worker.js`](worker.js).
  - Halaman kustom [`404.html`](404.html), [`site.webmanifest`](site.webmanifest), dan ikon sentuh mobile (`apple-touch-icon.png`, `icon-192.png`).

### Panel Admin Statis (`/admin`)
- **Dashboard modern tanpa backend:** 4 menu utama (**Ringkasan**, **Produk**, **Kategori**, **Pengaturan**), responsif di desktop & HP.
- **Login aman khusus GitHub Fine-Grained Token:**
  - Hanya bisa masuk dengan token yang memiliki izin tulis (`Contents: Read and write`) pada repositori target.
  - Default penyimpanan memakai `sessionStorage` (opsi *Ingat token di browser ini* tidak dicentang secara bawaan) dan token **tidak pernah disimpan ke dalam kode**.
  - Terbit langsung ke GitHub melalui GitHub Contents API — **tanpa** mekanisme impor/ekspor JSON manual.
- **Kelola produk & urutan per kategori (`1..N`):**
  - Edit harga langsung di tabel, atur urutan per kategori menggunakan tombol `[↑] [angka] [↓]`, serta aksi massal (**Aktifkan / Nonaktifkan / Hapus**).
  - Modal Tambah/Edit Produk aman dari klik luar tidak sengaja (hanya tertutup lewat tombol **✕** atau **Batal**), dan dilengkapi tombol **Upload WebP** langsung dari galeri HP/komputer (otomatis crop `800×600` WebP & commit ke `img/`).
- **Kelola kategori:** geser urutan tab kategori (`↑` / `↓`), tambah kategori baru, ubah nama kategori (otomatis memperbarui seluruh produknya), dan hapus kategori kosong.
- **Kustomisasi outlet lengkap (siap pindah cabang):**
  - Ubah nama brand, nama cabang lengkap, nama cabang singkat (SEO), kota/provinsi, alamat, jam buka, WhatsApp, pesan default WA, Google Maps, medsos, serta teks banner hero (**Eyebrow**, **Judul H1**, **Deskripsi**).
  - **Upload & konversi WebP langsung ke GitHub** untuk **Foto Profil Bulat** pojok kiri atas (`320×320` → `img/logo.webp`) dan **Foto Banner Hero** (lebar maks `1280px` → `img/hero.webp`), lengkap dengan pratinjau langsung. Favicon tab browser tetap menggunakan logo Rocket Chicken universal (`img/logo.png`).

---

## Struktur Proyek

```text
.
├── index.html                  # Halaman katalog foto menu utama (+ modal detail & SEO)
├── daftar-harga.html           # Halaman khusus tabel daftar harga lengkap semua kategori
├── admin.html                  # Panel admin statis (login GitHub Token + 4 menu pengelolaan)
├── 404.html                    # Halaman error 404 kustom ramah pengunjung
├── data/
│   └── menu.json               # Database statis menu, harga, urutan kategori, & kustomisasi outlet
├── css/
│   ├── style.css               # Gaya halaman publik (index, daftar-harga, 404)
│   └── admin.css               # Gaya panel admin statis (desktop & mobile)
├── js/
│   ├── app.js                  # Katalog utama, carousel Splide, pencarian multi-kata, modal, WA
│   ├── daftar-harga.js         # Live loader, pencarian instan, & lompat kategori di /daftar-harga
│   └── admin.js                # Autentikasi GitHub Token, editor menu/outlet, & upload WebP
├── img/                        # Aset lokal: foto menu WebP, logo, hero, og-image, & ikon PWA
│   └── README.md               # Panduan spesifikasi & upload aset gambar
├── scripts/
│   └── sync-seo.mjs            # Script Node.js tanpa dependensi untuk sinkronisasi HTML, JSON-LD & sitemap
├── .github/workflows/
│   └── sync-seo.yml            # GitHub Actions auto-sync SEO tiap kali data/menu.json berubah
├── worker.js                   # Cloudflare Worker: redirect 301 domain lama/www & header keamanan
├── wrangler.jsonc              # Konfigurasi Cloudflare Workers Static Assets & 404-page
├── .assetsignore               # Daftar file internal yang tidak ikut diunggah sebagai aset publik
├── _headers                    # Header keamanan, noindex /admin, & cache-control aset statis
├── robots.txt                  # Aturan crawler (blokir /admin & arahkan ke sitemap.xml)
├── sitemap.xml                 # Peta situs (/ dan /daftar-harga) untuk Google Search Console
├── site.webmanifest            # Manifest ikon & tema aplikasi web mobile
├── LICENSE                     # Lisensi proyek
└── README.md                   # Dokumentasi ini
```

---

## Cara Update Harga, Menu, atau Pindah Cabang

1. Buka panel admin: **`https://menurocketchicken.web.id/admin`**.
2. Masuk menggunakan **GitHub Fine-Grained Personal Access Token**.
3. Lakukan perubahan yang diinginkan:
   - **Ubah harga / urutan cepat:** tab **Produk** → ubah kolom **Harga (Rp)** atau klik panah **↑ / ↓** (urutan berlaku di dalam masing-masing kategori).
   - **Tambah / edit produk & foto:** klik **+ Tambah Produk** atau **Edit** → gunakan tombol **Upload WebP** untuk langsung mengunggah foto dari HP/komputer.
   - **Ubah urutan kategori:** tab **Kategori** → klik panah **↑ / ↓**.
   - **Pindah cabang / ganti identitas outlet:** tab **Pengaturan** → ubah nama cabang, cabang singkat SEO, alamat, kota/provinsi, jam buka, WhatsApp, Maps, medsos, teks hero, lalu unggah **Foto Profil Bulat** & **Foto Banner Hero** baru → klik **Simpan Pengaturan Outlet ke Draft**.
4. Klik tombol merah **Terbitkan ke GitHub** di pojok kanan atas.
   - Perubahan tersimpan ke `data/menu.json`.
   - Workflow GitHub Actions **Auto Sync SEO & Daftar Harga** otomatis berjalan (±10 detik) untuk memperbarui HTML statis, Schema.org, dan `sitemap.xml`.
   - Cloudflare otomatis melakukan deploy dalam ±30 detik.

---

## Panduan Membuat Web Ini untuk Outlet Lain (Untuk Pemula / Tanpa Coding)

Siapa pun dapat menyalin proyek ini secara gratis untuk dipakai di outlet/cabang lain tanpa perlu menginstal aplikasi coding di komputer.

### Langkah 1 — Salin Proyek ke Akun GitHub Kamu
1. Buat atau masuk ke akun [GitHub](https://github.com) (misalnya username `rcoutletkamu`).
2. Buka **[github.com/new/import](https://github.com/new/import)** dan isi:
   - **Old repository's clone URL:** `https://github.com/mfxnan/menu.git`
   - **Repository name:** `menu` (atau `<username>.github.io` jika ingin memakai GitHub Pages tanpa domain kustom).
   - **Privacy:** pilih **Public** *(wajib untuk GitHub Pages gratis; Cloudflare Workers mendukung Public maupun Private)*.
3. Klik **Begin import** dan tunggu proses selesai (±1 menit).

### Langkah 2 — Pilih Hosting Gratis (Cloudflare Workers atau GitHub Pages)

#### Opsi A — Cloudflare Workers Static Assets *(Disarankan, Mendukung Domain Kustom & Redirect 301)*
1. Buka dashboard Cloudflare → **Workers & Pages** → **Create** → **Import a repository** → hubungkan repositori GitHub kamu.
2. Pilih branch **`gh-pages`** (Cloudflare otomatis membaca [`wrangler.jsonc`](wrangler.jsonc), [`worker.js`](worker.js), dan [`.assetsignore`](.assetsignore)).
3. Jika memakai domain sendiri, tambahkan di **Settings → Domains & Routes → Custom Domains**, lalu sesuaikan domain di:
   - [`worker.js`](worker.js) (`CANONICAL_HOST` & `REDIRECT_HOSTS`)
   - [`scripts/sync-seo.mjs`](scripts/sync-seo.mjs) (`SITE_URL`)
   - [`robots.txt`](robots.txt) (`Sitemap:`)
   - tag `canonical`, `og:url`, `og:image`, `twitter:image` di [`index.html`](index.html) & [`daftar-harga.html`](daftar-harga.html).

#### Opsi B — GitHub Pages *(Paling Sederhana Tanpa Akun Cloudflare)*
1. Di repositori GitHub kamu, buka **Settings → Pages**.
2. Pada **Build and deployment → Source**, pilih **Deploy from a branch** → branch **`gh-pages`**, folder **`/ (root)`** → klik **Save**.
3. Tunggu 1–2 menit lalu refresh; tautan website akan muncul di bagian atas halaman.

### Langkah 3 — Buat GitHub Token (Kunci Login Panel Admin)
1. Klik foto profil GitHub di pojok kanan atas → **Settings**.
2. Di sidebar paling bawah, klik **Developer settings → Personal access tokens → Fine-grained tokens**.
3. Klik **Generate new token** dan isi:
   - **Token name:** bebas, misalnya `Admin Menu Outlet`.
   - **Expiration:** pilih masa berlaku (misalnya 90 hari atau 1 tahun).
   - **Repository access:** pilih **Only select repositories** → pilih repositori website kamu saja.
   - **Permissions → Repository permissions → Contents:** ubah menjadi **Read and write**.
4. Klik **Generate token**, lalu salin dan simpan token (`github_pat_...`) di tempat aman.

### Langkah 4 — Kustomisasi Outlet lewat `/admin`
1. Buka `<alamat-web-kamu>/admin` (atau `/admin.html` di GitHub Pages).
2. Tempel token GitHub kamu, buka **Pengaturan repositori target (opsional)** lalu isi **Owner**, **Repository**, **Branch** (`gh-pages`), dan **File JSON** (`data/menu.json`).
3. Klik **Masuk dengan GitHub Token**.
4. Masuk tab **Pengaturan** → ubah identitas cabang, alamat, WhatsApp, Maps, teks hero, serta unggah **Foto Profil Bulat** & **Foto Banner Hero** baru → klik **Simpan Pengaturan Outlet ke Draft**.
5. Sesuaikan menu/harga di tab **Produk** dan **Kategori**, lalu klik **Terbitkan ke GitHub**.

*(Opsional: ubah nilai bawaan `DEFAULT_GH` di [`js/admin.js`](js/admin.js) serta atribut `value` di [`admin.html`](admin.html) ke username/repo kamu agar tidak perlu mengisinya lagi saat login, dan ganti [`img/og-image.jpg`](img/og-image.jpg) untuk banner share link WhatsApp.)*

---

## Uji Coba Lokal (Untuk Developer)

Tidak memerlukan *build tools* atau instalasi paket `npm`. Jalankan server statis dari folder proyek:

```bash
python3 -m http.server 8000
```

Lalu buka di browser:
- Katalog publik: `http://localhost:8000/`
- Daftar harga lengkap: `http://localhost:8000/daftar-harga.html`
- Panel admin: `http://localhost:8000/admin.html`

Untuk menjalankan sinkronisasi SEO & daftar harga statis secara manual di lokal (membutuhkan Node.js 20+):

```bash
node scripts/sync-seo.mjs
```

---

## Pemecahan Masalah Umum

- **Gambar pratinjau WhatsApp masih menampilkan gambar lama setelah mengganti `img/og-image.jpg`:**
  WhatsApp menyimpan cache berdasarkan URL. Naikkan angka versi `?v=3` menjadi `?v=4` pada meta `og:image` dan `twitter:image` di [`index.html`](index.html), [`daftar-harga.html`](daftar-harga.html), dan [`scripts/sync-seo.mjs`](scripts/sync-seo.mjs).
- **Login admin ditolak dengan pesan *"Token tidak memiliki izin tulis"*:**
  Pastikan pada Fine-Grained Token, izin **Repository permissions → Contents** sudah disetel ke **Read and write** dan repositori target sudah dipilih.
- **Foto baru yang baru diunggah belum langsung muncul di katalog publik:**
  Setelah klik **Upload Foto / Upload WebP**, jangan lupa klik **Simpan** lalu **Terbitkan ke GitHub** di pojok kanan atas, dan tunggu ±30 detik sampai Cloudflare selesai deploy.
- **Foto menu tidak tampil saat mengetik path manual:**
  Pastikan penulisan path di kolom `image_url` persis sama huruf besar/kecilnya dengan nama file di folder `img/` (Cloudflare & GitHub bersifat *case-sensitive*).

---

## Lisensi

Lihat [LICENSE](LICENSE). Aset, logo, dan merek Rocket Chicken tetap tunduk pada hak dan ketentuan pemiliknya.
