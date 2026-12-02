# Menu Rocket Chicken KS Tubun (Statis)

Website **daftar menu dan harga online** yang **100% statis** (HTML, CSS, JavaScript, dan satu file JSON) untuk Rocket Chicken outlet KS Tubun, Rejasari, Purwokerto.

Seluruh data menu, harga, urutan kategori, dan kontak outlet disimpan di [`data/menu.json`](data/menu.json), sehingga situs dapat di-hosting **gratis selamanya** di **GitHub Pages** atau **Cloudflare Pages** tanpa server backend, tanpa database berbayar, dan tanpa risiko *auto-pause*.

---

## Fitur Utama

### Katalog Publik (`index.html`)
- **100% dari JSON statis:** memuat 100+ menu aktif, kategori, dan informasi outlet langsung dari [`data/menu.json`](data/menu.json).
- **Sticky bar kategori & pencarian:** bar kategori (carousel Splide melingkar responsif) dan kotak pencarian tetap menempel di atas saat layar di-scroll, lengkap dengan pencarian lintas seluruh kategori.
- **Modal detail & zoom foto menu:** setiap kartu menu dapat diklik untuk memperbesar foto utuh beserta deskripsi, harga, dan tombol **Tanya menu ini via WA** yang otomatis mengisi nama & harga menu ke pesan WhatsApp.
- **Kontak & media sosial fleksibel:** tombol cepat ke **WhatsApp**, **Google Maps**, serta **Instagram / TikTok / Facebook** (link yang dikosongkan otomatis disembunyikan).
- **Navigasi nyaman di HP & desktop:** tombol **Kembali ke atas (`↑`)**, tampilan 2 kolom di HP hingga 4 kolom di desktop, dan *eager loading* untuk 8 kartu teratas.
- **Siap SEO & pratinjau share link:** dilengkapi tag Open Graph (`img/og-image.jpg`), Twitter Card, `<link rel="canonical">`, dan data terstruktur **JSON-LD (`FastFoodRestaurant`)**.

### Panel Admin Statis (`admin.html`)
- **Dashboard modern tanpa backend:** navigasi sidebar 4 menu (**Ringkasan**, **Produk**, **Kategori**, **Pengaturan**) yang berjalan langsung di browser.
- **Login aman khusus GitHub Fine-Grained Token:**
  - Halaman admin hanya terbuka jika token terverifikasi memiliki izin tulis (`Contents: Read and write`) pada repositori target.
  - Token hanya disimpan lokal di browser pengelola dan **tidak pernah ditulis ke dalam kode**.
  - Tombol **Terbitkan ke GitHub** langsung membuat commit ke `data/menu.json` tanpa perlu unduh/unggah manual.
- **Kelola produk & harga cepat:** edit harga dan angka urutan tampil langsung di kolom tabel, aksi massal (**Aktifkan / Nonaktifkan / Hapus**), serta modal tambah/edit menu lengkap dengan pratinjau gambar.
- **Kelola kategori:** geser urutan tab kategori (↑/↓), tambah kategori baru, ubah nama kategori (otomatis memperbarui semua produknya), dan hapus kategori kosong.
- **Pengaturan gerai & cadangan data:** ubah nama cabang, alamat, jam buka, nomor WhatsApp (otomatis menormalisasi `08...` → `628...`), link Maps/medsos, serta fitur **Unduh Cadangan** & **Impor JSON**.

---

## Struktur Proyek

```text
.
├── index.html          # Halaman katalog menu & harga publik (+ modal detail & SEO)
├── admin.html          # Panel admin statis (login GitHub Token + 4 menu pengelolaan)
├── data/
│   └── menu.json       # Database statis menu, harga, urutan kategori, & info outlet
├── css/
│   ├── style.css       # Gaya katalog publik (responsif mobile & desktop)
│   └── admin.css       # Gaya panel admin statis
├── js/
│   ├── app.js          # Render katalog, carousel loop, pencarian, modal, & link WA
│   └── admin.js        # Autentikasi token GitHub, editor data, & GitHub Contents API
├── img/                # Aset lokal: foto menu WebP, logo.jpg, logo.png, hero.webp, og-image.jpg
│   └── README.md       # Panduan ukuran & penamaan aset gambar
├── _headers            # Header keamanan & caching khusus Cloudflare Pages (otomatis diabaikan GitHub Pages)
├── robots.txt          # Aturan crawler mesin pencari (blokir admin.html & arahkan ke sitemap)
├── sitemap.xml         # Peta situs untuk Google Search Console
├── LICENSE             # Lisensi proyek
└── README.md           # Dokumentasi ini
```

---

## Cara Update Harga & Menu Sehari-hari

1. Buka halaman admin situs kamu (`https://menu.rocketchicken.workers.dev/admin.html`).
2. Masuk menggunakan **GitHub Fine-Grained Personal Access Token** milik repositori ini.
3. Lakukan perubahan yang diinginkan:
   - **Ubah harga / urutan cepat:** masuk tab **Produk**, ketik angka baru langsung di kolom **Harga (Rp)** atau **Urutan**.
   - **Tambah / edit produk:** klik **+ Tambah Produk** atau tombol **Edit** pada baris menu.
   - **Ubah urutan kategori:** masuk tab **Kategori** lalu klik panah **↑ / ↓**.
   - **Ubah WhatsApp / Maps / medsos:** masuk tab **Pengaturan**.
4. Klik tombol merah **Terbitkan ke GitHub** di pojok kanan atas. Perubahan langsung tersimpan ke `data/menu.json` dan situs publik otomatis diperbarui dalam ±30 detik.

---

## Panduan Membuat Web Ini untuk Outlet Lain (Untuk Pemula / Tanpa Coding)

Siapa pun dapat menyalin proyek ini secara gratis untuk dipakai di outlet/cabang lain tanpa perlu menginstal aplikasi coding di komputer.

### Langkah 1 — Salin Proyek ke Akun GitHub Kamu
1. Buat atau masuk ke akun [GitHub](https://github.com) untuk outlet kamu (misalnya username `rcoutletkamu`).
2. Buka halaman impor GitHub: **[github.com/new/import](https://github.com/new/import)**.
3. Isi formulir berikut:
   - **Old repository's clone URL:** `https://github.com/mfxnan/menu.git`
   - **Repository name** *(pilih salah satu)*:
     - Isi **`<username>.github.io`** (contoh: `rcoutletkamu.github.io`) jika ingin alamat pendek `https://rcoutletkamu.github.io/` *(disarankan)*.
     - Atau isi **`menu`** jika ingin alamat `https://<username>.github.io/menu/`.
   - **Privacy:** pilih **Public** *(wajib Public untuk GitHub Pages gratis)*.
4. Klik **Begin import** dan tunggu proses selesai (±1 menit).

### Langkah 2 — Aktifkan GitHub Pages (Hosting Gratis)
1. Buka repositori baru kamu di GitHub → klik tab **Settings** → menu **Pages** (di sidebar kiri).
2. Pada bagian **Build and deployment → Source**, pilih **Deploy from a branch**.
3. Pada **Branch**, pilih **`gh-pages`** (atau **`main`** jika kamu mengganti nama branch) dan folder **`/ (root)`**, lalu klik **Save**.
4. Tunggu 1–2 menit lalu refresh halaman Settings → Pages; tautan website kamu akan muncul di bagian atas.

### Langkah 3 — Buat GitHub Token (Kunci Login Halaman Admin)
Token ini berfungsi sebagai kata sandi login di `admin.html` agar hanya pemilik repositori yang bisa mengubah harga/menu.

1. Klik foto profil GitHub di pojok kanan atas → **Settings**.
2. Di menu kiri paling bawah, klik **Developer settings** → **Personal access tokens** → **Fine-grained tokens**.
3. Klik **Generate new token** dan isi:
   - **Token name:** bebas, misalnya `Admin Menu Outlet`.
   - **Expiration:** pilih masa berlaku (misalnya 90 hari atau 1 tahun).
   - **Repository access:** pilih **Only select repositories** → pilih repositori website kamu saja.
   - **Permissions → Repository permissions → Contents:** ubah dari *No access* menjadi **Read and write**.
4. Klik **Generate token** di paling bawah, lalu **salin dan simpan token** (`github_pat_...`) di tempat aman (catatan pribadi / password manager).

### Langkah 4 — Ubah Info Outlet, WhatsApp, & Harga lewat `admin.html`
1. Buka `<alamat-web-kamu>/admin.html`.
2. Tempel token GitHub kamu.
3. Klik **Pengaturan repositori target (opsional)** lalu isi:
   - **Owner:** username GitHub kamu
   - **Repository:** nama repositori kamu (misal `rcoutletkamu.github.io` atau `menu`)
   - **Branch:** `gh-pages` (atau `main`, sesuai branch aktif di Langkah 2)
   - **File JSON:** `data/menu.json`
4. Klik **Masuk dengan GitHub Token**.
5. Buka tab **Pengaturan** → ubah **Nama Outlet, Cabang, Alamat, Jam Buka, Nomor WhatsApp, Link Google Maps, dan Media Sosial** → klik **Simpan Info Gerai ke Draft**.
6. Sesuaikan harga atau menu di tab **Produk** dan **Kategori**.
7. Klik **Terbitkan ke GitHub** di pojok kanan atas — selesai!

### Langkah 5 — Ganti Logo, Gambar Pratinjau, & Pengaturan Default (Opsional tapi Disarankan)
Agar tidak perlu mengisi nama repo berulang kali saat login dan tampilan share link WhatsApp memakai identitas outlet kamu sendiri, ganti file berikut langsung lewat tombol **Edit** / **Upload files** di web GitHub:

| File | Kegunaan | Yang Perlu Diganti |
| :--- | :--- | :--- |
| [`img/logo.jpg`](img/logo.jpg) | Logo bulat di pojok kiri atas halaman & admin | Timpa dengan logo outlet kamu (`320×320`, JPG) |
| [`img/logo.png`](img/logo.png) | Favicon (ikon kecil di tab browser) | Timpa dengan ikon outlet kamu (`PNG`) |
| [`img/og-image.jpg`](img/og-image.jpg) | Gambar banner saat link dibagikan di WhatsApp/medsos | Timpa dengan banner outlet kamu (`1200×630`, JPG `<300 KB`) |
| [`img/hero.webp`](img/hero.webp) | Foto banner utama di bagian atas katalog | Opsional: timpa jika ingin foto banner berbeda |
| [`index.html`](index.html) | Judul tab, meta share WhatsApp, & info Google (JSON-LD) | Ubah teks cabang, URL `og:url`, `og:image`, `canonical`, serta alamat/telepon/Instagram di blok `application/ld+json` |
| [`admin.html`](admin.html) & [`js/admin.js`](js/admin.js) | Nilai bawaan Owner, Repository, & Branch di form login | Ubah `mfxnan`, `menu`, dan `gh-pages` (`DEFAULT_GH` di `js/admin.js` serta atribut `value="..."` di `admin.html`) menjadi repo kamu |

> **Menambah foto menu baru:** unggah gambar WebP (huruf kecil tanpa spasi, contoh `img/paket-baru.webp`) ke folder `img/` di GitHub, lalu isi `img/paket-baru.webp` pada kolom **Path / URL gambar** di `admin.html`. Lihat detailnya di [`img/README.md`](img/README.md).

---

## Alternatif Hosting: Cloudflare Pages (Gratis)

Selain GitHub Pages, proyek ini juga langsung jalan di Cloudflare Pages:
1. Masuk ke dashboard Cloudflare → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
2. Pilih repositori GitHub kamu.
3. Pengaturan build:
   - **Framework preset:** `None`
   - **Build command:** *(kosongkan)*
   - **Build output directory:** `/` *(atau `.`)*
4. Klik **Save and Deploy**.

---

## Uji Coba Lokal (Untuk Developer)

Tidak memerlukan *build tools* atau instalasi dependensi. Jalankan server statis dari folder proyek:

```bash
python3 -m http.server 8000
```

Lalu buka di browser:
- Katalog publik: `http://localhost:8000/`
- Panel admin: `http://localhost:8000/admin.html`

---

## Pemecahan Masalah Umum

- **Gambar pratinjau WhatsApp masih menampilkan gambar lama setelah mengganti `img/og-image.jpg`:**
  WhatsApp menyimpan cache gambar berdasarkan URL. Ubah angka versi `?v=3` menjadi `?v=4` pada meta `og:image` dan `twitter:image` di [`index.html`](index.html).
- **Login admin ditolak dengan pesan *"Token tidak memiliki izin tulis"*:**
  Pastikan saat membuat Fine-Grained Token, izin **Repository permissions → Contents** sudah diubah ke **Read and write** dan repositori target sudah dicentang.
- **Foto menu tidak tampil di katalog:**
  Periksa apakah nama file di kolom `image_url` persis sama huruf besar/kecilnya dengan nama file di folder `img/` (GitHub Pages bersifat *case-sensitive*).

---

## Lisensi

Lihat [LICENSE](LICENSE). Aset, logo, dan merek Rocket Chicken tetap tunduk pada hak dan ketentuan pemiliknya.
