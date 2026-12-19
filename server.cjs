const owner=require('./owner.cjs'),storage=require('./storage.cjs')
const community=require('./community.cjs'),accounts=require('./accounts.cjs')
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const zlib = require('node:zlib');
const { WebSocketServer } = require('ws');

const PORT = Number(process.env.PORT) || 3000;
const ROOT = __dirname;
const lobby=require('./lobby.cjs')
const MAX_CONN_PER_IP = 36;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.cjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.glb': 'model/gltf-binary',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.css': 'text/css; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.ico': 'image/x-icon',
};

const BLOCKED = new Set(['.git', 'node_modules', '.single-block-test', '.test-build', '.district-test']);
const COURSES = new Set(['1-kurs', '2-kurs', '3-kurs', '4-kurs', '5-kurs', '6-kurs', 'Magistr', 'Ordinator']);
const FACULTIES = new Set(['Davolash', 'Pediatriya', 'Stomatologiya', 'Farmatsiya', 'Tibbiy profilaktika']);
const COATS = new Set(['white', 'blue', 'navy', 'green']);
const HAIRS = new Set(['black', 'brown', 'blonde']);
const GENDERS = new Set(['male', 'female']);
const ALLOWED_EMOTES = new Set(['👋', '👏', '👍', '📚', '☕', '📸']);

// roomId -> { passSalt, passHash, players: Map<id,{ws,state}>, notices: [], blackboard: {} }
const online=require('./campus-online.cjs')
for(const icon of '😃 😁 😂 🤔 😴 🥳 😮 😢 🫡 👌 🤝 🫶 🎉 💪 🏆 🌷 🩺 🕺 🤗 🙏 ✌️ 💡 ⚽ 🚕 🍕 🎶 🎓 🚌 ❤️ 🤫'.split(' '))ALLOWED_EMOTES.add(icon)
const rooms = new Map();
setInterval(()=>{
 for(const [id,{football:f}] of rooms){
  online.tick(rooms.get(id),Date.now())
  if(!f.kicked)continue
  for(let i=0;i<3;i++){
   f.vy-=.3;f.x+=f.vx/60;f.z+=f.vz/60;f.y+=f.vy/60
   if(f.y<=.26){
    f.y=.26;f.vy=f.vy< -1.2?-f.vy*.48:0
    f.vx*=1-1.85/60;f.vz*=1-1.85/60
   }
   if(Math.abs(f.x)>34){f.x=Math.sign(f.x)*34;f.vx*=-.7}
   if(Math.abs(f.z)>52){
    if(Math.abs(f.x)<3.9&&f.y<2.5){
     const team=f.z<0?'A':'B'
     f['score'+team]++
     Object.assign(f,{x:0,y:.26,z:0,vx:0,vy:0,vz:0,kicked:0})
     broadcast(id,{type:'ball_goal',football:f,team,scorer:f.scorer})
     break
    }
    f.z=Math.sign(f.z)*52;f.vz*=-.7
   }
  }
  if(!f.kicked)continue
  if(f.y===.26&&Math.hypot(f.vx,f.vz,f.vy)<.04)Object.assign(f,{vx:0,vz:0,kicked:0})
  if(!f.kicked||Date.now()-(f.sent||0)>=95){f.sent=Date.now();broadcast(id,{type:'ball_state',football:f})}
 }
},50).unref()
const ipCounts = new Map();
let nextId = 1;

function cleanText(val, max = 32, fallback = '') {
  return String(val ?? '')
    .replace(/[\u0000-\u001f<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max) || fallback;
}

function tashkentClock() {
  const d = new Date(Date.now() + 5 * 3600 * 1000);
  return String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0');
}

function hashPass(pass, salt) {
  return crypto.createHash('sha256').update(salt + ':' + pass).digest();
}

function verifyPass(pass, salt, expectedBuf) {
  if (!expectedBuf) return true;
  if (!pass) return false;
  const actual = hashPass(pass, salt);
  return actual.length === expectedBuf.length && crypto.timingSafeEqual(actual, expectedBuf);
}

const CAR_KEYS = [
  'malibu', 'bmw_m8', 'lc300', 'byd_han', 'traverse', 'g63',
  'escalade', 'spark', 'gentra', 'k5', 'e55', 'nexia2', 'porsche911',
];

function parkingSpots() {
  // 20 verified real OSM roadside curb parking spots along Shifokor ko'cha & Shifokorlar 2-ko'chasi (>125m away from Shifokor Stadium)
  const spots = [
    [14.34, 99.76, -1.328], [-1.19, 103.61, -1.328], [-16.72, 107.46, -1.328],
    [45.39, 92.05, -1.328], [-32.25, 111.32, -1.328], [27.76, 114.69, 1.817],
    [-3.27, 122.5, 1.817], [-18.79, 126.41, 1.817], [65.86, 87.17, -1.343],
    [65.27, 105.42, 1.825], [-61.78, 118.69, -1.322], [27.26, -635.7, -3.141],
    [27.25, -651.7, -3.141], [14.91, -619.67, -0.036], [27.23, -667.7, -3.141],
    [14.31, -598.48, -0.015], [14.29, -578.53, 0.019], [27.22, -683.7, -3.141],
    [28.44, -564.59, -3.12], [27.21, -699.7, -3.141],
  ];
  return spots
}
function createRoomCars() {
  const spots=parkingSpots()
  // Shuffle front campus curb spots (first 11) and dorm curb spots (last 9) separately so cars are always well-distributed along real curbs
  const front = spots.slice(0, 11);
  const dorm = spots.slice(11);
  for (const arr of [front, dorm]) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
  }
  const chosen = [...front.slice(0, 10), ...dorm.slice(0, 3)];
  return CAR_KEYS.map((key, i) => ({
    id: 'car_' + (i + 1),
    key,
    x: chosen[i][0],
    z: chosen[i][1],
    yaw: chosen[i][2],
    speed: 0,
    steer: 0,
    locked: false,
    owner: null,
    seats: [null, null, null, null],
  }));
}

const QUIZ_BANK = [
  { q: 'Odam yuragi nechta kameradan iborat?', o: ['2 ta', '3 ta', '4 ta', '5 ta'], a: 2 },
  { q: 'Organizmdagi eng katta va eng uzun suyak qaysi?', o: ['Yelka suyagi (Humerus)', 'Son suyagi (Femur)', 'Boldir suyagi (Tibia)', 'To‘sh suyagi (Sternum)'], a: 1 },
  { q: 'Qaysi qon tomir yurakning chap qorinchasidan chiqadi?', o: ['O‘pka arteriyasi', 'Yuqori kovak vena', 'Aorta', 'Darvoza venasi'], a: 2 },
  { q: 'Odam organizmidagi eng katta bez qaysi?', o: ['Oshqozon osti bezi', 'Qalqonsimon bez', 'Jigar (Hepar)', 'Buyrak usti bezi'], a: 2 },
  { q: 'Normal arterial qon bosimi qancha (mm sim.ust.)?', o: ['90/50', '120/80', '150/100', '180/110'], a: 1 },
  { q: 'Kislorodni to‘qimalarga qaysi qon hujayralari tashiydi?', o: ['Leykotsitlar', 'Trombotsitlar', 'Eritrotsitlar', 'Limfotsitlar'], a: 2 },
  { q: 'Qon ivishida asosiy rol o‘ynaydigan hujayralar?', o: ['Trombotsitlar', 'Eritrotsitlar', 'Neytrofillar', 'Monotsitlar'], a: 0 },
  { q: 'Insulin gormoni qaysi a’zoda ishlab chiqariladi?', o: ['Jigar', 'Buyrak', 'Oshqozon osti bezi (Langerhans orolchalari)', 'Taloq'], a: 2 },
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
  { q: 'EKG (Elektrokardiografiya) qaysi a’zo faoliyatini tekshiradi?', o: ['O‘pka', 'Yurak', 'Miya', 'Oshqozon'], a: 1 },
  { q: 'O‘mrov suyagining lotincha nomi?', o: ['Clavicula', 'Femur', 'Radius', 'Ulna'], a: 0 },
];

function quizLeaderboard(quiz) {
  return [...quiz.scores.entries()]
    .map(([pid, s]) => ({ id: pid, name: s.name, faculty: s.faculty, score: s.score, correct: s.correct }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);
}

function updateRoomQuizBoard(roomId, room, subtitle) {
  const top = room.quiz ? quizLeaderboard(room.quiz).slice(0, 3) : [];
  const medals = ['1.', '2.', '3.'];
  const lines = [subtitle];
  if (top.length) {
    top.forEach((p, i) => lines.push(`${medals[i]} ${p.name} (${p.faculty}) — ${p.score} ball`));
  } else {
    lines.push('401-zalda E bosib viktorinaga qo‘shiling!');
  }
  room.blackboard = {
    title: '401 · TDTU ZAKOVAT (JONLI REYTING)',
    body: lines.join('\n'),
    author: 'TDTU Zakovat',
    time: tashkentClock(),
  };
  broadcast(roomId, { type: 'blackboard', blackboard: room.blackboard });
}

function standings(quiz){
 const rows=new Map()
 for(const [pid,score] of quiz.scores){
  const team=quiz.teams.get(pid)
  if(!team)continue
  const row=rows.get(team)||{team,points:0,ids:[]}
  row.points+=score.score;row.ids.push(pid);rows.set(team,row)
 }
 return [...rows.values()].sort((a,b)=>b.points-a.points)
}
function startRoomQuiz(roomId, starterName,mode) {
  const room = rooms.get(roomId);
  if (!room) return;
  if (room.quiz && room.quiz.active) return;
  const deck = QUIZ_BANK.map((_, i) => i);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  const teams=new Map(),spectators=[]
  for(const [id,c] of room.players){
    if(c.quizRole==='watch'){spectators.push(id);continue}
    if(mode==='faculty')teams.set(id,c.state.faculty)
    if(mode==='team'&&c.quizRole)teams.set(id,c.quizRole)
  }
  if(mode==='team'){
    for(const [id,team] of teams)if([...teams.values()].filter(v=>v===team).length<2)teams.delete(id)
  }
  room.quiz = {
    teams,spectators,
    active: true,
    deck: deck.slice(0, 10),
    idx: -1,
    startedAt: 0,
    answered: new Set(),
    scores: new Map(),
    timer: null,
    starter: starterName,
  };
  nextRoomQuizQuestion(roomId);
}

function nextRoomQuizQuestion(roomId) {
  const room = rooms.get(roomId);
  if (!room || !room.quiz || !room.quiz.active) return;
  const quiz = room.quiz;
  clearTimeout(quiz.timer);
  quiz.idx++;
  if (quiz.idx >= quiz.deck.length) {
    quiz.active = false;
    const board = quizLeaderboard(quiz);
    const winner = board[0] ? `${board[0].name} (${board[0].score} ball)` : 'Yakunlandi';
    updateRoomQuizBoard(roomId, room, `G‘olib: ${winner}`);
    broadcast(roomId, { type: 'quiz_end', leaderboard: board,teams:standings(quiz) });
    return;
  }
  quiz.answered.clear();
  quiz.startedAt = Date.now();
  const item = QUIZ_BANK[quiz.deck[quiz.idx]];
  const board = quizLeaderboard(quiz);
  updateRoomQuizBoard(roomId, room, `Savol ${quiz.idx + 1}/10 · ${item.q.slice(0, 44)}`);
  broadcast(roomId, {
    type: 'quiz_question',
    host:quiz.starter,spectators:quiz.spectators,teams:standings(quiz),
    index: quiz.idx,
    total: quiz.deck.length,
    q: item.q,
    o: item.o,
    duration: 15,
    leaderboard: board,
  });
  quiz.timer = setTimeout(() => {
    const curRoom = rooms.get(roomId);
    if (!curRoom || !curRoom.quiz || !curRoom.quiz.active) return;
    broadcast(roomId, {
      type: 'quiz_reveal',
      index: quiz.idx,
      correctIndex: item.a,
      leaderboard: quizLeaderboard(quiz),
    });
    quiz.timer = setTimeout(() => nextRoomQuizQuestion(roomId), 2600);
  }, 15000);
}

function getOrCreateRoom(roomId, password) {
  if (rooms.has(roomId)) return { room: rooms.get(roomId), created: false };
  const cleanPass = String(password || '').trim().slice(0, 32);
  const salt = cleanPass ? crypto.randomBytes(12).toString('hex') : null;
  const room = {
    passSalt: salt,
    passHash: cleanPass ? hashPass(cleanPass, salt) : null,
    players: new Map(),
    cars: createRoomCars(),
    football: { x: 0, y: .25, z: 0, vx: 0, vy: 0, vz: 0, scoreA: 0, scoreB: 0, lastGoal: 0 },
    notices: [
      { author: 'TDTU Talabalar kengashi', text: 'Xush kelibsiz! 401-xonada ochiq muhokama va 201-xonada kutubxona ishlamoqda.', time: '09:00' },
    ],
    blackboard: {
      title: '401 · MA’RUZA ZALI',
      body: 'Toshkent davlat tibbiyot universiteti\nTalabalar jonli doskasi — yozish uchun E bosing',
      author: 'TDTU',
      time: '09:00',
    },
  };
  rooms.set(roomId, room);
  return { room, created: true };
}

function broadcast(roomId, payload, exceptId = null) {
  const room = rooms.get(roomId);
  if (!room) return;
  const raw = JSON.stringify(payload);
  for (const [id, client] of room.players) {
    if (id !== exceptId && client.ws.readyState === 1) {
      client.ws.send(raw);
    }
  }
}

function getOnlineStats(){return lobby.stats(rooms)}

function setSecurityHeaders(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  // Google Sign-In checks the embedding origin. Keep paths and queries private.
  res.setHeader('Referrer-Policy', 'strict-origin');
  res.setHeader('Permissions-Policy', 'camera=(), geolocation=(), microphone=(self)');
}

function isAllowedOrigin(origin, host) {
  if (!origin || origin === 'null') return true; // desktop file:// or non-browser client
  try {
    const u = new URL(origin);
    if (u.host === host) return true;
    if (u.hostname === 'localhost' || u.hostname === '127.0.0.1') return true;
    if (u.hostname === 'toshmi-city.onrender.com') return true;
  } catch {
    return false;
  }
  return false;
}

const identity=require('./identity.cjs')
const server = http.createServer(async (req, res) => {
  setSecurityHeaders(res);
  let urlPath
  try{urlPath=decodeURIComponent((req.url||'/').split('?')[0])}catch{res.writeHead(400);return res.end()}
  if(urlPath==='/api/map-draft')return require('./map-draft.cjs')(req,res)
  if(['/owner','/owner.html','/api/owner','/api/redeem'].includes(urlPath))return owner.route(req,res,urlPath,rooms,broadcast)
  if(urlPath==='/api/weather')return require('./weather.cjs')(res)
  if(urlPath==='/api/friends'){
    res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type','application/json')
    try{
     const who=await identity.session(req)
     if(!who){res.statusCode=401;return res.end('[]')}
     const ids=new Set(await require('./storage.cjs').friends(who.rec.id))
     const live=[]
     for(const [room,r] of rooms)if(!r.passHash)for(const p of r.players.values()){
      if(!p.hidden&&ids.has(p.accountId))live.push({room,id:p.accountId,name:p.state.name})
     }
     for(const u of await storage.recent(who.rec.id))if(!live.some(v=>v.id===u.id))live.push(u)
     return res.end(JSON.stringify(live))
    }catch{res.statusCode=503;return res.end('[]')}
  }
  if(urlPath==='/api/admin')return online.admin(req,res,rooms)
  if(urlPath==='/admin'||urlPath==='/admin.html'){
    const auth=await identity.session(req).catch(()=>null)
    res.setHeader('Cache-Control','private,no-store')
    if(!online.isAdmin(auth?.rec)){res.writeHead(403);return res.end('Administrator huquqi kerak')}
    res.setHeader('Content-Type','text/html; charset=utf-8')
    return fs.createReadStream(path.join(ROOT,'admin.html')).pipe(res)
  }
  if(urlPath==='/api/account')return identity.api(req,res)
  if(urlPath==='/api/storage'){
    res.setHeader('Cache-Control','no-store')
    res.setHeader('Content-Type','application/json')
    try{return res.end(JSON.stringify({storage:await require('./storage.cjs').status()}))}
    catch{res.statusCode=503;return res.end('{"storage":"unavailable"}')}
  }
  if((urlPath==='/'||urlPath==='/index.html')&&req.method==='GET'){
    return identity.page(req,res,path.join(ROOT,'index.html'))
  }

  if(urlPath==='/api/config'){
    res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'})
    return res.end(JSON.stringify({google:process.env.GOOGLE_CLIENT_ID||'',build:process.env.RENDER_GIT_COMMIT||'local'}))
  }
  if (urlPath === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end('{"ok":true}');
  }

  if (urlPath === '/api/online') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end(JSON.stringify(getOnlineStats()));
  }

  if (urlPath === '/campus-start.bin' && req.url.includes('?part=')) {
    const index = Number(new URL(req.url, 'http://localhost').searchParams.get('part'));
    if (!Number.isInteger(index) || index < 0 || index >= 16) {
      res.writeHead(400);
      return res.end();
    }
    const file = path.join(ROOT, 'campus-start.bin');
    const size = fs.statSync(file).size;
    const start = Math.floor(size * index / 16);
    const end = Math.floor(size * (index + 1) / 16) - 1;
    res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Length': end - start + 1, 'X-Part': String(index) });
    return fs.createReadStream(file, { start, end }).pipe(res);
  }

  let relPath = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
  const fullPath = path.resolve(ROOT, relPath);

  if (!fullPath.startsWith(ROOT + path.sep) && fullPath !== ROOT) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  const topSegment = relPath.split('/')[0];
  if (BLOCKED.has(topSegment) || path.basename(fullPath).startsWith('.') || /\.cjs$/i.test(fullPath)) {
    res.writeHead(404);
    return res.end('Not found');
  }

  if(['owner.html','admin.html'].includes(path.basename(fullPath).toLowerCase())){res.writeHead(403);return res.end()}
  if(path.basename(fullPath).toLowerCase()==='index.html')return identity.page(req,res,path.join(ROOT,'index.html'))
  fs.stat(fullPath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Not found');
    }

    const ext = path.extname(fullPath).toLowerCase();
    const contentType = MIME[ext] || 'application/octet-stream';
    const acceptEnc = String(req.headers['accept-encoding'] || '');
    const compressible = ext === '.glb' || ext === '.js' || ext === '.css' || ext === '.html' || ext === '.json';
    const useGzip = compressible && stat.size > 4096 && acceptEnc.includes('gzip') && req.method !== 'HEAD';
    const headers = {
      'Content-Type': contentType,
      'Cache-Control': ext === '.html' ? 'no-cache' : ext === '.glb' ? 'public, max-age=86400' : 'public, max-age=3600',
    };
    if (useGzip) {
      headers['Content-Encoding'] = 'gzip';
      headers['Vary'] = 'Accept-Encoding';
      res.writeHead(200, headers);
      return fs.createReadStream(fullPath).pipe(zlib.createGzip({ level: 5 })).pipe(res);
    }
    headers['Content-Length'] = stat.size;
    res.writeHead(200, headers);
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(fullPath).pipe(res);
  });
});

// Secure Real-Time Multiplayer WebSocket Server (/ws)
const wss = new WebSocketServer({
  server,
  path: '/ws',
  maxPayload: 32768,
  verifyClient: (info, done) => {
    const ok = isAllowedOrigin(info.origin, info.req.headers.host);
    done(ok, ok ? 200 : 403, ok ? '' : 'Forbidden origin');
  },
});

function clampNum(n, min, max, fallback) {
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
}

wss.on('connection', (ws, req) => {
  const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'local').split(',')[0].trim();
  const curIp = (ipCounts.get(ip) || 0) + 1;
  if (curIp > MAX_CONN_PER_IP) {
    ws.close(1008, 'Too many connections');
    return;
  }
  ipCounts.set(ip, curIp);

  const id = String(nextId++);
  let roomId = null;
  const limits = { state: 0, chat: 0, emote: 0, invite: 0, notice: 0, bb: 0, rtc: 0, voice: 0 };
  ws.isAlive = true;
  ws.on('pong', () => { ws.isAlive = true; });

  let joining=false
  ws.on('message', async (raw) => {
    let msg;
    try { msg = JSON.parse(raw.toString()); } catch { return; }
    if (!msg || typeof msg.type !== 'string') return;
    const now = Date.now();

    if (msg.type === 'ping_req') {
      ws.send(JSON.stringify({ type: 'ping_res', t: Number(msg.t) || now }));
      return;
    }

    if (msg.type === 'join') {
      if(roomId||joining)return
      joining=true
      const session=await identity.session(req).catch(()=>null)
      joining=false
      if(ws.readyState!==1)return
      if(!session||session.rec.maintenance||online.banned(session.rec.id)){
        ws.send(JSON.stringify({type:'join_error',reason:'Hisobga kiring yoki kirish huquqini tekshiring'}))
        return ws.close(4003,'Sign in required')
      }
      const targetRoomId = cleanText(msg.room, 24, 'TDTU-Asosiy');
      if(ws.waiting&&(ws.waiting!==targetRoomId||ws.joinRaw!==raw))return
      ws.joinRaw=raw
      if(msg.existing&&!rooms.has(targetRoomId)&&!lobby.catalog.has(targetRoomId)){
       ws.joinRaw=null;ws.send(JSON.stringify({type:'join_error',reason:'Xona endi mavjud emas'}));return
      }
      const publicRoom=lobby.catalog.has(targetRoomId)
      if(msg.create&&(publicRoom||rooms.has(targetRoomId))&&!ws.waiting){
        ws.send(JSON.stringify({type:'join_error',reason:'Bu nom band'}));return
      }
      const {room,created}=getOrCreateRoom(targetRoomId,publicRoom?'':msg.password)
      if(created)lobby.init(room,msg.max,publicRoom?null:session.rec.id)

      if (!created && !verifyPass(String(msg.password || ''), room.passSalt, room.passHash)) {
        ws.send(JSON.stringify({ type: 'join_error', reason: 'Xona paroli noto‘g‘ri!' }));
        return;
      }
      ws.waiting=targetRoomId
      if(!lobby.admit(targetRoomId,room,rooms,ws,session.rec.id,raw))return

      if (roomId && rooms.has(roomId)) {
        const old = rooms.get(roomId);
        old.players.delete(id);
        broadcast(roomId, { type: 'leave', id, count: old.players.size });
        if (old.players.size === 0) rooms.delete(roomId);
      }

      roomId = targetRoomId;ws.joinRaw=null;
      const course = COURSES.has(msg.course) ? msg.course : '1-kurs';
      const faculty = FACULTIES.has(msg.faculty) ? msg.faculty : 'Davolash';
      const coat = COATS.has(msg.coat) ? msg.coat : 'white';
      const hair = HAIRS.has(msg.hair) ? msg.hair : 'black';
      const gender = GENDERS.has(msg.gender) ? msg.gender : 'male';

      const existing = Array.from(room.players.values()).filter(c=>!c.hidden).map((c) => c.state);
      const slot = room.players.size;
      const state = {
        id,
        slot,
        name: cleanText(msg.name, 20, 'Talaba-' + id),
        gender,
        ...Object.fromEntries(Object.entries({face:2,iris:3,nose:2,lip:2,brow:2,beard:3,trousers:3,shoes:2,walkStyle:2}).map(([k,n])=>[k,Math.floor(clampNum(+msg[k],0,n,0))])),
        style: Math.floor(clampNum(+msg.style,0,31,0)), cm:clampNum(+msg.cm,154,198,176),build:clampNum(+msg.build,80,128,100),bag:!!msg.bag,watch:!!msg.watch,fit:['suit','casual','sport'].includes(msg.fit)?msg.fit:'coat',
        course,
        faculty,
        coat,
        hair,
        glasses: !!msg.glasses,
        steth: !!msg.steth,
        x: clampNum(Number(msg.x), -900, 1700, 0),
        y: clampNum(Number(msg.y), -5, 180, 1.72),
        z: clampNum(Number(msg.z), -1450, 900, 37.5),
        vx: 0,
        vz: 0,
        yaw: clampNum(Number(msg.yaw), -100, 100, 0),
        level: Math.max(0, Math.min(7, Math.floor(Number(msg.level) || 0))),
        place: cleanText(msg.place, 32, 'Favvora'),
        moving: false,
        sprint: false,
        seated: false,
        carId: null,
        seatIdx: -1,
        typing: false,
        voice: false,
        ping: clampNum(Number(msg.ping), 0, 999, 0),
      };

      state.rank=1+Math.floor((session.rec.profile?.xp||0)/100)
      state.accountId=session.rec.id
      const connected={ws,state,login:session.user,sessionHash:session.rec.session.hash,accountId:session.rec.id,moderator:online.isAdmin(session.rec),wallet:session.rec.profile?.balance??250000}
      room.players.set(id,connected)

      ws.send(JSON.stringify({
        type: 'welcome',
        id,
        slot,
        room: roomId,
        locked: !!room.passHash,
        host:room.creator===session.rec.id,
        players: existing,
        count: room.players.size,
        notices: room.notices,
        blackboard: room.blackboard,
        cars: room.cars,
        football: room.football,
      }));
      community.init(room,id);online.sync(room)
      const weather=room.weather||session.rec.worldClimate
      if(weather)ws.send(JSON.stringify({type:'live',...weather}))
      broadcast(roomId, { type: 'join', player: state, count: room.players.size }, id);
      return;
    }

    if (!roomId || !rooms.has(roomId)) return;
    const room = rooms.get(roomId);
    const client = room.players.get(id);
    if (!client) return;

    if(msg.type==='roomControl'&&room.creator===client.accountId){
     if(msg.kick&&msg.kick!==id)room.players.get(msg.kick)?.ws.close(4003,'Removed')
     if(Number.isInteger(msg.max)&&msg.max>=Math.max(2,room.players.size+room.holds.size)&&msg.max<=15){
      room.max=msg.max;lobby.pump(roomId,room,rooms)
     }
     return
    }
    if(client.frozen&&['state','car_drive','ball_kick'].includes(msg.type))return
    if(client.mutedUntil>now&&!['state','ping_req','car_drive','car_exit','ball_kick'].includes(msg.type))return
    if(msg.type==='live')return online.handle(room,id,msg,now)
    if(msg.type==='campus')return community.handle(room,id,msg,now)
    if(msg.type==='account')return
    if (msg.type === 'state') {
      if (now - limits.state < 26) return;
      limits.state = now;
      const s = client.state;
      s.x = clampNum(Number(msg.x), -900, 1700, s.x);
      s.y = clampNum(Number(msg.y), -5, 180, s.y);
      s.z = clampNum(Number(msg.z), -1450, 900, s.z);
      s.vx = clampNum(Number(msg.vx), -60, 60, 0);
      s.vz = clampNum(Number(msg.vz), -60, 60, 0);
      s.yaw = clampNum(Number(msg.yaw), -100, 100, s.yaw);
      if (Number.isInteger(msg.level)) s.level = Math.max(0, Math.min(7, msg.level));
      if (typeof msg.place === 'string') s.place = cleanText(msg.place, 32, s.place);
      if (Number.isFinite(msg.ping)) s.ping = clampNum(msg.ping, 0, 999, s.ping);
      s.moving = !!msg.moving;
      s.sprint = !!msg.sprint;
      s.seated = !!msg.seated;
      const vehicle=room.cars.find(car=>car.seats.includes(id))
      s.carId=vehicle?.id||null
      s.seatIdx=vehicle?vehicle.seats.indexOf(id):-1
      if(client.hidden)return
      broadcast(roomId, {
        type: 'state', id,
        x: s.x, y: s.y, z: s.z, vx: s.vx, vz: s.vz, yaw: s.yaw, level: s.level,
        place: s.place, ping: s.ping, moving: s.moving, sprint: s.sprint, seated: s.seated,
        carId: s.carId, seatIdx: s.seatIdx,
      }, id);
    } else if (msg.type === 'chat') {
      if (now - limits.chat < 550) return;
      limits.chat = now;
      const text = cleanText(msg.text, 180, '');
      if (!text) return;
      broadcast(roomId, {
        type: 'chat', id,
        name: client.state.name,
        course: client.state.course,
        faculty: client.state.faculty,
        text,
        time: tashkentClock(),
      });
    } else if (msg.type === 'typing') {
      const typing = !!msg.typing;
      if (client.state.typing !== typing) {
        client.state.typing = typing;
        broadcast(roomId, { type: 'typing', id, typing }, id);
      }
    } else if (msg.type === 'emote') {
      if (now - limits.emote < 400) return;
      limits.emote = now;
      const emote = ALLOWED_EMOTES.has(msg.emote) ? msg.emote : '👋';
      broadcast(roomId, { type: 'emote', id, name: client.state.name, emote });
    } else if (msg.type === 'invite') {
      if (now - limits.invite < 1500) return;
      limits.invite = now;
      const target = room.players.get(String(msg.to || ''));
      if (!target || target.ws.readyState !== 1) return;
      target.ws.send(JSON.stringify({
        type: 'invite',
        fromId: id,
        fromName: client.state.name,
        fromFaculty: client.state.faculty,
        place: client.state.place,
        x: client.state.x,
        z: client.state.z,
        level: client.state.level,
      }));
    } else if (msg.type === 'notice_add') {
      if (now - limits.notice < 1500) return;
      limits.notice = now;
      const text = cleanText(msg.text, 110, '');
      if (!text) return;
      const entry = { author: `${client.state.name} (${client.state.course})`, text, time: tashkentClock() };
      room.notices.unshift(entry);
      if (room.notices.length > 8) room.notices.pop();
      broadcast(roomId, { type: 'notices', notices: room.notices });
    } else if (msg.type === 'blackboard_set') {
      if (now - limits.bb < 1200) return;
      limits.bb = now;
      const title = cleanText(msg.title, 44, '401 · MA’RUZA ZALI');
      const body = String(msg.body ?? '').replace(/[\u0000-\u0008\u000b-\u001f<>]/g, '').trim().slice(0, 260);
      if (!body) return;
      room.blackboard = { title, body, author: `${client.state.name} (${client.state.faculty})`, time: tashkentClock() };
      broadcast(roomId, { type: 'blackboard', blackboard: room.blackboard });
    } else if(msg.type==='taxi_call'){
      const deny=reason=>ws.send(JSON.stringify({type:'car_denied',reason}))
      const index=CAR_KEYS.indexOf(msg.key)
      const price=[20000,35000,32000,24000,26000,38000,36000,10000,13000,22000,28000,11000,45000][index]
      if(index<0||client.frozen||client.wallet<price)return deny('Buyurtma rad etildi. Balansni tekshiring.')
      if(limits.taxi&&now-limits.taxi<2000)return deny('Biroz kuting')
      limits.taxi=now
      const existing=room.cars.find(c=>c.requester===id)
      if(existing){
        if(existing.key!==msg.key)return deny('Avvalgi taksi band. Avval undan foydalaning.')
        return ws.send(JSON.stringify({type:'taxi_ready',car:existing,price:0}))
      }
      const distance=([x,z])=>Math.hypot(x-client.state.x,z-client.state.z)
      const spot=parkingSpots().sort((a,b)=>distance(a)-distance(b)).find(p=>distance(p)<180&&room.cars.every(c=>Math.hypot(p[0]-c.x,p[1]-c.z)>5.6))
      if(!spot)return deny('Yaqin atrofda bo‘sh parkovka yo‘q')
      const [x,z,yaw]=spot
      const car={id:'taxi_'+id,key:msg.key,x,z,yaw,requester:id,isTaxi:true,owner:id,locked:true,speed:0,steer:0,seats:[null,null,null,null]}
      room.cars.push(car);client.wallet-=price
      broadcast(roomId,{type:'taxi_ready',car,price},id)
      ws.send(JSON.stringify({type:'taxi_ready',car,price}))
    } else if (msg.type === 'car_enter') {
      const car = room.cars.find(c => c.id === String(msg.carId || ''));
      if (!car) return ws.send(JSON.stringify({type:'car_denied',reason:'Mashina topilmadi. Xonaga qayta kiring.'}));
      const reservedTaxi=car.isTaxi&&car.requester===id&&car.owner===id&&!car.seats[0]
      if (car.locked && !reservedTaxi) {
        ws.send(JSON.stringify({ type: 'car_denied', carId: car.id, reason: 'Mashina qulflangan 🔒' }));
        return;
      }
      if(car.seats.includes(id)||!car.seats.includes(null))return ws.send(JSON.stringify({type:'car_denied',reason:'Joy band'}))
      // Vacate any previous car seat
      for (const other of room.cars) {
        const idx = other.seats.indexOf(id);
        if (idx >= 0) { other.seats[idx] = null; if(idx===0){other.speed=0;other.locked=false;other.owner=null} broadcast(roomId, { type: 'car_update', car: other }); }
      }
      const seatIdx = car.seats.indexOf(null);
      if (seatIdx < 0) {
        ws.send(JSON.stringify({ type: 'car_denied', carId: car.id, reason: 'Mashinada bo‘sh joy yo‘q (4/4)' }));
        return;
      }
      if(reservedTaxi)car.locked=false
      car.seats[seatIdx] = id;
      if (seatIdx === 0) car.owner = id;
      broadcast(roomId, { type: 'car_update', car });
    } else if (msg.type === 'car_exit') {
      for (const car of room.cars) {
        const idx = car.seats.indexOf(id);
        if (idx >= 0) {
          car.seats[idx] = null;
          if(idx===0){car.speed=0;car.locked=false;car.owner=null}
          broadcast(roomId, { type: 'car_update', car });
        }
      }
    } else if (msg.type === 'car_lock') {
      const car = room.cars.find(c => c.id === String(msg.carId || ''));
      if (!car) return;
      if (car.seats[0] === id) {
        car.owner = id;
        car.locked = !car.locked;
        broadcast(roomId, { type: 'car_update', car });
      }
    } else if (msg.type === 'car_drive') {
      if (now - (limits.drive||0) < 30) return;
      limits.drive = now;
      const car = room.cars.find(c => c.id === String(msg.carId || ''));
      if (!car || car.seats[0] !== id) return;
      if(car.lastDrive&&Math.hypot(msg.x-car.x,msg.z-car.z)>4+65*Math.min(2,(now-car.lastDrive)/1000))return
      car.lastDrive=now
      car.x = clampNum(Number(msg.x), -900, 1700, car.x);
      car.z = clampNum(Number(msg.z), -1450, 900, car.z);
      car.yaw = clampNum(Number(msg.yaw), -100, 100, car.yaw);
      car.speed = clampNum(Number(msg.speed), -20, 60, 0);
      car.steer = clampNum(Number(msg.steer), -1, 1, 0);
      broadcast(roomId, { type: 'car_state', id: car.id, x: car.x, z: car.z, yaw: car.yaw, speed: car.speed, steer: car.steer }, id);
    } else if (msg.type === 'ball_kick') {
      if(room.live?.until>now&&!Object.values(room.live.team).some(t=>t.includes(id)))return
      const fb=room.football, p=client.state, angle=.8731084729970024
      const x=p.x*Math.cos(angle)-p.z*Math.sin(angle)+130.5
      const z=p.x*Math.sin(angle)+p.z*Math.cos(angle)+120
      if(p.level||now-(fb.kicked||0)<145||fb.y>2.2||!(Math.hypot(fb.x-x,fb.z-z)<2.6))return
      const speed=Math.hypot(msg.vx,msg.vz)
      if(![msg.vx,msg.vz,msg.vy].every(Number.isFinite)||speed>18.01||speed<1||msg.vy<0||msg.vy>5.81)return
      Object.assign(fb,{vx:msg.vx,vy:msg.vy,vz:msg.vz,kicked:now,scorer:p.name,kicker:id})
      broadcast(roomId,{type:'ball_state',football:fb})
    } else if (msg.type === 'bank_transfer') {
      const amount=msg.amount,target=room.players.get(String(msg.to||''))
      const deny=()=>{if(ws.readyState===1)ws.send(JSON.stringify({type:'live',op:'note',text:'T-Pay rad etildi · balans, limit yoki qabul qiluvchini tekshiring'}))}
      if(!target||target===client||client.paying||now-(limits.pay||0)<1200||!Number.isSafeInteger(amount)||amount<1000||amount>1000000)return deny()
      limits.pay=now
      if(msg.code!=null){
       if(!target.bill||target.bill.code!==msg.code||target.bill.amount!==amount||target.bill.expires<=now)return deny()
       delete target.bill
      }
      client.paying=true
      try{
       const balances=await storage.transfer({from:client,to:target,amount,id:msg.requestId,online:()=>ws.readyState===1&&target.ws.readyState===1&&room.players.get(id)===client&&room.players.get(String(msg.to))===target})
       client.wallet=balances[0];target.wallet=balances[1]
      }catch{return deny()}finally{client.paying=false}
      ws.send(JSON.stringify({type:'live',op:'debit',amount}))
      target.ws.send(JSON.stringify({
        type: 'bank_received',
        fromId: id,
        fromName: client.state.name,
        fromFaculty: client.state.faculty,
        amount,
        time: tashkentClock(),
      }));
    } else if (msg.type === 'voice_state') {
      client.state.voice = !!msg.on;
      broadcast(roomId, { type: 'voice_state', id, on: client.state.voice }, id);
    } else if (msg.type === 'voice_chunk') {
      // Low-latency 18m proximity voice relay over existing TLS WebSocket (100% firewall/NAT proof!)
      if (now - limits.voice < 38) return;
      limits.voice = now;
      if (typeof msg.pcm !== 'string' || msg.pcm.length < 16 || msg.pcm.length > 16000) return;
      const sr = clampNum(Number(msg.sr), 8000, 24000, 12000);
      const me = client.state;
      const raw = JSON.stringify({ type: 'voice_chunk', from: id, pcm: msg.pcm, sr });
      for (const [otherId, peer] of room.players) {
        if (otherId === id || peer.ws.readyState !== 1) continue;
        if(client.social.blocked.has(otherId)||peer.social.blocked.has(id))continue
        if(client.social.call){if(client.social.call===otherId)peer.ws.send(raw);continue}
        if(peer.social.call||peer.state.level!==me.level)continue
        const d2 = (peer.state.x - me.x) ** 2 + (peer.state.z - me.z) ** 2;
        if (d2 <= 18 * 18) peer.ws.send(raw);
      }
    } else if(msg.type==='quiz_role'&&!room.quiz?.active){
      if(!['watch','A','B','C','D','E',''].includes(msg.role))return
      if(msg.role&&msg.role!=='watch'&&[...room.players.values()].filter(c=>c!==client&&c.quizRole===msg.role).length>=6)return communityError('Jamoa to‘ldi')
      client.quizRole=msg.role
      communityError(msg.role==='watch'?'Tomoshabin':msg.role?'Jamoa '+msg.role:'Ishtirokchi')
      function communityError(text){ws.send(JSON.stringify({type:'campus',op:'notice',text}))}
    } else if (msg.type === 'quiz_start') {
      if (now - limits.emote < 1000) return;
      limits.emote = now;
      startRoomQuiz(roomId, client.state.name,msg.mode);
    } else if (msg.type === 'quiz_answer') {
      const quiz = room.quiz;
      if (!quiz || !quiz.active || quiz.idx < 0 || quiz.idx >= quiz.deck.length) return;
      if (quiz.spectators.includes(id)||quiz.answered.has(id)||now-quiz.startedAt>=15000||msg.index!==quiz.idx) return;
      const choice = Number(msg.choice);
      if (!Number.isInteger(choice) || choice < 0 || choice > 3) return;
      quiz.answered.add(id);
      const item = QUIZ_BANK[quiz.deck[quiz.idx]];
      const ok = choice === item.a;
      const elapsed = Math.max(0, (Date.now() - quiz.startedAt) / 1000);
      const pts = ok ? Math.round(100 + Math.max(0, 15 - elapsed) * 3.4)*(quiz.idx===9?2:1) : 0;
      const rec = quiz.scores.get(id) || { name: client.state.name, faculty: client.state.faculty, score: 0, correct: 0 };
      rec.score += pts;
      if (ok) rec.correct++;
      quiz.scores.set(id, rec);
      const board = quizLeaderboard(quiz);
      ws.send(JSON.stringify({ type: 'quiz_ack', ok, pts, correctIndex: item.a, leaderboard: board }));
      broadcast(roomId, { type: 'quiz_scores', leaderboard: board }, id);
      if ([...room.players.keys()].every(pid=>quiz.spectators.includes(pid)||quiz.answered.has(pid))) {
        clearTimeout(quiz.timer);
        broadcast(roomId, { type: 'quiz_reveal', index: quiz.idx, correctIndex: item.a, leaderboard: board });
        quiz.timer = setTimeout(() => nextRoomQuizQuestion(roomId), 2200);
      }
    } else if (msg.type === 'rtc_offer' || msg.type === 'rtc_answer' || msg.type === 'rtc_ice') {
      if(now-limits.rtc>=1000){limits.rtc=now;limits.count=0}
      if(++limits.count>120)return;
      const target = room.players.get(String(msg.to || ''));
      if (!target || target.ws.readyState !== 1) return;
      if(target.social.blocked.has(id)||client.social.blocked.has(msg.to)||client.social.call&&client.social.call!==msg.to||target.social.call&&target.social.call!==id)return
      const payload = { type: msg.type, from: id };
      if (msg.sdp) payload.sdp = msg.sdp;
      if (msg.candidate) payload.candidate = msg.candidate;
      target.ws.send(JSON.stringify(payload));
    }
  });

  ws.on('close', (code) => {
    const leftIp = (ipCounts.get(ip) || 1) - 1;
    if (leftIp <= 0) ipCounts.delete(ip); else ipCounts.set(ip, leftIp);
    if (roomId && rooms.has(roomId)) {
      const room = rooms.get(roomId);
      for (const car of room.cars) {
        const idx = car.seats.indexOf(id);
        if (idx >= 0) {
          car.seats[idx] = null;
          if(idx===0){car.speed=0;car.locked=false;car.owner=null}
          broadcast(roomId, { type: 'car_update', car });
        }
      }
      for(const car of room.cars.slice()){
        if(car.requester===id&&!car.seats.some(Boolean)){
         room.cars.splice(room.cars.indexOf(car),1)
         broadcast(roomId,{type:'live',op:'fleetRemove',id:car.id})
        }else if(car.owner===id){
         car.locked=false;car.owner=null;broadcast(roomId,{type:'car_update',car})
        }
      }
      accounts.close(room.players.get(id));online.leave(room,id);community.leave(room,id)
      storage.seen(room.players.get(id)?.accountId).catch(()=>{})
      const departed=room.players.get(id)
      room.players.delete(id)
      lobby.leave(roomId,room,rooms,departed?.accountId,code===1006||code===1001)
      if(room.players.size)broadcast(roomId, { type: 'leave', id, count: room.players.size });
    }
  });
});

setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.isAlive) { ws.terminate(); continue; }
    ws.isAlive = false;
    ws.ping();
  }
}, 25000);

server.listen(PORT, '0.0.0.0', () => {
  console.log(`TOSHMI CITY secure server (HTTP + WSS) listening on http://0.0.0.0:${PORT}`);
});

setInterval(()=>owner.tick(rooms).catch(()=>console.error('Owner schedule failed')),60000).unref()
