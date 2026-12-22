-- Sponsorlar tablosuna logo, banner ve alan hedefleme (rota, kategori, harita koordinatı) sütunları eklenir.
ALTER TABLE sponsors ADD COLUMN IF NOT EXISTS logo_url TEXT DEFAULT '';
ALTER TABLE sponsors ADD COLUMN IF NOT EXISTS banner_url TEXT DEFAULT '';
ALTER TABLE sponsors ADD COLUMN IF NOT EXISTS target_route_id VARCHAR(100) DEFAULT '';
ALTER TABLE sponsors ADD COLUMN IF NOT EXISTS target_pitstop_name VARCHAR(160) DEFAULT '';
ALTER TABLE sponsors ADD COLUMN IF NOT EXISTS target_category VARCHAR(80) DEFAULT '';
ALTER TABLE sponsors ADD COLUMN IF NOT EXISTS lat NUMERIC(9,6);
ALTER TABLE sponsors ADD COLUMN IF NOT EXISTS lng NUMERIC(9,6);
ALTER TABLE sponsors ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_sponsors_status_slot ON sponsors (status, slot);
