// TOSHMI CITY — AAA Mobile Touch Controls, 401 TDTU Zakovat Multiplayer Quiz & 102 3D Anatomy Atlas

window.touchInput = { x: 0, z: 0, sprint: false, active: false, gas: 0, steer: 0, brake: false };

// ============================================================================
// 1. AAA MOBILE TOUCH CONTROLS + TAPPABLE 1-8 ELEVATOR PAD
// ============================================================================
const mobileTouch = (() => {
 let enabled = false;
 let joyId = null, joyCx = 0, joyCy = 0;
 let lookId = null, lookLx = 0, lookLy = 0;
 let built = false;
 let root, pad, knob, lookZone, actE, actELbl, actF, actFLbl, actJump, actCam, actVoice, actPhone, actMap, actChat, actEmote, actPause;
 let driveBox, btnGas, btnRev, btnHand, btnHorn, btnLock, btnExitCar;
 let liftPad;

 function isTouchDevice() {
  return window.matchMedia?.('(pointer: coarse)').matches || 'ontouchstart' in window || (navigator.maxTouchPoints || 0) > 0;
 }

 function shouldEnable() {
  const pref = typeof prefs !== 'undefined' ? (prefs.touch || 'auto') : 'auto';
  if (pref === 'on') return true;
  if (pref === 'off') return false;
  return isTouchDevice();
 }

 function makeBtn(cls, html, id) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'mt-btn ' + cls;
  if (id) b.id = id;
  b.innerHTML = html;
  return b;
 }

 function bindHold(el, onDown, onUp) {
  let pid = null;
  el.addEventListener('pointerdown', e => {
   e.preventDefault(); e.stopPropagation();
   pid = e.pointerId;
   try { el.setPointerCapture(pid); } catch {}
   el.classList.add('pressed');
   onDown();
  }, { passive: false });
  const end = e => {
   if (pid !== null && e.pointerId !== pid) return;
   pid = null;
   el.classList.remove('pressed');
   onUp();
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
 }

 function bindTap(el, fn) {
  el.addEventListener('pointerdown', e => {
   e.preventDefault(); e.stopPropagation();
   el.classList.add('pressed');
  }, { passive: false });
  el.addEventListener('pointerup', e => {
   e.preventDefault(); e.stopPropagation();
   el.classList.remove('pressed');
   fn();
  }, { passive: false });
  el.addEventListener('pointercancel', () => el.classList.remove('pressed'));
 }

 function buildUI() {
  if (built) return;
  built = true;

  // Tappable 1-8 Elevator Floor Pad (works on BOTH mobile & desktop!)
  liftPad = document.createElement('div');
  liftPad.id = 'liftPad';
  liftPad.hidden = true;
  liftPad.innerHTML = `<div class="lp-title">🛗 LIFT · QAVATNI TANLANG</div><div class="lp-grid">${
   [1, 2, 3, 4, 5, 6, 7, 8].map(n => `<button type="button" data-fl="${n}">${n}-qavat</button>`).join('')
  }</div><button type="button" class="lp-close">Yopish</button>`;
  document.getElementById('hud').append(liftPad);
  for (const b of liftPad.querySelectorAll('button[data-fl]')) {
   b.onclick = () => {
    const fl = Number(b.dataset.fl);
    if (typeof actions === 'function') actions({ code: 'Digit' + fl, key: String(fl), repeat: false, preventDefault() {} });
   };
  }
  liftPad.querySelector('.lp-close').onclick = () => {
   if (typeof liftMenu !== 'undefined') liftMenu = false;
  };

  // Mobile Touch HUD Root
  root = document.createElement('div');
  root.id = 'mobileControls';
  root.hidden = true;

  // Right-side invisible camera drag zone
  lookZone = document.createElement('div');
  lookZone.className = 'mt-look';

  // Left floating analog joystick
  pad = document.createElement('div');
  pad.className = 'mt-joy-zone';
  const base = document.createElement('div');
  base.className = 'mt-joy-base';
  knob = document.createElement('div');
  knob.className = 'mt-joy-knob';
  base.append(knob);
  pad.append(base);

  // Top-right quick utility bar (below minimap/safe area)
  const topBar = document.createElement('div');
  topBar.className = 'mt-top-bar';
  actPause = makeBtn('mt-sm', '⏸', 'mtPause');
  actMap = makeBtn('mt-sm', '🗺️', 'mtMap');
  actPhone = makeBtn('mt-sm', '📱', 'mtPhone');
  actChat = makeBtn('mt-sm', '💬', 'mtChat');
  actEmote = makeBtn('mt-sm', '👋', 'mtEmote');
  actCam = makeBtn('mt-sm', '🎥', 'mtCam');
  const quick=makeBtn('mt-sm','F6','mtQuick')
  topBar.append(actPause,actMap,actPhone,actChat,actEmote,actCam,quick)
  quick.onpointerdown=e=>{
   e.preventDefault();e.stopPropagation();quick.setPointerCapture(e.pointerId);living.down()
  }
  quick.onpointermove=e=>{
   if(quick.hasPointerCapture(e.pointerId)&&campus.current==='radial')document.querySelector('.orbitRing')?.dispatchEvent(new PointerEvent('pointermove',{clientX:e.clientX,clientY:e.clientY}))
  }
  quick.onpointerup=quick.onpointercancel=()=>living.release()
  quick.oncontextmenu=e=>e.preventDefault()
  const stop=makeBtn('mt-sm','🚌','mtBus')
  topBar.append(stop)
  bindTap(stop,()=>{if(active)cityLife.transport()})

  // Right-bottom on-foot action cluster
  const footBox = document.createElement('div');
  footBox.className = 'mt-foot-box';
  actE = makeBtn('mt-act mt-e', '<b>E</b><span>Foydalanish</span>', 'mtE');
  actELbl = actE.querySelector('span');
  actF = makeBtn('mt-act mt-f', '<b>F</b><span>Mashina</span>', 'mtF');
  actFLbl = actF.querySelector('span');
  actJump = makeBtn('mt-round mt-jump', '↑', 'mtJump');
  actVoice = makeBtn('mt-round mt-voice', '🎙️', 'mtVoice');
  footBox.append(actE, actF, actJump, actVoice);

  // Driving pedal & control cluster (shown only while driving/riding!)
  driveBox = document.createElement('div');
  driveBox.className = 'mt-drive-box';
  driveBox.hidden = true;
  btnExitCar = makeBtn('mt-pill', '🚪 Tushish', 'mtExitCar');
  btnLock = makeBtn('mt-pill', '🔒 Qulf', 'mtLock');
  btnHorn = makeBtn('mt-pill', '📣 Signal', 'mtHorn');
  btnRev = makeBtn('mt-pedal mt-rev', 'TORMOZ<small>ORQA</small>', 'mtRev');
  btnHand = makeBtn('mt-pedal mt-hand', 'STOP', 'mtHand');
  btnGas = makeBtn('mt-pedal mt-gas', 'GAZ<small>▲</small>', 'mtGas');
  const dTop = document.createElement('div');
  dTop.className = 'mt-drive-top';
  dTop.append(btnExitCar, btnLock, btnHorn);
  const dPed = document.createElement('div');
  dPed.className = 'mt-drive-pedals';
  dPed.append(btnRev, btnHand, btnGas);
  driveBox.append(dTop, dPed);

  root.append(lookZone, pad, topBar, footBox, driveBox);
  document.getElementById('hud').append(root);

  // --- Analog Joystick Touch Handling ---
  const maxR = 46;
  function updateJoy(cx, cy) {
   const dx = cx - joyCx, dy = cy - joyCy;
   const dist = Math.hypot(dx, dy);
   const clamped = Math.min(maxR, dist);
   const ang = Math.atan2(dy, dx);
   const ox = Math.cos(ang) * clamped, oy = Math.sin(ang) * clamped;
   knob.style.transform = `translate3d(${ox}px, ${oy}px, 0)`;
   const mag = clamped / maxR;
   const nx = mag > 0.14 ? (ox / maxR) : 0;
   const nz = mag > 0.14 ? (oy / maxR) : 0;
   window.touchInput.x = nx;
   window.touchInput.z = nz;
   window.touchInput.steer = -nx;
   window.touchInput.sprint = mag > 0.86;
   window.touchInput.active = mag > 0.14;
   base.classList.toggle('sprinting', window.touchInput.sprint);
  }
  function resetJoy() {
   joyId = null;
   knob.style.transform = 'translate3d(0,0,0)';
   window.touchInput.x = 0;
   window.touchInput.z = 0;
   window.touchInput.steer = 0;
   window.touchInput.sprint = false;
   window.touchInput.active = false;
   base.classList.remove('active', 'sprinting');
  }
  pad.addEventListener('pointerdown', e => {
   if (joyId !== null) return;
   e.preventDefault(); e.stopPropagation();
   joyId = e.pointerId;
   try { pad.setPointerCapture(joyId); } catch {}
   const rect = base.getBoundingClientRect();
   joyCx = rect.left + rect.width / 2;
   joyCy = rect.top + rect.height / 2;
   base.classList.add('active');
   updateJoy(e.clientX, e.clientY);
  }, { passive: false });
  pad.addEventListener('pointermove', e => {
   if (e.pointerId !== joyId) return;
   e.preventDefault();
   updateJoy(e.clientX, e.clientY);
  }, { passive: false });
  pad.addEventListener('pointerup', e => { if (e.pointerId === joyId) resetJoy(); });
  pad.addEventListener('pointercancel', e => { if (e.pointerId === joyId) resetJoy(); });

  // --- Right Screen Smooth Camera Look ---
  lookZone.addEventListener('pointerdown', e => {
   if (lookId !== null) return;
   e.preventDefault();
   lookId = e.pointerId;
   lookLx = e.clientX; lookLy = e.clientY;
   try { lookZone.setPointerCapture(lookId); } catch {}
  }, { passive: false });
  lookZone.addEventListener('pointermove', e => {
   if (e.pointerId !== lookId || !active || anyModalOpen()) return;
   e.preventDefault();
   const dx = e.clientX - lookLx, dy = e.clientY - lookLy;
   lookLx = e.clientX; lookLy = e.clientY;
   const sens = (prefs.sense || 5) * 0.00105;
   if (cityState.vehicle || cityState.busRide) {
    cityState.carCamYaw -= dx * sens * 1.15;
    cityState.carCamPitch = T.MathUtils.clamp(cityState.carCamPitch + dy * sens, -0.14, 1.02);
    cityState.carCamIdle = 0;
   } else {
    yaw -= dx * sens;
    pitch = T.MathUtils.clamp(pitch - dy * sens, -1.35, 1.35);
   }
  }, { passive: false });
  const endLook = e => { if (e.pointerId === lookId) lookId = null; };
  lookZone.addEventListener('pointerup', endLook);
  lookZone.addEventListener('pointercancel', endLook);

  // --- Action Buttons ---
  bindTap(actE, () => { if (active && !anyModalOpen()) interact(); });
  bindTap(actF, () => { if (active && !anyModalOpen()) cityPlayInteract(true); });
  bindTap(actJump, () => {
   if (!active || anyModalOpen()) return;
   if (cityState.drone) { keys.Space = true; setTimeout(() => { keys.Space = false; }, 220); }
   else if (!jump && !seated && !cityState.vehicle) vy = 4.35;
  });
  bindTap(actCam, () => {
   if (!active || anyModalOpen()) return;
   if (cityState.vehicle) { cityState.carCamYaw = 0; cityState.carCamPitch = 0.22; }
   else third = !third;
  });
  bindHold(actVoice, () => {
   if (typeof radioPTT !== 'undefined') radioPTT.press();
  }, () => {
   if (typeof radioPTT !== 'undefined') radioPTT.release();
  });
  bindTap(actPhone, () => { if (active) { if (mobile.open) closePhone(); else openPhone('home'); } });
  bindTap(actMap, () => { if (active && !ride && !liftMenu) toggleMap(!large); });
  bindTap(actChat, () => { if (active) openPhone('chat'); });
  bindTap(actEmote, () => { if (active && typeof toggleEmoteMenu === 'function') toggleEmoteMenu(); });
  bindTap(actPause, () => { if (active && typeof pause === 'function') pause(); });

  // --- Driving Controls ---
  bindHold(btnGas, () => { window.touchInput.gas = 1; keys.KeyW = true; }, () => { window.touchInput.gas = 0; keys.KeyW = false; });
  bindHold(btnRev, () => { window.touchInput.gas = -1; keys.KeyS = true; }, () => { window.touchInput.gas = 0; keys.KeyS = false; });
  bindHold(btnHand, () => { window.touchInput.brake = true; keys.Space = true; }, () => { window.touchInput.brake = false; keys.Space = false; });
  bindTap(btnHorn, () => { if (cityState.vehicle) { playClickSound(380, .22); playClickSound(480, .22); } });
  bindTap(btnLock, () => { if (typeof toggleNearestCarLock === 'function') toggleNearestCarLock(); });
  bindTap(btnExitCar, () => { if (active) cityPlayInteract(true); });
 }

 function syncVisibility() {
  buildUI();
  enabled = shouldEnable();
  document.body.classList.toggle('is-touch', enabled);

  // Tappable 1-8 Lift Pad works for EVERYONE when liftMenu is open
  if (liftPad) {
   const showLift = active && !anyModalOpen() && !!liftMenu;
   liftPad.hidden = !showLift;
   if (showLift) {
    for (const b of liftPad.querySelectorAll('button[data-fl]')) {
     b.classList.toggle('cur', Number(b.dataset.fl) === level + 1);
    }
   }
  }

  if (!root) return;
  const showTouch = enabled && active && !anyModalOpen() && !liftMenu && !ride;
  root.hidden = !showTouch;
  if (!showTouch) {
   if (joyId !== null) {
    joyId = null;
    window.touchInput.x = window.touchInput.z = window.touchInput.steer = 0;
    window.touchInput.sprint = window.touchInput.active = false;
   }
   return;
  }

  const inVeh = !!(cityState.vehicle || cityState.busRide);
  const footBox = root.querySelector('.mt-foot-box');
  if (footBox) footBox.hidden = inVeh;
  if (driveBox) driveBox.hidden = !inVeh;
  btnLock.hidden = !cityState.vehicle || cityState.seatIndex!==0;
  actChat.hidden = !mpState.connected;

  // Smart context pulse on E & F buttons
  const hTxt = (typeof hint !== 'undefined' && !hint.hidden && hint.textContent) ? hint.textContent : '';
  const hasInteract = /^E\s*·/.test(hTxt);
  const hasVehicle = /^F\s*·/.test(hTxt) || /Avtobus/.test(hTxt);
  actE.classList.toggle('ready', hasInteract);
  actELbl.textContent = hasInteract ? hTxt.replace(/^E\s*·\s*/, '').slice(0, 14) : 'Foydalanish';
  actF.classList.toggle('ready', hasVehicle);
  actFLbl.textContent = hasVehicle ? 'Minish' : 'Mashina';
  actVoice.hidden = !(typeof mpState !== 'undefined' && mpState.connected);
 }

 return { syncVisibility, isTouchDevice, shouldEnable };
})();

// ============================================================================
// 2. 401 · TDTU ZAKOVAT (MULTIPLAYER + SOLO TIMED MEDICAL QUIZ)
// ============================================================================
const zakovat = (() => {
 const LOCAL_BANK = [
  { q: 'Odam yuragi nechta kameradan iborat?', o: ['2 ta', '3 ta', '4 ta', '5 ta'], a: 2 },
  { q: 'Organizmdagi eng katta va eng uzun suyak qaysi?', o: ['Yelka suyagi (Humerus)', 'Son suyagi (Femur)', 'Boldir suyagi (Tibia)', 'To‘sh suyagi (Sternum)'], a: 1 },
  { q: 'Qaysi qon tomir yurakning chap qorinchasidan chiqadi?', o: ['O‘pka arteriyasi', 'Yuqori kovak vena', 'Aorta', 'Darvoza venasi'], a: 2 },
  { q: 'Odam organizmidagi eng katta bez qaysi?', o: ['Oshqozon osti bezi', 'Qalqonsimon bez', 'Jigar (Hepar)', 'Buyrak usti bezi'], a: 2 },
  { q: 'Normal arterial qon bosimi qancha (mm sim.ust.)?', o: ['90/50', '120/80', '150/100', '180/110'], a: 1 },
  { q: 'Kislorodni to‘qimalarga qaysi qon hujayralari tashiydi?', o: ['Leykotsitlar', 'Trombotsitlar', 'Eritrotsitlar', 'Limfotsitlar'], a: 2 },
  { q: 'Qon ivishida asosiy rol o‘ynaydigan hujayralar?', o: ['Trombotsitlar', 'Eritrotsitlar', 'Neytrofillar', 'Monotsitlar'], a: 0 },
  { q: 'Insulin gormoni qaysi a’zoda ishlab chiqariladi?', o: ['Jigar', 'Buyrak', 'Oshqozon osti bezi', 'Taloq'], a: 2 },
  { q: 'Katta yoshli sog‘lom odamda normal yurak urishi (puls)?', o: ['30–45 / min', '60–90 / min', '110–140 / min', '150–180 / min'], a: 1 },
  { q: 'Bosh suyagining lotincha nomi nima?', o: ['Cranium', 'Sternum', 'Clavicula', 'Scapula'], a: 0 },
  { q: 'Bosh miyadagi muvozanat va harakat koordinatsiyasi markazi?', o: ['Miyacha (Cerebellum)', 'Uzunchoq miya', 'Gipofiz', 'Talamus'], a: 0 },
  { q: 'Qaysi vitamin quyosh nuri ta’sirida terida sintezlanadi?', o: ['Vitamin A', 'Vitamin B12', 'Vitamin C', 'Vitamin D'], a: 3 },
  { q: 'Sog‘lom kattalarda tana haroratining normasi?', o: ['35.0–35.5 °C', '36.4–37.0 °C', '37.8–38.5 °C', '39.0 °C'], a: 1 },
  { q: 'Qaysi qon guruhi universal donor hisoblanadi?', o: ['O (I) Rh−', 'A (II) Rh+', 'B (III) Rh+', 'AB (IV) Rh+'], a: 0 },
  { q: 'Odam umurtqa pog‘onasida nechta bo‘yin umurtqasi bor?', o: ['5 ta', '7 ta', '12 ta', '9 ta'], a: 1 },
  { q: 'Yurak mushak qavatining tibbiy nomi nima?', o: ['Endokard', 'Miokard', 'Epikard', 'Perikard'], a: 1 },
  { q: 'Nafas olishning asosiy mushagi qaysi?', o: ['Diafragma', 'Biceps', 'Deltoid', 'Trapezius'], a: 0 },
  { q: 'Qaysi a’zo qonni filtrlab siydik hosil qiladi?', o: ['Jigar', 'Taloq', 'Buyrak (Ren)', 'O‘pka'], a: 2 },
  { q: 'EKG qaysi a’zo faoliyatini tekshiradi?', o: ['O‘pka', 'Yurak', 'Miya', 'Oshqozon'], a: 1 },
  { q: 'O‘mrov suyagining lotincha nomi?', o: ['Clavicula', 'Femur', 'Radius', 'Ulna'], a: 0 },
 ];

 let state = {
  mode: 'idle', // 'idle' | 'solo' | 'mp' | 'done'
  deck: [],
  idx: 0,
  total: 10,
  score: 0,
  correct: 0,
  answered: false,
  selected: -1,
  endsAt: 0,
  timerId: null,
  tickId: null,
  leaderboard: [],
  curQ: null,
 };
 let podiumMesh = null;

 function buildPodium() {
  if (podiumMesh || typeof scene === 'undefined') return;
  const g = new T.Group();
  g.position.set(-15, heights[3], -17.6);
  const base = new T.Mesh(new T.BoxGeometry(1.3, 1.05, 0.72), new T.MeshStandardMaterial({ color: 0x10283e, roughness: 0.45, metalness: 0.25 }));
  base.position.y = 0.525; g.add(base);
  const top = new T.Mesh(new T.BoxGeometry(1.42, 0.08, 0.82), new T.MeshStandardMaterial({ color: 0xcaff42, roughness: 0.3, emissive: 0x486600, emissiveIntensity: 0.4 }));
  top.position.y = 1.08; g.add(top);
  const ring = new T.Mesh(new T.RingGeometry(0.95, 1.18, 32), new T.MeshBasicMaterial({ color: 0xcaff42, transparent: true, opacity: 0.45, side: T.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04; g.add(ring);
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#091f34'; ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#caff42'; ctx.lineWidth = 6; ctx.strokeRect(4, 4, 504, 120);
  ctx.fillStyle = '#caff42'; ctx.font = '900 34px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('TDTU ZAKOVAT · 401', 256, 48);
  ctx.fillStyle = '#e8f5ff'; ctx.font = '700 22px Arial';
  ctx.fillText('E — VIKTORINA & DOSKA', 256, 92);
  const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace;
  const panel = new T.Mesh(new T.PlaneGeometry(1.24, 0.34), new T.MeshBasicMaterial({ map: tx }));
  panel.position.set(0, 0.72, 0.37); g.add(panel);
  scene.add(g);
  podiumMesh = g;
 }

 function modalEl() { return document.getElementById('quizModal'); }

 function open() {
  const dlg = modalEl();
  if (!dlg) return;
  keys = {};
  if (document.pointerLockElement) document.exitPointerLock?.();
  if (!dlg.open) dlg.showModal();
  render();
 }

 function close() {
  const dlg = modalEl();
  clearInterval(state.tickId);
  clearTimeout(state.timerId);
  if (state.mode === 'solo') state.mode = 'idle';
  if (dlg?.open) dlg.close();
  if (active && !large && !mobile.open && !mobileTouch.shouldEnable()) {
   r.domElement.requestPointerLock?.()?.catch?.(() => {});
  }
 }

 function startSolo() {
  clearTimeout(state.timerId); clearInterval(state.tickId);
  const idxs = LOCAL_BANK.map((_, i) => i);
  for (let i = idxs.length - 1; i > 0; i--) {
   const j = Math.floor(Math.random() * (i + 1));
   [idxs[i], idxs[j]] = [idxs[j], idxs[i]];
  }
  state = {
   mode: 'solo', deck: idxs.slice(0, 10), idx: -1, total: 10,
   score: 0, correct: 0, answered: false, selected: -1, endsAt: 0,
   timerId: null, tickId: null, leaderboard: [], curQ: null,
  };
  nextSoloQ();
 }

 function nextSoloQ() {
  clearTimeout(state.timerId); clearInterval(state.tickId);
  state.idx++;
  if (state.idx >= state.deck.length) {
   state.mode = 'done';
   const name = (typeof mpState !== 'undefined' && mpState.name) || 'Talaba';
   const fac = (typeof mpState !== 'undefined' && mpState.faculty) || 'Davolash';
   state.leaderboard = [{ id: 'me', name, faculty: fac, score: state.score, correct: state.correct }];
   if (typeof mpState !== 'undefined') {
    mpState.blackboard = {
     title: '401 · TDTU ZAKOVAT (NATIJA)',
     body: `1. ${name} (${fac}) — ${state.score} ball (${state.correct}/10)\nYangi o‘yin boshlash uchun E bosing!`,
     author: 'TDTU Zakovat', time: getTashkentTime().label,
    };
    if (typeof redrawLiveBlackboard === 'function') redrawLiveBlackboard();
   }
   account.grade('Zakovat',state.correct)
   if (state.correct >= 7) {
    if (typeof addBankTx === 'function') addBankTx('TDTU Zakovat bonusi (401-zal)', 50000);
    if (typeof unlockAch === 'function') unlockAch('quizChamp');
    showToast('🏆 Tabriklaymiz! +50 000 so‘m stipendiya bonusi berildi!');
   }
   render();
   return;
  }
  state.curQ = LOCAL_BANK[state.deck[state.idx]];
  state.answered = false;
  state.selected = -1;
  state.endsAt = performance.now() + 15000;
  render();
  startTimerBar(() => {
   if (!state.answered) {
    state.answered = true;
    render(state.curQ.a);
    state.timerId = setTimeout(nextSoloQ, 2000);
   }
  });
 }

 function startMultiplayer() {
  if (typeof mpState !== 'undefined' && mpState.connected && mpState.ws?.readyState === 1) {
   mpState.ws.send(JSON.stringify({ type: 'quiz_start',mode:document.getElementById('qzMode')?.value||'solo' }));
   showToast('🧠 401 · TDTU Zakovat boshlanmoqda!');
  } else {
   startSolo();
  }
 }

 function answer(choice) {
  if (state.answered || !state.curQ) return;
  state.answered = true;
  state.selected = choice;
  if (state.mode === 'mp' && typeof mpState !== 'undefined' && mpState.ws?.readyState === 1) {
   mpState.ws.send(JSON.stringify({ type: 'quiz_answer', index:state.idx, choice }));
   render();
   return;
  }
  if (state.mode === 'solo') {
   clearInterval(state.tickId);
   const ok = choice === state.curQ.a;
   const left = Math.max(0, (state.endsAt - performance.now()) / 1000);
   const pts = ok ? Math.round(100 + left * 3.4) : 0;
   if (ok) { state.score += pts; state.correct++; playClickSound(880, 0.08); }
   else playClickSound(220, 0.14);
   render(state.curQ.a);
   state.timerId = setTimeout(nextSoloQ, 1900);
  }
 }

 function startTimerBar(onExpire) {
  clearInterval(state.tickId);
  state.tickId = setInterval(() => {
   const left = Math.max(0, (state.endsAt - performance.now()) / 1000);
   const bar = document.getElementById('qzTimerBar');
   const num = document.getElementById('qzTimerNum');
   if (bar) bar.style.width = ((left / 15) * 100).toFixed(1) + '%';
   if (num) num.textContent = Math.ceil(left) + ' s';
   if (left <= 0) {
    clearInterval(state.tickId);
    if (onExpire) onExpire();
   }
  }, 100);
 }

 function onServerMsg(msg) {
  if (msg.type === 'quiz_question') {
   if(msg.index===0){state.score=0;state.correct=0}
   state.host=msg.host;state.teams=msg.teams||[]
   state.watch=msg.spectators?.includes(mpState.id)
   state.mode = 'mp';
   state.idx = msg.index;
   state.total = msg.total || 10;
   state.curQ = { q: msg.q, o: msg.o, a: -1 };
   state.answered = false;
   state.selected = -1;
   state.leaderboard = msg.leaderboard || [];
   state.endsAt = performance.now() + (msg.duration || 15) * 1000;
   if (level === 3 && active && !modalEl()?.open) {
    showToast(`🧠 401-zalda Zakovat boshlandi! Savol ${msg.index + 1}/${state.total} (E — qo‘shilish)`);
   }
   if (modalEl()?.open) {
    render();
    startTimerBar(null);
   }
  } else if (msg.type === 'quiz_ack') {
   state.leaderboard = msg.leaderboard || state.leaderboard;
   if (msg.ok) { state.score += msg.pts; state.correct++; playClickSound(880, 0.08); }
   else playClickSound(220, 0.14);
   if (modalEl()?.open) render(msg.correctIndex);
  } else if (msg.type === 'quiz_scores') {
   state.leaderboard = msg.leaderboard || [];
   if (modalEl()?.open) renderBoardOnly();
  } else if (msg.type === 'quiz_reveal') {
   clearInterval(state.tickId);
   state.answered = true;
   state.leaderboard = msg.leaderboard || state.leaderboard;
   if (modalEl()?.open) render(msg.correctIndex);
  } else if (msg.type === 'quiz_end') {
   account.grade('Zakovat',state.correct)
   state.teams=msg.teams||[]
   if(state.teams[0]?.ids.includes(mpState.id))campus.reward('Fakultet kubogi',100)
   clearInterval(state.tickId);
   state.mode = 'done';
   state.leaderboard = msg.leaderboard || [];
   const myRank = state.leaderboard.findIndex(p => p.id === mpState.id);
   if (myRank === 0) {
    if (typeof addBankTx === 'function') addBankTx('TDTU Zakovat 1-o‘rin bonusi', 50000);
    if (typeof unlockAch === 'function') unlockAch('quizChamp');
    showToast('🏆 TDTU Zakovat 1-o‘rin! +50 000 so‘m stipendiya bonusi!');
   } else if (myRank === 1) {
    if (typeof addBankTx === 'function') addBankTx('TDTU Zakovat 2-o‘rin bonusi', 25000);
    showToast('🥈 TDTU Zakovat 2-o‘rin! +25 000 so‘m bonus!');
   } else if (myRank === 2) {
    if (typeof addBankTx === 'function') addBankTx('TDTU Zakovat 3-o‘rin bonusi', 15000);
    showToast('🥉 TDTU Zakovat 3-o‘rin! +15 000 so‘m bonus!');
   }
   if (modalEl()?.open) render();
  }
 }

 function renderBoardHTML() {
  const safe = typeof esc === 'function' ? esc : s => String(s ?? '');
  if (!state.leaderboard.length) return '<div class="qz-empty">Hozircha natijalar yo‘q</div>';
  const medals = ['🥇', '🥈', '🥉'];
  return state.leaderboard.slice(0, 5).map((p, i) =>
   `<div class="qz-row ${p.id === mpState?.id || p.id === 'me' ? 'me' : ''}"><span>${medals[i] || (i + 1) + '.'} <b>${safe(p.name)}</b> <small>${safe(p.faculty)}</small></span><strong>${p.score} ball</strong></div>`
  ).join('');
 }

 function renderBoardOnly() {
  const el = document.getElementById('qzBoard');
  if (el) el.innerHTML = renderBoardHTML();
 }

 function render(revealIdx = -1) {
  const body = document.getElementById('quizBody');
  if (!body) return;
  const safe = typeof esc === 'function' ? esc : s => String(s ?? '');
  const isMP = typeof mpState !== 'undefined' && mpState.connected;

  if (state.mode === 'idle') {
   body.innerHTML = `
    <div class="qz-hero">
     <p>401-Ma’ruza zalida <b>10 ta tibbiyot savoli</b> (har biri 15 soniya). Tez va to‘g‘ri javob bering — 3D doskada jonli TOP-3 reyting va g‘olibga <b>+50 000 so‘m</b> stipendiya bonusi!</p>
     <div class="qz-actions">
      <button type="button" class="primary" id="qzStartBtn">${isMP ? '🧠 Onlayn Zakovatni boshlash' : '🧠 Viktorinani boshlash (10 savol)'}</button>
      <button type="button" id="qzOpenBoard">📝 401 Jonli Doskaga yozish</button>
     </div>
    </div>`;
   if(isMP){
    const role=document.createElement('select'),mode=document.createElement('select')
    for(const key of ['','watch','A','B','C','D','E'])role.add(new Option(key==='watch'?'Tomoshabin':key?'Jamoa '+key+' · 2–6':'Ishtirokchi',key))
    role.onchange=()=>mpState.ws.send(JSON.stringify({type:'quiz_role',role:role.value}))
    mode.id='qzMode'
    for(const [key,title] of [['solo','Yakka'],['team','Jamoalar'],['faculty','Fakultetlar kubogi']])mode.add(new Option(title,key))
    body.querySelector('.qz-hero').prepend(role,mode)
   }
   document.getElementById('qzStartBtn').onclick = () => isMP ? startMultiplayer() : startSolo();
   document.getElementById('qzOpenBoard').onclick = () => { close(); openBlackboardModal(); };
   return;
  }

  if (state.mode === 'done') {
   body.innerHTML = `
    <div class="qz-done">
     <h3>🏆 Viktorina yakunlandi!</h3>
     <p>${(state.teams||[]).map(t=>safe(t.team)+' · '+t.points).join(' / ')}</p>
     <p class="sub">Natijangiz: <b>${state.score} ball</b> (${state.correct}/${state.total} to‘g‘ri)</p>
     <div id="qzBoard" class="qz-board">${renderBoardHTML()}</div>
     <div class="qz-actions">
      <button type="button" class="primary" id="qzAgain">↻ Yana o‘ynash</button>
      <button type="button" id="qzOpenBoard">📝 401 Doska</button>
     </div>
    </div>`;
   document.getElementById('qzAgain').onclick = () => isMP ? startMultiplayer() : startSolo();
   document.getElementById('qzOpenBoard').onclick = () => { close(); openBlackboardModal(); };
   return;
  }

  const q = state.curQ;
  const opts = (q?.o || []).map((txt, i) => {
   let cls = 'qz-opt';
   if (revealIdx >= 0) {
    if (i === revealIdx) cls += ' ok';
    else if (i === state.selected) cls += ' bad';
   } else if (i === state.selected) cls += ' picked';
   return `<button type="button" class="${cls}" data-ch="${i}" ${state.answered ? 'disabled' : ''}><span>${['A', 'B', 'C', 'D'][i]}</span>${safe(txt)}</button>`;
  }).join('');

  body.innerHTML = `
   <div class="qz-meta">
    <span>Savol <b>${state.idx + 1} / ${state.total}</b></span>
    <span>Ball: <b style="color:#caff42">${state.score}</b></span>
    <span id="qzTimerNum">15 s</span>
   </div>
   <div class="qz-bar"><div id="qzTimerBar" style="width:100%"></div></div>
   <div class="qz-q">${safe(q?.q || '')}</div>
   <p>${state.mode==='mp'?'Boshlovchi · '+safe(state.host||'')+(state.idx===9?'　 Final ×2':''):''}</p>
   <div class="qz-opts">${state.mode==='mp'&&state.watch?'Tomoshabin rejimi':opts}</div>
   <div class="qz-sublbl">JONLI REYTING (401-DOSKA)</div>
   <div id="qzBoard" class="qz-board">${renderBoardHTML()}</div>`;
  for (const b of body.querySelectorAll('button[data-ch]')) {
   b.onclick = () => answer(Number(b.dataset.ch));
  }
 }

 return { buildPodium, open, close, onServerMsg };
})();

// ============================================================================
// 3. 102 · ANATOMIYA 3D ATLASI (INTERACTIVE 3D HEART & SKELETON STUDIO)
// ============================================================================
const anatomyAtlas = (() => {
 let standGroup = null, standHeart = null;
 let ren = null, sc = null, cam3 = null, modelRoot = null, raf = 0;
 let rotY = 0.35, rotX = 0.08, zoomDist = 3.4, dragging = false, moved = false, lx = 0, ly = 0;
 let curModel = 'heart'; // 'heart' | 'skeleton'
 let curMode = 'explore'; // 'explore' | 'quiz'
 let selectedId = null;
 let partsMap = new Map();
 let quizList = [], quizIdx = 0, quizScore = 0;

 const DATA = {
  heart: [
   { id: 'lv', uz: 'Chap qorincha', lat: 'Ventriculus sinister', info: 'Kislorodga boy arterial qonni aortaga va butun organizmga haydaydigan eng qalin mushakli kamera.' },
   { id: 'rv', uz: 'O‘ng qorincha', lat: 'Ventriculus dexter', info: 'Venoz qonni o‘pka arteriyasi orqali kislorod bilan boyitish uchun o‘pkaga yo‘naltiradi.' },
   { id: 'la', uz: 'Chap bo‘lmacha', lat: 'Atrium sinistrum', info: 'O‘pkadan 4 ta o‘pka venasi orqali kelgan kislorodli qonni qabul qilib chap qorinchaga o‘tkazadi.' },
   { id: 'ra', uz: 'O‘ng bo‘lmacha', lat: 'Atrium dextrum', info: 'Yuqori va pastki kovak venalardan butun tanadan kelgan venoz qonni qabul qiladi.' },
   { id: 'aorta', uz: 'Aorta yoyi', lat: 'Arcus aortae', info: 'Organizmdagi eng yirik magistral arteriya; bosh, qo‘l va tana a’zolarini arterial qon bilan ta’minlaydi.' },
   { id: 'pulm', uz: 'O‘pka arteriyasi', lat: 'Truncus pulmonalis', info: 'O‘ng qorinchadan chiqib, venoz qonni o‘ng va chap o‘pkalarga olib boruvchi yirik tomir.' },
   { id: 'svc', uz: 'Yuqori kovak vena', lat: 'Vena cava superior', info: 'Bosh, bo‘yin va yuqori muchalardan venoz qonni yig‘ib o‘ng bo‘lmachaga quyadi.' },
   { id: 'coronary', uz: 'Toj arteriyalar', lat: 'Arteriae coronariae', info: 'Yurak mushagi (miokard) ning o‘zini kislorod va oziq moddalar bilan ta’minlovchi qon tomirlar.' },
  ],
  skeleton: [
   { id: 'cranium', uz: 'Bosh suyagi', lat: 'Cranium', info: 'Bosh miyani va sezgi a’zolarini tashqi ta’sirlardan himoya qiluvchi 23 ta suyakdan iborat tuzilma.' },
   { id: 'spine', uz: 'Umurtqa pog‘onasi', lat: 'Columna vertebralis', info: '33–34 ta umurtqadan iborat tayanch o‘q; orqa miyani himoya qiladi va tana harakatchanligini beradi.' },
   { id: 'ribs', uz: 'Qovurg‘alar', lat: 'Costae (12 juft)', info: 'Ko‘krak qafasini hosil qilib yurak va o‘pkalarni himoya qiladi hamda nafas olishda qatnashadi.' },
   { id: 'sternum', uz: 'To‘sh suyagi', lat: 'Sternum', info: 'Ko‘krak qafasining oldingi markaziy yassi suyagi; qovurg‘alar va o‘mrov suyaklari bilan birikadi.' },
   { id: 'clavicle', uz: 'O‘mrov suyagi', lat: 'Clavicula', info: 'Yelka kamarini to‘sh suyagi bilan bog‘lovchi S-simon suyak.' },
   { id: 'humerus', uz: 'Yelka suyagi', lat: 'Humerus', info: 'Yuqori muchaning eng yirik naysimon suyagi; yelka va tirsak bo‘g‘imlarini hosil qiladi.' },
   { id: 'pelvis', uz: 'Chanoq suyagi', lat: 'Os coxae (Pelvis)', info: 'Umurtqa pog‘onasi og‘irligini oyoqlarga uzatuvchi va kichik chanoq a’zolarini himoya qiluvchi kamar.' },
   { id: 'femur', uz: 'Son suyagi', lat: 'Femur', info: 'Odam organizmidagi eng uzun, eng kuchli va eng og‘ir naysimon suyak.' },
  ],
 };

 function buildHeart3D(register = true) {
  const g = new T.Group();
  const reg = (id, mesh) => {
   mesh.userData.organId = id;
   if (register) {
    if (!partsMap.has(id)) partsMap.set(id, []);
    partsMap.get(id).push(mesh);
   }
   g.add(mesh);
   return mesh;
  };
  const mat = (hex, r = 0.36, m = 0.08) => new T.MeshPhysicalMaterial({ color: hex, roughness: r, metalness: m, clearcoat: 0.45, clearcoatRoughness: 0.25 });

  // Left Ventricle (thick muscular lower-left apex)
  const lv = new T.Mesh(new T.SphereGeometry(0.42, 28, 22), mat(0xc62838));
  lv.scale.set(0.95, 1.38, 0.92); lv.position.set(0.18, -0.22, 0.04); lv.rotation.z = 0.24;
  reg('lv', lv);

  // Right Ventricle (anterior-right chamber)
  const rv = new T.Mesh(new T.SphereGeometry(0.38, 26, 20), mat(0xa8253a));
  rv.scale.set(0.92, 1.24, 0.88); rv.position.set(-0.22, -0.18, 0.14); rv.rotation.z = -0.18;
  reg('rv', rv);

  // Left Atrium (upper-left posterior)
  const la = new T.Mesh(new T.SphereGeometry(0.28, 24, 18), mat(0xd93848));
  la.scale.set(1.08, 0.88, 0.95); la.position.set(0.28, 0.34, -0.10);
  reg('la', la);

  // Right Atrium (upper-right venous chamber)
  const ra = new T.Mesh(new T.SphereGeometry(0.30, 24, 18), mat(0x7c2c52));
  ra.scale.set(0.95, 0.96, 0.92); ra.position.set(-0.34, 0.26, 0.04);
  reg('ra', ra);

  // Aortic Arch (curved tube with 3 top branches)
  const aortaCurve = new T.CatmullRomCurve3([
   new T.Vector3(0.05, 0.18, 0.02),
   new T.Vector3(-0.02, 0.62, 0.04),
   new T.Vector3(0.12, 0.88, -0.02),
   new T.Vector3(0.28, 0.72, -0.22),
   new T.Vector3(0.22, -0.28, -0.28),
  ]);
  reg('aorta', new T.Mesh(new T.TubeGeometry(aortaCurve, 32, 0.105, 16, false), mat(0xe63946, 0.30)));
  for (const [bx, bz] of [[-0.02, 0.02], [0.09, -0.02], [0.20, -0.08]]) {
   const br = new T.Mesh(new T.CylinderGeometry(0.036, 0.042, 0.26, 12), mat(0xe63946, 0.30));
   br.position.set(bx, 0.96, bz);
   reg('aorta', br);
  }

  // Pulmonary Trunk (anterior blue-violet vessel bifurcating)
  const pulmCurve = new T.CatmullRomCurve3([
   new T.Vector3(-0.14, 0.10, 0.24),
   new T.Vector3(-0.04, 0.50, 0.22),
   new T.Vector3(0.26, 0.58, 0.12),
  ]);
  reg('pulm', new T.Mesh(new T.TubeGeometry(pulmCurve, 22, 0.092, 14, false), mat(0x3b6cb7, 0.34)));
  const pulmR = new T.Mesh(new T.CylinderGeometry(0.068, 0.078, 0.42, 12), mat(0x3b6cb7, 0.34));
  pulmR.position.set(-0.24, 0.52, 0.14); pulmR.rotation.z = Math.PI / 2.2;
  reg('pulm', pulmR);

  // Superior Vena Cava (right side blue vein)
  const svc = new T.Mesh(new T.CylinderGeometry(0.092, 0.098, 0.68, 16), mat(0x28559a, 0.36));
  svc.position.set(-0.36, 0.62, -0.02);
  reg('svc', svc);

  // Coronary Arteries (anterior interventricular + branches)
  const cor1 = new T.CatmullRomCurve3([
   new T.Vector3(0.04, 0.18, 0.35),
   new T.Vector3(0.01, -0.06, 0.43),
   new T.Vector3(0.06, -0.34, 0.39),
   new T.Vector3(0.14, -0.62, 0.24),
  ]);
  reg('coronary', new T.Mesh(new T.TubeGeometry(cor1, 20, 0.022, 10, false), mat(0xff4d5a, 0.24)));
  const cor2 = new T.CatmullRomCurve3([
   new T.Vector3(0.01, -0.06, 0.43),
   new T.Vector3(-0.18, -0.18, 0.41),
   new T.Vector3(-0.32, -0.32, 0.28),
  ]);
  reg('coronary', new T.Mesh(new T.TubeGeometry(cor2, 14, 0.018, 10, false), mat(0xff4d5a, 0.24)));
  return g;
 }

 function buildSkeleton3D() {
  const g = new T.Group();
  const boneMat = (hex = 0xe8e1cf) => new T.MeshStandardMaterial({ color: hex, roughness: 0.46, metalness: 0.06 });
  const reg = (id, mesh) => {
   mesh.userData.organId = id;
   if (!partsMap.has(id)) partsMap.set(id, []);
   partsMap.get(id).push(mesh);
   g.add(mesh);
   return mesh;
  };

  // Cranium + Jaw
  const skull = new T.Mesh(new T.SphereGeometry(0.22, 24, 18), boneMat(0xf0ead8));
  skull.scale.set(0.92, 1.08, 1.0); skull.position.set(0, 1.18, 0); reg('cranium', skull);
  const jaw = new T.Mesh(new T.BoxGeometry(0.22, 0.13, 0.20), boneMat(0xe5decb));
  jaw.position.set(0, 0.99, 0.05); reg('cranium', jaw);
  for (const sx of [-0.07, 0.07]) {
   const eye = new T.Mesh(new T.SphereGeometry(0.045, 10, 8), new T.MeshStandardMaterial({ color: 0x151e28, roughness: 0.9 }));
   eye.position.set(sx, 1.15, 0.18); reg('cranium', eye);
  }

  // Spine (vertebrae column)
  for (let i = 0; i < 16; i++) {
   const v = new T.Mesh(new T.CylinderGeometry(0.055, 0.062, 0.055, 12), boneMat(0xdfd6c2));
   v.position.set(0, 0.92 - i * 0.068, -0.08);
   reg('spine', v);
  }

  // Sternum
  const st = new T.Mesh(new T.BoxGeometry(0.11, 0.38, 0.045), boneMat(0xf0ead8));
  st.position.set(0, 0.56, 0.17); reg('sternum', st);

  // Clavicles
  for (const sx of [-1, 1]) {
   const cl = new T.Mesh(new T.CylinderGeometry(0.022, 0.024, 0.34, 10), boneMat(0xf2ecdc));
   cl.rotation.z = sx * 1.45; cl.position.set(sx * 0.18, 0.80, 0.11);
   reg('clavicle', cl);
  }

  // Ribcage (7 visible curved pairs)
  for (let i = 0; i < 7; i++) {
   const ry = 0.72 - i * 0.075;
   const rx = 0.26 + Math.sin((i / 6) * Math.PI) * 0.08;
   const rib = new T.Mesh(new T.TorusGeometry(rx, 0.019, 8, 24, Math.PI * 1.75), boneMat(0xe7dfd0));
   rib.rotation.x = Math.PI / 2; rib.rotation.z = -Math.PI * 0.375;
   rib.scale.set(1, 0.72, 1); rib.position.set(0, ry, 0.03);
   reg('ribs', rib);
  }

  // Pelvis
  const pel = new T.Mesh(new T.TorusGeometry(0.22, 0.068, 10, 22), boneMat(0xe5dcc7));
  pel.rotation.x = Math.PI / 2.2; pel.scale.set(1.18, 0.72, 1); pel.position.set(0, -0.14, 0);
  reg('pelvis', pel);

  // Humeri (arms)
  for (const sx of [-1, 1]) {
   const hum = new T.Mesh(new T.CylinderGeometry(0.036, 0.032, 0.54, 12), boneMat(0xebe3d1));
   hum.position.set(sx * 0.40, 0.50, 0); hum.rotation.z = sx * 0.08;
   reg('humerus', hum);
   const fore = new T.Mesh(new T.CylinderGeometry(0.028, 0.024, 0.46, 10), boneMat(0xdfd7c5));
   fore.position.set(sx * 0.44, 0.02, 0.03);
   reg('humerus', fore);
  }

  // Femurs (legs)
  for (const sx of [-1, 1]) {
   const fem = new T.Mesh(new T.CylinderGeometry(0.048, 0.040, 0.74, 12), boneMat(0xede6d5));
   fem.position.set(sx * 0.17, -0.56, 0); fem.rotation.z = -sx * 0.05;
   reg('femur', fem);
   const tib = new T.Mesh(new T.CylinderGeometry(0.036, 0.030, 0.62, 10), boneMat(0xe2dac8));
   tib.position.set(sx * 0.16, -1.22, 0);
   reg('femur', tib);
  }
  g.scale.setScalar(0.76);
  g.position.y = 0.05;
  return g;
 }

 // Place glowing 3D Heart Exhibit Stand inside 102 · Anatomiya kafedrasi (x=15, y=0, z=-9.2)
 function buildWorldStand() {
  if (standGroup || typeof scene === 'undefined') return;
  const g = new T.Group();
  g.position.set(15, 0, -9.2);
  const ped = new T.Mesh(new T.CylinderGeometry(0.46, 0.54, 0.96, 24), new T.MeshStandardMaterial({ color: 0x102a40, roughness: 0.35, metalness: 0.45 }));
  ped.position.y = 0.48; g.add(ped);
  const ring = new T.Mesh(new T.TorusGeometry(0.49, 0.022, 10, 36), new T.MeshBasicMaterial({ color: 0x38bdf8 }));
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.96; g.add(ring);
  const floorRing = new T.Mesh(new T.RingGeometry(0.85, 1.06, 32), new T.MeshBasicMaterial({ color: 0xcaff42, transparent: true, opacity: 0.45, side: T.DoubleSide }));
  floorRing.rotation.x = -Math.PI / 2; floorRing.position.y = 0.04; g.add(floorRing);

  standHeart = buildHeart3D(false);
  standHeart.scale.setScalar(0.44);
  standHeart.position.y = 1.48;
  g.add(standHeart);
  scene.add(g);
  standGroup = g;
 }

 function updateWorld(t) {
  if (!standHeart) return;
  standHeart.rotation.y = t * 0.85;
  const beat = 1 + 0.045 * Math.pow(Math.max(0, Math.sin(t * 4.2)), 6);
  standHeart.scale.setScalar(0.44 * beat);
 }

 function initStudioRenderer() {
  const canvas = document.getElementById('anatCanvas');
  if (!canvas || ren) return;
  ren = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  ren.setPixelRatio(Math.min(devicePixelRatio, 2));
  ren.outputColorSpace = T.SRGBColorSpace;
  sc = new T.Scene();
  cam3 = new T.PerspectiveCamera(38, 1, 0.1, 30);
  sc.add(new T.HemisphereLight(0xeef6ff, 0x1b2d42, 1.4));
  const k1 = new T.DirectionalLight(0xfff4e2, 2.2); k1.position.set(3, 4, 4); sc.add(k1);
  const k2 = new T.DirectionalLight(0x38bdf8, 1.3); k2.position.set(-3, 2, -3); sc.add(k2);

  const raycaster = new T.Raycaster();
  const pointer = new T.Vector2();

  canvas.addEventListener('pointerdown', e => {
   dragging = true; moved = false; lx = e.clientX; ly = e.clientY;
   try { canvas.setPointerCapture(e.pointerId); } catch {}
  });
  canvas.addEventListener('pointermove', e => {
   if (!dragging) return;
   const dx = e.clientX - lx, dy = e.clientY - ly;
   if (Math.hypot(dx, dy) > 4) moved = true;
   rotY += dx * 0.011;
   rotX = T.MathUtils.clamp(rotX + dy * 0.009, -0.9, 0.9);
   lx = e.clientX; ly = e.clientY;
  });
  canvas.addEventListener('pointerup', e => {
   dragging = false;
   if (moved || !modelRoot) return;
   const rect = canvas.getBoundingClientRect();
   pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
   pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
   raycaster.setFromCamera(pointer, cam3);
   const hits = raycaster.intersectObjects(modelRoot.children, true);
   const hit = hits.find(h => h.object?.userData?.organId);
   if (hit) handlePick(hit.object.userData.organId);
  });
  canvas.addEventListener('wheel', e => {
   e.preventDefault();
   zoomDist = T.MathUtils.clamp(zoomDist + e.deltaY * 0.002, 2.1, 5.2);
  }, { passive: false });
 }

 function loadModel(kind) {
  curModel = kind;
  partsMap.clear();
  if (modelRoot && sc) sc.remove(modelRoot);
  modelRoot = kind === 'skeleton' ? buildSkeleton3D() : buildHeart3D(true);
  if (sc) sc.add(modelRoot);
  selectedId = DATA[kind][0].id;
  applyHighlight();
  renderUI();
 }

 function applyHighlight() {
  for (const [id, meshes] of partsMap.entries()) {
   const on = id === selectedId;
   for (const m of meshes) {
    if (m.material?.emissive) {
     m.material.emissive.setHex(on ? 0x628f00 : 0x000000);
     m.material.emissiveIntensity = on ? 0.65 : 0;
    }
   }
  }
 }

 function handlePick(id) {
  selectedId = id;
  applyHighlight();
  playClickSound(640, 0.05);
  if (curMode === 'quiz') {
   const target = quizList[quizIdx];
   if (!target) return;
   const ok = id === target.id;
   if (ok) { quizScore++; playClickSound(920, 0.09); showToast(`✅ To‘g‘ri! ${target.uz} (${target.lat})`); }
   else showToast(`❌ Noto‘g‘ri — bu ${DATA[curModel].find(x => x.id === id)?.uz || ''}`);
   quizIdx++;
   if (quizIdx >= quizList.length) {
    curMode = 'explore';
    account.grade('Anatomiya',Math.round(100*quizScore/quizList.length))
    if (quizScore >= 5) {
     if (typeof addBankTx === 'function') addBankTx('102 Anatomiya 3D test bonusi', 30000);
     if (typeof unlockAch === 'function') unlockAch('anatomyPro');
     showToast(`🫀 A’lo! ${quizScore}/${quizList.length} · +30 000 so‘m bonus!`);
    } else {
     showToast(`Natija: ${quizScore}/${quizList.length}. Yana urinib ko‘ring!`);
    }
   }
  }
  renderUI();
 }

 function startQuiz() {
  curMode = 'quiz';
  const arr = DATA[curModel].slice();
  for (let i = arr.length - 1; i > 0; i--) {
   const j = Math.floor(Math.random() * (i + 1));
   [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  quizList = arr.slice(0, 6);
  quizIdx = 0; quizScore = 0;
  selectedId = null;
  applyHighlight();
  renderUI();
 }

 function renderUI() {
  const panel = document.getElementById('anatInfo');
  if (!panel) return;
  const list = DATA[curModel];
  const cur = list.find(x => x.id === selectedId) || list[0];
  const qTarget = curMode === 'quiz' ? quizList[quizIdx] : null;

  panel.innerHTML = `
   <div class="an-tabs">
    <button type="button" class="${curModel === 'heart' ? 'active' : ''}" id="anHeart">❤️ Yurak (Cor)</button>
    <button type="button" class="${curModel === 'skeleton' ? 'active' : ''}" id="anSkel">🦴 Skelet</button>
   </div>
   <div class="an-tabs">
    <button type="button" class="${curMode === 'explore' ? 'active' : ''}" id="anExplore">📖 O‘rganish</button>
    <button type="button" class="${curMode === 'quiz' ? 'active' : ''}" id="anQuiz">🎯 Amaliy test (6)</button>
   </div>
   ${qTarget ? `
    <div class="an-card quiz">
     <span class="an-kicker">TEST ${quizIdx + 1}/6 · BALL: ${quizScore}</span>
     <b>3D modeldan toping:</b>
     <div class="an-target">${qTarget.uz}<small>${qTarget.lat}</small></div>
     <p>3D modelni aylantirib, kerakli a’zoni bosing!</p>
    </div>
   ` : `
    <div class="an-card">
     <span class="an-kicker">${cur.lat}</span>
     <b>${cur.uz}</b>
     <p>${cur.info}</p>
    </div>
    <div class="an-chips">${list.map(x => `<button type="button" class="an-chip ${x.id === cur.id ? 'active' : ''}" data-oid="${x.id}">${x.uz}</button>`).join('')}</div>
   `}`;

  document.getElementById('anHeart').onclick = () => { curMode = 'explore'; loadModel('heart'); };
  document.getElementById('anSkel').onclick = () => { curMode = 'explore'; loadModel('skeleton'); };
  document.getElementById('anExplore').onclick = () => { curMode = 'explore'; renderUI(); };
  document.getElementById('anQuiz').onclick = startQuiz;
  for (const b of panel.querySelectorAll('button[data-oid]')) {
   b.onclick = () => handlePick(b.dataset.oid);
  }
 }

 function loop() {
  const dlg = document.getElementById('anatomyModal');
  if (!dlg?.open) return;
  if (modelRoot) {
   if (!dragging) rotY += 0.005;
   modelRoot.rotation.y = rotY;
   modelRoot.rotation.x = rotX;
   if (curModel === 'heart') {
    const t = performance.now() * 0.001;
    const beat = 1 + 0.04 * Math.pow(Math.max(0, Math.sin(t * 4.2)), 6);
    modelRoot.scale.setScalar(beat);
   }
  }
  if (ren && sc && cam3) {
   const c = ren.domElement;
   const w = Math.max(240, c.clientWidth || 360), h = Math.max(240, c.clientHeight || 360);
   if (c.width !== Math.round(w * ren.getPixelRatio()) || c.height !== Math.round(h * ren.getPixelRatio())) {
    ren.setSize(w, h, false);
   }
   cam3.aspect = w / h;
   cam3.position.set(0, 0.15, zoomDist);
   cam3.lookAt(0, 0, 0);
   cam3.updateProjectionMatrix();
   ren.render(sc, cam3);
  }
  raf = requestAnimationFrame(loop);
 }

 function open() {
  const dlg = document.getElementById('anatomyModal');
  if (!dlg) return;
  keys = {};
  if (document.pointerLockElement) document.exitPointerLock?.();
  if (!dlg.open) dlg.showModal();
  initStudioRenderer();
  if (!modelRoot) loadModel('heart');
  else renderUI();
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(loop);
 }

 function close() {
  cancelAnimationFrame(raf);
  const dlg = document.getElementById('anatomyModal');
  if (dlg?.open) dlg.close();
  if (active && !large && !mobile.open && !mobileTouch.shouldEnable()) {
   r.domElement.requestPointerLock?.()?.catch?.(() => {});
  }
 }

 return { buildWorldStand, updateWorld, open, close };
})();

function initCampusAddons() {
 zakovat.buildPodium();
 anatomyAtlas.buildWorldStand();
 const qClose = document.getElementById('quizClose');
 if (qClose) qClose.onclick = () => zakovat.close();
 const aClose = document.getElementById('anatClose');
 if (aClose) aClose.onclick = () => anatomyAtlas.close();
 mobileTouch.syncVisibility();
}
