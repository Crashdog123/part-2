// Command UI prototype: engine and HUD. Unit data lives in units.js.
{
const D = window.GAME_DATA, AB = D.abilities;
const TYPES = {}; D.units.forEach(u => TYPES[u.id] = u);
const $ = id => document.getElementById(id);
const cv = $('cv'), g = cv.getContext('2d'), mm = $('mm'), mg = mm.getContext('2d');
const W = 2400, H = 1600;
const KEYS = ['Q','W','E','R','A','S','D','F','Z','X','C','V'];
const ORDERS = ['move','attack','stop','hold'];
const COL = { player: D.factions.player.color, enemy: D.factions.enemy.color, k: '#141b21', h: '#e8f1f7', g: '#ffd27a', m: '#6f7880', r: '#ff8a3d', tr: '#c3ccd3', ts: 'rgba(0,0,0,.32)', w: 'rgba(255,255,255,.3)' };
const opt = { hp: false, sight: false, grid: true };
const view = { x: 0, y: 0, z: 1 };
const keys = {}, mouse = { x: 0, y: 0 };
let S = null, dpr = 1, uid = 1, menuOpen = false, speed = 1, hudT = 0, mmT = 0;

const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const rng = seed => () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const fmtT = t => String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(Math.floor(t % 60)).padStart(2, '0');
const vet = u => u.kills >= 9 ? 3 : u.kills >= 5 ? 2 : u.kills >= 2 ? 1 : 0;
const buff = (u, k) => u.bf[k] && u.bf[k].until > S.time ? u.bf[k] : null;

// ---------- shapes (shared by map and portraits), drawn at radius 10 pointing +x ----------
const circ = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const FORM = [[5,0],[1,-5],[1,5],[-4,-2],[-4,4],[-8,-6],[-8,1],[-9,7]];
const FORM3 = [[5,0],[-3,-6],[-3,6],[-8,0]];
// polygon helpers for sprites: P(points) path, M(points) mirrored on the long axis, R(x,y,w,h) rectangle
const P = pts => 'M' + pts.map(p => p.join(' ')).join('L') + 'Z';
const M = pts => P(pts.map(([x, y]) => [x, -y]));
const PM = pts => P(pts) + M(pts);
const R = (x, y, w, h) => `M${x} ${y}h${w}v${h}h${-w}Z`;
const SPR = 25; // sprite frame size in unit-scale space (size/10 per unit)
const isWalker = cls => /strider|frame/.test(cls);
const mixCache = {};
function paint(hex) { // team colour weathered toward gunmetal for the walkers
  if (mixCache[hex]) return mixCache[hex];
  const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255], g = [88, 94, 100];
  return mixCache[hex] = 'rgb(' + c.map((v, i) => Math.round(v * .62 + g[i] * .38)).join(',') + ')';
}
function walker(o) {
  const s = o.w, S = v => +(v * s).toFixed(2), sc = pts => pts.map(([x, y]) => [S(x), S(y)]);
  const out = [];
  // legs mid-stride: thigh, piston, armoured greave, splayed foot
  out.push([P(sc([[0, -3], [6, -8.4], [7.8, -7.2], [2, -1.8]])) + P(sc([[0, 3], [-6, 8.4], [-7.8, 7.2], [-2, 1.8]])), 'k']);
  out.push([P(sc([[1.2, -3.6], [6.4, -8.6], [6.9, -8.1], [1.8, -3.1]])) + P(sc([[-1.2, 3.6], [-6.4, 8.6], [-6.9, 8.1], [-1.8, 3.1]])), 'tr']);
  out.push([R(S(4.2), S(-11.4), S(7.4), S(3.8)) + R(S(-11.6), S(7.6), S(7.4), S(3.8)), 'm']);
  out.push([P(sc([[11.6, -11.4], [13, -10.4], [13, -8.6], [11.6, -7.6]])) + P(sc([[-4.2, 7.6], [-2.8, 8.6], [-2.8, 10.4], [-4.2, 11.4]])), 'k']);
  out.push([R(S(5), S(-11), S(5.6), S(.6)) + R(S(-10.8), S(10.4), S(5.6), S(.6)), 'w']);
  out.push([circ(0, 0, S(4.4)), 'm']);
  // weapon arms
  if (o.armR === 'rotary') out.push([R(-2, 6.6, 11.5, 4.6), 'm'], [R(9.5, 7, 5.8, .8) + R(9.5, 8.5, 6.2, .8) + R(9.5, 10, 5.8, .8), 'k'], [R(14.6, 6.7, .9, 4.2), 'tr'], [R(0, 7.2, 7, .5) + R(0, 10.2, 7, .4), 'w']);
  if (o.armR === 'auto') out.push([R(-1.5, 5.4, 9, 3.4), 'm'], [R(7.5, 5.8, 6.5, .9) + R(7.5, 7.4, 6.5, .9), 'k'], [R(13.4, 5.5, 1, 3), 'tr']);
  if (o.armL === 'cannon') out.push([R(-2, -11.2, 10.5, 4.8), 'm'], [R(8.5, -9.7, 8, 1.8), 'k'], [R(15.6, -10.4, 1.8, 3.2), 'm'], [R(0, -10.6, 7.5, .5), 'w'], [R(3, -6.9, 4, .5), 'tr']);
  if (o.armL === 'blade') out.push([R(-1.5, -8.8, 6, 3.4), 'm'], [P([[4.5, -8.4], [15, -7.6], [16.5, -7], [15, -6.4], [4.5, -5.8]]), 'm'], [P([[4.5, -8.4], [15, -7.6], [16.5, -7], [4.5, -7.6]]), 'w'], [R(5, -6.4, 9, .4), 'r']);
  // carapace: centre hull plus two flared side plates, shaded outer halves, trim edges
  const hp = o.plates === 'heavy';
  const plate = hp ? [[4.5, -4.6], [3, -9.5], [-1.5, -12.6], [-6.5, -12], [-8.6, -8.5], [-8.6, -4.6]] : [[4.5, -4.2], [3, -8.2], [-1.5, -10.4], [-6, -9.8], [-7.6, -7], [-7.6, -4.2]];
  out.push([P(plate) + M(plate), 't']);
  const shade = hp ? [[-1.5, -12.6], [-6.5, -12], [-8.6, -8.5], [-8.6, -7], [-2, -11]] : [[-1.5, -10.4], [-6, -9.8], [-7.6, -7], [-7.6, -6], [-2, -9.2]];
  out.push([PM(shade), 'ts']);
  const edge = hp ? [[3, -9.5], [-1.5, -12.6], [-6.5, -12], [-6.4, -11.3], [-1.6, -11.8], [2.5, -9]] : [[3, -8.2], [-1.5, -10.4], [-6, -9.8], [-5.9, -9.2], [-1.6, -9.7], [2.5, -7.8]];
  out.push([PM(edge), 'tr']);
  out.push([P([[6.4, -4.8], [-9, -4.8], [-9, 4.8], [6.4, 4.8], [8, 0]]), 't']);
  out.push([P([[6.4, -4.8], [-9, -4.8], [-9, -3.9], [6.1, -3.9]]) + P([[6.4, 4.8], [-9, 4.8], [-9, 3.9], [6.1, 3.9]]), 'tr']);
  out.push([R(-8, -.3, 12, .6) + R(-3, -4.8, .5, 9.6) + R(-6.4, -4.8, .5, 9.6), 'ts']);         // panel seams
  out.push([R(-11, -3.6, 2.6, 2.6) + R(-11, 1, 2.6, 2.6), 'k'], [R(-10.6, -3.1, 1.8, .4) + R(-10.6, -2.2, 1.8, .4) + R(-10.6, 1.5, 1.8, .4) + R(-10.6, 2.4, 1.8, .4), 'm']); // exhaust stacks
  // missile rack on the spine
  if (o.rack) { out.push([R(-7.6, -3.4, 8, 6.8), 'k'], [R(-7.6, -3.4, 8, .5) + R(-7.6, 2.9, 8, .5), 'tr']); const c = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) c.push(circ(-6 + i * 2.6, -1.5 + j * 3, .9)); out.push([c.join(''), 'r']); }
  else out.push([P([[-7, -2.6], [2, -2.6], [3.4, 0], [2, 2.6], [-7, 2.6]]), 'ts'], [R(-6, -1.6, 7, .4) + R(-6, 1.2, 7, .4), 'w']);
  // cockpit head with visor, and a short pennant tab under the chin
  out.push([P([[5.6, -3.2], [9.8, -2.2], [10.6, 0], [9.8, 2.2], [5.6, 3.2]]), 'm'], [P([[7.2, -2.2], [9.8, -1.4], [9.8, 1.4], [7.2, 2.2]]), 'k'], [R(9.2, -1.1, .6, 2.2), 'g']);
  out.push([P([[10.2, -.9], [13, -.9], [12.4, 0], [13, .9], [10.2, .9]]), 'ts'], [R(10.2, -.9, 2.6, .35), 'tr']);
  // wear: scuffs and chips
  out.push([R(-4.4, -10.6, 1.4, .35) + R(-7, 8.4, 1.1, .3) + R(1, 3, 1.5, .3) + R(-5, -2.2, .8, .3), 'w'], [circ(-2.4, -8.6, .35) + circ(-5.6, 9.6, .3) + circ(2.2, -2.4, .3), 'k']);
  return out;
}
function warframe() {
  const out = [];
  // heavy legs: thick thighs, armoured greaves, broad feet
  out.push([P([[0, -4], [7, -9], [9.5, -7], [2.5, -2]]) + P([[0, 4], [-7, 9], [-9.5, 7], [-2.5, 2]]), 'k']);
  out.push([R(4, -13.2, 9.5, 5) + R(-13.5, 8.2, 9.5, 5), 'm'], [R(4.4, -12.8, 8.6, .6) + R(-13.1, 12.2, 8.6, .6), 'w']);
  out.push([P([[5, -12.6], [11.5, -12.6], [12.5, -10.7], [11.5, -8.8], [5, -8.8]]) + P([[-12.5, 8.8], [-6, 8.8], [-5, 10.7], [-6, 12.6], [-12.5, 12.6]]), 't'], [R(5.6, -10.9, 5.8, .5) + R(-11.9, 10.4, 5.8, .5), 'tr']);
  out.push([circ(0, 0, 6), 'm']);
  // arm weapons: fusion cannon (left) and twin heavy rotary (right)
  out.push([R(-1, -14.6, 13, 6.2), 'm'], [R(12, -13.4, 6.5, 3.8), 'k'], [circ(18.3, -11.5, 1.6), 'k'], [circ(18.3, -11.5, .8), 'g'], [R(1, -14, 10, .5) + R(1, -9.2, 10, .5), 'w'], [R(9, -14.6, .7, 6.2), 'tr']);
  out.push([R(-1, 8.4, 13, 6.2), 'm'], [R(12, 9, 6.4, 1) + R(12, 10.6, 6.8, 1) + R(12, 12.2, 6.8, 1) + R(12, 13.6, 6.4, .8), 'k'], [R(17.8, 8.8, 1.1, 5.8), 'tr'], [R(1, 9, 10, .5), 'w']);
  // layered hull: big domed torso, shoulder pauldrons, armoured cowl
  out.push([P([[8, 0], [7, -5.5], [3.5, -9], [-3, -10], [-9, -8], [-11, -3], [-11, 3], [-9, 8], [-3, 10], [3.5, 9], [7, 5.5]]), 't']);
  out.push([P([[-3, -10], [-9, -8], [-11, -3], [-11, -1], [-6, -6], [-1, -8.6]]) + P([[-3, 10], [-9, 8], [-11, 3], [-11, 1], [-6, 6], [-1, 8.6]]), 'ts']);
  out.push([P([[4, -8.6], [-5, -9.6], [-7.4, -14.6], [1.4, -15.4]]) + P([[4, 8.6], [-5, 9.6], [-7.4, 14.6], [1.4, 15.4]]), 't'], [P([[1.4, -15.4], [-7.4, -14.6], [-7.2, -13.9], [1.2, -14.6]]) + P([[1.4, 15.4], [-7.4, 14.6], [-7.2, 13.9], [1.2, 14.6]]), 'tr'], [P([[4, -8.6], [-5, -9.6], [-5.6, -10.8], [3.4, -10]]) + P([[4, 8.6], [-5, 9.6], [-5.6, 10.8], [3.4, 10]]), 'ts']);
  out.push([P([[7, -5.5], [3.5, -9], [3, -8.3], [6.3, -5.1]]) + P([[7, 5.5], [3.5, 9], [3, 8.3], [6.3, 5.1]]), 'tr']);
  out.push([P([[6.5, -4], [-2, -6.4], [-2, 6.4], [6.5, 4]]), 'm'], [P([[6.5, -4], [-2, -6.4], [-2, -5.8], [6.3, -3.5]]) + P([[6.5, 4], [-2, 6.4], [-2, 5.8], [6.3, 3.5]]), 'tr']);
  // apex missile pod at the back, with nine cells
  out.push([R(-10.6, -4.6, 8, 9.2), 'k'], [R(-10.6, -4.6, 8, .6) + R(-10.6, 4, 8, .6), 'tr']);
  const c = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) c.push(circ(-9 + i * 2.5, -2.6 + j * 2.6, .85)); out.push([c.join(''), 'r']);
  out.push([R(-12.8, -3, 2, 2.2) + R(-12.8, .8, 2, 2.2), 'k']);
  // head and visor, chin pennant
  out.push([P([[6.4, -3], [10.6, -2.2], [11.4, 0], [10.6, 2.2], [6.4, 3]]), 'k'], [R(9.8, -1.5, .7, 3), 'g'], [R(7.4, -2.6, 2, .4) + R(7.4, 2.2, 2, .4), 'tr']);
  out.push([P([[11.2, -1.1], [14.6, -1.1], [13.8, 0], [14.6, 1.1], [11.2, 1.1]]), 'ts'], [R(11.2, -1.1, 3.2, .4), 'tr']);
  out.push([R(-6, -8, 1.6, .4) + R(0, 6.6, 1.4, .3) + R(-8, 6, 1, .3), 'w'], [circ(-4, -7, .4) + circ(2, 7.4, .35), 'k']);
  return out;
}
function parts(cls, n) {
  switch (cls) {
    case 'infantry': return FORM.slice(0, n).map(([x, y]) => [circ(x, y, 2.3), 't']).concat(FORM.slice(0, n).map(([x, y]) => [`M${x} ${y - .6}H${x + 4}V${y + .6}H${x}Z`, 'k']));
    case 'fighter': return FORM3.slice(0, n).map(([x, y]) => [`M${x + 4.5} ${y}L${x - 3} ${y - 3.5}L${x - 1.5} ${y}L${x - 3} ${y + 3.5}Z`, 't']);
    case 'vehicle': return [['M-10.5 -7.5H9V-5.5H-10.5ZM-10.5 5.5H9V7.5H-10.5Z','k'],['M-10 -6.5H8L10 -4.5V4.5L8 6.5H-10Z','t'],[circ(-1, 0, 3.6),'k'],['M1 -1H13V1H1Z','k']];
    case 'walker': return [['M-3 -3L-8 -10L-6 -11L0 -4ZM-3 3L-8 10L-6 11L0 4ZM3 -3L7 -10L9 -9L4 -2ZM3 3L7 10L9 9L4 2Z','k'],['M-6 -6H4L8 0L4 6H-6L-8 0Z','t'],['M3 -4H12V-2H3ZM3 2H12V4H3Z','k']];
    case 'artillery': return [['M-8 -4L-14 -8L-13 -9.5L-7 -6ZM-8 4L-14 8L-13 9.5L-7 6Z','k'],['M-8 -5H5V5H-8Z','t'],['M0 -1.3H17V1.3H0Z','k'],['M2 -6H4V6H2Z','k']];
    case 'corvette': return [['M11 0L-8 -6L-5 0L-8 6Z','t'],['M2 -1H6V1H2Z','k'],[circ(-6, 0, 1.6),'g']];
    case 'frigate': return [['M12 0L6 -3.5H-9L-11 -2V2L-9 3.5H6Z','t'],['M-2 -3.5H2V3.5H-2Z','k'],[circ(5, 0, 1.5),'k'],['M-12.5 -1.5H-11V1.5H-12.5Z','g']];
    case 'cruiser': return [['M12 0L7 -4H-6L-11 -3V3L-6 4H7Z','t'],[circ(4, 0, 1.6) + circ(0, 0, 1.6) + circ(-4, 0, 1.6),'k'],['M-8 -1.5H-6V1.5H-8Z','h'],['M-12.5 -2H-11V2H-12.5Z','g']];
    case 'carrier': return [['M-10 -5H9L11 -3V3L9 5H-10Z','t'],['M-8 -1.5H9V1.5H-8Z','k'],['M-3 -5H1V-3H-3Z','h'],['M-11.5 -3H-10V3H-11.5Z','g']];
    // ---- Strider war-walkers (original designs, top-down, facing +x) ----
    case 'strider_l': return walker({ w: .85, plates: 'light', armR: 'auto', armL: 'blade' });
    case 'strider_m': return walker({ w: 1, plates: 'heavy', armR: 'rotary', armL: 'cannon' });
    case 'strider_r': return walker({ w: 1, plates: 'heavy', armR: 'rotary', armL: 'cannon', rack: 6 });
    case 'warframe': case 'huntframe': case 'battleframe': case 'siegeframe': return warframe();
    default: return [[circ(0, 0, 8),'t']];
  }
}
const pathCache = {};
function paths(cls, n) { const k = cls + n; return pathCache[k] || (pathCache[k] = parts(cls, n).map(([d, r]) => [new Path2D(d), r])); }
const fullN = t => t.stats.men || 1;
const aliveN = u => u.t.stats.men ? Math.max(1, Math.ceil(u.hp / u.t.stats.hp * u.t.stats.men)) : 1;

function shapeSVG(t, team, rot, paint) {
  if (window.Sprites && Sprites.has(t.cls)) return `<g transform="rotate(${rot})"><image href="${Sprites.url(t.cls, COL[team], paint)}" x="-17" y="-17" width="34" height="34"/></g>`;
  const k = /strider|warframe/.test(t.cls) ? (t.cls === 'warframe' ? .72 : .8) : 1;
  return `<g transform="rotate(${rot}) scale(${k})">` + parts(t.cls, fullN(t)).map(([d, r]) => `<path d="${d}" fill="${r === 't' ? (isWalker(t.cls) ? paint(COL[team]) : COL[team]) : COL[r]}"/>`).join('') + '</g>';
}
function portrait(t, team, paint) {
  const sp = t.theater === 'space';
  const bg = sp
    ? `<rect x="-16" y="-16" width="32" height="32" fill="#060a12"/><circle cx="14" cy="16" r="14" fill="#1d3049"/><g fill="#fff" opacity=".6"><circle cx="-11" cy="-10" r=".3"/><circle cx="8" cy="-12" r=".25"/><circle cx="-6" cy="9" r=".3"/><circle cx="12" cy="-3" r=".2"/></g>`
    : `<rect x="-16" y="-16" width="32" height="32" fill="#2c3727"/><path d="M-16 6L-4 2 6 5 16 1V16H-16Z" fill="#232d20"/><path d="M-16 -16 16 16M-6 -16 16 6M-16 -6 6 16" stroke="#ffffff08" stroke-width="2"/>`;
  return `<svg viewBox="-16 -16 32 32" preserveAspectRatio="xMidYMid slice">${bg}${shapeSVG(t, team, -30, paint)}</svg>`;
}
const ICONS = {
  move: '<path d="M4 12h14M13 6l6 6-6 6"/>',
  attack: '<circle cx="12" cy="12" r="6"/><path d="M12 2v6M12 16v6M2 12h6M16 12h6"/>',
  stop: '<path d="M6 6h12v12H6z"/>',
  hold: '<path d="M5 5h14M5 19h14M9 5v14M15 5v14"/>',
  speed: '<path d="M4 6l6 6-6 6M12 6l6 6-6 6"/>',
  smoke: '<circle cx="8" cy="14" r="4"/><circle cx="14" cy="10" r="5"/><circle cx="17" cy="16" r="3"/>',
  area: '<path d="M12 2l2 6 6-2-4 5 5 4-6 1 1 6-4-4-4 4 1-6-6-1 5-4-4-5 6 2z"/>',
  heal: '<path d="M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z"/>',
  shield: '<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/>',
  emp: '<path d="M13 2L5 14h6l-1 8 8-12h-6z"/>',
  spawn: '<path d="M3 12l8-5v10zM17 7v10M12 12h10"/>'
};
const icon = ab => `<svg viewBox="0 0 24 24" fill="none" stroke="#dfe6eb" stroke-width="1.8" stroke-linejoin="round">${ICONS[ab.icon] || ICONS.area}</svg>`;

// ---------- terrain ----------
function genGround(r) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const t = c.getContext('2d');
  t.fillStyle = '#3a4733'; t.fillRect(0, 0, W, H);
  const fields = ['#425039','#34412e','#4a5340','#3f4a35','#4b4a37'];
  for (let i = 0; i < 70; i++) { t.save(); t.translate(r() * W, r() * H); t.rotate(r() * .6 - .3); t.fillStyle = fields[i % 5]; t.fillRect(-90 - r() * 120, -60 - r() * 80, 180 + r() * 240, 120 + r() * 160); t.restore(); }
  for (let i = 0; i < 12000; i++) { t.fillStyle = r() < .5 ? '#0000001c' : '#ffffff0c'; t.fillRect(r() * W, r() * H, 2, 2); }
  const line = (pts, w, c1) => { t.strokeStyle = c1; t.lineWidth = w; t.lineCap = t.lineJoin = 'round'; t.beginPath(); pts.forEach(([x, y], i) => i ? t.lineTo(x, y) : t.moveTo(x, y)); t.stroke(); };
  const creek = []; for (let x = -50; x <= W + 50; x += 60) creek.push([x, 300 + x * .45 + Math.sin(x / 210) * 70]);
  line(creek, 44, '#2a3f45'); line(creek, 26, '#355a66'); line(creek, 4, '#4f7c88');
  const road1 = [[120, H - 120], [500, 1060], [1200, 780], [1800, 560], [W - 120, 120]];
  const road2 = [[300, 0], [860, 380], [1200, 780], [1480, 1280], [1500, H]];
  [road1, road2].forEach(p => { line(p, 30, '#4f4a3a'); line(p, 22, '#6b6450'); });
  for (let i = 0; i < 26; i++) {
    const fx = r() * W, fy = r() * H;
    for (let j = 0; j < 22; j++) { const x = fx + (r() - .5) * 220, y = fy + (r() - .5) * 160, rr = 10 + r() * 16; t.fillStyle = '#0000003a'; t.beginPath(); t.arc(x + 4, y + 5, rr, 0, 7); t.fill(); t.fillStyle = j % 3 ? '#26331f' : '#2e3d26'; t.beginPath(); t.arc(x, y, rr, 0, 7); t.fill(); }
  }
  for (let i = 0; i < 30; i++) {
    const x = r() * W, y = r() * H, w = 24 + r() * 40, h = 18 + r() * 30;
    t.fillStyle = '#0005'; t.fillRect(x + 5, y + 6, w, h); t.fillStyle = '#5a5e5c'; t.fillRect(x, y, w, h); t.fillStyle = '#6d7270'; t.fillRect(x, y, w, h / 2);
  }
  return c;
}
function genSpace(r) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const t = c.getContext('2d');
  t.fillStyle = '#05080f'; t.fillRect(0, 0, W, H);
  [['#1b3150', 700, 500, 600], ['#33203f', 1700, 1100, 520], ['#16353a', 1300, 300, 420]].forEach(([col, x, y, rad]) => {
    const gr = t.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, col + 'aa'); gr.addColorStop(1, col + '00'); t.fillStyle = gr; t.fillRect(0, 0, W, H);
  });
  for (let i = 0; i < 2600; i++) { const b = r(); t.fillStyle = `rgba(255,255,255,${.15 + b * .7})`; t.fillRect(r() * W, r() * H, b > .95 ? 2 : 1, b > .95 ? 2 : 1); }
  const pg = t.createRadialGradient(W - 420, H - 160, 60, W - 260, H + 40, 560); pg.addColorStop(0, '#5d86ad'); pg.addColorStop(.6, '#2a4562'); pg.addColorStop(1, '#0b1522');
  t.fillStyle = pg; t.beginPath(); t.arc(W - 200, H + 120, 520, 0, 7); t.fill();
  t.strokeStyle = '#8fb6dd44'; t.lineWidth = 6; t.beginPath(); t.arc(W - 200, H + 120, 526, 0, 7); t.stroke();
  const belt = (cx, cy, rx, ry, n) => { for (let i = 0; i < n; i++) { const a = r() * 7, d = .8 + r() * .4, x = cx + Math.cos(a) * rx * d, y = cy + Math.sin(a) * ry * d, rr = 3 + r() * 13; t.fillStyle = '#0006'; t.beginPath(); t.arc(x + 3, y + 3, rr, 0, 7); t.fill(); t.fillStyle = ['#4d4843','#5f5952','#3f3b37'][i % 3]; t.beginPath(); for (let k = 0; k < 7; k++) { const aa = k / 7 * 6.283, q = rr * (.7 + r() * .3); t.lineTo(x + Math.cos(aa) * q, y + Math.sin(aa) * q); } t.fill(); } };
  belt(1150, 820, 420, 160, 160); belt(420, 300, 160, 90, 50);
  return c;
}

// ---------- state ----------
// ---------- weapons, ward shields, armour zones, reactor heat (data in weapons.js) ----------
const WD = window.WEAPON_DATA || { WEAPONS: {}, UNITS: {}, TRAITS: {}, RULES: {} }, WR = WD.RULES;
for (const t of Object.values(TYPES)) {
  t.def = WD.UNITS[t.id] || null;
  if (t.def) { const std = t.def.slots.filter(sl => sl.fit); t.weapons = std.map(sl => `${WD.WEAPONS[sl.fit].name} (${sl.name.toLowerCase()})`); t.stats.range = Math.max(...std.map(sl => WD.WEAPONS[sl.fit].range[1])); }
}
function baseWeapon(t) { // placeholders: one weapon built from their plain stats
  const s = t.stats;
  return { name: t.weapons[0] || 'Main weapon', range: [s.range * .5, s.range], acc: [.1, -.05], shots: 1, dmg: s.damage, pen: s.pen, reload: s.reload, heat: 0, traits: t.cls === 'artillery' ? { blast: 40 } : {}, fx: s.damage >= 50 ? 'shell' : 'bullet' };
}
const fitOf = (t, fit) => t.def ? t.def.slots.map(sl => ({ slot: sl, w: WD.WEAPONS[(fit && fit[sl.id] && (sl.options || []).includes(fit[sl.id])) ? fit[sl.id] : sl.fit] })).filter(m => m.w) : [{ slot: null, w: baseWeapon(t) }];
function arm(u, fit) {
  u.fit = fit || null;
  u.wp = fitOf(u.t, fit).map(m => ({ ...m, rl: Math.random() * m.w.reload, ammo: m.w.traits.limited || -1 }));
  u.range = Math.max(...u.wp.map(m => m.w.range[1]));
  const d = u.t.def;
  u.sh = d ? d.shield.max : 0; u.shT = 99; u.heat = 0; u.quiet = 0; u.zd = { head: 0, body: 0, legs: 0 }; u.crit = {};
}
function mk(id, team, x, y) {
  const t = TYPES[id]; if (!t) return null;
  const u = { id: uid++, t, team, x: clamp(x, 20, W - 20), y: clamp(y, 20, H - 20), a: team === 'player' ? -.7 : 2.4, hp: t.stats.hp, tx: null, ty: null, tgt: null, am: false, hold: false, rl: Math.random() * t.stats.reload, cd: {}, bf: {}, pend: null, kills: 0, vis: team === 'player', home: null, last: null };
  arm(u);
  const L = S.liv && S.liv[team]; if (L) u.paint = { ...L, pat: L.pats[Math.floor(Math.random() * L.pats.length)], seed: 1 + Math.floor(Math.random() * 1e6) };
  S.units.push(u); return u;
}
// a random battle livery: shared colours per side, each unit rolls its own pattern
function battleLivery(team, r) {
  const L = D.liveries || {}, pick = a => a && a[Math.floor(r() * a.length)];
  const p = team === 'enemy' ? pick(L.enemyPrimary) : COL.player;
  let sc = pick(L.secondary); if (sc === p) sc = (L.secondary || [])[0];
  return { p, s: sc, t: pick(L.trim), pats: L.patterns || ['plain'] };
}
function start(th, o = {}) {
  uid = 1;
  const r = rng(o.seed || (th === 'ground' ? 1337 : 4242)), sc = D.scenarios[th];
  if (o.colors) Object.assign(COL, o.colors); else { COL.player = D.factions.player.color; COL.enemy = D.factions.enemy.color; }
  S = { th, o, camp: !!o.camp, fog: o.fog !== false, over: false, lost: [], killed: 0, time: 0, units: [], fx: [], smokes: [], later: [], queue: [], sel: [], insp: null, groups: {}, targeting: null, paused: false, res: {}, inc: 0, wave: 70, reinf: 50, sig: '', pri: null, ter: th === 'ground' ? genGround(r) : genSpace(r), hq: { x: 170, y: H - 170 }, ehq: { x: W - 170, y: 170 } };
  D.resources.forEach(x => S.res[x.id] = Math.round(x.start * (o.resMult || 1)));
  const P = [[.27, .62], [.5, .48], [.74, .36], [.36, .22], [.64, .8]];
  S.points = sc.points.map((n, i) => ({ name: n, tag: 'ABCDE'[i], x: P[i][0] * W, y: P[i][1] * H, r: 75, v: i === 0 ? 1 : i === 2 || i === 3 ? -1 : 0, own: i === 0 ? 'player' : i === 2 || i === 3 ? 'enemy' : null }));
  S.liv = { player: o.livery || battleLivery('player', r), enemy: battleLivery('enemy', r) };
  if (!S.liv.player.pats) S.liv.player.pats = (D.liveries || {}).patterns || ['plain'];
  const mine = o.roster || sc.player.map(id => ({ type: id }));
  mine.forEach((rr, i) => { const u = mk(rr.type, 'player', S.hq.x + 90 + (i % 4) * 50, S.hq.y - 90 - Math.floor(i / 4) * 50); if (u) { u.ref = rr.id || null; if (rr.paint) u.paint = rr.paint; if (rr.fit) { arm(u, rr.fit); u.paint = { ...(u.paint || { p: COL.player }), fit: rr.fit }; } if (rr.hp != null) u.hp = Math.max(1, rr.hp * u.t.stats.hp); u.kills = rr.kills || 0; } });
  const anchors = [S.points[2], S.points[3], S.points[1], S.ehq];
  (o.enemy || sc.enemy).forEach((id, i) => { const a = anchors[i % 4], u = mk(id, 'enemy', a.x + (r() - .5) * 120, a.y + (r() - .5) * 120); if (u) u.home = { x: u.x, y: u.y }; });
  S.sel = S.units.filter(u => u.team === 'player');
  $('thName').textContent = o.title || sc.name;
  view.z = 1.5; centerOn(S.hq.x + 350, S.hq.y - 250);
  buildRes(); buildReq(); $('log').innerHTML = '';
  menuOpen = false; $('pauseOv').hidden = true; $('resultOv').hidden = true; $('retreatBtn').hidden = !S.camp;
  log(`${o.title || sc.name} online. ${S.sel.length} units ready.`, 'good');
  S.sig = '!';
}

// ---------- camera ----------
const vw = () => cv.width / dpr / view.z, vh = () => cv.height / dpr / view.z;
function clampView() { view.x = clamp(view.x, -40, Math.max(-40, W - vw() + 40)); view.y = clamp(view.y, -60, Math.max(-60, H - vh() + 240)); }
function centerOn(x, y) { view.x = x - vw() / 2; view.y = y - vh() / 2 + 60; clampView(); }
const toWorld = (sx, sy) => ({ x: view.x + sx / view.z, y: view.y + sy / view.z });
function resize() { dpr = Math.min(2, devicePixelRatio || 1); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; clampView(); }

// ---------- orders and abilities ----------
function marker(x, y, c) { S.fx.push({ k: 'ring', x, y, r: 16, c, t: .5, m: .5 }); }
function orderMove(list, x, y, am) {
  if (!list.length) return;
  const n = list.length, cols = Math.ceil(Math.sqrt(n)), rows = Math.ceil(n / cols), sp = Math.max(...list.map(u => u.t.stats.size)) * 2.6;
  list.forEach((u, i) => { u.tx = clamp(x + (i % cols - (cols - 1) / 2) * sp, 10, W - 10); u.ty = clamp(y + (Math.floor(i / cols) - (rows - 1) / 2) * sp, 10, H - 10); u.am = !!am; u.tgt = null; u.pend = null; });
  marker(x, y, am ? '#ff9a4e' : '#45c8d8');
}
function exec(u, id, x, y) {
  const ab = AB[id]; u.cd[id] = ab.cd || 0;
  if (ab.effect === 'speed') u.bf.speed = { mult: ab.mult, until: S.time + ab.dur };
  else if (ab.effect === 'vent') { u.heat = 0; u.sh = 0; u.shT = 0; S.fx.push({ k: 'ring', x: u.x, y: u.y, r: u.t.stats.size + 18, c: '#ffd27a', t: .8, m: .8 }); }
  else if (ab.effect === 'shield') u.bf.shield = { until: S.time + ab.dur };
  else if (ab.effect === 'heal') { u.hp = Math.min(u.t.stats.hp, u.hp + u.t.stats.hp * ab.amount); S.fx.push({ k: 'ring', x: u.x, y: u.y, r: u.t.stats.size + 14, c: '#7ed6a5', t: .8, m: .8 }); }
  else if (ab.effect === 'smoke') { S.smokes.push({ x, y, r: ab.radius, until: S.time + ab.dur }); S.fx.push({ k: 'tr', x1: u.x, y1: u.y, x2: x, y2: y, c: '#cfd6db', t: .3, m: .3 }); }
  else if (ab.effect === 'spawn') { const n = mk(ab.spawn, u.team, u.x + 30, u.y + 30); if (n && u.team === 'player') log(`${n.t.name} launched.`, 'good'); }
  else if (ab.effect === 'area') {
    const d = ab.delay || .3; S.fx.push({ k: 'tgt', x, y, r: ab.radius, t: d, m: d }); S.fx.push({ k: 'tr', x1: u.x, y1: u.y, x2: x, y2: y, c: '#ffb36b', t: .25, m: .25 });
    S.later.push({ t: d, fn: () => {
      S.fx.push({ k: 'boom', x, y, r: ab.radius, t: .7, m: .7 });
      S.units.forEach(e => { if (e.team === u.team) return; const dd = Math.hypot(e.x - x, e.y - y); if (dd > ab.radius + e.t.stats.size) return; e.hp -= ab.dmg * (1 - .5 * Math.min(1, dd / ab.radius)) * (buff(e, 'shield') ? .5 : 1); e.last = u; if (ab.slow) e.bf.slow = { mult: ab.slow, until: S.time + 6 }; });
    } });
  }
}
const eligible = id => S.sel.filter(u => u.t.abilities.includes(id));
function slots() {
  const s = [...ORDERS, ...(S.pri ? S.pri.abilities.filter(a => AB[a]) : [])].slice(0, 12);
  while (s.length < 12) s.push(null); return s;
}
function useSlot(i) {
  const id = slots()[i]; if (!id || !S.sel.length) return;
  const ab = AB[id];
  if (id === 'stop') { S.sel.forEach(u => { u.tx = null; u.tgt = null; u.pend = null; u.am = false; }); return; }
  if (id === 'hold') { const all = S.sel.every(u => u.hold); S.sel.forEach(u => u.hold = !all); S.sig = '!'; return; }
  if (ab.order || ab.target) {
    if (!ab.order && !eligible(id).some(u => !u.cd[id])) return log(`${ab.name} is not ready.`, 'bad');
    S.targeting = id; document.body.classList.add('targeting'); return;
  }
  const ready = eligible(id).filter(u => !u.cd[id]);
  if (!ready.length) return log(`${ab.name} is not ready.`, 'bad');
  ready.forEach(u => exec(u, id));
}
function applyTarget(w) {
  const id = S.targeting, ab = AB[id]; endTargeting();
  if (id === 'move' || id === 'attack') return orderMove(S.sel, w.x, w.y, id === 'attack');
  const ready = eligible(id).filter(u => !u.cd[id]); if (!ready.length) return;
  const u = ready.reduce((b, c) => dist(c, w) < dist(b, w) ? c : b);
  u.pend = { ab: id, x: w.x, y: w.y }; u.tgt = null;
  marker(w.x, w.y, '#ffb36b');
}
function endTargeting() { S.targeting = null; document.body.classList.remove('targeting'); }

// ---------- simulation ----------
function nearestFoe(u, r) {
  let best = null, bd = r;
  for (const e of S.units) { if (e.team === u.team || e.hp <= 0 || (u.team === 'player' && !e.vis)) continue; const d = dist(u, e) - e.t.stats.size; if (d <= bd) { bd = d; best = e; } }
  return best;
}
const inSmoke = p => S.smokes.some(s => Math.hypot(s.x - p.x, s.y - p.y) < s.r);
const FXC = { bullet: ['#9fe0ff', '#ffa08f'], shell: ['#ffe2a8', '#ffc28f'], beam: ['#c9f4ff', '#ffb3a8'], missile: ['#ffd27a', '#ffd27a'], blade: ['#ffffff', '#ffffff'] };
function pickZone(precise) { const wts = precise ? WR.preciseWeights : WR.zoneWeights; let r = Math.random() * (wts.head + wts.body + wts.legs); for (const z of ['head', 'body', 'legs']) { if ((r -= wts[z]) < 0) return z; } return 'body'; }
const CRIT = { head: 'sensors hit', body: 'reactor breached', legs: 'actuators hit' };
function critical(e, z) {
  if (e.crit[z]) return; e.crit[z] = true;
  S.fx.push({ k: 'ring', x: e.x, y: e.y, r: e.t.stats.size + 8, c: '#ff8a3d', t: .6, m: .6 });
  if (e.team === 'player' || e.vis) log(`${e.team === 'player' ? '' : 'Hostile '}${e.t.name}: ${CRIT[z]}.`, e.team === 'player' ? 'bad' : 'good');
}
// one hit landing on a unit: shield first, then a zone of armour
function hitUnit(e, w, dmg, src, d) {
  e.shT = 0; e.last = src;
  if (e.sh > 0) {
    e.sh -= dmg * (w.traits.breaker ? 3 : 1); e.shHit = S.time;
    if (e.sh <= 0) { e.sh = 0; S.fx.push({ k: 'ring', x: e.x, y: e.y, r: e.t.stats.size * 1.3 + 6, c: '#7fd7ff', t: .6, m: .6 }); if (e.team === 'player') log(`${e.t.name}: ward shield down.`, 'bad'); }
    return;
  }
  const def = e.t.def, z = def ? pickZone(w.traits.precise) : 'body', armr = def ? def.zones[z] : e.t.stats.armor;
  const pen = w.pen * (w.traits.sear && d <= w.range[0] ? 2 : 1), mult = armr ? clamp(pen / armr, .15, 1) : 1;
  const dealt = dmg * mult * (buff(e, 'shield') ? .5 : 1) * (1 + .1 * vet(src));
  e.hp -= dealt;
  if (def && e.hp > 0) { e.zd[z] += dealt; if (e.zd[z] > e.t.stats.hp * WR.zoneShare[z] * .5 || (w.traits.shred && mult > .5 && Math.random() < .25)) critical(e, z); }
}
function fireWeapon(u, m, e) {
  const w = m.w, d = dist(u, e) - e.t.stats.size;
  let acc = WR.baseHit + (d <= w.range[0] ? w.acc[0] : w.acc[1]) + e.t.stats.size * WR.sizeBonus - (u.crit.head ? .2 : 0);
  acc = clamp(acc * (inSmoke(e) ? .55 : 1) * (inSmoke(u) ? .75 : 1), .05, .97);
  const col = FXC[w.fx || 'bullet'][u.team === 'player' ? 0 : 1], big = w.dmg >= 60 || w.fx === 'beam';
  for (let i = 0; i < w.shots; i++) {
    let hits = Math.random() < acc ? 1 : 0;
    if (hits && w.traits.storm && Math.random() < .25) hits++;
    const sc = hits ? 0 : 40 + d * .08, tx = e.x + (Math.random() - .5) * sc + (hits ? (Math.random() - .5) * e.t.stats.size : 0), ty = e.y + (Math.random() - .5) * sc + (hits ? (Math.random() - .5) * e.t.stats.size : 0);
    if (i < 4) S.fx.push({ k: 'tr', x1: u.x, y1: u.y, x2: tx, y2: ty, c: col, t: big ? .25 : .1, m: big ? .25 : .1, w: w.fx === 'beam' ? 1.5 + w.dmg / 90 : big ? 2.5 : 1.1 });
    for (let h = 0; h < hits; h++) hitUnit(e, w, w.dmg, u, d);
    if (w.traits.blast) {
      const r = w.traits.blast; S.fx.push({ k: 'boom', x: tx, y: ty, r: r * .8, t: .4, m: .4 });
      for (const o of S.units) if (o.team !== u.team && o !== e && o.hp > 0 && Math.hypot(o.x - tx, o.y - ty) < r + o.t.stats.size) hitUnit(o, w, w.dmg * .6, u, d);
    } else if (big) S.fx.push({ k: 'boom', x: tx, y: ty, r: 10, t: .3, m: .3 });
  }
  if (m.ammo > 0) m.ammo--;
  const rd = u.t.def && u.t.def.reactor;
  if (rd) u.heat += w.heat * (u.crit.body ? 1.3 : 1);
}
// shields recharge, the reactor vents, and an overloaded reactor bites back
function systems(u, dt) {
  const d = u.t.def; if (!d) return;
  u.shT += dt; if (u.shT > d.shield.delay && u.sh < d.shield.max) u.sh = Math.min(d.shield.max, u.sh + d.shield.regen * dt);
  u.quiet = Math.max(0, u.quiet - dt);
  u.heat = Math.max(0, u.heat - d.reactor.vent * (u.crit.body ? .5 : 1) * dt);
  if (u.heat >= d.reactor.max) {
    u.hp -= u.t.stats.hp * WR.overloadDamage; u.quiet = WR.overloadQuiet; u.heat = d.reactor.max * .6;
    S.fx.push({ k: 'boom', x: u.x, y: u.y, r: u.t.stats.size * 1.2, t: .6, m: .6 });
    if (u.team === 'player' || u.vis) log(`${u.team === 'player' ? '' : 'Hostile '}${u.t.name}: reactor overload!`, u.team === 'player' ? 'bad' : 'good');
  }
}
function stepUnit(u, dt) {
  const s = u.t.stats;
  for (const k in u.cd) u.cd[k] = Math.max(0, u.cd[k] - dt);
  const strain = u.t.def && u.heat > u.t.def.reactor.max * WR.strain ? .65 : 1;
  for (const m of u.wp) m.rl -= dt * strain;
  systems(u, dt);
  if (u.pend) { const p = u.pend, ab = AB[p.ab]; if (Math.hypot(u.x - p.x, u.y - p.y) <= ab.range) { exec(u, p.ab, p.x, p.y); u.pend = null; u.tx = null; } else { u.tx = p.x; u.ty = p.y; } }
  if (u.tgt && (u.tgt.hp <= 0 || (u.team === 'player' && !u.tgt.vis))) u.tgt = null;
  const tg = u.tgt, tgD = tg ? dist(u, tg) - tg.t.stats.size : 0;
  const near = nearestFoe(u, u.range);
  const fireAt = tg && tgD <= u.range ? tg : near;
  let mx = null, my = null;
  if (tg && tgD > u.range * .9 && !u.hold) { mx = tg.x; my = tg.y; }
  else if (!tg && u.tx != null && !(u.am && near) && !u.hold) { mx = u.tx; my = u.ty; }
  else if (!tg && u.tx != null && u.hold && !u.pend) { mx = u.tx; my = u.ty; }
  let face = null;
  if (mx != null) {
    const dx = mx - u.x, dy = my - u.y, d = Math.hypot(dx, dy);
    const sp = s.speed * (u.crit.legs ? .6 : 1) * (buff(u, 'speed')?.mult || 1) * (buff(u, 'slow')?.mult || 1) * dt;
    if (d <= Math.max(3, sp)) { u.x = mx; u.y = my; if (mx === u.tx && my === u.ty) { u.tx = null; u.am = false; } }
    else { u.x += dx / d * sp; u.y += dy / d * sp; face = Math.atan2(dy, dx); }
  }
  if (fireAt) face = Math.atan2(fireAt.y - u.y, fireAt.x - u.x);
  if (face != null) { let da = face - u.a; da = Math.atan2(Math.sin(da), Math.cos(da)); u.a += clamp(da, -5 * dt, 5 * dt); }
  if (fireAt && !u.quiet) {
    const fd = dist(u, fireAt) - fireAt.t.stats.size;
    for (const m of u.wp) if (m.rl <= 0 && m.ammo !== 0 && fd <= m.w.range[1]) { fireWeapon(u, m, fireAt); m.rl = m.w.reload; }
  }
}
function enemyThink(dt) {
  S.wave -= dt; S.reinf -= dt;
  const foes = S.units.filter(u => u.team === 'enemy'), mine = S.units.filter(u => u.team === 'player');
  for (const e of foes) {
    if (e.tgt || e.tx != null) continue;
    let best = null, bd = e.t.stats.sight;
    for (const p of mine) { const d = dist(e, p); if (d < bd) { bd = d; best = p; } }
    if (best && e.t.cls !== 'artillery') e.tgt = best;
    else if (!best && e.home && Math.hypot(e.x - e.home.x, e.y - e.home.y) > 40) { e.tx = e.home.x; e.ty = e.home.y; }
  }
  for (const e of foes) if (e.tgt && e.home && Math.hypot(e.x - e.home.x, e.y - e.home.y) > 650) { e.tgt = null; e.tx = e.home.x; e.ty = e.home.y; }
  if (S.wave <= 0) {
    S.wave = 80;
    const goal = S.points.filter(p => p.own !== 'enemy').sort((a, b) => dist(a, S.ehq) - dist(b, S.ehq))[0];
    const grp = foes.filter(e => !e.tgt && e.t.cls !== 'artillery').slice(0, 3);
    if (goal && grp.length) { grp.forEach(e => e.home = { x: goal.x + (Math.random() - .5) * 80, y: goal.y + (Math.random() - .5) * 80 }); orderMove(grp, goal.x, goal.y, true); log(`Hostile movement towards ${goal.name}.`, 'bad'); }
  }
  if (S.reinf <= 0) {
    S.reinf = 60;
    if (foes.length < 14) { const pool = D.units.filter(t => t.theater === S.th), t = pool[Math.floor(Math.random() * pool.length)], u = mk(t.id, 'enemy', S.ehq.x - 60, S.ehq.y + 60); if (u) u.home = { x: S.points[2].x + (Math.random() - .5) * 120, y: S.points[2].y + (Math.random() - .5) * 120 }; }
  }
}
function update(dt) {
  S.time += dt;
  S.inc += dt;
  while (S.inc >= 1) { S.inc -= 1; const own = S.points.filter(p => p.own === 'player').length; D.resources.forEach(x => S.res[x.id] += x.base + x.perPoint * own); }
  for (const q of S.queue) q.t -= dt;
  S.queue = S.queue.filter(q => {
    if (q.t > 0) return true;
    const u = mk(q.id, 'player', S.hq.x + (Math.random() - .5) * 60, S.hq.y + (Math.random() - .5) * 60);
    if (u) { u.tx = S.hq.x + 160 + Math.random() * 80; u.ty = S.hq.y - 160 - Math.random() * 80; log(`${u.t.name} has arrived.`, 'good'); }
    return false;
  });
  for (const e of S.units) if (e.team === 'enemy') e.vis = !S.fog || S.units.some(p => p.team === 'player' && dist(p, e) <= p.t.stats.sight) || S.points.some(p => p.own === 'player' && dist(p, e) < 220);
  enemyThink(dt);
  for (const u of S.units) stepUnit(u, dt);
  S.later = S.later.filter(l => (l.t -= dt) > 0 || (l.fn(), false));
  const dead = S.units.filter(u => u.hp <= 0);
  for (const u of dead) {
    S.fx.push({ k: 'boom', x: u.x, y: u.y, r: u.t.stats.size * 2.2, t: .9, m: .9 });
    if (u.last && u.last.hp > 0) u.last.kills++;
    if (u.team === 'player') { S.lost.push(u.t.name); log(`${u.t.name} lost.`, 'bad'); } else S.killed++;
    if (u.team !== 'player' && u.vis) log(`Hostile ${u.t.name} destroyed.`, 'good');
  }
  if (dead.length) {
    S.units = S.units.filter(u => u.hp > 0);
    S.sel = S.sel.filter(u => u.hp > 0);
    for (const k in S.groups) S.groups[k] = S.groups[k].filter(u => u.hp > 0);
    if (S.insp && S.insp.hp <= 0) S.insp = null;
  }
  for (const p of S.points) {
    let a = 0, b = 0;
    for (const u of S.units) if (dist(u, p) < p.r) u.team === 'player' ? a++ : b++;
    if (a && !b) p.v = Math.min(1, p.v + dt / 7); else if (b && !a) p.v = Math.max(-1, p.v - dt / 7);
    const was = p.own;
    if (p.v >= 1) p.own = 'player'; else if (p.v <= -1) p.own = 'enemy'; else if ((p.own === 'player' && p.v <= 0) || (p.own === 'enemy' && p.v >= 0)) p.own = null;
    if (was !== p.own) log(p.own === 'player' ? `${p.name} captured.` : p.own === 'enemy' ? `${p.name} taken by the enemy.` : `${p.name} neutralised.`, p.own === 'player' ? 'good' : 'bad');
  }
  S.smokes = S.smokes.filter(s => s.until > S.time);
  if (!S.over && S.time > 2) {
    if (!S.units.some(u => u.team === 'enemy')) endBattle('win');
    else if (!S.units.some(u => u.team === 'player') && !S.queue.length) endBattle('loss');
  }
}
function endBattle(kind) {
  S.over = true; endTargeting(); menuOpen = false; $('pauseOv').hidden = true;
  const surv = S.units.filter(u => u.team === 'player').map(u => ({ ref: u.ref || null, type: u.t.id, hp: u.hp / u.t.stats.hp, kills: u.kills, paint: u.paint }));
  S.queue.forEach(q => surv.push({ ref: null, type: q.id, hp: 1, kills: 0 }));
  S.result = { kind, th: S.th, time: S.time, surv, esurv: S.units.filter(u => u.team === 'enemy').map(u => u.t.id), lost: S.lost.slice(), killed: S.killed };
  const head = { win: 'Victory', loss: 'Defeat', retreat: 'Withdrawn' }[kind];
  $('resultOv').innerHTML = `<div class="panel menu"><h2 class="${kind === 'win' ? 'good' : 'bad'}">${head}</h2>
  <dl><dt>Duration</dt><dd>${fmtT(S.time)}</dd><dt>Hostiles destroyed</dt><dd>${S.killed}</dd><dt>Units lost</dt><dd>${S.lost.length ? esc(S.lost.join(', ')) : 'None'}</dd><dt>Survivors</dt><dd>${surv.length}</dd></dl>
  <button class="btn" data-res="ok">${S.camp ? 'Return to campaign' : 'Return to menu'}</button></div>`;
  $('resultOv').hidden = false;
}

// ---------- rendering ----------
function drawUnit(u, sel) {
  const s = u.t.stats, k = s.size / 10;
  g.save(); g.translate(u.x, u.y);
  if (sel) { g.strokeStyle = '#45c8d8'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(0, 0, s.size + 4, s.size + 4, 0, 0, 7); g.stroke(); }
  if (u.sh > 0) { const hit = u.shHit && S.time - u.shHit < .25, f = u.sh / u.t.def.shield.max; g.strokeStyle = hit ? 'rgba(170,235,255,.85)' : `rgba(127,215,255,${.12 + .25 * f})`; g.lineWidth = hit ? 2.5 : 1.2; g.beginPath(); g.arc(0, 0, s.size * 1.15 + 3, 0, 7); g.stroke(); if (hit) { g.fillStyle = 'rgba(127,215,255,.12)'; g.fill(); } }
  if (buff(u, 'shield')) { g.strokeStyle = '#7fd7ff88'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, s.size + 3, 0, 7); g.stroke(); }
  g.rotate(u.a); g.scale(k, k);
  if (window.Sprites && Sprites.has(u.t.cls)) {
    // high-detail painted walker: 40-unit sprite frame mapped to 2.5x the unit radius
    const sp = Sprites.get(u.t.cls, COL[u.team], s.size > 40 ? 512 : 256, u.paint), h = SPR / 2;
    g.save(); g.translate(1.4, 2); g.globalAlpha = .4; g.drawImage(sp.shadow, -h, -h, SPR, SPR); g.restore();
    g.drawImage(sp.img, -h, -h, SPR, SPR);
  } else if (u.t.cls === 'infantry') {
    // soldiers are drawn at true scale (about 0.8 m, 2.6 px across); only the spacing scales with size
    g.scale(1 / k, 1 / k);
    g.fillStyle = COL[u.team] + '22'; g.beginPath(); g.arc(0, 0, s.size, 0, 7); g.fill();
    const men = FORM.slice(0, aliveN(u)).map(([x, y]) => [x * k * 1.1, y * k * 1.1]);
    for (const [x, y] of men) { g.fillStyle = '#0006'; g.beginPath(); g.arc(x + .5, y + .7, 1.3, 0, 7); g.fill(); }
    for (const [x, y] of men) { g.fillStyle = COL.k; g.fillRect(x, y - .3, 2.4, .6); g.fillStyle = COL[u.team]; g.beginPath(); g.arc(x, y, 1.3, 0, 7); g.fill(); }
  } else {
    if (S.th === 'ground') { g.save(); g.translate(1.2, 1.6); g.globalAlpha = .35; for (const [p] of paths(u.t.cls, aliveN(u))) { g.fillStyle = '#000'; g.fill(p); } g.restore(); }
    const tc = isWalker(u.t.cls) ? paint(COL[u.team]) : COL[u.team];
    for (const [p, r] of paths(u.t.cls, aliveN(u))) { g.fillStyle = r === 't' ? tc : COL[r]; g.fill(p); }
  }
  g.restore();
  if (sel || opt.hp || u.hp < s.hp && u === hover) {
    const w = Math.max(18, s.size * 2), f = u.hp / s.hp;
    g.fillStyle = '#000a'; g.fillRect(u.x - w / 2 - 1, u.y - s.size - 11, w + 2, 5);
    g.fillStyle = f > .5 ? '#7ed6a5' : f > .25 ? '#f0c75e' : '#ff5a4e'; g.fillRect(u.x - w / 2, u.y - s.size - 10, w * f, 3);
    if (u.t.def) {
      g.fillStyle = '#000a'; g.fillRect(u.x - w / 2 - 1, u.y - s.size - 16, w + 2, 5);
      g.fillStyle = '#7fd7ff'; g.fillRect(u.x - w / 2, u.y - s.size - 15, w * u.sh / u.t.def.shield.max, 1.5);
      const hf = u.heat / u.t.def.reactor.max; g.fillStyle = hf > WR.strain ? '#ff5a4e' : '#ffb347'; g.fillRect(u.x - w / 2, u.y - s.size - 13.2, w * Math.min(1, hf), 1.2);
    }
  }
}
let hover = null;
function render() {
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, cv.width, cv.height);
  if (!S) return;
  const z = view.z * dpr; g.setTransform(z, 0, 0, z, -view.x * z, -view.y * z);
  g.drawImage(S.ter, 0, 0);
  g.strokeStyle = '#45c8d855'; g.lineWidth = 2; g.strokeRect(0, 0, W, H);
  if (opt.grid) {
    g.strokeStyle = '#ffffff10'; g.lineWidth = 1 / view.z; g.beginPath();
    for (let x = Math.max(0, Math.floor(view.x / 100) * 100); x <= Math.min(W, view.x + vw()); x += 100) { g.moveTo(x, Math.max(0, view.y)); g.lineTo(x, Math.min(H, view.y + vh())); }
    for (let y = Math.max(0, Math.floor(view.y / 100) * 100); y <= Math.min(H, view.y + vh()); y += 100) { g.moveTo(Math.max(0, view.x), y); g.lineTo(Math.min(W, view.x + vw()), y); }
    g.stroke();
  }
  [[S.hq, 'player'], [S.ehq, 'enemy']].forEach(([p, t]) => {
    g.fillStyle = '#0008'; g.beginPath(); g.arc(p.x + 5, p.y + 6, 44, 0, 7); g.fill();
    g.fillStyle = '#1a2229'; g.strokeStyle = COL[t]; g.lineWidth = 3;
    g.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + .52; g.lineTo(p.x + Math.cos(a) * 42, p.y + Math.sin(a) * 42); } g.closePath(); g.fill(); g.stroke();
    g.fillStyle = COL[t]; g.font = '600 15px "Chakra Petch",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('HQ', p.x, p.y);
  });
  for (const p of S.points) {
    const c = p.own ? COL[p.own] : '#c9d2d8';
    g.fillStyle = c + '18'; g.strokeStyle = c + '99'; g.lineWidth = 2; g.setLineDash([8, 6]);
    g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); g.stroke(); g.setLineDash([]);
    if (Math.abs(p.v) > .001 && Math.abs(p.v) < 1) { g.strokeStyle = p.v > 0 ? COL.player : COL.enemy; g.lineWidth = 5; g.beginPath(); g.arc(p.x, p.y, p.r + 6, -1.5708, -1.5708 + Math.abs(p.v) * 6.283); g.stroke(); }
    g.fillStyle = '#0d1317'; g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); g.moveTo(p.x, p.y - 14); g.lineTo(p.x + 14, p.y); g.lineTo(p.x, p.y + 14); g.lineTo(p.x - 14, p.y); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = c; g.font = '700 13px "Chakra Petch",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(p.tag, p.x, p.y + 1);
    g.font = '600 13px "Chakra Petch",sans-serif'; g.fillStyle = '#000a'; g.fillText(p.name, p.x + 1, p.y + p.r + 17); g.fillStyle = '#e6edf2'; g.fillText(p.name, p.x, p.y + p.r + 16);
  }
  for (const s of S.smokes) { const gr = g.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r); const a = Math.min(1, (s.until - S.time) / 2); gr.addColorStop(0, `rgba(200,206,210,${.75 * a})`); gr.addColorStop(1, 'rgba(200,206,210,0)'); g.fillStyle = gr; g.beginPath(); g.arc(s.x, s.y, s.r, 0, 7); g.fill(); }
  const selSet = new Set(S.sel);
  g.setLineDash([5, 5]); g.lineWidth = 1;
  for (const u of S.sel) {
    if (u.tx != null) { g.strokeStyle = u.am ? '#ff9a4e88' : '#45c8d888'; g.beginPath(); g.moveTo(u.x, u.y); g.lineTo(u.tx, u.ty); g.stroke(); }
    if (u.tgt) { g.strokeStyle = '#ff5a4e99'; g.beginPath(); g.moveTo(u.x, u.y); g.lineTo(u.tgt.x, u.tgt.y); g.stroke(); }
    if (opt.sight) { g.strokeStyle = '#ffffff30'; g.beginPath(); g.arc(u.x, u.y, u.t.stats.sight, 0, 7); g.stroke(); g.strokeStyle = '#ff5a4e40'; g.beginPath(); g.arc(u.x, u.y, u.range || u.t.stats.range, 0, 7); g.stroke(); }
  }
  g.setLineDash([]);
  for (const u of S.units) if (u.vis) drawUnit(u, selSet.has(u) || u === S.insp);
  for (const f of S.fx) {
    const a = f.t / f.m;
    if (f.k === 'tr') { g.strokeStyle = f.c; g.globalAlpha = a; g.lineWidth = f.w || 1.5; g.beginPath(); g.moveTo(f.x1, f.y1); g.lineTo(f.x2, f.y2); g.stroke(); }
    else if (f.k === 'boom') { g.globalAlpha = a; g.fillStyle = '#ffb36b'; g.beginPath(); g.arc(f.x, f.y, f.r * (1.2 - a * .7), 0, 7); g.fill(); g.fillStyle = '#fff3d6'; g.beginPath(); g.arc(f.x, f.y, f.r * .4 * a, 0, 7); g.fill(); }
    else if (f.k === 'ring') { g.globalAlpha = a; g.strokeStyle = f.c; g.lineWidth = 2; g.beginPath(); g.arc(f.x, f.y, f.r * (1.6 - a * .6), 0, 7); g.stroke(); }
    else if (f.k === 'tgt') { g.globalAlpha = .5 + .3 * Math.sin(S.time * 14); g.strokeStyle = '#ff9a4e'; g.lineWidth = 2; g.setLineDash([10, 6]); g.beginPath(); g.arc(f.x, f.y, f.r, 0, 7); g.stroke(); g.setLineDash([]); }
    g.globalAlpha = 1;
  }
  if (S.targeting) {
    const ab = AB[S.targeting], w = toWorld(mouse.x, mouse.y);
    g.strokeStyle = '#45c8d8'; g.lineWidth = 1.5; g.setLineDash([6, 5]);
    g.beginPath(); g.arc(w.x, w.y, ab.radius || 14, 0, 7); g.stroke();
    if (ab.range) for (const u of eligible(S.targeting).filter(u => !u.cd[S.targeting])) { g.strokeStyle = '#45c8d855'; g.beginPath(); g.arc(u.x, u.y, ab.range, 0, 7); g.stroke(); }
    g.setLineDash([]);
  }
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (drag && Math.hypot(drag.x1 - drag.x0, drag.y1 - drag.y0) > 5) { g.fillStyle = '#45c8d81c'; g.strokeStyle = '#45c8d8'; g.lineWidth = 1; const x = Math.min(drag.x0, drag.x1), y = Math.min(drag.y0, drag.y1), w = Math.abs(drag.x1 - drag.x0), h = Math.abs(drag.y1 - drag.y0); g.fillRect(x, y, w, h); g.strokeRect(x + .5, y + .5, w, h); }
  if (S.paused) { g.font = '700 22px "Chakra Petch",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000b'; g.fillRect(innerWidth / 2 - 110, 62, 220, 40); g.fillStyle = '#f0c75e'; g.fillText('PAUSED', innerWidth / 2, 83); }
  if (S.targeting) { g.font = '600 14px "Chakra Petch",sans-serif'; g.textAlign = 'left'; g.fillStyle = '#000b'; const t = `${AB[S.targeting].name}: click a target, Esc to cancel`; g.fillRect(mouse.x + 16, mouse.y + 14, g.measureText(t).width + 14, 24); g.fillStyle = '#fff'; g.fillText(t, mouse.x + 23, mouse.y + 27); }
}
function renderMinimap() {
  if (!S) return;
  const sx = mm.width / W, sy = mm.height / H;
  mg.drawImage(S.ter, 0, 0, mm.width, mm.height); mg.fillStyle = '#0004'; mg.fillRect(0, 0, mm.width, mm.height);
  for (const p of S.points) { mg.fillStyle = p.own ? COL[p.own] : '#c9d2d8'; mg.fillRect(p.x * sx - 6, p.y * sy - 6, 12, 12); mg.fillStyle = '#000'; mg.fillRect(p.x * sx - 3, p.y * sy - 3, 6, 6); }
  [[S.hq, 'player'], [S.ehq, 'enemy']].forEach(([p, t]) => { mg.strokeStyle = COL[t]; mg.lineWidth = 3; mg.strokeRect(p.x * sx - 8, p.y * sy - 8, 16, 16); });
  for (const u of S.units) if (u.vis) { mg.fillStyle = S.sel.includes(u) ? '#fff' : COL[u.team]; const r = Math.max(3, u.t.stats.size * sx * 1.6); mg.fillRect(u.x * sx - r / 2, u.y * sy - r / 2, r, r); }
  mg.strokeStyle = '#fff'; mg.lineWidth = 2; mg.strokeRect(view.x * sx, view.y * sy, vw() * sx, vh() * sy);
}

// ---------- HUD ----------
function log(msg, cls = '') { const d = document.createElement('div'); d.className = cls; d.textContent = msg; const l = $('log'); l.prepend(d); while (l.children.length > 6) l.lastChild.remove(); setTimeout(() => d.remove(), 7000); }
const cmdUsed = () => S.units.filter(u => u.team === 'player').reduce((a, u) => a + u.t.cmd, 0) + S.queue.reduce((a, q) => a + TYPES[q.id].cmd, 0);
function buildRes() {
  $('res').innerHTML = D.resources.map(r => `<div class="chip" data-tip="res:${esc(r.id)}"><i style="background:${esc(r.color)}"></i><b id="r_${esc(r.id)}">0</b><small id="i_${esc(r.id)}"></small></div>`).join('') +
    `<div class="chip" data-tip="res:cmd"><i style="background:#45c8d8"></i><b id="r_cmd">0</b></div>`;
}
const costHTML = c => D.resources.filter(r => c[r.id]).map(r => `<span style="color:${esc(r.color)}">${c[r.id]}</span>`).join('');
const canAfford = t => D.resources.every(r => S.res[r.id] >= (t.cost[r.id] || 0)) && cmdUsed() + t.cmd <= D.commandCap;
function buildReq() {
  $('reqList').innerHTML = D.units.filter(t => t.theater === S.th).map(t => `<button class="ru" data-buy="${esc(t.id)}" data-tip="unit:${esc(t.id)}">${portrait(t, 'player')}<span><span class="n">${esc(t.name)}</span><span class="c">${costHTML(t.cost)}<span>⌘${t.cmd}</span></span></span></button>`).join('');
}
function deploy(id) {
  const t = TYPES[id]; if (!S || !t) return;
  if (!canAfford(t)) return log(cmdUsed() + t.cmd > D.commandCap ? 'Command limit reached.' : 'Not enough resources.', 'bad');
  D.resources.forEach(r => S.res[r.id] -= t.cost[r.id] || 0);
  S.queue.push({ id, t: t.build, m: t.build }); log(`${t.name} requested. Arriving in ${t.build} s.`);
}
function sortSel() {
  const order = D.units.map(t => t.id);
  S.sel.sort((a, b) => order.indexOf(a.t.id) - order.indexOf(b.t.id) || a.id - b.id);
  const types = [...new Set(S.sel.map(u => u.t))];
  if (!types.includes(S.pri)) S.pri = types[0] || null;
}
function selSig() { return S.sel.map(u => u.id).join(',') + '|' + (S.pri && S.pri.id) + '|' + (S.insp && S.insp.id) + '|' + S.sel.every(u => u.hold) + '|' + S.targeting; }
function buildSel() {
  sortSel();
  const cards = S.sel.slice(0, 30).map(u => `<button class="card${u.t === S.pri ? ' pri' : ''}" data-u="${u.id}" title="${esc(u.t.name)}"><svg viewBox="-16 -16 32 32">${shapeSVG(u.t, 'player', -90, u.paint)}</svg><span class="n">${u.t.stats.men ? aliveN(u) : ''}</span><span class="hp"><i style="width:${u.hp / u.t.stats.hp * 100}%"></i></span></button>`);
  if (S.sel.length > 30) cards.push(`<span class="card" style="display:grid;place-items:center">+${S.sel.length - 30}</span>`);
  $('cards').innerHTML = cards.join('');
  const sl = slots(), sel = S.sel.length > 0, allHold = sel && S.sel.every(u => u.hold);
  $('grid').innerHTML = sl.map((id, i) => id ? `<button class="slot${id === 'hold' && allHold ? ' on' : ''}${S.targeting === id ? ' arm' : ''}" data-i="${i}" data-tip="ab:${id}" ${sel ? '' : 'disabled'}><kbd>${KEYS[i]}</kbd>${icon(AB[id])}<span class="cd" style="height:0"></span><span class="cdt"></span></button>` : `<button class="slot" disabled><kbd>${KEYS[i]}</kbd></button>`).join('');
}
const traitTxt = w => Object.entries(w.traits).map(([k, v]) => (WD.TRAITS[k] || { name: k }).name + (v > 1 ? ` (${v})` : '')).join(', ');
function sysHTML(u) {
  const d = u.t.def, z = k => { const f = u.zd[k] / (u.t.stats.hp * WR.zoneShare[k]); return `<span class="zn${u.crit[k] ? ' crit' : f > .2 ? ' dmg' : ''}" title="Armour ${d.zones[k]}">${k[0].toUpperCase() + k.slice(1)} ${d.zones[k]}${u.crit[k] ? ' · ' + CRIT[k] : ''}</span>`; };
  const hf = u.heat / d.reactor.max;
  return `<div class="sysb"><label>Ward shield</label><div class="sb sh"><i style="width:${u.sh / d.shield.max * 100}%"></i><span>${Math.ceil(u.sh)} / ${d.shield.max}</span></div>
    <label>Reactor</label><div class="sb rx${hf > WR.strain ? ' hot' : ''}"><i style="width:${Math.min(100, hf * 100)}%"></i><span>${u.quiet ? 'OVERLOAD' : hf > WR.strain ? 'Straining' : Math.round(hf * 100) + '%'}</span></div></div>
    <div class="zones">${['head', 'body', 'legs'].map(z).join('')}</div>`;
}
function wpnHTML(u) {
  return `<table class="wtab"><tr><th>Weapon</th><th>Range</th><th>Shots</th><th>Dmg</th><th>Pen</th><th>Heat</th><th></th></tr>${u.wp.map(m => { const w = m.w; return `<tr title="${esc(traitTxt(w))}"><td>${esc(w.name)}<small>${esc(traitTxt(w))}</small></td><td>${w.range[0]}/${w.range[1]}</td><td>${w.shots}</td><td>${w.dmg}</td><td>${w.pen}</td><td>${w.heat}</td><td>${m.ammo === 0 ? '<b class="bad">empty</b>' : u.quiet ? '—' : m.rl <= 0 ? '●' : '○'}${m.ammo > 0 ? ` ${m.ammo}` : ''}</td></tr>`; }).join('')}</table>`;
}
function infoHTML() {
  const focus = S.pri ? S.sel.filter(u => u.t === S.pri) : S.insp ? [S.insp] : [];
  if (!focus.length) return `<div class="empty">No unit selected.<br>Drag across your forces to select them, or click an enemy to inspect it.</div>`;
  const t = focus[0].t, team = focus[0].team, s = t.stats, n = focus.length;
  const hp = focus.reduce((a, u) => a + u.hp, 0), max = s.hp * n, top = focus.reduce((b, u) => u.kills > b.kills ? u : b);
  const bf = [];
  if (focus.some(u => buff(u, 'speed'))) bf.push('Boosted'); if (focus.some(u => buff(u, 'shield'))) bf.push('Shielded'); if (focus.some(u => buff(u, 'slow'))) bf.push('Slowed'); if (focus.some(u => u.hold)) bf.push('Holding');
  return `<div class="por">${portrait(t, team, focus[0].paint)}<span class="ph">PLACEHOLDER</span></div>
  <div class="ux"><h2>${esc(t.name)}${n > 1 ? ` ×${n}` : ''}</h2><div class="role">${esc(t.role)} · ${team === 'player' ? esc(D.factions.player.name) : '<span style="color:var(--foe)">Hostile</span>'}</div>
  <div class="vet">${'▲'.repeat(vet(top))}${'△'.repeat(3 - vet(top))}</div>
  <div class="hpbar"><i style="width:${hp / max * 100}%"></i><span>${Math.ceil(hp)} / ${max}</span></div>
  ${t.def ? sysHTML(focus[0]) : `<ul class="weap">${t.weapons.map(w => `<li>${esc(w)}</li>`).join('')}</ul>`}<div class="buffs">${bf.map(b => `<span>${b}</span>`).join('')}</div></div>
  ${t.def ? wpnHTML(focus[0]) : `<dl class="stats"><dt>Armor</dt><dd>${s.armor}</dd><dt>Penetration</dt><dd>${s.pen}</dd><dt>Damage</dt><dd>${s.damage}${s.men ? ' ×' + s.men : ''}</dd><dt>Reload</dt><dd>${s.reload} s</dd><dt>Range</dt><dd>${s.range}</dd><dt>Speed</dt><dd>${s.speed}</dd><dt>Sight</dt><dd>${s.sight}</dd><dt>Kills</dt><dd>${focus.reduce((a, u) => a + u.kills, 0)}</dd></dl>`}`;
}
function updateHUD() {
  D.resources.forEach(r => { $('r_' + r.id).textContent = Math.floor(S.res[r.id]); $('i_' + r.id).textContent = '+' + (r.base + r.perPoint * S.points.filter(p => p.own === 'player').length) * 60 + '/m'; });
  $('r_cmd').textContent = cmdUsed() + ' / ' + D.commandCap;
  $('clock').textContent = fmtT(S.time);
  $('pauseBtn').textContent = S.paused ? 'Resume' : 'Pause'; $('pauseBtn').classList.toggle('on', S.paused);
  document.querySelectorAll('[data-buy]').forEach(b => b.disabled = !canAfford(TYPES[b.dataset.buy]));
  $('queue').innerHTML = S.queue.length ? 'Inbound' + S.queue.map(q => `<div class="q"><span>${esc(TYPES[q.id].name)}</span><span>${Math.ceil(q.t)} s</span></div><div class="bar"><i style="width:${(1 - q.t / q.m) * 100}%"></i></div>`).join('') : '';
  const sig = selSig(); if (sig !== S.sig) { S.sig = sig; buildSel(); }
  $('info').innerHTML = infoHTML();
  document.querySelectorAll('#cards .card[data-u]').forEach(c => { const u = S.sel.find(x => x.id == c.dataset.u); if (u) { c.querySelector('.hp i').style.width = u.hp / u.t.stats.hp * 100 + '%'; c.querySelector('.n').textContent = u.t.stats.men ? aliveN(u) : ''; } });
  document.querySelectorAll('#grid .slot[data-i]').forEach(b => {
    const id = slots()[b.dataset.i], ab = AB[id]; if (!ab || !ab.cd) return;
    const el = eligible(id), m = el.length ? Math.min(...el.map(u => u.cd[id] || 0)) : 0;
    b.querySelector('.cd').style.height = (m / ab.cd * 100) + '%'; b.querySelector('.cdt').textContent = m > 0 ? Math.ceil(m) : '';
  });
  $('groups').innerHTML = [1, 2, 3, 4, 5].map(k => { const n = (S.groups[k] || []).length; return `<button class="grp${n ? ' has' : ''}" data-g="${k}" title="Group ${k} (Ctrl+${k} to assign)">${k}<small>${n || '–'}</small></button>`; }).join('');
}
function tipHTML(key) {
  const [kind, id] = key.split(':');
  if (kind === 'ab') { const ab = AB[id], i = slots().indexOf(id); return `<b>${esc(ab.name)} <small>[${KEYS[i] || ''}]</small></b>${esc(ab.desc || '')}${ab.cd ? `<br><small>Cooldown ${ab.cd} s${ab.range ? ` · range ${ab.range}` : ''}</small>` : ''}`; }
  if (kind === 'unit') { const t = TYPES[id], s = t.stats; return `<b>${esc(t.name)}</b>${esc(t.role)}<br><small>HP ${s.hp} · armor ${s.armor} · dmg ${s.damage} · range ${s.range}<br>Command ${t.cmd} · arrives in ${t.build} s</small>`; }
  if (kind === 'res') { if (id === 'cmd') return `<b>Command</b>Units in the field and inbound, against your cap.`; const r = D.resources.find(x => x.id === id); return `<b>${esc(r.name)}</b><small>${r.base * 60}/min base, +${r.perPoint * 60}/min per captured point</small>`; }
  return '';
}

// ---------- input ----------
let drag = null, pan = null;
function pick(sx, sy) {
  const w = toWorld(sx, sy); let best = null, bd = 1e9;
  for (const u of S.units) { if (!u.vis) continue; const d = dist(u, w); if (d < u.t.stats.size + 6 && d < bd) { bd = d; best = u; } }
  return best;
}
cv.addEventListener('pointerdown', e => {
  if (!S) return;
  mouse.x = e.clientX; mouse.y = e.clientY;
  if (e.button === 1) { pan = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y }; e.preventDefault(); return; }
  if (e.button === 2) {
    if (S.targeting) return endTargeting();
    const mine = S.sel.filter(u => u.team === 'player'); if (!mine.length) return;
    const hit = pick(e.clientX, e.clientY);
    if (hit && hit.team === 'enemy') { mine.forEach(u => { u.tgt = hit; u.tx = null; u.pend = null; }); S.fx.push({ k: 'ring', x: hit.x, y: hit.y, r: hit.t.stats.size + 6, c: '#ff5a4e', t: .5, m: .5 }); }
    else { const w = toWorld(e.clientX, e.clientY); orderMove(mine, w.x, w.y, false); }
    return;
  }
  if (e.button === 0) {
    if (S.targeting) return applyTarget(toWorld(e.clientX, e.clientY));
    drag = { x0: e.clientX, y0: e.clientY, x1: e.clientX, y1: e.clientY, shift: e.shiftKey }; cv.setPointerCapture(e.pointerId);
  }
});
addEventListener('pointermove', e => {
  mouse.x = e.clientX; mouse.y = e.clientY;
  if (pan) { view.x = pan.vx - (e.clientX - pan.x) / view.z; view.y = pan.vy - (e.clientY - pan.y) / view.z; clampView(); }
  if (drag) { drag.x1 = e.clientX; drag.y1 = e.clientY; }
  if (S && e.target === cv) hover = pick(e.clientX, e.clientY);
  const tip = $('tip'), el = e.target.closest && e.target.closest('[data-tip]');
  if (el && S) { tip.innerHTML = tipHTML(el.dataset.tip); tip.style.display = 'block'; const r = tip.getBoundingClientRect(); tip.style.left = clamp(e.clientX + 14, 4, innerWidth - r.width - 4) + 'px'; tip.style.top = clamp(e.clientY - r.height - 12, 50, innerHeight - r.height - 4) + 'px'; }
  else tip.style.display = 'none';
});
addEventListener('pointerup', e => {
  pan = null;
  if (!drag || !S) return; const d = drag; drag = null;
  if (Math.hypot(d.x1 - d.x0, d.y1 - d.y0) < 6) {
    const hit = pick(d.x0, d.y0);
    if (hit && hit.team === 'player') { S.insp = null; if (d.shift) S.sel = S.sel.includes(hit) ? S.sel.filter(u => u !== hit) : [...S.sel, hit]; else S.sel = [hit]; S.pri = hit.t; }
    else if (hit) { S.sel = []; S.pri = null; S.insp = hit; }
    else if (!d.shift) { S.sel = []; S.insp = null; S.pri = null; }
  } else {
    const a = toWorld(Math.min(d.x0, d.x1), Math.min(d.y0, d.y1)), b = toWorld(Math.max(d.x0, d.x1), Math.max(d.y0, d.y1));
    const box = S.units.filter(u => u.team === 'player' && u.x >= a.x && u.x <= b.x && u.y >= a.y && u.y <= b.y);
    S.sel = d.shift ? [...new Set([...S.sel, ...box])] : box; S.insp = null; S.pri = null;
  }
});
cv.addEventListener('dblclick', e => {
  if (!S) return; const hit = pick(e.clientX, e.clientY); if (!hit || hit.team !== 'player') return;
  S.sel = S.units.filter(u => u.team === 'player' && u.t === hit.t && u.x >= view.x && u.x <= view.x + vw() && u.y >= view.y && u.y <= view.y + vh()); S.pri = hit.t;
});
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('wheel', e => {
  e.preventDefault(); const w = toWorld(e.clientX, e.clientY);
  view.z = clamp(view.z * (e.deltaY < 0 ? 1.12 : 1 / 1.12), .45, 4);
  view.x = w.x - e.clientX / view.z; view.y = w.y - e.clientY / view.z; clampView();
}, { passive: false });
let mmDrag = false;
const mmJump = e => { const r = mm.getBoundingClientRect(); centerOn((e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H - 60); };
mm.addEventListener('pointerdown', e => { if (!S) return; if (e.button === 2 && S.sel.length) { const r = mm.getBoundingClientRect(); return orderMove(S.sel, (e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H); } mmDrag = true; mm.setPointerCapture(e.pointerId); mmJump(e); });
mm.addEventListener('pointermove', e => mmDrag && mmJump(e));
mm.addEventListener('pointerup', () => mmDrag = false);
mm.addEventListener('contextmenu', e => e.preventDefault());

document.addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.res && S) { const res = S.result; $('resultOv').hidden = true; S = null; return API.onEnd && API.onEnd(res); }
  if (!S || S.over) return;
  if (t.dataset.buy) return deploy(t.dataset.buy);
  if (t.dataset.i != null) return useSlot(+t.dataset.i);
  if (t.dataset.u) { const u = S.sel.find(x => x.id == t.dataset.u); if (!u) return; if (e.shiftKey) S.sel = S.sel.filter(x => x !== u); else if (S.pri !== u.t && S.sel.length > 1) S.pri = u.t; else { S.sel = [u]; S.pri = u.t; } return; }
  if (t.dataset.g) return recall(t.dataset.g);
  if (t.dataset.s) { speed = +t.dataset.s; markSpeed(); return; }
  if (t.dataset.m) return menu(t.dataset.m);
  if (t.id === 'pauseBtn') S.paused = !S.paused;
  if (t.id === 'menuBtn') openMenu();
});
$('reqHead').addEventListener('click', () => $('req').classList.toggle('closed'));
['Hp', 'Sight', 'Grid'].forEach(k => $('opt' + k).addEventListener('change', e => opt[k.toLowerCase()] = e.target.checked));
function markSpeed() { document.querySelectorAll('[data-s]').forEach(b => b.classList.toggle('on', +b.dataset.s === speed)); }
function recall(k) {
  const gp = (S.groups[k] || []).filter(u => u.hp > 0); if (!gp.length) return;
  const same = gp.length === S.sel.length && gp.every(u => S.sel.includes(u));
  S.sel = gp.slice(); S.insp = null; S.pri = null;
  if (same) centerOn(gp.reduce((a, u) => a + u.x, 0) / gp.length, gp.reduce((a, u) => a + u.y, 0) / gp.length);
}
function openMenu() { menuOpen = true; $('pauseOv').hidden = false; menu('back'); }
function menu(m) {
  const show = id => ['menuMain', 'menuSettings', 'menuControls'].forEach(x => $(x).hidden = x !== id);
  if (m === 'resume') { menuOpen = false; $('pauseOv').hidden = true; }
  else if (m === 'settings') { show('menuSettings'); markSpeed(); }
  else if (m === 'controls') show('menuControls');
  else if (m === 'back') { show('menuMain'); $('menuMain').querySelector('.btn').focus(); }
  else if (m === 'restart') start(S.th, S.o);
  else if (m === 'retreat') endBattle('retreat');
  else if (m === 'quit') { menuOpen = false; $('pauseOv').hidden = true; S = null; API.onQuit && API.onQuit(); }
}
addEventListener('keydown', e => {
  if (!S || S.over) return;
  const k = e.key;
  if (k === 'Escape') { e.preventDefault(); if (S.targeting) return endTargeting(); return menuOpen ? menu('resume') : openMenu(); }
  if (menuOpen) return;
  if (k === ' ') { e.preventDefault(); S.paused = !S.paused; return; }
  if (/^[1-5]$/.test(k)) { if (e.ctrlKey || e.metaKey) { e.preventDefault(); S.groups[k] = S.sel.filter(u => u.team === 'player'); log(`Group ${k} set: ${S.groups[k].length} units.`); } else recall(k); return; }
  if (k === 'Tab') { e.preventDefault(); const ts = [...new Set(S.sel.map(u => u.t))]; if (ts.length > 1) S.pri = ts[(ts.indexOf(S.pri) + 1) % ts.length]; return; }
  if ((k === 'a' || k === 'A') && (e.ctrlKey || e.metaKey)) { e.preventDefault(); S.sel = S.units.filter(u => u.team === 'player'); S.pri = null; return; }
  if (k === 'b' || k === 'B') return $('req').classList.toggle('closed');
  if (k.startsWith('Arrow')) { keys[k] = true; e.preventDefault(); return; }
  const i = KEYS.indexOf(k.toUpperCase()); if (i >= 0 && !e.ctrlKey && !e.metaKey) useSlot(i);
});
addEventListener('keyup', e => keys[e.key] = false);
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
addEventListener('resize', resize);

// ---------- loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (S) {
    const p = 700 * dt / view.z;
    if (keys.ArrowLeft) view.x -= p; if (keys.ArrowRight) view.x += p; if (keys.ArrowUp) view.y -= p; if (keys.ArrowDown) view.y += p;
    if (keys.ArrowLeft || keys.ArrowRight || keys.ArrowUp || keys.ArrowDown) clampView();
    if (!S.paused && !menuOpen && !S.over) update(dt * speed);
    S.fx = S.fx.filter(f => (f.t -= dt) > 0);
    if ((hudT -= dt) <= 0) { hudT = .15; updateHUD(); }
    if ((mmT -= dt) <= 0) { mmT = .1; renderMinimap(); }
  }
  render();
  requestAnimationFrame(frame);
}
resize(); requestAnimationFrame(frame);
const API = window.GameAPI = { get S() { return S; }, start, portrait, TYPES, opt, onEnd: null, onQuit: null, get speed() { return speed; }, set speed(v) { speed = v; markSpeed(); } };
window.__game = API;
}
