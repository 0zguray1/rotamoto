// Developed by 0zguray
/**
 * RotaMoto - Gerçek Karayolu Navigasyonu (OSRM Entegrasyonu), Mavi Çizgi & Motor Türü Seçimi
 */
let builderMap = null;
let builderWaypoints = [];       // Haritada tıklanan durak pini koordinatları [[lat, lng], ...]
let builderRoadCoordinates = []; // OSRM ile çekilen gerçek karayolu koordinatları [[lat, lng], ...]
let builderPolyline = null;
let builderPolylineGlow = null;
let builderMarkers = [];
let realRoadDistanceKm = 0;
let relocatingWaypointIndex = -1; // Haritada konum değiştirme modundaki durak indeksi
let osrmRequestSeq = 0;
let osrmAbortController = null;
let lastRoadGeometrySource = 'none'; // 'osrm' | 'direct' | 'gpx' | 'none'

function setBuilderStatus(state, message) {
    let el = document.getElementById("builderRouteStatus");
    if (!el) {
        const waypointGroup = document.getElementById("builderWaypointList")?.parentElement;
        if (waypointGroup && waypointGroup.parentElement) {
            el = document.createElement("div");
            el.id = "builderRouteStatus";
            el.style.cssText = "font-size:0.78rem; padding:0.45rem 0.65rem; border-radius:6px; border:1px solid var(--border-glass); display:none; align-items:center; gap:6px; line-height:1.35;";
            waypointGroup.parentElement.insertBefore(el, waypointGroup);
        }
    }
    if (!el) return;
    if (!state || state === 'idle' || !message) {
        el.style.display = "none";
        el.textContent = "";
        return;
    }
    el.style.display = "flex";
    el.textContent = message;
    if (state === 'loading') {
        el.style.background = "rgba(255, 138, 0, 0.12)";
        el.style.borderColor = "rgba(255, 138, 0, 0.4)";
        el.style.color = "var(--primary)";
    } else if (state === 'warning' || state === 'error') {
        el.style.background = "rgba(239, 68, 68, 0.12)";
        el.style.borderColor = "rgba(239, 68, 68, 0.4)";
        el.style.color = "#ef4444";
    } else {
        el.style.background = "rgba(16, 185, 129, 0.12)";
        el.style.borderColor = "rgba(16, 185, 129, 0.35)";
        el.style.color = "#10b981";
    }
}

let builderSelectedStyleKey = null;
let builderStyleReady = false;

function initRouteBuilderMap() {
    const builderMapEl = document.getElementById("builderMap");
    if (!builderMapEl || typeof maplibregl === "undefined") return;

    const initialStyle = (typeof resolveOpenFreeMapStyle === "function")
        ? resolveOpenFreeMapStyle(builderSelectedStyleKey || 'liberty')
        : "https://tiles.openfreemap.org/styles/liberty";

    builderStyleReady = false;
    builderMap = new maplibregl.Map({
        container: "builderMap",
        style: initialStyle,
        center: [35.2, 39.1], // [lng, lat]
        zoom: 5.5,
        minZoom: 2,
        maxZoom: 19,
        renderWorldCopies: false
    });

    builderMap.invalidateSize = function () {
        if (builderMap) builderMap.resize();
    };

    builderMap.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-left');
    if (typeof RotaMotoStyleSwitcherControl === "function") {
        builderMap.addControl(new RotaMotoStyleSwitcherControl((styleKey) => {
            builderSelectedStyleKey = styleKey;
            if (builderMap && typeof resolveOpenFreeMapStyle === "function") {
                builderStyleReady = false;
                builderMap.setStyle(resolveOpenFreeMapStyle(styleKey));
                setTimeout(syncBuilderLayerToMap, 40);
                setTimeout(syncBuilderLayerToMap, 250);
            }
        }), 'top-right');
    }

    function syncBuilderLayerToMap() {
        if (!builderMap) return;
        try { if (!builderMap.getStyle()) return; } catch (e) { return; }
        builderStyleReady = true;
        ensureBuilderRouteLayers();
        drawBuilderPolyline();
    }

    builderMap.on('load', syncBuilderLayerToMap);
    builderMap.on('style.load', syncBuilderLayerToMap);
    builderMap.on('styledata', () => {
        if (builderMap && !builderMap.getSource('builder-route-source')) {
            syncBuilderLayerToMap();
        }
    });
    builderMap.on('idle', () => {
        if (builderMap && !builderMap.getSource('builder-route-source')) {
            syncBuilderLayerToMap();
        }
    });

    setTimeout(() => {
        if (builderMap) builderMap.resize();
    }, 200);

    setTimeout(() => {
        if (builderMap) builderMap.resize();
    }, 600);

    builderMap.on('click', function (e) {
        const latlng = { lat: e.lngLat.lat, lng: e.lngLat.lng };
        if (relocatingWaypointIndex !== -1) {
            setWaypointPosition(relocatingWaypointIndex, latlng);
            cancelRelocateMode();
        } else {
            addWaypointToBuilder(latlng);
        }
    });
}

window.syncBuilderMapTheme = function () {
    // Varsayılan rota çizici haritası tüm temalarda OpenFreeMap Liberty olarak kalır
};

const POINT_TYPES = {
    normal: { icon: '📍', label: 'Yol Durağı', labelEn: 'Road Stop', color: '#0066ff' },
    rest: { icon: '🛋️', label: 'Dinlenme & Mola Alanı', labelEn: 'Rest & Relax Area', color: '#ff8800' },
    cafe: { icon: '☕', label: 'Motorcu Kahvesi', labelEn: 'Biker Cafe & Tea', color: '#ffb700' },
    gas: { icon: '⛽', label: 'Benzinlik / İkmal', labelEn: 'Gas & Refuel', color: '#00b0ff' },
    viewpoint: { icon: '📸', label: 'Manzara / Seyir', labelEn: 'Scenic Viewpoint', color: '#aa00ff' },
    camp: { icon: '⛺', label: 'Kamp / Konaklama', labelEn: 'Campsite & Stay', color: '#00e676' }
};

function getWaypointLat(wpt) {
    if (Array.isArray(wpt)) return wpt[0];
    return wpt.lat;
}

function getWaypointLng(wpt) {
    if (Array.isArray(wpt)) return wpt[1];
    return wpt.lng;
}

function getWaypointType(wpt) {
    if (Array.isArray(wpt)) return 'normal';
    return wpt.type || 'normal';
}

function getWaypointIcon(wpt) {
    if (Array.isArray(wpt)) return '📍';
    return wpt.icon || '📍';
}

function getWaypointLabel(wpt) {
    if (Array.isArray(wpt)) return 'Yol Durağı';
    return wpt.label || 'Yol Durağı';
}

async function addWaypointToBuilder(latlng) {
    const typeSelect = document.getElementById("builderPointType");
    const pType = typeSelect ? typeSelect.value : "normal";
    const pConfig = POINT_TYPES[pType] || POINT_TYPES['normal'];

    const newWaypoint = {
        lat: latlng.lat,
        lng: latlng.lng,
        type: pType,
        icon: pConfig.icon,
        label: pConfig.label,
        color: pConfig.color
    };

    builderWaypoints.push(newWaypoint);
    await updateBuilderStateAndRoute();
}

function removeLastWaypoint() {
    if (builderWaypoints.length === 0) return;
    if (relocatingWaypointIndex === builderWaypoints.length - 1) {
        cancelRelocateMode();
    }
    builderWaypoints.pop();
    updateBuilderStateAndRoute();
}

function removeWaypointAtIndex(index) {
    if (index < 0 || index >= builderWaypoints.length) return;
    if (relocatingWaypointIndex === index) {
        cancelRelocateMode();
    } else if (relocatingWaypointIndex > index) {
        relocatingWaypointIndex--;
    }
    builderWaypoints.splice(index, 1);
    updateBuilderStateAndRoute();
}

async function setWaypointPosition(index, latlng) {
    if (index < 0 || index >= builderWaypoints.length) return;
    builderWaypoints[index].lat = latlng.lat;
    builderWaypoints[index].lng = latlng.lng;
    await updateBuilderStateAndRoute();
}

function relocateWaypointAtIndex(index) {
    if (index < 0 || index >= builderWaypoints.length) return;
    if (relocatingWaypointIndex === index) {
        cancelRelocateMode();
        return;
    }
    relocatingWaypointIndex = index;
    showRelocateBanner(index);
    renderBuilderWaypointList();
}

function cancelRelocateMode() {
    relocatingWaypointIndex = -1;
    const banner = document.getElementById("relocateStatusBanner");
    if (banner) banner.remove();
    renderBuilderWaypointList();
}

function showRelocateBanner(index) {
    let existingBanner = document.getElementById("relocateStatusBanner");
    if (existingBanner) existingBanner.remove();

    const isEn = (typeof currentLang !== "undefined" && currentLang !== "tr");
    const banner = document.createElement("div");
    banner.id = "relocateStatusBanner";
    banner.className = "relocate-banner";
    banner.innerHTML = `
        <div class="relocate-banner-content">
            <span>📍 <strong>${index + 1}. ${isEn ? 'Stop' : 'Durak'}</strong> ${isEn ? 'click new position on map...' : 'için haritada yeni bir konuma tıklayın...'}</span>
            <button onclick="cancelRelocateMode()" class="btn-cancel-relocate">${isEn ? 'Cancel' : 'İptal'}</button>
        </div>
    `;
    const mapContainer = document.querySelector(".builder-map-container");
    if (mapContainer) mapContainer.appendChild(banner);
}

async function moveWaypointUp(index) {
    if (index <= 0 || index >= builderWaypoints.length) return;
    const temp = builderWaypoints[index];
    builderWaypoints[index] = builderWaypoints[index - 1];
    builderWaypoints[index - 1] = temp;

    if (relocatingWaypointIndex === index) relocatingWaypointIndex = index - 1;
    else if (relocatingWaypointIndex === index - 1) relocatingWaypointIndex = index;

    await updateBuilderStateAndRoute();
}

async function moveWaypointDown(index) {
    if (index < 0 || index >= builderWaypoints.length - 1) return;
    const temp = builderWaypoints[index];
    builderWaypoints[index] = builderWaypoints[index + 1];
    builderWaypoints[index + 1] = temp;

    if (relocatingWaypointIndex === index) relocatingWaypointIndex = index + 1;
    else if (relocatingWaypointIndex === index + 1) relocatingWaypointIndex = index;

    await updateBuilderStateAndRoute();
}

function changeWaypointType(index, newType) {
    if (index < 0 || index >= builderWaypoints.length) return;
    const pConfig = POINT_TYPES[newType] || POINT_TYPES['normal'];

    const lat = getWaypointLat(builderWaypoints[index]);
    const lng = getWaypointLng(builderWaypoints[index]);

    builderWaypoints[index] = {
        lat: lat,
        lng: lng,
        type: newType,
        icon: pConfig.icon,
        label: pConfig.label,
        color: pConfig.color
    };

    renderAllBuilderMarkers();
    renderBuilderWaypointList();
}

async function updateBuilderStateAndRoute() {
    renderAllBuilderMarkers();

    const rawCoords = builderWaypoints.map(wpt => [getWaypointLat(wpt), getWaypointLng(wpt)]);

    if (builderWaypoints.length >= 2) {
        await fetchOSRMRealRoadRoute();
    } else {
        builderRoadCoordinates = [...rawCoords];
        realRoadDistanceKm = 0;
        drawBuilderPolyline();
        updateBuilderMetrics();
    }
}

function renderAllBuilderMarkers() {
    // Mevcut harita pinlerini temizle
    builderMarkers.forEach(m => m.remove());
    builderMarkers = [];
    if (!builderMap || typeof maplibregl === "undefined") return;

    const isEn = (typeof currentLang !== "undefined" && currentLang !== "tr");

    builderWaypoints.forEach((wpt, idx) => {
        const markerIndex = idx + 1;
        const lat = getWaypointLat(wpt);
        const lng = getWaypointLng(wpt);
        const pType = getWaypointType(wpt);
        const pConfig = POINT_TYPES[pType] || POINT_TYPES['normal'];
        const iconSymbol = pConfig.icon;

        const isRelocating = (relocatingWaypointIndex === idx);
        const activeBorderColor = isRelocating ? '#ff9900' : '#ffffff';

        const markerEl = document.createElement('div');
        markerEl.className = `builder-marker-icon ${isRelocating ? 'marker-pulsing' : ''}`;
        markerEl.title = isEn ? 'Drag on map to change position' : 'Sürükleyerek konumunu değiştirin';
        markerEl.innerHTML = `<div style="background:${pConfig.color}; color:#fff; padding:0 8px; height:28px; border-radius:14px; display:flex; align-items:center; justify-content:center; font-weight:bold; font-size:12px; border:2.5px solid ${activeBorderColor}; box-shadow:0 3px 10px rgba(0,0,0,0.5); white-space:nowrap; cursor:grab;">${iconSymbol} ${markerIndex}</div>`;
        markerEl.addEventListener('click', (ev) => {
            ev.stopPropagation();
        });

        const deleteLabel = isEn ? 'Noktayı Sil' : 'Noktayı Sil';
        const typeTitle = isEn ? (pConfig.labelEn || pConfig.label) : pConfig.label;

        let typeOptionsHtml = Object.keys(POINT_TYPES).map(key => {
            const cfg = POINT_TYPES[key];
            const sel = (key === pType) ? 'selected' : '';
            return `<option value="${key}" ${sel}>${cfg.icon} ${isEn ? (cfg.labelEn || cfg.label) : cfg.label}</option>`;
        }).join('');

        const popupContent = `
            <div style="text-align: center; padding: 6px; min-width: 190px; font-family: 'Inter', sans-serif;">
                <strong style="display: block; margin-bottom: 6px; font-size: 13px; color: #0f172a;">${iconSymbol} ${typeTitle} #${markerIndex}</strong>
                <div style="margin-bottom: 8px;">
                    <select onchange="changeWaypointType(${idx}, this.value)" style="width:100%; font-size:11px; padding:4px 6px; border-radius:6px; border:1px solid #cbd5e1; outline:none; background:#f8fafc; cursor:pointer;">
                        ${typeOptionsHtml}
                    </select>
                </div>
                <div style="display: flex; gap: 4px; justify-content: center; margin-bottom: 8px;">
                    <button onclick="moveWaypointUp(${idx})" ${idx === 0 ? 'disabled' : ''} title="${isEn ? 'Move Up' : 'Yukarı Taşı'}" style="background:#f1f5f9; color:#334155; border:1px solid #cbd5e1; padding:4px 8px; border-radius:4px; font-size:11px; cursor:pointer; opacity:${idx === 0 ? '0.4' : '1'};">
                        <i class="fa-solid fa-arrow-up"></i>
                    </button>
                    <button onclick="moveWaypointDown(${idx})" ${idx === builderWaypoints.length - 1 ? 'disabled' : ''} title="${isEn ? 'Move Down' : 'Aşağı Taşı'}" style="background:#f1f5f9; color:#334155; border:1px solid #cbd5e1; padding:4px 8px; border-radius:4px; font-size:11px; cursor:pointer; opacity:${idx === builderWaypoints.length - 1 ? '0.4' : '1'};">
                        <i class="fa-solid fa-arrow-down"></i>
                    </button>
                    <button onclick="relocateWaypointAtIndex(${idx})" title="${isEn ? 'Click new location on map' : 'Haritada yeni konum seç'}" style="background:#0066ff; color:#fff; border:none; padding:4px 8px; border-radius:4px; font-size:11px; cursor:pointer; font-weight:600; display:inline-flex; align-items:center; gap:3px;">
                        <i class="fa-solid fa-location-crosshairs"></i> ${isEn ? 'Relocate' : 'Taşı'}
                    </button>
                </div>
                <button onclick="removeWaypointAtIndex(${idx})" style="background: #ff3344; color: #fff; border: none; padding: 5px 12px; border-radius: 6px; font-size: 11px; cursor: pointer; font-weight: 600; display: inline-flex; align-items: center; gap: 4px; transition: background 0.2s; width: 100%; justify-content: center;">
                    <i class="fa-solid fa-trash-can"></i> ${deleteLabel}
                </button>
                <div style="margin-top: 6px; font-size: 10px; color: #64748b; font-style: italic;">
                    <i class="fa-solid fa-hand-pointer"></i> ${isEn ? 'Or drag marker directly on map' : 'Veya pini haritada sürükleyin'}
                </div>
            </div>
        `;

        const popup = new maplibregl.Popup({ offset: 18 }).setHTML(popupContent);

        const marker = new maplibregl.Marker({
            element: markerEl,
            draggable: true
        })
            .setLngLat([Number(lng), Number(lat)])
            .setPopup(popup)
            .addTo(builderMap);

        // Haritada pini sürükleyip bırakınca yeni konuma oturt ve rotayı yenile
        marker.on('dragend', async function () {
            const newPos = marker.getLngLat();
            builderWaypoints[idx].lat = newPos.lat;
            builderWaypoints[idx].lng = newPos.lng;
            await updateBuilderStateAndRoute();
        });

        builderMarkers.push(marker);
    });
}

// OSRM (Open Source Routing Machine) Gerçek Yol Çekme Fonksiyonu (Yarış durumu & iptal korumalı)
async function fetchOSRMRealRoadRoute() {
    if (builderWaypoints.length < 2) return;

    const reqId = ++osrmRequestSeq;
    if (osrmAbortController) {
        try { osrmAbortController.abort(); } catch (e) {}
    }
    osrmAbortController = (typeof AbortController !== "undefined") ? new AbortController() : null;
    const isEn = (typeof currentLang !== "undefined" && currentLang !== "tr");
    setBuilderStatus('loading', isEn ? '⏳ Calculating real road route via OSRM...' : '⏳ OSRM ile gerçek karayolu rotası hesaplanıyor...');

    // OSRM lon,lat formatı gerektirir
    const formattedPoints = builderWaypoints.map(wpt => `${getWaypointLng(wpt)},${getWaypointLat(wpt)}`).join(';');
    const url = `https://router.project-osrm.org/route/v1/driving/${formattedPoints}?overview=full&geometries=geojson`;

    try {
        const fetchOpts = osrmAbortController ? { signal: osrmAbortController.signal } : {};
        const response = await fetch(url, fetchOpts);
        if (reqId !== osrmRequestSeq) return; // Sıfırlandı veya yeni istek başladı

        const data = await response.json();
        if (reqId !== osrmRequestSeq) return;

        if (data && data.code === 'Ok' && Array.isArray(data.routes) && data.routes.length > 0 && data.routes[0].geometry && Array.isArray(data.routes[0].geometry.coordinates)) {
            const osrmRoute = data.routes[0];
            // GeoJSON coordinates [lon, lat] formatındadır -> [lat, lon] dönüştür
            builderRoadCoordinates = osrmRoute.geometry.coordinates.map(coord => [coord[1], coord[0]]);
            realRoadDistanceKm = Math.round((osrmRoute.distance / 1000) * 10) / 10;
            lastRoadGeometrySource = 'osrm';
            setBuilderStatus('ready', isEn ? '✅ Real road route calculated (OSRM).' : '✅ Gerçek karayolu rotası çizildi (OSRM).');
        } else {
            builderRoadCoordinates = builderWaypoints.map(wpt => [getWaypointLat(wpt), getWaypointLng(wpt)]);
            realRoadDistanceKm = calculateHaversineDistance(builderRoadCoordinates);
            lastRoadGeometrySource = 'direct';
            setBuilderStatus('warning', isEn ? '⚠️ Road service returned no route; showing approximate direct line.' : '⚠️ Yol servisi rota döndürmedi; duraklar arası kuş uçuşu (tahmini) çizgi gösteriliyor.');
        }
    } catch (e) {
        if (e && e.name === 'AbortError') return;
        if (reqId !== osrmRequestSeq) return;
        console.warn("OSRM routing fallback to direct points:", e);
        builderRoadCoordinates = builderWaypoints.map(wpt => [getWaypointLat(wpt), getWaypointLng(wpt)]);
        realRoadDistanceKm = calculateHaversineDistance(builderRoadCoordinates);
        lastRoadGeometrySource = 'direct';
        setBuilderStatus('warning', isEn ? '⚠️ Road routing service unavailable; showing approximate direct line.' : '⚠️ Yol servisine ulaşılamadı; duraklar arası kuş uçuşu (tahmini) çizgi gösteriliyor.');
    }

    if (reqId !== osrmRequestSeq) return;
    drawBuilderPolyline();
    updateBuilderMetrics();
}

function ensureBuilderRouteLayers() {
    if (!builderMap) return;
    try {
        if (!builderMap.getStyle()) return;
        if (!builderMap.getSource('builder-route-source')) {
            builderMap.addSource('builder-route-source', {
                type: 'geojson',
                data: { type: 'FeatureCollection', features: [] }
            });
        }

        if (!builderMap.getLayer('builder-route-glow')) {
            builderMap.addLayer({
                id: 'builder-route-glow',
                type: 'line',
                source: 'builder-route-source',
                layout: { 'line-join': 'round', 'line-cap': 'round' },
                paint: {
                    'line-color': '#00d2ff',
                    'line-width': 10,
                    'line-opacity': 0.4
                }
            });
        }

        if (!builderMap.getLayer('builder-route-line')) {
            builderMap.addLayer({
                id: 'builder-route-line',
                type: 'line',
                source: 'builder-route-source',
                layout: { 'line-join': 'round', 'line-cap': 'round' },
                paint: {
                    'line-color': '#0088ff',
                    'line-width': 5.5,
                    'line-opacity': 0.96
                }
            });
        }
    } catch (err) {
        console.warn('Builder MapLibre layer deferred:', err);
    }
}

function drawBuilderPolyline() {
    if (!builderMap) return;
    ensureBuilderRouteLayers();
    const src = builderMap.getSource('builder-route-source');
    if (!src) return;

    if (!Array.isArray(builderRoadCoordinates) || builderRoadCoordinates.length < 2) {
        src.setData({ type: 'FeatureCollection', features: [] });
        return;
    }

    const lngLatCoords = builderRoadCoordinates.map(pt => [Number(pt[1]), Number(pt[0])]);
    src.setData({
        type: 'FeatureCollection',
        features: [{
            type: 'Feature',
            properties: {},
            geometry: { type: 'LineString', coordinates: lngLatCoords }
        }]
    });

    const isDirect = lastRoadGeometrySource === 'direct';
    builderMap.setPaintProperty('builder-route-line', 'line-color', isDirect ? '#f59e0b' : '#0088ff');
    builderMap.setPaintProperty('builder-route-line', 'line-dasharray', isDirect ? [2, 2] : undefined);
}

function resetBuilder() {
    osrmRequestSeq++;
    if (osrmAbortController) {
        try { osrmAbortController.abort(); } catch (e) {}
        osrmAbortController = null;
    }
    lastRoadGeometrySource = 'none';
    setBuilderStatus('idle', '');

    builderWaypoints = [];
    builderRoadCoordinates = [];
    realRoadDistanceKm = 0;
    cancelRelocateMode();

    if (builderMap && builderStyleReady) {
        const src = builderMap.getSource('builder-route-source');
        if (src) src.setData({ type: 'FeatureCollection', features: [] });
    }

    builderMarkers.forEach(m => m.remove());
    builderMarkers = [];
    updateBuilderMetrics();
}

function calculateHaversineDistance(coords) {
    if (coords.length < 2) return 0;
    let totalKm = 0;
    const R = 6371;
    for (let i = 0; i < coords.length - 1; i++) {
        const lat1 = coords[i][0] * Math.PI / 180;
        const lon1 = coords[i][1] * Math.PI / 180;
        const lat2 = coords[i + 1][0] * Math.PI / 180;
        const lon2 = coords[i + 1][1] * Math.PI / 180;
        const dLat = lat2 - lat1;
        const dLon = lon2 - lon1;
        const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1) * Math.cos(lat2) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        totalKm += R * c;
    }
    return Math.round(totalKm * 10) / 10;
}

function updateBuilderMetrics() {
    const distEl = document.getElementById("builderDistance");
    const countEl = document.getElementById("builderPointCount");
    const isEn = (typeof currentLang !== "undefined" && currentLang !== "tr");

    if (distEl) distEl.textContent = `${realRoadDistanceKm} km`;
    if (countEl) countEl.textContent = `${builderWaypoints.length} ${isEn ? 'Stops' : 'Durak'}`;

    renderBuilderWaypointList();
}

function renderBuilderWaypointList() {
    const listEl = document.getElementById("builderWaypointList");
    if (!listEl) return;

    const isEn = (typeof currentLang !== "undefined" && currentLang !== "tr");

    if (builderWaypoints.length === 0) {
        listEl.innerHTML = `
            <div class="builder-empty-list">
                <i class="fa-solid fa-map-pin"></i>
                <span>${isEn ? 'Click on the map to add waypoints & rest areas.' : 'Haritada tıklayarak durak ve mola alanları ekleyin.'}</span>
            </div>
        `;
        return;
    }

    let html = '';
    builderWaypoints.forEach((wpt, idx) => {
        const lat = getWaypointLat(wpt);
        const lng = getWaypointLng(wpt);
        const pType = getWaypointType(wpt);
        const pConfig = POINT_TYPES[pType] || POINT_TYPES['normal'];

        const latFormatted = lat.toFixed(4);
        const lngFormatted = lng.toFixed(4);
        const isRelocating = (relocatingWaypointIndex === idx);

        let typeOptionsHtml = Object.keys(POINT_TYPES).map(key => {
            const cfg = POINT_TYPES[key];
            const sel = (key === pType) ? 'selected' : '';
            return `<option value="${key}" ${sel}>${cfg.icon} ${isEn ? (cfg.labelEn || cfg.label) : cfg.label}</option>`;
        }).join('');

        html += `
            <div class="builder-waypoint-item ${isRelocating ? 'is-relocating' : ''}">
                <div class="builder-waypoint-info">
                    <span class="builder-waypoint-badge" style="background:${pConfig.color}">${idx + 1}</span>
                    <div style="flex:1;">
                        <div style="display:flex; align-items:center; gap:4px; margin-bottom:2px;">
                            <span style="font-size:0.9rem;">${pConfig.icon}</span>
                            <select onchange="changeWaypointType(${idx}, this.value)" class="builder-type-inline-select">
                                ${typeOptionsHtml}
                            </select>
                        </div>
                        <small class="builder-waypoint-coords">${latFormatted}, ${lngFormatted}</small>
                    </div>
                </div>
                <div class="builder-waypoint-actions">
                    <button class="builder-btn-action" onclick="moveWaypointUp(${idx})" ${idx === 0 ? 'disabled' : ''} title="${isEn ? 'Move Up' : 'Yukarı Taşı'}">
                        <i class="fa-solid fa-chevron-up"></i>
                    </button>
                    <button class="builder-btn-action" onclick="moveWaypointDown(${idx})" ${idx === builderWaypoints.length - 1 ? 'disabled' : ''} title="${isEn ? 'Move Down' : 'Aşağı Taşı'}">
                        <i class="fa-solid fa-chevron-down"></i>
                    </button>
                    <button class="builder-btn-action builder-btn-relocate ${isRelocating ? 'active' : ''}" onclick="relocateWaypointAtIndex(${idx})" title="${isEn ? 'Click new location on map' : 'Haritada yeni yer seç'}">
                        <i class="fa-solid fa-location-crosshairs"></i>
                    </button>
                    <button class="builder-waypoint-delete" onclick="removeWaypointAtIndex(${idx})" title="${isEn ? 'Delete Stop' : 'Durak Noktasını Sil'}">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                </div>
            </div>
        `;
    });

    listEl.innerHTML = html;
}

function saveUserCreatedRoute() {
    const titleInput = document.getElementById("newRouteTitle");
    const bikeTypeSelect = document.getElementById("newRouteBikeType");
    const regionSelect = document.getElementById("newRouteRegion");
    const diffSelect = document.getElementById("newRouteDifficulty");

    if (!titleInput || !titleInput.value.trim()) {
        alert(currentLang === 'en' ? "Please enter a title for your route." : "Lütfen rotanıza bir başlık giriniz.");
        return;
    }

    if (builderWaypoints.length < 2) {
        alert(currentLang === 'en' ? "Click on the map at least 2 times to create waypoints along the road." : "Rotanızı haritada oluşturmak için en az 2 noktaya tıklayın.");
        return;
    }

    const selectedBikeCat = bikeTypeSelect ? bikeTypeSelect.value : "touring-chopper";
    let selectedBikeName = "🛵 Naked / Streetfighter";
    let defaultImg = "assets/naked_bike.jpg";

    if (selectedBikeCat === "racing") {
        selectedBikeName = "🏎️ Racing / Supersport";
        defaultImg = "assets/racing_bike.jpg";
    } else if (selectedBikeCat === "cross-enduro") {
        selectedBikeName = "🏔️ Cross / Enduro / Off-Road";
        defaultImg = "assets/cross_bike.jpg";
    } else if (selectedBikeCat === "adventure") {
        selectedBikeName = "🧳 Adventure / Touring";
        defaultImg = "assets/adventure_bike.jpg";
    }

    const rawCoords = builderWaypoints.map(wpt => [getWaypointLat(wpt), getWaypointLng(wpt)]);
    const distKm = realRoadDistanceKm || calculateHaversineDistance(rawCoords);
    const sourceCoords = builderRoadCoordinates.length >= 2 ? builderRoadCoordinates : rawCoords;
    const finalCoords = sourceCoords.map(c => [Number(c[0]), Number(c[1])]);
    const isDirectFallback = (lastRoadGeometrySource === 'direct' || builderRoadCoordinates.length < 2);
    const isGpxImported = (lastRoadGeometrySource === 'gpx');
    const roadTaglineTr = isDirectFallback
        ? "Duraklar arası kuş uçuşu (tahmini) rota — yol servisi bağlantısı olmadan kaydedildi"
        : (isGpxImported ? "GPX dosyası içe aktarılarak oluşturulan sürücü rotası" : "Sürücü Tarafından Gerçek Karayolu Navigasyonu (OSRM) İle Çizilen Rota");
    const roadTaglineEn = isDirectFallback
        ? "Approximate point-to-point route saved without road routing service"
        : (isGpxImported ? "Custom route imported from GPX track" : "Custom route generated with real road navigation (OSRM)");

    // Sürücünün eklediği özel mola yerlerini derle
    const userPitstops = builderWaypoints
        .filter(wpt => getWaypointType(wpt) !== 'normal')
        .map((wpt, idx) => {
            const pType = getWaypointType(wpt);
            const pConfig = POINT_TYPES[pType] || POINT_TYPES['normal'];
            return {
                title: `${pConfig.icon} ${pConfig.label} (Durak ${idx + 1})`,
                titleEn: `${pConfig.icon} ${pConfig.labelEn || pConfig.label} (Stop ${idx + 1})`,
                category: pType,
                icon: pConfig.icon,
                lat: getWaypointLat(wpt),
                lng: getWaypointLng(wpt),
                desc: `Sürücü tarafından eklenen ${pConfig.label.toLowerCase()} mola durağı.`,
                descEn: `Custom rider marked ${pConfig.labelEn || pConfig.label}.`,
                image: "assets/biker_pitstop.jpg"
            };
        });

    if (userPitstops.length === 0) {
        userPitstops.push({
            title: "☕ Rota Çizim Pitstop & Çay Molası",
            titleEn: "☕ Custom Pitstop Stop",
            category: "cafe",
            icon: "☕",
            lat: getWaypointLat(builderWaypoints[0]),
            lng: getWaypointLng(builderWaypoints[0]),
            desc: "Sürücünün belirlediği mola noktası.",
            descEn: "Custom pitstop marked by rider.",
            image: "assets/biker_pitstop.jpg"
        });
    }

    let currentAuthorName = "Sürücü";
    try {
        const rawUser = localStorage.getItem("rotamoto_current_user");
        if (rawUser) {
            const parsedU = JSON.parse(rawUser);
            currentAuthorName = parsedU.username || parsedU.name || parsedU.email || "Sürücü";
        }
    } catch(e) {}

    const newRoute = {
        id: "custom-" + Date.now(),
        title: titleInput.value.trim(),
        titleEn: titleInput.value.trim(),
        tagline: roadTaglineTr,
        taglineEn: roadTaglineEn,
        roadSource: isDirectFallback ? "direct" : (isGpxImported ? "gpx" : "osrm"),
        region: regionSelect ? regionSelect.value : "Türkiye 🇹🇷",
        country: regionSelect ? regionSelect.value : "Türkiye 🇹🇷",
        countryEn: regionSelect ? regionSelect.value : "Turkey 🇹🇷",
        bikeCategory: selectedBikeCat,
        bikeCategoryName: selectedBikeName,
        category: "bol-viraj",
        difficulty: diffSelect ? diffSelect.value : "Orta",
        difficultyEn: diffSelect ? diffSelect.value : "Medium",
        curvatureRating: null,
        turnCount: null,
        terrainType: isDirectFallback ? "Duraklar Arası Tahmini Çizgi" : "Belirtilmedi",
        terrainTypeEn: isDirectFallback ? "Approximate Direct Line" : "Not measured",
        asphaltQuality: null,
        distanceKm: distKm,
        estimatedDuration: `~${Math.max(1, Math.round(distKm / 50 * 60))} dk`,
        elevationMin: null,
        elevationMax: null,
        elevationGain: null,
        startPoint: "Başlangıç Noktası",
        endPoint: "Varış Noktası",
        recommendedBikes: [selectedBikeName],
        image: defaultImg,
        gallery: [defaultImg, "assets/img_adventure_pitstop.jpg"],
        cautionNote: "⚠️ Kendi çizdiğiniz rotada sürüş yaparken trafik tabelalarına ve viraj açılarına dikkat edin. Viraj, yükselti ve hava verileri ölçülmemiştir.",
        cautionNoteEn: "⚠️ Pay attention to traffic signs and cornering speed. Turns, elevation, and weather are not measured for custom routes.",
        weather: null,
        coordinates: finalCoords,
        pitstops: userPitstops,
        waypoints: builderWaypoints.map((wpt, idx) => ({
            lat: getWaypointLat(wpt),
            lng: getWaypointLng(wpt),
            title: `${getWaypointIcon(wpt)} Durak ${idx + 1}`,
            desc: getWaypointLabel(wpt)
        })),
        elevationProfile: [],
        reviews: [],
        author: currentAuthorName,
        createdAt: new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }),
        status: "pending" // Yönetici incelemesine alınır: pending | approved | rejected
    };

    const saveRes = saveCustomRoute(newRoute);
    if (saveRes && saveRes.ok === false) {
        alert(currentLang === 'en'
            ? "Could not save route (browser storage error or quota full). Your existing routes were preserved."
            : "Rota kaydedilemedi (tarayıcı depolama hatası veya alan dolu). Mevcut kayıtlarınız korundu.");
        return;
    }
    titleInput.value = "";
    resetBuilder();

    if (typeof closeRouteBuilderModal === "function") {
        closeRouteBuilderModal();
    }

    if (typeof refreshAppRoutes === "function") {
        refreshAppRoutes();
    }

    alert(currentLang === 'en' 
        ? "⏳ Your route has been submitted for admin approval before publication!" 
        : "⏳ Harika! Çizdiğiniz rota başarıyla kaydedildi ve yönetici incelemesine alındı. Yönetici onayının ardından yayımlanacaktır.");
    const routesSec = document.getElementById("routesSection");
    if (routesSec) routesSec.scrollIntoView({ behavior: 'smooth' });
}

function sanitizeGpxFileName(name, fallbackId, ext = 'gpx') {
    const raw = String(name || fallbackId || 'rota').trim();
    const asciiMap = { 'ç':'c','ğ':'g','ı':'i','ö':'o','ş':'s','ü':'u','Ç':'C','Ğ':'G','İ':'I','Ö':'O','Ş':'S','Ü':'U' };
    const normalized = raw.replace(/[çğıöşüÇĞİÖŞÜ]/g, ch => asciiMap[ch] || ch);
    const cleaned = normalized
        .replace(/[^a-zA-Z0-9\-_\s]+/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '');
    return (cleaned || String(fallbackId || 'rota')) + '.' + ext;
}

function normalizeExportCoordinates(rawCoords, maxPoints = 2000) {
    const valid = (Array.isArray(rawCoords) ? rawCoords : [])
        .map(c => Array.isArray(c) && c.length >= 2 ? [Number(c[0]), Number(c[1])] : null)
        .filter(c => c && Number.isFinite(c[0]) && Number.isFinite(c[1]) && c[0] >= -90 && c[0] <= 90 && c[1] >= -180 && c[1] <= 180);
    if (valid.length <= maxPoints) return valid;
    const step = (valid.length - 1) / (maxPoints - 1);
    const sampled = [];
    for (let i = 0; i < maxPoints; i++) {
        sampled.push(valid[Math.round(i * step)]);
    }
    return sampled;
}

async function ensureFullRoadCoordsForExport(route) {
    const baseCoords = normalizeExportCoordinates(route.coordinates);
    if (baseCoords.length >= 15 || baseCoords.length < 2) return baseCoords;
    const pts = baseCoords.map(c => `${c[1]},${c[0]}`).join(';');
    const url = `https://router.project-osrm.org/route/v1/driving/${pts}?overview=full&geometries=geojson`;
    try {
        const ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
        const timer = ctrl ? setTimeout(() => ctrl.abort(), 4000) : null;
        const resp = await fetch(url, ctrl ? { signal: ctrl.signal } : {});
        if (timer) clearTimeout(timer);
        const data = await resp.json();
        if (data && data.code === 'Ok' && data.routes && data.routes[0] && data.routes[0].geometry && Array.isArray(data.routes[0].geometry.coordinates)) {
            const expanded = data.routes[0].geometry.coordinates.map(c => [Number(c[1]), Number(c[0])]);
            if (expanded.length >= 2) {
                route.coordinates = expanded;
                return normalizeExportCoordinates(expanded);
            }
        }
    } catch (e) {
        // OSRM zaman aşımı durumunda mevcut koordinatlarla devam et
    }
    return baseCoords;
}

function buildStrictGpxXml({ title, desc, coordinates, startPoint, endPoint, pitstops, waypoints }) {
    const cleanCoords = normalizeExportCoordinates(coordinates);
    const isoNow = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
    const wpts = [];
    if (cleanCoords.length > 0) {
        wpts.push({ lat: cleanCoords[0][0], lon: cleanCoords[0][1], name: `${title} - Başlangıç`, desc: startPoint || '' });
    }
    const extraStops = Array.isArray(pitstops) && pitstops.length > 0 ? pitstops : (Array.isArray(waypoints) ? waypoints : []);
    extraStops.forEach((p, idx) => {
        const plat = Number(p && p.lat);
        const plng = Number(p && p.lng);
        if (Number.isFinite(plat) && Number.isFinite(plng) && plat >= -90 && plat <= 90 && plng >= -180 && plng <= 180) {
            wpts.push({ lat: plat, lon: plng, name: (p.title || `Durak ${idx + 1}`), desc: p.desc || '' });
        }
    });
    if (cleanCoords.length > 1) {
        const last = cleanCoords[cleanCoords.length - 1];
        wpts.push({ lat: last[0], lon: last[1], name: `${title} - Bitiş`, desc: endPoint || '' });
    }

    let gpx = `<?xml version="1.0" encoding="UTF-8"?>\n`;
    gpx += `<gpx version="1.1" creator="RotaMoto" xmlns="http://www.topografix.com/GPX/1/1" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://www.topografix.com/GPX/1/1 http://www.topografix.com/GPX/1/1/gpx.xsd">\n`;
    gpx += `  <metadata>\n`;
    gpx += `    <name>${escapeXml(title)}</name>\n`;
    gpx += `    <desc>${escapeXml(desc || '')}</desc>\n`;
    gpx += `    <time>${isoNow}</time>\n`;
    gpx += `  </metadata>\n`;
    wpts.forEach(w => {
        gpx += `  <wpt lat="${w.lat.toFixed(6)}" lon="${w.lon.toFixed(6)}">\n`;
        gpx += `    <name>${escapeXml(w.name)}</name>\n`;
        if (w.desc) gpx += `    <desc>${escapeXml(w.desc)}</desc>\n`;
        gpx += `  </wpt>\n`;
    });
    gpx += `  <trk>\n`;
    gpx += `    <name>${escapeXml(title)}</name>\n`;
    gpx += `    <trkseg>\n`;
    cleanCoords.forEach(c => {
        gpx += `      <trkpt lat="${c[0].toFixed(6)}" lon="${c[1].toFixed(6)}"/>\n`;
    });
    gpx += `    </trkseg>\n`;
    gpx += `  </trk>\n`;
    gpx += `</gpx>`;
    return gpx;
}

function buildKmlXml({ title, desc, coordinates, startPoint, endPoint, pitstops, waypoints }) {
    const cleanCoords = normalizeExportCoordinates(coordinates);
    const coordStr = cleanCoords.map(c => `${c[1].toFixed(6)},${c[0].toFixed(6)},0`).join(' ');
    const stops = [];
    if (cleanCoords.length > 0) {
        stops.push({ lat: cleanCoords[0][0], lon: cleanCoords[0][1], name: `${title} - Başlangıç`, desc: startPoint || '' });
    }
    const extraStops = Array.isArray(pitstops) && pitstops.length > 0 ? pitstops : (Array.isArray(waypoints) ? waypoints : []);
    extraStops.forEach((p, idx) => {
        const plat = Number(p && p.lat);
        const plng = Number(p && p.lng);
        if (Number.isFinite(plat) && Number.isFinite(plng)) {
            stops.push({ lat: plat, lon: plng, name: (p.title || `Durak ${idx + 1}`), desc: p.desc || '' });
        }
    });
    if (cleanCoords.length > 1) {
        const last = cleanCoords[cleanCoords.length - 1];
        stops.push({ lat: last[0], lon: last[1], name: `${title} - Bitiş`, desc: endPoint || '' });
    }

    let kml = `<?xml version="1.0" encoding="UTF-8"?>\n`;
    kml += `<kml xmlns="http://www.opengis.net/kml/2.2">\n`;
    kml += `  <Document>\n`;
    kml += `    <name>${escapeXml(title)}</name>\n`;
    kml += `    <description>${escapeXml(desc || '')}</description>\n`;
    kml += `    <Style id="rotamotoLine">\n`;
    kml += `      <LineStyle><color>ffff8800</color><width>5</width></LineStyle>\n`;
    kml += `    </Style>\n`;
    kml += `    <Placemark>\n`;
    kml += `      <name>${escapeXml(title)}</name>\n`;
    kml += `      <description>${escapeXml(desc || '')}</description>\n`;
    kml += `      <styleUrl>#rotamotoLine</styleUrl>\n`;
    kml += `      <LineString><tessellate>1</tessellate><coordinates>${coordStr}</coordinates></LineString>\n`;
    kml += `    </Placemark>\n`;
    stops.forEach(s => {
        kml += `    <Placemark>\n`;
        kml += `      <name>${escapeXml(s.name)}</name>\n`;
        if (s.desc) kml += `      <description>${escapeXml(s.desc)}</description>\n`;
        kml += `      <Point><coordinates>${s.lon.toFixed(6)},${s.lat.toFixed(6)},0</coordinates></Point>\n`;
        kml += `    </Placemark>\n`;
    });
    kml += `  </Document>\n`;
    kml += `</kml>`;
    return kml;
}

function triggerFileDownload(content, mimeType, fileName) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.setAttribute('download', fileName);
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
}

async function downloadGPX(routeId) {
    const routes = getStoredRoutes();
    const route = routes.find(r => r.id === routeId);
    const isEn = (typeof currentLang !== "undefined" && currentLang !== "tr");
    if (!route || !Array.isArray(route.coordinates) || route.coordinates.length < 2) {
        alert(isEn ? "This route does not have valid coordinates to export as GPX." : "Bu rotada GPX dışa aktarımı için geçerli koordinat bulunmuyor.");
        return;
    }

    if (typeof trackRouteMetric === "function") {
        trackRouteMetric(routeId, "uses");
    }

    const fullCoords = await ensureFullRoadCoordsForExport(route);
    const routeTitle = isEn ? (route.titleEn || route.title) : route.title;
    const routeTagline = isEn ? (route.taglineEn || route.tagline) : route.tagline;

    const gpxContent = buildStrictGpxXml({
        title: routeTitle,
        desc: routeTagline,
        coordinates: fullCoords,
        startPoint: route.startPoint,
        endPoint: route.endPoint,
        pitstops: route.pitstops,
        waypoints: route.waypoints
    });

    const fileName = sanitizeGpxFileName(routeTitle, route.id, 'gpx');
    triggerFileDownload(gpxContent, 'application/gpx+xml;charset=utf-8', fileName);
    if (typeof showToast === 'function') {
        showToast(isEn ? `✅ ${fileName} downloaded (${fullCoords.length} road points).` : `✅ ${fileName} indirildi (${fullCoords.length} yol noktası).`, 'success');
    }
}

async function downloadKML(routeId) {
    const routes = getStoredRoutes();
    const route = routes.find(r => r.id === routeId);
    const isEn = (typeof currentLang !== "undefined" && currentLang !== "tr");
    if (!route || !Array.isArray(route.coordinates) || route.coordinates.length < 2) {
        alert(isEn ? "This route does not have valid coordinates to export as KML." : "Bu rotada KML dışa aktarımı için geçerli koordinat bulunmuyor.");
        return;
    }
    const fullCoords = await ensureFullRoadCoordsForExport(route);
    const routeTitle = isEn ? (route.titleEn || route.title) : route.title;
    const routeTagline = isEn ? (route.taglineEn || route.tagline) : route.tagline;
    const kmlContent = buildKmlXml({
        title: routeTitle,
        desc: routeTagline,
        coordinates: fullCoords,
        startPoint: route.startPoint,
        endPoint: route.endPoint,
        pitstops: route.pitstops,
        waypoints: route.waypoints
    });
    const fileName = sanitizeGpxFileName(routeTitle, route.id, 'kml');
    triggerFileDownload(kmlContent, 'application/vnd.google-earth.kml+xml;charset=utf-8', fileName);
    if (typeof showToast === 'function') {
        showToast(isEn ? `✅ ${fileName} downloaded for Google My Maps / Earth!` : `✅ Google My Maps / Earth uyumlu ${fileName} indirildi!`, 'success');
    }
}

function calcCoordsDistanceKm(lat1, lng1, lat2, lng2) {
    const toRad = (d) => d * Math.PI / 180;
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function getLiveUserCoordinatesFast(timeoutMs = 1800) {
    return new Promise((resolve) => {
        if (typeof navigator === 'undefined' || !navigator.geolocation) {
            resolve(null);
            return;
        }
        let settled = false;
        const done = (val) => {
            if (settled) return;
            settled = true;
            resolve(val);
        };
        const timer = setTimeout(() => done(null), timeoutMs);
        try {
            navigator.geolocation.getCurrentPosition(
                (pos) => {
                    clearTimeout(timer);
                    const lat = Number(pos && pos.coords && pos.coords.latitude);
                    const lng = Number(pos && pos.coords && pos.coords.longitude);
                    if (Number.isFinite(lat) && Number.isFinite(lng)) {
                        done({ lat, lng });
                    } else {
                        done(null);
                    }
                },
                () => {
                    clearTimeout(timer);
                    done(null);
                },
                { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 60000 }
            );
        } catch (e) {
            clearTimeout(timer);
            done(null);
        }
    });
}

const BOSPHORUS_BRIDGES = {
    auto: null,
    k1: { eu: [41.06685, 29.007008], asia: [41.027975, 29.045702], labelTr: '1. Köprü (15 Temmuz)', labelEn: '1st Bridge (15 July)' },
    k2: { eu: [41.0897, 29.0058], asia: [41.0911, 29.0745], labelTr: '2. Köprü (FSM)', labelEn: '2nd Bridge (FSM)' },
    k3: { eu: [41.222814, 29.01275], asia: [41.2028, 29.1116], labelTr: '3. Köprü (YSS)', labelEn: '3rd Bridge (YSS)' }
};

function buildGoogleMapsLiveNavUrl(rawCoords, liveOrigin = null, bridgeKey = 'auto') {
    const bridge = BOSPHORUS_BRIDGES[bridgeKey] || null;
    const maxRouteSamples = bridge ? 6 : 7;
    const sampled = normalizeExportCoordinates(rawCoords, maxRouteSamples);
    if (sampled.length < 2) return '';

    const hasLiveOrigin = liveOrigin && Number.isFinite(Number(liveOrigin.lat)) && Number.isFinite(Number(liveOrigin.lng));
    const params = new URLSearchParams();
    params.set('api', '1');
    if (hasLiveOrigin) {
        params.set('origin', `${Number(liveOrigin.lat).toFixed(6)},${Number(liveOrigin.lng).toFixed(6)}`);
    }

    const dest = sampled[sampled.length - 1];
    let stopsBeforeDest = sampled.slice(0, -1);

    if (!bridge && hasLiveOrigin && stopsBeforeDest.length > 1) {
        const distFromStartKm = calcCoordsDistanceKm(Number(liveOrigin.lat), Number(liveOrigin.lng), stopsBeforeDest[0][0], stopsBeforeDest[0][1]);
        if (distFromStartKm < 0.15) {
            stopsBeforeDest = stopsBeforeDest.slice(1);
        }
    }

    if (bridge) {
        const routeStartLng = sampled[0][1];
        const originLng = hasLiveOrigin ? Number(liveOrigin.lng) : (routeStartLng >= 29.05 ? 28.98 : 29.15);
        const goingWest = (originLng > 29.05 && routeStartLng < 29.05);
        const bridgeStops = goingWest ? [bridge.asia, bridge.eu] : [bridge.eu, bridge.asia];
        stopsBeforeDest = [...bridgeStops, ...stopsBeforeDest];
    }

    params.set('destination', `${dest[0].toFixed(6)},${dest[1].toFixed(6)}`);
    if (stopsBeforeDest.length > 0) {
        params.set('waypoints', stopsBeforeDest.map(c => `${c[0].toFixed(6)},${c[1].toFixed(6)}`).join('|'));
    }
    params.set('travelmode', 'driving');
    params.set('dir_action', 'navigate');
    return `https://www.google.com/maps/dir/?${params.toString()}`;
}

async function launchLiveGoogleMapsWithCoords(coordsLoader, isEn, bridgeKey = 'auto') {
    let navWindow = null;
    try {
        navWindow = window.open('about:blank', '_blank');
        if (navWindow) {
            navWindow.opener = null;
            navWindow.document.title = isEn ? 'Opening Google Maps...' : 'Google Maps Başlatılıyor...';
            navWindow.document.body.innerHTML = `<div style="font-family:system-ui,sans-serif;background:#0D1114;color:#F4F4F5;height:100vh;margin:0;display:flex;align-items:center;justify-content:center;text-align:center;padding:24px;"><div><h3 style="color:#FF8A00;margin:0 0 8px;">RotaMoto</h3><p style="margin:0;color:#B4BAC0;">${isEn ? 'Connecting your live location to the route in Google Maps...' : 'Canlı konumunuz rotaya bağlanıyor, Google Maps açılıyor...'}</p></div></div>`;
        }
    } catch (e) {
        navWindow = null;
    }

    const [fullCoords, liveOrigin] = await Promise.all([
        coordsLoader(),
        getLiveUserCoordinatesFast(1800)
    ]);

    const gmapsUrl = buildGoogleMapsLiveNavUrl(fullCoords, liveOrigin, bridgeKey);
    if (!gmapsUrl) {
        if (navWindow && !navWindow.closed) navWindow.close();
        alert(isEn ? 'No valid coordinates for Google Maps.' : 'Google Maps için geçerli koordinat yok.');
        return;
    }

    if (navWindow && !navWindow.closed) {
        navWindow.location.replace(gmapsUrl);
    } else {
        window.open(gmapsUrl, '_blank', 'noopener');
    }

    if (typeof showToast === 'function') {
        const b = BOSPHORUS_BRIDGES[bridgeKey];
        const msg = b
            ? (isEn ? `📍 Google Maps started via ${b.labelEn} straight onto the route!` : `📍 Google Maps ${b.labelTr} üzerinden doğrudan rotaya bağlandı!`)
            : (isEn ? '📍 Google Maps connected your live location straight onto the route!' : '📍 Google Maps canlı konumunuzdan doğrudan güzergâha bağlandı!');
        showToast(msg, 'success');
    }
}

let activeGmapsNavContext = null;
let selectedGmapsBridgeKey = 'auto';

function ensureGmapsNavModalDOM() {
    let backdrop = document.getElementById('gmapsNavModalBackdrop');
    if (backdrop) return backdrop;

    const styleEl = document.createElement('style');
    styleEl.textContent = `
        #gmapsNavModalBackdrop {
            position: fixed;
            inset: 0;
            display: none;
            align-items: center;
            justify-content: center;
            padding: 16px;
            z-index: 100070;
            background: rgba(13, 17, 20, 0.72);
            backdrop-filter: blur(8px);
            -webkit-backdrop-filter: blur(8px);
        }
        #gmapsNavModalBackdrop.active {
            display: flex !important;
        }
        .rm-gnav-card {
            width: 100%;
            max-width: 480px;
            background: var(--bg-card, #171C20);
            border: 1px solid var(--border-glass, #30363B);
            border-radius: 16px;
            box-shadow: var(--shadow-card, 0 24px 64px rgba(0, 0, 0, 0.65));
            color: var(--text-main, #F4F4F5);
            overflow: hidden;
        }
        .rm-gnav-head {
            padding: 1.1rem 1.35rem;
            background: var(--bg-elevated, #20262B);
            border-bottom: 1px solid var(--border-glass, #30363B);
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
        }
        .rm-gnav-body {
            padding: 1.25rem 1.35rem 1.35rem;
            display: flex;
            flex-direction: column;
            gap: 1rem;
        }
        .rm-gnav-summary {
            padding: 0.85rem 1rem;
            border-radius: 12px;
            background: var(--bg-elevated, #20262B);
            border: 1px solid var(--border-glass, #30363B);
            border-left: 3px solid #FF8A00;
            font-size: 0.82rem;
            line-height: 1.45;
            color: var(--text-muted, #B4BAC0);
        }
        .rm-gnav-bridge-grid {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 0.55rem;
        }
        .rm-gnav-bridge-btn {
            background: var(--bg-elevated, #20262B);
            border: 1px solid var(--border-glass, #30363B);
            border-radius: 10px;
            padding: 0.65rem 0.8rem;
            color: var(--text-main, #F4F4F5);
            font-size: 0.82rem;
            font-weight: 600;
            cursor: pointer;
            text-align: left;
            display: flex;
            align-items: center;
            gap: 0.5rem;
            transition: border-color 0.18s ease, background 0.18s ease, color 0.18s ease;
        }
        .rm-gnav-bridge-btn:hover {
            border-color: #FF8A00;
        }
        .rm-gnav-bridge-btn.active {
            background: rgba(255, 138, 0, 0.16);
            border-color: #FF8A00;
            color: #FF8A00;
            font-weight: 700;
        }
        .rm-gnav-start-btn {
            width: 100%;
            background: #FF8A00;
            border: 1px solid #FF8A00;
            color: #111315;
            border-radius: 11px;
            padding: 0.82rem 1.2rem;
            font-size: 0.92rem;
            font-weight: 800;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 0.55rem;
            transition: background 0.18s ease;
        }
        .rm-gnav-start-btn:hover {
            background: #FFA033;
        }
        @media (max-width: 440px) {
            .rm-gnav-bridge-grid {
                grid-template-columns: 1fr;
            }
        }
    `;
    document.head.appendChild(styleEl);

    const html = `
    <div id="gmapsNavModalBackdrop" role="dialog" aria-modal="true" aria-labelledby="gmapsNavTitle">
        <div class="rm-gnav-card">
            <div class="rm-gnav-head">
                <div style="display:flex; align-items:center; gap:0.75rem; min-width:0;">
                    <div style="width:36px; height:36px; border-radius:10px; background:rgba(255,138,0,0.14); border:1px solid rgba(255,138,0,0.35); color:#FF8A00; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                        <i class="fa-solid fa-location-arrow"></i>
                    </div>
                    <div style="min-width:0;">
                        <div id="gmapsNavRouteName" style="font-size:0.74rem; font-weight:700; color:#FF8A00; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;"></div>
                        <h4 id="gmapsNavTitle" style="margin:2px 0 0; font-family:var(--font-heading, inherit); font-size:1rem; font-weight:800; color:var(--text-main, #F4F4F5);"></h4>
                    </div>
                </div>
                <button type="button" id="gmapsNavCloseBtn" aria-label="Kapat" style="width:32px; height:32px; border-radius:8px; background:var(--bg-card, #171C20); border:1px solid var(--border-glass, #30363B); color:var(--text-muted, #B4BAC0); cursor:pointer; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                    <i class="fa-solid fa-xmark"></i>
                </button>
            </div>
            <div class="rm-gnav-body">
                <div class="rm-gnav-summary" id="gmapsNavHint"></div>
                <div>
                    <div id="gmapsBridgeLabel" style="font-size:0.78rem; font-weight:700; color:var(--text-secondary, #D4D8DD); margin-bottom:0.5rem;"></div>
                    <div class="rm-gnav-bridge-grid" id="gmapsBridgeGrid">
                        <button type="button" class="rm-gnav-bridge-btn active" data-bridge="auto" onclick="setGmapsBridgeChoice('auto')"></button>
                        <button type="button" class="rm-gnav-bridge-btn" data-bridge="k1" onclick="setGmapsBridgeChoice('k1')"></button>
                        <button type="button" class="rm-gnav-bridge-btn" data-bridge="k2" onclick="setGmapsBridgeChoice('k2')"></button>
                        <button type="button" class="rm-gnav-bridge-btn" data-bridge="k3" onclick="setGmapsBridgeChoice('k3')"></button>
                    </div>
                </div>
                <button type="button" id="gmapsNavLaunchBtn" class="rm-gnav-start-btn" onclick="selectGoogleMapsNavMode()"></button>
            </div>
        </div>
    </div>`;

    document.body.insertAdjacentHTML('beforeend', html);
    backdrop = document.getElementById('gmapsNavModalBackdrop');
    backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeGmapsNavModal();
    });
    document.getElementById('gmapsNavCloseBtn').addEventListener('click', closeGmapsNavModal);
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && backdrop.classList.contains('active')) closeGmapsNavModal();
    });
    return backdrop;
}

function setGmapsBridgeChoice(bridgeKey) {
    selectedGmapsBridgeKey = BOSPHORUS_BRIDGES.hasOwnProperty(bridgeKey) ? bridgeKey : 'auto';
    document.querySelectorAll('#gmapsBridgeGrid .rm-gnav-bridge-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.getAttribute('data-bridge') === selectedGmapsBridgeKey);
    });
}

function openGmapsNavChoiceModal(ctx) {
    const isEn = (typeof currentLang !== "undefined" && currentLang !== "tr");
    const backdrop = ensureGmapsNavModalDOM();
    activeGmapsNavContext = ctx;
    setGmapsBridgeChoice('auto');

    const startText = ctx.startName || (isEn ? 'Route Start' : 'Rota Başlangıcı');
    const endText = ctx.endName || (isEn ? 'Route Finish' : 'Rota Bitişi');

    document.getElementById('gmapsNavRouteName').textContent = ctx.title || 'RotaMoto';
    document.getElementById('gmapsNavTitle').textContent = isEn ? 'Start Route on Google Maps' : "Google Maps'te Rotayı Başlat";
    document.getElementById('gmapsNavHint').innerHTML = isEn
        ? `Connects directly from your <strong>live location</strong> through <strong>${escapeXml(startText)}</strong> along every curve of the route to <strong>${escapeXml(endText)}</strong> (always keeps the full route visible).`
        : `Canlı konumunuzdan doğrudan <strong>${escapeXml(startText)}</strong> üzerinden rotanın tüm viraj hattına bağlanarak <strong>${escapeXml(endText)}</strong> hedefine götürür (rotanın tamamı haritada görünür kalır).`;

    document.getElementById('gmapsBridgeLabel').textContent = isEn
        ? 'Approach Bridge / Crossing Preference (Optional):'
        : 'Rotaya Bağlanırken Köprü / Geçiş Tercihi (İsteğe Bağlı):';

    const labels = {
        auto: isEn ? '<i class="fa-solid fa-wand-magic-sparkles"></i> Automatic (Fastest)' : '<i class="fa-solid fa-wand-magic-sparkles"></i> Otomatik (En Uygun)',
        k1: isEn ? '<i class="fa-solid fa-road"></i> via 1st Bridge (15 July)' : '<i class="fa-solid fa-road"></i> 1. Köprü (15 Temmuz)',
        k2: isEn ? '<i class="fa-solid fa-road"></i> via 2nd Bridge (FSM)' : '<i class="fa-solid fa-road"></i> 2. Köprü (FSM)',
        k3: isEn ? '<i class="fa-solid fa-road"></i> via 3rd Bridge (YSS)' : '<i class="fa-solid fa-road"></i> 3. Köprü (YSS)'
    };
    document.querySelectorAll('#gmapsBridgeGrid .rm-gnav-bridge-btn').forEach((btn) => {
        const key = btn.getAttribute('data-bridge');
        if (labels[key]) btn.innerHTML = labels[key];
    });

    document.getElementById('gmapsNavLaunchBtn').innerHTML = `<i class="fa-solid fa-diamond-turn-right"></i> ${isEn ? 'Connect Live Location & Start Route' : 'Canlı Konumu Rotaya Bağla ve Başlat'}`;

    backdrop.classList.add('active');
}

function closeGmapsNavModal() {
    const backdrop = document.getElementById('gmapsNavModalBackdrop');
    if (backdrop) backdrop.classList.remove('active');
    activeGmapsNavContext = null;
}

async function selectGoogleMapsNavMode(explicitBridge = null) {
    const ctx = activeGmapsNavContext;
    const bridgeKey = explicitBridge || selectedGmapsBridgeKey || 'auto';
    closeGmapsNavModal();
    if (!ctx || typeof ctx.coordsLoader !== 'function') return;
    const isEn = (typeof currentLang !== "undefined" && currentLang !== "tr");
    await launchLiveGoogleMapsWithCoords(ctx.coordsLoader, isEn, bridgeKey);
}

function extractCleanGoogleMapsAnchors(route) {
    if (route && Array.isArray(route.waypoints) && route.waypoints.length >= 2) {
        const wptCoords = route.waypoints
            .map(w => [Number(w && w.lat), Number(w && w.lng)])
            .filter(c => Number.isFinite(c[0]) && Number.isFinite(c[1]));
        if (wptCoords.length >= 2) {
            return normalizeExportCoordinates(wptCoords, 6);
        }
    }
    return normalizeExportCoordinates(route && route.coordinates, 6);
}

async function openInGoogleMaps(routeId, explicitMode = null) {
    const routes = getStoredRoutes();
    const route = routes.find(r => r.id === routeId);
    const isEn = (typeof currentLang !== "undefined" && currentLang !== "tr");
    const anchorCoords = extractCleanGoogleMapsAnchors(route);
    if (!route || anchorCoords.length < 2) {
        alert(isEn ? "No valid coordinates for Google Maps." : "Google Maps için geçerli koordinat yok.");
        return;
    }
    const loader = async () => anchorCoords;
    if (explicitMode) {
        await launchLiveGoogleMapsWithCoords(loader, isEn, explicitMode);
        return;
    }
    const title = isEn ? (route.titleEn || route.title) : route.title;
    openGmapsNavChoiceModal({
        title,
        startName: route.startPoint || '',
        endName: route.endPoint || '',
        coordsLoader: loader
    });
}

async function openBuilderInGoogleMaps(explicitMode = null) {
    const isEn = (typeof currentLang !== "undefined" && currentLang !== "tr");
    const placedStops = Array.isArray(builderWaypoints) && builderWaypoints.length >= 2
        ? builderWaypoints.map(w => [getWaypointLat(w), getWaypointLng(w)])
        : [];
    const anchorCoords = placedStops.length >= 2
        ? normalizeExportCoordinates(placedStops, 6)
        : normalizeExportCoordinates(builderRoadCoordinates, 6);
    if (anchorCoords.length < 2) {
        alert(isEn ? "Please mark at least 2 points on the map before starting navigation." : "Navigasyonu başlatmak için lütfen haritada en az 2 nokta işaretleyin.");
        return;
    }
    const loader = async () => anchorCoords;
    if (explicitMode) {
        await launchLiveGoogleMapsWithCoords(loader, isEn, explicitMode);
        return;
    }
    const titleInput = document.getElementById("newRouteTitle");
    const title = (titleInput && titleInput.value.trim()) || (isEn ? "Custom Route" : "Özel Çizilen Rota");
    openGmapsNavChoiceModal({
        title,
        startName: '',
        endName: '',
        coordsLoader: loader
    });
}

function downloadBuilderGPX() {
    const isEn = (typeof currentLang !== "undefined" && currentLang !== "tr");
    const coords = (builderRoadCoordinates && builderRoadCoordinates.length >= 2)
        ? builderRoadCoordinates
        : builderWaypoints.map(w => [getWaypointLat(w), getWaypointLng(w)]);
    if (coords.length < 2) {
        alert(isEn ? "Please mark at least 2 points on the map before downloading GPX." : "GPX indirmek için lütfen haritada en az 2 nokta işaretleyin.");
        return;
    }
    const titleInput = document.getElementById("newRouteTitle");
    const title = (titleInput && titleInput.value.trim()) || (isEn ? "RotaMoto Custom Route" : "RotaMoto Ozel Rota");
    const gpxContent = buildStrictGpxXml({
        title,
        desc: "RotaMoto Route Builder",
        coordinates: coords,
        waypoints: builderWaypoints.map((w, idx) => ({
            lat: getWaypointLat(w),
            lng: getWaypointLng(w),
            title: `${getWaypointIcon(w)} Durak ${idx + 1}`,
            desc: getWaypointLabel(w)
        }))
    });
    const fileName = sanitizeGpxFileName(title, 'rotamoto-rota', 'gpx');
    triggerFileDownload(gpxContent, 'application/gpx+xml;charset=utf-8', fileName);
    if (typeof showToast === 'function') {
        showToast(isEn ? `✅ ${fileName} downloaded!` : `✅ ${fileName} indirildi!`, 'success');
    }
}

window.downloadGPX = downloadGPX;
window.downloadKML = downloadKML;
window.openInGoogleMaps = openInGoogleMaps;
window.openBuilderInGoogleMaps = openBuilderInGoogleMaps;
window.selectGoogleMapsNavMode = selectGoogleMapsNavMode;
window.setGmapsBridgeChoice = setGmapsBridgeChoice;
window.closeGmapsNavModal = closeGmapsNavModal;
window.buildGoogleMapsLiveNavUrl = buildGoogleMapsLiveNavUrl;
window.downloadBuilderGPX = downloadBuilderGPX;

function escapeXml(unsafe) {
    if (unsafe === null || unsafe === undefined) return '';
    return String(unsafe).replace(/[<>&'"]/g, function (c) {
        switch (c) {
            case '<': return '&lt;';
            case '>': return '&gt;';
            case '&': return '&amp;';
            case '\'': return '&apos;';
            case '"': return '&quot;';
        }
    });
}

function triggerGPXImport() {
    const input = document.getElementById("gpxImportInput");
    if (input) input.click();
}

function extractGpxPointCoords(elements) {
    const coords = [];
    for (let i = 0; i < elements.length; i++) {
        const el = elements[i];
        const rawLat = (el.getAttribute("lat") || "").replace(",", ".").trim();
        const rawLon = (el.getAttribute("lon") || "").replace(",", ".").trim();
        const lat = parseFloat(rawLat);
        const lon = parseFloat(rawLon);
        if (
            Number.isFinite(lat) &&
            Number.isFinite(lon) &&
            lat >= -90 && lat <= 90 &&
            lon >= -180 && lon <= 180 &&
            !(lat === 0 && lon === 0)
        ) {
            const prev = coords[coords.length - 1];
            if (!prev || Math.abs(prev[0] - lat) > 1e-6 || Math.abs(prev[1] - lon) > 1e-6) {
                coords.push([lat, lon]);
            }
        }
    }
    return coords;
}

function getGpxElements(doc, tagName) {
    const direct = doc.getElementsByTagName(tagName);
    if (direct && direct.length > 0) return direct;
    return doc.getElementsByTagNameNS ? doc.getElementsByTagNameNS("*", tagName) : [];
}

function parseGpxXml(xmlText) {
    if (!xmlText || typeof xmlText !== "string") {
        throw new Error("EMPTY_GPX");
    }

    const cleanedXml = xmlText.replace(/^\uFEFF/, "").trim();
    const parser = new DOMParser();
    const doc = parser.parseFromString(cleanedXml, "application/xml");
    if (!doc || doc.querySelector("parsererror")) {
        throw new Error("INVALID_GPX_XML");
    }

    const nameEl = doc.querySelector("metadata > name") || doc.querySelector("trk > name") || doc.querySelector("rte > name");
    const name = nameEl && nameEl.textContent ? nameEl.textContent.trim() : "";

    const trkPoints = extractGpxPointCoords(getGpxElements(doc, "trkpt"));
    const rtePoints = extractGpxPointCoords(getGpxElements(doc, "rtept"));
    const wptPoints = extractGpxPointCoords(getGpxElements(doc, "wpt"));

    let sourceType = "trkpt";
    let coords = trkPoints;
    if (coords.length < 2) {
        if (rtePoints.length >= 2) {
            sourceType = "rtept";
            coords = rtePoints;
        } else if (wptPoints.length >= 2) {
            sourceType = "wpt";
            coords = wptPoints;
        } else {
            coords = [];
        }
    }

    if (coords.length < 2) {
        throw new Error("NO_COORDS_IN_GPX");
    }

    return {
        name,
        coords,
        sourceType,
        waypoints: wptPoints.length >= 2 ? wptPoints : (rtePoints.length >= 2 ? rtePoints : [])
    };
}

function downsampleGpxWaypoints(coords, maxCount = 12) {
    if (!Array.isArray(coords) || coords.length <= maxCount) {
        return coords || [];
    }
    const result = [coords[0]];
    const step = (coords.length - 1) / (maxCount - 1);
    for (let i = 1; i < maxCount - 1; i++) {
        result.push(coords[Math.round(i * step)]);
    }
    result.push(coords[coords.length - 1]);
    return result;
}

async function importGPXFile(input) {
    const file = input && input.files && input.files[0];
    if (!file) return;

    const isEn = (typeof currentLang !== "undefined" && currentLang !== "tr");
    const maxBytes = 5 * 1024 * 1024;

    try {
        if (!file.name.toLowerCase().endsWith(".gpx")) {
            alert(isEn ? "Please select a valid .gpx file." : "Lütfen geçerli bir .gpx dosyası seçin.");
            return;
        }
        if (file.size === 0) {
            alert(isEn ? "Selected GPX file is empty." : "Seçilen GPX dosyası boş.");
            return;
        }
        if (file.size > maxBytes) {
            alert(isEn ? "GPX file is too large (max 5 MB)." : "GPX dosyası çok büyük (en fazla 5 MB).");
            return;
        }

        const xmlText = await file.text();
        const parsed = parseGpxXml(xmlText);

        if (!builderMap && typeof initRouteBuilderMap === "function") {
            initRouteBuilderMap();
        }

        resetBuilder();

        const isDenseTrack = parsed.sourceType === "trkpt" && parsed.coords.length >= 25;
        const stopSource = parsed.waypoints.length >= 2
            ? downsampleGpxWaypoints(parsed.waypoints, 12)
            : downsampleGpxWaypoints(parsed.coords, isDenseTrack ? 12 : 25);

        const defaultCfg = POINT_TYPES.normal;
        builderWaypoints = stopSource.map(pt => ({
            lat: pt[0],
            lng: pt[1],
            type: "normal",
            icon: defaultCfg.icon,
            label: defaultCfg.label,
            color: defaultCfg.color
        }));

        const titleInput = document.getElementById("newRouteTitle");
        if (titleInput && !titleInput.value.trim()) {
            titleInput.value = parsed.name || file.name.replace(/\.gpx$/i, "");
        }

        if (isDenseTrack) {
            builderRoadCoordinates = parsed.coords;
            realRoadDistanceKm = calculateHaversineDistance(builderRoadCoordinates);
            lastRoadGeometrySource = 'gpx';
            if (builderMap) {
                builderMap.invalidateSize();
                renderAllBuilderMarkers();
                drawBuilderPolyline();
            }
            setBuilderStatus('ready', isEn ? `✅ GPX track imported (${builderRoadCoordinates.length} points).` : `✅ GPX izi haritaya aktarıldı (${builderRoadCoordinates.length} nokta).`);
            updateBuilderMetrics();
        } else {
            if (builderMap) {
                builderMap.invalidateSize();
                renderAllBuilderMarkers();
            }
            await fetchOSRMRealRoadRoute();
        }

        const boundsSource = builderRoadCoordinates.length >= 2 ? builderRoadCoordinates : stopSource;
        if (builderMap && boundsSource.length >= 2 && typeof maplibregl !== "undefined") {
            const bounds = new maplibregl.LngLatBounds();
            boundsSource.forEach(pt => bounds.extend([Number(pt[1]), Number(pt[0])]));
            if (!bounds.isEmpty()) {
                builderMap.fitBounds(bounds, { padding: 36, maxZoom: 14 });
            }
        }

        if (typeof showToast === "function") {
            showToast(
                isEn
                    ? `GPX imported (${builderRoadCoordinates.length} points, ${realRoadDistanceKm} km).`
                    : `GPX haritaya aktarıldı (${builderRoadCoordinates.length} nokta, ${realRoadDistanceKm} km).`,
                "success"
            );
        }
    } catch (err) {
        console.warn("GPX import error:", err);
        alert(
            isEn
                ? "Could not read this GPX file. Make sure it contains valid GPX track or route points."
                : "GPX dosyası okunamadı. Geçerli rota/iz koordinatları içerdiğinden emin olun."
        );
    } finally {
        if (input) input.value = "";
    }
}
