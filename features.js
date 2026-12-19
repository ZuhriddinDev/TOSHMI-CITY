// TOSHMI CITY — 13 Real GLB Cars (4-Seat + Lock + Wheels + Engine Audio),
// Shifokor Stadium Multiplayer Football, 3-Lang i18n, Footsteps & Achievements

// ============================================================================
// 1. 3-LANGUAGE i18n (O'ZBEK / РУССКИЙ / ENGLISH)
// ============================================================================
const I18N = {
 uz: {
  brandSub: 'TDTU · TALABALAR KAMPUSI',
  start: 'Yakka o‘yin', resume: 'Davom etish', multiplayer: 'Multiplayer',
  settings: 'Sozlamalar', controls: 'Boshqaruv',
  controlsSub: 'TOSHMI CITY o‘yinidagi barcha boshqaruv tugmalari va imkoniyatlar',
  close: 'Yopish', langLabel: 'Til / Язык / Language', qualityLabel: 'Grafika sifati',
  onlineSuffix: 'talaba onlayn', onlineShort: 'onlayn',
  help: 'WASD · Yurish　 E · Foydalanish / Mashina　 K · Qulflash　 P · Telefon　 T · Chat　 G · Emotsiya　 N · Ovoz　 Tab · Talabalar　 M · Xarita　 F7 · Dron',
  achTitle: 'Yutuqlar', goalMsg: '⚽ GOOL!',
 },
 ru: {
  brandSub: 'ТГМУ · СТУДЕНЧЕСКИЙ КАМПУС',
  start: 'Одиночная игра', resume: 'Продолжить', multiplayer: 'Мультиплеер',
  settings: 'Настройки', controls: 'Управление',
  controlsSub: 'Все клавиши управления и возможности игры TOSHMI CITY',
  close: 'Закрыть', langLabel: 'Язык / Til / Language', qualityLabel: 'Качество графики',
  onlineSuffix: 'студентов онлайн', onlineShort: 'онлайн',
  help: 'WASD · Ходьба　 E · Взаимодействие / Авто　 K · Замок　 P · Телефон　 T · Чат　 G · Эмоции　 N · Голос　 Tab · Студенты　 M · Карта　 F7 · Дрон',
  achTitle: 'Достижения', goalMsg: '⚽ ГООЛ!',
 },
 en: {
  brandSub: 'TSMU · STUDENT CAMPUS',
  start: 'Single player', resume: 'Resume', multiplayer: 'Multiplayer',
  settings: 'Settings', controls: 'Controls',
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
 { id: 'floors8', icon: '🏢', uz: '8-qavat tadqiqotchisi', ru: 'Исследователь 8 этажей', en: '8-Floor Explorer', desc: '1-korpusning barcha 8 qavatiga chiqing' },
 { id: 'dronePhoto', icon: '🚁', uz: 'Dron fotografi', ru: 'Дрон-фотограф', en: 'Drone Photographer', desc: 'F7 Dron kamerasida suratga oling' },
 { id: 'ttj3', icon: '🏠', uz: '3-sonli TTJ mehmoni', ru: 'Гость общежития №3', en: 'Dorm #3 Visitor', desc: '3-sonli talabalar turar joyiga boring' },
 { id: 'goal', icon: '⚽', uz: 'Stadion goleadori', ru: 'Бомбардир стадиона', en: 'Stadium Scorer', desc: 'Shifokor stadionida gol uring' },
 { id: 'driver', icon: '🚗', uz: 'Haydovchi talaba', ru: 'Студент-водитель', en: 'Campus Driver', desc: '3D avtomobilni haydab ko‘ring' },
 { id: 'board401', icon: '📝', uz: '401-doska muallifi', ru: 'Автор доски 401', en: 'Room 401 Author', desc: '401-xona jonli doskasiga yozing' },
 { id: 'online', icon: '🌐', uz: 'Onlayn talaba', ru: 'Онлайн студент', en: 'Online Student', desc: 'Multiplayer xonasiga qo‘shiling' },
 { id: 'quizChamp', icon: '🧠', uz: 'Zakovat chempioni', ru: 'Чемпион Заковат', en: 'Quiz Champion', desc: '401-zalda TDTU Zakovat viktorinasida g‘olib bo‘ling' },
 { id: 'anatomyPro', icon: '🫀', uz: 'Anatomiya bilimdoni', ru: 'Знаток анатомии', en: 'Anatomy Pro', desc: '102-xonada 3D Anatomiya amaliy testini topshiring' },
];

const achState = { unlocked: {}, floors: {} };
try {
 const saved = JSON.parse(gameStore.toshmi_ach || 'null');
 if (saved) Object.assign(achState, saved);
} catch {}

function unlockAch(id) {
 if (achState.unlocked[id]) return;
 achState.unlocked[id] = Date.now();
 try { gameStore.toshmi_ach = JSON.stringify(achState); } catch {}
 const def = ACH_LIST.find(a => a.id === id);
 if (def && typeof showToast === 'function') {
  const code = (typeof prefs !== 'undefined' && def[prefs.lang]) ? prefs.lang : 'uz';
  showToast(`🏆 ${def.icon} ${def[code]}`);
 }
 playLiftDing();
}

function trackAchievements() {
 if (typeof level === 'number' && level >= 0 && level <= 7) {
  achState.floors[level] = 1;
  if (Object.keys(achState.floors).length >= 8) unlockAch('floors8');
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
  osc.connect(g).connect(cinema.output(ac)); osc.start(now); osc.stop(now + .06);
 } else if (surface === 'asphalt') {
  const osc = ac.createOscillator(), g = ac.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(145 + Math.random() * 35, now);
  osc.frequency.exponentialRampToValueAtTime(52, now + .06);
  g.gain.setValueAtTime(.075 * v, now);
  g.gain.exponentialRampToValueAtTime(.0001, now + .07);
  osc.connect(g).connect(cinema.output(ac)); osc.start(now); osc.stop(now + .075);
 } else {
  // Soft grass swish
  const len = Math.floor(ac.sampleRate * .07);
  const buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  src.buffer = buf; f.type = 'bandpass'; f.frequency.value = 1600; f.Q.value = .9;
  g.gain.setValueAtTime(.055 * v, now); g.gain.exponentialRampToValueAtTime(.0001, now + .07);
  src.connect(f).connect(g).connect(cinema.output(ac)); src.start(now);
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
  osc.connect(g).connect(cinema.output(ac));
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
  osc.connect(g).connect(cinema.output(ac)); osc.start(t0); osc.stop(t0 + .16);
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
  osc.connect(g).connect(cinema.output(ac)); osc.start(now + d); osc.stop(now + d + .09);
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
  engOsc1.connect(engFilter); engOsc2.connect(engFilter); engFilter.connect(engGain).connect(cinema.output(ac));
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
 queueMicrotask(()=>student.goal(msg))
 if (msg.football) applyRemoteBall(msg.football);
 if(msg.football?.kicker===mpState.id)unlockAch('goal')
 redrawScoreboard();
 showToast(`${tStr('goalMsg')} ${msg.scorer || 'Talaba'} (${msg.team === 'A' ? 'Ko‘k' : 'Qizil'} jamoa) · ${football.scoreA}:${football.scoreB}`);
}

function updateFootball(dt) {
 if (!football.mesh) return;
 football.kickCooldown = Math.max(0, football.kickCooldown - dt);
 const online=typeof mpState!=='undefined'&&mpState.connected
 if(!online){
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
   {
    if (team === 'A') football.scoreA++; else football.scoreB++;
    redrawScoreboard();
    showToast(`${tStr('goalMsg')} ${football.scoreA} : ${football.scoreB}`);
   }
   cinema.bookmark();unlockAch('goal');
   football.lx = 0; football.y = .3; football.lz = 0; football.vx = football.vy = football.vz = 0;
  } else {
   football.lz = Math.sign(football.lz) * 52; football.vz *= -.7;
  }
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
  const match=student.state,team=match.team&&Object.values(match.team).find(ids=>ids.includes(mpState.id))
  const keeper=team?.[0]===mpState.id&&Math.abs(pz)>43&&Math.abs(px)<8
  if(online&&match.until>match.time&&!team)return
  if (d < (keeper?2.3:1.35) && football.y<2.2) {
   const strong = !!(keys.Space || keys.KeyF);
   const pwr = strong ? 18 : (keys.ShiftLeft || keys.ShiftRight ? 11.5 : 7.5);
   const nx = d > .05 ? dx / d : Math.sin(yaw - D.angle);
   const nz = d > .05 ? dz / d : Math.cos(yaw - D.angle);
   football.vx = nx * pwr; football.vz = nz * pwr; football.vy = strong ? 5.8 : 1.6;
   if(keys.KeyQ&&team){
    const options=team.map(id=>mpState.players.get(id)?.state).filter(Boolean).map(s=>worldToPitch(s.x,s.z)).sort((a,b)=>Math.hypot(a[0]-px,a[1]-pz)-Math.hypot(b[0]-px,b[1]-pz))
    if(options.length){
     const [tx,tz]=options[0],vx=tx-football.lx,vz=tz-football.lz,len=Math.hypot(vx,vz)||1
     const k=Math.min(17,Math.max(5,len*1.3))/len
     football.vx=vx*k;football.vz=vz*k;football.vy=2.1
    }
   }else if(keys.KeyE){
    football.vx=-nz*4;football.vz=nx*4;football.vy=.6
   }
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
 g.fillText('A 777 AA', 140, 34);
 // UZ flag strip on right
 g.fillStyle = '#009abb'; g.fillRect(218, 8, 28, 12);
 g.fillStyle = '#ffffff'; g.fillRect(218, 20, 28, 12);
 g.fillStyle = '#1eb543'; g.fillRect(218, 32, 28, 12);
 g.fillStyle = '#009abb'; g.font = '900 13px Arial'; g.fillText('UZ', 232, 53);
 uzPlateTex = new T.CanvasTexture(c); uzPlateTex.colorSpace = T.SRGBColorSpace;
 return uzPlateTex;
}

const glbCarCache = new Map();
const glbCarPromises = new Map();
const glbLoadQueue = [];
let glbQueueBusy = false;

function fixOutwardCarShell(mesh, rootInv) {
 const src = mesh.geometry;
 if (!src || !src.attributes.position) return;
 const posAttr = src.attributes.position;
 const uvAttr = src.attributes.uv;
 const nVerts = posAttr.count;
 const posArr = new Float32Array(nVerts * 3);
 const matToRoot = new T.Matrix4().multiplyMatrices(rootInv, mesh.matrixWorld);
 const invToMesh = matToRoot.clone().invert();
 const vA = new T.Vector3(), vB = new T.Vector3(), vC = new T.Vector3();
 const e1 = new T.Vector3(), e2 = new T.Vector3(), fn = new T.Vector3(), mid = new T.Vector3();

 for (let i = 0; i < nVerts; i++) {
  posArr[i * 3] = posAttr.getX(i);
  posArr[i * 3 + 1] = posAttr.getY(i);
  posArr[i * 3 + 2] = posAttr.getZ(i);
 }
 let idxArr;
 if (src.index) {
  idxArr = new Uint32Array(src.index.count);
  for (let i = 0; i < src.index.count; i++) idxArr[i] = src.index.getX(i);
 } else {
  idxArr = new Uint32Array(nVerts);
  for (let i = 0; i < nVerts; i++) idxArr[i] = i;
 }
 const det = matToRoot.determinant();
 for (let t = 0; t + 2 < idxArr.length; t += 3) {
  const ia = idxArr[t], ib = idxArr[t + 1], ic = idxArr[t + 2];
  vA.set(posArr[ia * 3], posArr[ia * 3 + 1], posArr[ia * 3 + 2]).applyMatrix4(matToRoot);
  vB.set(posArr[ib * 3], posArr[ib * 3 + 1], posArr[ib * 3 + 2]).applyMatrix4(matToRoot);
  vC.set(posArr[ic * 3], posArr[ic * 3 + 1], posArr[ic * 3 + 2]).applyMatrix4(matToRoot);
  e1.subVectors(vB, vA);
  e2.subVectors(vC, vA);
  fn.crossVectors(e1, e2);
  mid.copy(vA).add(vB).add(vC).multiplyScalar(1 / 3);
  const spineZ = Math.max(-1.55, Math.min(1.55, mid.z));
  const outX = mid.x, outY = mid.y - 0.62, outZ = mid.z - spineZ;
  if (fn.x * outX + fn.y * outY + fn.z * outZ < 0) {
   idxArr[t + 1] = ic;
   idxArr[t + 2] = ib;
  }
 }
 if (det < 0) {
  for (let t = 0; t + 2 < idxArr.length; t += 3) {
   const tmp = idxArr[t + 1]; idxArr[t + 1] = idxArr[t + 2]; idxArr[t + 2] = tmp;
  }
 }
 const geo = new T.BufferGeometry();
 geo.setAttribute('position', new T.BufferAttribute(posArr, 3));
 if (uvAttr) {
  const uvArr = new Float32Array(nVerts * 2);
  for (let i = 0; i < nVerts; i++) { uvArr[i * 2] = uvAttr.getX(i); uvArr[i * 2 + 1] = uvAttr.getY(i); }
  geo.setAttribute('uv', new T.BufferAttribute(uvArr, 2));
 }
 geo.setIndex(new T.BufferAttribute(idxArr, 1));
 geo.computeVertexNormals();
 mesh.geometry = geo;
}

function splitMergedWheelMeshes(bodyGroup, rootInv) {
 const candidates = [];
 bodyGroup.updateMatrixWorld(true);
 const box = new T.Box3();
 bodyGroup.traverse(o => {
  if (!o.isMesh || !o.geometry?.attributes?.position) return;
  const matName = Array.isArray(o.material) ? o.material.map(m => m?.name || '').join(' ') : (o.material?.name || '');
  box.setFromObject(o);
  if (box.isEmpty()) return;
  const spanX = box.max.x - box.min.x;
  const spanZ = box.max.z - box.min.z;
  const isWheelBounds = box.min.y < 0.20 && box.max.y < 0.74 && spanZ > 2.0 && spanX > 1.25;
  const isWheelMat = /tire|tyre|wheel|brakedisk|^disk$|_430|_402/i.test(matName) && box.max.y < 0.85 && spanZ > 1.8;
  if (isWheelBounds || isWheelMat) candidates.push(o);
 });
 if (!candidates.length) return null;

 const quads = { FL: [], FR: [], RL: [], RR: [] };
 const matToRoot = new T.Matrix4(), normMat = new T.Matrix3();
 const v = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
 const n = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
 const uv = [new T.Vector2(), new T.Vector2(), new T.Vector2()];

 for (const mesh of candidates) {
  const geo = mesh.geometry;
  const posA = geo.attributes.position, normA = geo.attributes.normal, uvA = geo.attributes.uv;
  const idx = geo.index;
  const triCount = idx ? Math.floor(idx.count / 3) : Math.floor(posA.count / 3);
  matToRoot.multiplyMatrices(rootInv, mesh.matrixWorld);
  normMat.getNormalMatrix(matToRoot);

  const buckets = {
   FL: { p: [], n: [], u: [] },
   FR: { p: [], n: [], u: [] },
   RL: { p: [], n: [], u: [] },
   RR: { p: [], n: [], u: [] },
  };
  for (let t = 0; t < triCount; t++) {
   const i0 = idx ? idx.getX(t * 3) : t * 3;
   const i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
   const i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
   const ids = [i0, i1, i2];
   for (let k = 0; k < 3; k++) {
    v[k].set(posA.getX(ids[k]), posA.getY(ids[k]), posA.getZ(ids[k])).applyMatrix4(matToRoot);
    if (normA) n[k].set(normA.getX(ids[k]), normA.getY(ids[k]), normA.getZ(ids[k])).applyMatrix3(normMat).normalize();
    if (uvA) uv[k].set(uvA.getX(ids[k]), uvA.getY(ids[k]));
   }
   const mx = (v[0].x + v[1].x + v[2].x) / 3;
   const mz = (v[0].z + v[1].z + v[2].z) / 3;
   const q = (mz >= 0 ? 'F' : 'R') + (mx >= 0 ? 'L' : 'R');
   const b = buckets[q];
   for (let k = 0; k < 3; k++) {
    b.p.push(v[k].x, v[k].y, v[k].z);
    if (normA) b.n.push(n[k].x, n[k].y, n[k].z);
    if (uvA) b.u.push(uv[k].x, uv[k].y);
   }
  }
  for (const q of ['FL', 'FR', 'RL', 'RR']) {
   const b = buckets[q];
   if (!b.p.length) continue;
   const sg = new T.BufferGeometry();
   sg.setAttribute('position', new T.Float32BufferAttribute(b.p, 3));
   if (b.n.length) sg.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3));
   else sg.computeVertexNormals();
   if (b.u.length) sg.setAttribute('uv', new T.Float32BufferAttribute(b.u, 2));
   const sm = new T.Mesh(sg, mesh.material);
   sm.receiveShadow = true;
   quads[q].push(sm);
  }
  if (mesh.parent) mesh.parent.remove(mesh);
 }
 return quads;
}

function prepareGLBCarTemplate(rawScene, meta, key) {
 const root = rawScene;
 root.updateMatrixWorld(true);

 // 1) Remove stray floating outlier meshes (e.g., kia_optima_k5 stray interior part at X=-2.18)
 const stray = [];
 const tmpBox = new T.Box3(), tmpSz = new T.Vector3(), tmpCt = new T.Vector3();
 root.traverse(o => {
  if (!o.isMesh) return;
  tmpBox.setFromObject(o);
  if (tmpBox.isEmpty()) return;
  tmpBox.getSize(tmpSz); tmpBox.getCenter(tmpCt);
  if (key === 'k5' && tmpCt.x < -1.0 && tmpSz.x < 0.7 && tmpSz.z < 0.7) stray.push(o);
 });
 for (const o of stray) if (o.parent) o.parent.remove(o);

 // 2) Normalize orientation, length, centering & ground contact
 root.updateMatrixWorld(true);
 let box = new T.Box3().setFromObject(root);
 const size = new T.Vector3(); box.getSize(size);
 if (size.x > size.z * 1.08) {
  root.rotation.y = Math.PI / 2;
  root.updateMatrixWorld(true);
  box = new T.Box3().setFromObject(root);
  box.getSize(size);
 }
 const maxLen = Math.max(size.z, 0.01);
 const scale = meta.len / maxLen;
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
 const rootInv = root.matrixWorld.clone().invert();

 // 3) Clean AAA showroom PBR calibration + fix inverted outer shell normals on Escalade & BYD Han
 const toHide = [];
 root.traverse(o => {
  if (!o.isMesh) return;
  o.castShadow = false;
  o.receiveShadow = true;
  const mats = Array.isArray(o.material) ? o.material : [o.material];
  const primaryName = (mats[0]?.name || '').toLowerCase();

  // Fix Escalade z-fighting duplicate clear-plastic shell & inverted outer paint normals
  if (key === 'escalade' && primaryName === 'eplastic_clear_004') {
   toHide.push(o);
   return;
  }
  if ((key === 'escalade' && primaryName === 'epaint_body_swb1') || (key === 'byd_han' && primaryName === 'byd_carp')) {
   fixOutwardCarShell(o, rootInv);
  } else if (o.geometry && !o.geometry.attributes.normal) {
   o.geometry.computeVertexNormals();
  }

  const fixedMats = mats.map(m => {
   if (!m || !m.isMeshStandardMaterial) return m;
   const nm = (m.name || '').toLowerCase();
   const isWheelPart = /wheel_/i.test(o.parent?.name || '');

   if (/tire|tyre|rubber/.test(nm) && !/rim|disk|disc|brake|hub|caliper/.test(nm)) {
    m.metalness = 0.04;
    m.roughness = 0.88;
    m.envMapIntensity = 0.14;
    return m;
   }
   if (/glass|window|windscreen/.test(nm) && !/red|orange|amber|tail|signal/.test(nm)) {
    m.metalness = 0.14;
    m.roughness = 0.10;
    m.envMapIntensity = 0.58;
    if (m.transmission > 0) m.transmission = 0;
    m.transparent = true; m.depthWrite = false; m.opacity = Math.min(.23, m.opacity);
    return m;
   }
   if (/chrome|rim|alloy|exhaust|mirror|aluminium/.test(nm) || (isWheelPart && !/tire|tyre|rubber/.test(nm))) {
    if (!m.map && m.color && m.color.r > 0.88 && m.color.g > 0.88 && m.color.b > 0.88) m.color.setHex(0xc8d2dc);
    m.metalness = Math.min(Math.max(m.metalness ?? 0.55, 0.45), 0.72);
    m.roughness = Math.max(m.roughness ?? 0.24, 0.22);
    m.envMapIntensity = 0.52;
    return m;
   }
   if (/interior|leather|cuero|carpet|seat|plastic|grille|grid|base|chassis|engine|tablero|black_gll/.test(nm)) {
    m.metalness = Math.min(m.metalness ?? 0.12, 0.16);
    m.roughness = Math.max(m.roughness ?? 0.55, 0.50);
    m.envMapIntensity = 0.22;
    return m;
   }
   if(/paint|body|carp|exterior|karos|lacquer/i.test(nm))m.userData.carPaint=true
   // Smooth glossy showroom automotive clearcoat paint
   if (m.transmission > 0) m.transmission = 0;
   m.metalness = Math.min(m.metalness ?? 0.26, 0.34);
   m.roughness = Math.max(m.roughness ?? 0.24, 0.20);
   m.envMapIntensity = 0.44;
   if (m.isMeshPhysicalMaterial) {
    m.clearcoat = Math.min(m.clearcoat || 0.72, 0.82);
    m.clearcoatRoughness = Math.max(m.clearcoatRoughness || 0.14, 0.12);
   }
   if ((key === 'escalade' && nm === 'epaint_body_swb1') || (key === 'byd_han' && nm === 'byd_carp')) {
    m.side = T.FrontSide;
   }
   return m;
  });
  o.material = Array.isArray(o.material) ? fixedMats : fixedMats[0];
 });
 for (const o of toHide) if (o.parent) o.parent.remove(o);

 // 4) Build wrapper with wrapper.children[0] = bodyGroup, wrapper.children[1..4] = wheel steer pivots
 const wrapper = new T.Group();
 const bodyGroup = new T.Group();
 bodyGroup.name = 'CarBodyGroup';
 bodyGroup.add(root);
 wrapper.add(bodyGroup);
 wrapper.updateMatrixWorld(true);

 // Extract named Wheel_FL/FR/RL/RR nodes OR split merged 4-wheel meshes (BYD Han, Gentra, K5)
 const namedGroups = { FL: null, FR: null, RL: null, RR: null };
 root.traverse(o => {
  const m = /^Wheel_(FL|FR|RL|RR)$/i.exec(o.name || '');
  if (m) namedGroups[m[1].toUpperCase()] = o;
 });
 const hasNamed = Object.values(namedGroups).some(Boolean);
 const wb = new T.Box3(), wc = new T.Vector3();

 if (hasNamed) {
  for (const q of ['FL', 'FR', 'RL', 'RR']) {
   const node = namedGroups[q];
   if (!node) continue;
   wb.setFromObject(node);
   if (wb.isEmpty()) continue;
   wb.getCenter(wc);
   const radius = Math.max(0.24, (wb.max.y - wb.min.y) * 0.5);
   const steerGrp = new T.Group();
   steerGrp.position.copy(wc);
   steerGrp.userData = { isWheelPivot: true, front: q.startsWith('F'), radius };
   const spinGrp = new T.Group();
   steerGrp.add(spinGrp);
   wrapper.add(steerGrp);
   wrapper.updateMatrixWorld(true);
   spinGrp.attach(node);
  }
 } else {
  const quads = splitMergedWheelMeshes(bodyGroup, new T.Matrix4().copy(wrapper.matrixWorld).invert());
  if (quads) {
   for (const q of ['FL', 'FR', 'RL', 'RR']) {
    const meshes = quads[q];
    if (!meshes || !meshes.length) continue;
    const holder = new T.Group();
    for (const sm of meshes) holder.add(sm);
    wb.setFromObject(holder);
    if (wb.isEmpty()) continue;
    wb.getCenter(wc);
    const radius = Math.max(0.24, (wb.max.y - wb.min.y) * 0.5);
    holder.position.set(-wc.x, -wc.y, -wc.z);
    const steerGrp = new T.Group();
    steerGrp.position.copy(wc);
    steerGrp.userData = { isWheelPivot: true, front: q.startsWith('F'), radius };
    const spinGrp = new T.Group();
    spinGrp.add(holder);
    steerGrp.add(spinGrp);
    wrapper.add(steerGrp);
   }
  }
 }

 // 5) Recessed subtle headlight & brake-light glows (NO floating plates outside bumper!)
 const halfL = finalSize.z / 2;
 const halfW = Math.min(finalSize.x / 2, 1.08);
 const headMat = new T.MeshBasicMaterial({ color: 0xfff8dc, transparent: true, opacity: .82 });
 const brakeMat = new T.MeshBasicMaterial({ color: 0xff2222, transparent: true, opacity: .88 });
 for (const sx of [-halfW * 0.58, halfW * 0.58]) {
  const hl = new T.Mesh(new T.SphereGeometry(.075, 8, 6), headMat);
  hl.scale.set(1.5, .55, .35);
  hl.position.set(sx, Math.min(0.76, finalSize.y * 0.44), halfL - 0.14);
  hl.userData.isHeadLight = true;
  hl.visible = false;
  bodyGroup.add(hl);

  const bl = new T.Mesh(new T.SphereGeometry(.075, 8, 6), brakeMat);
  bl.scale.set(1.6, .55, .35);
  bl.position.set(sx, Math.min(0.84, finalSize.y * 0.50), -halfL + 0.14);
  bl.userData.isBrakeLight = true;
  bl.visible = false;
  bodyGroup.add(bl);
 }

 wrapper.userData.cabinHeight = finalBox.max.y;
 return wrapper;
}

function instantiateGLBCarRig(preparedWrapper) {
 const wrapper = preparedWrapper.clone(true);
 const wheels = [];
 const headLights = [];
 const brakeLights = [];
 for (const child of wrapper.children) {
  if (child.userData?.isWheelPivot && child.children[0]) {
   wheels.push({
    steerGrp: child,
    spinGrp: child.children[0],
    front: !!child.userData.front,
    radius: child.userData.radius || 0.34,
   });
  }
 }
 wrapper.children[0]?.traverse(o => {
  if (o.userData?.isHeadLight) headLights.push(o);
  if (o.userData?.isBrakeLight) brakeLights.push(o);
 });
 return { wrapper, wheels, cabinHeight: preparedWrapper.userData.cabinHeight || 1.44, headLights, brakeLights };
}

function mountCarRig(car, rig, isRealGLB) {
 if (!car || !car.mesh) return;
 if (car.bodyRig && car.bodyRig.parent) car.bodyRig.parent.remove(car.bodyRig);
 car.mesh.add(rig.wrapper);
 car.bodyRig = rig.wrapper;
 car.wheels = rig.wheels || [];
 car.cabinHeight = rig.cabinHeight || 1.44;
 car.headLights = rig.headLights || [];
 car.brakeLights = rig.brakeLights || [];
 car.isRealGLB = !!isRealGLB;
 if (car.proxy) car.proxy.visible = !rig.wrapper.visible;
}

function fetchGLBCarTemplate(key, meta) {
 if (glbCarCache.has(key)) return Promise.resolve(glbCarCache.get(key));
 if (glbCarPromises.has(key)) return glbCarPromises.get(key);
 const p = new GLTFLoader().loadAsync('car/' + meta.file).then(gltf => {
  const prepared = prepareGLBCarTemplate(gltf.scene, meta, key);
  glbCarCache.set(key, prepared);
  glbCarPromises.delete(key);
  return prepared;
 }).catch(err => {
  glbCarPromises.delete(key);
  throw err;
 });
 glbCarPromises.set(key, p);
 return p;
}

function pumpGLBQueue() {
 if (glbQueueBusy || !glbLoadQueue.length) return;
 const next = glbLoadQueue.shift();
 if (!next || !next.car || next.car.isRealGLB) { pumpGLBQueue(); return; }
 const { car, meta } = next;
 glbQueueBusy = true;
 fetchGLBCarTemplate(car.glbKey, meta).then(prepared => {
  mountCarRig(car, instantiateGLBCarRig(prepared), true);
 }).catch(() => {
  if (!car.bodyRig && typeof coachwork === 'function') {
   mountCarRig(car, coachwork(meta, car.glbKey), false);
  }
 }).finally(() => {
  glbQueueBusy = false;
  if (glbLoadQueue.length) setTimeout(pumpGLBQueue, 24);
 });
}

function loadRealGLBForCar(car, priority = false) {
 if (!car || car.glbLoaded) return;
 const meta = GLB_CAR_CATALOG[car.glbKey] || GLB_CAR_CATALOG.malibu;
 car.glbLoaded = true;

 // Offline file:// cannot fetch external GLB files due to browser CORS — use procedural coachwork cleanly
 if (location.protocol === 'file:') {
  mountCarRig(car, coachwork(meta, car.glbKey), false);
  return;
 }

 // Fast path if already cached in memory
 if (glbCarCache.has(car.glbKey)) {
  mountCarRig(car, instantiateGLBCarRig(glbCarCache.get(car.glbKey)), true);
  return;
 }

 // Queue streaming (priority cars jump to front so entered/nearby cars appear immediately)
 const job = { car, meta };
 if (priority) glbLoadQueue.unshift(job);
 else glbLoadQueue.push(job);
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
 const target = cityState.vehicle;
 if(cityState.seatIndex!==0)return false;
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
 c.targetX=c.targetZ=c.targetYaw=null
 c.mesh.position.set(c.x,0,c.z);c.mesh.rotation.y=c.yaw
 c.speed = carData.speed || 0; c.steer = carData.steer || 0;
 c.locked = !!carData.locked; c.owner = carData.owner;
 c.seats = carData.seats.slice(0, 4);
 const mySeat = getCarSeatOf(c, mpState.id);
 if (mySeat >= 0) {
  const freshEnter = cityState.vehicle !== c;
  cityState.vehicle = c;
  cityState.seatIndex = mySeat;
  if (freshEnter) { cityState.carCamYaw = 0; cityState.carCamPitch = .22; cityState.carCamIdle = 0; }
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
  const lodRange=quality.value==='1.5'?95:quality.value==='1'?72:52
  if (!c.glbLoaded && dist2 < (lodRange+18)**2) loadRealGLBForCar(c, dist2 < 32 * 32);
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
   for (const w of c.wheels) {
    w.spinGrp.rotation.x += spd*dt/w.radius;
    if (w.front) w.steerGrp.rotation.y = T.MathUtils.damp(w.steerGrp.rotation.y,T.MathUtils.clamp(st,-1,1)*0.36,10,dt);
   }
  }
  if (c.bodyRig) {
   const braking = isMyCar && (keys.Space || (keys.KeyS && spd > 1));
   const accel = isMyCar && keys.KeyW ? 1 : (braking ? -1.4 : 0);
   const targetPitch = -accel * 0.022;
   const targetRoll = -st * Math.min(1, Math.abs(spd) / 16) * 0.045;
   c.bodyRig.children[0].rotation.x += (targetPitch - c.bodyRig.children[0].rotation.x) * Math.min(1, dt * 8);
   c.bodyRig.children[0].rotation.z += (targetRoll - c.bodyRig.children[0].rotation.z) * Math.min(1, dt * 8);
   if (c.brakeLights) for (const bl of c.brakeLights) bl.visible = braking;
   if (c.headLights) for (const hl of c.headLights) hl.visible = (typeof sun !== 'undefined' && sun.intensity < 1.35) || isMyCar;
  }
 }

 // Engine audio
 updateEngineAudio(cityState.vehicle, cityState.vehicle ? (cityState.seatIndex === 0 ? cityState.speed : cityState.vehicle.speed) : 0, !!keys.Space);

 // Footstep audio synced to walkBob
 if (typeof walkBob !== 'undefined' && active && !jump && !seated && !cityState.vehicle && !cityState.drone) {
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
 const langSel = document.getElementById('lang');
 if (langSel) langSel.value = prefs.lang || 'uz';
 applyLanguage();
}
