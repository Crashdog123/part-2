// =====================================================================
//  TERRAIN: seeded battle maps, destructible objects, pathfinding, weather
//  ---------------------------------------------------------------------
//  Terrain.gen({ seed, biome, W, H, keep, roads }) builds one battle map.
//  The same seed and biome always give the same map, so a campaign planet
//  keeps its battlefield between visits. Objects (buildings, walls, rocks,
//  trees, wrecks) have health and armour, give cover, and collapse into
//  rubble when destroyed.
// =====================================================================
window.Terrain = (() => {
const rng = seed => () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const CELL = 20; // navigation grid cell, px

const BIOMES = {
  desert: { name: 'Desert', ground: '#b39867', patches: ['#bda172', '#a88c5d', '#c4aa7b', '#9f8558', '#b8976a'], road: ['#8d7650', '#a38b62'], grain: ['#00000018', '#fff3d014'],
    weather: [['clear', 4], ['dust', 4], ['fog', 1]] },
  urban:  { name: 'Urban', ground: '#4f5457', patches: ['#565b5e', '#4a4f52', '#5d6265', '#474b4e', '#53585a'], road: ['#2f3336', '#3a3e41'], grain: ['#00000020', '#ffffff0a'],
    weather: [['clear', 3], ['rain', 3], ['fog', 2], ['dust', 1]] },
  forest: { name: 'Forest', ground: '#3a4733', patches: ['#425039', '#34412e', '#4a5340', '#3f4a35', '#4b4a37'], road: ['#4f4a3a', '#6b6450'], grain: ['#0000001c', '#ffffff0c'],
    weather: [['clear', 3], ['rain', 3], ['fog', 3]] }
};
const WEATHER = {
  clear: { name: 'Clear skies', sight: 1, acc: 1 },
  rain:  { name: 'Heavy rain', sight: .8, acc: .9 },
  fog:   { name: 'Thick fog', sight: .55, acc: .85 },
  dust:  { name: 'Dust storm', sight: .5, acc: .8 }
};
// object kinds: hp per px² of footprint (or flat), armour, cover chance, blocks movement, blocks line of fire
const KIND = {
  bld:   { name: 'Building', arm: 35, cover: .6, solid: true, tall: true },
  wall:  { name: 'Wall', arm: 25, cover: .5, solid: true },
  hedge: { name: 'Hedgerow', arm: 8, cover: .4, solid: true },
  sand:  { name: 'Sandbags', arm: 20, cover: .55, solid: true },
  rock:  { name: 'Rocks', arm: 70, cover: .55, solid: true },
  wreck: { name: 'Wreck', arm: 30, cover: .45, solid: true },
  tree:  { name: 'Tree', arm: 6, cover: .3, solid: false },
  rubble:{ name: 'Rubble', arm: 999, cover: .4, solid: false, inert: true }
};

function pickW(r, list) { let t = list.reduce((a, x) => a + x[1], 0) * r(); for (const [k, w] of list) if ((t -= w) < 0) return k; return list[0][0]; }
function rollWeather(biome, r = Math.random) { return pickW(r, (BIOMES[biome] || BIOMES.forest).weather); }

// ---------- geometry ----------
function segDist(px, py, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy || 1, t = clamp(((px - ax) * dx + (py - ay) * dy) / l, 0, 1); return Math.hypot(px - ax - t * dx, py - ay - t * dy); }
function inside(o, x, y, pad = 0) {
  if (o.r) return Math.hypot(x - o.x, y - o.y) < o.r + pad;
  return Math.abs(x - o.x) < o.w / 2 + pad && Math.abs(y - o.y) < o.h / 2 + pad;
}
// distance from a point to an object's edge (0 inside), and the push-out vector
function edge(o, x, y) {
  if (o.r) { const dx = x - o.x, dy = y - o.y, d = Math.hypot(dx, dy) || .01; return { d: Math.max(0, d - o.r), nx: dx / d, ny: dy / d, pen: o.r - d }; }
  const cx = clamp(x, o.x - o.w / 2, o.x + o.w / 2), cy = clamp(y, o.y - o.h / 2, o.y + o.h / 2), dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy);
  if (d > 0) return { d, nx: dx / d, ny: dy / d, pen: -d };
  // centre inside the rectangle: push out through the nearest side
  const l = x - (o.x - o.w / 2), r = o.x + o.w / 2 - x, t = y - (o.y - o.h / 2), b = o.y + o.h / 2 - y, m = Math.min(l, r, t, b);
  return m === l ? { d: 0, nx: -1, ny: 0, pen: l } : m === r ? { d: 0, nx: 1, ny: 0, pen: r } : m === t ? { d: 0, nx: 0, ny: -1, pen: t } : { d: 0, nx: 0, ny: 1, pen: b };
}

// ---------- generation ----------
function gen(o) {
  const { seed, biome = 'forest', W, H, keep = [], links = [] } = o, r = rng(seed * 7919 + 13), B = BIOMES[biome] || BIOMES.forest;
  const M = { seed, biome, name: B.name, W, H, objs: [], roads: [], water: [], nid: 1 }, A = W * H / (2400 * 1600); // object counts scale with map area
  const free = (x, y, rad) => x > rad && y > rad && x < W - rad && y < H - rad && !keep.some(k => Math.hypot(k.x - x, k.y - y) < k.r + rad);
  const offRoad = (x, y, rad) => !M.roads.some(rd => rd.pts.some((p, i) => i && segDist(x, y, rd.pts[i - 1][0], rd.pts[i - 1][1], p[0], p[1]) < rd.w / 2 + rad));
  const clear = (x, y, rad) => free(x, y, rad) && offRoad(x, y, rad) && !M.objs.some(q => q.k !== 'tree' && inside(q, x, y, rad + 4));
  const add = (k, p) => { const K = KIND[k], area = p.r ? Math.PI * p.r * p.r : p.w * p.h; const hp = p.hp || Math.round(k === 'bld' ? area * .7 : k === 'tree' ? 90 + area * .2 : k === 'rock' ? area * 1.2 : k === 'hedge' ? 60 + area * .5 : 150 + area * 1.5); const ob = { id: M.nid++, k, ...p, hp, max: hp, arm: K.arm, cover: K.cover, solid: K.solid, tall: !!K.tall }; M.objs.push(ob); return ob; };

  // roads: from each HQ through the capture points, jittered by the seed
  const jit = (a, b, n, amp) => { const pts = [a]; for (let i = 1; i < n; i++) { const t = i / n; pts.push([a[0] + (b[0] - a[0]) * t + (r() - .5) * amp, a[1] + (b[1] - a[1]) * t + (r() - .5) * amp]); } pts.push(b); return pts; };
  if (biome === 'urban') {
    // a street grid with a little skew, plus the links as avenues
    const bx = 150 + Math.floor(r() * 60), by = 140 + Math.floor(r() * 60);
    for (let x = 60 + r() * bx; x < W; x += bx + r() * 70) M.roads.push({ pts: [[x, -20], [x + (r() - .5) * 40, H + 20]], w: 34 + r() * 10 });
    for (let y = 60 + r() * by; y < H; y += by + r() * 60) M.roads.push({ pts: [[-20, y], [W + 20, y + (r() - .5) * 40]], w: 30 + r() * 10 });
  } else {
    links.forEach(([a, b], i) => M.roads.push({ pts: jit(a, b, 4 + Math.floor(r() * 3), i ? 160 : 120), w: i < 2 ? 30 : 22 }));
  }
  // water: a creek in the forest, a dry wadi in the desert (visual only)
  if (biome !== 'urban') { const y0 = r() * H * .5 + H * .1, sl = (r() - .3) * .8, ph = r() * 9; const pts = []; for (let x = -60; x <= W + 60; x += 50) pts.push([x, y0 + x * sl + Math.sin(x / 210 + ph) * 70]); M.water.push({ pts, dry: biome === 'desert' }); }

  // ---- biome objects ----
  const building = (x, y, w, h, style) => { if (!clear(x, y, Math.max(w, h) / 2)) return null; return add('bld', { x, y, w, h, style, roof: Math.floor(r() * 4), shade: r() }); };
  const wallRun = (k, x, y, len, horiz, t) => { const w = horiz ? len : t, h = horiz ? t : len; if (!clear(x, y, Math.max(w, h) / 2 - 4)) return null; return add(k, { x, y, w, h, shade: r() }); };
  if (biome === 'urban') {
    // fill every block between streets with buildings
    const xs = M.roads.filter(rd => rd.pts[0][1] < 0).map(rd => [rd.pts[0][0], rd.pts[1][0], rd.w]).sort((a, b) => a[0] - b[0]);
    const ys = M.roads.filter(rd => rd.pts[0][0] < 0).map(rd => [rd.pts[0][1], rd.pts[1][1], rd.w]).sort((a, b) => a[0] - b[0]);
    const xb = [[-40, -40, 40], ...xs, [W + 40, W + 40, 40]], yb = [[-40, -40, 40], ...ys, [H + 40, H + 40, 40]];
    for (let i = 0; i < xb.length - 1; i++) for (let j = 0; j < yb.length - 1; j++) {
      const midY = (yb[j][0] + yb[j + 1][0]) / 2, midX = (xb[i][0] + xb[i + 1][0]) / 2;
      const x0 = xb[i][0] + (xb[i][1] - xb[i][0]) * midY / H + xb[i][2] / 2 + 8, x1 = xb[i + 1][0] + (xb[i + 1][1] - xb[i + 1][0]) * midY / H - xb[i + 1][2] / 2 - 8;
      const y0 = yb[j][0] + (yb[j][1] - yb[j][0]) * midX / W + yb[j][2] / 2 + 8, y1 = yb[j + 1][0] + (yb[j + 1][1] - yb[j + 1][0]) * midX / W - yb[j + 1][2] / 2 - 8;
      if (x1 - x0 < 30 || y1 - y0 < 30) continue;
      const kind = r();
      if (kind < .14) { // park with trees
        for (let n = 0; n < 8; n++) { const x = x0 + 10 + r() * (x1 - x0 - 20), y = y0 + 10 + r() * (y1 - y0 - 20); if (free(x, y, 8)) add('tree', { x, y, r: 6 + r() * 5, shade: r() }); }
        continue;
      }
      if (kind < .22) { // rubble lot from an earlier war
        for (let n = 0; n < 3; n++) { const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0); if (free(x, y, 20)) add('rubble', { x, y, w: 26 + r() * 30, h: 20 + r() * 26, col: '#6d6a64', pre: true }); }
        continue;
      }
      // subdivide the block into 1-4 lots
      const nx = x1 - x0 > 120 && r() < .7 ? 2 : 1, ny = y1 - y0 > 110 && r() < .7 ? 2 : 1, lw = (x1 - x0) / nx, lh = (y1 - y0) / ny;
      for (let a = 0; a < nx; a++) for (let b = 0; b < ny; b++) {
        if (r() < .12) continue;
        const w = lw * (.62 + r() * .3), h = lh * (.62 + r() * .3);
        building(x0 + lw * a + lw / 2, y0 + lh * b + lh / 2, w, h, 'urban');
      }
    }
    // barricades, wrecks and street trees
    for (let i = 0; i < 40 * A; i++) { const x = r() * W, y = r() * H, hz = r() < .5; wallRun('wall', x, y, 30 + r() * 40, hz, 6); }
    for (let i = 0; i < 18 * A; i++) { const x = r() * W, y = r() * H, hz = r() < .5; if (free(x, y, 16) && !M.objs.some(q => inside(q, x, y, 14))) add('wreck', { x, y, w: hz ? 26 : 13, h: hz ? 13 : 26, shade: r() }); }
  } else if (biome === 'desert') {
    // rocky outcrops
    for (let i = 0; i < 16 * A; i++) { const cx = r() * W, cy = r() * H; for (let j = 0; j < 3 + r() * 6; j++) { const x = cx + (r() - .5) * 130, y = cy + (r() - .5) * 90, rr = 10 + r() * 22; if (clear(x, y, rr)) add('rock', { x, y, r: rr, shade: r(), pts: Array.from({ length: 8 }, () => .75 + r() * .3) }); } }
    // walled adobe compounds
    for (let i = 0; i < 11 * A; i++) {
      const cx = 120 + r() * (W - 240), cy = 120 + r() * (H - 240), cw = 120 + r() * 90, ch = 100 + r() * 80;
      if (!free(cx, cy, Math.max(cw, ch) / 2 + 10)) continue;
      const n = 1 + Math.floor(r() * 3);
      for (let j = 0; j < n; j++) building(cx + (r() - .5) * (cw - 60), cy + (r() - .5) * (ch - 50), 34 + r() * 34, 28 + r() * 30, 'adobe');
      const gap = Math.floor(r() * 4);
      [[cx, cy - ch / 2, cw, true], [cx, cy + ch / 2, cw, true], [cx - cw / 2, cy, ch, false], [cx + cw / 2, cy, ch, false]].forEach(([x, y, l, hz], s) => {
        if (s === gap) { wallRun('wall', hz ? x - l * .3 : x, hz ? y : y - l * .3, l * .4, hz, 6); wallRun('wall', hz ? x + l * .3 : x, hz ? y : y + l * .3, l * .4, hz, 6); }
        else wallRun('wall', x, y, l, hz, 6);
      });
    }
    // sandbag positions and burnt wrecks
    for (let i = 0; i < 26 * A; i++) { const x = r() * W, y = r() * H, hz = r() < .5; wallRun('sand', x, y, 26 + r() * 26, hz, 8); }
    for (let i = 0; i < 12 * A; i++) { const x = r() * W, y = r() * H, hz = r() < .5; if (clear(x, y, 16)) add('wreck', { x, y, w: hz ? 26 : 13, h: hz ? 13 : 26, shade: r() }); }
  } else {
    // forest: clumps of trees, farmsteads with hedges, a few rocks
    for (let i = 0; i < 34 * A; i++) {
      const cx = r() * W, cy = r() * H, sz = 60 + r() * 130, n = 10 + Math.floor(r() * 28);
      for (let j = 0; j < n; j++) { const a = r() * 6.283, d = Math.sqrt(r()) * sz, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * .75, rr = 7 + r() * 9; if (free(x, y, rr) && offRoad(x, y, rr) && !M.objs.some(q => q.k === 'tree' && Math.hypot(q.x - x, q.y - y) < (q.r + rr) * .7)) add('tree', { x, y, r: rr, shade: r() }); }
    }
    for (let i = 0; i < 8 * A; i++) {
      const cx = 140 + r() * (W - 280), cy = 140 + r() * (H - 280);
      if (!free(cx, cy, 110)) continue;
      building(cx, cy, 44 + r() * 24, 30 + r() * 16, 'farm'); building(cx + 50 + r() * 20, cy + (r() - .5) * 40, 26 + r() * 14, 22 + r() * 12, 'farm');
      const fw = 220 + r() * 120, fh = 160 + r() * 80, fx = cx + (r() - .5) * 60, fy = cy + (r() - .5) * 60;
      [[fx, fy - fh / 2, fw, true], [fx, fy + fh / 2, fw, true], [fx - fw / 2, fy, fh, false], [fx + fw / 2, fy, fh, false]].forEach(([x, y, l, hz]) => { for (let s = 0; s < 3; s++) if (r() < .75) wallRun('hedge', hz ? x - l / 3 + s * l / 3 : x, hz ? y : y - l / 3 + s * l / 3, l / 3 - 10, hz, 7); });
    }
    for (let i = 0; i < 24 * A; i++) { const x = r() * W, y = r() * H, rr = 8 + r() * 14; if (clear(x, y, rr)) add('rock', { x, y, r: rr, shade: r(), pts: Array.from({ length: 8 }, () => .75 + r() * .3) }); }
    for (let i = 0; i < 8 * A; i++) { const x = r() * W, y = r() * H, hz = r() < .5; if (clear(x, y, 16)) add('wreck', { x, y, w: hz ? 26 : 13, h: hz ? 13 : 26, shade: r() }); }
  }
  M.ground = paintGround(M, B, r);
  buildIndex(M);
  M.layer = document.createElement('canvas'); M.layer.width = W; M.layer.height = H; M.dirty = true;
  return M;
}

// ---------- ground painting ----------
function stroke(t, pts, w, c) { t.strokeStyle = c; t.lineWidth = w; t.lineCap = t.lineJoin = 'round'; t.beginPath(); pts.forEach(([x, y], i) => i ? t.lineTo(x, y) : t.moveTo(x, y)); t.stroke(); }
function paintGround(M, B, r) {
  const { W, H } = M, A = W * H / (2400 * 1600), c = document.createElement('canvas'); c.width = W; c.height = H; const t = c.getContext('2d');
  t.fillStyle = B.ground; t.fillRect(0, 0, W, H);
  for (let i = 0; i < 80 * A; i++) { t.save(); t.translate(r() * W, r() * H); t.rotate(r() * .6 - .3); t.globalAlpha = .7; t.fillStyle = B.patches[i % 5]; if (M.biome === 'desert') { t.beginPath(); t.ellipse(0, 0, 120 + r() * 220, 60 + r() * 120, 0, 0, 7); t.fill(); } else t.fillRect(-90 - r() * 120, -60 - r() * 80, 180 + r() * 240, 120 + r() * 160); t.restore(); }
  t.globalAlpha = 1;
  if (M.biome === 'desert') { // dune ripples
    for (let i = 0; i < 260 * A; i++) { const x = r() * W, y = r() * H, l = 40 + r() * 90, a = -.3 + r() * .2; t.strokeStyle = r() < .5 ? '#00000014' : '#fff6dc18'; t.lineWidth = 2 + r() * 2; t.beginPath(); t.moveTo(x, y); t.quadraticCurveTo(x + l / 2, y + Math.sin(a) * l - 12, x + l, y + Math.sin(a) * l * 2); t.stroke(); }
    for (let i = 0; i < 400 * A; i++) { t.fillStyle = r() < .5 ? '#6f6a3a88' : '#7d7a4288'; t.beginPath(); t.arc(r() * W, r() * H, 1.5 + r() * 2.5, 0, 7); t.fill(); }
  }
  if (M.biome === 'urban') { for (let i = 0; i < 140 * A; i++) { t.fillStyle = r() < .5 ? '#0000001a' : '#ffffff0d'; t.fillRect(r() * W, r() * H, 20 + r() * 80, 20 + r() * 60); } }
  for (let i = 0; i < 14000 * A; i++) { t.fillStyle = r() < .5 ? B.grain[0] : B.grain[1]; t.fillRect(r() * W, r() * H, 2, 2); }
  for (const wt of M.water) {
    if (wt.dry) { stroke(t, wt.pts, 60, '#9c8257'); stroke(t, wt.pts, 40, '#a98f63'); stroke(t, wt.pts, 10, '#8c7550'); }
    else { stroke(t, wt.pts, 44, '#2a3f45'); stroke(t, wt.pts, 26, '#355a66'); stroke(t, wt.pts, 4, '#4f7c88'); }
  }
  for (const rd of M.roads) {
    stroke(t, rd.pts, rd.w + 8, M.biome === 'urban' ? '#6b6e70' : B.road[0]); stroke(t, rd.pts, rd.w, B.road[1]);
    if (M.biome === 'urban') { t.setLineDash([14, 16]); stroke(t, rd.pts, 2, '#c9b86a88'); t.setLineDash([]); }
    else for (let i = 0; i < rd.pts.length * 20; i++) { const k = Math.floor(r() * (rd.pts.length - 1)), f = r(), [ax, ay] = rd.pts[k], [bx, by] = rd.pts[k + 1]; t.fillStyle = '#0000001c'; t.fillRect(ax + (bx - ax) * f + (r() - .5) * rd.w * .6, ay + (by - ay) * f + (r() - .5) * rd.w * .6, 3, 3); }
  }
  // old craters
  for (let i = 0; i < 22 * A; i++) crater(t, r() * W, r() * H, 4 + r() * 8, r);
  // pre-war rubble
  for (const o of M.objs) if (o.k === 'rubble') rubble(t, o, r);
  return c;
}
function crater(t, x, y, rr, r = Math.random) {
  t.fillStyle = '#0000001c'; t.beginPath(); t.arc(x, y, rr * 1.4, 0, 7); t.fill();
  t.fillStyle = '#2b262070'; t.beginPath(); t.arc(x, y, rr, 0, 7); t.fill();
  t.fillStyle = '#ffffff12'; t.beginPath(); t.arc(x - rr * .25, y - rr * .25, rr * .6, 0, 7); t.fill();
}
function rubble(t, o, r = Math.random) {
  const w = o.w || o.r * 2, h = o.h || o.r * 2, n = Math.round(w * h / 45) + 6, col = o.col || '#6d6a64';
  t.fillStyle = '#00000038'; t.fillRect(o.x - w / 2 - 4, o.y - h / 2 - 4, w + 8, h + 8);
  for (let i = 0; i < n; i++) {
    const x = o.x + (r() - .5) * w * 1.1, y = o.y + (r() - .5) * h * 1.1, s = 2 + r() * 6;
    t.fillStyle = ['#00000040', col, '#8a857c', '#57534d', '#3d3a36'][i % 5];
    t.beginPath(); t.moveTo(x - s, y); t.lineTo(x, y - s * .8); t.lineTo(x + s, y + s * .2); t.lineTo(x - s * .2, y + s); t.fill();
  }
}

// ---------- object drawing (cached layer, redrawn when something changes) ----------
const BCOL = { urban: [['#5e6266', '#73787c', '#4a4e52'], ['#6a6159', '#7f766c', '#544c45'], ['#555c63', '#6b7279', '#43494f'], ['#706a5e', '#878070', '#59544a']],
  adobe: [['#a58a62', '#bca17a', '#8a7150'], ['#b0946a', '#c7ab82', '#937a56']], farm: [['#7a4a3a', '#925a47', '#5f3a2e'], ['#6b6150', '#837766', '#554c3f']] };
function stage(o) { const f = o.hp / o.max; return f > .66 ? 0 : f > .33 ? 1 : 2; }
function drawObjs(M) {
  const t = M.layer.getContext('2d'); t.clearRect(0, 0, M.W, M.H);
  const sorted = M.objs.filter(o => o.k !== 'rubble' && !o.dead).sort((a, b) => (a.k === 'tree') - (b.k === 'tree'));
  for (const o of sorted) {
    const st = stage(o); o.st = st;
    // shadow
    t.fillStyle = '#00000045';
    if (o.r) { t.beginPath(); t.arc(o.x + 4, o.y + 5, o.r, 0, 7); t.fill(); } else { const sh = o.k === 'bld' ? 8 : 3; t.fillRect(o.x - o.w / 2 + sh, o.y - o.h / 2 + sh, o.w, o.h); }
    if (o.k === 'bld') {
      const pal = (BCOL[o.style] || BCOL.urban)[Math.floor(o.shade * (BCOL[o.style] || BCOL.urban).length)], x = o.x - o.w / 2, y = o.y - o.h / 2;
      t.fillStyle = pal[2]; t.fillRect(x, y, o.w, o.h);
      t.fillStyle = pal[0]; t.fillRect(x + 3, y + 3, o.w - 6, o.h - 6);
      if (o.style === 'farm') { // pitched roof
        const hz = o.w > o.h; t.fillStyle = pal[1]; hz ? t.fillRect(x + 3, y + 3, o.w - 6, (o.h - 6) / 2) : t.fillRect(x + 3, y + 3, (o.w - 6) / 2, o.h - 6);
        t.strokeStyle = '#00000040'; t.lineWidth = 1.5; t.beginPath(); hz ? (t.moveTo(x + 3, o.y), t.lineTo(x + o.w - 3, o.y)) : (t.moveTo(o.x, y + 3), t.lineTo(o.x, y + o.h - 3)); t.stroke();
      } else {
        t.fillStyle = pal[1]; t.fillRect(x + 6, y + 6, o.w - 12, o.h - 12);
        t.fillStyle = pal[0]; if (o.roof % 2 === 0) { t.fillRect(x + o.w * .2, y + o.h * .25, o.w * .22, o.h * .2); t.fillRect(x + o.w * .6, y + o.h * .55, o.w * .18, o.h * .18); }
        if (o.roof === 1 || o.roof === 3) { t.fillStyle = '#00000030'; for (let i = 1; i < 4; i++) t.fillRect(x + 6, y + 6 + (o.h - 12) * i / 4, o.w - 12, 1); }
        t.fillStyle = '#2a2e3288'; t.fillRect(x + o.w - 14, y + 8, 6, 6);
      }
      if (st >= 1) { // scorch and cracks
        t.fillStyle = '#1b1a1866'; t.beginPath(); t.arc(x + o.w * (.3 + o.shade * .4), y + o.h * .4, Math.min(o.w, o.h) * .25, 0, 7); t.fill();
        t.strokeStyle = '#1a1a1a99'; t.lineWidth = 1.2; t.beginPath(); t.moveTo(x + o.w * .2, y + 4); t.lineTo(x + o.w * .35, y + o.h * .5); t.lineTo(x + o.w * .3, y + o.h - 4); t.stroke();
      }
      if (st >= 2) { // roof holes, fire glow
        t.fillStyle = '#141210'; t.fillRect(x + o.w * .55, y + o.h * .2, o.w * .25, o.h * .3); t.fillRect(x + o.w * .15, y + o.h * .6, o.w * .2, o.h * .22);
        t.fillStyle = '#ff7a2a55'; t.beginPath(); t.arc(x + o.w * .66, y + o.h * .34, Math.min(o.w, o.h) * .14, 0, 7); t.fill();
      }
    } else if (o.k === 'tree') {
      const g = ['#26331f', '#2e3d26', '#334428', '#2a3a22'][Math.floor(o.shade * 4)];
      if (M.biome === 'urban') { t.fillStyle = '#2f3d27'; } else t.fillStyle = g;
      t.beginPath(); t.arc(o.x, o.y, o.r, 0, 7); t.fill();
      t.fillStyle = '#ffffff12'; t.beginPath(); t.arc(o.x - o.r * .3, o.y - o.r * .3, o.r * .55, 0, 7); t.fill();
      if (st >= 1) { t.fillStyle = '#1d1a14aa'; t.beginPath(); t.arc(o.x + o.r * .2, o.y, o.r * .5, 0, 7); t.fill(); }
    } else if (o.k === 'rock') {
      t.fillStyle = M.biome === 'desert' ? '#7b6a52' : '#5b5d58'; t.beginPath(); o.pts.forEach((q, i) => { const a = i / o.pts.length * 6.283; t.lineTo(o.x + Math.cos(a) * o.r * q, o.y + Math.sin(a) * o.r * q); }); t.closePath(); t.fill();
      t.fillStyle = M.biome === 'desert' ? '#93806366' : '#7a7c7766'; t.beginPath(); t.arc(o.x - o.r * .25, o.y - o.r * .3, o.r * .5, 0, 7); t.fill();
    } else if (o.k === 'wreck' && o.type && M.drawWreck) { M.drawWreck(t, o);
    } else if (o.k === 'wreck') {
      const x = o.x - o.w / 2, y = o.y - o.h / 2;
      t.fillStyle = '#2b2a28'; t.fillRect(x, y, o.w, o.h); t.fillStyle = '#4a3f35'; t.fillRect(x + 2, y + 2, o.w - 4, o.h - 4);
      t.fillStyle = '#1a1816'; t.beginPath(); t.arc(o.x, o.y, Math.min(o.w, o.h) * .3, 0, 7); t.fill(); t.fillStyle = '#7a4b2a66'; t.fillRect(x + 3, y + 3, o.w * .3, o.h * .3);
    } else {
      const x = o.x - o.w / 2, y = o.y - o.h / 2, col = o.k === 'hedge' ? ['#2c3a23', '#3a4a2d'] : o.k === 'sand' ? ['#8a7650', '#a89068'] : M.biome === 'desert' ? ['#8a7252', '#a88f6a'] : ['#5b5e60', '#777b7e'];
      t.fillStyle = col[0]; t.fillRect(x, y, o.w, o.h); t.fillStyle = col[1]; t.fillRect(x + 1, y + 1, o.w - 2, o.h - 2);
      if (o.k === 'sand') { t.strokeStyle = '#00000030'; t.lineWidth = 1; const hz = o.w > o.h; for (let i = 6; i < (hz ? o.w : o.h); i += 7) { t.beginPath(); hz ? (t.moveTo(x + i, y), t.lineTo(x + i, y + o.h)) : (t.moveTo(x, y + i), t.lineTo(x + o.w, y + i)); t.stroke(); } }
      if (o.k === 'hedge') { t.fillStyle = '#ffffff10'; for (let i = 0; i < (o.w + o.h) / 5; i++) { t.beginPath(); t.arc(x + Math.random() * o.w, y + Math.random() * o.h, 2, 0, 7); t.fill(); } }
      if (st >= 1) { t.fillStyle = '#0000004a'; t.fillRect(x + o.w * .4, y, Math.max(3, o.w * .15), o.h); }
    }
  }
  M.dirty = false;
}

// ---------- spatial index and navigation grid ----------
function buildIndex(M) {
  M.gw = Math.ceil(M.W / 100); M.gh = Math.ceil(M.H / 100); M.cells = Array.from({ length: M.gw * M.gh }, () => []);
  for (const o of M.objs) indexObj(M, o);
  M.nw = Math.ceil(M.W / CELL); M.nh = Math.ceil(M.H / CELL); M.block = new Uint8Array(M.nw * M.nh);
  for (const o of M.objs) if (o.solid) markNav(M, o, 1);
}
function bbox(o) { return o.r ? [o.x - o.r, o.y - o.r, o.x + o.r, o.y + o.r] : [o.x - o.w / 2, o.y - o.h / 2, o.x + o.w / 2, o.y + o.h / 2]; }
function indexObj(M, o) { const [a, b, c, d] = bbox(o); for (let i = Math.max(0, Math.floor(a / 100)); i <= Math.min(M.gw - 1, Math.floor(c / 100)); i++) for (let j = Math.max(0, Math.floor(b / 100)); j <= Math.min(M.gh - 1, Math.floor(d / 100)); j++) M.cells[j * M.gw + i].push(o); }
function markNav(M, o, v) {
  const pad = 7, [a, b, c, d] = bbox(o);
  for (let i = Math.max(0, Math.floor((a - pad) / CELL)); i <= Math.min(M.nw - 1, Math.floor((c + pad) / CELL)); i++)
    for (let j = Math.max(0, Math.floor((b - pad) / CELL)); j <= Math.min(M.nh - 1, Math.floor((d + pad) / CELL)); j++) {
      const cx = i * CELL + CELL / 2, cy = j * CELL + CELL / 2;
      if (inside(o, cx, cy, pad)) M.block[j * M.nw + i] = v ? Math.min(255, M.block[j * M.nw + i] + 1) : Math.max(0, M.block[j * M.nw + i] - 1);
    }
}
function near(M, x, y, rad) {
  const out = new Set();
  for (let i = Math.max(0, Math.floor((x - rad) / 100)); i <= Math.min(M.gw - 1, Math.floor((x + rad) / 100)); i++)
    for (let j = Math.max(0, Math.floor((y - rad) / 100)); j <= Math.min(M.gh - 1, Math.floor((y + rad) / 100)); j++)
      for (const o of M.cells[j * M.gw + i]) if (!o.dead) out.add(o);
  return out;
}
const blocked = (M, x, y) => { const i = Math.floor(x / CELL), j = Math.floor(y / CELL); return i < 0 || j < 0 || i >= M.nw || j >= M.nh || M.block[j * M.nw + i] > 0; };
// grid walk: is the straight line between two points free of solid objects?
function walkable(M, x0, y0, x1, y1) { const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / (CELL * .5)); for (let i = 1; i < n; i++) { const t = i / n; if (blocked(M, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t)) return false; } return true; }
// A* over the navigation grid, smoothed into a few waypoints
function path(M, x0, y0, x1, y1) {
  if (walkable(M, x0, y0, x1, y1)) return [[x1, y1]];
  const nw = M.nw, nh = M.nh, idx = (i, j) => j * nw + i;
  const nearestFree = (x, y) => { let i = clamp(Math.floor(x / CELL), 0, nw - 1), j = clamp(Math.floor(y / CELL), 0, nh - 1); if (!M.block[idx(i, j)]) return [i, j]; for (let rad = 1; rad < 12; rad++) for (let di = -rad; di <= rad; di++) for (const dj of [-rad, rad]) { for (const [a, b] of [[i + di, j + dj], [i + dj, j + di]]) if (a >= 0 && b >= 0 && a < nw && b < nh && !M.block[idx(a, b)]) return [a, b]; } return [i, j]; };
  const [si, sj] = nearestFree(x0, y0), [gi, gj] = nearestFree(x1, y1), start = idx(si, sj), goal = idx(gi, gj);
  const gs = new Float32Array(nw * nh).fill(1e9), from = new Int32Array(nw * nh).fill(-1), closed = new Uint8Array(nw * nh);
  const heap = []; const push = (n, f) => { heap.push([f, n]); let k = heap.length - 1; while (k) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r2 = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r2 < heap.length && heap[r2][0] < heap[m][0]) m = r2; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top[1]; };
  const hh = n => Math.hypot(n % nw - gi, Math.floor(n / nw) - gj);
  gs[start] = 0; push(start, hh(start)); let found = false, iters = 0;
  while (heap.length && iters++ < 20000) {
    const n = pop(); if (closed[n]) continue; closed[n] = 1; if (n === goal) { found = true; break; }
    const i = n % nw, j = Math.floor(n / nw);
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
      if (!di && !dj) continue; const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= nw || b >= nh) continue; const m = idx(a, b); if (M.block[m] || closed[m]) continue;
      if (di && dj && (M.block[idx(i + di, j)] || M.block[idx(i, j + dj)])) continue;
      const ng = gs[n] + (di && dj ? 1.414 : 1); if (ng < gs[m]) { gs[m] = ng; from[m] = n; push(m, ng + hh(m)); }
    }
  }
  if (!found) return [[x1, y1]];
  const cells = []; for (let n = goal; n !== -1; n = from[n]) cells.push([n % nw * CELL + CELL / 2, Math.floor(n / nw) * CELL + CELL / 2]); cells.reverse();
  cells[cells.length - 1] = blocked(M, x1, y1) ? cells[cells.length - 1] : [x1, y1];
  // string pulling
  const out = []; let cx = x0, cy = y0, k = 0;
  while (k < cells.length - 1) { let far = k + 1; for (let m = cells.length - 1; m > k; m--) if (walkable(M, cx, cy, cells[m][0], cells[m][1])) { far = m; break; } out.push(cells[far]); [cx, cy] = cells[far]; k = far; }
  if (!out.length) out.push(cells[cells.length - 1]);
  return out;
}

// first tall object (building) on the line between two points
function lineBlock(M, x0, y0, x1, y1, skipEnd = 0) {
  const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 10);
  for (let i = 1; i < n; i++) {
    const t = i / n; if (d * (1 - t) < skipEnd || d * t < 8) continue;
    const x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
    for (const o of M.cells[clamp(Math.floor(y / 100), 0, M.gh - 1) * M.gw + clamp(Math.floor(x / 100), 0, M.gw - 1)]) if (!o.dead && o.tall && inside(o, x, y)) return { o, x, y };
  }
  return null;
}
// cover between a target and its attacker, close to the target
function coverFor(M, tx, ty, size, fx, fy) {
  const d = Math.hypot(fx - tx, fy - ty) || 1, ux = (fx - tx) / d, uy = (fy - ty) / d, reach = size + 22;
  for (let s = size * .4; s <= reach; s += 5) {
    const x = tx + ux * s, y = ty + uy * s;
    for (const o of near(M, x, y, 1)) if (!o.dead && o.cover && o.k !== 'bld' && inside(o, x, y, 4)) return o;
    for (const o of near(M, x, y, 1)) if (!o.dead && o.k === 'bld' && inside(o, x, y, 6)) return o;
  }
  return null;
}
// is a unit next to anything that gives cover?
function hasCover(M, x, y, size) { for (const o of near(M, x, y, size + 20)) if (!o.dead && o.cover && edge(o, x, y).d < size * .6 + 10) return true; return false; }
// the nearest spot in cover near a point, on the side facing a threat
function coverSpot(M, x, y, rad, thx, thy) {
  let best = null, bs = 1e9;
  for (const o of near(M, x, y, rad)) {
    if (o.dead || !o.cover || o.k === 'tree' && o.r < 9) continue;
    const ox = o.x, oy = o.y, d = Math.hypot(thx - ox, thy - oy) || 1, off = (o.r || Math.min(o.w, o.h) / 2) + 12;
    // the side of the object away from the threat
    let px = ox - (thx - ox) / d * off, py = oy - (thy - oy) / d * off;
    if (!o.r) { px = clamp(px, o.x - o.w / 2 - 12, o.x + o.w / 2 + 12); py = clamp(py, o.y - o.h / 2 - 12, o.y + o.h / 2 + 12); }
    if (blocked(M, px, py)) continue;
    const sc = Math.hypot(px - x, py - y); if (sc < rad && sc < bs) { bs = sc; best = { x: px, y: py, o }; }
  }
  return best;
}
// damage an object; returns true if it collapsed
function damage(M, o, amt) {
  if (o.dead || KIND[o.k].inert) return false;
  o.hp -= amt; const st = stage(o); if (st !== o.st) M.dirty = true;
  if (o.hp <= 0) { kill(M, o); return true; }
  return false;
}
function kill(M, o, quiet) {
  o.dead = true; o.hp = 0; M.dirty = true;
  if (o.solid) markNav(M, o, 0);
  const t = M.ground.getContext('2d');
  if (o.k === 'tree') { t.fillStyle = '#2a2318aa'; t.beginPath(); t.arc(o.x, o.y, o.r * .7, 0, 7); t.fill(); t.strokeStyle = '#3b2f20'; t.lineWidth = 3; t.beginPath(); const a = (o.id * 2.39) % 6.283; t.moveTo(o.x, o.y); t.lineTo(o.x + Math.cos(a) * o.r * 1.6, o.y + Math.sin(a) * o.r * 1.6); t.stroke(); return; }
  const col = o.k === 'bld' ? ((BCOL[o.style] || BCOL.urban)[0] || ['#6d6a64'])[0] : o.k === 'hedge' ? '#3a4a2d' : o.k === 'sand' ? '#a89068' : '#6d6a64';
  rubble(t, { x: o.x, y: o.y, w: o.w || o.r * 2, h: o.h || o.r * 2, col }, rng(o.id * 31));
  if (o.k === 'bld' || o.k === 'rock' || o.k === 'wreck') { const rb = { id: M.nid++, k: 'rubble', x: o.x, y: o.y, w: (o.w || o.r * 2) * .9, h: (o.h || o.r * 2) * .9, hp: 1, max: 1, arm: 999, cover: KIND.rubble.cover, solid: false }; M.objs.push(rb); indexObj(M, rb); }
}
// pre-destroy objects that were wrecked in an earlier battle on this map
function ruin(M, ids) { const set = new Set(ids || []); for (const o of M.objs) if (set.has(o.id) && !o.dead) kill(M, o, true); }

// the hulk of a vehicle or walker destroyed in battle: cover, not a wall, and kept by the planet
function addWreck(M, p) {
  const ob = { id: M.nid++, k: 'wreck', bw: 1, x: p.x, y: p.y, w: p.w, h: p.h, shade: p.shade || .5, type: p.type || null, a: p.a || 0, ta: p.ta, fit: p.fit || null, hp: Math.round(150 + p.w * p.h), max: Math.round(150 + p.w * p.h), arm: KIND.wreck.arm, cover: KIND.wreck.cover, solid: false, tall: false };
  M.objs.push(ob); indexObj(M, ob); M.dirty = true; return ob;
}
return { addWreck, BIOMES, WEATHER, KIND, gen, rollWeather, drawObjs, near, inside, edge, path, walkable, blocked, lineBlock, coverFor, hasCover, coverSpot, damage, kill, ruin, crater, stage };
})();
