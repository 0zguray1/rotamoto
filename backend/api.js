// Developed by 0zguray
const { URL } = require('url');
const { query, withTransaction, checkDbHealth } = require('./db');
const {
    hashPasswordScrypt,
    verifyPasswordHash,
    createSessionToken,
    hashSessionToken,
    parseCookies,
    serializeSessionCookie
} = require('./crypto');
const { buildGpxXmlForRoute } = require('./seed');

const MAX_BODY_BYTES = 10 * 1024 * 1024; // 10 MB (base64 fotoğraf + GPX yüklemeleri için güvenli sınır)
const SESSION_COOKIE_NAME = 'rotamoto_sid';
const DEFAULT_TTL_HOURS = 168; // 7 gün
const GEAR_KEYS = ['helmet', 'jacket', 'gloves', 'boots', 'intercom'];

const BADGE_MILESTONES = [
    { minPoints: 0, label: '🏁 Yeni Sürücü' },
    { minPoints: 250, label: '🛵 Viraj Avcısı' },
    { minPoints: 400, label: '☕ Mola Üstadı' },
    { minPoints: 650, label: '🏎️ Apex Ustası' },
    { minPoints: 1000, label: '🏆 Pist Efsanesi' },
    { minPoints: 1200, label: '⭐ 10+ Rota Fatihi' }
];

function computeBadges(points, existingBadges = []) {
    const set = new Set(Array.isArray(existingBadges) ? existingBadges : []);
    set.add('🏁 Yeni Sürücü');
    const pts = Number(points) || 0;
    for (const m of BADGE_MILESTONES) {
        if (pts >= m.minPoints) set.add(m.label);
    }
    return Array.from(set);
}

function sendJson(res, statusCode, payload, extraHeaders = {}) {
    const headers = {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        ...extraHeaders
    };
    res.writeHead(statusCode, headers);
    res.end(JSON.stringify(payload));
}

function sendError(res, statusCode, code, message, extra = {}) {
    sendJson(res, statusCode, { ok: false, error: code, message, ...extra });
}

function readJsonBody(req) {
    return new Promise((resolve, reject) => {
        let size = 0;
        const chunks = [];
        req.on('data', (chunk) => {
            size += chunk.length;
            if (size > MAX_BODY_BYTES) {
                const err = new Error('PAYLOAD_TOO_LARGE');
                err.statusCode = 413;
                reject(err);
                req.destroy();
                return;
            }
            chunks.push(chunk);
        });
        req.on('end', () => {
            const raw = Buffer.concat(chunks).toString('utf8').trim();
            if (!raw) return resolve({});
            try {
                const parsed = JSON.parse(raw);
                if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
                    const err = new Error('INVALID_JSON_OBJECT');
                    err.statusCode = 400;
                    return reject(err);
                }
                resolve(parsed);
            } catch (e) {
                const err = new Error('MALFORMED_JSON');
                err.statusCode = 400;
                reject(err);
            }
        });
        req.on('error', (err) => reject(err));
    });
}

function isSafeImageRef(val, maxBytes = 3 * 1024 * 1024) {
    if (val === undefined || val === null || val === '') return true;
    const str = String(val).trim();
    if (str.length === 0) return true;
    if (/^assets\/[a-zA-Z0-9._\-\/]+$/.test(str)) return true;
    if (/^https?:\/\/[^\s"'<>]+$/i.test(str) && str.length <= 2048) return true;
    const dataMatch = /^data:image\/(png|jpeg|jpg|webp|gif);base64,([A-Za-z0-9+/=]+)$/i.exec(str);
    if (dataMatch) {
        const approxBytes = Math.floor((dataMatch[2].length * 3) / 4);
        return approxBytes <= maxBytes;
    }
    return false;
}

function validateImageOrThrow(val, label) {
    if (!isSafeImageRef(val)) {
        const err = new Error(`${label} için geçersiz veya çok büyük görsel biçimi (yalnızca PNG/JPEG/WebP/GIF, en fazla 3 MB).`);
        err.statusCode = 400;
        err.code = 'INVALID_IMAGE';
        throw err;
    }
    return val ? String(val).trim() : '';
}

function generateId(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function formatDateTr(d = new Date()) {
    try {
        return d.toLocaleDateString('tr-TR', { day: '2-digit', month: 'long', year: 'numeric' });
    } catch (e) {
        return d.toISOString().slice(0, 10);
    }
}

function sanitizeUserRow(row, bikes = null) {
    if (!row) return null;
    const out = {
        id: row.id,
        username: row.username,
        firstName: row.first_name || '',
        lastName: row.last_name || '',
        email: row.email,
        role: row.role || 'user',
        status: row.status || 'active',
        avatar: row.avatar_url || '',
        bikeModel: row.bike_model || '',
        bikeCategory: row.bike_category || 'touring-chopper',
        points: Number(row.points) || 0,
        badges: Array.isArray(row.badges) ? row.badges : [],
        joinedDate: row.joined_label || '',
        isDemo: Boolean(row.is_seed),
        createdAt: row.created_at
    };
    if (Array.isArray(bikes)) {
        out.bikes = bikes;
        const active = bikes.find((b) => b.isActive) || bikes[0] || null;
        out.activeBikeId = active ? active.id : null;
        out.garage = active || null;
        if (active) {
            out.bikeModel = active.model || out.bikeModel;
            out.bikeCategory = active.category || out.bikeCategory;
        }
    }
    return out;
}

async function fetchUserBikes(db, userId) {
    const bikesRes = await db.query(
        `SELECT id, user_id, model, category, year, engine, plate, bike_photo, current_km, is_active, created_at, updated_at
         FROM motorcycles WHERE user_id = $1 ORDER BY is_active DESC, created_at ASC`,
        [userId]
    );
    if (bikesRes.rows.length === 0) return [];

    const bikeIds = bikesRes.rows.map((r) => r.id);
    const maintRes = await db.query(
        `SELECT motorcycle_id, record_type, performed_date, performed_km, oil_brand, work_description
         FROM maintenance_records WHERE user_id = $1 AND motorcycle_id = ANY($2::text[])`,
        [userId, bikeIds]
    );
    const gearRes = await db.query(
        `SELECT motorcycle_id, gear_key, brand, model, purchase_date, photo
         FROM gear_items WHERE user_id = $1 AND motorcycle_id = ANY($2::text[])`,
        [userId, bikeIds]
    );

    const maintMap = new Map();
    for (const m of maintRes.rows) {
        if (!maintMap.has(m.motorcycle_id)) maintMap.set(m.motorcycle_id, {});
        maintMap.get(m.motorcycle_id)[m.record_type] = m;
    }

    const gearMap = new Map();
    for (const g of gearRes.rows) {
        if (!gearMap.has(g.motorcycle_id)) gearMap.set(g.motorcycle_id, {});
        gearMap.get(g.motorcycle_id)[g.gear_key] = {
            brand: g.brand || '',
            model: g.model || '',
            purchaseDate: g.purchase_date || '',
            photo: g.photo || ''
        };
    }

    return bikesRes.rows.map((b) => {
        const m = maintMap.get(b.id) || {};
        const oil = m.oil || {};
        const major = m.major || {};
        const gearDetails = gearMap.get(b.id) || {};
        const obj = {
            id: String(b.id),
            model: b.model || 'Motosiklet',
            category: b.category || 'touring-chopper',
            year: b.year || '',
            engine: b.engine || '',
            plate: b.plate || '',
            bikePhoto: b.bike_photo || '',
            currentKm: Number(b.current_km) || 0,
            isActive: Boolean(b.is_active),
            oilDate: oil.performed_date || '',
            oilKm: Number(oil.performed_km) || 0,
            oilBrand: oil.oil_brand || '',
            majorDate: major.performed_date || '',
            majorKm: Number(major.performed_km) || 0,
            majorWork: major.work_description || '',
            gearDetails
        };
        for (const k of GEAR_KEYS) {
            const g = gearDetails[k];
            obj[k] = g ? [g.brand, g.model].filter(Boolean).join(' ') : '';
        }
        return obj;
    });
}

function mapRouteRow(r) {
    if (!r) return null;
    return {
        id: r.id,
        authorId: r.author_id || null,
        author: r.author_name || 'RotaMoto',
        title: r.title,
        titleEn: r.title_en || r.title,
        tagline: r.tagline || '',
        taglineEn: r.tagline_en || r.tagline || '',
        region: r.region || '',
        country: r.country || 'Türkiye',
        countryEn: r.country_en || 'Turkey',
        bikeCategory: r.bike_category || 'touring-chopper',
        bikeCategoryName: r.bike_category_name || '',
        category: r.category || 'mountain',
        difficulty: r.difficulty || 'Orta',
        difficultyEn: r.difficulty_en || 'Medium',
        socialTag: r.social_tag || '',
        curvatureRating: Number(r.curvature_rating) || 4,
        turnCount: Number(r.turn_count) || 0,
        terrainType: r.terrain_type || '',
        terrainTypeEn: r.terrain_type_en || r.terrain_type || '',
        asphaltQuality: r.asphalt_quality || '',
        distanceKm: Number(r.distance_km) || 0,
        estimatedDuration: r.estimated_duration || '',
        elevationMin: Number(r.elevation_min) || 0,
        elevationMax: Number(r.elevation_max) || 0,
        elevationGain: Number(r.elevation_gain) || 0,
        startPoint: r.start_point || '',
        endPoint: r.end_point || '',
        recommendedBikes: Array.isArray(r.recommended_bikes) ? r.recommended_bikes : [],
        image: r.image || 'assets/hero_bg_routes.jpg',
        gallery: Array.isArray(r.gallery) ? r.gallery : [],
        cautionNote: r.caution_note || '',
        cautionNoteEn: r.caution_note_en || r.caution_note || '',
        weather: r.weather || null,
        coordinates: Array.isArray(r.coordinates) ? r.coordinates : [],
        waypoints: Array.isArray(r.waypoints) ? r.waypoints : [],
        pitstops: Array.isArray(r.pitstops) ? r.pitstops : [],
        elevationProfile: Array.isArray(r.elevation_profile) ? r.elevation_profile : [],
        roadSource: r.road_source || 'custom',
        status: r.status || 'pending',
        rejectionReason: r.rejection_reason || '',
        viewsCount: Number(r.views_count) || 0,
        savesCount: Number(r.saves_count) || 0,
        usesCount: Number(r.uses_count) || 0,
        isCustom: r.road_source !== 'curated',
        createdAt: r.created_at
    };
}

async function resolveSession(req) {
    const cookies = parseCookies(req);
    let token = cookies[SESSION_COOKIE_NAME] || '';
    if (!token && req.headers.authorization) {
        const m = /^Bearer\s+(.+)$/i.exec(String(req.headers.authorization));
        if (m) token = m[1].trim();
    }
    if (!token) return null;

    const tokenHash = hashSessionToken(token);
    const res = await query(
        `SELECT s.token_hash, s.expires_at, u.*
         FROM sessions s
         JOIN users u ON u.id = s.user_id
         WHERE s.token_hash = $1 AND s.expires_at > NOW()`,
        [tokenHash]
    );
    if (res.rows.length === 0) return null;
    const row = res.rows[0];
    if (row.status && row.status !== 'active') return null;
    return {
        tokenHash,
        user: row
    };
}

async function createSessionForUser(db, userId, req) {
    const ttlHours = Math.max(1, Number(process.env.SESSION_TTL_HOURS || DEFAULT_TTL_HOURS));
    const maxAgeSec = ttlHours * 3600;
    const token = createSessionToken();
    const tokenHash = hashSessionToken(token);
    const expiresAt = new Date(Date.now() + maxAgeSec * 1000).toISOString();
    const userAgent = String((req && req.headers && req.headers['user-agent']) || '').slice(0, 250);

    await db.query(
        `INSERT INTO sessions (token_hash, user_id, expires_at, user_agent)
         VALUES ($1, $2, $3, $4)`,
        [tokenHash, userId, expiresAt, userAgent]
    );

    const isSecure = String(process.env.COOKIE_SECURE || 'false').toLowerCase() === 'true';
    const setCookie = serializeSessionCookie(token, maxAgeSec, isSecure);
    return { token, setCookie };
}

function clearSessionCookieHeader() {
    return `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

async function saveBikeInsideTx(client, userId, bikeId, body, forceActive = false) {
    const model = String(body.model || '').trim() || 'Motosiklet';
    const category = String(body.category || 'touring-chopper').trim();
    const year = body.year !== undefined && body.year !== '' && Number.isFinite(Number(body.year)) ? Number(body.year) : null;
    const engine = String(body.engine || '').trim();
    const plate = String(body.plate || '').trim();
    const currentKm = Math.max(0, Number(body.currentKm) || 0);
    const bikePhoto = body.bikePhoto !== undefined ? validateImageOrThrow(body.bikePhoto, 'Motosiklet fotoğrafı') : null;

    if (forceActive) {
        await client.query(`UPDATE motorcycles SET is_active = FALSE WHERE user_id = $1`, [userId]);
    }

    const existing = await client.query(`SELECT id, bike_photo FROM motorcycles WHERE id = $1 AND user_id = $2`, [bikeId, userId]);
    if (existing.rows.length > 0) {
        const nextPhoto = bikePhoto !== null ? bikePhoto : (existing.rows[0].bike_photo || '');
        await client.query(
            `UPDATE motorcycles
             SET model = $1, category = $2, year = $3, engine = $4, plate = $5, bike_photo = $6, current_km = $7,
                 is_active = CASE WHEN $8 THEN TRUE ELSE is_active END, updated_at = NOW()
             WHERE id = $9 AND user_id = $10`,
            [model, category, year, engine, plate, nextPhoto, currentKm, forceActive, bikeId, userId]
        );
    } else {
        await client.query(
            `INSERT INTO motorcycles (id, user_id, model, category, year, engine, plate, bike_photo, current_km, is_active)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
            [bikeId, userId, model, category, year, engine, plate, bikePhoto || '', currentKm, forceActive]
        );
    }

    // Yağ bakımı
    const oilDate = String(body.oilDate || '').trim();
    const oilKm = Math.max(0, Number(body.oilKm) || 0);
    const oilBrand = String(body.oilBrand || '').trim();
    await client.query(
        `INSERT INTO maintenance_records (id, motorcycle_id, user_id, record_type, performed_date, performed_km, oil_brand, work_description)
         VALUES ($1, $2, $3, 'oil', $4, $5, $6, '')
         ON CONFLICT (motorcycle_id, record_type) DO UPDATE
         SET performed_date = EXCLUDED.performed_date, performed_km = EXCLUDED.performed_km, oil_brand = EXCLUDED.oil_brand, updated_at = NOW()`,
        [generateId('mnt'), bikeId, userId, oilDate, oilKm, oilBrand]
    );

    // Ağır bakım
    const majorDate = String(body.majorDate || '').trim();
    const majorKm = Math.max(0, Number(body.majorKm) || 0);
    const majorWork = String(body.majorWork || '').trim();
    await client.query(
        `INSERT INTO maintenance_records (id, motorcycle_id, user_id, record_type, performed_date, performed_km, oil_brand, work_description)
         VALUES ($1, $2, $3, 'major', $4, $5, '', $6)
         ON CONFLICT (motorcycle_id, record_type) DO UPDATE
         SET performed_date = EXCLUDED.performed_date, performed_km = EXCLUDED.performed_km, work_description = EXCLUDED.work_description, updated_at = NOW()`,
        [generateId('mnt'), bikeId, userId, majorDate, majorKm, majorWork]
    );

    // Ekipmanlar
    const gearDetails = (body.gearDetails && typeof body.gearDetails === 'object') ? body.gearDetails : {};
    for (const key of GEAR_KEYS) {
        const g = gearDetails[key];
        if (!g && body[key] === undefined) continue;
        const brand = g && typeof g === 'object' ? String(g.brand || '').trim() : String(body[key] || '').trim();
        const gModel = g && typeof g === 'object' ? String(g.model || '').trim() : '';
        const purchaseDate = g && typeof g === 'object' ? String(g.purchaseDate || '').trim() : '';
        const photo = g && typeof g === 'object' ? validateImageOrThrow(g.photo || '', `${key} fotoğrafı`) : '';
        await client.query(
            `INSERT INTO gear_items (id, motorcycle_id, user_id, gear_key, brand, model, purchase_date, photo)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
             ON CONFLICT (motorcycle_id, gear_key) DO UPDATE
             SET brand = EXCLUDED.brand, model = EXCLUDED.model, purchase_date = EXCLUDED.purchase_date, photo = EXCLUDED.photo, updated_at = NOW()`,
            [generateId('gear'), bikeId, userId, key, brand, gModel, purchaseDate, photo]
        );
    }

    if (forceActive) {
        await client.query(
            `UPDATE users SET bike_model = $1, bike_category = $2, updated_at = NOW() WHERE id = $3`,
            [model, category, userId]
        );
    }
}

async function mapCrewRows(crewRows) {
    if (crewRows.length === 0) return [];
    const ids = crewRows.map((c) => c.id);
    const memRes = await query(
        `SELECT crew_id, user_id, member_name, member_email, role, bike, points, joined_date
         FROM crew_members WHERE crew_id = ANY($1::text[]) ORDER BY created_at ASC`,
        [ids]
    );
    const memMap = new Map();
    for (const m of memRes.rows) {
        if (!memMap.has(m.crew_id)) memMap.set(m.crew_id, []);
        memMap.get(m.crew_id).push({
            userId: m.user_id || '',
            name: m.member_name,
            email: m.member_email || '',
            role: m.role || 'member',
            bike: m.bike || '',
            points: Number(m.points) || 0,
            joinedDate: m.joined_date || ''
        });
    }
    return crewRows.map((c) => ({
        id: c.id,
        name: c.name,
        tag: c.tag || '',
        category: c.category || 'mixed',
        city: c.city || '',
        motto: c.motto || '',
        description: c.description || '',
        captain: {
            userId: c.captain_user_id || '',
            name: c.captain_name,
            email: c.captain_email || '',
            bike: c.captain_bike || ''
        },
        color: c.color || '#FF8A00',
        icon: c.icon || 'fa-solid fa-motorcycle',
        joinType: c.join_type || 'open',
        maxMembers: Number(c.max_members) || 30,
        members: memMap.get(c.id) || [],
        routes: Array.isArray(c.routes_json) ? c.routes_json : [],
        events: Array.isArray(c.events) ? c.events : [],
        createdAt: c.created_at,
        status: c.status || 'active'
    }));
}

function mapTicketRow(t) {
    return {
        id: t.id,
        userId: t.user_id || '',
        userName: t.user_name,
        userEmail: t.user_email || '',
        category: t.category || 'Genel',
        subject: t.subject,
        message: t.message,
        priority: t.priority || 'normal',
        status: t.status || 'Açık',
        adminReply: t.admin_reply || null,
        repliedAt: t.replied_at || null,
        createdAt: t.created_at
    };
}

function mapReviewRow(r) {
    return {
        id: r.id,
        routeId: r.route_id,
        userId: r.user_id || '',
        targetType: r.target_type || 'route',
        pitstopIndex: r.pitstop_index !== null && r.pitstop_index !== undefined ? Number(r.pitstop_index) : null,
        user: r.user_name,
        bike: r.bike || '',
        rating: Number(r.rating) || 5,
        comment: r.comment,
        commentEn: r.comment_en || r.comment,
        date: r.date_label || '',
        createdAt: r.created_at
    };
}

function mapSponsorRow(s, includeAdminFields = false) {
    const pub = {
        id: s.id,
        name: s.name || '',
        category: s.category || '',
        slot: s.slot || '',
        url: s.url || '',
        logoUrl: s.logo_url || '',
        bannerUrl: s.banner_url || '',
        targetRouteId: s.target_route_id || '',
        targetPitstopName: s.target_pitstop_name || '',
        targetCategory: s.target_category || '',
        lat: s.lat !== null && s.lat !== undefined && s.lat !== '' ? Number(s.lat) : null,
        lng: s.lng !== null && s.lng !== undefined && s.lng !== '' ? Number(s.lng) : null,
        description: s.public_description || '',
        status: s.status || 'active'
    };
    if (includeAdminFields) {
        pub.startDate = s.start_date || '';
        pub.endDate = s.end_date || '';
        pub.isSeed = Boolean(s.is_seed);
        pub.notes = s.notes || '';
        pub.createdAt = s.created_at;
        pub.contact = s.contact || '';
        pub.email = s.email || '';
        pub.budget = Number(s.budget) || 0;
    }
    return pub;
}

function isSponsorDateActive(s, todayStr) {
    if (!s || s.status !== 'active') return false;
    const start = String(s.start_date || s.startDate || '').trim();
    const end = String(s.end_date || s.endDate || '').trim();
    if (start && start > todayStr) return false;
    if (end && end < todayStr) return false;
    return true;
}

async function handleApiRequest(req, res) {
    const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const pathname = parsedUrl.pathname.replace(/\/+$/, '') || '/';
    const method = (req.method || 'GET').toUpperCase();

    if (pathname === '/api/health' && method === 'GET') {
        const db = await checkDbHealth();
        return sendJson(res, 200, {
            ok: true,
            api: 'up',
            environment: process.env.NODE_ENV === 'production' ? 'production' : 'development',
            mode: db.connected ? 'postgresql' : 'database_error',
            db
        });
    }

    const dbCheck = await checkDbHealth();
    if (!dbCheck.connected) {
        return sendError(
            res,
            503,
            'DATABASE_UNAVAILABLE',
            `PostgreSQL bağlantısı hazır değil: ${dbCheck.reason}. Lütfen .env yapılandırmasını tamamlayın.`
        );
    }

    const sessionCtx = await resolveSession(req);
    const currentUser = sessionCtx ? sessionCtx.user : null;

    const requireAuth = () => {
        if (!currentUser) {
            sendError(res, 401, 'UNAUTHORIZED', 'Bu işlem için giriş yapmalısınız.');
            return false;
        }
        return true;
    };

    const requireAdmin = () => {
        if (!requireAuth()) return false;
        if (currentUser.role !== 'admin') {
            sendError(res, 403, 'FORBIDDEN', 'Bu işlem için yönetici (admin) yetkisi gereklidir.');
            return false;
        }
        return true;
    };

    try {
        // ─── AUTH ENDPOINTS ───────────────────────────────────────────
        if (pathname === '/api/auth/register' && method === 'POST') {
            const body = await readJsonBody(req);
            const email = String(body.email || '').trim().toLowerCase();
            const firstName = String(body.firstName || '').trim();
            const lastName = String(body.lastName || '').trim();
            const username = (firstName && lastName) ? `${firstName} ${lastName}` : String(body.username || '').trim();
            const password = String(body.password || '');
            const passwordConfirm = String(body.passwordConfirm !== undefined ? body.passwordConfirm : password);

            if (!email || !username || !password) {
                return sendError(res, 400, 'MISSING_FIELDS', 'Lütfen ad, soyad, e-posta ve şifre alanlarını doldurun.');
            }
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                return sendError(res, 400, 'INVALID_EMAIL', 'Geçerli bir e-posta adresi giriniz.');
            }
            if (password.length < 6) {
                return sendError(res, 400, 'WEAK_PASSWORD', 'Şifre en az 6 karakter olmalıdır.');
            }
            if (password !== passwordConfirm) {
                return sendError(res, 400, 'PASSWORD_MISMATCH', 'Şifreler eşleşmiyor.');
            }

            const exists = await query(`SELECT id FROM users WHERE LOWER(email) = LOWER($1)`, [email]);
            if (exists.rows.length > 0) {
                return sendError(res, 409, 'EMAIL_EXISTS', 'Bu e-posta adresiyle zaten kayıtlı bir hesap var.');
            }

            const userId = generateId('u_rider');
            const passwordHash = hashPasswordScrypt(password);
            const bikeModel = String(body.bikeModel || 'Motosiklet Sürücüsü').trim();
            const bikeCategory = String(body.bikeCategory || 'touring-chopper').trim();
            const joinedLabel = formatDateTr();

            const result = await withTransaction(async (client) => {
                const ins = await client.query(
                    `INSERT INTO users (id, username, first_name, last_name, email, password_hash, role, status, avatar_url, bike_model, bike_category, points, badges, joined_label, is_seed)
                     VALUES ($1, $2, $3, $4, $5, $6, 'user', 'active', '', $7, $8, 0, '["🏁 Yeni Sürücü"]'::jsonb, $9, FALSE)
                     RETURNING *`,
                    [userId, username, firstName, lastName, email, passwordHash, bikeModel, bikeCategory, joinedLabel]
                );
                const sess = await createSessionForUser(client, userId, req);
                return { userRow: ins.rows[0], setCookie: sess.setCookie };
            });

            return sendJson(res, 201, {
                ok: true,
                user: sanitizeUserRow(result.userRow, [])
            }, { 'Set-Cookie': result.setCookie });
        }

        if (pathname === '/api/auth/login' && method === 'POST') {
            const body = await readJsonBody(req);
            const identifier = String(body.email || body.identifier || '').trim().toLowerCase();
            const password = String(body.password || '');

            if (!identifier || !password) {
                return sendError(res, 400, 'MISSING_FIELDS', 'E-posta ve şifre gereklidir.');
            }

            const userRes = await query(
                `SELECT * FROM users WHERE LOWER(email) = $1 OR LOWER(username) = $1 LIMIT 1`,
                [identifier]
            );
            if (userRes.rows.length === 0) {
                return sendError(res, 401, 'INVALID_CREDENTIALS', 'Geçersiz e-posta adresi veya şifre!');
            }
            const userRow = userRes.rows[0];

            if (userRow.status !== 'active') {
                return sendError(res, 403, 'ACCOUNT_DISABLED', 'Bu hesap askıya alınmış veya pasif durumda.');
            }
            if (!userRow.password_hash) {
                return sendError(res, 409, 'LEGACY_RECOVERY_REQUIRED', 'Bu hesapta şifre tanımlı değil, kurtarma adımı gerekir.', {
                    userId: userRow.id,
                    email: userRow.email
                });
            }

            const check = verifyPasswordHash(password, userRow.password_hash);
            if (!check.valid) {
                return sendError(res, 401, 'INVALID_CREDENTIALS', 'Geçersiz e-posta adresi veya şifre!');
            }

            const sess = await withTransaction(async (client) => {
                if (check.needsUpgrade) {
                    const upgraded = hashPasswordScrypt(password);
                    await client.query(`UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2`, [upgraded, userRow.id]);
                }
                return createSessionForUser(client, userRow.id, req);
            });

            const bikes = await fetchUserBikes({ query }, userRow.id);
            return sendJson(res, 200, {
                ok: true,
                user: sanitizeUserRow(userRow, bikes)
            }, { 'Set-Cookie': sess.setCookie });
        }

        if (pathname === '/api/auth/logout' && method === 'POST') {
            if (sessionCtx) {
                await query(`DELETE FROM sessions WHERE token_hash = $1`, [sessionCtx.tokenHash]);
            }
            return sendJson(res, 200, { ok: true }, { 'Set-Cookie': clearSessionCookieHeader() });
        }

        if (pathname === '/api/auth/me' && method === 'GET') {
            if (!currentUser) {
                return sendJson(res, 200, { ok: true, user: null });
            }
            const bikes = await fetchUserBikes({ query }, currentUser.id);
            return sendJson(res, 200, { ok: true, user: sanitizeUserRow(currentUser, bikes) });
        }

        if (pathname === '/api/auth/recover-legacy' && method === 'POST') {
            const body = await readJsonBody(req);
            const email = String(body.email || '').trim().toLowerCase();
            const newPassword = String(body.newPassword || '');
            if (!email || newPassword.length < 6) {
                return sendError(res, 400, 'INVALID_INPUT', 'E-posta ve en az 6 karakterli şifre gerekir.');
            }
            const resUser = await query(`SELECT * FROM users WHERE LOWER(email) = $1 LIMIT 1`, [email]);
            if (resUser.rows.length === 0) {
                return sendError(res, 404, 'USER_NOT_FOUND', 'Kullanıcı bulunamadı.');
            }
            const row = resUser.rows[0];
            if (row.password_hash) {
                return sendError(res, 409, 'ALREADY_HAS_PASSWORD', 'Bu hesabın zaten bir şifresi var.');
            }
            const newHash = hashPasswordScrypt(newPassword);
            const sess = await withTransaction(async (client) => {
                await client.query(`UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2`, [newHash, row.id]);
                return createSessionForUser(client, row.id, req);
            });
            const bikes = await fetchUserBikes({ query }, row.id);
            return sendJson(res, 200, { ok: true, user: sanitizeUserRow(row, bikes) }, { 'Set-Cookie': sess.setCookie });
        }

        if (pathname === '/api/profile/settings' && method === 'PUT') {
            if (!requireAuth()) return;
            const body = await readJsonBody(req);
            const username = String(body.username || currentUser.username).trim();
            const email = String(body.email || currentUser.email).trim().toLowerCase();
            if (!username || !email) {
                return sendError(res, 400, 'MISSING_FIELDS', 'Ad soyad ve e-posta boş bırakılamaz.');
            }
            if (email !== currentUser.email.toLowerCase()) {
                const dup = await query(`SELECT id FROM users WHERE LOWER(email) = $1 AND id <> $2`, [email, currentUser.id]);
                if (dup.rows.length > 0) {
                    return sendError(res, 409, 'EMAIL_EXISTS', 'Bu e-posta başka bir hesapta kullanılıyor.');
                }
            }
            const avatar = body.avatar !== undefined ? validateImageOrThrow(body.avatar, 'Profil fotoğrafı') : currentUser.avatar_url;
            let nextHash = currentUser.password_hash;
            if (body.newPassword) {
                const np = String(body.newPassword);
                if (np.length < 6) {
                    return sendError(res, 400, 'WEAK_PASSWORD', 'Yeni şifre en az 6 karakter olmalıdır.');
                }
                nextHash = hashPasswordScrypt(np);
            }

            const upd = await query(
                `UPDATE users SET username = $1, email = $2, avatar_url = $3, password_hash = $4, updated_at = NOW()
                 WHERE id = $5 RETURNING *`,
                [username, email, avatar || '', nextHash, currentUser.id]
            );
            const bikes = await fetchUserBikes({ query }, currentUser.id);
            return sendJson(res, 200, { ok: true, user: sanitizeUserRow(upd.rows[0], bikes) });
        }

        // ─── GARAGE / MOTORCYCLES / MAINTENANCE / GEAR ─────────────────
        if (pathname === '/api/garage/bikes' && method === 'GET') {
            if (!requireAuth()) return;
            const bikes = await fetchUserBikes({ query }, currentUser.id);
            return sendJson(res, 200, { ok: true, bikes });
        }

        if (pathname === '/api/garage/bikes' && method === 'POST') {
            if (!requireAuth()) return;
            const body = await readJsonBody(req);
            const bikeId = String(body.id || '').trim() || generateId('bike');
            // Güvenlik: Başkasının bike ID'sine yazma girişimini engelle
            const ownerCheck = await query(`SELECT user_id FROM motorcycles WHERE id = $1`, [bikeId]);
            if (ownerCheck.rows.length > 0 && ownerCheck.rows[0].user_id !== currentUser.id) {
                return sendError(res, 403, 'FORBIDDEN', 'Başka bir kullanıcıya ait motosikleti düzenleyemezsiniz.');
            }
            await withTransaction(async (client) => {
                await saveBikeInsideTx(client, currentUser.id, bikeId, body, body.isActive !== false);
            });
            const bikes = await fetchUserBikes({ query }, currentUser.id);
            const active = bikes.find((b) => b.id === bikeId) || bikes[0];
            return sendJson(res, 201, { ok: true, bike: active, bikes });
        }

        const bikePutMatch = /^\/api\/garage\/bikes\/([^/]+)$/.exec(pathname);
        if (bikePutMatch && method === 'PUT') {
            if (!requireAuth()) return;
            const bikeId = decodeURIComponent(bikePutMatch[1]);
            const body = await readJsonBody(req);
            const ownerCheck = await query(`SELECT user_id FROM motorcycles WHERE id = $1`, [bikeId]);
            if (ownerCheck.rows.length === 0) {
                return sendError(res, 404, 'BIKE_NOT_FOUND', 'Motosiklet bulunamadı.');
            }
            if (ownerCheck.rows[0].user_id !== currentUser.id) {
                return sendError(res, 403, 'FORBIDDEN', 'Başka bir kullanıcıya ait motosikleti güncelleyemezsiniz.');
            }
            await withTransaction(async (client) => {
                await saveBikeInsideTx(client, currentUser.id, bikeId, body, Boolean(body.isActive));
            });
            const bikes = await fetchUserBikes({ query }, currentUser.id);
            return sendJson(res, 200, { ok: true, bike: bikes.find((b) => b.id === bikeId), bikes });
        }

        const bikeActivateMatch = /^\/api\/garage\/bikes\/([^/]+)\/activate$/.exec(pathname);
        if (bikeActivateMatch && method === 'POST') {
            if (!requireAuth()) return;
            const bikeId = decodeURIComponent(bikeActivateMatch[1]);
            const targetRes = await query(`SELECT id, user_id, model, category FROM motorcycles WHERE id = $1`, [bikeId]);
            if (targetRes.rows.length === 0) {
                return sendError(res, 404, 'BIKE_NOT_FOUND', 'Motosiklet bulunamadı.');
            }
            if (targetRes.rows[0].user_id !== currentUser.id) {
                return sendError(res, 403, 'FORBIDDEN', 'Başka bir kullanıcıya ait motosikleti seçemezsiniz.');
            }
            await withTransaction(async (client) => {
                await client.query(`UPDATE motorcycles SET is_active = FALSE WHERE user_id = $1`, [currentUser.id]);
                await client.query(`UPDATE motorcycles SET is_active = TRUE, updated_at = NOW() WHERE id = $1 AND user_id = $2`, [bikeId, currentUser.id]);
                await client.query(
                    `UPDATE users SET bike_model = $1, bike_category = $2, updated_at = NOW() WHERE id = $3`,
                    [targetRes.rows[0].model, targetRes.rows[0].category, currentUser.id]
                );
            });
            const bikes = await fetchUserBikes({ query }, currentUser.id);
            return sendJson(res, 200, { ok: true, activeBikeId: bikeId, bikes });
        }

        if (bikePutMatch && method === 'DELETE') {
            if (!requireAuth()) return;
            const bikeId = decodeURIComponent(bikePutMatch[1]);
            const ownerCheck = await query(`SELECT user_id, is_active FROM motorcycles WHERE id = $1`, [bikeId]);
            if (ownerCheck.rows.length === 0) {
                return sendError(res, 404, 'BIKE_NOT_FOUND', 'Motosiklet bulunamadı.');
            }
            if (ownerCheck.rows[0].user_id !== currentUser.id) {
                return sendError(res, 403, 'FORBIDDEN', 'Başka bir kullanıcıya ait motosikleti silemezsiniz.');
            }
            await withTransaction(async (client) => {
                await client.query(`DELETE FROM motorcycles WHERE id = $1 AND user_id = $2`, [bikeId, currentUser.id]);
                const rem = await client.query(`SELECT id, model, category FROM motorcycles WHERE user_id = $1 ORDER BY created_at ASC LIMIT 1`, [currentUser.id]);
                if (rem.rows.length > 0) {
                    await client.query(`UPDATE motorcycles SET is_active = TRUE WHERE id = $1`, [rem.rows[0].id]);
                    await client.query(`UPDATE users SET bike_model = $1, bike_category = $2 WHERE id = $3`, [rem.rows[0].model, rem.rows[0].category, currentUser.id]);
                }
            });
            const bikes = await fetchUserBikes({ query }, currentUser.id);
            return sendJson(res, 200, { ok: true, bikes });
        }

        // ─── ROUTES, GPX, FAVORITES, TRACKING ─────────────────────────
        if (pathname === '/api/routes' && method === 'GET') {
            const includeAll = parsedUrl.searchParams.get('scope') === 'all' && currentUser && currentUser.role === 'admin';
            let sql;
            let params = [];
            if (includeAll) {
                sql = `SELECT * FROM routes ORDER BY created_at DESC`;
            } else if (currentUser) {
                sql = `SELECT * FROM routes WHERE status = 'approved' OR author_id = $1 ORDER BY created_at ASC`;
                params = [currentUser.id];
            } else {
                sql = `SELECT * FROM routes WHERE status = 'approved' ORDER BY created_at ASC`;
            }
            const rRes = await query(sql, params);
            return sendJson(res, 200, { ok: true, routes: rRes.rows.map(mapRouteRow) });
        }

        if (pathname === '/api/routes' && method === 'POST') {
            if (!requireAuth()) return;
            const body = await readJsonBody(req);
            const title = String(body.title || '').trim();
            if (!title) {
                return sendError(res, 400, 'MISSING_TITLE', 'Rota başlığı zorunludur.');
            }
            const coords = Array.isArray(body.coordinates) ? body.coordinates : [];
            if (coords.length < 2) {
                return sendError(res, 400, 'MISSING_COORDS', 'En az 2 koordinat noktası gerekir.');
            }
            const image = validateImageOrThrow(body.image || 'assets/hero_bg_routes.jpg', 'Rota görseli');
            const routeId = String(body.id || '').trim() || generateId('custom_route');
            // Güvenlik: Yetkisiz kullanıcı rotasını otomatik onaylı kaydedemez
            const initialStatus = currentUser.role === 'admin' && body.status === 'approved' ? 'approved' : 'pending';

            const savedRoute = await withTransaction(async (client) => {
                const ins = await client.query(
                    `INSERT INTO routes (
                        id, author_id, author_name, title, title_en, tagline, tagline_en, region, country, country_en,
                        bike_category, bike_category_name, category, difficulty, difficulty_en, social_tag,
                        curvature_rating, turn_count, terrain_type, terrain_type_en, asphalt_quality,
                        distance_km, estimated_duration, elevation_min, elevation_max, elevation_gain,
                        start_point, end_point, recommended_bikes, image, gallery, caution_note, caution_note_en,
                        weather, coordinates, waypoints, pitstops, elevation_profile, road_source, status, is_seed
                    ) VALUES (
                        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
                        $11, $12, $13, $14, $15, $16,
                        $17, $18, $19, $20, $21,
                        $22, $23, $24, $25, $26,
                        $27, $28, $29::jsonb, $30, $31::jsonb, $32, $33,
                        $34::jsonb, $35::jsonb, $36::jsonb, $37::jsonb, $38::jsonb, $39, $40, FALSE
                    ) RETURNING *`,
                    [
                        routeId,
                        currentUser.id,
                        currentUser.username,
                        title,
                        String(body.titleEn || title),
                        String(body.tagline || ''),
                        String(body.taglineEn || body.tagline || ''),
                        String(body.region || 'Türkiye'),
                        String(body.country || 'Türkiye'),
                        String(body.countryEn || 'Turkey'),
                        String(body.bikeCategory || 'touring-chopper'),
                        String(body.bikeCategoryName || ''),
                        String(body.category || 'mountain'),
                        String(body.difficulty || 'Orta'),
                        String(body.difficultyEn || 'Medium'),
                        String(body.socialTag || ''),
                        Number(body.curvatureRating) || 4,
                        Number(body.turnCount) || Math.max(0, coords.length * 2),
                        String(body.terrainType || 'Asfalt'),
                        String(body.terrainTypeEn || 'Asphalt'),
                        String(body.asphaltQuality || 'İyi'),
                        Number(body.distanceKm) || 0,
                        String(body.estimatedDuration || '1 saat'),
                        Number(body.elevationMin) || 0,
                        Number(body.elevationMax) || 0,
                        Number(body.elevationGain) || 0,
                        String(body.startPoint || ''),
                        String(body.endPoint || ''),
                        JSON.stringify(Array.isArray(body.recommendedBikes) ? body.recommendedBikes : []),
                        image || 'assets/hero_bg_routes.jpg',
                        JSON.stringify(Array.isArray(body.gallery) ? body.gallery : []),
                        String(body.cautionNote || ''),
                        String(body.cautionNoteEn || body.cautionNote || ''),
                        JSON.stringify(body.weather || null),
                        JSON.stringify(coords),
                        JSON.stringify(Array.isArray(body.waypoints) ? body.waypoints : []),
                        JSON.stringify(Array.isArray(body.pitstops) ? body.pitstops : []),
                        JSON.stringify(Array.isArray(body.elevationProfile) ? body.elevationProfile : []),
                        ['osrm', 'direct', 'gpx', 'curated'].includes(body.roadSource) ? body.roadSource : 'direct',
                        initialStatus
                    ]
                );

                const routeRow = ins.rows[0];
                const gpxXml = buildGpxXmlForRoute({
                    id: routeRow.id,
                    title: routeRow.title,
                    tagline: routeRow.tagline,
                    startPoint: routeRow.start_point,
                    endPoint: routeRow.end_point,
                    pitstops: Array.isArray(body.pitstops) ? body.pitstops : [],
                    coordinates: coords
                });
                const safeFilename = `${title.toLowerCase().replace(/[^a-z0-9\-_]+/gi, '-').replace(/^-|-$/g, '') || routeRow.id}.gpx`;
                await client.query(
                    `INSERT INTO gpx_files (id, route_id, user_id, filename, gpx_xml, points_count)
                     VALUES ($1, $2, $3, $4, $5, $6)
                     ON CONFLICT (route_id) DO UPDATE
                     SET gpx_xml = EXCLUDED.gpx_xml, points_count = EXCLUDED.points_count, filename = EXCLUDED.filename, updated_at = NOW()`,
                    [generateId('gpx'), routeRow.id, currentUser.id, safeFilename, gpxXml, coords.length]
                );
                return routeRow;
            });

            return sendJson(res, 201, { ok: true, route: mapRouteRow(savedRoute) });
        }

        const routeGpxMatch = /^\/api\/routes\/([^/]+)\/gpx$/.exec(pathname);
        if (routeGpxMatch && method === 'GET') {
            const routeId = decodeURIComponent(routeGpxMatch[1]);
            const gpxRes = await query(`SELECT filename, gpx_xml FROM gpx_files WHERE route_id = $1`, [routeId]);
            let filename = `${routeId}.gpx`;
            let xml = null;
            if (gpxRes.rows.length > 0) {
                filename = gpxRes.rows[0].filename || filename;
                xml = gpxRes.rows[0].gpx_xml;
            } else {
                const rRes = await query(`SELECT id, title, tagline, coordinates FROM routes WHERE id = $1`, [routeId]);
                if (rRes.rows.length === 0) {
                    return sendError(res, 404, 'ROUTE_NOT_FOUND', 'Rota bulunamadı.');
                }
                const row = rRes.rows[0];
                xml = buildGpxXmlForRoute({
                    id: row.id,
                    title: row.title,
                    tagline: row.tagline,
                    coordinates: row.coordinates
                });
            }
            res.writeHead(200, {
                'Content-Type': 'application/gpx+xml; charset=utf-8',
                'Content-Disposition': `attachment; filename="${filename.replace(/["\\]/g, '')}"`,
                'X-Content-Type-Options': 'nosniff'
            });
            return res.end(xml);
        }

        const routeFavMatch = /^\/api\/routes\/([^/]+)\/favorite$/.exec(pathname);
        if (routeFavMatch && method === 'POST') {
            if (!requireAuth()) return;
            const routeId = decodeURIComponent(routeFavMatch[1]);
            const rCheck = await query(`SELECT id FROM routes WHERE id = $1`, [routeId]);
            if (rCheck.rows.length === 0) {
                return sendError(res, 404, 'ROUTE_NOT_FOUND', 'Rota bulunamadı.');
            }
            const toggled = await withTransaction(async (client) => {
                const exist = await client.query(
                    `SELECT 1 FROM route_favorites WHERE user_id = $1 AND route_id = $2`,
                    [currentUser.id, routeId]
                );
                let saved;
                if (exist.rows.length > 0) {
                    await client.query(`DELETE FROM route_favorites WHERE user_id = $1 AND route_id = $2`, [currentUser.id, routeId]);
                    await client.query(`UPDATE routes SET saves_count = GREATEST(0, saves_count - 1) WHERE id = $1`, [routeId]);
                    saved = false;
                } else {
                    await client.query(`INSERT INTO route_favorites (user_id, route_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [currentUser.id, routeId]);
                    await client.query(`UPDATE routes SET saves_count = saves_count + 1 WHERE id = $1`, [routeId]);
                    saved = true;
                }
                const allFav = await client.query(`SELECT route_id FROM route_favorites WHERE user_id = $1`, [currentUser.id]);
                return { saved, favorites: allFav.rows.map((r) => r.route_id) };
            });
            return sendJson(res, 200, { ok: true, ...toggled });
        }

        const routeTrackMatch = /^\/api\/routes\/([^/]+)\/track$/.exec(pathname);
        if (routeTrackMatch && method === 'POST') {
            const routeId = decodeURIComponent(routeTrackMatch[1]);
            const body = await readJsonBody(req);
            const metric = body.metric === 'use' ? 'uses_count' : 'views_count';
            await query(`UPDATE routes SET ${metric} = ${metric} + 1 WHERE id = $1`, [routeId]);
            return sendJson(res, 200, { ok: true });
        }

        if (pathname === '/api/favorites' && method === 'GET') {
            if (!requireAuth()) return;
            const resFav = await query(`SELECT route_id FROM route_favorites WHERE user_id = $1 ORDER BY created_at DESC`, [currentUser.id]);
            return sendJson(res, 200, { ok: true, favorites: resFav.rows.map((r) => r.route_id) });
        }

        const routeItemMatch = /^\/api\/routes\/([^/]+)$/.exec(pathname);
        if (routeItemMatch && method === 'DELETE') {
            if (!requireAuth()) return;
            const routeId = decodeURIComponent(routeItemMatch[1]);
            const rRes = await query(`SELECT id, author_id, road_source FROM routes WHERE id = $1`, [routeId]);
            if (rRes.rows.length === 0) {
                return sendError(res, 404, 'ROUTE_NOT_FOUND', 'Rota bulunamadı.');
            }
            const routeRow = rRes.rows[0];
            if (currentUser.role !== 'admin' && routeRow.author_id !== currentUser.id) {
                return sendError(res, 403, 'FORBIDDEN', 'Sadece kendi oluşturduğunuz rotaları silebilirsiniz.');
            }
            await query(`DELETE FROM routes WHERE id = $1`, [routeId]);
            return sendJson(res, 200, { ok: true });
        }

        // ─── RIDE LOGS & XP ───────────────────────────────────────────
        if (pathname === '/api/ride-logs' && method === 'GET') {
            const mineOnly = parsedUrl.searchParams.get('mine') === '1';
            const routeId = parsedUrl.searchParams.get('routeId');
            let sql = `SELECT * FROM ride_logs`;
            const params = [];
            const conds = [];
            if (mineOnly) {
                if (!requireAuth()) return;
                params.push(currentUser.id);
                conds.push(`user_id = $${params.length}`);
            }
            if (routeId) {
                params.push(routeId);
                conds.push(`route_id = $${params.length}`);
            }
            if (conds.length > 0) sql += ` WHERE ${conds.join(' AND ')}`;
            sql += ` ORDER BY created_at DESC LIMIT 200`;
            const logsRes = await query(sql, params);
            return sendJson(res, 200, {
                ok: true,
                rideLogs: logsRes.rows.map((l) => ({
                    id: l.id,
                    routeId: l.route_id,
                    userId: l.user_id,
                    userName: l.user_name,
                    bikeModel: l.bike_model,
                    durationMinutes: Number(l.duration_minutes) || 0,
                    durationFormatted: l.duration_formatted || '',
                    date: l.ride_date_label || '',
                    notes: l.notes || '',
                    pointsEarned: Number(l.points_earned) || 0,
                    createdAt: l.created_at
                }))
            });
        }

        if (pathname === '/api/ride-logs' && method === 'POST') {
            if (!requireAuth()) return;
            const body = await readJsonBody(req);
            const routeId = String(body.routeId || '').trim();
            if (!routeId) {
                return sendError(res, 400, 'MISSING_ROUTE_ID', 'Rota seçimi zorunludur.');
            }
            const durationMinutes = Math.max(1, Math.min(24 * 60, Math.round(Number(body.durationMinutes) || 30)));
            const hrs = Math.floor(durationMinutes / 60);
            const mins = durationMinutes % 60;
            const durationFormatted = String(body.durationFormatted || `${hrs} saat ${String(mins).padStart(2, '0')} dk`);
            const bikeModel = String(body.bikeModel || currentUser.bike_model || 'Motosiklet').trim();
            const notes = String(body.notes || '').trim();
            const dateLabel = String(body.date || formatDateTr());

            const txResult = await withTransaction(async (client) => {
                // Sunucu tarafı XP hesaplaması: rota mesafesi + süreye göre güvenli üst sınır
                const rRow = await client.query(`SELECT distance_km, elevation_gain FROM routes WHERE id = $1`, [routeId]);
                const dist = rRow.rows.length > 0 ? Number(rRow.rows[0].distance_km || 0) : 30;
                const elev = rRow.rows.length > 0 ? Number(rRow.rows[0].elevation_gain || 0) : 0;
                const computedXp = Math.max(25, Math.min(600, Math.round(50 + dist * 0.8 + elev * 0.04 + durationMinutes * 0.4)));
                const xpEarned = body.pointsEarned !== undefined
                    ? Math.max(10, Math.min(600, Math.round(Number(body.pointsEarned) || computedXp)))
                    : computedXp;

                const logId = generateId('log');
                const insLog = await client.query(
                    `INSERT INTO ride_logs (id, route_id, user_id, user_name, bike_model, duration_minutes, duration_formatted, ride_date_label, notes, points_earned, is_seed)
                     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, FALSE)
                     RETURNING *`,
                    [logId, routeId, currentUser.id, currentUser.username, bikeModel, durationMinutes, durationFormatted, dateLabel, notes, xpEarned]
                );

                await client.query(
                    `INSERT INTO xp_events (id, user_id, ride_log_id, delta_xp, reason)
                     VALUES ($1, $2, $3, $4, $5)`,
                    [generateId('xp'), currentUser.id, logId, xpEarned, `Sürüş kaydı: ${routeId}`]
                );

                const uCur = await client.query(`SELECT points, badges FROM users WHERE id = $1`, [currentUser.id]);
                const nextPoints = (Number(uCur.rows[0].points) || 0) + xpEarned;
                const nextBadges = computeBadges(nextPoints, uCur.rows[0].badges);

                const uUpd = await client.query(
                    `UPDATE users SET points = $1, badges = $2::jsonb, updated_at = NOW() WHERE id = $3 RETURNING *`,
                    [nextPoints, JSON.stringify(nextBadges), currentUser.id]
                );

                await client.query(`UPDATE routes SET uses_count = uses_count + 1 WHERE id = $1`, [routeId]);
                return { log: insLog.rows[0], userRow: uUpd.rows[0] };
            });

            const bikes = await fetchUserBikes({ query }, currentUser.id);
            return sendJson(res, 201, {
                ok: true,
                rideLog: {
                    id: txResult.log.id,
                    routeId: txResult.log.route_id,
                    userId: txResult.log.user_id,
                    userName: txResult.log.user_name,
                    bikeModel: txResult.log.bike_model,
                    durationMinutes: Number(txResult.log.duration_minutes),
                    durationFormatted: txResult.log.duration_formatted,
                    date: txResult.log.ride_date_label,
                    notes: txResult.log.notes,
                    pointsEarned: Number(txResult.log.points_earned)
                },
                user: sanitizeUserRow(txResult.userRow, bikes)
            });
        }

        // ─── REVIEWS ──────────────────────────────────────────────────
        if (pathname === '/api/reviews' && method === 'GET') {
            const routeId = parsedUrl.searchParams.get('routeId');
            const params = [];
            let sql = `SELECT * FROM reviews`;
            if (routeId) {
                params.push(routeId);
                sql += ` WHERE route_id = $1`;
            }
            sql += ` ORDER BY created_at DESC LIMIT 300`;
            const revRes = await query(sql, params);
            return sendJson(res, 200, { ok: true, reviews: revRes.rows.map(mapReviewRow) });
        }

        if (pathname === '/api/reviews' && method === 'POST') {
            if (!requireAuth()) return;
            const body = await readJsonBody(req);
            const routeId = String(body.routeId || '').trim();
            const comment = String(body.comment || '').trim();
            const rating = Math.max(1, Math.min(5, Math.round(Number(body.rating) || 5)));
            if (!routeId || !comment) {
                return sendError(res, 400, 'MISSING_FIELDS', 'Rota ve yorum metni zorunludur.');
            }
            const targetType = body.targetType === 'pitstop' ? 'pitstop' : 'route';
            const pitstopIndex = targetType === 'pitstop' && body.pitstopIndex !== undefined ? Number(body.pitstopIndex) : null;
            const revId = generateId('rev');
            const ins = await query(
                `INSERT INTO reviews (id, route_id, user_id, target_type, pitstop_index, user_name, bike, rating, comment, comment_en, date_label, is_seed)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, FALSE) RETURNING *`,
                [revId, routeId, currentUser.id, targetType, pitstopIndex, currentUser.username, currentUser.bike_model || '', rating, comment, comment, formatDateTr()]
            );
            return sendJson(res, 201, { ok: true, review: mapReviewRow(ins.rows[0]) });
        }

        const reviewDelMatch = /^\/api\/reviews\/([^/]+)$/.exec(pathname);
        if (reviewDelMatch && method === 'DELETE') {
            if (!requireAuth()) return;
            const reviewId = decodeURIComponent(reviewDelMatch[1]);
            const rCheck = await query(`SELECT user_id FROM reviews WHERE id = $1`, [reviewId]);
            if (rCheck.rows.length === 0) {
                return sendError(res, 404, 'REVIEW_NOT_FOUND', 'Yorum bulunamadı.');
            }
            if (currentUser.role !== 'admin' && rCheck.rows[0].user_id !== currentUser.id) {
                return sendError(res, 403, 'FORBIDDEN', 'Bu yorumu silme yetkiniz yok.');
            }
            await query(`DELETE FROM reviews WHERE id = $1`, [reviewId]);
            return sendJson(res, 200, { ok: true });
        }

        // ─── CREWS ────────────────────────────────────────────────────
        if (pathname === '/api/crews' && method === 'GET') {
            const cRes = await query(`SELECT * FROM crews WHERE status = 'active' ORDER BY created_at DESC`);
            const crews = await mapCrewRows(cRes.rows);
            return sendJson(res, 200, { ok: true, crews });
        }

        if (pathname === '/api/crews' && method === 'POST') {
            if (!requireAuth()) return;
            const body = await readJsonBody(req);
            const name = String(body.name || '').trim();
            if (!name) {
                return sendError(res, 400, 'MISSING_NAME', 'Ekip adı zorunludur.');
            }
            const crewId = generateId('crew');
            await withTransaction(async (client) => {
                await client.query(
                    `INSERT INTO crews (id, name, tag, category, city, motto, description, captain_user_id, captain_name, captain_email, captain_bike, color, icon, join_type, max_members, events, routes_json, status, is_seed)
                     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, '[]'::jsonb, '[]'::jsonb, 'active', FALSE)`,
                    [
                        crewId,
                        name,
                        String(body.tag || name.slice(0, 4).toUpperCase()),
                        String(body.category || 'mixed'),
                        String(body.city || 'İstanbul'),
                        String(body.motto || ''),
                        String(body.description || ''),
                        currentUser.id,
                        currentUser.username,
                        currentUser.email,
                        currentUser.bike_model || '',
                        String(body.color || '#FF8A00'),
                        String(body.icon || 'fa-solid fa-motorcycle'),
                        ['open', 'approval', 'private'].includes(body.joinType) ? body.joinType : 'open',
                        Math.max(2, Math.min(200, Number(body.maxMembers) || 30))
                    ]
                );
                await client.query(
                    `INSERT INTO crew_members (crew_id, user_id, member_name, member_email, role, bike, points, joined_date)
                     VALUES ($1, $2, $3, $4, 'captain', $5, $6, $7)`,
                    [crewId, currentUser.id, currentUser.username, currentUser.email, currentUser.bike_model || '', Number(currentUser.points) || 0, formatDateTr()]
                );
            });
            const cRes = await query(`SELECT * FROM crews WHERE id = $1`, [crewId]);
            const crews = await mapCrewRows(cRes.rows);
            return sendJson(res, 201, { ok: true, crew: crews[0] });
        }

        const crewJoinMatch = /^\/api\/crews\/([^/]+)\/join$/.exec(pathname);
        if (crewJoinMatch && method === 'POST') {
            if (!requireAuth()) return;
            const crewId = decodeURIComponent(crewJoinMatch[1]);
            const cRes = await query(`SELECT * FROM crews WHERE id = $1`, [crewId]);
            if (cRes.rows.length === 0) return sendError(res, 404, 'CREW_NOT_FOUND', 'Ekip bulunamadı.');
            const countRes = await query(`SELECT COUNT(*)::int AS cnt FROM crew_members WHERE crew_id = $1`, [crewId]);
            if (countRes.rows[0].cnt >= Number(cRes.rows[0].max_members || 30)) {
                return sendError(res, 409, 'CREW_FULL', 'Ekip maksimum üye sayısına ulaştı.');
            }
            await query(
                `INSERT INTO crew_members (crew_id, user_id, member_name, member_email, role, bike, points, joined_date)
                 VALUES ($1, $2, $3, $4, 'member', $5, $6, $7)
                 ON CONFLICT (crew_id, member_email) DO NOTHING`,
                [crewId, currentUser.id, currentUser.username, currentUser.email, currentUser.bike_model || '', Number(currentUser.points) || 0, formatDateTr()]
            );
            const updated = await mapCrewRows(cRes.rows);
            return sendJson(res, 200, { ok: true, crew: updated[0] });
        }

        const crewLeaveMatch = /^\/api\/crews\/([^/]+)\/leave$/.exec(pathname);
        if (crewLeaveMatch && method === 'POST') {
            if (!requireAuth()) return;
            const crewId = decodeURIComponent(crewLeaveMatch[1]);
            await query(
                `DELETE FROM crew_members WHERE crew_id = $1 AND (user_id = $2 OR LOWER(member_email) = LOWER($3))`,
                [crewId, currentUser.id, currentUser.email]
            );
            const cRes = await query(`SELECT * FROM crews WHERE id = $1`, [crewId]);
            const updated = cRes.rows.length > 0 ? (await mapCrewRows(cRes.rows))[0] : null;
            return sendJson(res, 200, { ok: true, crew: updated });
        }

        const crewEventMatch = /^\/api\/crews\/([^/]+)\/events$/.exec(pathname);
        if (crewEventMatch && method === 'POST') {
            if (!requireAuth()) return;
            const crewId = decodeURIComponent(crewEventMatch[1]);
            const cRes = await query(`SELECT * FROM crews WHERE id = $1`, [crewId]);
            if (cRes.rows.length === 0) return sendError(res, 404, 'CREW_NOT_FOUND', 'Ekip bulunamadı.');
            const crew = cRes.rows[0];
            if (currentUser.role !== 'admin' && crew.captain_user_id !== currentUser.id) {
                return sendError(res, 403, 'FORBIDDEN', 'Yalnızca ekip kaptanı etkinlik ekleyebilir.');
            }
            const body = await readJsonBody(req);
            const ev = {
                id: generateId('ev'),
                title: String(body.title || 'Grup Sürüşü').trim(),
                date: String(body.date || ''),
                routeId: String(body.routeId || ''),
                notes: String(body.notes || '')
            };
            const events = Array.isArray(crew.events) ? [...crew.events, ev] : [ev];
            await query(`UPDATE crews SET events = $1::jsonb WHERE id = $2`, [JSON.stringify(events), crewId]);
            const refreshed = await mapCrewRows((await query(`SELECT * FROM crews WHERE id = $1`, [crewId])).rows);
            return sendJson(res, 201, { ok: true, crew: refreshed[0] });
        }

        const crewDelMatch = /^\/api\/crews\/([^/]+)$/.exec(pathname);
        if (crewDelMatch && method === 'DELETE') {
            if (!requireAuth()) return;
            const crewId = decodeURIComponent(crewDelMatch[1]);
            const cRes = await query(`SELECT captain_user_id FROM crews WHERE id = $1`, [crewId]);
            if (cRes.rows.length === 0) return sendError(res, 404, 'CREW_NOT_FOUND', 'Ekip bulunamadı.');
            if (currentUser.role !== 'admin' && cRes.rows[0].captain_user_id !== currentUser.id) {
                return sendError(res, 403, 'FORBIDDEN', 'Bu ekibi silme yetkiniz yok.');
            }
            await query(`DELETE FROM crews WHERE id = $1`, [crewId]);
            return sendJson(res, 200, { ok: true });
        }

        // ─── SUPPORT TICKETS (OWNER SCOPED) ───────────────────────────
        if (pathname === '/api/tickets' && method === 'GET') {
            if (!requireAuth()) return;
            const tRes = await query(
                `SELECT * FROM support_tickets WHERE user_id = $1 ORDER BY created_at DESC`,
                [currentUser.id]
            );
            return sendJson(res, 200, { ok: true, tickets: tRes.rows.map(mapTicketRow) });
        }

        if (pathname === '/api/tickets' && method === 'POST') {
            if (!requireAuth()) return;
            const body = await readJsonBody(req);
            const subject = String(body.subject || '').trim();
            const message = String(body.message || '').trim();
            if (!subject || !message) {
                return sendError(res, 400, 'MISSING_FIELDS', 'Talep başlığı ve mesajı zorunludur.');
            }
            const id = String(body.id || '').trim() || `#RM-${Math.floor(10000 + Math.random() * 89999)}`;
            const ins = await query(
                `INSERT INTO support_tickets (id, user_id, user_name, user_email, category, subject, message, priority, status, is_seed)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'Açık', FALSE) RETURNING *`,
                [
                    id,
                    currentUser.id,
                    currentUser.username,
                    currentUser.email,
                    String(body.category || 'Genel'),
                    subject,
                    message,
                    ['low', 'normal', 'high', 'urgent'].includes(body.priority) ? body.priority : 'normal'
                ]
            );
            return sendJson(res, 201, { ok: true, ticket: mapTicketRow(ins.rows[0]) });
        }

        // ─── PUBLIC SPONSORS (ACTIVE & DATE-VALID ONLY) ────────────────
        if (pathname === '/api/sponsors' && method === 'GET') {
            const todayStr = new Date().toISOString().slice(0, 10);
            const sRes = await query(`SELECT * FROM sponsors WHERE status = 'active' ORDER BY created_at DESC`);
            const active = sRes.rows
                .filter((s) => isSponsorDateActive(s, todayStr))
                .map((s) => mapSponsorRow(s, false));
            return sendJson(res, 200, { ok: true, sponsors: active });
        }

        // ─── ADMIN ENDPOINTS (SERVER-SIDE RBAC) ───────────────────────
        if (pathname === '/api/admin/overview' && method === 'GET') {
            if (!requireAdmin()) return;
            const [uRes, rRes, lRes, cRes, tRes, sRes] = await Promise.all([
                query(`SELECT * FROM users ORDER BY created_at DESC`),
                query(`SELECT * FROM routes ORDER BY created_at DESC`),
                query(`SELECT * FROM ride_logs ORDER BY created_at DESC LIMIT 200`),
                query(`SELECT * FROM crews ORDER BY created_at DESC`),
                query(`SELECT * FROM support_tickets ORDER BY created_at DESC`),
                query(`SELECT * FROM sponsors ORDER BY created_at DESC`)
            ]);
            const crews = await mapCrewRows(cRes.rows);
            return sendJson(res, 200, {
                ok: true,
                users: uRes.rows.map((u) => sanitizeUserRow(u)),
                routes: rRes.rows.map(mapRouteRow),
                rideLogs: lRes.rows.map((l) => ({
                    id: l.id,
                    routeId: l.route_id,
                    userId: l.user_id,
                    userName: l.user_name,
                    bikeModel: l.bike_model,
                    durationMinutes: Number(l.duration_minutes),
                    durationFormatted: l.duration_formatted,
                    date: l.ride_date_label,
                    notes: l.notes,
                    pointsEarned: Number(l.points_earned)
                })),
                crews,
                tickets: tRes.rows.map(mapTicketRow),
                sponsors: sRes.rows.map((s) => mapSponsorRow(s, true))
            });
        }

        const adminUserItemMatch = /^\/api\/admin\/users\/([^/]+)$/.exec(pathname);
        if (adminUserItemMatch && method === 'GET') {
            if (!requireAdmin()) return;
            const targetId = decodeURIComponent(adminUserItemMatch[1]);
            const uRes = await query(`SELECT * FROM users WHERE id = $1`, [targetId]);
            if (uRes.rows.length === 0) return sendError(res, 404, 'USER_NOT_FOUND', 'Kullanıcı bulunamadı.');
            const bikes = await fetchUserBikes({ query }, targetId);
            return sendJson(res, 200, { ok: true, user: sanitizeUserRow(uRes.rows[0], bikes) });
        }

        const adminUserPointsMatch = /^\/api\/admin\/users\/([^/]+)\/points$/.exec(pathname);
        if (adminUserPointsMatch && method === 'PUT') {
            if (!requireAdmin()) return;
            const targetId = decodeURIComponent(adminUserPointsMatch[1]);
            const body = await readJsonBody(req);
            const pts = Math.max(0, Math.round(Number(body.points) || 0));
            const cur = await query(`SELECT badges FROM users WHERE id = $1`, [targetId]);
            if (cur.rows.length === 0) return sendError(res, 404, 'USER_NOT_FOUND', 'Üye bulunamadı.');
            const nextBadges = computeBadges(pts, cur.rows[0].badges);
            const upd = await query(
                `UPDATE users SET points = $1, badges = $2::jsonb, updated_at = NOW() WHERE id = $3 RETURNING *`,
                [pts, JSON.stringify(nextBadges), targetId]
            );
            return sendJson(res, 200, { ok: true, user: sanitizeUserRow(upd.rows[0]) });
        }

        const adminUserStatusMatch = /^\/api\/admin\/users\/([^/]+)\/status$/.exec(pathname);
        if (adminUserStatusMatch && method === 'PUT') {
            if (!requireAdmin()) return;
            const targetId = decodeURIComponent(adminUserStatusMatch[1]);
            const body = await readJsonBody(req);
            const nextStatus = body.status === 'suspended' ? 'suspended' : 'active';
            if (targetId === currentUser.id && nextStatus !== 'active') {
                return sendError(res, 400, 'SELF_SUSPEND_FORBIDDEN', 'Kendi yönetici hesabınızı askıya alamazsınız.');
            }
            const upd = await query(`UPDATE users SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *`, [nextStatus, targetId]);
            if (upd.rows.length === 0) return sendError(res, 404, 'USER_NOT_FOUND', 'Üye bulunamadı.');
            return sendJson(res, 200, { ok: true, user: sanitizeUserRow(upd.rows[0]) });
        }

        const adminUserDelMatch = /^\/api\/admin\/users\/([^/]+)$/.exec(pathname);
        if (adminUserDelMatch && method === 'DELETE') {
            if (!requireAdmin()) return;
            const targetId = decodeURIComponent(adminUserDelMatch[1]);
            if (targetId === currentUser.id) {
                return sendError(res, 400, 'SELF_DELETE_FORBIDDEN', 'Kendi yönetici hesabınızı silemezsiniz.');
            }
            await query(`DELETE FROM users WHERE id = $1`, [targetId]);
            return sendJson(res, 200, { ok: true });
        }

        const adminRouteApproveMatch = /^\/api\/admin\/routes\/([^/]+)\/approve$/.exec(pathname);
        if (adminRouteApproveMatch && method === 'POST') {
            if (!requireAdmin()) return;
            const routeId = decodeURIComponent(adminRouteApproveMatch[1]);
            const upd = await query(
                `UPDATE routes SET status = 'approved', rejection_reason = '', updated_at = NOW() WHERE id = $1 RETURNING *`,
                [routeId]
            );
            if (upd.rows.length === 0) return sendError(res, 404, 'ROUTE_NOT_FOUND', 'Rota bulunamadı.');
            return sendJson(res, 200, { ok: true, route: mapRouteRow(upd.rows[0]) });
        }

        const adminRouteRejectMatch = /^\/api\/admin\/routes\/([^/]+)\/reject$/.exec(pathname);
        if (adminRouteRejectMatch && method === 'POST') {
            if (!requireAdmin()) return;
            const routeId = decodeURIComponent(adminRouteRejectMatch[1]);
            const body = await readJsonBody(req);
            const reason = String(body.reason || 'Yönetici tarafından reddedildi.').trim();
            const upd = await query(
                `UPDATE routes SET status = 'rejected', rejection_reason = $1, updated_at = NOW() WHERE id = $2 RETURNING *`,
                [reason, routeId]
            );
            if (upd.rows.length === 0) return sendError(res, 404, 'ROUTE_NOT_FOUND', 'Rota bulunamadı.');
            return sendJson(res, 200, { ok: true, route: mapRouteRow(upd.rows[0]) });
        }

        const adminTicketReplyMatch = /^\/api\/admin\/tickets\/([^/]+)\/reply$/.exec(pathname);
        if (adminTicketReplyMatch && method === 'PUT') {
            if (!requireAdmin()) return;
            const ticketId = decodeURIComponent(adminTicketReplyMatch[1]);
            const body = await readJsonBody(req);
            const reply = String(body.adminReply || '').trim();
            const rawStatus = String(body.status || 'Yanıtlandı');
            const statusMap = { open: 'Açık', in_progress: 'Yanıtlandı', answered: 'Yanıtlandı', resolved: 'Çözüldü', closed: 'Çözüldü' };
            const status = ['Açık', 'Yanıtlandı', 'Çözüldü'].includes(rawStatus) ? rawStatus : (statusMap[rawStatus] || 'Yanıtlandı');
            const upd = await query(
                `UPDATE support_tickets SET admin_reply = $1, status = $2, replied_at = $3 WHERE id = $4 RETURNING *`,
                [reply, status, formatDateTr(), ticketId]
            );
            if (upd.rows.length === 0) return sendError(res, 404, 'TICKET_NOT_FOUND', 'Destek talebi bulunamadı.');
            return sendJson(res, 200, { ok: true, ticket: mapTicketRow(upd.rows[0]) });
        }

        if (pathname === '/api/admin/sponsors' && method === 'POST') {
            if (!requireAdmin()) return;
            const body = await readJsonBody(req);
            const id = String(body.id || '').trim() || generateId('sp');
            const logoUrl = validateImageOrThrow(body.logoUrl || '', 'Sponsor logosu');
            const bannerUrl = validateImageOrThrow(body.bannerUrl || '', 'Sponsor banner görseli');
            const rawUrl = String(body.url || '').trim();
            if (rawUrl && !/^https?:\/\/[^\s"'<>]+$/i.test(rawUrl)) {
                return sendError(res, 400, 'INVALID_URL', 'Web sitesi bağlantısı http:// veya https:// ile başlamalıdır.');
            }
            const lat = body.lat !== undefined && body.lat !== null && body.lat !== '' && Number.isFinite(Number(body.lat)) ? Number(body.lat) : null;
            const lng = body.lng !== undefined && body.lng !== null && body.lng !== '' && Number.isFinite(Number(body.lng)) ? Number(body.lng) : null;
            if ((lat !== null && (lat < -90 || lat > 90)) || (lng !== null && (lng < -180 || lng > 180))) {
                return sendError(res, 400, 'INVALID_COORDS', 'Enlem (-90..90) veya boylam (-180..180) geçersiz.');
            }
            const status = body.status === 'inactive' ? 'inactive' : 'active';
            const ins = await query(
                `INSERT INTO sponsors (
                    id, name, category, contact, email, slot, budget, start_date, end_date, url, notes, status,
                    logo_url, banner_url, target_route_id, target_pitstop_name, target_category, lat, lng, public_description, is_seed, updated_at
                 ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, FALSE, NOW())
                 ON CONFLICT (id) DO UPDATE
                 SET name = EXCLUDED.name, category = EXCLUDED.category, contact = EXCLUDED.contact, email = EXCLUDED.email,
                     slot = EXCLUDED.slot, budget = EXCLUDED.budget, start_date = EXCLUDED.start_date, end_date = EXCLUDED.end_date,
                     url = EXCLUDED.url, notes = EXCLUDED.notes, status = EXCLUDED.status,
                     logo_url = EXCLUDED.logo_url, banner_url = EXCLUDED.banner_url,
                     target_route_id = EXCLUDED.target_route_id, target_pitstop_name = EXCLUDED.target_pitstop_name,
                     target_category = EXCLUDED.target_category, lat = EXCLUDED.lat, lng = EXCLUDED.lng,
                     public_description = EXCLUDED.public_description, updated_at = NOW()
                 RETURNING *`,
                [
                    id,
                    String(body.name || 'Sponsor').trim(),
                    String(body.category || 'Genel'),
                    String(body.contact || ''),
                    String(body.email || ''),
                    String(body.slot || ''),
                    Math.max(0, Number(body.budget) || 0),
                    String(body.startDate || ''),
                    String(body.endDate || ''),
                    rawUrl,
                    String(body.notes || ''),
                    status,
                    logoUrl,
                    bannerUrl,
                    String(body.targetRouteId || '').trim(),
                    String(body.targetPitstopName || '').trim(),
                    String(body.targetCategory || '').trim(),
                    lat,
                    lng,
                    String(body.description || '').trim()
                ]
            );
            return sendJson(res, 201, { ok: true, sponsor: mapSponsorRow(ins.rows[0], true) });
        }

        const adminSponsorStatusMatch = /^\/api\/admin\/sponsors\/([^/]+)\/status$/.exec(pathname);
        if (adminSponsorStatusMatch && method === 'PUT') {
            if (!requireAdmin()) return;
            const id = decodeURIComponent(adminSponsorStatusMatch[1]);
            const body = await readJsonBody(req);
            const nextStatus = body.status === 'inactive' ? 'inactive' : 'active';
            const upd = await query(
                `UPDATE sponsors SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *`,
                [nextStatus, id]
            );
            if (upd.rows.length === 0) return sendError(res, 404, 'SPONSOR_NOT_FOUND', 'Sponsor bulunamadı.');
            return sendJson(res, 200, { ok: true, sponsor: mapSponsorRow(upd.rows[0], true) });
        }

        const adminSponsorDelMatch = /^\/api\/admin\/sponsors\/([^/]+)$/.exec(pathname);
        if (adminSponsorDelMatch && method === 'DELETE') {
            if (!requireAdmin()) return;
            await query(`DELETE FROM sponsors WHERE id = $1`, [decodeURIComponent(adminSponsorDelMatch[1])]);
            return sendJson(res, 200, { ok: true });
        }

        // ─── SAFE LOCALSTORAGE MIGRATION (IDEMPOTENT & SCOPED TO USER) ─
        if (pathname === '/api/migrate-localstorage' && method === 'POST') {
            if (!requireAuth()) return;
            const body = await readJsonBody(req);
            const summary = {
                migratedBikes: 0,
                migratedRoutes: 0,
                migratedFavorites: 0,
                migratedLogs: 0,
                migratedTickets: 0,
                migratedReviews: 0
            };

            await withTransaction(async (client) => {
                // 1. Kullanıcının garajındaki motosikletler (yalnızca kendi oturumuna aktarılır)
                const bikes = Array.isArray(body.bikes) ? body.bikes : [];
                for (let i = 0; i < bikes.length; i++) {
                    const b = bikes[i];
                    if (!b || typeof b !== 'object') continue;
                    const rawId = String(b.id || '').trim() || `mig_bike_${currentUser.id}_${i + 1}`;
                    const owned = await client.query(`SELECT user_id FROM motorcycles WHERE id = $1`, [rawId]);
                    const targetBikeId = (owned.rows.length > 0 && owned.rows[0].user_id !== currentUser.id)
                        ? `${rawId}_${currentUser.id}`
                        : rawId;
                    const isAct = String(body.activeBikeId || '') === String(b.id || '') || (i === 0 && !body.activeBikeId);
                    await saveBikeInsideTx(client, currentUser.id, targetBikeId, b, isAct);
                    summary.migratedBikes++;
                }

                // 2. Özel rotalar
                const customRoutes = Array.isArray(body.customRoutes) ? body.customRoutes : [];
                for (const r of customRoutes) {
                    if (!r || !r.id || !r.title) continue;
                    const exist = await client.query(`SELECT id FROM routes WHERE id = $1`, [String(r.id)]);
                    if (exist.rows.length > 0) continue;
                    const coords = Array.isArray(r.coordinates) ? r.coordinates : [];
                    await client.query(
                        `INSERT INTO routes (
                            id, author_id, author_name, title, tagline, region, country, bike_category, category, difficulty,
                            distance_km, estimated_duration, coordinates, waypoints, pitstops, road_source, status, is_seed
                        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13::jsonb, $14::jsonb, $15::jsonb, $16, 'pending', FALSE)`,
                        [
                            String(r.id),
                            currentUser.id,
                            currentUser.username,
                            String(r.title),
                            String(r.tagline || ''),
                            String(r.region || 'Türkiye'),
                            String(r.country || 'Türkiye'),
                            String(r.bikeCategory || 'touring-chopper'),
                            String(r.category || 'mountain'),
                            String(r.difficulty || 'Orta'),
                            Number(r.distanceKm) || 0,
                            String(r.estimatedDuration || '1 saat'),
                            JSON.stringify(coords),
                            JSON.stringify(Array.isArray(r.waypoints) ? r.waypoints : []),
                            JSON.stringify(Array.isArray(r.pitstops) ? r.pitstops : []),
                            ['osrm', 'direct', 'gpx', 'curated'].includes(r.roadSource) ? r.roadSource : 'direct'
                        ]
                    );
                    summary.migratedRoutes++;
                }

                // 3. Favori rotalar
                const favs = Array.isArray(body.savedRoutes) ? body.savedRoutes : [];
                for (const rid of favs) {
                    const rExist = await client.query(`SELECT id FROM routes WHERE id = $1`, [String(rid)]);
                    if (rExist.rows.length === 0) continue;
                    const ins = await client.query(
                        `INSERT INTO route_favorites (user_id, route_id) VALUES ($1, $2) ON CONFLICT DO NOTHING RETURNING route_id`,
                        [currentUser.id, String(rid)]
                    );
                    if (ins.rows.length > 0) summary.migratedFavorites++;
                }

                // 4. Kullanıcının kendi sürüş kayıtları
                const logs = Array.isArray(body.rideLogs) ? body.rideLogs : [];
                for (const l of logs) {
                    if (!l || !l.id || !l.routeId) continue;
                    const isMine = !l.userId || String(l.userId) === String(currentUser.id);
                    if (!isMine && currentUser.role !== 'admin') continue;
                    const existLog = await client.query(`SELECT id FROM ride_logs WHERE id = $1`, [String(l.id)]);
                    if (existLog.rows.length > 0) continue;
                    await client.query(
                        `INSERT INTO ride_logs (id, route_id, user_id, user_name, bike_model, duration_minutes, duration_formatted, ride_date_label, notes, points_earned, is_seed)
                         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, FALSE)`,
                        [
                            String(l.id),
                            String(l.routeId),
                            currentUser.id,
                            String(l.userName || currentUser.username),
                            String(l.bikeModel || currentUser.bike_model || ''),
                            Number(l.durationMinutes) || 30,
                            String(l.durationFormatted || ''),
                            String(l.date || formatDateTr()),
                            String(l.notes || ''),
                            Number(l.pointsEarned) || 50
                        ]
                    );
                    summary.migratedLogs++;
                }

                // 5. Kullanıcının destek talepleri
                const tickets = Array.isArray(body.supportTickets) ? body.supportTickets : [];
                for (const t of tickets) {
                    if (!t || !t.id || !t.subject) continue;
                    if (t.userEmail && t.userEmail.toLowerCase() !== currentUser.email.toLowerCase() && currentUser.role !== 'admin') continue;
                    const existT = await client.query(`SELECT id FROM support_tickets WHERE id = $1`, [String(t.id)]);
                    if (existT.rows.length > 0) continue;
                    await client.query(
                        `INSERT INTO support_tickets (id, user_id, user_name, user_email, category, subject, message, priority, status, admin_reply, is_seed)
                         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, FALSE)`,
                        [
                            String(t.id),
                            currentUser.id,
                            String(t.userName || currentUser.username),
                            currentUser.email,
                            String(t.category || 'Genel'),
                            String(t.subject),
                            String(t.message || ''),
                            ['low', 'normal', 'high', 'urgent'].includes(t.priority) ? t.priority : 'normal',
                            ['Açık', 'Yanıtlandı', 'Çözüldü'].includes(t.status) ? t.status : 'Açık',
                            t.adminReply || null
                        ]
                    );
                    summary.migratedTickets++;
                }
            });

            const freshBikes = await fetchUserBikes({ query }, currentUser.id);
            return sendJson(res, 200, { ok: true, summary, bikes: freshBikes });
        }

        return sendError(res, 404, 'NOT_FOUND', `Bilinmeyen API uç noktası: ${method} ${pathname}`);
    } catch (err) {
        const status = err && err.statusCode ? err.statusCode : 500;
        if (status >= 500) {
            console.error('[RotaMoto API Error]', err && err.message ? err.message : err);
            return sendError(res, 500, 'INTERNAL_ERROR', 'Sunucu işlemi sırasında beklenmeyen bir hata oluştu.');
        }
        return sendError(res, status, err.code || 'BAD_REQUEST', err.message || 'Geçersiz istek.');
    }
}

module.exports = {
    handleApiRequest
};
