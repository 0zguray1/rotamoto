// Developed by 0zguray
/**
 * RotaMoto AI Destek Merkezi & Akıllı Bot Asistanı
 * - Akıllı Soru & Cevap Motoru (Motosiklet bakımı, rotalar, ekipler, sürüş puanı, güvenlik)
 * - Botun çözemediği talepler için Yönetim Paneline Bilet (Support Ticket) İletme
 * - Yönetici yanıtlarının kullanıcıya gösterilmesi
 */

const TICKETS_STORAGE_KEY = 'rotamoto_support_tickets';

const INITIAL_SUPPORT_TICKETS = [
  {
    id: 'RM-74210',
    userName: "Can 'Rider' Yılmaz",
    userEmail: 'can@rotamoto.com',
    category: 'Teknik Sorun',
    subject: 'Rota GPX İndirme Butonu Çalışmıyor',
    message: 'Boğaz Sahil Rotası için GPX dosyasını Garmin cihazıma aktarmak istediğimde dosya boş iniyor, yardımcı olabilir misiniz?',
    priority: 'Normal',
    status: 'Yanıtlandı',
    createdAt: '05 Kasım 2026, 14:20',
    adminReply: 'Merhaba Can Bey, GPX dışa aktarma modülündeki koordinat biçimi güncellendi. Artık Garmin cihazınızla sorunsuz senkronize edebilirsiniz.',
    repliedAt: '05 Kasım 2026, 16:45'
  },
  {
    id: 'RM-81934',
    userName: 'Burak Demir',
    userEmail: 'burak@gmail.com',
    category: 'Sponsorluk / Reklam',
    subject: 'Motosiklet Ekipman Mağazamız İçin Reklam Talebi',
    message: 'İstanbul Kadıköy şubemizdeki kask ve mont indirimlerini RotaMoto üzerinde sponsor firma olarak yayınlamak istiyoruz. Koşullar ve fiyatlandırma nedir?',
    priority: 'Yüksek',
    status: 'Açık',
    createdAt: '06 Kasım 2026, 11:05',
    adminReply: null,
    repliedAt: null
  }
];

function getStoredTickets() {
  try {
    const raw = localStorage.getItem(TICKETS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(TICKETS_STORAGE_KEY, JSON.stringify(INITIAL_SUPPORT_TICKETS));
      return INITIAL_SUPPORT_TICKETS;
    }
    return JSON.parse(raw);
  } catch (e) {
    return INITIAL_SUPPORT_TICKETS;
  }
}

function saveStoredTickets(tickets) {
  try {
    localStorage.setItem(TICKETS_STORAGE_KEY, JSON.stringify(tickets));
  } catch (e) {}
}

// Bot Knowledge Base & Auto-reply Logic
const BOT_KNOWLEDGE = [
  {
    keywords: ['yağ', 'yağ bakımı', 'yağ filtresi', 'kaç km', 'yağ ne zaman'],
    response: `🏍️ <strong>Motosiklet Yağ Bakım Rehberi:</strong><br><br>
    • <strong>Değişim Periyodu:</strong> Standart kullanımda her <strong>3.000 - 5.000 km</strong>'de veya yılda 1 kez.<br>
    • <strong>Yağ Filtresi:</strong> Her 2 yağ değişiminde bir mutlaka orijinal filtre takılmalıdır.<br>
    • <strong>Vizkozite Önerisi:</strong> Genelde 10W-40 (4 mevsim) veya sıcak yaz günleri için 15W-50 tam sentetik motosiklet yağı (JASO MA2 standartlı) tercih edilmelidir.<br><br>
    💡 <em>Profil sayfanızdaki "Garajım" sekmesinden yağ bakım kilometrenizi kaydedebilir ve kalan km'yi takip edebilirsiniz!</em>`
  },
  {
    keywords: ['ağır bakım', 'periyodik bakım', 'buji', 'subap', 'zincir', 'fren hidroliği'],
    response: `⚙️ <strong>Ağır & Periyodik Bakım Tavsiyeleri:</strong><br><br>
    • <strong>Periyot:</strong> Her <strong>15.000 - 24.000 km</strong> aralığında kapsamlı ağır bakım yapılmalıdır.<br>
    • <strong>Kontrol Edilecekler:</strong><br>
      - Subap boşluk ayarı (Valve clearance)<br>
      - Buji değişimi (İridyum buji ise ~20.000 km)<br>
      - Zincir & Ön-Arka Dişli seti değişimi<br>
      - Fren hidroliği (DOT 4/5.1) ve antifriz değişimi<br>
      - Ön amortisör keçeleri ve çatal yağı kontrolü.<br><br>
    💡 <em>Profil sayfanızdaki "Ağır Bakım Takibi" kartı bir sonraki bakıma kalan mesafeyi otomatik hesaplar!</em>`
  },
  {
    keywords: ['rota', 'rota çiz', 'gpx', 'harita', 'nasıl rota', 'yol'],
    response: `🗺️ <strong>Rota Planlama & Paylaşma:</strong><br><br>
    • Üst menüden <strong>"Rota Çiz"</strong> butonuna tıklayarak harita üzerinde başlangıç, mola ve varış noktalarınızı belirleyebilirsiniz.<br>
    • Mola mekanları (benzinlik, çay bahçesi, manzara noktası) ekleyebilir ve rotanızı kaydedebilirsiniz.<br>
    • Tamamladığınız rotaları sürerek <strong>XP puanı</strong> kazanabilir ve Liderlik Tablosunda yükselebilirsiniz!`
  },
  {
    keywords: ['ekip', 'sürüş ekibi', 'grup sürüşü', 'kulüp', 'fermuar'],
    response: `👥 <strong>Sürüş Ekipleri & Grup Kuralları:</strong><br><br>
    • Menüdeki <strong>"Sürüş Ekipleri"</strong> sekmesinden mevcut kulüplere katılabilir veya kendi ekibinizi kurabilirsiniz!<br>
    • <strong>Fermuar Düzeni:</strong> Grup sürüşlerinde güvenlik için öncü sol şeritte, takip eden sağ şeritte çapraz (fermuar) şeklinde sürülmelidir.<br>
    • <strong>Buluşma Noktaları:</strong> Ekipler sayfasından yaklaşan etkinliklere katılabilir ve RSVP yapabilirsiniz.`
  },
  {
    keywords: ['puan', 'xp', 'rozet', 'seviye', 'liderlik', 'nasıl puan'],
    response: `🏆 <strong>Sürüş Puanı & Gamification Sistemi:</strong><br><br>
    • <strong>Sürüş Süresi Kaydet:</strong> Sürüşünüzü loglayarak her 1 saatlik sürüşten 100 XP kazanırsınız.<br>
    • <strong>Rota Tamamlama:</strong> Keşfettiğiniz rotanın zorluğuna göre 150 - 600 XP eklenir.<br>
    • <strong>Rozetler:</strong> "Gece Sürücüsü", "Viraj Ustası", "Demir Kıç", "Yağmur Savaşçısı" rozetlerini açarak sıralamada yükselin!`
  },
  {
    keywords: ['kask', 'ekipman', 'mont', 'eldiven', 'bot', 'güvenlik', 'koruma'],
    response: `🦺 <strong>Zorunlu Motosiklet Ekipmanları:</strong><br><br>
    • <strong>Kask:</strong> En az <strong>ECE 22.06</strong> veya DOT onaylı Full-Face kask.<br>
    • <strong>Mont:</strong> Omuz, dirsek ve sırt korumalı (CE Seviye 2) sürtünmeye dayanıklı Cordura veya deri mont.<br>
    • <strong>Eldiven:</strong> Tarak kemiği ve avuç içi slider korumalı motosiklet eldiveni.<br>
    • <strong>Bot:</strong> Bilek burkulmalarına karşı kaval ve topuk destekli motosiklet botu.<br><br>
    ⚠️ <em>"Hava çok sıcaktı" korumadan vazgeçmek için bir bahane değildir!</em>`
  }
];

// Fallback search in knowledge base
function findBotAnswer(query) {
  const q = query.toLowerCase();
  for (const item of BOT_KNOWLEDGE) {
    if (item.keywords.some(k => q.includes(k))) {
      return item.response;
    }
  }
  return null;
}

// AI Assistant UI Controller
let isBotOpen = false;
let isTicketFormOpen = false;

function initAIAssistant() {
  if (document.getElementById('rotamoto-ai-widget')) return;

  const widgetHtml = `
    <!-- Floating AI Trigger Button -->
    <div id="rotamoto-ai-widget" style="position:fixed; bottom:24px; right:24px; z-index:99980; display:flex; flex-direction:column; align-items:flex-end;">
      
      <!-- Speech Tooltip Prompt (hidden by default so hero/UI stays unobstructed) -->
      <div id="ai-greeting-bubble" style="display:none; background:#171C20; border:1px solid #30363B; padding:0.6rem 0.9rem; border-radius:12px; border-bottom-right-radius:2px; box-shadow:0 8px 24px rgba(0,0,0,0.6); margin-bottom:10px; align-items:center; gap:0.6rem; cursor:pointer;" onclick="toggleAIBot()">
        <span id="ai-greeting-text" style="font-size:0.8rem; font-weight:700; color:#fff;">Sorun mu var? <strong>AI Destek</strong> burada! 🏍️</span>
        <button onclick="event.stopPropagation(); document.getElementById('ai-greeting-bubble').style.display='none';" style="background:none; border:none; color:rgba(255,255,255,0.4); cursor:pointer; font-size:0.8rem; padding:0;">✕</button>
      </div>

      <!-- Main Button -->
      <button id="ai-bot-trigger-btn" onclick="toggleAIBot()" style="width:64px; height:64px; border-radius:50%; background:transparent; border:none; outline:none; cursor:pointer; display:flex; align-items:center; justify-content:center; position:relative; transition:all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275); padding:0; filter:drop-shadow(0 4px 14px rgba(0,0,0,0.7));" onmouseover="this.style.transform='scale(1.1)'" onmouseout="this.style.transform='scale(1)'">
        <img src="assets/ai-bot-avatar.png" alt="RotaMoto AI" style="width:100%; height:100%; object-fit:contain; border-radius:50%; display:block;">
        <!-- Online Pulse Dot -->
        <span style="position:absolute; bottom:2px; right:4px; width:14px; height:14px; background:#10b981; border:2px solid #0c101c; border-radius:50%; box-shadow:0 0 6px #10b981;"></span>
      </button>

      <!-- Chat Window Card -->
      <div id="ai-chat-window" style="display:none; width:380px; max-width:calc(100vw - 32px); height:540px; max-height:calc(100vh - 120px); background:var(--bg-card, #171C20); border:1px solid var(--border-glass, #30363B); border-radius:16px; box-shadow:0 20px 50px rgba(0,0,0,0.45); flex-direction:column; overflow:hidden; position:absolute; bottom:76px; right:0;">
        
        <!-- Chat Header -->
        <div style="padding:0.9rem 1.1rem; background:var(--bg-elevated, #20262B); border-bottom:1px solid var(--border-glass, #30363B); display:flex; align-items:center; justify-content:space-between;">
          <div style="display:flex; align-items:center; gap:0.75rem;">
            <div style="width:38px; height:38px; border-radius:50%; border:1px solid var(--border-glass, #30363B); overflow:hidden; background:var(--bg-dark, #0D1114);">
              <img src="assets/ai-bot-avatar.png" alt="AI Bot" style="width:100%; height:100%; object-fit:contain;">
            </div>
            <div>
              <div id="ai-header-title" style="color:var(--text-main, #F4F4F5); font-size:0.95rem; font-weight:700; font-family:var(--font-heading, 'Montserrat', sans-serif); display:flex; align-items:center; gap:0.35rem;">
                RotaMoto <span style="color:#FF8A00;">AI Asistanı</span>
              </div>
              <div id="ai-header-status" style="color:#22C55E; font-size:0.72rem; font-weight:600; display:flex; align-items:center; gap:0.35rem;">
                <span style="width:6px; height:6px; background:#22C55E; border-radius:50%; display:inline-block;"></span> 7/24 Akıllı Destek • Çevrimiçi
              </div>
            </div>
          </div>
          <div style="display:flex; align-items:center; gap:0.4rem;">
            <button onclick="openMyTicketsModal()" title="Destek Taleplerim" style="background:var(--bg-card, #171C20); border:1px solid var(--border-glass, #30363B); color:#FF8A00; width:32px; height:32px; border-radius:8px; cursor:pointer; font-size:0.82rem; display:flex; align-items:center; justify-content:center;">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/></svg>
            </button>
            <button onclick="toggleAIBot()" title="Kapat" style="background:var(--bg-card, #171C20); border:1px solid var(--border-glass, #30363B); color:var(--text-main, #F4F4F5); width:32px; height:32px; border-radius:8px; cursor:pointer; font-size:0.85rem; display:flex; align-items:center; justify-content:center;">
              ✕
            </button>
          </div>
        </div>

        <!-- Chat Body Messages -->
        <div id="ai-chat-messages" style="flex:1; padding:1rem; overflow-y:auto; display:flex; flex-direction:column; gap:0.85rem; background:var(--bg-dark, #0D1114);">
          
          <!-- Bot Welcome Message -->
          <div style="display:flex; gap:0.6rem; align-items:flex-start;">
            <div style="width:28px; height:28px; border-radius:50%; border:1px solid var(--border-glass, #30363B); overflow:hidden; flex-shrink:0; background:var(--bg-card, #171C20);">
              <img src="assets/ai-bot-avatar.png" alt="Bot" style="width:100%; height:100%; object-fit:cover;">
            </div>
            <div id="ai-welcome-msg" style="background:var(--bg-card, #171C20); border:1px solid var(--border-glass, #30363B); border-radius:14px; border-top-left-radius:3px; padding:0.8rem 0.95rem; font-size:0.83rem; color:var(--text-main, #F4F4F5); line-height:1.5; max-width:85%;">
              Selam motosiklet tutkunu! Ben <strong>RotaMoto AI Asistanı</strong>.<br><br>
              Bakım aralıkları, rotalar, sürüş ekipleri ve platform kullanımı hakkında sana yardımcı olabilirim. Aşağıdaki hızlı konulardan birini seçebilir veya sorunu yazabilirsin.
            </div>
          </div>

          <!-- Quick Topic Chips -->
          <div id="ai-quick-chips" style="display:flex; flex-wrap:wrap; gap:0.45rem; padding-left:34px;">
            <button onclick="sendQuickPrompt('Motosikletimin yağ bakımı ne zaman yapılmalı?')" class="ai-quick-btn">Yağ &amp; Bakım</button>
            <button onclick="sendQuickPrompt('Ağır bakımda nelerin değişmesi gerekir?')" class="ai-quick-btn">Ağır Bakım</button>
            <button onclick="sendQuickPrompt('Nasıl yeni rota çizebilir ve kaydedebilirim?')" class="ai-quick-btn">Rota Çizme</button>
            <button onclick="sendQuickPrompt('Sürüş ekipleri nasıl çalışır, nasıl katılırım?')" class="ai-quick-btn">Sürüş Ekipleri</button>
            <button onclick="sendQuickPrompt('Hangi koruma ekipmanlarını kullanmalıyım?')" class="ai-quick-btn">Ekipman Rehberi</button>
            <button onclick="openTicketEscalationForm()" class="ai-quick-btn ai-quick-btn-accent">Yöneticiye İlet</button>
          </div>

        </div>

        <!-- Inline Escalation Form Container (Hidden by default) -->
        <div id="ai-escalation-panel" style="display:none; padding:0.9rem; background:var(--bg-elevated, #20262B); border-top:1px solid var(--border-glass, #30363B); max-height:280px; overflow-y:auto;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.6rem;">
            <strong style="font-size:0.85rem; color:#FF8A00; display:flex; align-items:center; gap:0.35rem;">
              Destek Talebi Oluştur
            </strong>
            <button onclick="closeTicketEscalationForm()" style="background:none; border:none; color:var(--text-muted, #B4BAC0); cursor:pointer; font-size:0.8rem;">✕</button>
          </div>
          <form id="aiTicketForm" onsubmit="handleCreateTicketSubmit(event)" style="display:flex; flex-direction:column; gap:0.55rem;">
            <input type="text" id="ticketSubject" placeholder="Konu Başlığı *" required style="background:var(--bg-card, #171C20); border:1px solid var(--border-glass, #30363B); padding:0.48rem 0.65rem; border-radius:8px; color:var(--text-main, #F4F4F5); font-size:0.78rem;">
            <div style="display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); gap:0.4rem;">
              <select id="ticketCategory" style="background:var(--bg-card, #171C20); border:1px solid var(--border-glass, #30363B); padding:0.45rem; border-radius:8px; color:var(--text-main, #F4F4F5); font-size:0.75rem;">
                <option value="Teknik Sorun">Teknik Sorun</option>
                <option value="Bakım & Garaj">Bakım & Garaj</option>
                <option value="Ekip & Rota">Ekip & Rota</option>
                <option value="Sponsorluk / Reklam">Sponsorluk</option>
                <option value="Diğer">Diğer</option>
              </select>
              <select id="ticketPriority" style="background:var(--bg-card, #171C20); border:1px solid var(--border-glass, #30363B); padding:0.45rem; border-radius:8px; color:var(--text-main, #F4F4F5); font-size:0.75rem;">
                <option value="Normal">Öncelik: Normal</option>
                <option value="Yüksek">Öncelik: Yüksek</option>
                <option value="Acil">Öncelik: Acil</option>
              </select>
            </div>
            <textarea id="ticketMessage" rows="2" placeholder="Sorununuzu veya talebinizi detaylandırın... *" required style="background:var(--bg-card, #171C20); border:1px solid var(--border-glass, #30363B); padding:0.48rem 0.65rem; border-radius:8px; color:var(--text-main, #F4F4F5); font-size:0.78rem; resize:none;"></textarea>
            <button type="submit" class="btn btn-primary" style="padding:0.55rem; font-size:0.8rem; justify-content:center; color:#111315;">
              Yönetici Paneline Gönder
            </button>
          </form>
        </div>

        <!-- Chat Input Footer -->
        <div style="padding:0.75rem 0.9rem; background:var(--bg-card, #171C20); border-top:1px solid var(--border-glass, #30363B); display:flex; gap:0.5rem; align-items:center;">
          <input type="text" id="ai-chat-input" placeholder="Bir soru sorun veya 'destek' yazın..." onkeydown="if(event.key==='Enter') sendUserChatMessage();" style="flex:1; background:var(--bg-elevated, #20262B); border:1px solid var(--border-glass, #30363B); padding:0.55rem 0.85rem; border-radius:10px; color:var(--text-main, #F4F4F5); font-size:0.82rem; outline:none;">
          <button onclick="sendUserChatMessage()" title="Gönder" style="width:38px; height:38px; border-radius:10px; background:#FF8A00; border:none; color:#111315; cursor:pointer; display:flex; align-items:center; justify-content:center; transition:background-color 0.2s; flex-shrink:0;">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>
          </button>
        </div>

      </div>

    </div>

    <!-- My Tickets Modal -->
    <div class="modal-backdrop" id="myTicketsModal" style="display:none; align-items:center; justify-content:center; z-index:99995;">
      <div class="modal-container" style="max-width:580px; width:90%; max-height:85vh; background:var(--bg-card, #171C20); border:1px solid var(--border-glass, #30363B); border-radius:16px; padding:1.5rem; overflow-y:auto;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1.2rem; border-bottom:1px solid var(--border-glass, #30363B); padding-bottom:0.7rem;">
          <h3 style="margin:0; font-size:1.15rem; color:var(--text-main, #F4F4F5); display:flex; align-items:center; gap:0.5rem;">
            Destek Taleplerim &amp; Yönetici Yanıtları
          </h3>
          <button onclick="closeMyTicketsModal()" style="background:none; border:none; color:var(--text-muted, #B4BAC0); font-size:1.2rem; cursor:pointer;">✕</button>
        </div>
        <div id="myTicketsListContainer" style="display:flex; flex-direction:column; gap:0.9rem;">
          <!-- Injected dynamically -->
        </div>
      </div>
    </div>
  `;

  // Inject CSS animations & styling
  const styleEl = document.createElement('style');
  styleEl.innerHTML = `
    @keyframes aiPulseBounce {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-4px); }
    }
    .ai-quick-btn {
      background: var(--bg-card, #171C20);
      border: 1px solid var(--border-glass, #30363B);
      color: var(--text-secondary, #D4D8DD);
      padding: 0.42rem 0.78rem;
      border-radius: 10px;
      font-family: var(--font-heading, 'Montserrat', sans-serif);
      font-size: 0.76rem;
      font-weight: 600;
      cursor: pointer;
      transition: background-color 0.2s ease, border-color 0.2s ease, color 0.2s ease;
    }
    .ai-quick-btn:hover {
      background: rgba(255, 138, 0, 0.12);
      border-color: #FF8A00;
      color: var(--text-main, #F4F4F5);
    }
    .ai-quick-btn-accent {
      border-color: rgba(255, 138, 0, 0.55);
      color: #FF8A00;
    }
    .user-msg-bubble {
      background: #FF8A00;
      color: #111315;
      padding: 0.7rem 0.9rem;
      border-radius: 14px;
      border-top-right-radius: 2px;
      font-size: 0.82rem;
      font-weight: 500;
      line-height: 1.45;
      align-self: flex-end;
      max-width: 82%;
    }
  `;
  document.head.appendChild(styleEl);
  document.body.insertAdjacentHTML('beforeend', widgetHtml);
  if (typeof updateAIBotLanguage === 'function') updateAIBotLanguage();
}

function updateAIBotLanguage() {
  const isEn = (typeof currentLang !== 'undefined' && currentLang !== 'tr');
  const greet = document.getElementById('ai-greeting-text');
  const title = document.getElementById('ai-header-title');
  const status = document.getElementById('ai-header-status');
  const welcome = document.getElementById('ai-welcome-msg');
  const chatInput = document.getElementById('ai-chat-input');

  if (greet) greet.innerHTML = isEn ? 'Need help? <strong>AI Support</strong> is here! 🏍️' : 'Sorun mu var? <strong>AI Destek</strong> burada! 🏍️';
  if (title) title.innerHTML = isEn ? 'RotaMoto <span style="color:#ff6b00;">AI Assistant</span>' : 'RotaMoto <span style="color:#ff6b00;">AI Asistanı</span>';
  if (status) status.innerHTML = isEn ? '<span style="width:6px; height:6px; background:#10b981; border-radius:50%; display:inline-block;"></span> 24/7 Smart Support • Online' : '<span style="width:6px; height:6px; background:#10b981; border-radius:50%; display:inline-block;"></span> 7/24 Akıllı Destek • Çevrimiçi';
  if (welcome) welcome.innerHTML = isEn
    ? 'Hey rider! 🏍️ I am the <strong>RotaMoto AI Assistant</strong>.<br><br>I can help you with maintenance intervals, routes, riding crews, and using the platform. Pick a quick topic below or type your question!'
    : 'Selam motosiklet tutkunu! 🏍️ Ben <strong>RotaMoto AI Asistanı</strong>.<br><br>Bakım aralıkları, rotalar, sürüş ekipleri ve platform kullanımı hakkında sana yardımcı olabilirim. Aşağıdaki hızlı konulardan birini seçebilir veya sorunu yazabilirsin!';
  if (chatInput) chatInput.placeholder = isEn ? "Ask a question or type 'support'..." : "Bir soru sorun veya 'destek' yazın...";
}

function toggleAIBot() {
  const win = document.getElementById('ai-chat-window');
  const bubble = document.getElementById('ai-greeting-bubble');
  if (!win) return;

  isBotOpen = !isBotOpen;
  if (isBotOpen) {
    win.style.display = 'flex';
    if (bubble) bubble.style.display = 'none';
    const input = document.getElementById('ai-chat-input');
    if (input) input.focus();
  } else {
    win.style.display = 'none';
  }
}

function sendQuickPrompt(promptText) {
  const input = document.getElementById('ai-chat-input');
  if (input) input.value = promptText;
  sendUserChatMessage();
}

function sendUserChatMessage() {
  const input = document.getElementById('ai-chat-input');
  const text = (input?.value || '').trim();
  if (!text) return;

  const msgContainer = document.getElementById('ai-chat-messages');

  // Append user message
  const userHtml = `
    <div class="user-msg-bubble">
      ${escapeHtml(text)}
    </div>
  `;
  msgContainer.insertAdjacentHTML('beforeend', userHtml);
  input.value = '';
  msgContainer.scrollTop = msgContainer.scrollHeight;

  // Bot typing indicator simulation
  const typingId = 'typing_' + Date.now();
  const typingHtml = `
    <div id="${typingId}" style="display:flex; gap:0.6rem; align-items:center;">
      <div style="width:24px; height:24px; border-radius:50%; border:none; overflow:hidden;">
        <img src="assets/ai-bot-avatar.png" alt="Bot" style="width:100%; height:100%; object-fit:cover;">
      </div>
      <span style="font-size:0.75rem; color:rgba(255,255,255,0.5); font-style:italic;">RotaMoto AI yanıt hazırlıyor...</span>
    </div>
  `;
  msgContainer.insertAdjacentHTML('beforeend', typingHtml);
  msgContainer.scrollTop = msgContainer.scrollHeight;

  setTimeout(() => {
    const typingEl = document.getElementById(typingId);
    if (typingEl) typingEl.remove();

    // Check if user is asking for admin or support escalation
    const lower = text.toLowerCase();
    const isEscalation = lower.includes('admin') || lower.includes('yetkili') || lower.includes('temsilci') || lower.includes('destek') || lower.includes('bilet') || lower.includes('şikayet') || lower.includes('ticket') || lower.includes('çözülmedi');

    const knownAnswer = findBotAnswer(lower);

    let botResponse = '';
    if (isEscalation) {
      botResponse = `
        Talebinizi doğrudan <strong>RotaMoto Yönetim Paneline</strong> aktarmam için bir Destek Bileti açabilirim.<br><br>
        Aşağıdaki butona tıklayarak sorununuzu detaylı iletin, yöneticimiz inceleyip en kısa sürede dönüş sağlasın:<br><br>
        <button onclick="openTicketEscalationForm()" style="background:#ff6b00; border:none; color:#fff; padding:0.45rem 0.85rem; border-radius:8px; font-size:0.78rem; font-weight:700; cursor:pointer;">
          <i class="fa-solid fa-headset"></i> Destek Talebi Oluştur
        </button>
      `;
    } else if (knownAnswer) {
      botResponse = knownAnswer;
    } else {
      botResponse = `
        Bu konuda doğrudan bir bilgi bulamadım. Ancak motosikletiniz, rotanız veya hesabınızla ilgili özel bir durum varsa, konuyu <strong>Yönetim Paneline</strong> aktarabilirim:<br><br>
        <button onclick="openTicketEscalationForm()" style="background:rgba(255,107,0,0.2); border:1px solid #ff6b00; color:#ff6b00; padding:0.4rem 0.75rem; border-radius:6px; font-size:0.76rem; font-weight:700; cursor:pointer;">
          <i class="fa-solid fa-headset"></i> Yöneticiye Destek Talebi İlet
        </button>
      `;
    }

    const botHtml = `
      <div style="display:flex; gap:0.6rem; align-items:flex-start;">
        <div style="width:28px; height:28px; border-radius:50%; border:none; overflow:hidden; flex-shrink:0;">
          <img src="assets/ai-bot-avatar.png" alt="Bot" style="width:100%; height:100%; object-fit:cover;">
        </div>
        <div style="background:rgba(255,255,255,0.06); border:1px solid rgba(255,255,255,0.1); border-radius:14px; border-top-left-radius:3px; padding:0.75rem 0.9rem; font-size:0.82rem; color:rgba(255,255,255,0.9); line-height:1.45; max-width:85%;">
          ${botResponse}
        </div>
      </div>
    `;
    msgContainer.insertAdjacentHTML('beforeend', botHtml);
    msgContainer.scrollTop = msgContainer.scrollHeight;
  }, 450);
}

function openTicketEscalationForm() {
  if (!document.getElementById('rotamoto-ai-widget')) {
    initAIAssistant();
  }
  const win = document.getElementById('ai-chat-window');
  const bubble = document.getElementById('ai-greeting-bubble');
  if (win) {
    win.style.display = 'flex';
    isBotOpen = true;
  }
  if (bubble) bubble.style.display = 'none';

  const panel = document.getElementById('ai-escalation-panel');
  if (panel) {
    panel.style.display = 'block';
    isTicketFormOpen = true;
    setTimeout(() => {
      const subj = document.getElementById('ticketSubject');
      if (subj) subj.focus();
    }, 80);
  }
}

function closeTicketEscalationForm() {
  const panel = document.getElementById('ai-escalation-panel');
  if (panel) panel.style.display = 'none';
  isTicketFormOpen = false;
}

async function handleCreateTicketSubmit(e) {
  e.preventDefault();
  const isEn = (typeof currentLang !== 'undefined' && currentLang !== 'tr');
  const subjectEl = document.getElementById('ticketSubject');
  const categoryEl = document.getElementById('ticketCategory');
  const priorityEl = document.getElementById('ticketPriority');
  const messageEl = document.getElementById('ticketMessage');

  const subject = (subjectEl?.value || '').trim();
  const category = categoryEl?.value || 'Teknik Sorun';
  const rawPriority = priorityEl?.value || 'Normal';
  const message = (messageEl?.value || '').trim();

  if (!subject || !message) {
    if (typeof showToast === 'function') {
      showToast(isEn ? 'Please enter a subject and message.' : 'Lütfen konu başlığı ve mesaj girin.', 'error');
    }
    return;
  }

  const priorityMap = {
    'Düşük': 'low', 'Low': 'low', 'low': 'low',
    'Normal': 'normal', 'normal': 'normal',
    'Yüksek': 'high', 'High': 'high', 'high': 'high',
    'Acil': 'urgent', 'Urgent': 'urgent', 'urgent': 'urgent'
  };
  const apiPriority = priorityMap[rawPriority] || 'normal';

  let user = null;
  try {
    const raw = localStorage.getItem('rotamoto_current_user');
    if (raw) user = JSON.parse(raw);
  } catch (err) {}

  let ticketId = 'RM-' + Math.floor(10000 + Math.random() * 90000);
  const nowStr = new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }) + ', ' +
                 new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });

  let savedTicket = null;
  if (window.RotaMotoApi && window.RotaMotoApi.isDbActive()) {
    if (!user) {
      if (typeof showToast === 'function') {
        showToast(isEn ? 'Please sign in first to submit a support ticket.' : 'Destek talebi göndermek için lütfen önce giriş yapın.', 'error');
      }
      return;
    }
    const apiRes = await window.RotaMotoApi.createTicket({
      id: ticketId,
      subject,
      category,
      priority: apiPriority,
      message
    });
    if (!apiRes || !apiRes.ok) {
      if (typeof showToast === 'function') {
        showToast((apiRes && apiRes.message) || (isEn ? 'Could not submit ticket.' : 'Destek talebi kaydedilemedi.'), 'error');
      }
      return;
    }
    savedTicket = (apiRes.data && apiRes.data.ticket) ? apiRes.data.ticket : null;
    if (savedTicket) {
      ticketId = String(savedTicket.id || ticketId).replace(/^#/, '');
      if (!Array.isArray(window.__rotamotoDbTickets)) window.__rotamotoDbTickets = [];
      window.__rotamotoDbTickets = [savedTicket, ...window.__rotamotoDbTickets.filter(t => t.id !== savedTicket.id)];
    }
  } else {
    const userName = user ? (user.name || ((user.firstName || '') + ' ' + (user.lastName || '')).trim() || user.username) : 'Anonim Sürücü';
    const userEmail = user ? (user.email || '') : 'misafir@rotamoto.com';
    savedTicket = {
      id: ticketId,
      userName,
      userEmail,
      category,
      subject,
      message,
      priority: apiPriority,
      status: 'Açık',
      createdAt: nowStr,
      adminReply: null,
      repliedAt: null
    };
    const tickets = getStoredTickets();
    tickets.unshift(savedTicket);
    saveStoredTickets(tickets);
  }

  if (e.target && typeof e.target.reset === 'function') {
    e.target.reset();
  }

  if (typeof renderProfileSupportTickets === 'function') {
    renderProfileSupportTickets(user);
  }

  closeTicketEscalationForm();

  // Inform in chat
  const msgContainer = document.getElementById('ai-chat-messages');
  if (msgContainer) {
    const confirmHtml = `
      <div style="display:flex; gap:0.6rem; align-items:flex-start;">
        <div style="width:28px; height:28px; border-radius:50%; border:1px solid #10b981; overflow:hidden; flex-shrink:0; background:var(--bg-card, #171C20);">
          <img src="assets/ai-bot-avatar.png" alt="Bot" style="width:100%; height:100%; object-fit:cover;">
        </div>
        <div style="background:rgba(16,185,129,0.12); border:1px solid rgba(16,185,129,0.35); border-radius:14px; border-top-left-radius:3px; padding:0.75rem 0.9rem; font-size:0.82rem; color:var(--text-main, #F4F4F5); line-height:1.45; max-width:85%;">
          ✅ <strong>${isEn ? 'Support Ticket Received!' : 'Destek Talebiniz Alındı!'}</strong><br><br>
          ${isEn ? 'Ticket ID:' : 'Talep Numaranız:'} <code style="background:rgba(0,0,0,0.28); padding:0.15rem 0.4rem; border-radius:4px; color:#FF8A00; font-weight:700;">#${escapeHtml(ticketId)}</code><br>
          ${isEn ? 'Subject:' : 'Konu:'} <em>${escapeHtml(subject)}</em><br><br>
          ${isEn ? 'Your ticket has been sent to the Admin Panel. You can track replies from your profile.' : 'Talebiniz RotaMoto Yönetim Paneline iletilmiştir. Yönetici yanıtladığında profilinizden inceleyebilirsiniz.'}
        </div>
      </div>
    `;
    msgContainer.insertAdjacentHTML('beforeend', confirmHtml);
    msgContainer.scrollTop = msgContainer.scrollHeight;
  }

  if (typeof showToast === 'function') {
    showToast(isEn ? `Support ticket created (#${ticketId})` : `Destek talebi oluşturuldu (#${ticketId})`, 'success');
  }
}

async function openMyTicketsModal() {
  const modal = document.getElementById('myTicketsModal');
  const container = document.getElementById('myTicketsListContainer');
  if (!modal || !container) return;

  let user = null;
  try {
    const raw = localStorage.getItem('rotamoto_current_user');
    if (raw) user = JSON.parse(raw);
  } catch (err) {}

  let userTickets = [];
  if (window.RotaMotoApi && window.RotaMotoApi.isDbActive()) {
    if (user) {
      const res = await window.RotaMotoApi.getTickets();
      if (res && res.ok && res.data && Array.isArray(res.data.tickets)) {
        window.__rotamotoDbTickets = res.data.tickets;
      }
      userTickets = Array.isArray(window.__rotamotoDbTickets) ? window.__rotamotoDbTickets : [];
    }
  } else {
    const tickets = getStoredTickets();
    const uEmail = (user && user.email) ? user.email.toLowerCase() : '';
    const uName = (user && (user.name || user.username)) ? String(user.name || user.username).toLowerCase() : '';
    userTickets = user
      ? tickets.filter(t => (uEmail && String(t.userEmail || '').toLowerCase() === uEmail) || (uName && String(t.userName || '').toLowerCase() === uName))
      : [];
  }

  if (userTickets.length === 0) {
    container.innerHTML = `
      <div style="text-align:center; padding:2rem 0; color:var(--text-muted, #B4BAC0);">
        <i class="fa-solid fa-ticket-simple" style="font-size:2.5rem; margin-bottom:0.8rem; color:#FF8A00;"></i>
        <p>Henüz açılmış bir destek talebiniz bulunmuyor.</p>
      </div>
    `;
  } else {
    const fmtAiTicketDate = (val) => {
      if (!val) return '';
      const s = String(val);
      if (/^\d{4}-\d{2}-\d{2}T/.test(s)) {
        const d = new Date(s);
        if (!Number.isNaN(d.getTime())) {
          return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
        }
      }
      return s;
    };

    container.innerHTML = userTickets.map(t => `
      <div style="background:var(--bg-elevated, #20262B); border:1px solid var(--border-glass, #30363B); border-radius:10px; padding:1rem;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.4rem;">
          <div style="display:flex; align-items:center; gap:0.5rem;">
            <span style="font-weight:700; color:#FF8A00; font-size:0.82rem;">#${escapeHtml(String(t.id || '').replace(/^#/, ''))}</span>
            <span style="font-size:0.75rem; background:var(--bg-card, #171C20); border:1px solid var(--border-glass, #30363B); padding:0.15rem 0.45rem; border-radius:4px; color:var(--text-main, #F4F4F5);">${escapeHtml(t.category || 'Genel')}</span>
          </div>
          <span style="font-size:0.72rem; padding:0.2rem 0.5rem; border-radius:5px; font-weight:700; ${
            t.status === 'Çözüldü' ? 'background:rgba(16,185,129,0.15); color:#10b981; border:1px solid #10b981;' :
            t.status === 'Yanıtlandı' ? 'background:rgba(0,210,255,0.15); color:#00d2ff; border:1px solid #00d2ff;' :
            'background:rgba(255,138,0,0.15); color:#FF8A00; border:1px solid #FF8A00;'
          }">
            ${escapeHtml(t.status || 'Açık')}
          </span>
        </div>
        <h5 style="margin:0 0 0.35rem; color:var(--text-main, #F4F4F5); font-size:0.9rem;">${escapeHtml(t.subject)}</h5>
        <p style="margin:0 0 0.6rem; font-size:0.8rem; color:var(--text-muted, #B4BAC0); line-height:1.4;">${escapeHtml(t.message)}</p>
        <div style="font-size:0.72rem; color:var(--text-dim, #7C848D); margin-bottom:0.6rem;">Oluşturulma: ${escapeHtml(fmtAiTicketDate(t.createdAt))}</div>
        
        ${t.adminReply ? `
          <div style="background:rgba(0,210,255,0.08); border-left:3px solid #00d2ff; padding:0.65rem 0.8rem; border-radius:6px; margin-top:0.5rem;">
            <div style="font-size:0.75rem; font-weight:700; color:#00d2ff; margin-bottom:0.2rem;">
              <i class="fa-solid fa-user-shield"></i> Yönetici Yanıtı (${escapeHtml(fmtAiTicketDate(t.repliedAt) || 'Az önce')})
            </div>
            <div style="font-size:0.8rem; color:var(--text-main, #F4F4F5); line-height:1.4;">${escapeHtml(t.adminReply)}</div>
          </div>
        ` : `
          <div style="font-size:0.75rem; color:#FF8A00; font-style:italic;">
            <i class="fa-solid fa-hourglass-half"></i> Yönetici incelemesi bekleniyor...
          </div>
        `}
      </div>
    `).join('');
  }

  modal.style.display = 'flex';
}

function closeMyTicketsModal() {
  const modal = document.getElementById('myTicketsModal');
  if (modal) modal.style.display = 'none';
}

function escapeHtml(text) {
  if (!text) return '';
  return text.replace(/[&<>"']/g, function(m) {
    return {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    }[m];
  });
}

// Global expose
window.initAIAssistant = initAIAssistant;
window.toggleAIBot = toggleAIBot;
window.sendQuickPrompt = sendQuickPrompt;
window.sendUserChatMessage = sendUserChatMessage;
window.openTicketEscalationForm = openTicketEscalationForm;
window.closeTicketEscalationForm = closeTicketEscalationForm;
window.handleCreateTicketSubmit = handleCreateTicketSubmit;
window.openMyTicketsModal = openMyTicketsModal;
window.closeMyTicketsModal = closeMyTicketsModal;

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  initAIAssistant();
});

