const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { WebSocketServer } = require('ws');

const PORT = Number(process.env.PORT) || 3000;
const ROOT = __dirname;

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
  '.txt': 'text/plain; charset=utf-8',
  '.ico': 'image/x-icon',
};

const BLOCKED = new Set(['.git', 'node_modules', '.single-block-test', '.test-build', '.district-test']);

const rooms = new Map(); // roomId -> Map<playerId, { ws, state }>
let nextId = 1;

function cleanText(val, max = 32, fallback = '') {
  return String(val || fallback).replace(/[<>]/g, '').trim().slice(0, max) || fallback;
}

function broadcast(roomId, payload, exceptId = null) {
  const room = rooms.get(roomId);
  if (!room) return;
  const raw = JSON.stringify(payload);
  for (const [id, client] of room) {
    if (id !== exceptId && client.ws.readyState === 1) {
      client.ws.send(raw);
    }
  }
}

function getOnlineStats() {
  let online = 0;
  const list = {};
  for (const [roomId, room] of rooms) {
    if (room.size > 0) {
      list[roomId] = room.size;
      online += room.size;
    }
  }
  return { online, rooms: list };
}

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);

  if (urlPath === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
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
  if (BLOCKED.has(topSegment) || path.basename(fullPath).startsWith('.')) {
    res.writeHead(404);
    return res.end('Not found');
  }

  fs.stat(fullPath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Not found');
    }

    const ext = path.extname(fullPath).toLowerCase();
    const contentType = MIME[ext] || 'application/octet-stream';
    const headers = {
      'Content-Type': contentType,
      'Content-Length': stat.size,
      'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=3600',
    };

    res.writeHead(200, headers);
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(fullPath).pipe(res);
  });
});

// Real-time Multiplayer WebSocket Server (/ws)
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 16384 });

wss.on('connection', (ws) => {
  const id = String(nextId++);
  let roomId = null;
  let lastChat = 0;
  ws.isAlive = true;
  ws.on('pong', () => { ws.isAlive = true; });

  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw.toString()); } catch { return; }
    if (!msg || typeof msg.type !== 'string') return;

    if (msg.type === 'join') {
      if (roomId && rooms.has(roomId)) {
        rooms.get(roomId).delete(id);
        broadcast(roomId, { type: 'leave', id });
      }
      roomId = cleanText(msg.room, 24, 'TDTU-Asosiy');
      if (!rooms.has(roomId)) rooms.set(roomId, new Map());
      const room = rooms.get(roomId);
      const state = {
        id,
        name: cleanText(msg.name, 20, 'Talaba-' + id),
        course: cleanText(msg.course, 16, '1-kurs'),
        coat: cleanText(msg.coat, 16, 'white'),
        x: Number(msg.x) || 0,
        y: Number(msg.y) || 1.72,
        z: Number(msg.z) || 37.5,
        yaw: Number(msg.yaw) || 0,
        level: Number(msg.level) || 0,
        moving: false,
        seated: false,
        vehicle: '',
      };
      const existing = Array.from(room.values()).map((c) => c.state);
      room.set(id, { ws, state });
      ws.send(JSON.stringify({ type: 'welcome', id, room: roomId, players: existing, count: room.size }));
      broadcast(roomId, { type: 'join', player: state, count: room.size }, id);
      return;
    }

    if (!roomId || !rooms.has(roomId)) return;
    const room = rooms.get(roomId);
    const client = room.get(id);
    if (!client) return;

    if (msg.type === 'state') {
      const s = client.state;
      if (Number.isFinite(msg.x)) s.x = msg.x;
      if (Number.isFinite(msg.y)) s.y = msg.y;
      if (Number.isFinite(msg.z)) s.z = msg.z;
      if (Number.isFinite(msg.yaw)) s.yaw = msg.yaw;
      if (Number.isInteger(msg.level)) s.level = msg.level;
      s.moving = !!msg.moving;
      s.seated = !!msg.seated;
      s.vehicle = typeof msg.vehicle === 'string' ? msg.vehicle.slice(0, 16) : '';
      broadcast(roomId, { type: 'state', id, x: s.x, y: s.y, z: s.z, yaw: s.yaw, level: s.level, moving: s.moving, seated: s.seated, vehicle: s.vehicle }, id);
    } else if (msg.type === 'chat') {
      const now = Date.now();
      if (now - lastChat < 350) return;
      lastChat = now;
      const text = cleanText(msg.text, 180, '');
      if (!text) return;
      const d = new Date(Date.now() + 5 * 3600 * 1000);
      const time = String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0');
      broadcast(roomId, { type: 'chat', id, name: client.state.name, course: client.state.course, text, time });
    } else if (msg.type === 'emote') {
      const emote = cleanText(msg.emote, 8, '👋');
      broadcast(roomId, { type: 'emote', id, name: client.state.name, emote });
    }
  });

  ws.on('close', () => {
    if (roomId && rooms.has(roomId)) {
      const room = rooms.get(roomId);
      room.delete(id);
      if (room.size === 0) rooms.delete(roomId);
      else broadcast(roomId, { type: 'leave', id, count: room.size });
    }
  });
});

// Keep WebSocket connections alive behind Render reverse proxy
setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.isAlive) { ws.terminate(); continue; }
    ws.isAlive = false;
    ws.ping();
  }
}, 25000);

server.listen(PORT, '0.0.0.0', () => {
  console.log(`TOSHMI CITY server (HTTP + WS) listening on http://0.0.0.0:${PORT}`);
});
