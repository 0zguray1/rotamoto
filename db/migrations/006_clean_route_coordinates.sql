-- RotaMoto Migration 006: Clean zero-U-turn highway coordinates for built-in routes
UPDATE routes
SET
    coordinates = '[[40.37734,28.88063],[40.39146,28.79931],[40.17184,28.68159]]'::jsonb,
    waypoints = '[{"lat":40.37734,"lng":28.88063,"title":"Mudanya İskelesi","desc":"Başlangıç"},{"lat":40.39146,"lng":28.79931,"title":"Tirilye Motorcu Kahvesi","desc":"Mola Durağı"},{"lat":40.17184,"lng":28.68159,"title":"Gölyazı Köyü","desc":"Varış Noktası"}]'::jsonb,
    pitstops = CASE
        WHEN jsonb_typeof(pitstops) = 'array' AND jsonb_array_length(pitstops) > 0
        THEN jsonb_set(jsonb_set(pitstops, '{0,lat}', '40.39146'::jsonb), '{0,lng}', '28.79931'::jsonb)
        ELSE pitstops
    END
WHERE id = 'mudanya-tirilye-naked';

UPDATE routes
SET
    coordinates = '[[41.16446,29.60767],[41.14990,29.72453],[41.13330,29.84098],[41.12803,29.98636]]'::jsonb,
    waypoints = '[{"lat":41.16446,"lng":29.60767,"title":"Şile Çıkışı","desc":"Başlangıç"},{"lat":41.14990,"lng":29.72453,"title":"Kabaköz Mola Yeri","desc":"Gözleme & Çay"},{"lat":41.13330,"lng":29.84098,"title":"Akçakese Kıyı Hattı","desc":"Viraj Geçişi"},{"lat":41.12803,"lng":29.98636,"title":"Ağva Nehir Kıyısı","desc":"Varış Noktası"}]'::jsonb,
    pitstops = CASE
        WHEN jsonb_typeof(pitstops) = 'array' AND jsonb_array_length(pitstops) > 0
        THEN jsonb_set(jsonb_set(pitstops, '{0,lat}', '41.14990'::jsonb), '{0,lng}', '29.72453'::jsonb)
        ELSE pitstops
    END
WHERE id = 'sile-agva-naked';

UPDATE routes
SET
    coordinates = '[[40.86951,27.45701],[40.79921,27.36530],[40.61954,27.11485]]'::jsonb,
    waypoints = '[{"lat":40.86951,"lng":27.45701,"title":"Kumbağ Sahil","desc":"Başlangıç"},{"lat":40.79921,"lng":27.36530,"title":"Uçmakdere Paraşüt Tepesi","desc":"Motorcu Mola Noktası"},{"lat":40.61954,"lng":27.11485,"title":"Şarköy Limanı","desc":"Varış Noktası"}]'::jsonb,
    pitstops = CASE
        WHEN jsonb_typeof(pitstops) = 'array' AND jsonb_array_length(pitstops) > 0
        THEN jsonb_set(jsonb_set(pitstops, '{0,lat}', '40.79921'::jsonb), '{0,lng}', '27.36530'::jsonb)
        ELSE pitstops
    END
WHERE id = 'ucmakdere-virajlari';

UPDATE routes
SET
    coordinates = '[[39.61676,26.93122],[39.73673,27.19536],[39.92848,27.25864]]'::jsonb,
    waypoints = '[{"lat":39.61676,"lng":26.93122,"title":"Zeytinli Çıkışı","desc":"Başlangıç"},{"lat":39.73673,"lng":27.19536,"title":"Hanlar Mola Kampı","desc":"Enduro Pitstop"},{"lat":39.92848,"lng":27.25864,"title":"Kazdağları Yenice Geçidi","desc":"Varış Noktası"}]'::jsonb,
    pitstops = CASE
        WHEN jsonb_typeof(pitstops) = 'array' AND jsonb_array_length(pitstops) > 0
        THEN jsonb_set(jsonb_set(pitstops, '{0,lat}', '39.73673'::jsonb), '{0,lng}', '27.19536'::jsonb)
        ELSE pitstops
    END
WHERE id = 'kazdaglari-offroad-zirve';

UPDATE routes
SET
    coordinates = '[[36.79512,31.42493],[37.38791,30.79778],[37.87020,30.84868]]'::jsonb,
    waypoints = '[{"lat":36.79512,"lng":31.42493,"title":"Manavgat Çıkışı","desc":"Başlangıç"},{"lat":37.38791,"lng":30.79778,"title":"Toroslar Geçidi Pitstop","desc":"Alabalık & Çay"},{"lat":37.87020,"lng":30.84868,"title":"Eğirdir Gölü Sahili","desc":"Varış Noktası"}]'::jsonb,
    pitstops = CASE
        WHEN jsonb_typeof(pitstops) = 'array' AND jsonb_array_length(pitstops) > 0
        THEN jsonb_set(jsonb_set(pitstops, '{0,lat}', '37.38791'::jsonb), '{0,lng}', '30.79778'::jsonb)
        ELSE pitstops
    END
WHERE id = 'toroslar-adventure-rotasi';
