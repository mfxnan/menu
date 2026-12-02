# Gambar Menu & Aset Lokal

Folder ini menyimpan seluruh foto menu, logo, hero banner, dan gambar pratinjau share link secara lokal agar situs 100% statis dan cepat dimuat.

## Aset Identitas Outlet (Ganti Jika Dipakai Outlet Lain)

| File | Fungsi | Spesifikasi Disarankan |
| :--- | :--- | :--- |
| `logo.jpg` | Logo brand di pojok kiri atas halaman publik & panel admin | Persegi `320×320` px, JPEG |
| `logo.png` | Favicon (ikon di tab browser) | Persegi `64×64` atau `192×192` px, PNG |
| `hero.webp` | Foto banner utama di bagian atas `index.html` | Lanskap ±`1280×660` px, WebP |
| `og-image.jpg` | Gambar pratinjau saat link dibagikan di WhatsApp / media sosial | Tepat `1200×630` px, JPEG (`< 300 KB`) |

> Setelah mengganti `og-image.jpg`, naikkan angka versi `?v=...` pada tag `og:image` dan `twitter:image` di `index.html` agar WhatsApp memuat gambar terbaru.

## Aturan Foto Produk Menu

- Gunakan format **WebP** (lebar maks ±800 px, ukuran file ringan <100 KB) dan nama file **huruf kecil tanpa spasi**, misalnya `paket-rocket-1.webp`.
- Di `admin.html` atau `data/menu.json`, isi kolom `image_url` menggunakan **path relatif**:

```text
img/nama-gambar.webp
```

Dengan path relatif, seluruh gambar otomatis berjalan di GitHub Pages (baik root `<username>.github.io` maupun subpath `/menu/`), Cloudflare Pages, domain kustom, maupun localhost tanpa perlu mengubah URL.
