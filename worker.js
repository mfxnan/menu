const CANONICAL_HOST = 'menurocketchicken.web.id';
const REDIRECT_HOSTS = new Set([
    'menu.rocketchicken.workers.dev',
    'www.menurocketchicken.web.id',
]);

const SECURITY_HEADERS = {
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-Frame-Options': 'SAMEORIGIN',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

function normalizeRedirectPath(pathname) {
    if (pathname === '/index.html') return '/';
    if (pathname === '/daftar-harga.html') return '/daftar-harga';
    if (pathname === '/admin.html') return '/admin';
    return pathname;
}

function escapeAttr(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

function slugifyMenu(value) {
    return String(value || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

function formatRupiah(price) {
    const num = Math.max(0, Math.round(Number(price) || 0));
    return `Rp ${num.toLocaleString('id-ID')}`;
}

function replaceMeta(html, attrName, attrValue, content) {
    const escaped = escapeAttr(content);
    const re = new RegExp(`(<meta\\s+${attrName}="${attrValue}"\\s+content=")[^"]*(")`, 'i');
    return html.replace(re, (_, prefix, suffix) => `${prefix}${escaped}${suffix}`);
}

async function applyMenuOgTags(html, menuParam, url, env) {
    const cleanParam = String(menuParam || '').trim();
    if (!cleanParam) return html;

    const dataRes = await env.ASSETS.fetch(new Request(new URL('/data/menu.json', url.origin)));
    if (!dataRes.ok) return html;
    const payload = await dataRes.json();
    const menus = Array.isArray(payload?.menus) ? payload.menus : [];
    const disabledCategories = new Set(
        (Array.isArray(payload?.disabled_categories) ? payload.disabled_categories : [])
            .map(c => String(c || '').trim().toLowerCase())
            .filter(Boolean)
    );
    const targetSlug = slugifyMenu(cleanParam);

    const item = menus.find(m => {
        if (!m) return false;
        const active = m.active !== undefined ? Boolean(m.active) : Boolean(m.is_available !== false);
        if (!active) return false;
        const cat = String(m.display_category || m.category || 'Lainnya').trim().toLowerCase();
        if (disabledCategories.has(cat)) return false;
        return String(m.id || '') === cleanParam || (targetSlug && slugifyMenu(m.name) === targetSlug);
    });
    if (!item) return html;

    const outlet = payload?.outlet || {};
    const brandRaw = String(outlet.name || 'Rocket Chicken').trim();
    const displayBrand = brandRaw === brandRaw.toUpperCase()
        ? brandRaw.toLowerCase().replace(/\b\w/g, c => c.toUpperCase())
        : brandRaw;
    const shortBranch = String(outlet.short_branch || '').trim();
    const siteLabel = shortBranch ? `${displayBrand} ${shortBranch}` : displayBrand;

    const priceText = formatRupiah(item.price);
    const title = `${item.name} — ${priceText} | ${siteLabel}`;
    const descParts = [
        item.description && item.description.toLowerCase() !== item.name.toLowerCase() ? item.description : '',
        item.category ? `Kategori ${item.category}` : '',
        `Harga ${priceText} di ${siteLabel}.`,
    ].filter(Boolean);
    const description = descParts.join(' · ');

    const canonicalSlug = slugifyMenu(item.name) || cleanParam;
    const shareUrl = `https://${CANONICAL_HOST}/?menu=${encodeURIComponent(canonicalSlug)}`;

    const rawImg = String(item.image_url || '').trim();
    const hasProductImg = Boolean(rawImg);
    const imageUrl = hasProductImg
        ? (/^https?:\/\//i.test(rawImg) ? rawImg : `https://${CANONICAL_HOST}/${rawImg.replace(/^\/+/, '')}`)
        : `https://${CANONICAL_HOST}/img/og-image.jpg?v=3`;

    let out = html.replace(/<title>[\s\S]*?<\/title>/i, () => `<title>${escapeAttr(title)}</title>`);
    out = replaceMeta(out, 'name', 'description', description);
    out = replaceMeta(out, 'property', 'og:title', title);
    out = replaceMeta(out, 'property', 'og:description', description);
    out = replaceMeta(out, 'property', 'og:url', shareUrl);
    out = replaceMeta(out, 'property', 'og:image', imageUrl);
    out = replaceMeta(out, 'property', 'og:image:width', hasProductImg ? '800' : '1200');
    out = replaceMeta(out, 'property', 'og:image:height', hasProductImg ? '600' : '630');
    out = replaceMeta(out, 'name', 'twitter:title', title);
    out = replaceMeta(out, 'name', 'twitter:description', description);
    out = replaceMeta(out, 'name', 'twitter:image', imageUrl);
    return out;
}

export default {
    async fetch(request, env) {
        const url = new URL(request.url);
        const host = url.hostname.toLowerCase();

        // Permanent 301 redirect from old workers.dev or www subdomain to canonical domain
        if (REDIRECT_HOSTS.has(host) || host.endsWith('.workers.dev')) {
            const target = new URL(request.url);
            target.protocol = 'https:';
            target.hostname = CANONICAL_HOST;
            target.pathname = normalizeRedirectPath(target.pathname);
            return Response.redirect(target.toString(), 301);
        }

        const assetResponse = await env.ASSETS.fetch(request);
        let response;

        const isHomeWithMenu =
            (url.pathname === '/' || url.pathname === '/index.html') &&
            url.searchParams.has('menu') &&
            assetResponse.ok &&
            (assetResponse.headers.get('content-type') || '').includes('text/html');

        if (isHomeWithMenu) {
            try {
                const html = await assetResponse.text();
                const enriched = await applyMenuOgTags(html, url.searchParams.get('menu'), url, env);
                response = new Response(enriched, assetResponse);
                response.headers.delete('content-length');
                response.headers.delete('etag');
            } catch {
                const fallback = await env.ASSETS.fetch(request);
                response = new Response(fallback.body, fallback);
            }
        } else {
            response = new Response(assetResponse.body, assetResponse);
        }

        for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
            if (!response.headers.has(key)) {
                response.headers.set(key, value);
            }
        }

        if (url.pathname === '/admin' || url.pathname === '/admin.html') {
            response.headers.set('X-Robots-Tag', 'noindex, nofollow');
            response.headers.set('Cache-Control', 'public, max-age=0, must-revalidate');
        }

        return response;
    },
};
