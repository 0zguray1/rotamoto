-- Gerçek kullanıcıların otomatik atanmış eski motosiklet varsayılan avatarlarını temizler
-- (kullanıcıların kendi yüklediği fotoğraflara ve demo hesaplara dokunmaz).
UPDATE users
SET avatar_url = ''
WHERE is_seed = FALSE
  AND avatar_url IN (
    'assets/img_naked_coast.jpg',
    'assets/img_racing_mountain.jpg',
    'assets/img_cross_enduro.jpg',
    'assets/img_adventure_rain.jpg'
  );
