const DATA_URL = 'data/menu.json';

const rupiah = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0
});

let allItems = [];
let categoryOrder = [];

const searchInput = document.getElementById('priceSearchInput');
const clearSearchBtn = document.getElementById('clearPriceSearch');
const resultCountEl = document.getElementById('priceResultCount');
const updatedBadgeEl = document.getElementById('priceUpdatedBadge');
const jumpContainer = document.getElementById('categoryJump');
const directoryEl = document.getElementById('priceDirectory');
const backToTopBtn = document.getElementById('backToTop');

function slugify(text) {
    return String(text || '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'kategori';
}

function makeEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
}

function normalizeText(value) {
    return String(value || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, ' ')
        .trim();
}

function formatUpdatedDate(isoString) {
    if (!isoString) return 'Daftar harga aktif';
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return 'Daftar harga aktif';
    return `Diperbarui ${d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}`;
}

function normalizeWhatsApp(phone) {
    const digits = String(phone || '').replace(/\D/g, '');
    if (!digits) return '';
    if (digits.startsWith('0')) return `62${digits.slice(1)}`;
    if (digits.startsWith('8')) return `62${digits}`;
    return digits;
}

function safeUrl(value) {
    const trimmed = String(value || '').trim();
    if (!trimmed) return '';
    try {
        const parsed = new URL(trimmed);
        return ['http:', 'https:'].includes(parsed.protocol) ? parsed.href : '';
    } catch {
        return '';
    }
}

function safeImageUrl(value) {
    const trimmed = String(value || '').trim();
    if (!trimmed) return '';
    try {
        const parsed = new URL(trimmed, window.location.href);
        return ['http:', 'https:'].includes(parsed.protocol) ? parsed.href : '';
    } catch {
        return '';
    }
}

function applyOutletInfo(outlet) {
    if (!outlet || typeof outlet !== 'object') return;
    const brandName = String(outlet.name || 'ROCKET CHICKEN').trim();
    const branch = String(outlet.branch || '').trim();
    const shortBranch = String(outlet.short_branch || branch.split('-')[0] || '').trim();
    const hours = String(outlet.hours || '').trim();
    const address = String(outlet.address || '').trim();

    const outletNameEl = document.getElementById('outletName');
    const outletBranchEl = document.getElementById('outletBranch');
    const footerOutletEl = document.getElementById('footerOutlet');
    const outletMetaEl = document.getElementById('outletMeta');
    const brandLogoEl = document.getElementById('brandLogo');
    const priceKickerEl = document.getElementById('priceKicker');

    if (outletNameEl) outletNameEl.textContent = brandName.toUpperCase();
    if (outletBranchEl) outletBranchEl.textContent = branch;
    if (footerOutletEl) footerOutletEl.textContent = [brandName, branch].filter(Boolean).join(' · ');
    if (priceKickerEl && shortBranch) priceKickerEl.textContent = `${brandName} · ${shortBranch}`;
    const logoSrc = safeImageUrl(outlet.logo_image || '');
    if (brandLogoEl && logoSrc) brandLogoEl.src = logoSrc;

    if (outletMetaEl) {
        outletMetaEl.replaceChildren();
        if (address) outletMetaEl.append(makeEl('span', '', `📍 ${address}`));
        if (hours) {
            const label = /^buka\b/i.test(hours) ? hours : `Buka ${hours}`;
            outletMetaEl.append(makeEl('span', '', `🕒 ${label}`));
        }
    }

    const waPhone = normalizeWhatsApp(outlet.whatsapp);
    const waText = encodeURIComponent(outlet.whatsapp_message || `Halo ${brandName}, saya mau tanya menu yang tersedia hari ini.`);
    const waUrl = waPhone ? `https://wa.me/${waPhone}?text=${waText}` : '';
    const mapsUrl = safeUrl(outlet.maps_url);

    const headerWaBtn = document.getElementById('headerWaBtn');
    const heroWaBtn = document.getElementById('heroWaBtn');
    const contactWaBtn = document.getElementById('contactWaBtn');
    const contactMapsBtn = document.getElementById('contactMapsBtn');

    if (waUrl) {
        [headerWaBtn, heroWaBtn, contactWaBtn].forEach(btn => {
            if (!btn) return;
            btn.href = waUrl;
            btn.target = '_blank';
            btn.rel = 'noopener noreferrer';
            btn.classList.remove('hidden');
        });
        if (headerWaBtn) headerWaBtn.textContent = 'Chat WhatsApp';
    }
    if (mapsUrl && contactMapsBtn) {
        contactMapsBtn.href = mapsUrl;
        contactMapsBtn.classList.remove('hidden');
    }
}

function getCategoryRank(category) {
    const idx = categoryOrder.findIndex(c => c.toLowerCase() === String(category || '').toLowerCase());
    return idx === -1 ? 9999 : idx;
}

function sortItems(items) {
    return [...items].sort((a, b) => {
        const catDiff = getCategoryRank(a.category) - getCategoryRank(b.category);
        if (catDiff !== 0) return catDiff;
        const orderDiff = (Number(a.sort_order) || 9999) - (Number(b.sort_order) || 9999);
        if (orderDiff !== 0) return orderDiff;
        return String(a.name).localeCompare(String(b.name), 'id');
    });
}

function renderDirectory() {
    const query = normalizeText(searchInput ? searchInput.value : '');
    const tokens = query ? query.split(' ') : [];

    if (clearSearchBtn) {
        clearSearchBtn.classList.toggle('hidden', !query);
    }

    const filtered = sortItems(allItems).filter(item => {
        if (!tokens.length) return true;
        const hay = normalizeText(`${item.name} ${item.category} ${item.description} ${item.search_terms}`);
        return tokens.every(t => hay.includes(t));
    });

    const grouped = new Map();
    filtered.forEach(item => {
        if (!grouped.has(item.category)) grouped.set(item.category, []);
        grouped.get(item.category).push(item);
    });

    if (resultCountEl) {
        resultCountEl.textContent = query
            ? `${filtered.length} menu cocok untuk "${searchInput.value.trim()}"`
            : `${filtered.length} menu aktif dalam ${grouped.size} kategori`;
    }

    if (jumpContainer) {
        jumpContainer.replaceChildren();
        grouped.forEach((items, category) => {
            const li = document.createElement('li');
            const a = makeEl('a', 'cat-jump-link');
            a.href = `#cat-${slugify(category)}`;
            a.append(document.createTextNode(category));
            a.append(makeEl('span', 'cat-jump-count', `(${items.length})`));
            li.append(a);
            jumpContainer.append(li);
        });
    }

    if (!directoryEl) return;
    directoryEl.replaceChildren();

    if (!filtered.length) {
        const empty = makeEl('div', 'empty-state');
        empty.append(makeEl('h3', '', 'Menu tidak ditemukan'));
        empty.append(makeEl('p', '', 'Coba kata kunci lain atau hapus pencarian untuk melihat seluruh daftar harga.'));
        directoryEl.append(empty);
        return;
    }

    grouped.forEach((items, category) => {
        const card = makeEl('article', 'price-table-card');
        card.id = `cat-${slugify(category)}`;

        const head = makeEl('div', 'price-table-head');
        head.append(makeEl('h2', '', category));
        head.append(makeEl('span', 'price-table-count', `${items.length} menu`));
        card.append(head);

        const ul = makeEl('ul', 'price-rows');
        items.forEach(item => {
            const li = makeEl('li', 'price-row');
            const main = makeEl('div', 'price-row-main');
            main.append(makeEl('span', 'price-row-name', item.name));
            const desc = String(item.description || '').trim();
            if (desc && desc.toLowerCase() !== String(item.name || '').trim().toLowerCase()) {
                main.append(makeEl('span', 'price-row-desc', desc));
            }
            li.append(main);
            li.append(makeEl('strong', 'price-row-price', rupiah.format(Number(item.price) || 0)));
            ul.append(li);
        });

        card.append(ul);
        directoryEl.append(card);
    });
}

async function initPricePage() {
    try {
        const res = await fetch(DATA_URL, { cache: 'no-cache' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const payload = await res.json();
        const rawMenus = Array.isArray(payload) ? payload : (Array.isArray(payload?.menus) ? payload.menus : []);
        if (!Array.isArray(payload)) {
            if (Array.isArray(payload.category_order)) {
                categoryOrder = payload.category_order.map(c => String(c).trim()).filter(Boolean);
            }
            applyOutletInfo(payload.outlet);
            if (updatedBadgeEl) {
                updatedBadgeEl.textContent = formatUpdatedDate(payload.updated_at);
            }
        }

        const disabledCategories = new Set(
            (!Array.isArray(payload) && Array.isArray(payload?.disabled_categories) ? payload.disabled_categories : [])
                .map(c => String(c || '').trim().toLowerCase())
                .filter(Boolean)
        );

        allItems = rawMenus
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
                search_terms: String(item.search_terms || '').trim(),
                sort_order: Number(item.sort_order) || 9999
            }));

        renderDirectory();
    } catch {
        // Pre-rendered static HTML remains intact as fallback if fetch fails
    }
}

if (searchInput) {
    searchInput.addEventListener('input', renderDirectory);
}
if (clearSearchBtn) {
    clearSearchBtn.addEventListener('click', () => {
        if (!searchInput) return;
        searchInput.value = '';
        searchInput.focus();
        renderDirectory();
    });
}
if (backToTopBtn) {
    window.addEventListener('scroll', () => {
        backToTopBtn.classList.toggle('visible', window.scrollY > 360);
    }, { passive: true });
    backToTopBtn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });
}

initPricePage();
