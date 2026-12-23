// Developed by 0zguray
/**
 * RotaMoto - Küresel & Yerel Motosiklet Rotaları Veri Deposu (TR/EN Uyumlu)
 */
const MOCK_ROUTES = [
    // 🛵 NAKED / STREETFIGHTER ROTASI 1 (BURSA MUDANYA - TİRİLYE - GÖLYAZI)
    {
        id: "mudanya-tirilye-naked",
        title: "Bursa Mudanya - Tirilye - Gölyazı Virajları",
        titleEn: "Bursa Mudanya - Tirilye - Gölyazı Twisties",
        tagline: "Naked Motorcular İçin Çevik Virajlar ve Zeytin Kokulu Kıyı Yolu",
        taglineEn: "Agile curves and coastal roads for Naked motorcycle riders",
        region: "Türkiye 🇹🇷",
        country: "Türkiye 🇹🇷",
        countryEn: "Turkey 🇹🇷",
        bikeCategory: "touring-chopper",
        bikeCategoryName: "🛵 Naked / Streetfighter",
        category: "bol-viraj",
        difficulty: "Orta",
        difficultyEn: "Medium",
        socialTag: "🎥 YouTube Motovlog İkonik",
        curvatureRating: 8.8,
        turnCount: 112,
        terrainType: "%96 Temiz Pürüzsüz Asfalt",
        terrainTypeEn: "%96 Smooth Pavement Asphalt",
        asphaltQuality: "%96 Asfalt",
        distanceKm: 58.5,
        estimatedDuration: "1 saat 10 dk",
        elevationMin: 5,
        elevationMax: 240,
        elevationGain: 480,
        startPoint: "Mudanya Marina",
        endPoint: "Gölyazı Köyü",
        recommendedBikes: ["Naked", "Streetfighter", "Roadster"],
        image: "assets/img_naked_coast.jpg",
        gallery: ["assets/img_naked_coast.jpg", "assets/img_adventure_pitstop.jpg"],
        cautionNote: "⚠️ Tirilye sokaklarında arnavut kaldırımı taşlara ve dar virajlara dikkat edin.",
        cautionNoteEn: "⚠️ Watch out for cobblestone sections and narrow corners in Tirilye.",
        weather: { temp: "24°C", condition: "Güneşli", wind: "12 km/h B" },
        coordinates: [
            [40.37734, 28.88063],
            [40.39146, 28.79931],
            [40.17184, 28.68159]
        ],
        pitstops: [
            {
                title: "Tirilye Motorcu Kahvesi & Çay Terası",
                titleEn: "Tirilye Biker Cafe & Tea Terrace",
                category: "cafe",
                icon: "☕",
                lat: 40.39146,
                lng: 28.79931,
                desc: "Motorcuların cuma-pazar buluşma noktası. Tarihi çınar altı çay ve deniz manzarası.",
                descEn: "Famous weekend rider pitstop. Enjoy tea under plane trees overlooking the sea.",
                image: "assets/img_adventure_pitstop.jpg",
                reviews: [
                    {
                        id: "pr_m1",
                        userName: "Ahmet 'TR' Demir",
                        rating: 9.5,
                        date: "02 Eylül 2026",
                        comment: "Tarihi çınar altında çay içmek ve deniz manzarası harika. Motor park yeri geniş.",
                        commentEn: "Tea under plane trees with sea view is awesome. Great bike parking."
                    },
                    {
                        id: "pr_m2",
                        userName: "Selin Motovlog",
                        rating: 9.0,
                        date: "29 Ağustos 2026",
                        comment: "Motorcu dostu mekan, gözlemeler ve taze kahve mükemmel!",
                        commentEn: "Biker friendly cafe, delicious pancakes and coffee!"
                    }
                ]
            }
        ],
        waypoints: [
            { lat: 40.37734, lng: 28.88063, title: "Mudanya İskelesi", desc: "Başlangıç" },
            { lat: 40.39146, lng: 28.79931, title: "Tirilye Motorcu Kahvesi", desc: "Mola Durağı" },
            { lat: 40.17184, lng: 28.68159, title: "Gölyazı Köyü", desc: "Varış Noktası" }
        ],
        elevationProfile: [
            [0, 10], [58.5, 85]
        ],
        reviews: [
            {
                id: "r_n1",
                userName: "Uğur 'MT' Arslan",
                bike: "Yamaha MT-07",
                rating: 9.5,
                date: "04 Eylül 2026",
                comment: "Naked motorlar için tam bir terapi yolu. Rüzgar yormuyor, virajlar ritmik!",
                commentEn: "Therapeutic road for Naked bikes. Smooth twisties and great coffee!"
            }
        ]
    },

    // 🛵 NAKED MOTOR ROTASI 2 (İSTANBUL ŞİLE - AĞVA)
    {
        id: "sile-agva-naked",
        title: "İstanbul Şile - Ağva Kıyı Virajları",
        titleEn: "Istanbul Şile - Ağva Coastal Twisties",
        tagline: "Motovlogcuların ve Hafta Sonu Motor Gruplarının Favori Rotası",
        taglineEn: "Top choice for weekend motorcycle groups and motovloggers",
        region: "Türkiye 🇹🇷",
        country: "Türkiye 🇹🇷",
        countryEn: "Turkey 🇹🇷",
        bikeCategory: "touring-chopper",
        bikeCategoryName: "🛵 Naked / Streetfighter",
        category: "bol-viraj",
        difficulty: "Orta",
        difficultyEn: "Medium",
        socialTag: "🔥 Instagram Reels Trend Rota",
        curvatureRating: 9.0,
        turnCount: 132,
        terrainType: "%94 Pürüzsüz Asfalt",
        terrainTypeEn: "%94 Smooth Asphalt",
        asphaltQuality: "%94 Asfalt",
        distanceKm: 52.0,
        estimatedDuration: "1 saat 05 dk",
        elevationMin: 15,
        elevationMax: 210,
        elevationGain: 510,
        startPoint: "Şile Feneri",
        endPoint: "Ağva Nehir Kıyısı",
        recommendedBikes: ["Naked", "Streetfighter", "Cruiser"],
        image: "assets/img_naked_coast.jpg",
        gallery: ["assets/img_naked_coast.jpg", "assets/img_adventure_pitstop.jpg"],
        cautionNote: "⚠️ Orman içi gölgeli virajlarda nem kalabilir.",
        cautionNoteEn: "⚠️ Shaded forest corners may retain morning moisture.",
        weather: { temp: "23°C", condition: "Açık", wind: "14 km/h" },
        coordinates: [
            [41.16446, 29.60767],
            [41.14990, 29.72453],
            [41.13330, 29.84098],
            [41.12803, 29.98636]
        ],
        pitstops: [
            {
                title: "Kabaköz Motorcuların Gözlemecisi",
                titleEn: "Kabaköz Biker Pancake House",
                category: "cafe",
                icon: "☕",
                lat: 41.14990,
                lng: 29.72453,
                desc: "Tüm motovlogcuların durup gözleme yediği meşhur mola yeri.",
                descEn: "Iconic pitstop stop for motovloggers serving hot Turkish flatbread.",
                image: "assets/img_adventure_pitstop.jpg",
                reviews: [
                    {
                        id: "pr_s1",
                        userName: "Kaan Rider",
                        rating: 9.0,
                        date: "25 Ağustos 2026",
                        comment: "Sıcak gözleme ve demleme çay tam viraj arası molasına layık.",
                        commentEn: "Hot pancakes and brewed tea perfect for mid-ride rest."
                    }
                ]
            }
        ],
        waypoints: [
            { lat: 41.16446, lng: 29.60767, title: "Şile Çıkışı", desc: "Başlangıç" },
            { lat: 41.14990, lng: 29.72453, title: "Kabaköz Mola Yeri", desc: "Gözleme & Çay" },
            { lat: 41.13330, lng: 29.84098, title: "Akçakese Kıyı Hattı", desc: "Viraj Geçişi" },
            { lat: 41.12803, lng: 29.98636, title: "Ağva Nehir Kıyısı", desc: "Varış Noktası" }
        ],
        elevationProfile: [
            [0, 20], [52, 15]
        ],
        reviews: [
            {
                id: "r_n2",
                userName: "Volkan Motovlog",
                bike: "Kawasaki Z900",
                rating: 9.0,
                date: "28 Ağustos 2026",
                comment: "Şile yolunun viraj akışı Naked motor için mükemmel.",
                commentEn: "Flowing twisties along Şile road perfect for Naked bikes."
            }
        ]
    },

    // 🏎️ RACING / SUPERSPORT ROTASI 1 (TEKİRDAĞ UÇMAKDERE)
    {
        id: "ucmakdere-virajlari",
        title: "Tekirdağ Uçmakdere Viraj Rotası",
        titleEn: "Tekirdağ Uçmakdere Coastal Curves",
        tagline: "Deniz Manzaralı Pürüzsüz Sıcak Asfaltlı Viraj Fırtınası",
        taglineEn: "Iconic coastal curve series with high asphalt grip",
        region: "Türkiye 🇹🇷",
        country: "Türkiye 🇹🇷",
        countryEn: "Turkey 🇹🇷",
        bikeCategory: "racing",
        bikeCategoryName: "🏎️ Racing / Supersport",
        category: "bol-viraj",
        difficulty: "Usta",
        difficultyEn: "Master",
        socialTag: "🎥 YouTube Motovlog İkonik",
        curvatureRating: 9.6,
        turnCount: 148,
        terrainType: "%95 Sıcak Asfalt (Yüksek Yol Tutuşu)",
        terrainTypeEn: "%95 High-Grip Hot Asphalt",
        asphaltQuality: "%95 Asfalt",
        distanceKm: 46.5,
        estimatedDuration: "1 saat 15 dk",
        elevationMin: 5,
        elevationMax: 340,
        elevationGain: 680,
        startPoint: "Kumbağ",
        endPoint: "Şarköy",
        recommendedBikes: ["Racing / Supersport", "Naked", "Sport Touring"],
        image: "assets/img_racing_mountain.jpg",
        gallery: ["assets/img_racing_mountain.jpg", "assets/img_adventure_pitstop.jpg"],
        cautionNote: "⚠️ Deniz nemine bağlı viraj içlerinde zemin kontrolüne dikkat edin.",
        cautionNoteEn: "⚠️ Check corner entry grip due to sea moisture.",
        weather: { temp: "25°C", condition: "Açık", wind: "18 km/h" },
        coordinates: [
            [40.86951, 27.45701],
            [40.79921, 27.36530],
            [40.61954, 27.11485]
        ],
        pitstops: [
            {
                title: "Uçmakdere Paraşütü Tepesi Motorcu Çay Bahçesi",
                titleEn: "Uçmakdere Paragliding Hill Biker Rest",
                category: "cafe",
                icon: "☕",
                lat: 40.79921,
                lng: 27.36530,
                desc: "Marmara'nın en meşhur motorcu mola yeri.",
                descEn: "Most famous rider pitstop in Marmara region.",
                image: "assets/img_adventure_pitstop.jpg",
                reviews: [
                    {
                        id: "pr_u1",
                        userName: "Kaan 'Apex'",
                        rating: 10.0,
                        date: "24 Ağustos 2026",
                        comment: "Marmara'nın 1 numaralı motorcu mola tepesi! Manzara 10/10.",
                        commentEn: "Number 1 biker pitstop hill! View is 10/10."
                    }
                ]
            }
        ],
        waypoints: [
            { lat: 40.86951, lng: 27.45701, title: "Kumbağ Sahil", desc: "Başlangıç" },
            { lat: 40.79921, lng: 27.36530, title: "Uçmakdere Paraşüt Tepesi", desc: "Motorcu Mola Noktası" },
            { lat: 40.61954, lng: 27.11485, title: "Şarköy Limanı", desc: "Varış Noktası" }
        ],
        elevationProfile: [
            [0, 15], [46.5, 10]
        ],
        reviews: [
            {
                id: "r1",
                userName: "Kaan 'Apex' Yılmaz",
                bike: "Yamaha R1M",
                rating: 9.8,
                date: "24 Ağustos 2026",
                comment: "Viraj yatış açısı arayan racing motorcular için biçilmiş kaftan.",
                commentEn: "Perfect lean-angle corners for supersport riders."
            }
        ]
    },

    // 🏎️ RACING / SUPERSPORT ROTASI 2 (STELVIO PASS - İTALYA)
    {
        id: "stelvio-pass-italy",
        title: "Stelvio Pass (Passo dello Stelvio) - İtalya",
        titleEn: "Stelvio Pass (Passo dello Stelvio) - Italy",
        tagline: "48 Saç Tokası Virajlı Alplerin 2757m Zirve Rotası",
        taglineEn: "Legendary Alpine 2757m summit road with 48 hairpins",
        region: "İtalya 🇮🇹",
        country: "İtalya 🇮🇹",
        countryEn: "Italy 🇮🇹",
        bikeCategory: "racing",
        bikeCategoryName: "🏎️ Racing / Supersport",
        category: "bol-viraj",
        difficulty: "Efsane",
        difficultyEn: "Legendary",
        socialTag: "🔥 Instagram Reels Trend Rota",
        curvatureRating: 10.0,
        turnCount: 48,
        terrainType: "%100 Pürüzsüz İtalyan Dağ Asfaltı",
        terrainTypeEn: "%100 Smooth Italian Mountain Asphalt",
        asphaltQuality: "%100 Asfalt",
        distanceKm: 47.0,
        estimatedDuration: "1 saat 10 dk",
        elevationMin: 950,
        elevationMax: 2757,
        elevationGain: 1807,
        startPoint: "Bormio",
        endPoint: "Prato allo Stelvio",
        recommendedBikes: ["Racing / Supersport", "Supermoto", "Naked"],
        image: "assets/img_racing_mountain.jpg",
        gallery: ["assets/img_racing_mountain.jpg", "assets/img_adventure_pitstop.jpg"],
        cautionNote: "⚠️ 48 keskin saç tokası virajı zihinsel ve fiziksel odaklanma gerektirir.",
        cautionNoteEn: "⚠️ 48 tight hairpin bends require constant clutch and brake control.",
        weather: { temp: "12°C", condition: "Alp Havası", wind: "15 km/h" },
        coordinates: [
            [46.4689, 10.3712],
            [46.5289, 10.4567],
            [46.6189, 10.5912]
        ],
        pitstops: [
            {
                title: "Passo dello Stelvio Biker Hut (2757m)",
                titleEn: "Passo dello Stelvio Biker Hut (2757m)",
                category: "cafe",
                icon: "☕",
                lat: 46.5289,
                lng: 10.4567,
                desc: "Alplerin zirvesinde espresso ve sosisli mola durağı.",
                descEn: "High alpine summit coffee and bratwurst stop.",
                image: "assets/img_adventure_pitstop.jpg",
                reviews: [
                    {
                        id: "pr_st1",
                        userName: "Marco R.",
                        rating: 10.0,
                        date: "01 Eylül 2026",
                        comment: "High altitude espresso at 2757m after 48 hairpins is unbeatable!",
                        commentEn: "High altitude espresso at 2757m after 48 hairpins is unbeatable!"
                    }
                ]
            }
        ],
        waypoints: [
            { lat: 46.4689, lng: 10.3712, title: "Bormio", desc: "Başlangıç" },
            { lat: 46.5289, lng: 10.4567, title: "Stelvio Zirvesi (2757m)", desc: "Mola Yeri" },
            { lat: 46.6189, lng: 10.5912, title: "Prato allo Stelvio", desc: "Varış Noktası" }
        ],
        elevationProfile: [
            [0, 950], [47, 910]
        ],
        reviews: [
            {
                id: "gr1",
                userName: "Marco R.",
                bike: "Ducati Panigale V4",
                rating: 10.0,
                date: "01 Eylül 2026",
                comment: "Her supersport sürücüsünün hayali!",
                commentEn: "A holy grail ride for every supersport rider!"
            }
        ]
    },

    // 🏔️ CROSS / ENDURO ROTASI (KAZDAĞLARI OFF-ROAD)
    {
        id: "kazdaglari-offroad-zirve",
        title: "Kazdağları Zirve & Sarıkız Off-Road Patikası",
        titleEn: "Kaz Mountains Summit & Sarıkız Off-Road Trail",
        tagline: "Toprak, Mıcır, Kayalık ve Derin Dağ Orman İçi Parkur",
        taglineEn: "Dirt, gravel, rocky trails, and deep forest off-road path",
        region: "Türkiye 🇹🇷",
        country: "Türkiye 🇹🇷",
        countryEn: "Turkey 🇹🇷",
        bikeCategory: "cross-enduro",
        bikeCategoryName: "🏔️ Cross / Enduro / Off-Road",
        category: "dag-gecidi",
        difficulty: "Efsane",
        difficultyEn: "Legendary",
        socialTag: "⭐ Motor Topluluğu Onaylı",
        curvatureRating: 9.9,
        turnCount: 210,
        terrainType: "%85 Toprak / Mıcır / Dik Kayalık Patika",
        terrainTypeEn: "%85 Dirt / Gravel / Steep Rocky Trail",
        asphaltQuality: "%15 Aşınmış Yol - %85 Arazi",
        distanceKm: 54.0,
        estimatedDuration: "2 saat 40 dk",
        elevationMin: 120,
        elevationMax: 1740,
        elevationGain: 1620,
        startPoint: "Zeytinli",
        endPoint: "Sarıkız Zirvesi (1740m)",
        recommendedBikes: ["Cross / Hard Enduro", "Soft Enduro"],
        image: "assets/img_cross_enduro.jpg",
        gallery: ["assets/img_cross_enduro.jpg", "assets/img_adventure_pitstop.jpg"],
        cautionNote: "⚠️ Yol asfalt değildir! Dişli arazi lastiği şarttır.",
        cautionNoteEn: "⚠️ Road is not paved! Knobby off-road tires required.",
        weather: { temp: "16°C", condition: "Rüzgarlı", wind: "24 km/h" },
        coordinates: [
            [39.61676, 26.93122],
            [39.73673, 27.19536],
            [39.92848, 27.25864]
        ],
        pitstops: [
            {
                title: "Hanlar Mevkii Enduro Mola Kampı",
                titleEn: "Hanlar Spot Enduro Pitstop Camp",
                category: "cafe",
                icon: "☕",
                lat: 39.73673,
                lng: 27.19536,
                desc: "Çamur geçişi öncesi dağ çayı.",
                descEn: "Mountain tea and rest stop before deep mud sections.",
                image: "assets/img_adventure_pitstop.jpg",
                reviews: [
                    {
                        id: "pr_k1",
                        userName: "Tarkan 'Dirt'",
                        rating: 9.5,
                        date: "12 Ağustos 2026",
                        comment: "Endurocular için harika mola tesisi. Sıcak çay ve soba ortamı.",
                        commentEn: "Great pitstop camp for Enduro riders. Hot tea and cozy fireplace."
                    }
                ]
            }
        ],
        waypoints: [
            { lat: 39.61676, lng: 26.93122, title: "Zeytinli Çıkışı", desc: "Başlangıç" },
            { lat: 39.73673, lng: 27.19536, title: "Hanlar Mola Kampı", desc: "Enduro Pitstop" },
            { lat: 39.92848, lng: 27.25864, title: "Kazdağları Yenice Geçidi", desc: "Varış Noktası" }
        ],
        elevationProfile: [
            [0, 120], [54, 1740]
        ],
        reviews: [
            {
                id: "r3",
                userName: "Tarkan 'Dirt' Eren",
                bike: "KTM 300 EXC",
                rating: 9.6,
                date: "12 Ağustos 2026",
                comment: "Cross ve Endurocular için cennet!",
                commentEn: "Paradise for Cross & Enduro riders!"
            }
        ]
    },

    // 🧳 ADVENTURE / TOURING ROTASI (TOROS DAĞLARI)
    {
        id: "toroslar-adventure-rotasi",
        title: "Antalya Toros Dağları & Köprülü Kanyon Rotası",
        titleEn: "Antalya Taurus Mountains & Köprülü Canyon Tour",
        tagline: "Uzun Yol, Kanyon Geçitleri, Kamp Alanları & Virajlı Dağ Yolu",
        taglineEn: "Long-distance tour, canyon passes, camping & mountain twisties",
        region: "Türkiye 🇹🇷",
        country: "Türkiye 🇹🇷",
        countryEn: "Turkey 🇹🇷",
        bikeCategory: "adventure",
        bikeCategoryName: "🧳 Adventure / Touring",
        category: "dag-gecidi",
        difficulty: "Orta",
        difficultyEn: "Medium",
        socialTag: "⭐ Motor Topluluğu Onaylı",
        curvatureRating: 9.2,
        turnCount: 154,
        terrainType: "%80 Asfalt - %20 Stabilize Dağ Yolu",
        terrainTypeEn: "%80 Paved - %20 Unpaved Mountain Road",
        asphaltQuality: "%80 Asfalt",
        distanceKm: 185.0,
        estimatedDuration: "3 saat 30 dk",
        elevationMin: 40,
        elevationMax: 1450,
        elevationGain: 1410,
        startPoint: "Manavgat",
        endPoint: "Eğirdir Gölü",
        recommendedBikes: ["Adventure Touring", "Dual-Sport"],
        image: "assets/img_adventure_rain.jpg",
        gallery: ["assets/img_adventure_rain.jpg", "assets/img_adventure_pitstop.jpg"],
        cautionNote: "⚠️ Yan çantalarınız sağlam kilitli olmalı.",
        cautionNoteEn: "⚠️ Secure your luggage panniers tight.",
        weather: { temp: "27°C", condition: "Güneşli", wind: "10 km/h" },
        coordinates: [
            [36.79512, 31.42493],
            [37.38791, 30.79778],
            [37.87020, 30.84868]
        ],
        pitstops: [
            {
                title: "Köprülü Kanyon Biker Camp & Restoran",
                titleEn: "Köprülü Canyon Biker Camp & Dining",
                category: "cafe",
                icon: "☕",
                lat: 37.38791,
                lng: 30.79778,
                desc: "Kanyon kenarında taze alabalık ve çay.",
                descEn: "Fresh trout and tea right by the canyon stream.",
                image: "assets/img_adventure_pitstop.jpg",
                reviews: [
                    {
                        id: "pr_a1",
                        userName: "Erhan 'GS'",
                        rating: 9.5,
                        date: "02 Eylül 2026",
                        comment: "Nehir kenarında taze alabalık ve dinlenme harika.",
                        commentEn: "Fresh trout by the river and great relaxation."
                    }
                ]
            }
        ],
        waypoints: [
            { lat: 36.79512, lng: 31.42493, title: "Manavgat Çıkışı", desc: "Başlangıç" },
            { lat: 37.38791, lng: 30.79778, title: "Toroslar Geçidi Pitstop", desc: "Alabalık & Çay" },
            { lat: 37.87020, lng: 30.84868, title: "Eğirdir Gölü Sahili", desc: "Varış Noktası" }
        ],
        elevationProfile: [
            [0, 40], [185, 920]
        ],
        reviews: [
            {
                id: "r_adv1",
                userName: "Erhan 'GS' Yılmaz",
                bike: "BMW R1250GS",
                rating: 9.5,
                date: "02 Eylül 2026",
                comment: "2 gün kafa dinlemek için harika bir Adventure rotası.",
                commentEn: "Great 2-day Adventure tour to relax and enjoy mountain views."
            }
        ]
    }
];

// Yıldız ve Değerlendirme Yardımcı Fonksiyonları
function getRouteAverageRating(route) {
    if (!route || !route.reviews || route.reviews.length === 0) {
        return route && route.curvatureRating ? route.curvatureRating : 9.0;
    }
    const sum = route.reviews.reduce((acc, rev) => acc + (parseFloat(rev.rating) || 0), 0);
    return Math.round((sum / route.reviews.length) * 10) / 10;
}

function getPitstopAverageRating(pitstop) {
    if (!pitstop || !pitstop.reviews || pitstop.reviews.length === 0) {
        return 9.5;
    }
    const sum = pitstop.reviews.reduce((acc, rev) => acc + (parseFloat(rev.rating) || 0), 0);
    return Math.round((sum / pitstop.reviews.length) * 10) / 10;
}

function getStarRatingHtml(rating, maxStars = 10) {
    const score = Math.max(0, Math.min(maxStars, parseFloat(rating) || 0));
    let html = `<div class="star-rating-display" title="${score.toFixed(1)} / ${maxStars}">`;
    
    for (let i = 1; i <= maxStars; i++) {
        if (score >= i) {
            html += '<i class="fa-solid fa-star text-gold"></i>';
        } else if (score >= i - 0.5) {
            html += '<i class="fa-solid fa-star-half-stroke text-gold"></i>';
        } else {
            html += '<i class="fa-regular fa-star text-dim"></i>';
        }
    }
    
    html += ` <span class="rating-num-badge"><strong>${score.toFixed(1)}</strong>/${maxStars}</span></div>`;
    return html;
}

function safeParseMockStorage(key, fallback) {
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
        console.warn("Corrupt JSON ignored in localStorage key:", key, e);
        return fallback;
    }
}

function safeWriteMockStorage(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        return { ok: true };
    } catch (e) {
        console.error("Storage write error on key:", key, e);
        return { ok: false, error: e };
    }
}

function saveRouteReview(routeId, reviewObj) {
    if (window.RotaMotoApi && window.RotaMotoApi.isDbActive()) {
        window.RotaMotoApi.createReview({ routeId, targetType: 'route', ...reviewObj }).catch(() => {});
    }
    const map = safeParseMockStorage("rotamoto_route_reviews", {});
    if (!Array.isArray(map[routeId])) {
        map[routeId] = [];
    }
    map[routeId].unshift(reviewObj);
    return safeWriteMockStorage("rotamoto_route_reviews", map);
}

function savePitstopReview(routeId, pitstopIndex, reviewObj) {
    if (window.RotaMotoApi && window.RotaMotoApi.isDbActive()) {
        window.RotaMotoApi.createReview({ routeId, targetType: 'pitstop', pitstopIndex, ...reviewObj }).catch(() => {});
    }
    const map = safeParseMockStorage("rotamoto_pitstop_reviews", {});
    const key = `${routeId}_pit_${pitstopIndex}`;
    if (!Array.isArray(map[key])) {
        map[key] = [];
    }
    map[key].unshift(reviewObj);
    return safeWriteMockStorage("rotamoto_pitstop_reviews", map);
}

function deleteRouteReview(routeId, reviewId) {
    const isEn = (typeof currentLang !== "undefined" && currentLang !== "tr");
    const confirmMsg = isEn 
        ? "Are you sure you want to delete this review?" 
        : "Bu yorumu ve değerlendirmeyi silmek istediğinizden emin misiniz?";

    if (!confirm(confirmMsg)) return;

    if (window.RotaMotoApi && window.RotaMotoApi.isDbActive()) {
        window.RotaMotoApi.deleteReview(reviewId).catch(() => {});
    }

    // 1. Silinen yorum ID'lerine ekle
    const deletedStored = localStorage.getItem("rotamoto_deleted_review_ids");
    let deletedIds = deletedStored ? JSON.parse(deletedStored) : [];
    if (!deletedIds.includes(reviewId)) {
        deletedIds.push(reviewId);
        localStorage.setItem("rotamoto_deleted_review_ids", JSON.stringify(deletedIds));
    }

    // 2. rotamoto_route_reviews içinden temizle
    const routeReviewsStored = localStorage.getItem("rotamoto_route_reviews");
    if (routeReviewsStored) {
        try {
            let map = JSON.parse(routeReviewsStored);
            if (map[routeId]) {
                map[routeId] = map[routeId].filter(r => r.id !== reviewId);
                localStorage.setItem("rotamoto_route_reviews", JSON.stringify(map));
            }
        } catch (e) {
            console.error("Error deleting route review from storage:", e);
        }
    }

    // 3. UI yenile — her zaman detay modalını aç
    if (typeof openRouteModal === "function") {
        openRouteModal(routeId);
    }
    if (typeof refreshAppRoutes === "function") {
        refreshAppRoutes();
    }
}

function deletePitstopReview(routeId, pitstopIndex, reviewId) {
    const isEn = (typeof currentLang !== "undefined" && currentLang !== "tr");
    const confirmMsg = isEn 
        ? "Are you sure you want to delete this pitstop review?" 
        : "Bu mola yeri yorumunu ve değerlendirmesini silmek istediğinizden emin misiniz?";

    if (!confirm(confirmMsg)) return;

    if (window.RotaMotoApi && window.RotaMotoApi.isDbActive()) {
        window.RotaMotoApi.deleteReview(reviewId).catch(() => {});
    }

    // 1. Silinen yorum ID'lerine ekle
    const deletedStored = localStorage.getItem("rotamoto_deleted_review_ids");
    let deletedIds = deletedStored ? JSON.parse(deletedStored) : [];
    if (!deletedIds.includes(reviewId)) {
        deletedIds.push(reviewId);
        localStorage.setItem("rotamoto_deleted_review_ids", JSON.stringify(deletedIds));
    }

    // 2. rotamoto_pitstop_reviews içinden temizle
    const pitReviewsStored = localStorage.getItem("rotamoto_pitstop_reviews");
    if (pitReviewsStored) {
        try {
            let map = JSON.parse(pitReviewsStored);
            const pitKey = `${routeId}_pit_${pitstopIndex}`;
            if (map[pitKey]) {
                map[pitKey] = map[pitKey].filter(r => r.id !== reviewId);
                localStorage.setItem("rotamoto_pitstop_reviews", JSON.stringify(map));
            }
        } catch (e) {
            console.error("Error deleting pitstop review from storage:", e);
        }
    }

    // 3. UI yenile
    if (typeof openRouteModal === "function") {
        openRouteModal(routeId);
    }
    if (typeof refreshAppRoutes === "function") {
        refreshAppRoutes();
    }
}

function getStoredRoutes() {
    const deletedIds = safeParseMockStorage("rotamoto_deleted_route_ids", []);
    const deletedReviewIds = safeParseMockStorage("rotamoto_deleted_review_ids", []);

    const dbRoutes = Array.isArray(window.__rotamotoDbRoutes) ? window.__rotamotoDbRoutes : null;
    const customRoutes = safeParseMockStorage("rotamoto_custom_routes", []);
    // Onay bekleyen veya reddedilen kullanıcı rotaları ziyaretçi vitrininden kaldırılır
    const publishedCustomRoutes = customRoutes.filter(r => r && (!r.status || r.status === 'approved'));
    let allRoutes;
    if (dbRoutes && dbRoutes.length > 0) {
        const dbMap = new Map(dbRoutes.map(r => [String(r.id), r]));
        publishedCustomRoutes.forEach(r => { if (!dbMap.has(String(r.id))) dbMap.set(String(r.id), r); });
        allRoutes = Array.from(dbMap.values()).filter(r => r && (!r.status || r.status === 'approved'));
    } else {
        allRoutes = [...publishedCustomRoutes, ...MOCK_ROUTES];
    }

    const routeReviewsMap = safeParseMockStorage("rotamoto_route_reviews", {});
    const pitstopReviewsMap = safeParseMockStorage("rotamoto_pitstop_reviews", {});

    // Rotaları derin kopyalayarak varsayılan nesneleri bozmadan birleştir
    const mergedRoutes = allRoutes.map(r => JSON.parse(JSON.stringify(r)));

    mergedRoutes.forEach(route => {
        if (Array.isArray(routeReviewsMap[route.id])) {
            route.reviews = [...routeReviewsMap[route.id], ...(route.reviews || [])];
        }
        // Silinen rota yorumlarını süz
        if (Array.isArray(route.reviews)) {
            route.reviews = route.reviews.filter(rev => !deletedReviewIds.includes(rev.id));
        }

        if (Array.isArray(route.pitstops) && route.pitstops.length > 0) {
            route.pitstops.forEach((pit, pIdx) => {
                const pitKey = `${route.id}_pit_${pIdx}`;
                if (Array.isArray(pitstopReviewsMap[pitKey])) {
                    pit.reviews = [...pitstopReviewsMap[pitKey], ...(pit.reviews || [])];
                }
                if (Array.isArray(pit.reviews)) {
                    pit.reviews = pit.reviews.filter(rev => !deletedReviewIds.includes(rev.id));
                }
            });
        }
    });

    return mergedRoutes.filter(r => !deletedIds.includes(r.id));
}

function saveCustomRoute(newRoute) {
    if (window.RotaMotoApi && window.RotaMotoApi.isDbActive()) {
        window.RotaMotoApi.createRoute(newRoute).then((res) => {
            if (res && res.ok && res.data && res.data.route && Array.isArray(window.__rotamotoDbRoutes)) {
                window.__rotamotoDbRoutes.unshift(res.data.route);
            }
        }).catch(() => {});
    }
    const raw = localStorage.getItem("rotamoto_custom_routes");
    let routes = [];
    if (raw) {
        try {
            const parsed = JSON.parse(raw);
            if (!Array.isArray(parsed)) {
                return { ok: false, error: new Error("Corrupt custom routes data") };
            }
            routes = parsed;
        } catch (e) {
            // Bozuk JSON varsa mevcut ham verinin üzerine yazmadan kaydetmeyi durdur
            return { ok: false, error: e };
        }
    }
    routes.unshift(newRoute);
    return safeWriteMockStorage("rotamoto_custom_routes", routes);
}

function deleteRoute(routeId, event) {
    if (event) {
        event.stopPropagation();
    }

    const isEn = (typeof currentLang !== "undefined" && currentLang !== "tr");
    const confirmMsg = isEn 
        ? "Are you sure you want to delete this route?" 
        : "Bu rotayı silmek istediğinizden emin misiniz?";

    if (!confirm(confirmMsg)) {
        return;
    }

    if (window.RotaMotoApi && window.RotaMotoApi.isDbActive()) {
        window.RotaMotoApi.deleteRoute(routeId).catch(() => {});
    }

    // 1. Kullanıcı tarafından oluşturulmuş özel rotalardan sil
    const customRoutes = safeParseMockStorage("rotamoto_custom_routes", null);
    if (Array.isArray(customRoutes)) {
        const nextCustom = customRoutes.filter(r => r && r.id !== routeId);
        safeWriteMockStorage("rotamoto_custom_routes", nextCustom);
    }

    // 2. Silinen rota ID'lerine ekle
    const deletedIds = safeParseMockStorage("rotamoto_deleted_route_ids", []);
    if (!deletedIds.includes(routeId)) {
        deletedIds.push(routeId);
        safeWriteMockStorage("rotamoto_deleted_route_ids", deletedIds);
    }

    // 3. Modal açıksa kapat
    if (typeof closeRouteModal === "function") {
        closeRouteModal();
    }

    // 4. Uygulama rotalarını ve haritayı yenile
    if (typeof refreshAppRoutes === "function") {
        refreshAppRoutes();
    }
}

// ─── ROTA İSTATİSTİKLERİ (GÖRÜNTÜLENME, KAYDEDİLME, KULLANIM) ───
function getRouteStatsMap() {
    try {
        const raw = localStorage.getItem("rotamoto_route_stats");
        return raw ? JSON.parse(raw) : {};
    } catch (e) {
        return {};
    }
}

function trackRouteMetric(routeId, metric) {
    if (!routeId || !["views", "saves", "uses"].includes(metric)) return;
    try {
        const map = getRouteStatsMap();
        if (!map[routeId]) {
            map[routeId] = { views: 0, saves: 0, uses: 0 };
        }
        map[routeId][metric] = (Number(map[routeId][metric]) || 0) + 1;
        localStorage.setItem("rotamoto_route_stats", JSON.stringify(map));
    } catch (e) {
        console.error("Route metric tracking error:", e);
    }
}

function getSavedRouteIds() {
    try {
        const raw = localStorage.getItem("rotamoto_saved_routes");
        const arr = raw ? JSON.parse(raw) : [];
        return Array.isArray(arr) ? arr : [];
    } catch (e) {
        return [];
    }
}

function isRouteSaved(routeId) {
    return getSavedRouteIds().includes(routeId);
}

function toggleSaveRoute(routeId) {
    if (!routeId) return false;
    let saved = getSavedRouteIds();
    const map = getRouteStatsMap();
    if (!map[routeId]) {
        map[routeId] = { views: 0, saves: 0, uses: 0 };
    }
    let nowSaved = false;
    if (saved.includes(routeId)) {
        saved = saved.filter(id => id !== routeId);
        map[routeId].saves = Math.max(0, (Number(map[routeId].saves) || 0) - 1);
        nowSaved = false;
    } else {
        saved.push(routeId);
        map[routeId].saves = (Number(map[routeId].saves) || 0) + 1;
        nowSaved = true;
    }
    try {
        localStorage.setItem("rotamoto_saved_routes", JSON.stringify(saved));
        localStorage.setItem("rotamoto_route_stats", JSON.stringify(map));
    } catch (e) {}
    if (window.RotaMotoApi && window.RotaMotoApi.isDbActive()) {
        window.RotaMotoApi.toggleFavorite(routeId).catch(() => {});
    }
    return nowSaved;
}



