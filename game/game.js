'use strict';
/* Starward Survey — a seed-generated space exploration game.
   Fly a lone survey ship across a 3x3 sector, chart every world,
   mind your fuel and your hull. Two files, zero dependencies. */
(function () {
  var W = 1280, H = 800;
  var PLAY_W = 960;          // drawing area; the survey log overlays the right 308px
  var HUD_H = 56;
  var STAR_X = 470, STAR_Y = 430;

  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var params = new URLSearchParams(window.location.search);
  var seed = parseInt(params.get('seed') || '1', 10);
  if (!isFinite(seed)) seed = 1;
  var shot = params.get('shot') || '';

  /* ---------- deterministic randomness ---------- */
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  var rnd = mulberry32(seed);
  function pick(arr) { return arr[Math.floor(rnd() * arr.length)]; }
  function rr(a, b) { return a + rnd() * (b - a); }

  /* ---------- world data ---------- */
  var FIRST = ['Vel', 'Kor', 'Ash', 'Nyx', 'Tal', 'Zor', 'Kel', 'Ori',
               'Bel', 'Dra', 'Sol', 'Mir', 'Tha', 'Ryn', 'Ael', 'Vex'];
  var SECOND = ['ara', 'ion', 'eth', 'os', 'ia', 'une', 'or', 'yx',
                'iel', 'aan', 'oth', 'ess', 'ar', 'in', 'oa', 'um'];
  var ROMAN = ['I', 'II', 'III', 'IV', 'V'];
  var STAR_COLORS = ['#ffd27a', '#ffb36b', '#fff3c4', '#ff9d7a', '#a8c8ff'];

  var CLASSES = [
    { name: 'Ocean World', color: '#2f8fd6', dark: '#123f66', value: 40, weight: 3, notes: [
      'Endless blue swells roll under a sky the colour of old glass; something vast moves just beneath the waves.',
      'The survey drone tastes salt, plankton and a slow, deep current that circles the whole world.',
      'Bioluminescent tides bloom at dusk, lighting the shallows like a city seen from orbit.'] },
    { name: 'Jungle World', color: '#3fae5a', dark: '#14532a', value: 45, weight: 3, notes: [
      'Canopy layers stack ten deep, and the air hums with insects the size of a pilot\u2019s fist.',
      'Vines as thick as mooring cables drape between trees that pierce the cloud deck.',
      'Something in the green below is singing \u2014 three notes, over and over, at dawn.'] },
    { name: 'Desert World', color: '#d9a441', dark: '#7a5410', value: 25, weight: 3, notes: [
      'Dunes march to the horizon in perfect waves, and the wind has carved the rocks into arches.',
      'A dry riverbed winds for a thousand kilometres, its banks lined with salt-white fossils.',
      'The noon heat shimmers off black glass plains where an ancient lava sea once cooled.'] },
    { name: 'Ice World', color: '#bfe3f2', dark: '#5d8aa5', value: 25, weight: 3, notes: [
      'Pressure ridges of blue ice groan and shift, hiding a black ocean far below the crust.',
      'Geysers of frozen spray erupt along a rift valley, glittering in the pale starlight.',
      'The whole world is a snowfield broken only by the dark mouths of ice caves.'] },
    { name: 'Volcanic World', color: '#e04e2a', dark: '#6e1408', value: 35, weight: 2, notes: [
      'Rivers of molten rock braid across the dark plains, and the sky glows ember-red at night.',
      'Ash falls like grey snow around a caldera wide enough to swallow a city.',
      'The ground trembles in a slow rhythm, as if the planet itself were breathing fire.'] },
    { name: 'Barren Rock', color: '#8d8578', dark: '#453f36', value: 15, weight: 3, notes: [
      'Craters overlap craters on a grey, airless plain that has not changed in a billion years.',
      'A single standing stone, impossibly smooth, casts the only shadow for a hundred kilometres.',
      'The regolith crunches under the drone\u2019s feet; nothing here has ever lived, or ever will.'] },
    { name: 'Gas Giant', color: '#c98f5f', dark: '#6b4423', value: 30, weight: 2, notes: [
      'Bands of amber and cream cloud race around the giant faster than any storm on record.',
      'Lightning the size of continents flickers deep in the cloud decks, day and night.',
      'Its rings catch the starlight in a thin, bright line \u2014 ice and rock ground to glitter.'] },
    { name: 'Crystal World', color: '#9a6ee0', dark: '#452a7d', value: 55, weight: 1, notes: [
      'Spires of violet crystal rise from the plains, chiming softly when the wind moves through them.',
      'The whole surface refracts the star into slow rainbows that crawl across the ground.',
      'Underground caverns glitter with crystal forests no light has ever touched \u2014 until now.'] },
    { name: 'Garden World', color: '#59c98a', dark: '#1d6b41', value: 90, weight: 1, notes: [
      'Meadows of silver grass roll between clear rivers, and the air smells of rain and blossom.',
      'Gentle herds graze the open plains under twin moons, unbothered by the survey drone.',
      'Every valley holds a different spring, and every spring tastes faintly of honey.'] },
  ];

  function pickClass() {
    var total = 0, i;
    for (i = 0; i < CLASSES.length; i++) total += CLASSES[i].weight;
    var r = rnd() * total;
    for (i = 0; i < CLASSES.length; i++) {
      r -= CLASSES[i].weight;
      if (r <= 0) return CLASSES[i];
    }
    return CLASSES[0];
  }

  /* ---------- sector generation ---------- */
  var systems = [];
  var giant = null; // first gas giant — always ringed, used by the shot scenes
  var gx, gy, p;
  for (gy = 0; gy < 3; gy++) {
    for (gx = 0; gx < 3; gx++) {
      var idx = gy * 3 + gx;
      var sysName = pick(FIRST) + pick(SECOND);
      var planets = [];
      var nP = 2 + Math.floor(rnd() * 3);
      for (p = 0; p < nP; p++) {
        var cls = pickClass();
        var isGas = cls.name === 'Gas Giant';
        var rings = false;
        if (isGas) rings = !giant ? true : rnd() < 0.5;
        var planet = {
          name: sysName + ' ' + ROMAN[p],
          cls: cls,
          orbitR: 95 + p * 55 + rnd() * 28,
          angle: rnd() * Math.PI * 2,
          speed: (0.02 + rnd() * 0.05) * (rnd() < 0.5 ? -1 : 1),
          r: isGas ? 20 + rnd() * 6 : 9 + rnd() * 6,
          rings: rings,
          scanned: false,
          note: pick(cls.notes),
          cache: rnd() < 0.22,
          hazard: rnd() < 0.20,
        };
        if (isGas && !giant) giant = { system: idx, planet: planet };
        planets.push(planet);
      }
      systems.push({
        name: sysName,
        x: 180 + gx * 300 + (rnd() * 80 - 40),
        y: 180 + gy * 240 + (rnd() * 70 - 35),
        starR: 14 + rnd() * 12,
        starC: pick(STAR_COLORS),
        planets: planets,
      });
    }
  }
  // Guarantee a ringed gas giant exists for the screenshot scenes.
  if (!giant) {
    var fp = systems[4].planets[0];
    fp.cls = CLASSES[6];
    fp.r = 22;
    fp.rings = true;
    fp.note = pick(CLASSES[6].notes);
    giant = { system: 4, planet: fp };
  }

  // Starfield: 220 faint twinkling background stars.
  var stars = [];
  for (var si = 0; si < 220; si++) {
    stars.push({ x: rnd() * W, y: rnd() * H, r: 0.5 + rnd() * 1.3,
                 phase: rnd() * Math.PI * 2, speed: 0.5 + rnd() * 1.5 });
  }

  /* ---------- state ---------- */
  var S = {
    mode: 'title', current: 4, fuel: 100, hull: 100, data: 0,
    ship: { x: 120, y: H - 150, vx: 28, vy: -18, angle: -0.6 },
    scanT: 0, scanning: null, msg: '', msgT: 0, end: null,
    log: [], keys: {}, mouse: { x: 0, y: 0 }, time: 0, thrusting: false,
  };

  function totalPlanets() {
    var n = 0;
    systems.forEach(function (s) { n += s.planets.length; });
    return n;
  }
  function surveyedCount() {
    var n = 0;
    systems.forEach(function (s) {
      s.planets.forEach(function (pl) { if (pl.scanned) n++; });
    });
    return n;
  }
  function surveyedIn(i) {
    var n = 0;
    systems[i].planets.forEach(function (pl) { if (pl.scanned) n++; });
    return n;
  }
  function planetPos(pl) {
    return { x: STAR_X + Math.cos(pl.angle) * pl.orbitR,
             y: STAR_Y + Math.sin(pl.angle) * pl.orbitR };
  }
  function jumpCost(a, b) {
    var dx = systems[a].x - systems[b].x, dy = systems[a].y - systems[b].y;
    return Math.max(4, Math.round(Math.sqrt(dx * dx + dy * dy) / 26));
  }

  /* ---------- DOM: HUD, log, hint ---------- */
  var elFuel = document.getElementById('hud-fuel');
  var elHull = document.getElementById('hud-hull');
  var elData = document.getElementById('hud-data');
  var elSurv = document.getElementById('hud-surveyed');
  var elLoc = document.getElementById('hud-loc');
  var elHint = document.getElementById('hint');
  var elLog = document.getElementById('log-list');
  var elMapBtn = document.getElementById('hud-map');

  function addLog(text) {
    S.log.unshift(text);
    if (S.log.length > 7) S.log.length = 7;
    elLog.innerHTML = '';
    S.log.forEach(function (line) {
      var li = document.createElement('li');
      li.textContent = line;
      elLog.appendChild(li);
    });
  }
  function showMsg(text, dur) { S.msg = text; S.msgT = dur || 4; }

  function updateHUD() {
    elFuel.innerHTML = 'FUEL <b>' + Math.floor(S.fuel) + '</b>';
    elHull.innerHTML = 'HULL <b>' + Math.floor(S.hull) + '</b>';
    elData.innerHTML = 'DATA <b>' + S.data + '</b>';
    elSurv.innerHTML = 'SURVEYED <b>' + surveyedCount() + '/' + totalPlanets() + '</b>';
    elFuel.classList.toggle('warn', S.fuel < 20);
    elHull.classList.toggle('warn', S.hull < 30);
    var loc = 'STARWARD SURVEY', hint = '';
    if (S.mode === 'map') {
      loc = 'STAR MAP';
      hint = 'Jumps burn fuel by distance \u2014 the dashed line shows the cost.';
    } else if (S.mode === 'system') {
      loc = systems[S.current].name.toUpperCase() + ' SYSTEM';
      hint = 'Mind the star heat \u2014 some worlds hide fuel caches, others hide radiation.';
    } else if (S.mode === 'title') {
      hint = 'Click or press Enter to begin \u2014 R rerolls the sector.';
    } else if (S.mode === 'over') {
      hint = 'Press Enter to fly this sector again.';
    }
    elLoc.textContent = loc;
    elHint.textContent = hint;
  }

  /* ---------- audio: tiny guarded beeps ---------- */
  var actx = null;
  function audio() {
    try {
      if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      return actx;
    } catch (e) { return null; }
  }
  function beep(freq, dur, type, vol) {
    try {
      var a = audio();
      if (!a) return;
      var o = a.createOscillator(), g = a.createGain();
      o.type = type || 'sine';
      o.frequency.value = freq;
      g.gain.value = vol || 0.07;
      o.connect(g); g.connect(a.destination);
      o.start();
      g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
      o.stop(a.currentTime + dur);
    } catch (e) { /* audio must never break the game */ }
  }
  function beepSeq(notes) {
    notes.forEach(function (n, i) {
      setTimeout(function () { beep(n[0], n[1], n[2] || 'sine', n[3]); }, i * 120);
    });
  }

  /* ---------- flow ---------- */
  function startGame() {
    S.mode = 'map';
    addLog('Survey begun \u2014 chart every world in the sector.');
    showMsg('Jumps burn fuel by distance \u2014 plan your route.', 5);
    beep(520, 0.12, 'sine');
  }
  function enterSystem(i) {
    S.current = i;
    S.ship = { x: 120, y: H - 150, vx: 28, vy: -18, angle: -0.6 };
    S.scanT = 0; S.scanning = null;
    var sys = systems[i];
    showMsg('Entered ' + sys.name + ' \u2014 ' + sys.planets.length + ' worlds in orbit.', 4);
  }
  function jumpTo(i) {
    if (i === S.current) {          // flying into the system we are already at
      S.mode = 'system';
      enterSystem(i);
      return;
    }
    var cost = jumpCost(S.current, i);
    if (S.fuel < cost) {
      showMsg('Not enough fuel \u2014 that jump needs ' + cost + '.', 3);
      beep(140, 0.25, 'square', 0.06);
      return;
    }
    S.fuel -= cost;
    S.mode = 'system';
    enterSystem(i);
    beepSeq([[330, 0.12, 'sine'], [520, 0.16, 'sine']]);
  }
  function toggleMap() {
    if (S.mode === 'map') S.mode = 'system';
    else if (S.mode === 'system') S.mode = 'map';
  }
  function endGame(win) {
    S.mode = 'over';
    S.scanning = null; S.scanT = 0;
    var stats = surveyedCount() + ' of ' + totalPlanets() + ' worlds charted, ' +
                S.data + ' data banked, hull at ' + Math.max(0, Math.floor(S.hull)) + '.';
    if (win) {
      S.end = { title: 'SURVEY COMPLETE',
        body: 'Every world in the sector is charted and the survey drone is coming home full. ' + stats };
      beepSeq([[523, 0.18], [659, 0.18], [784, 0.3]]);
    } else {
      S.end = { title: 'SHIP LOST',
        body: 'The hull gave out among the stars, and the survey ends here. ' + stats };
      beepSeq([[320, 0.25, 'sawtooth', 0.05], [180, 0.4, 'sawtooth', 0.05]]);
    }
  }
  function completeScan(pl) {
    pl.scanned = true;
    S.data += pl.cls.value;
    var extra = '';
    if (pl.cache) { S.fuel = Math.min(120, S.fuel + 18); extra += ' Fuel cache found: +18 fuel.'; }
    if (pl.hazard) { S.hull -= 9; extra += ' Radiation burst: \u22129 hull.'; }
    addLog('Surveyed ' + pl.name + ' \u2014 ' + pl.cls.name + '. ' + pl.note);
    showMsg('Surveyed ' + pl.name + '! +' + pl.cls.value + ' data.' + extra, 5);
    beepSeq([[660, 0.15], [880, 0.22]]);
    S.scanning = null; S.scanT = 0;
    if (S.hull <= 0) { S.hull = 0; endGame(false); return; }
    if (surveyedCount() === totalPlanets()) endGame(true);
  }

  /* ---------- input ---------- */
  window.addEventListener('keydown', function (e) {
    if (e.code === 'Enter' || e.code === 'Space') {
      if (S.mode === 'title') startGame();
      else if (S.mode === 'over') window.location.reload();
      e.preventDefault();
      return;
    }
    if (e.code === 'KeyR' && S.mode === 'title' && !shot) {
      window.location.href = window.location.pathname +
        '?seed=' + (1 + Math.floor(Math.random() * 899999));
      return;
    }
    if (e.code === 'KeyM') { toggleMap(); return; }
    S.keys[e.code] = true;
    if (e.code === 'ArrowUp' || e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' || e.code === 'ArrowRight') e.preventDefault();
  });
  window.addEventListener('keyup', function (e) { S.keys[e.code] = false; });

  canvas.addEventListener('mousemove', function (e) {
    var r = canvas.getBoundingClientRect();
    S.mouse.x = e.clientX - r.left;
    S.mouse.y = e.clientY - r.top;
  });
  canvas.addEventListener('click', function (e) {
    var r = canvas.getBoundingClientRect();
    var x = e.clientX - r.left, y = e.clientY - r.top;
    if (S.mode === 'title') { startGame(); return; }
    if (S.mode === 'over') { window.location.reload(); return; }
    if (S.mode === 'map') {
      for (var i = 0; i < systems.length; i++) {
        var dx = x - systems[i].x, dy = y - systems[i].y;
        if (dx * dx + dy * dy < 42 * 42) { jumpTo(i); return; }
      }
    }
  });
  elMapBtn.addEventListener('click', function () {
    toggleMap();
    elMapBtn.blur();
  });

  /* ---------- update ---------- */
  function update(dt) {
    var sys = systems[S.current];
    sys.planets.forEach(function (pl) { pl.angle += pl.speed * dt; });

    var ax = 0, ay = 0;
    if (S.keys['KeyW'] || S.keys['ArrowUp']) ay -= 1;
    if (S.keys['KeyS'] || S.keys['ArrowDown']) ay += 1;
    if (S.keys['KeyA'] || S.keys['ArrowLeft']) ax -= 1;
    if (S.keys['KeyD'] || S.keys['ArrowRight']) ax += 1;
    S.thrusting = false;
    if ((ax || ay) && S.fuel > 0) {
      var len = Math.sqrt(ax * ax + ay * ay);
      ax /= len; ay /= len;
      S.ship.vx += ax * 190 * dt;
      S.ship.vy += ay * 190 * dt;
      S.ship.angle = Math.atan2(ay, ax);
      S.fuel = Math.max(0, S.fuel - 0.55 * dt);
      S.thrusting = true;
    }

    // Gentle gravity from the star, stronger up close, capped.
    var dx = STAR_X - S.ship.x, dy = STAR_Y - S.ship.y;
    var d = Math.sqrt(dx * dx + dy * dy) || 1;
    var pull = Math.min(90, 60000 / (d * d));
    S.ship.vx += (dx / d) * pull * dt;
    S.ship.vy += (dy / d) * pull * dt;

    // Slight damping so the ship settles.
    S.ship.vx *= (1 - 0.08 * dt);
    S.ship.vy *= (1 - 0.08 * dt);
    S.ship.x += S.ship.vx * dt;
    S.ship.y += S.ship.vy * dt;

    if (S.ship.x < 24) { S.ship.x = 24; S.ship.vx = 0; }
    if (S.ship.x > PLAY_W - 12) { S.ship.x = PLAY_W - 12; S.ship.vx = 0; }
    if (S.ship.y < HUD_H + 8) { S.ship.y = HUD_H + 8; S.ship.vy = 0; }
    if (S.ship.y > H - 24) { S.ship.y = H - 24; S.ship.vy = 0; }

    // Star heat drains the hull up close.
    if (d < 92) {
      S.hull -= 4 * dt;
      showMsg('Warning \u2014 star heat is eating your hull!', 1);
      if (S.hull <= 0) { S.hull = 0; endGame(false); return; }
    }

    // Scanning: hold E beside an unscanned planet for 2 seconds.
    var near = null, nd = 1e9;
    sys.planets.forEach(function (pl) {
      if (pl.scanned) return;
      var pp = planetPos(pl);
      var dd = Math.hypot(pp.x - S.ship.x, pp.y - S.ship.y);
      if (dd < pl.r + 46 && dd < nd) { nd = dd; near = pl; }
    });
    if (near && S.keys['KeyE']) {
      S.scanning = near;
      S.scanT += dt;
      if (S.scanT >= 2) completeScan(near);
    } else {
      S.scanning = null; S.scanT = 0;
    }
  }

  /* ---------- render helpers ---------- */
  function drawStarfield() {
    ctx.fillStyle = '#04060e';
    ctx.fillRect(0, 0, W, H);
    stars.forEach(function (st) {
      var a = 0.25 + 0.55 * Math.abs(Math.sin(S.time * st.speed + st.phase));
      ctx.globalAlpha = a;
      ctx.fillStyle = '#cfe0ff';
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }
  function drawShip(x, y, angle, thrusting) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    if (thrusting) {
      var fl = 12 + Math.random() * 9;
      ctx.fillStyle = '#ff9d3c';
      ctx.beginPath();
      ctx.moveTo(-10, 4); ctx.lineTo(-10 - fl, 0); ctx.lineTo(-10, -4);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#e8f2ff';
    ctx.beginPath();
    ctx.moveTo(14, 0); ctx.lineTo(-10, 8); ctx.lineTo(-5, 0); ctx.lineTo(-10, -8);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function wrapText(text, x, y, maxW, lineH) {
    var words = text.split(' ');
    var line = '', yy = y;
    words.forEach(function (w) {
      var test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, x, yy); yy += lineH; line = w;
      } else line = test;
    });
    if (line) ctx.fillText(line, x, yy);
    return yy;
  }
  function drawMessage(y) {
    if (S.msgT <= 0 || !S.msg) return;
    ctx.font = '16px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(S.msg, PLAY_W / 2, y);
    ctx.textAlign = 'left';
  }

  function drawTitle() {
    // Big ringed planet low in the frame.
    var px = 640, py = 660, pr = 170;
    var g = ctx.createRadialGradient(px - 50, py - 60, 20, px, py, pr);
    g.addColorStop(0, '#4d84c4'); g.addColorStop(1, '#0d2038');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.translate(px, py); ctx.rotate(-0.22);
    ctx.strokeStyle = 'rgba(205,225,255,0.55)';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.ellipse(0, 0, 265, 58, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(205,225,255,0.25)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, 0, 235, 46, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    drawShip(300, 320, 0.6, false);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#eaf3ff';
    ctx.font = 'bold 84px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('STARWARD', 640, 205);
    ctx.fillText('SURVEY', 640, 285);
    ctx.font = '20px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#9fb4d8';
    ctx.fillText('Nine systems. One small ship.', 640, 335);
    ctx.fillText('Chart every world before your hull gives out.', 640, 362);
    ctx.font = '18px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#dfe9ff';
    ctx.fillText('Click or press Enter to begin', 640, 425);
    ctx.font = '15px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#7d93b8';
    ctx.fillText('WASD / arrows \u2014 fly  \u00b7  E \u2014 scan  \u00b7  M \u2014 star map  \u00b7  R \u2014 new sector', 640, 458);
    ctx.fillText('Sector seed #' + seed, 640, 486);
    ctx.textAlign = 'left';
  }

  function drawMap() {
    ctx.fillStyle = '#eaf3ff';
    ctx.font = 'bold 28px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('STAR MAP', 60, 96);
    ctx.font = '15px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#9fb4d8';
    ctx.fillText('Click a system to jump \u2014 dashed lines show the cost from your current system.', 60, 122);

    var cur = systems[S.current];
    // Jump lines from the current system.
    systems.forEach(function (s, i) {
      if (i === S.current) return;
      var cost = jumpCost(S.current, i);
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = S.fuel >= cost ? '#6fc3ff' : '#d95f5f';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cur.x, cur.y); ctx.lineTo(s.x, s.y);
      ctx.stroke();
    });
    ctx.setLineDash([]);

    systems.forEach(function (s, i) {
      // Glow + disc.
      var glow = ctx.createRadialGradient(s.x, s.y, 2, s.x, s.y, s.starR * 3);
      glow.addColorStop(0, s.starC); glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.starR * 3, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = s.starC;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.starR, 0, Math.PI * 2); ctx.fill();

      if (i === S.current) {
        // Pulsing ring + little ship icon at the current system.
        var pr = s.starR + 10 + 3 * Math.sin(S.time * 3);
        ctx.strokeStyle = '#8fd8ff';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(s.x, s.y, pr, 0, Math.PI * 2); ctx.stroke();
        drawShip(s.x + s.starR + 22, s.y - s.starR - 6, -0.5, false);
      }
      // Hover highlight.
      var mdx = S.mouse.x - s.x, mdy = S.mouse.y - s.y;
      if (mdx * mdx + mdy * mdy < 42 * 42) {
        ctx.strokeStyle = 'rgba(255,255,255,0.7)';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.starR + 6, 0, Math.PI * 2); ctx.stroke();
      }

      ctx.textAlign = 'center';
      ctx.fillStyle = '#eaf3ff';
      ctx.font = 'bold 14px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(s.name, s.x, s.y + s.starR + 18);
      ctx.font = '12px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = '#9fb4d8';
      if (i === S.current) {
        ctx.fillText('You are here \u00b7 ' + surveyedIn(i) + '/' + s.planets.length + ' surveyed',
                     s.x, s.y + s.starR + 36);
      } else {
        ctx.fillText('Jump ' + jumpCost(S.current, i) + ' fuel \u00b7 ' +
                     surveyedIn(i) + '/' + s.planets.length + ' surveyed',
                     s.x, s.y + s.starR + 36);
      }
      ctx.textAlign = 'left';
    });
    drawMessage(H - 70);
  }

  function drawSystem() {
    var sys = systems[S.current];
    ctx.fillStyle = '#eaf3ff';
    ctx.font = 'bold 24px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(sys.name + ' System', 60, 92);
    ctx.font = '14px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#9fb4d8';
    ctx.fillText('WASD / arrows \u2014 fly    E \u2014 hold to scan    M \u2014 star map', 60, 118);

    // Orbit rings.
    ctx.strokeStyle = 'rgba(120,160,220,0.18)';
    ctx.lineWidth = 1;
    sys.planets.forEach(function (pl) {
      ctx.beginPath(); ctx.arc(STAR_X, STAR_Y, pl.orbitR, 0, Math.PI * 2); ctx.stroke();
    });

    // The star, with a glow.
    var sg = ctx.createRadialGradient(STAR_X, STAR_Y, 4, STAR_X, STAR_Y, 110);
    sg.addColorStop(0, sys.starC); sg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.arc(STAR_X, STAR_Y, 110, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    var cg = ctx.createRadialGradient(STAR_X - 8, STAR_Y - 10, 4, STAR_X, STAR_Y, 34);
    cg.addColorStop(0, '#fff8e0'); cg.addColorStop(1, sys.starC);
    ctx.fillStyle = cg;
    ctx.beginPath(); ctx.arc(STAR_X, STAR_Y, 34, 0, Math.PI * 2); ctx.fill();

    // Planets.
    var nearPlanet = null;
    sys.planets.forEach(function (pl) {
      var pp = planetPos(pl);
      var pg = ctx.createRadialGradient(pp.x - pl.r * 0.35, pp.y - pl.r * 0.4, 1,
                                        pp.x, pp.y, pl.r);
      pg.addColorStop(0, pl.cls.color); pg.addColorStop(1, pl.cls.dark);
      ctx.fillStyle = pg;
      ctx.beginPath(); ctx.arc(pp.x, pp.y, pl.r, 0, Math.PI * 2); ctx.fill();
      if (pl.rings) {
        ctx.save();
        ctx.translate(pp.x, pp.y); ctx.rotate(-0.4);
        ctx.strokeStyle = 'rgba(220,200,160,0.7)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(0, 0, pl.r * 1.9, pl.r * 0.55, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
      if (pl.scanned) {
        ctx.strokeStyle = '#5be08a';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(pp.x, pp.y, pl.r + 5, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.textAlign = 'center';
      ctx.fillStyle = '#eaf3ff';
      ctx.font = '12px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(pl.name, pp.x, pp.y - pl.r - 8);
      ctx.fillStyle = '#9fb4d8';
      ctx.fillText(pl.cls.name + (pl.scanned ? ' \u00b7 SURVEYED' : ''), pp.x, pp.y + pl.r + 15);
      ctx.textAlign = 'left';

      if (!pl.scanned) {
        var dd = Math.hypot(pp.x - S.ship.x, pp.y - S.ship.y);
        if (dd < pl.r + 46) nearPlanet = pl;
      }
      // Scan progress arc.
      if (S.scanning === pl) {
        ctx.strokeStyle = '#7dff9a';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(pp.x, pp.y, pl.r + 12, -Math.PI / 2,
                -Math.PI / 2 + (S.scanT / 2) * Math.PI * 2);
        ctx.stroke();
      }
    });

    // The ship.
    drawShip(S.ship.x, S.ship.y, S.ship.angle, S.thrusting);

    // Scan prompt.
    if (nearPlanet && !S.scanning) {
      ctx.font = '15px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#7dff9a';
      ctx.fillText('Hold E to scan ' + nearPlanet.name, S.ship.x, S.ship.y - 26);
      ctx.textAlign = 'left';
    }
    drawMessage(H - 70);
  }

  function drawOver() {
    ctx.fillStyle = 'rgba(2,4,10,0.72)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#eaf3ff';
    ctx.font = 'bold 56px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(S.end.title, 480, 300);
    ctx.font = '18px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#c9d8f2';
    wrapText(S.end.body, 480, 350, 700, 26);
    ctx.font = '16px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#9fd8ff';
    ctx.fillText('DATA ' + S.data + '  \u00b7  HULL ' + Math.max(0, Math.floor(S.hull)) +
                 '  \u00b7  FUEL ' + Math.floor(S.fuel) + '  \u00b7  SURVEYED ' +
                 surveyedCount() + '/' + totalPlanets(), 480, 480);
    ctx.fillStyle = '#7d93b8';
    ctx.font = '15px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('Press Enter to fly this sector again', 480, 520);
    ctx.textAlign = 'left';
  }

  function render() {
    drawStarfield();
    if (S.mode === 'title') drawTitle();
    else if (S.mode === 'map') drawMap();
    else if (S.mode === 'system') drawSystem();
    else if (S.mode === 'over') { drawSystem(); drawOver(); }
  }

  /* ---------- staged screenshot scenes ---------- */
  function stageShot() {
    if (!shot) return;
    // Five surveyed planets across several systems (never the giant).
    var picked = [];
    outer:
    for (var i = 0; i < systems.length; i++) {
      for (var j = 0; j < systems[i].planets.length; j++) {
        var pl = systems[i].planets[j];
        if (giant && pl === giant.planet) continue;
        picked.push(pl);
        if (picked.length === 5) break outer;
      }
    }
    picked.forEach(function (pl) {
      pl.scanned = true;
      S.data += pl.cls.value;
      addLog('Surveyed ' + pl.name + ' \u2014 ' + pl.cls.name + '. ' + pl.note);
    });
    S.fuel = 63; S.hull = 88;

    if (shot === 'title') {
      S.mode = 'title';
    } else if (shot === 'map') {
      S.mode = 'map';
    } else if (shot === 'system' || shot === 'discovery') {
      var gsys = systems[giant.system];
      S.current = giant.system;
      S.mode = 'system';
      var gp = planetPos(giant.planet);
      S.ship = { x: gp.x + giant.planet.r + 58, y: gp.y, vx: 0, vy: 0, angle: Math.PI };
      if (shot === 'system') {
        S.scanning = giant.planet;
        S.scanT = 1.33; // about two-thirds of the 2-second scan
        showMsg('Scanning ' + giant.planet.name + '\u2026', 999);
      } else {
        giant.planet.scanned = true;
        S.data += giant.planet.cls.value;
        addLog('Surveyed ' + giant.planet.name + ' \u2014 ' + giant.planet.cls.name +
               '. ' + giant.planet.note);
        showMsg('Surveyed ' + giant.planet.name + '! +' +
                giant.planet.cls.value + ' data.', 999);
      }
    }
    void gsys;
  }

  stageShot();

  /* ---------- main loop ---------- */
  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    S.time += dt;
    if (shot) {
      // Shot mode: no gameplay, only slow planetary drift.
      systems.forEach(function (s) {
        s.planets.forEach(function (pl) { pl.angle += pl.speed * dt * 0.25; });
      });
    } else if (S.mode === 'system' && !S.end) {
      update(dt);
    }
    if (S.msgT > 0) S.msgT -= dt;
    render();
    updateHUD();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // Debug handle for automated playtests.
  window.__starward = { S: S, systems: systems, jumpCost: jumpCost, totalPlanets: totalPlanets };
})();
