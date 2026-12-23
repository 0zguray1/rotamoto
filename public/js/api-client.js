// Developed by 0zguray
/**
 * RotaMoto - Frontend API İstemcisi, Oturum Senkronizasyonu ve Güvenli Veri Taşıma (Migration)
 * PostgreSQL + Node.js backend aktifken tüm kalıcı verileri /api/* üzerinden yönetir;
 * veritabanı henüz bağlanmamışsa (örn. statik önizleme) mevcut deneyimi korur.
 */
(function (global) {
    'use strict';

    const state = {
        checked: false,
        apiAvailable: false,
        dbConnected: false,
        staticLocalOnly: false,
        environment: 'development',
        isProduction: false,
        latencyMs: null,
        reason: ''
    };

    function isStaticLocalHosting() {
        if (typeof window === 'undefined' || !window.location) return false;
        const proto = String(window.location.protocol || '');
        const host = String(window.location.hostname || '');
        return proto === 'file:' || /\.github\.io$/i.test(host);
    }

    let initPromise = null;

    async function request(path, options = {}) {
        const opts = {
            method: options.method || 'GET',
            credentials: 'same-origin',
            headers: {
                ...(options.body ? { 'Content-Type': 'application/json' } : {}),
                ...(options.headers || {})
            }
        };
        if (options.body !== undefined) {
            opts.body = typeof options.body === 'string' ? options.body : JSON.stringify(options.body);
        }

        try {
            const resp = await fetch(path, opts);
            const ct = resp.headers.get('content-type') || '';
            const data = ct.includes('application/json') ? await resp.json() : await resp.text();
            if (!resp.ok) {
                return {
                    ok: false,
                    status: resp.status,
                    error: (data && data.error) || 'REQUEST_FAILED',
                    message: (data && data.message) || `HTTP ${resp.status}`,
                    data
                };
            }
            return { ok: true, status: resp.status, data };
        } catch (err) {
            return {
                ok: false,
                status: 0,
                error: 'NETWORK_ERROR',
                message: err && err.message ? err.message : 'Sunucuya ulaşılamadı.'
            };
        }
    }

    async function checkHealth(force = false) {
        if (state.checked && !force) return state;
        const staticHost = isStaticLocalHosting();
        if (staticHost) {
            state.checked = true;
            state.apiAvailable = false;
            state.dbConnected = false;
            state.environment = 'static';
            state.isProduction = false;
            state.latencyMs = null;
            state.staticLocalOnly = true;
            state.reason = 'Static hosting (GitHub Pages / local file)';
            return state;
        }
        const host = (typeof window !== 'undefined' && window.location) ? String(window.location.hostname || '') : '';
        const proto = (typeof window !== 'undefined' && window.location) ? String(window.location.protocol || '') : '';
        const nonLocalDomain = Boolean(host && host !== 'localhost' && host !== '127.0.0.1' && proto !== 'file:' && !/\.github\.io$/i.test(host));
        const res = await request('/api/health', { headers: { 'Cache-Control': 'no-cache' } });
        state.checked = true;
        if (res.ok && res.data && (res.data.api === 'up' || res.data.ok)) {
            state.apiAvailable = true;
            state.dbConnected = Boolean(res.data.db && res.data.db.connected);
            state.environment = res.data.environment || 'development';
            state.isProduction = state.environment === 'production' || nonLocalDomain;
            state.latencyMs = (res.data.db && typeof res.data.db.latencyMs === 'number') ? res.data.db.latencyMs : null;
            state.staticLocalOnly = false;
            state.reason = (res.data.db && res.data.db.reason) || '';
        } else {
            state.apiAvailable = false;
            state.dbConnected = false;
            state.environment = nonLocalDomain ? 'production' : 'development';
            state.isProduction = nonLocalDomain;
            state.latencyMs = null;
            state.staticLocalOnly = staticHost || (res.status === 404 && typeof res.data === 'string');
            state.reason = res.message || 'API unreachable';
        }
        return state;
    }

    function getSystemStatusInfo(s = state) {
        if (s.apiAvailable && s.dbConnected) {
            return { code: 'ACTIVE', label: 'AKTİF', dbLabel: s.latencyMs !== null ? `BAĞLI (${s.latencyMs} ms)` : 'BAĞLI', dot: 'dot-green', color: 'var(--accent-green)' };
        }
        if (s.apiAvailable && !s.dbConnected) {
            return { code: 'DB_ERROR', label: 'VERİTABANI HATASI', dbLabel: 'VERİTABANI HATASI', dot: 'dot-red', color: 'var(--accent-red)' };
        }
        if (s.staticLocalOnly) {
            return { code: 'LOCAL_MODE', label: 'YEREL MOD', dbLabel: 'YEREL MOD', dot: 'dot-yellow', color: 'var(--accent-gold)' };
        }
        return { code: 'NO_CONNECTION', label: 'BAĞLANTI YOK', dbLabel: 'BAĞLANTI YOK', dot: 'dot-red', color: 'var(--accent-red)' };
    }

    function isDbActive() {
        return Boolean(state.apiAvailable && state.dbConnected);
    }

    function safeReadJson(key, fallback) {
        try {
            const raw = localStorage.getItem(key);
            if (!raw) return fallback;
            return JSON.parse(raw);
        } catch (e) {
            return fallback;
        }
    }

    function exportLocalStorageBackup() {
        const snapshot = {
            exportedAt: new Date().toISOString(),
            origin: window.location.origin,
            keys: {}
        };
        for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (k && k.startsWith('rotamoto_')) {
                snapshot.keys[k] = localStorage.getItem(k);
            }
        }
        const json = JSON.stringify(snapshot, null, 2);
        const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `rotamoto-localstorage-yedek-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        return snapshot;
    }

    function collectMigrationPayload() {
        const curUser = safeReadJson('rotamoto_current_user', null);
        const bikes = curUser && Array.isArray(curUser.bikes) ? curUser.bikes : [];
        const activeBikeId = curUser && curUser.activeBikeId ? curUser.activeBikeId : '';
        const customRoutes = safeReadJson('rotamoto_custom_routes', []);
        const savedRoutes = safeReadJson('rotamoto_saved_routes', []);
        const rideLogs = safeReadJson('rotamoto_ride_logs', []);
        const supportTickets = safeReadJson('rotamoto_support_tickets', []);
        return {
            bikes,
            activeBikeId,
            customRoutes: Array.isArray(customRoutes) ? customRoutes : [],
            savedRoutes: Array.isArray(savedRoutes) ? savedRoutes : [],
            rideLogs: Array.isArray(rideLogs) ? rideLogs : [],
            supportTickets: Array.isArray(supportTickets) ? supportTickets : []
        };
    }

    async function migrateLocalStorageToServer() {
        const h = await checkHealth();
        if (!h.dbConnected) {
            return { ok: false, message: 'PostgreSQL veritabanı henüz aktif değil.' };
        }
        // Güvenlik: Önce mevcut tarayıcı verilerini koruyan bir kopyayı sakla
        const payload = collectMigrationPayload();
        try {
            localStorage.setItem('rotamoto_pre_pg_backup', JSON.stringify({
                savedAt: new Date().toISOString(),
                payload
            }));
        } catch (e) { /* kota doluysa sessiz geç */ }

        const res = await request('/api/migrate-localstorage', {
            method: 'POST',
            body: payload
        });
        if (res.ok && res.data && res.data.ok) {
            const cur = safeReadJson('rotamoto_current_user', null);
            if (cur && Array.isArray(res.data.bikes)) {
                cur.bikes = res.data.bikes;
                const act = cur.bikes.find((b) => b.isActive) || cur.bikes[0] || null;
                if (act) {
                    cur.activeBikeId = act.id;
                    cur.garage = act;
                    cur.bikeModel = act.model;
                    cur.bikeCategory = act.category;
                }
                localStorage.setItem('rotamoto_current_user', JSON.stringify(cur));
            }
            return { ok: true, summary: res.data.summary, bikes: res.data.bikes };
        }
        return { ok: false, message: res.message || 'Veri taşıma başarısız oldu.' };
    }

    async function syncSessionFromServer() {
        const h = await checkHealth();
        if (!h.dbConnected) return null;

        const me = await request('/api/auth/me');
        if (me.ok && me.data) {
            if (me.data.user) {
                localStorage.setItem('rotamoto_current_user', JSON.stringify(me.data.user));
                // Favorileri sunucudan çek
                const fav = await request('/api/favorites');
                if (fav.ok && fav.data && Array.isArray(fav.data.favorites)) {
                    localStorage.setItem('rotamoto_saved_routes', JSON.stringify(fav.data.favorites));
                }
                // Kullanıcının taleplerini çek
                const tRes = await request('/api/tickets');
                if (tRes.ok && tRes.data && Array.isArray(tRes.data.tickets)) {
                    window.__rotamotoDbTickets = tRes.data.tickets;
                }
            } else {
                // Sunucuda aktif oturum yoksa tarayıcıdaki eski oturum işaretçisini temizle
                localStorage.removeItem('rotamoto_current_user');
            }
        }

        // Onaylı rotalar + kullanıcının kendi rotalarını önbelleğe çek
        const routesRes = await request('/api/routes');
        if (routesRes.ok && routesRes.data && Array.isArray(routesRes.data.routes)) {
            window.__rotamotoDbRoutes = routesRes.data.routes;
        }

        // Ekipler, sürüş kayıtları ve aktif sponsorlar
        const [crewsRes, logsRes, sponsorsRes] = await Promise.all([
            request('/api/crews'),
            request('/api/ride-logs'),
            request('/api/sponsors')
        ]);
        if (crewsRes.ok && crewsRes.data && Array.isArray(crewsRes.data.crews) && crewsRes.data.crews.length > 0) {
            localStorage.setItem('rotamoto_crews', JSON.stringify(crewsRes.data.crews));
        }
        if (logsRes.ok && logsRes.data && Array.isArray(logsRes.data.rideLogs)) {
            window.__rotamotoDbRideLogs = logsRes.data.rideLogs;
        }
        if (sponsorsRes.ok && sponsorsRes.data && Array.isArray(sponsorsRes.data.sponsors)) {
            window.__rotamotoDbSponsors = sponsorsRes.data.sponsors;
        }

        document.dispatchEvent(new CustomEvent('rotamoto:api-synced', { detail: { dbConnected: true } }));
        try {
            if (typeof global.updateAuthUI === 'function') global.updateAuthUI();
            if (typeof global.refreshAppRoutes === 'function') global.refreshAppRoutes();
            if (typeof global.initProfile === 'function') {
                global.initProfile();
            } else if (typeof global.renderUserProfile === 'function' && me.data && me.data.user) {
                global.renderUserProfile(me.data.user);
                if (typeof global.renderGarageSection === 'function') global.renderGarageSection(me.data.user);
            }
        } catch (e) {}
        return me.data ? me.data.user : null;
    }

    function ready() {
        if (!initPromise) {
            initPromise = syncSessionFromServer().catch(() => null);
        }
        return initPromise;
    }

    global.RotaMotoApi = {
        state,
        ready,
        checkHealth,
        isDbActive,
        getSystemStatusInfo,
        request,
        syncSessionFromServer,
        exportLocalStorageBackup,
        migrateLocalStorageToServer,

        // Auth & Profile
        login: (email, password) => request('/api/auth/login', { method: 'POST', body: { email, password } }),
        register: (userData) => request('/api/auth/register', { method: 'POST', body: userData }),
        logout: () => request('/api/auth/logout', { method: 'POST' }),
        getMe: () => request('/api/auth/me'),
        recoverLegacy: (email, newPassword) => request('/api/auth/recover-legacy', { method: 'POST', body: { email, newPassword } }),
        updateProfileSettings: (payload) => request('/api/profile/settings', { method: 'PUT', body: payload }),

        // Garage
        getBikes: () => request('/api/garage/bikes'),
        saveBike: (bikeObj) => request('/api/garage/bikes', { method: 'POST', body: bikeObj }),
        updateBike: (bikeId, bikeObj) => request(`/api/garage/bikes/${encodeURIComponent(bikeId)}`, { method: 'PUT', body: bikeObj }),
        activateBike: (bikeId) => request(`/api/garage/bikes/${encodeURIComponent(bikeId)}/activate`, { method: 'POST' }),
        deleteBike: (bikeId) => request(`/api/garage/bikes/${encodeURIComponent(bikeId)}`, { method: 'DELETE' }),

        // Routes & Favorites & GPX
        getRoutes: (scope) => request(`/api/routes${scope ? '?scope=' + encodeURIComponent(scope) : ''}`),
        createRoute: (routeObj) => request('/api/routes', { method: 'POST', body: routeObj }),
        deleteRoute: (routeId) => request(`/api/routes/${encodeURIComponent(routeId)}`, { method: 'DELETE' }),
        toggleFavorite: (routeId) => request(`/api/routes/${encodeURIComponent(routeId)}/favorite`, { method: 'POST' }),
        trackRoute: (routeId, metric) => request(`/api/routes/${encodeURIComponent(routeId)}/track`, { method: 'POST', body: { metric } }),
        getGpxDownloadUrl: (routeId) => `/api/routes/${encodeURIComponent(routeId)}/gpx`,

        // Ride Logs & Reviews & Crews & Support
        getRideLogs: (mine = false) => request(`/api/ride-logs${mine ? '?mine=1' : ''}`),
        createRideLog: (logObj) => request('/api/ride-logs', { method: 'POST', body: logObj }),
        getReviews: (routeId) => request(`/api/reviews${routeId ? '?routeId=' + encodeURIComponent(routeId) : ''}`),
        createReview: (reviewObj) => request('/api/reviews', { method: 'POST', body: reviewObj }),
        deleteReview: (reviewId) => request(`/api/reviews/${encodeURIComponent(reviewId)}`, { method: 'DELETE' }),
        getCrews: () => request('/api/crews'),
        createCrew: (crewObj) => request('/api/crews', { method: 'POST', body: crewObj }),
        joinCrew: (crewId) => request(`/api/crews/${encodeURIComponent(crewId)}/join`, { method: 'POST' }),
        leaveCrew: (crewId) => request(`/api/crews/${encodeURIComponent(crewId)}/leave`, { method: 'POST' }),
        addCrewEvent: (crewId, evObj) => request(`/api/crews/${encodeURIComponent(crewId)}/events`, { method: 'POST', body: evObj }),
        deleteCrew: (crewId) => request(`/api/crews/${encodeURIComponent(crewId)}`, { method: 'DELETE' }),
        getTickets: () => request('/api/tickets'),
        createTicket: (ticketObj) => request('/api/tickets', { method: 'POST', body: ticketObj }),

        // Sponsors (Public + Admin)
        getSponsors: () => request('/api/sponsors'),

        // Admin
        getAdminOverview: () => request('/api/admin/overview'),
        getAdminUser: (id) => request(`/api/admin/users/${encodeURIComponent(id)}`),
        setAdminUserStatus: (id, status) => request(`/api/admin/users/${encodeURIComponent(id)}/status`, { method: 'PUT', body: { status } }),
        setAdminUserPoints: (id, points) => request(`/api/admin/users/${encodeURIComponent(id)}/points`, { method: 'PUT', body: { points } }),
        deleteAdminUser: (id) => request(`/api/admin/users/${encodeURIComponent(id)}`, { method: 'DELETE' }),
        approveAdminRoute: (id) => request(`/api/admin/routes/${encodeURIComponent(id)}/approve`, { method: 'POST' }),
        rejectAdminRoute: (id, reason) => request(`/api/admin/routes/${encodeURIComponent(id)}/reject`, { method: 'POST', body: { reason } }),
        replyAdminTicket: (id, payload) => request(`/api/admin/tickets/${encodeURIComponent(id)}/reply`, { method: 'PUT', body: payload }),
        saveAdminSponsor: (payload) => request('/api/admin/sponsors', { method: 'POST', body: payload }),
        setAdminSponsorStatus: (id, status) => request(`/api/admin/sponsors/${encodeURIComponent(id)}/status`, { method: 'PUT', body: { status } }),
        deleteAdminSponsor: (id) => request(`/api/admin/sponsors/${encodeURIComponent(id)}`, { method: 'DELETE' })
    };

    // Sayfa yüklenirken otomatik arka plan kontrolü başlat
    if (typeof document !== 'undefined') {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => { ready(); });
        } else {
            ready();
        }
    }
})(window);
