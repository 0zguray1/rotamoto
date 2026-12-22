# RotaMoto

**RotaMoto**, motosiklet tutkunları için geliştirilmiş tam kapsamlı rota keşif, GPX dışa aktarma, çoklu motosiklet garajı, bakım takibi, sürücü ekipman yönetimi, sürüş ekipleri ve yönetim paneli platformudur.

## Geliştirici & Sahiplik Bilgisi (Developer & Ownership)

- **Geliştirici / Author:** `0zguray` (`0zguray1`)
- **GitHub Deposu:** [https://github.com/0zguray1/rotamoto](https://github.com/0zguray1/rotamoto)
- **Telif & Haklar / Copyright:** © 2026 `0zguray` — RotaMoto. Tüm hakları saklıdır.

> Bu projenin tasarım, frontend, backend veritabanı mimarisi ve geliştirme süreci **0zguray (`0zguray1`)** tarafından oluşturulmuş ve Git commit geçmişiyle kayıt altına alınmıştır.

---

## Temel Özellikler

- **Motosiklet Rotaları & Harita:** MapLibre GL JS + OpenFreeMap (`Liberty` stili), OSRM tabanlı rota oluşturucu ve `.gpx` dışa aktarma
- **Çoklu Motosiklet Garajı & Bakım Takibi:** Kullanıcıya özel birden fazla motosiklet, yağ ve ağır bakım kayıtları, sürücü ekipmanları (kask, mont, eldiven, bot, interkom)
- **Topluluk & Gamification:** XP puanı, seviye, başarı rozetleri, rota puanlama/yorumlama, sürüş ekipleri ve destek talepleri
- **Admin Paneli:** Üye, rota onay/red, şikâyet, istatistik, destek talebi ve reklam/sponsor yönetimi (kampanya açıklaması ve admin özel notu ayrımı)
- **Çoklu Dil & Tema:** Türkçe / İngilizce dil desteği, Koyu & Açık tema uyumluluğu

---

## Teknoloji Yığını

- **Frontend:** HTML5, CSS3, Vanilla JavaScript, MapLibre GL JS + OpenFreeMap
- **Backend:** Node.js HTTP REST API (`server.js`, `backend/`)
- **Veritabanı:** PostgreSQL (`db/migrations/`)

---

## Hızlı Kurulum

1. `.env.example` dosyasını `.env` olarak kopyalayıp kendi veritabanı ve oturum anahtarı bilgilerinizi girin.
2. Bağımlılıkları yükleyin ve veritabanını hazırlayın:
   ```bash
   npm install
   npm run db:migrate
   npm run db:seed
   ```
3. Sunucuyu başlatın:
   ```bash
   npm start
   ```
4. Testleri çalıştırın:
   ```bash
   npm run test:backend
   ```

Detaylı PostgreSQL ve ortam kurulumu için [KURULUM-REHBERI.md](KURULUM-REHBERI.md) dosyasına bakabilirsiniz.
