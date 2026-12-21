-- RotaMoto PostgreSQL Schema Migration 001
-- Tüm tablolar, ilişkiler, kısıtlamalar ve indeksler (gerçek ve test verileri is_seed ile ayrılır)

CREATE TABLE IF NOT EXISTS schema_migrations (
    version VARCHAR(64) PRIMARY KEY,
    applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1. Kullanıcılar & Roller
CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(80) PRIMARY KEY,
    username VARCHAR(120) NOT NULL,
    first_name VARCHAR(80),
    last_name VARCHAR(80),
    email VARCHAR(190) NOT NULL UNIQUE,
    password_hash TEXT,
    role VARCHAR(20) NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
    status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'suspended')),
    avatar_url TEXT NOT NULL DEFAULT 'assets/img_naked_coast.jpg',
    bike_model VARCHAR(160) DEFAULT '',
    bike_category VARCHAR(60) DEFAULT 'touring-chopper',
    points INTEGER NOT NULL DEFAULT 0 CHECK (points >= 0),
    badges JSONB NOT NULL DEFAULT '["🏁 Yeni Sürücü"]'::jsonb,
    joined_label VARCHAR(80) DEFAULT '',
    is_seed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_email_lower ON users (LOWER(email));
CREATE INDEX IF NOT EXISTS idx_users_role ON users (role);

-- 2. Güvenli Sunucu Oturumları (HttpOnly cookie -> SHA-256 token_hash)
CREATE TABLE IF NOT EXISTS sessions (
    token_hash VARCHAR(64) PRIMARY KEY,
    user_id VARCHAR(80) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TIMESTAMPTZ NOT NULL,
    user_agent TEXT DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions (user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions (expires_at);

-- 3. Çoklu Motosiklet Garajı
CREATE TABLE IF NOT EXISTS motorcycles (
    id VARCHAR(80) PRIMARY KEY,
    user_id VARCHAR(80) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    model VARCHAR(160) NOT NULL,
    category VARCHAR(60) NOT NULL DEFAULT 'touring-chopper',
    year INTEGER CHECK (year IS NULL OR (year >= 1950 AND year <= 2100)),
    engine VARCHAR(120) DEFAULT '',
    plate VARCHAR(60) DEFAULT '',
    bike_photo TEXT DEFAULT '',
    current_km INTEGER NOT NULL DEFAULT 0 CHECK (current_km >= 0),
    is_active BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_motorcycles_user_id ON motorcycles (user_id);

-- 4. Bakım Kayıtları (Motosiklete özel yağ ve ağır bakım)
CREATE TABLE IF NOT EXISTS maintenance_records (
    id VARCHAR(96) PRIMARY KEY,
    motorcycle_id VARCHAR(80) NOT NULL REFERENCES motorcycles(id) ON DELETE CASCADE,
    user_id VARCHAR(80) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    record_type VARCHAR(20) NOT NULL CHECK (record_type IN ('oil', 'major')),
    performed_date VARCHAR(32) DEFAULT '',
    performed_km INTEGER NOT NULL DEFAULT 0 CHECK (performed_km >= 0),
    oil_brand VARCHAR(180) DEFAULT '',
    work_description TEXT DEFAULT '',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (motorcycle_id, record_type)
);

CREATE INDEX IF NOT EXISTS idx_maint_motorcycle_id ON maintenance_records (motorcycle_id);

-- 5. Sürücü Ekipmanları (Motosiklete ve kullanıcıya bağlı 5 kategori)
CREATE TABLE IF NOT EXISTS gear_items (
    id VARCHAR(96) PRIMARY KEY,
    motorcycle_id VARCHAR(80) NOT NULL REFERENCES motorcycles(id) ON DELETE CASCADE,
    user_id VARCHAR(80) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    gear_key VARCHAR(30) NOT NULL CHECK (gear_key IN ('helmet', 'jacket', 'gloves', 'boots', 'intercom')),
    brand VARCHAR(120) DEFAULT '',
    model VARCHAR(160) DEFAULT '',
    purchase_date VARCHAR(32) DEFAULT '',
    photo TEXT DEFAULT '',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (motorcycle_id, gear_key)
);

CREATE INDEX IF NOT EXISTS idx_gear_motorcycle_id ON gear_items (motorcycle_id);

-- 6. Rotalar & Koordinatlar
CREATE TABLE IF NOT EXISTS routes (
    id VARCHAR(100) PRIMARY KEY,
    author_id VARCHAR(80) REFERENCES users(id) ON DELETE SET NULL,
    author_name VARCHAR(120) DEFAULT 'RotaMoto',
    title VARCHAR(200) NOT NULL,
    title_en VARCHAR(200) DEFAULT '',
    tagline TEXT DEFAULT '',
    tagline_en TEXT DEFAULT '',
    region VARCHAR(100) DEFAULT 'Türkiye 🇹🇷',
    country VARCHAR(100) DEFAULT 'Türkiye 🇹🇷',
    country_en VARCHAR(100) DEFAULT 'Turkey 🇹🇷',
    bike_category VARCHAR(60) NOT NULL DEFAULT 'touring-chopper',
    bike_category_name VARCHAR(100) DEFAULT '🛵 Naked / Streetfighter',
    category VARCHAR(60) DEFAULT 'bol-viraj',
    difficulty VARCHAR(40) DEFAULT 'Orta',
    difficulty_en VARCHAR(40) DEFAULT 'Medium',
    social_tag VARCHAR(100) DEFAULT '',
    curvature_rating NUMERIC(4,2),
    turn_count INTEGER,
    terrain_type VARCHAR(160) DEFAULT '',
    terrain_type_en VARCHAR(160) DEFAULT '',
    asphalt_quality VARCHAR(80),
    distance_km NUMERIC(8,2) NOT NULL DEFAULT 0 CHECK (distance_km >= 0),
    estimated_duration VARCHAR(60) DEFAULT '',
    elevation_min INTEGER,
    elevation_max INTEGER,
    elevation_gain INTEGER,
    start_point VARCHAR(160) DEFAULT '',
    end_point VARCHAR(160) DEFAULT '',
    recommended_bikes JSONB NOT NULL DEFAULT '[]'::jsonb,
    image TEXT DEFAULT 'assets/img_naked_coast.jpg',
    gallery JSONB NOT NULL DEFAULT '[]'::jsonb,
    caution_note TEXT DEFAULT '',
    caution_note_en TEXT DEFAULT '',
    weather JSONB,
    coordinates JSONB NOT NULL DEFAULT '[]'::jsonb,
    waypoints JSONB NOT NULL DEFAULT '[]'::jsonb,
    pitstops JSONB NOT NULL DEFAULT '[]'::jsonb,
    elevation_profile JSONB NOT NULL DEFAULT '[]'::jsonb,
    road_source VARCHAR(20) NOT NULL DEFAULT 'osrm' CHECK (road_source IN ('osrm', 'direct', 'gpx', 'curated')),
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    rejection_reason TEXT DEFAULT '',
    views_count INTEGER NOT NULL DEFAULT 0 CHECK (views_count >= 0),
    saves_count INTEGER NOT NULL DEFAULT 0 CHECK (saves_count >= 0),
    uses_count INTEGER NOT NULL DEFAULT 0 CHECK (uses_count >= 0),
    is_seed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_routes_status ON routes (status);
CREATE INDEX IF NOT EXISTS idx_routes_bike_category ON routes (bike_category);
CREATE INDEX IF NOT EXISTS idx_routes_author_id ON routes (author_id);

-- 7. GPX Dosyaları (Rota ile 1-1 ilişkili)
CREATE TABLE IF NOT EXISTS gpx_files (
    id VARCHAR(110) PRIMARY KEY,
    route_id VARCHAR(100) NOT NULL UNIQUE REFERENCES routes(id) ON DELETE CASCADE,
    user_id VARCHAR(80) REFERENCES users(id) ON DELETE SET NULL,
    filename VARCHAR(180) NOT NULL,
    gpx_xml TEXT NOT NULL,
    points_count INTEGER NOT NULL DEFAULT 0 CHECK (points_count >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Favori Rotalar
CREATE TABLE IF NOT EXISTS route_favorites (
    user_id VARCHAR(80) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    route_id VARCHAR(100) NOT NULL REFERENCES routes(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, route_id)
);

-- 9. Sürüş Geçmişi (Ride Logs)
CREATE TABLE IF NOT EXISTS ride_logs (
    id VARCHAR(96) PRIMARY KEY,
    route_id VARCHAR(100) NOT NULL REFERENCES routes(id) ON DELETE CASCADE,
    user_id VARCHAR(80) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    user_name VARCHAR(120) NOT NULL,
    bike_model VARCHAR(160) DEFAULT '',
    duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0 AND duration_minutes <= 2880),
    duration_formatted VARCHAR(60) NOT NULL,
    ride_date_label VARCHAR(80) NOT NULL,
    notes TEXT DEFAULT '',
    points_earned INTEGER NOT NULL DEFAULT 0 CHECK (points_earned >= 0),
    is_seed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ride_logs_user_id ON ride_logs (user_id);
CREATE INDEX IF NOT EXISTS idx_ride_logs_route_id ON ride_logs (route_id);

-- 10. XP & Başarı İşlem Defteri (Denetim İzli XP Geçmişi)
CREATE TABLE IF NOT EXISTS xp_events (
    id VARCHAR(96) PRIMARY KEY,
    user_id VARCHAR(80) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    ride_log_id VARCHAR(96) REFERENCES ride_logs(id) ON DELETE SET NULL,
    delta_xp INTEGER NOT NULL,
    reason VARCHAR(160) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_xp_events_user_id ON xp_events (user_id);

-- 11. Sürüş Ekipleri & Üyelikler
CREATE TABLE IF NOT EXISTS crews (
    id VARCHAR(96) PRIMARY KEY,
    name VARCHAR(160) NOT NULL,
    tag VARCHAR(16) NOT NULL,
    category VARCHAR(80) NOT NULL DEFAULT 'Naked / Streetfighter',
    city VARCHAR(80) NOT NULL DEFAULT 'İstanbul',
    motto TEXT DEFAULT '',
    description TEXT DEFAULT '',
    captain_user_id VARCHAR(80) REFERENCES users(id) ON DELETE SET NULL,
    captain_name VARCHAR(120) NOT NULL,
    captain_email VARCHAR(190) NOT NULL,
    captain_bike VARCHAR(120) DEFAULT '',
    color VARCHAR(32) DEFAULT '#FF8A00',
    icon VARCHAR(60) DEFAULT 'fa-motorcycle',
    join_type VARCHAR(20) NOT NULL DEFAULT 'open' CHECK (join_type IN ('open', 'approval', 'private')),
    max_members INTEGER NOT NULL DEFAULT 25 CHECK (max_members >= 2 AND max_members <= 500),
    events JSONB NOT NULL DEFAULT '[]'::jsonb,
    routes_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
    is_seed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS crew_members (
    crew_id VARCHAR(96) NOT NULL REFERENCES crews(id) ON DELETE CASCADE,
    user_id VARCHAR(80) REFERENCES users(id) ON DELETE SET NULL,
    member_name VARCHAR(120) NOT NULL,
    member_email VARCHAR(190) NOT NULL,
    role VARCHAR(40) NOT NULL DEFAULT 'Üye',
    bike VARCHAR(120) DEFAULT '',
    points INTEGER NOT NULL DEFAULT 0,
    joined_date VARCHAR(60) DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (crew_id, member_email)
);

-- 12. Yorumlar ve Puanlar (Rota & Mola Noktaları)
CREATE TABLE IF NOT EXISTS reviews (
    id VARCHAR(96) PRIMARY KEY,
    route_id VARCHAR(100) NOT NULL REFERENCES routes(id) ON DELETE CASCADE,
    user_id VARCHAR(80) REFERENCES users(id) ON DELETE SET NULL,
    target_type VARCHAR(20) NOT NULL CHECK (target_type IN ('route', 'pitstop')),
    pitstop_index INTEGER CHECK (pitstop_index IS NULL OR pitstop_index >= 0),
    user_name VARCHAR(120) NOT NULL,
    bike VARCHAR(120) DEFAULT '',
    rating NUMERIC(3,1) NOT NULL CHECK (rating >= 0.5 AND rating <= 10.0),
    comment TEXT NOT NULL,
    comment_en TEXT DEFAULT '',
    date_label VARCHAR(80) DEFAULT '',
    is_seed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reviews_route_id ON reviews (route_id);

-- 13. Destek Talepleri (AI Asistan & Yönetim Paneli)
CREATE TABLE IF NOT EXISTS support_tickets (
    id VARCHAR(64) PRIMARY KEY,
    user_id VARCHAR(80) REFERENCES users(id) ON DELETE SET NULL,
    user_name VARCHAR(120) NOT NULL,
    user_email VARCHAR(190) NOT NULL,
    category VARCHAR(80) NOT NULL DEFAULT 'Teknik Sorun',
    subject VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    priority VARCHAR(30) NOT NULL DEFAULT 'Normal',
    status VARCHAR(30) NOT NULL DEFAULT 'Açık' CHECK (status IN ('Açık', 'Yanıtlandı', 'Çözüldü')),
    admin_reply TEXT,
    replied_at VARCHAR(60),
    is_seed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tickets_user_id ON support_tickets (user_id);
CREATE INDEX IF NOT EXISTS idx_tickets_status ON support_tickets (status);

-- 14. Reklam Veren Firmalar & Sponsorlar
CREATE TABLE IF NOT EXISTS sponsors (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(160) NOT NULL,
    category VARCHAR(80) DEFAULT '',
    contact VARCHAR(120) DEFAULT '',
    email VARCHAR(190) DEFAULT '',
    slot VARCHAR(80) DEFAULT '',
    budget NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (budget >= 0),
    start_date VARCHAR(32) DEFAULT '',
    end_date VARCHAR(32) DEFAULT '',
    url TEXT DEFAULT '',
    notes TEXT DEFAULT '',
    status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
    is_seed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
