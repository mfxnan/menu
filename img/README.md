# Gambar Menu & Aset Lokal

Folder ini menyimpan seluruh foto menu, foto profil cabang, banner hero, ikon aplikasi mobile, dan gambar pratinjau share link secara lokal agar situs 100% statis dan cepat dimuat.

## Aset Identitas Outlet & Ikon

| File | Fungsi | Cara Mengganti & Spesifikasi |
| :--- | :--- | :--- |
| `logo.jpg` / `logo.webp` | Foto profil bulat di pojok kiri atas halaman publik & panel admin | Bisa langsung unggah lewat `/admin` → **Pengaturan** → **Foto Profil Bulat** (otomatis crop persegi `320×320` px, WebP ke `img/logo.webp`) |
| `hero.webp` | Foto banner utama di bagian atas `index.html` | Bisa langsung unggah lewat `/admin` → **Pengaturan** → **Foto Banner Hero** (otomatis kompres maks `1280px`, WebP ke `img/hero.webp`) |
| `logo.png` | Favicon (ikon kecil di tab browser) | Logo Rocket Chicken universal — tidak perlu diganti saat pindah cabang |
| `apple-touch-icon.png` | Ikon shortcut Home Screen iOS (`180×180` PNG) | Opsional: timpa jika memakai brand berbeda |
| `icon-192.png` | Ikon PWA / Android di `site.webmanifest` (`192×192` PNG) | Opsional: timpa jika memakai brand berbeda |
| `og-image.jpg` | Gambar pratinjau saat link dibagikan di WhatsApp / media sosial | Tepat `1200×630` px, JPEG (`< 300 KB`) |

> Setelah mengganti `og-image.jpg`, naikkan angka versi `?v=...` pada tag `og:image` dan `twitter:image` di `index.html`, `daftar-harga.html`, serta `scripts/sync-seo.mjs` agar WhatsApp memuat gambar terbaru.

## Foto Produk Menu

### Cara Termudah (Langsung dari Panel Admin)
1. Buka `/admin` → tab **Produk** → klik **+ Tambah Produk** atau **Edit**.
2. Isi nama produk terlebih dahulu (dipakai sebagai nama file otomatis).
3. Klik **Upload WebP** di samping kolom gambar → pilih foto dari galeri HP atau komputer.
4. Browser otomatis memotong rasio 4:3 (`800×600` px), mengonversi ke **WebP**, mengunggahnya ke `img/<nama-produk>.webp` di GitHub, dan mengisi kolom gambar secara otomatis.

### Cara Manual (Jika Mengunggah Lewat GitHub Web)
- Gunakan format **WebP** (rasio `4:3`, ukuran `800×600` px, ringan `<100 KB`) dan nama file **huruf kecil tanpa spasi**, misalnya `bundling-best-seller.webp`.
- Di panel admin atau `data/menu.json`, isi kolom `image_url` menggunakan **path relatif**:

```text
img/nama-gambar.webp
```

Dengan path relatif, seluruh gambar otomatis berjalan di domain kustom (`menurocketchicken.web.id`), Cloudflare Workers, GitHub Pages (baik root maupun subpath `/menu/`), maupun localhost tanpa perlu mengubah URL.
