'use strict';
/* Starward Survey — an original space exploration game.
 *
 * Command the survey ship Kestrel: chart a nine-system sector from the
 * star map, fly each system with real thrust-and-gravity physics, hold
 * station beside its planets to scan them, and bring the data home.
 * Fuel is spent on jumps and burns, radiation and hot stars bite the
 * hull, and the survey log records everything you find.
 *
 * Deterministic: the sector is generated from a seed (URL ?seed=, the
 * title screen rerolls it with R), so a given seed is the same sector
 * forever. ?shot=title|map|system|discovery stages frozen scenes for
 * screenshots.
 */

// ---------------------------------------------------------------- RNG ---
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const params = new URLSearchParams(location.search);
const SEED = (parseInt(params.get('seed') || '1', 10) >>> 0) || 1;
const SHOT = params.get('shot') || '';
const rng = mulberry32(SEED * 7919 + 13);
const pick = (arr) => arr[Math.floor(rng() * arr.length)];
const rr = (lo, hi) => lo + rng() * (hi - lo);

// ------------------------------------------------------------- Sector ---
const SYS_A = ['Ael', 'Vor', 'Kes', 'Tal', 'Mir', 'Ost', 'Ren', 'Hal', 'Dra',
  'Fen', 'Ilo', 'Bex', 'Cor', 'Ash', 'Vel', 'Nor', 'Qui', 'Zev'];
const SYS_B = ['ara', 'ion', 'ek', 'ora', 'is', 'une', 'ath', 'or', 'ia',
  'ek', 'os', 'ar', 'une', 'ir', 'ax', 'el'];
const STAR_COLORS = ['#ffd98a', '#fff3d6', '#ffb36b', '#9fc4ff', '#ff9a7a'];
const CLASSES = [
  { name: 'Ocean World', color: '#3f8fe0', deep: '#1d4f86', data: 40, weight: 3 },
  { name: 'Jungle World', color: '#4fae5c', deep: '#256b33', data: 45, weight: 3 },
  { name: 'Desert World', color: '#d9a45c', deep: '#8a5f27', data: 25, weight: 3 },
  { name: 'Ice World', color: '#bfe3f2', deep: '#6fa8c4', data: 25, weight: 3 },
  { name: 'Volcanic World', color: '#c4502e', deep: '#5e2010', data: 35, weight: 2 },
  { name: 'Barren Rock', color: '#9a958c', deep: '#57534c', data: 15, weight: 3 },
  { name: 'Gas Giant', color: '#c9a0dc', deep: '#6d4a86', data: 30, weight: 2 },
  { name: 'Crystal World', color: '#7fe6d4', deep: '#2e7f74', data: 55, weight: 1 },
  { name: 'Garden World', color: '#8fe388', deep: '#3d7a35', data: 90, weight: 1 },
];
const FINDINGS = {
  'Ocean World': ['thermal vents swarming with silver fish', 'a tide-locked archipelago shaped like a hand', 'black smokers breathing iron into a warm sea'],
  'Jungle World': ['canopy cities of woven vine, long abandoned', 'orchids that track the sun and sing at dawn', 'rivers that run uphill for a mile, then stop'],
  'Desert World': ['glass dunes that ring like bells in the wind', 'a buried fleet, sand-scoured to the ribs', 'salt flats painted with a single red spiral'],
  'Ice World': ['a frozen ocean with lights moving beneath it', 'geysers that write the sky in steam', 'perfect hexagons of ice, kilometres wide'],
  'Volcanic World': ['lava lakes with islands of black glass', 'a caldera holding a lake of liquid sulfur', 'ash plains where the rain falls as beads of stone'],
  'Barren Rock': ['craters nested like bowls in a cupboard', 'a canyon cut by water that left a million years ago', 'iron dunes, rust-red and humming in the wind'],
  'Gas Giant': ['a storm older than every map we own', 'rings of braided ice a thousand kilometres wide', 'lightning that walks sideways through the clouds'],
  'Crystal World': ['forests of quartz that chime in the starlight', 'a cave of amethyst big enough to dock in', 'crystals that grow toward the sound of the ship'],
  'Garden World': ['breathable air and meadows that smell of rain', 'ruins of a harbour, older than our species', 'birds that mimic the ship’s landing tones'],
};

function makeSector() {
  const systems = [];
  const usedNames = new Set();
  for (let gy = 0; gy < 3; gy++) {
    for (let gx = 0; gx < 3; gx++) {
      let name;
      do { name = pick(SYS_A) + pick(SYS_B); } while (usedNames.has(name));
      usedNames.add(name);
      const sys = {
        name,
        mx: 150 + gx * 330 + rr(-52, 52),
        my: 170 + gy * 210 + rr(-38, 38),
        star: pick(STAR_COLORS),
        starR: rr(15, 24),
        planets: [],
      };
      const n = 2 + Math.floor(rng() * 3);
      const bag = [];
      for (const c of CLASSES) for (let i = 0; i < c.weight; i++) bag.push(c);
      for (let i = 0; i < n; i++) {
        const cls = pick(bag);
        sys.planets.push({
          name: name + ' ' + ['I', 'II', 'III', 'IV', 'V'][i],
          cls,
          orbitR: 92 + i * 62 + rr(-10, 10),
          angle: rr(0, Math.PI * 2),
          speed: rr(0.02, 0.06) * (rng() < 0.5 ? 1 : -1),
          radius: cls.name === 'Gas Giant' ? rr(21, 27) : rr(11, 18),
          rings: cls.name === 'Gas Giant' && rng() < 0.7,
          scanned: false,
          finding: pick(FINDINGS[cls.name]),
          cache: rng() < 0.22,
          hazard: rng() < 0.2,
        });
      }
      systems.push(sys);
    }
  }
  return systems;
}

// -------------------------------------------------------------- State ---
const W = 1280, H = 800;
const cv = document.getElementById('game');
const ctx = cv.getContext('2d');
const stars = [];
for (let i = 0; i < 220; i++) {
  stars.push({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.4 + 0.3, tw: Math.random() * 6.28 });
}

const S = {
  mode: 'title',           // title | map | system | over
  systems: makeSector(),
  here: 4,                 // index of current system (centre of the grid)
  fuel: 100, hull: 100, data: 0,
  ship: { x: 0, y: 0, vx: 0, vy: 0, ang: -Math.PI / 2 },
  scan: null,              // {planet, t}
  msg: '', msgT: 0,
  over: null,              // {win, title, body}
  log: [],
  keys: {},
  mouse: { x: 0, y: 0, down: false },
  t: 0,
};
S.systems[4].visited = true;
let totalPlanets = 0;
for (const s of S.systems) totalPlanets += s.planets.length;

function surveyedCount() {
  let n = 0;
  for (const s of S.systems) for (const p of s.planets) if (p.scanned) n++;
  return n;
}
function log(what, text, kind) {
  S.log.unshift({ what, text, kind: kind || '' });
  if (S.log.length > 7) S.log.pop();
  renderLog();
}
function renderLog() {
  const el = document.getElementById('log-entries');
  el.innerHTML = S.log.map((e) =>
    `<div class="entry ${e.kind}"><span class="what">${e.what}</span><br>${e.text}</div>`).join('');
}
function say(msg) { S.msg = msg; S.msgT = 3.2; }

// -------------------------------------------------------------- Audio ---
let AC = null;
function beep(freq, dur, type, gain) {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(gain || 0.05, AC.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, AC.currentTime + dur);
    o.connect(g); g.connect(AC.destination);
    o.start(); o.stop(AC.currentTime + dur);
  } catch (e) { /* audio is a garnish, never a blocker */ }
}

// -------------------------------------------------------------- Input ---
addEventListener('keydown', (e) => {
  S.keys[e.key.toLowerCase()] = true;
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(e.key.toLowerCase())) e.preventDefault();
  if (S.mode === 'title' && (e.key === 'Enter' || e.key === ' ')) startGame();
  else if (S.mode === 'title' && e.key.toLowerCase() === 'r') {
    // Reroll the sector: a fresh seed, same game, a new sky to chart.
    location.search = '?seed=' + String(1 + Math.floor(Math.random() * 99999));
  }
  else if (e.key.toLowerCase() === 'm' && (S.mode === 'system')) toMap();
  else if (e.key.toLowerCase() === 'm' && S.mode === 'map') toSystem(S.here);
});
addEventListener('keyup', (e) => { S.keys[e.key.toLowerCase()] = false; });
cv.addEventListener('mousemove', (e) => {
  const r = cv.getBoundingClientRect();
  S.mouse.x = (e.clientX - r.left) * (W / r.width);
  S.mouse.y = (e.clientY - r.top) * (H / r.height);
});
cv.addEventListener('mousedown', () => {
  S.mouse.down = true;
  if (S.mode === 'title') startGame();
  else if (S.mode === 'map') {
    const sys = systemAt(S.mouse.x, S.mouse.y);
    if (sys !== null) jumpTo(sys);
  }
});
addEventListener('mouseup', () => { S.mouse.down = false; });
document.getElementById('btn-map').addEventListener('click', () => {
  if (S.mode === 'system') toMap();
});

function systemAt(x, y) {
  for (let i = 0; i < S.systems.length; i++) {
    const s = S.systems[i];
    if (Math.hypot(x - s.mx, y - s.my) < 34) return i;
  }
  return null;
}
function jumpCost(a, b) {
  const A = S.systems[a], B = S.systems[b];
  return Math.max(4, Math.round(Math.hypot(A.mx - B.mx, A.my - B.my) / 26));
}


// ---------------------------------------------------------- Game flow ---
function startGame() {
  if (S.mode !== 'title') return;
  S.mode = 'map';
  log('KESTREL', 'Survey begun. Chart every world in the sector.', 'good');
  say('Click a system to jump — jumps burn fuel');
  beep(660, 0.15, 'triangle', 0.06);
}
function toMap() { S.mode = 'map'; S.scan = null; say('Star map — pick a destination'); }
function toSystem(i) {
  S.here = i;
  S.mode = 'system';
  const sys = S.systems[i];
  sys.visited = true;
  S.ship.x = 150; S.ship.y = H - 150;
  S.ship.vx = 40; S.ship.vy = -30;
  S.ship.ang = Math.atan2(S.ship.vy, S.ship.vx);
  say('Entering ' + sys.name + ' — fly to a planet and hold E to scan');
}
function jumpTo(i) {
  if (i === S.here) { toSystem(i); return; }
  const cost = jumpCost(S.here, i);
  if (S.fuel < cost) { say('Not enough fuel for that jump'); beep(160, 0.2, 'sawtooth', 0.05); return; }
  S.fuel -= cost;
  beep(220, 0.3, 'sine', 0.07); beep(440, 0.35, 'sine', 0.05);
  toSystem(i);
}
function endGame(win, title, body) {
  S.mode = 'over';
  S.over = { win, title, body };
  beep(win ? 780 : 130, 0.6, 'triangle', 0.07);
}
function checkEnd() {
  if (S.hull <= 0) {
    S.hull = 0;
    endGame(false, 'THE KESTREL IS LOST', 'Her hull gave out among the stars of ' +
      S.systems[S.here].name + '. The data she gathered drifts with her: ' + S.data + ' data, ' +
      surveyedCount() + ' of ' + totalPlanets + ' worlds surveyed.');
    return true;
  }
  if (surveyedCount() >= totalPlanets) {
    endGame(true, 'SECTOR SURVEYED', 'Every world in the sector is charted. The Kestrel ' +
      'comes home with ' + S.data + ' data and ' + Math.round(S.hull) + '% of her hull — ' +
      'and the log below is what she found.');
    return true;
  }
  return false;
}

// ------------------------------------------------------------- Update ---
function planetPos(sys, p) {
  return { x: 560 + Math.cos(p.angle) * p.orbitR, y: 400 + Math.sin(p.angle) * p.orbitR * 0.92 };
}
function update(dt) {
  S.t += dt;
  if (S.msgT > 0) S.msgT -= dt;
  if (S.mode !== 'system') return;
  const sys = S.systems[S.here];
  for (const p of sys.planets) p.angle += p.speed * dt;
  const sh = S.ship;
  // thrust: WASD / arrows
  let ax = 0, ay = 0;
  if (S.keys['arrowleft'] || S.keys['a']) ax -= 1;
  if (S.keys['arrowright'] || S.keys['d']) ax += 1;
  if (S.keys['arrowup'] || S.keys['w']) ay -= 1;
  if (S.keys['arrowdown'] || S.keys['s']) ay += 1;
  const thrusting = (ax !== 0 || ay !== 0);
  if (thrusting) {
    const m = Math.hypot(ax, ay);
    sh.vx += (ax / m) * 190 * dt;
    sh.vy += (ay / m) * 190 * dt;
    sh.ang = Math.atan2(sh.vy, sh.vx);
    S.fuel = Math.max(0, S.fuel - dt * 0.55);
  }
  // gentle gravity from the star at (560, 400)
  const dx = 560 - sh.x, dy = 400 - sh.y;
  const d = Math.max(60, Math.hypot(dx, dy));
  sh.vx += (dx / d) * (2600 / d) * dt * 8;
  sh.vy += (dy / d) * (2600 / d) * dt * 8;
  sh.vx *= (1 - 0.12 * dt); sh.vy *= (1 - 0.12 * dt);
  sh.x += sh.vx * dt; sh.y += sh.vy * dt;
  // star heat
  if (d < 92) {
    S.hull -= dt * 4;
    if (Math.random() < dt * 2) say('Too close to the star — hull heating!');
    if (checkEnd()) return;
  }
  sh.x = Math.max(18, Math.min(952, sh.x));
  sh.y = Math.max(64, Math.min(H - 18, sh.y));
  // scanning
  let near = null;
  for (const p of sys.planets) {
    const pp = planetPos(sys, p);
    if (Math.hypot(sh.x - pp.x, sh.y - pp.y) < p.radius + 46) { near = p; break; }
  }
  if (near && !near.scanned && (S.keys['e'])) {
    if (!S.scan || S.scan.planet !== near) S.scan = { planet: near, t: 0 };
    S.scan.t += dt;
    if (S.scan.t >= 2) {
      near.scanned = true;
      S.data += near.cls.data;
      let extra = '';
      if (near.cache) { S.fuel = Math.min(120, S.fuel + 18); extra = ' Fuel cache recovered (+18).'; }
      if (near.hazard) { S.hull -= 9; extra += ' Radiation burst — hull −9.'; }
      log(near.name, near.cls.name + ': ' + near.finding + extra,
        near.hazard ? 'bad' : 'good');
      say(near.cls.name + ' surveyed — +' + near.cls.data + ' data');
      beep(880, 0.18, 'triangle', 0.06); beep(1174, 0.25, 'triangle', 0.05);
      S.scan = null;
      checkEnd();
    }
  } else if (S.scan && (!near || S.scan.planet !== near || near.scanned)) {
    S.scan = null;
  }
  S.near = near;
  if (S.fuel <= 0 && !thrusting) {
    // drifting on fumes: still allowed to scan, but no more jumps home
  }
}

// -------------------------------------------------------------- Render ---
function drawStars() {
  ctx.fillStyle = '#04060e';
  ctx.fillRect(0, 0, W, H);
  for (const s of stars) {
    ctx.globalAlpha = 0.45 + 0.4 * Math.sin(S.t * 0.7 + s.tw);
    ctx.fillStyle = '#cfe0ff';
    ctx.fillRect(s.x, s.y, s.r, s.r);
  }
  ctx.globalAlpha = 1;
}
function drawShip(x, y, ang, scale) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(ang); ctx.scale(scale, scale);
  ctx.fillStyle = '#dfe9f5';
  ctx.beginPath();
  ctx.moveTo(16, 0); ctx.lineTo(-10, -8); ctx.lineTo(-5, 0); ctx.lineTo(-10, 8);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#57b6ff';
  ctx.fillRect(-4, -3, 7, 6);
  ctx.restore();
}
function thrustFlame(x, y, ang) {
  const bx = x - Math.cos(ang) * 14, by = y - Math.sin(ang) * 14;
  const len = 14 + Math.sin(S.t * 40) * 4;
  ctx.fillStyle = 'rgba(255,170,60,0.85)';
  ctx.beginPath();
  ctx.moveTo(bx, by);
  ctx.lineTo(bx - Math.cos(ang) * len, by - Math.sin(ang) * len);
  ctx.lineTo(bx + Math.cos(ang + 2.6) * 5, by + Math.sin(ang + 2.6) * 5);
  ctx.closePath(); ctx.fill();
}
function text(str, x, y, size, color, align, bold) {
  ctx.fillStyle = color;
  ctx.font = (bold ? '600 ' : '') + size + 'px "Segoe UI", Verdana, sans-serif';
  ctx.textAlign = align || 'left';
  ctx.fillText(str, x, y);
}

function drawMap() {
  drawStars();
  text('THE AURELIA SECTOR — STAR MAP', 40, 92, 26, '#8fd0ff', 'left', true);
  text('Click a system to jump. Cost in fuel is shown at each star. ' +
    'Survey every planet to finish the chart.', 40, 122, 15, '#9db9dd');
  // jump lines from current system
  const cur = S.systems[S.here];
  for (let i = 0; i < S.systems.length; i++) {
    if (i === S.here) continue;
    const s = S.systems[i];
    const ok = S.fuel >= jumpCost(S.here, i);
    ctx.strokeStyle = ok ? 'rgba(90,150,255,0.28)' : 'rgba(255,110,80,0.20)';
    ctx.setLineDash([5, 7]);
    ctx.beginPath(); ctx.moveTo(cur.mx, cur.my); ctx.lineTo(s.mx, s.my); ctx.stroke();
    ctx.setLineDash([]);
  }
  for (let i = 0; i < S.systems.length; i++) {
    const s = S.systems[i];
    const hover = systemAt(S.mouse.x, S.mouse.y) === i;
    const g = ctx.createRadialGradient(s.mx, s.my, 0, s.mx, s.my, s.starR * 2.2);
    g.addColorStop(0, s.star); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(s.mx, s.my, s.starR * 2.2, 0, 7); ctx.fill();
    ctx.fillStyle = s.star;
    ctx.beginPath(); ctx.arc(s.mx, s.my, s.starR * 0.62, 0, 7); ctx.fill();
    if (i === S.here) {
      ctx.strokeStyle = '#8fd0ff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(s.mx, s.my, s.starR + 9 + Math.sin(S.t * 3) * 2, 0, 7); ctx.stroke();
      drawShip(s.mx + s.starR + 20, s.my - 14, -0.5, 0.8);
    }
    if (hover && i !== S.here) {
      ctx.strokeStyle = '#ffe9a8';
      ctx.beginPath(); ctx.arc(s.mx, s.my, s.starR + 7, 0, 7); ctx.stroke();
    }
    const done = s.planets.every((p) => p.scanned);
    text(s.name, s.mx, s.my + s.starR + 26, 15, done ? '#57d977' : '#dfe9f5', 'center', true);
    const sub = i === S.here ? 'YOU ARE HERE — click to fly in' :
      'jump ' + jumpCost(S.here, i) + ' fuel · ' +
      s.planets.filter((p) => p.scanned).length + '/' + s.planets.length + ' surveyed';
    text(sub, s.mx, s.my + s.starR + 45, 12, '#9db9dd', 'center');
  }
  if (S.msgT > 0) text(S.msg, 40, H - 48, 16, '#ffe9a8');
}

function drawSystem() {
  drawStars();
  const sys = S.systems[S.here];
  // orbits + planets
  for (const p of sys.planets) {
    ctx.strokeStyle = 'rgba(120,160,220,0.16)';
    ctx.beginPath();
    ctx.ellipse(560, 400, p.orbitR, p.orbitR * 0.92, 0, 0, 7);
    ctx.stroke();
  }
  // star
  const g = ctx.createRadialGradient(560, 400, 0, 560, 400, 120);
  g.addColorStop(0, sys.star); g.addColorStop(0.35, sys.star + 'aa'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(560, 400, 120, 0, 7); ctx.fill();
  ctx.fillStyle = sys.star;
  ctx.beginPath(); ctx.arc(560, 400, 34, 0, 7); ctx.fill();
  for (const p of sys.planets) {
    const pp = planetPos(sys, p);
    const pg = ctx.createRadialGradient(pp.x - p.radius * 0.4, pp.y - p.radius * 0.4, 1, pp.x, pp.y, p.radius);
    pg.addColorStop(0, p.cls.color); pg.addColorStop(1, p.cls.deep);
    ctx.fillStyle = pg;
    ctx.beginPath(); ctx.arc(pp.x, pp.y, p.radius, 0, 7); ctx.fill();
    if (p.rings) {
      ctx.strokeStyle = 'rgba(230,220,255,0.55)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(pp.x, pp.y, p.radius * 1.9, p.radius * 0.55, -0.35, 0, 7); ctx.stroke();
      ctx.lineWidth = 1;
    }
    if (p.scanned) {
      ctx.strokeStyle = '#57d977'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(pp.x, pp.y, p.radius + 5, 0, 7); ctx.stroke();
      ctx.lineWidth = 1;
    }
    text(p.name, pp.x, pp.y + p.radius + 16, 12,
      p.scanned ? '#57d977' : '#cfe3ff', 'center');
    text(p.scanned ? p.cls.name : 'unscanned', pp.x, pp.y + p.radius + 31, 11, '#8fa8c8', 'center');
  }
  // ship
  const sh = S.ship;
  const thrusting = S.keys['arrowup'] || S.keys['arrowdown'] || S.keys['arrowleft'] ||
    S.keys['arrowright'] || S.keys['w'] || S.keys['a'] || S.keys['s'] || S.keys['d'];
  if (thrusting) thrustFlame(sh.x, sh.y, sh.ang);
  drawShip(sh.x, sh.y, sh.ang, 1);
  // scan prompt / progress
  if (S.near && !S.near.scanned) {
    const pp = planetPos(sys, S.near);
    text('HOLD  E  TO SCAN ' + S.near.name, pp.x, pp.y - S.near.radius - 18, 14, '#ffe9a8', 'center', true);
    if (S.scan) {
      ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(pp.x, pp.y, S.near.radius + 10, -Math.PI / 2, -Math.PI / 2 + (S.scan.t / 2) * Math.PI * 2);
      ctx.stroke(); ctx.lineWidth = 1;
    }
  }
  text(sys.name.toUpperCase() + ' SYSTEM', 40, 92, 24, '#8fd0ff', 'left', true);
  text('WASD / arrows to fly · E to scan · M for the star map', 40, 118, 14, '#9db9dd');
  if (S.msgT > 0) text(S.msg, 40, H - 48, 16, '#ffe9a8');
}

function drawTitle() {
  drawStars();
  // a big ringed planet low in the frame
  const px = 880, py = 560;
  const g = ctx.createRadialGradient(px - 60, py - 60, 10, px, py, 190);
  g.addColorStop(0, '#c9a0dc'); g.addColorStop(1, '#3c2350');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(px, py, 185, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(235,225,255,0.6)'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.ellipse(px, py, 300, 74, -0.32, 0, 7); ctx.stroke();
  ctx.lineWidth = 1;
  drawShip(150, 655 + Math.sin(S.t * 0.8) * 8, 0.25, 2.4);
  text('STARWARD', 70, 240, 96, '#eaf4ff', 'left', true);
  text('SURVEY', 70, 340, 96, '#8fd0ff', 'left', true);
  text('Chart a nine-system sector. Spend fuel wisely, keep the hull whole,', 74, 420, 19, '#cfe3ff');
  text('and bring home the strangest log in the fleet.', 74, 448, 19, '#cfe3ff');
  text('CLICK OR PRESS ENTER TO BEGIN', 74, 540, 20, '#ffe9a8', 'left', true);
  text('Fly: WASD / arrows · Scan: hold E near a planet · Map: M · R: new sector', 74, 580, 15, '#9db9dd');
  text('Seed ' + SEED + ' — the same sector every visit', 74, 620, 13, '#5f7ba6');
}

function drawOver() {
  drawStars();
  const o = S.over;
  text(o.title, W / 2 - 160, 250, 54, o.win ? '#57d977' : '#ff9a7a', 'center', true);
  const words = o.body.split(' ');
  let line = '', yy = 320;
  for (const w of words) {
    if ((line + ' ' + w).length > 58) { text(line, W / 2 - 160, yy, 19, '#cfe3ff', 'center'); line = w; yy += 30; }
    else line = line ? line + ' ' + w : w;
  }
  if (line) text(line, W / 2 - 160, yy, 19, '#cfe3ff', 'center');
  text('DATA ' + S.data + ' · HULL ' + Math.round(S.hull) + '% · FUEL ' + Math.round(S.fuel) +
    ' · SURVEYED ' + surveyedCount() + '/' + totalPlanets, W / 2 - 160, yy + 60, 18, '#ffe9a8', 'center', true);
  text('Reload the page to fly a new sector', W / 2 - 160, yy + 100, 14, '#9db9dd', 'center');
}

// ---------------------------------------------------------------- HUD ---
const hudEls = {
  fuel: document.getElementById('h-fuel'), hull: document.getElementById('h-hull'),
  data: document.getElementById('h-data'), surveyed: document.getElementById('h-surveyed'),
  where: document.getElementById('h-where'), hint: document.getElementById('hint'),
};
function renderHUD() {
  hudEls.fuel.textContent = Math.round(S.fuel);
  hudEls.fuel.parentElement.className = S.fuel < 20 ? 'warn' : '';
  hudEls.hull.textContent = Math.round(S.hull);
  hudEls.hull.parentElement.className = S.hull < 30 ? 'warn' : '';
  hudEls.data.textContent = S.data;
  hudEls.surveyed.textContent = surveyedCount() + '/' + totalPlanets;
  hudEls.where.textContent = S.mode === 'system' ? S.systems[S.here].name :
    S.mode === 'map' ? 'STAR MAP' : '';
  hudEls.hint.textContent = S.mode === 'map'
    ? 'Jumps burn fuel by distance. A system ringed green is fully surveyed.'
    : S.mode === 'system'
      ? 'Star heat bites inside the glow. Some worlds hide fuel — or radiation.'
      : '';
}

// --------------------------------------------------------- Shot scenes ---
function stageShot() {
  if (!SHOT) return;
  const sys = S.systems[S.here];
  if (SHOT === 'title') { S.mode = 'title'; return; }
  // a believable mid-survey state for the staged scenes
  const done = [[0, 0], [0, 1], [1, 0], [3, 0], [4, 0]];
  for (const [si, pi] of done) {
    const p = S.systems[si].planets[pi];
    if (p && !p.scanned) {
      p.scanned = true; S.data += p.cls.data;
      log(p.name, p.cls.name + ': ' + p.finding, 'good');
    }
  }
  S.fuel = 63; S.hull = 88;
  log('KESTREL', 'Five worlds charted. The sector is opening up.', '');
  if (SHOT === 'map') { S.mode = 'map'; return; }
  // system scenes: stage them in whichever system holds a ringed gas
  // giant — the most photogenic room in the sector — beside that giant
  let gi = 4;
  for (let i = 0; i < S.systems.length; i++) {
    if (S.systems[i].planets.some((p) => p.rings)) { gi = i; break; }
  }
  toSystem(gi);
  const gsys = S.systems[gi];
  let best = gsys.planets[0];
  for (const p of gsys.planets) if (p.radius > best.radius) best = p;
  best.angle = 0.9;
  const pp = planetPos(gsys, best);
  S.ship.x = pp.x - best.radius - 52;
  S.ship.y = pp.y + 16;
  S.ship.vx = 0; S.ship.vy = 0; S.ship.ang = 0.35;
  S.near = best;
  if (SHOT === 'discovery') {
    best.scanned = true; S.data += best.cls.data;
    log(best.name, best.cls.name + ': ' + best.finding, 'good');
    say(best.cls.name + ' surveyed — +' + best.cls.data + ' data');
    S.msgT = 999;
  } else {
    S.scan = { planet: best, t: 1.35 };
  }
}

// --------------------------------------------------------------- Loop ---
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!SHOT) update(dt);
  else { S.t += dt; for (const s of S.systems) for (const p of s.planets) p.angle += p.speed * dt * 0.3; }
  if (S.mode === 'title') drawTitle();
  else if (S.mode === 'map') drawMap();
  else if (S.mode === 'system') drawSystem();
  else if (S.mode === 'over') drawOver();
  renderHUD();
  requestAnimationFrame(frame);
}
stageShot();
renderLog();
requestAnimationFrame(frame);
