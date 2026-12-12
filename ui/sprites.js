// High-detail painted sprites for the Strider war-walkers (original designs).
// Drawn once per class and team colour onto an offscreen canvas, then reused.
// Frame: units of -20..20 on both axes, walker faces +x.
{
const cache = {};
let TRIM = '#c3ccd3'; // trim colour of the sprite being painted (set per livery)
const rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const mix = (a, b, t) => a.map((v, i) => Math.round(v * (1 - t) + b[i] * t));
const css = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const GUN = [88, 94, 100];

function paintSet(hex, liv) {
  const base = mix(rgb(liv && liv.p || hex), GUN, liv && liv.p ? .2 : .38);
  const out = { base: css(base), lite: css(mix(base, [255, 255, 255], .28)), dark: css(mix(base, [0, 0, 0], .45)), deep: css(mix(base, [0, 0, 0], .65)) };
  if (liv && liv.s) { const sc = mix(rgb(liv.s), GUN, .12); out.sec = css(sc); out.secD = css(mix(sc, [0, 0, 0], .35)); }
  out.pat = liv && liv.pat || 'plain'; out.seed = liv && liv.seed || 1; out.fit = liv && liv.fit || null;
  return out;
}

// ---------- livery patterns ----------
// Patterns are laid out in whole-sprite coordinates and clipped to each painted
// plate, so stripes and quarters run across the model like real paint. The unit's
// seed picks the angle, spacing and which plates carry the pattern.
const PATTERNS = ['plain', 'stripe', 'chevron', 'quarter', 'check', 'hazard', 'splinter', 'band'];
function deco(p, P, build, slot) {
  if (!P.sec || P.pat === 'plain') return;
  const { c } = p, r = p.seedRng(P.seed * 7919 + 13), pick = p.seedRng(P.seed * 104729 + slot * 31);
  // the hull (slot order varies by model) always carries it; other plates by chance
  if (slot > 0 && pick() < (P.pat === 'quarter' || P.pat === 'check' || P.pat === 'splinter' ? .1 : .35)) return;
  const ang = [0, Math.PI / 4, -Math.PI / 4, Math.PI / 2][Math.floor(r() * 4)];
  c.save(); build(); c.clip();
  const fillA = (f) => { c.fillStyle = P.sec; f(); c.fill(); };
  c.globalAlpha = .9;
  switch (P.pat) {
    case 'stripe': { c.rotate(ang); const w = 1.4 + r() * 1.6, off = (r() - .5) * 4; fillA(() => p.rect(-30, off - w / 2, 60, w)); if (r() < .5) { c.fillStyle = P.secD; p.rect(-30, off + w / 2 + .5, 60, .5); c.fill(); p.rect(-30, off - w / 2 - 1, 60, .5); c.fill(); } break; }
    case 'chevron': { const gap = 3 + r() * 1.5, w = .9 + r() * .6; c.beginPath(); for (let x = -24; x < 24; x += gap) { c.moveTo(x, -20); c.lineTo(x + 6, 0); c.lineTo(x, 20); c.lineTo(x + w, 20); c.lineTo(x + 6 + w, 0); c.lineTo(x + w, -20); c.closePath(); } c.fillStyle = P.sec; c.fill(); break; }
    case 'quarter': { const fl = r() < .5 ? 1 : -1, cx = -1 + (r() - .5) * 3; c.beginPath(); c.rect(cx, fl < 0 ? -20 : 0, 20, 20); c.rect(-20, fl < 0 ? 0 : -20, cx + 20, 20); c.fillStyle = P.sec; c.fill(); break; }
    case 'check': { const sz = 1.6 + r() * .8; c.rotate(ang === Math.PI / 2 ? 0 : ang); c.beginPath(); for (let i = -14; i < 14; i++) for (let j = -14; j < 14; j++) if ((i + j) % 2 === 0) c.rect(i * sz, j * sz, sz, sz); c.fillStyle = P.sec; c.fill(); break; }
    case 'hazard': { c.rotate(Math.PI / 4); const w = .9 + r() * .5; c.beginPath(); for (let x = -30; x < 30; x += w * 2) c.rect(x, -30, w, 60); c.globalAlpha = .75; c.fillStyle = P.sec; c.fill(); break; }
    case 'splinter': { for (let i = 0; i < 26; i++) { const x = -18 + r() * 36, y = -18 + r() * 36, s = 1.5 + r() * 3.5, a = r() * 6.28; c.beginPath(); for (let k = 0; k < 3; k++) { const q = a + k * 2.1 + (r() - .5); c.lineTo(x + Math.cos(q) * s, y + Math.sin(q) * s * (.5 + r())); } c.closePath(); c.fillStyle = i % 3 ? P.sec : P.secD; c.fill(); } break; }
    case 'band': { const x0 = -6 + r() * 6, w = 2 + r() * 2.5; fillA(() => p.rect(x0, -20, w, 40)); c.fillStyle = P.secD; p.rect(x0 - .5, -20, .4, 40); c.fill(); p.rect(x0 + w + .1, -20, .4, 40); c.fill(); break; }
  }
  c.restore();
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
// draw a weapon by its id from weapons.js (k = mount scale for the class)
// relic weapons borrow the look of a standard weapon
const vis = id => (id && window.WEAPON_DATA && WEAPON_DATA.WEAPONS[id] && WEAPON_DATA.WEAPONS[id].look) || id;
function armDraw(p, id, y, k) {
  const orig = id; id = vis(id);
  armBase(p, id, y, k);
  accent(p, orig, y, k || 1);
}
function armBase(p, id, y, k) {
  switch (id) {
    case 'twin_autocannon': return W.auto(p, y);
    case 'shock_blade': return W.blade(p, y);
    case 'chain_cleaver': return W.cleaver(p, y);
    case 'siege_cannon': return W.cannon(p, y, 8, k);
    case 'quake_mortar': return W.cannon(p, y, 8, Math.max(1.3, k * 1.08));
    case 'rotary_cannon': case 'heavy_rotary': return W.rotary(p, y, 6.5 + (k - 1) * 2, k);
    case 'twin_heavy_rotary': return W.rotary(p, y, 7.5, Math.max(1.25, k));
    case 'rail_rifle': return W.rail(p, y, k);
    case 'thermal_lance': return W.lance(p, y, k * .85, '#ffb36b');
    case 'arc_lance': case 'heavy_arc_lance': return W.lance(p, y, k);
    case 'flame_projector': case 'inferno_gun': return W.flamer(p, y, k);
    case 'plasma_scourge': return W.fusion(p, y, '#7fd7ff');
    case 'fusion_cannon': return W.fusion(p, y);
    case 'breach_fist': case 'crusher_claw': return W.fist(p, y);
    case 'ripper_claw': return W.cleaver(p, y);
    case 'piston_spike': return W.spike(p, y, k);
    case 'grapple_claw': return W.claw(p, y, k);
    case 'reaver_axe': return W.axe(p, y, k);
    case 'charge_lance': return W.spear(p, y, k);
    case 'bastion_shield': return W.shield(p, y, k);
  }
}
// weapons that share a base model get their own visible features, so each one reads differently in battle
function glow(p, x, y, r, col) { const { c } = p, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, '#fffbe8'); g.addColorStop(.4, col); g.addColorStop(1, 'rgba(0,0,0,0)'); p.circ(x, y, r); c.fillStyle = g; c.fill(); }
function accent(p, id, y, k) {
  const { c } = p;
  switch (id) {
    case 'pulse_impeller': for (const bx of [12.5, 14.5, 16.5]) { p.circ(bx, y, 1.3 * k); c.lineWidth = .45; c.strokeStyle = '#6be3ff'; c.stroke(); } glow(p, 18.8, y, 1.6, '#6be3ff'); break;
    case 'scorch_carronade': p.solid(() => p.poly([[14.5, y - 1.2 * k], [18.6, y - 2.6 * k], [18.6, y + 2.6 * k], [14.5, y + 1.2 * k]]), p.darkSteel(14, y - 2, 19, y + 2), { bev: .25 }); glow(p, 18.6, y, 2.2, '#ff6a2a'); break;
    case 'thunder_cannon': p.solid(() => p.rrect(13.2, y - 1.9, 2.6, 3.8, .4), p.steel(13, y - 2, 13, y + 2), { bev: .25 }); for (const sy of [-1.1, 1.1]) { p.rect(13.6, y + sy - .2, 1.8, .4); c.fillStyle = '#07090a'; c.fill(); } break;
    case 'storm_repeater': break;
    case 'hammer_revolver': p.solid(() => p.circ(6.8, y, 2.6 * k), p.darkSteel(4.5, y - 2.5, 9, y + 2.5), { bev: .4 }); for (let i = 0; i < 6; i++) { const an = i / 6 * 6.283; p.circ(6.8 + Math.cos(an) * 1.5 * k, y + Math.sin(an) * 1.5 * k, .45 * k); c.fillStyle = '#c9a24a'; c.fill(); } break;
    case 'twin_las_destructor': for (const sy of [-1, 1]) glow(p, 17.6, y + sy * 1.2 * k, 1.3, '#ff4f6a'); break;
    case 'pile_driver': p.solid(() => p.rect(4, y - 2.6 * k, 5, 5.2 * k), p.darkSteel(4, y - 2, 9, y + 2), { bev: .35 }); p.vent(4.6, y - 1.8 * k, 3.6, 3.6 * k, 4); break;
    case 'thunder_gatling': p.solid(() => p.rrect(2, y + (y < 0 ? -4.6 : 2.2) * k, 7, 2.4 * k, .4), p.lin(0, 0, 0, 1, [[0, '#b8873a'], [1, '#5e4318']]), { bev: .25 }); for (let i = 0; i < 5; i++) { p.rect(2.6 + i * 1.3, y + (y < 0 ? -4.3 : 2.5) * k, .7, 1.8 * k); c.fillStyle = '#e9c46a'; c.fill(); } break;
    case 'magma_lance': for (const bx of [9, 11, 13]) { p.solid(() => p.rect(bx, y - 2.4 * k, .7, 4.8 * k), '#5a2a1a', { bev: .1, line: .12 }); } glow(p, 17.6, y, 2.4 * k, '#ff5a1a'); break;
    case 'burst_laser': for (const sy of [-1, 0, 1]) glow(p, 17.8, y + sy * 1 * k, 1, '#ff2a2a'); break;
    case 'cyclone_cannon': for (const dy of [-2.6, 2.6]) p.barrel(12, y + dy * k, 6, .35 * k, { bands: [1.2] }); p.solid(() => p.rect(15.6, y - 3.2 * k, .8, 6.4 * k), p.steel(0, y - 3, 0, y + 3), { bev: .2 }); break;
    case 'sunfall_annihilator': p.solid(() => p.rrect(7, y - 3.8 * k, 4, 7.6 * k, .8), p.lin(0, 0, 0, 1, [[0, '#d9b24a'], [1, '#6e5410']]), { bev: .3 }); glow(p, 18.6, y, 3.4, '#ffe27a'); break;
    case 'ember_lance': for (const bx of [8.6, 13.4]) { p.rect(bx, y - 1.6 * k, .5, 3.2 * k); c.fillStyle = '#e9b84a'; c.fill(); } glow(p, 17.6, y, 2.4 * k, '#ff7a2a'); break;
    case 'sunspear': glow(p, 17.6, y, 2, '#ffe27a'); p.rect(6, y - .25, 9, .5); c.fillStyle = '#e9b84a'; c.fill(); break;
    case 'phase_blade': c.save(); c.shadowColor = '#c9a0ff'; c.shadowBlur = 2; c.beginPath(); c.moveTo(5, y - 1); c.lineTo(15.4, y - .6); c.lineTo(17.2, y); c.lineWidth = .45; c.strokeStyle = '#c9a0ff'; c.stroke(); c.restore(); break;
    case 'halo_projector': glow(p, 17, y, 2, '#e9b84a'); break;
  }
}
// small shoulder weapons, drawn on top of a pauldron centred at (x, y)
function shoulderDraw(p, id, x, y) {
  if (!id) return;
  const { c } = p;
  p.solid(() => p.rrect(x - 2.4, y - 1.8, 4.6, 3.6, .6), p.darkSteel(x - 2, y - 2, x + 2, y + 2), { bev: .35 });
  if (id === 'shoulder_missiles') for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const mx = x - 1.1 + i * 2, my = y - .8 + j * 1.6; p.circ(mx, my, .6); c.fillStyle = '#07090a'; c.fill(); p.circ(mx, my, .42); c.fillStyle = '#e2622b'; c.fill(); }
  else if (id === 'shoulder_autocannon') { p.barrel(x + 1.8, y - .6, 4.2, .32); p.barrel(x + 1.8, y + .6, 4.2, .32); }
  else { p.barrel(x + 1.8, y, 4.6, .48, { bands: [1.2] }); const g = c.createRadialGradient(x + 6.6, y, 0, x + 6.6, y, 1); g.addColorStop(0, '#e8fbff'); g.addColorStop(1, 'rgba(120,200,255,0)'); p.circ(x + 6.6, y, 1); c.fillStyle = g; c.fill(); }
  p.rivets([[x - 1.9, y - 1.3], [x - 1.9, y + 1.3]], .14);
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
  lance(p, y, scale = 1, glow = '#7fd7ff') {
    const k = scale;
    armHousing(p, -1.5, y - 2.4 * k, 9.5, 4.8 * k);
    p.vent(1, y - 1.5 * k, 3, 3 * k, 4);
    p.barrel(7.5, y, 9.5, .8 * k);
    for (const bx of [8.6, 10.2, 11.8, 13.4]) p.solid(() => p.rrect(bx, y - 1.35 * k, .9, 2.7 * k, .3), p.steel(0, y - 1.3, 0, y + 1.3), { bev: .15, line: .14 });
    const { c } = p, g = c.createRadialGradient(17.4, y, 0, 17.4, y, 1.6 * k); g.addColorStop(0, '#fffbe8'); g.addColorStop(.4, glow); g.addColorStop(1, 'rgba(0,0,0,0)');
    p.circ(17.4, y, 1.6 * k); c.fillStyle = g; c.fill();
  },
  cleaver(p, y) {
    armHousing(p, -1.5, y - 1.8, 6.2, 3.6);
    const { c } = p;
    p.solid(() => p.poly([[4.6, y - 1.8], [15, y - 1.6], [17, y - .4], [16.4, y + .9], [4.6, y + 1.3]]), p.lin(0, y - 1.8, 0, y + 1.3, [[0, '#cfd6db'], [.5, '#737c83'], [1, '#2c3338']]), { bev: .3 });
    for (let i = 0; i < 9; i++) { const x = 5.4 + i * 1.25; p.poly([[x, y - 1.75], [x + .6, y - 2.4], [x + 1.1, y - 1.7]]); c.fillStyle = '#d5dce1'; c.fill(); }
    p.rect(5, y - .2, 10.5, .4); c.fillStyle = 'rgba(0,0,0,.45)'; c.fill();
  },
  rail(p, y, k = 1) {
    armHousing(p, -1.5, y - 1.9 * k, 8.5, 3.8 * k);
    for (const dy of [-.7, .7]) p.solid(() => p.rect(6.5, y + dy * k - .28, 12, .56), p.steel(0, y - 1, 0, y + 1), { bev: .12, line: .12 });
    for (const bx of [8, 11, 14, 17]) p.solid(() => p.rect(bx, y - 1.1 * k, .5, 2.2 * k), '#3a4248', { bev: .1, line: .1 });
    const { c } = p, g = c.createRadialGradient(18.6, y, 0, 18.6, y, 1.2); g.addColorStop(0, '#e8fbff'); g.addColorStop(1, 'rgba(120,200,255,0)'); p.circ(18.6, y, 1.2); c.fillStyle = g; c.fill();
  },
  flamer(p, y, k = 1) {
    armHousing(p, -1.5, y - 2 * k, 8, 4 * k);
    p.solid(() => p.rrect(.5, y - 1.4 * k, 4, 2.8 * k, 1.2), p.lin(0, y - 1.4, 0, y + 1.4, [[0, '#b8873a'], [.5, '#6e4f1e'], [1, '#2e210c']]), { bev: .25 });
    p.barrel(6.5, y, 5.5, .55 * k, { bands: [1.5, 3.5] });
    p.solid(() => p.poly([[11.8, y - .9 * k], [14, y - 1.5 * k], [14, y + 1.5 * k], [11.8, y + .9 * k]]), p.darkSteel(12, y - 1, 14, y + 1), { bev: .2 });
    const { c } = p, g = c.createRadialGradient(14.6, y, 0, 14.6, y, 2 * k); g.addColorStop(0, 'rgba(255,220,120,.9)'); g.addColorStop(.5, 'rgba(255,120,30,.5)'); g.addColorStop(1, 'rgba(255,80,0,0)'); p.circ(14.6, y, 2 * k); c.fillStyle = g; c.fill();
  },
  // piston-driven spike: a ram on a long cylinder
  spike(p, y, k = 1) {
    armHousing(p, -1.5, y - 2 * k, 7.5, 4 * k);
    p.solid(() => p.rect(5.6, y - 1.3 * k, 4.2, 2.6 * k), p.darkSteel(5.6, y - 1.3, 9.8, y + 1.3), { bev: .25 });
    p.barrel(9.6, y, 3.2, .75 * k, { bands: [1.2] });
    p.solid(() => p.poly([[12.6, y - 1.25 * k], [14.2, y - 1.25 * k], [19.4, y], [14.2, y + 1.25 * k], [12.6, y + 1.25 * k]]), p.steel(12.6, y - 1.2, 19, y + 1.2), { bev: .3, line: .16 });
    p.rivets([[13.2, y - .7 * k], [13.2, y + .7 * k]], .16);
  },
  // three hooked talons on a heavy wrist
  claw(p, y, k = 1) {
    armHousing(p, -1.5, y - 2.2 * k, 8, 4.4 * k);
    p.solid(() => p.rrect(6, y - 2.4 * k, 4, 4.8 * k, .8), p.darkSteel(6, y - 2, 10, y + 2), { bev: .35 });
    for (const f of [-1.6, 0, 1.6]) { const fy = y + f * k; p.solid(() => p.poly([[9.6, fy - .55], [13.4, fy - .5 + f * .25], [15.6, fy + f * .5], [14.6, fy + .2 + f * .45], [13, fy + .45], [9.6, fy + .55]]), p.steel(9.6, fy - .6, 15, fy + .6), { bev: .2, line: .15 }); }
    p.rivets([[7, y - 1.6 * k], [7, y + 1.6 * k]], .18);
  },
  // long-hafted axe: crescent head on the outer side
  axe(p, y, k = 1) {
    const s = y < 0 ? -1 : 1, { c } = p;
    armHousing(p, -1.5, y - 1.8 * k, 6.2, 3.6 * k);
    p.solid(() => p.rect(4.2, y - .4 * k, 13.4, .8 * k), p.lin(0, y - .4, 0, y + .4, [[0, '#6b4a2a'], [.5, '#3b2814'], [1, '#1b1208']]), { bev: .15, line: .14 });
    const hx = 13.2, pts = [[hx, y], [hx - .6, y + s * 1.2 * k], [hx + .4, y + s * 4.2 * k], [hx + 3.2, y + s * 4.6 * k], [hx + 4.4, y + s * 2.4 * k], [hx + 3.4, y]];
    p.solid(() => p.poly(pts), p.lin(hx, y, hx, y + s * 4.6, [[0, '#4b545b'], [.6, '#9aa3aa'], [1, '#dfe5ea']]), { bev: .3 });
    c.beginPath(); c.moveTo(hx + .4, y + s * 4.2 * k); c.lineTo(hx + 3.2, y + s * 4.6 * k); c.lineTo(hx + 4.4, y + s * 2.4 * k); c.lineWidth = .3; c.strokeStyle = '#ff9b4a'; c.shadowColor = '#ff7a2a'; c.shadowBlur = 1.2; c.stroke(); c.shadowBlur = 0;
    p.solid(() => p.poly([[17.6, y - .5 * k], [19.4, y], [17.6, y + .5 * k]]), p.steel(17.6, y - .5, 19.4, y + .5), { bev: .1, line: .12 });
  },
  // jousting lance: vamplate disc and a long tapering point with a charged tip
  spear(p, y, k = 1) {
    const { c } = p;
    armHousing(p, -1.5, y - 1.8 * k, 6.2, 3.6 * k);
    p.solid(() => p.circ(5.6, y, 2.1 * k), p.darkSteel(3.6, y - 2, 7.6, y + 2), { bev: .3 });
    p.solid(() => p.poly([[6.4, y - 1.1 * k], [22, y - .25 * k], [24, y], [22, y + .25 * k], [6.4, y + 1.1 * k]]), p.steel(6, y - 1.1, 24, y + 1.1), { bev: .25, line: .15 });
    for (const bx of [9, 12]) { p.rect(bx, y - .9 * k, .4, 1.8 * k); c.fillStyle = TRIM; c.fill(); }
    const g = c.createRadialGradient(23.8, y, 0, 23.8, y, 1.4); g.addColorStop(0, '#e8fbff'); g.addColorStop(1, 'rgba(120,200,255,0)'); p.circ(23.8, y, 1.4); c.fillStyle = g; c.fill();
  },
  // a tall shield plate held out in front on the outer side
  shield(p, y, k = 1) {
    const s = y < 0 ? -1 : 1, { c } = p;
    armHousing(p, -1.5, y - 1.8 * k, 6.2, 3.6 * k);
    const x0 = 5, x1 = 10, yi = y - s * 3 * k, yo = y + s * 5.4 * k;
    const pts = [[x0, yi], [x1, yi - s * .6], [x1 + 1.4, y + s * .9 * k], [x1, yo], [x0, yo + s * .4], [x0 - .8, y + s * .9 * k]];
    p.solid(() => p.poly(pts), p.lin(x0, yi, x1, yo, [[0, '#a3abb2'], [.45, '#6c757d'], [1, '#2c3338']]), { bev: .5 });
    c.beginPath(); pts.forEach(([px, py], i) => i ? c.lineTo(px, py) : c.moveTo(px, py)); c.closePath(); c.lineWidth = .35; c.strokeStyle = TRIM; c.stroke();
    p.solid(() => p.circ(x0 + 2.2, y + s * .9 * k, 1.1 * k), p.darkSteel(x0 + 1, y, x0 + 3.4, y + 2), { bev: .2 });
    p.rivets([[x0 + .4, yi + s * .5], [x1 - .3, yi], [x0 + .4, yo - s * .3], [x1 - .3, yo - s * .4]], .17);
  },
  fist(p, y) {
    armHousing(p, -1, y - 3, 10, 6);
    p.vent(1.5, y - 2, 3, 4, 4);
    p.solid(() => p.rrect(8.6, y - 3.4, 5.4, 6.8, 1), p.darkSteel(8.6, y - 3, 14, y + 3), { bev: .5 });
    p.rivets([[9.4, y - 2.7], [13.2, y - 2.7], [9.4, y + 2.7], [13.2, y + 2.7]], .22);
    for (const f of [-2.3, 0, 2.3]) p.solid(() => p.poly([[13.6, y + f - .9], [17, y + f - .6], [18.2, y + f], [17, y + f + .6], [13.6, y + f + .9]]), p.steel(13.6, y + f - 1, 18, y + f + 1), { bev: .25, line: .16 });
    const { c } = p, g = c.createRadialGradient(16, y, .5, 16, y, 5); g.addColorStop(0, 'rgba(150,220,255,.45)'); g.addColorStop(1, 'rgba(150,220,255,0)');
    p.circ(16, y, 5); c.fillStyle = g; c.fill();
  },
  fusion(p, y, glow) {
    armHousing(p, -1, y - 3.1, 13, 6.2);
    p.vent(2, y - 2.2, 4, 4.4, 5);
    p.solid(() => p.rrect(11.5, y - 2.2, 6.5, 4.4, 1.2), p.darkSteel(11.5, y - 2, 18, y + 2));
    for (const bx of [12.6, 14.2, 15.8]) { p.rect(bx, y - 2.3, .45, 4.6); p.c.fillStyle = '#8c959c'; p.c.fill(); }
    const { c } = p, g = c.createRadialGradient(18.3, y, 0, 18.3, y, 2.3); g.addColorStop(0, '#fffbe0'); g.addColorStop(.35, glow || '#ffd27a'); g.addColorStop(1, 'rgba(0,0,0,0)');
    p.circ(18.3, y, 2.3); c.fillStyle = g; c.fill(); p.circ(18.3, y, 1.1); c.fillStyle = glow ? '#e8fbff' : '#fff6cc'; c.fill();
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
    c.lineWidth = .55; c.strokeStyle = '#11161a'; c.stroke(); c.lineWidth = .32; c.strokeStyle = TRIM; c.stroke();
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
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(-9, s * 4.8); c.lineTo(6.4, s * 4.8); c.lineTo(8, 0); c.lineWidth = .35; c.strokeStyle = TRIM; c.stroke(); p.rivetLine(-8.2, s * 4.1, 5.4, s * 4.1, 7, .2); }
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
function head(p, P, x = 5.6, s = 1, pennant = true) {
  const { c } = p;
  p.solid(() => p.poly([[x, -3.2 * s], [x + 4.2 * s, -2.3 * s], [x + 5.1 * s, 0], [x + 4.2 * s, 2.3 * s], [x, 3.2 * s]]), p.steel(x, -3, x + 4, 3), { bev: .6 });
  p.solid(() => p.poly([[x + 1.6 * s, -2.2 * s], [x + 4.1 * s, -1.4 * s], [x + 4.1 * s, 1.4 * s], [x + 1.6 * s, 2.2 * s]]), '#151a1e', { bev: .3 });
  const g = c.createLinearGradient(0, -1.2, 0, 1.2); g.addColorStop(0, '#fff3c4'); g.addColorStop(1, '#ffae3d');
  c.shadowColor = '#ffb347'; c.shadowBlur = 2; p.rect(x + 3.5 * s, -1.2 * s, .55 * s, 2.4 * s); c.fillStyle = g; c.fill(); c.shadowBlur = 0;
  // sensor antenna
  c.beginPath(); c.moveTo(x + 1, -2.6 * s); c.lineTo(x - 2.6, -4.2 * s); c.lineWidth = .18; c.strokeStyle = TRIM; c.stroke();
  p.circ(x - 2.6, -4.2 * s, .3); c.fillStyle = '#ff5a4e'; c.fill();
  // pennant tab (knights only)
  if (!pennant) return;
  const px = x + 5.2 * s;
  p.solid(() => p.poly([[px, -1 * s], [px + 3.6 * s, -1 * s], [px + 2.9 * s, 0], [px + 3.6 * s, 1 * s], [px, 1 * s]]), p.lin(px, 0, px + 3.6, 0, [[0, P.dark], [1, P.deep]]), { bev: .3 });
  p.rect(px, -1 * s, 3.6 * s, .28 * s); c.fillStyle = TRIM; c.fill();
  p.circ(px + 1.3 * s, 0, .4 * s); c.fillStyle = 'rgba(230,225,210,.8)'; c.fill();
}


// a straight armoured limb segment between two points
function seg(p, x0, y0, x1, y1, w, fill) {
  const a = Math.atan2(y1 - y0, x1 - x0), nx = -Math.sin(a) * w / 2, ny = Math.cos(a) * w / 2;
  p.solid(() => p.poly([[x0 + nx, y0 + ny], [x1 + nx * .8, y1 + ny * .8], [x1 - nx * .8, y1 - ny * .8], [x0 - nx, y0 - ny]]), fill || p.darkSteel(x0, y0, x1, y1), { bev: .35 });
}
function joint(p, x, y, r) {
  p.solid(() => p.circ(x, y, r), p.steel(x - r, y - r, x + r, y + r), { bev: .35 });
  p.circ(x, y, r * .42); p.c.fillStyle = '#1b1f23'; p.c.fill();
  p.rivets([[x + r * .7, y], [x - r * .7, y], [x, y + r * .7], [x, y - r * .7]], .15);
}
// digitigrade leg seen from above: thigh forward, shin swept back, clawed foot
function dleg(p, P, side, k = 1) {
  const s = side, hip = [-2 * k, 4 * s * k], knee = [3 * k, 8.4 * s * k], ankle = [-6.5 * k, 10 * s * k], foot = [-4.4 * k, 10.2 * s * k];
  seg(p, ...hip, ...knee, 2.6 * k);
  seg(p, ...knee, ...ankle, 2 * k);
  const { c } = p; c.lineCap = 'round';
  c.beginPath(); c.moveTo(knee[0] - .6, knee[1] - s * .9 * k); c.lineTo(ankle[0] + .8, ankle[1] - s * .9 * k); c.lineWidth = .45 * k; c.strokeStyle = '#1a1f23'; c.stroke(); c.lineWidth = .18 * k; c.strokeStyle = '#d5dce1'; c.stroke();
  // shin armour in faction paint
  const gx = (knee[0] + ankle[0]) / 2, gy = (knee[1] + ankle[1]) / 2;
  p.solid(() => p.poly([[gx + 2.6 * k, gy - 1.2 * k * s], [gx - 2.6 * k, gy - .4 * k * s], [gx - 2.4 * k, gy + 1.5 * k * s], [gx + 2.8 * k, gy + .7 * k * s]]), p.lin(gx - 2, gy - 2, gx + 2, gy + 2, [[0, P.lite], [.5, P.base], [1, P.dark]]), { bev: .4 });
  p.rivetLine(gx - 1.8 * k, gy - .2 * k * s, gx + 2 * k, gy - .8 * k * s, 3, .15 * k);
  joint(p, ...knee, 1.5 * k); joint(p, ...ankle, 1.1 * k);
  // foot with three forward claws and a rear spur
  p.solid(() => p.rrect(foot[0] - 1.8 * k, foot[1] - 1.4 * k, 3.6 * k, 2.8 * k, .5), p.darkSteel(foot[0] - 2, foot[1] - 2, foot[0] + 2, foot[1] + 2));
  for (const t of [-1, 0, 1]) p.solid(() => p.poly([[foot[0] + 1.6 * k, foot[1] + (t - .4) * k], [foot[0] + 4 * k, foot[1] + (t * 1.3 - .12) * k], [foot[0] + 4.4 * k, foot[1] + t * 1.35 * k], [foot[0] + 1.6 * k, foot[1] + (t + .4) * k]]), p.steel(foot[0], foot[1] - 1, foot[0] + 4, foot[1] + 1), { bev: .2, line: .14 });
  p.solid(() => p.poly([[foot[0] - 1.8 * k, foot[1] - .45 * k], [foot[0] - 3.4 * k, foot[1]], [foot[0] - 1.8 * k, foot[1] + .45 * k]]), '#3a4248', { bev: .2 });
}
function trimLine(c, pts, w = .4) { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.lineWidth = w + .22; c.strokeStyle = '#11161a'; c.stroke(); c.lineWidth = w; c.strokeStyle = TRIM; c.stroke(); }

// Jackal Hunter-Frame: light scout titan, long hunched body, head thrust forward
function drawHunter(p, P, rng) {
  const { c } = p;
  dleg(p, P, 1, 1.35); dleg(p, P, -1, 1.35);
  p.solid(() => p.circ(-1, 0, 4.2), p.steel(-5, -4, 3, 4), { bev: .8 });
  const fit = P.fit || {};
  armDraw(p, fit.right || 'heavy_rotary', 7.6, .85);
  armDraw(p, fit.left || 'arc_lance', -7.6, .85);
  const paintFill = (x0, y0, x1, y1) => p.lin(x0, y0, x1, y1, [[0, P.lite], [.55, P.base], [1, P.dark]]);
  // rear engine block
  p.solid(() => p.rrect(-13, -3.4, 5, 6.8, .8), p.darkSteel(-13, -3, -8, 3), { bev: .5 });
  p.vent(-12.4, -2.6, 2.4, 5.2, 6);
  for (const sy of [-1, 1]) { p.circ(-13.4, sy * 2.2, .7); c.fillStyle = '#050505'; c.fill(); p.circ(-13.4, sy * 2.2, .4); c.fillStyle = 'rgba(255,120,40,.6)'; c.fill(); }
  // shoulder cowls
  for (const s of [-1, 1]) {
    const pts = [[3.6, 4.2], [1.6, 8.6], [-3.8, 9], [-6.2, 6.2], [-6.2, 4.2]].map(([x, y]) => [x, y * s]);
    p.solid(() => p.poly(pts), paintFill(-6, s * 4, 3, s * 10), { bev: .9 });
    trimLine(c, pts.slice(0, 4));
    p.rivetLine(-5.6, s * 5.2, 2.4, s * 5.2, 5, .18);
    p.grime(() => p.poly(pts), rng, .7);
  }
  // hunched spine: tapering wedge leaning forward
  const hull = [[7.5, -2.6], [2.5, -4.6], [-9.2, -3.8], [-9.2, 3.8], [2.5, 4.6], [7.5, 2.6]];
  p.solid(() => p.poly(hull), paintFill(-9, -4, 7, 4), { bev: 1 });
  p.grime(() => p.poly(hull), rng, .8);
  // dorsal ridge plates
  for (let i = 0; i < 4; i++) { const x = -8 + i * 3.6; p.solid(() => p.poly([[x + 3, -1.1], [x, -1.6], [x, 1.6], [x + 3, 1.1]]), p.steel(x, -1.5, x + 3, 1.5), { bev: .4, line: .16 }); p.rivets([[x + .5, -1.1], [x + .5, 1.1]], .16); }
  trimLine(c, [[-9.2, -3.8], [2.5, -4.6], [7.5, -2.6]], .32); trimLine(c, [[-9.2, 3.8], [2.5, 4.6], [7.5, 2.6]], .32);
  p.cable([[-6, -3.6], [-5, -5.6], [-3.5, -6.2], [-1.5, -6.6]], .6); p.cable([[-6, 3.6], [-5, 5.6], [-3.5, 6.2], [-1.5, 6.6]], .6);
  // long low cockpit thrust forward
  p.solid(() => p.poly([[6.4, -2.2], [12.4, -1.7], [14.6, 0], [12.4, 1.7], [6.4, 2.2]]), p.steel(6, -2, 14, 2), { bev: .5 });
  p.solid(() => p.poly([[9, -1.4], [12.6, -1], [13.6, 0], [12.6, 1], [9, 1.4]]), '#151a1e', { bev: .25 });
  const g = c.createLinearGradient(0, -1, 0, 1); g.addColorStop(0, '#fff3c4'); g.addColorStop(1, '#ffae3d');
  c.shadowColor = '#ffb347'; c.shadowBlur = 2;
  for (const sy of [-.55, .55]) { p.rect(12.2, sy - .28, 1, .56); c.fillStyle = g; c.fill(); }
  c.shadowBlur = 0;
  c.beginPath(); c.moveTo(7, -2); c.lineTo(3.4, -5.4); c.lineWidth = .16; c.strokeStyle = TRIM; c.stroke(); p.circ(3.4, -5.4, .28); c.fillStyle = '#ff5a4e'; c.fill();
  p.holes([[-4.6, -8.4], [0, 7.6], [-6.8, 2]]);
}

// Warden Battle-Frame: mid battle titan, broad armoured hull, carapace turret
function drawBattle(p, P, rng) {
  const { c } = p;
  leg(p, P, -8.6, 10, 1, true); leg(p, P, 7.6, -10, -1, true);
  p.solid(() => p.circ(0, 0, 5.4), p.steel(-5, -5, 5, 5), { bev: 1 });
  const fit = P.fit || {};
  armDraw(p, fit.left || 'heavy_arc_lance', -11.2, 1.3);
  armDraw(p, fit.right || 'heavy_rotary', 11.2, 1.25);
  const paintFill = (x0, y0, x1, y1) => p.lin(x0, y0, x1, y1, [[0, P.lite], [.55, P.base], [1, P.dark]]);
  // squared shoulder blocks
  for (const s of [-1, 1]) {
    const pts = [[5, 6.5], [4, 12.6], [-6, 13.4], [-8.4, 10.6], [-8.4, 6.5]].map(([x, y]) => [x, y * s]);
    p.solid(() => p.poly(pts), paintFill(-8, s * 6, 5, s * 13), { bev: 1 });
    trimLine(c, pts.slice(0, 4), .45);
    p.rivetLine(-7.4, s * 7.4, 4, s * 7.4, 6, .2); p.rivetLine(-5.4, s * 12.5, 3.4, s * 11.9, 5, .2);
    c.save(); p.poly(pts); c.clip();
    for (let i = 0; i < 5; i++) { const x = -7 + i * 1.4; c.beginPath(); c.moveTo(x, s * 13.6); c.lineTo(x + .7, s * 13.6); c.lineTo(x + 2.4, s * 10.4); c.lineTo(x + 1.7, s * 10.4); c.closePath(); c.fillStyle = i % 2 ? 'rgba(20,20,20,.65)' : 'rgba(230,225,210,.55)'; c.fill(); }
    c.restore();
    p.grime(() => p.poly(pts), rng, .8);
  }
  // broad hull with a forward prow
  const hull = [[9.4, 0], [7.4, -6.8], [-10.4, -7.2], [-12, -4], [-12, 4], [-10.4, 7.2], [7.4, 6.8]];
  p.solid(() => p.poly(hull), paintFill(-12, -7, 9, 7), { bev: 1.2 });
  p.grime(() => p.poly(hull), rng, 1);
  trimLine(c, [[-10.4, -7.2], [7.4, -6.8], [9.4, 0], [7.4, 6.8], [-10.4, 7.2]], .4);
  p.rivetLine(-9.6, -6.3, 6.6, -6, 8, .2); p.rivetLine(-9.6, 6.3, 6.6, 6, 8, .2);
  c.lineWidth = .12; c.strokeStyle = 'rgba(0,0,0,.55)'; for (const x of [-7, -2.4, 3]) { c.beginPath(); c.moveTo(x, -6.8); c.lineTo(x, 6.8); c.stroke(); }
  // rear reactor vents and exhausts
  p.vent(-11.4, -5.2, 2.6, 3.6, 5); p.vent(-11.4, 1.6, 2.6, 3.6, 5);
  for (const sy of [-1, 1]) {
    const g = c.createRadialGradient(-14, sy * 2.8, 0, -14, sy * 2.8, 4); g.addColorStop(0, 'rgba(10,10,10,.6)'); g.addColorStop(1, 'rgba(10,10,10,0)'); c.fillStyle = g; c.fillRect(-18, sy * 2.8 - 4, 8, 8);
    p.solid(() => p.rrect(-14.2, sy * 2.8 - 1.4, 2.8, 2.8, .6), p.darkSteel(-14, sy * 2.8 - 1, -11, sy * 2.8 + 1));
    p.circ(-12.8, sy * 2.8, .8); c.fillStyle = '#050505'; c.fill(); p.circ(-12.8, sy * 2.8, .45); c.fillStyle = 'rgba(255,120,40,.55)'; c.fill();
  }
  // carapace turret: armoured ring with twin long barrels (or the fitted alternative)
  const top = vis(fit.top) || 'las_turret';
  p.solid(() => p.circ(-3.4, 0, 4.4), p.darkSteel(-7, -4, 1, 4), { bev: .8 });
  p.rivets([...Array(8)].map((_, i) => [-3.4 + Math.cos(i / 8 * 6.283) * 3.8, Math.sin(i / 8 * 6.283) * 3.8]), .2);
  if (top === 'las_turret') for (const sy of [-1.2, 1.2]) p.barrel(-1, sy, 10.8, .55, { bands: [1.4, 6.5] });
  else if (top === 'flak_battery') for (const sy of [-1.5, -.5, .5, 1.5]) p.barrel(-1, sy, 6, .3, { bands: [1.2] });
  else { c.save(); c.translate(1.8, 0); spine(p, P, { rack: 9 }); c.restore(); }
  p.solid(() => p.poly([[-6.6, -3], [-.4, -3.2], [1.6, 0], [-.4, 3.2], [-6.6, 3]]), paintFill(-6, -3, 1, 3), { bev: .6 });
  p.vent(-5.8, -1.6, 2.6, 3.2, 4);
  trimLine(c, [[-6.6, -3], [-.4, -3.2], [1.6, 0], [-.4, 3.2], [-6.6, 3]], .28);
  p.cable([[-9, -5], [-8, -8], [-6, -9], [-3, -9.6]], .85); p.cable([[-9, 5], [-8, 8], [-6, 9], [-3, 9.6]], .85);
  head(p, P, 8.6, 1.15, false);
  p.holes([[-8.4, -5.6], [2.6, 5], [-5.4, 11], [1.4, -11.6]]);
  shoulderDraw(p, fit.lp, -1.6, -10); shoulderDraw(p, fit.rp, -1.6, 10);
}

// Citadel Siege-Frame: squat, broad artillery titan with a huge spine-mounted bombard
function drawSiege(p, P, rng) {
  const { c } = p, fit = P.fit || {};
  leg(p, P, -10, 11.5, 1, true); leg(p, P, 8.4, -11.5, -1, true);
  p.solid(() => p.circ(0, 0, 6.4), p.steel(-6, -6, 6, 6), { bev: 1 });
  armDraw(p, fit.left || 'plasma_scourge', -12.4, 1.35);
  armDraw(p, fit.right || 'heavy_rotary', 12.2, 1.35);
  const paintFill = (x0, y0, x1, y1) => p.lin(x0, y0, x1, y1, [[0, P.lite], [.55, P.base], [1, P.dark]]);
  // wide, low hull: an octagonal fortress block
  const hull = [[8.6, -4.2], [6.4, -9.6], [-6, -10.6], [-13, -7.4], [-13, 7.4], [-6, 10.6], [6.4, 9.6], [8.6, 4.2]];
  p.solid(() => p.poly(hull), paintFill(-13, -10, 8, 10), { bev: 1.3 });
  p.grime(() => p.poly(hull), rng, 1.1);
  trimLine(c, hull.concat([hull[0]]), .42);
  p.rivetLine(-12, -6.6, -12, 6.6, 7, .22); p.rivetLine(-5.4, -9.7, 5.8, -8.9, 7, .2); p.rivetLine(-5.4, 9.7, 5.8, 8.9, 7, .2);
  // stepped shoulder bastions
  for (const s of [-1, 1]) {
    const pts = [[5, s * 7.4], [3.6, s * 13.6], [-7.4, s * 14.2], [-10, s * 10.4], [-8, s * 7.4]];
    p.solid(() => p.poly(pts), paintFill(-10, s * 7, 5, s * 14), { bev: 1 });
    const inner = [[3, s * 9], [2.2, s * 12.4], [-6.6, s * 12.8], [-8.2, s * 10.4], [-6.6, s * 9]];
    p.solid(() => p.poly(inner), p.lin(-6, s * 9, 3, s * 13, [[0, P.base], [1, P.deep]]), { bev: .6 });
    trimLine(c, pts.slice(0, 4), .45);
    p.rivetLine(-6, s * 13.6, 2.6, s * 13.1, 5, .2);
    p.grime(() => p.poly(pts), rng, .8);
  }
  // rear buttress plates and exhausts
  for (const sy of [-1, 1]) {
    const g = c.createRadialGradient(-15, sy * 4.4, 0, -15, sy * 4.4, 4.5); g.addColorStop(0, 'rgba(10,10,10,.6)'); g.addColorStop(1, 'rgba(10,10,10,0)'); c.fillStyle = g; c.fillRect(-20, sy * 4.4 - 5, 10, 10);
    p.solid(() => p.rrect(-15.6, sy * 4.4 - 1.6, 3.2, 3.2, .6), p.darkSteel(-15, sy * 4.4 - 1, -12, sy * 4.4 + 1));
    p.circ(-14, sy * 4.4, .9); c.fillStyle = '#050505'; c.fill(); p.circ(-14, sy * 4.4, .5); c.fillStyle = 'rgba(255,120,40,.55)'; c.fill();
  }
  head(p, P, 8, 1.2, false);
  // the bombard: breech block at the rear, recoil sleeve, long barrel over the head
  const top = vis(fit.top) || 'grand_bombard';
  if (top === 'grand_bombard') {
    p.solid(() => p.rrect(-12, -3.6, 9, 7.2, .8), p.darkSteel(-12, -3, -3, 3), { bev: .7 });
    p.vent(-11, -2.4, 3, 4.8, 6); p.rivets([[-11.4, -3], [-3.6, -3], [-11.4, 3], [-3.6, 3]], .22);
    p.solid(() => p.rrect(-4, -2.4, 7.6, 4.8, .6), p.steel(-4, -2.4, -4, 2.4), { bev: .5 });
    p.barrel(3.4, 0, 15.4, 1.35, { bands: [1, 5, 10] });
    p.solid(() => p.rrect(17.6, -2, 2.2, 4, .5), p.steel(17.6, -2, 17.6, 2), { bev: .3 });
    for (const sy of [-1, 1]) { p.rect(18, sy * 1.1 - .22, 1.4, .44); c.fillStyle = '#07090a'; c.fill(); }
    p.cable([[-6, -3.6], [-3, -5], [0, -4.4], [2.6, -2.6]], .8); p.cable([[-6, 3.6], [-3, 5], [0, 4.4], [2.6, 2.6]], .8);
  } else { c.save(); c.translate(-1.6, 0); spine(p, P, { rack: 9 }); c.restore(); }
  shoulderDraw(p, fit.lp, -2.4, -10.8); shoulderDraw(p, fit.rp, -2.4, 10.8);
  p.holes([[-9.6, -4.8], [4, 7.6], [-4, -12.6], [1.6, 11.6]]);
}

function drawStrider(c, cls, P) {
  const p = painter(c); p.c = c;
  { const g0 = p.grime; let slot = 0; p.grime = (build, rng, amt) => { deco(p, P, build, slot++); g0(build, rng, amt); }; }
  const rng = p.seedRng({ strider_l: 11, strider_m: 23, strider_r: 37, warframe: 51, huntframe: 63, battleframe: 77, siegeframe: 89, strider_a: 97, ascendframe: 103 }[cls] || 7);
  if (cls === 'siegeframe') return drawSiege(p, P, rng);
  if (cls === 'warframe') return drawWarframe(p, P, rng);
  if (cls === 'huntframe') return drawHunter(p, P, rng);
  if (cls === 'battleframe') return drawBattle(p, P, rng);
  if (cls === 'ascendframe') return drawAscendant(p, P, rng);
  const hound = cls === 'strider_a', light = cls === 'strider_l' || hound, s = hound ? .78 : light ? .86 : 1;
  c.save(); c.scale(s, s);
  leg(p, P, -8.4, 8.6, 1); leg(p, P, 7.4, -8.6, -1);
  p.solid(() => p.circ(0, 0, 4.4), p.steel(-4, -4, 4, 4), { bev: .8 });
  p.rivets([[0, -3.6], [0, 3.6], [-3.6, 0], [3.4, 0]], .24);
  const fit = P.fit || {};
  armDraw(p, fit.right || (hound ? 'flame_projector' : light ? 'twin_autocannon' : 'rotary_cannon'), light ? 7 : 8.6, 1);
  armDraw(p, fit.left || (hound ? 'piston_spike' : light ? 'shock_blade' : 'siege_cannon'), light ? -7 : -8.8, 1);
  carapace(p, P, { heavy: !light }, rng);
  const top = vis(fit.top) || (cls === 'strider_r' ? 'missile_rack' : 'stubbers');
  spine(p, P, { rack: top === 'missile_rack' ? 6 : 0 });
  if (top === 'light_las') { p.solid(() => p.circ(-2.6, 0, 1.9), p.darkSteel(-4, -2, -1, 2), { bev: .3 }); p.barrel(-1.2, -.55, 6, .3); p.barrel(-1.2, .55, 6, .3); }
  if (top === 'flak_pod') { p.solid(() => p.circ(-2.6, 0, 1.9), p.darkSteel(-4, -2, -1, 2), { bev: .3 }); for (const b of [-.9, -.3, .3, .9]) p.barrel(-1.4, b, 3.6, .2); }
  head(p, P);
  if (hound) { // wedge-shaped ram plate across the front, with a hazard stripe
    const ram = [[9.2, 0], [7.4, -4.6], [5.6, -5.2], [6.6, 0], [5.6, 5.2], [7.4, 4.6]];
    p.solid(() => p.poly(ram), p.lin(5.6, -5, 9, 5, [[0, P.lite], [.6, P.base], [1, P.deep]]), { bev: .4 });
    p.c.save(); p.poly(ram); p.c.clip(); for (let i = -6; i < 6; i += 1.4) { p.c.beginPath(); p.c.moveTo(5, i); p.c.lineTo(10, i + 2.4); p.c.lineWidth = .5; p.c.strokeStyle = 'rgba(230,200,60,.45)'; p.c.stroke(); } p.c.restore();
    p.rivets([[7.2, -3.6], [7.2, 3.6], [8.2, 0]], .22);
  }
  p.holes(light ? [[-3.5, -7.4], [1.4, 6.6]] : [[-4.6, -9.8], [-1.2, 8.2], [2.8, -3.6]]);
  c.restore();
}
// Monarch Ascendant-Frame: a warframe hull carrying a stepped bastion tower on its back
function drawAscendant(p, P, rng) {
  const { c } = p;
  c.save(); c.scale(.92, .92); drawWarframe(p, P, rng); c.restore();
  const tier = (w, h, x0, col) => { p.solid(() => p.rrect(x0 - w / 2, -h / 2, w, h, .5), col, { bev: .5 }); };
  tier(14, 13, -4.4, p.lin(-11, -6, 2, 6, [[0, P.lite], [.5, P.base], [1, P.deep]]));
  // crenellations around the lower tier
  for (let i = 0; i < 6; i++) for (const sd of [-1, 1]) { p.solid(() => p.rect(-10.6 + i * 2.3, sd * 6.5 - (sd > 0 ? 1 : 0), 1.3, 1), P.dark, { bev: .15 }); }
  tier(9.2, 8.6, -4.8, p.lin(-9, -4, -1, 4, [[0, P.base], [1, P.dark]]));
  p.rivetLine(-9, -4, -.6, -4, 8, .12); p.rivetLine(-9, 4, -.6, 4, 8, .12);
  tier(4.6, 4.6, -5, p.steel(-7.3, -2.3, -2.7, 2.3));
  // command spire and antenna
  p.solid(() => p.circ(-5, 0, 1.4), p.darkSteel(-6.4, -1.4, -3.6, 1.4), { bev: .3 });
  c.lineWidth = .3; c.strokeStyle = '#1a1e21'; c.beginPath(); c.moveTo(-5, 0); c.lineTo(-13.5, -2.4); c.stroke();
  c.beginPath(); c.arc(-13.5, -2.4, .45, 0, 6.29); c.fillStyle = '#ff5a3c'; c.fill();
  // four corner turrets with twin las barrels
  for (const [x, y] of [[1.4, -5.2], [1.4, 5.2], [-10.2, -5.2], [-10.2, 5.2]]) {
    p.solid(() => p.circ(x, y, 1.5), p.darkSteel(x - 1.5, y - 1.5, x + 1.5, y + 1.5), { bev: .3 });
    p.barrel(x + .6, y - .45, 3.2, .22); p.barrel(x + .6, y + .45, 3.2, .22);
  }
  // banner strips hanging from the tower's front
  for (const y of [-2.6, 2.6]) { p.solid(() => p.poly([[2.6, y - .9], [6.4, y - .7], [7, y], [6.4, y + .7], [2.6, y + .9]]), P.sec || P.dark, { bev: .15 }); c.fillStyle = TRIM; p.circ(4.6, y, .45); c.fill(); }
  p.grime(() => p.rrect(-11.4, -6.5, 14, 13, .5), rng, .6);
}
function drawWarframe(p, P, rng) {
  const { c } = p;
  leg(p, P, -9.5, 10.5, 1, true); leg(p, P, 8.2, -10.5, -1, true);
  p.solid(() => p.circ(0, 0, 6), p.steel(-6, -6, 6, 6), { bev: 1 });
  const fit = P.fit || {};
  armDraw(p, fit.left || 'fusion_cannon', -11.6, 1.35);
  armDraw(p, fit.right || 'twin_heavy_rotary', 11.4, 1.35);
  const hull = [[8, 0], [7, -5.5], [3.5, -9], [-3, -10], [-9, -8], [-11, -3], [-11, 3], [-9, 8], [-3, 10], [3.5, 9], [7, 5.5]];
  const fill = p.lin(-8, -10, 6, 10, [[0, P.lite], [.5, P.base], [1, P.dark]]);
  p.solid(() => p.poly(hull), fill, { bev: 1.2 });
  p.grime(() => p.poly(hull), rng, 1);
  // rounded, domed shoulder pauldrons with layered rim bands
  for (const s of [-1, 1]) {
    const cx = -1.6, cy = s * 12.2;
    const dome = () => { c.beginPath(); c.ellipse(cx, cy, 6.6, 4.6, 0, 0, 6.2832); };
    const g = c.createRadialGradient(cx - 1.6, cy - s * 1.4, .4, cx, cy, 7);
    g.addColorStop(0, P.lite); g.addColorStop(.55, P.base); g.addColorStop(1, P.deep);
    p.solid(dome, g, { bev: 1.1 });
    // inner raised band
    const band = () => { c.beginPath(); c.ellipse(cx + .3, cy - s * .2, 4.6, 3, 0, 0, 6.2832); };
    c.save(); band(); c.lineWidth = .5; c.strokeStyle = 'rgba(0,0,0,.45)'; c.stroke(); c.restore();
    c.save(); c.translate(-.15, -.15); band(); c.lineWidth = .25; c.strokeStyle = 'rgba(255,255,255,.35)'; c.stroke(); c.restore();
    // outer trim rim and rivets round the edge
    dome(); c.lineWidth = .6; c.strokeStyle = '#11161a'; c.stroke(); dome(); c.lineWidth = .36; c.strokeStyle = TRIM; c.stroke();
    p.rivets([...Array(10)].map((_, i) => { const a = i / 10 * 6.2832; return [cx + Math.cos(a) * 5.7, cy + Math.sin(a) * 3.8]; }), .2);
    // hazard chevrons on the outer half
    c.save(); dome(); c.clip();
    for (let i = 0; i < 5; i++) { const x = -6.6 + i * 1.5; c.beginPath(); c.moveTo(x, s * 17); c.lineTo(x + .7, s * 17); c.lineTo(x + 2.5, s * 14.6); c.lineTo(x + 1.8, s * 14.6); c.closePath(); c.fillStyle = i % 2 ? 'rgba(20,20,20,.6)' : 'rgba(230,225,210,.5)'; c.fill(); }
    c.restore();
    // central boss
    p.solid(() => p.circ(cx + .4, cy - s * .2, 1.1), p.steel(cx - .7, cy - 1.3, cx + 1.5, cy + .9), { bev: .3 });
    p.grime(dome, rng, .7);
  }
  shoulderDraw(p, fit.lp, -1.2, -12.2); shoulderDraw(p, fit.rp, -1.2, 12.2);
  // collar trim and cowl
  c.beginPath(); hull.slice(0, 4).forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.lineWidth = .45; c.strokeStyle = TRIM; c.stroke();
  c.beginPath(); hull.slice(7).concat([hull[0]]).forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke();
  p.solid(() => p.poly([[6.5, -4], [-2, -6.4], [-2, 6.4], [6.5, 4]]), p.steel(-2, -6, 6, 6), { bev: .8 });
  p.vent(-1.2, -3.4, 3, 6.8, 7);
  p.rivetLine(-1.6, -5.6, 5.8, -3.6, 5, .2); p.rivetLine(-1.6, 5.6, 5.8, 3.6, 5, .2);
  p.cable([[-3, -6.4], [-.5, -7.4], [2, -7.6], [4.4, -7.4]], .9); p.cable([[-3, 6.4], [-.5, 7.4], [2, 7.6], [4.4, 7.4]], .9);
  const top = vis(fit.top) || 'apex_missiles';
  if (top === 'apex_missiles') { c.save(); c.translate(-2.4, 0); spine(p, P, { rack: 9 }); c.restore(); }
  else if (top === 'flak_battery') for (const sy of [-3, 3]) { p.solid(() => p.circ(-6, sy, 2.3), p.darkSteel(-8, sy - 2, -4, sy + 2), { bev: .4 }); for (const b of [-.9, -.3, .3, .9]) p.barrel(-5, sy + b, 4.2, .24); p.rivets([[-7.4, sy], [-6, sy - 1.6], [-6, sy + 1.6]], .17); }
  else { p.solid(() => p.rrect(-10.5, -2.6, 7, 5.2, .6), p.darkSteel(-10, -2, -3, 2), { bev: .5 }); p.vent(-9.8, -1.8, 2.6, 3.6, 5); }
  for (const s of [-1, 1]) { p.solid(() => p.rrect(-13.4, s * 2 - 1.3, 2.6, 2.6, .5), p.darkSteel(-13, s * 2 - 1, -11, s * 2 + 1)); p.circ(-12.1, s * 2, .7); c.fillStyle = '#050505'; c.fill(); }
  head(p, P, 6.4, 1.1, false);
  if (top === 'spinal_lance') { p.barrel(-4, 0, 21, .85, { bands: [2, 7, 12, 17] }); const g = c.createRadialGradient(17, 0, 0, 17, 0, 1.8); g.addColorStop(0, '#e8fbff'); g.addColorStop(.4, '#7fd7ff'); g.addColorStop(1, 'rgba(60,160,255,0)'); p.circ(17, 0, 1.8); c.fillStyle = g; c.fill(); }
  p.holes([[-6, -6.6], [2, 7.2], [-8.6, 2.2], [4.2, -7]]);
}


// ---------- tanks (original designs) ----------
// Frame -20..20, facing +x. Hull spans about -14..14 by -9..9; turret parts are drawn on their
// own canvas around the turret ring so the battle map can turn them separately.
// look: std (battle tank), td (casemate destroyer), heavy (super-heavy), msl (missile carrier)
function tankTracks(p, P, L, W, rng) {
  const { c } = p;
  for (const s of [-1, 1]) {
    const y0 = s > 0 ? W - 3.2 : -W;
    p.solid(() => p.rrect(-L, y0, 2 * L, 3.2, 1.2), '#1b1f23', { bev: .4 });
    c.save(); p.rrect(-L, y0, 2 * L, 3.2, 1.2); c.clip();
    for (let x = -L + .4; x < L; x += 1.1) { p.rect(x, y0, .55, 3.2); c.fillStyle = '#3a4248'; c.fill(); p.rect(x + .1, y0 + .3, .25, 2.6); c.fillStyle = '#596269'; c.fill(); }
    p.rect(-L, y0 + 1.35, 2 * L, .5); c.fillStyle = 'rgba(0,0,0,.35)'; c.fill();
    c.restore();
    // mud on the tracks
    for (let i = 0; i < 6; i++) { p.circ(-L + rng() * 2 * L, y0 + rng() * 3.2, .4 + rng() * .7); c.fillStyle = 'rgba(70,56,40,.35)'; c.fill(); }
  }
}
function tankHull(p, P, look, rng) {
  const { c } = p, fill = (y0, y1) => p.lin(-6, y0, 4, y1, [[0, P.lite], [.55, P.base], [1, P.dark]]);
  const L = look === 'super' ? 16.4 : look === 'heavy' ? 14.5 : look === 'msl' ? 13 : look === 'assault' ? 14 : 13.6, W = look === 'super' ? 10.6 : look === 'heavy' || look === 'assault' ? 9.6 : 8.6;
  tankTracks(p, P, L, W, rng);
  // side skirts
  for (const s of [-1, 1]) {
    const y = s > 0 ? W - 3.6 : -W - .2, pts = [[-L + 1.4, y], [L - 1.6, y], [L - .4, y + 1.9], [-L + .2, y + 1.9]];
    if (look !== 'msl') { p.solid(() => p.rect(-L + 1, y, 2 * L - 2.4, 1.4), fill(y, y + 1.4), { bev: .4 }); p.rivetLine(-L + 2, y + .7, L - 3, y + .7, 9, .16); c.lineWidth = .25; c.strokeStyle = TRIM; c.beginPath(); c.moveTo(-L + 1, s > 0 ? y + 1.4 : y); c.lineTo(L - 1.4, s > 0 ? y + 1.4 : y); c.stroke(); }
  }
  // hull deck
  const hw = W - 2.4, hull = look === 'td'
    ? [[-L + .6, -hw], [L - 3.4, -hw], [L, -hw + 2.2], [L, hw - 2.2], [L - 3.4, hw], [-L + .6, hw]]
    : [[-L + .6, -hw], [L - 2.4, -hw], [L - .2, -hw + 1.6], [L - .2, hw - 1.6], [L - 2.4, hw], [-L + .6, hw]];
  p.solid(() => p.poly(hull), fill(-hw, hw), { bev: 1 });
  p.grime(() => p.poly(hull), rng, .6);
  // glacis plate and driver's hatch
  p.solid(() => p.poly([[L - 4.6, -hw + .8], [L - 1, -hw + 2], [L - 1, hw - 2], [L - 4.6, hw - .8]]), p.lin(L - 5, 0, L, 0, [[0, P.base], [1, P.lite]]), { bev: .5 });
  p.solid(() => p.rrect(L - 4, -hw + 1.2, 2, 1.8, .4), p.darkSteel(L - 4, -hw, L - 2, -hw + 3), { bev: .3 });
  p.rect(L - 3.7, -hw + 1.8, 1.4, .3); c.fillStyle = '#9fd8e8'; c.fill();
  // engine deck: grilles and exhausts
  p.vent(-L + 1.4, -hw + 1.2, 3.4, hw * 2 - 2.4, 7);
  for (const s of [-1, 1]) { const g = c.createRadialGradient(-L - .5, s * (hw - 1.4), 0, -L - .5, s * (hw - 1.4), 3.4); g.addColorStop(0, 'rgba(10,10,10,.55)'); g.addColorStop(1, 'rgba(10,10,10,0)'); c.fillStyle = g; c.fillRect(-L - 4, s * (hw - 1.4) - 3.4, 6, 6.8); p.solid(() => p.rrect(-L - .4, s * (hw - 1.4) - .6, 1.6, 1.2, .3), p.steel(-L, 0, -L + 1, 0), { bev: .2 }); }
  // stowage: tow cable, toolboxes, spare track
  p.cable([[-L + 5.2, -hw + .7], [-4, -hw - .3], [2, -hw - .1], [L - 5.4, -hw + .7]], .45);
  p.solid(() => p.rect(-L + 5.6, hw - 2.2, 3, 1.4), p.darkSteel(-L + 5, hw - 2, -L + 9, hw), { bev: .3 });
  for (let i = 0; i < 3; i++) p.solid(() => p.rect(-1.6 + i * 1.3, hw - 1.9, 1.1, 1.3), '#2a2f33', { bev: .2, line: .1 });
  // panel seams
  c.lineWidth = .12; c.strokeStyle = 'rgba(0,0,0,.5)';
  for (const x of [-L + 5.2, -L * .2, L * .35]) { c.beginPath(); c.moveTo(x, -hw + .3); c.lineTo(x, hw - .3); c.stroke(); }
  p.rivetLine(-L + 1.4, -hw + .5, L - 3, -hw + .5, 12, .15); p.rivetLine(-L + 1.4, hw - .5, L - 3, hw - .5, 12, .15);
  // trim edge
  c.lineWidth = .3; c.strokeStyle = TRIM; p.poly(hull); c.stroke();
  // headlights
  for (const s of [-1, 1]) { p.circ(L - .6, s * (hw - 1.1), .45); c.fillStyle = '#e9e3c2'; c.fill(); }
  p.holes([[-L * .5, -hw * .55], [L * .2, hw * .6]]);
  if (look === 'super') for (const s of [-1, 1]) { // side sponsons with forward guns
    const y = s * (W + .2);
    p.barrel(2, y, 8.5, .45, { bands: [2] });
    p.solid(() => p.rrect(-3, y - 1.8, 6, 3.6, .8), fill(y - 2, y + 2), { bev: .5 }); p.rivets([[-2.2, y - 1.1], [2.2, y - 1.1], [-2.2, y + 1.1], [2.2, y + 1.1]], .15);
  }
  if (look === 'flame') for (const s of [-1, 1]) { // fuel tanks on the engine deck
    p.solid(() => p.rrect(-L + 1.2, s * 2.4 - 1.5, 5, 3, 1.4), p.lin(0, s * 2.4 - 1.5, 0, s * 2.4 + 1.5, [[0, '#c9a24a'], [.5, '#7a5a1e'], [1, '#3a2a0c']]), { bev: .4 });
    p.rect(-L + 2, s * 2.4 - .2, 3.4, .4); c.fillStyle = 'rgba(0,0,0,.4)'; c.fill();
  }
  return { L, hw };
}
function tankTop(p, P, look, rng) { // turret or casemate, centred on the turret ring at 0,0
  const { c } = p, fill = (y0, y1) => p.lin(-5, y0, 4, y1, [[0, P.lite], [.55, P.base], [1, P.dark]]);
  if (look === 'td') { // fixed casemate: long gun with a mantlet
    p.barrel(4, 0, 18, .7, { bands: [3, 9] });
    p.solid(() => p.rrect(20.4, -1, 2, 2, .3), p.darkSteel(20, -1, 22, 1), { bev: .2 }); for (const s of [-1, 1]) { p.rect(20.6, s * .9 - .15, 1.6, .3); c.fillStyle = '#050607'; c.fill(); }
    const cm = [[-6.4, -5.4], [3.4, -5], [6.4, -2], [6.4, 2], [3.4, 5], [-6.4, 5.4]];
    p.solid(() => p.poly(cm), fill(-5, 5), { bev: .9 }); p.grime(() => p.poly(cm), rng, .5);
    p.solid(() => p.rrect(4.4, -1.8, 2.6, 3.6, .8), p.darkSteel(4, -2, 7, 2), { bev: .4 });
    p.solid(() => p.circ(-2.6, 1.8, 1.5), p.darkSteel(-4, 0, -1, 3), { bev: .3 }); p.solid(() => p.rrect(-3.4, -3.6, 2.6, 1.8, .4), p.darkSteel(-3, -4, -1, -2), { bev: .3 });
    p.rect(-3.1, -3.1, 2, .3); c.fillStyle = '#9fd8e8'; c.fill();
    c.lineWidth = .28; c.strokeStyle = TRIM; p.poly(cm); c.stroke(); p.rivetLine(-5.6, -4.6, 2.6, -4.4, 6, .16); p.rivetLine(-5.6, 4.6, 2.6, 4.4, 6, .16);
    return;
  }
  if (look === 'msl') { // armoured launcher box: two banks of cells
    const bx = [[-6, -4.8], [4.6, -4.8], [5.6, -3.6], [5.6, 3.6], [4.6, 4.8], [-6, 4.8]];
    p.solid(() => p.poly(bx), fill(-4.8, 4.8), { bev: .9 }); p.grime(() => p.poly(bx), rng, .5);
    for (const s of [-1, 1]) { p.solid(() => p.rrect(-4.6, s > 0 ? .5 : -4.1, 8.6, 3.6, .4), '#1a1e22', { bev: .3 });
      for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const x = -3.6 + i * 2.1, y = (s > 0 ? 1.4 : -3.2) + j * 1.8; p.circ(x, y, .72); c.fillStyle = '#5c656c'; c.fill(); p.circ(x, y, .46); c.fillStyle = '#0a0c0e'; c.fill(); p.circ(x + .12, y - .1, .2); c.fillStyle = '#d24a3a'; c.fill(); } }
    p.solid(() => p.rrect(-7.4, -1.4, 2, 2.8, .5), p.darkSteel(-7, -1, -5, 1), { bev: .3 }); p.rect(-7.1, -.9, .4, 1.8); c.fillStyle = '#9fd8e8'; c.fill();
    c.lineWidth = .28; c.strokeStyle = TRIM; p.poly(bx); c.stroke();
    return;
  }
  const G = { aa: [.95, 9.5, .3, [3]], std: [1, 13, .7, [5]], heavy: [1.25, 15, .95, [4, 10]], charge: [1.1, 13.2, 1.05, []], flame: [.95, 5.2, .55, [2]], assault: [1.2, 6.2, 1.55, [2.5]], super: [1.4, 11.4, 1.15, [3, 8]] }[look] || [1, 13, .7, [5]];
  const big = look === 'heavy' || look === 'super', k = G[0], gl = G[1], gr = G[2];
  // main gun (twin nozzles on the flame tank), muzzle, then coaxial
  if (look === 'flame') for (const s of [-1, 1]) { p.barrel(4 * k, s * 1.1, gl, gr, { bands: G[3] }); const nx = 4 * k + gl; p.solid(() => p.poly([[nx, s * 1.1 - .6], [nx + 1.4, s * 1.1 - .9], [nx + 1.4, s * 1.1 + .9], [nx, s * 1.1 + .6]]), p.darkSteel(nx, -1, nx + 1.4, 1), { bev: .15 }); const g = c.createRadialGradient(nx + 1.6, s * 1.1, 0, nx + 1.6, s * 1.1, .9); g.addColorStop(0, '#fff3b0'); g.addColorStop(1, 'rgba(255,120,30,0)'); p.circ(nx + 1.6, s * 1.1, .9); c.fillStyle = g; c.fill(); }
  else if (look === 'aa') for (const s of [-1.7, -.6, .6, 1.7]) p.barrel(4 * k, s, gl, gr, { bands: G[3] }); // quad flak guns
  else p.barrel(4 * k, 0, gl, gr, { bands: G[3] });
  const mx = 4 * k + gl;
  if (look === 'aa') { // tracking radar dish on the turret's back
    p.solid(() => p.circ(-3.2 * k, 0, 2.4), p.lin(-5, -2, -1, 2, [[0, '#c3ccd3'], [.6, '#5d6973'], [1, '#2a3036']]), { bev: .3, line: .15 });
    c.strokeStyle = '#1a1f24'; c.lineWidth = .25; c.beginPath(); c.moveTo(-3.2 * k - 1.6, 0); c.lineTo(-3.2 * k + 1.6, 0); c.stroke();
    for (const s of [-1.7, -.6, .6, 1.7]) { p.circ(mx + .1, s, .22); c.fillStyle = '#050607'; c.fill(); }
  }
  if (look === 'charge') { // capacitor coils down the barrel and a glowing focusing tip
    for (let i = 0; i < 5; i++) p.solid(() => p.rrect(4 * k + 2 + i * 2.1, -1.7, 1.1, 3.4, .3), p.lin(0, -1.7, 0, 1.7, [[0, '#9fb4c4'], [.5, '#3c4d5a'], [1, '#141a1f']]), { bev: .15, line: .12 });
    for (let i = 0; i < 5; i++) { p.rect(4 * k + 2.25 + i * 2.1, -1.7, .6, 3.4); c.fillStyle = 'rgba(110,210,255,.35)'; c.fill(); }
    p.solid(() => p.rrect(mx - .3, -1.5, 1.8, 3, .6), p.darkSteel(mx, -1.5, mx + 2, 1.5), { bev: .2 });
    const g = c.createRadialGradient(mx + 1.6, 0, 0, mx + 1.6, 0, 1.6); g.addColorStop(0, '#f0fdff'); g.addColorStop(.4, '#6fd0ff'); g.addColorStop(1, 'rgba(0,0,0,0)'); p.circ(mx + 1.6, 0, 1.6); c.fillStyle = g; c.fill();
  } else if (look === 'assault') { // short fat demolition gun with a heavy collar
    p.solid(() => p.rrect(mx - .6, -2.1, 1.8, 4.2, .5), p.darkSteel(mx, -2, mx + 2, 2), { bev: .3 }); p.circ(mx + 1.2, 0, 1.1); c.fillStyle = '#050607'; c.fill();
  } else if (look !== 'flame' && look !== 'aa') {
    p.solid(() => p.rrect(mx - .4, -1.1 * k, 2.2 * k, 2.2 * k, .3), p.darkSteel(mx, -1, mx + 2, 1), { bev: .2 });
    for (const s of [-1, 1]) { p.rect(mx, s * k - .15, 1.8 * k, .3); c.fillStyle = '#050607'; c.fill(); }
  }
  p.barrel(3.6 * k, 1.9 * k, 3.4, .22);
  if (big) { p.barrel(3, -2.4 * k / 1.25, 4.4, .3); }
  // turret body: faceted, with bustle
  const tr = [[-6.8 * k, -4.4 * k], [1.2 * k, -4.8 * k], [4.6 * k, -2.6 * k], [5 * k, 0], [4.6 * k, 2.6 * k], [1.2 * k, 4.8 * k], [-6.8 * k, 4.4 * k], [-7.6 * k, 0]];
  p.solid(() => p.poly(tr), fill(-4.8 * k, 4.8 * k), { bev: 1 }); p.grime(() => p.poly(tr), rng, .55);
  p.solid(() => p.rrect(-7.2 * k, -3.2 * k, 2.2 * k, 6.4 * k, .5), p.darkSteel(-7 * k, -3, -5 * k, 3), { bev: .3 });
  // mantlet
  p.solid(() => p.rrect(3.2 * k, -1.8 * k, 2.4 * k, 3.6 * k, .7), p.darkSteel(3 * k, -2, 6 * k, 2), { bev: .4 });
  // commander's cupola with vision blocks, loader's hatch, sight
  p.solid(() => p.circ(-2.6 * k, -1.9 * k, 1.7 * k), p.darkSteel(-4 * k, -3.5 * k, -1 * k, 0), { bev: .3 });
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; p.rect(-2.6 * k + Math.cos(a) * 1.35 * k - .15, -1.9 * k + Math.sin(a) * 1.35 * k - .15, .3, .3); c.fillStyle = '#9fd8e8'; c.fill(); }
  p.solid(() => p.circ(-2.6 * k, -1.9 * k, .9 * k), P.base, { bev: .2 });
  p.solid(() => p.rrect(-3.4 * k, 1.2 * k, 2.4 * k, 2 * k, .4), p.darkSteel(-3 * k, 1, -1 * k, 3), { bev: .3 });
  p.solid(() => p.rrect(1 * k, -3.6 * k, 1.6, 1.2, .2), '#1a1e22', { bev: .2 }); p.rect(1.3 * k, -3.3 * k, .9, .35); c.fillStyle = '#9fd8e8'; c.fill();
  // smoke dischargers and antenna
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { p.circ(2.2 * k - i * .7, s * 4.1 * k, .32); c.fillStyle = '#20262a'; c.fill(); }
  c.beginPath(); c.moveTo(-6 * k, 3.2 * k); c.lineTo(-10.5 * k, 5.2 * k); c.lineWidth = .14; c.strokeStyle = '#11161a'; c.stroke();
  c.lineWidth = .28; c.strokeStyle = TRIM; p.poly(tr); c.stroke();
  p.rivetLine(-6 * k, -3.8 * k, 1 * k, -4.2 * k, 6, .15); p.rivetLine(-6 * k, 3.8 * k, 1 * k, 4.2 * k, 6, .15);
  if (look === 'charge') for (const s of [-1, 1]) { // capacitor banks on the turret cheeks
    p.solid(() => p.rrect(-5.6 * k, s * 4.6 * k - (s > 0 ? 0 : 1.8), 5.2, 1.8, .4), '#1d262d', { bev: .25 });
    for (let i = 0; i < 3; i++) { p.rect(-5.1 * k + i * 1.6, s * 4.6 * k - (s > 0 ? -.5 : 1.3), 1, .8); c.fillStyle = '#6fd0ff'; c.fill(); }
  }
}
function drawTankSprite(c, look, part, P) {
  const p = painter(c); p.c = c;
  { const g0 = p.grime; let slot = 0; p.grime = (build, rng, amt) => { deco(p, P, build, slot++); g0(build, rng, amt); }; }
  const rng = p.seedRng({ aa: 157, std: 101, td: 113, heavy: 127, msl: 131, charge: 137, flame: 139, assault: 149, super: 151 }[look] || 7);
  if (part !== 'top') tankHull(p, P, look, rng);
  if (part !== 'hull') { c.save(); if (look === 'td') c.translate(-2.5, 0); else if (look === 'msl') c.translate(-2, 0); else c.translate(-1, 0); tankTop(p, P, look, rng); c.restore(); }
}

// ---------- light units (original designs): buggy, field gun, rifle squad (portrait) ----------
function soldier(p, P, x, y, a, k = 1, rng) {
  const { c } = p; c.save(); c.translate(x, y); c.rotate(a); c.scale(k, k);
  p.circ(.25, .35, 1.25); c.fillStyle = 'rgba(0,0,0,.35)'; c.fill();
  p.solid(() => p.rrect(-1.25, -.75, 1.1, 1.5, .3), '#3b3f33', { bev: .15, line: .1 }); // pack
  p.solid(() => { c.beginPath(); c.ellipse(0, 0, .75, 1.2, 0, 0, 6.283); }, p.lin(0, -1.2, 0, 1.2, [[0, P.lite], [1, P.dark]]), { bev: .2, line: .1 }); // shoulders
  p.rect(.1, .45, 2.3, .26); c.fillStyle = '#16191b'; c.fill(); p.rect(.4, .4, .7, .36); c.fillStyle = '#4b3a28'; c.fill(); // rifle
  p.solid(() => p.circ(.1, 0, .62), p.lin(-.6, -.6, .6, .6, [[0, P.lite], [1, P.base]]), { bev: .15, line: .1 }); // helmet
  p.rect(-.1, -.08, .5, .16); c.fillStyle = TRIM; c.fill();
  c.restore();
}
function drawLight(c, kind, P) {
  const p = painter(c); p.c = c;
  { const g0 = p.grime; let slot = 0; p.grime = (build, rng, amt) => { deco(p, P, build, slot++); g0(build, rng, amt); }; }
  const rng = p.seedRng({ buggy: 211, arty: 223, inf: 227 }[kind] || 7), fill = (y0, y1) => p.lin(-6, y0, 4, y1, [[0, P.lite], [.55, P.base], [1, P.dark]]);
  if (kind === 'man') { c.scale(9, 9); soldier(p, P, 0, 0, 0, 1, rng); return; }
  if (kind === 'inf') { [[-6, -5], [-6, 5], [0, -8], [0, 8], [5, -3], [5, 3]].forEach(([x, y]) => soldier(p, P, x, y, 0, 2.6, rng)); return; }
  if (kind === 'buggy') {
    // four big wheels, open chassis, roll cage, pintle gun
    for (const [x, s] of [[-7.5, -1], [-7.5, 1], [7, -1], [7, 1]]) { p.solid(() => p.rrect(x - 2.6, s * 7.4 - 1.5, 5.2, 3, .9), '#181b1e', { bev: .4 }); for (let i = -2; i <= 2; i++) { p.rect(x + i * 1 - .15, s * 7.4 - 1.5, .3, 3); c.fillStyle = '#2f363b'; c.fill(); } }
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(-7.5, s * 5.6); c.lineTo(-5, s * 4); c.moveTo(7, s * 5.6); c.lineTo(5, s * 4); c.lineWidth = .7; c.strokeStyle = '#2a2f33'; c.stroke(); }
    const body = [[-10, -4.4], [7.6, -4.4], [11.2, -2.6], [11.2, 2.6], [7.6, 4.4], [-10, 4.4]];
    p.solid(() => p.poly(body), fill(-4.4, 4.4), { bev: .9 }); p.grime(() => p.poly(body), rng, .6);
    p.solid(() => p.poly([[7, -3.6], [10.6, -2.2], [10.6, 2.2], [7, 3.6]]), p.lin(7, 0, 11, 0, [[0, P.base], [1, P.lite]]), { bev: .4 });
    p.vent(8, -1.6, 2, 3.2, 4);
    p.solid(() => p.rrect(-2.6, -3.4, 7.4, 6.8, .6), '#22272b', { bev: .3 }); // open cab
    for (const sy of [-1.6, 1.6]) { p.solid(() => p.rrect(1, sy - 1.1, 2.4, 2.2, .5), '#3d3a33', { bev: .2 }); }
    c.lineWidth = .55; c.strokeStyle = '#15191c'; p.rrect(-3, -3.8, 8.2, 7.6, .8); c.stroke(); c.lineWidth = .25; c.strokeStyle = TRIM; c.stroke();
    c.beginPath(); c.moveTo(-3, 0); c.lineTo(5.2, 0); c.lineWidth = .5; c.strokeStyle = '#15191c'; c.stroke();
    soldier(p, P, 2.2, -1.6, 0, .9, rng); soldier(p, P, 2.2, 1.6, 0, .9, rng);
    // rear gun on a pintle with ammo box
    p.solid(() => p.circ(-5.6, 0, 1.4), p.darkSteel(-7, -1.4, -4, 1.4), { bev: .3 });
    p.barrel(-5.2, 0, 7.6, .32, { bands: [2] }); p.solid(() => p.rect(-6.4, .9, 1.8, 1.3), '#3b3f33', { bev: .2 });
    soldier(p, P, -7.2, 0, 0, .95, rng);
    p.solid(() => p.rrect(-9.8, -3.6, 1.8, 7.2, .4), '#2a2f33', { bev: .2 }); // spare wheel rack and jerricans
    for (const sy of [-2.6, -.9]) p.solid(() => p.rect(-9.6, sy, 1.4, 1.5), '#4a5a3a', { bev: .15, line: .1 });
    p.circ(11, -3.2, .45); c.fillStyle = '#e9e3c2'; c.fill(); p.circ(11, 3.2, .45); c.fill();
    p.holes([[-4, -3.9], [6, 3.9]]);
    return;
  }
  if (kind === 'arty') {
    // split trail towed howitzer with gun shield, crew and shells
    for (const s of [-1, 1]) { p.solid(() => p.poly([[-1, s * 1.2], [-13, s * 5.4], [-13.6, s * 4.2], [-1.6, s * .2]]), fill(-5, 5), { bev: .4 }); p.solid(() => p.rect(-14.4, s * 4.8 - .8, 1.6, 1.6), p.darkSteel(-14, 0, -13, 1), { bev: .2 }); }
    for (const s of [-1, 1]) { p.solid(() => p.rrect(-2.6, s * 6 - 1.4, 5.2, 2.8, 1.1), '#181b1e', { bev: .4 }); p.circ(0, s * 6, .8); c.fillStyle = '#4b545b'; c.fill(); }
    p.barrel(1, 0, 15, .9, { bands: [3, 9] });
    p.solid(() => p.rrect(15.4, -1.3, 2.2, 2.6, .4), p.darkSteel(15, -1, 18, 1), { bev: .2 }); for (const s of [-1, 1]) { p.rect(15.8, s * 1.1 - .15, 1.6, .3); c.fillStyle = '#050607'; c.fill(); }
    p.solid(() => p.rrect(-3.4, -2, 6, 4, .6), p.darkSteel(-3, -2, 3, 2), { bev: .4 }); // breech and cradle
    p.barrel(-1.6, -1.5, 3.6, .35); p.barrel(-1.6, 1.5, 3.6, .35); // recuperators
    const sh = [[2.4, -5.6], [4, -5.2], [4.4, 5.2], [2.8, 5.6]];
    p.solid(() => p.poly(sh), fill(-5.6, 5.6), { bev: .5 }); p.grime(() => p.poly(sh), rng, .5); c.lineWidth = .25; c.strokeStyle = TRIM; p.poly(sh); c.stroke();
    p.rivetLine(3.4, -4.6, 3.6, 4.6, 6, .16);
    // ammunition and crew
    for (let i = 0; i < 4; i++) { p.solid(() => p.rrect(-9.4 + i * 1.05, -8.4, .8, 2.8, .35), p.lin(0, -8.4, 0, -5.6, [[0, '#c7a24a'], [1, '#7a5f22']]), { bev: .15, line: .1 }); }
    p.solid(() => p.rect(-10, 6.2, 3.4, 2.2), '#3b3f33', { bev: .2 });
    soldier(p, P, -4.6, -3.2, .3, 1, rng); soldier(p, P, -4.8, 3.2, -.3, 1, rng); soldier(p, P, -7.8, -6.4, 0, 1, rng); soldier(p, P, -9, 2, .5, 1, rng);
    return;
  }
}
// ---------- aircraft (original designs): dropship and strike jet, top view, nose toward +x ----------
function drawDropship(c, P) {
  const p = painter(c); p.c = c; const rng = p.seedRng(211);
  const hullPts = [[17, -5.2], [19.4, -2.4], [19.4, 2.4], [17, 5.2], [9, 7.4], [-13, 7.4], [-16.5, 5], [-16.5, -5], [-13, -7.4], [9, -7.4]];
  // engine pylons out to the four lift engines
  for (const [ex, sy] of [[-8.5, -1], [-8.5, 1], [8, -1], [8, 1]]) {
    p.solid(() => p.poly([[ex - 3.4, sy * 6.6], [ex + 3.4, sy * 6.6], [ex + 2.6, sy * 12.4], [ex - 2.6, sy * 12.4]]), p.lin(0, sy * 6, 0, sy * 13, [[0, P.dark], [1, P.deep]]), { bev: .3 });
    p.rivetLine(ex - 2.6, sy * 8, ex + 2.6, sy * 8, 4, .14);
  }
  // lift engines: armoured nacelle, intake fan with blades, swivel ring
  for (const [ex, ey] of [[-8.5, -14.2], [-8.5, 14.2], [8, -14.2], [8, 14.2]]) {
    p.solid(() => p.circ(ex, ey, 4.4), p.lin(ex - 4, ey - 4, ex + 4, ey + 4, [[0, P.lite], [.5, P.base], [1, P.deep]]), { bev: .5, line: .25 });
    p.solid(() => p.circ(ex, ey, 3.3), '#1a1f24', { bev: .3 });
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; c.beginPath(); c.moveTo(ex + Math.cos(a) * .9, ey + Math.sin(a) * .9); c.lineTo(ex + Math.cos(a + .5) * 3.1, ey + Math.sin(a + .5) * 3.1); c.lineWidth = .45; c.strokeStyle = '#59636b'; c.stroke(); }
    p.solid(() => p.circ(ex, ey, 1), p.steel(ex - 1, ey - 1, ex + 1, ey + 1), { bev: .2 });
    c.beginPath(); c.arc(ex, ey, 4.4, 0, 6.283); c.lineWidth = .3; c.strokeStyle = TRIM; c.stroke();
    p.rivets([[ex, ey - 3.9], [ex + 3.9, ey], [ex, ey + 3.9], [ex - 3.9, ey]], .16);
  }
  // main hull
  p.solid(() => p.poly(hullPts), p.lin(0, -7.4, 0, 7.4, [[0, P.lite], [.35, P.base], [1, P.deep]]), { bev: .7, line: .3 });
  p.grime(() => p.poly(hullPts), rng, .8);
  // dorsal spine with vents and a sensor mast
  p.solid(() => p.rrect(-12, -2.6, 22, 5.2, 1), p.lin(0, -2.6, 0, 2.6, [[0, P.base], [1, P.dark]]), { bev: .4 });
  p.vent(-10.5, -1.8, 5, 3.6, 5); p.vent(-4.2, -1.8, 5, 3.6, 5);
  p.solid(() => p.rrect(2, -1.4, 6.6, 2.8, .6), '#2b3238', { bev: .3 });
  p.rivetLine(2.6, -.9, 8, -.9, 5, .12); p.rivetLine(2.6, .9, 8, .9, 5, .12);
  // cargo clamps on the belly sides, with hazard bars
  for (const s of [-1, 1]) {
    p.solid(() => p.rect(-11, s * 4.2 - 1, 17, 2), '#22282d', { bev: .2 });
    c.save(); p.rect(-11, s * 4.2 - 1, 17, 2); c.clip(); for (let x = -12; x < 7; x += 1.6) { c.beginPath(); c.moveTo(x, s * 4.2 - 1); c.lineTo(x + .8, s * 4.2 - 1); c.lineTo(x + 1.8, s * 4.2 + 1); c.lineTo(x + 1, s * 4.2 + 1); c.closePath(); c.fillStyle = '#e0b43a'; c.fill(); } c.restore();
  }
  // livery band, panel seams, rivets along the hull edge
  c.save(); p.poly(hullPts); c.clip(); c.fillStyle = P.sec || P.dark; c.globalAlpha = .9; c.fillRect(-14.6, -8, 2.2, 16); c.fillRect(10.4, -8, 1.2, 16); c.restore();
  c.lineWidth = .14; c.strokeStyle = 'rgba(0,0,0,.5)'; for (const x of [-13.6, -6.5, .8, 9.6]) { c.beginPath(); c.moveTo(x, -7.2); c.lineTo(x, 7.2); c.stroke(); }
  p.rivetLine(-12.6, -6.8, 8.6, -6.8, 14, .13); p.rivetLine(-12.6, 6.8, 8.6, 6.8, 14, .13);
  // armoured cockpit with framed glass
  p.solid(() => p.poly([[12.2, -3.6], [17.2, -2.8], [18.6, 0], [17.2, 2.8], [12.2, 3.6]]), p.lin(12, -3, 18, 3, [[0, '#cdeeff'], [.35, '#3d86b4'], [1, '#0d2436']]), { bev: .3, line: .25 });
  c.lineWidth = .35; c.strokeStyle = '#11161a'; c.beginPath(); c.moveTo(14.6, -3.3); c.lineTo(14.6, 3.3); c.moveTo(12.2, 0); c.lineTo(18.6, 0); c.stroke();
  c.fillStyle = 'rgba(255,255,255,.5)'; p.poly([[12.8, -2.9], [14.2, -3.1], [14.2, -1.2], [12.8, -1]]); c.fill();
  // tail fins and nav lights
  for (const s of [-1, 1]) {
    p.solid(() => p.poly([[-13.5, s * 4.6], [-17.8, s * 7.6], [-18.6, s * 6.8], [-16, s * 3.4]]), P.dark, { bev: .3 });
    p.circ(-18, s * 7.2, .45); c.fillStyle = s < 0 ? '#ff5a4e' : '#6fe08a'; c.fill();
  }
  c.lineWidth = .3; c.strokeStyle = TRIM; p.poly(hullPts); c.stroke();
}
// assault gunship: the dropship hull with stub wings, rocket pods and a nose rotary cannon
function drawGunship(c, P) {
  const p = painter(c); p.c = c;
  for (const s of [-1, 1]) {
    // stub wings between the engine pairs, each with a rocket pod and a hardpoint missile
    p.solid(() => p.poly([[3, s * 6.8], [-3, s * 6.8], [-4.4, s * 17.6], [1.4, s * 17.6]]), p.lin(0, s * 6, 0, s * 18, [[0, P.base], [1, P.deep]]), { bev: .4, line: .25 });
    p.rivetLine(-3.4, s * 10, 1.6, s * 10, 4, .13);
    p.solid(() => p.rrect(-4.2, s * 16.4 - 1.9, 9.4, 3.8, 1.6), p.lin(0, s * 16.4 - 2, 0, s * 16.4 + 2, [[0, '#8a9198'], [.5, '#454c52'], [1, '#1d2226']]), { bev: .3, line: .2 });
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { p.circ(5.1, s * 16.4 + (i - 1) * 1.1 + (j ? .55 : 0) - .3, .38); c.fillStyle = '#0d0f11'; c.fill(); }
    p.solid(() => p.rrect(-2.6, s * 13.2 - .7, 7.4, 1.4, .7), p.lin(0, s * 13.2 - .7, 0, s * 13.2 + .7, [[0, '#d6dbe0'], [1, '#5b6268']]), { bev: .2, line: .12 });
    p.rect(4.4, s * 13.2 - .7, 1, 1.4); c.fillStyle = '#c2402e'; c.fill();
  }
  drawDropship(c, P);
  // hazard chevrons on the nose: a gunship, not a plain transport
  c.save(); p.poly([[9, -7.4], [12, -6.2], [12, 6.2], [9, 7.4]]); c.clip(); for (let y = -8; y < 8; y += 2.2) { c.beginPath(); c.moveTo(9, y); c.lineTo(12, y + 1.4); c.lineTo(12, y + 2.4); c.lineTo(9, y + 1); c.closePath(); c.fillStyle = '#d9a72f'; c.fill(); } c.restore();
  // dorsal turret with a three-barrel rotary cannon over the nose
  for (const y of [-.7, 0, .7]) p.solid(() => p.rect(11.6, y - .26, 7.4, .52), '#2a2f34', { bev: .1 });
  p.solid(() => p.rect(18.4, -1.05, 1.2, 2.1), '#1a1d20', { bev: .1 });
  p.solid(() => p.circ(10.4, 0, 2.7), p.lin(8, -2, 13, 2, [[0, P.lite], [1, P.deep]]), { bev: .3, line: .2 });
  p.rivets([[10.4, -1.9], [12.3, 0], [10.4, 1.9], [8.5, 0]], .14);
}
function drawJet(c, P) {
  const p = painter(c); p.c = c; const rng = p.seedRng(223);
  const wing = s => [[6, s * 2.6], [-6, s * 16.5], [-9.4, s * 16.8], [-8.2, s * 3]];
  // swept wings with leading-edge highlight, livery tips and two bombs on pylons each
  for (const s of [-1, 1]) {
    p.solid(() => p.poly(wing(s)), p.lin(0, s * 2, 0, s * 17, [[0, P.base], [1, P.dark]]), { bev: .5, line: .25 });
    c.save(); p.poly(wing(s)); c.clip(); c.fillStyle = P.sec || P.lite; c.fillRect(-10, s > 0 ? 13.4 : -16.8, 6, 3.4); c.lineWidth = .14; c.strokeStyle = 'rgba(0,0,0,.45)'; for (const y of [6, 10]) { c.beginPath(); c.moveTo(-9, s * y); c.lineTo(3, s * y * .5); c.stroke(); } c.restore();
    for (const by of [7.5, 11.5]) { p.solid(() => p.rrect(-5.8, s * by - .8, 6, 1.6, .8), p.lin(0, s * by - .8, 0, s * by + .8, [[0, '#8a9198'], [.5, '#4b5258'], [1, '#22272b']]), { bev: .2, line: .14 }); p.rect(-6.2, s * by - .9, .8, 1.8); c.fillStyle = '#c9a23a'; c.fill(); }
  }
  // canards and twin tail fins
  for (const s of [-1, 1]) {
    p.solid(() => p.poly([[11.5, s * 1.8], [8.2, s * 5.6], [7.2, s * 5.4], [8.4, s * 1.8]]), P.dark, { bev: .3 });
    p.solid(() => p.poly([[-9.5, s * 2.2], [-15.4, s * 7.4], [-16.6, s * 7.2], [-14.6, s * 2.2]]), p.lin(0, s * 2, 0, s * 7, [[0, P.base], [1, P.deep]]), { bev: .3 });
  }
  // fuselage, intakes, spine, engine nozzles
  const body = [[21, 0], [15, -2.4], [4, -3.4], [-14, -3.6], [-16.2, -2.6], [-16.2, 2.6], [-14, 3.6], [4, 3.4], [15, 2.4]];
  p.solid(() => p.poly(body), p.lin(0, -3.6, 0, 3.6, [[0, P.lite], [.45, P.base], [1, P.deep]]), { bev: .5, line: .25 });
  p.grime(() => p.poly(body), rng, .5);
  for (const s of [-1, 1]) { p.solid(() => p.poly([[7, s * 3.2], [2, s * 4.6], [-4, s * 4.4], [-4, s * 3.2]]), '#262c31', { bev: .25 }); p.rect(5.6, s * 3.4 - (s > 0 ? 0 : .8), 1, .8); c.fillStyle = '#050607'; c.fill(); }
  p.solid(() => p.rrect(-13, -1, 15, 2, .8), p.lin(0, -1, 0, 1, [[0, P.base], [1, P.dark]]), { bev: .3 });
  p.vent(-11, -.7, 4, 1.4, 3);
  for (const s of [-1, 1]) { p.solid(() => p.circ(-16.2, s * 1.6, 1.4), '#2a2f33', { bev: .25 }); p.circ(-16.4, s * 1.6, .9); c.fillStyle = '#0a0b0c'; c.fill(); }
  c.lineWidth = .14; c.strokeStyle = 'rgba(0,0,0,.5)'; for (const x of [-8, -1, 6]) { c.beginPath(); c.moveTo(x, -3.3); c.lineTo(x, 3.3); c.stroke(); }
  p.rivetLine(-12, -2.9, 10, -2.4, 10, .1); p.rivetLine(-12, 2.9, 10, 2.4, 10, .1);
  // canopy
  p.solid(() => p.poly([[17.4, 0], [14, -1.5], [9, -1.6], [8.2, 0], [9, 1.6], [14, 1.5]]), p.lin(9, -1.5, 17, 1.5, [[0, '#d6f2ff'], [.4, '#3f8dbf'], [1, '#0c2234']]), { bev: .2, line: .2 });
  c.lineWidth = .25; c.strokeStyle = '#11161a'; c.beginPath(); c.moveTo(12.2, -1.6); c.lineTo(12.2, 1.6); c.stroke();
  c.fillStyle = 'rgba(255,255,255,.55)'; p.poly([[14.6, -1.1], [16, -.5], [15.8, -.1], [14, -.6]]); c.fill();
  // roundel on the wings
  for (const s of [-1, 1]) { p.circ(-3.5, s * 9.5, 1.5); c.fillStyle = TRIM; c.fill(); p.circ(-3.5, s * 9.5, .9); c.fillStyle = P.sec || P.dark; c.fill(); }
  c.lineWidth = .28; c.strokeStyle = TRIM; p.poly(body); c.stroke();
}
// 3D-rendered walkers: walk-cycle strips from sprites3d.js (base in neutral grey, mask R = armour, G = trim bands).
// Armour is multiplied by the unit's paint; the old painted art stays as the fallback until the strips load.
const W3 = {}; let w3ready = false;
function w3load() {
  const D = window.SPR3D; if (!D) return; let left = 0;
  for (const cls in D) {
    const d = D[cls], b = new Image(), m = new Image(); left += 2;
    const done = () => { if (--left) return;
      for (const c in D) { const e = W3[c], w = e.n * e.fs, h = e.fs;
        const mc = document.createElement('canvas'); mc.width = w; mc.height = h; const x = mc.getContext('2d'); x.drawImage(e.mi, 0, 0);
        const md = x.getImageData(0, 0, w, h), ar = new ImageData(w, h), bd = new ImageData(w, h);
        for (let i = 0; i < md.data.length; i += 4) { ar.data[i + 3] = md.data[i]; bd.data[i + 3] = md.data[i + 1]; }
        const mk = im => { const k = document.createElement('canvas'); k.width = w; k.height = h; k.getContext('2d').putImageData(im, 0, 0); return k; };
        e.arm = mk(ar); e.band = mk(bd); }
      w3ready = true; for (const k in cache) if (Sprites.has(k.split('#')[0])) delete cache[k]; for (const k in urls) delete urls[k];
      window.dispatchEvent(new Event('sprites3d'));
    };
    W3[cls] = Object.assign({}, d, { bi: b, mi: m }); b.onload = m.onload = done; b.onerror = m.onerror = done; b.src = d.base; m.src = d.mask;
  }
}
function w3strip(cls, color, liv) {
  const e = W3[cls], key = 'w3' + cls + color + (liv ? [liv.p, liv.s].join() : ''); if (cache[key]) return cache[key];
  const w = e.n * e.fs, h = e.fs, mk = () => { const k = document.createElement('canvas'); k.width = w; k.height = h; return [k, k.getContext('2d')]; };
  const tint = (alpha, col) => { const [k, x] = mk(); x.drawImage(e.bi, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = col; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'destination-in'; x.drawImage(alpha, 0, 0); return k; };
  const [cv, c] = mk(); c.drawImage(e.bi, 0, 0);
  const pc = liv && liv.p || color, lift = css(mix(rgb(pc), [255, 255, 255], .12));
  c.drawImage(tint(e.arm, lift), 0, 0);
  if (liv && liv.s) c.drawImage(tint(e.band, css(mix(rgb(liv.s), [255, 255, 255], .1))), 0, 0);
  const [sh, s] = mk(); s.drawImage(cv, 0, 0); s.globalCompositeOperation = 'source-in'; s.fillStyle = '#000'; s.fillRect(0, 0, w, h);
  return cache[key] = { img: cv, shadow: sh, n: e.n, fs: e.fs, ext: e.ext, loop: e.loop };
}
function render(cls, color, px, liv) {
  if (w3ready && W3[cls]) { const key = 'w3f' + cls + color + px + (liv ? [liv.p, liv.s].join() : ''); if (cache[key]) return cache[key];
    const st = w3strip(cls, color, liv), one = src => { const k = document.createElement('canvas'); k.width = k.height = px; const x = k.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, st.fs, st.fs, 0, 0, px, px); return k; };
    return cache[key] = { img: one(st.img), shadow: one(st.shadow) }; }
  const key = cls + color + px + (liv ? [liv.p, liv.s, liv.t, liv.pat, liv.seed, liv.fit && JSON.stringify(liv.fit)].join() : ''); if (cache[key]) return cache[key];
  TRIM = liv && liv.t || '#c3ccd3';
  const cv = document.createElement('canvas'); cv.width = cv.height = px;
  const c = cv.getContext('2d'); c.translate(px / 2, px / 2); c.scale(px / 40, px / 40);
  c.lineJoin = 'round';
  if (cls === 'craft:drop') drawDropship(c, paintSet(color, liv)); else if (cls === 'craft:gun') drawGunship(c, paintSet(color, liv)); else if (cls === 'craft:jet') drawJet(c, paintSet(color, liv)); else if (cls.startsWith('light:')) drawLight(c, cls.split(':')[1], paintSet(color, liv)); else if (cls.startsWith('tank:')) { const [, look, part] = cls.split(':'); drawTankSprite(c, look, part, paintSet(color, liv)); } else drawStrider(c, cls, paintSet(color, liv));
  // drop shadow version for the battle map
  const sh = document.createElement('canvas'); sh.width = sh.height = px;
  const s = sh.getContext('2d'); s.drawImage(cv, 0, 0); s.globalCompositeOperation = 'source-in'; s.fillStyle = '#000'; s.fillRect(0, 0, px, px);
  return cache[key] = { img: cv, shadow: sh };
}
const urls = {};
window.Sprites = {
  has: cls => /^(strider_l|strider_m|strider_r|strider_a|ascendframe|warframe|huntframe|battleframe|siegeframe)$/.test(cls),
  PATTERNS,
  get: (cls, color, px = 320, liv) => render(cls, color, px, liv),
  // tanks: part is 'hull', 'top' (turret, drawn around the turret ring) or 'full'
  light: (kind, color, px = 192, liv) => render('light:' + kind, color, px, liv),
  // aircraft: kind is 'drop', 'gun' (assault gunship) or 'jet'
  craft: (kind, color, px = 256, liv) => render('craft:' + kind, color, px, liv),
  soldier: (color, liv) => render('light:man', color, 48, liv),
  tank: (look, part, color, px = 256, liv) => render('tank:' + (look || 'std') + ':' + part, color, px, liv),
  walk: (cls, color, liv) => w3ready && W3[cls] ? w3strip(cls, color, liv) : null,
  url(cls, color, liv) { const k = cls + color + (liv ? [liv.p, liv.s, liv.t, liv.pat, liv.seed, liv.fit && JSON.stringify(liv.fit)].join() : ''); if (!urls[k]) { const cv = render(cls, color, 384, liv).img; let u = ''; try { u = cv.toDataURL('image/webp', .9); } catch (e) {} urls[k] = u.startsWith('data:image/webp') ? u : cv.toDataURL(); } return urls[k]; }
};
w3load();
}
