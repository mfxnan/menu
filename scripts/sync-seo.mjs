import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SITE_URL = 'https://menurocketchicken.web.id';

function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#x27;');
}

function slugify(value) {
    return String(value || '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'kategori';
}

function formatRupiah(amount) {
    const num = Math.max(0, Math.round(Number(amount) || 0));
    return `Rp ${num.toLocaleString('id-ID')}`;
}

function formatDateId(iso) {
    if (!iso) return 'Daftar harga aktif';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return 'Daftar harga aktif';
    return `Diperbarui ${d.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'Asia/Jakarta',
    })}`;
}

function formatIsoDate(iso) {
    const d = iso ? new Date(iso) : new Date();
    if (Number.isNaN(d.getTime())) return new Date().toISOString().slice(0, 10);
    return d.toISOString().slice(0, 10);
}

function normalizePhoneDisplay(phone) {
    const digits = String(phone || '').replace(/\D/g, '');
    if (!digits) return '+62 877-1621-1819';
    const normalized = digits.startsWith('0')
        ? `62${digits.slice(1)}`
        : (digits.startsWith('8') ? `62${digits}` : digits);
    if (normalized.startsWith('62') && normalized.length >= 11) {
        const local = normalized.slice(2);
        return `+62 ${local.slice(0, 3)}-${local.slice(3, 7)}-${local.slice(7)}`;
    }
    return `+${normalized}`;
}

function normalizePhoneSchema(phone) {
    const digits = String(phone || '').replace(/\D/g, '');
    if (!digits) return '+6287716211819';
    if (digits.startsWith('0')) return `+62${digits.slice(1)}`;
    if (digits.startsWith('8')) return `+62${digits}`;
    return `+${digits}`;
}

function replaceMarkedBlock(content, markerName, replacement) {
    const startTag = `<!-- AUTO-SEO:${markerName}:START -->`;
    const endTag = `<!-- AUTO-SEO:${markerName}:END -->`;
    const startIdx = content.indexOf(startTag);
    const endIdx = content.indexOf(endTag);
    if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) {
        throw new Error(`Missing or invalid marker pair for ${markerName}`);
    }
    return (
        content.slice(0, startIdx + startTag.length) +
        replacement +
        content.slice(endIdx)
    );
}

function loadAndGroupMenu() {
    const menuPath = path.join(ROOT, 'data', 'menu.json');
    const raw = JSON.parse(fs.readFileSync(menuPath, 'utf8'));
    const outlet = raw.outlet || {};
    const categoryOrder = Array.isArray(raw.category_order)
        ? raw.category_order.map(c => String(c).trim()).filter(Boolean)
        : [];
    const disabledCategories = new Set(
        (Array.isArray(raw.disabled_categories) ? raw.disabled_categories : [])
            .map(c => String(c || '').trim().toLowerCase())
            .filter(Boolean)
    );
    const activeMenus = (Array.isArray(raw.menus) ? raw.menus : [])
        .filter(item => {
            if (!item || item.active === false || !String(item.name || '').trim()) return false;
            const cat = String(item.display_category || item.category || 'Lainnya').trim() || 'Lainnya';
            return !disabledCategories.has(cat.toLowerCase());
        })
        .map(item => ({
            name: String(item.name).trim(),
            category: String(item.display_category || item.category || 'Lainnya').trim() || 'Lainnya',
            description: String(item.description || '').trim(),
            price: Number(item.price) || 0,
            image_url: String(item.image_url || '').trim(),
            sort_order: Number(item.sort_order) || 9999,
        }));

    const catRank = cat => {
        const idx = categoryOrder.findIndex(c => c.toLowerCase() === cat.toLowerCase());
        return idx === -1 ? 9999 : idx;
    };

    activeMenus.sort((a, b) => {
        const catDiff = catRank(a.category) - catRank(b.category);
        if (catDiff !== 0) return catDiff;
        const orderDiff = a.sort_order - b.sort_order;
        if (orderDiff !== 0) return orderDiff;
        return a.name.localeCompare(b.name, 'id');
    });

    const grouped = [];
    const byCat = new Map();
    for (const item of activeMenus) {
        if (!byCat.has(item.category)) {
            const list = [];
            byCat.set(item.category, list);
            grouped.push([item.category, list]);
        }
        byCat.get(item.category).push(item);
    }

    const prices = activeMenus.map(m => m.price).filter(p => p > 0);
    const minPrice = prices.length ? Math.min(...prices) : 0;
    const maxPrice = prices.length ? Math.max(...prices) : 0;

    return {
        raw,
        outlet,
        activeMenus,
        grouped,
        minPrice,
        maxPrice,
        updatedAt: raw.updated_at || '',
    };
}

function getOutletMeta(outlet = {}) {
    const brandName = String(outlet.name || 'ROCKET CHICKEN').trim();
    const displayBrand = brandName === brandName.toUpperCase()
        ? brandName.toLowerCase().replace(/\b\w/g, c => c.toUpperCase())
        : brandName;
    const branch = String(outlet.branch || 'Outlet KS Tubun - Rejasari - Purwokerto').trim();
    const shortBranch = String(outlet.short_branch || branch.split('-')[0] || '').trim();
    const city = String(outlet.city || '').trim();
    const region = String(outlet.region || '').trim();
    const address = String(outlet.address || '').trim();
    const hours = String(outlet.hours || 'Buka setiap hari, jam 09.00 - 22.00 WIB').trim();
    const logoImage = String(outlet.logo_image || 'img/logo.jpg').trim();
    const heroImage = String(outlet.hero_image || 'img/hero.webp').trim();
    const heroEyebrow = String(outlet.hero_eyebrow || `Pengin Makan Enakk? · ${shortBranch}`).trim();
    const heroTitle = String(outlet.hero_title || `Menu & Harga ${displayBrand}`).trim();
    const heroSubtitle = String(
        outlet.hero_subtitle ||
        `Cek daftar menu dan harga terbaru ${displayBrand} ${shortBranch}, lalu hubungi kami lewat WhatsApp atau kunjungi langsung outletnya.`
    ).trim();
    const siteName = shortBranch ? `${displayBrand} ${shortBranch}` : displayBrand;

    return {
        brandName,
        displayBrand,
        branch,
        shortBranch,
        city,
        region,
        address,
        hours,
        logoImage,
        heroImage,
        heroEyebrow,
        heroTitle,
        heroSubtitle,
        siteName,
    };
}

function toAbsoluteUrl(assetPath) {
    const clean = String(assetPath || '').trim();
    if (!clean) return '';
    if (/^https?:\/\//i.test(clean)) return clean;
    return `${SITE_URL}/${clean.replace(/^\/+/, '')}`;
}

function buildFaqItems(ctx) {
    const { outlet, grouped, minPrice, maxPrice, activeMenus } = ctx;
    const meta = getOutletMeta(outlet);
    const phoneDisplay = normalizePhoneDisplay(outlet.whatsapp);
    const catNames = grouped.map(([cat]) => cat).join(', ');

    return [
        {
            q: `Berapa kisaran harga menu ${meta.siteName}?`,
            a: `Saat ini tersedia ${activeMenus.length} menu aktif dengan harga mulai dari ${formatRupiah(minPrice)} hingga ${formatRupiah(maxPrice)} untuk paket besar keluarga seperti Ayam Utuh dan Paket Bucket.`,
        },
        {
            q: `Apa saja kategori menu yang tersedia di ${meta.displayBrand}?`,
            a: `Tersedia ${grouped.length} kategori menu lengkap: ${catNames}.`,
        },
        {
            q: `Di mana lokasi dan jam buka ${meta.siteName}?`,
            a: `${meta.displayBrand} ${meta.branch} berlokasi di ${meta.address || meta.city}. Jam operasional: ${meta.hours}.`,
        },
        {
            q: 'Apakah bisa cek stok atau pesan menu lewat WhatsApp?',
            a: `Ya, kamu dapat langsung klik tombol Chat WhatsApp untuk menghubungi ${meta.displayBrand} ${meta.branch} di nomor ${phoneDisplay}.`,
        },
    ];
}

function buildMenuSections(grouped) {
    return grouped.map(([category, items]) => ({
        '@type': 'MenuSection',
        name: category,
        hasMenuItem: items.map(item => {
            const node = {
                '@type': 'MenuItem',
                name: item.name,
                offers: {
                    '@type': 'Offer',
                    price: String(item.price),
                    priceCurrency: 'IDR',
                    availability: 'https://schema.org/InStock',
                },
            };
            if (item.description) node.description = item.description;
            if (item.image_url) node.image = toAbsoluteUrl(item.image_url);
            return node;
        }),
    }));
}

function buildJsonLd(ctx, faqItems, {
    includeBreadcrumb = false,
    includeFullMenu = false,
    pageUrl = `${SITE_URL}/`,
    menuUrl = `${SITE_URL}/daftar-harga`,
} = {}) {
    const { outlet, grouped, minPrice, maxPrice } = ctx;
    const meta = getOutletMeta(outlet);
    const sameAs = [outlet.instagram_url, outlet.tiktok_url, outlet.facebook_url]
        .map(u => String(u || '').trim())
        .filter(Boolean);
    const hasMap = String(outlet.maps_url || '').trim();

    const menuNode = {
        '@type': 'Menu',
        '@id': `${menuUrl}#menu`,
        name: `Daftar Menu & Harga ${meta.siteName}`,
        url: menuUrl,
        ...(includeFullMenu ? { hasMenuSection: buildMenuSections(grouped) } : {}),
    };

    const addressNode = {
        '@type': 'PostalAddress',
        ...(meta.address ? { streetAddress: meta.address } : {}),
        ...(meta.city ? { addressLocality: meta.city } : {}),
        ...(meta.region ? { addressRegion: meta.region } : {}),
        addressCountry: 'ID',
    };

    const graph = [
        {
            '@type': 'WebSite',
            '@id': `${SITE_URL}/#website`,
            name: meta.siteName,
            alternateName: `Menu ${meta.displayBrand}`,
            url: `${SITE_URL}/`,
            inLanguage: 'id-ID',
        },
        {
            '@type': 'FastFoodRestaurant',
            '@id': `${SITE_URL}/#restaurant`,
            name: meta.siteName,
            alternateName: `${meta.displayBrand} ${meta.branch}`.trim(),
            description: `Daftar menu dan harga terbaru ${meta.displayBrand} ${meta.branch}${meta.address ? `, ${meta.address}` : ''}.`,
            url: `${SITE_URL}/`,
            image: `${SITE_URL}/img/og-image.jpg?v=3`,
            telephone: normalizePhoneSchema(outlet.whatsapp),
            servesCuisine: ['Fried Chicken', 'Ayam Geprek', 'Indonesian Fast Food'],
            priceRange: `${formatRupiah(minPrice)} - ${formatRupiah(maxPrice)}`,
            ...(hasMap ? { hasMap } : {}),
            ...(sameAs.length ? { sameAs } : {}),
            openingHoursSpecification: {
                '@type': 'OpeningHoursSpecification',
                dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
                opens: '09:00',
                closes: '22:00',
            },
            address: addressNode,
            hasMenu: menuNode,
        },
        {
            '@type': 'FAQPage',
            '@id': `${pageUrl}#faq`,
            mainEntity: faqItems.map(({ q, a }) => ({
                '@type': 'Question',
                name: q,
                acceptedAnswer: {
                    '@type': 'Answer',
                    text: a,
                },
            })),
        },
    ];

    if (includeBreadcrumb) {
        graph.unshift({
            '@type': 'BreadcrumbList',
            itemListElement: [
                {
                    '@type': 'ListItem',
                    position: 1,
                    name: 'Beranda',
                    item: `${SITE_URL}/`,
                },
                {
                    '@type': 'ListItem',
                    position: 2,
                    name: 'Daftar Harga Lengkap',
                    item: `${SITE_URL}/daftar-harga`,
                },
            ],
        });
    }

    const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })
        .replace(/<\/script/gi, '<\\/script');
    return `\n    <script type="application/ld+json">${json}</script>\n    `;
}

function buildFaqHtml(faqItems) {
    return faqItems
        .map(({ q, a }) => `<div class="faq-item"><h3>${escapeHtml(q)}</h3><p>${escapeHtml(a)}</p></div>`)
        .join('');
}

function buildCategoryJumpHtml(grouped) {
    return grouped
        .map(([cat, items]) => (
            `<li><a class="cat-jump-link" href="#cat-${slugify(cat)}">${escapeHtml(cat)} <span class="cat-jump-count">(${items.length})</span></a></li>`
        ))
        .join('');
}

function buildPriceDirectoryHtml(grouped) {
    return grouped
        .map(([cat, items]) => {
            const rows = items.map(item => {
                const showDesc = item.description && item.description.toLowerCase() !== item.name.toLowerCase();
                const descHtml = showDesc
                    ? `<span class="price-row-desc">${escapeHtml(item.description)}</span>`
                    : '';
                return `<li class="price-row"><div class="price-row-main"><span class="price-row-name">${escapeHtml(item.name)}</span>${descHtml}</div><strong class="price-row-price">${escapeHtml(formatRupiah(item.price))}</strong></li>`;
            }).join('');
            return `<article class="price-table-card" id="cat-${slugify(cat)}"><div class="price-table-head"><h2>${escapeHtml(cat)}</h2><span class="price-table-count">${items.length} menu</span></div><ul class="price-rows">${rows}</ul></article>`;
        })
        .join('');
}

function buildSitemap(lastmod) {
    return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${SITE_URL}/</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>${SITE_URL}/daftar-harga</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>
</urlset>
`;
}

function replaceMetaContent(html, attrName, attrValue, newContent) {
    const escaped = escapeHtml(newContent);
    const re = new RegExp(`(<meta\\s+${attrName}="${attrValue}"\\s+content=")[^"]*(")`, 'i');
    return html.replace(re, (_, prefix, suffix) => `${prefix}${escaped}${suffix}`);
}

function replaceTagTextById(html, id, newText) {
    const escaped = escapeHtml(newText);
    const re = new RegExp(`(<[^>]+\\bid="${id}"[^>]*>)([\\s\\S]*?)(<\\/[^>]+>)`);
    return html.replace(re, (_, open, _mid, close) => `${open}${escaped}${close}`);
}

function replaceImgSrcById(html, id, newSrc) {
    const escaped = escapeHtml(newSrc);
    const re = new RegExp(`(<img\\b[^>]*\\bid="${id}"[^>]*\\bsrc=")[^"]*(")`, 'i');
    return html.replace(re, (_, prefix, suffix) => `${prefix}${escaped}${suffix}`);
}

function main() {
    const ctx = loadAndGroupMenu();
    const meta = getOutletMeta(ctx.outlet);
    const faqItems = buildFaqItems(ctx);
    const faqHtml = buildFaqHtml(faqItems);
    const statsText = `${ctx.activeMenus.length} menu aktif dalam ${ctx.grouped.length} kategori`;
    const updatedBadge = formatDateId(ctx.updatedAt);
    const lastmod = formatIsoDate(ctx.updatedAt);
    const minRp = formatRupiah(ctx.minPrice).replace(/\s+/g, '');

    // 1. Sync index.html
    const indexPath = path.join(ROOT, 'index.html');
    let indexHtml = fs.readFileSync(indexPath, 'utf8');
    const indexTitle = meta.shortBranch
        ? `Menu & Harga ${meta.displayBrand} Terbaru | ${meta.shortBranch}`
        : `Menu & Harga ${meta.displayBrand} Terbaru`;
    const indexDesc = `Cek daftar menu & harga ${meta.siteName} terbaru: Paket Promo, Bundling, Geprek, Hot Cheesy, Bucket & Minuman mulai ${minRp}.`;

    indexHtml = indexHtml.replace(/<title>[\s\S]*?<\/title>/i, () => `<title>${escapeHtml(indexTitle)}</title>`);
    indexHtml = replaceMetaContent(indexHtml, 'name', 'description', indexDesc);
    indexHtml = replaceMetaContent(indexHtml, 'property', 'og:site_name', meta.siteName);
    indexHtml = replaceMetaContent(indexHtml, 'property', 'og:title', indexTitle);
    indexHtml = replaceMetaContent(indexHtml, 'property', 'og:description', indexDesc);
    indexHtml = replaceMetaContent(indexHtml, 'name', 'twitter:title', indexTitle);
    indexHtml = replaceMetaContent(indexHtml, 'name', 'twitter:description', indexDesc);
    indexHtml = indexHtml.replace(
        /(<link\s+rel="preload"\s+as="image"\s+href=")[^"]*(")/i,
        (_, prefix, suffix) => `${prefix}${escapeHtml(meta.heroImage)}${suffix}`
    );
    indexHtml = replaceImgSrcById(indexHtml, 'brandLogo', meta.logoImage);
    indexHtml = replaceImgSrcById(indexHtml, 'heroImage', meta.heroImage);
    indexHtml = replaceTagTextById(indexHtml, 'outletName', meta.brandName);
    indexHtml = replaceTagTextById(indexHtml, 'outletBranch', meta.branch);
    indexHtml = replaceTagTextById(indexHtml, 'heroEyebrow', meta.heroEyebrow);
    indexHtml = replaceTagTextById(indexHtml, 'heroTitle', meta.heroTitle);
    indexHtml = replaceTagTextById(indexHtml, 'heroSubtitle', meta.heroSubtitle);
    indexHtml = replaceTagTextById(
        indexHtml,
        'contactSubtitle',
        `Hubungi ${meta.siteName} lewat WhatsApp, ikuti media sosial kami, atau buka petunjuk arah di Google Maps.`
    );
    indexHtml = replaceTagTextById(indexHtml, 'footerOutlet', `${meta.brandName} · ${meta.branch}`);
    indexHtml = indexHtml.replace(
        /(<details class="seo-card" id="faq">\s*<summary>)[\s\S]*?(<\/summary>)/,
        (_, open, close) => `${open}Pertanyaan Umum tentang Menu &amp; Harga ${escapeHtml(meta.siteName)}${close}`
    );
    indexHtml = replaceMarkedBlock(
        indexHtml,
        'LD-JSON',
        buildJsonLd(ctx, faqItems, {
            includeBreadcrumb: false,
            includeFullMenu: false,
            pageUrl: `${SITE_URL}/`,
            menuUrl: `${SITE_URL}/daftar-harga`,
        })
    );
    indexHtml = replaceMarkedBlock(indexHtml, 'PRICE-LINK-COUNT', statsText);
    indexHtml = replaceMarkedBlock(indexHtml, 'FAQ', faqHtml);
    fs.writeFileSync(indexPath, indexHtml, 'utf8');

    // 2. Sync daftar-harga.html
    const pricePath = path.join(ROOT, 'daftar-harga.html');
    let priceHtml = fs.readFileSync(pricePath, 'utf8');
    const priceTitle = meta.shortBranch
        ? `Daftar Harga Menu ${meta.displayBrand} Lengkap | ${meta.shortBranch}`
        : `Daftar Harga Menu ${meta.displayBrand} Lengkap`;
    const priceDesc = `Tabel daftar harga lengkap semua menu ${meta.siteName} terbaru: Promo Bundling, Rocket, Segar, Geprek, Hot Cheesy & Bucket.`;

    priceHtml = priceHtml.replace(/<title>[\s\S]*?<\/title>/i, () => `<title>${escapeHtml(priceTitle)}</title>`);
    priceHtml = replaceMetaContent(priceHtml, 'name', 'description', priceDesc);
    priceHtml = replaceMetaContent(priceHtml, 'property', 'og:site_name', meta.siteName);
    priceHtml = replaceMetaContent(priceHtml, 'property', 'og:title', priceTitle);
    priceHtml = replaceMetaContent(priceHtml, 'property', 'og:description', priceDesc);
    priceHtml = replaceMetaContent(priceHtml, 'name', 'twitter:title', priceTitle);
    priceHtml = replaceMetaContent(priceHtml, 'name', 'twitter:description', priceDesc);
    priceHtml = replaceImgSrcById(priceHtml, 'brandLogo', meta.logoImage);
    priceHtml = replaceTagTextById(priceHtml, 'outletName', meta.brandName);
    priceHtml = replaceTagTextById(priceHtml, 'outletBranch', meta.branch);
    priceHtml = replaceTagTextById(priceHtml, 'priceKicker', `${meta.displayBrand} · ${meta.shortBranch || meta.branch}`);
    priceHtml = replaceTagTextById(priceHtml, 'footerOutlet', `${meta.brandName} · ${meta.branch}`);
    priceHtml = priceHtml.replace(
        /(<details class="seo-card" id="faq" open>\s*<summary>)[\s\S]*?(<\/summary>)/,
        (_, open, close) => `${open}Pertanyaan Umum tentang Menu &amp; Harga ${escapeHtml(meta.siteName)}${close}`
    );
    priceHtml = replaceMarkedBlock(
        priceHtml,
        'LD-JSON',
        buildJsonLd(ctx, faqItems, {
            includeBreadcrumb: true,
            includeFullMenu: true,
            pageUrl: `${SITE_URL}/daftar-harga`,
            menuUrl: `${SITE_URL}/daftar-harga`,
        })
    );
    priceHtml = replaceMarkedBlock(
        priceHtml,
        'HERO-SUB',
        `Daftar harga lengkap ${ctx.activeMenus.length} menu aktif ${meta.displayBrand} ${meta.branch}${meta.address ? ` (${meta.address})` : ''} — mulai dari ${formatRupiah(ctx.minPrice)} hingga ${formatRupiah(ctx.maxPrice)}. Otomatis sinkron dengan katalog terbaru.`
    );
    priceHtml = replaceMarkedBlock(priceHtml, 'STATS-TEXT', statsText);
    priceHtml = replaceMarkedBlock(priceHtml, 'UPDATED-BADGE', updatedBadge);
    priceHtml = replaceMarkedBlock(priceHtml, 'CATEGORY-JUMP', buildCategoryJumpHtml(ctx.grouped));
    priceHtml = replaceMarkedBlock(priceHtml, 'PRICE-DIRECTORY', buildPriceDirectoryHtml(ctx.grouped));
    priceHtml = replaceMarkedBlock(priceHtml, 'FAQ', faqHtml);
    fs.writeFileSync(pricePath, priceHtml, 'utf8');

    // 3. Sync sitemap.xml
    const sitemapPath = path.join(ROOT, 'sitemap.xml');
    fs.writeFileSync(sitemapPath, buildSitemap(lastmod), 'utf8');

    console.log(`Synced SEO & outlet branding (${meta.siteName}): ${ctx.activeMenus.length} menus across ${ctx.grouped.length} categories (lastmod ${lastmod}).`);
}

main();
