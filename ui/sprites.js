// High-detail painted sprites for the Strider war-walkers (original designs).
// Drawn once per class and team colour onto an offscreen canvas, then reused.
// Frame: units of -20..20 on both axes, walker faces +x.
{
const cache = {};
const rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const mix = (a, b, t) => a.map((v, i) => Math.round(v * (1 - t) + b[i] * t));
const css = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const GUN = [88, 94, 100];

function paintSet(hex) {
  const base = mix(rgb(hex), GUN, .38);
  return { base: css(base), lite: css(mix(base, [255, 255, 255], .28)), dark: css(mix(base, [0, 0, 0], .45)), deep: css(mix(base, [0, 0, 0], .65)) };
}

function painter(c) {
  const seedRng = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  const poly = pts => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };
  const rect = (x, y, w, h) => { c.beginPath(); c.rect(x, y, w, h); };
  const rrect = (x, y, w, h, r) => { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); };
  const circ = (x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 6.2832); };
  const lin = (x0, y0, x1, y1, stops) => { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; };
  // a bevelled solid: gradient fill, inner shadow bottom-right, inner light top-left, dark outline
  function solid(build, fill, o = {}) {
    build(); c.fillStyle = fill; c.fill();
    c.save(); build(); c.clip();
    c.translate(.32, .32); build(); c.lineWidth = o.bev || .7; c.strokeStyle = 'rgba(0,0,0,.4)'; c.stroke();
    c.translate(-.64, -.64); build(); c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = (o.bev || .7) * .8; c.stroke();
    c.restore();
    build(); c.lineWidth = o.line || .22; c.strokeStyle = '#0a0d10'; c.stroke();
  }
  const steel = (x0, y0, x1, y1) => lin(x0, y0, x1, y1, [[0, '#a3abb2'], [.45, '#6c757d'], [1, '#353c42']]);
  const darkSteel = (x0, y0, x1, y1) => lin(x0, y0, x1, y1, [[0, '#4a535a'], [1, '#161a1e']]);
  function rivets(pts, r = .26) { for (const [x, y] of pts) { circ(x + .08, y + .08, r); c.fillStyle = 'rgba(0,0,0,.55)'; c.fill(); circ(x, y, r); c.fillStyle = '#c9d0d6'; c.fill(); circ(x - .07, y - .07, r * .45); c.fillStyle = '#fff'; c.fill(); } }
  function rivetLine(x0, y0, x1, y1, n, r) { const p = []; for (let i = 0; i < n; i++) { const t = n === 1 ? .5 : i / (n - 1); p.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]); } rivets(p, r); }
  function cable(pts, w = .75) {
    const path = () => { c.beginPath(); c.moveTo(...pts[0]); for (let i = 1; i < pts.length; i += 3) c.bezierCurveTo(...pts[i], ...pts[i + 1], ...pts[i + 2]); };
    c.lineCap = 'round'; path(); c.lineWidth = w; c.strokeStyle = '#111518'; c.stroke(); path(); c.lineWidth = w * .35; c.strokeStyle = '#59636b'; c.stroke();
    // clamp bands
    for (let i = 3; i < pts.length; i += 3) { circ(pts[i][0], pts[i][1], w * .55); c.fillStyle = '#8b949b'; c.fill(); }
  }
  function vent(x, y, w, h, n) { solid(() => rect(x, y, w, h), '#14181b', { bev: .3 }); for (let i = 0; i < n; i++) { const yy = y + (i + .5) * h / n; rect(x + .3, yy - .12, w - .6, .24); c.fillStyle = '#5c666e'; c.fill(); } }
  function barrel(x, y, len, r, o = {}) { // cylinder along +x centred on y
    solid(() => rect(x, y - r, len, 2 * r), lin(0, y - r, 0, y + r, [[0, '#2a3035'], [.3, '#9aa3aa'], [.55, '#4b545b'], [1, '#14181b']]), { bev: .2, line: .16 });
    if (o.bands) for (const bx of o.bands) solid(() => rect(x + bx, y - r * 1.25, .5, r * 2.5), steel(0, y - r, 0, y + r), { bev: .15, line: .14 });
    circ(x + len, y, r * .55); c.fillStyle = '#050607'; c.fill();
  }
  function grime(build, rng, amount) { // weathering clipped to a painted area
    c.save(); build(); c.clip();
    for (let i = 0; i < 26 * amount; i++) { const x = -18 + rng() * 36, y = -18 + rng() * 36, r = .15 + rng() * .5; c.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28, q = r * (.6 + rng() * .6); c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fillStyle = rng() < .7 ? 'rgba(70,74,78,.75)' : 'rgba(160,168,174,.55)'; c.fill(); }
    c.lineCap = 'round';
    for (let i = 0; i < 40 * amount; i++) { const x = -18 + rng() * 36, y = -18 + rng() * 36, a = rng() * 6.28, l = .4 + rng() * 1.4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.lineWidth = .08; c.strokeStyle = 'rgba(255,255,255,.35)'; c.stroke(); }
    for (let i = 0; i < 8 * amount; i++) { const x = -16 + rng() * 32, y = -16 + rng() * 32; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 1.2 - rng() * 1.5, y + (rng() - .5) * .4); c.lineWidth = .22; c.strokeStyle = 'rgba(110,62,32,.3)'; c.stroke(); }
    const g = c.createRadialGradient(0, 0, 4, 0, 0, 16); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(26,22,18,.45)'); c.fillStyle = g; c.fillRect(-20, -20, 40, 40);
    c.restore();
  }
  function holes(pts) { for (const [x, y] of pts) { circ(x, y, .55); c.fillStyle = 'rgba(160,166,170,.7)'; c.fill(); circ(x, y, .35); c.fillStyle = '#07090a'; c.fill(); } }
  return { poly, rect, rrect, circ, lin, solid, steel, darkSteel, rivets, rivetLine, cable, vent, barrel, grime, holes, seedRng };
}

// ---------- parts ----------
function leg(p, P, fx, fy, side, big) {
  const { c } = p, k = big ? 1.25 : 1, hy = side * 3 * k;
  // thigh
  p.solid(() => p.poly([[0, hy - 1.6 * side], [fx * .55 - 1.4, fy * .55 - 1.1 * side], [fx * .55 + 1.4, fy * .55 + 1.1 * side], [1.6, hy + .6 * side]]), p.darkSteel(-2, -2, 6, 6));
  // shin pistons
  const kx = fx * .55, ky = fy * .55;
  c.lineCap = 'round';
  for (const off of [-.7, .7]) { c.beginPath(); c.moveTo(kx + off, ky); c.lineTo(fx + off * .6, fy - side * 1.4 * k); c.lineWidth = .5 * k; c.strokeStyle = '#1a1f23'; c.stroke(); c.lineWidth = .2 * k; c.strokeStyle = '#d5dce1'; c.stroke(); }
  // knee joint
  p.solid(() => p.circ(kx, ky, 1.7 * k), p.steel(kx - 2, ky - 2, kx + 2, ky + 2), { bev: .4 });
  p.circ(kx, ky, .7 * k); c.fillStyle = '#1b1f23'; c.fill();
  p.rivets([[kx + 1.15 * k, ky], [kx - 1.15 * k, ky], [kx, ky + 1.15 * k], [kx, ky - 1.15 * k]], .18 * k);
  // greave plate in faction paint
  const gx = (kx + fx) / 2, gy = (ky + fy) / 2;
  p.solid(() => p.poly([[gx - 2.2 * k, gy - 1.6 * k], [gx + 2.4 * k, gy - 1.8 * k], [gx + 2.8 * k, gy + 1.4 * k], [gx - 2 * k, gy + 1.8 * k]]), p.lin(gx - 2, gy - 2, gx + 2, gy + 2, [[0, P.lite], [.5, P.base], [1, P.dark]]));
  p.rivetLine(gx - 1.6 * k, gy - 1.1 * k, gx + 1.8 * k, gy - 1.25 * k, 3, .16 * k);
  // foot: sole, three toes forward, heel spur
  p.solid(() => p.rrect(fx - 2.2 * k, fy - 1.6 * k, 4.4 * k, 3.2 * k, .5), p.darkSteel(fx - 2, fy - 2, fx + 2, fy + 2));
  for (const t of [-1.1, 0, 1.1]) p.solid(() => p.poly([[fx + 2 * k, fy + (t - .45) * k], [fx + 3.8 * k, fy + (t - .2) * k], [fx + 4.2 * k, fy + t * k], [fx + 3.8 * k, fy + (t + .2) * k], [fx + 2 * k, fy + (t + .45) * k]]), p.steel(fx, fy - 1, fx + 4, fy + 1), { bev: .25, line: .15 });
  p.solid(() => p.poly([[fx - 2.2 * k, fy - .5 * k], [fx - 3.6 * k, fy], [fx - 2.2 * k, fy + .5 * k]]), '#3a4248', { bev: .2 });
}
function armHousing(p, x, y, w, h) {
  p.solid(() => p.rrect(x, y, w, h, .5), p.steel(x, y, x + w * .4, y + h));
  p.rect(x + .6, y + h * .5 - .07, w - 1.2, .14); p.c.fillStyle = 'rgba(0,0,0,.45)'; p.c.fill();
  p.rivetLine(x + .6, y + .5, x + w - .6, y + .5, Math.max(3, Math.round(w / 1.6)), .2);
  p.rivetLine(x + .6, y + h - .5, x + w - .6, y + h - .5, Math.max(3, Math.round(w / 1.6)), .2);
}
const W = {
  rotary(p, y, len = 6.5, scale = 1) {
    armHousing(p, -2, y - 2.5 * scale, 11.5, 5 * scale);
    p.vent(1.2, y - 1.6 * scale, 3, 3.2 * scale, 4);
    for (const dy of [-1.5, -.5, .5, 1.5]) p.barrel(9.5, y + dy * scale, len, .42 * scale, { bands: [1.2, len - 1.4] });
    p.solid(() => p.rect(9.5 + len - .7, y - 2.1 * scale, .7, 4.2 * scale), p.steel(0, y - 2, 0, y + 2), { bev: .2 });
  },
  cannon(p, y, len = 8, scale = 1) {
    armHousing(p, -2, y - 2.4 * scale, 10.5, 4.8 * scale);
    p.solid(() => p.rect(5.5, y - 1.6 * scale, 3.4, 3.2 * scale), p.darkSteel(5, y - 2, 9, y + 2), { bev: .3 });
    p.barrel(8.5, y, len, .95 * scale, { bands: [1.5] });
    const mx = 8.5 + len - .3;
    p.solid(() => p.rect(mx, y - 1.5 * scale, 2.2, 3 * scale), p.steel(mx, y - 1.5, mx, y + 1.5), { bev: .25 });
    for (const sy of [-1, 1]) { p.rect(mx + .5, y + sy * .9 * scale - .18, 1.2, .36); p.c.fillStyle = '#07090a'; p.c.fill(); }
  },
  auto(p, y) {
    armHousing(p, -1.5, y - 1.8, 9, 3.6);
    p.barrel(7.5, y - .75, 6.6, .45, { bands: [1, 4] }); p.barrel(7.5, y + .75, 6.6, .45, { bands: [1, 4] });
    p.solid(() => p.rect(6.6, y - 1.6, 1.2, 3.2), '#2b3237', { bev: .2 });
  },
  blade(p, y) {
    armHousing(p, -1.5, y - 1.8, 6.2, 3.6);
    const { c } = p;
    p.solid(() => p.poly([[4.6, y - 1.3], [15.5, y - .7], [17.4, y], [15.5, y + .7], [4.6, y + 1.3]]), p.lin(0, y - 1.3, 0, y + 1.3, [[0, '#dfe5ea'], [.5, '#7f888f'], [1, '#2f363b']]), { bev: .3 });
    c.beginPath(); c.moveTo(5, y + .95); c.lineTo(15.4, y + .55); c.lineTo(17.2, y + .05); c.lineWidth = .35; c.strokeStyle = '#ff9b4a'; c.shadowColor = '#ff7a2a'; c.shadowBlur = 1.5; c.stroke(); c.shadowBlur = 0;
    for (let i = 0; i < 6; i++) { p.rect(5.8 + i * 1.6, y - .25, .7, .5); c.fillStyle = 'rgba(0,0,0,.4)'; c.fill(); }
  },
  fusion(p, y) {
    armHousing(p, -1, y - 3.1, 13, 6.2);
    p.vent(2, y - 2.2, 4, 4.4, 5);
    p.solid(() => p.rrect(11.5, y - 2.2, 6.5, 4.4, 1.2), p.darkSteel(11.5, y - 2, 18, y + 2));
    for (const bx of [12.6, 14.2, 15.8]) { p.rect(bx, y - 2.3, .45, 4.6); p.c.fillStyle = '#8c959c'; p.c.fill(); }
    const { c } = p, g = c.createRadialGradient(18.3, y, 0, 18.3, y, 2.3); g.addColorStop(0, '#fffbe0'); g.addColorStop(.35, '#ffd27a'); g.addColorStop(1, 'rgba(255,140,40,0)');
    p.circ(18.3, y, 2.3); c.fillStyle = g; c.fill(); p.circ(18.3, y, 1.1); c.fillStyle = '#fff6cc'; c.fill();
  }
};
function carapace(p, P, o, rng) {
  const { c } = p, hp = o.heavy;
  const plate = hp ? [[4.5, -4.6], [3, -9.5], [-1.5, -12.6], [-6.5, -12], [-8.6, -8.5], [-8.6, -4.6]] : [[4.5, -4.2], [3, -8.2], [-1.5, -10.4], [-6, -9.8], [-7.6, -7], [-7.6, -4.2]];
  const hull = [[6.4, -4.8], [-9, -4.8], [-9, 4.8], [6.4, 4.8], [8, 0]];
  const paintFill = (y0, y1) => p.lin(-6, y0, 4, y1, [[0, P.lite], [.55, P.base], [1, P.dark]]);
  for (const s of [-1, 1]) {
    const pts = plate.map(([x, y]) => [x, y * s]);
    p.solid(() => p.poly(pts), paintFill(s * -12, s * -4), { bev: 1 });
    // trim along the outer edge
    c.beginPath(); c.moveTo(pts[1][0], pts[1][1]); c.lineTo(pts[2][0], pts[2][1]); c.lineTo(pts[3][0], pts[3][1]); c.lineTo(pts[4][0], pts[4][1]);
    c.lineWidth = .55; c.strokeStyle = '#11161a'; c.stroke(); c.lineWidth = .32; c.strokeStyle = '#c3ccd3'; c.stroke();
    p.rivetLine(pts[2][0] - .2, pts[2][1] - s * .9 * -1, pts[3][0] + .4, pts[3][1] + s * .8, 4, .2);
    // hazard chevrons on the plate (faction marking, original)
    c.save(); p.poly(pts); c.clip();
    for (let i = 0; i < 4; i++) { c.beginPath(); const x = -6 + i * 1.3; c.moveTo(x, s * 12.5); c.lineTo(x + .6, s * 12.5); c.lineTo(x + 2.2, s * 9.6); c.lineTo(x + 1.6, s * 9.6); c.closePath(); c.fillStyle = i % 2 ? 'rgba(20,20,20,.65)' : 'rgba(230,225,210,.55)'; c.fill(); }
    p.rect(-1, s * (hp ? 7 : 6) - .1, 3, .2); c.fillStyle = 'rgba(0,0,0,.4)'; c.fill();
    c.restore();
    p.grime(() => p.poly(pts), rng, .9);
  }
  p.solid(() => p.poly(hull), paintFill(-5, 5), { bev: 1 });
  p.grime(() => p.poly(hull), rng, .6);
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(-9, s * 4.8); c.lineTo(6.4, s * 4.8); c.lineTo(8, 0); c.lineWidth = .35; c.strokeStyle = '#c3ccd3'; c.stroke(); p.rivetLine(-8.2, s * 4.1, 5.4, s * 4.1, 7, .2); }
  // panel seams
  c.lineWidth = .12; c.strokeStyle = 'rgba(0,0,0,.55)';
  for (const x of [-6.4, -3, 2.6]) { c.beginPath(); c.moveTo(x, -4.6); c.lineTo(x, 4.6); c.stroke(); }
  // exhaust stacks with soot
  for (const s of [-1, 1]) {
    const g = c.createRadialGradient(-12, s * 2.3, 0, -12, s * 2.3, 4); g.addColorStop(0, 'rgba(10,10,10,.6)'); g.addColorStop(1, 'rgba(10,10,10,0)'); c.fillStyle = g; c.fillRect(-16, s * 2.3 - 4, 8, 8);
    p.solid(() => p.rrect(-11.6, s * 2.3 - 1.4, 3.2, 2.8, .6), p.darkSteel(-12, s * 2 - 1, -8, s * 2 + 1));
    p.circ(-10, s * 2.3, .85); c.fillStyle = '#050505'; c.fill();
    p.circ(-10, s * 2.3, .5); c.fillStyle = 'rgba(255,120,40,.55)'; c.fill();
  }
  // cables from the spine to each arm
  p.cable([[-2, -4.3], [-1, -6], [0, -6.8], [1.5, -7.2]], .7);
  p.cable([[-2, 4.3], [-1, 6], [0, 6.8], [1.5, 7.2]], .7);
}
function spine(p, P, o) {
  const { c } = p;
  if (o.rack) {
    p.solid(() => p.rrect(-8, -3.6, 9, 7.2, .6), p.darkSteel(-8, -3, 1, 3), { bev: .6 });
    p.rivets([[-7.5, -3.1], [.5, -3.1], [-7.5, 3.1], [.5, 3.1]], .22);
    const cols = o.rack === 9 ? 3 : 3, rows = o.rack === 9 ? 3 : 2;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const x = -6.1 + i * 2.6, y = (j - (rows - 1) / 2) * (rows === 3 ? 2.2 : 2.9);
      p.circ(x, y, 1.05); c.fillStyle = '#07090a'; c.fill();
      const g = c.createRadialGradient(x - .3, y - .3, .1, x, y, .9); g.addColorStop(0, '#ffd2a1'); g.addColorStop(.5, '#e2622b'); g.addColorStop(1, '#6b2210');
      p.circ(x, y, .78); c.fillStyle = g; c.fill();
    }
  } else {
    p.solid(() => p.poly([[-7.4, -2.8], [2.2, -2.8], [3.8, 0], [2.2, 2.8], [-7.4, 2.8]]), p.steel(-7, -3, 3, 3), { bev: .6 });
    p.vent(-6.4, -1.9, 3.6, 3.8, 5);
    p.vent(-1.8, -1.9, 3, 3.8, 4);
    p.rivets([[2.6, -1.6], [2.6, 1.6], [-7, -2.3], [-7, 2.3]], .2);
  }
}
function head(p, P, x = 5.6, s = 1) {
  const { c } = p;
  p.solid(() => p.poly([[x, -3.2 * s], [x + 4.2 * s, -2.3 * s], [x + 5.1 * s, 0], [x + 4.2 * s, 2.3 * s], [x, 3.2 * s]]), p.steel(x, -3, x + 4, 3), { bev: .6 });
  p.solid(() => p.poly([[x + 1.6 * s, -2.2 * s], [x + 4.1 * s, -1.4 * s], [x + 4.1 * s, 1.4 * s], [x + 1.6 * s, 2.2 * s]]), '#151a1e', { bev: .3 });
  const g = c.createLinearGradient(0, -1.2, 0, 1.2); g.addColorStop(0, '#fff3c4'); g.addColorStop(1, '#ffae3d');
  c.shadowColor = '#ffb347'; c.shadowBlur = 2; p.rect(x + 3.5 * s, -1.2 * s, .55 * s, 2.4 * s); c.fillStyle = g; c.fill(); c.shadowBlur = 0;
  // sensor antenna
  c.beginPath(); c.moveTo(x + 1, -2.6 * s); c.lineTo(x - 2.6, -4.2 * s); c.lineWidth = .18; c.strokeStyle = '#c3ccd3'; c.stroke();
  p.circ(x - 2.6, -4.2 * s, .3); c.fillStyle = '#ff5a4e'; c.fill();
  // pennant tab
  const px = x + 5.2 * s;
  p.solid(() => p.poly([[px, -1 * s], [px + 3.6 * s, -1 * s], [px + 2.9 * s, 0], [px + 3.6 * s, 1 * s], [px, 1 * s]]), p.lin(px, 0, px + 3.6, 0, [[0, P.dark], [1, P.deep]]), { bev: .3 });
  p.rect(px, -1 * s, 3.6 * s, .28 * s); c.fillStyle = '#c3ccd3'; c.fill();
  p.circ(px + 1.3 * s, 0, .4 * s); c.fillStyle = 'rgba(230,225,210,.8)'; c.fill();
}

function drawStrider(c, cls, P) {
  const p = painter(c); p.c = c;
  const rng = p.seedRng({ strider_l: 11, strider_m: 23, strider_r: 37, warframe: 51 }[cls] || 7);
  if (cls === 'warframe') return drawWarframe(p, P, rng);
  const light = cls === 'strider_l', s = light ? .86 : 1;
  c.save(); c.scale(s, s);
  leg(p, P, -8.4, 8.6, 1); leg(p, P, 7.4, -8.6, -1);
  p.solid(() => p.circ(0, 0, 4.4), p.steel(-4, -4, 4, 4), { bev: .8 });
  p.rivets([[0, -3.6], [0, 3.6], [-3.6, 0], [3.4, 0]], .24);
  if (light) { W.auto(p, 7); W.blade(p, -7); }
  else { W.rotary(p, 8.6); W.cannon(p, -8.8); }
  carapace(p, P, { heavy: !light }, rng);
  spine(p, P, { rack: cls === 'strider_r' ? 6 : 0 });
  head(p, P);
  p.holes(light ? [[-3.5, -7.4], [1.4, 6.6]] : [[-4.6, -9.8], [-1.2, 8.2], [2.8, -3.6]]);
  c.restore();
}
function drawWarframe(p, P, rng) {
  const { c } = p;
  leg(p, P, -9.5, 10.5, 1, true); leg(p, P, 8.2, -10.5, -1, true);
  p.solid(() => p.circ(0, 0, 6), p.steel(-6, -6, 6, 6), { bev: 1 });
  W.fusion(p, -11.6);
  W.rotary(p, 11.4, 7.5, 1.35);
  const hull = [[8, 0], [7, -5.5], [3.5, -9], [-3, -10], [-9, -8], [-11, -3], [-11, 3], [-9, 8], [-3, 10], [3.5, 9], [7, 5.5]];
  const fill = p.lin(-8, -10, 6, 10, [[0, P.lite], [.5, P.base], [1, P.dark]]);
  p.solid(() => p.poly(hull), fill, { bev: 1.2 });
  p.grime(() => p.poly(hull), rng, 1);
  // stacked pauldrons
  for (const s of [-1, 1]) {
    const pa = [[4.4, 8.4], [-5.2, 9.4], [-7.8, 14.8], [1.6, 15.8]].map(([x, y]) => [x, y * s]);
    p.solid(() => p.poly(pa), p.lin(-6, s * 9, 2, s * 16, [[0, P.lite], [1, P.dark]]), { bev: 1 });
    const pb = [[3, 10.6], [-5.6, 11.4], [-7.2, 14.6], [1.2, 15.3]].map(([x, y]) => [x, y * s]);
    p.solid(() => p.poly(pb), p.lin(-6, s * 11, 2, s * 15, [[0, P.base], [1, P.deep]]), { bev: .6 });
    c.beginPath(); c.moveTo(1.6, 15.8 * s); c.lineTo(-7.8, 14.8 * s); c.lineWidth = .4; c.strokeStyle = '#c3ccd3'; c.stroke();
    p.rivetLine(1, 14.9 * s, -6.6, 14.1 * s, 5, .2);
    p.grime(() => p.poly(pa), rng, .7);
  }
  // collar trim and cowl
  c.beginPath(); hull.slice(0, 4).forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.lineWidth = .45; c.strokeStyle = '#c3ccd3'; c.stroke();
  c.beginPath(); hull.slice(7).concat([hull[0]]).forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke();
  p.solid(() => p.poly([[6.5, -4], [-2, -6.4], [-2, 6.4], [6.5, 4]]), p.steel(-2, -6, 6, 6), { bev: .8 });
  p.vent(-1.2, -3.4, 3, 6.8, 7);
  p.rivetLine(-1.6, -5.6, 5.8, -3.6, 5, .2); p.rivetLine(-1.6, 5.6, 5.8, 3.6, 5, .2);
  p.cable([[-3, -8], [-1, -10], [1, -10.4], [3, -10.6]], .9); p.cable([[-3, 8], [-1, 10], [1, 10.4], [3, 10.6]], .9);
  c.save(); c.translate(-2.4, 0); spine(p, P, { rack: 9 }); c.restore();
  for (const s of [-1, 1]) { p.solid(() => p.rrect(-13.4, s * 2 - 1.3, 2.6, 2.6, .5), p.darkSteel(-13, s * 2 - 1, -11, s * 2 + 1)); p.circ(-12.1, s * 2, .7); c.fillStyle = '#050505'; c.fill(); }
  head(p, P, 6.4, 1.1);
  p.holes([[-6, -6.6], [2, 7.2], [-8.6, 2.2], [4.2, -7]]);
}

function render(cls, color, px) {
  const key = cls + color + px; if (cache[key]) return cache[key];
  const cv = document.createElement('canvas'); cv.width = cv.height = px;
  const c = cv.getContext('2d'); c.translate(px / 2, px / 2); c.scale(px / 40, px / 40);
  c.lineJoin = 'round';
  drawStrider(c, cls, paintSet(color));
  // drop shadow version for the battle map
  const sh = document.createElement('canvas'); sh.width = sh.height = px;
  const s = sh.getContext('2d'); s.drawImage(cv, 0, 0); s.globalCompositeOperation = 'source-in'; s.fillStyle = '#000'; s.fillRect(0, 0, px, px);
  return cache[key] = { img: cv, shadow: sh };
}
const urls = {};
window.Sprites = {
  has: cls => /^(strider_l|strider_m|strider_r|warframe)$/.test(cls),
  get: (cls, color, px = 320) => render(cls, color, px),
  url(cls, color) { const k = cls + color; if (!urls[k]) { const cv = render(cls, color, 256).img; let u = ''; try { u = cv.toDataURL('image/webp', .9); } catch (e) {} urls[k] = u.startsWith('data:image/webp') ? u : cv.toDataURL(); } return urls[k]; }
};
}
