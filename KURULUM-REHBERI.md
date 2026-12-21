# RotaMoto PostgreSQL + Node.js Kurulum ve Çalıştırma Rehberi

Bu rehber, RotaMoto projesinin yeni PostgreSQL veritabanı ve Node.js REST API altyapısını kendi bilgisayarınızda veya bulut PostgreSQL servisi üzerinde çalıştırmanız için hazırlanmıştır.

> **Güvenlik Notu:** Gerçek veritabanı şifreleri ve oturum anahtarları hiçbir zaman kod içine veya Git deposuna yazılmaz. `.gitignore` dosyası `.env` dosyasını otomatik olarak hariç tutar.

---

## 1. PostgreSQL Hesabı / Veritabanı Hazırlama (İki Seçenek)

### Seçenek A — Bulut PostgreSQL (Kurulum Gerektirmez — Önerilen)
Ücretsiz bir PostgreSQL veritabanı hesabı açarak bağlantı adresini (`DATABASE_URL`) alabilirsiniz:
1. **Neon** (`https://neon.tech`), **Supabase** (`https://supabase.com`) veya **Render** (`https://render.com`) üzerinde ücretsiz hesap oluşturun.
2. Yeni bir proje / PostgreSQL veritabanı oluşturun (bölge olarak Avrupa / Frankfurt seçilebilir).
3. Proje ayarlarından **Connection String (URI)** değerini kopyalayın:
   Örnek: `postgresql://kullanici:sifre@ep-ornek.eu-central-1.aws.neon.tech/rotamoto?sslmode=require`

### Seçenek B — Kendi Bilgisayarınıza Yerel PostgreSQL Kurma
1. `https://www.postgresql.org/download/windows/` adresinden PostgreSQL'i indirip kurun (kurulumda `postgres` kullanıcısı için bir şifre belirleyin).
2. **pgAdmin** veya terminal (`psql`) üzerinden yeni bir veritabanı oluşturun:
   ```sql
   CREATE DATABASE rotamoto;
   ```

---

## 2. Ortam Değişkenlerini (`.env`) Ayarlama

1. Proje kök dizinindeki [`.env.example`](.env.example) dosyasını kopyalayıp aynı klasörde **`.env`** adıyla yeni bir dosya oluşturun:
   ```powershell
   Copy-Item .env.example .env
   ```
2. `.env` dosyasını açıp kendi bağlantı bilgilerinizi girin:

   **Bulut PostgreSQL (`DATABASE_URL`) kullanıyorsanız:**
   ```env
   PORT=8080
   NODE_ENV=development
   DATABASE_URL=postgresql://KULLANICI:SIFRE@SUNUCU:5432/rotamoto?sslmode=require
   PGSSL=true
   ```

   **Yerel PostgreSQL kullanıyorsanız:**
   ```env
   PORT=8080
   NODE_ENV=development
   PGHOST=localhost
   PGPORT=5432
   PGDATABASE=rotamoto
   PGUSER=postgres
   PGPASSWORD=KENDI_POSTGRES_SIFRENIZ
   PGSSL=false
   ```

3. Oturum güvenliği ve ilk yönetici hesabı için aşağıdaki alanları da mutlaka doldurun:
   ```env
   SESSION_SECRET=en_az_32_karakterlik_rastgele_gizli_anahtar_yazin
   SESSION_TTL_HOURS=168
   COOKIE_SECURE=false

   # İlk yönetici hesabı ve test verileri
   SEED_DEMO_DATA=true
   SEED_ADMIN_EMAIL=admin@rotamoto.com
   SEED_ADMIN_PASSWORD=GucluAdminSifreniz123!
   ```
   > Gerçek canlı yayında test kullanıcılarının (`is_seed = TRUE`) eklenmemesi için `SEED_DEMO_DATA=false` yapabilirsiniz. Platformun ana rota kataloğu (`is_seed = FALSE`) her durumda güvenli biçimde yüklenir.

---

## 3. Bağımlılıkları Yükleme ve Veritabanı Migration Adımları

Proje kök klasöründe PowerShell açıp sırasıyla şu komutları çalıştırın (Windows PowerShell'de `npm` engellenirse `npm.cmd` kullanın):

```powershell
# 1. Node.js paketlerini yükle (pg, dotenv)
npm.cmd install

# 2. Veritabanı tablolarını, ilişkileri ve kısıtlamaları oluştur
npm.cmd run db:migrate

# 3. Ana rota kataloğunu, GPX kayıtlarını ve yönetici hesabını oluştur
npm.cmd run db:seed
```

---

## 4. Sunucuyu Çalıştırma ve Bağlantıyı Test Etme

```powershell
npm.cmd start
```

Terminalde şu çıktıyı görmelisiniz:
- `RotaMoto Server Calisiyor: http://localhost:8080`
- `PostgreSQL Durumu       : BAGLI`

Tarayıcıdan veya PowerShell'den sağlık kontrolünü doğrulayın:
- `http://localhost:8080/api/health` adresini açtığınızda JSON içinde `"connected": true` görünmelidir.

---

## 5. Mevcut Tarayıcı (`localStorage`) Verilerini Güvenle Aktarma

Daha önce tarayıcınızda oluşturduğunuz motosiklet garajı, bakım kayıtları, ekipmanlar, özel rotalar, favoriler, sürüş logları ve destek biletleri **otomatik olarak silinmez**.

Verilerinizi PostgreSQL veritabanına taşımak için:
1. `http://localhost:8080/profile.html` sayfasından hesabınıza giriş yapın.
2. **Profil Ayarları** sekmesinin en altındaki **Veri Yedekleme & PostgreSQL Aktarımı** bölümüne inin.
3. Önce güvenlik için **Verileri JSON Yedekle** butonuna basarak tüm tarayıcı kayıtlarınızın tam yedeğini bilgisayarınıza indirin.
4. Ardından **Veritabanına Aktar** butonuna tıklayın. Bu işlem mevcut verilerinizi koruyarak (`ON CONFLICT DO NOTHING` / sahip izolasyonu ile) yalnız kendi hesabınıza aktarır.

---

## 6. Test ve Mevcut Erişim Durumu Hakkında Şeffaf Bilgilendirme

- **Otomatik Backend & Güvenlik Testi (`npm.cmd run test:backend`):**
  Bu bilgisayarda canlı bir PostgreSQL sunucusu kurulu olmadığı için, tüm REST API uç noktaları, tuzlanmış `scrypt` şifre hashleme, eski SHA-256 hash otomatik yükseltme, sahip izolasyonu (`401`/`403` IDOR engeli), admin RBAC, GPX üretimi, XP/rozet transaction güncellemesi ve tekrarlanabilir `localStorage` migration uç noktası **Node.js bellek içi SQL test havuzu (`backend/test_backend.js`) ile test edilmiş ve geçmiştir.**
- **Canlı PostgreSQL Bağlantısı:**
  Bu çalışma ortamında PostgreSQL veritabanı servisi kurulu/çalışır durumda olmadığından `npm.cmd run db:migrate`, `npm.cmd run db:seed` ve gerçek PostgreSQL soketi üzerinden canlı sorgu testi henüz çalıştırılamamıştır. Yukarıdaki `.env` ayarlarını girdikten sonra bu iki komutu çalıştırarak gerçek veritabanı bağlantısını tamamlayabilirsiniz.
