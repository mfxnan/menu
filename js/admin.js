(() => {
    const DATA_URL = 'data/menu.json';
    const DRAFT_STORAGE_KEY = 'rc-ks-tubun-menus-draft-v1';
    const AUTH_STORAGE_KEY = 'rc-ks-tubun-admin-auth-v1';
    const VALID_VIEWS = ['ringkasan', 'produk', 'kategori', 'pengaturan'];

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

    const DEFAULT_OUTLET = {
        name: 'ROCKET CHICKEN',
        branch: 'Outlet KS Tubun - Rejasari - Purwokerto',
        short_branch: 'KS Tubun Purwokerto',
        city: 'Purwokerto Barat',
        region: 'Jawa Tengah',
        address: 'Jl. KS Tubun, Rejasari, Purwokerto Barat, Banyumas',
        hours: 'Buka setiap hari, jam 09.00 - 22.00 WIB',
        whatsapp: '6287716211819',
        whatsapp_message: 'Halo Rocket Chicken KS Tubun, saya ingin bertanya tentang menu dan harga.',
        maps_url: '',
        instagram_url: 'https://instagram.com/rckstubun',
        tiktok_url: '',
        facebook_url: '',
        logo_image: 'img/logo.jpg',
        hero_image: 'img/hero.webp',
        hero_eyebrow: 'Pengin Makan Enakk? · KS Tubun',
        hero_title: 'Menu & Harga Rocket Chicken',
        hero_subtitle: 'Cek daftar menu dan harga terbaru Rocket Chicken outlet KS Tubun, lalu hubungi kami lewat WhatsApp atau kunjungi langsung outletnya.'
    };

    const DEFAULT_GH = {
        owner: 'mfxnan',
        repo: 'menu',
        branch: 'gh-pages',
        path: 'data/menu.json'
    };

    const $ = id => document.getElementById(id);
    const fmt = n => 'Rp' + Number(n || 0).toLocaleString('id-ID');

    let state = {
        updated_at: new Date().toISOString(),
        outlet: { ...DEFAULT_OUTLET },
        category_order: [...DEFAULT_CATEGORY_ORDER],
        disabled_categories: [],
        menus: []
    };

    let dirtyCount = 0;
    let currentView = 'ringkasan';
    let selectedIds = new Set();
    let isPublishing = false;
    let authSession = null; // { mode: 'github' | 'local', token?, owner?, repo?, branch?, path?, userLogin?, avatarUrl?, remember? }

    /* ===========================
       HELPERS
       =========================== */
    function generateId() {
        if (window.crypto?.randomUUID) return window.crypto.randomUUID();
        return `menu-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    }

    function encodeUtf8Base64(text) {
        const bytes = new TextEncoder().encode(text);
        let binary = '';
        const chunkSize = 0x8000;
        for (let i = 0; i < bytes.length; i += chunkSize) {
            binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
        }
        return btoa(binary);
    }

    function decodeUtf8Base64(base64) {
        const binary = atob(String(base64 || '').replace(/\s+/g, ''));
        const bytes = Uint8Array.from(binary, ch => ch.charCodeAt(0));
        return new TextDecoder().decode(bytes);
    }

    function safePreviewUrl(url) {
        if (!url) return '';
        try {
            const parsed = new URL(url, window.location.href);
            return ['http:', 'https:'].includes(parsed.protocol) ? parsed.href : '';
        } catch {
            return '';
        }
    }

    function normalizeWhatsapp(raw) {
        const digits = String(raw || '').replace(/\D/g, '');
        if (!digits) return '';
        if (digits.startsWith('0')) return '62' + digits.slice(1);
        if (digits.startsWith('8')) return '62' + digits;
        return digits;
    }

    function formatDateTime(iso) {
        if (!iso) return '—';
        const d = new Date(iso);
        if (Number.isNaN(d.getTime())) return '—';
        return d.toLocaleString('id-ID', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    function showNotice(kind, text) {
        const wrap = $('noticeWrap');
        const box = $('noticeBox');
        const textEl = $('noticeText');
        if (!wrap || !box || !textEl) return;
        box.className = `notice ${kind}`;
        textEl.textContent = text;
        wrap.classList.remove('hidden');
    }

    function hideNotice() {
        $('noticeWrap')?.classList.add('hidden');
    }

    function normalizeItem(raw) {
        return {
            id: String(raw?.id || generateId()),
            name: String(raw?.name || '').trim(),
            category: String(raw?.display_category || raw?.category || 'Lainnya').trim() || 'Lainnya',
            description: String(raw?.description || '').trim(),
            price: Number.isFinite(Number(raw?.price)) ? Math.max(0, Math.round(Number(raw.price))) : 0,
            image_url: String(raw?.image_url || '').trim(),
            search_terms: String(raw?.search_terms || '').trim(),
            active: raw?.active !== undefined ? Boolean(raw.active) : true,
            sort_order: Number.isFinite(Number(raw?.sort_order)) ? Number(raw.sort_order) : 100,
            updated_at: raw?.updated_at || new Date().toISOString()
        };
    }

    function normalizeDataset(payload) {
        if (Array.isArray(payload)) {
            return {
                updated_at: new Date().toISOString(),
                outlet: { ...state.outlet },
                category_order: [...state.category_order],
                disabled_categories: [...(state.disabled_categories || [])],
                menus: payload.map(normalizeItem).filter(x => x.name)
            };
        }
        return {
            updated_at: payload?.updated_at || new Date().toISOString(),
            outlet: { ...DEFAULT_OUTLET, ...(payload?.outlet || {}) },
            category_order: Array.isArray(payload?.category_order) && payload.category_order.length
                ? [...new Set(payload.category_order.map(c => String(c).trim()).filter(Boolean))]
                : [...DEFAULT_CATEGORY_ORDER],
            disabled_categories: Array.isArray(payload?.disabled_categories)
                ? [...new Set(payload.disabled_categories.map(c => String(c).trim()).filter(Boolean))]
                : [],
            menus: Array.isArray(payload?.menus)
                ? payload.menus.map(normalizeItem).filter(x => x.name)
                : []
        };
    }

    function getAllCategories() {
        const set = new Set([...state.category_order, ...state.menus.map(m => m.category).filter(Boolean)]);
        return [...set];
    }

    function isCategoryDisabled(category) {
        const target = String(category || '').trim().toLowerCase();
        if (!target) return false;
        return (state.disabled_categories || []).some(c => String(c || '').trim().toLowerCase() === target);
    }

    /* ===========================
       STORAGE: DRAFT & AUTH
       =========================== */
    function loadStoredAuth() {
        for (const store of [localStorage, sessionStorage]) {
            try {
                const raw = store.getItem(AUTH_STORAGE_KEY);
                if (!raw) continue;
                const parsed = JSON.parse(raw);
                if (parsed && parsed.mode === 'github' && parsed.token && parsed.owner && parsed.repo && parsed.branch && parsed.path) {
                    return parsed;
                }
            } catch {
                // Ignore corrupted storage
            }
        }
        return null;
    }

    function saveStoredAuth(session) {
        authSession = session;
        try {
            localStorage.removeItem(AUTH_STORAGE_KEY);
            sessionStorage.removeItem(AUTH_STORAGE_KEY);
            if (!session) return;
            const target = session.remember === true ? localStorage : sessionStorage;
            target.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
        } catch {
            // Ignore private mode storage errors
        }
    }

    function persistDraft(markDirty = true) {
        state.updated_at = new Date().toISOString();
        if (markDirty) dirtyCount += 1;
        try {
            localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify({ state, dirtyCount }));
        } catch {
            // Ignore quota errors
        }
        renderChrome();
        renderSummary();
    }

    function clearStoredDraft() {
        dirtyCount = 0;
        try {
            localStorage.removeItem(DRAFT_STORAGE_KEY);
        } catch {
            // Ignore
        }
        renderChrome();
    }

    /* ===========================
       GITHUB API (DIRECT PUBLISH)
       =========================== */
    function ghHeaders(token) {
        return {
            Accept: 'application/vnd.github+json',
            Authorization: `Bearer ${token}`,
            'X-GitHub-Api-Version': '2022-11-28'
        };
    }

    async function verifyGithubConnection({ token, owner, repo, branch, path }) {
        const cleanOwner = owner.trim();
        const cleanRepo = repo.trim();
        const cleanBranch = branch.trim();
        const cleanPath = path.trim().replace(/^\/+/, '');
        const cleanToken = token.trim();

        if (!cleanToken || !cleanOwner || !cleanRepo || !cleanBranch || !cleanPath) {
            throw new Error('Lengkapi token, owner, repo, branch, dan path file JSON.');
        }

        const makeAuthError = msg => {
            const err = new Error(msg);
            err.isAuthError = true;
            return err;
        };

        const repoRes = await fetch(
            `https://api.github.com/repos/${encodeURIComponent(cleanOwner)}/${encodeURIComponent(cleanRepo)}`,
            { headers: ghHeaders(cleanToken), cache: 'no-store' }
        );
        if (repoRes.status === 401) {
            throw makeAuthError('Token GitHub tidak valid atau sudah kedaluwarsa (HTTP 401).');
        }
        if (repoRes.status === 403) {
            throw makeAuthError('Akses token GitHub ditolak (HTTP 403). Periksa izin repositori pada token.');
        }
        if (repoRes.status === 404) {
            throw makeAuthError(`Repositori "${cleanOwner}/${cleanRepo}" tidak ditemukan atau tidak diberi akses pada token ini.`);
        }
        if (!repoRes.ok) {
            throw new Error(`Gagal memverifikasi repositori di GitHub (HTTP ${repoRes.status}).`);
        }

        const repoData = await repoRes.json();
        if (!repoData?.permissions?.push) {
            throw makeAuthError('Token tidak memiliki izin tulis (Contents: Read and write) ke repositori ini.');
        }

        const encodedPath = cleanPath.split('/').map(encodeURIComponent).join('/');
        const fileRes = await fetch(
            `https://api.github.com/repos/${encodeURIComponent(cleanOwner)}/${encodeURIComponent(cleanRepo)}/contents/${encodedPath}?ref=${encodeURIComponent(cleanBranch)}`,
            { headers: ghHeaders(cleanToken), cache: 'no-store' }
        );
        if (fileRes.status === 401 || fileRes.status === 403) {
            throw makeAuthError(`Token tidak memiliki izin membaca/menulis branch "${cleanBranch}" (HTTP ${fileRes.status}).`);
        }
        if (!fileRes.ok && fileRes.status !== 404) {
            throw new Error(`Gagal memeriksa branch "${cleanBranch}" / path "${cleanPath}" (HTTP ${fileRes.status}).`);
        }

        let userLogin = cleanOwner;
        let avatarUrl = '';
        try {
            const userRes = await fetch('https://api.github.com/user', {
                headers: ghHeaders(cleanToken),
                cache: 'no-store'
            });
            if (userRes.ok) {
                const userData = await userRes.json();
                if (userData?.login) userLogin = userData.login;
                if (userData?.avatar_url) avatarUrl = userData.avatar_url;
            }
        } catch {
            // Fine-grained PAT without user scope is completely valid
        }

        return {
            mode: 'github',
            token: cleanToken,
            owner: cleanOwner,
            repo: cleanRepo,
            branch: cleanBranch,
            path: cleanPath,
            userLogin,
            avatarUrl
        };
    }

    async function publishToGithub() {
        if (!authSession || authSession.mode !== 'github' || !authSession.token) {
            showNotice('error', 'Hubungkan GitHub Token terlebih dahulu di menu Pengaturan.');
            return;
        }
        if (isPublishing) return;

        isPublishing = true;
        const btn = $('publishGithubBtn');
        const originalText = btn.querySelector('span')?.textContent || 'Terbitkan ke GitHub';
        btn.disabled = true;
        if (btn.querySelector('span')) btn.querySelector('span').textContent = 'Menerbitkan...';

        try {
            const { token, owner, repo, branch, path } = authSession;
            const encodedPath = path.split('/').map(encodeURIComponent).join('/');
            const endpoint = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodedPath}`;

            let existingSha;
            const getRes = await fetch(`${endpoint}?ref=${encodeURIComponent(branch)}`, {
                headers: ghHeaders(token),
                cache: 'no-store'
            });
            if (getRes.ok) {
                const existing = await getRes.json();
                existingSha = existing.sha;
            } else if (getRes.status === 401 || getRes.status === 403) {
                throw new Error('Token ditolak oleh GitHub. Periksa kembali izin Contents: Read and write.');
            } else if (getRes.status !== 404) {
                throw new Error(`Gagal membaca versi terbaru di GitHub (HTTP ${getRes.status}).`);
            }

            state.updated_at = new Date().toISOString();
            const jsonText = JSON.stringify(state, null, 2) + '\n';
            const body = {
                message: `Update ${path} via static admin (${state.menus.length} menu)`,
                content: encodeUtf8Base64(jsonText),
                branch
            };
            if (existingSha) body.sha = existingSha;

            const putRes = await fetch(endpoint, {
                method: 'PUT',
                headers: { ...ghHeaders(token), 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            });

            if (putRes.status === 409) {
                throw new Error('Konflik versi di GitHub (HTTP 409). Klik "Terbitkan ke GitHub" sekali lagi atau muat ulang data.');
            }
            if (putRes.status === 401 || putRes.status === 403) {
                throw new Error('Akses ditolak (HTTP ' + putRes.status + '). Pastikan token memiliki izin Contents: Read and write untuk repo ini.');
            }
            if (!putRes.ok) {
                let detail = `HTTP ${putRes.status}`;
                try {
                    const errJson = await putRes.json();
                    if (errJson?.message) detail = errJson.message;
                } catch {
                    // ignore
                }
                throw new Error(`Gagal menyimpan ke GitHub: ${detail}`);
            }

            const result = await putRes.json();
            const shortSha = result?.commit?.sha ? result.commit.sha.slice(0, 7) : '';

            dirtyCount = 0;
            try {
                localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify({ state, dirtyCount: 0 }));
            } catch {
                // ignore
            }
            renderChrome();
            renderSummary();
            showNotice(
                'success',
                `Berhasil diterbitkan ke ${owner}/${repo} (${branch})${shortSha ? ` · commit ${shortSha}` : ''}! Situs akan otomatis ter-update dalam ±30 detik.`
            );
        } catch (error) {
            showNotice('error', error.message || 'Gagal menerbitkan perubahan ke GitHub.');
        } finally {
            isPublishing = false;
            btn.disabled = false;
            if (btn.querySelector('span')) btn.querySelector('span').textContent = originalText;
        }
    }

    /* ===========================
       NAVIGATION & SHELL RENDERING
       =========================== */
    function setView(viewName, updateHash = true) {
        const next = VALID_VIEWS.includes(viewName) ? viewName : 'ringkasan';
        currentView = next;
        VALID_VIEWS.forEach(name => {
            $(`view-${name}`)?.classList.toggle('hidden', name !== next);
        });
        document.querySelectorAll('.nav-item[data-nav]').forEach(link => {
            link.classList.toggle('active', link.dataset.nav === next);
        });
        if (updateHash && window.location.hash !== `#${next}`) {
            window.location.hash = `#${next}`;
        }
    }

    function syncViewFromHash() {
        const hash = window.location.hash.replace(/^#\/?/, '').trim();
        setView(VALID_VIEWS.includes(hash) ? hash : 'ringkasan', false);
    }

    function slugifyFilename(text) {
        return String(text || '')
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '')
            .slice(0, 60);
    }

    function loadImageElementFromFile(file) {
        return new Promise((resolve, reject) => {
            const objUrl = URL.createObjectURL(file);
            const img = new Image();
            img.onload = () => {
                URL.revokeObjectURL(objUrl);
                resolve(img);
            };
            img.onerror = () => {
                URL.revokeObjectURL(objUrl);
                reject(new Error('File gambar tidak dapat dibaca.'));
            };
            img.src = objUrl;
        });
    }

    async function convertImageFileToWebp(file, { width = 800, height = 600, cover = true, quality = 0.84 } = {}) {
        if (!file || !file.type.startsWith('image/')) {
            throw new Error('Pilih file gambar (JPG, PNG, atau WebP).');
        }
        let source;
        let srcW;
        let srcH;
        let closeBitmap = false;
        if (typeof createImageBitmap === 'function') {
            try {
                source = await createImageBitmap(file, { imageOrientation: 'from-image' });
                srcW = source.width;
                srcH = source.height;
                closeBitmap = true;
            } catch {
                source = await loadImageElementFromFile(file);
                srcW = source.naturalWidth;
                srcH = source.naturalHeight;
            }
        } else {
            source = await loadImageElementFromFile(file);
            srcW = source.naturalWidth;
            srcH = source.naturalHeight;
        }

        let targetW = width;
        let targetH = height;
        let sx = 0;
        let sy = 0;
        let sw = srcW;
        let sh = srcH;

        if (cover) {
            const targetRatio = targetW / targetH;
            const srcRatio = srcW / srcH;
            if (srcRatio > targetRatio) {
                sw = Math.round(srcH * targetRatio);
                sx = Math.round((srcW - sw) / 2);
            } else {
                sh = Math.round(srcW / targetRatio);
                sy = Math.round((srcH - sh) / 2);
            }
        } else {
            const scale = Math.min(1, width / srcW, height / srcH);
            targetW = Math.max(1, Math.round(srcW * scale));
            targetH = Math.max(1, Math.round(srcH * scale));
        }

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(source, sx, sy, sw, sh, 0, 0, targetW, targetH);
        if (closeBitmap && typeof source.close === 'function') source.close();

        const blob = await new Promise(resolve => {
            canvas.toBlob(b => resolve(b), 'image/webp', quality);
        });
        if (!blob) {
            throw new Error('Browser gagal mengonversi gambar ke WebP.');
        }

        const dataUrl = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result));
            reader.onerror = () => reject(new Error('Gagal membaca hasil konversi WebP.'));
            reader.readAsDataURL(blob);
        });
        const base64 = dataUrl.split(',')[1] || '';
        return { base64, dataUrl, width: targetW, height: targetH, bytes: blob.size };
    }

    async function uploadImageToGithub(repoPath, base64, commitMessage) {
        if (!authSession || authSession.mode !== 'github' || !authSession.token) {
            throw new Error('Hubungkan GitHub Token terlebih dahulu.');
        }
        const { token, owner, repo, branch } = authSession;
        const cleanPath = String(repoPath || '').replace(/^\/+/, '');
        const encodedPath = cleanPath.split('/').map(encodeURIComponent).join('/');
        const endpoint = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodedPath}`;

        let existingSha;
        const getRes = await fetch(`${endpoint}?ref=${encodeURIComponent(branch)}`, {
            headers: ghHeaders(token),
            cache: 'no-store'
        });
        if (getRes.ok) {
            const existing = await getRes.json();
            existingSha = existing.sha;
        } else if (getRes.status === 401 || getRes.status === 403) {
            throw new Error('Token GitHub ditolak. Pastikan izin Contents: Read and write aktif.');
        } else if (getRes.status !== 404) {
            throw new Error(`Gagal mengecek file di GitHub (HTTP ${getRes.status}).`);
        }

        const body = {
            message: commitMessage || `Upload ${cleanPath} via static admin`,
            content: base64,
            branch
        };
        if (existingSha) body.sha = existingSha;

        const putRes = await fetch(endpoint, {
            method: 'PUT',
            headers: { ...ghHeaders(token), 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });
        if (!putRes.ok) {
            let detail = `HTTP ${putRes.status}`;
            try {
                const errJson = await putRes.json();
                if (errJson?.message) detail = errJson.message;
            } catch {
                // ignore
            }
            throw new Error(`Gagal mengunggah gambar ke GitHub: ${detail}`);
        }
        const result = await putRes.json();
        return {
            path: cleanPath,
            shortSha: result?.commit?.sha ? result.commit.sha.slice(0, 7) : ''
        };
    }

    const uploadedPreviewCache = new Map();

    function renderChrome() {
        const storeName = state.outlet.name || 'ROCKET CHICKEN';
        const branchName = state.outlet.branch || 'Outlet KS Tubun';

        $('loginOutletName').textContent = storeName;
        $('loginOutletBranch').textContent = `${branchName} · Panel Admin GitHub`;
        $('sidebarStoreName').textContent = storeName;
        $('sidebarBranch').textContent = `ADMIN · ${branchName.split('-')[0].trim()}`;
        $('topbarStoreName').textContent = storeName;
        $('topbarBranchName').textContent = branchName;

        const sidebarLogo = $('sidebarLogo');
        const logoUrl = state.outlet.logo_image || 'img/logo.jpg';
        if (sidebarLogo) {
            const cachedPreview = uploadedPreviewCache.get(logoUrl);
            const resolved = cachedPreview || safePreviewUrl(logoUrl) || 'img/logo.jpg';
            if (sidebarLogo.getAttribute('src') !== resolved) {
                sidebarLogo.src = resolved;
            }
        }

        $('navProductCount').textContent = String(state.menus.length);
        $('navCategoryCount').textContent = String(getAllCategories().length);

        const badge = $('draftBadge');
        if (dirtyCount > 0) {
            badge.textContent = `${dirtyCount} perubahan belum terbit`;
            badge.classList.add('dirty');
        } else {
            badge.textContent = 'Data sesuai situs';
            badge.classList.remove('dirty');
        }

        if (!authSession) return;

        const avatarEl = $('userAvatar');
        avatarEl.replaceChildren();
        if (authSession.avatarUrl && safePreviewUrl(authSession.avatarUrl)) {
            const img = document.createElement('img');
            img.src = safePreviewUrl(authSession.avatarUrl);
            img.alt = '';
            avatarEl.append(img);
        } else {
            avatarEl.textContent = (authSession.userLogin || authSession.owner || 'G').slice(0, 1).toUpperCase();
        }
        $('userNameLabel').textContent = `@${authSession.userLogin || authSession.owner}`;

        $('ghConnectionPill').textContent = 'Terhubung';
        $('ghConnectionPill').className = 'status-pill active';
        $('ghConnectionTitle').textContent = `Terhubung ke ${authSession.owner}/${authSession.repo} (${authSession.branch})`;
        $('ghConnectionDesc').textContent = `Target file: ${authSession.path}. Klik "Terbitkan ke GitHub" di atas untuk commit langsung.`;
        $('setGhOwner').value = authSession.owner;
        $('setGhRepo').value = authSession.repo;
        $('setGhBranch').value = authSession.branch;
        $('setGhPath').value = authSession.path;
    }

    function renderSummary() {
        const categories = getAllCategories();
        const activeCategories = categories.filter(c => !isCategoryDisabled(c)).length;
        const activeCount = state.menus.filter(m => m.active && !isCategoryDisabled(m.category)).length;
        const inactiveCount = state.menus.length - activeCount;

        $('statActive').textContent = String(activeCount);
        $('statInactive').textContent = String(inactiveCount);
        $('statCategories').textContent = activeCategories < categories.length
            ? `${activeCategories}/${categories.length}`
            : String(categories.length);
        $('statDraft').textContent = String(dirtyCount);
        $('statSyncMode').textContent = authSession
            ? `GitHub: ${authSession.owner}/${authSession.repo}`
            : 'GitHub Token';

        $('summaryStoreTitle').textContent = `${state.outlet.name || 'ROCKET CHICKEN'} · ${state.outlet.branch || ''}`.replace(/\s*·\s*$/, '');
        $('summaryAddress').textContent = state.outlet.address || 'Alamat belum diatur';
        $('summaryHours').textContent = state.outlet.hours || '—';
        $('summaryWa').textContent = state.outlet.whatsapp ? `+${state.outlet.whatsapp}` : 'Belum diatur';
        $('summaryIg').textContent = state.outlet.instagram_url
            ? state.outlet.instagram_url.replace(/^https?:\/\/(www\.)?/, '')
            : 'Belum diatur';
        $('summaryUpdated').textContent = formatDateTime(state.updated_at);

        if (authSession) {
            $('syncModeDesc').textContent = `Terhubung ke ${authSession.owner}/${authSession.repo} (${authSession.branch} → ${authSession.path}). Perubahan draft dapat langsung diterbitkan ke GitHub.`;
        }
    }

    /* ===========================
       PRODUCTS VIEW
       =========================== */
    function refreshCategoryControls() {
        const categories = getAllCategories();

        const datalist = $('categorySuggestions');
        datalist.replaceChildren();
        categories.forEach(cat => {
            const opt = document.createElement('option');
            opt.value = cat;
            datalist.append(opt);
        });

        const select = $('categoryFilter');
        const current = select.value;
        select.replaceChildren();
        const allOpt = document.createElement('option');
        allOpt.value = '';
        allOpt.textContent = 'Semua kategori';
        select.append(allOpt);
        categories.forEach(cat => {
            const opt = document.createElement('option');
            opt.value = cat;
            opt.textContent = cat;
            select.append(opt);
        });
        if (categories.includes(current)) select.value = current;
    }

    function getCategoryItemsSorted(category) {
        return state.menus
            .filter(m => m.category === category)
            .sort((a, b) => {
                if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order;
                return a.name.localeCompare(b.name, 'id', { sensitivity: 'base' });
            });
    }

    function normalizeCategorySortOrder(category) {
        const items = getCategoryItemsSorted(category);
        items.forEach((item, idx) => {
            item.sort_order = idx + 1;
        });
        return items;
    }

    function getNextSortOrder(category) {
        if (!category) return 1;
        return state.menus.filter(m => m.category === category).length + 1;
    }

    function placeItemAtCategoryPosition(item, targetPosition) {
        const siblings = getCategoryItemsSorted(item.category).filter(m => m.id !== item.id);
        const clampedIndex = Math.max(0, Math.min(siblings.length, Math.round(targetPosition) - 1));
        siblings.splice(clampedIndex, 0, item);
        siblings.forEach((entry, idx) => {
            entry.sort_order = idx + 1;
        });
        return clampedIndex + 1;
    }

    function moveItemInCategory(item, delta) {
        const siblings = normalizeCategorySortOrder(item.category);
        const idx = siblings.findIndex(m => m.id === item.id);
        const target = idx + delta;
        if (idx < 0 || target < 0 || target >= siblings.length) return;
        const [moved] = siblings.splice(idx, 1);
        siblings.splice(target, 0, moved);
        const now = new Date().toISOString();
        siblings.forEach((entry, i) => {
            entry.sort_order = i + 1;
        });
        item.updated_at = now;
        persistDraft(true);
        renderProducts();
        showNotice('success', `"${item.name}" dipindahkan ke urutan #${target + 1} di kategori ${item.category}.`);
    }

    function normalizeSearchText(value) {
        return String(value || '')
            .toLocaleLowerCase('id-ID')
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-z0-9]+/g, ' ')
            .trim();
    }

    function getFilteredProducts() {
        const q = normalizeSearchText($('filterSearch').value);
        const tokens = q ? q.split(' ') : [];
        const catFilter = $('categoryFilter').value;
        const statusFilter = $('statusFilter').value;
        const categoryRanks = new Map(state.category_order.map((cat, idx) => [cat, idx]));

        return state.menus
            .filter(item => {
                if (catFilter && item.category !== catFilter) return false;
                if (statusFilter === 'active' && !item.active) return false;
                if (statusFilter === 'inactive' && item.active) return false;
                if (!tokens.length) return true;
                const text = normalizeSearchText(`${item.name} ${item.category} ${item.description} ${item.search_terms}`);
                return tokens.every(token => text.includes(token));
            })
            .sort((a, b) => {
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

    function updateBulkBar(visibleItems) {
        const existingIds = new Set(state.menus.map(m => m.id));
        selectedIds = new Set([...selectedIds].filter(id => existingIds.has(id)));

        const count = selectedIds.size;
        $('bulkSelectedCount').textContent = `${count} dipilih`;
        $('bulkActivateBtn').disabled = count === 0;
        $('bulkDeactivateBtn').disabled = count === 0;
        $('bulkDeleteBtn').disabled = count === 0;
        $('bulkClearBtn').disabled = count === 0;

        const visibleIds = visibleItems.map(i => i.id);
        const allVisibleSelected = visibleIds.length > 0 && visibleIds.every(id => selectedIds.has(id));
        $('bulkSelectAllBtn').disabled = visibleIds.length === 0 || allVisibleSelected;
        $('headerCheckAll').checked = allVisibleSelected;
        $('headerCheckAll').indeterminate = !allVisibleSelected && visibleIds.some(id => selectedIds.has(id));
    }

    function makeEmptyThumb() {
        const div = document.createElement('div');
        div.className = 'menu-thumb-empty';
        div.textContent = 'No img';
        return div;
    }

    function renderProducts() {
        const filtered = getFilteredProducts();
        const activeCount = state.menus.filter(m => m.active).length;
        $('listStatus').textContent = `Menampilkan ${filtered.length} dari ${state.menus.length} produk (${activeCount} aktif, ${state.menus.length - activeCount} nonaktif).`;

        updateBulkBar(filtered);

        const tbody = $('productRows');
        tbody.replaceChildren();

        if (!filtered.length) {
            const tr = document.createElement('tr');
            const td = document.createElement('td');
            td.colSpan = 7;
            td.className = 'empty-row';
            td.textContent = 'Tidak ada produk yang cocok dengan filter.';
            tr.append(td);
            tbody.append(tr);
            return;
        }

        // Precompute per-category position maps so ↑/↓ buttons know first/last item in each category
        const catPositionMap = new Map();
        getAllCategories().forEach(cat => {
            const siblings = getCategoryItemsSorted(cat);
            siblings.forEach((entry, idx) => {
                catPositionMap.set(entry.id, { pos: idx + 1, total: siblings.length });
            });
        });

        filtered.forEach(item => {
            const tr = document.createElement('tr');
            const isSelected = selectedIds.has(item.id);
            if (isSelected) tr.classList.add('selected-row');

            // Checkbox
            const tdCheck = document.createElement('td');
            tdCheck.className = 'col-check';
            const cb = document.createElement('input');
            cb.type = 'checkbox';
            cb.checked = isSelected;
            cb.setAttribute('aria-label', `Pilih ${item.name}`);
            cb.addEventListener('change', () => {
                if (cb.checked) selectedIds.add(item.id);
                else selectedIds.delete(item.id);
                tr.classList.toggle('selected-row', cb.checked);
                updateBulkBar(getFilteredProducts());
            });
            tdCheck.append(cb);

            // Menu photo + title + desc
            const tdMenu = document.createElement('td');
            const wrap = document.createElement('div');
            wrap.className = 'menu-cell';
            const previewUrl = uploadedPreviewCache.get(item.image_url) || safePreviewUrl(item.image_url);
            if (previewUrl) {
                const img = document.createElement('img');
                img.className = 'menu-thumb';
                img.src = previewUrl;
                img.alt = '';
                img.loading = 'lazy';
                img.onerror = () => img.replaceWith(makeEmptyThumb());
                wrap.append(img);
            } else {
                wrap.append(makeEmptyThumb());
            }
            const copy = document.createElement('div');
            const title = document.createElement('span');
            title.className = 'menu-title';
            title.textContent = item.name;
            const desc = document.createElement('span');
            desc.className = 'menu-desc';
            desc.textContent = item.description || '—';
            copy.append(title, desc);
            wrap.append(copy);
            tdMenu.append(wrap);

            // Category
            const tdCat = document.createElement('td');
            const badge = document.createElement('span');
            const catDisabled = isCategoryDisabled(item.category);
            badge.className = `cat-badge${catDisabled ? ' is-disabled' : ''}`;
            badge.textContent = catDisabled ? `${item.category} (nonaktif)` : item.category;
            if (catDisabled) {
                badge.title = 'Kategori ini sedang dinonaktifkan (disembunyikan dari katalog publik)';
            }
            tdCat.append(badge);

            // Inline price
            const tdPrice = document.createElement('td');
            const priceInput = document.createElement('input');
            priceInput.type = 'number';
            priceInput.min = '0';
            priceInput.step = '500';
            priceInput.className = 'inline-price';
            priceInput.value = String(item.price);
            priceInput.setAttribute('aria-label', `Harga ${item.name}`);
            priceInput.addEventListener('change', () => {
                const nextPrice = Number(priceInput.value);
                if (priceInput.value === '' || !Number.isSafeInteger(nextPrice) || nextPrice < 0) {
                    priceInput.value = String(item.price);
                    showNotice('error', `Harga "${item.name}" harus bilangan bulat 0 atau lebih.`);
                    return;
                }
                if (nextPrice !== item.price) {
                    item.price = nextPrice;
                    item.updated_at = new Date().toISOString();
                    persistDraft(true);
                    showNotice('success', `Harga "${item.name}" diubah menjadi ${fmt(nextPrice)} di draft.`);
                }
            });
            tdPrice.append(priceInput);

            // Per-category sort_order controls ([ ↑ ] [ 1 ] [ ↓ ])
            const tdOrder = document.createElement('td');
            const posInfo = catPositionMap.get(item.id) || { pos: 1, total: 1 };
            const orderWrap = document.createElement('div');
            orderWrap.className = 'order-control';

            const upBtn = document.createElement('button');
            upBtn.type = 'button';
            upBtn.className = 'icon-btn';
            upBtn.textContent = '↑';
            upBtn.disabled = posInfo.pos <= 1;
            upBtn.setAttribute('aria-label', `Naikkan urutan ${item.name} di kategori ${item.category}`);
            upBtn.addEventListener('click', () => moveItemInCategory(item, -1));

            const orderInput = document.createElement('input');
            orderInput.type = 'number';
            orderInput.min = '1';
            orderInput.max = String(posInfo.total);
            orderInput.step = '1';
            orderInput.className = 'inline-order';
            orderInput.value = String(posInfo.pos);
            orderInput.setAttribute('aria-label', `Urutan ${item.name} di kategori ${item.category}`);
            orderInput.addEventListener('change', () => {
                const nextPos = Number(orderInput.value);
                if (orderInput.value === '' || !Number.isFinite(nextPos) || nextPos < 1) {
                    orderInput.value = String(posInfo.pos);
                    return;
                }
                const finalPos = placeItemAtCategoryPosition(item, nextPos);
                item.updated_at = new Date().toISOString();
                persistDraft(true);
                renderProducts();
                showNotice('success', `Urutan "${item.name}" diubah ke #${finalPos} di kategori ${item.category}.`);
            });

            const downBtn = document.createElement('button');
            downBtn.type = 'button';
            downBtn.className = 'icon-btn';
            downBtn.textContent = '↓';
            downBtn.disabled = posInfo.pos >= posInfo.total;
            downBtn.setAttribute('aria-label', `Turunkan urutan ${item.name} di kategori ${item.category}`);
            downBtn.addEventListener('click', () => moveItemInCategory(item, 1));

            orderWrap.append(upBtn, orderInput, downBtn);
            tdOrder.append(orderWrap);

            // Status
            const tdStatus = document.createElement('td');
            const pill = document.createElement('span');
            pill.className = `status-pill ${item.active ? 'active' : 'inactive'}`;
            pill.textContent = item.active ? 'Aktif' : 'Nonaktif';
            tdStatus.append(pill);

            // Row actions
            const tdAct = document.createElement('td');
            const actWrap = document.createElement('div');
            actWrap.className = 'row-actions';

            const editBtn = document.createElement('button');
            editBtn.type = 'button';
            editBtn.className = 'btn btn-secondary btn-sm';
            editBtn.textContent = 'Edit';
            editBtn.addEventListener('click', () => openProductModal(item));

            const toggleBtn = document.createElement('button');
            toggleBtn.type = 'button';
            toggleBtn.className = 'btn btn-secondary btn-sm';
            toggleBtn.textContent = item.active ? 'Nonaktifkan' : 'Aktifkan';
            toggleBtn.addEventListener('click', () => {
                item.active = !item.active;
                item.updated_at = new Date().toISOString();
                persistDraft(true);
                renderProducts();
                renderCategories();
                showNotice('success', `"${item.name}" sekarang ${item.active ? 'Aktif' : 'Nonaktif'} di draft.`);
            });

            const delBtn = document.createElement('button');
            delBtn.type = 'button';
            delBtn.className = 'btn btn-danger btn-sm';
            delBtn.textContent = 'Hapus';
            delBtn.addEventListener('click', () => {
                if (!confirm(`Hapus permanen "${item.name}" dari daftar menu?`)) return;
                const oldCat = item.category;
                state.menus = state.menus.filter(m => m.id !== item.id);
                normalizeCategorySortOrder(oldCat);
                selectedIds.delete(item.id);
                persistDraft(true);
                refreshCategoryControls();
                renderProducts();
                renderCategories();
                showNotice('success', `"${item.name}" dihapus dari draft.`);
            });

            actWrap.append(editBtn, toggleBtn, delBtn);
            tdAct.append(actWrap);

            tr.append(tdCheck, tdMenu, tdCat, tdPrice, tdOrder, tdStatus, tdAct);
            tbody.append(tr);
        });
    }

    function runBulkAction(action) {
        const ids = [...selectedIds];
        if (!ids.length) return;
        const label = action === 'delete' ? 'Hapus permanen' : action === 'activate' ? 'Aktifkan' : 'Nonaktifkan';
        if (!confirm(`${label} ${ids.length} produk terpilih?`)) return;

        const now = new Date().toISOString();
        const idSet = new Set(ids);
        if (action === 'delete') {
            const affectedCats = new Set(state.menus.filter(m => idSet.has(m.id)).map(m => m.category));
            state.menus = state.menus.filter(m => !idSet.has(m.id));
            affectedCats.forEach(cat => normalizeCategorySortOrder(cat));
        } else {
            const nextActive = action === 'activate';
            state.menus.forEach(m => {
                if (idSet.has(m.id)) {
                    m.active = nextActive;
                    m.updated_at = now;
                }
            });
        }

        selectedIds.clear();
        persistDraft(true);
        refreshCategoryControls();
        renderProducts();
        renderCategories();
        showNotice('success', `${ids.length} produk berhasil ${action === 'delete' ? 'dihapus' : action === 'activate' ? 'diaktifkan' : 'dinonaktifkan'} di draft.`);
    }

    /* ===========================
       PRODUCT MODAL
       =========================== */
    let sortOrderManuallyEdited = false;

    function updateImagePreview() {
        const box = $('imagePreviewBox');
        if (!box) return;
        box.replaceChildren();
        const raw = $('itemImageUrl').value.trim();
        const url = uploadedPreviewCache.get(raw) || safePreviewUrl(raw);
        if (!url) {
            const span = document.createElement('span');
            span.className = 'muted';
            span.textContent = 'Pratinjau gambar';
            box.append(span);
            return;
        }
        const img = document.createElement('img');
        img.src = url;
        img.alt = 'Pratinjau foto menu';
        img.onerror = () => {
            box.replaceChildren();
            const span = document.createElement('span');
            span.className = 'muted';
            span.textContent = 'Gambar tidak ditemukan';
            box.append(span);
        };
        box.append(img);
    }

    function openProductModal(item = null) {
        sortOrderManuallyEdited = false;
        if (item) {
            const siblings = getCategoryItemsSorted(item.category);
            const currentPos = Math.max(1, siblings.findIndex(m => m.id === item.id) + 1);
            $('productModalTitle').textContent = 'Edit Produk';
            $('saveProductBtn').textContent = 'Simpan Perubahan';
            $('itemId').value = item.id;
            $('itemName').value = item.name;
            $('itemCategory').value = item.category;
            $('itemPrice').value = String(item.price);
            $('itemSortOrder').value = String(currentPos);
            $('itemDescription').value = item.description || '';
            $('itemImageUrl').value = item.image_url || '';
            $('itemSearchTerms').value = item.search_terms || '';
            $('itemActive').checked = Boolean(item.active);
        } else {
            const defaultCat = $('categoryFilter').value || '';
            $('productModalTitle').textContent = 'Tambah Produk Baru';
            $('saveProductBtn').textContent = 'Tambah ke Draft';
            $('itemId').value = '';
            $('itemName').value = '';
            $('itemCategory').value = defaultCat;
            $('itemPrice').value = '';
            $('itemSortOrder').value = String(getNextSortOrder(defaultCat));
            $('itemDescription').value = '';
            $('itemImageUrl').value = '';
            $('itemSearchTerms').value = '';
            $('itemActive').checked = true;
        }
        setUploadStatus('uploadProductImgStatus', '', '');
        updateImagePreview();
        $('productModal').classList.remove('hidden');
        $('itemName').focus();
    }

    function closeProductModal() {
        $('productModal').classList.add('hidden');
    }

    function handleProductSubmit(event) {
        event.preventDefault();
        const name = $('itemName').value.trim();
        const category = $('itemCategory').value.trim() || 'Lainnya';
        const price = Number($('itemPrice').value);
        const requestedOrder = Number($('itemSortOrder').value);
        const imageUrl = $('itemImageUrl').value.trim();

        if (!name || $('itemPrice').value === '' || !Number.isSafeInteger(price) || price < 0) {
            showNotice('error', 'Nama menu wajib diisi dan harga harus bilangan bulat 0 atau lebih.');
            return;
        }
        if (imageUrl && !safePreviewUrl(imageUrl)) {
            showNotice('error', 'Path/URL gambar tidak valid. Gunakan path relatif (contoh: img/bucket1.webp) atau URL HTTPS.');
            return;
        }

        const id = $('itemId').value;
        const now = new Date().toISOString();
        const existingIndex = id ? state.menus.findIndex(m => m.id === id) : -1;
        const oldCategory = existingIndex >= 0 ? state.menus[existingIndex].category : null;
        const targetPos = Number.isFinite(requestedOrder) && requestedOrder >= 1
            ? Math.round(requestedOrder)
            : getNextSortOrder(category);

        const payload = {
            id: id || generateId(),
            name,
            category,
            description: $('itemDescription').value.trim(),
            price,
            image_url: imageUrl,
            search_terms: $('itemSearchTerms').value.trim(),
            active: $('itemActive').checked,
            sort_order: targetPos,
            updated_at: now
        };

        if (!state.category_order.includes(category)) {
            state.category_order.push(category);
        }

        if (existingIndex >= 0) {
            state.menus[existingIndex] = payload;
        } else {
            state.menus.push(payload);
        }

        const finalPos = placeItemAtCategoryPosition(payload, targetPos);
        if (oldCategory && oldCategory !== category) {
            normalizeCategorySortOrder(oldCategory);
        }

        showNotice(
            'success',
            existingIndex >= 0
                ? `Perubahan "${payload.name}" (${fmt(payload.price)}, urutan #${finalPos} di ${category}) disimpan ke draft.`
                : `Produk baru "${payload.name}" (${fmt(payload.price)}, urutan #${finalPos} di ${category}) ditambahkan ke draft.`
        );

        persistDraft(true);
        refreshCategoryControls();
        renderProducts();
        renderCategories();
        closeProductModal();
    }

    /* ===========================
       CATEGORIES VIEW
       =========================== */
    function renderCategories() {
        const categories = getAllCategories();
        // Keep category_order synced so reordering works consistently
        state.category_order = [...categories];

        const container = $('categoryRows');
        container.replaceChildren();

        if (!categories.length) {
            const p = document.createElement('p');
            p.className = 'muted';
            p.textContent = 'Belum ada kategori.';
            container.append(p);
            return;
        }

        categories.forEach((cat, idx) => {
            const itemsInCat = state.menus.filter(m => m.category === cat);
            const activeInCat = itemsInCat.filter(m => m.active).length;
            const disabled = isCategoryDisabled(cat);

            const row = document.createElement('div');
            row.className = `category-row${disabled ? ' is-disabled' : ''}`;

            // Up/down arrows
            const orderBtns = document.createElement('div');
            orderBtns.className = 'category-order-btns';

            const upBtn = document.createElement('button');
            upBtn.type = 'button';
            upBtn.className = 'icon-btn';
            upBtn.disabled = idx === 0;
            upBtn.setAttribute('aria-label', `Pindahkan ${cat} ke atas`);
            upBtn.textContent = '↑';
            upBtn.addEventListener('click', () => moveCategory(idx, -1));

            const downBtn = document.createElement('button');
            downBtn.type = 'button';
            downBtn.className = 'icon-btn';
            downBtn.disabled = idx === categories.length - 1;
            downBtn.setAttribute('aria-label', `Pindahkan ${cat} ke bawah`);
            downBtn.textContent = '↓';
            downBtn.addEventListener('click', () => moveCategory(idx, 1));

            orderBtns.append(upBtn, downBtn);

            // Info
            const info = document.createElement('div');
            info.className = 'category-info';
            const titleLine = document.createElement('div');
            titleLine.className = 'category-title-line';
            const title = document.createElement('strong');
            title.textContent = `${idx + 1}. ${cat}`;
            const statusPill = document.createElement('span');
            statusPill.className = `status-pill ${disabled ? 'inactive' : 'active'}`;
            statusPill.textContent = disabled ? 'Nonaktif' : 'Aktif';
            titleLine.append(title, statusPill);
            const sub = document.createElement('small');
            sub.textContent = `${itemsInCat.length} produk (${activeInCat} aktif)${disabled ? ' · Disembunyikan dari katalog' : ''}`;
            info.append(titleLine, sub);

            // Actions
            const actions = document.createElement('div');
            actions.className = 'row-actions';

            const viewBtn = document.createElement('button');
            viewBtn.type = 'button';
            viewBtn.className = 'btn btn-secondary btn-sm';
            viewBtn.textContent = 'Lihat produk';
            viewBtn.addEventListener('click', () => {
                $('categoryFilter').value = cat;
                $('filterSearch').value = '';
                $('statusFilter').value = 'all';
                renderProducts();
                setView('produk');
            });

            const toggleBtn = document.createElement('button');
            toggleBtn.type = 'button';
            toggleBtn.className = 'btn btn-secondary btn-sm';
            toggleBtn.textContent = disabled ? 'Aktifkan' : 'Nonaktifkan';
            toggleBtn.addEventListener('click', () => toggleCategoryActive(cat));

            const renameBtn = document.createElement('button');
            renameBtn.type = 'button';
            renameBtn.className = 'btn btn-secondary btn-sm';
            renameBtn.textContent = 'Ubah nama';
            renameBtn.addEventListener('click', () => renameCategory(cat));

            const delBtn = document.createElement('button');
            delBtn.type = 'button';
            delBtn.className = 'btn btn-danger btn-sm';
            delBtn.textContent = 'Hapus';
            delBtn.disabled = itemsInCat.length > 0;
            delBtn.title = itemsInCat.length > 0 ? 'Pindahkan atau hapus semua produk di kategori ini terlebih dahulu' : 'Hapus kategori kosong';
            delBtn.addEventListener('click', () => deleteCategory(cat));

            actions.append(viewBtn, toggleBtn, renameBtn, delBtn);
            row.append(orderBtns, info, actions);
            container.append(row);
        });
    }

    function toggleCategoryActive(name) {
        const target = String(name || '').trim();
        if (!target) return;
        const lower = target.toLowerCase();
        const currentlyDisabled = isCategoryDisabled(target);
        const list = Array.isArray(state.disabled_categories) ? state.disabled_categories : [];

        if (currentlyDisabled) {
            state.disabled_categories = list.filter(c => String(c || '').trim().toLowerCase() !== lower);
        } else {
            state.disabled_categories = [...list.filter(c => String(c || '').trim().toLowerCase() !== lower), target];
        }

        persistDraft(true);
        renderProducts();
        renderCategories();
        showNotice(
            'success',
            currentlyDisabled
                ? `Kategori "${target}" diaktifkan kembali di draft.`
                : `Kategori "${target}" dinonaktifkan di draft (disembunyikan dari katalog publik, status tiap produk tetap terjaga).`
        );
    }

    function moveCategory(index, delta) {
        const target = index + delta;
        if (target < 0 || target >= state.category_order.length) return;
        const copy = [...state.category_order];
        [copy[index], copy[target]] = [copy[target], copy[index]];
        state.category_order = copy;
        persistDraft(true);
        refreshCategoryControls();
        renderCategories();
        showNotice('success', 'Urutan kategori diperbarui di draft.');
    }

    function renameCategory(oldName) {
        const nextName = prompt(`Ubah nama kategori "${oldName}" menjadi:`, oldName);
        if (nextName === null) return;
        const clean = nextName.trim();
        if (!clean || clean === oldName) return;
        if (getAllCategories().includes(clean)) {
            showNotice('error', `Kategori "${clean}" sudah ada.`);
            return;
        }
        const now = new Date().toISOString();
        const oldLower = oldName.toLowerCase();
        state.category_order = state.category_order.map(c => (c === oldName ? clean : c));
        if (Array.isArray(state.disabled_categories)) {
            state.disabled_categories = state.disabled_categories.map(c => (
                String(c || '').trim().toLowerCase() === oldLower ? clean : c
            ));
        }
        state.menus.forEach(m => {
            if (m.category === oldName) {
                m.category = clean;
                m.updated_at = now;
            }
        });
        persistDraft(true);
        refreshCategoryControls();
        renderProducts();
        renderCategories();
        showNotice('success', `Kategori "${oldName}" diubah menjadi "${clean}".`);
    }

    function deleteCategory(name) {
        const count = state.menus.filter(m => m.category === name).length;
        if (count > 0) {
            showNotice('error', `Kategori "${name}" masih dipakai oleh ${count} produk.`);
            return;
        }
        const targetLower = String(name || '').trim().toLowerCase();
        state.category_order = state.category_order.filter(c => c !== name);
        if (Array.isArray(state.disabled_categories)) {
            state.disabled_categories = state.disabled_categories.filter(c => String(c || '').trim().toLowerCase() !== targetLower);
        }
        persistDraft(true);
        refreshCategoryControls();
        renderCategories();
        showNotice('success', `Kategori "${name}" dihapus dari draft.`);
    }

    /* ===========================
       SETTINGS VIEW & MEDIA UPLOAD
       =========================== */
    function renderMediaBox(boxId, rawValue, fallbackText) {
        const box = $(boxId);
        if (!box) return;
        box.replaceChildren();
        const raw = String(rawValue || '').trim();
        const url = uploadedPreviewCache.get(raw) || safePreviewUrl(raw);
        if (!url) {
            const span = document.createElement('span');
            span.textContent = fallbackText;
            box.append(span);
            return;
        }
        const img = document.createElement('img');
        img.src = url;
        img.alt = fallbackText;
        img.onerror = () => {
            box.replaceChildren();
            const span = document.createElement('span');
            span.textContent = 'Gagal muat';
            box.append(span);
        };
        box.append(img);
    }

    function updateOutletMediaPreviews() {
        renderMediaBox('logoPreviewBox', $('outletLogoImage')?.value, 'Profil');
        renderMediaBox('heroPreviewBox', $('outletHeroImage')?.value, 'Pratinjau foto hero');
    }

    function setUploadStatus(elId, type, text) {
        const el = $(elId);
        if (!el) return;
        el.className = `upload-status${type ? ` ${type}` : ''}`;
        el.textContent = text || '';
    }

    async function handleMediaUpload({ file, repoPath, width, height, cover, quality, inputId, statusId, btnId, onSuccess }) {
        if (!file) return;
        const btn = $(btnId);
        const oldLabel = btn ? btn.textContent : '';
        if (btn) {
            btn.disabled = true;
            btn.textContent = 'Mengunggah...';
        }
        setUploadStatus(statusId, '', 'Mengonversi gambar ke WebP...');
        try {
            const converted = await convertImageFileToWebp(file, { width, height, cover, quality });
            const kb = Math.max(1, Math.round(converted.bytes / 1024));
            setUploadStatus(statusId, '', `Mengunggah ${repoPath} (${converted.width}×${converted.height}, ${kb} KB) ke GitHub...`);
            const uploaded = await uploadImageToGithub(
                repoPath,
                converted.base64,
                `Upload ${repoPath} via static admin`
            );
            const versionedPath = `${uploaded.path}?v=${Date.now()}`;
            uploadedPreviewCache.set(versionedPath, converted.dataUrl);
            if ($(inputId)) $(inputId).value = versionedPath;
            setUploadStatus(statusId, 'ok', `Terunggah ke GitHub (${kb} KB · ${uploaded.shortSha || 'ok'}). Klik Simpan & Terbitkan agar aktif di katalog.`);
            if (typeof onSuccess === 'function') onSuccess(versionedPath, converted);
        } catch (error) {
            setUploadStatus(statusId, 'err', error.message || 'Gagal mengunggah gambar.');
            showNotice('error', error.message || 'Gagal mengunggah gambar.');
        } finally {
            if (btn) {
                btn.disabled = false;
                btn.textContent = oldLabel;
            }
        }
    }

    function fillOutletForm() {
        const o = state.outlet;
        $('outletName').value = o.name || '';
        $('outletBranch').value = o.branch || '';
        if ($('outletShortBranch')) $('outletShortBranch').value = o.short_branch || '';
        if ($('outletCity')) $('outletCity').value = o.city || '';
        if ($('outletRegion')) $('outletRegion').value = o.region || '';
        $('outletAddress').value = o.address || '';
        $('outletHours').value = o.hours || '';
        $('outletWhatsapp').value = o.whatsapp || '';
        $('outletWaMessage').value = o.whatsapp_message || '';
        $('outletMaps').value = o.maps_url || '';
        $('outletInstagram').value = o.instagram_url || '';
        $('outletTiktok').value = o.tiktok_url || '';
        $('outletFacebook').value = o.facebook_url || '';
        if ($('outletLogoImage')) $('outletLogoImage').value = o.logo_image || 'img/logo.jpg';
        if ($('outletHeroImage')) $('outletHeroImage').value = o.hero_image || 'img/hero.webp';
        if ($('outletHeroEyebrow')) $('outletHeroEyebrow').value = o.hero_eyebrow || '';
        if ($('outletHeroTitle')) $('outletHeroTitle').value = o.hero_title || '';
        if ($('outletHeroSubtitle')) $('outletHeroSubtitle').value = o.hero_subtitle || '';
        updateOutletMediaPreviews();
    }

    function handleOutletSubmit(event) {
        event.preventDefault();
        const validateUrl = (val, label) => {
            if (!val) return '';
            try {
                const parsed = new URL(val);
                if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error();
                return parsed.href;
            } catch {
                throw new Error(`${label} harus berupa URL lengkap diawali https://`);
            }
        };
        const validateImagePath = (val, label) => {
            if (!val) return '';
            if (!safePreviewUrl(val)) {
                throw new Error(`${label} tidak valid. Gunakan path relatif (img/...) atau URL https://...`);
            }
            return val;
        };

        try {
            const wa = normalizeWhatsapp($('outletWhatsapp').value);
            if (wa && (wa.length < 10 || wa.length > 16)) {
                throw new Error('Nomor WhatsApp tidak valid. Gunakan format 628... atau 08...');
            }
            state.outlet = {
                name: $('outletName').value.trim() || 'ROCKET CHICKEN',
                branch: $('outletBranch').value.trim(),
                short_branch: ($('outletShortBranch')?.value || '').trim(),
                city: ($('outletCity')?.value || '').trim(),
                region: ($('outletRegion')?.value || '').trim(),
                address: $('outletAddress').value.trim(),
                hours: $('outletHours').value.trim(),
                whatsapp: wa,
                whatsapp_message: $('outletWaMessage').value.trim(),
                maps_url: validateUrl($('outletMaps').value.trim(), 'Link Google Maps'),
                instagram_url: validateUrl($('outletInstagram').value.trim(), 'Link Instagram'),
                tiktok_url: validateUrl($('outletTiktok').value.trim(), 'Link TikTok'),
                facebook_url: validateUrl($('outletFacebook').value.trim(), 'Link Facebook'),
                logo_image: validateImagePath(($('outletLogoImage')?.value || '').trim(), 'Foto profil bulat') || 'img/logo.jpg',
                hero_image: validateImagePath(($('outletHeroImage')?.value || '').trim(), 'Foto banner hero') || 'img/hero.webp',
                hero_eyebrow: ($('outletHeroEyebrow')?.value || '').trim(),
                hero_title: ($('outletHeroTitle')?.value || '').trim(),
                hero_subtitle: ($('outletHeroSubtitle')?.value || '').trim()
            };
        } catch (error) {
            showNotice('error', error.message);
            return;
        }

        fillOutletForm();
        persistDraft(true);
        showNotice('success', 'Pengaturan outlet, foto & teks hero disimpan ke draft. Klik "Terbitkan ke GitHub" untuk mempublikasikan.');
    }

    /* ===========================
       DATA LOADING & IMPORT
       =========================== */
    async function fetchJsonFromGithub(session) {
        if (!session?.token || !session?.owner || !session?.repo || !session?.branch || !session?.path) {
            return null;
        }
        const encodedPath = session.path.split('/').map(encodeURIComponent).join('/');
        const endpoint = `https://api.github.com/repos/${encodeURIComponent(session.owner)}/${encodeURIComponent(session.repo)}/contents/${encodedPath}?ref=${encodeURIComponent(session.branch)}`;
        const res = await fetch(endpoint, { headers: ghHeaders(session.token), cache: 'no-store' });
        if (!res.ok) throw new Error(`GitHub HTTP ${res.status}`);
        const fileData = await res.json();
        if (fileData?.content && fileData?.encoding === 'base64') {
            return JSON.parse(decodeUtf8Base64(fileData.content));
        }
        if (fileData?.download_url) {
            const rawRes = await fetch(fileData.download_url, { cache: 'no-store' });
            if (!rawRes.ok) throw new Error(`GitHub raw HTTP ${rawRes.status}`);
            return rawRes.json();
        }
        throw new Error('Format isi file dari GitHub tidak dikenali.');
    }

    async function loadFromSite(force = false) {
        if (!force) {
            try {
                const saved = JSON.parse(localStorage.getItem(DRAFT_STORAGE_KEY) || 'null');
                if (saved?.state?.menus?.length && saved.dirtyCount > 0) {
                    state = normalizeDataset(saved.state);
                    dirtyCount = saved.dirtyCount;
                    renderAll();
                    showNotice('info', `Memulihkan draft lokal (${dirtyCount} perubahan belum terbit). Klik "Reset ke data situs" jika ingin membuang draft.`);
                    return;
                }
            } catch {
                // Ignore corrupted draft
            }
        }

        if (authSession?.token) {
            try {
                const ghData = await fetchJsonFromGithub(authSession);
                if (ghData) {
                    state = normalizeDataset(ghData);
                    clearStoredDraft();
                    renderAll();
                    if (force) {
                        showNotice('success', `Data terbaru dimuat langsung dari GitHub ${authSession.owner}/${authSession.repo} (${state.menus.length} produk).`);
                    }
                    return;
                }
            } catch {
                // Fall back to static DATA_URL below
            }
        }

        try {
            const res = await fetch(DATA_URL, { cache: 'no-cache' });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();
            state = normalizeDataset(data);
            clearStoredDraft();
            renderAll();
            if (force) {
                showNotice('success', `Data dimuat ulang dari ${DATA_URL} (${state.menus.length} produk).`);
            }
        } catch (error) {
            renderAll();
            showNotice('error', `Gagal membaca ${DATA_URL} (${error.message}). Coba muat ulang atau periksa koneksi & token GitHub di Pengaturan.`);
        }
    }

    function renderAll() {
        renderChrome();
        renderSummary();
        fillOutletForm();
        refreshCategoryControls();
        renderProducts();
        renderCategories();
    }

    /* ===========================
       AUTH ENTRY / LOGOUT FLOWS
       =========================== */
    async function enterWorkspace(session) {
        saveStoredAuth(session);
        $('loginScreen').classList.add('hidden');
        $('adminShell').classList.remove('hidden');
        syncViewFromHash();
        renderAll();
        await loadFromSite(false);
    }

    function exitWorkspace(confirmPrompt = null) {
        const message = confirmPrompt || (dirtyCount > 0
            ? `Masih ada ${dirtyCount} perubahan draft belum terbit (draft tetap aman di browser ini). Yakin ingin keluar ke layar masuk?`
            : null);
        if (message && !confirm(message)) {
            return;
        }
        saveStoredAuth(null);
        hideNotice();
        $('adminShell').classList.add('hidden');
        $('loginScreen').classList.remove('hidden');
        $('ghTokenInput').value = '';
        $('loginError').classList.add('hidden');
    }

    /* ===========================
       EVENT BINDINGS
       =========================== */
    $('loginForm').addEventListener('submit', async event => {
        event.preventDefault();
        const errEl = $('loginError');
        const btn = $('loginSubmitBtn');
        errEl.classList.add('hidden');
        btn.disabled = true;
        const labelSpan = btn.querySelector('span');
        const oldLabel = labelSpan.textContent;
        labelSpan.textContent = 'Memverifikasi token...';

        try {
            const verified = await verifyGithubConnection({
                token: $('ghTokenInput').value,
                owner: $('ghOwnerInput').value,
                repo: $('ghRepoInput').value,
                branch: $('ghBranchInput').value,
                path: $('ghPathInput').value
            });
            verified.remember = $('ghRememberInput').checked;
            await enterWorkspace(verified);
            if (dirtyCount === 0) {
                showNotice('success', `Terhubung ke ${verified.owner}/${verified.repo} (${verified.branch}). Data terbaru langsung dimuat dari GitHub.`);
            }
        } catch (error) {
            errEl.textContent = error.message || 'Gagal memverifikasi GitHub Token.';
            errEl.classList.remove('hidden');
        } finally {
            btn.disabled = false;
            labelSpan.textContent = oldLabel;
        }
    });

    $('logoutBtn')?.addEventListener('click', () => exitWorkspace());
    $('noticeCloseBtn')?.addEventListener('click', hideNotice);
    $('publishGithubBtn')?.addEventListener('click', publishToGithub);

    $('reloadLiveBtn')?.addEventListener('click', () => {
        if (dirtyCount > 0 && !confirm('Buang semua perubahan draft yang belum diterbitkan dan muat ulang data dari situs?')) return;
        loadFromSite(true);
    });

    $('quickAddProductBtn')?.addEventListener('click', () => {
        setView('produk');
        openProductModal(null);
    });
    $('addProductBtn')?.addEventListener('click', () => openProductModal(null));
    $('connectGithubFromDashBtn')?.addEventListener('click', () => {
        setView('pengaturan');
        $('setGhToken')?.focus();
    });

    document.querySelectorAll('.shortcut-btn[data-goto]').forEach(btn => {
        btn.addEventListener('click', () => setView(btn.dataset.goto));
    });

    window.addEventListener('hashchange', syncViewFromHash);

    // Product filters & bulk
    $('filterSearch')?.addEventListener('input', renderProducts);
    $('categoryFilter')?.addEventListener('change', renderProducts);
    $('statusFilter')?.addEventListener('change', renderProducts);

    $('headerCheckAll')?.addEventListener('change', event => {
        const visible = getFilteredProducts();
        if (event.target.checked) visible.forEach(item => selectedIds.add(item.id));
        else visible.forEach(item => selectedIds.delete(item.id));
        renderProducts();
    });
    $('bulkSelectAllBtn')?.addEventListener('click', () => {
        getFilteredProducts().forEach(item => selectedIds.add(item.id));
        renderProducts();
    });
    $('bulkClearBtn')?.addEventListener('click', () => {
        selectedIds.clear();
        renderProducts();
    });
    $('bulkActivateBtn')?.addEventListener('click', () => runBulkAction('activate'));
    $('bulkDeactivateBtn')?.addEventListener('click', () => runBulkAction('deactivate'));
    $('bulkDeleteBtn')?.addEventListener('click', () => runBulkAction('delete'));

    // Product modal
    $('productForm')?.addEventListener('submit', handleProductSubmit);
    $('itemImageUrl')?.addEventListener('input', updateImagePreview);
    $('uploadProductImgBtn')?.addEventListener('click', () => $('uploadProductImgFile')?.click());
    $('uploadProductImgFile')?.addEventListener('change', async event => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;
        const slug = slugifyFilename($('itemName')?.value) || `menu-${Date.now()}`;
        await handleMediaUpload({
            file,
            repoPath: `img/${slug}.webp`,
            width: 800,
            height: 600,
            cover: true,
            quality: 0.84,
            inputId: 'itemImageUrl',
            statusId: 'uploadProductImgStatus',
            btnId: 'uploadProductImgBtn',
            onSuccess: () => updateImagePreview()
        });
    });
    $('itemSortOrder')?.addEventListener('input', () => {
        sortOrderManuallyEdited = true;
    });
    $('itemCategory')?.addEventListener('input', () => {
        if (!$('itemId').value && !sortOrderManuallyEdited) {
            $('itemSortOrder').value = String(getNextSortOrder($('itemCategory').value.trim()));
        }
    });
    $('closeProductModalBtn')?.addEventListener('click', closeProductModal);
    $('cancelProductModalBtn')?.addEventListener('click', closeProductModal);

    // Categories
    $('addCategoryForm')?.addEventListener('submit', event => {
        event.preventDefault();
        const name = $('newCategoryInput').value.trim();
        if (!name) return;
        if (getAllCategories().includes(name)) {
            showNotice('error', `Kategori "${name}" sudah ada.`);
            return;
        }
        state.category_order.push(name);
        $('newCategoryInput').value = '';
        persistDraft(true);
        refreshCategoryControls();
        renderCategories();
        showNotice('success', `Kategori baru "${name}" ditambahkan ke draft.`);
    });

    // Settings
    $('outletForm')?.addEventListener('submit', handleOutletSubmit);
    $('outletLogoImage')?.addEventListener('input', updateOutletMediaPreviews);
    $('outletHeroImage')?.addEventListener('input', updateOutletMediaPreviews);

    $('uploadLogoBtn')?.addEventListener('click', () => $('uploadLogoFile')?.click());
    $('uploadLogoFile')?.addEventListener('change', async event => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;
        await handleMediaUpload({
            file,
            repoPath: 'img/logo.webp',
            width: 320,
            height: 320,
            cover: true,
            quality: 0.86,
            inputId: 'outletLogoImage',
            statusId: 'uploadLogoStatus',
            btnId: 'uploadLogoBtn',
            onSuccess: versionedPath => {
                state.outlet.logo_image = versionedPath;
                updateOutletMediaPreviews();
                persistDraft(true);
            }
        });
    });

    $('uploadHeroBtn')?.addEventListener('click', () => $('uploadHeroFile')?.click());
    $('uploadHeroFile')?.addEventListener('change', async event => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;
        await handleMediaUpload({
            file,
            repoPath: 'img/hero.webp',
            width: 1280,
            height: 800,
            cover: false,
            quality: 0.84,
            inputId: 'outletHeroImage',
            statusId: 'uploadHeroStatus',
            btnId: 'uploadHeroBtn',
            onSuccess: versionedPath => {
                state.outlet.hero_image = versionedPath;
                updateOutletMediaPreviews();
                persistDraft(true);
            }
        });
    });

    $('settingsGithubForm')?.addEventListener('submit', async event => {
        event.preventDefault();
        const btn = $('saveGithubSettingsBtn');
        const oldText = btn.textContent;
        btn.disabled = true;
        btn.textContent = 'Memverifikasi...';
        try {
            const prevTarget = authSession ? `${authSession.owner}/${authSession.repo}@${authSession.branch}:${authSession.path}` : '';
            const verified = await verifyGithubConnection({
                token: $('setGhToken').value,
                owner: $('setGhOwner').value,
                repo: $('setGhRepo').value,
                branch: $('setGhBranch').value,
                path: $('setGhPath').value
            });
            const nextTarget = `${verified.owner}/${verified.repo}@${verified.branch}:${verified.path}`;
            verified.remember = authSession?.remember === true;
            saveStoredAuth(verified);
            $('setGhToken').value = '';
            renderChrome();
            renderSummary();
            if (nextTarget !== prevTarget && dirtyCount === 0) {
                await loadFromSite(true);
            }
            showNotice('success', `Token berhasil diperbarui (${verified.owner}/${verified.repo} · ${verified.branch}).`);
        } catch (error) {
            showNotice('error', error.message || 'Gagal memverifikasi token GitHub.');
        } finally {
            btn.disabled = false;
            btn.textContent = oldText;
        }
    });

    $('disconnectGithubBtn')?.addEventListener('click', () => {
        const promptText = dirtyCount > 0
            ? `Hapus token GitHub dari browser ini dan keluar? (${dirtyCount} perubahan draft belum terbit tetap aman tersimpan di browser ini.)`
            : 'Hapus token GitHub dari browser ini dan keluar ke halaman login?';
        exitWorkspace(promptText);
    });

    window.addEventListener('beforeunload', event => {
        if (dirtyCount > 0) {
            event.preventDefault();
            event.returnValue = '';
        }
    });

    /* ===========================
       BOOTSTRAP
       =========================== */
    (async () => {
        $('ghOwnerInput').value = DEFAULT_GH.owner;
        $('ghRepoInput').value = DEFAULT_GH.repo;
        $('ghBranchInput').value = DEFAULT_GH.branch;
        $('ghPathInput').value = DEFAULT_GH.path;

        const savedAuth = loadStoredAuth();
        if (savedAuth) {
            try {
                const verified = await verifyGithubConnection(savedAuth);
                verified.remember = savedAuth.remember === true;
                await enterWorkspace(verified);
                return;
            } catch (error) {
                const errEl = $('loginError');
                if (error?.isAuthError) {
                    saveStoredAuth(null);
                    errEl.textContent = `Sesi token sebelumnya tidak lagi valid: ${error.message}`;
                } else {
                    errEl.textContent = `Gagal menghubungi GitHub (${error?.message || 'koneksi bermasalah'}). Token tersimpan tetap aman — muat ulang halaman saat koneksi stabil.`;
                }
                errEl.classList.remove('hidden');
            }
        }
        renderChrome();
    })();
})();
