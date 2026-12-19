// TOSHMI CITY — Secure Real-Time Student Multiplayer, Live 3D Boards, Tab List, Emotes & WebRTC Proximity Voice
const mpState = {
 ws: null,
 connected: false,
 id: null,
 room: 'TDTU-Asosiy',
 password: '',
 name: 'Talaba',
 gender: 'male',
 faculty: 'Davolash',
 course: '1-kurs',
 coat: 'white',
 hair: 'black',
 glasses: false,
 steth: true,
 count: 1,
 ping: 0,
 pingSentAt: 0,
 players: new Map(), // id -> { state, target, targetYaw, group, limbs, shadowMesh, tag, phase, emoteUntil, talkingUntil }
 notices: [{ author: 'TDTU Talabalar kengashi', text: 'Xush kelibsiz! 401-xonada ochiq muhokama va 201-xonada kutubxona ishlamoqda.', time: '09:00' }],
 blackboard: { title: '401 · MA’RUZA ZALI', body: 'Toshkent davlat tibbiyot universiteti\nTalabalar jonli doskasi — yozish uchun E bosing', author: 'TDTU', time: '09:00' },
 lastSent: 0,
 lastPosKey: '',
 voiceOn: false,
 localStream: null,
 voiceCtx: null,
 voiceProc: null,
 voiceSrc: null,
 voicePeers: new Map(), // id -> { ac, gain, nextTime }
 peers: new Map(),
 pendingInvite: null,
};

const MP_FAC_COLORS = {
 Davolash: '#0ea5e9',
 Pediatriya: '#22c55e',
 Stomatologiya: '#a855f7',
 Farmatsiya: '#f59e0b',
 'Tibbiy profilaktika': '#ef4444',
};
const MP_COATS = { white: 0xf1f4f7, blue: 0x2b7cb3, navy: 0x1d344c, green: 0x1f855b };
const MP_HAIRS = { black: 0x1c1816, brown: 0x5c3a21, blonde: 0xc29b57 };
const MP_EMOTES = [
 ...'😃 Xursand|😁 Tabassum|😂 Kulgi|🤔 O‘y|😴 Uyqu|🥳 Bayram|😮 Hayrat|😢 Xafa|🫡 Hurmat|👌 Zo‘r|🤝 Kelishdik|🫶 Mehr|🎉 Tabrik|💪 Kuch|🏆 G‘alaba|🌷 Gul|🩺 Tibbiyot|🕺 Raqs|🤗 Quchoq|🙏 Rahmat|✌️ Tinchlik|💡 Fikr|⚽ Futbol|🚕 Taksi|🍕 Tamaddi|🎶 Musiqa|🎓 Bitiruv|🚌 Avtobus|❤️ Yurak|🤫 Sokin'.split('|').map(v=>v.split(' ')),
 ['👋', 'Salom'],
 ['👏', 'Qarsak'],
 ['👍', 'Zo‘r'],
 ['📚', 'O‘qish'],
 ['☕', 'Kofe'],
 ['📸', 'Surat'],
];

function esc(s) {
 return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

try {
 const saved = JSON.parse(gameStore.toshmi_mp || 'null');
 if (saved) {
  Object.assign(mpState, {
   name: saved.name || 'Talaba',
   gender: saved.gender === 'female' ? 'female' : 'male',
   faculty: MP_FAC_COLORS[saved.faculty] ? saved.faculty : 'Davolash',
   course: saved.course && saved.course !== 'O‘qituvchi' ? saved.course : '1-kurs',
   coat: MP_COATS[saved.coat] ? saved.coat : 'white',
   hair: MP_HAIRS[saved.hair] ? saved.hair : 'black',
   glasses: !!saved.glasses,
   steth: saved.steth !== false,
   room: saved.room || 'TDTU-Asosiy',
  });
 }
} catch {}

function mpServerUrl() {
 if (location.protocol === 'file:') return 'wss://toshmi-city.onrender.com/ws';
 const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
 return proto + '//' + location.host + '/ws';
}

function currentZoneLabel() {
 if (typeof cityState !== 'undefined' && cityState.interior) return cityState.interior.name;
 if (typeof level !== 'undefined' && level > 0) return '1-korpus · ' + (level + 1) + '-qavat';
 if (typeof zones !== 'undefined' && typeof pos !== 'undefined') {
  const z = zones.reduce((a, b) => Math.hypot(pos.x - b[0], pos.z - b[1]) < Math.hypot(pos.x - a[0], pos.z - a[1]) ? b : a);
  return z ? z[2] : 'Kampus';
 }
 return 'Favvora';
}

// ============================================================================
// 1. LIVE 3D NOTICE BOARD (FOYE E'LONLAR) & 401 BLACKBOARD
// ============================================================================
let liveNoticeCanvas = null, liveNoticeTex = null;
let liveBoardCanvas = null, liveBoardTex = null;

function initLive3DBoards() {
 if (liveNoticeTex) return;
 // Foye live E'LONLAR board mounted flush on the navy frame at (-7.62, 1.84, -3.14)
 liveNoticeCanvas = document.createElement('canvas');
 liveNoticeCanvas.width = 768; liveNoticeCanvas.height = 384;
 liveNoticeTex = new T.CanvasTexture(liveNoticeCanvas);
 liveNoticeTex.colorSpace = T.SRGBColorSpace;
 const nMesh = new T.Mesh(new T.PlaneGeometry(3.85, 1.38), new T.MeshBasicMaterial({ map: liveNoticeTex }));
 nMesh.position.set(-7.61, 1.82, -3.14);
 nMesh.rotation.y = Math.PI / 2;
 scene.add(nMesh);

 // 401 Ma'ruza zali live blackboard mounted on front screen (-15, 12.67, -19.44)
 liveBoardCanvas = document.createElement('canvas');
 liveBoardCanvas.width = 1024; liveBoardCanvas.height = 256;
 liveBoardTex = new T.CanvasTexture(liveBoardCanvas);
 liveBoardTex.colorSpace = T.SRGBColorSpace;
 const bMesh = new T.Mesh(new T.PlaneGeometry(7.5, 1.72), new T.MeshBasicMaterial({ map: liveBoardTex }));
 bMesh.position.set(-15, 12.67, -19.44);
 scene.add(bMesh);

 redrawLiveNoticeBoard();
 redrawLiveBlackboard();
}

function redrawLiveNoticeBoard() {
 if (!liveNoticeCanvas || !liveNoticeTex) return;
 const c = liveNoticeCanvas.getContext('2d');
 c.fillStyle = '#0e2c48'; c.fillRect(0, 0, 768, 384);
 c.fillStyle = '#caff42'; c.fillRect(0, 0, 768, 48);
 c.fillStyle = '#091f33'; c.font = '900 26px Arial'; c.textAlign = 'left'; c.textBaseline = 'middle';
 c.fillText('TDTU · JONLI E’LONLAR TAXTASI  [ E — YOZISH ]', 22, 25);
 let y = 76;
 for (const n of mpState.notices.slice(0, 4)) {
  c.fillStyle = '#153a5c'; c.fillRect(18, y - 16, 732, 66);
  c.fillStyle = '#caff42'; c.font = '700 18px Arial';
  c.fillText(`${n.author}  ·  ${n.time}`, 32, y + 2);
  c.fillStyle = '#f2f8fc'; c.font = '600 20px Arial';
  c.fillText(n.text.slice(0, 68), 32, y + 30, 704);
  y += 76;
 }
 liveNoticeTex.needsUpdate = true;
}

function redrawLiveBlackboard() {
 if (!liveBoardCanvas || !liveBoardTex) return;
 const c = liveBoardCanvas.getContext('2d');
 c.fillStyle = '#143c37'; c.fillRect(0, 0, 1024, 256);
 c.strokeStyle = '#c9a66b'; c.lineWidth = 10; c.strokeRect(5, 5, 1014, 246);
 const bb = mpState.blackboard || {};
 c.fillStyle = '#d4ff61'; c.font = '900 34px Arial'; c.textAlign = 'center'; c.textBaseline = 'top';
 c.fillText(bb.title || '401 · MA’RUZA ZALI', 512, 22, 950);
 c.fillStyle = '#f4faf8'; c.font = '600 24px Arial';
 const lines = String(bb.body || '').split('\n').slice(0, 4);
 lines.forEach((ln, i) => c.fillText(ln, 512, 76 + i * 36, 940));
 c.fillStyle = '#9fd3c8'; c.font = '600 18px Arial'; c.textAlign = 'right';
 c.fillText(`${bb.author || 'TDTU'}  ·  ${bb.time || ''}`, 984, 220);
 liveBoardTex.needsUpdate = true;
}

function openNoticeBoardModal() {
 keys = {};
 if (!boardModal.open) boardModal.showModal();
 if (document.pointerLockElement) document.exitPointerLock?.();
 renderNoticeModalList();
}

function renderNoticeModalList() {
 const el = document.getElementById('noticeList');
 if (!el) return;
 el.innerHTML = mpState.notices.map(n =>
  `<div class="notice-card"><b>${esc(n.text)}</b><small>${esc(n.author)} · ${esc(n.time)}</small></div>`
 ).join('') || '<div class="notice-card"><small>Hozircha e’lonlar yo‘q.</small></div>';
}

function openBlackboardModal() {
 keys = {};
 const ti = document.getElementById('bbTitle'), bi = document.getElementById('bbBody');
 if (ti) ti.value = mpState.blackboard.title || '';
 if (bi) bi.value = mpState.blackboard.body || '';
 if (!blackboardModal.open) blackboardModal.showModal();
 if (document.pointerLockElement) document.exitPointerLock?.();
}

// ============================================================================
// 2. 3D REMOTE AVATARS (COAT, HAIR, GLASSES, STETHOSCOPE, NAMETAG, TYPING)
// ============================================================================
function makeNameSprite(p, emote = '') {
 const c = document.createElement('canvas');
 c.width = 512; c.height = 148;
 const ctx = c.getContext('2d');
 ctx.clearRect(0, 0, 512, 148);
 const prefix = p.voice ? '🎙️ ' : p.typing ? '💬 ... ' : emote ? emote + ' ' : '';
 const line1 = prefix + p.name+(p.id?'  #'+String(p.accountId||p.id).slice(0,6):'');
 const line2 = p.faculty+' · '+p.course+' · Daraja '+(p.rank||1);
 ctx.font = '800 32px Arial';
 const w1 = ctx.measureText(line1).width;
 ctx.font = '700 22px Arial';
 const w2 = ctx.measureText(line2).width;
 const w = Math.min(490, Math.max(w1, w2) + 46);
 const accent = MP_FAC_COLORS[p.faculty] || '#38bdf8';

 ctx.fillStyle = 'rgba(8, 24, 40, 0.90)';
 ctx.beginPath(); ctx.roundRect(256 - w / 2, 18, w, 96, 22); ctx.fill();
 ctx.strokeStyle = emote || p.voice ? '#caff42' : accent;
 ctx.lineWidth = 4; ctx.stroke();

 ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
 ctx.fillStyle = '#ffffff'; ctx.font = '800 31px Arial';
 ctx.fillText(line1, 256, 52, 460);
 ctx.fillStyle = accent; ctx.font = '700 21px Arial';
 ctx.fillText(line2, 256, 86, 460);

 const tx = new T.CanvasTexture(c);
 tx.colorSpace = T.SRGBColorSpace;
 const sp = new T.Sprite(new T.SpriteMaterial({ map: tx, transparent: true, depthTest: false }));
 sp.scale.set(2.45, .71, 1);
 sp.position.set(0, 2.22, 0);
 return sp;
}

function refreshAvatarTag(entry, emote = '') {
 if (!entry) return;
 if (entry.tag) {
  entry.group.remove(entry.tag);
  entry.tag.material.map?.dispose?.();
  entry.tag.material.dispose?.();
 }
 entry.tag = makeNameSprite(entry.state, emote);
 entry.group.add(entry.tag);
}

let _mpAvatarGeos = null;
function getMpAvatarGeos() {
 if (_mpAvatarGeos) return _mpAvatarGeos;
 const malePts = [[.66, .002], [.66, .206], [.84, .192], [1.06, .172], [1.26, .204], [1.37, .224], [1.42, .182], [1.46, .082], [1.46, .001]];
 const femalePts = [[.64, .002], [.64, .225], [.82, .198], [1.06, .148], [1.24, .182], [1.35, .192], [1.41, .155], [1.45, .074], [1.45, .001]];
 const maleTorso = new T.LatheGeometry(malePts.map(([y, r]) => new T.Vector2(r, y)), 22, Math.PI, Math.PI * 2);
 maleTorso.computeVertexNormals();
 const femaleTorso = new T.LatheGeometry(femalePts.map(([y, r]) => new T.Vector2(r, y)), 22, Math.PI, Math.PI * 2);
 femaleTorso.computeVertexNormals();
 const armPts = [[-.55, .038], [-.52, .048], [-.28, .054], [-.15, .058], [-.02, .064], [.045, .052], [.065, .012]];
 const arm = new T.LatheGeometry(armPts.map(([y, r]) => new T.Vector2(r, y)), 16);
 arm.computeVertexNormals();
 const legPts = [[-.72, .052], [-.64, .052], [-.40, .068], [-.30, .066], [-.06, .088], [.02, .086]];
 const leg = new T.LatheGeometry(legPts.map(([y, r]) => new T.Vector2(r, y)), 16);
 leg.computeVertexNormals();
 const hairCap = new T.SphereGeometry(.141, 24, 16, 0, Math.PI * 2, 0, Math.PI * .48);
 const sphere = new T.SphereGeometry(.5, 16, 12);
 const neck = new T.CylinderGeometry(.049, .055, .155, 14);
 const shadow = new T.CircleGeometry(.34, 16);
 _mpAvatarGeos = { maleTorso, femaleTorso, leg, arm, hairCap, sphere, neck, shadow };
 return _mpAvatarGeos;
}

// Unified AAA Male/Female 3D Student Character Builder (Lobby 3D Studio + Live Multiplayer!)
function buildAAACharacterMesh(cfg, withShadow = false) {
 const g = new T.Group();
 const geos = getMpAvatarGeos();
 const fem = cfg.gender === 'female';
 const faceTex = typeof getAAAFaceTexture === 'function' ? getAAAFaceTexture(fem ? 'female' : 'male',cfg) : null;
 const coatTex = typeof getAAACoatTexture === 'function' ? getAAACoatTexture() : null;
 const headGeo = typeof getAAAHeadGeo === 'function' ? getAAAHeadGeo() : new T.SphereGeometry(.134, 24, 18, -Math.PI / 2, Math.PI * 2);

 const coatColor = MP_COATS[cfg.coat] || MP_COATS.white;
 const coatMat = new T.MeshStandardMaterial({ color: coatColor, map: coatTex, roughness: .62, metalness: .03 });
 const coatSolidMat = new T.MeshStandardMaterial({ color: coatColor, roughness: .64, metalness: .03 });
 const skinTone = fem ? 0xebc2a8 : 0xe0b291;
 const skinMat = new T.MeshStandardMaterial({ color: skinTone, roughness: .70 });
 const faceMat = new T.MeshStandardMaterial({ color: skinTone, map: faceTex, roughness: .66 });
 const hairMat = new T.MeshStandardMaterial({ color: MP_HAIRS[cfg.hair] || MP_HAIRS.black, roughness: .82 });
 const pantsMat = new T.MeshStandardMaterial({ color: fem ? 0x1e293b : 0x1b2636, roughness: .76 });
 const shoeMat = new T.MeshStandardMaterial({ color: fem ? 0x262d38 : 0x1b212a, roughness: .52 });
 const soleMat = new T.MeshStandardMaterial({ color: 0xf4f7fa, roughness: .82 });

 let shadowMesh = null;
 if (withShadow) {
  shadowMesh = new T.Mesh(geos.shadow, new T.MeshBasicMaterial({ color: 0x101820, transparent: true, opacity: .28, depthWrite: false }));
  shadowMesh.rotation.x = -Math.PI / 2; shadowMesh.position.y = .04; g.add(shadowMesh);
 }

 // Sculpted anatomical Male / Female medical coat torso (ZERO bulging robot shoulder balls!)
 const torso = new T.Mesh(fem ? geos.femaleTorso : geos.maleTorso, coatMat);
 torso.scale.set(1, 1, fem ? .66 : .70); g.add(torso);

 // Seamless warm neck + sculpted AAA painted human head
 const neck = new T.Mesh(geos.neck, skinMat);
 neck.position.y = 1.495; g.add(neck);
 const head = new T.Mesh(headGeo, faceMat);
 head.scale.set([.94,1.04,.86][cfg.face]||.94, 1.06, 1.00); head.position.set(0, 1.635, .010); g.add(head);

 // Distinct AAA Male vs Female Hairstyles (positioned cleanly above eyes!)
 const hairTop = new T.Mesh(geos.hairCap, hairMat);
 hairTop.scale.set(1.02, 1.04, 1.06); hairTop.position.set(0, 1.668, -.008); g.add(hairTop);
 const hairBack = new T.Mesh(geos.sphere, hairMat);
 hairBack.scale.set(.202, .168, .138); hairBack.position.set(0, 1.635, -.068); g.add(hairBack);

 if (fem) {
  // Female flowing shoulder-length layered hair + temple framing locks + sleek high bun
  const longBack = new T.Mesh(geos.sphere, hairMat);
  longBack.scale.set(.21, .34, .118); longBack.position.set(0, 1.488, -.102); g.add(longBack);
  const bun = new T.Mesh(geos.sphere, hairMat);
  bun.scale.set(.122, .122, .122); bun.position.set(0, 1.682, -.152); g.add(bun);
  for (const sx of [-1, 1]) {
   const lock = new T.Mesh(geos.sphere, hairMat);
   lock.scale.set(.050, .23, .078); lock.position.set(sx * .118, 1.552, .016); g.add(lock);
  }
 } else {
  // Male modern sculpted side-swept front quiff + tapered sides
  const quiff = new T.Mesh(geos.sphere, hairMat);
  quiff.scale.set(.165, .068, .130); quiff.position.set(.016, 1.744, .054); quiff.rotation.z = -.12; g.add(quiff);
 }

 // Sculpted subtle ears
 for (const sx of [-1, 1]) {
  const ear = new T.Mesh(geos.sphere, skinMat);
  ear.scale.set(.024, .052, .028); ear.position.set(sx * .124, 1.618, -.004); g.add(ear);
 }

 // Faculty color badge bar on coat chest
 const badge = new T.Mesh(new T.BoxGeometry(.068, .022, .012), new T.MeshBasicMaterial({ color: MP_FAC_COLORS[cfg.faculty] || '#0ea5e9' }));
 badge.position.set(-.092, 1.29, .148); g.add(badge);

 // Sleek modern thin-rim glasses with translucent lenses (never solid black bricks!)
 if (cfg.glasses) {
  const rimMat = new T.MeshStandardMaterial({ color: 0x18222e, metalness: .72, roughness: .22 });
  const lensMat = new T.MeshStandardMaterial({ color: 0x2a4a68, transparent: true, opacity: .42, metalness: .35, roughness: .1 });
  for (const sx of [-.042, .042]) {
   const rim = new T.Mesh(new T.TorusGeometry(.024, .0035, 6, 16), rimMat);
   rim.scale.set(1.15, .82, 1); rim.position.set(sx, 1.622, .136); g.add(rim);
   const lens = new T.Mesh(new T.CircleGeometry(.022, 14), lensMat);
   lens.scale.set(1.12, .80, 1); lens.position.set(sx, 1.622, .135); g.add(lens);
  }
  const bridge = new T.Mesh(new T.BoxGeometry(.028, .005, .006), rimMat);
  bridge.position.set(0, 1.626, .137); g.add(bridge);
 }

 // Optional draped 3D stethoscope with metallic chrome chestpiece
 if (cfg.steth) {
  const stMat = new T.MeshStandardMaterial({ color: 0x1e293b, roughness: .40 });
  const ring = new T.Mesh(new T.TorusGeometry(.118, .013, 8, 18, Math.PI * 1.4), stMat);
  ring.position.set(0, 1.442, .026); ring.rotation.x = Math.PI / 2; ring.rotation.z = -.7; g.add(ring);
  const bell = new T.Mesh(new T.CylinderGeometry(.026, .026, .014, 12), new T.MeshStandardMaterial({ color: 0xdbe4ec, metalness: .85, roughness: .18 }));
  bell.position.set(.088, 1.25, .158); bell.rotation.x = Math.PI / 2; g.add(bell);
 }

 // Tapered limbs + sculpted rounded sneakers (ZERO blocky boxes!)
 const limbs = [];
 const armX = fem ? .188 : .214;
 const legX = fem ? .082 : .090;
 for (const sx of [-1, 1]) {
  const legPiv = new T.Group();
  legPiv.position.set(sx * legX, .76, 0);
  const leg = new T.Mesh(geos.leg, pantsMat);
  legPiv.add(leg);
  const shoe = new T.Mesh(geos.sphere, shoeMat);
  shoe.scale.set(.124, .092, .240); shoe.position.set(0, -.715, .042); legPiv.add(shoe);
  const sole = new T.Mesh(geos.sphere, soleMat);
  sole.scale.set(.130, .030, .248); sole.position.set(0, -.748, .044); legPiv.add(sole);
  g.add(legPiv); limbs.push(legPiv);

  const armPiv = new T.Group();
  armPiv.position.set(sx * armX, 1.352, 0);
  armPiv.rotation.z = sx * .095;
  const arm = new T.Mesh(geos.arm, coatSolidMat);
  armPiv.add(arm);
  const hand = new T.Mesh(geos.sphere, skinMat);
  hand.scale.set(.064, .112, .070); hand.position.set(0, -.582, .012); armPiv.add(hand);
  g.add(armPiv); limbs.push(armPiv);
 }

 if (fem) g.scale.setScalar(.95);
 if(cfg.trousers)pantsMat.color.setHex([0,0x324b76,0xb59678,0xeae8df][cfg.trousers])
 if(cfg.shoes)shoeMat.color.setHex([0,0xf8f8f5,0x6c3922][cfg.shoes])
 if(cfg.fit!=='sport'&&cfg.fit!=='casual'){
  const card=document.createElement('canvas');card.width=256;card.height=112
  const ctx=card.getContext('2d');ctx.fillStyle='#f4f8ff';ctx.fillRect(0,0,256,112);ctx.fillStyle='#084078'
  ctx.font='bold 38px Arial';ctx.fillText(cfg.name||mpState.name||'Talaba',8,44,238)
  ctx.font='31px Arial';ctx.fillText(cfg.faculty||mpState.faculty||'TDTU',8,92,238)
  const map=new T.CanvasTexture(card);map.colorSpace=T.SRGBColorSpace
  const badge=new T.Mesh(new T.PlaneGeometry(.139,.061),new T.MeshBasicMaterial({map}))
  badge.position.set(.095,1.3,.155);g.add(badge)
 }
 cityPlus.dress(g,limbs,cfg,hairTop,hairBack,hairMat,skinMat,torso);
 return { group: g, limbs, shadowMesh };
}

function buildRemoteAvatar(p) {
 const { group: g, limbs, shadowMesh } = buildAAACharacterMesh(p, true);
 const entry = {
  state: { ...p },
  target: new T.Vector3(p.x, (p.y || 1.72) - 1.72, p.z),
  targetYaw: (p.yaw || 0) + Math.PI,
  group: g,
  limbs,
  shadowMesh,
  originalScale:g.scale.clone(),baseScale: p.gender === 'female' ? .95 : 1.0,
  tag: null,
  phase: Math.random() * 6,
  emoteUntil: 0,
  talkingUntil: 0,
 };
 refreshAvatarTag(entry);
 g.position.copy(entry.target);
 g.rotation.y = entry.targetYaw;
 scene.add(g);
 return entry;
}

function removeRemotePlayer(id) {
 const entry = mpState.players.get(id);
 if (entry) {
  scene.remove(entry.group);
  mpState.players.delete(id);
 }
 closeVoicePeer(id);
}

function clearRemotePlayers() {
 campus.clear();student.reset()
 for (const id of [...mpState.players.keys()]) removeRemotePlayer(id);
}

// ============================================================================
// 3. BULLETPROOF 18m PROXIMITY VOICE CHAT (REAL-TIME WS AUDIO + LIVE MIC METER)
// ============================================================================
const VOICE_TARGET_SR = 12000;
let voiceHangoverUntil = 0;

function ensureVoiceAudioCtx() {
 if (typeof listener !== 'undefined' && listener) {
  if (listener.state === 'suspended') listener.resume().catch(() => {});
  return listener;
 }
 if (!mpState.voiceCtx && (window.AudioContext || window.webkitAudioContext)) {
  const AC = window.AudioContext || window.webkitAudioContext;
  mpState.voiceCtx = new AC();
 }
 if (mpState.voiceCtx && mpState.voiceCtx.state === 'suspended') {
  mpState.voiceCtx.resume().catch(() => {});
 }
 return mpState.voiceCtx;
}

function encodePCM8(floatBuf, inSr, outSr) {
 const ratio = inSr / outSr;
 const outLen = Math.max(1, Math.floor(floatBuf.length / ratio));
 const bytes = new Uint8Array(outLen);
 let sumSq = 0;
 for (let i = 0; i < outLen; i++) {
  const v = Math.max(-1, Math.min(1, floatBuf[Math.floor(i * ratio)] || 0));
  sumSq += v * v;
  const comp = Math.sign(v) * Math.log1p(64 * Math.abs(v)) / Math.log1p(64);
  bytes[i] = Math.max(0, Math.min(255, Math.round(comp * 127 + 128)));
 }
 let bin = '';
 for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
 return { b64: btoa(bin), rms: Math.sqrt(sumSq / outLen) };
}

function decodePCM8(b64) {
 const bin = atob(b64);
 const out = new Float32Array(bin.length);
 const inv = 1 / 64;
 for (let i = 0; i < bin.length; i++) {
  const c = (bin.charCodeAt(i) - 128) / 127;
  out[i] = Math.sign(c) * (Math.expm1(Math.abs(c) * Math.log1p(64)) * inv);
 }
 return out;
}

function closeVoicePeer(id) {
 radioPTT.drop(id)
 const vp = mpState.voicePeers.get(id);
 if (vp) {
  try { vp.gain.disconnect(); } catch {}
  mpState.voicePeers.delete(id);
 }
}

function handleIncomingVoiceChunk(fromId, pcmB64, sr) {
 if(radioPTT.peers.get(fromId)?.pc.connectionState==='connected')return
 const entry = mpState.players.get(fromId);
 if (!entry) return;
 const ac = ensureVoiceAudioCtx();
 if (!ac) return;
 const wasTalking = entry.talkingUntil && performance.now() < entry.talkingUntil;
 entry.talkingUntil = performance.now() + 480;
 if (!wasTalking) refreshAvatarTag(entry, '🔊');

 if(campus.silent(fromId))return
 const d = campus.distance(fromId,Math.hypot(entry.group.position.x - pos.x, entry.group.position.z - pos.z));
 const sameFloor = !d||(entry.state.level || 0) === level;
 const master = prefs.sound ? (prefs.volume ?? 80) / 100 : 0;
 const atten = sameFloor ? Math.max(0, Math.min(1, 1 - (d - 4) / 14)) : 0;
 const vol = atten * master * 1.45;
 if (vol <= 0.005) return;

 let vp = mpState.voicePeers.get(fromId);
 if (!vp || vp.ac !== ac) {
  const gain = ac.createGain();
  gain.connect(ac.destination);
  vp = { ac, gain, nextTime: ac.currentTime };
  mpState.voicePeers.set(fromId, vp);
 }
 vp.gain.gain.setTargetAtTime(vol, ac.currentTime, 0.03);

 const samples = decodePCM8(pcmB64);
 const buf = ac.createBuffer(1, samples.length, sr || VOICE_TARGET_SR);
 buf.copyToChannel(samples, 0);
 const src = ac.createBufferSource();
 src.buffer = buf;
 src.connect(vp.gain);
 const now = ac.currentTime;
 if (vp.nextTime < now || vp.nextTime > now + 0.35) vp.nextTime = now + 0.02;
 src.start(vp.nextTime);
 vp.nextTime += buf.duration;
}

function setVoiceBadgeUI(on, level01 = 0) {
 const badge = document.getElementById('voiceBadge');
 if (!badge) return;
 if (!on) {
  badge.classList.remove('on', 'talking');
  badge.innerHTML = '🔇 Ovoz: O‘chiq · <b>N</b>';
  return;
 }
 badge.hidden = false;
 badge.classList.add('on');
 const activeTalk = level01 > 0.08;
 badge.classList.toggle('talking', activeTalk);
 const h1 = Math.round(3 + Math.min(1, level01 * 2.5) * 10);
 const h2 = Math.round(3 + Math.min(1, level01 * 3.8) * 10);
 const h3 = Math.round(3 + Math.min(1, level01 * 3.0) * 10);
 const h4 = Math.round(3 + Math.min(1, level01 * 2.0) * 10);
 badge.innerHTML = `🎤 Gapiryapsiz… (18 m) <span class="mic-bars"><i style="height:${h1}px"></i><i style="height:${h2}px"></i><i style="height:${h3}px"></i><i style="height:${h4}px"></i></span> · <b>N</b>`;
}

async function toggleVoiceChat(ticket) {
 if (!mpState.connected&&!mpState.voiceOn) { showToast('🎙️ Ovozli aloqa uchun avval Multiplayer’ga kiring'); return; }
 if (mpState.voiceOn) {
  mpState.voiceOn = false;
  if (mpState.voiceProc) { try { mpState.voiceProc.disconnect(); } catch {} mpState.voiceProc = null; }
  if (mpState.voiceSrc) { try { mpState.voiceSrc.disconnect(); } catch {} mpState.voiceSrc = null; }
  if (mpState.localStream) { mpState.localStream.getTracks().forEach(t => t.stop()); mpState.localStream = null; }
  if (mpState.ws?.readyState === 1) mpState.ws.send(JSON.stringify({ type: 'voice_state', on: false }));
  setVoiceBadgeUI(false);
  showToast('🔇 Mikrofon o‘chirildi');
  return;
 }
 if (!navigator.mediaDevices?.getUserMedia) {
  showToast('Brauzer mikrofonni qo‘llab-quvvatlamaydi (HTTPS talab qilinadi)');
  return;
 }
 try {
  const stream = await navigator.mediaDevices.getUserMedia({
   audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
  });
  if(!radioPTT.valid(ticket)||!mpState.connected){stream.getTracks().forEach(t=>t.stop());return}
  const ac = ensureVoiceAudioCtx();
  if (!ac) throw new Error('No AudioContext');
  mpState.localStream = stream;
  mpState.voiceOn = true;

  const src = ac.createMediaStreamSource(stream);
  const proc = ac.createScriptProcessor(4096, 1, 1);
  const silentGain = ac.createGain(); silentGain.gain.value = 0;
  proc.onaudioprocess = (ev) => {
   if (!mpState.voiceOn || !mpState.connected || mpState.ws?.readyState !== 1) return;
   const ch = ev.inputBuffer.getChannelData(0);
   const { b64, rms } = encodePCM8(ch, ac.sampleRate, VOICE_TARGET_SR);
   const now = performance.now();
   setVoiceBadgeUI(true, Math.min(1, rms * 8));
   if (rms > 0.012) voiceHangoverUntil = now + 320;
   if (now < voiceHangoverUntil) {
    mpState.ws.send(JSON.stringify({ type: 'voice_chunk', pcm: b64, sr: VOICE_TARGET_SR }));
   }
  };
  src.connect(proc);
  proc.connect(silentGain);
  silentGain.connect(ac.destination);
  mpState.voiceSrc = src;
  mpState.voiceProc = proc;

  if (mpState.ws?.readyState === 1) mpState.ws.send(JSON.stringify({ type: 'voice_state', on: true }));
  setVoiceBadgeUI(true, 0);
  showToast('🎙️ Ovozli aloqa yoqildi! Gapiring — 18 m ichidagi kursdoshlar eshitadi');
 } catch (err) {
  if(err.name==='NotFoundError')return showToast('Mikrofon topilmadi')
  if(err.name==='NotReadableError')return showToast('Mikrofon band yoki ishlamayapti')
  showToast('Mikrofonga ruxsat berilmadi — brauzer yuqorisidan mikrofonga ruxsat bering');
 }
}

function updateVoiceProximity() {
 const now = performance.now();
 for (const entry of mpState.players.values()) {
  if (entry.talkingUntil && now > entry.talkingUntil) {
   entry.talkingUntil = 0;
   refreshAvatarTag(entry);
  }
 }
}

// ============================================================================
// 4. TAB ONLINE TABLE, MEETUP INVITES, EMOTE PICKER & LOBBY SERVER BROWSER
// ============================================================================
function renderTabBoard() {
 const meta = document.getElementById('tabMeta');
 const rows = document.getElementById('tabRows');
 if (!rows) return;
 if (!mpState.connected) {
  if (meta) meta.textContent = 'Oflayn rejim · Onlayn talabalarni ko‘rish uchun menyudan Multiplayer’ga kiring';
  rows.innerHTML = `<div class="tab-row"><div><b>${esc(mpState.name)} (Siz)</b><span class="fac-badge" style="background:${MP_FAC_COLORS[mpState.faculty] || '#0ea5e9'}">${esc(mpState.faculty)}</span><br><small style="color:#9ab6c9">${esc(mpState.course)} · ${esc(currentZoneLabel())}</small></div><span>Oflayn</span></div>`;
  return;
 }
 if (meta) meta.textContent = `Xona: ${mpState.room} · ${mpState.count} ta talaba onlayn`;
 if(meta&&mpState.host){
  const control=(label,action)=>{const b=document.createElement('button');b.textContent=label;b.onclick=action;meta.append(b)}
  control('Taklif havolasi',()=>navigator.clipboard.writeText(location.origin+location.pathname+'?room='+encodeURIComponent(mpState.room)).then(()=>showToast('Havola nusxalandi')))
  control('Sig‘im',()=>{const max=Number(prompt('2–15 kishi'));if(max)mpState.ws?.send(JSON.stringify({type:'roomControl',max}))})
  for(const [kick,p] of mpState.players)control(p.state.name+' ×',()=>{if(confirm('Xonadan chiqarilsinmi?'))mpState.ws?.send(JSON.stringify({type:'roomControl',kick}))})
 }
 const all = [
  { me: true, id: mpState.id, name: mpState.name, faculty: mpState.faculty, course: mpState.course, place: currentZoneLabel(), voice: mpState.voiceOn },
  ...Array.from(mpState.players.values()).map(e => ({ me: false, ...e.state })),
 ];
 rows.innerHTML = all.map(p => {
  const col = MP_FAC_COLORS[p.faculty] || '#0ea5e9';
  const acts = p.me ? '<span style="color:#caff42;font-weight:800">Siz</span>'
   : `<div class="tab-acts"><button data-gps="${esc(p.id)}">📍 GPS</button><button data-inv="${esc(p.id)}">📩 Chaqirish</button></div>`;
  return `<div class="tab-row"><div><b>${p.voice ? '🎙️ ' : ''}${esc(p.name)}</b><span class="fac-badge" style="background:${col}">${esc(p.faculty)}</span><br><small style="color:#9ab6c9">${esc(p.course)} · ${esc(p.place || 'Kampus')}</small></div>${acts}</div>`;
 }).join('');

 for (const b of rows.querySelectorAll('button[data-gps]')) {
  b.onclick = () => {
   const target = mpState.players.get(b.dataset.gps);
   if (!target) return;
   destination = [target.state.x, target.state.z, target.state.name, target.state.level || 0];
   route();
   toggleTabBoard(false);
   showToast(`GPS yo‘l chizildi: ${target.state.name}`);
  };
 }
 for (const b of rows.querySelectorAll('button[data-inv]')) {
  b.onclick = () => {
   if (mpState.ws?.readyState === 1) {
    mpState.ws.send(JSON.stringify({ type: 'invite', to: b.dataset.inv }));
    showToast('Uchrashuv taklifi yuborildi!');
   }
  };
 }
}

function toggleTabBoard(force) {
 if (!active) return;
 const open = force !== undefined ? force : !tabBoard.open;
 if (open) {
  keys = {};
  renderTabBoard();
  if (!tabBoard.open) tabBoard.showModal();
  if (document.pointerLockElement) document.exitPointerLock?.();
 } else {
  if (tabBoard.open) tabBoard.close();
  if (active && !large && !mobile.open) r.domElement.requestPointerLock?.()?.catch?.(() => {});
 }
}

function showInviteCard(inv) {
 mpState.pendingInvite = inv;
 const card = document.getElementById('inviteCard');
 if (!card) return;
 card.innerHTML = `<p>📩 <b>${esc(inv.fromName)}</b> (${esc(inv.fromFaculty)}) sizni <b>${esc(inv.place)}</b> oldiga chaqiryapti!</p><div class="inv-btns"><button id="invGps">📍 GPS</button><button id="invGo">⚡ O‘tish</button><button id="invNo" class="ghost">✖</button></div>`;
 card.hidden = false;
 document.getElementById('invGps').onclick = () => {
  destination = [inv.x, inv.z, inv.fromName, inv.level || 0];
  route(); card.hidden = true; showToast(`GPS: ${inv.fromName} (${inv.place})`);
 };
 document.getElementById('invGo').onclick = () => {
  if (typeof cityState !== 'undefined' && cityState.interior) exitInterior();
  level = inv.level || 0;
  pos.set(inv.x, heights[level] + 1.72, inv.z + 1.2);
  card.hidden = true; showToast(`${inv.fromName} oldiga o‘tdingiz!`);
 };
 document.getElementById('invNo').onclick = () => { card.hidden = true; };
}

function toggleEmoteMenu(force) {
 const el = document.getElementById('emoteMenu');
 if (!el) return;
 const show = force !== undefined ? force : el.hidden;
 if (show) {
  el.innerHTML = MP_EMOTES.map(([em, lbl], i) => `<button data-em="${em}">${em} ${lbl}</button>`).join('');
  for (const b of el.querySelectorAll('button[data-em]')) {
   b.onclick = () => { mpSendEmote(b.dataset.em); el.hidden = true; if (active && !large && !mobile.open) r.domElement.requestPointerLock?.()?.catch?.(() => {}); };
  }
  el.hidden = false;
  if (document.pointerLockElement) document.exitPointerLock?.();
 } else {
  el.hidden = true;
  if (active && !large && !mobile.open) r.domElement.requestPointerLock?.()?.catch?.(() => {});
 }
}

function updateMpBadge() {
 const badge = document.getElementById('mpBadge');
 const status = document.getElementById('mpStatus');
 const leave = document.getElementById('mpLeave');
 const vBadge = document.getElementById('voiceBadge');
 if (mpState.connected) {
  if (badge) badge.textContent = `🟢 ${mpState.count} onlayn`;
  if (status) status.textContent = `Ulangan: ${mpState.room} · ${mpState.count} ta talaba onlayn`;
  if (leave) leave.hidden = false;
  if (vBadge) vBadge.hidden = false;
 } else {
  if (badge) badge.textContent = 'Onlayn';
  if (leave) leave.hidden = true;
  if (vBadge) vBadge.hidden = true;
 }
}

function measureServerPing() {
 // Keep server region & ping completely private — display only live online count!
 const m = document.getElementById('serverMeta');
 const suffix = typeof tStr === 'function' ? tStr('onlineSuffix') : 'talaba onlayn';
 if (location.protocol === 'file:') {
  if (m) m.textContent = '0 ' + suffix;
  return;
 }
 refreshOnlineCount();
}

function refreshOnlineCount() {
 const suffix = typeof tStr === 'function' ? tStr('onlineSuffix') : 'talaba onlayn';
 const shortOn = typeof tStr === 'function' ? tStr('onlineShort') : 'onlayn';
 if (location.protocol === 'file:') {
  const meta = document.getElementById('serverMeta');
  if (meta) meta.textContent = (mpState.connected ? mpState.count : 0) + ' ' + suffix;
  return;
 }
 fetch('/api/online', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(data => {
  if (!data) return;
  const badge = document.getElementById('mpBadge');
  const meta = document.getElementById('serverMeta');
  const lobCnt = document.getElementById('mpLobbyCnt');
  if (meta) meta.textContent = `${data.online} ${suffix}`;
  if (lobCnt) lobCnt.textContent = `${data.online} ${suffix}`;
  if (!mpState.connected && badge) {
   badge.textContent = `${data.online} ${shortOn}`;
  }
  const listEl = document.getElementById('mpRoomList');
  if (listEl && Array.isArray(data.rooms)) {
   const curRoom = document.getElementById('mpRoom')?.value || mpState.room;
   listEl.innerHTML = data.rooms.map(rm => {
    const pct = Math.min(100, Math.round((rm.count / Math.max(1, rm.max)) * 100));
    return `<button type="button" class="room-item ${rm.name === curRoom ? 'active' : ''}" data-rname="${esc(rm.name)}"><div class="room-top"><span>${rm.locked ? '🔒 ' : '🟢 '}${esc(rm.name)}</span><span class="rcnt">${rm.count}/${rm.max}</span></div><div class="room-bar"><span style="width:${Math.max(rm.count ? 8 : 0, pct)}%"></span></div></button>`;
   }).join('');
   for (const b of listEl.querySelectorAll('.room-item')) {
    b.onclick = () => {
     const inp = document.getElementById('mpRoom');
     if (inp) inp.value = b.dataset.rname;
     listEl.querySelectorAll('.room-item').forEach(x => x.classList.toggle('active', x === b));
    };
   }
  }
 }).catch(() => {});
}

// ============================================================================
// 5. WEBSOCKET CONNECTION & MESSAGE DISPATCH
// ============================================================================
let reconnectTimer
function mpConnect(opts = {},retry=0) {
 if(tcSession?.testing)return serverBrowser.fail('Sinov rejimida multiplayer yopiq')
 mpDisconnect(true);
 const errBox = document.getElementById('mpError');
 if (errBox) errBox.hidden = true;

 mpState.name = (opts.name || mpState.name || 'Talaba').trim().slice(0, 20) || 'Talaba';
 mpState.gender = opts.gender === 'female' ? 'female' : 'male';
 mpState.faculty = MP_FAC_COLORS[opts.faculty] ? opts.faculty : 'Davolash';
 mpState.course = opts.course || '1-kurs';
 mpState.coat = MP_COATS[opts.coat] ? opts.coat : 'white';
 mpState.hair = MP_HAIRS[opts.hair] ? opts.hair : 'black';
 mpState.glasses = !!opts.glasses;
 mpState.steth = opts.steth !== false;
 mpState.room = (opts.room || 'TDTU-Asosiy').trim().slice(0, 24) || 'TDTU-Asosiy';
 mpState.password = String(opts.password || '').trim().slice(0, 32);

 try {
  gameStore.toshmi_mp = JSON.stringify({
   name: mpState.name, gender: mpState.gender, faculty: mpState.faculty, course: mpState.course,
   ...cityPlus.look(), coat: mpState.coat, hair: mpState.hair, glasses: mpState.glasses, steth: mpState.steth, room: mpState.room,
  });
 } catch {}

 let ws;
 try { ws = new WebSocket(mpServerUrl()); } catch { serverBrowser.fail('Serverga ulanib bo‘lmadi'); return; }
 mpState.ws = ws;

 ws.onopen = () => {
  ws.send(JSON.stringify({
   type: 'join',
   name: mpState.name, gender: mpState.gender, faculty: mpState.faculty, course: mpState.course,
   ...cityPlus.look(), coat: mpState.coat, hair: mpState.hair, glasses: mpState.glasses, steth: mpState.steth,
   room: mpState.room,existing:!!opts.existing&&!retry,create:!!opts.create&&!retry,max:opts.max,password: mpState.password, ping: mpState.ping,
   x: pos.x, y: pos.y, z: pos.z, yaw, level, place: currentZoneLabel(),
  }));
 };

 ws.onmessage = (ev) => {
  if(ws!==mpState.ws)return
  let msg;
  try { msg = JSON.parse(ev.data); } catch { return; }

  if(msg.type==='queue')return serverBrowser.waiting('Server to‘lib qolgan. Joy bo‘shashini kuting · Navbat: '+msg.position)
  if(msg.type==='relocate')return mpConnect({...opts,create:false,password:'',room:msg.room})
  if (msg.type === 'join_error') {
   if (errBox) { errBox.textContent = msg.reason || 'Xonaga kirib bo‘lmadi'; errBox.hidden = false; }
   showToast(msg.reason || 'Xonaga kirib bo‘lmadi');
   serverBrowser.fail(msg.reason);
   mpDisconnect(true);
   return;
  }

  if (msg.type === 'ping_res') {
   mpState.ping = Math.max(1, Math.round(performance.now() - mpState.pingSentAt));
   return;
  }

  if(msg.type==='campus')return campus.onMessage(msg)
  if(msg.type==='live')return student.receive(msg)
  if(msg.type==='account_online'){
   const entry=mpState.players.get(msg.id)
   if(entry)entry.state.accountId=msg.accountId
   return
  }
  if(msg.type==='account')return
  if (msg.type === 'welcome') {
   retry=0
   mpState.connected = true;
   mpState.id = msg.id;mpState.host=!!msg.host;
   mpState.room = msg.room;
   mpState.count = msg.count || 1;
   // Natural face-to-face spawn spread around Favvora plaza so joining friends immediately see each other!
   if (typeof pos !== 'undefined' && level === 0 && Math.hypot(pos.x - fx, pos.z - (fz + 5.5)) < 4.5) {
    const slot = Number(msg.slot) || 0;
    const spots = [
     [-1.8, fz + 5.6, -0.55],
     [1.8, fz + 5.6, 0.55],
     [0, fz + 7.4, 0],
     [-3.2, fz + 7.0, -0.35],
     [3.2, fz + 7.0, 0.35],
     [0, fz + 4.4, Math.PI],
    ];
    const [sx, sz, syaw] = spots[slot % spots.length];
    pos.set(sx, 1.72, sz);
    yaw = syaw;
    pitch = 0.04;
   }
   if (Array.isArray(msg.notices)) { mpState.notices = msg.notices; redrawLiveNoticeBoard(); }
   if (msg.blackboard) { mpState.blackboard = msg.blackboard; redrawLiveBlackboard(); }
   if (Array.isArray(msg.cars) && typeof spawnRandomGLBCars === 'function') spawnRandomGLBCars(msg.cars);
   if (msg.football && typeof applyRemoteBall === 'function') applyRemoteBall(msg.football);
   if (typeof unlockAch === 'function') unlockAch('online');
   clearRemotePlayers();
   for (const p of (msg.players || [])) {
    if (p.id !== mpState.id) mpState.players.set(p.id, buildRemoteAvatar(p));
   }
   updateMpBadge();
   mpPushStateNow();
   serverBrowser.done();if (mpModal.open) mpModal.close();
   if (!active && typeof start === 'function' && campusRoot) start();
   showToast(`Multiplayer ulandi: ${mpState.room} (${mpState.count} talaba)`);
  } else if (msg.type === 'join' && msg.player && msg.player.id !== mpState.id) {
   removeRemotePlayer(msg.player.id);
   mpState.players.set(msg.player.id, buildRemoteAvatar(msg.player));
   mpState.count = msg.count || (mpState.players.size + 1);
   updateMpBadge();
   mpPushStateNow();
   if (tabBoard.open) renderTabBoard();
   showToast(`🟢 ${msg.player.name} (${msg.player.faculty}) xonaga kirdi`);
  } else if (msg.type === 'leave') {
   const left = mpState.players.get(msg.id);
   removeRemotePlayer(msg.id);
   mpState.count = msg.count || (mpState.players.size + 1);
   updateMpBadge();
   if (tabBoard.open) renderTabBoard();
   if (left) showToast(`${left.state.name} chiqib ketdi`);
  } else if (msg.type === 'state') {
   const entry = mpState.players.get(msg.id);
   if (!entry) return;
   Object.assign(entry.state, {
    x: msg.x, y: msg.y, z: msg.z, vx: msg.vx || 0, vz: msg.vz || 0,
    yaw: msg.yaw, level: msg.level, place: msg.place, ping: msg.ping,
    moving: !!msg.moving, sprint: !!msg.sprint, seated: !!msg.seated,
    carId: msg.carId || null, seatIdx: Number.isInteger(msg.seatIdx) ? msg.seatIdx : -1,
   });
   entry.target.set(msg.x, (msg.y || 1.72) - 1.72, msg.z);
   entry.targetYaw = (msg.yaw || 0) + Math.PI;
   entry.lastRecv = performance.now();
  } else if (msg.type === 'chat') {
   const isMe = msg.id === mpState.id;
   if (typeof phoneData !== 'undefined') {
    phoneData.chat.push({ from: isMe ? 'Siz' : `${msg.name} (${msg.faculty})`, text: msg.text, me: isMe });
    if (phoneData.chat.length > 40) phoneData.chat.splice(0, phoneData.chat.length - 40);
    if (typeof mobile !== 'undefined' && mobile.open && document.getElementById('chatLog')) renderPhoneApp('chat');
    else if (!isMe) showToast(`💬 ${msg.name}: ${msg.text.slice(0, 60)}`);
   }
  } else if (msg.type === 'typing') {
   const entry = mpState.players.get(msg.id);
   if (entry) { entry.state.typing = !!msg.typing; refreshAvatarTag(entry); }
  } else if (msg.type === 'emote') {
   const entry = mpState.players.get(msg.id);
   if (entry) {
    refreshAvatarTag(entry, msg.emote);
    entry.emoteUntil = clock.elapsedTime + 3.8;
   }
  } else if (msg.type === 'invite') {
   showInviteCard(msg);
  } else if (msg.type === 'notices' && Array.isArray(msg.notices)) {
   mpState.notices = msg.notices;
   redrawLiveNoticeBoard();
   if (boardModal.open) renderNoticeModalList();
   showToast('Foye E’lonlar taxtasi yangilandi!');
  } else if (msg.type === 'blackboard' && msg.blackboard) {
   mpState.blackboard = msg.blackboard;
   redrawLiveBlackboard();
   showToast('401-xona doskasi yangilandi!');
  } else if(msg.type==='taxi_ready'){
   const v=cityVehicles.find(c=>c.id===msg.car.id)||createGLBCarObject(msg.car)
   if(msg.car.requester===mpState.id){
    if(msg.price)addBankTx('Taksi · '+v.spec.label,-msg.price)
    loadRealGLBForCar(v,true)
    destination=[v.x,v.z,v.spec.label,0];route();showToast(v.spec.label+' · GPS · F bilan mining')
   }
  } else if (msg.type === 'car_update' && msg.car && typeof applyServerCarUpdate === 'function') {
   applyServerCarUpdate(msg.car);
  } else if (msg.type === 'car_state' && typeof applyServerCarState === 'function') {
   applyServerCarState(msg);
  } else if (msg.type === 'car_denied') {
   showToast(msg.reason || 'Mashinaga kirib bo‘lmadi');
  } else if (msg.type === 'ball_state' && msg.football && typeof applyRemoteBall === 'function') {
   applyRemoteBall(msg.football);
  } else if (msg.type === 'ball_goal' && typeof applyRemoteGoal === 'function') {
   applyRemoteGoal(msg);
  } else if (msg.type === 'bank_received') {
   const amt = Number(msg.amount) || 0;
   if (amt > 0 && typeof addBankTx === 'function') {
    addBankTx(`O‘tkazma: ${msg.fromName} (${msg.fromFaculty})`, amt);
    showToast(`💳 +${amt.toLocaleString('uz-UZ')} so‘m · ${msg.fromName} sizga pul o‘tkazdi!`);
    if (typeof mobile !== 'undefined' && mobile.open && document.getElementById('pBankCard')) renderPhoneApp('bank');
   }
  } else if (['rtc_offer','rtc_answer','rtc_ice'].includes(msg.type)) {radioPTT.signal(msg)
  } else if (['quiz_question','quiz_ack','quiz_scores','quiz_reveal','quiz_end'].includes(msg.type)) {
   if (typeof zakovat !== 'undefined') zakovat.onServerMsg(msg);
  } else if (msg.type === 'voice_state') {
   const entry = mpState.players.get(msg.id);
   if (entry) { entry.state.voice = !!msg.on; refreshAvatarTag(entry); }
  } else if (msg.type === 'voice_chunk' && msg.from && msg.pcm) {
   handleIncomingVoiceChunk(msg.from, msg.pcm, msg.sr);
  }
 };

 ws.onclose = event => {
  if(mpState.ws!==ws)return
  radioPTT.clear()
  const was = mpState.connected;
  mpState.connected = false;
  mpState.ws = null;
  if (mpState.voiceOn) toggleVoiceChat();
  clearRemotePlayers();
  updateMpBadge();
  if(!was&&serverBrowser.visible)serverBrowser.fail('Ulanish uzildi. Qayta urinib ko‘ring.')
  if (was) showToast('Multiplayer aloqasi uzildi');
  if(event.code!==4003&&(was||retry)&&retry<4){
   reconnectTimer=setTimeout(()=>{if(!mpState.ws)mpConnect(opts,retry+1)},1500*2**retry)
  }
 };
}

function mpDisconnect(silent = false) {
 clearTimeout(reconnectTimer)
 radioPTT.clear()
 if (mpState.voiceOn) {
  mpState.voiceOn = false;
  if (mpState.voiceProc) { try { mpState.voiceProc.disconnect(); } catch {} mpState.voiceProc = null; }
  if (mpState.voiceSrc) { try { mpState.voiceSrc.disconnect(); } catch {} mpState.voiceSrc = null; }
  if (mpState.localStream) { mpState.localStream.getTracks().forEach(t => t.stop()); mpState.localStream = null; }
  setVoiceBadgeUI(false);
 }
 if (mpState.ws) {
  const w = mpState.ws; mpState.ws = null; mpState.connected = false;
  try { w.close(1000); } catch {}
 }
 clearRemotePlayers();
 updateMpBadge();
 if (!silent) showToast('Multiplayerdan chiqdingiz');
}

function mpSendChat(text) {
 if (!mpState.connected || mpState.ws?.readyState !== 1) return false;
 mpState.ws.send(JSON.stringify({ type: 'chat', text }));
 mpSetTyping(false);
 return true;
}

function mpSetTyping(on) {
 if (!mpState.connected || mpState.ws?.readyState !== 1) return;
 mpState.ws.send(JSON.stringify({ type: 'typing', typing: !!on }));
}

function mpSendEmote(emote = '👋') {
 if (!mpState.connected || mpState.ws?.readyState !== 1) {
  showToast(`${emote} Emotsiya (boshqalar ko‘rishi uchun Multiplayer’ga kiring)`);
  return false;
 }
 mpState.ws.send(JSON.stringify({ type: 'emote', emote }));
 showToast(`${emote} yuborildi!`);
 return true;
}

function mpPushStateNow() {
 if (!mpState.connected || mpState.ws?.readyState !== 1) return;
 const inCar = typeof cityState !== 'undefined' && cityState.vehicle && cityState.vehicle.glbKey;
 const vx = typeof moveVel !== 'undefined' ? moveVel.x : 0;
 const vz = typeof moveVel !== 'undefined' ? moveVel.z : 0;
 const sprint = !!(typeof keys !== 'undefined' && (keys.ShiftLeft || keys.ShiftRight) && (vx * vx + vz * vz > 1));
 mpState.ws.send(JSON.stringify({
  type: 'state',
  x: +pos.x.toFixed(3), y: +pos.y.toFixed(3), z: +pos.z.toFixed(3),
  vx: +vx.toFixed(2), vz: +vz.toFixed(2),
  yaw: +yaw.toFixed(3), level, place: currentZoneLabel(), ping: mpState.ping,
  moving: (vx * vx + vz * vz) > 0.16 && !inCar,
  sprint,
  seated: !!seated || !!inCar,
  carId: inCar ? cityState.vehicle.id : null,
  seatIdx: inCar ? cityState.seatIndex : -1,
 }));
}

let lastPingTime = 0, lastSquadDraw = 0;
function updateSquadHud() {
 const el = document.getElementById('mpSquadHud');
 if (!el) return;
 if (!mpState.connected || !mpState.players.size) { el.hidden = true; return; }
 el.hidden = false;
 const rows = Array.from(mpState.players.values()).slice(0, 6).map(e => {
  const d = Math.round(Math.hypot(e.group.position.x - pos.x, e.group.position.z - pos.z));
  const col = MP_FAC_COLORS[e.state.faculty] || '#38bdf8';
  const icon = e.state.carId ? '🚗 ' : e.state.voice ? '🎙️ ' : '';
  return `<button type="button" class="sq-row" data-sqid="${esc(e.state.id)}" title="GPS yo‘l chizish"><span class="sq-left"><i class="sq-dot" style="background:${col}"></i><span class="sq-name">${icon}${esc(e.state.name)}</span></span><span class="sq-dist">${d} m</span></button>`;
 }).join('');
 el.innerHTML = `<div class="sq-head">🟢 XONA · ${esc(mpState.room)} (${mpState.count})</div>${rows}`;
 for (const b of el.querySelectorAll('.sq-row')) {
  b.onclick = () => {
   const target = mpState.players.get(b.dataset.sqid);
   if (!target) return;
   destination = [target.group.position.x, target.group.position.z, target.state.name, target.state.level || 0];
   route();
   showToast(`📍 GPS yo‘l chizildi: ${target.state.name}`);
  };
 }
}

function updateMultiplayer(t, dt, moving) {
 const nowMs = performance.now();
 // Exact in-cabin seat X/Z offsets (driver front-left, passenger front-right, rear-left, rear-right)
 const seatXZ = [[-.38, -.14], [.38, -.14], [-.38, -.92], [.38, -.92]];
 for (const entry of mpState.players.values()) {
  const carObj = entry.state.carId && typeof cityVehicles !== 'undefined'
   ? cityVehicles.find(c => c.id === entry.state.carId) : null;
  if (carObj) {
   // Seated cleanly INSIDE the cabin below roof glass (ZERO head-through-roof or feet-on-hood clipping!)
   const [ox, oz] = seatXZ[Math.max(0, Math.min(3, entry.state.seatIdx))] || seatXZ[0];
   const cabH = carObj.cabinHeight || 1.44;
   const sc = (entry.baseScale || 1) * 0.80;
   const seatY = cabH - 1.84 * sc - 0.14;
   const sinY = Math.sin(carObj.yaw), cosY = Math.cos(carObj.yaw);
   entry.group.scale.setScalar(sc);
   entry.group.position.set(carObj.x + ox * cosY + oz * sinY, seatY, carObj.z - ox * sinY + oz * cosY);
   entry.group.rotation.y = carObj.yaw;
   if (entry.shadowMesh) entry.shadowMesh.visible = false;
  } else {
   entry.group.scale.copy(entry.originalScale);
   if (entry.shadowMesh) entry.shadowMesh.visible = true;
   // Velocity-predicted smooth 60 FPS dead-reckoning interpolation
   const age = Math.min(.18, Math.max(0, (nowMs - (entry.lastRecv || nowMs)) / 1000));
   const predX = entry.target.x + (entry.state.vx || 0) * age;
   const predZ = entry.target.z + (entry.state.vz || 0) * age;
   const distSq = (predX - entry.group.position.x) ** 2 + (predZ - entry.group.position.z) ** 2;
   if (distSq > 900) {
    entry.group.position.set(predX, entry.target.y, predZ);
   } else {
    const k = Math.min(1, dt * 15);
    entry.group.position.x += (predX - entry.group.position.x) * k;
    entry.group.position.y += (entry.target.y - entry.group.position.y) * k;
    entry.group.position.z += (predZ - entry.group.position.z) * k;
   }
   let diff = entry.targetYaw - entry.group.rotation.y;
   while (diff > Math.PI) diff -= Math.PI * 2;
   while (diff < -Math.PI) diff += Math.PI * 2;
   entry.group.rotation.y += diff * Math.min(1, dt * 14);
  }

  // Natural walking, sprinting, sitting & in-car driving animations (legs tucked down in footwell!)
  const speedMul = entry.state.sprint ? 14 : 9.5;
  if (entry.state.moving && !carObj) entry.phase += dt * speedMul;
  const swing = (entry.state.moving && !carObj) ? Math.sin(entry.phase) * (entry.state.sprint ? .72 : .52) : 0;
  entry.limbs.forEach((l, j) => {
   let targetRot;
   if (carObj) {
    // j=0,2 legs tucked cleanly downward in footwell; j=1,3 arms resting forward on steering wheel / lap
    targetRot = (j % 2 === 0) ? -0.42 : (entry.state.seatIdx === 0 ? -0.78 : -0.45);
   } else if (entry.state.seated) {
    targetRot = (j % 2 === 0) ? -1.25 : -0.35;
   } else {
    targetRot = (j === 0 || j === 3) ? swing : -swing;
   }
   if(campus.gesture?.who===entry.state.id){
    if(campus.gesture.kind==='shake'&&j===3)targetRot=-1.15+.13*Math.sin(t*12)
    if(campus.gesture.kind==='hug'&&j%2)targetRot=-1.55
   }
   l.rotation.x += (targetRot - l.rotation.x) * Math.min(1, dt * 16);
  });

  // Scale floating nametag gently with distance & lift slightly above car roof when inside a car
  if (entry.tag) {
   entry.tag.position.y = carObj ? 2.55 : 2.22;
   const camDist = entry.group.position.distanceTo(cam.position);
   const s = T.MathUtils.clamp(0.85 + camDist * 0.032, 0.9, 2.8);
   entry.tag.scale.set(2.45 * s, 0.71 * s, 1);
   entry.tag.visible = camDist < 140;
  }
  if (entry.emoteUntil && t > entry.emoteUntil) {
   entry.emoteUntil = 0;
   refreshAvatarTag(entry);
  }
 }
 updateVoiceProximity();radioPTT.update();
 if (t - lastSquadDraw > 0.6) { lastSquadDraw = t; updateSquadHud(); }

 if (!mpState.connected || mpState.ws?.readyState !== 1) return;
 if (t - lastPingTime > 5) {
  lastPingTime = t;
  mpState.pingSentAt = performance.now();
  mpState.ws.send(JSON.stringify({ type: 'ping_req', t: Date.now() }));
 }
 // High-frequency 25Hz real-time state updates (40ms)
 if (t - mpState.lastSent < .04) return;
 const place = currentZoneLabel();
 const inCar = typeof cityState !== 'undefined' && cityState.vehicle && cityState.vehicle.glbKey;
 const vx = typeof moveVel !== 'undefined' ? moveVel.x : 0;
 const vz = typeof moveVel !== 'undefined' ? moveVel.z : 0;
 const sprint = !!(typeof keys !== 'undefined' && (keys.ShiftLeft || keys.ShiftRight) && (vx * vx + vz * vz > 1));
 const carId = inCar ? cityState.vehicle.id : null;
 const seatIdx = inCar ? cityState.seatIndex : -1;
 const key = `${pos.x.toFixed(2)},${pos.y.toFixed(2)},${pos.z.toFixed(2)},${yaw.toFixed(2)},${level},${moving ? 1 : 0},${sprint ? 1 : 0},${seated ? 1 : 0},${carId || ''},${seatIdx},${place}`;
 if (key === mpState.lastPosKey && t - mpState.lastSent < 0.9) return;
 mpState.lastSent = t;
 mpState.lastPosKey = key;
 mpState.ws.send(JSON.stringify({
  type: 'state',
  x: +pos.x.toFixed(3), y: +pos.y.toFixed(3), z: +pos.z.toFixed(3),
  vx: +vx.toFixed(2), vz: +vz.toFixed(2),
  yaw: +yaw.toFixed(3), level, place, ping: mpState.ping,
  moving: !!moving && !inCar, sprint, seated: !!seated || !!inCar,
  carId, seatIdx,
 }));
}

// ============================================================================
// 6. AAA MULTIPLAYER LOBBY — LIVE 3D INTERACTIVE AVATAR STUDIO
// ============================================================================
const lobbyPreview = { renderer: null, scene: null, cam: null, avatar: null, raf: 0, rotY: 0.35, dragging: false, lastX: 0 };

function initLobby3DPreview() {
 const canvas = document.getElementById('mpPreviewCanvas');
 if (!canvas || lobbyPreview.renderer) return;
 try {
  const ren = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  ren.setPixelRatio(Math.min(devicePixelRatio, 2));
  ren.setSize(320, 400, false);
  ren.outputColorSpace = T.SRGBColorSpace;
  const sc = new T.Scene();
  const c = new T.PerspectiveCamera(34, 320 / 400, 0.1, 20);
  c.position.set(0, 1.02, 3.55);
  c.lookAt(0, 0.90, 0);

  // Studio 3-point lighting (key + cyan rim + warm fill)
  sc.add(new T.HemisphereLight(0xdff3ff, 0x162b3d, 1.35));
  const key = new T.DirectionalLight(0xfff4e0, 2.2); key.position.set(2.4, 3.5, 3.2); sc.add(key);
  const rim = new T.DirectionalLight(0x38bdf8, 1.5); rim.position.set(-2.5, 2.2, -2.5); sc.add(rim);

  // Glowing AAA studio pedestal
  const ped = new T.Mesh(new T.CylinderGeometry(.68, .76, .10, 32), new T.MeshStandardMaterial({ color: 0x0c2438, roughness: .4, metalness: .35 }));
  ped.position.y = -.05; sc.add(ped);
  const ring = new T.Mesh(new T.TorusGeometry(.69, .016, 10, 48), new T.MeshBasicMaterial({ color: 0xcaff42 }));
  ring.rotation.x = Math.PI / 2; ring.position.y = .005; sc.add(ring);

  canvas.onpointerdown = (e) => { lobbyPreview.dragging = true; lobbyPreview.lastX = e.clientX; canvas.setPointerCapture(e.pointerId); };
  canvas.onpointerup = () => { lobbyPreview.dragging = false; };
  canvas.onpointermove = (e) => {
   if (!lobbyPreview.dragging) return;
   lobbyPreview.rotY += (e.clientX - lobbyPreview.lastX) * 0.012;
   lobbyPreview.lastX = e.clientX;
  };
  Object.assign(lobbyPreview, { renderer: ren, scene: sc, cam: c });
 } catch {}
}

function updateLobbyPreview() {
 const name = (document.getElementById('mpName')?.value || 'Talaba').trim() || 'Talaba';
 const gender = document.getElementById('mpGender')?.value === 'female' ? 'female' : 'male';
 const faculty = document.getElementById('mpFaculty')?.value || 'Davolash';
 const course = document.getElementById('mpCourse')?.value || '1-kurs';
 const coat = document.getElementById('mpCoat')?.value || 'white';
 const hair = document.getElementById('mpHair')?.value || 'black';
 const glasses = !!document.getElementById('mpGlasses')?.checked;
 const steth = !!document.getElementById('mpSteth')?.checked;

 const idN = document.getElementById('mpIdName'), idC = document.getElementById('mpIdCourse'), idF = document.getElementById('mpIdFac');
 if (idN) idN.textContent = name;
 if (idC) idC.textContent = course;
 if (idF) { idF.textContent = faculty; idF.style.background = MP_FAC_COLORS[faculty] || '#0ea5e9'; }

 initLobby3DPreview();
 if (!lobbyPreview.scene) return;
 if (lobbyPreview.avatar) lobbyPreview.scene.remove(lobbyPreview.avatar);
 lobbyPreview.avatar = buildAAACharacterMesh({ ...cityPlus.look(), name, gender, faculty, coat, hair, glasses, steth }, false).group;
 lobbyPreview.avatar.rotation.y = lobbyPreview.rotY;
 lobbyPreview.scene.add(lobbyPreview.avatar);
}

function startLobbyPreviewLoop() {
 cancelAnimationFrame(lobbyPreview.raf);
 const tick = () => {
  if (!mpModal.open) return;
  if (lobbyPreview.avatar && !lobbyPreview.dragging) lobbyPreview.rotY += 0.008;
  if (lobbyPreview.avatar) lobbyPreview.avatar.rotation.y = lobbyPreview.rotY;
  if (lobbyPreview.renderer && lobbyPreview.scene && lobbyPreview.cam) {
   const canvas=lobbyPreview.renderer.domElement
   if(canvas.clientHeight){
    lobbyPreview.cam.aspect=canvas.clientWidth/canvas.clientHeight
    lobbyPreview.cam.position.z=Math.max(3.6,3.7*(lobbyPreview.avatar?.scale.y||1))
    lobbyPreview.cam.updateProjectionMatrix()
   }
   lobbyPreview.renderer.render(lobbyPreview.scene, lobbyPreview.cam);
  }
  lobbyPreview.raf = requestAnimationFrame(tick);
 };
 lobbyPreview.raf = requestAnimationFrame(tick);
}

function setupMultiplayerUI() {
 initLive3DBoards();
 const nameIn = document.getElementById('mpName');
 const genIn = document.getElementById('mpGender');
 const facIn = document.getElementById('mpFaculty');
 const courseIn = document.getElementById('mpCourse');
 const coatIn = document.getElementById('mpCoat');
 const hairIn = document.getElementById('mpHair');
 const glassesIn = document.getElementById('mpGlasses');
 const stethIn = document.getElementById('mpSteth');
 const roomIn = document.getElementById('mpRoom');
 const passIn = document.getElementById('mpPass');

 const urlRoom = new URLSearchParams(location.search).get('room');
 if (urlRoom) mpState.room = urlRoom.trim().slice(0, 24);

 if (nameIn) nameIn.value = mpState.name;
 if (genIn) genIn.value = mpState.gender;
 if (facIn) facIn.value = mpState.faculty;
 if (courseIn) courseIn.value = mpState.course;
 if (coatIn) coatIn.value = mpState.coat;
 if (hairIn) hairIn.value = mpState.hair;
 if (glassesIn) glassesIn.checked = mpState.glasses;
 if (stethIn) stethIn.checked = mpState.steth;
 if (roomIn) roomIn.value = mpState.room;

 // Interactive AAA Male / Female Gender Switch
 const genWrap = document.getElementById('mpGenderRow');
 if (genWrap && genIn) {
  genWrap.querySelectorAll('.mp-gender').forEach(b => {
   b.classList.toggle('active', b.dataset.val === genIn.value);
   b.onclick = () => {
    genIn.value = b.dataset.val;
    genWrap.querySelectorAll('.mp-gender').forEach(x => x.classList.toggle('active', x === b));
    updateLobbyPreview();
   };
  });
 }

 // Interactive AAA Faculty Chips
 const facWrap = document.getElementById('mpFacChips');
 if (facWrap && facIn) {
  facWrap.innerHTML = Object.entries(MP_FAC_COLORS).map(([f, col]) =>
   `<button type="button" class="mp-chip ${f === facIn.value ? 'active' : ''}" data-val="${esc(f)}"><i style="background:${col}"></i>${esc(f)}</button>`
  ).join('');
  for (const b of facWrap.querySelectorAll('.mp-chip')) {
   b.onclick = () => {
    facIn.value = b.dataset.val;
    facWrap.querySelectorAll('.mp-chip').forEach(x => x.classList.toggle('active', x === b));
    updateLobbyPreview();
   };
  }
 }

 // Interactive AAA Coat & Hair Swatches
 const coatOpts = [
  ['white', 'Oq xalat', '#f1f4f7'],
  ['blue', 'Ko‘k xirurg', '#2b7cb3'],
  ['navy', 'To‘q ko‘k', '#1d344c'],
  ['green', 'Yashil forma', '#1f855b'],
 ];
 const coatWrap = document.getElementById('mpCoatSwatches');
 if (coatWrap && coatIn) {
  coatWrap.innerHTML = coatOpts.map(([k, lbl, hex]) =>
   `<button type="button" class="mp-swatch ${k === coatIn.value ? 'active' : ''}" data-val="${k}"><i style="background:${hex}"></i>${lbl}</button>`
  ).join('');
  for (const b of coatWrap.querySelectorAll('.mp-swatch')) {
   b.onclick = () => {
    coatIn.value = b.dataset.val;
    coatWrap.querySelectorAll('.mp-swatch').forEach(x => x.classList.toggle('active', x === b));
    updateLobbyPreview();
   };
  }
 }
 const hairOpts = [['black', 'Qora', '#1c1816'], ['brown', 'Jigarrang', '#5c3a21'], ['blonde', 'Sarg‘ish', '#c29b57']];
 const hairWrap = document.getElementById('mpHairSwatches');
 if (hairWrap && hairIn) {
  hairWrap.innerHTML = hairOpts.map(([k, lbl, hex]) =>
   `<button type="button" class="mp-swatch ${k === hairIn.value ? 'active' : ''}" data-val="${k}"><i style="background:${hex}"></i>${lbl}</button>`
  ).join('');
  for (const b of hairWrap.querySelectorAll('.mp-swatch')) {
   b.onclick = () => {
    hairIn.value = b.dataset.val;
    hairWrap.querySelectorAll('.mp-swatch').forEach(x => x.classList.toggle('active', x === b));
    updateLobbyPreview();
   };
  }
 }

 if (nameIn) nameIn.oninput = updateLobbyPreview;
 if (courseIn) courseIn.onchange = updateLobbyPreview;
 if (glassesIn) glassesIn.onchange = updateLobbyPreview;
 if (stethIn) stethIn.onchange = updateLobbyPreview;

 const refBtn = document.getElementById('mpRefreshRooms');
 if (refBtn) refBtn.onclick = () => { refreshOnlineCount(); showToast('Xonalar ro‘yxati yangilandi'); };

 document.getElementById('mpBtn').onclick = () => {
  if(!mpModal.classList.contains('editing'))return serverBrowser.open()
  const errBox = document.getElementById('mpError');
  if (errBox) errBox.hidden = true;
  measureServerPing();
  updateMpBadge();
  mpModal.showModal();
  updateLobbyPreview();
  startLobbyPreviewLoop();
 };
 document.getElementById('mpCancel').onclick = () => mpModal.close();
 document.getElementById('mpLeave').onclick = () => { mpDisconnect(false); mpModal.close(); };
 document.getElementById('mpCopyLink').onclick = () => {
  const rName = (roomIn?.value || 'TDTU-Asosiy').trim().slice(0, 24) || 'TDTU-Asosiy';
  const base = location.protocol === 'file:' ? 'https://toshmi-city.onrender.com/' : location.origin + location.pathname;
  const link = `${base}?room=${encodeURIComponent(rName)}`;
  navigator.clipboard?.writeText(link).then(() => showToast('Havola nusxalandi! Telegramga yuboring')).catch(() => prompt('Havolani nusxalang:', link));
 };
 document.getElementById('mpJoin').onclick = () => {
  mpConnect({
   name: nameIn?.value, gender: genIn?.value, faculty: facIn?.value, course: courseIn?.value,
   coat: coatIn?.value, hair: hairIn?.value, glasses: glassesIn?.checked, steth: stethIn?.checked,
   room: roomIn?.value, password: passIn?.value,
  });
 };

 // Tab board, Notice board, 401 Blackboard modal buttons
 document.getElementById('tabClose').onclick = () => toggleTabBoard(false);
 document.getElementById('noticeClose').onclick = () => { boardModal.close(); if (active && !large) r.domElement.requestPointerLock?.()?.catch?.(() => {}); };
 document.getElementById('noticeSend').onclick = () => {
  const inp = document.getElementById('noticeInput');
  const txt = inp.value.trim();
  if (!txt) return;
  inp.value = '';
  if (mpState.connected && mpState.ws?.readyState === 1) {
   mpState.ws.send(JSON.stringify({ type: 'notice_add', text: txt }));
  } else {
   mpState.notices.unshift({ author: `${mpState.name} (${mpState.course})`, text: txt, time: getTashkentTime().label });
   if (mpState.notices.length > 8) mpState.notices.pop();
   redrawLiveNoticeBoard(); renderNoticeModalList();
  }
  showToast('E’lon devorga osildi!');
 };
 document.getElementById('bbClose').onclick = () => { blackboardModal.close(); if (active && !large) r.domElement.requestPointerLock?.()?.catch?.(() => {}); };
 document.getElementById('bbSend').onclick = () => {
  const title = document.getElementById('bbTitle').value.trim() || '401 · MA’RUZA ZALI';
  const body = document.getElementById('bbBody').value.trim();
  if (!body) return;
  if (mpState.connected && mpState.ws?.readyState === 1) {
   mpState.ws.send(JSON.stringify({ type: 'blackboard_set', title, body }));
  } else {
   mpState.blackboard = { title, body, author: `${mpState.name} (${mpState.faculty})`, time: getTashkentTime().label };
   redrawLiveBlackboard();
  }
  if (typeof unlockAch === 'function') unlockAch('board401');
  blackboardModal.close();
  if (active && !large) r.domElement.requestPointerLock?.()?.catch?.(() => {});
  showToast('401-xona doskasi yangilandi!');
 };

 measureServerPing();
 if (location.protocol !== 'file:') setInterval(() => { if (!active) refreshOnlineCount(); }, 15000);
}
