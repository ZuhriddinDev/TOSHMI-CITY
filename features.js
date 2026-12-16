// TOSHMI CITY — 13 Real GLB Cars (4-Seat + Lock + Wheels + Engine Audio),
// Shifokor Stadium Multiplayer Football, 3D Campus Tour, 3-Lang i18n, Footsteps & Achievements

// ============================================================================
// 1. 3-LANGUAGE i18n (O'ZBEK / РУССКИЙ / ENGLISH)
// ============================================================================
const I18N = {
 uz: {
  brandSub: 'TDTU · TALABALAR KAMPUSI',
  start: 'Boshlash', resume: 'Davom etish', multiplayer: 'Multiplayer',
  tourBtn: '3D Kampus Ekskursiyasi', settings: 'Sozlamalar', controls: 'Boshqaruv',
  controlsSub: 'TOSHMI CITY o‘yinidagi barcha boshqaruv tugmalari va imkoniyatlar',
  close: 'Yopish', langLabel: 'Til / Язык / Language', qualityLabel: 'Grafika sifati',
  onlineSuffix: 'talaba onlayn', onlineShort: 'onlayn',
  help: 'WASD · Yurish　 E · Foydalanish / Mashina　 K · Qulflash　 P · Telefon　 T · Chat　 G · Emotsiya　 N · Ovoz　 Tab · Talabalar　 M · Xarita　 F7 · Dron',
  achTitle: 'Yutuqlar', goalMsg: '⚽ GOOL!',
 },
 ru: {
  brandSub: 'ТГМУ · СТУДЕНЧЕСКИЙ КАМПУС',
  start: 'Начать', resume: 'Продолжить', multiplayer: 'Мультиплеер',
  tourBtn: '3D Экскурсия по кампусу', settings: 'Настройки', controls: 'Управление',
  controlsSub: 'Все клавиши управления и возможности игры TOSHMI CITY',
  close: 'Закрыть', langLabel: 'Язык / Til / Language', qualityLabel: 'Качество графики',
  onlineSuffix: 'студентов онлайн', onlineShort: 'онлайн',
  help: 'WASD · Ходьба　 E · Взаимодействие / Авто　 L · Замок　 P · Телефон　 T · Чат　 G · Эмоции　 N · Голос　 Tab · Студенты　 M · Карта　 F7 · Дрон',
  achTitle: 'Достижения', goalMsg: '⚽ ГООЛ!',
 },
 en: {
  brandSub: 'TSMU · STUDENT CAMPUS',
  start: 'Start', resume: 'Resume', multiplayer: 'Multiplayer',
  tourBtn: '3D Campus Tour', settings: 'Settings', controls: 'Controls',
  controlsSub: 'Complete list of all TOSHMI CITY controls and features',
  close: 'Close', langLabel: 'Language / Til / Язык', qualityLabel: 'Graphics Quality',
  onlineSuffix: 'students online', onlineShort: 'online',
  help: 'WASD · Move　 E · Interact / Car　 K · Lock　 P · Phone　 T · Chat　 G · Emotes　 N · Voice　 Tab · Students　 M · Map　 F7 · Drone',
  achTitle: 'Achievements', goalMsg: '⚽ GOAL!',
 },
};

function tStr(key) {
 const code = (typeof prefs !== 'undefined' && I18N[prefs.lang]) ? prefs.lang : 'uz';
 return I18N[code][key] || I18N.uz[key] || key;
}

function applyLanguage() {
 document.querySelectorAll('[data-i18n]').forEach(el => {
  const k = el.dataset.i18n;
  if (k) el.textContent = tStr(k);
 });
 const lbl = document.getElementById('label');
 if (lbl && document.body.dataset.ready === 'yes') {
  lbl.textContent = lbl.textContent === 'Davom etish' || lbl.textContent === 'Продолжить' || lbl.textContent === 'Resume' ? tStr('resume') : tStr('start');
 }
 const hlp = document.getElementById('help');
 if (hlp) hlp.textContent = tStr('help');
 if (typeof refreshOnlineCount === 'function') refreshOnlineCount();
}

// ============================================================================
// 2. ACHIEVEMENTS (TALABA YUTUQLARI)
// ============================================================================
const ACH_LIST = [
 { id: 'floors6', icon: '🏢', uz: '6-qavat tadqiqotchisi', ru: 'Исследователь 6 этажей', en: '6-Floor Explorer', desc: '1-korpusning barcha 6 qavatiga chiqing' },
 { id: 'dronePhoto', icon: '🚁', uz: 'Dron fotografi', ru: 'Дрон-фотограф', en: 'Drone Photographer', desc: 'F7 Dron kamerasida suratga oling' },
 { id: 'ttj3', icon: '🏠', uz: '3-sonli TTJ mehmoni', ru: 'Гость общежития №3', en: 'Dorm #3 Visitor', desc: '3-sonli talabalar turar joyiga boring' },
 { id: 'goal', icon: '⚽', uz: 'Stadion goleadori', ru: 'Бомбардир стадиона', en: 'Stadium Scorer', desc: 'Shifokor stadionida gol uring' },
 { id: 'driver', icon: '🚗', uz: 'Haydovchi talaba', ru: 'Студент-водитель', en: 'Campus Driver', desc: '3D avtomobilni haydab ko‘ring' },
 { id: 'board401', icon: '📝', uz: '401-doska muallifi', ru: 'Автор доски 401', en: 'Room 401 Author', desc: '401-xona jonli doskasiga yozing' },
 { id: 'tour', icon: '🎥', uz: 'Kampus ekskursiyasi', ru: 'Участник экскурсии', en: 'Campus Tour Guide', desc: '3D Kampus Ekskursiyasini tomosha qiling' },
 { id: 'online', icon: '🌐', uz: 'Onlayn talaba', ru: 'Онлайн студент', en: 'Online Student', desc: 'Multiplayer xonasiga qo‘shiling' },
];

const achState = { unlocked: {}, floors: {} };
try {
 const saved = JSON.parse(localStorage.toshmi_ach || 'null');
 if (saved) Object.assign(achState, saved);
} catch {}

function unlockAch(id) {
 if (achState.unlocked[id]) return;
 achState.unlocked[id] = Date.now();
 try { localStorage.toshmi_ach = JSON.stringify(achState); } catch {}
 const def = ACH_LIST.find(a => a.id === id);
 if (def && typeof showToast === 'function') {
  const code = (typeof prefs !== 'undefined' && def[prefs.lang]) ? prefs.lang : 'uz';
  showToast(`🏆 ${def.icon} ${def[code]}`);
 }
 playLiftDing();
}

function trackAchievements() {
 if (typeof level === 'number' && level >= 0 && level <= 5) {
  achState.floors[level] = 1;
  if (Object.keys(achState.floors).length >= 6) unlockAch('floors6');
 }
 if (typeof pos !== 'undefined' && Math.hypot(pos.x - 61, pos.z + 625) < 40) unlockAch('ttj3');
}

// ============================================================================
// 3. REALISTIC AUDIO: FOOTSTEPS (MARBLE / ASPHALT / GRASS), LIFT DING, BELL, ENGINE
// ============================================================================
let lastStepPhase = 0, nextBellAt = 240;
let engOsc1 = null, engOsc2 = null, engFilter = null, engGain = null;

function masterVol() {
 return (typeof active !== 'undefined' && active && prefs.sound) ? (prefs.volume ?? 80) / 100 : 0;
}

function detectSurface() {
 if (pos.z < 0 && pos.z > -20 && Math.abs(pos.x) < 36) return 'marble';
 if (typeof cityState !== 'undefined' && cityState.interior) return 'marble';
 if (Math.abs(pos.x) < 40 && pos.z >= 0 && pos.z <= 66) {
  if (typeof onPath === 'function' && onPath(pos.x, pos.z, .2)) return 'asphalt';
  return 'grass';
 }
 return 'asphalt';
}

function playFootstep(surface) {
 const v = masterVol();
 if (!listener || !v) return;
 const ac = listener, now = ac.currentTime;
 if (surface === 'marble') {
  const osc = ac.createOscillator(), g = ac.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(520 + Math.random() * 140, now);
  osc.frequency.exponentialRampToValueAtTime(140, now + .045);
  g.gain.setValueAtTime(.055 * v, now);
  g.gain.exponentialRampToValueAtTime(.0001, now + .055);
  osc.connect(g).connect(ac.destination); osc.start(now); osc.stop(now + .06);
 } else if (surface === 'asphalt') {
  const osc = ac.createOscillator(), g = ac.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(145 + Math.random() * 35, now);
  osc.frequency.exponentialRampToValueAtTime(52, now + .06);
  g.gain.setValueAtTime(.075 * v, now);
  g.gain.exponentialRampToValueAtTime(.0001, now + .07);
  osc.connect(g).connect(ac.destination); osc.start(now); osc.stop(now + .075);
 } else {
  // Soft grass swish
  const len = Math.floor(ac.sampleRate * .07);
  const buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  src.buffer = buf; f.type = 'bandpass'; f.frequency.value = 1600; f.Q.value = .9;
  g.gain.setValueAtTime(.055 * v, now); g.gain.exponentialRampToValueAtTime(.0001, now + .07);
  src.connect(f).connect(g).connect(ac.destination); src.start(now);
 }
}

function playLiftDing() {
 const v = masterVol();
 if (!listener || !v) return;
 const ac = listener, now = ac.currentTime;
 for (const [freq, delay] of [[880, 0], [1318.5, .14]]) {
  const osc = ac.createOscillator(), g = ac.createGain();
  osc.type = 'sine'; osc.frequency.setValueAtTime(freq, now + delay);
  g.gain.setValueAtTime(.07 * v, now + delay);
  g.gain.exponentialRampToValueAtTime(.0001, now + delay + .55);
  osc.connect(g).connect(ac.destination);
  osc.start(now + delay); osc.stop(now + delay + .6);
 }
}

function playSchoolBell() {
 const v = masterVol();
 if (!listener || !v) return;
 const ac = listener, now = ac.currentTime;
 for (let i = 0; i < 6; i++) {
  const t0 = now + i * .16;
  const osc = ac.createOscillator(), g = ac.createGain();
  osc.type = 'triangle'; osc.frequency.setValueAtTime(i % 2 ? 1174 : 880, t0);
  g.gain.setValueAtTime(.045 * v, t0); g.gain.exponentialRampToValueAtTime(.0001, t0 + .15);
  osc.connect(g).connect(ac.destination); osc.start(t0); osc.stop(t0 + .16);
 }
}

function playCarLockSound(locked) {
 const v = masterVol();
 if (!listener || !v) return;
 const ac = listener, now = ac.currentTime;
 const beeps = locked ? [0, .14] : [0];
 for (const d of beeps) {
  const osc = ac.createOscillator(), g = ac.createGain();
  osc.type = 'square'; osc.frequency.setValueAtTime(locked ? 1950 : 1480, now + d);
  g.gain.setValueAtTime(.045 * v, now + d); g.gain.exponentialRampToValueAtTime(.0001, now + d + .08);
  osc.connect(g).connect(ac.destination); osc.start(now + d); osc.stop(now + d + .09);
 }
}

function updateEngineAudio(car, speed, handbrake) {
 const v = masterVol();
 if (!listener) return;
 if (!engGain) {
  const ac = listener;
  engOsc1 = ac.createOscillator(); engOsc2 = ac.createOscillator();
  engFilter = ac.createBiquadFilter(); engGain = ac.createGain();
  engOsc1.type = 'sawtooth'; engOsc2.type = 'triangle';
  engFilter.type = 'lowpass'; engFilter.frequency.value = 260; engGain.gain.value = 0;
  engOsc1.connect(engFilter); engOsc2.connect(engFilter); engFilter.connect(engGain).connect(ac.destination);
  engOsc1.start(); engOsc2.start();
 }
 if (!car || car.spec?.twoWheel || !v) {
  engGain.gain.setTargetAtTime(0, listener.currentTime, .08);
  return;
 }
 const spd = Math.abs(speed || 0);
 const prof = car.spec?.engine || 'sedan';
 const now = listener.currentTime;
 // Simulated 4-speed gear shift curve for realistic RPM rise & drop
 const gear = spd < 8 ? 1 : spd < 16 ? 2 : spd < 25 ? 3 : 4;
 const gearMin = [0, 0, 7, 15, 23][gear], gearMax = [0, 9, 17, 26, 40][gear];
 const rpm = Math.min(1, Math.max(0, (spd - gearMin) / Math.max(1, gearMax - gearMin)));
 if (prof === 'ev') {
  engOsc1.type = 'sine'; engOsc2.type = 'triangle';
  engOsc1.frequency.setTargetAtTime(160 + spd * 14, now, .05);
  engOsc2.frequency.setTargetAtTime(320 + spd * 28, now, .05);
  engFilter.frequency.setTargetAtTime(600 + spd * 30, now, .05);
  engGain.gain.setTargetAtTime((.012 + Math.min(.04, spd * .0018)) * v, now, .06);
 } else {
  const baseF = prof === 'v8' ? 42 : prof === 'sport' ? 68 : 54;
  const f1 = baseF + rpm * (prof === 'sport' ? 145 : 88) + spd * 1.1;
  engOsc1.type = 'sawtooth'; engOsc2.type = 'triangle';
  engOsc1.frequency.setTargetAtTime(f1, now, .04);
  engOsc2.frequency.setTargetAtTime(f1 * (prof === 'v8' ? 1.5 : 2.0), now, .04);
  engFilter.frequency.setTargetAtTime(190 + rpm * 650 + (handbrake && spd > 4 ? 900 : 0), now, .05);
  engGain.gain.setTargetAtTime((.025 + rpm * .045) * v, now, .05);
 }
}

// ============================================================================
// 4. AUTOMATIC 3D CAMPUS TOUR (ABITURIYENTLAR UCHUN)
// ============================================================================
const TOUR_STOPS = [
 { pos: [0, 5.2, 74], look: [0, 3.6, 56], level: 0, uz: ['Asosiy darvoza', 'Toshkent davlat tibbiyot universitetiga kirish darvozasi va Shifokorlar ko‘chasi.'], ru: ['Главные ворота', 'Центральный вход в Ташкентский государственный медицинский университет.'], en: ['Main Gate', 'Main entrance gate to Tashkent State Medical University on Shifokorlar Street.'] },
 { pos: [-7, 4.5, 42], look: [0, 2.2, 26], level: 0, uz: ['Xiyobon va Favvora', 'Ko‘kalamzor xiyobon, o‘rindiqlar va markaziy favvora — talabalarning sevimli dam olish maskani.'], ru: ['Аллея и Фонтан', 'Зелёная аллея со скамейками и центральным фонтаном — любимое место студентов.'], en: ['Alley & Fountain', 'Landscaped promenade, benches and central fountain — students’ favorite gathering spot.'] },
 { pos: [-14, 11, 24], look: [0, 10, 0], level: 0, uz: ['1-korpus bosh binosi', '6 qavatli zamonaviy o‘quv binosi, ochiq ichki hovli va universitet bayroqlari.'], ru: ['Главный 1-й корпус', '6-этажный учебный корпус с открытым внутренним двором и флагами университета.'], en: ['Academic Block 1', '6-story main academic building with open courtyard and university flags.'] },
 { pos: [0, 2.6, -3], look: [0, 1.8, -14], level: 0, uz: ['Foye va Qabulxona', '1-qavat foyesi, Qabulxona, jonli E’lonlar taxtasi va barcha 6 qavatga chiqadigan lift.'], ru: ['Фойе и Приёмная', 'Фойе 1-го этажа, приёмная, живая доска объявлений и лифт на все 6 этажей.'], en: ['Lobby & Reception', 'Ground floor lobby, Reception desk, live Notice Board and elevator to all 6 floors.'] },
 { pos: [11, 2.4, -7], look: [15, 1.8, -18], level: 0, uz: ['102 · Anatomiya kafedrasi', 'Tibbiyot talabalari uchun asosiy amaliy mashg‘ulotlar va anatomiya auditoriyasi.'], ru: ['102 · Кафедра анатомии', 'Аудитория практических занятий по анатомии для студентов-медиков.'], en: ['Room 102 · Anatomy', 'Core anatomy department lecture and practical study hall for medical students.'] },
 { pos: [-11, 5.8, -7], look: [-15, 5.2, -18], level: 1, uz: ['201 · Kutubxona (2-qavat)', 'Darsliklar, ilmiy adabiyotlar va tinch mutolaa zali.'], ru: ['201 · Библиотека (2 этаж)', 'Учебная литература, научные издания и тихий читальный зал.'], en: ['Room 201 · Library (2F)', 'Medical textbooks, journals and quiet reading hall.'] },
 { pos: [-11, 12.6, -7.5], look: [-15, 12.1, -19], level: 3, uz: ['401 · Ma’ruza zali (4-qavat)', 'Katta ma’ruza zali va barcha onlayn talabalar uchun jonli 3D doska.'], ru: ['401 · Лекционный зал (4 этаж)', 'Большой лекционный зал с живой 3D-доской для всех студентов онлайн.'], en: ['Room 401 · Lecture Hall (4F)', 'Main lecture auditorium featuring a live shared 3D blackboard.'] },
 { pos: [61, 6.5, -608], look: [61, 8.5, -636], level: 0, uz: ['3-sonli talabalar turar joyi', 'Universitet talabalari uchun 9 qavatli qulay yotoqxona (ichiga E bilan kirish mumkin).'], ru: ['Общежитие №3', '9-этажное студенческое общежитие (можно зайти внутрь клавишей E).'], en: ['Student Dormitory #3', '9-story student residence hall (enterable with the E key).'] },
 { pos: [-120, 14, 15], look: [-176, 1.5, 23], level: 0, uz: ['Shifokor stadioni', 'Yugurish yo‘lagi, tribunalar va kursdoshlar bilan jonli Multiplayer futbol maydoni!'], ru: ['Стадион «Шифокор»', 'Беговые дорожки, трибуны и поле для живого мультиплеер-футбола!'], en: ['Shifokor Stadium', 'Running track, grandstand, and live Multiplayer football pitch!'] },
];

const tourState = { active: false, idx: 0, timer: 0, paused: false, camPos: null, camLook: null };

function renderTourCard() {
 const card = document.getElementById('tourCard');
 if (!card) return;
 if (!tourState.active) { card.hidden = true; return; }
 const s = TOUR_STOPS[tourState.idx];
 const code = (typeof prefs !== 'undefined' && s[prefs.lang]) ? prefs.lang : 'uz';
 const [title, desc] = s[code];
 card.hidden = false;
 card.innerHTML = `<div class="tour-tag">3D EKSKURSIYA · ${tourState.idx + 1} / ${TOUR_STOPS.length}</div><h3>${title}</h3><p>${desc}</p><div class="tour-acts"><button id="tPrev" class="ghost">◀</button><button id="tNext">Keyingi ▶</button><button id="tPause" class="ghost">${tourState.paused ? '▶ Davom' : '⏸ Pauza'}</button><button id="tEnd" class="ghost">Tugatish · Esc</button></div>`;
 document.getElementById('tPrev').onclick = () => { tourState.idx = (tourState.idx - 1 + TOUR_STOPS.length) % TOUR_STOPS.length; tourState.timer = 0; renderTourCard(); };
 document.getElementById('tNext').onclick = () => { tourState.idx = (tourState.idx + 1) % TOUR_STOPS.length; tourState.timer = 0; renderTourCard(); };
 document.getElementById('tPause').onclick = () => { tourState.paused = !tourState.paused; renderTourCard(); };
 document.getElementById('tEnd').onclick = () => stopCampusTour();
}

function startCampusTour() {
 if (!campusRoot) return;
 if (!active && typeof start === 'function') start();
 if (document.pointerLockElement) document.exitPointerLock?.();
 tourState.active = true;
 tourState.idx = 0;
 tourState.timer = 0;
 tourState.paused = false;
 tourState.camPos = new T.Vector3(...TOUR_STOPS[0].pos);
 tourState.camLook = new T.Vector3(...TOUR_STOPS[0].look);
 // Compute exact world coords for Shifokor Stadium stop
 const [sx, sz] = fromCity(-130.5, -120);
 const [cx, cz] = fromCity(-95, -75);
 TOUR_STOPS[8].pos = [cx, 18, cz];
 TOUR_STOPS[8].look = [sx, 1.5, sz];
 unlockAch('tour');
 renderTourCard();
}

function stopCampusTour() {
 if (!tourState.active) return;
 tourState.active = false;
 renderTourCard();
 level = 0;
 pos.set(fx, 1.72, fz + 5.5);
 yaw = 0; pitch = .15;
}

function updateCampusTour(dt) {
 if (!tourState.active) return false;
 const s = TOUR_STOPS[tourState.idx];
 level = s.level;
 const targetPos = new T.Vector3(...s.pos);
 const targetLook = new T.Vector3(...s.look);
 const k = Math.min(1, dt * 2.4);
 tourState.camPos.lerp(targetPos, k);
 tourState.camLook.lerp(targetLook, k);
 cam.position.copy(tourState.camPos);
 cam.lookAt(tourState.camLook);
 if (!tourState.paused) {
  tourState.timer += dt;
  if (tourState.timer > 6.5) {
   tourState.timer = 0;
   tourState.idx++;
   if (tourState.idx >= TOUR_STOPS.length) { stopCampusTour(); showToast('3D Kampus Ekskursiyasi yakunlandi!'); return true; }
   renderTourCard();
  }
 }
 return true;
}

// ============================================================================
// 5. SHIFOKOR STADIUM MULTIPLAYER FOOTBALL (SHARED BALL + SCOREBOARD)
// ============================================================================
const football = {
 mesh: null, shadow: null, boardTex: null, boardCanvas: null,
 lx: 0, y: .25, lz: 0, vx: 0, vy: 0, vz: 0,
 scoreA: 0, scoreB: 0, kickCooldown: 0,
};

function pitchToWorld(lx, lz) {
 return fromCity(-130.5 + lx, -120 + lz);
}
function worldToPitch(wx, wz) {
 const [cx, cz] = toCity(wx, wz);
 return [cx + 130.5, cz + 120];
}

function initFootball() {
 if (football.mesh) return;
 // Classic pentagon soccer ball canvas texture
 const c = document.createElement('canvas'); c.width = 256; c.height = 128;
 const ctx = c.getContext('2d');
 ctx.fillStyle = '#f8fafc'; ctx.fillRect(0, 0, 256, 128);
 ctx.fillStyle = '#111827';
 for (let y = 16; y < 128; y += 36) for (let x = 16; x < 256; x += 42) {
  ctx.beginPath(); ctx.arc(x + (y % 72 ? 20 : 0), y, 10, 0, Math.PI * 2); ctx.fill();
 }
 const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace;
 football.mesh = new T.Mesh(new T.SphereGeometry(.26, 18, 14), new T.MeshStandardMaterial({ map: tex, roughness: .42 }));
 football.mesh.castShadow = true;
 scene.add(football.mesh);

 football.shadow = new T.Mesh(new T.CircleGeometry(.34, 14), new T.MeshBasicMaterial({ color: 0x0b1a0c, transparent: true, opacity: .35, depthWrite: false }));
 football.shadow.rotation.x = -Math.PI / 2;
 scene.add(football.shadow);

 // 3D Stadium Scoreboard above East sideline
 football.boardCanvas = document.createElement('canvas');
 football.boardCanvas.width = 512; football.boardCanvas.height = 192;
 football.boardTex = new T.CanvasTexture(football.boardCanvas);
 football.boardTex.colorSpace = T.SRGBColorSpace;
 const [bx, bz] = fromCity(-82, -120);
 const board = new T.Mesh(new T.PlaneGeometry(11, 4.1), new T.MeshBasicMaterial({ map: football.boardTex, side: T.DoubleSide }));
 board.position.set(bx, 6.2, bz);
 board.rotation.y = D.angle - Math.PI / 2;
 scene.add(board);
 redrawScoreboard();
}

function redrawScoreboard() {
 if (!football.boardCanvas || !football.boardTex) return;
 const c = football.boardCanvas.getContext('2d');
 c.fillStyle = '#091b2c'; c.fillRect(0, 0, 512, 192);
 c.strokeStyle = '#caff42'; c.lineWidth = 8; c.strokeRect(4, 4, 504, 184);
 c.fillStyle = '#caff42'; c.font = '800 22px Arial'; c.textAlign = 'center';
 c.fillText('SHIFOKOR STADIONI · TDTU FUTBOL', 256, 38);
 c.fillStyle = '#38bdf8'; c.font = '900 28px Arial'; c.fillText('KO‘K', 120, 92);
 c.fillStyle = '#f87171'; c.fillText('QIZIL', 392, 92);
 c.fillStyle = '#ffffff'; c.font = '900 68px Arial';
 c.fillText(`${football.scoreA}  :  ${football.scoreB}`, 256, 152);
 football.boardTex.needsUpdate = true;
}

function applyRemoteBall(fb) {
 if (!fb) return;
 football.lx = fb.x; football.y = fb.y; football.lz = fb.z;
 football.vx = fb.vx; football.vy = fb.vy; football.vz = fb.vz;
 if (fb.scoreA !== football.scoreA || fb.scoreB !== football.scoreB) {
  football.scoreA = fb.scoreA; football.scoreB = fb.scoreB;
  redrawScoreboard();
 }
}

function applyRemoteGoal(msg) {
 if (msg.football) applyRemoteBall(msg.football);
 redrawScoreboard();
 showToast(`${tStr('goalMsg')} ${msg.scorer || 'Talaba'} (${msg.team === 'A' ? 'Ko‘k' : 'Qizil'} jamoa) · ${football.scoreA}:${football.scoreB}`);
}

function updateFootball(dt) {
 if (!football.mesh) return;
 football.kickCooldown = Math.max(0, football.kickCooldown - dt);
 football.vy -= 18 * dt;
 football.lx += football.vx * dt;
 football.y += football.vy * dt;
 football.lz += football.vz * dt;
 if (football.y <= .26) {
  football.y = .26;
  if (Math.abs(football.vy) > 1.2) football.vy *= -.48; else football.vy = 0;
  const damp = Math.max(0, 1 - 1.85 * dt);
  football.vx *= damp; football.vz *= damp;
 }
 // Pitch bounds & Goal detection (-34..34 in X, -52..52 in Z)
 if (Math.abs(football.lx) > 34) { football.lx = Math.sign(football.lx) * 34; football.vx *= -.7; }
 if (Math.abs(football.lz) > 52) {
  if (Math.abs(football.lx) < 3.9 && football.y < 2.5) {
   const team = football.lz < 0 ? 'A' : 'B';
   if (typeof mpState !== 'undefined' && mpState.connected && mpState.ws?.readyState === 1) {
    mpState.ws.send(JSON.stringify({ type: 'ball_goal', team }));
   } else {
    if (team === 'A') football.scoreA++; else football.scoreB++;
    redrawScoreboard();
    showToast(`${tStr('goalMsg')} ${football.scoreA} : ${football.scoreB}`);
   }
   unlockAch('goal');
   football.lx = 0; football.y = .3; football.lz = 0; football.vx = football.vy = football.vz = 0;
  } else {
   football.lz = Math.sign(football.lz) * 52; football.vz *= -.7;
  }
 }

 const [wx, wz] = pitchToWorld(football.lx, football.lz);
 football.mesh.position.set(wx, football.y, wz);
 football.mesh.rotation.x += football.vz * dt * 2.8;
 football.mesh.rotation.z -= football.vx * dt * 2.8;
 football.shadow.position.set(wx, .035, wz);

 // Player dribble / kick interaction
 if (active && !level && !cityState.vehicle && !cityState.drone && football.kickCooldown <= 0) {
  const [px, pz] = worldToPitch(pos.x, pos.z);
  const dx = football.lx - px, dz = football.lz - pz, d = Math.hypot(dx, dz);
  if (d < 1.35) {
   const strong = !!(keys.Space || keys.KeyF);
   const pwr = strong ? 18 : (keys.ShiftLeft || keys.ShiftRight ? 11.5 : 7.5);
   const nx = d > .05 ? dx / d : Math.sin(yaw - D.angle);
   const nz = d > .05 ? dz / d : Math.cos(yaw - D.angle);
   football.vx = nx * pwr; football.vz = nz * pwr; football.vy = strong ? 5.8 : 1.6;
   football.kickCooldown = .18;
   playFootstep('asphalt');
   if (typeof mpState !== 'undefined' && mpState.connected && mpState.ws?.readyState === 1) {
    mpState.ws.send(JSON.stringify({ type: 'ball_kick', x: football.lx, y: football.y, z: football.lz, vx: football.vx, vy: football.vy, vz: football.vz }));
   }
  }
 }
}

// ============================================================================
// 6. 13 REAL .GLB CARS (car/), WHEEL SPIN/STEER RIG, LOCK (L), 4-SEAT MP
// ============================================================================
const GLB_CAR_CATALOG = {
 malibu:     { file: '2019_chevrolet_malibu_premier.glb', label: 'Chevrolet Malibu Premier', len: 4.92, maxSpeed: 31, engine: 'sedan', price: 20000, color: 0x1a1f28 },
 bmw_m8:     { file: '2020_bmw_m8.glb', label: 'BMW M8 Competition', len: 4.86, maxSpeed: 38, engine: 'v8', price: 35000, color: 0x1c2b44 },
 lc300:      { file: '2022_toyota_land_cruiser_300_vx.r.glb', label: 'Toyota Land Cruiser 300', len: 5.01, maxSpeed: 30, engine: 'v8', price: 32000, color: 0xf4f6f8 },
 byd_han:    { file: '2023_byd_han_dm-p.glb', label: 'BYD Han DM-p', len: 4.98, maxSpeed: 34, engine: 'ev', price: 24000, color: 0x2d4b66 },
 traverse:   { file: '2023_chevrolet_traverse_rs.glb', label: 'Chevrolet Traverse RS', len: 5.18, maxSpeed: 29, engine: 'sedan', price: 26000, color: 0x22272f },
 g63:        { file: '2025_mercedes-benz_g-class_amg_g_63.glb', label: 'Mercedes-AMG G 63', len: 4.87, maxSpeed: 33, engine: 'v8', price: 38000, color: 0x14171c },
 escalade:   { file: 'cadillac_escalade_premium.glb', label: 'Cadillac Escalade', len: 5.38, maxSpeed: 29, engine: 'v8', price: 36000, color: 0x161920 },
 spark:      { file: 'chevrolet_spark.glb', label: 'Chevrolet Spark', len: 3.74, maxSpeed: 24, engine: 'sedan', price: 10000, color: 0xe6edf2 },
 gentra:     { file: 'daewoo__gentra.glb', label: 'Daewoo Gentra', len: 4.52, maxSpeed: 26, engine: 'sedan', price: 13000, color: 0xf2f4f7 },
 k5:         { file: 'kia_optima_k5.glb', label: 'Kia K5 Optima', len: 4.90, maxSpeed: 31, engine: 'sedan', price: 22000, color: 0x3b4858 },
 e55:        { file: 'mersedes-benz_e55_w211.glb', label: 'Mercedes E55 AMG W211', len: 4.85, maxSpeed: 35, engine: 'v8', price: 28000, color: 0x252c35 },
 nexia2:     { file: 'nexia_2.glb', label: 'Chevrolet Nexia 2', len: 4.48, maxSpeed: 25, engine: 'sedan', price: 11000, color: 0xd9dde3 },
 porsche911: { file: 'porsche_911_gt3_rs.glb', label: 'Porsche 911 GT3 RS', len: 4.57, maxSpeed: 40, engine: 'sport', price: 45000, color: 0xd8322c },
};

const glbCarCache = new Map();
const glbCarLoading = new Set();

let carShadowTex = null;
function makeCarContactShadow(len = 4.9) {
 if (!carShadowTex) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 14, 64, 64, 62);
  g.addColorStop(0, 'rgba(8,12,18,0.62)');
  g.addColorStop(0.58, 'rgba(8,12,18,0.38)');
  g.addColorStop(0.85, 'rgba(8,12,18,0.10)');
  g.addColorStop(1, 'rgba(8,12,18,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  carShadowTex = new T.CanvasTexture(c);
 }
 const sh = new T.Mesh(
  new T.PlaneGeometry(2.35, len + 0.55),
  new T.MeshBasicMaterial({ map: carShadowTex, transparent: true, depthWrite: false, toneMapped: false })
 );
 sh.rotation.x = -Math.PI / 2;
 sh.position.y = 0.036;
 return sh;
}

const CURB_PARKING_SPOTS = [
 [14.34, 99.76, -1.328], [-1.19, 103.61, -1.328], [-16.72, 107.46, -1.328],
 [45.39, 92.05, -1.328], [-32.25, 111.32, -1.328], [27.76, 114.69, 1.817],
 [-3.27, 122.5, 1.817], [-18.79, 126.41, 1.817], [65.86, 87.17, -1.343],
 [65.27, 105.42, 1.825], [-61.78, 118.69, -1.322], [27.26, -635.7, -3.141],
 [27.25, -651.7, -3.141], [14.91, -619.67, -0.036], [27.23, -667.7, -3.141],
 [14.31, -598.48, -0.015], [14.29, -578.53, 0.019], [27.22, -683.7, -3.141],
 [28.44, -564.59, -3.12], [27.21, -699.7, -3.141],
];

let uzPlateTex = null;
function getUzPlateTexture() {
 if (uzPlateTex) return uzPlateTex;
 const c = document.createElement('canvas'); c.width = 256; c.height = 64;
 const g = c.getContext('2d');
 g.fillStyle = '#f8fafc'; g.fillRect(0, 0, 256, 64);
 g.strokeStyle = '#111827'; g.lineWidth = 4; g.strokeRect(2, 2, 252, 60);
 g.fillStyle = '#111827'; g.fillRect(54, 4, 3, 56);
 g.font = '900 34px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
 g.fillText('01', 28, 34);
 g.font = '900 32px Arial';
 g.fillText('T 777 DA', 140, 34);
 // UZ flag strip on right
 g.fillStyle = '#009abb'; g.fillRect(218, 8, 28, 12);
 g.fillStyle = '#ffffff'; g.fillRect(218, 20, 28, 12);
 g.fillStyle = '#1eb543'; g.fillRect(218, 32, 28, 12);
 g.fillStyle = '#009abb'; g.font = '900 13px Arial'; g.fillText('UZ', 232, 53);
 uzPlateTex = new T.CanvasTexture(c); uzPlateTex.colorSpace = T.SRGBColorSpace;
 return uzPlateTex;
}

function setupCarWheelRig(root, targetLen) {
 root.updateMatrixWorld(true);
 let box = new T.Box3().setFromObject(root);
 const size = new T.Vector3(); box.getSize(size);
 if (size.x > size.z * 1.05) {
  root.rotation.y = Math.PI / 2;
  root.updateMatrixWorld(true);
  box = new T.Box3().setFromObject(root);
  box.getSize(size);
 }
 const maxH = Math.max(size.x, size.z, .01);
 const scale = targetLen / maxH;
 root.scale.multiplyScalar(scale);
 root.updateMatrixWorld(true);
 box = new T.Box3().setFromObject(root);
 const center = new T.Vector3(); box.getCenter(center);
 root.position.x -= center.x;
 root.position.z -= center.z;
 root.position.y -= box.min.y;
 root.updateMatrixWorld(true);
 const finalBox = new T.Box3().setFromObject(root);
 const finalSize = new T.Vector3(); finalBox.getSize(finalSize);

 const wrapper = new T.Group();
 wrapper.add(root);

 // AAA Showroom Automotive Paint Calibration (smooth lacquered clearcoat + brushed alloy rims + dark glass + matte tires!)
 root.traverse(o => {
  if (!o.isMesh) return;
  o.castShadow = false;
  o.receiveShadow = true;
  if (o.geometry && !o.geometry.attributes.normal) o.geometry.computeVertexNormals();
  const mats = Array.isArray(o.material) ? o.material : [o.material];
  const upgraded = mats.map(m => {
   if (!m || !m.isMeshStandardMaterial) return m;
   const nm = (m.name || '').toLowerCase();
   const isWheelPart = /wheel_/i.test(o.parent?.name || '');
   if (/tire|tyre|rubber/.test(nm) && !/rim|disk|disc|brake|hub|caliper/.test(nm)) {
    m.metalness = 0.04; m.roughness = 0.88; m.envMapIntensity = 0.14;
    return m;
   }
   if (/glass|window|windscreen/.test(nm) && !/red|orange|tail|signal/.test(nm)) {
    m.metalness = 0.16; m.roughness = 0.10; m.envMapIntensity = 0.52;
    return m;
   }
   if (/chrome|rim|alloy|exhaust|mirror/.test(nm) || (isWheelPart && !/tire|tyre|rubber/.test(nm))) {
    // Crisp metallic brushed alloy rim (never chalky white plastic!)
    if (!m.map && m.color && m.color.r > 0.85 && m.color.g > 0.85 && m.color.b > 0.85) m.color.setHex(0xc6d0da);
    m.metalness = 0.72; m.roughness = 0.24; m.envMapIntensity = 0.55;
    return m;
   }
   if (/interior|leather|cuero|carpet|seat|plastic|grille|grid|base/.test(nm)) {
    m.metalness = Math.min(m.metalness ?? 0.12, 0.16);
    m.roughness = Math.max(m.roughness ?? 0.58, 0.52);
    m.envMapIntensity = 0.25;
    return m;
   }
   // True AAA lacquered automotive clearcoat paint!
   const phys = new T.MeshPhysicalMaterial({
    name: m.name,
    color: m.color ? m.color.clone() : new T.Color(0xffffff),
    map: m.map || null,
    normalMap: m.normalMap || null,
    roughnessMap: m.roughnessMap || null,
    metalness: Math.min(m.metalness ?? 0.28, 0.34),
    roughness: Math.max(m.roughness ?? 0.26, 0.22),
    clearcoat: 0.78,
    clearcoatRoughness: 0.14,
    envMapIntensity: 0.44,
    transparent: m.transparent,
    opacity: m.opacity,
   });
   return phys;
  });
  o.material = Array.isArray(o.material) ? upgraded : upgraded[0];
 });

 // Add real Uzbek License Plates (01 | T 777 DA) & crisp LED Headlight/Taillight glow bars!
 const halfL = finalSize.z / 2;
 const halfW = finalSize.x / 2;
 const plateMat = new T.MeshBasicMaterial({ map: getUzPlateTexture() });
 const plateF = new T.Mesh(new T.PlaneGeometry(.48, .12), plateMat);
 plateF.position.set(0, .44, halfL + .018); wrapper.add(plateF);
 const plateR = new T.Mesh(new T.PlaneGeometry(.48, .12), plateMat);
 plateR.position.set(0, .54, -halfL - .018); plateR.rotation.y = Math.PI; wrapper.add(plateR);

 const brakeMat = new T.MeshBasicMaterial({ color: 0xff2424, transparent: true, opacity: .88 });
 const headGlowMat = new T.MeshBasicMaterial({ color: 0xfff8dc, transparent: true, opacity: .9 });
 const brakeLights = [];
 const headLights = [];
 for (const sx of [-halfW * .66, halfW * .66]) {
  const hl = new T.Mesh(new T.SphereGeometry(.085, 8, 6), headGlowMat);
  hl.scale.set(1.6, .65, .4); hl.position.set(sx, .66, halfL - .06); hl.visible = false;
  wrapper.add(hl); headLights.push(hl);
  const bl = new T.Mesh(new T.SphereGeometry(.085, 8, 6), brakeMat);
  bl.scale.set(1.7, .65, .4); bl.position.set(sx, .74, -halfL + .06); bl.visible = false;
  wrapper.add(bl); brakeLights.push(bl);
 }

 // 1) Prefer pre-baked optimized Wheel_FL/FR/RL/RR nodes from optimize-cars.cjs
 const wheels = [];
 const namedGroups = { FL: null, FR: null, RL: null, RR: null };
 root.traverse(o => {
  const m = /^Wheel_(FL|FR|RL|RR)$/i.exec(o.name || '');
  if (m) namedGroups[m[1].toUpperCase()] = o;
 });
 const hasNamed = Object.values(namedGroups).some(Boolean);
 if (hasNamed) {
  for (const [q, node] of Object.entries(namedGroups)) {
   if (!node) continue;
   const wb = new T.Box3().setFromObject(node);
   if (wb.isEmpty()) continue;
   const wc = new T.Vector3(); wb.getCenter(wc);
   const steerGrp = new T.Group(); steerGrp.position.copy(wc);
   const spinGrp = new T.Group(); steerGrp.add(spinGrp);
   wrapper.add(steerGrp);
   wrapper.updateMatrixWorld(true);
   spinGrp.attach(node);
   wheels.push({ steerGrp, spinGrp, front: q.startsWith('F') });
  }
  return { wrapper, wheels, cabinHeight: finalBox.max.y, headLights, brakeLights };
 }

 // 2) Fallback quadrant detector for any ungrouped wheels
 const wheelMeshes = [];
 root.traverse(o => {
  if (!o.isMesh) return;
  const nm = (o.name || '') + ' ' + (o.parent?.name || '') + ' ' + (o.material?.name || '');
  if (/wheel|tire|tyre|rim|ballon|koles/i.test(nm) && !/steer|door|mirror|body/i.test(nm)) {
   const mb = new T.Box3().setFromObject(o);
   const mc = new T.Vector3(), ms = new T.Vector3();
   mb.getCenter(mc); mb.getSize(ms);
   if (mc.y < 1.05 && Math.abs(mc.x) > .35 && Math.abs(mc.z) > .55 && ms.y < 1.1) {
    wheelMeshes.push({ mesh: o, cx: mc.x, cy: mc.y, cz: mc.z });
   }
  }
 });
 const quadrants = { FL: [], FR: [], RL: [], RR: [] };
 for (const w of wheelMeshes) {
  const q = (w.cz >= 0 ? 'F' : 'R') + (w.cx >= 0 ? 'L' : 'R');
  quadrants[q].push(w);
 }
 for (const [q, items] of Object.entries(quadrants)) {
  if (!items.length) continue;
  let cx = 0, cy = 0, cz = 0;
  for (const it of items) { cx += it.cx; cy += it.cy; cz += it.cz; }
  cx /= items.length; cy /= items.length; cz /= items.length;
  const steerGrp = new T.Group(); steerGrp.position.set(cx, cy, cz);
  const spinGrp = new T.Group(); steerGrp.add(spinGrp);
  wrapper.add(steerGrp);
  wrapper.updateMatrixWorld(true);
  for (const it of items) spinGrp.attach(it.mesh);
  wheels.push({ steerGrp, spinGrp, front: q.startsWith('F') });
 }
 return { wrapper, wheels, cabinHeight: finalBox.max.y, headLights, brakeLights };
}

const glbLoader = typeof GLTFLoader !== 'undefined' ? new GLTFLoader() : null;
const glbLoadQueue = [];
let glbActiveLoads = 0;

function pumpGLBQueue() {
 while (glbActiveLoads < 2 && glbLoadQueue.length) {
  const { url, key } = glbLoadQueue.shift();
  if (glbCarCache.has(url)) continue;
  glbActiveLoads++;
  (glbLoader || new GLTFLoader()).loadAsync(url).then(gltf => {
   glbCarCache.set(url, gltf.scene);
   glbCarLoading.delete(url);
   glbActiveLoads--;
   for (const c of cityVehicles) if (c.glbKey === key && !c.glbLoaded) attachRealGLB(c, gltf.scene);
   pumpGLBQueue();
  }).catch(() => {
   glbCarLoading.delete(url);
   glbActiveLoads--;
   pumpGLBQueue();
  });
 }
}

function attachRealGLB(car, template) {
 if (!car || car.glbLoaded) return;
 const meta = GLB_CAR_CATALOG[car.glbKey] || GLB_CAR_CATALOG.malibu;
 car.glbLoaded = true;
 const cloned = template.clone(true);
 const { wrapper, wheels, cabinHeight, headLights, brakeLights } = setupCarWheelRig(cloned, meta.len);
 // Keep contact shadow child (index 0), replace any previous car model
 while (car.mesh.children.length > 1) car.mesh.remove(car.mesh.children[1]);
 car.mesh.add(wrapper);
 car.bodyRig = wrapper;
 car.wheels = wheels;
 car.cabinHeight = cabinHeight || 1.44;
 car.headLights = headLights || [];
 car.brakeLights = brakeLights || [];
}

function loadRealGLBForCar(car, priority = false) {
 if (!car || car.glbLoaded || location.protocol === 'file:') return;
 const meta = GLB_CAR_CATALOG[car.glbKey];
 if (!meta) return;
 const url = 'car/' + meta.file;
 if (glbCarCache.has(url)) { attachRealGLB(car, glbCarCache.get(url)); return; }
 if (glbCarLoading.has(url)) return;
 glbCarLoading.add(url);
 if (priority) glbLoadQueue.unshift({ url, key: car.glbKey });
 else glbLoadQueue.push({ url, key: car.glbKey });
 pumpGLBQueue();
}

function createGLBCarObject(item) {
 const meta = GLB_CAR_CATALOG[item.key] || GLB_CAR_CATALOG.malibu;
 // NO blocky 4-corner proxy! Clean container with soft ground contact shadow until GLB finishes streaming.
 const holder = new T.Group();
 holder.add(makeCarContactShadow(meta.len));
 holder.position.set(item.x, 0, item.z);
 holder.rotation.y = item.yaw;
 scene.add(holder);
 const car = {
  id: item.id,
  glbKey: item.key,
  kind: item.key,
  mesh: holder,
  spec: { label: meta.label, maxSpeed: meta.maxSpeed, engine: meta.engine, price: meta.price || 18000 },
  x: item.x, z: item.z, yaw: item.yaw,
  speed: item.speed || 0, steer: item.steer || 0,
  locked: !!item.locked, owner: item.owner || null,
  seats: Array.isArray(item.seats) ? item.seats.slice(0, 4) : [null, null, null, null],
  wheels: [], glbLoaded: false, isTaxi: !!item.isTaxi,
 };
 cityVehicles.push(car);
 return car;
}

function spawnRandomGLBCars(serverCars = null) {
 // Remove previous GLB cars if resyncing from server
 for (let i = cityVehicles.length - 1; i >= 0; i--) {
  if (cityVehicles[i].glbKey) { scene.remove(cityVehicles[i].mesh); cityVehicles.splice(i, 1); }
 }
 const keysList = Object.keys(GLB_CAR_CATALOG);
 let list = serverCars;
 if (!list) {
  const front = CURB_PARKING_SPOTS.slice(0, 11);
  const dorm = CURB_PARKING_SPOTS.slice(11);
  for (const arr of [front, dorm]) {
   for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
   }
  }
  const chosen = [...front.slice(0, 10), ...dorm.slice(0, 3)];
  list = keysList.map((key, i) => ({
   id: 'car_' + (i + 1), key, x: chosen[i][0], z: chosen[i][1], yaw: chosen[i][2],
   speed: 0, steer: 0, locked: false, owner: null, seats: [null, null, null, null],
  }));
 }
 const created = list.map(item => createGLBCarObject(item));
 // Immediately preload the 4 closest GLB cars near Main Gate / Shifokor Street so real 3D cars appear fast without main-thread stalls!
 created
  .slice()
  .sort((a, b) => Math.hypot(a.x, a.z - 80) - Math.hypot(b.x, b.z - 80))
  .slice(0, 4)
  .forEach(c => loadRealGLBForCar(c));
}

function getCarSeatOf(car, playerId) {
 return car?.seats ? car.seats.indexOf(playerId) : -1;
}
function getCarOccupiedCount(car) {
 return car?.seats ? car.seats.filter(Boolean).length : 0;
}

function toggleNearestCarLock() {
 const target = cityState.vehicle || cityVehicles.find(c => c.glbKey && Math.hypot(pos.x - c.x, pos.z - c.z) < 5.5);
 if (!target || !target.glbKey) return false;
 if (typeof mpState !== 'undefined' && mpState.connected && mpState.ws?.readyState === 1) {
  mpState.ws.send(JSON.stringify({ type: 'car_lock', carId: target.id }));
 } else {
  target.locked = !target.locked;
  showToast(target.locked ? `🔒 ${target.spec.label} qulflandi` : `🔓 ${target.spec.label} ochildi`);
 }
 playCarLockSound(!target.locked);
 return true;
}

function applyServerCarUpdate(carData) {
 const c = cityVehicles.find(v => v.id === carData.id);
 if (!c) return;
 c.x = carData.x; c.z = carData.z; c.yaw = carData.yaw;
 c.speed = carData.speed || 0; c.steer = carData.steer || 0;
 c.locked = !!carData.locked; c.owner = carData.owner;
 c.seats = carData.seats.slice(0, 4);
 const mySeat = getCarSeatOf(c, mpState.id);
 if (mySeat >= 0) {
  const freshEnter = cityState.vehicle !== c;
  cityState.vehicle = c;
  cityState.seatIndex = mySeat;
  if (freshEnter) { cityState.carCamYaw = 0; cityState.carCamPitch = .22; cityState.carCamIdle = 0; cityState.carCockpit = false; }
  loadRealGLBForCar(c, true);
  if (mySeat === 0) unlockAch('driver');
 } else if (cityState.vehicle === c) {
  cityState.vehicle = null;
  cityState.seatIndex = -1;
  cityState.speed = 0;
 }
}

function applyServerCarState(msg) {
 const c = cityVehicles.find(v => v.id === msg.id);
 if (!c || (cityState.vehicle === c && cityState.seatIndex === 0)) return;
 c.targetX = msg.x; c.targetZ = msg.z; c.targetYaw = msg.yaw;
 c.speed = msg.speed || 0; c.steer = msg.steer || 0;
}

function updateGLBCarsAndAudio(t, dt) {
 // Stream real GLB cars within 95m + animate real 3D wheels & remote cars at 60 FPS!
 const cx = cam.position.x, cz = cam.position.z;
 for (const c of cityVehicles) {
  if (!c.glbKey) continue;
  const dist2 = (c.x - cx) ** 2 + (c.z - cz) ** 2;
  const lodRange=quality.value==='1.5'?76:quality.value==='1'?51:36
  if (!c.glbLoaded && dist2 < (lodRange+10)**2) loadRealGLBForCar(c, dist2 < 28 * 28);
  if(c.bodyRig)c.bodyRig.visible=c===cityState.vehicle||dist2<lodRange**2
  cityPlus.vehicleLOD(c,dist2)

  // Smooth remote interpolation when driven by another student
  if (c.targetX != null && !(cityState.vehicle === c && cityState.seatIndex === 0)) {
   const k = Math.min(1, dt * 10);
   c.x += (c.targetX - c.x) * k;
   c.z += (c.targetZ - c.z) * k;
   let dy = c.targetYaw - c.yaw;
   while (dy > Math.PI) dy -= Math.PI * 2;
   while (dy < -Math.PI) dy += Math.PI * 2;
   c.yaw += dy * k;
   c.mesh.position.set(c.x, 0, c.z);
   c.mesh.rotation.y = c.yaw;
  }

  // Spin & steer real 3D wheels + dynamic suspension pitch/roll & LED brake/headlights!
  const isMyCar = cityState.vehicle === c && cityState.seatIndex === 0;
  const spd = isMyCar ? cityState.speed : (c.speed || 0);
  const st = isMyCar ? (cityState.steer || 0) : (c.steer || 0);
  if (c.wheels && c.wheels.length) {
   const spinDelta = (spd * dt) / .34;
   for (const w of c.wheels) {
    w.spinGrp.rotation.x += spinDelta;
    if (w.front) w.steerGrp.rotation.y = st * .45;
   }
  }
  if (c.bodyRig) {
   const braking = isMyCar && (keys.Space || (keys.KeyS && spd > 1));
   const accel = isMyCar && keys.KeyW ? 1 : (braking ? -1.4 : 0);
   const targetPitch = -accel * 0.022;
   const targetRoll = -st * Math.min(1, Math.abs(spd) / 16) * 0.045;
   c.bodyRig.rotation.x += (targetPitch - c.bodyRig.rotation.x) * Math.min(1, dt * 8);
   c.bodyRig.rotation.z += (targetRoll - c.bodyRig.rotation.z) * Math.min(1, dt * 8);
   if (c.brakeLights) for (const bl of c.brakeLights) bl.visible = braking;
   if (c.headLights) for (const hl of c.headLights) hl.visible = (typeof sun !== 'undefined' && sun.intensity < 1.35) || isMyCar;
  }
 }

 // Engine audio
 updateEngineAudio(cityState.vehicle, cityState.vehicle ? (cityState.seatIndex === 0 ? cityState.speed : cityState.vehicle.speed) : 0, !!keys.Space);

 // Footstep audio synced to walkBob
 if (typeof walkBob !== 'undefined' && active && !jump && !seated && !cityState.vehicle && !cityState.drone && !tourState.active) {
  if (walkBob > 0 && Math.floor(walkBob / Math.PI) !== lastStepPhase) {
   lastStepPhase = Math.floor(walkBob / Math.PI);
   playFootstep(detectSurface());
  }
 }

 // Periodic university class bell
 if (active && t > nextBellAt) {
  nextBellAt = t + 300;
  playSchoolBell();
  showToast('🔔 TDTU dars qo‘ng‘irog‘i chalindi!');
 }

 trackAchievements();
}

function initFeatures() {
 initFootball();
 const tourBtn = document.getElementById('tourBtn');
 if (tourBtn) tourBtn.onclick = () => startCampusTour();
 const langSel = document.getElementById('lang');
 if (langSel) langSel.value = prefs.lang || 'uz';
 applyLanguage();
}
