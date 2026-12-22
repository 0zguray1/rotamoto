// Developed by 0zguray
/**
 * RotaMoto - Üyelik, Sürücü Profili, Sürüş Süresi Kaydetme & Puanlama Sistemi (Gamification)
 */

// Güvenli LocalStorage Okuma / Yazma Yardımcıları
function safeParseStorage(key, fallback) {
    try {
        const raw = localStorage.getItem(key);
        if (!raw) return fallback;
        const parsed = JSON.parse(raw);
        if (Array.isArray(fallback) && !Array.isArray(parsed)) return fallback;
        if (fallback && typeof fallback === "object" && !Array.isArray(fallback) && (typeof parsed !== "object" || parsed === null || Array.isArray(parsed))) {
            return fallback;
        }
        return parsed;
    } catch (e) {
        console.warn("Storage parse warning for key:", key, e);
        return fallback;
    }
}

function safeSetStorage(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        return { ok: true };
    } catch (e) {
        console.error("Storage write failed for key:", key, e);
        return { ok: false, error: e };
    }
}

// Tek Kaynak: Seviye Eşikleri & Kulüp Rozetleri (auth.js, profile.html, admin.html ortak)
const RIDER_RANK_THRESHOLDS = [
    { minPoints: 1200, nextThreshold: 2500, level: 4, titleTr: "🏆 Pist & Dağ Efsanesi", titleEn: "🏆 Legendary Apex Master", badgeColor: "#ff2a00", icon: "fa-trophy" },
    { minPoints: 650, nextThreshold: 1200, level: 3, titleTr: "🏎️ Apex Ustası", titleEn: "🏎️ Apex Master", badgeColor: "#ff6b00", icon: "fa-gauge-high" },
    { minPoints: 250, nextThreshold: 650, level: 2, titleTr: "🛵 Viraj Avcısı", titleEn: "🛵 Curve Hunter", badgeColor: "#00b0ff", icon: "fa-compass" },
    { minPoints: 0, nextThreshold: 250, level: 1, titleTr: "🔰 Çaylak Sürücü", titleEn: "🔰 Rookie Rider", badgeColor: "#00e676", icon: "fa-motorcycle" }
];

const ALL_CLUB_BADGES = [
    { id: "b_rookie", name: "🏁 Yeni Sürücü", nameEn: "🏁 Rookie Rider", desc: "RotaMoto sürücü kulübüne ilk adımı attınız.", descEn: "You took your first step into the RotaMoto rider club.", icon: "fa-flag-checkered", minPoints: 0 },
    { id: "b_curves", name: "🛵 Viraj Avcısı", nameEn: "🛵 Curve Hunter", desc: "250+ XP kazanarak keskin viraj serilerini tamamladınız.", descEn: "Earned 250+ XP by completing sharp twisty routes.", icon: "fa-compass", minPoints: 250 },
    { id: "b_cafe", name: "☕ Mola Üstadı", nameEn: "☕ Pitstop Master", desc: "Rotalardaki motorcu kahveleri ve dinlenme duraklarını keşfettiniz.", descEn: "Discovered biker cafes and rest stops along the routes.", icon: "fa-mug-hot", minPoints: 400 },
    { id: "b_apex", name: "🏎️ Apex Ustası", nameEn: "🏎️ Apex Master", desc: "650+ XP ile viraj çizgilerini pist hassasiyetinde aldınız.", descEn: "Carved corners with track precision at 650+ XP.", icon: "fa-gauge-high", minPoints: 650 },
    { id: "b_master", name: "🏆 Pist Efsanesi", nameEn: "🏆 Track Legend", desc: "1000+ XP ile liderlik tablosunun zirvesine yükseldiniz.", descEn: "Reached the top of the leaderboard with 1000+ XP.", icon: "fa-trophy", minPoints: 1000 },
    { id: "b_offroad", name: "🏔️ Dağ & Off-Road", nameEn: "🏔️ Mountain & Off-Road", desc: "Toprak, çamur ve dağ geçitlerinde pes etmeden sürdünüz.", descEn: "Conquered dirt, mud, and mountain passes without stopping.", icon: "fa-mountain", minPoints: 500 },
    { id: "b_night", name: "🌙 Gece Sürüşü", nameEn: "🌙 Night Rider", desc: "Güneş battıktan sonra sahil ve dağ yollarında kilometre yaptınız.", descEn: "Logged miles on coastal and mountain roads after sunset.", icon: "fa-moon", minPoints: 300 },
    { id: "b_veteran", name: "⭐ 10+ Rota Fatihi", nameEn: "⭐ 10+ Route Conqueror", desc: "Platformdaki en az 10 farklı virajlı rotayı başarıyla bitirdiniz.", descEn: "Successfully completed at least 10 different twisty routes.", icon: "fa-star", minPoints: 1200 }
];

// Varsayılan Demo Sürücüler (Düz metin şifre tutulmaz; yalnızca SHA-256 hash)
const DEMO_USERS = [
    {
        id: "u_can_rider",
        username: "Can 'Rider' Yılmaz",
        email: "can@rotamoto.com",
        passwordHash: "a665a45920422f9d417e4867efdc4fb8a04a1f3fff1fa07e998e86f7f7a27ae3",
        bikeModel: "Yamaha MT-07",
        bikeCategory: "touring-chopper",
        bikeCategoryName: "🛵 Naked / Streetfighter",
        avatar: "assets/img_naked_coast.jpg",
        points: 840,
        badges: ["🏁 Yeni Sürücü", "🛵 Viraj Avcısı", "☕ Mola Üstadı", "🏎️ Apex Ustası"],
        joinedDate: "15 Ocak 2026",
        status: "active",
        isDemo: true
    },
    {
        id: "u_kaan_apex",
        username: "Kaan 'Apex' Yılmaz",
        email: "kaan@rotamoto.com",
        passwordHash: "a665a45920422f9d417e4867efdc4fb8a04a1f3fff1fa07e998e86f7f7a27ae3",
        bikeModel: "Yamaha R1M",
        bikeCategory: "racing",
        bikeCategoryName: "🏎️ Racing / Supersport",
        avatar: "assets/img_racing_mountain.jpg",
        points: 1350,
        badges: ["🏁 Yeni Sürücü", "🏆 Pist Efsanesi", "⭐ 10+ Rota Fatihi"],
        joinedDate: "10 Şubat 2026",
        status: "active",
        isDemo: true
    },
    {
        id: "u_selin_vlog",
        username: "Selin Motovlog",
        email: "selin@rotamoto.com",
        passwordHash: "a665a45920422f9d417e4867efdc4fb8a04a1f3fff1fa07e998e86f7f7a27ae3",
        bikeModel: "Kawasaki Z900",
        bikeCategory: "touring-chopper",
        bikeCategoryName: "🛵 Naked / Streetfighter",
        avatar: "assets/img_naked_coast.jpg",
        points: 620,
        badges: ["🏁 Yeni Sürücü", "🛵 Viraj Avcısı", "☕ Mola Üstadı"],
        joinedDate: "01 Mart 2026",
        status: "active",
        isDemo: true
    },
    {
        id: "u_tarkan_dirt",
        username: "Tarkan 'Dirt' Eren",
        email: "tarkan@rotamoto.com",
        passwordHash: "a665a45920422f9d417e4867efdc4fb8a04a1f3fff1fa07e998e86f7f7a27ae3",
        bikeModel: "KTM 300 EXC",
        bikeCategory: "cross-enduro",
        bikeCategoryName: "🏔️ Cross / Enduro",
        avatar: "assets/img_cross_enduro.jpg",
        points: 980,
        badges: ["🏁 Yeni Sürücü", "🏔️ Dağ & Off-Road", "🏎️ Apex Ustası"],
        joinedDate: "20 Şubat 2026",
        status: "active",
        isDemo: true
    }
];

// Varsayılan Rota Sürüş Süre Kayıtları (Ride Logs & Leaderboard)
const MOCK_RIDE_LOGS = [
    {
        id: "log_1",
        routeId: "mudanya-tirilye-naked",
        userId: "u_can_rider",
        userName: "Can 'Rider' Yılmaz",
        bikeModel: "Yamaha MT-07",
        durationMinutes: 62, // 1 saat 2 dk
        durationFormatted: "1 saat 02 dk",
        date: "26 Eylül 2026",
        notes: "Mudanya virajlarında trafik rahattı, Tirilye'de çay molası harikaydı!",
        pointsEarned: 145
    },
    {
        id: "log_2",
        routeId: "mudanya-tirilye-naked",
        userId: "u_selin_vlog",
        userName: "Selin Motovlog",
        bikeModel: "Kawasaki Z900",
        durationMinutes: 68,
        durationFormatted: "1 saat 08 dk",
        date: "24 Eylül 2026",
        notes: "Kamera kaydı alarak tatlı bir tempoda sürdüm.",
        pointsEarned: 125
    },
    {
        id: "log_3",
        routeId: "ucmakdere-virajlari",
        userId: "u_kaan_apex",
        userName: "Kaan 'Apex' Yılmaz",
        bikeModel: "Yamaha R1M",
        durationMinutes: 58, // 58 dk
        durationFormatted: "0 saat 58 dk",
        date: "25 Eylül 2026",
        notes: "Uçmakdere virajlarında asfalt tutuşu 10 numaraydı!",
        pointsEarned: 240
    },
    {
        id: "log_4",
        routeId: "kazdaglari-offroad-zirve",
        userId: "u_tarkan_dirt",
        userName: "Tarkan 'Dirt' Eren",
        bikeModel: "KTM 300 EXC",
        durationMinutes: 145, // 2 saat 25 dk
        durationFormatted: "2 saat 25 dk",
        date: "22 Eylül 2026",
        notes: "Sarıkız zirvesine kadar dik kayalıklardan tırmandık.",
        pointsEarned: 280
    }
];

function sanitizeSessionUser(u) {
    if (!u || typeof u !== "object") return null;
    const clean = { ...u };
    delete clean.password;
    delete clean.passwordHash;
    clean.id = String(clean.id || "");
    clean.points = Number.isFinite(Number(clean.points)) ? Number(clean.points) : 0;
    clean.badges = Array.isArray(clean.badges) ? clean.badges : [];
    clean.status = clean.status || "active";
    return clean;
}

// Mevcut Giriş Yapmış Kullanıcıyı Getir
function getCurrentUser() {
    const parsed = safeParseStorage("rotamoto_current_user", null);
    if (!parsed || typeof parsed !== "object") return null;
    parsed.points = Number.isFinite(Number(parsed.points)) ? Number(parsed.points) : 0;
    parsed.badges = Array.isArray(parsed.badges) ? parsed.badges : [];
    parsed.status = parsed.status || "active";
    if (parsed.status !== "active") {
        localStorage.removeItem("rotamoto_current_user");
        return null;
    }
    return parsed;
}

// Tüm Kayıtlı Kullanıcıları Getir (ID ile eşleştirme)
function getAllUsers() {
    const users = safeParseStorage("rotamoto_registered_users", []);
    const userMap = new Map();
    DEMO_USERS.forEach(u => userMap.set(String(u.id), { ...u }));
    users.forEach(u => {
        if (!u || typeof u !== "object") return;
        const uid = String(u.id || ("u_" + (u.email || u.username || Date.now())));
        const prev = userMap.get(uid) || {};
        userMap.set(uid, { ...prev, ...u, id: uid, isDemo: prev.isDemo === true });
    });
    return Array.from(userMap.values());
}

// ============================================
// ŞİFRE HASHLEME (SHA-256 Kriptografik Hash Yasası)
// ============================================
async function hashPassword(plainText) {
    if (!plainText) return "";
    try {
        const cryptoObj = (typeof window !== "undefined" && window.crypto) 
            ? window.crypto 
            : (typeof globalThis !== "undefined" && globalThis.crypto ? globalThis.crypto : null);
        if (cryptoObj && cryptoObj.subtle) {
            const encoder = new TextEncoder();
            const data = encoder.encode(plainText);
            const hashBuffer = await cryptoObj.subtle.digest("SHA-256", data);
            const hashArray = Array.from(new Uint8Array(hashBuffer));
            return hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
        }
    } catch (err) {
        console.warn("Web Crypto Subtle fallback:", err);
    }
    return jsSha256Fallback(plainText);
}

// Standart JS SHA-256 Algoritması (SubtleCrypto desteklenmeyen ortamlar için)
function jsSha256Fallback(ascii) {
    function rightRotate(value, amount) {
        return (value >>> amount) | (value << (32 - amount));
    }
    const mathPow = Math.pow;
    const maxWord = mathPow(2, 32);
    const lengthProperty = 'length';
    let i, j;
    const words = [];
    const asciiBitLength = ascii[lengthProperty] * 8;
    let hash = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    const k = [
        0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
        0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
        0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
        0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
        0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
        0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
        0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
        0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0x0bef9a3f, 0xc67178f2
    ];
    for (i = 0; i < ascii[lengthProperty]; i++) {
        words[i >> 2] |= (ascii.charCodeAt(i) & 0xff) << (24 - (i % 4) * 8);
    }
    words[asciiBitLength >> 5] |= 0x80 << (24 - (asciiBitLength % 32));
    words[(((asciiBitLength + 64) >> 9) << 4) + 15] = asciiBitLength;
    for (i = 0; i < words[lengthProperty]; i += 16) {
        const w = words.slice(i, i + 16);
        const oldHash = hash.slice(0);
        for (j = 0; j < 64; j++) {
            if (j >= 16) {
                const s0 = rightRotate(w[j - 15], 7) ^ rightRotate(w[j - 15], 18) ^ (w[j - 15] >>> 3);
                const s1 = rightRotate(w[j - 2], 17) ^ rightRotate(w[j - 2], 19) ^ (w[j - 2] >>> 10);
                w[j] = (w[j - 16] + s0 + w[j - 7] + s1) | 0;
            }
            const s1 = rightRotate(hash[4], 6) ^ rightRotate(hash[4], 11) ^ rightRotate(hash[4], 25);
            const ch = (hash[4] & hash[5]) ^ (~hash[4] & hash[6]);
            const temp1 = (hash[7] + s1 + ch + k[j] + w[j]) | 0;
            const s0 = rightRotate(hash[0], 2) ^ rightRotate(hash[0], 13) ^ rightRotate(hash[0], 22);
            const maj = (hash[0] & hash[1]) ^ (hash[0] & hash[2]) ^ (hash[1] & hash[2]);
            const temp2 = (s0 + maj) | 0;
            hash = [(temp1 + temp2) | 0, hash[0], hash[1], hash[2], (hash[3] + temp1) | 0, hash[4], hash[5], hash[6]];
        }
        for (j = 0; j < 8; j++) {
            hash[j] = (hash[j] + oldHash[j]) | 0;
        }
    }
    let hex = '';
    for (i = 0; i < 8; i++) {
        for (j = 3; j >= 0; j--) {
            const b = (hash[i] >> (j * 8)) & 255;
            hex += (b < 16 ? '0' : '') + b.toString(16);
        }
    }
    return hex;
}

// Şifre Doğrulama (Hash eşleşmesi kontrolü)
async function verifyPassword(plainPassword, user) {
    if (!user) return false;
    const inputHash = await hashPassword(plainPassword);
    if (user.passwordHash && user.passwordHash === inputHash) return true;
    if (user.password && user.password === inputHash) return true;
    if (user.password && user.password === plainPassword) return true;
    return false;
}

// Şifre Gizleme / Gösterme
function togglePasswordVisibility(inputId, btnEl) {
    const input = document.getElementById(inputId);
    if (!input) return;
    const isPassword = input.type === "password";
    input.type = isPassword ? "text" : "password";

    const icon = btnEl ? btnEl.querySelector("i") : null;
    if (icon) {
        if (isPassword) {
            icon.className = "fa-solid fa-eye-slash";
            btnEl.title = currentLang === 'en' ? "Hide Password" : "Şifreyi Gizle";
        } else {
            icon.className = "fa-solid fa-eye";
            btnEl.title = currentLang === 'en' ? "Show Password" : "Şifreyi Göster";
        }
    }
}

// Giriş Yap Fonksiyonu (E-posta + Şifre + Durum + Eski Hesap Kurtarma Kontrolü)
async function loginUser(identifier, password) {
    const cleanId = (identifier || "").trim().toLowerCase();
    const cleanPass = password || "";
    const isEn = (typeof currentLang !== "undefined" && currentLang !== "tr");

    if (!cleanId || !cleanPass) {
        return {
            success: false,
            code: "MISSING_FIELDS",
            message: isEn ? "Please enter your email and password!" : "Lütfen e-posta adresinizi ve şifrenizi giriniz!"
        };
    }

    if (window.RotaMotoApi) {
        await window.RotaMotoApi.checkHealth();
        if (window.RotaMotoApi.isDbActive()) {
            const apiRes = await window.RotaMotoApi.login(cleanId, cleanPass);
            if (!apiRes.ok) {
                // Eski (veritabanı öncesi) localStorage kullanıcısıysa şifreyi doğrulayıp PostgreSQL'e güvenle taşı
                const localUsers = safeParseStorage("rotamoto_registered_users", []);
                const localMatch = localUsers.find(u => u && u.email && u.email.toLowerCase() === cleanId);
                if (localMatch && (await verifyPassword(cleanPass, localMatch))) {
                    const regTry = await window.RotaMotoApi.register({
                        firstName: localMatch.firstName || (localMatch.username || "RotaMoto").split(" ")[0],
                        lastName: localMatch.lastName || (localMatch.username || "Rider").split(" ").slice(1).join(" ") || "Sürücüsü",
                        username: localMatch.username || cleanId.split("@")[0],
                        email: cleanId,
                        password: cleanPass,
                        passwordConfirm: cleanPass,
                        bikeModel: localMatch.bikeModel || ""
                    });
                    if (regTry.ok && regTry.data && regTry.data.user) {
                        const migBikes = Array.isArray(localMatch.bikes) ? localMatch.bikes : (localMatch.garage ? [localMatch.garage] : []);
                        if (migBikes.length > 0) {
                            await window.RotaMotoApi.request('/api/migrate-localstorage', {
                                method: 'POST',
                                body: {
                                    bikes: migBikes,
                                    activeBikeId: localMatch.activeBikeId || "",
                                    customRoutes: safeParseStorage("rotamoto_custom_routes", []),
                                    savedRoutes: safeParseStorage("rotamoto_saved_routes", []),
                                    rideLogs: safeParseStorage("rotamoto_ride_logs", []),
                                    supportTickets: safeParseStorage("rotamoto_support_tickets", [])
                                }
                            }).catch(() => {});
                        }
                        const meFresh = await window.RotaMotoApi.getMe();
                        const finalUser = sanitizeSessionUser((meFresh.ok && meFresh.data && meFresh.data.user) || regTry.data.user);
                        safeSetStorage("rotamoto_current_user", finalUser);
                        if (typeof window.RotaMotoApi.syncSessionFromServer === "function") {
                            window.RotaMotoApi.syncSessionFromServer().catch(() => {});
                        }
                        updateAuthUI();
                        return { success: true, user: finalUser };
                    }
                }
                return {
                    success: false,
                    code: apiRes.error || "INVALID_CREDENTIALS",
                    email: (apiRes.data && apiRes.data.email) || cleanId,
                    message: apiRes.message || (isEn ? "Invalid email address or password!" : "Geçersiz e-posta adresi veya şifre!")
                };
            }
            const dbUser = sanitizeSessionUser(apiRes.data.user);
            safeSetStorage("rotamoto_current_user", dbUser);
            if (typeof window.RotaMotoApi.syncSessionFromServer === "function") {
                window.RotaMotoApi.syncSessionFromServer().catch(() => {});
            }
            updateAuthUI();
            return { success: true, user: dbUser };
        }
    }

    const users = getAllUsers();
    const found = users.find(u => u.email && u.email.toLowerCase() === cleanId);

    if (!found) {
        return {
            success: false,
            code: "INVALID_CREDENTIALS",
            message: isEn ? "Invalid email address or password!" : "Geçersiz e-posta adresi veya şifre!"
        };
    }

    if (found.status && found.status !== "active") {
        return {
            success: false,
            code: "ACCOUNT_DISABLED",
            message: isEn ? "This account is suspended or inactive. Please contact an administrator." : "Bu hesap askıya alınmış veya pasif durumda. Lütfen yönetici ile iletişime geçin."
        };
    }

    // Eski / eksik kimlik bilgisi olan hesap: şifre olmadan girişe izin verme, kurtarma sürecine yönlendir
    if (!found.passwordHash && !found.password) {
        return {
            success: false,
            code: "LEGACY_RECOVERY_REQUIRED",
            userId: String(found.id),
            email: found.email,
            message: isEn
                ? "This legacy account has no password set yet. Please set a new password to recover access."
                : "Bu eski hesapta henüz şifre tanımlı değil. Devam etmek için güvenli şifre kurtarma adımıyla yeni şifre belirleyin."
        };
    }

    const isMatch = await verifyPassword(cleanPass, found);
    if (!isMatch) {
        return {
            success: false,
            code: "INVALID_CREDENTIALS",
            message: isEn ? "Invalid email address or password!" : "Geçersiz e-posta adresi veya şifre!"
        };
    }

    const sessionUser = sanitizeSessionUser(found);
    const savedRes = safeSetStorage("rotamoto_current_user", sessionUser);
    if (!savedRes.ok) {
        return {
            success: false,
            code: "STORAGE_ERROR",
            message: isEn ? "Could not save session to browser storage." : "Oturum bilgisi tarayıcıya kaydedilemedi."
        };
    }
    updateAuthUI();
    return { success: true, user: sessionUser };
}

// Eski eksik kimlik bilgisi olan hesaplar için güvenli şifre belirleme / kurtarma
async function recoverLegacyAccountPassword(identifier, newPassword, newPasswordConfirm) {
    const cleanId = (identifier || "").trim().toLowerCase();
    const isEn = (typeof currentLang !== "undefined" && currentLang !== "tr");

    if (!cleanId) {
        return { success: false, message: isEn ? "Email is required." : "E-posta adresi gereklidir." };
    }
    if (!newPassword || newPassword.length < 6) {
        return { success: false, message: isEn ? "Password must be at least 6 characters." : "Yeni şifre en az 6 karakter olmalıdır." };
    }
    if (newPassword !== newPasswordConfirm) {
        return { success: false, message: isEn ? "Passwords do not match." : "Şifreler eşleşmiyor!" };
    }

    if (window.RotaMotoApi) {
        await window.RotaMotoApi.checkHealth();
        if (window.RotaMotoApi.isDbActive()) {
            const apiRes = await window.RotaMotoApi.recoverLegacy(cleanId, newPassword);
            if (!apiRes.ok) {
                return { success: false, message: apiRes.message || (isEn ? "Recovery failed." : "Kurtarma başarısız oldu.") };
            }
            const dbUser = sanitizeSessionUser(apiRes.data.user);
            safeSetStorage("rotamoto_current_user", dbUser);
            updateAuthUI();
            return { success: true, user: dbUser };
        }
    }

    const users = getAllUsers();
    const found = users.find(u => u.email && u.email.toLowerCase() === cleanId);
    if (!found) {
        return { success: false, message: isEn ? "Account not found." : "Hesap bulunamadı." };
    }
    if (found.status && found.status !== "active") {
        return { success: false, message: isEn ? "Account is inactive." : "Hesap pasif durumda." };
    }
    if (found.passwordHash || found.password) {
        return { success: false, message: isEn ? "This account already has a password configured." : "Bu hesapta zaten tanımlı bir şifre bulunuyor." };
    }

    const newHash = await hashPassword(newPassword);
    const regUsers = safeParseStorage("rotamoto_registered_users", []);
    const idx = regUsers.findIndex(u => String(u.id) === String(found.id));
    const updatedRecord = { ...found, id: String(found.id), passwordHash: newHash, status: found.status || "active" };
    delete updatedRecord.password;

    if (idx !== -1) {
        regUsers[idx] = updatedRecord;
    } else {
        regUsers.push(updatedRecord);
    }

    const regSave = safeSetStorage("rotamoto_registered_users", regUsers);
    if (!regSave.ok) {
        return { success: false, message: isEn ? "Browser storage is full." : "Tarayıcı depolama alanı dolu." };
    }

    const sessionUser = sanitizeSessionUser(updatedRecord);
    safeSetStorage("rotamoto_current_user", sessionUser);
    updateAuthUI();
    return { success: true, user: sessionUser };
}

// Ortak Hesap & Profil Bilgisi + Şifre Güncelleme (ID tabanlı + E-posta çakışma korumalı)
async function updateUserAccountSettings({ userId, username, email, bikeModel, bikeCategory, avatar, newPassword, newPasswordConfirm }) {
    const isEn = (typeof currentLang !== "undefined" && currentLang !== "tr");
    const cleanName = (username || "").trim();
    const cleanEmail = (email || "").trim().toLowerCase();

    if (!userId) {
        return { success: false, message: isEn ? "User ID missing." : "Kullanıcı ID bulunamadı." };
    }
    if (!cleanName || !cleanEmail) {
        return { success: false, message: isEn ? "Name and email are required." : "Ad ve e-posta alanları zorunludur." };
    }
    if (newPassword) {
        if (newPassword.length < 6) {
            return { success: false, message: isEn ? "New password must be at least 6 characters!" : "Yeni şifre en az 6 karakter olmalıdır!" };
        }
        if (newPassword !== newPasswordConfirm) {
            return { success: false, message: isEn ? "New passwords do not match!" : "Yeni şifreler eşleşmiyor!" };
        }
    }

    if (window.RotaMotoApi) {
        await window.RotaMotoApi.checkHealth();
        if (window.RotaMotoApi.isDbActive()) {
            const apiRes = await window.RotaMotoApi.updateProfileSettings({
                username: cleanName,
                email: cleanEmail,
                avatar,
                newPassword: newPassword || undefined
            });
            if (!apiRes.ok) {
                return { success: false, message: apiRes.message || (isEn ? "Could not update settings." : "Ayarlar güncellenemedi.") };
            }
            const dbUser = sanitizeSessionUser(apiRes.data.user);
            safeSetStorage("rotamoto_current_user", dbUser);
            updateAuthUI();
            return { success: true, user: dbUser };
        }
    }

    const allUsers = getAllUsers();
    const duplicateEmail = allUsers.find(u => String(u.id) !== String(userId) && u.email && u.email.toLowerCase() === cleanEmail);
    if (duplicateEmail) {
        return { success: false, message: isEn ? "This email is already in use by another account!" : "Bu e-posta adresi başka bir hesap tarafından kullanılıyor!" };
    }

    const currentSession = getCurrentUser() || {};
    const existingRecord = allUsers.find(u => String(u.id) === String(userId)) || currentSession;

    let updatedRecord = {
        ...existingRecord,
        ...currentSession,
        id: String(userId),
        username: cleanName,
        email: cleanEmail,
        status: existingRecord.status || currentSession.status || "active"
    };
    if (bikeModel !== undefined) updatedRecord.bikeModel = bikeModel;
    if (bikeCategory !== undefined) updatedRecord.bikeCategory = bikeCategory;
    if (avatar !== undefined && avatar !== null) updatedRecord.avatar = avatar;

    if (newPassword) {
        updatedRecord.passwordHash = await hashPassword(newPassword);
        delete updatedRecord.password;
    }

    const regUsers = safeParseStorage("rotamoto_registered_users", []);
    const idx = regUsers.findIndex(u => String(u.id) === String(userId));
    if (idx !== -1) {
        regUsers[idx] = { ...regUsers[idx], ...updatedRecord };
    } else {
        regUsers.push(updatedRecord);
    }

    const regRes = safeSetStorage("rotamoto_registered_users", regUsers);
    if (!regRes.ok) {
        return { success: false, message: isEn ? "Could not save changes (storage full)." : "Değişiklikler kaydedilemedi (depolama dolu)." };
    }

    const sessionUser = sanitizeSessionUser(updatedRecord);
    const curRes = safeSetStorage("rotamoto_current_user", sessionUser);
    if (!curRes.ok) {
        return { success: false, message: isEn ? "Could not update session (storage full)." : "Oturum güncellenemedi (depolama dolu)." };
    }

    updateAuthUI();
    return { success: true, user: sessionUser };
}

// Kayıt Ol Fonksiyonu (Ad + Soyad + Mail + Şifre + Şifre Onayı)
async function registerUser(userData) {
    const email = (userData.email || "").trim().toLowerCase();
    const firstName = (userData.firstName || "").trim();
    const lastName = (userData.lastName || "").trim();
    const username = firstName && lastName ? `${firstName} ${lastName}` : (userData.username || "").trim();
    const password = userData.password || "";
    const passwordConfirm = userData.passwordConfirm || "";
    const isEn = (typeof currentLang !== "undefined" && currentLang !== "tr");

    if (!email || !firstName || !lastName || !password) {
        return {
            success: false,
            message: isEn ? "Please fill in all required fields!" : "Lütfen tüm alanları eksiksiz doldurunuz!"
        };
    }

    if (password.length < 6) {
        return {
            success: false,
            message: isEn ? "Password must be at least 6 characters!" : "Şifreniz en az 6 karakter olmalıdır!"
        };
    }

    if (password !== passwordConfirm) {
        return {
            success: false,
            message: isEn ? "Passwords do not match!" : "Şifreler eşleşmiyor! Lütfen tekrar kontrol edin."
        };
    }

    if (window.RotaMotoApi) {
        await window.RotaMotoApi.checkHealth();
        if (window.RotaMotoApi.isDbActive()) {
            const apiRes = await window.RotaMotoApi.register({
                firstName,
                lastName,
                username,
                email,
                password,
                passwordConfirm,
                bikeModel: userData.bikeModel || ""
            });
            if (!apiRes.ok) {
                return { success: false, message: apiRes.message || (isEn ? "Registration failed." : "Kayıt işlemi başarısız.") };
            }
            const dbUser = sanitizeSessionUser(apiRes.data.user);
            safeSetStorage("rotamoto_current_user", dbUser);
            updateAuthUI();
            return { success: true, user: dbUser };
        }
    }

    const users = getAllUsers();
    const emailExists = users.some(u => u.email && u.email.toLowerCase() === email);
    if (emailExists) {
        return {
            success: false,
            message: isEn ? "An account with this email already exists!" : "Bu e-posta adresiyle zaten bir hesap mevcut!"
        };
    }

    // Şifreyi SHA-256 ile hashle
    const passwordHash = await hashPassword(password);

    const newUser = {
        id: "u_rider_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
        firstName: firstName,
        lastName: lastName,
        username: username,
        email: email,
        passwordHash: passwordHash,
        bikeModel: userData.bikeModel || (isEn ? "Motorcycle Rider" : "Motosiklet Sürücüsü"),
        bikeCategory: "touring-chopper",
        bikeCategoryName: "🛵 Naked / Streetfighter",
        avatar: "",
        points: 0,
        badges: ["🏁 Yeni Sürücü"],
        bikes: [],
        activeBikeId: "",
        joinedDate: new Date().toLocaleDateString(isEn ? 'en-US' : 'tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }),
        status: "active"
    };

    const regUsers = safeParseStorage("rotamoto_registered_users", []);
    regUsers.push(newUser);
    const saveReg = safeSetStorage("rotamoto_registered_users", regUsers);
    if (!saveReg.ok) {
        return {
            success: false,
            message: isEn ? "Could not create account (browser storage full)." : "Hesap oluşturulamadı (tarayıcı depolama alanı dolu)."
        };
    }

    const sessionUser = sanitizeSessionUser(newUser);
    safeSetStorage("rotamoto_current_user", sessionUser);
    updateAuthUI();

    return { success: true, user: sessionUser };
}

// Form Submit Handlerları
async function handleAuthLogin(e, form) {
    e.preventDefault();
    const identifier = form.identifier ? form.identifier.value : (form.email ? form.email.value : "");
    const password = form.password.value;
    const isEn = (typeof currentLang !== "undefined" && currentLang !== "tr");
    
    const submitBtn = form.querySelector("button[type='submit']");
    const originalBtn = submitBtn ? submitBtn.innerHTML : "";
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> ${isEn ? 'Signing in...' : 'Giriş yapılıyor...'}`;
    }

    try {
        const res = await loginUser(identifier, password);
        if (!res.success) {
            if (res.code === "LEGACY_RECOVERY_REQUIRED" && typeof promptLegacyAccountRecovery === "function") {
                showAuthError(res.message);
                await promptLegacyAccountRecovery(res.email);
            } else {
                showAuthError(res.message);
            }
        } else {
            closeAuthModal();
            form.reset();
            showToast(isEn ? `✅ Welcome, ${res.user.username}! Redirecting to your profile...` : `✅ Hoş geldiniz, ${res.user.username}! Profilinize yönlendiriliyorsunuz...`, "success");
            setTimeout(() => {
                window.location.href = "profile.html";
            }, 500);
        }
    } finally {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalBtn;
        }
    }
}

async function promptLegacyAccountRecovery(email) {
    const isEn = (typeof currentLang !== "undefined" && currentLang !== "tr");
    const newPass = window.prompt(
        isEn
            ? `Recovery for ${email}: Enter a new password (min 6 chars):`
            : `${email} hesabı için güvenli kurtarma: Yeni şifrenizi girin (en az 6 karakter):`
    );
    if (!newPass) return;
    const confirmPass = window.prompt(isEn ? "Confirm new password:" : "Yeni şifreyi tekrar girin:");
    if (confirmPass === null) return;
    const recRes = await recoverLegacyAccountPassword(email, newPass, confirmPass);
    if (recRes.success) {
        closeAuthModal();
        showToast(isEn ? "✅ Password set and logged in!" : "✅ Şifreniz tanımlandı ve oturum açıldı!", "success");
        setTimeout(() => { window.location.href = "profile.html"; }, 400);
    } else {
        showAuthError(recRes.message);
    }
}

// Auth hata mesajı göster (modal içinde)
function showAuthError(msg) {
    let errEl = document.getElementById("authErrorMsg");
    if (!errEl) {
        errEl = document.createElement("div");
        errEl.id = "authErrorMsg";
        errEl.style.cssText = "background:rgba(213,0,0,0.12);border:1px solid rgba(213,0,0,0.35);color:#ff5252;padding:0.6rem 0.9rem;border-radius:8px;font-size:0.84rem;margin-bottom:0.8rem;display:flex;align-items:center;gap:0.5rem;";
        const authContainer = document.querySelector("#authModalBackdrop .modal-container");
        const tabs = document.getElementById("tabLoginBtn")?.closest(".auth-tabs");
        if (tabs && authContainer) authContainer.insertBefore(errEl, tabs.nextSibling);
        else if (authContainer) authContainer.prepend(errEl);
    }
    errEl.innerHTML = `<i class="fa-solid fa-circle-exclamation"></i> ${msg}`;
    errEl.style.display = "flex";
    setTimeout(() => { if (errEl) errEl.style.display = "none"; }, 4000);
}

// Toast bildirim göster
function showToast(msg, type = "info") {
    let toast = document.getElementById("rotaToast");
    if (!toast) {
        toast = document.createElement("div");
        toast.id = "rotaToast";
        toast.style.cssText = "position:fixed;bottom:24px;right:24px;z-index:99999;padding:0.9rem 1.4rem;border-radius:12px;font-size:0.9rem;font-weight:600;max-width:320px;box-shadow:0 8px 24px rgba(0,0,0,0.4);transition:all 0.3s ease;";
        document.body.appendChild(toast);
    }
    toast.style.background = type === "success" ? "rgba(16,185,129,0.95)" : (type === "error" ? "rgba(213,0,0,0.95)" : "rgba(18,24,38,0.97)");
    toast.style.color = "#fff";
    toast.style.border = type === "success" ? "1px solid rgba(16,185,129,0.5)" : "1px solid rgba(255,255,255,0.1)";
    toast.textContent = msg;
    toast.style.opacity = "1";
    toast.style.transform = "translateY(0)";
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => { toast.style.opacity = "0"; toast.style.transform = "translateY(10px)"; }, 3500);
}

async function handleAuthRegister(e, form) {
    e.preventDefault();
    const email = form.email.value;
    const firstName = form.firstName ? form.firstName.value : "";
    const lastName = form.lastName ? form.lastName.value : "";
    const password = form.password.value;
    const passwordConfirm = form.passwordConfirm ? form.passwordConfirm.value : password;

    const submitBtn = form.querySelector("button[type='submit']");
    const originalBtn = submitBtn ? submitBtn.innerHTML : "";
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Kaydediliyor...`;
    }

    try {
        const res = await registerUser({ email, firstName, lastName, password, passwordConfirm });
        if (!res.success) {
            showAuthError(res.message);
        } else {
            closeAuthModal();
            form.reset();
            showToast(`🎉 Hoş geldiniz, ${res.user.username}! Üyeliğiniz oluşturuldu. Ana sayfadasınız.`, "success");
            // Eğer profile.html veya başka sayfadaysa ana sayfaya yönlendir
            if (!window.location.pathname.endsWith("index.html") && window.location.pathname !== "/" && window.location.pathname !== "") {
                setTimeout(() => {
                    window.location.href = "index.html";
                }, 600);
            }
        }
    } finally {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalBtn;
        }
    }
}

// Çıkış Yap Fonksiyonu
function logoutUser() {
    if (window.RotaMotoApi && window.RotaMotoApi.isDbActive()) {
        window.RotaMotoApi.logout().catch(() => {});
    }
    localStorage.removeItem("rotamoto_current_user");
    updateAuthUI();
    showToast("👋 Başarıyla çıkış yapıldı.", "info");
}

// Sürücü Seviyesi ve Unvanı Hesapla (Tek kaynak: RIDER_RANK_THRESHOLDS)
function getRiderRankInfo(points) {
    const pts = Number.isFinite(Number(points)) ? Math.max(0, Number(points)) : 0;
    const isEn = (typeof currentLang !== "undefined" && currentLang !== "tr");
    const matched = RIDER_RANK_THRESHOLDS.find(lvl => pts >= lvl.minPoints) || RIDER_RANK_THRESHOLDS[RIDER_RANK_THRESHOLDS.length - 1];
    return {
        title: isEn ? matched.titleEn : matched.titleTr,
        level: matched.level,
        badgeColor: matched.badgeColor,
        nextThreshold: matched.nextThreshold,
        icon: matched.icon
    };
}

// Tüm Sürüş Loglarını Getir (ID ile tekrarsız birleşik liste)
function getAllRideLogs() {
    const dbLogs = Array.isArray(window.__rotamotoDbRideLogs) ? window.__rotamotoDbRideLogs : [];
    const customLogs = safeParseStorage("rotamoto_ride_logs", []);
    const logMap = new Map();
    dbLogs.forEach((l, i) => {
        if (!l || typeof l !== "object") return;
        logMap.set(String(l.id || `db_log_${i}`), l);
    });
    customLogs.forEach((l, i) => {
        if (!l || typeof l !== "object") return;
        const lid = String(l.id || `custom_log_${i}`);
        if (!logMap.has(lid)) logMap.set(lid, l);
    });
    MOCK_RIDE_LOGS.forEach(l => {
        if (!logMap.has(String(l.id))) {
            logMap.set(String(l.id), l);
        }
    });
    return Array.from(logMap.values());
}

// Bir Rotanın En Hızlı Sürücülerini & Sürüş Loglarını Getir
function getRouteLeaderboard(routeId) {
    const logs = getAllRideLogs().filter(log => String(log.routeId) === String(routeId));
    logs.sort((a, b) => (Number(a.durationMinutes) || 0) - (Number(b.durationMinutes) || 0));
    return logs;
}

// Sürüş Süresi Kaydet (Ride Log, Atomik Yazma & Puanlama)
function saveRideLog(routeId, durationHours, durationMins, notes) {
    const user = getCurrentUser();
    const isEn = (typeof currentLang !== "undefined" && currentLang !== "tr");
    if (!user || !user.id) {
        alert(isEn ? "Please log in to submit your ride time!" : "Sürüş sürenizi kaydetmek için lütfen giriş yapın!");
        if (typeof openAuthModal === "function") openAuthModal();
        return { success: false, code: "UNAUTHORIZED" };
    }

    const hoursNum = Number(durationHours || 0);
    const minsNum = Number(durationMins || 0);
    if (!Number.isFinite(hoursNum) || !Number.isFinite(minsNum) || hoursNum < 0 || minsNum < 0 || minsNum > 59 || hoursNum > 48) {
        alert(isEn ? "Please enter a valid ride duration (0-48 hr, 0-59 min)." : "Lütfen geçerli bir sürüş süresi giriniz (0-48 saat, 0-59 dk).");
        return { success: false, code: "INVALID_DURATION" };
    }
    const totalMinutes = Math.floor(hoursNum) * 60 + Math.floor(minsNum);
    if (totalMinutes <= 0) {
        alert(isEn ? "Please enter a valid ride duration." : "Lütfen geçerli bir sürüş süresi giriniz.");
        return { success: false, code: "INVALID_DURATION" };
    }

    const allRoutes = (typeof getStoredRoutes === "function") ? getStoredRoutes() : [];
    const cleanRouteId = String(routeId || "").trim();
    const route = allRoutes.find(r => String(r.id) === cleanRouteId);
    if (!cleanRouteId || !route) {
        alert(isEn ? "Selected route was not found or is not published." : "Seçilen rota bulunamadı veya yayında değil.");
        return { success: false, code: "INVALID_ROUTE" };
    }

    const distKm = Number(route.distanceKm) || 50;
    const diff = route.difficulty || "Orta";

    // Puanlama Algoritması
    let diffMultiplier = 1.3;
    if (diff === "Başlangıç") diffMultiplier = 1.0;
    if (diff === "Usta") diffMultiplier = 1.7;
    if (diff === "Efsane") diffMultiplier = 2.2;

    const basePoints = Math.round(distKm * diffMultiplier);
    const timeBonus = totalMinutes < 90 ? 50 : 25;
    const cleanNotes = (notes || "").trim();
    const notesBonus = cleanNotes.length > 5 ? 30 : 0;
    const totalPointsEarned = basePoints + timeBonus + notesBonus;

    const dateStr = new Date().toLocaleDateString(isEn ? 'en-US' : 'tr-TR', { day: '2-digit', month: 'long', year: 'numeric' });
    const hInt = Math.floor(hoursNum);
    const mInt = Math.floor(minsNum);
    const formattedDuration = hInt > 0
        ? `${hInt} ${isEn ? 'hr' : 'saat'} ${mInt} ${isEn ? 'min' : 'dk'}`
        : `${mInt} ${isEn ? 'min' : 'dk'}`;

    const newLog = {
        id: "log_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
        routeId: cleanRouteId,
        userId: String(user.id),
        userName: user.username,
        bikeModel: user.bikeModel || (isEn ? "Motorcycle" : "Motosiklet"),
        durationMinutes: totalMinutes,
        durationFormatted: formattedDuration,
        date: dateStr,
        notes: cleanNotes || (isEn ? "Ride logged by rider" : "Sürücü tarafından loglanan sürüş"),
        pointsEarned: totalPointsEarned
    };

    // Atomik kayıt: hata olursa kullanıcı XP ve rozetleri bozulmaz, tekrar denenebilir
    const prevLogs = safeParseStorage("rotamoto_ride_logs", []);
    const nextLogs = [newLog, ...prevLogs];
    const logSaveRes = safeSetStorage("rotamoto_ride_logs", nextLogs);
    if (!logSaveRes.ok) {
        alert(isEn ? "Could not save ride log (browser storage full). Please try again." : "Sürüş kaydı yazılamadı (depolama dolu). Lütfen tekrar deneyin.");
        return { success: false, code: "STORAGE_ERROR" };
    }

    const basePointsUser = Number.isFinite(Number(user.points)) ? Number(user.points) : 0;
    const nextPoints = basePointsUser + totalPointsEarned;
    const nextBadges = Array.isArray(user.badges) ? [...user.badges] : [];
    ALL_CLUB_BADGES.forEach(b => {
        if (nextPoints >= b.minPoints && !nextBadges.includes(b.name)) {
            nextBadges.push(b.name);
        }
    });

    const updatedUser = sanitizeSessionUser({
        ...user,
        points: nextPoints,
        badges: nextBadges
    });

    const curSaveRes = safeSetStorage("rotamoto_current_user", updatedUser);
    if (!curSaveRes.ok) {
        // Log kaydını geri al ki XP ile log uyuşmazlığı oluşmasın
        safeSetStorage("rotamoto_ride_logs", prevLogs);
        alert(isEn ? "Could not update user XP (storage full). Please try again." : "Kullanıcı puanı güncellenemedi (depolama dolu). Tekrar deneyin.");
        return { success: false, code: "STORAGE_ERROR" };
    }

    const regUsers = safeParseStorage("rotamoto_registered_users", []);
    const idx = regUsers.findIndex(u => String(u.id) === String(updatedUser.id));
    if (idx !== -1) {
        regUsers[idx] = { ...regUsers[idx], points: updatedUser.points, badges: updatedUser.badges };
        safeSetStorage("rotamoto_registered_users", regUsers);
    }

    if (typeof trackRouteMetric === "function") {
        trackRouteMetric(cleanRouteId, "uses");
    }

    if (window.RotaMotoApi && window.RotaMotoApi.isDbActive()) {
        window.RotaMotoApi.createRideLog(newLog).then((apiRes) => {
            if (apiRes && apiRes.ok && apiRes.data && apiRes.data.user) {
                const synced = sanitizeSessionUser(apiRes.data.user);
                safeSetStorage("rotamoto_current_user", synced);
                updateAuthUI();
            }
        }).catch(() => {});
    }

    updateAuthUI();

    const rankInfo = getRiderRankInfo(updatedUser.points);

    alert(isEn
        ? `🎉 Awesome ride! You completed the route in ${formattedDuration} and earned +${totalPointsEarned} XP Points!\nYour Rank: ${rankInfo.title}`
        : `🎉 Harika sürüş! Rotayı ${formattedDuration} sürede tamamladınız ve +${totalPointsEarned} Puan kazandınız!\nYeni Unvanınız: ${rankInfo.title}`);

    if (typeof openRouteModal === "function") {
        openRouteModal(cleanRouteId);
    }
    closeLogRideModal();
    return { success: true, log: newLog, user: updatedUser };
}

const LEGACY_DEFAULT_AVATARS = new Set([
    "assets/img_naked_coast.jpg",
    "assets/img_racing_mountain.jpg",
    "assets/img_cross_enduro.jpg",
    "assets/img_adventure_rain.jpg"
]);

function getDefaultAvatarSrc() {
    const theme = (typeof document !== "undefined" && document.documentElement.getAttribute("data-theme")) || "dark";
    return theme === "light" ? "assets/icons/avatar-default-light.svg" : "assets/icons/avatar-default-dark.svg";
}

function getUserAvatarSrc(user) {
    if (user && typeof user.avatar === "string") {
        const trimmed = user.avatar.trim();
        const isLegacyMotorDefault = !user.isDemo && LEGACY_DEFAULT_AVATARS.has(trimmed);
        if (trimmed && trimmed !== "null" && trimmed !== "undefined" && !trimmed.includes("avatar-default-") && !isLegacyMotorDefault) {
            return trimmed;
        }
    }
    return getDefaultAvatarSrc();
}

function syncThemeAvatars() {
    if (typeof document === "undefined") return;
    const defSrc = getDefaultAvatarSrc();
    document.querySelectorAll('img[src*="avatar-default-"]').forEach((img) => {
        img.src = defSrc;
    });
}

// Header ve Auth UI Güncelleyici
function updateAuthUI() {
    const user = getCurrentUser();
    const authActionsContainer = document.getElementById("headerAuthActions");
    if (!authActionsContainer) return;

    const isEn = (typeof currentLang !== "undefined" && currentLang !== "tr");

    if (user) {
        const isAdmin = String(user.role || '').toLowerCase() === 'admin';
        const rankInfo = getRiderRankInfo(user.points);
        const avatarSrc = getUserAvatarSrc(user);
        authActionsContainer.innerHTML = `
            <div class="user-profile-menu-wrapper" id="userProfileWrapper">
                <button class="user-profile-btn" onclick="toggleProfileDropdown(event)" title="${user.username}" style="gap:0; padding: 4px;">
                    <img src="${avatarSrc}" onerror="this.onerror=null; this.src=getDefaultAvatarSrc();" class="user-avatar-mini" alt="${user.username}" style="width:36px; height:36px; border-radius:50%; border:2px solid ${rankInfo.badgeColor}; object-fit:cover; display:block;" />
                    <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="color: var(--text-muted); margin-left:5px;" aria-hidden="true"><path d="M3 4.5L6 7.5L9 4.5"/></svg>
                </button>

                <div class="user-dropdown-menu" id="userDropdownMenu">
                    <div class="user-dropdown-header">
                        <strong style="color:var(--text-main); font-size:0.95rem; display:block;">${user.username}</strong>
                        <span style="font-size:0.8rem; color:var(--text-muted);">${isAdmin ? (isEn ? 'System Administrator' : 'Sistem Yöneticisi') : (user.bikeModel || '')}</span>
                        <div class="rank-progress-bar-container" style="margin-top:6px;">
                            <div class="rank-progress-bar" style="width: ${Math.min(100, (user.points / rankInfo.nextThreshold) * 100)}%;"></div>
                        </div>
                        <span style="font-size:0.72rem; color:var(--text-dim); display:block; margin-top:2px;">${user.points} / ${rankInfo.nextThreshold} XP (${isEn ? 'Next Level' : 'Sonraki Seviye'})</span>
                    </div>

                    <div class="user-dropdown-item" id="userDropdownPrimaryLink" onclick="window.location.href='${isAdmin ? 'admin.html' : 'profile.html'}'">
                        <i class="fa-solid ${isAdmin ? 'fa-shield-halved' : 'fa-id-badge'}" style="color:var(--primary);"></i>
                        <span>${isAdmin ? 'Admin Panel' : (isEn ? 'My Garage & Rider Profile' : 'Garajım & Sürücü Profilim')}</span>
                    </div>
                    <div class="user-dropdown-item" onclick="openProfileModal()">
                        <i class="fa-solid fa-user-gear" style="color:var(--text-muted);"></i>
                        <span>${isEn ? 'Quick Badges & Stats' : 'Hızlı Rozetler & İstatistik'}</span>
                    </div>
                    <div class="user-dropdown-item" onclick="openTopRidersModal()">
                        <i class="fa-solid fa-trophy" style="color:var(--accent-gold);"></i>
                        <span>${isEn ? 'Top Riders Leaderboard' : 'Şampiyon Sürücüler Tablosu'}</span>
                    </div>
                    <div class="user-dropdown-item" onclick="logoutUser()">
                        <i class="fa-solid fa-right-from-bracket" style="color:#ff3344;"></i>
                        <span>${isEn ? 'Log Out' : 'Çıkış Yap'}</span>
                    </div>
                </div>
            </div>
        `;
        document.querySelectorAll('[data-i18n="navProfileLink"]').forEach((el) => {
            if (isAdmin) {
                el.setAttribute('href', 'admin.html');
                el.innerHTML = `<i class="fa-solid fa-shield-halved" style="color:var(--primary);"></i> Admin Panel`;
            } else {
                el.setAttribute('href', 'profile.html');
                if (typeof t === 'function') {
                    el.innerHTML = t('navProfileLink');
                }
            }
        });
    } else {
        authActionsContainer.innerHTML = `
            <button type="button" class="btn-nav-login" onclick="openAuthModal('login')">
                ${isEn ? 'Sign In' : 'Giriş Yap'}
            </button>
            <button type="button" class="btn-nav-register" onclick="openAuthModal('register')">
                ${isEn ? 'Sign Up' : 'Üye Ol'}
            </button>
        `;
        document.querySelectorAll('[data-i18n="navProfileLink"]').forEach((el) => {
            el.setAttribute('href', 'profile.html');
            if (typeof t === 'function') {
                el.innerHTML = t('navProfileLink');
            }
        });
    }
}

function toggleProfileDropdown(event) {
    if (event) event.stopPropagation();
    const wrapper = document.getElementById("userProfileWrapper");
    if (wrapper) {
        wrapper.classList.toggle("open");
    }
}

document.addEventListener("click", (e) => {
    const wrapper = document.getElementById("userProfileWrapper");
    if (wrapper && !wrapper.contains(e.target)) {
        wrapper.classList.remove("open");
    }
});

/* Modal Opener & Helper Functions */
function openAuthModal(defaultTab = 'login') {
    const modal = document.getElementById("authModalBackdrop");
    if (modal) {
        if (typeof switchAuthTab === "function") {
            const target = defaultTab === 'register' ? 'register' : (defaultTab === 'admin' ? 'admin' : 'login');
            switchAuthTab(target);
        }
        modal.classList.add("active");
        document.body.style.overflow = "hidden";
    }
}

function closeAuthModal() {
    const modal = document.getElementById("authModalBackdrop");
    if (modal) modal.classList.remove("active");
    document.body.style.overflow = "";
}

function switchAuthTab(tab) {
    const loginForm = document.getElementById("authLoginForm");
    const regForm = document.getElementById("authRegisterForm");
    const adminPanel = document.getElementById("authAdminPanel");
    const tabLoginBtn = document.getElementById("tabLoginBtn");
    const tabRegBtn = document.getElementById("tabRegisterBtn");
    const tabAdminBtn = document.getElementById("tabAdminBtn");

    if (loginForm) loginForm.style.display = tab === 'login' ? "block" : "none";
    if (regForm) regForm.style.display = tab === 'register' ? "block" : "none";
    if (adminPanel) adminPanel.style.display = tab === 'admin' ? "block" : "none";

    if (tabLoginBtn) tabLoginBtn.classList.toggle("active", tab === 'login');
    if (tabRegBtn) tabRegBtn.classList.toggle("active", tab === 'register');
    if (tabAdminBtn) tabAdminBtn.classList.toggle("active", tab === 'admin');
}

function quickDemoLogin(userId) {
    const users = getAllUsers();
    const target = users.find(u => u.id === userId) || DEMO_USERS[0];
    localStorage.setItem("rotamoto_current_user", JSON.stringify(target));
    updateAuthUI();
    closeAuthModal();
    const isEn = (typeof currentLang !== "undefined" && currentLang !== "tr");
    alert(isEn ? `Logged in as ${target.username}!` : `${target.username} olarak hızlı giriş yapıldı!`);
}

function openLogRideModal(routeId) {
    const user = getCurrentUser();
    if (!user) {
        alert(currentLang === 'en' ? 'Please log in to submit your ride time!' : 'Sürüş sürenizi kaydetmek için lütfen önce giriş yapın!');
        openAuthModal();
        return;
    }

    const modal = document.getElementById("logRideModalBackdrop");
    const routeIdInput = document.getElementById("logRideRouteId");
    const titleEl = document.getElementById("logRideRouteTitle");

    const allRoutes = getStoredRoutes();
    const route = allRoutes.find(r => r.id === routeId);

    if (routeIdInput) routeIdInput.value = routeId;
    if (titleEl && route) {
        const isEn = (typeof currentLang !== "undefined" && currentLang !== "tr");
        titleEl.textContent = isEn ? (route.titleEn || route.title) : route.title;
    }

    if (modal) {
        modal.classList.add("active");
        document.body.style.overflow = "hidden";
    }
}

function closeLogRideModal() {
    const modal = document.getElementById("logRideModalBackdrop");
    if (modal) modal.classList.remove("active");
    document.body.style.overflow = "";
}

function submitLogRideForm() {
    const routeId = document.getElementById("logRideRouteId")?.value;
    const hours = document.getElementById("logRideHours")?.value || 0;
    const mins = document.getElementById("logRideMins")?.value || 0;
    const notes = document.getElementById("logRideNotes")?.value || "";

    if (!routeId) return;
    saveRideLog(routeId, hours, mins, notes);
}

function openProfileModal() {
    const user = getCurrentUser();
    if (!user) return;

    const modal = document.getElementById("profileModalBackdrop");
    const container = document.getElementById("profileModalContent");
    if (!modal || !container) return;

    const isEn = (typeof currentLang !== "undefined" && currentLang !== "tr");
    const rankInfo = getRiderRankInfo(user.points);
    const userLogs = getAllRideLogs().filter(log => log.userId === user.id);

    const badgesHtml = (user.badges || []).map(b => `
        <span class="rider-badge-pill">${b}</span>
    `).join('');

    const logsHtml = userLogs.length > 0 ? userLogs.map(log => {
        const route = getStoredRoutes().find(r => r.id === log.routeId);
        const rTitle = route ? (isEn ? (route.titleEn || route.title) : route.title) : log.routeId;
        return `
            <div class="user-ride-log-card">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                    <strong style="color:var(--text-main); font-size:0.95rem;">${rTitle}</strong>
                    <span style="color:var(--primary); font-family:var(--font-heading); font-weight:800; font-size:0.9rem;">⏱️ ${log.durationFormatted}</span>
                </div>
                <p style="font-size:0.82rem; color:var(--text-muted); margin-bottom:4px;">${log.notes}</p>
                <div style="display:flex; justify-content:space-between; font-size:0.75rem; color:var(--text-dim);">
                    <span><i class="fa-regular fa-calendar"></i> ${log.date}</span>
                    <span style="color:var(--accent-gold); font-weight:700;">+${log.pointsEarned} XP</span>
                </div>
            </div>
        `;
    }).join('') : `<p style="color:var(--text-muted); font-size:0.85rem;">${isEn ? 'No recorded rides yet. Ride a route and log your time!' : 'Henüz kaydedilmiş sürüşünüz yok. Bir rotayı sürüp sürenizi loglayın!'}</p>`;

    container.innerHTML = `
        <div class="profile-header-card">
            <img src="${getUserAvatarSrc(user)}" onerror="this.onerror=null; this.src=getDefaultAvatarSrc();" class="profile-avatar-large" alt="${user.username}" />
            <div>
                <h3 style="font-family:var(--font-heading); font-size:1.6rem; font-weight:800; color:var(--text-main);">${user.username}</h3>
                <p style="color:var(--text-muted); font-size:0.9rem;"><i class="fa-solid fa-motorcycle" style="color:var(--primary);"></i> ${user.bikeModel} • ${user.bikeCategoryName}</p>
                
                <div style="display:flex; align-items:center; gap:0.6rem; margin-top:0.5rem; flex-wrap:wrap;">
                    <span class="badge" style="background:${rankInfo.badgeColor}; color:#fff; font-size:0.85rem;">${rankInfo.title}</span>
                    <span style="font-family:var(--font-heading); font-weight:800; color:var(--accent-gold); font-size:1.1rem;">${user.points} XP Puan</span>
                </div>
            </div>
        </div>

        <div style="margin-bottom:1.5rem;">
            <h4 style="font-family:var(--font-heading); font-size:1.05rem; color:var(--text-main); margin-bottom:0.6rem;"><i class="fa-solid fa-medal" style="color:var(--accent-gold);"></i> ${isEn ? 'Earned Badges & Achievements' : 'Kazanılan Rozetler & Başarılar'}</h4>
            <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
                ${badgesHtml}
            </div>
        </div>

        <div>
            <h4 style="font-family:var(--font-heading); font-size:1.05rem; color:var(--text-main); margin-bottom:0.8rem;"><i class="fa-solid fa-clock-rotate-left" style="color:var(--primary);"></i> ${isEn ? 'Ride History & Completed Times' : 'Sürüş Geçmişim & Sürelerim'} (${userLogs.length})</h4>
            <div style="display:flex; flex-direction:column; gap:0.6rem; max-height:260px; overflow-y:auto;">
                ${logsHtml}
            </div>
        </div>
    `;

    modal.classList.add("active");
    document.body.style.overflow = "hidden";
}

function closeProfileModal() {
    const modal = document.getElementById("profileModalBackdrop");
    if (modal) modal.classList.remove("active");
    document.body.style.overflow = "";
}

function openTopRidersModal() {
    const modal = document.getElementById("topRidersModalBackdrop");
    const container = document.getElementById("topRidersListContainer");
    if (!modal || !container) return;

    const isEn = (typeof currentLang !== "undefined" && currentLang !== "tr");
    const users = getAllUsers();
    users.sort((a, b) => b.points - a.points);

    const rowsHtml = users.map((u, idx) => {
        const rankInfo = getRiderRankInfo(u.points);
        let medalIcon = `#${idx + 1}`;
        if (idx === 0) medalIcon = '🥇';
        if (idx === 1) medalIcon = '🥈';
        if (idx === 2) medalIcon = '🥉';

        return `
            <div class="top-rider-row ${idx === 0 ? 'rank-1' : ''}">
                <div style="font-family:var(--font-heading); font-size:1.3rem; font-weight:900; width:36px; text-align:center;">${medalIcon}</div>
                <img src="${getUserAvatarSrc(u)}" onerror="this.onerror=null; this.src=getDefaultAvatarSrc();" style="width:40px; height:40px; border-radius:50%; object-fit:cover; border:1px solid var(--border-glass);" />
                <div style="flex:1;">
                    <strong style="color:var(--text-main); font-size:0.95rem; display:block;">${u.username}</strong>
                    <small style="color:var(--text-muted); font-size:0.78rem;">${u.bikeModel}</small>
                </div>
                <div style="text-align:right;">
                    <span style="font-family:var(--font-heading); font-weight:800; color:var(--accent-gold); font-size:1.05rem;">${u.points} XP</span>
                    <span class="badge" style="background:${rankInfo.badgeColor}; color:#fff; font-size:0.7rem; display:block; margin-top:2px;">${rankInfo.title}</span>
                </div>
            </div>
        `;
    }).join('');

    container.innerHTML = rowsHtml;
    modal.classList.add("active");
    document.body.style.overflow = "hidden";
}

function closeTopRidersModal() {
    const modal = document.getElementById("topRidersModalBackdrop");
    if (modal) modal.classList.remove("active");
    document.body.style.overflow = "";
}

