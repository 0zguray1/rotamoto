# RotaMoto

<p align="center">
  <strong>Türkiye ve Avrupa’nın Motosiklet Rotaları, Çoklu Garaj, Bakım Takibi ve Sürüş Topluluğu Platformu</strong><br/>
  <em>Motorcycle Routes, Multi-Bike Garage, Maintenance Tracking & Rider Community Platform</em>
</p>

<p align="center">
  <a href="#-türkçe-dokümantasyon">🇹🇷 Türkçe Dokümantasyon</a> •
  <a href="#-english-documentation">🇬🇧 English Documentation</a> •
  <a href="README.en.md">📄 English Only (README.en.md)</a> •
  <a href="KURULUM-REHBERI.md">⚙️ Detaylı Kurulum (TR)</a>
</p>

---

## © Geliştirici & Sahiplik Kaydı / Developer & Ownership Record

| Alan / Field | Bilgi / Details |
| :--- | :--- |
| **Proje / Project** | **RotaMoto** |
| **Geliştirici / Developer & Author** | **0zguray** (`0zguray1`) |
| **GitHub Deposu / Repository** | [https://github.com/0zguray1/rotamoto](https://github.com/0zguray1/rotamoto) |
| **Sahiplik Kanıtı / Ownership Verification** | Git commit geçmişi (`0zguray1 <0zguray1@users.noreply.github.com>`), `package.json` yazar metadata kaydı ve kaynak dosya başlıkları (`HTML`, `CSS`, `JS`) |
| **Telif Hakkı / Copyright** | © 2026 **0zguray** — RotaMoto. Tüm hakları saklıdır / All rights reserved. |

> **TR:** Bu projenin tasarım dili, ön yüz bileşenleri, Node.js REST API mimarisi, PostgreSQL veritabanı şeması ve migration yapısı **0zguray (`0zguray1`)** tarafından geliştirilmiştir ve Git commit geçmişiyle kalıcı olarak kayıt altındadır.  
> **EN:** The design system, frontend components, Node.js REST API architecture, PostgreSQL database schema, and migration pipeline of this project were built by **0zguray (`0zguray1`)** and are permanently recorded in the Git commit history.

---

## 🇹🇷 Türkçe Dokümantasyon

### Öne Çıkan Özellikler
- **Motosiklet Rotaları & İnteraktif Harita:** MapLibre GL JS + OpenFreeMap (`Liberty` harita stili), kategori/motor tipi bazlı filtreleme, OSRM tabanlı rota çizici ve `.gpx` dışa aktarma (`application/gpx+xml`).
- **Çoklu Motosiklet Garajı & Bakım Takibi:** Kullanıcı başına birden fazla motosiklet ekleme, aktif motosiklet seçimi, yağ ve ağır bakım geçmişi, yaklaşan bakım kilometre takibi.
- **Sürücü Ekipmanları Yönetimi:** Kask, mont, eldiven, bot ve interkom ekipmanları için marka, model, satın alma tarihi ve fotoğraf yükleme.
- **Topluluk & Gamification:** Sürüş logları, XP puanı ve seviye ilerlemesi, başarı rozetleri, rota yorum ve puanlama, sürüş ekipleri ve destek talepleri.
- **Sponsor & Reklam Yönetimi:** Hero banner 5 saniyelik otomatik slayt, kategori/rota/harita sponsor hedeflemesi, yayın tarihi aralığı doğrulaması, kamuya açık kampanya açıklaması (`description`) ile yalnızca adminlere özel yönetim notu (`notes`) ayrımı.
- **Yönetim Paneli (Admin):** Üye yönetimi, kullanıcı rotaları onay/ret süreci, şikâyet ve destek talepleri, sistem/veritabanı sağlık durumu (`/api/health`) ve sponsor yönetimi.
- **Çoklu Dil & Tema:** Tüm sayfalarda eksiksiz Türkçe / İngilizce dil geçişi ve Koyu / Açık tema desteği.

### Proje Yapısı
```text
ROTOMOTO/
├── server.js               # Node.js HTTP sunucusu ve statik dosya servisi
├── backend/
│   ├── api.js              # REST API uç noktaları, yetkilendirme ve iş kuralları
│   ├── crypto.js           # scrypt parola hashleme ve oturum/token güvenliği
│   ├── db.js               # PostgreSQL bağlantı havuzu ve sağlık sorguları
│   ├── migrate.js          # Sıralı SQL migration yürütücüsü
│   ├── seed.js             # Başlangıç verileri ve admin/demo tanımları
│   └── test_backend.js     # Otomatik API, güvenlik ve migration test paketi
├── db/migrations/          # 001..005 PostgreSQL şema migration dosyaları
├── public/                 # Tüm web arayüzü (index.html, profile.html, admin.html, css/, js/, assets/)
├── docker-compose.yml      # Yerel PostgreSQL Docker yapılandırması
├── .env.example            # Ortam değişkenleri şablonu
├── KURULUM-REHBERI.md      # Ayrıntılı Türkçe kurulum ve veritabanı rehberi
├── README.md               # Çift dilli (TR/EN) ana proje dokümantasyonu
└── README.en.md            # Bağımsız İngilizce dokümantasyon
```

### Güvenlik ve Veri Bütünlüğü
- Şifreler `scrypt` ile tuzlanarak hashlenir; oturum çerezleri `HttpOnly` ve `SameSite` politikalarıyla korunur.
- Üretim modunda (`NODE_ENV=production`) veritabanı bağlantısı olmadan yerel yönetici girişine izin verilmez.
- Sponsor yanıtlarında özel yönetim notları (`notes`), iletişim ve bütçe bilgileri genel `/api/sponsors` uç noktasında gizlenir; yalnızca yetkili `/api/admin/*` uç noktalarında sunulur.
- Gerçek sırlar ve `.env` dosyaları `.gitignore` ile Git geçmişinin dışında tutulur.

### Hızlı Başlangıç (TR)
1. `.env.example` dosyasını `.env` olarak kopyalayıp PostgreSQL ve `SESSION_SECRET` değerlerini girin.
2. İsterseniz Docker ile yerel PostgreSQL başlatın:
   ```bash
   docker compose up -d
   ```
3. Bağımlılıkları yükleyip migration ve seed işlemlerini çalıştırın:
   ```bash
   npm install
   npm run db:migrate
   npm run db:seed
   ```
4. Sunucuyu başlatın ve testleri doğrulayın:
   ```bash
   npm start
   npm run test:backend
   ```

Daha ayrıntılı yönergeler için [KURULUM-REHBERI.md](KURULUM-REHBERI.md) dosyasını inceleyebilirsiniz.

---

## 🇬🇧 English Documentation

### Key Features
- **Motorcycle Routes & Interactive Mapping:** Powered by MapLibre GL JS + OpenFreeMap (`Liberty` style), route/motorcycle-type filters, an OSRM-backed custom route builder, and compliant `.gpx` file downloads (`application/gpx+xml`).
- **Multi-Bike Garage & Maintenance Tracking:** Support for multiple motorcycles per rider, instant vehicle switching, oil & major service history logs, and remaining mileage tracking.
- **Rider Gear Management:** Track helmet, jacket, gloves, boots, and intercom gear with brand, model, purchase date, and custom photo uploads.
- **Community & Gamification:** Ride logs, XP and leveling progression, achievement badges, route reviews & ratings, riding crews, and support tickets.
- **Sponsor & Campaign System:** Automatic 5-second Hero banner carousel, targeted category/route/map placements, active date-window enforcement, and strict separation between public campaign copy (`description`) and internal admin notes (`notes`).
- **Admin Dashboard:** Member management, user-submitted route approval/rejection workflow, report & ticket resolution, live API/PostgreSQL health diagnostics (`/api/health`), and sponsor controls.
- **Bilingual UI & Dual Theme:** Seamless Turkish / English (`TR` / `EN`) switching alongside Dark and Light themes across every page.

### Architecture & Directory Layout
- **Runtime & Static Server:** [server.js](server.js) serves static frontend assets from `public/` and routes `/api/*` requests to [backend/api.js](backend/api.js).
- **Database Layer:** PostgreSQL connection pooling and health checks in [backend/db.js](backend/db.js), versioned SQL migrations in `db/migrations/` executed via [backend/migrate.js](backend/migrate.js), and initial seed data in [backend/seed.js](backend/seed.js).
- **Security Layer:** Password hashing (`scrypt`) and token signing in [backend/crypto.js](backend/crypto.js), role-based access control (RBAC), ownership validation on user resources, and automated verification in [backend/test_backend.js](backend/test_backend.js).

### Security & Privacy Controls
- Passwords are salted and hashed with `scrypt`; authentication relies on server-side `HttpOnly` sessions.
- In `NODE_ENV=production`, local fallback admin login is strictly blocked whenever PostgreSQL is unreachable.
- Private sponsor fields (`notes`, contact details, budget) are never exposed on public endpoints (`GET /api/sponsors`) and remain restricted to authenticated admin endpoints.
- Secrets (`.env`), backups, archives (`*.zip`), and local logs are excluded from version control via [`.gitignore`](.gitignore).

### Quick Start (EN)
1. Copy `.env.example` to `.env` and configure your PostgreSQL connection (`DATABASE_URL` or `PGHOST`/`PGPORT`/`PGDATABASE`/`PGUSER`/`PGPASSWORD`) and `SESSION_SECRET`.
2. *(Optional)* Start PostgreSQL locally via Docker:
   ```bash
   docker compose up -d
   ```
3. Install dependencies, apply database migrations, and seed initial records:
   ```bash
   npm install
   npm run db:migrate
   npm run db:seed
   ```
4. Launch the application server and verify health:
   ```bash
   npm start
   ```
   Check health at `http://localhost:8080/api/health`.
5. Run the automated backend & security test suite:
   ```bash
   npm run test:backend
   ```

For a standalone English version of this guide, see [README.en.md](README.en.md).

---

## Source Attribution & Ownership Continuity

- **Git History:** Preserved continuously under author `0zguray1 <0zguray1@users.noreply.github.com>` on branch `main`.
- **Source File Headers:**
  - HTML: `<!-- Built by 0zguray | RotaMoto -->`
  - JavaScript: `// Developed by 0zguray`
  - CSS: `/* RotaMoto Design & Development – 0zguray */`

© 2026 **0zguray** (`0zguray1`). All rights reserved.
