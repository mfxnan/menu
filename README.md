# Menu Rocket Chicken KS Tubun (Statis)

Website **daftar menu dan harga online** yang 100% statis untuk Rocket Chicken outlet KS Tubun, Rejasari, Purwokerto. Data menu, harga, dan link kontak (WhatsApp, Google Maps, dan media sosial) disimpan di satu file JSON ([`data/menu.json`](data/menu.json)), sehingga dapat di-hosting gratis tanpa backend dan tanpa risiko database auto-pause di **Cloudflare Pages** maupun **GitHub Pages**.

## Fitur

### Katalog Publik (`index.html`)
- Memuat daftar menu aktif dan info outlet langsung dari `data/menu.json`.
- Navigasi kategori dengan carousel responsif (Splide) dan urutan kategori yang diatur dari JSON.
- **Pencarian lintas semua kategori** berdasarkan nama, deskripsi, kategori, dan kata pencarian tambahan.
- Tombol cepat ke **WhatsApp**, **Google Maps**, serta **Instagram / TikTok / Facebook** (tombol medsos yang dikosongkan otomatis tersembunyi).
- Seluruh foto produk, logo, dan gambar hero disimpan lokal dalam format **WebP** yang ringan (~1,5 MB untuk seluruh 35 gambar).

### Panel Admin Statis (`admin.html`)
- Tampilan dashboard modern dengan navigasi sidebar (**Ringkasan, Produk, Kategori, Pengaturan**) yang berjalan 100% statis di browser tanpa backend/database.
- **Login khusus menggunakan GitHub Fine-Grained Token** *(izin `Contents: Read and write` khusus untuk repo ini)*:
  - Panel hanya terbuka jika token terverifikasi memiliki izin tulis (`push`) ke repositori target.
  - Tombol **Terbitkan ke GitHub** langsung membuat commit ke `data/menu.json` tanpa perlu unduh/unggah manual. Token hanya tersimpan lokal di browser kamu dan tidak pernah masuk ke kode.
- **Update harga & urutan cepat** langsung di kolom tabel produk, ditambah aksi batch (**Aktifkan / Nonaktifkan / Hapus massal**) dan dialog edit produk lengkap dengan pratinjau gambar.
- **Kelola kategori**: ubah urutan tab kategori (naik/turun), tambah, atau ubah nama kategori secara otomatis.
- **Pengaturan gerai**: edit WhatsApp, Google Maps, Instagram, TikTok, Facebook, alamat, dan jam buka.
- Draft perubahan otomatis tersimpan di `localStorage` browser selama belum diterbitkan, serta mendukung **Unduh Cadangan** & **Impor JSON** (termasuk format backup Supabase lama).

## Struktur Proyek

```text
.
├── index.html          # Halaman daftar menu & harga publik
├── admin.html          # Panel admin statis (Ringkasan, Produk, Kategori, Pengaturan)
├── data/
│   └── menu.json       # Database statis menu, harga, dan link outlet
├── css/
│   ├── style.css       # Gaya katalog publik
│   └── admin.css       # Gaya panel admin statis
├── js/
│   ├── app.js          # Render katalog, pencarian, dan link outlet dari JSON
│   └── admin.js        # Logika admin statis, GitHub Contents API, & ekspor menu.json
└── img/                # Aset gambar lokal teroptimasi (WebP, logo.jpg, logo.png, og-image.jpg)
```

## Cara Update Harga / Menu

1. Buka halaman `admin.html` (misalnya `https://mfxnan.github.io/menu/admin.html`).
2. Masuk menggunakan **GitHub Fine-Grained Personal Access Token** yang diberi izin `Contents: Read and write` hanya pada repo `mfxnan/menu`.
3. Ubah harga/urutan langsung di tabel produk, kelola kategori, atau perbarui info gerai.
4. Klik **Terbitkan ke GitHub** — perubahan langsung ter-commit ke `data/menu.json` dan situs otomatis ter-deploy dalam ±30 detik.

## Cara Deploy Gratis

### Cloudflare Pages (Disarankan)
1. Masuk ke dashboard Cloudflare → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
2. Pilih repositori GitHub ini.
3. Pengaturan build:
   - **Framework preset**: `None`
   - **Build command**: *(kosongkan)*
   - **Build output directory**: `/` *(atau `.`)*
4. Klik **Save and Deploy**.

### GitHub Pages
1. Buka **Settings → Pages** di repositori GitHub ini.
2. Pada **Source**, pilih **Deploy from a branch** → branch `gh-pages`, folder `/ (root)`.
3. Simpan; situs aktif di `https://<username>.github.io/menu/`.

> Jika memakai domain khusus atau URL Cloudflare Pages, perbarui tag `og:image` dan `og:url` di `index.html` agar pratinjau link WhatsApp sesuai domain kamu.

## Uji Coba Lokal

Tidak butuh build tools atau instalasi paket. Jalankan server statis dari folder proyek:

```bash
python3 -m http.server 8000
```

Lalu buka:
- Katalog publik: `http://localhost:8000/`
- Panel editor harga: `http://localhost:8000/admin.html`

## Lisensi

Lihat [LICENSE](LICENSE). Aset, logo, dan merek Rocket Chicken tetap tunduk pada hak dan ketentuan pemiliknya.
