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
        const response = new Response(assetResponse.body, assetResponse);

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
