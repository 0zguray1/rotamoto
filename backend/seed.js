// Developed by 0zguray
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { withTransaction, checkDbHealth } = require('./db');
const { hashPasswordScrypt } = require('./crypto');

function loadCuratedMockRoutes() {
    const filePath = path.resolve(__dirname, '..', 'public', 'js', 'mock-data.js');
    const code = fs.readFileSync(filePath, 'utf8');
    const ctx = {
        window: {},
        localStorage: { getItem: () => null, setItem: () => {} },
        currentLang: 'tr'
    };
    vm.runInNewContext(code + '; this.__MOCK_ROUTES = typeof MOCK_ROUTES !== "undefined" ? MOCK_ROUTES : [];', ctx);
    return ctx.__MOCK_ROUTES || [];
}

function buildGpxXmlForRoute(route) {
    const title = route.title || route.id;
    const desc = route.tagline || '';
    const esc = (s) => String(s || '').replace(/[<>&'"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c]));
    const cleanCoords = (Array.isArray(route.coordinates) ? route.coordinates : [])
        .map(c => Array.isArray(c) && c.length >= 2 ? [Number(c[0]), Number(c[1])] : null)
        .filter(c => c && Number.isFinite(c[0]) && Number.isFinite(c[1]) && c[0] >= -90 && c[0] <= 90 && c[1] >= -180 && c[1] <= 180);

    const wpts = [];
    if (cleanCoords.length > 0) {
        wpts.push({ lat: cleanCoords[0][0], lon: cleanCoords[0][1], name: `${title} - Başlangıç`, desc: route.startPoint || '' });
    }
    if (Array.isArray(route.pitstops)) {
        route.pitstops.forEach((p, idx) => {
            const plat = Number(p && p.lat);
            const plng = Number(p && p.lng);
            if (Number.isFinite(plat) && Number.isFinite(plng)) {
                wpts.push({ lat: plat, lon: plng, name: (p.title || `Durak ${idx + 1}`), desc: p.desc || '' });
            }
        });
    }
    if (cleanCoords.length > 1) {
        const last = cleanCoords[cleanCoords.length - 1];
        wpts.push({ lat: last[0], lon: last[1], name: `${title} - Bitiş`, desc: route.endPoint || '' });
    }

    const wptXml = wpts.map(w => `  <wpt lat="${w.lat.toFixed(6)}" lon="${w.lon.toFixed(6)}">\n    <name>${esc(w.name)}</name>${w.desc ? `\n    <desc>${esc(w.desc)}</desc>` : ''}\n  </wpt>`).join('\n');
    const pts = cleanCoords
        .map(c => `      <trkpt lat="${c[0].toFixed(6)}" lon="${c[1].toFixed(6)}"/>`)
        .join('\n');
    const isoNow = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');

    return `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="RotaMoto" xmlns="http://www.topografix.com/GPX/1/1" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://www.topografix.com/GPX/1/1 http://www.topografix.com/GPX/1/1/gpx.xsd">\n  <metadata>\n    <name>${esc(title)}</name>\n    <desc>${esc(desc)}</desc>\n    <time>${isoNow}</time>\n  </metadata>\n${wptXml ? wptXml + '\n' : ''}  <trk>\n    <name>${esc(title)}</name>\n    <trkseg>\n${pts}\n    </trkseg>\n  </trk>\n</gpx>`;
}

async function seedDatabase() {
    const health = await checkDbHealth();
    if (!health.connected) {
        throw new Error(`PostgreSQL bağlantısı kurulamadı: ${health.reason}`);
    }

    const adminEmail = (process.env.SEED_ADMIN_EMAIL || '').trim().toLowerCase();
    const adminPass = process.env.SEED_ADMIN_PASSWORD || '';
    const seedDemo = String(process.env.SEED_DEMO_DATA || 'true').toLowerCase() === 'true';
    const routes = loadCuratedMockRoutes();

    await withTransaction(async (client) => {
        // 1. Yönetici hesabı (.env içinden okunur; gerçek şifre kod içinde tutulmaz)
        if (adminEmail && adminPass) {
            const adminHash = hashPasswordScrypt(adminPass);
            await client.query(`
                INSERT INTO users (id, username, first_name, last_name, email, password_hash, role, status, points, badges, joined_label, is_seed)
                VALUES ($1, $2, $3, $4, $5, $6, 'admin', 'active', 0, '["🛡️ Sistem Yöneticisi"]'::jsonb, '2026', FALSE)
                ON CONFLICT (email) DO UPDATE
                SET role = 'admin', password_hash = EXCLUDED.password_hash, status = 'active'
            `, ['u_admin_root', 'RotaMoto Admin', 'RotaMoto', 'Admin', adminEmail, adminHash]);
        }

        // 2. Sistem (curated) rotalarını her zaman güvenli upsert et (is_seed = FALSE çünkü bunlar platform katalog rotalarıdır)
        for (const r of routes) {
            await client.query(`
                INSERT INTO routes (
                    id, author_name, title, title_en, tagline, tagline_en, region, country, country_en,
                    bike_category, bike_category_name, category, difficulty, difficulty_en, social_tag,
                    curvature_rating, turn_count, terrain_type, terrain_type_en, asphalt_quality,
                    distance_km, estimated_duration, elevation_min, elevation_max, elevation_gain,
                    start_point, end_point, recommended_bikes, image, gallery, caution_note, caution_note_en,
                    weather, coordinates, waypoints, pitstops, elevation_profile, road_source, status, is_seed
                ) VALUES (
                    $1, 'RotaMoto', $2, $3, $4, $5, $6, $7, $8,
                    $9, $10, $11, $12, $13, $14,
                    $15, $16, $17, $18, $19,
                    $20, $21, $22, $23, $24,
                    $25, $26, $27::jsonb, $28, $29::jsonb, $30, $31,
                    $32::jsonb, $33::jsonb, $34::jsonb, $35::jsonb, $36::jsonb, 'curated', 'approved', FALSE
                )
                ON CONFLICT (id) DO NOTHING
            `, [
                r.id, r.title, r.titleEn || '', r.tagline || '', r.taglineEn || '',
                r.region || 'Türkiye 🇹🇷', r.country || 'Türkiye 🇹🇷', r.countryEn || 'Turkey 🇹🇷',
                r.bikeCategory || 'touring-chopper', r.bikeCategoryName || '🛵 Naked / Streetfighter',
                r.category || 'bol-viraj', r.difficulty || 'Orta', r.difficultyEn || 'Medium', r.socialTag || '',
                r.curvatureRating ?? null, r.turnCount ?? null, r.terrainType || '', r.terrainTypeEn || '', r.asphaltQuality || null,
                Number(r.distanceKm) || 0, r.estimatedDuration || '', r.elevationMin ?? null, r.elevationMax ?? null, r.elevationGain ?? null,
                r.startPoint || '', r.endPoint || '', JSON.stringify(r.recommendedBikes || []),
                r.image || 'assets/img_naked_coast.jpg', JSON.stringify(r.gallery || []),
                r.cautionNote || '', r.cautionNoteEn || '', r.weather ? JSON.stringify(r.weather) : null,
                JSON.stringify(r.coordinates || []), JSON.stringify(r.waypoints || []),
                JSON.stringify(r.pitstops || []), JSON.stringify(r.elevationProfile || [])
            ]);

            if (Array.isArray(r.coordinates) && r.coordinates.length >= 2) {
                const gpxXml = buildGpxXmlForRoute(r);
                await client.query(`
                    INSERT INTO gpx_files (id, route_id, filename, gpx_xml, points_count)
                    VALUES ($1, $2, $3, $4, $5)
                    ON CONFLICT (route_id) DO UPDATE
                    SET gpx_xml = EXCLUDED.gpx_xml, points_count = EXCLUDED.points_count, updated_at = NOW()
                `, [`gpx_${r.id}`, r.id, `${r.id}.gpx`, gpxXml, r.coordinates.length]);
            }

            if (Array.isArray(r.reviews)) {
                for (const rev of r.reviews) {
                    await client.query(`
                        INSERT INTO reviews (id, route_id, target_type, user_name, bike, rating, comment, comment_en, date_label, is_seed)
                        VALUES ($1, $2, 'route', $3, $4, $5, $6, $7, $8, TRUE)
                        ON CONFLICT (id) DO NOTHING
                    `, [rev.id, r.id, rev.userName, rev.bike || '', Number(rev.rating) || 8.0, rev.comment, rev.commentEn || '', rev.date || '']);
                }
            }
        }

        if (!seedDemo) return;

        // 3. Test/Demo Kullanıcılar (is_seed = TRUE ile gerçek hesaplardan tamamen ayrı)
        const demoPass = hashPasswordScrypt('123');
        const demoUsers = [
            ['u_can_rider', "Can 'Rider' Yılmaz", 'can@rotamoto.com', 'Yamaha MT-07', 'touring-chopper', 'assets/img_naked_coast.jpg', 840, ['🏁 Yeni Sürücü', '🛵 Viraj Avcısı', '☕ Mola Üstadı', '🏎️ Apex Ustası'], '15 Ocak 2026'],
            ['u_kaan_apex', "Kaan 'Apex' Yılmaz", 'kaan@rotamoto.com', 'Yamaha R1M', 'racing', 'assets/img_racing_mountain.jpg', 1350, ['🏁 Yeni Sürücü', '🏆 Pist Efsanesi', '⭐ 10+ Rota Fatihi'], '10 Şubat 2026'],
            ['u_selin_vlog', 'Selin Motovlog', 'selin@rotamoto.com', 'Kawasaki Z900', 'touring-chopper', 'assets/img_naked_coast.jpg', 620, ['🏁 Yeni Sürücü', '🛵 Viraj Avcısı', '☕ Mola Üstadı'], '01 Mart 2026'],
            ['u_tarkan_dirt', "Tarkan 'Dirt' Eren", 'tarkan@rotamoto.com', 'KTM 300 EXC', 'cross-enduro', 'assets/img_cross_enduro.jpg', 980, ['🏁 Yeni Sürücü', '🏔️ Dağ & Off-Road', '🏎️ Apex Ustası'], '20 Şubat 2026']
        ];
        for (const [id, username, email, bikeModel, bikeCat, avatar, pts, badges, joined] of demoUsers) {
            await client.query(`
                INSERT INTO users (id, username, email, password_hash, role, status, avatar_url, bike_model, bike_category, points, badges, joined_label, is_seed)
                VALUES ($1, $2, $3, $4, 'user', 'active', $5, $6, $7, $8, $9::jsonb, $10, TRUE)
                ON CONFLICT (id) DO NOTHING
            `, [id, username, email, demoPass, avatar, bikeModel, bikeCat, pts, JSON.stringify(badges), joined]);
        }

        // Demo Sürüş Kayıtları
        const demoLogs = [
            ['log_1', 'mudanya-tirilye-naked', 'u_can_rider', "Can 'Rider' Yılmaz", 'Yamaha MT-07', 62, '1 saat 02 dk', '26 Eylül 2026', "Mudanya virajlarında trafik rahattı, Tirilye'de çay molası harikaydı!", 145],
            ['log_2', 'mudanya-tirilye-naked', 'u_selin_vlog', 'Selin Motovlog', 'Kawasaki Z900', 68, '1 saat 08 dk', '24 Eylül 2026', 'Kamera kaydı alarak tatlı bir tempoda sürdüm.', 125],
            ['log_3', 'ucmakdere-virajlari', 'u_kaan_apex', "Kaan 'Apex' Yılmaz", 'Yamaha R1M', 58, '0 saat 58 dk', '25 Eylül 2026', 'Uçmakdere virajlarında asfalt tutuşu 10 numaraydı!', 240]
        ];
        for (const l of demoLogs) {
            await client.query(`
                INSERT INTO ride_logs (id, route_id, user_id, user_name, bike_model, duration_minutes, duration_formatted, ride_date_label, notes, points_earned, is_seed)
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, TRUE)
                ON CONFLICT (id) DO NOTHING
            `, l);
        }

        // Örnek Sponsorlar (is_seed = TRUE ile gerçek reklamlardan ayrılır; mevcut kayıtları ezmez)
        const demoSponsors = [
            [
                'sp_1',
                'Dainese Türkiye',
                'Motosiklet Ekipman & Kask',
                'Murat Can (0532 111 22 33)',
                'sponsor@dainese.tr',
                'Ana Sayfa Hero Banner',
                45000,
                '2026-11-01',
                '2027-05-01',
                'https://www.dainese.com',
                'Hero vitrin sponsorluğu ve RotaMoto üyelerine %15 ekipman indirimi.',
                'active',
                'assets/sponsors/dainese-logo.svg',
                'assets/racing_bike.jpg',
                '',
                '',
                '',
                null,
                null
            ],
            [
                'sp_2',
                'Motul Yağları & Bakım',
                'Motor Yağı & Bakım',
                'Selim Er (0542 333 44 55)',
                'partner@motul.com.tr',
                'Rota İçi Pitstop Sponsoru',
                32500,
                '2026-10-15',
                '2027-04-15',
                'https://www.motul.com',
                'Bursa Mudanya - Tirilye rotası pitstop noktalarında ücretsiz zincir bakım & yağ desteği.',
                'active',
                'assets/sponsors/motul-logo.svg',
                'assets/biker_pitstop.jpg',
                'mudanya-tirilye-naked',
                'Tirilye Sahil Çay Bahçesi',
                '',
                null,
                null
            ],
            [
                'sp_3',
                'Sena Bluetooth İnterkom',
                'İnterkom & Teknoloji',
                'Zeynep Aydın (0505 555 66 77)',
                'info@sena-turkiye.com',
                'Harita Sponsor İğnesi',
                28000,
                '2026-10-01',
                '2027-03-31',
                'https://www.sena.com',
                'Bursa & Marmara mola noktasında Mesh interkom demo ve test merkezi.',
                'active',
                'assets/sponsors/sena-logo.svg',
                '',
                '',
                '',
                '',
                40.3754,
                28.8823
            ],
            [
                'sp_4',
                'Pirelli Moto Türkiye',
                'Lastik & Jant',
                'Burak Yıldız (0533 777 88 99)',
                'iletisim@pirelli.com.tr',
                'Ana Sayfa Hero Banner',
                38000,
                '2026-09-01',
                '2027-06-01',
                'https://www.pirelli.com',
                'Diablo Rosso IV yüksek performans motosiklet lastiği kampanyası.',
                'active',
                'assets/sponsors/pirelli-logo.svg',
                'assets/img_racing_mountain.jpg',
                '',
                '',
                '',
                null,
                null
            ]
        ];
        for (const sp of demoSponsors) {
            await client.query(`
                INSERT INTO sponsors (
                    id, name, category, contact, email, slot, budget, start_date, end_date, url, notes, status,
                    logo_url, banner_url, target_route_id, target_pitstop_name, target_category, lat, lng, public_description, is_seed
                ) VALUES (
                    $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12,
                    $13, $14, $15, $16, $17, $18, $19, $11, TRUE
                )
                ON CONFLICT (id) DO NOTHING
            `, sp);
        }
    });
}

if (require.main === module) {
    seedDatabase()
        .then(() => {
            console.log('✅ RotaMoto veritabanı seed işlemi tamamlandı.');
            process.exit(0);
        })
        .catch((err) => {
            console.error('❌ Seed hatası:', err.message);
            process.exit(1);
        });
}

module.exports = { seedDatabase, buildGpxXmlForRoute, loadCuratedMockRoutes };
