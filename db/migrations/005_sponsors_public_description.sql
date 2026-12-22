-- Halka açık reklam açıklaması (banner/haritada gösterilir) ile yönetici özel notunu (notes) ayırır
ALTER TABLE sponsors
    ADD COLUMN IF NOT EXISTS public_description TEXT NOT NULL DEFAULT '';
