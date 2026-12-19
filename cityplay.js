// TOSHMI CITY — Realistic City, Vehicles, Enterable Interiors, Smartphone, Seasons & AAA UI
const cityState = {
 ready: false,
 vehicle: null,
 seatIndex: -1,
 speed: 0,
 steer: 0,
 busRide: null,
 interior: null,
 returnPos: null,
 returnYaw: 0,
 wetness: 0,
 trafficPhase: 0,
 hornUntil: 0,
 drone: false,
 dronePos: null,
 droneVel: null,
 lastCarSync: 0,
 carCamYaw: 0,
 carCamPitch: .22,
 carCamIdle: 0,
};

function getTashkentTime() {
 const d = new Date(Date.now() + 5 * 3600 * 1000);
 const hour = d.getUTCHours(), minute = d.getUTCMinutes(), month = d.getUTCMonth() + 1;
 const season = (month === 12 || month <= 2) ? 'Qish' : month <= 5 ? 'Bahor' : month <= 8 ? 'Yoz' : 'Kuz';
 const label = String(hour).padStart(2, '0') + ':' + String(minute).padStart(2, '0');
 return { hour, minute, decimalHour: hour + minute / 60, season, label };
}

function activeSeasonName() {
 return (prefs.season === 'Avto' || !SEASON_STYLE[prefs.season]) ? getTashkentTime().season : prefs.season;
}

const cityVehicles = [];
const trafficCars = [];
const cityBuses = [];
const trafficSignals = [];
const nightCityLamps = [];
const enterableDoors = [];
let interiorGroup = null;
let phoneData = {
 balance: 250000,
 stipendClaimed: false,
 tx: [
  { text: 'TDTU stipendiyasi', amount: +250000, time: '08:00' },
 ],
 chat: [
  { from: 'Jasur (2-kurs)', text: 'Assalomu alaykum! 102-xonada Anatomiya boshlanyapti.', me: false },
  { from: 'Madina', text: 'Men hozir 3-sonli TTJ oldidaman, taksi chaqiryapman.', me: false },
  { from: 'TDTU Dekanat', text: 'Toshkent davlat tibbiyot universiteti dars jadvali yangilandi.', me: false },
 ],
 photos: [],
};
try {
 const saved = JSON.parse(gameStore.toshmi_phone || 'null');
 if (saved && typeof saved.balance === 'number') Object.assign(phoneData, saved);
} catch {}

function savePhone() {
 try {
  const copy = { ...phoneData, photos: phoneData.photos.slice(0, 12) };
  gameStore.toshmi_phone = JSON.stringify(copy);
 } catch {}
}

let toastTimer = null;
function showToast(msg) {
 const el = document.getElementById('toast');
 if (!el) return;
 el.textContent = msg;
 el.hidden = false;
 clearTimeout(toastTimer);
 toastTimer = setTimeout(() => { el.hidden = true; }, 3200);
}

// ============================================================================
// 1. AAA SETTINGS TABS & FULL CONTROLS GUIDE (100% OF KEYBINDINGS)
// ============================================================================
const DEFAULT_PREFS = {
 quality: '1', sense: 5, fov: 74, mini: true,
 weather: 'clear', period: 'auto', sound: true,
 season: 'Bahor', volume: 80, touch: 'auto',
};

function setupAAAUI() {
 // Controls Guide (100% of game controls)
 const guideGroups = [
  {
   title: 'Harakatlanish',
   items: [
    ['W A S D', 'Oldinga, chapga, orqaga, o‘ngga yurish'],
    ['Shift', 'Tez yugurish'],
    ['Space', 'Sakrash'],
    ['C', 'O‘tirish / Turish'],
    ['← / →', 'Klaviatura bilan burilish'],
   ],
  },
  {
   title: 'Kamera va Tasvir',
   items: [
    ['Sichqoncha', 'Atrofga qarash (yoki chap tugmani bosib surish)'],
    ['V', '1-shaxs / 3-shaxs kamerani almashtirish'],
    ...(window.tcSession?.owner&&!tcSession.editorDisabled?[['F7','Xarita muharriri · yakka o‘yin']]:[]),
    [window.tcSession?.owner&&!tcSession.editorDisabled?'B':'F7', 'Dron / Qush parvozi kamerasi (WASD, Space ↑, C ↓, Shift tez)'],
    ['F6','Campus Live · transport, profil va sozlamalar'],['Alt','Yaqin o‘yinchi bilan muloqot'],['F9 / F10','Kinostudiya / Replay'],
    ['F5', 'Suratga olish (PNG yuklash + Galereyaga saqlash)'],
   ],
  },
  {
   title: 'O‘zaro ta’sir va Binolar',
   items: [
    ['E', 'Eshik, lift, o‘rindiq, do‘kon, E’lonlar taxtasi va 401-doska'],
    ['F8', 'Video yozish / to‘xtatish'],
    ['1 – 8', 'Lift menyusida kerakli qavatni tanlash'],
   ],
  },
  {
   title: 'Transport (13 ta 3D Mashina, Avtobus, Velosiped)',
   items: [
    ['E', 'Avtomobilga chiqish/tushish (1 moshinda 4 kishigacha!)'],
    ['F','Transportga kirish / tushish'],['L','Faralar'],['Q / E','Burilish chiroqlari'],['X','Avariya chiroqlari'],['R','Dvigatel'],['J','Radio'],['B','Kamar'],['U / [ ]','Transmissiya / uzatma'],['Z','Yelka kamerasi'],['K', 'Avtomobilni qulflash / ochish (🔒 / 🔓)'],
    ['Sichqoncha', 'Mashina ichida / atrofida 360° qarash'],
    ['V', 'Mashina kamerasi: Tashqi kamerani markazlash'],
    ['W / S', 'Gaz berish / Tormoz va orqaga yurish'],
    ['A / D', 'Rulni chapga va o‘ngga burish (ballonlar buriladi)'],
    ['Space', 'Qo‘l tormozi (keskin to‘xtash)'],
    ['H', 'Avtomobil signali (gudok)'],
   ],
  },
  {
   title: 'Telefon, Xarita va Multiplayer',
   items: [
    ['P', 'O‘yin ichidagi smartfonni ochish / yopish'],
    ['T', 'Tezkor Chat (Onlayn yozishish + 💬 ...)'],
    ['G', 'Emotsiya menyusi (👋 👏 👍 📚 ☕ 📸)'],
    ['N', 'Gapirish uchun bosib turing · 18 m'],
    ['Tab', 'Onlayn talabalar jadvali (GPS + Chaqirish)'],
    ['M', 'Katta xarita va GPS navigatorni ochish / yopish'],
    ['Esc', 'Pauza menyusini ochish'],
   ],
  },
 ];
 const bindingsEl = document.getElementById('bindings');
 if (bindingsEl) {
  bindingsEl.innerHTML = guideGroups.map(g =>
   `<div class="bind-group"><h3>${g.title}</h3>${g.items.map(([k, d]) =>
    `<div class="bind-row"><span>${d}</span><kbd>${k}</kbd></div>`
   ).join('')}</div>`
  ).join('');
 }
 const guideBtn = document.getElementById('guideBtn');
 if (guideBtn) guideBtn.onclick = () => guide.showModal();

 // AAA Settings Tabs
 const tabs = [
  ['graphics', 'Grafika'],
  ['world', 'Muhit va Fasl'],
  ['audio', 'Ovoz'],
  ['controls', 'Boshqaruv'],
 ];
 const nav = document.getElementById('sections');
 let currentTab = 'graphics';
 function showTab(id) {
  currentTab = id;
  if (nav) {
   for (const b of nav.querySelectorAll('button')) {
    b.setAttribute('aria-pressed', String(b.dataset.tab === id));
   }
  }
  for (const lbl of options.querySelectorAll('label[data-tab]')) {
   lbl.hidden = lbl.dataset.tab !== id;
  }
 }
 if (nav) {
  nav.innerHTML = '';
  for (const [id, title] of tabs) {
   const btn = document.createElement('button');
   btn.type = 'button';
   btn.textContent = title;
   btn.dataset.tab = id;
   btn.onclick = () => showTab(id);
   nav.append(btn);
  }
 }
 showTab(currentTab);

 const syncOutputs = () => {
  const fv = document.getElementById('fovVal');
  const vv = document.getElementById('volVal');
  const sv = document.getElementById('senseVal');
  if (fv) fv.textContent = fov.value + '°';
  if (vv) vv.textContent = volume.value + '%';
  if (sv) sv.textContent = sense.value;
 };
 fov.oninput = syncOutputs;
 volume.oninput = syncOutputs;
 sense.oninput = syncOutputs;

 const cancelBtn = document.getElementById('cancelSettings');
 if (cancelBtn) cancelBtn.onclick = () => { apply(); options.close(); };
 const resetBtn = document.getElementById('resetSettings');
 if (resetBtn) resetBtn.onclick = () => {
  Object.assign(prefs, DEFAULT_PREFS);
  try { gameStore.toshmi = JSON.stringify(prefs); } catch {}
  apply();
  syncOutputs();
  showToast('Sozlamalar asl holatiga qaytarildi');
 };
 syncOutputs();
}

// ============================================================================
// 2. SEASONAL PALETTES (BAHOR, YOZ, KUZ, QISH)
// ============================================================================
const SEASON_STYLE = {
 Bahor: { canopy: 0x98e06c, lawn: 0x83ae43, ground: 0xffffff, meadow: [0.67, 0.88, 0.45], fog: 0xc2e0fb, sun: 0xffebc2 },
 Yoz:   { canopy: 0x72c24b, lawn: 0x6f9e34, ground: 0xfff5e4, meadow: [0.58, 0.80, 0.36], fog: 0xcde4fa, sun: 0xfff0cc },
 Kuz:   { canopy: 0xe6953e, lawn: 0xb68a3e, ground: 0xf4dfd0, meadow: [0.85, 0.68, 0.34], fog: 0xead4be, sun: 0xffd296 },
 Qish:  { canopy: 0xdce8f2, lawn: 0xe8f1f8, ground: 0xeaf2fa, meadow: [1.35, 1.42, 1.50], fog: 0xd9e7f4, sun: 0xe8f0ff },
};

function applyCitySettings() {
 const s = SEASON_STYLE[activeSeasonName()] || SEASON_STYLE.Bahor;
 if (typeof lawn !== 'undefined' && lawn.material) lawn.material.color.setHex(s.lawn);
 if (typeof sceneryCells !== 'undefined') {
  for (const m of sceneryCells) {
   if (m.material) m.material.color.setHex(s.canopy);
  }
 }
 if (typeof urbanGround !== 'undefined' && urbanGround?.material) {
  urbanGround.material.color.setHex(s.ground);
 }
 if (typeof campusRoot !== 'undefined' && campusRoot) {
  campusRoot.traverse(o => {
   if (o.isMesh && o.material?.name === 'Meadow') {
    o.material.color.setRGB(...s.meadow);
   }
  });
 }
 const fv = document.getElementById('fovVal');
 const vv = document.getElementById('volVal');
 const sv = document.getElementById('senseVal');
 if (fv) fv.textContent = prefs.fov + '°';
 if (vv) vv.textContent = (prefs.volume ?? 80) + '%';
 if (sv) sv.textContent = prefs.sense;
}

// ============================================================================
// 3. REALISTIC VEHICLES: COBALT, GENTRA, DAMAS, MALIBU, BYD, BUS, BIKE, SCOOTER
// ============================================================================
const CAR_SPECS = {
 Cobalt:  { w: 1.76, h: 1.48, l: 4.48, color: 0xf2f4f7, cabinL: 2.2, cabinZ: -.1, maxSpeed: 24, price: 12000, label: 'Chevrolet Cobalt' },
 Gentra:  { w: 1.74, h: 1.45, l: 4.52, color: 0x1d232b, cabinL: 2.25, cabinZ: -.15, maxSpeed: 25, price: 14000, label: 'Chevrolet Gentra' },
 Damas:   { w: 1.42, h: 1.92, l: 3.84, color: 0xf7f7f5, cabinL: 3.2, cabinZ: .05, maxSpeed: 18, price: 9000, label: 'Chevrolet Damas', van: true },
 Malibu:  { w: 1.85, h: 1.44, l: 4.92, color: 0x14181e, cabinL: 2.4, cabinZ: -.2, maxSpeed: 30, price: 25000, label: 'Chevrolet Malibu' },
 BYD:     { w: 1.89, h: 1.62, l: 4.78, color: 0x3b6588, cabinL: 2.65, cabinZ: -.12, maxSpeed: 29, price: 22000, label: 'BYD Song Plus EV', ev: true },
 Bus:     { w: 2.52, h: 3.12, l: 10.6, color: 0x1b9654, cabinL: 9.8, cabinZ: 0, maxSpeed: 16, price: 2000, label: 'Avtobus № 100 · TDTU', bus: true },
 Bike:    { w: .62, h: 1.05, l: 1.75, color: 0xd93838, maxSpeed: 11, label: 'Velosiped', twoWheel: true },
 Scooter: { w: .48, h: 1.12, l: 1.18, color: 0xcaff42, maxSpeed: 13.5, label: 'Elektrosamokat', twoWheel: true, scooter: true },
};

let wheelGeo, smallWheelGeo, tireMat, rimMat, glassCarMat, headMat, tailMat;
function initVehicleAssets() {
 if (wheelGeo) return;
 wheelGeo = new T.CylinderGeometry(.34, .34, .22, 14);
 wheelGeo.rotateZ(Math.PI / 2);
 smallWheelGeo = new T.CylinderGeometry(.14, .14, .09, 12);
 smallWheelGeo.rotateZ(Math.PI / 2);
 tireMat = new T.MeshStandardMaterial({ color: 0x1c2024, roughness: .85 });
 rimMat = new T.MeshStandardMaterial({ color: 0xcbd2d8, metalness: .7, roughness: .3 });
 glassCarMat = new T.MeshStandardMaterial({ color: 0x1c3a50, metalness: .65, roughness: .14 });
 headMat = new T.MeshBasicMaterial({ color: 0xfff6cf });
 tailMat = new T.MeshBasicMaterial({ color: 0xe62929 });
}

function buildVehicleMesh(kind, customColor) {
 const spec = CAR_SPECS[kind];
 const g = new T.Group();
 const bodyMat = new T.MeshStandardMaterial({ color: customColor ?? spec.color, metalness: .38, roughness: .32 });
 const darkMat = new T.MeshStandardMaterial({ color: 0x20272e, roughness: .7 });
 const headlights = [];

 if (spec.twoWheel) {
  const wg = spec.scooter ? smallWheelGeo : wheelGeo;
  const wy = spec.scooter ? .15 : .35;
  const wz = spec.scooter ? .44 : .6;
  for (const z of [-wz, wz]) {
   const w = new T.Mesh(wg, tireMat);
   w.position.set(0, wy, z);
   if (!spec.scooter) w.scale.set(.35, 1, 1);
   g.add(w);
  }
  if (spec.scooter) {
   const deck = new T.Mesh(new T.BoxGeometry(.2, .06, .92), darkMat);
   deck.position.set(0, .18, 0); g.add(deck);
   const stem = new T.Mesh(new T.CylinderGeometry(.028, .032, .98, 8), bodyMat);
   stem.position.set(0, .66, .42); stem.rotation.x = -.15; g.add(stem);
   const bar = new T.Mesh(new T.BoxGeometry(.46, .04, .04), darkMat);
   bar.position.set(0, 1.12, .35); g.add(bar);
  } else {
   const frame = new T.Mesh(new T.BoxGeometry(.07, .42, .96), bodyMat);
   frame.position.set(0, .62, 0); g.add(frame);
   const bar = new T.Mesh(new T.BoxGeometry(.56, .04, .05), darkMat);
   bar.position.set(0, .98, .48); g.add(bar);
   const seat = new T.Mesh(new T.BoxGeometry(.18, .07, .26), darkMat);
   seat.position.set(0, .88, -.28); g.add(seat);
  }
  g.userData = { spec, kind, headlights };
  return g;
 }

 const { w, h, l } = spec;
 if (spec.bus) {
  const hull = new T.Mesh(new T.BoxGeometry(w, h - .42, l), bodyMat);
  hull.position.set(0, (h - .42) / 2 + .42, 0); hull.castShadow = true; g.add(hull);
  const stripe = new T.Mesh(new T.BoxGeometry(w + .03, .36, l + .02), new T.MeshStandardMaterial({ color: 0xf7fafc }));
  stripe.position.set(0, 1.35, 0); g.add(stripe);
  const win = new T.Mesh(new T.BoxGeometry(w + .04, 1.12, l - .8), glassCarMat);
  win.position.set(0, 2.2, 0); g.add(win);
  const front = new T.Mesh(new T.BoxGeometry(w - .24, 1.25, .08), glassCarMat);
  front.position.set(0, 2.15, l / 2 + .01); g.add(front);
  for (const sx of [-.85, .85]) {
   const hl = new T.Mesh(new T.BoxGeometry(.34, .2, .08), headMat);
   hl.position.set(sx, .85, l / 2 + .03); g.add(hl); headlights.push(hl);
   const tl = new T.Mesh(new T.BoxGeometry(.34, .24, .08), tailMat);
   tl.position.set(sx, .95, -l / 2 - .03); g.add(tl);
  }
  for (const sx of [-w / 2 + .1, w / 2 - .1]) {
   for (const sz of [-l * .32, l * .32]) {
    const wh = new T.Mesh(wheelGeo, tireMat);
    wh.scale.set(1.2, 1.35, 1.35); wh.position.set(sx, .46, sz); g.add(wh);
   }
  }
 } else if (spec.van) {
  // Damas tall compact minivan
  const body = new T.Mesh(new T.BoxGeometry(w, h * .76, l), bodyMat);
  body.position.set(0, h * .38 + .32, 0); body.castShadow = true; g.add(body);
  const win = new T.Mesh(new T.BoxGeometry(w + .03, .58, l * .82), glassCarMat);
  win.position.set(0, h * .66 + .16, .08); g.add(win);
  const bumpF = new T.Mesh(new T.BoxGeometry(w + .04, .26, .16), darkMat);
  bumpF.position.set(0, .38, l / 2); g.add(bumpF);
  const bumpR = bumpF.clone(); bumpR.position.z = -l / 2; g.add(bumpR);
 } else {
  // Sedan / EV SUV (Cobalt, Gentra, Malibu, BYD)
  const lowerH = h * .46;
  const base = new T.Mesh(new T.BoxGeometry(w, lowerH, l), bodyMat);
  base.position.set(0, lowerH / 2 + .32, 0); base.castShadow = true; g.add(base);
  const cabH = h * .40;
  const cab = new T.Mesh(new T.BoxGeometry(w * .88, cabH, spec.cabinL), bodyMat);
  cab.position.set(0, lowerH + cabH / 2 + .28, spec.cabinZ); cab.castShadow = true; g.add(cab);
  const sideGlass = new T.Mesh(new T.BoxGeometry(w * .90, cabH * .76, spec.cabinL * .86), glassCarMat);
  sideGlass.position.set(0, lowerH + cabH / 2 + .28, spec.cabinZ); g.add(sideGlass);
  const windF = new T.Mesh(new T.BoxGeometry(w * .84, cabH * .82, .08), glassCarMat);
  windF.position.set(0, lowerH + cabH * .46 + .28, spec.cabinZ + spec.cabinL / 2 + .18);
  windF.rotation.x = -.52; g.add(windF);
  const windR = windF.clone();
  windR.position.z = spec.cabinZ - spec.cabinL / 2 - .16;
  windR.rotation.x = .48; g.add(windR);
  const grille = new T.Mesh(new T.BoxGeometry(w * .56, .24, .06), darkMat);
  grille.position.set(0, .58, l / 2 + .02); g.add(grille);
  if (spec.ev) {
   // BYD signature front LED strip
   const strip = new T.Mesh(new T.BoxGeometry(w * .86, .06, .07), headMat);
   strip.position.set(0, .82, l / 2 + .03); g.add(strip); headlights.push(strip);
  }
 }

 if (!spec.bus) {
  for (const sx of [-w * .34, w * .34]) {
   const hl = new T.Mesh(new T.BoxGeometry(.32, .16, .07), headMat);
   hl.position.set(sx, .74, l / 2 + .02); g.add(hl); headlights.push(hl);
   const tl = new T.Mesh(new T.BoxGeometry(.34, .16, .07), tailMat);
   tl.position.set(sx, .78, -l / 2 - .02); g.add(tl);
  }
  // UZ plate
  const plate = new T.Mesh(new T.BoxGeometry(.52, .12, .04), new T.MeshBasicMaterial({ color: 0xffffff }));
  plate.position.set(0, .46, l / 2 + .04); g.add(plate);
  const plateR = plate.clone(); plateR.position.z = -l / 2 - .04; g.add(plateR);
  for (const sx of [-w / 2 + .08, w / 2 - .08]) {
   for (const sz of [-l * .31, l * .31]) {
    const wh = new T.Mesh(wheelGeo, tireMat);
    wh.position.set(sx, .34, sz); g.add(wh);
    const rim = new T.Mesh(wheelGeo, rimMat);
    rim.scale.set(1.05, .56, .56); rim.position.set(sx, .34, sz); g.add(rim);
   }
  }
 }
 g.userData = { spec, kind, headlights };
 return g;
}

// ============================================================================
// 4. TRAFFIC LIGHTS, ZEBRA CROSSWALKS, CITY TRAFFIC, SHOPS & INTERIORS
// ============================================================================
function makeStoreSign(text, bg, fg, w, h) {
 const c = document.createElement('canvas'); c.width = 512; c.height = 128;
 const ctx = c.getContext('2d');
 ctx.fillStyle = bg; ctx.fillRect(0, 0, 512, 128);
 ctx.strokeStyle = fg; ctx.lineWidth = 6; ctx.strokeRect(6, 6, 500, 116);
 ctx.fillStyle = fg; ctx.font = '900 46px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
 ctx.fillText(text, 256, 66, 480);
 const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace;
 return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tx, side: T.DoubleSide }));
}

function buildTrafficAndCrosswalks() {
 // 1-to-1 real OSM traffic signals (zebra crossings are baked directly into ground texture at 0 draw calls!)
 const poleMat = new T.MeshStandardMaterial({ color: 0x2c3640, roughness: .5 });
 const boxMat = new T.MeshStandardMaterial({ color: 0x161b20, roughness: .6 });
 const list = (D.signals && D.signals.length) ? D.signals : [];

 list.forEach(([sx, sz], idx) => {
  const [lx, lz] = fromCity(sx, sz);
  const g = new T.Group();
  g.position.set(lx, 0, lz);

  const pole = new T.Mesh(new T.CylinderGeometry(.09, .11, 5.2, 8), poleMat);
  pole.position.set(3.2, 2.6, 3.2); g.add(pole);
  const arm = new T.Mesh(new T.BoxGeometry(.12, .12, 2.2), poleMat);
  arm.position.set(3.2, 4.9, 2.2); g.add(arm);
  const head = new T.Mesh(new T.BoxGeometry(.38, 1.15, .34), boxMat);
  head.position.set(3.2, 4.45, 1.3); g.add(head);

  const red = new T.Mesh(new T.SphereGeometry(.11, 8, 8), new T.MeshBasicMaterial({ color: 0xff2a2a }));
  const yel = new T.Mesh(new T.SphereGeometry(.11, 8, 8), new T.MeshBasicMaterial({ color: 0xffc422 }));
  const grn = new T.Mesh(new T.SphereGeometry(.11, 8, 8), new T.MeshBasicMaterial({ color: 0x22e866 }));
  red.position.set(3.0, 4.78, 1.3);
  yel.position.set(3.0, 4.45, 1.3);
  grn.position.set(3.0, 4.12, 1.3);
  g.add(red, yel, grn);
  scene.add(g);
  trafficSignals.push({ x: lx, z: lz, group: g, red, yel, grn, offset: (idx % 2) * 8 });

  const lamp = new T.Mesh(new T.SphereGeometry(.26, 8, 8), new T.MeshBasicMaterial({ color: 0xffe4a0 }));
  lamp.position.set(lx, 6.7, lz);
  lamp.visible = false;
  scene.add(lamp);
  nightCityLamps.push(lamp);
 });
}

function buildTrafficVehicles(){transit.init()}

function spawnParkedVehicles() {
 if (typeof spawnRandomGLBCars === 'function') spawnRandomGLBCars(null);
 // Bikes & e-scooters near Main Gate and 3-sonli TTJ
 const spots = [
  ['Bike', -9.2, 62.5, 0, 0xd93838],
  ['Scooter', 9.2, 62.5, 0, 0xcaff42],
  ['Scooter', 58, -622, 0, 0xcaff42],
  ['Bike', 64, -622, 0, 0x2589bd],
 ];
 for (const [kind, x, z, yaw, col] of spots) {
  const mesh = buildVehicleMesh(kind, col);
  mesh.position.set(x, 0, z);
  mesh.rotation.y = yaw;
  scene.add(mesh);
  cityVehicles.push({ kind, mesh, spec: CAR_SPECS[kind], x, z, yaw, isTaxi: false, seats: [null, null, null, null] });
 }
}

// ============================================================================
// 5. SHOPS (DORIXONA, KAFE, SUPERMARKET) & ENTERABLE INTERIORS
// ============================================================================
function buildShopsAndInteriors() {
 // 1-to-1 real OSM locations for Pharmacy, Cafe, Supermarket, and 3-sonli TTJ!
 const doorGlowMat = new T.MeshBasicMaterial({ color: 0xcaff42, transparent: true, opacity: .38, side: T.DoubleSide });
 const catStyle = {
  clinic:{id:'clinic',bg:'#125064',fg:'#f3ffff',item:'Qabulxonadan ma’lumot olish',price:0},
  pharmacy: { id: 'dorixona', bg: '#0c5c3e', fg: '#baff7a', item: 'Vitaminlar to‘plami', price: 18000 },
  cafe:     { id: 'kafe',     bg: '#4e2918', fg: '#ffe0a6', item: 'Kofe va kruassan', price: 24000 },
  shop:     { id: 'market',   bg: '#113c6b', fg: '#ffdf4d', item: 'Suv va yegulik', price: 15000 },
 };

 const selected = [];
 const usedCat = new Set();
 if (D.pois) {
  // Sort by distance from TDTU main gate so closest real OSM pharmacy, cafe & supermarket are enterable
  const sorted = D.pois
   .filter(([, , , cat]) => catStyle[cat])
   .map(p => { const [lx, lz] = fromCity(p[0], p[1]); return { p, lx, lz, d: Math.hypot(lx, lz - 64) }; })
   .sort((a, b) => a.d - b.d);

  for (const entry of sorted) {
   const [, , name, cat] = entry.p;
   if (usedCat.has(cat)) continue;
   // Find nearest unblocked exterior point within 18m
   const cx0 = Math.round(entry.lx), cz0 = Math.round(entry.lz);
   let bx = cx0, bz = cz0, best = Infinity;
   for (let a = cx0 - 16; a <= cx0 + 16; a += 2) {
    for (let b = cz0 - 16; b <= cz0 + 16; b += 2) {
     if (cityBlocked(a, b)) continue;
     const dist = Math.hypot(a - entry.lx, b - entry.lz);
     if (dist < best) { best = dist; bx = a; bz = b; }
    }
   }
   if (best < Infinity) {
    usedCat.add(cat);
    selected.push({ ...catStyle[cat], name, x: bx, z: bz });
   }
  }
 }
 // Always include 3-sonli TTJ real dorm entrance
 selected.push({ id: 'ttj3', name: '3-sonli talabalar turar joyi', bg: '#0b3451', fg: '#ffffff', x: 60.7, z: -632, item: 'Dam olish (Bepul)', price: 0, noSign: true });

 for (const s of selected) {
  const ring = new T.Mesh(new T.RingGeometry(.6, .95, 24), doorGlowMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(s.x, .07, s.z);
  scene.add(ring);
  let signMesh = null;
  if (!s.noSign) {
   signMesh = makeStoreSign(s.name.toUpperCase(), s.bg, s.fg, 4.8, .78);
   signMesh.position.set(s.x, 3.2, s.z);
   scene.add(signMesh);
   if (!zones.some(z => z[2] === s.name)) zones.push([s.x, s.z, s.name, 0, 0]);
  }
  enterableDoors.push({ ...s, doorX: s.x, doorZ: s.z, ring, signMesh });
 }
}

function enterInterior(shop) {
 const hour=getTashkentTime().hour
 if(['market','kafe','clinic'].includes(shop.id)&&(hour<7||hour>=23))return showToast('Yopiq · 07:00 – 23:00')
 if (cityState.vehicle || cityState.busRide) return;
 if (interiorGroup) { scene.remove(interiorGroup); interiorGroup = null; }
 cityState.returnPos = pos.clone();
 cityState.returnYaw = yaw;
 cityState.interior = shop;

 const ox = 1600, oz = 0, W = 12, Dlen = 10, H = 3.8;
 const g = new T.Group();
 g.position.set(ox, 0, oz);
 const floorMat = new T.MeshStandardMaterial({ color: shop.id === 'kafe' ? 0x8b6142 : 0xdde3e8, roughness: .5 });
 const wallMat = new T.MeshStandardMaterial({ color: shop.id === 'dorixona' ? 0xeaf7f0 : shop.id === 'kafe' ? 0xf3e4d0 : 0xedf2f7, roughness: .75 });
 const ceilMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .8 });

 const floor = new T.Mesh(new T.PlaneGeometry(W, Dlen), floorMat);
 floor.rotation.x = -Math.PI / 2; g.add(floor);
 const ceil = new T.Mesh(new T.PlaneGeometry(W, Dlen), ceilMat);
 ceil.rotation.x = Math.PI / 2; ceil.position.y = H; g.add(ceil);

 for (const [x, z, w, d] of [[0, -Dlen / 2, W, .2], [0, Dlen / 2, W, .2], [-W / 2, 0, .2, Dlen], [W / 2, 0, .2, Dlen]]) {
  const m = new T.Mesh(new T.BoxGeometry(w, H, d), wallMat);
  m.position.set(x, H / 2, z); g.add(m);
 }

 // Interior light
 const pt = new T.PointLight(0xfff4e0, 12, 18, 1.5);
 pt.position.set(0, H - .4, 0); g.add(pt);

 // Counter & themed furniture
 const counter = new T.Mesh(new T.BoxGeometry(4.4, 1.05, 1.1), new T.MeshStandardMaterial({ color: shop.bg }));
 counter.position.set(0, .52, -3.2); g.add(counter);
 const banner = makeStoreSign(shop.name.toUpperCase(), shop.bg, shop.fg, 5.2, .75);
 banner.position.set(0, 2.6, -4.85); g.add(banner);

 const shelfMat = new T.MeshStandardMaterial({ color: 0x6f5038, roughness: .7 });
 if (shop.id === 'ttj3') {
  // Student dorm room beds & desks
  for (const sx of [-4, 4]) {
   const bed = new T.Mesh(new T.BoxGeometry(1.1, .55, 2.2), new T.MeshStandardMaterial({ color: 0x3b6ea5 }));
   bed.position.set(sx, .28, -2); g.add(bed);
   const desk = new T.Mesh(new T.BoxGeometry(1.4, .78, .8), shelfMat);
   desk.position.set(sx, .39, 1.5); g.add(desk);
  }
 } else {
  for (const sx of [-4.2, 4.2]) {
   for (const sz of [-2.5, 1.2]) {
    const shelf = new T.Mesh(new T.BoxGeometry(1.1, 2.1, 2.4), shelfMat);
    shelf.position.set(sx, 1.05, sz); g.add(shelf);
   }
  }
 }

 // Exit door sign
 const exitSign = makeStoreSign('CHIQISH  [ E ]', '#13293d', '#caff42', 2.2, .52);
 exitSign.position.set(0, 2.45, 4.84); exitSign.rotation.y = Math.PI; g.add(exitSign);

 scene.add(g);
 interiorGroup = g;
 level = 0;
 pos.set(ox, 1.72, oz + 3.4);
 yaw = 0; pitch = 0;
 showToast(shop.name + ' ichiga kirdingiz');
}

function exitInterior() {
 if (!cityState.interior) return;
 if (interiorGroup) { scene.remove(interiorGroup); interiorGroup = null; }
 const name = cityState.interior.name;
 cityState.interior = null;
 if (cityState.returnPos) pos.copy(cityState.returnPos);
 yaw = cityState.returnYaw || 0;
 showToast(name + ' dan chiqdingiz');
}

// ============================================================================
// 6. IN-GAME SMARTPHONE (`P` KEY) — 8 AAA APPS
// ============================================================================
let cameraWatermark = true;
function capturePhoto(alsoDownload = false) {
 visuals.render();
 const src = r.domElement;
 const stamp = getTashkentTime().label;
 const place = document.getElementById('locationName')?.textContent?.replace(/M Xarita.*$/g, '').replace(/TOSHMI CITY/g, '').trim() || 'TDTU Kampusi';
 let dataUrl, dlUrl;
 if (cameraWatermark) {
  const c = document.createElement('canvas');
  c.width = Math.min(1280, src.width || 1280);
  c.height = Math.round(c.width * (src.height / Math.max(1, src.width)));
  const ctx = c.getContext('2d');
  ctx.drawImage(src, 0, 0, c.width, c.height);
  const bh = Math.max(36, Math.round(c.height * 0.068));
  ctx.fillStyle = 'rgba(6, 20, 34, 0.78)';
  ctx.fillRect(0, c.height - bh, c.width, bh);
  ctx.fillStyle = '#caff42';
  ctx.fillRect(0, c.height - bh, c.width, 3);
  ctx.font = `900 ${Math.round(bh * 0.44)}px Arial`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText('TOSHMI CITY  ·  TDTU', 18, c.height - bh / 2);
  ctx.fillStyle = '#e2f1fa';
  ctx.font = `700 ${Math.round(bh * 0.36)}px Arial`;
  ctx.textAlign = 'right';
  ctx.fillText(`${place}  ·  ${stamp} (Toshkent)`, c.width - 18, c.height - bh / 2);
  dataUrl = c.toDataURL('image/jpeg', 0.86);
  if (alsoDownload) dlUrl = c.toDataURL('image/png');
 } else {
  dataUrl = src.toDataURL('image/jpeg', 0.85);
  if (alsoDownload) dlUrl = src.toDataURL('image/png');
 }
 phoneData.photos.unshift({ url: dataUrl, time: stamp, place });
 if (phoneData.photos.length > 16) phoneData.photos.pop();
 savePhone();
 playClickSound(960, .05);
 // Brief white camera shutter flash
 const flash = document.createElement('div');
 flash.style.cssText = 'position:fixed;inset:0;background:#fff;opacity:.65;pointer-events:none;z-index:99;transition:opacity .28s ease';
 document.body.append(flash);
 requestAnimationFrame(() => { flash.style.opacity = '0'; setTimeout(() => flash.remove(), 300); });
 if (alsoDownload) {
  const a = document.createElement('a');
  a.download = 'Toshmi-TDTU-' + Date.now() + '.png';
  a.href = dlUrl || dataUrl;
  a.click();
 }
 showToast('📸 Surat Galereyaga saqlandi!');
 if (cityState.drone && typeof unlockAch === 'function') unlockAch('dronePhoto');
}

function addBankTx(text, amount) {
 const time = getTashkentTime().label;
 phoneData.balance += amount;
 phoneData.tx.unshift({ text, amount, time });
 if (phoneData.tx.length > 24) phoneData.tx.pop();
 savePhone();
}

function safeCarSpot(x,z,angle,ignore=null){
 if(!Number.isFinite(x)||!Number.isFinite(z)||Math.abs(x)>1800||Math.abs(z)>1800)return false
 if(cityVehicles.some(c=>c!==ignore&&Math.hypot(c.x-x,c.z-z)<5.6))return false
 const sn=Math.sin(angle),cs=Math.cos(angle)
 for(const p of [-2.25,0,2.25])for(const q of [-.88,0,.88]){
  if(blocked(x+sn*p+cs*q,z+cs*p-sn*q,0))return false
 }
 return true
}

function findClearCurbNear(px, pz) {
 // Pick nearest safe exterior road curb or unblocked ground spot (never inside building/stadium)
 if (typeof CURB_PARKING_SPOTS !== 'undefined') {
  let best = null, bestD = Infinity;
  for (const s of CURB_PARKING_SPOTS) {
   const d = Math.hypot(s[0] - px, s[1] - pz);
   if (d < bestD && safeCarSpot(...s)) { bestD = d; best = s; }
  }
  if (best && bestD < 85) return [best[0], best[1], best[2]];
 }
 for (let dist = 4.5; dist <= 22; dist += 2.5) {
  for (let a = 0; a < 8; a++) {
   const ang = yaw + Math.PI + a * (Math.PI / 4);
   const cx = px + Math.sin(ang) * dist, cz = pz + Math.cos(ang) * dist;
   if (safeCarSpot(cx,cz,yaw+Math.PI/2)) return [cx, cz, yaw + Math.PI / 2];
  }
 }
 return null;
}

function summonTaxi(glbKey, destZone = null) {
 const meta = (typeof GLB_CAR_CATALOG !== 'undefined' && GLB_CAR_CATALOG[glbKey]) || GLB_CAR_CATALOG?.malibu;
 if (!meta) return false;
 const price = meta.price || 18000;
 if (phoneData.balance < price) {
  showToast('Bank hisobingizda mablag‘ yetarli emas!');
  return false;
 }
 if (destZone) {
  addBankTx('Taksi (' + meta.label + ')', -price);
  let [x, z, , f = 0] = destZone;
  if (destZone === zones[0]) z += 5.5;
  if (cityState.interior) exitInterior();
  level = f;
  pos.set(x, heights[f] + 1.72, z);
  yaw = destZone[4] || 0; pitch = 0;
  closePhone();
  showToast('🚕 ' + meta.label + ' sizni ' + destZone[2] + ' ga olib keldi!');
  return true;
 }
 // Summon a REAL 3D .glb car (never a 4-corner boxy model!)
 if (cityState.interior) exitInterior();
 if(mpState.connected){
  if(mpState.ws?.readyState!==1)return false
  mpState.ws.send(JSON.stringify({type:'taxi_call',key:glbKey}))
  closePhone();return true
 }
 const spot=findClearCurbNear(pos.x,pos.z)
 if(!spot){showToast('Bo‘sh joy topilmadi. Yo‘lga yaqinlashing.');return false}
 const [sx,sz,syaw]=spot;
 const car = typeof createGLBCarObject === 'function'
  ? createGLBCarObject({ id: 'taxi_' + Date.now(), key: glbKey, x: sx, z: sz, yaw: syaw, isTaxi: true })
  : null;
 if (car && typeof loadRealGLBForCar === 'function') loadRealGLBForCar(car, true);
 if (car) {
  addBankTx('Taksi (' + meta.label + ')', -price);
  destination = [sx, sz, meta.label + ' (Taksi)', 0];
  route();
 }
 closePhone();
 showToast(`🚕 ${meta.label} yo‘l chekkasiga yetib keldi! GPS ko‘rsatildi — E bilan mining.`);
 return true;
}

const SCHEDULE = [
 ['Dushanba', '09:00', '102 · Anatomiya kafedrasi'],
 ['Seshanba', '10:30', '301 · Kimyo laboratoriyasi'],
 ['Chorshanba', '09:00', '401 · Ma’ruza zali'],
 ['Payshanba', '11:00', '402 · Gistologiya'],
 ['Juma', '14:00', '201 · Kutubxona'],
 ['Shanba', '10:00', '601 · Seminar'],
];

function openPhone(app = 'home') {
 if (!active) return;
 if (large) toggleMap(false);
 keys = {};
 renderPhoneApp(app);
 if (!mobile.open) mobile.showModal();
 if (document.pointerLockElement) document.exitPointerLock?.();
}

function closePhone() {
 if (typeof mpSetTyping === 'function') mpSetTyping(false);
 if (mobile.open) mobile.close();
 if (active && !large) r.domElement.requestPointerLock?.()?.catch?.(() => {});
}

let galleryPreviewIdx = -1;

function renderPhoneApp(app) {
 const tInfo = getTashkentTime();
 const clk = document.getElementById('phoneClock');
 if (clk) clk.textContent = `${tInfo.label} · Toshkent · ${activeSeasonName()}`;
 const root = document.getElementById('apps');
 if (!root) return;
 const safe = typeof esc === 'function' ? esc : (s => String(s ?? ''));

 if(app==='campus'){mobile.close();cityLife.home();return}
 if (app === 'home') {
  galleryPreviewIdx = -1;
  const achDone = Object.keys(achState?.unlocked || {}).length;
  const achTotal = ACH_LIST?.length || 8;
  const mpTag = (typeof mpState !== 'undefined' && mpState.connected)
   ? `<span class="ph-pill live">🟢 ${safe(mpState.room)} · ${mpState.count} talaba</span>`
   : `<span class="ph-pill">TDTU · Talaba telefoni</span>`;
  root.innerHTML = `
   <button class="campusLaunch" data-app="campus">Campus Live · TOSHMI OS　↗</button><div class="ph-hero">
    <div class="ph-hero-top">${mpTag}<span class="muted">${tInfo.label}</span></div>
    <strong>${phoneData.balance.toLocaleString('uz-UZ')} so‘m</strong>
    <span class="muted">Toshkent davlat tibbiyot universiteti</span>
   </div>
   <div class="grid">
    <button class="app-tile t-map" data-app="map"><span class="ico">🗺️</span><span>Xarita</span></button>
    <button class="app-tile t-cam" data-app="camera"><span class="ico">📷</span><span>Kamera</span></button>
    <button class="app-tile t-bank" data-app="bank"><span class="ico">💳</span><span>Bank</span></button>
    <button class="app-tile t-taxi" data-app="taxi"><span class="ico">🚕</span><span>Taksi</span></button>
    <button class="app-tile t-chat" data-app="chat"><span class="ico">💬</span><span>Chat</span></button>
    <button class="app-tile t-uni" data-app="uni"><span class="ico">🎓</span><span>Universitet</span></button>
    <button class="app-tile t-gal" data-app="gallery"><span class="ico">🖼️</span><span>Galereya (${phoneData.photos.length})</span></button>
    <button class="app-tile t-ach" data-app="ach"><span class="ico">🏆</span><span>Yutuqlar (${achDone}/${achTotal})</span></button>
   </div>
   <button class="ph-close" data-app="close">✖️ Telefonni yopish (P)</button>`;
  living.phone(root)
  for (const b of root.querySelectorAll('button[data-app]')) {
   b.onclick = () => b.dataset.app === 'close' ? closePhone() : renderPhoneApp(b.dataset.app);
  }
  return;
 }

 const head = (title) => `<div class="app-head"><h3>${title}</h3><button id="phoneHome">← Bosh ekran</button></div>`;

 if (app === 'map') {
  const opts = zones.map((z, i) => `<option value="${i}">${safe(z[2])}</option>`).join('');
  root.innerHTML = head('🗺️ Xarita · GPS') + `
   <p id="roadLoad"></p><input id="pMapSearch" placeholder="Manzil, bino yoki auditoriya qidiring...">
   <select id="pMapList" size="6">${opts}</select>
   <button class="primary" id="pMapGo">📍 GPS yo‘lni ko‘rsatish</button>
   <button id="pMapCar">🚗 Eng yaqin 3D mashinani topish</button>
   <button id="pMapFull">🗺️ Katta xaritani ochish (M)</button>`;
  const load=document.getElementById('roadLoad')
  function report(){
   if(!load.isConnected)return
   const count=trafficCars.filter(c=>c.currentSpeed<2).length
   load.textContent='Tirbandlik · '+(count>=4?'Yuqori':count>=2?'O‘rtacha':'Past')+' · '+count+' ta sekinlashgan avtomobil'
   if(mobile.open)setTimeout(report,1500)
  }
  setTimeout(report,10)
  const search = document.getElementById('pMapSearch');
  const list = document.getElementById('pMapList');
  search.oninput = () => {
   const q = search.value.toLowerCase();
   list.innerHTML = zones.map((z, i) => z[2].toLowerCase().includes(q) ? `<option value="${i}">${safe(z[2])}</option>` : '').join('');
   list.selectedIndex = 0;
  };
  document.getElementById('pMapGo').onclick = () => {
   const idx = Number(list.value);
   if (!Number.isNaN(idx) && zones[idx]) {
    destination = zones[idx]; route(); closePhone();
    showToast('📍 GPS yo‘l chizildi: ' + zones[idx][2]);
   }
  };
  document.getElementById('pMapCar').onclick = () => {
   const cars = cityVehicles.filter(c => c.glbKey && !c.locked);
   if (!cars.length) { showToast('Bo‘sh mashina topilmadi'); return; }
   const near = cars.reduce((a, b) => Math.hypot(pos.x - b.x, pos.z - b.z) < Math.hypot(pos.x - a.x, pos.z - a.z) ? b : a);
   const dist = Math.round(Math.hypot(pos.x - near.x, pos.z - near.z));
   destination = [near.x, near.z, near.spec.label, 0];
   route(); closePhone();
   showToast(`🚗 ${near.spec.label} · ${dist} m narida (GPS yo‘l chizildi)`);
  };
  document.getElementById('pMapFull').onclick = () => { closePhone(); toggleMap(true); };
 } else if (app === 'camera') {
  root.innerHTML = head('📷 Kamera') + `
   <div class="card">
    <p>TDTU kampusi va Toshkent ko‘chalarini yuqori sifatda suratga oling.</p>
    <label class="ph-chk"><input type="checkbox" id="pCamWm" ${cameraWatermark ? 'checked' : ''}> TDTU 2026 surat ramkasi</label>
   </div>
   <button class="primary" id="pSnap">📸 Suratga olish (Galereyaga)</button>
   <button id="pSelfie">Selfi</button><button id="pFilm">Video · F8</button><button id="pSnapSave">💾 Suratga olish va yuklab olish</button>
   <button id="pOpenGal">🖼️ Galereyani ochish (${phoneData.photos.length})</button>`;
  document.getElementById('pCamWm').onchange = (e) => { cameraWatermark = e.target.checked; };
  document.getElementById('pSnap').onclick = () => { mobile.close(); setTimeout(() => { capturePhoto(false); openPhone('gallery'); }, 80); };
  document.getElementById('pSnapSave').onclick = () => { mobile.close(); setTimeout(() => { capturePhoto(true); openPhone('gallery'); }, 80); };
  document.getElementById('pSelfie').onclick=()=>{mobile.close();cityPlus.selfie();openPhone('gallery')}
  document.getElementById('pFilm').onclick=()=>{mobile.close();document.dispatchEvent(new KeyboardEvent('keydown',{code:'F8',bubbles:true}))}
  document.getElementById('pOpenGal').onclick = () => renderPhoneApp('gallery');
 } else if (app === 'bank') {
  const onlinePeers = (typeof mpState !== 'undefined' && mpState.connected)
   ? Array.from(mpState.players.values()).map(e => ({ id: e.state.id, label: `🟢 ${e.state.name} (${e.state.faculty})`, live: true }))
   : [{ id: 'offline_jasur', label: 'Jasur (2-kurs · Davolash)', live: false }, { id: 'offline_madina', label: 'Madina (3-kurs · Pediatriya)', live: false }];
  const peerOpts = onlinePeers.length
   ? onlinePeers.map(p => `<option value="${safe(p.id)}">${safe(p.label)}</option>`).join('')
   : '<option value="">Xonada boshqa talaba yo‘q</option>';
  const holder = (typeof mpState !== 'undefined' && mpState.name) ? mpState.name.toUpperCase() : 'TDTU TALABA';
  const rows = phoneData.tx.slice(0, 8).map(t =>
   `<div class="tx-row"><div><b>${safe(t.text)}</b><span class="muted">${safe(t.time)}</span></div><span class="${t.amount >= 0 ? 'pos' : 'neg'}">${t.amount >= 0 ? '+' : ''}${t.amount.toLocaleString('uz-UZ')}</span></div>`
  ).join('');
  root.innerHTML = head('💳 TDTU Bank') + `
   <div id="pBankCard" class="bank-card">
    <div class="bc-top"><span>TDTU HUMO · TALABA</span><span>UZS</span></div>
    <strong>${phoneData.balance.toLocaleString('uz-UZ')} so‘m</strong>
    <div class="bc-bot"><span>8600 •••• •••• 7710</span><span>${safe(holder)}</span></div>
   </div>
   <button class="primary" id="pStipend">${phoneData.stipendClaimed ? 'Stipendiya olingan ✓' : '+ 100 000 so‘m Stipendiya olish'}</button>
   <div class="card">
    <span class="muted">Kursdoshga pul o‘tkazish (P2P)</span>
    <select id="pBankTo">${peerOpts}</select>
    <div class="p2p-row">
     <input id="pBankAmt" type="number" min="1000" max="1000000" step="1000" value="10000" placeholder="Summa (so‘m)">
     <button class="primary" id="pBankSend">O‘tkazish</button>
    </div>
   </div>
   <div class="tx-list">${rows}</div>`;
  const stBtn = document.getElementById('pStipend');
  stBtn.disabled = phoneData.stipendClaimed;
  stBtn.onclick = () => {
   phoneData.stipendClaimed = true;
   addBankTx('TDTU oylik stipendiya', 100000);
   showToast('💳 +100 000 so‘m hisobingizga tushdi!');
   renderPhoneApp('bank');
  };
  document.getElementById('pBankSend').onclick = () => {
   const toId = document.getElementById('pBankTo').value;
   const amt = Math.floor(Number(document.getElementById('pBankAmt').value) || 0);
   if (!toId) { showToast('Qabul qiluvchini tanlang'); return; }
   if (amt < 1000 || amt > 1000000) { showToast('Summa 1 000 dan 1 000 000 so‘mgacha bo‘lsin'); return; }
   if (phoneData.balance < amt) { showToast('Balansda mablag‘ yetarli emas!'); return; }
   const peer = onlinePeers.find(p => p.id === toId);
   if(!peer?.live)addBankTx(`O‘tkazma → ${peer ? peer.label.replace('🟢 ', '') : 'Talaba'}`, -amt);
   if (peer?.live && typeof mpState !== 'undefined' && mpState.ws?.readyState === 1) {
    mpState.ws.send(JSON.stringify({ type: 'bank_transfer', to: toId, amount: amt }));return;
   }
   showToast(`💸 ${amt.toLocaleString('uz-UZ')} so‘m o‘tkazildi!`);
   renderPhoneApp('bank');
  };
 } else if (app === 'taxi') {
  const keysList = typeof GLB_CAR_CATALOG !== 'undefined' ? Object.keys(GLB_CAR_CATALOG) : [];
  const carOpts = keysList.map(k => {
   const m = GLB_CAR_CATALOG[k];
   return `<option value="${k}">${safe(m.label)} · ${(m.price || 18000).toLocaleString('uz-UZ')} so‘m</option>`;
  }).join('');
  const destOpts = `<option value="-1">🚗 Yo‘l chekkasiga chaqirish (o‘zim haydayman)</option>` + zones.filter(z => !z[3]).map(z => `<option value="${zones.indexOf(z)}">📍 ${safe(z[2])}</option>`).join('');
  root.innerHTML = head('🚕 TOSHMI Taksi') + `
   <div class="card"><span class="muted">Balans: <b style="color:#caff42">${phoneData.balance.toLocaleString('uz-UZ')} so‘m</b> · 13 ta real 3D GLB mashina</span></div>
   <span class="muted">Avtomobil modelini tanlang</span>
   <select id="pTaxiCar">${carOpts}</select>
   <span class="muted">Qayerga yetkazish</span>
   <select id="pTaxiDest">${destOpts}</select>
   <button class="primary" id="pTaxiCall">🚕 Taksi chaqirish</button>`;
  document.getElementById('pTaxiCall').onclick = () => {
   const key = document.getElementById('pTaxiCar').value;
   const di = Number(document.getElementById('pTaxiDest').value);
   summonTaxi(key, di >= 0 ? zones[di] : null);
  };
 } else if (app === 'chat') {
  const mpBanner = (typeof mpState !== 'undefined' && mpState.connected)
   ? `<div class="card" style="border-color:#caff4266"><span style="color:#caff42;font-weight:800">🟢 JONLI CHAT · ${safe(mpState.room)} (${mpState.count} talaba)</span></div>`
   : `<div class="card"><span class="muted">Oflayn rejim · Onlayn chat uchun menyudan Multiplayer’ga kiring</span></div>`;
  const msgs = phoneData.chat.map(m => `<div class="msg ${m.me ? 'me' : ''}"><b>${safe(m.from)}</b><br>${safe(m.text)}</div>`).join('');
  root.innerHTML = head('💬 TDTU Chat') + mpBanner + `
   <div id="chatLog">${msgs}</div>
   <div class="p2p-row">
    <input id="pChatIn" placeholder="Xabar yozing...">
    <button class="primary" id="pChatSend">Yuborish</button>
   </div>`;
  const log = document.getElementById('chatLog');
  log.scrollTop = log.scrollHeight;
  const inpEl = document.getElementById('pChatIn');
  let typTimer = null;
  inpEl.oninput = () => {
   if (typeof mpSetTyping === 'function') {
    mpSetTyping(inpEl.value.trim().length > 0);
    clearTimeout(typTimer);
    typTimer = setTimeout(() => mpSetTyping(false), 3000);
   }
  };
  inpEl.onblur = () => { if (typeof mpSetTyping === 'function') mpSetTyping(false); };
  const send = () => {
   const txt = inpEl.value.trim();
   if (!txt) return;
   inpEl.value = '';
   if (typeof mpSendChat === 'function' && mpSendChat(txt)) return;
   phoneData.chat.push({ from: 'Siz', text: txt, me: true });
   const replies = [
    'Zo‘r! 1-korpus favvora oldida ko‘rishamiz.',
    'Tushunarli, hozir darsdan chiqib boraman!',
    'Shifokor stadionida futbol o‘ynaymizmi?',
    'Anatomiya darsiga kechikmang, 102-xonada!',
    '3-sonli TTJ oldida mashina kutib turibdi.',
   ];
   phoneData.chat.push({ from: 'Jasur (TDTU)', text: replies[phoneData.chat.length % replies.length], me: false });
   if (phoneData.chat.length > 35) phoneData.chat.splice(0, phoneData.chat.length - 35);
   savePhone();
   renderPhoneApp('chat');
  };
  document.getElementById('pChatSend').onclick = send;
  inpEl.onkeydown = e => { if (e.key === 'Enter') send(); };
 } else if (app === 'uni') {
  const list = SCHEDULE.map(([day, tm, room]) => `
   <div class="card"><b>${day} · ${tm}</b><br>${room}<button data-room="${room.slice(0, 3)}" style="margin-top:6px">📍 Yo‘lni ko‘rsatish</button></div>`).join('');
  root.innerHTML = head('🎓 TDTU Jadval') + `
   <div class="p2p-row" style="margin-bottom:6px;flex-wrap:wrap">
    <button id="pUniBell">🔔 Qo‘ng‘iroq</button>
    <button id="pUniAnat">🫀 102 Anatomiya</button>
    <button id="pUniQuiz">🧠 401 Zakovat</button>
   </div>
   <p class="muted">Toshkent davlat tibbiyot universiteti · 1-korpus</p>${list}`;
  document.getElementById('pUniBell').onclick = () => { if (typeof playSchoolBell === 'function') playSchoolBell(); showToast('🔔 TDTU dars qo‘ng‘irog‘i chalindi!'); };
  document.getElementById('pUniAnat').onclick = () => {
   destination = [15, -9.2, '102 · Anatomiya 3D Atlasi', 0]; route(); closePhone(); showToast('🫀 GPS: 102 · Anatomiya 3D Atlasi');
  };
  document.getElementById('pUniQuiz').onclick = () => {
   destination = [-15, -17.6, '401 · TDTU Zakovat', 3]; route(); closePhone(); showToast('🧠 GPS: 401 · TDTU Zakovat (4-qavat)');
  };
  for (const b of root.querySelectorAll('button[data-room]')) {
   b.onclick = () => {
    const target = zones.find(z => z[2].startsWith(b.dataset.room));
    if (target) { destination = target; route(); closePhone(); showToast('📍 GPS: ' + target[2]); }
   };
  }
 } else if (app === 'ach') {
  const code = (typeof prefs !== 'undefined' && prefs.lang) || 'uz';
  const list = typeof ACH_LIST !== 'undefined' ? ACH_LIST : [];
  const doneCnt = list.filter(a => achState.unlocked[a.id]).length;
  const pct = list.length ? Math.round((doneCnt / list.length) * 100) : 0;
  const cards = list.map(a => {
   const done = !!achState.unlocked[a.id];
   return `<div class="card" style="${done ? 'border-color:#caff4288;background:#caff4212' : 'opacity:.65'}"><b>${a.icon} ${a[code] || a.uz} ${done ? '✓' : '🔒'}</b><br><span class="muted">${a.desc}</span></div>`;
  }).join('');
  root.innerHTML = head('🏆 Yutuqlar') + `
   <div class="card">
    <div class="bc-top"><span>Jarayon</span><span style="color:#caff42;font-weight:800">${doneCnt}/${list.length} · ${pct}%</span></div>
    <div class="ach-bar"><div style="width:${pct}%"></div></div>
   </div>` + cards;
 } else if (app === 'gallery') {
  if (galleryPreviewIdx >= 0 && phoneData.photos[galleryPreviewIdx]) {
   const p = phoneData.photos[galleryPreviewIdx];
   root.innerHTML = head('🖼️ Surat ko‘rish') + `
    <div class="gal-preview">
     <img src="${p.url}">
     <p class="muted">${safe(p.place || 'TDTU')} · ${safe(p.time)}</p>
     <div class="p2p-row">
      <button class="primary" id="pGalDl">💾 Yuklash</button>
      <button id="pGalDel">🗑️ O‘chirish</button>
     </div>
     <button id="pGalBack">← Galereyaga qaytish</button>
    </div>`;
   document.getElementById('pGalDl').onclick = () => {
    const a = document.createElement('a'); a.download = 'Toshmi-' + p.time.replace(':', '') + '.jpg'; a.href = p.url; a.click();
   };
   document.getElementById('pGalDel').onclick = () => {
    phoneData.photos.splice(galleryPreviewIdx, 1);
    galleryPreviewIdx = -1;
    savePhone();
    showToast('Surat o‘chirildi');
    renderPhoneApp('gallery');
   };
   document.getElementById('pGalBack').onclick = () => { galleryPreviewIdx = -1; renderPhoneApp('gallery'); };
  } else {
   const items = phoneData.photos.length
    ? `<div class="gal-grid">${phoneData.photos.map((p, i) => `<div class="gal-item"><img src="${p.url}" data-view="${i}" title="Kattalashtirish"><span class="muted">${safe(p.time)}</span><div class="gal-acts"><button data-dl="${i}">💾</button><button data-del="${i}">🗑️</button></div></div>`).join('')}</div>`
    : '<div class="card"><p>Hozircha suratlar yo‘q. Kamera ilovasi yoki F5 orqali suratga oling.</p><button class="primary" id="pGoCam" style="margin-top:8px">📷 Kamerani ochish</button></div>';
   root.innerHTML = head(`🖼️ Galereya (${phoneData.photos.length})`) + items;
   const goCam = document.getElementById('pGoCam');
   if (goCam) goCam.onclick = () => renderPhoneApp('camera');
   for (const img of root.querySelectorAll('img[data-view]')) {
    img.onclick = () => { galleryPreviewIdx = Number(img.dataset.view); renderPhoneApp('gallery'); };
   }
   for (const b of root.querySelectorAll('button[data-dl]')) {
    b.onclick = () => {
     const p = phoneData.photos[Number(b.dataset.dl)];
     if (!p) return;
     const a = document.createElement('a'); a.download = 'Toshmi-' + p.time.replace(':', '') + '.jpg'; a.href = p.url; a.click();
    };
   }
   for (const b of root.querySelectorAll('button[data-del]')) {
    b.onclick = () => {
     phoneData.photos.splice(Number(b.dataset.del), 1);
     savePhone();
     renderPhoneApp('gallery');
    };
   }
  }
 }

 const homeBtn = document.getElementById('phoneHome');
 if (homeBtn) homeBtn.onclick = () => renderPhoneApp('home');
}

// ============================================================================
// 7. PROCEDURAL AUDIO EXTRAS (HORN, CLICK, TRAFFIC HUM, PEOPLE MURMUR)
// ============================================================================
let trafficGain = null, crowdGain = null;
function initCityAudio() {
 if (!listener || trafficGain) return;
 const ac = listener;
 const buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
 const d = buf.getChannelData(0);
 for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
 function band(freq, q) {
  const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  src.buffer = buf; src.loop = true; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0;
  src.connect(f).connect(g).connect(cinema.output(ac)); src.start();
  return g.gain;
 }
 trafficGain = band(180, 1.2);
 crowdGain = band(920, 2.2);
}

function playClickSound(freq = 440, dur = .12) {
 if (!listener || !prefs.sound || !(prefs.volume ?? 80)) return;
 const ac = listener, osc = ac.createOscillator(), g = ac.createGain(), now = ac.currentTime;
 osc.type = 'sawtooth'; osc.frequency.setValueAtTime(freq, now);
 const v = .08 * ((prefs.volume ?? 80) / 100);
 g.gain.setValueAtTime(v, now); g.gain.exponentialRampToValueAtTime(.0001, now + dur);
 osc.connect(g).connect(cinema.output(ac)); osc.start(); osc.stop(now + dur);
}

// ============================================================================
// 8. INTERACTION, DRIVING, TRAFFIC & ATMOSPHERE UPDATE LOOP
// ============================================================================
function cityPlayBlocked(x, z) {
 if (cityState.interior) {
  return Math.abs(x - 1600) > 5.4 || Math.abs(z) > 4.4;
 }
 return false;
}

function nearestParkedCar(){
 let best=null,range=4.2
 for(const c of cityVehicles){
  const dist=Math.hypot(pos.x-c.mesh.position.x,pos.z-c.mesh.position.z)
  if(dist<range){range=dist;best=c}
 }
 return best
}
function cityPlayInteract(transportOnly=false) {
 // 0. Live Foye E'LONLAR notice board, 102 3D Anatomy Atlas & 401 TDTU Zakovat / Blackboard
 if (level === 0 && Math.hypot(pos.x + 7.2, pos.z + 3.14) < 3.0 && typeof openNoticeBoardModal === 'function') {
  openNoticeBoardModal();
  return true;
 }
 if (level === 0 && Math.hypot(pos.x - 15, pos.z + 9.2) < 3.8 && typeof anatomyAtlas !== 'undefined') {
  anatomyAtlas.open();
  return true;
 }
 if (level === 3 && Math.hypot(pos.x + 15, pos.z + 18.0) < 5.0 && typeof zakovat !== 'undefined') {
  zakovat.open();
  return true;
 }

 // 1. Inside an interior: exit or buy at counter
 if (cityState.interior) {
  if (pos.z > 2.2 && Math.abs(pos.x - 1600) < 2.2) { exitInterior(); return true; }
  if (pos.z < -1.2 && Math.abs(pos.x - 1600) < 3.0) {
   const s = cityState.interior;
   if(['market','dorixona','kafe'].includes(s.id)){cityLife.shop(s.id==='dorixona'?'pharmacy':s.id==='kafe'?'food':'market');return true}
   if (s.price > 0) {
    if (phoneData.balance < s.price) { showToast('Mablag‘ yetarli emas!'); return true; }
    addBankTx(s.name + ' · ' + s.item, -s.price);
    showToast(s.item + ' sotib olindi (-' + s.price.toLocaleString('uz-UZ') + ' so‘m)');
   } else {
    showToast(s.id==='clinic'?'Qabulxona ochiq • 08:00–17:00':'3-sonli TTJ xonasida dam oldingiz!');
   }
   return true;
  }
  return false;
 }

 // 2. Exit current vehicle or bus
 if (cityState.busRide) {
  cityLife.disembark();return true;
 }
 if (cityState.vehicle) {
  const v = cityState.vehicle;
  if (v.glbKey && typeof mpState !== 'undefined' && mpState.connected && mpState.ws?.readyState === 1) {
   mpState.ws.send(JSON.stringify({ type: 'car_exit', carId: v.id }));
  }
  cityState.vehicle = null;
  cityState.seatIndex = -1;
  cityState.speed = 0;
  pos.set(v.x + Math.cos(v.yaw) * 2.4, 1.72, v.z - Math.sin(v.yaw) * 2.4);
  showToast(v.spec.label + ' dan tushdingiz');
  return true;
 }

 // 3. Enter a shop / dorm interior
 if (!level) {
  const door = !transportOnly&&enterableDoors.find(d => Math.hypot(pos.x - d.doorX, pos.z - d.doorZ) < 2.6);
  if (door) { enterInterior(door); return true; }
 }

 // 4. Board nearby bus
 if (!level) {
  const bus = cityBuses.find(b => cityLife.atStop(b)>=0 && Math.hypot(pos.x - b.mesh.position.x, pos.z - b.mesh.position.z) < 7.5);
  if (bus && !(transportOnly&&nearestParkedCar())) {
   cityState.busRide = bus;cityLife.board();
   seated = false;
   showToast(bus.label + ' ga chiqdingiz (tushish: F yoki E)');
   return true;
  }
 }

 // 5. Enter nearby parked/summoned/GLB vehicle (up to 4 students in 1 car!)
 if (!level) {
  const v = nearestParkedCar();
  if (v) {
   if (v.locked && (!mpState?.connected || (v.owner && v.owner !== mpState.id))) {
    showToast(`🔒 ${v.spec.label} qulflangan!`);
    return true;
   }
   if (v.glbKey && typeof mpState !== 'undefined' && mpState.connected && mpState.ws?.readyState === 1) {
    showToast(v.spec.label+' · Ulanmoqda…')
    mpState.ws.send(JSON.stringify({ type: 'car_enter', carId: v.id }));
    return true;
   }
   cityState.vehicle = v;
   if(v.glbKey)account.car(v.glbKey,v.spec?.label)
   cityState.seatIndex = 0;
   cityState.speed = 0;
   cityState.steer = 0;
   cityState.carCamYaw = 0;
   cityState.carCamPitch = .22;
   cityState.carCamIdle = 0;
   seated = false;
   if (v.glbKey && typeof loadRealGLBForCar === 'function') loadRealGLBForCar(v, true);
   if (typeof unlockAch === 'function') unlockAch('driver');
   showToast(v.spec.label + ' boshqaruvidasiz (Sichqoncha: 360° qarash · V: kamera · K: qulflash · F: tushish)');
   return true;
  }
 }
 return false;
}

function cityPlayKey(e) {
 if ((e.code === 'F7' || e.key === 'F7' || e.code === 'KeyB') && !e.repeat && !ride && !liftMenu) {
  e.preventDefault();
  if (cityState.interior) { showToast('Dron kamerasi faqat ochiq havoda ishlaydi'); return true; }
  cityState.drone = !cityState.drone;
  if (cityState.drone) {
   cityState.dronePos = new T.Vector3(pos.x, Math.max(pos.y + 18, 22), pos.z + 10);
   cityState.droneVel = new T.Vector3();
   pitch = -.38;
   cam.position.copy(cityState.dronePos);
   cam.rotation.set(pitch, yaw, 0, 'YXZ');
   showToast('Dron kamerasi yoqildi (WASD · Space ↑ · C ↓ · Shift tez · B chiqish)');
  } else {
   pitch = 0;
   showToast('Dron kamerasi yopildi');
  }
  return true;
 }
 if (e.code === 'KeyP' && !e.repeat && !ride && !liftMenu) {
  e.preventDefault();
  if (mobile.open) closePhone();
  else openPhone('home');
  return true;
 }
 if (e.code === 'KeyT' && !e.repeat && !ride && !liftMenu) {
  e.preventDefault();
  openPhone('chat');
  setTimeout(() => document.getElementById('pChatIn')?.focus(), 40);
  return true;
 }
 if (e.code === 'Tab' && !e.repeat && !ride && !liftMenu) {
  e.preventDefault();
  if (typeof toggleTabBoard === 'function') toggleTabBoard();
  return true;
 }
 if (e.code === 'KeyG' && !e.repeat && !ride && !liftMenu) {
  e.preventDefault();
  if (typeof toggleEmoteMenu === 'function') toggleEmoteMenu();
  return true;
 }
 if (e.code === 'KeyN' && !e.repeat && !ride && !liftMenu) {
  e.preventDefault();
  radioPTT.press();
  return true;
 }
 if (e.code === 'KeyK' && !e.repeat && !ride && !liftMenu) {
  if (typeof toggleNearestCarLock === 'function' && toggleNearestCarLock()) return true;
 }
 if (e.code === 'KeyH' && cityState.vehicle && !cityState.vehicle.spec.twoWheel) {
  playClickSound(380, .22);
  playClickSound(480, .22);
  return true;
 }
 return false;
}

function cityPlayHint() {
 if (cityState.interior) {
  if (pos.z > 2.2 && Math.abs(pos.x - 1600) < 2.2) return 'E · Ko‘chaga chiqish';
  if (pos.z < -1.2 && Math.abs(pos.x - 1600) < 3.0) return 'E · ' + cityState.interior.item + (cityState.interior.price ? ' (' + cityState.interior.price.toLocaleString('uz-UZ') + ' so‘m)' : '');
  return '';
 }
 if (cityState.busRide) return 'F · Bekatda tushish　T · Bekat tanlash';
 if (cityState.vehicle) return '';
 if (level === 0 && Math.hypot(pos.x + 7.2, pos.z + 3.14) < 3.0) return 'E · Foye E’lonlar taxtasi (jonli)';
 if (level === 0 && Math.hypot(pos.x - 15, pos.z + 9.2) < 3.8) return 'E · 102 Anatomiya 3D Atlasi (Yurak / Skelet)';
 if (level === 3 && Math.hypot(pos.x + 15, pos.z + 18.0) < 5.0) return 'E · 401 TDTU Zakovat Viktorina / Doska';
 if (!level) {
  const door = enterableDoors.find(d => Math.hypot(pos.x - d.doorX, pos.z - d.doorZ) < 2.6);
  if (door) return 'E · ' + door.name + ' ichiga kirish';
  const bus = cityBuses.find(b => cityLife.atStop(b)>=0 && Math.hypot(pos.x - b.mesh.position.x, pos.z - b.mesh.position.z) < 7.5);
  if (bus&&!nearestParkedCar()) return 'E · ' + bus.label + ' ga chiqish';
  const v = nearestParkedCar();
  if (v) {
   const occ = typeof getCarOccupiedCount === 'function' && v.glbKey ? ` (${occCount(v)}/4)` : '';
   const lk = v.locked ? ' 🔒' : '';
   return `F · ${v.spec.label}${occ}${lk}` + (v.spec.twoWheel ? ' minish' : ' haydash · K qulflash');
  }
 }
 return '';
}
function occCount(v) { return v.seats ? v.seats.filter(Boolean).length : 0; }

function moveAlongRoad(item, dt, stopAtRed) {
 const a = item.pts[item.seg], b = item.pts[item.seg + 1];
 if (!a || !b) return;
 const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.max(.1, Math.hypot(dx, dz));
 const x = a[0] + dx * item.t, z = a[1] + dz * item.t;
 const emergency=cityLife.ambulance
 const yieldNow=emergency&&item.mesh.position.distanceToSquared(emergency.position)<20**2
 item.pull=T.MathUtils.damp(item.pull||0,yieldNow?1:0,2,dt)
 let spd = item.speed*(streetLife.rush?.66:1)*(1-item.pull*.9)
 const front=trafficCars.some(c=>{
  if(!streetLife.rush&&trafficCars.indexOf(c)>=8)return false
  if(c===item||c.roadIndex!==item.roadIndex||c.dir!==item.dir)return false
  const gap=(c.seg+c.t-item.seg-item.t)*item.dir
  return gap>0&&gap*len<7
 })
 if(front)spd=0;
 if (stopAtRed) {
  for (const sig of trafficSignals) {
   const phase = (cityState.trafficPhase + sig.offset) % 16;
   if ((phase < 9 || phase >= 14.5) && Math.hypot(sig.x - x, sig.z - z) < 11) { spd = 0; break; }
  }
 }
 item.t += (spd * dt / len) * item.dir;
 if (item.t >= 1) {
  item.t = 0; item.seg++;
  if (item.seg >= item.pts.length - 1) { item.seg = item.pts.length - 2; item.t = 1; item.dir = -1; }
 } else if (item.t <= 0) {
  item.t = 1; item.seg--;
  if (item.seg < 0) { item.seg = 0; item.t = 0; item.dir = 1; }
 }
 item.currentSpeed=spd;
 const start=item.pts[item.seg],end=item.pts[item.seg+1]
 const nx=start[0]+(end[0]-start[0])*item.t,nz=start[1]+(end[1]-start[1])*item.t;
 const heading = Math.atan2(dx * item.dir, dz * item.dir);
 // Right-hand lane offset
 const lane = 2.1+(item.pull||0)*1.15;
 item.mesh.position.set(nx - Math.cos(heading) * lane, 0, nz + Math.sin(heading) * lane);
 item.mesh.rotation.y = heading;
 for(const pivot of item.mesh.children[0].children.slice(1)){
  if(pivot.children[0])pivot.children[0].rotation.x+=spd*dt/pivot.position.y
 }
}

function updateCityPlay(t, dt, light) {
 if (!cityState.ready) return;
 initCityAudio();

 // 1. Traffic light cycle + distance culling for 60 FPS
 cityState.trafficPhase = t;
 const cx = cam.position.x, cz = cam.position.z, cullD2 = 115 * 115, carCullD2 = 95 * 95;
 for (const sig of trafficSignals) {
  const near = (sig.x - cx) ** 2 + (sig.z - cz) ** 2 < cullD2;
  if (sig.group) sig.group.visible = near;
  if (!near) continue;
  const p = (t + sig.offset) % 16;
  sig.red.visible = p < 7;
  sig.yel.visible = (p >= 7 && p < 9) || (p >= 14.5);
  sig.grn.visible = p >= 9 && p < 14.5;
 }

 // 2. Night city lamps & car headlights + distance culling
 const nightOn = light < .55;
 for (const l of nightCityLamps) {
  l.visible = nightOn && (l.position.x - cx) ** 2 + (l.position.z - cz) ** 2 < cullD2;
 }
 for (const d of enterableDoors) {
  const near = (d.doorX - cx) ** 2 + (d.doorZ - cz) ** 2 < cullD2;
  if (d.ring) d.ring.visible = near;
  if (d.signMesh) d.signMesh.visible = near;
 }

 // Populate long streets with instances of the streamed vehicle models (skip ultra-heavy 336k-tri Traverse for 60 FPS traffic).
 if(trafficCars.length<(streetLife.rush?12:8)){
  const source=cityVehicles.find(v=>v.bodyRig&&!v.usedInTraffic&&v.glbKey!=='traverse')
  if(source){
   source.usedInTraffic=true
   const i=trafficCars.length,pts=D.roads.filter(([p,w])=>w>=7&&p.length>3)
    .sort((a,b)=>b[0].length-a[0].length)[i%4][0].map(p=>fromCity(...p))
   const mesh=new T.Group(),body=source.bodyRig.clone()
   body.visible=true
   mesh.add(body);scene.add(mesh)
   trafficCars.push({mesh,pts,roadIndex:i%4,t:.42,dir:i>=8||i<4?1:-1,seg:Math.floor((pts.length-1)*(i>=8?.06:i<4?.28:.76)),speed:7+i*.65})
  }
 }
 streetLife.tick(t)
 // 3. Move traffic & buses (with distance culling)
 for (const c of trafficCars) {
  if(!streetLife.rush&&trafficCars.indexOf(c)>=8){c.mesh.visible=false;continue}
  if(!transit.hit(c.mesh.position.x,c.mesh.position.z,3))moveAlongRoad(c, dt, true);
  const near = (c.mesh.position.x - cx) ** 2 + (c.mesh.position.z - cz) ** 2 < cullD2;
  c.mesh.visible = near;
  streetLife.beams(c,near&&nightOn&&cityLife.opts.beams&&quality.value!=="0.75");
  if (near && c.mesh.userData?.headlights) for (const hl of c.mesh.userData.headlights) hl.visible = nightOn;
 }
 for (const b of cityBuses) {
  transit.update(b,dt);streetLife.doors(b,dt);
  const near = b === cityState.busRide || (b.mesh.position.x - cx) ** 2 + (b.mesh.position.z - cz) ** 2 < cullD2;
  b.mesh.visible = near;
  if (near && b.mesh.userData?.headlights) for (const hl of b.mesh.userData.headlights) hl.visible = nightOn;
 }
 for (const v of cityVehicles) {
  const near = v === cityState.vehicle || (v.x - cx) ** 2 + (v.z - cz) ** 2 < carCullD2;
  v.mesh.visible = near;
  if (near && v.mesh.userData?.headlights) for (const hl of v.mesh.userData.headlights) hl.visible = nightOn;
 }

 // 4. Wet asphalt after rain
 if (prefs.weather === 'rain'||cityLife.rain) cityState.wetness = Math.min(1, cityState.wetness + dt * .45);
 else cityState.wetness = Math.max(0, cityState.wetness - dt * .022);
 if (typeof urbanGround !== 'undefined' && urbanGround?.material) {
  urbanGround.material.roughness = .91 - cityState.wetness * .68;
  urbanGround.material.metalness = cityState.wetness * .28;
 }

 // 5. Drone camera, vehicle driving (driver or 2-4 passenger), or bus riding
 if (typeof updateFootball === 'function') updateFootball(dt);
 if (typeof updateGLBCarsAndAudio === 'function') updateGLBCarsAndAudio(t, dt);
 const vHud = document.getElementById('vehicleHud');
 if (active && !large && !mobile.open && cityState.drone && cityState.dronePos) {
  const spd = (keys.ShiftLeft || keys.ShiftRight) ? 46 : 20;
  const fwd = (keys.KeyS ? 1 : 0) - (keys.KeyW ? 1 : 0);
  const str = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
  const vert = (keys.Space ? 1 : 0) - ((keys.KeyC || keys.ControlLeft) ? 1 : 0);
  const target = new T.Vector3(str, 0, fwd);
  if (target.lengthSq() > 0) target.normalize().applyAxisAngle(new T.Vector3(0, 1, 0), yaw).multiplyScalar(spd);
  target.y = vert * (spd * .7);
  const k = Math.min(1, dt * 6.5);
  cityState.droneVel.lerp(target, k);
  cityState.dronePos.addScaledVector(cityState.droneVel, dt);
  cityState.dronePos.y = T.MathUtils.clamp(cityState.dronePos.y, 2.5, 165);
  cam.position.copy(cityState.dronePos);
  cam.rotation.set(pitch, yaw, 0, 'YXZ');
  if (vHud) {
   vHud.hidden = false;
   vHud.innerHTML = `<div class="vname">DRON KAMERA · TDTU</div><div class="spd">${Math.round(cityState.dronePos.y)}<small>m balandlik</small></div><div class="vhint">WASD · Space ↑ · C ↓ · Shift tez · F5 surat · F7 chiqish</div>`;
  }
 } else if (active && !large && !mobile.open && cityState.busRide) {
  const b = cityState.busRide;
  pos.set(b.mesh.position.x, 2.35, b.mesh.position.z);
  const orbitYaw = b.mesh.rotation.y + cityState.carCamYaw;
  const dist = 11.5;
  const h = 3.2 + Math.sin(cityState.carCamPitch) * 4.5;
  cam.position.set(
   b.mesh.position.x - Math.sin(orbitYaw) * dist * Math.cos(cityState.carCamPitch * .5),
   Math.max(1.8, h),
   b.mesh.position.z - Math.cos(orbitYaw) * dist * Math.cos(cityState.carCamPitch * .5)
  );
  cam.lookAt(b.mesh.position.x, 2.1, b.mesh.position.z);cityLife.seatCamera(b,dt);
  if (vHud) {
   vHud.hidden = false;
   vHud.innerHTML = `<div class="vname">${b.label}</div><div class="spd">${Math.round(b.speed*3.6)}<small>km/h</small></div><div class="vhint">T · Bekat tanlash　F · Tushish</div>`;
  }
 } else if (active && !large && !mobile.open && !campus.dlg.open && cityState.vehicle) {
  const v = cityState.vehicle;
  const isDriver = cityState.seatIndex <= 0;
  if (isDriver) {
   const ti = window.touchInput;
   const accel = ((keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0)) || (ti ? ti.gas : 0);
   const turn = ((keys.KeyA ? 1 : 0) - (keys.KeyD ? 1 : 0)) || (ti ? ti.steer : 0);
   cityPlus.drive(v,dt,accel,turn);
   v.speed = cityState.speed; v.steer = cityState.steer;

   if (v.glbKey && typeof mpState !== 'undefined' && mpState.connected && mpState.ws?.readyState === 1 && t - cityState.lastCarSync > .075) {
    cityState.lastCarSync = t;
    mpState.ws.send(JSON.stringify({ type: 'car_drive', carId: v.id, x: +v.x.toFixed(3), z: +v.z.toFixed(3), yaw: +v.yaw.toFixed(3), speed: +v.speed.toFixed(2), steer: +v.steer.toFixed(2) }));
   }
  }
  pos.set(v.x, v.spec.twoWheel ? 1.65 : 1.55, v.z);
  cityState.carCamIdle += dt;
  // Gentle auto-recenter only while driving forward after 3s of no mouse movement (never fights active mouse look!)
  if (isDriver && cityState.carCamIdle > 3.0 && cityState.speed > 2.5) {
   cityState.carCamYaw = T.MathUtils.damp(cityState.carCamYaw, 0, 2.2, dt);
   cityState.carCamPitch = T.MathUtils.damp(cityState.carCamPitch, .22, 2.0, dt);
  }
  {
   // 3rd-person 360° free-orbit mouse camera around vehicle!
   const orbitYaw = v.yaw + cityState.carCamYaw;
   const dist = v.spec.twoWheel ? 3.8 : 6.8;
   const horiz = dist * Math.cos(cityState.carCamPitch);
   const height = Math.max(.9, (v.spec.twoWheel ? 1.35 : 1.45) + dist * Math.sin(cityState.carCamPitch));
   cam.position.lerp(new T.Vector3(v.x - Math.sin(orbitYaw)*horiz,height,v.z - Math.cos(orbitYaw)*horiz),cam.position.distanceTo(v.mesh.position)>13?1:1-Math.exp(-12*dt));
   cam.lookAt(v.x, v.spec.twoWheel ? 1.25 : 1.32, v.z);
  }
  if (vHud) {
   vHud.hidden = false;
   const kmh = Math.round(Math.abs(v.speed || cityState.speed) * 3.6);
   const occ = v.glbKey ? Math.max(1, occCount(v)) : 1;
   const seatInfo = v.glbKey ? (isDriver ? ` · ${occ}/4 ${v.locked ? '🔒' : '🔓'}` : ` · Yo‘lovchi (${cityState.seatIndex + 1}/4)`) : '';
   vHud.innerHTML = `<div class="vname">${v.spec.label}${seatInfo}</div><div class="spd">${kmh}<small>km/h</small></div><div class="vhint">${isDriver ? 'WASD · Space · K qulf · ' : ''}Sichqoncha 360° · V kamera · F tushish</div><div class="vhint">${cityPlus.dashboard()}</div>`;
  }
 } else if (vHud) {
  vHud.hidden = true;
 }

 // 6. Master volume & city ambient audio (traffic + crowd)
 const vol = active && prefs.sound ? (prefs.volume ?? 80) / 100 : 0;
 if (trafficGain) {
  const engineBoost = cityState.vehicle && !cityState.vehicle.spec.twoWheel ? .03 + Math.abs(cityState.speed) * .002 : 0;
  const outdoor = pos.z > 55 ? .025 : .008;
  trafficGain.value = vol * (cityState.interior ? .004 : outdoor + engineBoost);
 }
 if (crowdGain) {
  const nearCampus = Math.abs(pos.x) < 42 && pos.z > -45 && pos.z < 64;
  crowdGain.value = vol * (nearCampus ? .016 : .004);
 }
}

function initCityPlay() {
 if (cityState.ready) return;
 initVehicleAssets();
 setupAAAUI();
 if (typeof setupMultiplayerUI === 'function') setupMultiplayerUI();
 if (typeof initFeatures === 'function') initFeatures();
 if (typeof initCampusAddons === 'function') initCampusAddons();
 buildTrafficAndCrosswalks();
 buildTrafficVehicles();
 spawnParkedVehicles();
 buildShopsAndInteriors();
 if (typeof query !== 'undefined' && query.oninput) query.oninput();
 applyCitySettings();
 cityState.ready = true;
}
