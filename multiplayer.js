// TOSHMI CITY — Real-Time WebSocket Multiplayer (Avatars, Rooms, Chat, Emotes & Map Sync)
const mpState = {
 ws: null,
 connected: false,
 id: null,
 room: 'TDTU-Asosiy',
 name: 'Talaba',
 course: '1-kurs',
 coat: 'white',
 count: 1,
 players: new Map(), // id -> { state, target, group, limbs, tag, emoteSprite, emoteUntil }
 lastSent: 0,
 lastPosKey: '',
};

try {
 const saved = JSON.parse(localStorage.toshmi_mp || 'null');
 if (saved) Object.assign(mpState, { name: saved.name || 'Talaba', course: saved.course || '1-kurs', coat: saved.coat || 'white', room: saved.room || 'TDTU-Asosiy' });
} catch {}

const MP_COATS = {
 white: 0xf1f4f7,
 blue: 0x2b7cb3,
 navy: 0x1d344c,
 green: 0x1f855b,
};

function mpServerUrl() {
 if (location.protocol === 'file:') return 'wss://toshmi-city.onrender.com/ws';
 const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
 return proto + '//' + location.host + '/ws';
}

function makeNameSprite(name, course, emote = '') {
 const c = document.createElement('canvas');
 c.width = 512; c.height = 128;
 const ctx = c.getContext('2d');
 ctx.clearRect(0, 0, 512, 128);
 const text = (emote ? emote + '  ' : '') + name + ' · ' + course;
 ctx.font = '800 32px Arial';
 const w = Math.min(490, ctx.measureText(text).width + 44);
 ctx.fillStyle = 'rgba(8, 26, 44, 0.88)';
 ctx.beginPath(); ctx.roundRect(256 - w / 2, 24, w, 66, 20); ctx.fill();
 ctx.strokeStyle = emote ? '#caff42' : '#38bdf8';
 ctx.lineWidth = 4; ctx.stroke();
 ctx.fillStyle = '#ffffff';
 ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
 ctx.fillText(text, 256, 58, 460);
 const tx = new T.CanvasTexture(c);
 tx.colorSpace = T.SRGBColorSpace;
 const sp = new T.Sprite(new T.SpriteMaterial({ map: tx, transparent: true, depthTest: false }));
 sp.scale.set(2.3, .58, 1);
 sp.position.set(0, 2.15, 0);
 return sp;
}

function buildRemoteAvatar(p) {
 const g = new T.Group();
 const coatCol = MP_COATS[p.coat] || MP_COATS.white;
 const coatMat = new T.MeshStandardMaterial({ color: coatCol, roughness: .65 });
 const skinMat = new T.MeshStandardMaterial({ color: 0xd09976, roughness: .75 });
 const hairMat = new T.MeshStandardMaterial({ color: 0x231b17, roughness: .85 });
 const pantsMat = new T.MeshStandardMaterial({ color: 0x1e293b, roughness: .8 });

 const torso = new T.Mesh(new T.CylinderGeometry(.21, .24, .78, 12), coatMat);
 torso.position.y = 1.08; torso.castShadow = true; g.add(torso);
 const head = new T.Mesh(new T.SphereGeometry(.145, 14, 12), skinMat);
 head.position.y = 1.62; head.castShadow = true; g.add(head);
 const hair = new T.Mesh(new T.SphereGeometry(.152, 12, 8, 0, Math.PI * 2, 0, Math.PI * .58), hairMat);
 hair.position.y = 1.64; g.add(hair);

 const limbs = [];
 for (const sx of [-1, 1]) {
  const legPiv = new T.Group();
  legPiv.position.set(sx * .1, .72, 0);
  const leg = new T.Mesh(new T.CylinderGeometry(.072, .06, .72, 10), pantsMat);
  leg.position.y = -.36; legPiv.add(leg);
  g.add(legPiv); limbs.push(legPiv);

  const armPiv = new T.Group();
  armPiv.position.set(sx * .26, 1.38, 0);
  const arm = new T.Mesh(new T.CylinderGeometry(.06, .052, .62, 10), coatMat);
  arm.position.y = -.31; armPiv.add(arm);
  g.add(armPiv); limbs.push(armPiv);
 }

 const tag = makeNameSprite(p.name, p.course);
 g.add(tag);
 g.position.set(p.x, (p.y || 1.72) - 1.72, p.z);
 g.rotation.y = (p.yaw || 0) + Math.PI;
 scene.add(g);

 return {
  state: { ...p },
  target: new T.Vector3(p.x, (p.y || 1.72) - 1.72, p.z),
  targetYaw: (p.yaw || 0) + Math.PI,
  group: g,
  limbs,
  tag,
  phase: Math.random() * 6,
  emoteUntil: 0,
 };
}

function removeRemotePlayer(id) {
 const entry = mpState.players.get(id);
 if (!entry) return;
 scene.remove(entry.group);
 mpState.players.delete(id);
}

function clearRemotePlayers() {
 for (const id of [...mpState.players.keys()]) removeRemotePlayer(id);
}

function updateMpBadge() {
 const badge = document.getElementById('mpBadge');
 const status = document.getElementById('mpStatus');
 const leave = document.getElementById('mpLeave');
 if (mpState.connected) {
  if (badge) badge.textContent = '🟢 ' + mpState.count + ' onlayn';
  if (status) status.textContent = `Ulangan: ${mpState.room} · ${mpState.count} ta o‘yinchi onlayn`;
  if (leave) leave.hidden = false;
 } else {
  if (badge) badge.textContent = 'Onlayn';
  if (leave) leave.hidden = true;
 }
}

function refreshOnlineCount() {
 if (location.protocol === 'file:') return;
 fetch('/api/online').then(r => r.ok ? r.json() : null).then(data => {
  if (!data) return;
  const badge = document.getElementById('mpBadge');
  const status = document.getElementById('mpStatus');
  if (!mpState.connected) {
   if (badge) badge.textContent = data.online > 0 ? '🟢 ' + data.online + ' onlayn' : 'Onlayn';
   if (status && mpModal.open) {
    const roomsTxt = Object.entries(data.rooms || {}).map(([r, n]) => `${r} (${n})`).join(', ');
    status.textContent = data.online > 0 ? `Hozir ${data.online} ta talaba onlayn: ${roomsTxt}` : 'Hozircha server bo‘sh — birinchi bo‘lib kiring!';
   }
  }
 }).catch(() => {});
}

function mpConnect(opts = {}) {
 mpDisconnect(true);
 mpState.name = (opts.name || mpState.name || 'Talaba').trim().slice(0, 20) || 'Talaba';
 mpState.course = opts.course || mpState.course || '1-kurs';
 mpState.coat = opts.coat || mpState.coat || 'white';
 mpState.room = (opts.room || mpState.room || 'TDTU-Asosiy').trim().slice(0, 24) || 'TDTU-Asosiy';
 try {
  localStorage.toshmi_mp = JSON.stringify({ name: mpState.name, course: mpState.course, coat: mpState.coat, room: mpState.room });
 } catch {}

 let ws;
 try {
  ws = new WebSocket(mpServerUrl());
 } catch (err) {
  showToast('Serverga ulanib bo‘lmadi');
  return;
 }
 mpState.ws = ws;

 ws.onopen = () => {
  ws.send(JSON.stringify({
   type: 'join',
   name: mpState.name,
   course: mpState.course,
   coat: mpState.coat,
   room: mpState.room,
   x: pos.x, y: pos.y, z: pos.z, yaw, level,
  }));
 };

 ws.onmessage = (ev) => {
  let msg;
  try { msg = JSON.parse(ev.data); } catch { return; }

  if (msg.type === 'welcome') {
   mpState.connected = true;
   mpState.id = msg.id;
   mpState.room = msg.room;
   mpState.count = msg.count || 1;
   clearRemotePlayers();
   for (const p of (msg.players || [])) {
    if (p.id !== mpState.id) mpState.players.set(p.id, buildRemoteAvatar(p));
   }
   updateMpBadge();
   showToast(`Multiplayer ulandi: ${mpState.room} (${mpState.count} kishi)`);
  } else if (msg.type === 'join' && msg.player && msg.player.id !== mpState.id) {
   removeRemotePlayer(msg.player.id);
   mpState.players.set(msg.player.id, buildRemoteAvatar(msg.player));
   mpState.count = msg.count || (mpState.players.size + 1);
   updateMpBadge();
   showToast(`${msg.player.name} (${msg.player.course}) qo‘shildi`);
  } else if (msg.type === 'leave') {
   const left = mpState.players.get(msg.id);
   removeRemotePlayer(msg.id);
   mpState.count = msg.count || (mpState.players.size + 1);
   updateMpBadge();
   if (left) showToast(`${left.state.name} chiqib ketdi`);
  } else if (msg.type === 'state') {
   const entry = mpState.players.get(msg.id);
   if (!entry) return;
   entry.state.x = msg.x; entry.state.y = msg.y; entry.state.z = msg.z;
   entry.state.yaw = msg.yaw; entry.state.level = msg.level;
   entry.state.moving = msg.moving; entry.state.seated = msg.seated;
   entry.target.set(msg.x, (msg.y || 1.72) - 1.72, msg.z);
   entry.targetYaw = (msg.yaw || 0) + Math.PI;
  } else if (msg.type === 'chat') {
   const isMe = msg.id === mpState.id;
   if (typeof phoneData !== 'undefined') {
    phoneData.chat.push({ from: isMe ? 'Siz' : `${msg.name} (${msg.course})`, text: msg.text, me: isMe });
    if (phoneData.chat.length > 40) phoneData.chat.splice(0, phoneData.chat.length - 40);
    if (typeof mobile !== 'undefined' && mobile.open && document.getElementById('chatLog')) {
     renderPhoneApp('chat');
    } else if (!isMe) {
     showToast(`💬 ${msg.name}: ${msg.text.slice(0, 60)}`);
    }
   }
  } else if (msg.type === 'emote') {
   const entry = mpState.players.get(msg.id);
   if (entry) {
    entry.group.remove(entry.tag);
    entry.tag = makeNameSprite(entry.state.name, entry.state.course, msg.emote);
    entry.group.add(entry.tag);
    entry.emoteUntil = clock.elapsedTime + 3.5;
   }
  }
 };

 ws.onclose = () => {
  const wasConnected = mpState.connected;
  mpState.connected = false;
  mpState.ws = null;
  clearRemotePlayers();
  updateMpBadge();
  if (wasConnected) showToast('Multiplayer aloqasi uzildi');
 };

 ws.onerror = () => {
  showToast('Multiplayer serveriga ulanib bo‘lmadi');
 };
}

function mpDisconnect(silent = false) {
 if (mpState.ws) {
  const w = mpState.ws;
  mpState.ws = null;
  mpState.connected = false;
  try { w.close(); } catch {}
 }
 clearRemotePlayers();
 updateMpBadge();
 if (!silent) showToast('Multiplayerdan chiqdingiz');
}

function mpSendChat(text) {
 if (!mpState.connected || !mpState.ws || mpState.ws.readyState !== 1) return false;
 mpState.ws.send(JSON.stringify({ type: 'chat', text }));
 return true;
}

function mpSendEmote(emote = '👋') {
 if (!mpState.connected || !mpState.ws || mpState.ws.readyState !== 1) {
  showToast('Salom berish uchun Multiplayer’ga kiring');
  return false;
 }
 mpState.ws.send(JSON.stringify({ type: 'emote', emote }));
 showToast(`${emote} Salom yuborildi!`);
 return true;
}

function updateMultiplayer(t, dt, moving) {
 // Interpolate remote players smoothly
 for (const entry of mpState.players.values()) {
  const k = Math.min(1, dt * 11);
  entry.group.position.lerp(entry.target, k);
  let diff = entry.targetYaw - entry.group.rotation.y;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  entry.group.rotation.y += diff * k;
  if (entry.state.moving) entry.phase += dt * 9;
  const swing = entry.state.moving ? Math.sin(entry.phase) * .5 : 0;
  entry.limbs.forEach((l, j) => {
   l.rotation.x = entry.state.seated && j % 2 === 0 ? -1.3 : (j === 0 || j === 3 ? swing : -swing);
  });
  if (entry.emoteUntil && t > entry.emoteUntil) {
   entry.emoteUntil = 0;
   entry.group.remove(entry.tag);
   entry.tag = makeNameSprite(entry.state.name, entry.state.course);
   entry.group.add(entry.tag);
  }
 }

 // Send local player state at ~16 Hz
 if (!mpState.connected || !mpState.ws || mpState.ws.readyState !== 1) return;
 if (t - mpState.lastSent < .062) return;
 const key = `${pos.x.toFixed(2)},${pos.y.toFixed(2)},${pos.z.toFixed(2)},${yaw.toFixed(2)},${level},${moving ? 1 : 0},${seated ? 1 : 0}`;
 if (key === mpState.lastPosKey && t - mpState.lastSent < 1.0) return;
 mpState.lastSent = t;
 mpState.lastPosKey = key;
 mpState.ws.send(JSON.stringify({
  type: 'state',
  x: +pos.x.toFixed(3),
  y: +pos.y.toFixed(3),
  z: +pos.z.toFixed(3),
  yaw: +yaw.toFixed(3),
  level,
  moving: !!moving,
  seated: !!seated,
  vehicle: cityState.vehicle ? cityState.vehicle.kind : '',
 }));
}

function setupMultiplayerUI() {
 const btn = document.getElementById('mpBtn');
 const join = document.getElementById('mpJoin');
 const leave = document.getElementById('mpLeave');
 const cancel = document.getElementById('mpCancel');
 const nameIn = document.getElementById('mpName');
 const courseIn = document.getElementById('mpCourse');
 const coatIn = document.getElementById('mpCoat');
 const roomIn = document.getElementById('mpRoom');

 if (nameIn) nameIn.value = mpState.name;
 if (courseIn) courseIn.value = mpState.course;
 if (coatIn) coatIn.value = mpState.coat;
 if (roomIn) roomIn.value = mpState.room;

 for (const rb of document.querySelectorAll('#mpModal .mp-rooms button')) {
  rb.onclick = () => { if (roomIn) roomIn.value = rb.dataset.room; };
 }

 if (btn) {
  btn.onclick = () => {
   refreshOnlineCount();
   updateMpBadge();
   mpModal.showModal();
  };
 }
 if (cancel) cancel.onclick = () => mpModal.close();
 if (leave) leave.onclick = () => { mpDisconnect(false); mpModal.close(); };
 if (join) {
  join.onclick = () => {
   mpConnect({
    name: nameIn?.value,
    course: courseIn?.value,
    coat: coatIn?.value,
    room: roomIn?.value,
   });
   mpModal.close();
   if (!active && typeof start === 'function' && campusRoot) start();
  };
 }
 refreshOnlineCount();
}
