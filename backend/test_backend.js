// Developed by 0zguray
/**
 * RotaMoto Backend & Security Automated Test Suite
 * PostgreSQL kurulu olmayan ortamlarda da tum API katmanini, SQL parametrelerini,
 * oturum guvenligini, IDOR/owner izolasyonunu, RBAC'i, XP islemini ve GPX ciktisini dogrular.
 */
const assert = require('assert');
const http = require('http');
const crypto = require('crypto');
const { setPoolForTesting } = require('./db');
const { hashPasswordScrypt, verifyPasswordHash } = require('./crypto');

// ─── Bellek Içi PostgreSQL Mock Pool (SQL Sorgularını Gerçekçi İşler) ───────
function createInMemoryPgPool() {
    const store = {
        users: [],
        sessions: [],
        motorcycles: [],
        maintenance_records: [],
        gear_items: [],
        routes: [
            {
                id: 'mudanya-tirilye-naked',
                author_id: null,
                author_name: 'RotaMoto',
                title: 'Bursa Mudanya - Tirilye - Gölyazı Virajları',
                title_en: 'Bursa Mudanya - Tirilye Twisties',
                tagline: 'Kıyı virajları',
                tagline_en: 'Coastal curves',
                region: 'Marmara',
                country: 'Türkiye',
                country_en: 'Turkey',
                bike_category: 'touring-chopper',
                bike_category_name: 'Naked',
                category: 'coastal',
                difficulty: 'Orta',
                difficulty_en: 'Medium',
                social_tag: '',
                curvature_rating: 4,
                turn_count: 45,
                terrain_type: 'Asfalt',
                terrain_type_en: 'Asphalt',
                asphalt_quality: 'İyi',
                distance_km: 85,
                estimated_duration: '2 saat',
                elevation_min: 5,
                elevation_max: 210,
                elevation_gain: 420,
                start_point: 'Mudanya',
                end_point: 'Gölyazı',
                recommended_bikes: ['MT-07'],
                image: 'assets/hero_bg_routes.jpg',
                gallery: [],
                caution_note: '',
                caution_note_en: '',
                weather: null,
                coordinates: [[40.3754, 28.8823], [40.3912, 28.7954], [40.1712, 28.6745]],
                waypoints: [],
                pitstops: [],
                elevation_profile: [],
                road_source: 'curated',
                status: 'approved',
                rejection_reason: '',
                views_count: 10,
                saves_count: 2,
                uses_count: 1,
                is_seed: false,
                created_at: new Date().toISOString()
            }
        ],
        gpx_files: [],
        route_favorites: [],
        ride_logs: [],
        xp_events: [],
        crews: [],
        crew_members: [],
        reviews: [],
        support_tickets: [],
        sponsors: []
    };

    // Legacy SHA-256 kullanıcı + Admin kullanıcısı önceden hazır
    const legacySha256 = crypto.createHash('sha256').update('123').digest('hex');
    store.users.push({
        id: 'u_legacy_sha',
        username: 'Legacy Rider',
        first_name: 'Legacy',
        last_name: 'Rider',
        email: 'legacy@rotamoto.com',
        password_hash: legacySha256,
        role: 'user',
        status: 'active',
        avatar_url: 'assets/img_naked_coast.jpg',
        bike_model: 'MT-07',
        bike_category: 'touring-chopper',
        points: 100,
        badges: ['🏁 Yeni Sürücü'],
        joined_label: '2026',
        is_seed: true,
        created_at: new Date().toISOString()
    });
    store.users.push({
        id: 'u_admin_test',
        username: 'Admin Root',
        first_name: 'Admin',
        last_name: 'Root',
        email: 'admin@rotamoto.com',
        password_hash: hashPasswordScrypt('AdminStrong99!'),
        role: 'admin',
        status: 'active',
        avatar_url: 'assets/img_naked_coast.jpg',
        bike_model: '',
        bike_category: 'touring-chopper',
        points: 0,
        badges: ['🛡️ Sistem Yöneticisi'],
        joined_label: '2026',
        is_seed: false,
        created_at: new Date().toISOString()
    });

    async function runQuery(sql, params = []) {
        const s = sql.replace(/\s+/g, ' ').trim();
        if (s === 'BEGIN' || s === 'COMMIT' || s === 'ROLLBACK') return { rows: [] };
        if (s.startsWith('SELECT NOW()') || s.startsWith('SELECT 1 AS ok')) {
            return { rows: [{ ok: 1, server_time: new Date().toISOString(), server_version: '16.0-test-mock' }] };
        }
        // Sessions + Users
        if (s.includes('FROM sessions s JOIN users u')) {
            const sess = store.sessions.find((x) => x.token_hash === params[0] && new Date(x.expires_at) > new Date());
            if (!sess) return { rows: [] };
            const u = store.users.find((x) => x.id === sess.user_id);
            if (!u) return { rows: [] };
            return { rows: [{ ...u, token_hash: sess.token_hash, expires_at: sess.expires_at }] };
        }
        if (s.startsWith('INSERT INTO sessions')) {
            store.sessions.push({ token_hash: params[0], user_id: params[1], expires_at: params[2], user_agent: params[3] });
            return { rows: [] };
        }
        if (s.startsWith('DELETE FROM sessions')) {
            store.sessions = store.sessions.filter((x) => x.token_hash !== params[0]);
            return { rows: [] };
        }
        if (s.startsWith('SELECT id FROM users WHERE LOWER(email)')) {
            const rows = store.users.filter((u) => u.email.toLowerCase() === String(params[0]).toLowerCase()).map((u) => ({ id: u.id }));
            return { rows };
        }
        if (s.startsWith('SELECT * FROM users WHERE LOWER(email) = $1 OR LOWER(username) = $1')) {
            const q = String(params[0]).toLowerCase();
            const u = store.users.find((x) => x.email.toLowerCase() === q || x.username.toLowerCase() === q);
            return { rows: u ? [u] : [] };
        }
        if (s.startsWith('INSERT INTO users')) {
            const row = {
                id: params[0], username: params[1], first_name: params[2], last_name: params[3],
                email: params[4], password_hash: params[5], role: 'user', status: 'active',
                avatar_url: 'assets/img_naked_coast.jpg', bike_model: params[6], bike_category: params[7],
                points: 0, badges: ['🏁 Yeni Sürücü'], joined_label: params[8], is_seed: false, created_at: new Date().toISOString()
            };
            store.users.push(row);
            return { rows: [row] };
        }
        if (s.startsWith('UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2')) {
            const u = store.users.find((x) => x.id === params[1]);
            if (u) u.password_hash = params[0];
            return { rows: u ? [u] : [] };
        }
        if (s.startsWith('UPDATE users SET username = $1')) {
            const u = store.users.find((x) => x.id === params[4]);
            if (u) {
                u.username = params[0]; u.email = params[1]; u.avatar_url = params[2]; u.password_hash = params[3];
            }
            return { rows: u ? [u] : [] };
        }
        if (s.startsWith('UPDATE users SET bike_model = $1')) {
            const u = store.users.find((x) => x.id === params[2]);
            if (u) { u.bike_model = params[0]; u.bike_category = params[1]; }
            return { rows: [] };
        }
        if (s.startsWith('SELECT points, badges FROM users WHERE id = $1')) {
            const u = store.users.find((x) => x.id === params[0]);
            return { rows: u ? [{ points: u.points, badges: u.badges }] : [] };
        }
        if (s.startsWith('UPDATE users SET points = $1')) {
            const u = store.users.find((x) => x.id === params[2]);
            if (u) { u.points = params[0]; u.badges = JSON.parse(params[1]); }
            return { rows: u ? [u] : [] };
        }
        if (s.startsWith('SELECT * FROM users ORDER BY')) {
            return { rows: [...store.users] };
        }
        // Motorcycles / Maintenance / Gear
        if (s.includes('FROM motorcycles WHERE user_id = $1 ORDER BY')) {
            const rows = store.motorcycles.filter((m) => m.user_id === params[0]);
            return { rows };
        }
        if (s.startsWith('SELECT user_id FROM motorcycles WHERE id = $1') || s.startsWith('SELECT user_id, is_active FROM motorcycles WHERE id = $1')) {
            const m = store.motorcycles.find((x) => x.id === params[0]);
            return { rows: m ? [m] : [] };
        }
        if (s.startsWith('SELECT id, bike_photo FROM motorcycles WHERE id = $1')) {
            const m = store.motorcycles.find((x) => x.id === params[0] && x.user_id === params[1]);
            return { rows: m ? [m] : [] };
        }
        if (s.startsWith('SELECT id, user_id, model, category FROM motorcycles WHERE id = $1')) {
            const m = store.motorcycles.find((x) => x.id === params[0]);
            return { rows: m ? [m] : [] };
        }
        if (s.startsWith('UPDATE motorcycles SET is_active = FALSE WHERE user_id = $1')) {
            store.motorcycles.forEach((m) => { if (m.user_id === params[0]) m.is_active = false; });
            return { rows: [] };
        }
        if (s.startsWith('UPDATE motorcycles SET is_active = TRUE')) {
            store.motorcycles.forEach((m) => { if (m.id === params[0]) m.is_active = true; });
            return { rows: [] };
        }
        if (s.startsWith('UPDATE motorcycles SET model = $1')) {
            const m = store.motorcycles.find((x) => x.id === params[8] && x.user_id === params[9]);
            if (m) {
                m.model = params[0]; m.category = params[1]; m.year = params[2]; m.engine = params[3];
                m.plate = params[4]; m.bike_photo = params[5]; m.current_km = params[6];
                if (params[7]) m.is_active = true;
            }
            return { rows: [] };
        }
        if (s.startsWith('INSERT INTO motorcycles')) {
            store.motorcycles.push({
                id: params[0], user_id: params[1], model: params[2], category: params[3],
                year: params[4], engine: params[5], plate: params[6], bike_photo: params[7],
                current_km: params[8], is_active: params[9], created_at: new Date().toISOString()
            });
            return { rows: [] };
        }
        if (s.startsWith('DELETE FROM motorcycles WHERE id = $1')) {
            store.motorcycles = store.motorcycles.filter((m) => !(m.id === params[0] && m.user_id === params[1]));
            return { rows: [] };
        }
        if (s.startsWith('SELECT id, model, category FROM motorcycles WHERE user_id = $1')) {
            const rows = store.motorcycles.filter((m) => m.user_id === params[0]);
            return { rows: rows.slice(0, 1) };
        }
        if (s.includes('FROM maintenance_records')) {
            const ids = params[1];
            return { rows: store.maintenance_records.filter((m) => m.user_id === params[0] && ids.includes(m.motorcycle_id)) };
        }
        if (s.startsWith('INSERT INTO maintenance_records')) {
            const existing = store.maintenance_records.find((m) => m.motorcycle_id === params[1] && m.record_type === (s.includes("'oil'") ? 'oil' : 'major'));
            const recType = s.includes("'oil'") ? 'oil' : 'major';
            if (existing) {
                existing.performed_date = params[3];
                existing.performed_km = params[4];
                if (recType === 'oil') existing.oil_brand = params[5];
                else existing.work_description = params[5];
            } else {
                store.maintenance_records.push({
                    id: params[0], motorcycle_id: params[1], user_id: params[2], record_type: recType,
                    performed_date: params[3], performed_km: params[4],
                    oil_brand: recType === 'oil' ? params[5] : '',
                    work_description: recType === 'major' ? params[5] : ''
                });
            }
            return { rows: [] };
        }
        if (s.includes('FROM gear_items')) {
            const ids = params[1];
            return { rows: store.gear_items.filter((g) => g.user_id === params[0] && ids.includes(g.motorcycle_id)) };
        }
        if (s.startsWith('INSERT INTO gear_items')) {
            const existing = store.gear_items.find((g) => g.motorcycle_id === params[1] && g.gear_key === params[3]);
            if (existing) {
                existing.brand = params[4]; existing.model = params[5]; existing.purchase_date = params[6]; existing.photo = params[7];
            } else {
                store.gear_items.push({
                    id: params[0], motorcycle_id: params[1], user_id: params[2], gear_key: params[3],
                    brand: params[4], model: params[5], purchase_date: params[6], photo: params[7]
                });
            }
            return { rows: [] };
        }
        // Routes & GPX & Favorites
        if (s.startsWith('SELECT * FROM routes')) {
            if (s.includes("status = 'approved' OR author_id = $1")) {
                return { rows: store.routes.filter((r) => r.status === 'approved' || r.author_id === params[0]) };
            }
            if (s.includes("status = 'approved'")) {
                return { rows: store.routes.filter((r) => r.status === 'approved') };
            }
            return { rows: [...store.routes] };
        }
        if (s.startsWith('INSERT INTO routes')) {
            const isMigration = s.includes("VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12");
            let row;
            if (isMigration) {
                row = {
                    id: params[0], author_id: params[1], author_name: params[2], title: params[3],
                    tagline: params[4], region: params[5], country: params[6], bike_category: params[7],
                    category: params[8], difficulty: params[9], distance_km: params[10], estimated_duration: params[11],
                    coordinates: JSON.parse(params[12]), waypoints: JSON.parse(params[13]), pitstops: JSON.parse(params[14]),
                    road_source: 'custom', status: 'pending', views_count: 0, saves_count: 0, uses_count: 0, created_at: new Date().toISOString()
                };
            } else {
                row = {
                    id: params[0], author_id: params[1], author_name: params[2], title: params[3], title_en: params[4],
                    tagline: params[5], tagline_en: params[6], region: params[7], country: params[8], country_en: params[9],
                    bike_category: params[10], bike_category_name: params[11], category: params[12], difficulty: params[13], difficulty_en: params[14],
                    social_tag: params[15], curvature_rating: params[16], turn_count: params[17], terrain_type: params[18], terrain_type_en: params[19],
                    asphalt_quality: params[20], distance_km: params[21], estimated_duration: params[22], elevation_min: params[23],
                    elevation_max: params[24], elevation_gain: params[25], start_point: params[26], end_point: params[27],
                    recommended_bikes: JSON.parse(params[28]), image: params[29], gallery: JSON.parse(params[30]),
                    caution_note: params[31], caution_note_en: params[32], weather: JSON.parse(params[33]),
                    coordinates: JSON.parse(params[34]), waypoints: JSON.parse(params[35]), pitstops: JSON.parse(params[36]),
                    elevation_profile: JSON.parse(params[37]), road_source: params[38], status: params[39],
                    views_count: 0, saves_count: 0, uses_count: 0, created_at: new Date().toISOString()
                };
            }
            store.routes.push(row);
            return { rows: [row] };
        }
        if (s.startsWith('INSERT INTO gpx_files')) {
            store.gpx_files = store.gpx_files.filter((g) => g.route_id !== params[1]);
            store.gpx_files.push({ id: params[0], route_id: params[1], user_id: params[2], filename: params[3], gpx_xml: params[4], points_count: params[5] });
            return { rows: [] };
        }
        if (s.startsWith('SELECT filename, gpx_xml FROM gpx_files WHERE route_id = $1')) {
            return { rows: store.gpx_files.filter((g) => g.route_id === params[0]) };
        }
        if (s.startsWith('SELECT id FROM routes WHERE id = $1')) {
            return { rows: store.routes.filter((r) => r.id === params[0]).map((r) => ({ id: r.id })) };
        }
        if (s.startsWith('UPDATE routes SET status = ')) {
            const r = store.routes.find((x) => x.id === params[params.length - 1]);
            if (r) {
                r.status = s.includes("'approved'") ? 'approved' : 'rejected';
                if (s.includes("'rejected'")) r.rejection_reason = params[0];
            }
            return { rows: r ? [r] : [] };
        }
        if (s.startsWith('UPDATE routes SET saves_count') || s.startsWith('UPDATE routes SET uses_count') || s.startsWith('UPDATE routes SET views_count')) {
            return { rows: [] };
        }
        if (s.startsWith('SELECT 1 FROM route_favorites')) {
            const found = store.route_favorites.find((f) => f.user_id === params[0] && f.route_id === params[1]);
            return { rows: found ? [{ 1: 1 }] : [] };
        }
        if (s.startsWith('INSERT INTO route_favorites')) {
            const exists = store.route_favorites.some((f) => f.user_id === params[0] && f.route_id === params[1]);
            if (!exists) {
                store.route_favorites.push({ user_id: params[0], route_id: params[1] });
                return { rows: [{ route_id: params[1] }] };
            }
            return { rows: [] };
        }
        if (s.startsWith('DELETE FROM route_favorites')) {
            store.route_favorites = store.route_favorites.filter((f) => !(f.user_id === params[0] && f.route_id === params[1]));
            return { rows: [] };
        }
        if (s.startsWith('SELECT route_id FROM route_favorites')) {
            return { rows: store.route_favorites.filter((f) => f.user_id === params[0]) };
        }
        // Ride logs & XP
        if (s.startsWith('SELECT distance_km, elevation_gain FROM routes WHERE id = $1')) {
            return { rows: store.routes.filter((r) => r.id === params[0]) };
        }
        if (s.startsWith('SELECT id FROM ride_logs WHERE id = $1')) {
            return { rows: store.ride_logs.filter((l) => l.id === params[0]) };
        }
        if (s.startsWith('INSERT INTO ride_logs')) {
            const row = {
                id: params[0], route_id: params[1], user_id: params[2], user_name: params[3],
                bike_model: params[4], duration_minutes: params[5], duration_formatted: params[6],
                ride_date_label: params[7], notes: params[8], points_earned: params[9], created_at: new Date().toISOString()
            };
            store.ride_logs.push(row);
            return { rows: [row] };
        }
        if (s.startsWith('INSERT INTO xp_events')) {
            store.xp_events.push({ id: params[0], user_id: params[1], ride_log_id: params[2], delta_xp: params[3], reason: params[4] });
            return { rows: [] };
        }
        if (s.startsWith('SELECT * FROM ride_logs')) {
            return { rows: [...store.ride_logs] };
        }
        // Reviews
        if (s.startsWith('INSERT INTO reviews')) {
            const row = {
                id: params[0], route_id: params[1], user_id: params[2], target_type: params[3],
                pitstop_index: params[4], user_name: params[5], bike: params[6], rating: params[7],
                comment: params[8], comment_en: params[9], date_label: params[10], created_at: new Date().toISOString()
            };
            store.reviews.push(row);
            return { rows: [row] };
        }
        if (s.startsWith('SELECT * FROM reviews')) {
            return { rows: [...store.reviews] };
        }
        // Crews
        if (s.startsWith('INSERT INTO crews')) {
            const row = {
                id: params[0], name: params[1], tag: params[2], category: params[3], city: params[4],
                motto: params[5], description: params[6], captain_user_id: params[7], captain_name: params[8],
                captain_email: params[9], captain_bike: params[10], color: params[11], icon: params[12],
                join_type: params[13], max_members: params[14], events: [], routes_json: [], status: 'active',
                created_at: new Date().toISOString()
            };
            store.crews.push(row);
            return { rows: [row] };
        }
        if (s.startsWith('INSERT INTO crew_members')) {
            const exists = store.crew_members.some((m) => m.crew_id === params[0] && m.member_email === params[3]);
            if (!exists) {
                store.crew_members.push({
                    crew_id: params[0], user_id: params[1], member_name: params[2], member_email: params[3],
                    role: s.includes("'captain'") ? 'captain' : 'member', bike: params[4], points: params[5], joined_date: params[6]
                });
            }
            return { rows: [] };
        }
        if (s.startsWith('DELETE FROM crew_members')) {
            store.crew_members = store.crew_members.filter((m) => !(m.crew_id === params[0] && m.user_id === params[1]));
            return { rows: [] };
        }
        if (s.startsWith('SELECT COUNT(*)::int AS cnt FROM crew_members')) {
            return { rows: [{ cnt: store.crew_members.filter((m) => m.crew_id === params[0]).length }] };
        }
        if (s.includes('FROM crew_members WHERE crew_id = ANY')) {
            return { rows: store.crew_members.filter((m) => params[0].includes(m.crew_id)) };
        }
        if (s.startsWith('SELECT * FROM crews')) {
            if (s.includes('WHERE id = $1')) return { rows: store.crews.filter((c) => c.id === params[0]) };
            return { rows: store.crews.filter((c) => c.status === 'active') };
        }
        // Support Tickets
        if (s.startsWith('SELECT id FROM support_tickets WHERE id = $1')) {
            return { rows: store.support_tickets.filter((t) => t.id === params[0]) };
        }
        if (s.startsWith('INSERT INTO support_tickets')) {
            const row = {
                id: params[0], user_id: params[1], user_name: params[2], user_email: params[3],
                category: params[4], subject: params[5], message: params[6], priority: params[7],
                status: params.length > 8 ? params[8] : 'Açık',
                admin_reply: params.length > 9 ? params[9] : null,
                replied_at: null, created_at: new Date().toISOString()
            };
            store.support_tickets.push(row);
            return { rows: [row] };
        }
        if (s.startsWith('SELECT * FROM support_tickets WHERE user_id = $1')) {
            return { rows: store.support_tickets.filter((t) => t.user_id === params[0]) };
        }
        if (s.startsWith('SELECT * FROM support_tickets ORDER BY')) {
            return { rows: [...store.support_tickets] };
        }
        if (s.startsWith('UPDATE support_tickets SET admin_reply = $1')) {
            const t = store.support_tickets.find((x) => x.id === params[3]);
            if (t) { t.admin_reply = params[0]; t.status = params[1]; t.replied_at = params[2]; }
            return { rows: t ? [t] : [] };
        }
        if (s.startsWith("SELECT * FROM sponsors WHERE status = 'active'")) {
            return { rows: store.sponsors.filter((x) => x.status === 'active') };
        }
        if (s.startsWith('SELECT * FROM sponsors')) {
            return { rows: [...store.sponsors] };
        }
        if (s.startsWith('INSERT INTO sponsors')) {
            const sp = {
                id: params[0],
                name: params[1],
                category: params[2],
                contact: params[3],
                email: params[4],
                slot: params[5],
                budget: params[6],
                start_date: params[7],
                end_date: params[8],
                url: params[9],
                notes: params[10],
                status: params[11],
                logo_url: params[12],
                banner_url: params[13],
                target_route_id: params[14],
                target_pitstop_name: params[15],
                target_category: params[16],
                lat: params[17],
                lng: params[18],
                public_description: params[19] || '',
                is_seed: false,
                created_at: new Date().toISOString()
            };
            const idx = store.sponsors.findIndex((x) => x.id === sp.id);
            if (idx >= 0) store.sponsors[idx] = { ...store.sponsors[idx], ...sp };
            else store.sponsors.unshift(sp);
            return { rows: [sp] };
        }
        if (s.startsWith('UPDATE sponsors SET status = $1')) {
            const sp = store.sponsors.find((x) => x.id === params[1]);
            if (sp) sp.status = params[0];
            return { rows: sp ? [sp] : [] };
        }
        if (s.startsWith('DELETE FROM sponsors WHERE id = $1')) {
            store.sponsors = store.sponsors.filter((x) => x.id !== params[0]);
            return { rows: [] };
        }
        throw new Error('Unhandled mock SQL: ' + s);
    }

    return {
        store,
        query: runQuery,
        connect: async () => ({
            query: runQuery,
            release: () => {}
        })
    };
}

function httpRequest(port, method, path, body = null, cookie = '') {
    return new Promise((resolve, reject) => {
        const headers = {};
        let payload = null;
        if (body !== null) {
            payload = JSON.stringify(body);
            headers['Content-Type'] = 'application/json';
            headers['Content-Length'] = Buffer.byteLength(payload);
        }
        if (cookie) headers['Cookie'] = cookie;

        const req = http.request({ hostname: '127.0.0.1', port, path, method, headers }, (res) => {
            const chunks = [];
            res.on('data', (c) => chunks.push(c));
            res.on('end', () => {
                const text = Buffer.concat(chunks).toString('utf8');
                let json = null;
                try { json = JSON.parse(text); } catch (e) {}
                const setCookie = res.headers['set-cookie'];
                const parsedCookie = Array.isArray(setCookie) && setCookie[0] ? setCookie[0].split(';')[0] : '';
                resolve({ status: res.statusCode, headers: res.headers, text, json, cookie: parsedCookie });
            });
        });
        req.on('error', reject);
        if (payload) req.write(payload);
        req.end();
    });
}

async function runTests() {
    const mockPool = createInMemoryPgPool();
    setPoolForTesting(mockPool);
    const server = require('../server');

    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const port = server.address().port;
    console.log(`[Test] Gecici test sunucusu baslatildi: http://127.0.0.1:${port}`);

    try {
        // 1. Health Check
        const health = await httpRequest(port, 'GET', '/api/health');
        assert.strictEqual(health.status, 200);
        assert.strictEqual(health.json.db.connected, true);
        assert.ok(['development', 'production'].includes(health.json.environment));

        // 2. Kayit (User A & User B) + Scrypt Hash Dogrulamasi
        const regA = await httpRequest(port, 'POST', '/api/auth/register', {
            firstName: 'Emre', lastName: 'Kaya', email: 'emre@rotamoto.com', password: 'Password123!'
        });
        assert.strictEqual(regA.status, 201);
        assert.ok(regA.cookie.startsWith('rotamoto_sid='));
        const cookieA = regA.cookie;
        const dbUserA = mockPool.store.users.find((u) => u.email === 'emre@rotamoto.com');
        assert.ok(dbUserA.password_hash.startsWith('scrypt$'), 'Sifre scrypt ile tuzlanarak hashlenmeli');

        const regB = await httpRequest(port, 'POST', '/api/auth/register', {
            firstName: 'Deniz', lastName: 'Demir', email: 'deniz@rotamoto.com', password: 'Password456!'
        });
        assert.strictEqual(regB.status, 201);
        const cookieB = regB.cookie;

        // 3. Hatali Sifre -> 401
        const badLogin = await httpRequest(port, 'POST', '/api/auth/login', {
            email: 'emre@rotamoto.com', password: 'WrongPassword'
        });
        assert.strictEqual(badLogin.status, 401);

        // 4. Legacy SHA-256 -> Scrypt Otomatik Yukseltme
        const legLogin = await httpRequest(port, 'POST', '/api/auth/login', {
            email: 'legacy@rotamoto.com', password: '123'
        });
        assert.strictEqual(legLogin.status, 200);
        const upgradedUser = mockPool.store.users.find((u) => u.email === 'legacy@rotamoto.com');
        assert.ok(upgradedUser.password_hash.startsWith('scrypt$'), 'Eski SHA-256 otomatik scrypt hashine yukseltilmeli');

        // 5. Coklu Motosiklet Garaji + Bakim + Ekipman İzolasyonu
        const b1 = await httpRequest(port, 'POST', '/api/garage/bikes', {
            id: 'bike_mt07', model: 'Yamaha MT-07', category: 'touring-chopper', year: 2022,
            engine: '689 cc', currentKm: 12400, oilDate: '2026-08-10', oilKm: 11000, oilBrand: 'Yamalube',
            majorDate: '2026-01-15', majorKm: 10000, majorWork: 'Zincir & Buji',
            gearDetails: { helmet: { brand: 'AGV', model: 'Pista GP RR', purchaseDate: '2025-05-01', photo: '' } }
        }, cookieA);
        assert.strictEqual(b1.status, 201);

        const b2 = await httpRequest(port, 'POST', '/api/garage/bikes', {
            id: 'bike_cbr650r', model: 'Honda CBR 650R', category: 'racing', year: 2024,
            engine: '649 cc', currentKm: 6420, oilDate: '2026-09-18', oilKm: 5000, oilBrand: 'Motul 300V',
            gearDetails: { helmet: { brand: 'Shoei', model: 'X-SPR Pro', purchaseDate: '2026-02-10', photo: '' } }
        }, cookieA);
        assert.strictEqual(b2.status, 201);
        assert.strictEqual(b2.json.bikes.length, 2);

        const mt = b2.json.bikes.find((x) => x.id === 'bike_mt07');
        const cbr = b2.json.bikes.find((x) => x.id === 'bike_cbr650r');
        assert.strictEqual(mt.currentKm, 12400);
        assert.strictEqual(cbr.currentKm, 6420);
        assert.strictEqual(mt.gearDetails.helmet.brand, 'AGV');
        assert.strictEqual(cbr.gearDetails.helmet.brand, 'Shoei');

        // 6. Owner Izolasyonu (User B, User A'nin motoruna erisememeli / admin endpoint'i cagiramamali)
        const unauth = await httpRequest(port, 'GET', '/api/garage/bikes');
        assert.strictEqual(unauth.status, 401);

        const idorEdit = await httpRequest(port, 'PUT', '/api/garage/bikes/bike_mt07', { model: 'Hacked' }, cookieB);
        assert.strictEqual(idorEdit.status, 403);

        const idorDelete = await httpRequest(port, 'DELETE', '/api/garage/bikes/bike_mt07', null, cookieB);
        assert.strictEqual(idorDelete.status, 403);

        const userBAdmin = await httpRequest(port, 'GET', '/api/admin/overview', null, cookieB);
        assert.strictEqual(userBAdmin.status, 403);

        // 7. Rota Olusturma (pending), GPX Indirme & Admin Onay Akisi
        const crRoute = await httpRequest(port, 'POST', '/api/routes', {
            id: 'route_userA_test',
            title: 'Bolu Yedigöller Tırmanışı',
            region: 'Karadeniz',
            distanceKm: 92,
            coordinates: [[40.94, 31.74], [40.95, 31.75]],
            status: 'approved' // Sahte onay denemesi - sunucu zorla pending yapmali!
        }, cookieA);
        assert.strictEqual(crRoute.status, 201);
        assert.strictEqual(crRoute.json.route.status, 'pending', 'Normal kullanici rotasini otomatik approved yapamamali');

        const anonRoutes = await httpRequest(port, 'GET', '/api/routes');
        assert.ok(!anonRoutes.json.routes.some((r) => r.id === 'route_userA_test'), 'Onaysiz rota ziyaretcilere gorunmemeli');

        const adminLogin = await httpRequest(port, 'POST', '/api/auth/login', {
            email: 'admin@rotamoto.com', password: 'AdminStrong99!'
        });
        assert.strictEqual(adminLogin.status, 200);
        const cookieAdmin = adminLogin.cookie;

        const adminOverview = await httpRequest(port, 'GET', '/api/admin/overview', null, cookieAdmin);
        assert.strictEqual(adminOverview.status, 200);

        // 7b. Sponsor & Reklam Sistemi API Testi (Aktif, Tarih Gecerliligi, Pasife Alma & Ozel Alan Gizliligi)
        const spUnauthorized = await httpRequest(port, 'POST', '/api/admin/sponsors', { name: 'Sahte Sponsor' }, cookieA);
        assert.strictEqual(spUnauthorized.status, 403, 'Normal kullanici sponsor olusturamamali');

        const todayStr = new Date().toISOString().slice(0, 10);
        const spHero = await httpRequest(port, 'POST', '/api/admin/sponsors', {
            id: 'sp_test_hero',
            name: 'Motul Türkiye',
            category: 'Yağ & Bakım',
            contact: 'Gizli Kisi',
            email: 'gizli@motul.test',
            slot: 'Ana Sayfa Hero Banner',
            budget: 50000,
            startDate: todayStr,
            endDate: '2099-12-31',
            url: 'https://www.motul.com',
            description: 'Açık kampanya açıklaması',
            notes: 'Gizli yonetim notu',
            status: 'active',
            targetCategory: 'mountain'
        }, cookieAdmin);
        assert.strictEqual(spHero.status, 201);

        const spExpired = await httpRequest(port, 'POST', '/api/admin/sponsors', {
            id: 'sp_test_expired',
            name: 'Süresi Dolmuş Reklam',
            slot: 'Ana Sayfa Hero Banner',
            startDate: '2020-01-01',
            endDate: '2024-01-01',
            status: 'active'
        }, cookieAdmin);
        assert.strictEqual(spExpired.status, 201);

        const pubSponsors1 = await httpRequest(port, 'GET', '/api/sponsors');
        assert.strictEqual(pubSponsors1.status, 200);
        assert.ok(pubSponsors1.json.sponsors.some((s) => s.id === 'sp_test_hero'), 'Aktif ve gecerli sponsor public API de gorunmeli');
        assert.ok(!pubSponsors1.json.sponsors.some((s) => s.id === 'sp_test_expired'), 'Suresi dolmus sponsor public API de gorunmemeli');
        const pubMotul = pubSponsors1.json.sponsors.find((s) => s.id === 'sp_test_hero');
        assert.strictEqual(pubMotul.contact, undefined, 'Public sponsor yanitinda contact bilgisi gizlenmeli');
        assert.strictEqual(pubMotul.email, undefined, 'Public sponsor yanitinda email bilgisi gizlenmeli');
        assert.strictEqual(pubMotul.budget, undefined, 'Public sponsor yanitinda budget bilgisi gizlenmeli');
        assert.strictEqual(pubMotul.notes, undefined, 'Public sponsor yanitinda ozel notlar gizlenmeli');
        assert.strictEqual(pubMotul.description, 'Açık kampanya açıklaması', 'Public sponsor yanitinda acik kampanya aciklamasi yer almali');
        assert.strictEqual(pubMotul.isSeed, undefined, 'Public sponsor yanitinda yonetim isSeed bilgisi gizlenmeli');
        assert.strictEqual(pubMotul.startDate, undefined, 'Public sponsor yanitinda kampanya baslangic tarihi gizlenmeli');
        assert.strictEqual(pubMotul.endDate, undefined, 'Public sponsor yanitinda kampanya bitis tarihi gizlenmeli');
        assert.strictEqual(pubMotul.createdAt, undefined, 'Public sponsor yanitinda createdAt gizlenmeli');

        const spPause = await httpRequest(port, 'PUT', '/api/admin/sponsors/sp_test_hero/status', { status: 'inactive' }, cookieAdmin);
        assert.strictEqual(spPause.status, 200);
        const pubSponsors2 = await httpRequest(port, 'GET', '/api/sponsors');
        assert.ok(!pubSponsors2.json.sponsors.some((s) => s.id === 'sp_test_hero'), 'Pasif sponsor public API de gorunmemeli');

        const spDel1 = await httpRequest(port, 'DELETE', '/api/admin/sponsors/sp_test_hero', null, cookieAdmin);
        const spDel2 = await httpRequest(port, 'DELETE', '/api/admin/sponsors/sp_test_expired', null, cookieAdmin);
        assert.strictEqual(spDel1.status, 200);
        assert.strictEqual(spDel2.status, 200);

        const appr = await httpRequest(port, 'POST', '/api/admin/routes/route_userA_test/approve', {}, cookieAdmin);
        assert.strictEqual(appr.status, 200);
        assert.strictEqual(appr.json.route.status, 'approved');

        const gpxRes = await httpRequest(port, 'GET', '/api/routes/route_userA_test/gpx');
        assert.strictEqual(gpxRes.status, 200);
        assert.ok(gpxRes.headers['content-type'].includes('application/gpx+xml'));
        assert.ok(gpxRes.text.includes('xsi:schemaLocation="http://www.topografix.com/GPX/1/1'));
        assert.ok(gpxRes.text.includes('<trkpt lat="40.940000" lon="31.740000"/>'));

        // 8. Favori, Surus Logu + XP + Rozet & Ekip & Destek Bileti Izolasyonu
        const favRes = await httpRequest(port, 'POST', '/api/routes/mudanya-tirilye-naked/favorite', {}, cookieA);
        assert.strictEqual(favRes.status, 200);
        assert.strictEqual(favRes.json.saved, true);

        const rideRes = await httpRequest(port, 'POST', '/api/ride-logs', {
            routeId: 'mudanya-tirilye-naked',
            durationMinutes: 65,
            bikeModel: 'Honda CBR 650R',
            notes: 'Sahil rüzgarı harikaydı'
        }, cookieA);
        assert.strictEqual(rideRes.status, 201);
        assert.ok(rideRes.json.user.points > 0, 'Surus sonrasi sunucu XP eklemeli');
        assert.strictEqual(mockPool.store.xp_events.length, 1);

        const crewRes = await httpRequest(port, 'POST', '/api/crews', {
            name: 'Anadolu Viraj Ekibi', city: 'İstanbul', category: 'mixed'
        }, cookieA);
        assert.strictEqual(crewRes.status, 201);
        const crewId = crewRes.json.crew.id;

        const joinB = await httpRequest(port, 'POST', `/api/crews/${crewId}/join`, {}, cookieB);
        assert.strictEqual(joinB.status, 200);
        assert.strictEqual(joinB.json.crew.members.length, 2);

        const ticketA = await httpRequest(port, 'POST', '/api/tickets', {
            subject: 'GPX yardımı', message: 'Cihazıma aktarım nasıl yapılır?'
        }, cookieA);
        assert.strictEqual(ticketA.status, 201);

        const ticketsB = await httpRequest(port, 'GET', '/api/tickets', null, cookieB);
        assert.strictEqual(ticketsB.json.tickets.length, 0, 'Kullanici B baskasinin destek biletini gormemeli');

        // 9. Guvenli & Tekrarlanabilir (Idempotent) localStorage Migration Testi
        const mig1 = await httpRequest(port, 'POST', '/api/migrate-localstorage', {
            bikes: [{ id: 'bike_legacy_1', model: 'Suzuki SV650', currentKm: 8800, oilKm: 7500 }],
            savedRoutes: ['mudanya-tirilye-naked'],
            rideLogs: [{ id: 'old_log_99', routeId: 'mudanya-tirilye-naked', durationMinutes: 45, pointsEarned: 90 }]
        }, cookieA);
        assert.strictEqual(mig1.status, 200);
        assert.strictEqual(mig1.json.summary.migratedBikes, 1);
        assert.strictEqual(mig1.json.summary.migratedLogs, 1);

        // Tekrar calistirma cift log olusturmamali
        const mig2 = await httpRequest(port, 'POST', '/api/migrate-localstorage', {
            bikes: [{ id: 'bike_legacy_1', model: 'Suzuki SV650', currentKm: 8800, oilKm: 7500 }],
            savedRoutes: ['mudanya-tirilye-naked'],
            rideLogs: [{ id: 'old_log_99', routeId: 'mudanya-tirilye-naked', durationMinutes: 45, pointsEarned: 90 }]
        }, cookieA);
        assert.strictEqual(mig2.status, 200);
        assert.strictEqual(mig2.json.summary.migratedLogs, 0);

        // 10. Cikis Testi
        const outRes = await httpRequest(port, 'POST', '/api/auth/logout', {}, cookieA);
        assert.strictEqual(outRes.status, 200);
        const afterOut = await httpRequest(port, 'GET', '/api/auth/me', null, cookieA);
        assert.strictEqual(afterOut.json.user, null);

        // Scrypt password verification sanity
        const ver = verifyPasswordHash('Password123!', dbUserA.password_hash);
        assert.strictEqual(ver.valid, true);
        assert.strictEqual(ver.needsUpgrade, false);

        console.log('[Test] TUM BACKEND, GUVENLIK, RBAC, XP, GARAJ VE MIGRATION TESTLERI BASARIYLA GECTI! (10/10)');
    } finally {
        server.close();
    }
}

runTests().catch((err) => {
    console.error('[Test HATA]', err);
    process.exit(1);
});
