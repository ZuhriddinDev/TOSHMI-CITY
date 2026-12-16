// TOSHMI CITY — Secure Real-Time Student Multiplayer, Live 3D Boards, Tab List, Emotes & WebRTC Proximity Voice
const mpState = {
 ws: null,
 connected: false,
 id: null,
 room: 'TDTU-Asosiy',
 password: '',
 name: 'Talaba',
 faculty: 'Davolash',
 course: '1-kurs',
 coat: 'white',
 hair: 'black',
 glasses: false,
 steth: true,
 count: 1,
 ping: 0,
 pingSentAt: 0,
 players: new Map(), // id -> { state, target, targetYaw, group, limbs, tag, phase, emoteUntil }
 notices: [{ author: 'TDTU Talabalar kengashi', text: 'Xush kelibsiz! 401-xonada ochiq muhokama va 201-xonada kutubxona ishlamoqda.', time: '09:00' }],
 blackboard: { title: '401 · MA’RUZA ZALI', body: 'Toshkent davlat tibbiyot universiteti\nTalabalar jonli doskasi — yozish uchun E bosing', author: 'TDTU', time: '09:00' },
 lastSent: 0,
 lastPosKey: '',
 voiceOn: false,
 localStream: null,
 peers: new Map(), // id -> { pc, audio }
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
 const saved = JSON.parse(localStorage.toshmi_mp || 'null');
 if (saved) {
  Object.assign(mpState, {
   name: saved.name || 'Talaba',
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
 const line1 = prefix + p.name;
 const line2 = `${p.faculty} · ${p.course}`;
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
 const torsoPts = [[.68, .002], [.68, .212], [.84, .198], [1.07, .168], [1.26, .202], [1.37, .222], [1.43, .180], [1.46, .080], [1.46, .001]];
 const torso = new T.LatheGeometry(torsoPts.map(([y, r]) => new T.Vector2(r, y)), 18, Math.PI, Math.PI * 2);
 torso.computeVertexNormals();
 const leg = new T.CylinderGeometry(.078, .056, .68, 14);
 const arm = new T.CylinderGeometry(.064, .048, .56, 14);
 const shoulder = new T.SphereGeometry(.076, 12, 10);
 const hairCap = new T.SphereGeometry(.148, 20, 14, 0, Math.PI * 2, 0, Math.PI * .56);
 const hairBack = new T.SphereGeometry(.11, 14, 10);
 const neck = new T.CylinderGeometry(.056, .062, .14, 12);
 const hand = new T.SphereGeometry(.044, 10, 8);
 const shadow = new T.CircleGeometry(.34, 14);
 _mpAvatarGeos = { torso, leg, arm, shoulder, hairCap, hairBack, neck, hand, shadow };
 return _mpAvatarGeos;
}

function buildRemoteAvatar(p) {
 const g = new T.Group();
 const geos = getMpAvatarGeos();
 const faceTex = typeof getAAAFaceTexture === 'function' ? getAAAFaceTexture() : null;
 const coatTex = typeof getAAACoatTexture === 'function' ? getAAACoatTexture() : null;
 const headGeo = typeof getAAAHeadGeo === 'function' ? getAAAHeadGeo() : new T.SphereGeometry(.14, 20, 16, -Math.PI / 2, Math.PI * 2);

 const coatMat = new T.MeshStandardMaterial({ color: MP_COATS[p.coat] || MP_COATS.white, map: coatTex, roughness: .64 });
 const coatSolidMat = new T.MeshStandardMaterial({ color: MP_COATS[p.coat] || MP_COATS.white, roughness: .64 });
 const skinMat = new T.MeshStandardMaterial({ color: 0xe0b291, roughness: .72 });
 const faceMat = new T.MeshStandardMaterial({ color: 0xe0b291, map: faceTex, roughness: .70 });
 const hairMat = new T.MeshStandardMaterial({ color: MP_HAIRS[p.hair] || MP_HAIRS.black, roughness: .84 });
 const pantsMat = new T.MeshStandardMaterial({ color: 0x1e293b, roughness: .76 });
 const shoeMat = new T.MeshStandardMaterial({ color: 0x1e242c, roughness: .58 });
 const soleMat = new T.MeshStandardMaterial({ color: 0xf4f7fa, roughness: .82 });

 // Soft ground contact shadow (0 shadow-map cost -> 60 FPS even with 30 students!)
 const sh = new T.Mesh(geos.shadow, new T.MeshBasicMaterial({ color: 0x101820, transparent: true, opacity: .28, depthWrite: false }));
 sh.rotation.x = -Math.PI / 2; sh.position.y = .04; g.add(sh);

 // Tailored medical coat torso + neck + sculpted AAA painted head
 const torso = new T.Mesh(geos.torso, coatMat);
 torso.scale.set(1, 1, .72); g.add(torso);
 const neck = new T.Mesh(geos.neck, skinMat);
 neck.position.y = 1.49; g.add(neck);
 const head = new T.Mesh(headGeo, faceMat);
 head.scale.set(.96, 1.08, 1.02); head.position.set(0, 1.635, .01); g.add(head);
 const hair = new T.Mesh(geos.hairCap, hairMat);
 hair.scale.set(1.02, 1.02, 1.06); hair.position.set(0, 1.662, -.008); g.add(hair);
 const hairB = new T.Mesh(geos.hairBack, hairMat);
 hairB.scale.set(1.0, .82, .72); hairB.position.set(0, 1.63, -.072); g.add(hairB);
 for (const sx of [-1, 1]) {
  const ear = new T.Mesh(geos.hand, skinMat);
  ear.scale.set(.32, .65, .36); ear.position.set(sx * .134, 1.622, 0); g.add(ear);
  const shCap = new T.Mesh(geos.shoulder, coatSolidMat);
  shCap.position.set(sx * .225, 1.365, 0); g.add(shCap);
 }
 // Faculty color badge over coat chest
 const badge = new T.Mesh(new T.BoxGeometry(.072, .024, .014), new T.MeshBasicMaterial({ color: MP_FAC_COLORS[p.faculty] || '#0ea5e9' }));
 badge.position.set(-.095, 1.29, .152); g.add(badge);

 // Optional 3D glasses
 if (p.glasses) {
  const glMat = new T.MeshStandardMaterial({ color: 0x111827, metalness: .65, roughness: .2 });
  for (const sx of [-.044, .044]) {
   const lens = new T.Mesh(new T.BoxGeometry(.056, .034, .016), glMat);
   lens.position.set(sx, 1.644, .142); g.add(lens);
  }
  const bridge = new T.Mesh(new T.BoxGeometry(.036, .01, .016), glMat);
  bridge.position.set(0, 1.648, .145); g.add(bridge);
 }

 // Optional 3D stethoscope around neck
 if (p.steth) {
  const stMat = new T.MeshStandardMaterial({ color: 0x1e293b, roughness: .42 });
  const ring = new T.Mesh(new T.TorusGeometry(.125, .015, 8, 16, Math.PI * 1.4), stMat);
  ring.position.set(0, 1.44, .03); ring.rotation.x = Math.PI / 2; ring.rotation.z = -.7; g.add(ring);
  const bell = new T.Mesh(new T.CylinderGeometry(.028, .028, .016, 10), new T.MeshStandardMaterial({ color: 0xdbe4ec, metalness: .82, roughness: .2 }));
  bell.position.set(.09, 1.24, .168); bell.rotation.x = Math.PI / 2; g.add(bell);
 }

 const limbs = [];
 for (const sx of [-1, 1]) {
  const legPiv = new T.Group();
  legPiv.position.set(sx * .094, .74, 0);
  const leg = new T.Mesh(geos.leg, pantsMat);
  leg.position.y = -.34; legPiv.add(leg);
  const shoe = new T.Mesh(new T.BoxGeometry(.11, .078, .235), shoeMat);
  shoe.position.set(0, -.685, .04); legPiv.add(shoe);
  const sole = new T.Mesh(new T.BoxGeometry(.116, .025, .242), soleMat);
  sole.position.set(0, -.728, .04); legPiv.add(sole);
  g.add(legPiv); limbs.push(legPiv);

  const armPiv = new T.Group();
  armPiv.position.set(sx * .232, 1.36, 0);
  armPiv.rotation.z = sx * .06;
  const arm = new T.Mesh(geos.arm, coatSolidMat);
  arm.position.y = -.28; armPiv.add(arm);
  const hand = new T.Mesh(geos.hand, skinMat);
  hand.position.y = -.58; armPiv.add(hand);
  g.add(armPiv); limbs.push(armPiv);
 }

 const entry = {
  state: { ...p },
  target: new T.Vector3(p.x, (p.y || 1.72) - 1.72, p.z),
  targetYaw: (p.yaw || 0) + Math.PI,
  group: g,
  limbs,
  tag: null,
  phase: Math.random() * 6,
  emoteUntil: 0,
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
 for (const id of [...mpState.players.keys()]) removeRemotePlayer(id);
}

// ============================================================================
// 3. PROXIMITY VOICE CHAT (WEBRTC DTLS-SRTP + 15m SPATIAL ATTENUATION)
// ============================================================================
const RTC_CFG = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };

function closeVoicePeer(id) {
 const peer = mpState.peers.get(id);
 if (!peer) return;
 try { peer.pc.close(); } catch {}
 if (peer.audio) { peer.audio.srcObject = null; peer.audio.remove(); }
 mpState.peers.delete(id);
}

function createVoicePeer(remoteId, initiator) {
 closeVoicePeer(remoteId);
 if (!window.RTCPeerConnection) return null;
 const pc = new RTCPeerConnection(RTC_CFG);
 const audio = document.createElement('audio');
 audio.autoplay = true;
 audio.volume = 0;
 document.body.append(audio);

 if (mpState.localStream) {
  for (const track of mpState.localStream.getTracks()) pc.addTrack(track, mpState.localStream);
 }
 pc.ontrack = (ev) => {
  audio.srcObject = ev.streams[0];
  audio.play().catch(() => {});
 };
 pc.onicecandidate = (ev) => {
  if (ev.candidate && mpState.ws?.readyState === 1) {
   mpState.ws.send(JSON.stringify({ type: 'rtc_ice', to: remoteId, candidate: ev.candidate }));
  }
 };
 mpState.peers.set(remoteId, { pc, audio });
 if (initiator) {
  pc.createOffer().then(o => pc.setLocalDescription(o)).then(() => {
   if (mpState.ws?.readyState === 1) mpState.ws.send(JSON.stringify({ type: 'rtc_offer', to: remoteId, sdp: pc.localDescription }));
  }).catch(() => {});
 }
 return mpState.peers.get(remoteId);
}

async function toggleVoiceChat() {
 if (!mpState.connected) { showToast('Ovozli aloqa uchun Multiplayer’ga kiring'); return; }
 const badge = document.getElementById('voiceBadge');
 if (mpState.voiceOn) {
  mpState.voiceOn = false;
  if (mpState.localStream) { mpState.localStream.getTracks().forEach(t => t.stop()); mpState.localStream = null; }
  for (const id of [...mpState.peers.keys()]) closeVoicePeer(id);
  if (mpState.ws?.readyState === 1) mpState.ws.send(JSON.stringify({ type: 'voice_state', on: false }));
  if (badge) { badge.classList.remove('on'); badge.textContent = '🔇 Ovoz: O‘chiq · N'; }
  showToast('Mikrofon o‘chirildi');
  return;
 }
 if (!navigator.mediaDevices?.getUserMedia) { showToast('Brauzer mikrofonni qo‘llab-quvvatlamaydi'); return; }
 try {
  mpState.localStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
  mpState.voiceOn = true;
  if (mpState.ws?.readyState === 1) mpState.ws.send(JSON.stringify({ type: 'voice_state', on: true }));
  if (badge) { badge.hidden = false; badge.classList.add('on'); badge.textContent = '🎙️ Ovoz: Yoniq (15 m) · N'; }
  for (const remoteId of mpState.players.keys()) createVoicePeer(remoteId, true);
  showToast('Ovozli aloqa yoqildi (15 m ichida eshitiladi)');
 } catch {
  showToast('Mikrofonga ruxsat berilmadi');
 }
}

function updateVoiceProximity() {
 if (!mpState.peers.size) return;
 const master = prefs.sound ? (prefs.volume ?? 80) / 100 : 0;
 for (const [id, peer] of mpState.peers) {
  const entry = mpState.players.get(id);
  if (!entry || !peer.audio) continue;
  const d = Math.hypot(entry.group.position.x - pos.x, entry.group.position.z - pos.z);
  const sameFloor = entry.state.level === level;
  const atten = sameFloor ? Math.max(0, Math.min(1, 1 - (d - 3) / 12)) : 0;
  peer.audio.volume = atten * master;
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
function mpConnect(opts = {}) {
 mpDisconnect(true);
 const errBox = document.getElementById('mpError');
 if (errBox) errBox.hidden = true;

 mpState.name = (opts.name || mpState.name || 'Talaba').trim().slice(0, 20) || 'Talaba';
 mpState.faculty = MP_FAC_COLORS[opts.faculty] ? opts.faculty : 'Davolash';
 mpState.course = opts.course || '1-kurs';
 mpState.coat = MP_COATS[opts.coat] ? opts.coat : 'white';
 mpState.hair = MP_HAIRS[opts.hair] ? opts.hair : 'black';
 mpState.glasses = !!opts.glasses;
 mpState.steth = opts.steth !== false;
 mpState.room = (opts.room || 'TDTU-Asosiy').trim().slice(0, 24) || 'TDTU-Asosiy';
 mpState.password = String(opts.password || '').trim().slice(0, 32);

 try {
  localStorage.toshmi_mp = JSON.stringify({
   name: mpState.name, faculty: mpState.faculty, course: mpState.course,
   coat: mpState.coat, hair: mpState.hair, glasses: mpState.glasses, steth: mpState.steth, room: mpState.room,
  });
 } catch {}

 let ws;
 try { ws = new WebSocket(mpServerUrl()); } catch { showToast('Serverga ulanib bo‘lmadi'); return; }
 mpState.ws = ws;

 ws.onopen = () => {
  ws.send(JSON.stringify({
   type: 'join',
   name: mpState.name, faculty: mpState.faculty, course: mpState.course,
   coat: mpState.coat, hair: mpState.hair, glasses: mpState.glasses, steth: mpState.steth,
   room: mpState.room, password: mpState.password, ping: mpState.ping,
   x: pos.x, y: pos.y, z: pos.z, yaw, level, place: currentZoneLabel(),
  }));
 };

 ws.onmessage = (ev) => {
  let msg;
  try { msg = JSON.parse(ev.data); } catch { return; }

  if (msg.type === 'join_error') {
   if (errBox) { errBox.textContent = msg.reason || 'Xonaga kirib bo‘lmadi'; errBox.hidden = false; }
   showToast(msg.reason || 'Xonaga kirib bo‘lmadi');
   if (!mpModal.open) mpModal.showModal();
   mpDisconnect(true);
   return;
  }

  if (msg.type === 'ping_res') {
   mpState.ping = Math.max(1, Math.round(performance.now() - mpState.pingSentAt));
   return;
  }

  if (msg.type === 'welcome') {
   mpState.connected = true;
   mpState.id = msg.id;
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
   if (mpModal.open) mpModal.close();
   if (!active && typeof start === 'function' && campusRoot) start();
   showToast(`Multiplayer ulandi: ${mpState.room} (${mpState.count} talaba)`);
  } else if (msg.type === 'join' && msg.player && msg.player.id !== mpState.id) {
   removeRemotePlayer(msg.player.id);
   mpState.players.set(msg.player.id, buildRemoteAvatar(msg.player));
   mpState.count = msg.count || (mpState.players.size + 1);
   updateMpBadge();
   mpPushStateNow();
   if (mpState.voiceOn) createVoicePeer(msg.player.id, true);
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
  } else if (msg.type === 'voice_state') {
   const entry = mpState.players.get(msg.id);
   if (entry) { entry.state.voice = !!msg.on; refreshAvatarTag(entry); }
  } else if (msg.type === 'rtc_offer' && msg.from && msg.sdp) {
   const peer = createVoicePeer(msg.from, false);
   if (peer) {
    peer.pc.setRemoteDescription(new RTCSessionDescription(msg.sdp))
     .then(() => peer.pc.createAnswer())
     .then(ans => peer.pc.setLocalDescription(ans))
     .then(() => { if (mpState.ws?.readyState === 1) mpState.ws.send(JSON.stringify({ type: 'rtc_answer', to: msg.from, sdp: peer.pc.localDescription })); })
     .catch(() => {});
   }
  } else if (msg.type === 'rtc_answer' && msg.from && msg.sdp) {
   const peer = mpState.peers.get(msg.from);
   if (peer) peer.pc.setRemoteDescription(new RTCSessionDescription(msg.sdp)).catch(() => {});
  } else if (msg.type === 'rtc_ice' && msg.from && msg.candidate) {
   const peer = mpState.peers.get(msg.from);
   if (peer) peer.pc.addIceCandidate(new RTCIceCandidate(msg.candidate)).catch(() => {});
  }
 };

 ws.onclose = () => {
  const was = mpState.connected;
  mpState.connected = false;
  mpState.ws = null;
  if (mpState.voiceOn) toggleVoiceChat();
  clearRemotePlayers();
  updateMpBadge();
  if (was) showToast('Multiplayer aloqasi uzildi');
 };
}

function mpDisconnect(silent = false) {
 if (mpState.voiceOn) {
  mpState.voiceOn = false;
  if (mpState.localStream) { mpState.localStream.getTracks().forEach(t => t.stop()); mpState.localStream = null; }
 }
 if (mpState.ws) {
  const w = mpState.ws; mpState.ws = null; mpState.connected = false;
  try { w.close(); } catch {}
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
 const seatOffsets = [[-.38, .28, .12], [.38, .28, .12], [-.38, .28, -.68], [.38, .28, -.68]];
 for (const entry of mpState.players.values()) {
  const carObj = entry.state.carId && typeof cityVehicles !== 'undefined'
   ? cityVehicles.find(c => c.id === entry.state.carId) : null;
  if (carObj) {
   // Real-time seated inside the 3D GLB car (driver or passenger 1..3) with ZERO roof clipping!
   const [ox, oy, oz] = seatOffsets[Math.max(0, Math.min(3, entry.state.seatIdx))] || seatOffsets[0];
   const sinY = Math.sin(carObj.yaw), cosY = Math.cos(carObj.yaw);
   entry.group.position.set(carObj.x + ox * cosY + oz * sinY, oy, carObj.z - ox * sinY + oz * cosY);
   entry.group.rotation.y = carObj.yaw;
  } else {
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

  // Natural walking, sprinting, sitting & idle animations
  const speedMul = entry.state.sprint ? 14 : 9.5;
  if (entry.state.moving && !carObj) entry.phase += dt * speedMul;
  const swing = (entry.state.moving && !carObj) ? Math.sin(entry.phase) * (entry.state.sprint ? .72 : .52) : 0;
  const isSit = entry.state.seated || !!carObj;
  entry.limbs.forEach((l, j) => {
   const targetRot = isSit ? (j % 2 === 0 ? -1.35 : -.45) : (j === 0 || j === 3 ? swing : -swing);
   l.rotation.x += (targetRot - l.rotation.x) * Math.min(1, dt * 16);
  });

  // Scale floating nametag gently with distance so friends stay legible across the campus plaza
  if (entry.tag) {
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
 updateVoiceProximity();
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

function buildLobbyPreviewMesh(cfg) {
 const g = new T.Group();
 const geos = getMpAvatarGeos();
 const faceTex = typeof getAAAFaceTexture === 'function' ? getAAAFaceTexture() : null;
 const coatTex = typeof getAAACoatTexture === 'function' ? getAAACoatTexture() : null;
 const headGeo = typeof getAAAHeadGeo === 'function' ? getAAAHeadGeo() : new T.SphereGeometry(.14, 20, 16, -Math.PI / 2, Math.PI * 2);

 const coatMat = new T.MeshStandardMaterial({ color: MP_COATS[cfg.coat] || MP_COATS.white, map: coatTex, roughness: .62 });
 const coatSolidMat = new T.MeshStandardMaterial({ color: MP_COATS[cfg.coat] || MP_COATS.white, roughness: .62 });
 const skinMat = new T.MeshStandardMaterial({ color: 0xe0b291, roughness: .70 });
 const faceMat = new T.MeshStandardMaterial({ color: 0xe0b291, map: faceTex, roughness: .68 });
 const hairMat = new T.MeshStandardMaterial({ color: MP_HAIRS[cfg.hair] || MP_HAIRS.black, roughness: .82 });
 const pantsMat = new T.MeshStandardMaterial({ color: 0x1e293b, roughness: .75 });
 const shoeMat = new T.MeshStandardMaterial({ color: 0x1e242c, roughness: .55 });
 const soleMat = new T.MeshStandardMaterial({ color: 0xf4f7fa, roughness: .8 });

 const torso = new T.Mesh(geos.torso, coatMat); torso.scale.set(1, 1, .72); g.add(torso);
 const neck = new T.Mesh(geos.neck, skinMat); neck.position.y = 1.49; g.add(neck);
 const head = new T.Mesh(headGeo, faceMat); head.scale.set(.96, 1.08, 1.02); head.position.set(0, 1.635, .01); g.add(head);
 const hair = new T.Mesh(geos.hairCap, hairMat); hair.scale.set(1.02, 1.02, 1.06); hair.position.set(0, 1.662, -.008); g.add(hair);
 const hairB = new T.Mesh(geos.hairBack, hairMat); hairB.scale.set(1, .82, .72); hairB.position.set(0, 1.63, -.072); g.add(hairB);
 for (const sx of [-1, 1]) {
  const ear = new T.Mesh(geos.hand, skinMat); ear.scale.set(.32, .65, .36); ear.position.set(sx * .134, 1.622, 0); g.add(ear);
  const shCap = new T.Mesh(geos.shoulder, coatSolidMat); shCap.position.set(sx * .225, 1.365, 0); g.add(shCap);
  const leg = new T.Mesh(geos.leg, pantsMat); leg.position.set(sx * .094, .40, 0); g.add(leg);
  const shoe = new T.Mesh(new T.BoxGeometry(.11, .078, .235), shoeMat); shoe.position.set(sx * .094, .055, .04); g.add(shoe);
  const sole = new T.Mesh(new T.BoxGeometry(.116, .025, .242), soleMat); sole.position.set(sx * .094, .012, .04); g.add(sole);
  const armPiv = new T.Group(); armPiv.position.set(sx * .232, 1.36, 0); armPiv.rotation.z = sx * .09;
  const arm = new T.Mesh(geos.arm, coatSolidMat); arm.position.y = -.28; armPiv.add(arm);
  const hand = new T.Mesh(geos.hand, skinMat); hand.position.y = -.58; armPiv.add(hand);
  g.add(armPiv);
 }
 const badge = new T.Mesh(new T.BoxGeometry(.072, .024, .014), new T.MeshBasicMaterial({ color: MP_FAC_COLORS[cfg.faculty] || '#0ea5e9' }));
 badge.position.set(-.095, 1.29, .152); g.add(badge);
 if (cfg.glasses) {
  const glMat = new T.MeshStandardMaterial({ color: 0x111827, metalness: .65, roughness: .2 });
  for (const sx of [-.044, .044]) { const l = new T.Mesh(new T.BoxGeometry(.056, .034, .016), glMat); l.position.set(sx, 1.644, .142); g.add(l); }
  const br = new T.Mesh(new T.BoxGeometry(.036, .01, .016), glMat); br.position.set(0, 1.648, .145); g.add(br);
 }
 if (cfg.steth) {
  const stMat = new T.MeshStandardMaterial({ color: 0x1e293b, roughness: .42 });
  const ring = new T.Mesh(new T.TorusGeometry(.125, .015, 8, 16, Math.PI * 1.4), stMat);
  ring.position.set(0, 1.44, .03); ring.rotation.x = Math.PI / 2; ring.rotation.z = -.7; g.add(ring);
  const bell = new T.Mesh(new T.CylinderGeometry(.028, .028, .016, 10), new T.MeshStandardMaterial({ color: 0xdbe4ec, metalness: .82, roughness: .2 }));
  bell.position.set(.09, 1.24, .168); bell.rotation.x = Math.PI / 2; g.add(bell);
 }
 return g;
}

function updateLobbyPreview() {
 const name = (document.getElementById('mpName')?.value || 'Talaba').trim() || 'Talaba';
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
 lobbyPreview.avatar = buildLobbyPreviewMesh({ faculty, coat, hair, glasses, steth });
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
   lobbyPreview.renderer.render(lobbyPreview.scene, lobbyPreview.cam);
  }
  lobbyPreview.raf = requestAnimationFrame(tick);
 };
 lobbyPreview.raf = requestAnimationFrame(tick);
}

function setupMultiplayerUI() {
 initLive3DBoards();
 const nameIn = document.getElementById('mpName');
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
 if (facIn) facIn.value = mpState.faculty;
 if (courseIn) courseIn.value = mpState.course;
 if (coatIn) coatIn.value = mpState.coat;
 if (hairIn) hairIn.value = mpState.hair;
 if (glassesIn) glassesIn.checked = mpState.glasses;
 if (stethIn) stethIn.checked = mpState.steth;
 if (roomIn) roomIn.value = mpState.room;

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
   name: nameIn?.value, faculty: facIn?.value, course: courseIn?.value,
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
