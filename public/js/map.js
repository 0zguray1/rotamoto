// Developed by 0zguray
/**
 * RotaMoto - MapLibre GL JS + OpenFreeMap Harita Motoru
 */
let mapInstance = null;
let activeMarkers = [];
let activeSponsorMarkers = [];
let currentRenderedRoutes = [];
let userSelectedMapStyleKey = null;
let mainStyleReady = false;

const OPENFREEMAP_STYLES = {
    liberty: 'https://tiles.openfreemap.org/styles/liberty',
    dark: 'https://tiles.openfreemap.org/styles/dark',
    positron: 'https://tiles.openfreemap.org/styles/positron',
    satellite: {
        version: 8,
        sources: {
            esri: {
                type: 'raster',
                tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],
                tileSize: 256,
                attribution: 'Tiles &copy; Esri'
            }
        },
        layers: [{ id: 'esri-satellite-layer', type: 'raster', source: 'esri' }]
    }
};

function getThemeDefaultMapStyleKey() {
    return 'liberty';
}

function resolveOpenFreeMapStyle(styleKey) {
    const key = styleKey || userSelectedMapStyleKey || getThemeDefaultMapStyleKey();
    return OPENFREEMAP_STYLES[key] || OPENFREEMAP_STYLES.liberty;
}

class RotaMotoStyleSwitcherControl {
    constructor(onChangeCallback) {
        this.onChange = onChangeCallback;
        this.container = null;
        this.select = null;
    }

    onAdd() {
        this.container = document.createElement('div');
        this.container.className = 'maplibregl-ctrl maplibregl-ctrl-group rm-map-style-ctrl';
        const isEn = (typeof currentLang !== 'undefined' && currentLang !== 'tr');

        const sel = document.createElement('select');
        sel.className = 'rm-map-style-select';
        sel.setAttribute('aria-label', isEn ? 'Map Style' : 'Harita Stili');
        sel.innerHTML = `
            <option value="liberty">🗺️ OpenFreeMap Liberty</option>
            <option value="dark">🌙 OpenFreeMap Dark</option>
            <option value="positron">☀️ OpenFreeMap Positron</option>
            <option value="satellite">${isEn ? '🛰️ Satellite' : '🛰️ Uydu Görünümü'}</option>
        `;
        sel.value = userSelectedMapStyleKey || 'liberty';
        sel.addEventListener('change', () => {
            this.onChange(sel.value);
        });
        this.select = sel;
        this.container.appendChild(sel);
        return this.container;
    }

    onRemove() {
        if (this.container && this.container.parentNode) {
            this.container.parentNode.removeChild(this.container);
        }
        this.container = null;
    }
}

window.OPENFREEMAP_STYLES = OPENFREEMAP_STYLES;
window.getThemeDefaultMapStyleKey = getThemeDefaultMapStyleKey;
window.resolveOpenFreeMapStyle = resolveOpenFreeMapStyle;
window.RotaMotoStyleSwitcherControl = RotaMotoStyleSwitcherControl;

function initMainMap() {
    const mapElement = document.getElementById('rotamotoMap') || document.getElementById('leafletMap');
    if (!mapElement || typeof maplibregl === 'undefined') return;

    mapInstance = new maplibregl.Map({
        container: mapElement.id,
        style: resolveOpenFreeMapStyle(),
        center: [35.2, 39.1], // [lng, lat]
        zoom: 5.5,
        minZoom: 2,
        maxZoom: 19,
        renderWorldCopies: false
    });

    mapInstance.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-left');
    mapInstance.addControl(new RotaMotoStyleSwitcherControl((styleKey) => {
        userSelectedMapStyleKey = styleKey;
        if (mapInstance) {
            mainStyleReady = false;
            mapInstance.setStyle(resolveOpenFreeMapStyle(styleKey));
            setTimeout(syncRoutesLayerToMap, 40);
            setTimeout(syncRoutesLayerToMap, 250);
        }
    }), 'top-right');

    function syncRoutesLayerToMap() {
        if (!mapInstance) return;
        let styleObj = null;
        try { styleObj = mapInstance.getStyle(); } catch (e) { return; }
        if (!styleObj) return;
        mainStyleReady = true;
        ensureMainRouteLayers();
        const toDraw = currentRenderedRoutes.length > 0 ? currentRenderedRoutes : getStoredRoutes();
        applyRoutesGeoJson(toDraw);
        if (activeMarkers.length === 0 && toDraw.length > 0) {
            renderRoutesOnMap(toDraw);
        }
    }

    mapInstance.on('style.load', syncRoutesLayerToMap);
    mapInstance.on('styledata', () => {
        if (mapInstance && !mapInstance.getSource('rotamoto-routes-source')) {
            syncRoutesLayerToMap();
        }
    });
    mapInstance.on('load', syncRoutesLayerToMap);
    mapInstance.on('idle', () => {
        if (mapInstance && !mapInstance.getSource('rotamoto-routes-source')) {
            syncRoutesLayerToMap();
        }
    });

    mapInstance.on('click', 'rotamoto-routes-line', (e) => {
        if (!e.features || !e.features.length) return;
        const routeId = e.features[0].properties && e.features[0].properties.id;
        const route = currentRenderedRoutes.find(r => String(r.id) === String(routeId));
        if (!route) return;
        openMainRoutePopup(route, e.lngLat);
    });

    mapInstance.on('mouseenter', 'rotamoto-routes-line', () => {
        mapInstance.getCanvas().style.cursor = 'pointer';
    });
    mapInstance.on('mouseleave', 'rotamoto-routes-line', () => {
        mapInstance.getCanvas().style.cursor = '';
    });

    setTimeout(() => {
        if (mapInstance) mapInstance.resize();
    }, 300);
}

window.syncMainMapTheme = function () {
    // Varsayılan harita stili tüm temalarda OpenFreeMap Liberty olarak kalır
};

function ensureMainRouteLayers() {
    if (!mapInstance) return;
    try {
        if (!mapInstance.getStyle()) return;
        if (!mapInstance.getSource('rotamoto-routes-source')) {
            mapInstance.addSource('rotamoto-routes-source', {
                type: 'geojson',
                data: { type: 'FeatureCollection', features: [] }
            });
        }

        if (!mapInstance.getLayer('rotamoto-routes-glow')) {
            mapInstance.addLayer({
                id: 'rotamoto-routes-glow',
                type: 'line',
                source: 'rotamoto-routes-source',
                layout: { 'line-join': 'round', 'line-cap': 'round' },
                paint: {
                    'line-color': '#00d2ff',
                    'line-width': 11,
                    'line-opacity': 0.42
                }
            });
        }

        if (!mapInstance.getLayer('rotamoto-routes-line')) {
            mapInstance.addLayer({
                id: 'rotamoto-routes-line',
                type: 'line',
                source: 'rotamoto-routes-source',
                layout: { 'line-join': 'round', 'line-cap': 'round' },
                paint: {
                    'line-color': '#0088ff',
                    'line-width': 5.5,
                    'line-opacity': 0.96
                }
            });
        }
    } catch (err) {
        console.warn('MapLibre layer setup deferred:', err);
    }
}

function buildRoutesFeatureCollection(routes) {
    const features = [];
    (routes || []).forEach(route => {
        if (!route || !Array.isArray(route.coordinates) || route.coordinates.length < 2) return;
        const lngLatCoords = route.coordinates
            .filter(c => Array.isArray(c) && c.length >= 2 && Number.isFinite(Number(c[0])) && Number.isFinite(Number(c[1])))
            .map(c => [Number(c[1]), Number(c[0])]);
        if (lngLatCoords.length < 2) return;
        features.push({
            type: 'Feature',
            properties: { id: String(route.id) },
            geometry: { type: 'LineString', coordinates: lngLatCoords }
        });
    });
    return { type: 'FeatureCollection', features };
}

function applyRoutesGeoJson(routes) {
    if (!mapInstance) return;
    const src = mapInstance.getSource('rotamoto-routes-source');
    if (src) {
        src.setData(buildRoutesFeatureCollection(routes));
    }
}

function openMainRoutePopup(route, lngLat) {
    const isEn = (typeof currentLang !== 'undefined' && currentLang !== 'tr');
    const title = isEn ? (route.titleEn || route.title) : route.title;
    const tagline = isEn ? (route.taglineEn || route.tagline) : route.tagline;
    const country = isEn ? (route.countryEn || route.country) : route.country;
    const btnText = isEn ? 'View Details & Download GPX' : 'Detayları & Mola Mekanlarını Gör';
    const routeAvgScore = typeof getRouteAverageRating === 'function' ? getRouteAverageRating(route) : (route.curvatureRating || 9.0);
    const routeRevCount = route.reviews ? route.reviews.length : 0;

    new maplibregl.Popup({ closeButton: true, maxWidth: '300px' })
        .setLngLat(lngLat)
        .setHTML(`
            <div style="font-family: 'Inter', sans-serif; padding: 4px; min-width: 210px;">
                <div style="font-size: 0.75rem; font-weight: 700; color: #0066ff; margin-bottom: 2px;">
                    ${route.socialTag ? route.socialTag + ' • ' : ''}${route.bikeCategoryName || ''}
                </div>
                <h4 style="margin:0 0 4px 0; color:#0f172a; font-family:'Outfit', sans-serif; font-size:1.05rem; font-weight:800;">${title}</h4>
                <div style="color:#d97706; font-weight:800; font-size:0.85rem; margin-bottom:6px;">
                    ⭐ <strong>${Number(routeAvgScore).toFixed(1)} / 10</strong> <span style="color:#64748b; font-size:0.75rem; font-weight:normal;">(${routeRevCount} ${isEn ? 'Reviews' : 'Değerlendirme'})</span>
                </div>
                <p style="margin:0 0 8px 0; font-size:0.82rem; color:#475569;">${tagline || ''}</p>
                <div style="background:#f1f5f9; padding:6px; border-radius:6px; margin-bottom:8px; font-size:0.78rem; font-weight:600; color:#334155;">
                    <div>📍 ${country} | ${route.distanceKm} km</div>
                    <div>🛣️ Zemin: ${route.terrainType || route.asphaltQuality || '-'}</div>
                </div>
                <button onclick="openRouteModal('${route.id}')" style="width:100%; background:#0066ff; color:#fff; border:none; padding:8px; border-radius:6px; font-weight:700; cursor:pointer;">
                    ${btnText}
                </button>
            </div>
        `)
        .addTo(mapInstance);
}

function renderRoutesOnMap(routes) {
    currentRenderedRoutes = Array.isArray(routes) ? routes : [];
    if (!mapInstance) return;

    activeMarkers.forEach(m => m.remove());
    activeMarkers = [];

    ensureMainRouteLayers();
    applyRoutesGeoJson(currentRenderedRoutes);

    const bounds = new maplibregl.LngLatBounds();
    let hasBounds = false;
    const isEn = (typeof currentLang !== 'undefined' && currentLang !== 'tr');

    currentRenderedRoutes.forEach(route => {
        if (!route || !Array.isArray(route.coordinates) || route.coordinates.length < 2) return;

        route.coordinates.forEach(c => {
            if (Array.isArray(c) && c.length >= 2) {
                bounds.extend([Number(c[1]), Number(c[0])]);
                hasBounds = true;
            }
        });

        if (route.coordinates.length < 15) {
            snapRouteToRealRoads(route);
        }

        const startCoord = route.coordinates[0];
        let iconEmoji = '🏍️';
        if (route.bikeCategory === 'cross-enduro') iconEmoji = '🏔️';
        if (route.bikeCategory === 'racing') iconEmoji = '🏁';

        const title = isEn ? (route.titleEn || route.title) : route.title;
        const country = isEn ? (route.countryEn || route.country) : route.country;
        const routeAvgScore = typeof getRouteAverageRating === 'function' ? getRouteAverageRating(route) : (route.curvatureRating || 9.0);

        const el = document.createElement('div');
        el.className = 'custom-map-icon';
        el.innerHTML = `<div style="background:#0066ff; color:#fff; width:32px; height:32px; border-radius:50%; display:flex; align-items:center; justify-content:center; border:2.5px solid #fff; box-shadow:0 4px 12px rgba(0,102,255,0.5); font-size:15px; cursor:pointer;">${iconEmoji}</div>`;

        const popup = new maplibregl.Popup({ offset: 18 }).setHTML(
            `<b>${title}</b><br>⭐ <b>${Number(routeAvgScore).toFixed(1)}/10</b> | ${country}`
        );

        const startMarker = new maplibregl.Marker({ element: el })
            .setLngLat([Number(startCoord[1]), Number(startCoord[0])])
            .setPopup(popup)
            .addTo(mapInstance);
        activeMarkers.push(startMarker);

        if (Array.isArray(route.pitstops) && route.pitstops.length > 0) {
            route.pitstops.forEach(pit => {
                const pitTitle = isEn ? (pit.titleEn || pit.title) : pit.title;
                const pitDesc = isEn ? (pit.descEn || pit.desc) : pit.desc;
                const pitAvgScore = typeof getPitstopAverageRating === 'function' ? getPitstopAverageRating(pit) : 9.5;
                const pitRevCount = pit.reviews ? pit.reviews.length : 0;

                const pitEl = document.createElement('div');
                pitEl.className = 'custom-pitstop-icon';
                pitEl.innerHTML = `<div style="background:#ffb700; color:#000; width:28px; height:28px; border-radius:50%; display:flex; align-items:center; justify-content:center; border:2px solid #fff; box-shadow:0 2px 10px rgba(0,0,0,0.5); font-size:13px; font-weight:bold; cursor:pointer;">${pit.icon || '☕'}</div>`;

                const pitPopup = new maplibregl.Popup({ offset: 16 }).setHTML(`
                    <div style="font-family:'Inter', sans-serif; padding:4px;">
                        <span style="font-size:0.75rem; background:#ffb700; color:#000; font-weight:700; padding:2px 6px; border-radius:4px;">☕ MOTORCU MOLA MEKANI</span>
                        <h4 style="margin:4px 0; color:#0f172a; font-size:0.95rem;">${pitTitle}</h4>
                        <div style="color:#d97706; font-size:0.8rem; font-weight:700; margin-bottom:4px;">
                            ⭐ <strong>${Number(pitAvgScore).toFixed(1)} / 10</strong> <span style="color:#64748b; font-size:0.72rem; font-weight:normal;">(${pitRevCount} ${isEn ? 'Reviews' : 'Yorum'})</span>
                        </div>
                        <p style="font-size:0.8rem; color:#475569; margin:0 0 6px 0;">${pitDesc || ''}</p>
                        <button onclick="openRouteModal('${route.id}')" style="background:#ffb700; color:#000; border:none; padding:4px 8px; border-radius:4px; font-size:0.75rem; font-weight:700; cursor:pointer;">
                            ${isEn ? 'Rate & View' : 'Mekanı Değerlendir & Yorum Yap'}
                        </button>
                    </div>
                `);

                const pitMarker = new maplibregl.Marker({ element: pitEl })
                    .setLngLat([Number(pit.lng), Number(pit.lat)])
                    .setPopup(pitPopup)
                    .addTo(mapInstance);
                activeMarkers.push(pitMarker);
                bounds.extend([Number(pit.lng), Number(pit.lat)]);
                hasBounds = true;
            });
        }
    });

    if (hasBounds) {
        mapInstance.fitBounds(bounds, { padding: 50, maxZoom: 13 });
    }
    renderSponsorMarkersOnMap();
}

function renderSponsorMarkersOnMap() {
    if (!mapInstance || typeof maplibregl === 'undefined') return;
    activeSponsorMarkers.forEach(m => m.remove());
    activeSponsorMarkers = [];

    if (!window.RotaMotoSponsors || typeof window.RotaMotoSponsors.getMapPinSponsors !== 'function') return;
    const sponsors = window.RotaMotoSponsors.getMapPinSponsors();
    if (!sponsors || sponsors.length === 0) return;

    const isEn = (typeof currentLang !== 'undefined' && currentLang !== 'tr');
    const esc = (v) => String(v == null ? '' : v).replace(/[<>&'"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&#39;', '"': '&quot;' }[c]));

    sponsors.forEach((sp) => {
        const lat = Number(sp.lat);
        const lng = Number(sp.lng);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

        const el = document.createElement('div');
        el.className = 'rm-sponsor-map-pin';
        const logo = (sp.logoUrl || '').trim();
        const innerVisual = logo
            ? `<img src="${esc(logo)}" alt="${esc(sp.name)}" style="width:28px;height:28px;border-radius:50%;object-fit:contain;background:#FFFFFF;padding:2px;" />`
            : `<span style="font-size:13px;font-weight:800;">📢</span>`;
        el.innerHTML = `<div style="background:#FF8A00; color:#111315; width:36px; height:36px; border-radius:50%; display:flex; align-items:center; justify-content:center; border:2.5px solid #fff; box-shadow:0 4px 14px rgba(255,138,0,0.55); cursor:pointer;" title="${esc(sp.name)}">${innerVisual}</div>`;

        const safeUrl = /^https?:\/\/[^\s"'<>]+$/i.test(String(sp.url || '').trim()) ? sp.url.trim() : '';
        const safeBanner = /^(assets\/|https?:\/\/|data:image\/)/i.test(String(sp.bannerUrl || '').trim()) ? sp.bannerUrl.trim() : '';

        const popupDesc = String(sp.description || (!window.RotaMotoApi?.isDbActive?.() ? sp.notes : '') || '').trim();
        const popup = new maplibregl.Popup({ offset: 18, maxWidth: '280px' }).setHTML(`
            <div style="font-family:'Inter', sans-serif; padding:4px; min-width:200px;">
                <span style="display:inline-block; font-size:0.7rem; background:#FF8A00; color:#111315; font-weight:800; padding:2px 7px; border-radius:999px; margin-bottom:5px;">
                    ${isEn ? 'Sponsored' : 'Sponsorlu'}
                </span>
                ${safeBanner ? `<img src="${esc(safeBanner)}" alt="${esc(sp.name)}" style="width:100%; height:76px; object-fit:cover; border-radius:6px; margin-bottom:6px;" />` : ''}
                <h4 style="margin:0 0 3px 0; color:#0f172a; font-size:0.98rem; font-weight:800;">${esc(sp.name)}</h4>
                <div style="font-size:0.76rem; color:#64748b; font-weight:600; margin-bottom:5px;">${esc(sp.category || '')}</div>
                ${popupDesc ? `<p style="font-size:0.78rem; color:#475569; margin:0 0 8px 0;">${esc(popupDesc)}</p>` : ''}
                ${safeUrl ? `<a href="${esc(safeUrl)}" target="_blank" rel="noopener noreferrer sponsored" style="display:block; text-align:center; background:#FF8A00; color:#111315; text-decoration:none; padding:6px 10px; border-radius:6px; font-size:0.78rem; font-weight:700;">${isEn ? 'Visit Partner Website' : 'Firma Sitesine Git'} ↗</a>` : ''}
            </div>
        `);

        const marker = new maplibregl.Marker({ element: el })
            .setLngLat([lng, lat])
            .setPopup(popup)
            .addTo(mapInstance);
        activeSponsorMarkers.push(marker);
    });
}
window.renderSponsorMarkersOnMap = renderSponsorMarkersOnMap;

function focusRouteOnMap(routeId) {
    const routes = getStoredRoutes();
    const route = routes.find(r => r.id === routeId);
    if (!route || !mapInstance || !Array.isArray(route.coordinates) || route.coordinates.length === 0) return;

    const bounds = new maplibregl.LngLatBounds();
    route.coordinates.forEach(c => bounds.extend([Number(c[1]), Number(c[0])]));
    mapInstance.fitBounds(bounds, { padding: 60, maxZoom: 13 });

    const el = document.getElementById('rotamotoMap') || document.getElementById('leafletMap');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
}

async function snapRouteToRealRoads(route) {
    if (!route.coordinates || route.coordinates.length >= 15 || route.coordinates.length < 2) return;

    const formattedPoints = route.coordinates.map(pt => `${pt[1]},${pt[0]}`).join(';');
    const url = `https://router.project-osrm.org/route/v1/driving/${formattedPoints}?overview=full&geometries=geojson`;

    try {
        const response = await fetch(url);
        const data = await response.json();

        if (data.code === 'Ok' && data.routes && data.routes[0]) {
            route.coordinates = data.routes[0].geometry.coordinates.map(coord => [coord[1], coord[0]]);
            applyRoutesGeoJson(currentRenderedRoutes);
        }
    } catch (e) {
        console.warn('OSRM dynamic snapping fallback:', e);
    }
}
