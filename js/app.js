const DATA_URL = 'data/menu.json';

const DEFAULT_CATEGORY_ORDER = [
    'Paket Promo',
    'Paket Catering',
    'Paket Segar',
    'Lainnya',
    'Chicken Produk',
    'Paket Bucket',
    'Ayam Utuh',
    'Paket Rocket',
    'Paket Sehat',
    'Paket Roma',
    'Paket Geprek Kosek',
    'Paket Geprek Matah',
    'Paket Geprek Terasi',
    'Paket Hot Cheesy',
    'Minuman'
];

const menuGrid = document.getElementById('menuGrid');
const categoryList = document.getElementById('categoryList');
const catalogTools = document.querySelector('.catalog-tools');
const menuSection = document.getElementById('menu');
const statusLabel = document.getElementById('connectionStatus');
const searchInput = document.getElementById('searchInput');
const clearSearchBtn = document.getElementById('clearSearch');
const backToTopBtn = document.getElementById('backToTop');
const menuModal = document.getElementById('menuModal');
const modalCloseBtn = document.getElementById('modalCloseBtn');
const modalPhoto = document.getElementById('modalPhoto');
const modalCategory = document.getElementById('modalCategory');
const modalTitle = document.getElementById('modalTitle');
const modalDescription = document.getElementById('modalDescription');
const modalPrice = document.getElementById('modalPrice');
const modalShareBtn = document.getElementById('modalShareBtn');
const modalWaBtn = document.getElementById('modalWaBtn');
const rupiah = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });

let menuItems = [];
let categoryOrder = [...DEFAULT_CATEGORY_ORDER];
let disabledCategories = new Set();
let activeCategory = '';
let categoryCarousel = null;
let outletPhone = '';
let outletLabel = 'Rocket Chicken KS Tubun';
let lastFocusedCard = null;
let currentModalItem = null;
let initialDeepLinkHandled = false;
let toastTimeout;

function showToast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.add('visible');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => toast.classList.remove('visible'), 3600);
}

function setConnection(message, state = '') {
    statusLabel.textContent = message;
    statusLabel.className = `connection ${state}`.trim();
}

function makeElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
}

function safeImageUrl(url) {
    if (!url) return '';
    try {
        const parsed = new URL(url, window.location.href);
        return ['http:', 'https:'].includes(parsed.protocol) ? parsed.href : '';
    } catch {
        return '';
    }
}

function safeExternalUrl(url) {
    if (!url) return '';
    try {
        const parsed = new URL(String(url).trim());
        return ['http:', 'https:'].includes(parsed.protocol) ? parsed.href : '';
    } catch {
        return '';
    }
}

function setLinkButton(id, href) {
    const el = document.getElementById(id);
    if (!el) return;
    if (href) {
        el.href = href;
        el.classList.remove('hidden');
    } else {
        el.removeAttribute('href');
        el.classList.add('hidden');
    }
}

function applyOutletInfo(outlet) {
    if (!outlet || typeof outlet !== 'object') return;

    const name = String(outlet.name || 'ROCKET CHICKEN').trim();
    const branch = String(outlet.branch || 'Outlet KS Tubun - Rejasari - Purwokerto').trim();
    const shortBranch = String(outlet.short_branch || branch.split('-')[0] || '').trim();
    document.getElementById('outletName').textContent = name;
    document.getElementById('outletBranch').textContent = branch;
    document.getElementById('footerOutlet').textContent = `${name} · ${branch}`;

    const logoSrc = safeImageUrl(outlet.logo_image || '');
    const brandLogo = document.getElementById('brandLogo');
    if (brandLogo && logoSrc) {
        brandLogo.src = logoSrc;
    }

    const heroSrc = safeImageUrl(outlet.hero_image || '');
    const heroImg = document.getElementById('heroImage');
    if (heroImg && heroSrc) {
        heroImg.src = heroSrc;
        heroImg.alt = `Produk ${name}`;
    }

    const heroEyebrow = document.getElementById('heroEyebrow');
    if (heroEyebrow && outlet.hero_eyebrow) {
        heroEyebrow.textContent = String(outlet.hero_eyebrow).trim();
    }
    const heroTitle = document.getElementById('heroTitle');
    if (heroTitle && outlet.hero_title) {
        heroTitle.textContent = String(outlet.hero_title).trim();
    }
    const heroSubtitle = document.getElementById('heroSubtitle');
    if (heroSubtitle && outlet.hero_subtitle) {
        heroSubtitle.textContent = String(outlet.hero_subtitle).trim();
    }

    const contactSub = document.getElementById('contactSubtitle');
    if (contactSub && shortBranch) {
        contactSub.textContent = `Hubungi ${name} ${shortBranch} lewat WhatsApp, ikuti media sosial kami, atau buka petunjuk arah di Google Maps.`;
    }

    const rawDigits = String(outlet.whatsapp || '').replace(/\D/g, '');
    const phone = rawDigits.startsWith('0')
        ? `62${rawDigits.slice(1)}`
        : (rawDigits.startsWith('8') ? `62${rawDigits}` : rawDigits);
    outletPhone = phone;
    outletLabel = shortBranch ? `${name} (${shortBranch})` : name;
    const waText = String(outlet.whatsapp_message || `Halo ${name} ${shortBranch}, saya ingin bertanya tentang menu dan harga.`).trim();
    const waHref = phone ? `https://wa.me/${phone}?text=${encodeURIComponent(waText)}` : '';

    const mapsHref = safeExternalUrl(outlet.maps_url);
    const igHref = safeExternalUrl(outlet.instagram_url);
    const tiktokHref = safeExternalUrl(outlet.tiktok_url);
    const fbHref = safeExternalUrl(outlet.facebook_url);

    setLinkButton('contactWaBtn', waHref);
    setLinkButton('contactMapsBtn', mapsHref);
    setLinkButton('contactIgBtn', igHref);
    setLinkButton('contactTiktokBtn', tiktokHref);
    setLinkButton('contactFbBtn', fbHref);

    setLinkButton('headerMapsBtn', mapsHref);
    setLinkButton('heroMapsBtn', mapsHref);

    const headerWa = document.getElementById('headerWaBtn');
    if (waHref) {
        headerWa.href = waHref;
        headerWa.target = '_blank';
        headerWa.rel = 'noopener noreferrer';
        headerWa.textContent = 'WhatsApp';
    } else {
        headerWa.href = '#kontak';
        headerWa.removeAttribute('target');
        headerWa.removeAttribute('rel');
        headerWa.textContent = 'Hubungi outlet';
    }

    const meta = document.getElementById('outletMeta');
    meta.replaceChildren();
    if (outlet.address) meta.append(makeElement('span', '', `📍 ${String(outlet.address).trim()}`));
    if (outlet.hours) meta.append(makeElement('span', '', `🕒 ${String(outlet.hours).trim()}`));
}

function normalizeMenuItem(item) {
    if (!item) return null;
    const active = item.active !== undefined ? Boolean(item.active) : Boolean(item.is_available !== false);
    if (!active) return null;
    const category = String(item.display_category || item.category || 'Lainnya').trim() || 'Lainnya';
    if (disabledCategories.has(category.toLowerCase())) return null;
    return {
        id: String(item.id || ''),
        name: String(item.name || '').trim(),
        description: String(item.description || '').trim(),
        category,
        price: Number(item.price) || 0,
        image_url: safeImageUrl(item.image_url || ''),
        search_terms: String(item.search_terms || '').trim(),
        sort_order: Number.isFinite(Number(item.sort_order)) ? Number(item.sort_order) : 999
    };
}

function renderCategories() {
    const categories = [...new Set(menuItems.map(item => item.category).filter(Boolean))];
    const categoryRanks = new Map(categoryOrder.map((category, index) => [category, index]));
    categories.sort((first, second) => {
        const firstRank = categoryRanks.get(first);
        const secondRank = categoryRanks.get(second);
        if (firstRank !== undefined && secondRank !== undefined) return firstRank - secondRank;
        if (firstRank !== undefined) return -1;
        if (secondRank !== undefined) return 1;
        return first.localeCompare(second, 'id', { sensitivity: 'base' });
    });

    if (!categories.includes(activeCategory)) activeCategory = categories[0] || '';
    categoryCarousel?.destroy();
    categoryCarousel = null;
    categoryList.replaceChildren();

    const selectCategory = category => {
        if (!categories.includes(category)) return;
        const changed = activeCategory !== category;
        const hadSearch = Boolean(searchInput.value.trim());
        activeCategory = category;
        if (hadSearch) {
            searchInput.value = '';
        }
        categoryList.querySelectorAll('.category-button').forEach(categoryButton => {
            const isActive = categoryButton.dataset.category === activeCategory;
            categoryButton.classList.toggle('active', isActive);
            categoryButton.setAttribute('aria-pressed', String(isActive));
        });
        if (changed || hadSearch) {
            renderMenu();
            if (catalogTools?.classList.contains('is-stuck') && menuSection) {
                const top = menuSection.getBoundingClientRect().top + window.scrollY - 8;
                window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
            }
        }
    };

    const goToCategoryIndex = targetIndex => {
        if (!categoryCarousel || targetIndex < 0 || targetIndex >= categories.length) return;
        const total = categories.length;
        const current = categoryCarousel.index;
        if (current === targetIndex) return;
        const forward = (targetIndex - current + total) % total;
        const backward = (current - targetIndex + total) % total;
        categoryCarousel.go(forward <= backward ? `+${forward}` : `-${backward}`);
    };

    categories.forEach(category => {
        const slide = makeElement('li', 'splide__slide');
        const button = makeElement('button', `category-button${activeCategory === category ? ' active' : ''}`, category);
        button.type = 'button';
        button.dataset.category = category;
        button.setAttribute('aria-pressed', String(activeCategory === category));
        slide.append(button);
        categoryList.append(slide);
    });

    categoryList.onclick = event => {
        const button = event.target.closest('.category-button');
        if (!button || !categoryList.contains(button)) return;
        const category = button.dataset.category;
        const index = categories.indexOf(category);
        if (index === -1) return;
        goToCategoryIndex(index);
        selectCategory(category);
    };

    if (categories.length && window.Splide) {
        categoryCarousel = new window.Splide('#categoryCarousel', {
            type: 'loop',
            autoWidth: true,
            start: Math.max(0, categories.indexOf(activeCategory)),
            focus: 0,
            trimSpace: false,
            drag: true,
            arrows: false,
            pagination: false,
            gap: '8px',
            padding: '5rem',
            breakpoints: {
                850: { gap: '7px', padding: '40px' },
                620: { gap: '6px', padding: '16px' }
            }
        });
        categoryCarousel.on('moved', index => {
            if (!searchInput.value.trim()) selectCategory(categories[index]);
        });
        categoryCarousel.mount();
        requestAnimationFrame(() => categoryCarousel?.refresh());
        document.fonts?.ready?.then(() => categoryCarousel?.refresh());
    }
}

function sortItemsForDisplay(items) {
    const categoryRanks = new Map(categoryOrder.map((cat, idx) => [cat, idx]));
    return [...items].sort((a, b) => {
        if (a.category !== b.category) {
            const rankA = categoryRanks.get(a.category);
            const rankB = categoryRanks.get(b.category);
            if (rankA !== undefined && rankB !== undefined) return rankA - rankB;
            if (rankA !== undefined) return -1;
            if (rankB !== undefined) return 1;
            return a.category.localeCompare(b.category, 'id', { sensitivity: 'base' });
        }
        if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order;
        return a.name.localeCompare(b.name, 'id', { sensitivity: 'base' });
    });
}

function normalizeSearchText(value) {
    return String(value || '')
        .toLocaleLowerCase('id-ID')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, ' ')
        .trim();
}

function renderMenu() {
    const query = normalizeSearchText(searchInput.value);
    const tokens = query ? query.split(' ') : [];
    const isSearching = tokens.length > 0;
    clearSearchBtn.classList.toggle('hidden', !isSearching);

    let filtered = menuItems.filter(item => {
        if (!isSearching) return item.category === activeCategory;
        const searchText = normalizeSearchText(`${item.name} ${item.description} ${item.category} ${item.search_terms}`);
        return tokens.every(token => searchText.includes(token));
    });

    filtered = sortItemsForDisplay(filtered);

    document.getElementById('resultCount').textContent = isSearching
        ? `${filtered.length} menu ditemukan di semua kategori`
        : `${filtered.length} menu · ${activeCategory || 'Semua'}`;

    menuGrid.replaceChildren();

    if (!menuItems.length) {
        const empty = makeElement('div', 'empty-state');
        empty.append(makeElement('h3', '', 'Menu sedang disiapkan'));
        empty.append(makeElement('p', '', `Daftar menu ${outletLabel} belum tersedia. Coba muat ulang setelah beberapa saat.`));
        menuGrid.append(empty);
        return;
    }

    if (!filtered.length) {
        const empty = makeElement('div', 'empty-state');
        empty.append(makeElement('h3', '', 'Menu tidak ditemukan'));
        empty.append(makeElement('p', '', 'Coba kata pencarian lain atau hapus filter pencarian untuk melihat semua kategori.'));
        menuGrid.append(empty);
        return;
    }

    filtered.forEach((item, index) => {
        const card = makeElement('article', 'menu-card');
        card.style.animationDelay = `${Math.min(index * 30, 180)}ms`;
        card.tabIndex = 0;
        card.setAttribute('role', 'button');
        card.setAttribute('aria-label', `Lihat detail ${item.name}, ${rupiah.format(item.price)}`);

        const photo = makeElement('div', 'menu-photo');
        if (item.image_url) {
            const image = document.createElement('img');
            image.src = item.image_url;
            image.alt = item.name;
            image.width = 800;
            image.height = 600;
            image.loading = index < 8 ? 'eager' : 'lazy';
            image.decoding = index < 8 ? 'sync' : 'async';
            image.onerror = () => {
                image.remove();
                photo.prepend(makeElement('div', 'photo-fallback', 'Foto menu'));
            };
            photo.append(image);
        } else {
            photo.append(makeElement('div', 'photo-fallback', 'Rocket Chicken'));
        }

        const content = makeElement('div', 'menu-content');
        content.append(makeElement('div', 'menu-category', item.category || 'Menu'));
        content.append(makeElement('h3', '', item.name));
        content.append(makeElement('p', 'menu-description', item.description || 'Menu Rocket Chicken favoritmu.'));

        const priceRow = makeElement('div', 'menu-price-row');
        priceRow.append(makeElement('div', 'menu-price', rupiah.format(item.price)));
        priceRow.append(makeElement('span', 'menu-detail-hint', 'Detail ↗'));
        content.append(priceRow);

        card.append(photo, content);
        card.addEventListener('click', () => openMenuModal(item, card));
        card.addEventListener('keydown', event => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                openMenuModal(item, card);
            }
        });
        menuGrid.append(card);
    });
}

function slugifyMenu(value) {
    return String(value || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

function getMenuShareUrl(item) {
    const slug = slugifyMenu(item?.name) || String(item?.id || '').trim();
    const url = new URL(`${window.location.origin}/`);
    if (slug) url.searchParams.set('menu', slug);
    return url.toString();
}

function updateMenuUrlParam(item) {
    try {
        const url = new URL(window.location.href);
        if (item) {
            const slug = slugifyMenu(item.name) || String(item.id || '').trim();
            if (slug) url.searchParams.set('menu', slug);
        } else {
            if (!url.searchParams.has('menu')) return;
            url.searchParams.delete('menu');
        }
        window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
    } catch {
        // Ignore history API restrictions
    }
}

async function copyTextToClipboard(text) {
    if (navigator.clipboard?.writeText) {
        try {
            await navigator.clipboard.writeText(text);
            return true;
        } catch {
            // Fall through to execCommand fallback
        }
    }
    try {
        const helper = document.createElement('textarea');
        helper.value = text;
        helper.setAttribute('readonly', '');
        helper.style.position = 'fixed';
        helper.style.opacity = '0';
        document.body.append(helper);
        helper.select();
        const ok = document.execCommand('copy');
        helper.remove();
        return ok;
    } catch {
        return false;
    }
}

async function shareCurrentMenu() {
    if (!currentModalItem) return;
    const item = currentModalItem;
    const shareUrl = getMenuShareUrl(item);
    const priceText = rupiah.format(item.price);
    const shareTitle = `${item.name} (${priceText}) — ${outletLabel}`;
    const shareText = `Cek menu ${item.name} (${priceText}) di ${outletLabel}:`;

    if (typeof navigator.share === 'function') {
        try {
            await navigator.share({ title: shareTitle, text: shareText, url: shareUrl });
            return;
        } catch (err) {
            if (err?.name === 'AbortError') return;
        }
    }

    const copied = await copyTextToClipboard(shareUrl);
    showToast(copied ? 'Link menu disalin! Siap dibagikan.' : `Salin link ini: ${shareUrl}`);
}

function findMenuByParam(menuParam) {
    const cleanParam = String(menuParam || '').trim();
    if (!cleanParam) return null;
    const targetSlug = slugifyMenu(cleanParam);
    return menuItems.find(item => (
        item.id === cleanParam || (targetSlug && slugifyMenu(item.name) === targetSlug)
    )) || null;
}

function openMenuModal(item, triggerEl = null, { updateUrl = true } = {}) {
    if (!menuModal || !item) return;
    lastFocusedCard = triggerEl;
    currentModalItem = item;

    modalPhoto.replaceChildren();
    if (item.image_url) {
        const img = document.createElement('img');
        img.src = item.image_url;
        img.alt = item.name;
        img.width = 800;
        img.height = 600;
        img.onerror = () => {
            modalPhoto.replaceChildren(makeElement('div', 'photo-fallback', 'Foto menu'));
        };
        modalPhoto.append(img);
    } else {
        modalPhoto.append(makeElement('div', 'photo-fallback', 'Rocket Chicken'));
    }

    modalCategory.textContent = item.category || 'Menu';
    modalTitle.textContent = item.name;
    modalDescription.textContent = item.description || 'Menu Rocket Chicken favoritmu.';
    modalPrice.textContent = rupiah.format(item.price);

    if (outletPhone) {
        const message = `Halo ${outletLabel}, saya ingin bertanya tentang menu ${item.name} (${rupiah.format(item.price)}).`;
        modalWaBtn.href = `https://wa.me/${outletPhone}?text=${encodeURIComponent(message)}`;
        modalWaBtn.classList.remove('hidden');
    } else {
        modalWaBtn.removeAttribute('href');
        modalWaBtn.classList.add('hidden');
    }

    if (updateUrl) updateMenuUrlParam(item);

    menuModal.classList.remove('hidden');
    menuModal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    modalCloseBtn?.focus();
}

function closeMenuModal() {
    if (!menuModal || menuModal.classList.contains('hidden')) return;
    menuModal.classList.add('hidden');
    menuModal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    currentModalItem = null;
    updateMenuUrlParam(null);
    if (lastFocusedCard && document.contains(lastFocusedCard)) {
        lastFocusedCard.focus();
    }
    lastFocusedCard = null;
}

function updateScrollUI() {
    const y = window.scrollY || document.documentElement.scrollTop;
    backToTopBtn?.classList.toggle('visible', y > 480);
    if (catalogTools) {
        const stuck = catalogTools.getBoundingClientRect().top <= 1 && y > 200;
        catalogTools.classList.toggle('is-stuck', stuck);
    }
}

function formatUpdatedDate(isoString) {
    if (!isoString) return 'Daftar harga aktif';
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return 'Daftar harga aktif';
    return `Diperbarui ${date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}`;
}

function updatePriceLinkSummary() {
    const countEl = document.getElementById('priceLinkCount');
    if (!countEl || !menuItems.length) return;
    const categories = new Set(menuItems.map(item => item.category));
    countEl.textContent = `${menuItems.length} menu aktif dalam ${categories.size} kategori`;
}

async function loadMenu() {
    setConnection('Memuat daftar menu...');
    menuGrid.innerHTML = '<div class="skeleton" aria-label="Memuat menu"></div>';

    let payload;
    try {
        const response = await fetch(DATA_URL, { cache: 'no-cache' });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        payload = await response.json();
    } catch (error) {
        setConnection('Gagal memuat daftar menu', 'error');
        menuItems = [];
        renderCategories();
        renderMenu();
        showToast(`Daftar menu belum dapat dimuat: ${error.message}`);
        return;
    }

    const rawList = Array.isArray(payload) ? payload : (Array.isArray(payload?.menus) ? payload.menus : []);
    disabledCategories = new Set(
        (!Array.isArray(payload) && Array.isArray(payload?.disabled_categories) ? payload.disabled_categories : [])
            .map(c => String(c || '').trim().toLowerCase())
            .filter(Boolean)
    );
    if (!Array.isArray(payload)) {
        if (Array.isArray(payload?.category_order) && payload.category_order.length) {
            categoryOrder = payload.category_order.map(c => String(c).trim()).filter(Boolean);
        }
        applyOutletInfo(payload?.outlet);
        setConnection(formatUpdatedDate(payload?.updated_at), 'online');
    } else {
        setConnection('Daftar harga aktif', 'online');
    }

    menuItems = rawList.map(normalizeMenuItem).filter(Boolean);

    let deepLinkParam = '';
    let deepLinkItem = null;
    if (!initialDeepLinkHandled) {
        initialDeepLinkHandled = true;
        deepLinkParam = String(new URLSearchParams(window.location.search).get('menu') || '').trim();
        if (deepLinkParam) {
            deepLinkItem = findMenuByParam(deepLinkParam);
            if (deepLinkItem?.category) {
                activeCategory = deepLinkItem.category;
            }
        }
    }

    renderCategories();
    renderMenu();
    updatePriceLinkSummary();

    if (deepLinkItem) {
        openMenuModal(deepLinkItem, null, { updateUrl: true });
    } else if (deepLinkParam) {
        updateMenuUrlParam(null);
        showToast('Menu yang dicari sudah tidak tersedia.');
    }
}

searchInput.addEventListener('input', renderMenu);
clearSearchBtn.addEventListener('click', () => {
    searchInput.value = '';
    searchInput.focus();
    renderMenu();
});
document.getElementById('refreshMenu').addEventListener('click', loadMenu);

modalShareBtn?.addEventListener('click', shareCurrentMenu);
modalCloseBtn?.addEventListener('click', closeMenuModal);
menuModal?.addEventListener('click', event => {
    if (event.target === menuModal) closeMenuModal();
});
window.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeMenuModal();
});
backToTopBtn?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
});
window.addEventListener('scroll', updateScrollUI, { passive: true });
window.addEventListener('load', () => categoryCarousel?.refresh());

loadMenu();
updateScrollUI();
