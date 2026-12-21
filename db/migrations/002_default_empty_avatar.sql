-- Yeni oluşturulan kullanıcı hesaplarında varsayılan profil fotoğrafı boş bırakılır;
-- arayüz tema durumuna göre açık/koyu varsayılan siluet avatarı gösterir.
ALTER TABLE users ALTER COLUMN avatar_url SET DEFAULT '';
