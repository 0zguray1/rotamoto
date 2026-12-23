// Developed by 0zguray
/**
 * RotaMoto - Sürüş Ekipleri (Riding Crews) Modülü
 * Özel sürüş ekipleri oluşturma, katılma, ekip üyeleri yönetimi,
 * ekip etkinlikleri ve ekip rotaları desteği.
 */

const CREWS_STORAGE_KEY = 'rotamoto_crews';

const INITIAL_DEMO_CREWS = [
  {
    id: 'crew_bogaz_viraj',
    name: 'Boğaz Viraj Ekibi',
    tag: 'BVE',
    category: 'Naked / Streetfighter',
    city: 'İstanbul',
    motto: 'Viraj bizim tutkumuz, güvenlik ilk kuralımız.',
    description: 'İstanbul Avrupa ve Anadolu yakasında virajlı yolları seven, güvenli sürüş prensiplerine bağlı naked ve streetfighter sürücüleri kulübü.',
    captain: {
      name: "Kaan 'Apex' Yılmaz",
      email: 'kaan@rotamoto.com',
      bike: 'Yamaha R1M',
      points: 1350
    },
    color: '#ff6b00',
    icon: 'fa-motorcycle',
    joinType: 'open', // open, approval
    maxMembers: 25,
    members: [
      { name: "Kaan 'Apex' Yılmaz", email: 'kaan@rotamoto.com', role: 'Kaptan', bike: 'Yamaha R1M', points: 1350, joinedDate: '10 Ocak 2026' },
      { name: "Can 'Rider' Yılmaz", email: 'can@rotamoto.com', role: 'Öncü', bike: 'Yamaha MT-07', points: 840, joinedDate: '15 Ocak 2026' },
      { name: 'Selin Motovlog', email: 'selin@rotamoto.com', role: 'Artçı / Medya', bike: 'Kawasaki Z900', points: 620, joinedDate: '01 Şubat 2026' },
      { name: 'Burak Demir', email: 'burak@gmail.com', role: 'Üye', bike: 'Honda CB650R', points: 410, joinedDate: '12 Şubat 2026' },
      { name: 'Emre Çelik', email: 'emre@gmail.com', role: 'Üye', bike: 'Ducati Monster 821', points: 530, joinedDate: '20 Şubat 2026' }
    ],
    routes: [
      { name: 'Boğaz Sahil Rotası', distance: '42 km', difficulty: 'Kolay', xp: 150 },
      { name: 'Şile - Ağva Viraj Hattı', distance: '115 km', difficulty: 'Zor', xp: 450 }
    ],
    events: [
      {
        id: 'ev_1',
        title: 'Pazar Sabahı Şile Viraj & Kahve Turu',
        date: '15 Kasım 2026, Pazar',
        time: '08:30',
        meetingPoint: 'Ümraniye Shell İstasyonu (Şile Otoyolu Çıkışı)',
        description: 'Fermuar düzeninde güvenli grup sürüşü. Şile limanda kahvaltı molası ardından Ağva üzerinden dönüş.',
        speedLimit: 'Maks. 90-110 km/s (Grup Disiplini)',
        maxParticipants: 20,
        isPrivate: false,
        password: '',
        participants: ['kaan@rotamoto.com', 'can@rotamoto.com', 'selin@rotamoto.com', 'burak@gmail.com']
      },
      {
        id: 'ev_2',
        title: 'Akşam Boğaz Hattı Gece Sürüşü (Özel Grup)',
        date: '20 Kasım 2026, Cuma',
        time: '21:00',
        meetingPoint: 'Beşiktaş Meydanı',
        description: 'Sarıyer - Rumeli Feneri gece manzarası eşliğinde sakin sürüş. Şifreyi bilen davetliler içindir.',
        speedLimit: 'Şehir içi hız kuralları',
        maxParticipants: 10,
        isPrivate: true,
        password: 'ROTA2026',
        participants: ['kaan@rotamoto.com', 'can@rotamoto.com']
      }
    ],
    createdAt: '10 Ocak 2026',
    status: 'active'
  },
  {
    id: 'crew_toros_enduro',
    name: 'Toros Enduro & Adventure',
    tag: 'TEA',
    category: 'Cross / Enduro',
    city: 'Antalya',
    motto: 'Asfalt biter, gerçek macera orada başlar.',
    description: 'Toros Dağları, yaylalar ve off-road parkurlarında doğayla iç içe sürüş yapan enduro tutkunları.',
    captain: {
      name: "Tarkan 'Dirt' Eren",
      email: 'tarkan@rotamoto.com',
      bike: 'KTM 300 EXC',
      points: 980
    },
    color: '#10b981',
    icon: 'fa-mountain',
    joinType: 'open',
    maxMembers: 30,
    members: [
      { name: "Tarkan 'Dirt' Eren", email: 'tarkan@rotamoto.com', role: 'Kaptan', bike: 'KTM 300 EXC', points: 980, joinedDate: '20 Ocak 2026' },
      { name: 'Murat Dağcı', email: 'murat.dag@rotamoto.com', role: 'Kılavuz', bike: 'BMW R1250GS', points: 720, joinedDate: '25 Ocak 2026' },
      { name: 'Oğuzhan Kaya', email: 'oguz@gmail.com', role: 'Üye', bike: 'Yamaha Tenere 700', points: 610, joinedDate: '02 Şubat 2026' }
    ],
    routes: [
      { name: 'Toros Yayla Geçişi', distance: '130 km', difficulty: 'Çok Zor (Off-Road)', xp: 600 }
    ],
    events: [
      {
        id: 'ev_3',
        title: 'Gömbe Yaylası Çadır & Enduro Kampı',
        date: '22 Kasım 2026, Pazar',
        time: '07:00',
        meetingPoint: 'Korkuteli Kavşağı Opet',
        description: 'Tam koruma zorunludur. Telsiz frekansı: PMR 446.00625 MHz (Kanal 1).',
        speedLimit: 'Arazi şartlarına uygun',
        participants: ['tarkan@rotamoto.com', 'murat.dag@rotamoto.com']
      }
    ],
    createdAt: '20 Ocak 2026',
    status: 'active'
  },
  {
    id: 'crew_anatolian_riders',
    name: 'Anatolian Cruisers & Touring',
    tag: 'ACT',
    category: 'Adventure / Touring',
    city: 'Ankara',
    motto: 'Sakin sürüş, derin kardeşlik, sonsuz yollar.',
    description: 'Uzun yol ve gezi motosikletleri ile Türkiye genelinde kültür ve gastronomi turları düzenleyen resmi kulüp.',
    captain: {
      name: "Orhan 'Chief' Doğan",
      email: 'orhan@rotamoto.com',
      bike: 'Honda Goldwing 1800',
      points: 1120
    },
    color: '#00d2ff',
    icon: 'fa-earth-americas',
    joinType: 'open',
    maxMembers: 40,
    members: [
      { name: "Orhan 'Chief' Doğan", email: 'orhan@rotamoto.com', role: 'Kaptan', bike: 'Honda Goldwing 1800', points: 1120, joinedDate: '05 Ocak 2026' },
      { name: 'Deniz Arslan', email: 'deniz@gmail.com', role: 'Yol Kaptanı', bike: 'BMW K1600GT', points: 890, joinedDate: '12 Ocak 2026' },
      { name: 'Kerem Tunç', email: 'kerem@gmail.com', role: 'Üye', bike: 'Harley-Davidson Road Glide', points: 580, joinedDate: '18 Şubat 2026' }
    ],
    routes: [
      { name: 'Beypazarı Tarihi Turu', distance: '98 km', difficulty: 'Kolay', xp: 220 },
      { name: 'Kızılcahamam Çamlıdere Hattı', distance: '85 km', difficulty: 'Orta', xp: 260 }
    ],
    events: [
      {
        id: 'ev_4',
        title: 'Beypazarı Güveç & Tarih Sürüşü',
        date: '28 Kasım 2026, Cumartesi',
        time: '09:30',
        meetingPoint: 'İstanbul Yolu Göksu Park Girişi',
        description: 'Eşli / artçılı sürüşe uygundur. Konfor odaklı, hız limiti kurallarına tam uyulacaktır.',
        speedLimit: 'Otoyol 100 km/s',
        participants: ['orhan@rotamoto.com', 'deniz@gmail.com']
      }
    ],
    createdAt: '05 Ocak 2026',
    status: 'active'
  }
];

function getStoredCrews() {
  try {
    const raw = localStorage.getItem(CREWS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(CREWS_STORAGE_KEY, JSON.stringify(INITIAL_DEMO_CREWS));
      return INITIAL_DEMO_CREWS;
    }
    return JSON.parse(raw);
  } catch (e) {
    console.error('Crews loading error:', e);
    return INITIAL_DEMO_CREWS;
  }
}

function saveStoredCrews(crews) {
  try {
    localStorage.setItem(CREWS_STORAGE_KEY, JSON.stringify(crews));
  } catch (e) {
    console.error('Crews saving error:', e);
  }
}

function getCurrentActiveUser() {
  try {
    const raw = localStorage.getItem('rotamoto_current_user');
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  return null;
}

// Global modal instance controller
let currentCrewTab = 'browse';
let selectedCrewDetailId = null;

function openCrewsModal(initialTab = 'browse', crewId = null) {
  currentCrewTab = initialTab;
  if (crewId) selectedCrewDetailId = crewId;
  ensureCrewsModalDOM();
  renderCrewsContent();
  const modal = document.getElementById('crewsModalBackdrop');
  if (modal) {
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
    const closeBtn = modal.querySelector('.modal-close-btn');
    if (closeBtn) setTimeout(() => closeBtn.focus(), 50);
  }
}

function closeCrewsModal() {
  const modal = document.getElementById('crewsModalBackdrop');
  if (modal) {
    modal.classList.remove('active');
    const anyOtherModal = document.querySelector('.modal-backdrop.active, .modal-backdrop-custom.active');
    if (!anyOtherModal) document.body.style.overflow = '';
  }
}

document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape') {
    const crewsModal = document.getElementById('crewsModalBackdrop');
    if (crewsModal && crewsModal.classList.contains('active')) {
      closeCrewsModal();
    }
  }
});

function switchCrewTab(tab) {
  currentCrewTab = tab;
  renderCrewsContent();
}

function viewCrewDetail(crewId) {
  selectedCrewDetailId = crewId;
  currentCrewTab = 'detail';
  renderCrewsContent();
}

function joinCrewAction(crewId) {
  const user = getCurrentActiveUser();
  if (!user) {
    if (typeof showAuthModal === 'function') {
      showAuthModal('login');
      alert('Ekibe katılmak için önce üye girişi yapmalısınız.');
    } else {
      alert('Ekibe katılmak için lütfen üye girişi yapın.');
    }
    return;
  }

  const crews = getStoredCrews();
  const crew = crews.find(c => c.id === crewId);
  if (!crew) return;

  const alreadyMember = crew.members.some(m => m.email.toLowerCase() === user.email.toLowerCase());
  if (alreadyMember) {
    alert('Zaten bu ekibin üyesisiniz!');
    return;
  }

  if (crew.members.length >= (crew.maxMembers || 25)) {
    alert('Bu ekibin üye kontenjanı dolmuştur.');
    return;
  }

  // Şifreli özel ekip kontrolü
  if (crew.joinType === 'private' && crew.password) {
    const isEn = (typeof currentLang !== "undefined" && currentLang !== "tr");
    openCrewPasswordPrompt({
      badge: isEn ? 'Private Crew' : 'Şifreli Özel Ekip',
      title: isEn ? 'Enter Crew Password' : 'Ekip Katılım Şifresi',
      targetTitle: crew.name,
      subtitle: isEn
        ? `"${crew.name}" is a private riding crew. Please enter the crew password provided by the captain.`
        : `"${crew.name}" özel bir ekiptir. Katılmak için kaptanın verdiği ekip şifresini girin.`,
      inputLabel: isEn ? 'Crew Password' : 'Ekip Şifresi',
      placeholder: isEn ? 'Enter crew password...' : 'Ekip şifresini girin...',
      expectedPassword: String(crew.password),
      caseInsensitive: false,
      errorEmptyText: isEn ? 'Please enter the crew password.' : 'Lütfen ekip şifresini girin.',
      errorWrongText: isEn ? 'Incorrect crew password! Could not join the crew.' : 'Hatalı ekip şifresi! Lütfen ekip kaptanından geçerli şifreyi alın.',
      onSuccess: () => finalizeJoinCrew(crewId)
    });
    return;
  }

  finalizeJoinCrew(crewId);
}

function finalizeJoinCrew(crewId) {
  const user = getCurrentActiveUser();
  if (!user) return;
  const crews = getStoredCrews();
  const crew = crews.find(c => c.id === crewId);
  if (!crew) return;
  if (crew.members.some(m => m.email.toLowerCase() === user.email.toLowerCase())) return;
  if (crew.members.length >= (crew.maxMembers || 25)) {
    alert('Bu ekibin üye kontenjanı dolmuştur.');
    return;
  }

  const newMember = {
    name: user.name || (user.firstName + ' ' + user.lastName) || user.username || 'Motosiklet Sürücüsü',
    email: user.email,
    role: 'Üye',
    bike: (user.garage && user.garage.model) ? user.garage.model : (user.bikeModel || 'Motosiklet'),
    points: user.points || user.xp || 100,
    joinedDate: new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })
  };

  crew.members.push(newMember);
  saveStoredCrews(crews);
  if (window.RotaMotoApi && window.RotaMotoApi.isDbActive()) {
    window.RotaMotoApi.joinCrew(crewId).catch(() => {});
  }

  // Update user's crew reference in localStorage
  user.crewId = crew.id;
  user.crewName = crew.name;
  localStorage.setItem('rotamoto_current_user', JSON.stringify(user));

  if (typeof showToast === 'function') {
    showToast(`Tebrikler! "${crew.name}" ekibine katıldınız. 🏍️`, 'success');
  } else {
    alert(`Tebrikler! "${crew.name}" ekibine katıldınız.`);
  }

  renderCrewsContent();
}

function leaveCrewAction(crewId) {
  const user = getCurrentActiveUser();
  if (!user) return;

  if (!confirm('Bu ekipten ayrılmak istediğinizden emin misiniz?')) return;

  const crews = getStoredCrews();
  const crew = crews.find(c => c.id === crewId);
  if (!crew) return;

  // Check if captain
  if (crew.captain.email.toLowerCase() === user.email.toLowerCase()) {
    alert('Ekip kaptanı ekipten ayrılamaz. Dilerseniz ekibi silebilir veya kaptanlığı devredebilirsiniz.');
    return;
  }

  crew.members = crew.members.filter(m => m.email.toLowerCase() !== user.email.toLowerCase());
  saveStoredCrews(crews);
  if (window.RotaMotoApi && window.RotaMotoApi.isDbActive()) {
    window.RotaMotoApi.leaveCrew(crewId).catch(() => {});
  }

  if (user.crewId === crewId) {
    delete user.crewId;
    delete user.crewName;
    localStorage.setItem('rotamoto_current_user', JSON.stringify(user));
  }

  if (typeof showToast === 'function') {
    showToast(`"${crew.name}" ekibinden ayrıldınız.`, 'info');
  } else {
    alert(`"${crew.name}" ekibinden ayrıldınız.`);
  }

  renderCrewsContent();
}

function handleCreateCrewSubmit(e) {
  e.preventDefault();
  const user = getCurrentActiveUser();
  if (!user) {
    alert('Ekip kurabilmek için üye girişi yapmanız gerekmektedir.');
    return;
  }

  const name = document.getElementById('newCrewName').value.trim();
  const tag = document.getElementById('newCrewTag').value.trim().toUpperCase();
  const category = document.getElementById('newCrewCategory').value;
  const city = document.getElementById('newCrewCity').value.trim();
  const motto = document.getElementById('newCrewMotto').value.trim();
  const description = document.getElementById('newCrewDesc').value.trim();
  const maxMembers = parseInt(document.getElementById('newCrewMaxMembers').value) || 20;
  const icon = document.getElementById('newCrewIcon').value || 'fa-motorcycle';
  const color = document.getElementById('newCrewColor').value || '#ff6b00';
  const joinType = document.getElementById('newCrewJoinType')?.value || 'open';
  const password = document.getElementById('newCrewPassword')?.value.trim() || '';

  if (!name || !tag || !city || !motto) {
    alert('Lütfen tüm zorunlu alanları doldurun.');
    return;
  }

  if (joinType === 'private' && !password) {
    alert('Şifreli özel ekip seçtiniz. Lütfen bir katılım şifresi belirleyin.');
    return;
  }

  const crews = getStoredCrews();
  const crewId = 'crew_' + Date.now();

  const captainObj = {
    name: user.name || (user.firstName + ' ' + user.lastName) || user.username || 'Kaptan Sürücü',
    email: user.email,
    bike: (user.garage && user.garage.model) ? user.garage.model : (user.bikeModel || 'Motosiklet'),
    points: user.points || user.xp || 500
  };

  const newCrew = {
    id: crewId,
    name,
    tag,
    category,
    city,
    motto,
    description: description || motto,
    captain: captainObj,
    color,
    icon,
    joinType,
    password: joinType === 'private' ? password : '',
    maxMembers,
    members: [
      {
        name: captainObj.name,
        email: captainObj.email,
        role: 'Kaptan & Kurucu',
        bike: captainObj.bike,
        points: captainObj.points,
        joinedDate: new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })
      }
    ],
    routes: [],
    events: [],
    createdAt: new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }),
    status: 'active'
  };

  crews.unshift(newCrew);
  saveStoredCrews(crews);
  if (window.RotaMotoApi && window.RotaMotoApi.isDbActive()) {
    window.RotaMotoApi.createCrew(newCrew).then((res) => {
      if (res && res.ok && res.data && res.data.crew) {
        newCrew.id = res.data.crew.id;
        saveStoredCrews(crews);
      }
    }).catch(() => {});
  }

  user.crewId = crewId;
  user.crewName = name;
  localStorage.setItem('rotamoto_current_user', JSON.stringify(user));

  if (typeof showToast === 'function') {
    showToast(`🎉 "${name}" sürüş ekibi başarıyla kuruldu! Tebrikler Kaptan!`, 'success');
  } else {
    alert(`🎉 "${name}" sürüş ekibi kuruldu!`);
  }

  selectedCrewDetailId = crewId;
  currentCrewTab = 'detail';
  renderCrewsContent();
}

function handleAddEventSubmit(e, crewId) {
  e.preventDefault();
  const user = getCurrentActiveUser();
  if (!user) return;

  const title = document.getElementById('newEventTitle').value.trim();
  const date = document.getElementById('newEventDate').value.trim();
  const time = document.getElementById('newEventTime').value.trim();
  const meetingPoint = document.getElementById('newEventMeeting').value.trim();
  const description = document.getElementById('newEventDesc').value.trim();
  const speedLimit = document.getElementById('newEventSpeed').value.trim();

  let maxParticipants = parseInt(document.getElementById('newEventMaxParticipants').value, 10);
  if (isNaN(maxParticipants) || maxParticipants < 2) maxParticipants = 2;
  if (maxParticipants > 30) maxParticipants = 30;

  const privacyVal = document.getElementById('newEventPrivacy').value;
  const isPrivate = privacyVal === 'private';
  const password = isPrivate ? (document.getElementById('newEventPassword')?.value || '').trim() : '';

  if (!title || !date || !time || !meetingPoint) {
    alert('Lütfen etkinlik başlığı, tarih, saat ve buluşma noktasını belirtin.');
    return;
  }

  if (isPrivate && !password) {
    alert('Şifreli özel sürüş için lütfen bir katılım şifresi belirleyiniz.');
    return;
  }

  const crews = getStoredCrews();
  const crew = crews.find(c => c.id === crewId);
  if (!crew) return;

  const newEv = {
    id: 'ev_' + Date.now(),
    title,
    date,
    time,
    meetingPoint,
    description,
    speedLimit: speedLimit || 'Trafik kurallarına uygun',
    maxParticipants,
    isPrivate,
    password,
    participants: [user.email]
  };

  if (!crew.events) crew.events = [];
  crew.events.unshift(newEv);
  saveStoredCrews(crews);
  if (window.RotaMotoApi && window.RotaMotoApi.isDbActive()) {
    window.RotaMotoApi.addCrewEvent(crewId, newEv).catch(() => {});
  }

  if (typeof showToast === 'function') {
    showToast(`Yeni ekip etkinliği planlandı! (${isPrivate ? '🔒 Şifreli Özel Sürüş' : '🌐 Herkese Açık'}) 🏁`, 'success');
  } else {
    alert('Yeni ekip etkinliği oluşturuldu!');
  }

  renderCrewsContent();
}

function toggleEventRSVP(crewId, eventId) {
  const user = getCurrentActiveUser();
  if (!user) {
    if (typeof showAuthModal === 'function') {
      showAuthModal('login');
      alert('Etkinliğe katılmak için lütfen üye girişi yapın.');
    } else {
      alert('Etkinliğe katılmak için lütfen üye girişi yapın.');
    }
    return;
  }

  const crews = getStoredCrews();
  const crew = crews.find(c => c.id === crewId);
  if (!crew) return;

  const ev = (crew.events || []).find(e => e.id === eventId);
  if (!ev) return;

  if (!ev.participants) ev.participants = [];
  const idx = ev.participants.indexOf(user.email);

  if (idx > -1) {
    // Katılımı iptal et
    ev.participants.splice(idx, 1);
    if (typeof showToast === 'function') showToast('Etkinlik katılımınız iptal edildi.', 'info');
  } else {
    // Kontenjan kontrolü (min 2, max 30)
    const maxLimit = ev.maxParticipants || 30;
    if (ev.participants.length >= maxLimit) {
      alert(`Bu sürüşün kontenjanı dolmuştur! (Maksimum ${maxLimit} kişi)`);
      return;
    }

    // Şifreli sürüş kontrolü
    if (ev.isPrivate && ev.password) {
      const isCaptain = crew.captain && crew.captain.email.toLowerCase() === user.email.toLowerCase();
      if (!isCaptain) {
        const isEn = (typeof currentLang !== "undefined" && currentLang !== "tr");
        openCrewPasswordPrompt({
          badge: isEn ? 'Private Ride' : 'Şifreli Özel Sürüş',
          title: isEn ? 'Enter Ride Password' : 'Katılım Şifresi Doğrulama',
          targetTitle: ev.title,
          subtitle: isEn
            ? `This is a private password-protected ride. Enter the password shared by the crew captain to join "${ev.title}".`
            : `Bu özel ve şifreli bir ekip sürüşüdür. "${ev.title}" etkinliğine katılmak için kaptanın verdiği katılım şifresini girin.`,
          inputLabel: isEn ? 'Participation Password' : 'Katılım Şifresi',
          placeholder: isEn ? 'Enter ride password...' : 'Katılım şifresini girin...',
          expectedPassword: String(ev.password),
          caseInsensitive: true,
          errorEmptyText: isEn ? 'Please enter the participation password.' : 'Lütfen katılım şifresini girin.',
          errorWrongText: isEn
            ? 'Incorrect ride password! Please get the valid password from the crew captain.'
            : 'Hatalı sürüş şifresi! Lütfen sürüşü düzenleyen ekip kaptanından geçerli şifreyi alınız.',
          onSuccess: () => finalizeEventRSVPJoin(crewId, eventId)
        });
        return;
      }
    }

    finalizeEventRSVPJoin(crewId, eventId);
    return;
  }

  saveStoredCrews(crews);
  renderCrewsContent();
}

function finalizeEventRSVPJoin(crewId, eventId) {
  const user = getCurrentActiveUser();
  if (!user) return;
  const crews = getStoredCrews();
  const crew = crews.find(c => c.id === crewId);
  if (!crew) return;
  const ev = (crew.events || []).find(e => e.id === eventId);
  if (!ev) return;
  if (!ev.participants) ev.participants = [];
  if (!ev.participants.includes(user.email)) {
    const maxLimit = ev.maxParticipants || 30;
    if (ev.participants.length >= maxLimit) {
      alert(`Bu sürüşün kontenjanı dolmuştur! (Maksimum ${maxLimit} kişi)`);
      return;
    }
    ev.participants.push(user.email);
  }
  const isEn = (typeof currentLang !== "undefined" && currentLang !== "tr");
  if (typeof showToast === 'function') {
    showToast(isEn ? `🎉 Password verified! You joined "${ev.title}" 🏍️💨` : `🎉 Şifre doğrulandı! "${ev.title}" sürüşüne katılımınız onaylandı 🏍️💨`, 'success');
  }
  saveStoredCrews(crews);
  renderCrewsContent();
}

function copyRideInvite(crewId, eventId) {
  const crews = getStoredCrews();
  const crew = crews.find(c => c.id === crewId);
  if (!crew) return;
  const ev = (crew.events || []).find(e => e.id === eventId);
  if (!ev) return;

  const inviteText = `🏍️ RotaMoto Özel Sürüş Daveti!\n` +
    `🏁 Etkinlik: ${ev.title}\n` +
    `👥 Ekip: ${crew.name} [${crew.tag}]\n` +
    `📅 Tarih: ${ev.date} - ${ev.time}\n` +
    `📍 Buluşma: ${ev.meetingPoint}\n` +
    `👥 Kontenjan: ${ev.maxParticipants || 30} Kişi (Min 2 - Max 30)\n` +
    (ev.isPrivate && ev.password ? `🔑 Katılım Şifresi: ${ev.password}\n` : '') +
    `🌐 Katılmak için RotaMoto Ekipler sayfasına girin!`;

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(inviteText).then(() => {
      if (typeof showToast === 'function') showToast('📋 Özel sürüş davet metni ve şifresi panoya kopyalandı! Arkadaşlarınıza gönderebilirsiniz.', 'success');
      else alert('Özel sürüş davet metni kopyalandı!');
    });
  } else {
    prompt('Davet metnini kopyalayıp arkadaşlarınıza gönderebilirsiniz:', inviteText);
  }
}

function ensureCrewsModalDOM() {
  const isEn = (typeof currentLang !== "undefined" && currentLang !== "tr");
  const existing = document.getElementById('crewsModalBackdrop');
  if (existing) {
    // Update static header/tab labels if language changed
    const titleEl = document.getElementById('crewsModalMainTitle');
    const subEl = document.getElementById('crewsModalSubTitle');
    const tBrowse = document.getElementById('crewTabBtn_browse');
    const tMy = document.getElementById('crewTabBtn_mycrew');
    const tEvents = document.getElementById('crewTabBtn_events');
    const tCreate = document.getElementById('crewTabBtn_create');
    if (titleEl) titleEl.innerHTML = isEn ? 'RotaMoto <span style="color:#FF8A00;">Riding Crews</span>' : 'RotaMoto <span style="color:#FF8A00;">Sürüş Ekipleri</span>';
    if (subEl) subEl.textContent = isEn ? 'Create custom riding crews, join group rides, and hit the road together!' : 'Özel sürüş ekipleri kur, grup turlarına katıl ve takım ruhunu yollara taşı!';
    if (tBrowse) tBrowse.innerHTML = `<i class="fa-solid fa-compass"></i> ${isEn ? 'Browse Crews' : 'Ekipleri Keşfet'}`;
    if (tMy) tMy.innerHTML = `<i class="fa-solid fa-shield-halved"></i> ${isEn ? 'My Crew & Manage' : 'Ekibim & Yönetim'}`;
    if (tEvents) tEvents.innerHTML = `<i class="fa-solid fa-calendar-check"></i> ${isEn ? 'Crew Events' : 'Ekip Etkinlikleri'}`;
    if (tCreate) tCreate.innerHTML = `<i class="fa-solid fa-plus-circle"></i> ${isEn ? 'Create Crew' : 'Yeni Ekip Kur'}`;
    return;
  }

  const modalHtml = `
  <div class="modal-backdrop" id="crewsModalBackdrop" style="display:none; align-items:center; justify-content:center; z-index:99990;">
    <div class="modal-container crews-modal-container" style="max-width:960px; width:92%; max-height:90vh; display:flex; flex-direction:column; padding:0; overflow:hidden; background:var(--bg-card, #171C20); border:1px solid var(--border-glass, #30363B); border-radius:16px; box-shadow:var(--shadow-card, 0 25px 60px rgba(0,0,0,0.65)); color:var(--text-main, #F4F4F5);">
      
      <!-- Modal Header -->
      <div class="crews-modal-header" style="padding:clamp(0.85rem, 3vw, 1.2rem) clamp(0.85rem, 3vw, 1.6rem); border-bottom:1px solid var(--border-glass, #30363B); display:flex; align-items:center; justify-content:space-between; gap:0.65rem; background:var(--bg-elevated, #20262B);">
        <div style="display:flex; align-items:center; gap:0.75rem; min-width:0; flex:1;">
          <div style="width:40px; height:40px; flex-shrink:0; border-radius:12px; background:#FF8A00; display:flex; align-items:center; justify-content:center; color:#0D1114; font-size:1.2rem;">
            <i class="fa-solid fa-users-rays"></i>
          </div>
          <div style="min-width:0;">
            <h3 id="crewsModalMainTitle" style="margin:0; font-family:var(--font-heading, 'Montserrat', sans-serif); font-size:clamp(1.02rem, 3vw, 1.35rem); font-weight:800; color:var(--text-main, #F4F4F5); display:flex; flex-wrap:wrap; align-items:center; gap:0.35rem;">
              ${isEn ? 'RotaMoto <span style="color:#FF8A00;">Riding Crews</span>' : 'RotaMoto <span style="color:#FF8A00;">Sürüş Ekipleri</span>'}
            </h3>
            <p id="crewsModalSubTitle" style="margin:0.2rem 0 0; font-size:0.8rem; color:var(--text-muted, #B4BAC0);">
              ${isEn ? 'Create custom riding crews, join group rides, and hit the road together!' : 'Özel sürüş ekipleri kur, grup turlarına katıl ve takım ruhunu yollara taşı!'}
            </p>
          </div>
        </div>
        <button onclick="closeCrewsModal()" class="modal-close-btn" style="flex-shrink:0; background:var(--bg-card, #171C20); border:1px solid var(--border-glass, #30363B); width:36px; height:36px; border-radius:10px; color:var(--text-main, #F4F4F5); font-size:1.1rem; cursor:pointer; display:flex; align-items:center; justify-content:center; transition:all 0.2s;" onmouseover="this.style.background='rgba(239,68,68,0.2)'; this.style.borderColor='#ef4444';" onmouseout="this.style.background='var(--bg-card, #171C20)'; this.style.borderColor='var(--border-glass, #30363B)';">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>

      <!-- Navigation Tabs -->
      <div style="display:flex; gap:0.5rem; padding:0.75rem clamp(0.85rem, 3vw, 1.6rem); background:var(--bg-dark, #0D1114); border-bottom:1px solid var(--border-glass, #30363B); overflow-x:auto;">
        <button id="crewTabBtn_browse" onclick="switchCrewTab('browse')" class="crew-nav-tab active">
          <i class="fa-solid fa-compass"></i> ${isEn ? 'Browse Crews' : 'Ekipleri Keşfet'}
        </button>
        <button id="crewTabBtn_mycrew" onclick="switchCrewTab('mycrew')" class="crew-nav-tab">
          <i class="fa-solid fa-shield-halved"></i> ${isEn ? 'My Crew & Manage' : 'Ekibim & Yönetim'}
        </button>
        <button id="crewTabBtn_events" onclick="switchCrewTab('events')" class="crew-nav-tab">
          <i class="fa-solid fa-calendar-check"></i> ${isEn ? 'Crew Events' : 'Ekip Etkinlikleri'}
        </button>
        <button id="crewTabBtn_create" onclick="switchCrewTab('create')" class="crew-nav-tab" style="margin-left:auto; background:rgba(255,138,0,0.12); border-color:rgba(255,138,0,0.4); color:#FF8A00;">
          <i class="fa-solid fa-plus-circle"></i> ${isEn ? 'Create Crew' : 'Yeni Ekip Kur'}
        </button>
      </div>

      <!-- Scrollable Tab Content Container -->
      <div id="crewsModalContent" style="padding:clamp(0.85rem, 3vw, 1.6rem); overflow-y:auto; overflow-x:hidden; flex:1; min-height:360px;">
        <!-- Dynamic Content injected here -->
      </div>

    </div>
  </div>
  `;

  // Inject CSS styles for modal tabs
  const styleEl = document.createElement('style');
  styleEl.innerHTML = `
    .crew-nav-tab {
      background: var(--bg-card, #171C20);
      border: 1px solid var(--border-glass, #30363B);
      color: var(--text-muted, #B4BAC0);
      padding: 0.55rem 1.1rem;
      border-radius: 9px;
      font-size: 0.86rem;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      transition: all 0.2s ease;
      white-space: nowrap;
    }
    .crew-nav-tab:hover {
      background: var(--bg-elevated, #20262B);
      color: var(--text-main, #F4F4F5);
    }
    .crew-nav-tab.active {
      background: #FF8A00;
      border-color: #FF8A00;
      color: #0D1114;
      font-weight: 700;
    }
    .crew-card {
      background: var(--bg-elevated, #20262B);
      border: 1px solid var(--border-glass, #30363B);
      border-radius: 12px;
      padding: 1.2rem;
      min-width: 0;
      width: 100%;
      box-sizing: border-box;
      transition: border-color 0.2s ease;
      display: flex;
      flex-direction: column;
      position: relative;
      color: var(--text-main, #F4F4F5);
    }
    .crew-card:hover {
      border-color: #FF8A00;
    }
    .modal-backdrop.active {
      display: flex !important;
    }
    #crewPasswordModalBackdrop {
      position: fixed;
      inset: 0;
      display: none;
      align-items: center;
      justify-content: center;
      padding: 16px;
      z-index: 100060;
      background: rgba(13, 17, 20, 0.72);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
    }
    #crewPasswordModalBackdrop.active {
      display: flex !important;
    }
    .rm-crew-pass-card {
      width: 100%;
      max-width: 440px;
      background: var(--bg-card, #171C20);
      border: 1px solid var(--border-glass, #30363B);
      border-radius: 16px;
      box-shadow: var(--shadow-card, 0 24px 64px rgba(0, 0, 0, 0.65));
      color: var(--text-main, #F4F4F5);
      overflow: hidden;
      animation: rmCrewPassIn 0.18s ease-out;
    }
    @keyframes rmCrewPassIn {
      from { opacity: 0; transform: translateY(8px) scale(0.98); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }
    .rm-crew-pass-head {
      padding: 1.15rem 1.35rem;
      background: var(--bg-elevated, #20262B);
      border-bottom: 1px solid var(--border-glass, #30363B);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .rm-crew-pass-body {
      padding: 1.3rem 1.35rem 1.35rem;
      display: flex;
      flex-direction: column;
      gap: 0.95rem;
    }
    .rm-crew-pass-target {
      padding: 0.8rem 0.95rem;
      border-radius: 10px;
      background: var(--bg-elevated, #20262B);
      border: 1px solid var(--border-glass, #30363B);
      border-left: 3px solid #FF8A00;
    }
    .rm-crew-pass-input-wrap {
      position: relative;
      display: flex;
      align-items: center;
    }
    .rm-crew-pass-input {
      width: 100%;
      box-sizing: border-box;
      background: var(--bg-dark, #0D1114);
      border: 1px solid var(--border-glass, #30363B);
      border-radius: 10px;
      color: var(--text-main, #F4F4F5);
      padding: 0.72rem 2.7rem 0.72rem 0.95rem;
      font-size: 0.92rem;
      font-family: inherit;
      outline: none;
      transition: border-color 0.2s ease;
    }
    .rm-crew-pass-input:focus {
      border-color: #FF8A00;
    }
    .rm-crew-pass-eye {
      position: absolute;
      right: 10px;
      background: transparent;
      border: none;
      color: var(--text-muted, #B4BAC0);
      cursor: pointer;
      padding: 6px;
      font-size: 0.9rem;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .rm-crew-pass-eye:hover {
      color: #FF8A00;
    }
    .rm-crew-pass-error {
      display: none;
      padding: 0.65rem 0.85rem;
      border-radius: 9px;
      background: rgba(239, 68, 68, 0.14);
      border: 1px solid rgba(239, 68, 68, 0.42);
      color: #ef4444;
      font-size: 0.82rem;
      font-weight: 500;
      line-height: 1.4;
      align-items: flex-start;
      gap: 0.5rem;
    }
    .rm-crew-pass-error.show {
      display: flex;
    }
    .rm-crew-pass-actions {
      display: flex;
      justify-content: flex-end;
      gap: 0.65rem;
      margin-top: 0.25rem;
    }
    .rm-crew-pass-btn-cancel {
      background: var(--bg-elevated, #20262B);
      border: 1px solid var(--border-glass, #30363B);
      color: var(--text-main, #F4F4F5);
      border-radius: 10px;
      padding: 0.62rem 1.05rem;
      font-size: 0.85rem;
      font-weight: 600;
      cursor: pointer;
    }
    .rm-crew-pass-btn-cancel:hover {
      border-color: var(--text-muted, #B4BAC0);
    }
    .rm-crew-pass-btn-submit {
      background: #FF8A00;
      border: 1px solid #FF8A00;
      color: #111315;
      border-radius: 10px;
      padding: 0.62rem 1.2rem;
      font-size: 0.85rem;
      font-weight: 700;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
    }
    .rm-crew-pass-btn-submit:hover {
      background: #FFA033;
      border-color: #FFA033;
    }
  `;
  document.head.appendChild(styleEl);
  document.body.insertAdjacentHTML('beforeend', modalHtml);
  const backdropEl = document.getElementById('crewsModalBackdrop');
  if (backdropEl) {
    backdropEl.addEventListener('click', function (e) {
      if (e.target === backdropEl) closeCrewsModal();
    });
  }
}

let activeCrewPasswordConfig = null;

function escCrewText(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function ensureCrewPasswordModalDOM() {
  ensureCrewsModalDOM();
  let backdrop = document.getElementById('crewPasswordModalBackdrop');
  if (backdrop) return backdrop;

  const html = `
  <div id="crewPasswordModalBackdrop" role="dialog" aria-modal="true" aria-labelledby="crewPassModalTitle">
    <div class="rm-crew-pass-card">
      <div class="rm-crew-pass-head">
        <div style="display:flex; align-items:center; gap:0.75rem; min-width:0;">
          <div style="width:36px; height:36px; border-radius:10px; background:rgba(255,138,0,0.14); border:1px solid rgba(255,138,0,0.35); color:#FF8A00; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
            <i class="fa-solid fa-lock"></i>
          </div>
          <div style="min-width:0;">
            <div id="crewPassBadge" style="font-size:0.72rem; font-weight:700; color:#FF8A00; text-transform:uppercase; letter-spacing:0.04em;"></div>
            <h4 id="crewPassModalTitle" style="margin:2px 0 0; font-family:var(--font-heading, inherit); font-size:1rem; font-weight:800; color:var(--text-main, #F4F4F5);"></h4>
          </div>
        </div>
        <button type="button" id="crewPassCloseBtn" aria-label="Kapat" style="width:32px; height:32px; border-radius:8px; background:var(--bg-card, #171C20); border:1px solid var(--border-glass, #30363B); color:var(--text-muted, #B4BAC0); cursor:pointer; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>
      <form id="crewPassForm" class="rm-crew-pass-body" novalidate>
        <div class="rm-crew-pass-target">
          <div id="crewPassTargetTitle" style="font-size:0.9rem; font-weight:700; color:var(--text-main, #F4F4F5); margin-bottom:4px;"></div>
          <p id="crewPassSubtitle" style="margin:0; font-size:0.8rem; line-height:1.45; color:var(--text-muted, #B4BAC0);"></p>
        </div>
        <div>
          <label id="crewPassInputLabel" for="crewPassInput" style="display:block; font-size:0.8rem; font-weight:600; color:var(--text-secondary, #D4D8DD); margin-bottom:6px;"></label>
          <div class="rm-crew-pass-input-wrap">
            <input type="password" id="crewPassInput" class="rm-crew-pass-input" autocomplete="off" />
            <button type="button" id="crewPassToggleBtn" class="rm-crew-pass-eye" aria-label="Şifreyi Göster/Gizle">
              <i class="fa-solid fa-eye"></i>
            </button>
          </div>
        </div>
        <div id="crewPassErrorBox" class="rm-crew-pass-error" role="alert">
          <i class="fa-solid fa-circle-exclamation" style="margin-top:2px; flex-shrink:0;"></i>
          <span id="crewPassErrorText"></span>
        </div>
        <div class="rm-crew-pass-actions">
          <button type="button" id="crewPassCancelBtn" class="rm-crew-pass-btn-cancel"></button>
          <button type="submit" id="crewPassSubmitBtn" class="rm-crew-pass-btn-submit"></button>
        </div>
      </form>
    </div>
  </div>`;

  document.body.insertAdjacentHTML('beforeend', html);
  backdrop = document.getElementById('crewPasswordModalBackdrop');

  const closeModal = () => closeCrewPasswordModal();
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeModal();
  });
  document.getElementById('crewPassCloseBtn').addEventListener('click', closeModal);
  document.getElementById('crewPassCancelBtn').addEventListener('click', closeModal);

  const toggleBtn = document.getElementById('crewPassToggleBtn');
  const inputEl = document.getElementById('crewPassInput');
  toggleBtn.addEventListener('click', () => {
    const nextType = inputEl.type === 'password' ? 'text' : 'password';
    inputEl.type = nextType;
    toggleBtn.innerHTML = nextType === 'text' ? '<i class="fa-solid fa-eye-slash"></i>' : '<i class="fa-solid fa-eye"></i>';
    inputEl.focus();
  });

  document.getElementById('crewPassForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!activeCrewPasswordConfig) return;
    const cfg = activeCrewPasswordConfig;
    const val = (inputEl.value || '').trim();
    const errBox = document.getElementById('crewPassErrorBox');
    const errText = document.getElementById('crewPassErrorText');

    if (!val) {
      errText.textContent = cfg.errorEmptyText || 'Lütfen şifreyi girin.';
      errBox.classList.add('show');
      inputEl.focus();
      return;
    }

    const expected = String(cfg.expectedPassword || '').trim();
    const matches = cfg.caseInsensitive
      ? val.toLowerCase() === expected.toLowerCase()
      : val === expected;

    if (!matches) {
      errText.textContent = cfg.errorWrongText || 'Hatalı şifre!';
      errBox.classList.add('show');
      inputEl.select();
      return;
    }

    const onSuccess = cfg.onSuccess;
    closeCrewPasswordModal();
    if (typeof onSuccess === 'function') onSuccess();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && backdrop.classList.contains('active')) {
      closeCrewPasswordModal();
    }
  });

  return backdrop;
}

function openCrewPasswordPrompt(opts) {
  const isEn = (typeof currentLang !== "undefined" && currentLang !== "tr");
  const backdrop = ensureCrewPasswordModalDOM();
  activeCrewPasswordConfig = opts || {};

  document.getElementById('crewPassBadge').textContent = opts.badge || (isEn ? 'Protected Access' : 'Şifreli Erişim');
  document.getElementById('crewPassModalTitle').textContent = opts.title || (isEn ? 'Password Required' : 'Şifre Doğrulama');
  document.getElementById('crewPassTargetTitle').innerHTML = `<i class="fa-solid fa-motorcycle" style="color:#FF8A00; margin-right:6px;"></i>${escCrewText(opts.targetTitle || '')}`;
  document.getElementById('crewPassSubtitle').textContent = opts.subtitle || '';
  document.getElementById('crewPassInputLabel').textContent = opts.inputLabel || (isEn ? 'Password' : 'Şifre');

  const inputEl = document.getElementById('crewPassInput');
  inputEl.type = 'password';
  inputEl.value = '';
  inputEl.placeholder = opts.placeholder || '';
  document.getElementById('crewPassToggleBtn').innerHTML = '<i class="fa-solid fa-eye"></i>';

  const errBox = document.getElementById('crewPassErrorBox');
  errBox.classList.remove('show');
  document.getElementById('crewPassErrorText').textContent = '';

  document.getElementById('crewPassCancelBtn').textContent = isEn ? 'Cancel' : 'İptal';
  document.getElementById('crewPassSubmitBtn').innerHTML = `<i class="fa-solid fa-check"></i> ${isEn ? 'Verify & Join' : 'Doğrula ve Katıl'}`;

  backdrop.classList.add('active');
  setTimeout(() => { inputEl.focus(); }, 40);
}

function closeCrewPasswordModal() {
  const backdrop = document.getElementById('crewPasswordModalBackdrop');
  if (backdrop) backdrop.classList.remove('active');
  activeCrewPasswordConfig = null;
}

function renderCrewsContent() {
  const container = document.getElementById('crewsModalContent');
  if (!container) return;

  // Update active tab buttons
  ['browse', 'mycrew', 'events', 'create'].forEach(t => {
    const btn = document.getElementById('crewTabBtn_' + t);
    if (btn) {
      if (t === currentCrewTab) btn.classList.add('active');
      else btn.classList.remove('active');
    }
  });

  const crews = getStoredCrews();
  const user = getCurrentActiveUser();

  if (currentCrewTab === 'browse') {
    renderBrowseTab(container, crews, user);
  } else if (currentCrewTab === 'mycrew') {
    renderMyCrewTab(container, crews, user);
  } else if (currentCrewTab === 'events') {
    renderEventsTab(container, crews, user);
  } else if (currentCrewTab === 'create') {
    renderCreateTab(container, user);
  } else if (currentCrewTab === 'detail') {
    renderDetailTab(container, crews, user, selectedCrewDetailId);
  }
}

function renderBrowseTab(container, crews, user) {
  const isEn = (typeof currentLang !== "undefined" && currentLang !== "tr");
  let html = `
    <!-- Filters & Search Bar -->
    <div style="display:flex; flex-wrap:wrap; gap:0.8rem; margin-bottom:1.4rem; align-items:center; justify-content:space-between;">
      <div style="display:flex; gap:0.6rem; flex:1; min-width:min(260px, 100%);">
        <div style="position:relative; width:100%;">
          <i class="fa-solid fa-magnifying-glass" style="position:absolute; left:12px; top:50%; transform:translateY(-50%); color:var(--text-dim, #7C848D); font-size:0.85rem;"></i>
          <input type="text" id="crewSearchInput" placeholder="${isEn ? 'Search crew name, city, or riding style...' : 'Ekip adı, şehir veya sürüş tarzı ara...'}" onkeyup="filterCrewsList()" style="width:100%; background:var(--bg-dark, #0D1114); border:1px solid var(--border-glass, #30363B); padding:0.6rem 0.8rem 0.6rem 2.2rem; border-radius:10px; color:var(--text-main, #F4F4F5); font-size:0.86rem; outline:none;">
        </div>
      </div>
      <div style="display:flex; gap:0.5rem; flex-wrap:wrap; max-width:100%;">
        <select id="crewCityFilter" onchange="filterCrewsList()" style="background:var(--bg-dark, #0D1114); border:1px solid var(--border-glass, #30363B); color:var(--text-main, #F4F4F5); padding:0.55rem 0.8rem; border-radius:9px; font-size:0.83rem; outline:none; max-width:100%;">
          <option value="">${isEn ? 'All Cities' : 'Tüm Şehirler'}</option>
          <option value="İstanbul">İstanbul</option>
          <option value="Antalya">Antalya</option>
          <option value="Ankara">Ankara</option>
          <option value="İzmir">İzmir</option>
          <option value="Bursa">Bursa</option>
        </select>
        <select id="crewCategoryFilter" onchange="filterCrewsList()" style="background:var(--bg-dark, #0D1114); border:1px solid var(--border-glass, #30363B); color:var(--text-main, #F4F4F5); padding:0.55rem 0.8rem; border-radius:9px; font-size:0.83rem; outline:none; max-width:100%;">
          <option value="">${isEn ? 'All Styles' : 'Tüm Tarzlar'}</option>
          <option value="Naked">Naked / Streetfighter</option>
          <option value="Enduro">Cross / Enduro</option>
          <option value="Adventure">Adventure / Touring</option>
          <option value="Racing">Racing / Supersport</option>
        </select>
      </div>
    </div>

    <!-- Crews Grid -->
    <div id="crewsGridWrapper" style="display:grid; grid-template-columns:repeat(auto-fill, minmax(min(260px, 100%), 1fr)); gap:1.2rem;">
  `;

  crews.forEach(crew => {
    const isMember = user && crew.members.some(m => m.email.toLowerCase() === user.email.toLowerCase());
    const isCaptain = user && crew.captain.email.toLowerCase() === user.email.toLowerCase();

    html += `
      <div class="crew-card" data-city="${crew.city}" data-cat="${crew.category}" data-name="${crew.name}">
        <div style="display:flex; align-items:flex-start; justify-content:space-between; margin-bottom:0.8rem;">
          <div style="display:flex; align-items:center; gap:0.7rem;">
            <div style="width:42px; height:42px; border-radius:10px; background:${crew.color}22; border:1px solid ${crew.color}66; display:flex; align-items:center; justify-content:center; color:${crew.color}; font-size:1.2rem;">
              <i class="fa-solid ${crew.icon || 'fa-motorcycle'}"></i>
            </div>
            <div>
              <div style="display:flex; align-items:center; gap:0.4rem;">
                <h4 style="margin:0; font-size:1rem; font-weight:700; color:var(--text-main, #F4F4F5);">${crew.name}</h4>
                <span style="font-size:0.68rem; background:var(--bg-card, #171C20); border:1px solid var(--border-glass, #30363B); padding:0.15rem 0.4rem; border-radius:4px; color:${crew.color}; font-weight:700;">[${crew.tag}]</span>
              </div>
              <span style="font-size:0.75rem; color:var(--text-muted, #B4BAC0);"><i class="fa-solid fa-location-dot" style="color:#FF8A00; font-size:0.7rem;"></i> ${crew.city} • ${crew.category}</span>
            </div>
          </div>
        </div>

        <p style="font-size:0.82rem; color:var(--text-muted, #B4BAC0); margin:0 0 1rem; line-height:1.45; min-height:38px; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden;">
          "${crew.motto}"
        </p>

        <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:0.35rem; font-size:0.78rem; color:var(--text-muted, #B4BAC0); margin-bottom:1rem; padding:0.5rem 0.7rem; background:var(--bg-card, #171C20); border:1px solid var(--border-glass, #30363B); border-radius:8px;">
          <span><i class="fa-solid fa-users" style="color:#00d2ff;"></i> ${crew.members.length} / ${crew.maxMembers || 25} ${isEn ? 'Members' : 'Üye'}</span>
          <span><i class="fa-solid fa-calendar" style="color:#ffb703;"></i> ${(crew.events || []).length} ${isEn ? 'Events' : 'Etkinlik'}</span>
          <span><i class="fa-solid fa-crown" style="color:#ffd700;"></i> ${crew.captain.name.split(' ')[0]}</span>
        </div>

        <div style="display:flex; gap:0.6rem; margin-top:auto;">
          <button onclick="viewCrewDetail('${crew.id}')" style="flex:1; background:var(--bg-card, #171C20); border:1px solid var(--border-glass, #30363B); color:var(--text-main, #F4F4F5); padding:0.55rem; border-radius:8px; font-size:0.82rem; font-weight:600; cursor:pointer; transition:all 0.2s;">
            <i class="fa-solid fa-circle-info"></i> ${isEn ? 'Details' : 'İncele'}
          </button>
          ${isCaptain ? `
            <button onclick="viewCrewDetail('${crew.id}')" style="background:#FF8A00; border:none; color:#0D1114; padding:0.55rem 0.9rem; border-radius:8px; font-size:0.82rem; font-weight:700; cursor:pointer;">
              <i class="fa-solid fa-crown"></i> ${isEn ? 'Captain' : 'Kaptan'}
            </button>
          ` : isMember ? `
            <button onclick="leaveCrewAction('${crew.id}')" style="background:rgba(239,68,68,0.15); border:1px solid rgba(239,68,68,0.3); color:#ef4444; padding:0.55rem 0.9rem; border-radius:8px; font-size:0.82rem; font-weight:600; cursor:pointer;" title="${isEn ? 'Leave Crew' : 'Ekipten Ayrıl'}">
              <i class="fa-solid fa-right-from-bracket"></i> ${isEn ? 'Joined' : 'Üyesiniz'}
            </button>
          ` : `
            <button onclick="joinCrewAction('${crew.id}')" style="background:#FF8A00; border:none; color:#0D1114; padding:0.55rem 1rem; border-radius:8px; font-size:0.82rem; font-weight:700; cursor:pointer;">
              <i class="fa-solid fa-user-plus"></i> ${isEn ? 'Join' : 'Katıl'}
            </button>
          `}
        </div>
      </div>
    `;
  });

  html += `</div>`;
  container.innerHTML = html;
}

function filterCrewsList() {
  const q = (document.getElementById('crewSearchInput')?.value || '').toLowerCase();
  const city = (document.getElementById('crewCityFilter')?.value || '').toLowerCase();
  const cat = (document.getElementById('crewCategoryFilter')?.value || '').toLowerCase();

  const cards = document.querySelectorAll('.crew-card');
  cards.forEach(card => {
    const cardCity = (card.getAttribute('data-city') || '').toLowerCase();
    const cardCat = (card.getAttribute('data-cat') || '').toLowerCase();
    const cardName = (card.getAttribute('data-name') || '').toLowerCase();

    const matchesQ = !q || cardName.includes(q) || cardCity.includes(q) || cardCat.includes(q);
    const matchesCity = !city || cardCity.includes(city);
    const matchesCat = !cat || cardCat.includes(cat);

    if (matchesQ && matchesCity && matchesCat) {
      card.style.display = 'flex';
    } else {
      card.style.display = 'none';
    }
  });
}

function renderMyCrewTab(container, crews, user) {
  if (!user) {
    container.innerHTML = `
      <div style="text-align:center; padding:3rem 1rem;">
        <i class="fa-solid fa-shield-halved" style="font-size:3.5rem; color:#ff6b00; margin-bottom:1rem; opacity:0.8;"></i>
        <h3 style="color:#fff; margin-bottom:0.5rem;">Üye Girişi Gerekli</h3>
        <p style="color:rgba(255,255,255,0.6); max-width:420px; margin:0 auto 1.5rem; font-size:0.88rem;">
          Kendi ekibinizi görüntülemek, yönetmek veya bir ekibe katılmak için lütfen üye girişi yapın.
        </p>
        <button onclick="closeCrewsModal(); if(typeof showAuthModal==='function') showAuthModal('login');" class="btn btn-primary" style="padding:0.7rem 1.6rem;">
          <i class="fa-solid fa-sign-in-alt"></i> Giriş Yap / Kayıt Ol
        </button>
      </div>
    `;
    return;
  }

  // Find user's crew
  const myCrew = crews.find(c => c.members.some(m => m.email.toLowerCase() === user.email.toLowerCase()));

  if (!myCrew) {
    container.innerHTML = `
      <div style="text-align:center; padding:3rem 1rem;">
        <div style="width:70px; height:70px; border-radius:50%; background:rgba(255,107,0,0.1); border:1px solid rgba(255,107,0,0.3); display:flex; align-items:center; justify-content:center; margin:0 auto 1.2rem; color:#ff6b00; font-size:2rem;">
          <i class="fa-solid fa-users-slash"></i>
        </div>
        <h3 style="color:#fff; margin-bottom:0.4rem;">Henüz Bir Ekibe Katılmadınız</h3>
        <p style="color:rgba(255,255,255,0.6); max-width:440px; margin:0 auto 1.5rem; font-size:0.86rem; line-height:1.5;">
          Grup sürüşlerine katılmak, ekip etkinliklerinde yer almak için mevcut ekipleri inceleyebilir veya kendi ekibinizi kurabilirsiniz.
        </p>
        <div style="display:flex; gap:0.8rem; justify-content:center;">
          <button onclick="switchCrewTab('browse')" class="btn btn-primary" style="padding:0.65rem 1.4rem;">
            <i class="fa-solid fa-compass"></i> Ekipleri İncele
          </button>
          <button onclick="switchCrewTab('create')" style="background:rgba(255,255,255,0.08); border:1px solid rgba(255,255,255,0.15); color:#fff; padding:0.65rem 1.4rem; border-radius:8px; font-size:0.86rem; font-weight:600; cursor:pointer;">
            <i class="fa-solid fa-plus-circle"></i> Kendi Ekibini Kur
          </button>
        </div>
      </div>
    `;
    return;
  }

  // Display My Crew dashboard
  renderDetailTab(container, crews, user, myCrew.id);
}

function renderEventsTab(container, crews, user) {
  let allEvents = [];
  crews.forEach(crew => {
    (crew.events || []).forEach(ev => {
      allEvents.push({ ...ev, crewName: crew.name, crewId: crew.id, crewColor: crew.color, crewCity: crew.city });
    });
  });

  if (allEvents.length === 0) {
    container.innerHTML = `
      <div style="text-align:center; padding:3rem 1rem; color:rgba(255,255,255,0.6);">
        <i class="fa-solid fa-calendar-xmark" style="font-size:3rem; margin-bottom:1rem; color:#ff6b00;"></i>
        <p>Henüz planlanmış aktif bir ekip etkinliği bulunmuyor.</p>
      </div>
    `;
    return;
  }

  let html = `
    <div style="margin-bottom:1.2rem;">
      <h4 style="margin:0 0 0.3rem; color:#fff; font-size:1.1rem; display:flex; align-items:center; gap:0.5rem;">
        <i class="fa-solid fa-calendar-check" style="color:#ff6b00;"></i> Yaklaşan Ekip Sürüş Etkinlikleri
      </h4>
      <p style="margin:0; font-size:0.82rem; color:rgba(255,255,255,0.6);">
        Ekiplerin organize ettiği hafta sonu ve akşam turları. Katılmak istediğiniz etkinliğe RSVP yapabilirsiniz.
      </p>
    </div>
    <div style="display:flex; flex-direction:column; gap:1rem;">
  `;

  allEvents.forEach(ev => {
    const isAttending = user && (ev.participants || []).includes(user.email);
    const participantCount = (ev.participants || []).length;

    html += `
      <div style="background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.08); border-left:4px solid ${ev.crewColor || '#ff6b00'}; border-radius:12px; padding:1.2rem; display:flex; flex-wrap:wrap; gap:1rem; justify-content:space-between; align-items:center;">
        <div style="flex:1; min-width:min(280px, 100%);">
          <div style="display:flex; align-items:center; gap:0.5rem; margin-bottom:0.35rem; flex-wrap:wrap;">
            <span style="font-size:0.75rem; color:${ev.crewColor || '#ff6b00'}; background:rgba(255,255,255,0.06); padding:0.2rem 0.5rem; border-radius:5px; font-weight:700;">
              <i class="fa-solid fa-users"></i> ${ev.crewName}
            </span>
            <span style="font-size:0.75rem; color:rgba(255,255,255,0.5);">• ${ev.crewCity}</span>
            ${ev.isPrivate ? `
              <span style="font-size:0.72rem; color:#ffd700; background:rgba(255,215,0,0.15); border:1px solid rgba(255,215,0,0.3); padding:0.18rem 0.5rem; border-radius:5px; font-weight:700;">
                <i class="fa-solid fa-lock"></i> Şifreli Özel Sürüş
              </span>
            ` : `
              <span style="font-size:0.72rem; color:#10b981; background:rgba(16,185,129,0.15); border:1px solid rgba(16,185,129,0.3); padding:0.18rem 0.5rem; border-radius:5px; font-weight:700;">
                <i class="fa-solid fa-lock-open"></i> Herkese Açık
              </span>
            `}
          </div>
          <h4 style="margin:0 0 0.4rem; color:#fff; font-size:1.05rem; font-weight:700;">${ev.title}</h4>
          <p style="margin:0 0 0.6rem; font-size:0.82rem; color:rgba(255,255,255,0.7); line-height:1.4;">
            ${ev.description}
          </p>
          <div style="display:flex; flex-wrap:wrap; gap:1rem; font-size:0.78rem; color:rgba(255,255,255,0.6);">
            <span><i class="fa-solid fa-calendar-day" style="color:#ff6b00;"></i> ${ev.date}</span>
            <span><i class="fa-solid fa-clock" style="color:#00d2ff;"></i> ${ev.time}</span>
            <span><i class="fa-solid fa-map-pin" style="color:#10b981;"></i> ${ev.meetingPoint}</span>
            <span><i class="fa-solid fa-gauge" style="color:#ffd700;"></i> ${ev.speedLimit}</span>
            <span><i class="fa-solid fa-users" style="color:#00d2ff;"></i> <strong>${participantCount} / ${ev.maxParticipants || 30}</strong> Sürücü (Min: 2 - Max: 30)</span>
          </div>
        </div>

        <div style="display:flex; flex-direction:column; align-items:flex-end; gap:0.6rem;">
          <div style="display:flex; gap:0.5rem; align-items:center;">
            ${(ev.isPrivate && ev.password) ? `
              <button onclick="copyRideInvite('${ev.crewId}', '${ev.id}')" style="background:rgba(255,215,0,0.12); border:1px solid rgba(255,215,0,0.3); color:#ffd700; padding:0.55rem 0.8rem; border-radius:9px; font-size:0.78rem; font-weight:700; cursor:pointer; display:flex; align-items:center; gap:0.4rem;" title="Şifreli daveti arkadaşlarına gönder">
                <i class="fa-solid fa-share-nodes"></i> Şifreyi & Daveti Paylaş
              </button>
            ` : ''}
            <button onclick="toggleEventRSVP('${ev.crewId}', '${ev.id}')" style="background:${isAttending ? 'rgba(239,68,68,0.2)' : 'linear-gradient(135deg, #ff6b00, #ff8c00)'}; border:${isAttending ? '1px solid #ef4444' : 'none'}; color:#fff; padding:0.6rem 1.2rem; border-radius:9px; font-size:0.84rem; font-weight:700; cursor:pointer; display:flex; align-items:center; gap:0.4rem; transition:all 0.2s;">
              <i class="fa-solid ${isAttending ? 'fa-xmark' : 'fa-check'}"></i> ${isAttending ? 'Katılımı İptal Et' : (ev.isPrivate ? 'Şifreyle Katıl' : 'Ben de Katılıyorum')}
            </button>
          </div>
        </div>
      </div>
    `;
  });

  html += `</div>`;
  container.innerHTML = html;
}

function renderCreateTab(container, user) {
  if (!user) {
    container.innerHTML = `
      <div style="text-align:center; padding:3rem 1rem;">
        <i class="fa-solid fa-circle-exclamation" style="font-size:3rem; color:#ff6b00; margin-bottom:1rem;"></i>
        <h3 style="color:#fff;">Ekip Kurmak İçin Giriş Yapmalısınız</h3>
        <p style="color:rgba(255,255,255,0.6); font-size:0.86rem; margin-bottom:1.5rem;">
          Yeni bir sürüş ekibi oluşturabilmek ve ekip kaptanı olabilmek için lütfen üye girişi yapın.
        </p>
        <button onclick="closeCrewsModal(); if(typeof showAuthModal==='function') showAuthModal('login');" class="btn btn-primary">
          <i class="fa-solid fa-sign-in-alt"></i> Giriş Yap
        </button>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <div style="max-width:680px; margin:0 auto;">
      <div style="margin-bottom:1.4rem;">
        <h4 style="margin:0 0 0.3rem; color:#fff; font-size:1.15rem; display:flex; align-items:center; gap:0.5rem;">
          <i class="fa-solid fa-flag-checkered" style="color:#ff6b00;"></i> Yeni Sürüş Ekibi Oluştur
        </h4>
        <p style="margin:0; font-size:0.82rem; color:rgba(255,255,255,0.6);">
          Kendi motosiklet kulübünü veya sürüş grubunu kur, etkinlikler düzenle ve üyelerini topla!
        </p>
      </div>

      <form id="createCrewForm" onsubmit="handleCreateCrewSubmit(event)" style="display:flex; flex-direction:column; gap:1.1rem;">
        <div style="display:grid; grid-template-columns:2fr 1fr; gap:0.9rem;">
          <div>
            <label style="display:block; font-size:0.8rem; font-weight:600; color:rgba(255,255,255,0.7); margin-bottom:0.35rem;">Ekip Adı *</label>
            <input type="text" id="newCrewName" placeholder="Örn: Marmara Riders Kulübü" required style="width:100%; background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.12); padding:0.65rem 0.8rem; border-radius:8px; color:#fff; font-size:0.88rem; outline:none;">
          </div>
          <div>
            <label style="display:block; font-size:0.8rem; font-weight:600; color:rgba(255,255,255,0.7); margin-bottom:0.35rem;">Kısa Tag (2-4 Harf) *</label>
            <input type="text" id="newCrewTag" placeholder="MRK" maxlength="4" required style="width:100%; background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.12); padding:0.65rem 0.8rem; border-radius:8px; color:#fff; font-size:0.88rem; text-transform:uppercase; outline:none;">
          </div>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.9rem;">
          <div>
            <label style="display:block; font-size:0.8rem; font-weight:600; color:rgba(255,255,255,0.7); margin-bottom:0.35rem;">Sürüş Kategorisi / Tarz *</label>
            <select id="newCrewCategory" style="width:100%; background:#131826; border:1px solid rgba(255,255,255,0.12); padding:0.65rem 0.8rem; border-radius:8px; color:#fff; font-size:0.88rem; outline:none;">
              <option value="Naked / Streetfighter">Naked / Streetfighter</option>
              <option value="Adventure / Touring">Adventure / Touring</option>
              <option value="Cross / Enduro">Cross / Enduro</option>
              <option value="Racing / Supersport">Racing / Supersport</option>
              <option value="Custom / Chopper">Custom / Chopper</option>
              <option value="Karma / Her Tarz">Karma / Her Tarz</option>
            </select>
          </div>
          <div>
            <label style="display:block; font-size:0.8rem; font-weight:600; color:rgba(255,255,255,0.7); margin-bottom:0.35rem;">Şehir / Bölge *</label>
            <input type="text" id="newCrewCity" placeholder="Örn: İstanbul / Kadıköy" required style="width:100%; background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.12); padding:0.65rem 0.8rem; border-radius:8px; color:#fff; font-size:0.88rem; outline:none;">
          </div>
        </div>

        <div>
          <label style="display:block; font-size:0.8rem; font-weight:600; color:rgba(255,255,255,0.7); margin-bottom:0.35rem;">Ekip Mottosu / Sloganı *</label>
          <input type="text" id="newCrewMotto" placeholder="Örn: Rüzgar arkamızda, kardeşlik yanımızda." required style="width:100%; background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.12); padding:0.65rem 0.8rem; border-radius:8px; color:#fff; font-size:0.88rem; outline:none;">
        </div>

        <div>
          <label style="display:block; font-size:0.8rem; font-weight:600; color:rgba(255,255,255,0.7); margin-bottom:0.35rem;">Ekip Açıklaması & Kurallar</label>
          <textarea id="newCrewDesc" rows="3" placeholder="Ekibinizin sürüş kuralları, buluşma alışkanlıkları ve felsefesi hakkında bilgi verin..." style="width:100%; background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.12); padding:0.65rem 0.8rem; border-radius:8px; color:#fff; font-size:0.88rem; outline:none; resize:vertical;"></textarea>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:0.9rem;">
          <div>
            <label style="display:block; font-size:0.8rem; font-weight:600; color:rgba(255,255,255,0.7); margin-bottom:0.35rem;">Üye Limiti</label>
            <select id="newCrewMaxMembers" style="width:100%; background:#131826; border:1px solid rgba(255,255,255,0.12); padding:0.65rem 0.8rem; border-radius:8px; color:#fff; font-size:0.88rem; outline:none;">
              <option value="15">15 Sürücü</option>
              <option value="25" selected>25 Sürücü</option>
              <option value="50">50 Sürücü</option>
            </select>
          </div>
          <div>
            <label style="display:block; font-size:0.8rem; font-weight:600; color:rgba(255,255,255,0.7); margin-bottom:0.35rem;">Ekip Simgesi</label>
            <select id="newCrewIcon" style="width:100%; background:#131826; border:1px solid rgba(255,255,255,0.12); padding:0.65rem 0.8rem; border-radius:8px; color:#fff; font-size:0.88rem; outline:none;">
              <option value="fa-motorcycle">Motosiklet</option>
              <option value="fa-mountain">Dağ / Enduro</option>
              <option value="fa-shield-halved">Kalkan / Kulüp</option>
              <option value="fa-bolt">Şimşek / Hız</option>
              <option value="fa-fire">Ateş</option>
              <option value="fa-earth-americas">Dünya / Gezi</option>
            </select>
          </div>
          <div>
            <label style="display:block; font-size:0.8rem; font-weight:600; color:rgba(255,255,255,0.7); margin-bottom:0.35rem;">Tema Rengi</label>
            <select id="newCrewColor" style="width:100%; background:#131826; border:1px solid rgba(255,255,255,0.12); padding:0.65rem 0.8rem; border-radius:8px; color:#fff; font-size:0.88rem; outline:none;">
              <option value="#ff6b00">Turuncu (RotaMoto)</option>
              <option value="#10b981">Yeşil (Enduro)</option>
              <option value="#00d2ff">Mavi (Touring)</option>
              <option value="#ff3344">Kırmızı (Racing)</option>
              <option value="#ffd700">Altın Sarısı</option>
            </select>
          </div>
        </div>

        <!-- Katılım Türü ve Güvenlik Şifresi Alanı -->
        <div style="background:rgba(255,107,0,0.06); border:1px solid rgba(255,107,0,0.22); border-radius:10px; padding:0.9rem; display:grid; grid-template-columns:1fr 1fr; gap:0.9rem; align-items:center;">
          <div>
            <label style="display:block; font-size:0.8rem; font-weight:700; color:#ff6b00; margin-bottom:0.35rem;">
              <i class="fa-solid fa-lock"></i> Katılım Güvenliği
            </label>
            <select id="newCrewJoinType" onchange="const pwBox = document.getElementById('newCrewPasswordGroup'); if(this.value === 'private') { pwBox.style.display = 'block'; } else { pwBox.style.display = 'none'; }" style="width:100%; background:#131826; border:1px solid rgba(255,255,255,0.15); padding:0.65rem 0.8rem; border-radius:8px; color:#fff; font-size:0.88rem; outline:none;">
              <option value="open">🌐 Herkese Açık (Şifresiz)</option>
              <option value="private">🔒 Şifreli / Özel Ekip</option>
            </select>
          </div>
          <div id="newCrewPasswordGroup" style="display:none;">
            <label style="display:block; font-size:0.8rem; font-weight:700; color:#ffd700; margin-bottom:0.35rem;">
              <i class="fa-solid fa-key"></i> Ekip Katılım Şifresi *
            </label>
            <input type="text" id="newCrewPassword" placeholder="Örn: rota123 veya 2026" style="width:100%; background:rgba(255,255,255,0.05); border:1px solid rgba(255,215,0,0.3); padding:0.65rem 0.8rem; border-radius:8px; color:#ffd700; font-size:0.88rem; outline:none;">
          </div>
        </div>

        <button type="submit" class="btn btn-primary" style="margin-top:0.8rem; padding:0.75rem; justify-content:center; font-size:0.92rem;">
          <i class="fa-solid fa-flag-checkered"></i> Ekibi Kur & Kaptan Ol
        </button>
      </form>
    </div>
  `;
}

function renderDetailTab(container, crews, user, crewId) {
  const crew = crews.find(c => c.id === crewId);
  if (!crew) {
    switchCrewTab('browse');
    return;
  }

  const isCaptain = user && crew.captain.email.toLowerCase() === user.email.toLowerCase();
  const isMember = user && crew.members.some(m => m.email.toLowerCase() === user.email.toLowerCase());
  const isPrivate = crew.joinType === 'private';

  // Gizli / Şifreli ekiplerin iç bilgileri yalnızca yetkili üyelere gösterilir
  if (isPrivate && !isMember && !isCaptain) {
    container.innerHTML = `
      <div style="background:linear-gradient(135deg, ${crew.color}22, rgba(12,16,28,0.9)); border:1px solid ${crew.color}44; border-radius:14px; padding:1.4rem; margin-bottom:1.4rem; display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:1rem;">
        <div style="display:flex; align-items:center; gap:1rem;">
          <div style="width:58px; height:58px; border-radius:14px; background:${crew.color}33; border:2px solid ${crew.color}; display:flex; align-items:center; justify-content:center; color:${crew.color}; font-size:1.8rem;">
            <i class="fa-solid fa-lock"></i>
          </div>
          <div>
            <div style="display:flex; align-items:center; gap:0.5rem;">
              <h3 style="margin:0; font-size:1.35rem; color:#fff; font-weight:800;">${crew.name}</h3>
              <span style="font-size:0.75rem; background:rgba(255,215,0,0.15); border:1px solid #ffd700; color:#ffd700; font-weight:700; padding:0.15rem 0.5rem; border-radius:5px;"><i class="fa-solid fa-lock"></i> Gizli / Özel Ekip</span>
            </div>
            <p style="margin:0.25rem 0 0; font-size:0.84rem; color:rgba(255,255,255,0.7);">
              <i class="fa-solid fa-location-dot" style="color:#ff6b00;"></i> ${crew.city} • ${crew.category}
            </p>
          </div>
        </div>
        <div style="display:flex; gap:0.6rem;">
          <button onclick="switchCrewTab('browse')" style="background:rgba(255,255,255,0.06); border:1px solid rgba(255,255,255,0.12); color:#fff; padding:0.6rem 1rem; border-radius:8px; font-size:0.82rem; font-weight:600; cursor:pointer;">
            <i class="fa-solid fa-arrow-left"></i> Geri
          </button>
          <button onclick="joinCrewAction('${crew.id}')" class="btn btn-primary" style="padding:0.6rem 1.2rem; font-size:0.85rem;">
            <i class="fa-solid fa-key"></i> Şifre ile Katıl
          </button>
        </div>
      </div>

      <div style="background:rgba(255,215,0,0.04); border:1px dashed rgba(255,215,0,0.25); border-radius:14px; padding:3.5rem 1.5rem; text-align:center;">
        <div style="width:70px; height:70px; border-radius:50%; background:rgba(255,215,0,0.1); border:1px solid rgba(255,215,0,0.3); display:flex; align-items:center; justify-content:center; margin:0 auto 1.2rem; color:#ffd700; font-size:2rem;">
          <i class="fa-solid fa-shield-halved"></i>
        </div>
        <h3 style="color:#fff; margin-bottom:0.5rem; font-size:1.25rem;">🔒 Gizli Ekip İçeriği Korumalıdır</h3>
        <p style="color:rgba(255,255,255,0.65); max-width:480px; margin:0 auto 1.5rem; font-size:0.88rem; line-height:1.6;">
          Bu ekibin üye listesi, özel sürüş rotaları ve ekip etkinlikleri gizlidir. Yalnızca onaylı ve yetkili ekip üyeleri tarafından görüntülenebilir.
        </p>
        <button onclick="joinCrewAction('${crew.id}')" class="btn btn-primary" style="padding:0.7rem 1.5rem; font-size:0.9rem;">
          <i class="fa-solid fa-key"></i> Ekip Şifresini Gir & İçeriği Gör
        </button>
      </div>
    `;
    return;
  }

  let html = `
    <!-- Crew Header Banner -->
    <div style="background:linear-gradient(135deg, ${crew.color}22, rgba(12,16,28,0.9)); border:1px solid ${crew.color}44; border-radius:14px; padding:1.4rem; margin-bottom:1.4rem; display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:1rem;">
      <div style="display:flex; align-items:center; gap:1rem;">
        <div style="width:58px; height:58px; border-radius:14px; background:${crew.color}33; border:2px solid ${crew.color}; display:flex; align-items:center; justify-content:center; color:${crew.color}; font-size:1.8rem; box-shadow:0 6px 20px ${crew.color}44;">
          <i class="fa-solid ${crew.icon || 'fa-motorcycle'}"></i>
        </div>
        <div>
          <div style="display:flex; align-items:center; gap:0.5rem;">
            <h3 style="margin:0; font-size:1.35rem; color:#fff; font-weight:800;">${crew.name}</h3>
            <span style="font-size:0.75rem; background:${crew.color}; color:#fff; font-weight:800; padding:0.15rem 0.5rem; border-radius:5px;">${crew.tag}</span>
          </div>
          <p style="margin:0.25rem 0 0; font-size:0.84rem; color:rgba(255,255,255,0.7);">
            <i class="fa-solid fa-location-dot" style="color:#ff6b00;"></i> ${crew.city} • ${crew.category} • Kurucu: <strong>${crew.captain.name}</strong>
          </p>
          <p style="margin:0.35rem 0 0; font-size:0.84rem; color:rgba(255,255,255,0.9); font-style:italic;">
            "${crew.motto}"
          </p>
        </div>
      </div>

      <div style="display:flex; gap:0.6rem;">
        <button onclick="switchCrewTab('browse')" style="background:rgba(255,255,255,0.06); border:1px solid rgba(255,255,255,0.12); color:#fff; padding:0.6rem 1rem; border-radius:8px; font-size:0.82rem; font-weight:600; cursor:pointer;">
          <i class="fa-solid fa-arrow-left"></i> Geri
        </button>
        ${isCaptain ? `
          <button style="background:rgba(255,215,0,0.2); border:1px solid #ffd700; color:#ffd700; padding:0.6rem 1rem; border-radius:8px; font-size:0.82rem; font-weight:700; cursor:default;">
            <i class="fa-solid fa-crown"></i> Ekip Kaptanısınız
          </button>
        ` : isMember ? `
          <button onclick="leaveCrewAction('${crew.id}')" style="background:rgba(239,68,68,0.2); border:1px solid #ef4444; color:#ef4444; padding:0.6rem 1rem; border-radius:8px; font-size:0.82rem; font-weight:600; cursor:pointer;">
            <i class="fa-solid fa-right-from-bracket"></i> Ekipten Ayrıl
          </button>
        ` : `
          <button onclick="joinCrewAction('${crew.id}')" class="btn btn-primary" style="padding:0.6rem 1.2rem; font-size:0.85rem;">
            <i class="fa-solid fa-user-plus"></i> Ekibe Katıl
          </button>
        `}
      </div>
    </div>

    <!-- Crew Content Tabs: Members, Events, Routes -->
    <div style="display:grid; grid-template-columns:1fr 1fr; gap:1.4rem;">
      
      <!-- Left Column: Members List -->
      <div style="background:rgba(255,255,255,0.02); border:1px solid rgba(255,255,255,0.08); border-radius:12px; padding:1.2rem;">
        <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:1rem; border-bottom:1px solid rgba(255,255,255,0.06); padding-bottom:0.6rem;">
          <h4 style="margin:0; color:#fff; font-size:1rem; display:flex; align-items:center; gap:0.45rem;">
            <i class="fa-solid fa-users" style="color:#00d2ff;"></i> Ekip Üyeleri (${crew.members.length})
          </h4>
          <span style="font-size:0.75rem; color:rgba(255,255,255,0.5);">Limit: ${crew.maxMembers || 25}</span>
        </div>

        <div style="display:flex; flex-direction:column; gap:0.65rem; max-height:360px; overflow-y:auto;">
          ${crew.members.map((m, idx) => `
            <div style="display:flex; align-items:center; justify-content:space-between; padding:0.55rem 0.75rem; background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.06); border-radius:8px;">
              <div style="display:flex; align-items:center; gap:0.65rem;">
                <div style="width:32px; height:32px; border-radius:50%; background:${m.role && m.role.includes('Kaptan') ? '#ff6b00' : 'rgba(255,255,255,0.1)'}; color:#fff; display:flex; align-items:center; justify-content:center; font-size:0.8rem; font-weight:700;">
                  ${m.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <div style="display:flex; align-items:center; gap:0.4rem;">
                    <span style="font-size:0.86rem; font-weight:600; color:#fff;">${m.name}</span>
                    ${m.role && m.role.includes('Kaptan') ? `<i class="fa-solid fa-crown" style="color:#ffd700; font-size:0.75rem;"></i>` : ''}
                  </div>
                  <span style="font-size:0.73rem; color:rgba(255,255,255,0.5);">${m.bike || 'Motosiklet'} • ${m.role || 'Üye'}</span>
                </div>
              </div>
              <span style="font-size:0.75rem; font-weight:700; color:#ffd700; background:rgba(255,215,0,0.1); padding:0.2rem 0.45rem; border-radius:5px;">
                ${m.points || 0} XP
              </span>
            </div>
          `).join('')}
        </div>
      </div>

      <!-- Right Column: Events & Route Support -->
      <div style="display:flex; flex-direction:column; gap:1.2rem;">
        
        <!-- Events Box -->
        <div style="background:rgba(255,255,255,0.02); border:1px solid rgba(255,255,255,0.08); border-radius:12px; padding:1.2rem;">
          <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:0.8rem; border-bottom:1px solid rgba(255,255,255,0.06); padding-bottom:0.6rem;">
            <h4 style="margin:0; color:#fff; font-size:1rem; display:flex; align-items:center; gap:0.45rem;">
              <i class="fa-solid fa-calendar-check" style="color:#ff6b00;"></i> Ekip Etkinlikleri
            </h4>
            ${isCaptain ? `
              <button onclick="document.getElementById('addEventCollapse').style.display = document.getElementById('addEventCollapse').style.display === 'none' ? 'block' : 'none';" style="background:rgba(255,107,0,0.2); border:1px solid #ff6b00; color:#ff6b00; padding:0.25rem 0.6rem; border-radius:6px; font-size:0.75rem; font-weight:700; cursor:pointer;">
                <i class="fa-solid fa-plus"></i> Etkinlik Planla
              </button>
            ` : ''}
          </div>

          <!-- Add Event Form (Collapsed by default) -->
          ${isCaptain ? `
            <div id="addEventCollapse" style="display:none; background:rgba(0,0,0,0.3); border:1px dashed rgba(255,107,0,0.4); border-radius:10px; padding:0.9rem; margin-bottom:1rem;">
              <h5 style="margin:0 0 0.6rem; color:#ff6b00; font-size:0.85rem; display:flex; align-items:center; gap:0.4rem;">
                <i class="fa-solid fa-flag"></i> Yeni Ekip Etkinliği Oluştur
              </h5>
              <form onsubmit="handleAddEventSubmit(event, '${crew.id}')" style="display:flex; flex-direction:column; gap:0.6rem;">
                <input type="text" id="newEventTitle" placeholder="Etkinlik Başlığı *" required style="background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.1); padding:0.5rem; border-radius:6px; color:#fff; font-size:0.8rem;">
                
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.5rem;">
                  <input type="text" id="newEventDate" placeholder="Tarih (Örn: 22 Kasım Pazar) *" required style="background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.1); padding:0.5rem; border-radius:6px; color:#fff; font-size:0.8rem;">
                  <input type="text" id="newEventTime" placeholder="Saat (Örn: 09:00) *" required style="background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.1); padding:0.5rem; border-radius:6px; color:#fff; font-size:0.8rem;">
                </div>

                <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.5rem;">
                  <div>
                    <label style="font-size:0.72rem; color:rgba(255,255,255,0.7); display:block; margin-bottom:2px;">Kişi Sayısı Limiti (Min 2 - Max 30) *</label>
                    <input type="number" id="newEventMaxParticipants" min="2" max="30" value="15" required style="width:100%; background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.1); padding:0.45rem; border-radius:6px; color:#fff; font-size:0.8rem;">
                  </div>
                  <div>
                    <label style="font-size:0.72rem; color:rgba(255,255,255,0.7); display:block; margin-bottom:2px;">Sürüş Gizliliği</label>
                    <select id="newEventPrivacy" onchange="document.getElementById('newEventPassWrap').style.display = this.value === 'private' ? 'block' : 'none';" style="width:100%; background:#131826; border:1px solid rgba(255,255,255,0.1); padding:0.45rem; border-radius:6px; color:#fff; font-size:0.8rem;">
                      <option value="public">🌐 Herkese Açık</option>
                      <option value="private">🔒 Şifreli / Özel Sürüş</option>
                    </select>
                  </div>
                </div>

                <div id="newEventPassWrap" style="display:none; background:rgba(255,215,0,0.08); border:1px solid rgba(255,215,0,0.25); border-radius:6px; padding:0.5rem;">
                  <label style="font-size:0.72rem; color:#ffd700; display:block; margin-bottom:2px; font-weight:700;">
                    <i class="fa-solid fa-key"></i> Sürüş Katılım Şifresi (Sadece istediğiniz kişilere verin) *
                  </label>
                  <input type="text" id="newEventPassword" placeholder="Örn: ROTA2026 veya 5432" style="width:100%; background:rgba(0,0,0,0.3); border:1px solid rgba(255,215,0,0.4); padding:0.45rem; border-radius:5px; color:#ffd700; font-size:0.8rem;">
                </div>

                <input type="text" id="newEventMeeting" placeholder="Buluşma Noktası *" required style="background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.1); padding:0.5rem; border-radius:6px; color:#fff; font-size:0.8rem;">
                <input type="text" id="newEventSpeed" placeholder="Hız / Sürüş Disiplini (Örn: Sakin - 90 km/s)" style="background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.1); padding:0.5rem; border-radius:6px; color:#fff; font-size:0.8rem;">
                <textarea id="newEventDesc" rows="2" placeholder="Sürüş rotası ve notlar..." style="background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.1); padding:0.5rem; border-radius:6px; color:#fff; font-size:0.8rem;"></textarea>
                
                <button type="submit" class="btn btn-primary" style="padding:0.45rem; font-size:0.82rem; justify-content:center;">
                  Yayınla ve Üyeleri Davet Et
                </button>
              </form>
            </div>
          ` : ''}

          <div style="display:flex; flex-direction:column; gap:0.7rem;">
            ${(crew.events && crew.events.length > 0) ? crew.events.map(ev => {
              const isAttending = user && (ev.participants || []).includes(user.email);
              return `
                <div style="background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.06); border-radius:8px; padding:0.8rem;">
                  <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:0.3rem;">
                    <div>
                      <strong style="color:#fff; font-size:0.9rem;">${ev.title}</strong>
                      <div style="margin-top:2px;">
                        ${ev.isPrivate ? `
                          <span style="font-size:0.7rem; color:#ffd700; background:rgba(255,215,0,0.15); border:1px solid rgba(255,215,0,0.3); padding:0.1rem 0.4rem; border-radius:4px; font-weight:700;">
                            <i class="fa-solid fa-lock"></i> Şifreli Sürüş
                          </span>
                        ` : `
                          <span style="font-size:0.7rem; color:#10b981; background:rgba(16,185,129,0.15); border:1px solid rgba(16,185,129,0.3); padding:0.1rem 0.4rem; border-radius:4px; font-weight:700;">
                            <i class="fa-solid fa-lock-open"></i> Herkese Açık
                          </span>
                        `}
                      </div>
                    </div>
                    <span style="font-size:0.72rem; color:#ffd700; background:rgba(255,215,0,0.1); padding:0.15rem 0.45rem; border-radius:4px;">
                      ${(ev.participants || []).length} / ${ev.maxParticipants || 30} Kişi
                    </span>
                  </div>
                  <div style="font-size:0.77rem; color:rgba(255,255,255,0.6); margin-bottom:0.5rem;">
                    <div><i class="fa-solid fa-clock" style="color:#00d2ff;"></i> ${ev.date} - ${ev.time}</div>
                    <div><i class="fa-solid fa-map-pin" style="color:#10b981;"></i> ${ev.meetingPoint}</div>
                  </div>
                  <div style="display:flex; gap:0.4rem;">
                    ${(ev.isPrivate && ev.password) ? `
                      <button onclick="copyRideInvite('${crew.id}', '${ev.id}')" style="background:rgba(255,215,0,0.15); border:1px solid rgba(255,215,0,0.35); color:#ffd700; padding:0.4rem 0.6rem; border-radius:6px; font-size:0.76rem; font-weight:700; cursor:pointer;" title="Şifreli daveti kopyala">
                        <i class="fa-solid fa-share-nodes"></i> Davet Paylaş
                      </button>
                    ` : ''}
                    <button onclick="toggleEventRSVP('${crew.id}', '${ev.id}')" style="flex:1; background:${isAttending ? 'rgba(239,68,68,0.15)' : 'rgba(255,107,0,0.15)'}; border:1px solid ${isAttending ? '#ef4444' : '#ff6b00'}; color:${isAttending ? '#ef4444' : '#ff6b00'}; padding:0.4rem; border-radius:6px; font-size:0.78rem; font-weight:700; cursor:pointer;">
                      ${isAttending ? 'Katılımı İptal Et' : (ev.isPrivate ? 'Şifreyle Katıl' : 'Etkinliğe Katılıyorum')}
                    </button>
                  </div>
                </div>
              `;
            }).join('') : `
              <p style="font-size:0.8rem; color:rgba(255,255,255,0.5); text-align:center; margin:1rem 0;">Henüz bir etkinlik planlanmadı.</p>
            `}
          </div>
        </div>

        <!-- Ekip Rotaları Box -->
        <div style="background:rgba(255,255,255,0.02); border:1px solid rgba(255,255,255,0.08); border-radius:12px; padding:1.2rem;">
          <h4 style="margin:0 0 0.8rem; color:#fff; font-size:1rem; display:flex; align-items:center; gap:0.45rem;">
            <i class="fa-solid fa-route" style="color:#10b981;"></i> Ekip Favori Rotaları
          </h4>
          <div style="display:flex; flex-direction:column; gap:0.5rem;">
            ${(crew.routes && crew.routes.length > 0) ? crew.routes.map(r => `
              <div style="display:flex; justify-content:space-between; align-items:center; background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.06); border-radius:8px; padding:0.6rem 0.8rem;">
                <div>
                  <div style="color:#fff; font-size:0.85rem; font-weight:600;">${r.name}</div>
                  <div style="color:rgba(255,255,255,0.5); font-size:0.74rem;">${r.distance} • ${r.difficulty}</div>
                </div>
                <span style="font-size:0.75rem; color:#10b981; font-weight:700;">+${r.xp} XP</span>
              </div>
            `).join('') : `
              <p style="font-size:0.8rem; color:rgba(255,255,255,0.5); text-align:center; margin:0.5rem 0;">Ekip için tanımlı rota bulunmuyor.</p>
            `}
          </div>
        </div>

      </div>
    </div>
  `;

  container.innerHTML = html;
}

// Global expose
window.openCrewsModal = openCrewsModal;
window.closeCrewsModal = closeCrewsModal;
window.openCrewPasswordPrompt = openCrewPasswordPrompt;
window.closeCrewPasswordModal = closeCrewPasswordModal;
window.switchCrewTab = switchCrewTab;
window.viewCrewDetail = viewCrewDetail;
window.joinCrewAction = joinCrewAction;
window.leaveCrewAction = leaveCrewAction;
window.handleCreateCrewSubmit = handleCreateCrewSubmit;
window.handleAddEventSubmit = handleAddEventSubmit;
window.toggleEventRSVP = toggleEventRSVP;
window.copyRideInvite = copyRideInvite;
window.filterCrewsList = filterCrewsList;

