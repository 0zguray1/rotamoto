// Developed by 0zguray
/**
 * RotaMoto - Tek Kaynak Sponsor & Reklam Yönetimi
 * PostgreSQL bağlıyken GET /api/sponsors verisini kullanır; yalnızca çevrimdışı/statik modda
 * localStorage('rotamoto_sponsors') kaydına düşer. Tarih ve durum doğrulamasını her alanda uygular.
 */
(function (global) {
    'use strict';

    const SLIDE_INTERVAL_MS = 5000;
    const rotationIndexBySlot = {};
    let rotationTimer = null;

    function isEnglishLang() {
        if (typeof currentLang !== 'undefined') return currentLang !== 'tr';
        if (typeof document !== 'undefined' && document.documentElement && document.documentElement.lang) {
            return document.documentElement.lang !== 'tr';
        }
        return false;
    }

    function getCurrentRouteCategoryValue() {
        if (typeof currentRouteCategory !== 'undefined' && currentRouteCategory) {
            return String(currentRouteCategory);
        }
        if (typeof document !== 'undefined') {
            const activeCard = document.querySelector('.route-cat-card.active');
            if (activeCard && activeCard.dataset && activeCard.dataset.routeCat) {
                return String(activeCard.dataset.routeCat);
            }
        }
        return 'all';
    }

    function getCurrentBikeCategoryValue() {
        if (typeof currentBikeCategory !== 'undefined' && currentBikeCategory) {
            return String(currentBikeCategory);
        }
        if (typeof document !== 'undefined') {
            const activeBtn = document.querySelector('.bike-tab-btn.active');
            if (activeBtn && activeBtn.dataset && activeBtn.dataset.category) {
                return String(activeBtn.dataset.category);
            }
        }
        return 'all';
    }

    function escSp(v) {
        return String(v == null ? '' : v)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function safeSponsorUrl(u) {
        const s = String(u || '').trim();
        if (/^https?:\/\/[^\s"'<>]+$/i.test(s)) return s;
        return '';
    }

    function safeSponsorImg(src) {
        const s = String(src || '').trim();
        if (!s) return '';
        if (/^assets\/[a-zA-Z0-9._\-\/]+$/.test(s)) return s;
        if (/^https?:\/\/[^\s"'<>]+$/i.test(s)) return s;
        if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(s)) return s;
        return '';
    }

    function getLocalTodayStr() {
        const d = new Date();
        const yyyy = d.getFullYear();
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        return `${yyyy}-${mm}-${dd}`;
    }

    function isSponsorValid(sp, todayStr = getLocalTodayStr()) {
        if (!sp || typeof sp !== 'object') return false;
        if (sp.status !== 'active') return false;
        const start = String(sp.startDate || sp.start_date || '').trim();
        const end = String(sp.endDate || sp.end_date || '').trim();
        if (start && start > todayStr) return false;
        if (end && end < todayStr) return false;
        return true;
    }

    const STATIC_SHOWCASE_SPONSORS = [
        {
            id: 'sp_1',
            name: 'Dainese Türkiye',
            category: 'Motosiklet Ekipman & Kask',
            slot: 'Ana Sayfa Hero Banner',
            logoUrl: 'assets/sponsors/dainese-logo.svg',
            bannerUrl: 'assets/racing_bike.jpg',
            url: 'https://www.dainese.com',
            startDate: '2026-11-01',
            endDate: '2027-05-01',
            status: 'active',
            description: 'Hero vitrin sponsorluğu ve RotaMoto üyelerine %15 ekipman indirimi.'
        },
        {
            id: 'sp_2',
            name: 'Motul Yağları & Bakım',
            category: 'Motor Yağı & Bakım',
            slot: 'Rota İçi Pitstop Sponsoru',
            logoUrl: 'assets/sponsors/motul-logo.svg',
            bannerUrl: 'assets/biker_pitstop.jpg',
            url: 'https://www.motul.com',
            targetRouteId: 'mudanya-tirilye-naked',
            targetPitstopName: 'Tirilye Sahil Çay Bahçesi',
            startDate: '2026-10-15',
            endDate: '2027-04-15',
            status: 'active',
            description: 'Bursa Mudanya - Tirilye rotası pitstop noktalarında ücretsiz zincir bakım & yağ desteği.'
        },
        {
            id: 'sp_3',
            name: 'Sena Bluetooth İnterkom',
            category: 'İnterkom & Teknoloji',
            slot: 'Harita Sponsor İğnesi',
            logoUrl: 'assets/sponsors/sena-logo.svg',
            bannerUrl: '',
            url: 'https://www.sena.com',
            lat: 40.3754,
            lng: 28.8823,
            startDate: '2026-10-01',
            endDate: '2027-12-31',
            status: 'active',
            description: 'Bursa & Marmara mola noktasında Mesh interkom demo ve test merkezi.'
        },
        {
            id: 'sp_4',
            name: 'Pirelli Moto Türkiye',
            category: 'Lastik & Jant',
            slot: 'Ana Sayfa Hero Banner',
            logoUrl: 'assets/sponsors/pirelli-logo.svg',
            bannerUrl: 'assets/img_racing_mountain.jpg',
            url: 'https://www.pirelli.com',
            startDate: '2026-09-01',
            endDate: '2027-06-01',
            status: 'active',
            description: 'Diablo Rosso IV yüksek performans motosiklet lastiği kampanyası.'
        }
    ];

    function isStaticPagesEnvironment() {
        if (typeof window === 'undefined' || !window.location) return false;
        const proto = String(window.location.protocol || '');
        const host = String(window.location.hostname || '');
        return proto === 'file:' || /\.github\.io$/i.test(host);
    }

    const STATIC_SEED_VERSION = '20261222c';

    function migrateLegacyStaticSponsors(list) {
        const showcaseById = new Map(STATIC_SHOWCASE_SPONSORS.map((s) => [s.id, s]));
        let seedVer = '';
        try { seedVer = localStorage.getItem('rotamoto_sponsors_seed_v') || ''; } catch (e) {}
        const needsSeedSync = isStaticPagesEnvironment() && seedVer !== STATIC_SEED_VERSION;
        const result = list.map((sp) => {
            if (!sp || typeof sp !== 'object') return sp;
            const def = showcaseById.get(sp.id);
            if (!def) return sp;
            return {
                ...sp,
                slot: needsSeedSync ? def.slot : (sp.slot || def.slot),
                status: needsSeedSync ? def.status : (sp.status || def.status),
                logoUrl: needsSeedSync ? def.logoUrl : (sp.logoUrl || sp.logo_url || def.logoUrl),
                bannerUrl: needsSeedSync ? def.bannerUrl : (sp.bannerUrl || sp.banner_url || def.bannerUrl),
                description: needsSeedSync ? def.description : (sp.description || sp.publicDescription || sp.public_description || def.description),
                targetRouteId: needsSeedSync ? (def.targetRouteId || '') : (sp.targetRouteId || sp.target_route_id || def.targetRouteId || ''),
                targetPitstopName: needsSeedSync ? (def.targetPitstopName || '') : (sp.targetPitstopName || sp.target_pitstop_name || def.targetPitstopName || ''),
                lat: needsSeedSync ? def.lat : (sp.lat != null ? sp.lat : def.lat),
                lng: needsSeedSync ? def.lng : (sp.lng != null ? sp.lng : def.lng)
            };
        });
        if (needsSeedSync) {
            for (const def of STATIC_SHOWCASE_SPONSORS) {
                if (!result.some((sp) => sp && sp.id === def.id)) {
                    result.push({ ...def });
                }
            }
            try {
                localStorage.setItem('rotamoto_sponsors', JSON.stringify(result));
                localStorage.setItem('rotamoto_sponsors_seed_v', STATIC_SEED_VERSION);
            } catch (e) {}
        }
        return result;
    }

    function getRawPublicSponsors() {
        if (global.RotaMotoApi && global.RotaMotoApi.isDbActive()) {
            return Array.isArray(global.__rotamotoDbSponsors) ? global.__rotamotoDbSponsors : [];
        }
        try {
            const raw = localStorage.getItem('rotamoto_sponsors');
            if (raw !== null) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) {
                    return migrateLegacyStaticSponsors(parsed);
                }
                return [];
            }
        } catch (e) {}
        if (isStaticPagesEnvironment()) {
            try {
                localStorage.setItem('rotamoto_sponsors', JSON.stringify(STATIC_SHOWCASE_SPONSORS));
                localStorage.setItem('rotamoto_sponsors_seed_v', STATIC_SEED_VERSION);
            } catch (e) {}
            return STATIC_SHOWCASE_SPONSORS;
        }
        return [];
    }

    function getActiveSponsors() {
        const todayStr = getLocalTodayStr();
        return getRawPublicSponsors().filter((sp) => isSponsorValid(sp, todayStr));
    }

    function getSponsorsBySlot(slotName) {
        const target = String(slotName || '').trim().toLowerCase();
        return getActiveSponsors().filter((sp) => String(sp.slot || '').trim().toLowerCase() === target);
    }

    function pickRotatedSponsor(slotKey, list) {
        if (!Array.isArray(list) || list.length === 0) return { item: null, index: 0, total: 0 };
        const idx = Math.abs(Number(rotationIndexBySlot[slotKey]) || 0) % list.length;
        return { item: list[idx], index: idx, total: list.length };
    }

    function rotateSponsorSlot(slotKey, delta = 1) {
        rotationIndexBySlot[slotKey] = (Number(rotationIndexBySlot[slotKey]) || 0) + delta;
        resetRotationLoop();
        renderAllSponsorPlacements();
    }

    function goToSponsorSlide(slotKey, idx) {
        rotationIndexBySlot[slotKey] = Math.max(0, Number(idx) || 0);
        resetRotationLoop();
        renderAllSponsorPlacements();
    }

    function buildRotationControlsHtml(slotKey, index, total, isEn) {
        if (total <= 1) return '';
        const dots = Array.from({ length: total }, (_, i) => `
            <button type="button" class="rm-rot-dot ${i === index ? 'active' : ''}" onclick="RotaMotoSponsors.goToSlide('${escSp(slotKey)}', ${i})" aria-label="${isEn ? `Slide ${i + 1}` : `Slayt ${i + 1}`}"></button>
        `).join('');
        return `
            <div class="rm-sponsor-rotator" aria-label="${isEn ? 'Sponsor slides' : 'Sponsor slaytları'}">
                <button type="button" class="rm-rot-btn" onclick="RotaMotoSponsors.rotate('${escSp(slotKey)}', -1)" aria-label="${isEn ? 'Previous sponsor' : 'Önceki sponsor'}">&#8249;</button>
                <div class="rm-rot-dots">${dots}</div>
                <span class="rm-rot-count">${index + 1}/${total}</span>
                <button type="button" class="rm-rot-btn" onclick="RotaMotoSponsors.rotate('${escSp(slotKey)}', 1)" aria-label="${isEn ? 'Next sponsor' : 'Sonraki sponsor'}">&#8250;</button>
            </div>
        `;
    }

    function getSponsorPublicDescription(sp) {
        if (!sp || typeof sp !== 'object') return '';
        const pubDesc = String(sp.description || sp.publicDescription || sp.public_description || '').trim();
        if (pubDesc) return pubDesc;
        const dbActive = Boolean(global.RotaMotoApi && global.RotaMotoApi.isDbActive());
        if (!dbActive) {
            return String(sp.notes || '').trim();
        }
        return '';
    }

    function buildSponsorLogoHtml(sp, size = 44) {
        const logo = safeSponsorImg(sp.logoUrl || sp.logo_url);
        if (logo) {
            const maxW = Math.round(size * 2.6);
            return `<img src="${escSp(logo)}" alt="${escSp(sp.name)}" class="rm-sponsor-logo-img" style="height:${size}px;width:auto;min-width:${size}px;max-width:${maxW}px;" onerror="this.style.display='none';" />`;
        }
        const initial = escSp((sp.name || 'S').trim().charAt(0).toUpperCase());
        return `<span class="rm-sponsor-logo-fallback" style="width:${size}px;height:${size}px;">${initial}</span>`;
    }

    function renderHeroSponsorBanner() {
        const container = document.getElementById('heroSponsorSlot');
        if (!container) return;

        const list = getSponsorsBySlot('Ana Sayfa Hero Banner');
        if (list.length === 0) {
            container.style.display = 'none';
            container.innerHTML = '';
            return;
        }

        const isEn = isEnglishLang();
        const { item: sp, index, total } = pickRotatedSponsor('hero', list);
        const link = safeSponsorUrl(sp.url);
        const banner = safeSponsorImg(sp.bannerUrl || sp.banner_url);

        const rotationControls = buildRotationControlsHtml('hero', index, total, isEn);

        container.style.display = 'block';
        container.innerHTML = `
            <div class="rm-sponsor-card rm-sponsor-hero-bar ${total > 1 ? 'rm-sponsor-slide-in' : ''}">
                ${banner ? `<div class="rm-sponsor-hero-thumb"><img src="${escSp(banner)}" alt="${escSp(sp.name)}" /></div>` : ''}
                <div class="rm-sponsor-main">
                    ${buildSponsorLogoHtml(sp, 44)}
                    <div class="rm-sponsor-copy">
                        <div class="rm-sponsor-meta-row">
                            <span class="rm-sponsored-pill">${isEn ? 'Sponsored' : 'Sponsorlu'}</span>
                            <span class="rm-sponsor-cat">${escSp(sp.category || '')}</span>
                        </div>
                        <strong class="rm-sponsor-name">${escSp(sp.name)}</strong>
                        ${getSponsorPublicDescription(sp) ? `<p class="rm-sponsor-desc">${escSp(getSponsorPublicDescription(sp))}</p>` : ''}
                    </div>
                </div>
                <div class="rm-sponsor-actions">
                    ${rotationControls}
                    ${link ? `<a href="${escSp(link)}" target="_blank" rel="noopener noreferrer sponsored" class="rm-sponsor-cta">${isEn ? 'Visit Offer' : 'Kampanyayı İncele'} <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i></a>` : ''}
                </div>
            </div>
        `;
    }

    function renderCategorySponsorBanner() {
        const container = document.getElementById('categorySponsorSlot');
        if (!container) return;

        const routeCat = getCurrentRouteCategoryValue();
        const bikeCat = getCurrentBikeCategoryValue();
        const searchVal = (typeof document !== 'undefined' && document.getElementById('searchInput'))
            ? String(document.getElementById('searchInput').value || '').trim().toLowerCase()
            : '';

        const catAliases = {
            mountain: ['dağ', 'mountain', 'zirve'],
            coastal: ['sahil', 'kıyı', 'coastal'],
            nature: ['doğa', 'nature', 'orman'],
            historical: ['tarihi', 'historical'],
            explore: ['keşif', 'explore'],
            'touring-chopper': ['naked', 'streetfighter'],
            racing: ['racing', 'supersport', 'pist'],
            'cross-enduro': ['cross', 'enduro', 'offroad'],
            adventure: ['adventure', 'touring']
        };

        const allCatSponsors = getSponsorsBySlot('Kategori Sponsoru');
        const matched = allCatSponsors.filter((sp) => {
            const tCat = String(sp.targetCategory || sp.target_category || '').trim();
            if (!tCat) return false;
            if ((routeCat !== 'all' && tCat === routeCat) || (bikeCat !== 'all' && tCat === bikeCat)) {
                return true;
            }
            if (searchVal) {
                const nameMatch = String(sp.name || '').toLowerCase().includes(searchVal);
                const catWords = catAliases[tCat] || [tCat.toLowerCase()];
                return nameMatch || catWords.some((w) => searchVal.includes(w));
            }
            return false;
        });

        if (matched.length === 0) {
            container.style.display = 'none';
            container.innerHTML = '';
            return;
        }

        const isEn = isEnglishLang();
        const catSlotKey = 'category_' + routeCat + '_' + bikeCat;
        const { item: sp, index, total } = pickRotatedSponsor(catSlotKey, matched);
        const link = safeSponsorUrl(sp.url);
        const banner = safeSponsorImg(sp.bannerUrl || sp.banner_url);

        const rotationControls = buildRotationControlsHtml(catSlotKey, index, total, isEn);

        container.style.display = 'block';
        container.innerHTML = `
            <div class="rm-sponsor-card rm-sponsor-category-bar ${total > 1 ? 'rm-sponsor-slide-in' : ''}">
                ${banner ? `<div class="rm-sponsor-hero-thumb"><img src="${escSp(banner)}" alt="${escSp(sp.name)}" /></div>` : ''}
                <div class="rm-sponsor-main">
                    ${buildSponsorLogoHtml(sp, 40)}
                    <div class="rm-sponsor-copy">
                        <div class="rm-sponsor-meta-row">
                            <span class="rm-sponsored-pill">${isEn ? 'Sponsored' : 'Sponsorlu'}</span>
                            <span class="rm-sponsor-cat">${escSp(sp.category || '')}</span>
                        </div>
                        <strong class="rm-sponsor-name">${escSp(sp.name)}</strong>
                        ${getSponsorPublicDescription(sp) ? `<p class="rm-sponsor-desc">${escSp(getSponsorPublicDescription(sp))}</p>` : ''}
                    </div>
                </div>
                <div class="rm-sponsor-actions">
                    ${rotationControls}
                    ${link ? `<a href="${escSp(link)}" target="_blank" rel="noopener noreferrer sponsored" class="rm-sponsor-cta">${isEn ? 'Visit Partner' : 'Siteye Git'} <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i></a>` : ''}
                </div>
            </div>
        `;
    }

    function buildRouteInlineSponsorHtml(route) {
        if (!route || !route.id) return '';
        const list = getSponsorsBySlot('Rota İçi Pitstop Sponsoru').filter((sp) => {
            const targetRouteId = String(sp.targetRouteId || sp.target_route_id || '').trim();
            const targetPitstop = String(sp.targetPitstopName || sp.target_pitstop_name || '').trim().toLowerCase();
            if (targetRouteId && targetRouteId === String(route.id)) return true;
            if (targetPitstop && Array.isArray(route.pitstops)) {
                return route.pitstops.some((p) => String((p && p.title) || '').toLowerCase().includes(targetPitstop));
            }
            return false;
        });

        if (list.length === 0) return '';

        const isEn = isEnglishLang();
        const { item: sp } = pickRotatedSponsor('route_' + route.id, list);
        const link = safeSponsorUrl(sp.url);
        const banner = safeSponsorImg(sp.bannerUrl || sp.banner_url);
        const pitLabel = String(sp.targetPitstopName || sp.target_pitstop_name || '').trim();

        return `
            <div class="rm-sponsor-card rm-sponsor-route-box" style="margin-bottom: 1.25rem;">
                ${banner ? `<div class="rm-sponsor-hero-thumb"><img src="${escSp(banner)}" alt="${escSp(sp.name)}" /></div>` : ''}
                <div class="rm-sponsor-main">
                    ${buildSponsorLogoHtml(sp, 42)}
                    <div class="rm-sponsor-copy">
                        <div class="rm-sponsor-meta-row">
                            <span class="rm-sponsored-pill">${isEn ? 'Sponsored' : 'Sponsorlu'}</span>
                            <span class="rm-sponsor-cat">${escSp(sp.category || '')}${pitLabel ? ' • ' + escSp(pitLabel) : ''}</span>
                        </div>
                        <strong class="rm-sponsor-name">${escSp(sp.name)}</strong>
                        ${getSponsorPublicDescription(sp) ? `<p class="rm-sponsor-desc">${escSp(getSponsorPublicDescription(sp))}</p>` : ''}
                    </div>
                </div>
                <div class="rm-sponsor-actions">
                    ${link ? `<a href="${escSp(link)}" target="_blank" rel="noopener noreferrer sponsored" class="rm-sponsor-cta">${isEn ? 'Details' : 'İncele'} <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i></a>` : ''}
                </div>
            </div>
        `;
    }

    function getMapPinSponsors() {
        return getSponsorsBySlot('Harita Sponsor İğnesi').filter((sp) => {
            const lat = Number(sp.lat);
            const lng = Number(sp.lng);
            return sp.lat !== null && sp.lat !== undefined && sp.lat !== '' &&
                   sp.lng !== null && sp.lng !== undefined && sp.lng !== '' &&
                   Number.isFinite(lat) && Number.isFinite(lng) &&
                   lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
        });
    }

    function renderAllSponsorPlacements() {
        renderHeroSponsorBanner();
        renderCategorySponsorBanner();
        if (typeof global.renderSponsorMarkersOnMap === 'function') {
            global.renderSponsorMarkersOnMap();
        }
    }

    function resetRotationLoop() {
        if (rotationTimer) {
            clearInterval(rotationTimer);
            rotationTimer = null;
        }
        startRotationLoop();
    }

    function startRotationLoop() {
        if (rotationTimer) return;
        rotationTimer = setInterval(() => {
            if (typeof document !== 'undefined' && document.hidden) return;
            rotationIndexBySlot.hero = (Number(rotationIndexBySlot.hero) || 0) + 1;
            const rc = getCurrentRouteCategoryValue();
            const bc = getCurrentBikeCategoryValue();
            rotationIndexBySlot['category_' + rc + '_' + bc] = (Number(rotationIndexBySlot['category_' + rc + '_' + bc]) || 0) + 1;
            renderHeroSponsorBanner();
            renderCategorySponsorBanner();
        }, SLIDE_INTERVAL_MS);
    }

    let lastLiveRefreshMs = 0;

    async function refreshFromServer(force = false) {
        const now = Date.now();
        if (!force && (now - lastLiveRefreshMs) < 2500) return;
        lastLiveRefreshMs = now;
        if (global.RotaMotoApi) {
            await global.RotaMotoApi.checkHealth();
            if (global.RotaMotoApi.isDbActive()) {
                const res = await global.RotaMotoApi.getSponsors();
                if (res && res.ok && res.data && Array.isArray(res.data.sponsors)) {
                    global.__rotamotoDbSponsors = res.data.sponsors;
                }
            }
        }
        renderAllSponsorPlacements();
    }

    global.RotaMotoSponsors = {
        isSponsorValid,
        getActiveSponsors,
        getSponsorsBySlot,
        getMapPinSponsors,
        buildRouteInlineSponsorHtml,
        renderAll: renderAllSponsorPlacements,
        renderHero: renderHeroSponsorBanner,
        renderCategory: renderCategorySponsorBanner,
        rotate: rotateSponsorSlot,
        goToSlide: goToSponsorSlide,
        refreshFromServer
    };

    if (typeof document !== 'undefined') {
        document.addEventListener('DOMContentLoaded', () => {
            renderAllSponsorPlacements();
            startRotationLoop();
            if (global.RotaMotoApi && typeof global.RotaMotoApi.ready === 'function') {
                global.RotaMotoApi.ready().then(() => {
                    renderAllSponsorPlacements();
                }).catch(() => {});
            }
        });
        document.addEventListener('rotamoto:api-synced', () => {
            renderAllSponsorPlacements();
        });
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden) refreshFromServer(false);
        });
        if (typeof global.addEventListener === 'function') {
            global.addEventListener('focus', () => refreshFromServer(false));
        }
    }
})(window);
