// Command UI prototype: engine and HUD. Unit data lives in units.js.
{
const D = window.GAME_DATA, AB = D.abilities;
const TYPES = {}; D.units.forEach(u => TYPES[u.id] = u);
const $ = id => document.getElementById(id);
const cv = $('cv'), g = cv.getContext('2d'), mm = $('mm'), mg = mm.getContext('2d');
const W = 4500, H = 3000; // battle map size in px (about 1400 × 940 m at 3.2 px per metre)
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
// titans grow far more experienced than other units: ranks come from kills, battles fought and battles won
// (a win counts three times). Each rank adds damage, accuracy, reload speed and toughness, and every battle
// won adds a little more power. Relics from forge worlds are ancient machines with a large flat bonus.
const TITAN_RANKS = [{ at: 0, name: 'Untested' }, { at: 3, name: 'Blooded' }, { at: 8, name: 'Proven' }, { at: 15, name: 'Veteran' }, { at: 25, name: 'Ace' }, { at: 40, name: 'Legend' }];
const RELIC = { dmg: 1.3, taken: .75, reload: 1.15, acc: .08 };
const isTitan = u => !!(u.t && u.t.def) && u.t.stats.size >= 19;
const txp = u => (u.kills || 0) + 3 * (u.wins || 0) + (u.bat || 0);
const trank = u => isTitan(u) ? TITAN_RANKS.reduce((r, x, i) => txp(u) >= x.at ? i : r, 0) : 0;
// side-wide modifiers from the planet map: flanking raises an attacker's damage, ground and bastions cut a defender's damage taken
const sideMod = (u, k) => (S && S.mods && u && S.mods[u.team] && S.mods[u.team][k]) || 1;
const power = u => u ? sideMod(u, 'dmg') * (u.leg === 'cinder' ? 1.15 : 1) * (1 + .1 * vet(u)) * (1 + .07 * trank(u) + (isTitan(u) ? .01 * Math.min(25, u.wins || 0) : 0)) * (u.relic ? RELIC.dmg : 1) : 1;
const toughness = u => sideMod(u, 'taken') * (u.cov || 1) * (u.leg === 'ferrous' ? .88 : 1) * (1 - .03 * trank(u)) * (u.relic ? RELIC.taken : 1);
const quickness = u => (1 + .04 * trank(u)) * (u.relic ? RELIC.reload : 1);
const accB = u => (u.leg === 'lantern' ? .08 : 0) + .02 * trank(u) + (u.relic ? RELIC.acc : 0);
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
const wpaint = h => paint(h); // shapeSVG's own 'paint' argument hides this function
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
    case 'tank': return [['M-11 -7.5H11V-4.5H-11ZM-11 4.5H11V7.5H-11Z','k'],['M-10 -5H9L11 -3V3L9 5H-10Z','t'],['M-5 -4H2L4 -2V2L2 4H-5L-6 0Z','t'],['M-5 -4H2L3 -2.6H-4.6Z','w'],['M3 -.8H16V.8H3Z','k'],['M15 -1.3H17V1.3H15Z','k']];
    case 'tank_td': return [['M-11 -7.5H11V-4.5H-11ZM-11 4.5H11V7.5H-11Z','k'],['M-10 -5H8L11 -2.5V2.5L8 5H-10Z','t'],['M-7 -3.6H4L7 -1.6V1.6L4 3.6H-7Z','t'],['M-7 -3.6H4L5 -2.4H-6.6Z','w'],['M6 -.7H20V.7H6Z','k'],['M19 -1.2H21V1.2H19Z','k']];
    case 'tank_heavy': return [['M-12 -8.5H12V-5H-12ZM-12 5H12V8.5H-12Z','k'],['M-11 -5.6H10L12 -3.4V3.4L10 5.6H-11Z','t'],['M-6 -4.6H3L5 -2.4V2.4L3 4.6H-6L-7 0Z','t'],['M-6 -4.6H3L4 -3.2H-5.6Z','w'],['M4 -1H17V1H4Z','k'],['M16 -1.6H18.4V1.6H16Z','k'],['M-9 -3H-7V3H-9Z','k']];
    case 'tank_msl': return [['M-10.5 -7H10.5V-4.3H-10.5ZM-10.5 4.3H10.5V7H-10.5Z','k'],['M-9.6 -4.8H8.6L10.4 -3V3L8.6 4.8H-9.6Z','t'],['M-6 -3.6H3V3.6H-6Z','k'],['M-5.4 -3H2.4V-.4H-5.4ZM-5.4 .4H2.4V3H-5.4Z','w']];
    case 'walker': return [['M-3 -3L-8 -10L-6 -11L0 -4ZM-3 3L-8 10L-6 11L0 4ZM3 -3L7 -10L9 -9L4 -2ZM3 3L7 10L9 9L4 2Z','k'],['M-6 -6H4L8 0L4 6H-6L-8 0Z','t'],['M3 -4H12V-2H3ZM3 2H12V4H3Z','k']];
    case 'artillery': return [['M-8 -4L-14 -8L-13 -9.5L-7 -6ZM-8 4L-14 8L-13 9.5L-7 6Z','k'],['M-8 -5H5V5H-8Z','t'],['M0 -1.3H17V1.3H0Z','k'],['M2 -6H4V6H2Z','k']];
    case 'corvette': return [['M11 0L-8 -6L-5 0L-8 6Z','t'],['M2 -1H6V1H2Z','k'],[circ(-6, 0, 1.6),'g']];
    case 'frigate': return [['M12 0L6 -3.5H-9L-11 -2V2L-9 3.5H6Z','t'],['M-2 -3.5H2V3.5H-2Z','k'],[circ(5, 0, 1.5),'k'],['M-12.5 -1.5H-11V1.5H-12.5Z','g']];
    case 'cruiser': return [['M12 0L7 -4H-6L-11 -3V3L-6 4H7Z','t'],[circ(4, 0, 1.6) + circ(0, 0, 1.6) + circ(-4, 0, 1.6),'k'],['M-8 -1.5H-6V1.5H-8Z','h'],['M-12.5 -2H-11V2H-12.5Z','g']];
    case 'carrier': return [['M-10 -5H9L11 -3V3L9 5H-10Z','t'],['M-8 -1.5H9V1.5H-8Z','k'],['M-3 -5H1V-3H-3Z','h'],['M-11.5 -3H-10V3H-11.5Z','g']];
    // ---- Strider war-walkers (original designs, top-down, facing +x) ----
    case 'strider_l': return walker({ w: .85, plates: 'light', armR: 'auto', armL: 'blade' });
    case 'strider_a': return walker({ w: .75, plates: 'light', armR: 'auto', armL: 'blade' });
    case 'strider_m': return walker({ w: 1, plates: 'heavy', armR: 'rotary', armL: 'cannon' });
    case 'strider_r': return walker({ w: 1, plates: 'heavy', armR: 'rotary', armL: 'cannon', rack: 6 });
    case 'warframe': case 'ascendframe': case 'huntframe': case 'battleframe': case 'siegeframe': return warframe();
    case 'gunship': return [['M-3 -14H2V14H-3Z','k'],['M12 0L8 -5H-10L-12 -3V3L-10 5H8Z','t'],['M7 -.6H15V.6H7Z','k'],[circ(-6, -12, 2.2) + circ(-6, 12, 2.2) + circ(6, -12, 2.2) + circ(6, 12, 2.2),'k']];
    case 'brood': return [[circ(4, 0, 2.6) + circ(-3, -5, 2.6) + circ(-3, 5, 2.6) + circ(-7, 0, 2.6),'t'],['M5 -1L9 -3L7 0L9 3L5 1Z','w']];
    case 'beast': return [['M-6 -9L-2 -5M-6 9L-2 5M0 -10L2 -5M0 10L2 5','k'],['M-11 0C-11 -6 -4 -7 0 -5C4 -4 8 -3 9 0C8 3 4 4 0 5C-4 7 -11 6 -11 0Z','t'],['M7 -2L14 -6L10 -1ZM7 2L14 6L10 1Z','w']];
    default: return [[circ(0, 0, 8),'t']];
  }
}
const pathCache = {};
const pcls = t => t.look ? t.cls + '_' + t.look : t.cls;
function paths(cls, n) { const k = cls + n; return pathCache[k] || (pathCache[k] = parts(cls, n).map(([d, r]) => [new Path2D(d), r])); }
const fullN = t => t.stats.men || 1;
const aliveN = u => u.t.stats.men ? Math.max(1, Math.ceil(u.hp / u.t.stats.hp * u.t.stats.men)) : 1;

function shapeSVG(t, team, rot, paint) {
  if (window.Sprites && Sprites.has(t.cls)) return `<g transform="rotate(${rot})"><image href="${Sprites.url(t.cls, COL[team], paint)}" x="-17" y="-17" width="34" height="34"/></g>`;
  if (window.Sprites && Sprites.light && /^(vehicle|artillery|infantry)$/.test(t.cls)) return `<g transform="rotate(${rot})"><image href="${Sprites.url('light:' + ({ vehicle: 'buggy', artillery: 'arty', infantry: 'inf' })[t.cls], COL[team], paint)}" x="-18" y="-18" width="36" height="36"/></g>`;
  if (window.Sprites && Sprites.tank && t.cls === 'tank') return `<g transform="rotate(${rot})"><image href="${Sprites.url('tank:' + (t.look || 'std') + ':full', COL[team], paint)}" x="-19" y="-19" width="38" height="38"/></g>`;
  const k = /strider|warframe/.test(t.cls) ? (/^(warframe|ascendframe)$/.test(t.cls) ? .72 : .8) : 1;
  return `<g transform="rotate(${rot}) scale(${k})">` + parts(pcls(t), fullN(t)).map(([d, r]) => `<path d="${d}" fill="${r === 't' ? (isWalker(t.cls) ? wpaint(COL[team]) : COL[team]) : COL[r]}"/>`).join('') + '</g>';
}
const craftPics = {};
function portrait(t, team, paint) {
  // the gunship uses its painted sprite
  if (t.fly && window.Sprites && Sprites.craft) { const c = COL[team] || '#888', k = c + team; if (!craftPics[k]) craftPics[k] = Sprites.craft('gun', c, 128).img.toDataURL(); return `<svg viewBox="-16 -16 32 32" preserveAspectRatio="xMidYMid slice"><rect x="-16" y="-16" width="32" height="32" fill="#2c3727"/><image href="${craftPics[k]}" x="-17" y="-17" width="34" height="34" transform="rotate(-35)"/></svg>`; }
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
  spawn: '<path d="M3 12l8-5v10zM17 7v10M12 12h10"/>',
  cohort: '<path d="M12 3l3 5h-6zM5 13l3 5H2zM19 13l3 5h-6z"/><path d="M12 8v4M12 12l-5 3M12 12l5 3"/>',
  form: '<path d="M4 6h4v4H4zM10 6h4v4h-4zM16 6h4v4h-4zM6 14h5v5H6zM13 14h5v5h-5z"/>',
  trench: '<path d="M2 15l4-3 4 3 4-3 4 3 4-3"/><path d="M2 19h20M6 8l2 2M12 7v3M18 8l-2 2"/>',
  bunker: '<path d="M3 17h18v3H3zM5 17l2-7h10l2 7"/><path d="M9 13h6"/>',
  shells: '<path d="M7 3l2 7M12 2l1 8M17 3l-1 7"/><circle cx="12" cy="17" r="4"/><path d="M5 21h14"/>',
  burrow: '<path d="M2 18h20"/><path d="M6 18c0-6 4-9 6-9s6 3 6 9"/><path d="M12 3v4M9 5l3 2 3-2"/>',
  lift: '<path d="M3 8h18l-3 4H6zM8 12v3M16 12v3M10 15h4v5h-4z"/>',
  formb: '<path d="M6 5h5v5H6zM13 5h5v5h-5zM4 14h4v4H4zM10 14h4v4h-4zM16 14h4v4h-4z"/>',
  direct: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2"/><path d="M4 12h6M14 12h6M12 14v6"/>'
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
const fitOf = (t, fit) => t.def ? t.def.slots.map(sl => ({ slot: sl, w: WD.WEAPONS[(fit && fit[sl.id] && ((sl.options || []).includes(fit[sl.id]) || (WD.WEAPONS[fit[sl.id]] || {}).relic)) ? fit[sl.id] : sl.fit] })).filter(m => m.w)
  : t.guns ? t.guns.map((id, i) => ({ slot: { id: i ? 'coax' : 'main', name: i ? 'Coaxial' : 'Main gun' }, w: WD.WEAPONS[id] })).filter(m => m.w) : [{ slot: null, w: baseWeapon(t) }];
function arm(u, fit) {
  u.fit = fit || null;
  const all = fitOf(u.t, fit);
  u.guard = Math.max(0, ...all.map(m => m.w.traits.guard || 0)) / 100; // a shield arm: fewer hits from the front get through
  u.wp = all.filter(m => !m.w.traits.guard).map(m => ({ ...m, rl: Math.random() * m.w.reload, ammo: m.w.traits.limited || -1 }));
  u.range = Math.max(...u.wp.map(m => m.w.range[1]));
  u.melee = Math.max(0, ...u.wp.filter(m => m.w.traits.melee).map(m => m.w.range[1]));
  const d = u.t.def;
  u.sh = d ? d.shield.max : 0; u.shT = 99; u.heat = 0; u.quiet = 0; u.zd = { head: 0, body: 0, legs: 0 }; u.crit = {};
}
// hostile walkers: about half swap an arm for a close-combat weapon
// hostile walkers: some field one of the named build patterns from weapons.js
function patFit(t) {
  const ps = ((WD.PATTERNS || {})[t.id] || []).filter(p => Object.keys(p.fit).length);
  if (!t.def || !ps.length || Math.random() > .4) return null;
  return { ...Object.fromEntries(t.def.slots.map(x => [x.id, x.fit])), ...ps[Math.floor(Math.random() * ps.length)].fit };
}
function brawlFit(t) {
  if (!t.def || Math.random() > .5) return null;
  const arms = t.def.slots.filter(sl => (sl.options || []).some(o => WD.WEAPONS[o] && WD.WEAPONS[o].traits.melee) && !(WD.WEAPONS[sl.fit] && WD.WEAPONS[sl.fit].traits.melee));
  if (!arms.length || t.def.slots.some(sl => WD.WEAPONS[sl.fit] && WD.WEAPONS[sl.fit].traits.melee)) return null;
  const sl = arms[Math.floor(Math.random() * arms.length)], m = sl.options.filter(o => WD.WEAPONS[o].traits.melee);
  return { ...Object.fromEntries(t.def.slots.map(x => [x.id, x.fit])), [sl.id]: m[m.length - 1] };
}
function mk(id, team, x, y) {
  const t = TYPES[id]; if (!t) return null;
  const u = { id: uid++, t, team, x: clamp(x, 20, W - 20), y: clamp(y, 20, H - 20), a: team === 'player' ? -.7 : 2.4, ta: team === 'player' ? -.7 : 2.4, scanAt: 0, aiT: Math.random() * .5, hp: t.stats.hp, tx: null, ty: null, tgt: null, am: false, hold: false, rl: Math.random() * t.stats.reload, cd: {}, bf: {}, pend: null, kills: 0, vis: team === 'player', home: null, last: null };
  const rf = team === 'enemy' ? (patFit(t) || brawlFit(t)) : null; arm(u, rf);
  const L = S.liv && S.liv[team]; if (L) u.paint = { ...L, pat: L.pats[Math.floor(Math.random() * L.pats.length)], seed: 1 + Math.floor(Math.random() * 1e6), ...(rf ? { fit: rf } : {}) };
  S.units.push(u); return u;
}
// a random battle livery: shared colours per side, each unit rolls its own pattern
function battleLivery(team, r) {
  const L = D.liveries || {}, pick = a => a && a[Math.floor(r() * a.length)];
  const p = team === 'enemy' ? pick(L.enemyPrimary) : COL.player;
  let sc = pick(L.secondary); if (sc === p) sc = (L.secondary || [])[0];
  return { p, s: sc, t: pick(L.trim), pats: L.patterns || ['plain'] };
}
const TM = window.Terrain || null;
const BIOME_IDS = ['desert', 'urban', 'forest'];
function start(th, o = {}) {
  uid = 1;
  const r = rng(o.seed || (th === 'ground' ? 1337 : 4242)), sc = D.scenarios[th];
  if (o.colors) Object.assign(COL, o.colors); else { COL.player = D.factions.player.color; COL.enemy = D.factions.enemy.color; }
  S = { forms: {}, th, o, camp: !!o.camp, fog: o.fog !== false, over: false, lost: [], killed: 0, time: 0, units: [], fx: [], smokes: [], later: [], queue: [], sel: [], insp: null, groups: {}, targeting: null, paused: false, res: {}, inc: 0, sig: '', pri: null, dc: null, map: null, wx: 'clear', focus: new Map(), mor: { player: 100, enemy: 100 }, cohorts: [], forts: [], craters: [], beams: [], burns: [], shake: 0, req: o.camp ? REQ.start + (o.reqBonus || 0) : 0, reqMult: o.reqMult || 1, callPend: null, waves: null, hq: { x: 170, y: H - 170 }, ehq: { x: W - 170, y: 170 } };
  D.resources.forEach(x => S.res[x.id] = Math.round(x.start * (o.resMult || 1)));
  const P = [[.27, .62], [.5, .48], [.74, .36], [.36, .22], [.64, .8], [.13, .3], [.87, .7]]; // two flank points on the larger map
  S.points = sc.points.map((n, i) => ({ name: n, tag: 'ABCDEFG'[i], x: P[i][0] * W, y: P[i][1] * H, r: 75, v: i === 0 ? 1 : i === 2 || i === 3 ? -1 : 0, own: i === 0 ? 'player' : i === 2 || i === 3 ? 'enemy' : null }));
  // attack and defence: the defender starts holding every point and wins if it still holds any when the clock runs out;
  // the attacker has to take them all
  S.role = o.role || (o.camp ? (o.attack === false ? 'defend' : 'attack') : (Math.random() < .5 ? 'attack' : 'defend'));
  S.clock = o.clock || ROLE.clock;
  { const def = S.role === 'attack' ? 'enemy' : 'player'; S.points.forEach(p => { p.own = def; p.v = def === 'player' ? 1 : -1; }); }
  if (th === 'ground' && TM) {
    // a seeded battlefield: the same planet always gives the same map
    const mo = o.map || { seed: 1 + Math.floor(Math.random() * 1e9), biome: BIOME_IDS[Math.floor(Math.random() * 3)] }, pt = S.points, xy = p => [p.x, p.y];
    const keep = [...pt.map(p => ({ x: p.x, y: p.y, r: p.r + 40 })), { x: S.hq.x, y: S.hq.y, r: 170 }, { x: S.ehq.x, y: S.ehq.y, r: 170 }, { x: S.hq.x + 190, y: S.hq.y - 190, r: 170 }, { x: S.ehq.x - 120, y: S.ehq.y + 120, r: 130 }];
    const links = [[xy(S.hq), xy(pt[0])], [xy(pt[0]), xy(pt[1])], [xy(pt[1]), xy(pt[2])], [xy(pt[2]), xy(S.ehq)], [xy(pt[3]), xy(pt[1])], [xy(pt[1]), xy(pt[4])], ...(pt[5] ? [[xy(pt[5]), xy(pt[3])], [xy(pt[5]), xy(S.hq)]] : []), ...(pt[6] ? [[xy(pt[6]), xy(pt[4])], [xy(pt[6]), xy(S.ehq)]] : [])];
    S.map = TM.gen({ seed: mo.seed, biome: mo.biome, W, H, keep, links }); S.map.drawWreck = drawWreck; S.map.baseN = S.map.nid - 1; TM.ruin(S.map, mo.ruins); (mo.wrecks || []).forEach(w => TM.addWreck(S.map, w));
    S.ter = S.map.ground; S.wx = o.weather || TM.rollWeather(mo.biome); S.wxNext = 200 + Math.random() * 260;
  } else S.ter = th === 'ground' ? genGround(r) : genSpace(r);
  S.ai = { enemy: aiState('enemy', o.aiMult || .85), player: aiState('player', 1) };
  { const at = S.role === 'attack' ? 'player' : 'enemy'; S.ai[at].mult *= ROLE.attRes; S.ai[at].res && Object.keys(S.ai[at].res).forEach(k => S.ai[at].res[k] *= ROLE.attRes); if (at === 'player') for (const k in S.res) S.res[k] = Math.round(S.res[k] * ROLE.attRes); }
  S.liv = { player: o.livery || battleLivery('player', r), enemy: battleLivery('enemy', r) };
  if (!S.liv.player.pats) S.liv.player.pats = (D.liveries || {}).patterns || ['plain'];
  const all = o.roster || sc.player.map(id => ({ type: id }));
  // campaign battles: what the ships brought is all there is. Forces beyond the command cap wait in orbit
  // and are called down as room frees up; nothing new can be bought mid-battle.
  // command cap: quick battles get a large fixed cap; in a conquest each ship at the battle adds command
  const BC = D.battleCap || { quick: 140, base: 40, perShip: 25, max: 220 }, shipCap = n => Math.min(BC.max, BC.base + BC.perShip * Math.max(1, n || 1));
  // fleet support from ships in orbit: battleships give orbital strikes, carriers give air strike runs
  S.mods = o.mods || null; S.air = [];
  // the enemy's air: a strike run or two a battle, more in big fights
  // the swarm are creatures: no aircraft, no gun lines, no orbital fire
  S.esup = o.swarm ? { air: 0, art: 0 } : { air: o.camp ? (o.eships >= 3 ? 2 : 1) : 2, art: 2 }; S.eAirT = 70 + Math.random() * 40; S.eArtT = 140 + Math.random() * 60;
  S.sup = { artillery: 3 + (o.artBonus || 0), orbital: S.camp && o.support ? o.support.bomb || 0 : 0, airstrike: S.camp ? (o.support ? o.support.air || 0 : 0) : 2 }; S.supCd = { artillery: 0, orbital: 0, airstrike: 0 };
  S.cap = S.camp ? { player: shipCap(o.ships), enemy: shipCap(o.eships) } : { player: o.cap || BC.quick, enemy: o.cap || BC.quick };
  S.orbit = []; S.eorbit = [];
  const mine = S.camp ? splitOrbit(all, S.orbit) : all;
  const byNear = h => S.points.slice().sort((a, b) => dist(a, h) - dist(b, h));
  const pAnch = S.role === 'defend' ? byNear(S.hq).slice(0, 5) : null;
  mine.forEach((rr, i) => { const a = pAnch && !rr.coh ? pAnch[i % pAnch.length] : null, u = a ? mk(rr.type, 'player', a.x + (r() - .5) * 110, a.y + (r() - .5) * 110) : mk(rr.type, 'player', S.hq.x + 90 + (i % 4) * 50, S.hq.y - 90 - Math.floor(i / 4) * 50); if (u) { applyRR(u, rr); u.home = { x: u.x, y: u.y }; } });
  const anchors = S.role === 'attack' ? byNear(S.ehq).slice(0, 5) : [S.ehq, { x: S.ehq.x - 200, y: S.ehq.y + 120 }, { x: S.ehq.x - 90, y: S.ehq.y + 230 }, { x: S.ehq.x - 260, y: S.ehq.y + 260 }];
  let eList = o.enemy || sc.enemy;
  if (S.camp) { let used = 0; eList = eList.filter(id => TYPES[id]).filter(id => { const c = TYPES[id].cmd; if (used + c <= S.cap.enemy) { used += c; return true; } S.eorbit.push(id); return false; }); }
  // wave defense: nothing hostile on the field yet; the whole enemy force comes in waves after the prep time
  if (o.waves && S.role === 'defend') { S.waves = makeWaves(eList.concat(S.eorbit), o.waveGroups || (o.enemy ? null : quickWaves())); S.eorbit = []; eList = []; S.clock = 1e9; }
  eList.forEach((id, i) => { const a = anchors[i % anchors.length], u = mk(id, 'enemy', a.x + (r() - .5) * 120, a.y + (r() - .5) * 120); if (u) u.home = { x: u.x, y: u.y }; });
  // cohorts carried over from the campaign deploy together
  const byCoh = {}; mine.forEach(rr => { if (rr.coh) { const u = S.units.find(x => x.team === 'player' && x.ref === (rr.id || null) && x.t.id === rr.type && !x.coTmp); if (u) { u.coTmp = 1; (byCoh[rr.coh.id] = byCoh[rr.coh.id] || { tpl: rr.coh.tpl, us: [] }).us.push(u); } } });
  Object.values(byCoh).forEach((g, k) => { const lead = g.us.reduce((b, u) => u.t.stats.size > b.t.stats.size ? u : b); g.us.forEach((u, i) => { if (u !== lead) { u.x = lead.x + 40 + (i % 2) * 40; u.y = lead.y + 30 + Math.floor(i / 2) * 40; } }); const co = formCohort(g.us, g.tpl, true); if (co) co.key = Object.keys(byCoh)[k]; });
  aiCohorts('enemy');
  if (S.map) for (const u of S.units) unstick(u);
  // trenches, bunkers and craters left from earlier battles here; a defender with none digs a line before you arrive
  if (o.map && o.map.forts) for (const f of o.map.forts) { const n = addFort(f.k, f.x, f.y, 'player', true, f.a); if (f.hp != null && n.k === 'bunker') n.hp = f.hp; }
  if (o.map && o.map.craters) for (const c of o.map.craters) crater(c.x, c.y, c.r / 1.6);
  if (S.th === 'ground' && S.role === 'attack' && !S.forts.some(f => f.k === 'trench')) preFortify('enemy');
  if (S.th === 'ground' && o.prefort && !S.forts.some(f => f.k === 'trench')) preFortify('player'); // a Bastion World is dug in already
  S.sel = S.units.filter(u => u.team === 'player');
  const wxN = S.map ? ` · ${S.map.name} · ${TM.WEATHER[S.wx].name}` : '';
  $('thName').textContent = (o.title || sc.name) + wxN;
  view.z = 1.5; centerOn(S.hq.x + 350, S.hq.y - 250);
  buildRes(); buildReq(); $('log').innerHTML = '';
  menuOpen = false; $('pauseOv').hidden = true; $('resultOv').hidden = true; $('retreatBtn').hidden = !S.camp;
  log(`${o.title || sc.name} online. ${S.sel.length} units ready.`, 'good');
  log(S.waves ? `Wave defense: ${S.waves.groups.length} waves are coming. You have ${Math.round(S.waves.prep / 60)} minutes to dig in. Hold at least one objective until the last wave is beaten.` : S.role === 'attack' ? `You are attacking: take all ${S.points.length} objectives within ${Math.round(S.clock / 60)} minutes.` : `You are defending: hold at least one objective for ${Math.round(S.clock / 60)} minutes.`, 'good');
  if (S.map && S.wx !== 'clear') log(`Weather: ${TM.WEATHER[S.wx].name}. Visibility and accuracy reduced.`);
  S.sig = '!';
}
// a campaign unit's record: health, kills, paint and weapons carry into battle
function applyRR(u, rr) { u.ref = rr.id || null; if (rr.paint) u.paint = rr.paint; if (rr.fit) { arm(u, rr.fit); u.paint = { ...(u.paint || { p: COL.player }), fit: rr.fit }; } if (rr.hp != null) u.hp = Math.max(1, rr.hp * u.t.stats.hp); u.kills = rr.kills || 0; u.wins = rr.wins || 0; u.bat = rr.bat || 0; if (rr.name) u.name = rr.name; if (rr.leg) u.leg = rr.leg; if (rr.relic) u.relic = 1; }
// deploy cohorts and units in roster order up to the command cap; the rest go to orbit, cohorts kept whole
function splitOrbit(list, orbit) {
  const blocks = [], by = {};
  list.forEach(rr => { if (!TYPES[rr.type]) return; if (rr.coh) { if (!by[rr.coh.id]) blocks.push(by[rr.coh.id] = { coh: rr.coh, us: [] }); by[rr.coh.id].us.push(rr); } else blocks.push({ coh: null, us: [rr] }); });
  let used = 0; const out = [];
  for (const b of blocks) { const c = b.us.reduce((a, rr) => a + TYPES[rr.type].cmd, 0); if (used + c <= S.cap.player) { used += c; out.push(...b.us); } else orbit.push(b); }
  return out;
}
const orbCmd = b => b.us.reduce((a, rr) => a + TYPES[rr.type].cmd, 0);
const orbDrop = b => Math.round(Math.min(30, 8 + Math.max(...b.us.map(rr => TYPES[rr.type].build)) * .5));
function callOrbit(i) {
  const b = S.orbit[i]; if (!b) return;
  if (cmdUsed() + orbCmd(b) > S.cap.player) return log('Command limit reached. Lose or withdraw units first.', 'bad');
  S.orbit.splice(i, 1);
  const t = orbDrop(b), key = b.coh ? b.coh.id + '_' + b.coh.tpl : null;
  const nm = b.coh && COT[b.coh.tpl] ? COT[b.coh.tpl].name : TYPES[b.us[0].type].name;
  askLZ(lz => { b.us.forEach(rr => S.queue.push({ id: rr.type, t, m: t, rr, pk: key, orb: 1, lz })); log(`${nm} dropping from orbit${lz ? ' to the landing zone' : ' by your HQ'}. Landing in ${t} s.`); });
  buildReq();
}
// move a unit out of anything solid it was placed inside
function unstick(u) { if (!S.map || big(u) || u.t.fly) return; for (let i = 0; i < 12 && TM.blocked(S.map, u.x, u.y); i++) { u.x += (Math.random() - .5) * 40; u.y += (Math.random() - .5) * 40; } collide(u, 0); }

// ---------- camera ----------
const vw = () => cv.width / dpr / view.z, vh = () => cv.height / dpr / view.z;
function clampView() { view.x = clamp(view.x, -40, Math.max(-40, W - vw() + 40)); view.y = clamp(view.y, -60, Math.max(-60, H - vh() + 240)); }
function centerOn(x, y) { view.x = x - vw() / 2; view.y = y - vh() / 2 + 60; clampView(); }
const toWorld = (sx, sy) => ({ x: view.x + sx / view.z, y: view.y + sy / view.z });
function resize() { dpr = Math.min(2, devicePixelRatio || 1); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; clampView(); }

// ---------- orders and abilities ----------
function marker(x, y, c) { S.fx.push({ k: 'ring', x, y, r: 16, c, t: .5, m: .5 }); }
// group moves keep a formation facing the direction of travel, and the group moves at its slowest member's pace
// formations: a block that keeps its shape on the move; small units in front ('front') or behind ('back')
let fgSeq = 1;
function formOrder() {
  const sel = S.sel.filter(u => u.team === 'player'), ids = [...new Set(sel.map(u => u.fg).filter(Boolean))];
  const whole = ids.length === 1 && sel.every(u => u.fg === ids[0]) && S.units.filter(u => u.fg === ids[0] && u.hp > 0).every(u => sel.includes(u));
  if (whole) { const f = S.forms[ids[0]];
    if (f.mode === 'front') { f.mode = 'back'; log('Formation: big units lead, small units behind.', 'good'); }
    else { sel.forEach(u => delete u.fg); delete S.forms[ids[0]]; log('Formation broken up.'); S.sig = '!'; return; }
  } else {
    if (sel.length < 2) return;
    const id = fgSeq++; S.forms[id] = { mode: 'front' }; sel.forEach(u => u.fg = id); log(`Formation of ${sel.length} formed: small units in front.`, 'good');
  }
  // dress the ranks where they stand, facing the way most of them face
  const cx = sel.reduce((a, u) => a + u.x, 0) / sel.length, cy = sel.reduce((a, u) => a + u.y, 0) / sel.length, fa = Math.atan2(sel.reduce((a, u) => a + Math.sin(u.a), 0), sel.reduce((a, u) => a + Math.cos(u.a), 0));
  orderMove(sel, cx, cy, false, fa); S.sig = '!';
}
const fmMode = list => { const id = list[0] && list[0].fg; return id && list.every(u => u.fg === id) && S.forms[id] ? S.forms[id].mode : null; };
function orderMove(list, x, y, am, face) {
  if (!list.length) return;
  const n = list.length, cx = list.reduce((a, u) => a + u.x, 0) / n, cy = list.reduce((a, u) => a + u.y, 0) / n;
  const dir = face ?? (Math.hypot(x - cx, y - cy) > 20 ? Math.atan2(y - cy, x - cx) : list[0].a);
  const fm = fmMode(list), sorted = list.slice().sort((a, b) => (fm === 'back' ? b.t.stats.size - a.t.stats.size : a.t.stats.size - b.t.stats.size) || a.id - b.id);
  const sp = Math.max(24, Math.max(...list.map(u => u.t.stats.size)) * 2.3), cols = Math.max(1, Math.ceil(Math.sqrt(n * 1.8))), rows = Math.ceil(n / cols);
  const slow = Math.min(...list.map(u => u.t.stats.speed)), cs = Math.cos(dir), sn = Math.sin(dir);
  sorted.forEach((u, i) => {
    const row = Math.floor(i / cols), inRow = row === rows - 1 ? n - row * cols : cols, col = i % cols;
    const fw = ((rows - 1) / 2 - row) * sp, lat = (col - (inRow - 1) / 2) * sp;
    u.tx = clamp(x + cs * fw - sn * lat, 10, W - 10); u.ty = clamp(y + sn * fw + cs * lat, 10, H - 10);
    u.am = !!am; u.tgt = null; u.tgo = null; u.pend = null; u.path = null; u.face = n > 1 || face != null ? dir : null; u.gsp = n > 1 ? slow : 0; u.stuckN = 0;
  });
  if (list[0].team === 'player') marker(x, y, am ? '#ff9a4e' : '#45c8d8');
}
// right-drag: spread the selection along a line, facing away from where they stand now
function orderLine(list, a, b, am) {
  const n = list.length; if (!n) return;
  const cx = list.reduce((s, u) => s + u.x, 0) / n, cy = list.reduce((s, u) => s + u.y, 0) / n, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
  let nx = -(b.y - a.y), ny = b.x - a.x; if (nx * (mx - cx) + ny * (my - cy) < 0) { nx = -nx; ny = -ny; }
  const face = Math.atan2(ny, nx), lx = b.x - a.x, ly = b.y - a.y, L = Math.hypot(lx, ly) || 1;
  const order = list.slice().sort((p, q) => ((p.x - a.x) * lx + (p.y - a.y) * ly) - ((q.x - a.x) * lx + (q.y - a.y) * ly));
  const slow = Math.min(...list.map(u => u.t.stats.speed));
  order.forEach((u, i) => { const t = n === 1 ? .5 : i / (n - 1); u.tx = clamp(a.x + lx * t, 10, W - 10); u.ty = clamp(a.y + ly * t, 10, H - 10); u.am = !!am; u.tgt = null; u.tgo = null; u.pend = null; u.path = null; u.face = face; u.gsp = n > 1 ? slow : 0; u.stuckN = 0; });
  S.fx.push({ k: 'line', x1: a.x, y1: a.y, x2: b.x, y2: b.y, f: face, t: .8, m: .8, c: am ? '#ff9a4e' : '#45c8d8' });
}
const HEALS = 2; // repairs a unit gets per battle, from its own ability or at the HQ
function exec(u, id, x, y) {
  const ab = AB[id]; u.cd[id] = ab.cd || 0;
  if (ab.effect === 'speed') u.bf.speed = { mult: ab.mult, until: S.time + ab.dur };
  else if (ab.effect === 'airlift') { airlift(u, x, y); if (u.team === 'player') log(`Dropship inbound to lift ${u.t.name}.`, 'good'); }
  else if (ab.effect === 'vent') { u.heat = 0; u.sh = 0; u.shT = 0; S.fx.push({ k: 'ring', x: u.x, y: u.y, r: u.t.stats.size + 18, c: '#ffd27a', t: .8, m: .8 }); }
  else if (ab.effect === 'shield') u.bf.shield = { until: S.time + ab.dur };
  else if (ab.effect === 'heal' && (u.heals || 0) >= HEALS) { if (u.team === 'player') log(`${u.t.name} has no repairs left this battle.`, 'bad'); }
  else if (ab.effect === 'heal') { u.heals = (u.heals || 0) + 1; u.hp = Math.min(u.t.stats.hp, u.hp + u.t.stats.hp * ab.amount); S.fx.push({ k: 'ring', x: u.x, y: u.y, r: u.t.stats.size + 14, c: '#7ed6a5', t: .8, m: .8 }); }
  else if (ab.effect === 'smoke') { S.smokes.push({ x, y, r: ab.radius, until: S.time + ab.dur }); S.fx.push({ k: 'tr', x1: u.x, y1: u.y, x2: x, y2: y, c: '#cfd6db', t: .3, m: .3 }); }
  else if (ab.effect === 'dig') startDig(u, ab.fort, x, y);
  else if (ab.effect === 'burrow') { u.under = { x, y }; u.tgt = null; u.tx = null; S.fx.push({ k: 'ring', x: u.x, y: u.y, r: 50, c: '#8a6a4a', t: .7, m: .7 }); crater(u.x, u.y, 10); }
  else if (ab.effect === 'shells') { const mz = u.wp.find(m => m.slot && m.slot.id === 'top') || u.wp[0], o0 = mz ? muzzle(u, mz) : u; S.fx.push({ k: 'tr', x1: o0.x, y1: o0.y, x2: x, y2: y, c: '#ffb36b', t: .3, m: .3 }); S.fx.push({ k: 'tgt', x, y, r: ab.radius, t: ab.delay, m: ab.delay }); shells(u.team, x, y, ab); if (u.team === 'player') log(`${u.t.name}: siege salvo away.`, 'good'); }
  else if (ab.effect === 'spawn') { const n = mk(ab.spawn, u.team, u.x + 30, u.y + 30); if (n && u.team === 'player') log(`${n.t.name} launched.`, 'good'); }
  else if (ab.effect === 'area') {
    const d = ab.delay || .3; S.fx.push({ k: 'tgt', x, y, r: ab.radius, t: d, m: d }); const mz = u.wp.find(m => m.slot && m.slot.id === 'top') || u.wp[0], o0 = mz ? muzzle(u, mz) : u; S.fx.push({ k: 'tr', x1: o0.x, y1: o0.y, x2: x, y2: y, c: '#ffb36b', t: .25, m: .25 });
    S.later.push({ t: d, fn: () => {
      S.fx.push({ k: 'boom', x, y, r: ab.radius, t: .7, m: .7 });
      blastForts(x, y, ab.radius, ab.dmg * .5);
      S.units.forEach(e => { if (e.team === u.team || (e.t.fly && e.alt > .2)) return; const dd = Math.hypot(e.x - x, e.y - y); if (dd > ab.radius + e.t.stats.size) return; e.hp -= ab.dmg * (1 - .5 * Math.min(1, dd / ab.radius)) * (buff(e, 'shield') ? .5 : 1); e.last = u; e.hitT = S.time; if (ab.slow) e.bf.slow = { mult: ab.slow, until: S.time + 6 }; });
      if (S.map) { const pw = { dmg: ab.dmg, pen: 60, traits: { blast: ab.radius } }; for (const o of TM.near(S.map, x, y, ab.radius)) if (!o.dead && TM.edge(o, x, y).d < ab.radius * .8) hitObj(o, pw, u, .6); crater(x, y, ab.radius * .2); }
    } });
  }
}
const eligible = id => S.sel.filter(u => u.t.abilities.includes(id));
function slots() {
  const s = [...ORDERS, ...(S.pri ? S.pri.abilities.filter(a => AB[a]) : [])].slice(0, 9);
  while (s.length < 9) s.push(null);
  while (s.length < 12) s.push(null);
  if (S.sel.length >= 2 || S.sel.some(u => u.fg)) s[9] = 'form';
  if (S.sel.filter(u => isWalker(u.t.cls)).length >= 2 || S.sel.some(u => u.co)) s[10] = 'cohort';
  if (S.sel.some(canDirect)) s[11] = 'direct';
  return s;
}
function useSlot(i) {
  const id = slots()[i]; if (!id || !S.sel.length) return;
  const ab = AB[id];
  if (id === 'direct') return S.dc ? endDirect() : startDirect();
  if (id === 'cohort') return cohortOrder();
  if (id === 'form') return formOrder();
  if (id === 'stop') { S.sel.forEach(u => { u.tx = null; u.tgt = null; u.tgo = null; u.pend = null; u.am = false; u.face = null; }); return; }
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
  const id = S.targeting, ab = AB[id];
  if (id === 'landzone') { const f = S.lzFn; S.lzFn = null; endTargeting(); const z = lzOf(w); S.fx.push({ k: 'ring', x: z.x, y: z.y, r: 70, c: '#45c8d8', t: 1.2, m: 1.2 }); return f && f(z); }
  endTargeting();
  if (id === 'callin') return callIn(S.callPend, w);
  if (ab && ab.support) return fireSupport(id, w);
  if (id === 'attack') {
    const hit = S.units.find(e => e.team === 'enemy' && e.vis && dist(e, w) < e.t.stats.size + 6);
    if (hit) { S.sel.forEach(u => { u.tgt = hit; u.tx = null; u.tgo = null; }); return; }
    const ob = S.map && [...TM.near(S.map, w.x, w.y, 2)].find(o => !o.dead && o.k !== 'rubble' && TM.inside(o, w.x, w.y, 2));
    if (ob) { S.sel.forEach(u => { u.tgo = ob; u.tgt = null; u.tx = null; }); S.fx.push({ k: 'ring', x: ob.x, y: ob.y, r: (ob.r || Math.max(ob.w, ob.h) / 2) + 6, c: '#ff5a4e', t: .5, m: .5 }); return log(`Firing on the ${TM.KIND[ob.k].name.toLowerCase()}.`); }
  }
  if (id === 'move' || id === 'attack') return orderMove(S.sel, w.x, w.y, id === 'attack');
  const ready = eligible(id).filter(u => !u.cd[id]); if (!ready.length) return;
  const u = ready.reduce((b, c) => dist(c, w) < dist(b, w) ? c : b);
  u.pend = { ab: id, x: w.x, y: w.y }; u.tgt = null;
  marker(w.x, w.y, '#ffb36b');
}
// ---------- aircraft: strike jets and dropships. They fly above the battle and only anti-air guns can hit them ----------
// A craft follows legs: each leg flies to (x, y) and/or changes altitude over T seconds, then runs fn.
function craft(k, team, x, y, legs, extra) {
  const c = { k, team, x, y, alt: 1, hp: k === 'jet' ? 160 : 520, mhp: k === 'jet' ? 160 : 520, legs, leg: 0, lt: 0, trail: [], a: 0, ...extra };
  c.from = { x, y, alt: 1 }; S.air.push(c); return c;
}
// craft come in from beyond the team's own map edge, behind its HQ
function airEntry(team, tx, ty, far = 1500) { const h = hqOf(team), dx = tx - h.x, dy = ty - h.y, L = Math.hypot(dx, dy) || 1; return { x: tx - dx / L * far, y: ty - dy / L * far, ux: dx / L, uy: dy / L }; }
function airTick(dt) {
  for (const c of S.air) {
    if (c.dead) { // shot down: it trails smoke and spins in
      c.fall += dt; c.alt = Math.max(0, c.alt - dt * .8); c.x += c.vx * dt * .5; c.y += c.vy * dt * .5; c.spin = (c.spin || 0) + dt * 7;
      if (Math.random() < .7) S.fx.push({ k: 'puff', x: c.x, y: c.y - c.alt * 60, r: 10, t: 1.4, m: 1.4, c: '#2a2622', dy: -6 });
      if (c.alt <= 0 && !c.boomed) {
        c.boomed = 1; blast(c.x, c.y, c.k === 'drop' ? 70 : 45, c.k === 'drop' ? 160 : 80, null); if (c.onCrash) c.onCrash(c);
        // secondary blasts and a burning wreck that smokes for a while
        const x = c.x, y = c.y; for (let i = 1; i < 4; i++) S.later.push({ t: i * .18, fn: () => S.fx.push({ k: 'boom', x: x + (Math.random() - .5) * 50, y: y + (Math.random() - .5) * 50, r: 26 + Math.random() * 20, t: .6, m: .6 }) });
        for (let i = 0; i < 14; i++) S.later.push({ t: .4 + i * .5, fn: () => S.fx.push({ k: 'puff', x: x + (Math.random() - .5) * 20, y, r: 18, t: 3, m: 3, c: '#26221e', dy: -10 }) });
        crater(x, y, c.k === 'drop' ? 22 : 12);
      }
      continue;
    }
    const L = c.legs[c.leg]; if (!L) { c.gone = 1; continue; }
    c.lt += dt; const p = Math.min(1, c.lt / L.T), e = L.ease === false ? p : p * p * (3 - 2 * p);
    const ox = c.x, oy = c.y;
    if (L.x != null) { c.x = c.from.x + (L.x - c.from.x) * (L.ease === false ? p : e); c.y = c.from.y + (L.y - c.from.y) * (L.ease === false ? p : e); }
    if (L.alt != null) c.alt = c.from.alt + (L.alt - c.from.alt) * e;
    if (Math.hypot(c.x - ox, c.y - oy) > .5) { c.a = Math.atan2(c.y - oy, c.x - ox); c.vx = (c.x - ox) / dt; c.vy = (c.y - oy) / dt; }
    if (L.each) L.each(c, p);
    if (p >= 1) { if (L.fn) L.fn(c); c.leg++; c.lt = 0; c.from = { x: c.x, y: c.y, alt: c.alt }; }
    c.trail.push([c.x, c.y - c.alt * 60]); if (c.trail.length > 22) c.trail.shift();
    if (c.hp < c.mhp * .5 && Math.random() < .35) S.fx.push({ k: 'puff', x: c.x, y: c.y - c.alt * 60, r: 8, t: 1.2, m: 1.2, c: '#2a2622', dy: -5 });
    if (c.k === 'drop') { if (c.alt < .04 && !c.touched) { c.touched = 1; S.fx.push({ k: 'ring', x: c.x, y: c.y, r: 70, c: '#c9b48a', t: .6, m: .6 }); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; S.fx.push({ k: 'puff', x: c.x + Math.cos(a) * 46, y: c.y + Math.sin(a) * 34, r: 20, t: 1.6, m: 1.6, c: '#8a7a62', dy: -3 }); } } else if (c.alt > .2) c.touched = 0; }
    if (c.k === 'drop' && c.alt < .12 && Math.random() < .5) S.fx.push({ k: 'puff', x: c.x + (Math.random() - .5) * 60, y: c.y + (Math.random() - .5) * 40, r: 16, t: 1, m: 1, c: '#8a7a62', dy: -4 });
  }
  S.air = S.air.filter(c => !c.gone && !(c.boomed && c.fall > 1));
}
// a strike run: two jets cross the target from the team's side, dropping a line of bombs on the other side's units
function jetRun(team, w, ab) {
  const E = airEntry(team, w.x, w.y, 1600), spd = 900;
  for (const off of [-30, 30]) {
    const sx = E.x - E.uy * off, sy = E.y + E.ux * off, ex = w.x + E.ux * 1100 - E.uy * off, ey = w.y + E.uy * 1100 + E.ux * off, T = Math.hypot(ex - sx, ey - sy) / spd;
    const bombs = []; for (let i = 0; i < Math.ceil(ab.bombs / 2); i++) { const f = ((i * 2 + (off > 0 ? 1 : 0)) / (ab.bombs - 1) - .5) * ab.len; bombs.push({ f, x: w.x + E.ux * f - E.uy * off * .4 + (Math.random() - .5) * 26, y: w.y + E.uy * f + E.ux * off * .4 + (Math.random() - .5) * 26 }); }
    const d0 = Math.hypot(w.x - sx, w.y - sy);
    craft('jet', team, sx, sy, [{ x: ex, y: ey, T, ease: false, each: (c, p) => { const s = p * Math.hypot(ex - sx, ey - sy) - d0; c.alt = .55 + Math.min(.45, Math.max(0, s) / 900); for (const b of bombs) if (!b.done && s >= b.f - 120) { b.done = 1; const bx = b.x, by = b.y; S.fx.push({ k: 'bomb', x1: c.x, y1: c.y - c.alt * 60, x2: bx, y2: by, t: .45, m: .45 }); S.later.push({ t: .45, fn: () => blast(bx, by, ab.radius, ab.dmg, team) }); } } }]);
  }
}
// a dropship brings a unit down: it flies in, settles, the unit walks out, and it lifts away
function dropIn(team, x, y, onLand, onCrash) {
  const E = airEntry(team, x, y, 1300);
  return craft('drop', team, E.x, E.y, [{ x, y, alt: .35, T: 2.2 }, { alt: 0, T: .7, fn: onLand }, { alt: 0, T: .6 }, { alt: .4, T: .7 }, { x: x - E.ux * 1400, y: y - E.uy * 1400, alt: 1, T: 2.2 }], { onCrash });
}
// airlift: a dropship collects a walker, carries it across the field and sets it down
function airlift(u, x, y) {
  const E = airEntry(u.team, u.x, u.y, 1200);
  u.liftWait = true; u.tx = null; u.tgt = null;
  const c = craft('drop', u.team, E.x, E.y, [
    { x: u.x, y: u.y, alt: .35, T: 1.8, each: (c) => { c.legs[0].x = u.x; c.legs[0].y = u.y; } },
    { alt: 0, T: .6, fn: c => { if (u.hp <= 0) { c.leg = 5; return; } u.lift = c; u.liftWait = false; } },
    { alt: .45, T: .8 },
    { x, y, alt: .45, T: Math.max(1.5, Math.hypot(x - u.x, y - u.y) / 380) },
    { alt: 0, T: .7, fn: () => { if (u.lift) { u.lift = null; u.x = x; u.y = y; unstick(u); u.tx = null; if (u.team === 'player') log(`${u.t.name} set down.`, 'good'); } } },
    { alt: .4, T: .7 }, { x: x - E.ux * 1400, y: y - E.uy * 1400, alt: 1, T: 2.2 }
  ], { carry: u, onCrash: c => { u.liftWait = false; if (u.lift === c) { u.lift = null; u.x = c.x; u.y = c.y; unstick(u); u.hp -= u.t.stats.hp * .3; u.hitT = S.time; log(`The dropship carrying ${u.t.name} was shot down. It crashed with it.`, 'bad'); } } });
  return c;
}
// a unit brought down by dropship: it rides the craft in and walks off where it lands
function dropUnit(u, x, y) {
  const E = airEntry(u.team, x, y, 1300);
  const c = craft('drop', u.team, E.x, E.y, [{ x, y, alt: .35, T: 2.2 }, { alt: 0, T: .7, fn: () => { if (u.lift === c) { u.lift = null; u.x = x; u.y = y; unstick(u); } } }, { alt: 0, T: .5 }, { alt: .4, T: .7 }, { x: x - E.ux * 1400, y: y - E.uy * 1400, alt: 1, T: 2.2 }],
    { carry: u, onCrash: c => { if (u.lift === c) { u.lift = null; u.x = c.x; u.y = c.y; unstick(u); u.hp -= u.t.stats.hp * .3; u.hitT = S.time; if (u.team === 'player') log(`The dropship carrying ${u.t.name} was shot down. It crashed with it.`, 'bad'); } } });
  u.lift = c; u.x = c.x; u.y = c.y; return c;
}
const isWalkerT = t => !!t && /strider|frame/.test(t.cls);
// anti-air guns pick off craft in range, as well as firing at the ground as usual
function aaTick(dt) {
  if (!S.air.length) return;
  for (const u of S.units) {
    if (u.hp <= 0 || u.lift) continue;
    const m = u.wp.find(m => m.w.traits && m.w.traits.aa); if (!m) continue;
    u.aaT = (u.aaT || 0) - dt; if (u.aaT > 0) continue;
    const R = m.w.range[1] * 1.25, c = S.air.filter(c => c.team !== u.team && !c.dead && c.alt > .05 && Math.hypot(c.x - u.x, c.y - u.y) < R).sort((a, b) => Math.hypot(a.x - u.x, a.y - u.y) - Math.hypot(b.x - u.x, b.y - u.y))[0];
    if (!c) continue;
    u.aaT = m.w.reload * (.9 + Math.random() * .2);
    const o = muzzle(u, m), ty = c.y - c.alt * 60;
    for (let i = 0; i < m.w.shots; i++) {
      const hit = Math.random() < .55, jx = (Math.random() - .5) * (hit ? 10 : 70), jy = (Math.random() - .5) * (hit ? 10 : 70);
      S.later.push({ t: i * .07, fn: () => { S.fx.push({ k: 'tr', x1: o.x, y1: o.y, x2: c.x + jx, y2: ty + jy, c: '#ffd36b', t: .12, m: .12 }); S.fx.push({ k: 'puff', x: c.x + jx, y: ty + jy, r: 9, t: .8, m: .8, c: '#3a3530', dy: -3 }); if (hit && !c.dead) { c.hp -= m.w.dmg * 2.2; if (c.hp <= 0) { c.dead = true; c.fall = 0; c.vx = c.vx || 0; c.vy = c.vy || 0; log(u.team === 'player' ? `Enemy ${c.k === 'jet' ? 'strike jet' : 'dropship'} shot down.` : `Our ${c.k === 'jet' ? 'strike jet' : 'dropship'} was shot down.`, u.team === 'player' ? 'good' : 'bad'); } } } });
    }
  }
}
// the enemy calls in air strikes on the thickest knot of your units
function enemyAir(dt) {
  if (!S.esup || S.esup.air <= 0) return;
  S.eAirT -= dt; if (S.eAirT > 0) return;
  S.eAirT = 100 + Math.random() * 60;
  const P = S.units.filter(u => u.team === 'player' && u.seen && !u.lift); if (!P.length) return;
  const best = P.map(u => [u, P.filter(v => dist(u, v) < 200).length]).sort((a, b) => b[1] - a[1])[0][0];
  S.esup.air--; jetRun('enemy', { x: best.x, y: best.y }, AB.airstrike); log('Enemy aircraft inbound!', 'bad');
}
function drawCraft(g, c) {
  const z = c.alt, hy = c.y - z * 60, base = c.k === 'jet' ? 1.55 : c.k === 'gun' ? 2.1 : 2.4, sc = base * (1 + z * .35), spr = Sprites.craft(c.k, COL[c.team] || '#888', 256), U = v => v * sc;
  // ground shadow, sharper and darker as the craft comes down
  g.save(); g.translate(c.x + z * 36, c.y + z * 50); g.rotate(c.a); const ss = base * (1 - z * .12); g.globalAlpha = .42 - z * .2; g.drawImage(spr.shadow, -20 * ss, -20 * ss, 40 * ss, 40 * ss); g.restore();
  // downwash: dust swirling under a dropship close to the ground
  if (c.k === 'drop' && z < .3 && !c.dead) { g.save(); g.globalAlpha = (.3 - z) * 1.6; for (let i = 0; i < 3; i++) { const r = 40 + ((S.time * 60 + i * 25) % 75); g.strokeStyle = `rgba(190,170,130,${.5 - r / 230})`; g.lineWidth = 6; g.beginPath(); g.arc(c.x, c.y, r, 0, 7); g.stroke(); } g.restore(); }
  // contrails from the wingtips (jets) or engine haze (dropships)
  if (c.trail.length > 2 && !c.dead) { g.save(); g.lineCap = 'round'; for (const off of c.k === 'jet' ? [-16, 16] : [-14, 14]) { g.beginPath(); c.trail.forEach(([x, y], i) => { const a = c.a + Math.PI / 2, px = x + Math.cos(a) * U(off), py = y + Math.sin(a) * U(off); i ? g.lineTo(px, py) : g.moveTo(px, py); }); g.strokeStyle = c.k === 'jet' ? 'rgba(235,240,245,.32)' : 'rgba(170,215,255,.12)'; g.lineWidth = c.k === 'jet' ? 2.2 : 9; g.stroke(); } g.restore(); }
  g.save(); g.translate(c.x, hy); g.rotate(c.a + (c.dead ? c.spin : 0));
  if (c.k === 'jet') {
    const bank = c.dead ? 0 : Math.sin(S.time * 2.4 + c.x * .01) * .1; g.scale(1, 1 - Math.abs(bank));
    // afterburners: long flickering cones behind the two nozzles
    if (!c.dead) for (const s of [-1.6, 1.6]) { const fl = U(9 + Math.random() * 5), x0 = U(-16.6), y0 = U(s); const gr = g.createLinearGradient(x0, 0, x0 - fl, 0); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.2, '#9fe0ff'); gr.addColorStop(.5, '#ff9a3c'); gr.addColorStop(1, 'rgba(255,80,30,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(x0, y0 - U(1.1)); g.lineTo(x0 - fl, y0); g.lineTo(x0, y0 + U(1.1)); g.fill(); }
  } else if (!c.dead) {
    // lift-engine glow around each nacelle, pulsing with throttle
    const th = .55 + .25 * Math.sin(S.time * 18 + c.x) + (z < .4 ? .2 : 0);
    for (const [ex, ey] of [[-8.5, -14.2], [-8.5, 14.2], [8, -14.2], [8, 14.2]]) { const gr = g.createRadialGradient(U(ex), U(ey), 0, U(ex), U(ey), U(7.5)); gr.addColorStop(0, `rgba(210,240,255,${th})`); gr.addColorStop(.45, `rgba(110,190,255,${th * .5})`); gr.addColorStop(1, 'rgba(80,150,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(U(ex), U(ey), U(7.5), 0, 7); g.fill(); }
  }
  g.drawImage(spr.img, -20 * sc, -20 * sc, 40 * sc, 40 * sc);
  // blinking navigation and strobe lights
  if (!c.dead && Math.sin(S.time * 7 + c.y) > .6) { for (const [x, y, col] of c.k === 'jet' ? [[-8, -16.6, '#ff5a4e'], [-8, 16.6, '#6fe08a'], [-15.8, 0, '#ffffff']] : [[-18, -7.2, '#ff5a4e'], [-18, 7.2, '#6fe08a'], [19.2, 0, '#ffffff']]) { const gr = g.createRadialGradient(U(x), U(y), 0, U(x), U(y), U(2.4)); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(U(x), U(y), U(2.4), 0, 7); g.fill(); } }
  // damage: flames licking from a hit craft
  if (c.dead || c.hp < c.mhp * .5) { const n = c.dead ? 4 : 2; for (let i = 0; i < n; i++) { const fx = U(-6 + Math.random() * 10), fy = U((Math.random() - .5) * 10), r = U(2 + Math.random() * 3); const gr = g.createRadialGradient(fx, fy, 0, fx, fy, r); gr.addColorStop(0, '#fff2b0'); gr.addColorStop(.4, '#ff8a2a'); gr.addColorStop(1, 'rgba(180,40,10,0)'); g.fillStyle = gr; g.beginPath(); g.arc(fx, fy, r, 0, 7); g.fill(); } }
  g.restore();
  if (c.hp < c.mhp && !c.dead) { g.fillStyle = '#000a'; g.fillRect(c.x - 20, hy - U(21), 40, 4); g.fillStyle = c.team === 'player' ? '#45c8d8' : '#ff5a4e'; g.fillRect(c.x - 20, hy - U(21), 40 * Math.max(0, c.hp / c.mhp), 4); }
}
// a blast that ignores `from`'s team (or hits everyone when from is null)
function blast(x, y, r, dmg, from) {
  S.fx.push({ k: 'boom', x, y, r, t: .7, m: .7 });
  blastForts(x, y, r, dmg);
  S.units.forEach(e => { if ((from && e.team === from) || (e.t.fly && e.alt > .2) || e.under) return; const dd = Math.hypot(e.x - x, e.y - y); if (dd > r + e.t.stats.size) return; e.hp -= dmg * (1 - .5 * Math.min(1, dd / r)) * (buff(e, 'shield') ? .5 : 1); e.hitT = S.time; });
  if (S.map) { const pw = { dmg, pen: 80, traits: { blast: r } }; for (const o of TM.near(S.map, x, y, r)) if (!o.dead && TM.edge(o, x, y).d < r * .8) hitObj(o, pw, null, .6); crater(x, y, r * .2); }
}
function supportReady(id) { return S.sup && S.sup[id] > 0 && !(S.supCd[id] > 0); }
function fireSupport(id, w) {
  const ab = AB[id]; if (!supportReady(id)) return;
  S.sup[id]--; S.supCd[id] = ab.cd; S.reqSig = null;
  if (id === 'artillery') { log('Artillery barrage inbound. Shells hit anything in the zone.', 'good'); S.fx.push({ k: 'tgt', x: w.x, y: w.y, r: ab.radius, t: ab.delay + 5, m: ab.delay + 5 }); shells('player', w.x, w.y, ab); return; }
  if (id === 'orbital') {
    log(`Orbital strike inbound: ${ab.delay} s. Keep your own units clear.`, 'good');
    S.fx.push({ k: 'tgt', x: w.x, y: w.y, r: ab.radius, t: ab.delay, m: ab.delay });
    S.later.push({ t: ab.delay - .4, fn: () => S.fx.push({ k: 'beam', x: w.x, y: w.y, r: ab.radius, t: 1, m: 1 }) });
    S.later.push({ t: ab.delay, fn: () => { blast(w.x, w.y, ab.radius, ab.dmg, null); for (let i = 0; i < 5; i++) { const a = Math.random() * 6.28, d = Math.random() * ab.radius * .7; S.later.push({ t: .1 + i * .12, fn: () => blast(w.x + Math.cos(a) * d, w.y + Math.sin(a) * d, ab.radius * .35, ab.dmg * .25, null) }); } } });
    return;
  }
  log('Air strike run inbound.', 'good');
  S.fx.push({ k: 'tgt', x: w.x, y: w.y, r: ab.len / 2, t: 2, m: 2 });
  jetRun('player', w, ab);
}
function endTargeting() { S.targeting = null; document.body.classList.remove('targeting'); if (S.lzFn) { const f = S.lzFn; S.lzFn = null; f(null); } }
// reinforcements: the player picks a landing zone anywhere on the map; Esc (or another order) lands them by the HQ
function askLZ(fn) {
  if (S.lzFn) endTargeting();
  if (S.o.auto) return fn(null);
  S.lzFn = fn; S.targeting = 'landzone'; document.body.classList.add('targeting');
}
const lzOf = w => w ? { x: clamp(w.x, 60, W - 60), y: clamp(w.y, 60, H - 60) } : null;

// ---------- craters: shelling scars the ground, and infantry shelter in the holes ----------
function crater(x, y, r) {
  if (!S.map) return;
  TM.crater(S.map.ground.getContext('2d'), x, y, r);
  if (r >= 6) { S.craters.push({ x: Math.round(x), y: Math.round(y), r: Math.round(Math.max(14, r * 1.6)) }); if (S.craters.length > 400) S.craters.shift(); }
}
// ---------- fortifications: trenches and bunkers. Infantry dig them, with no limit and no upkeep ----------
// They belong to nobody: whoever stands in one gets the cover. Done ones are kept with the battlefield.
const FORT = { trench: { len: 130, w: 15 }, bunker: { r: 21, hp: 900 } };
const segD = (f, p) => { const dx = f.x2 - f.x1, dy = f.y2 - f.y1, L2 = dx * dx + dy * dy || 1, t = clamp(((p.x - f.x1) * dx + (p.y - f.y1) * dy) / L2, 0, 1); return Math.hypot(p.x - (f.x1 + dx * t), p.y - (f.y1 + dy * t)); };
// a trench runs across the line to the other side's HQ; a bunker's firing slit faces it
function addFort(k, x, y, team, done, a0) {
  const h = hqOf(foeOf(team)), a = a0 ?? Math.atan2(h.y - y, h.x - x), L = FORT.trench.len / 2;
  const f = k === 'trench' ? { k, x, y, a, x1: x - Math.sin(a) * L, y1: y + Math.cos(a) * L, x2: x + Math.sin(a) * L, y2: y - Math.cos(a) * L, w: FORT.trench.w, p: done ? 1 : 0, done: !!done }
    : { k, x, y, a, r: FORT.bunker.r, hp: FORT.bunker.hp, p: done ? 1 : 0, done: !!done };
  S.forts.push(f); if (done && k === 'trench') bakeTrench(f);
  return f;
}
// the trench is cut into the ground canvas: a zigzag fire-bay line, spoil heaped toward the enemy,
// duckboards on the floor, sandbags on the lip and a belt of wire out front
function bakeTrench(f) {
  const c = (S.map ? S.map.ground : S.ter).getContext('2d'), L = Math.hypot(f.x2 - f.x1, f.y2 - f.y1), ux = (f.x2 - f.x1) / L, uy = (f.y2 - f.y1) / L, fx = Math.cos(f.a), fy = Math.sin(f.a);
  const pts = []; let o = 4;
  for (let s = 0; s <= L; s += 18) { const s2 = Math.min(L, s + 18); pts.push([s, o], [s2, o]); o = -o; }
  const P = (s, off, fwd = 0) => [f.x1 + ux * s + fx * (off + fwd), f.y1 + uy * s + fy * (off + fwd)];
  const line = (fwd, w, col, cap = 'butt') => { c.beginPath(); pts.forEach(([s, off], i) => { const [x, y] = P(s, off, fwd); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.lineWidth = w; c.strokeStyle = col; c.lineCap = cap; c.lineJoin = 'miter'; c.stroke(); };
  c.save();
  line(9, f.w + 12, 'rgba(96,78,52,.55)', 'round');      // spoil heap (parapet) on the enemy side
  line(-7, f.w + 2, 'rgba(84,70,50,.35)', 'round');      // parados behind
  line(0, f.w + 3, '#4a3b2a'); line(0, f.w, '#30251a');   // the cut
  line(0, f.w * .5, '#4a3a28');                          // floor
  c.lineWidth = 1.1; c.strokeStyle = '#6e5a3a';           // duckboards
  for (let i = 0; i < pts.length; i += 2) { const [s0, off] = pts[i], s1 = pts[i + 1] ? pts[i + 1][0] : s0; for (let s = s0 + 2; s < s1; s += 3.2) { const [ax, ay] = P(s, off - f.w * .18), [bx, by] = P(s, off + f.w * .18); c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke(); } }
  for (let i = 0; i < pts.length; i += 2) { const [s0, off] = pts[i], s1 = pts[i + 1] ? pts[i + 1][0] : s0; for (let s = s0 + 2; s < s1; s += 4.5) { // sandbags on the front lip
    const [x, y] = P(s, off, f.w / 2 + 2.5); c.fillStyle = Math.random() < .5 ? '#a08c62' : '#8a7650'; c.beginPath(); c.ellipse(x, y, 2.6, 1.7, Math.atan2(uy, ux), 0, 7); c.fill(); c.strokeStyle = 'rgba(40,30,20,.6)'; c.lineWidth = .5; c.stroke(); } }
  // barbed wire on pickets, out in front
  c.strokeStyle = 'rgba(60,58,55,.85)'; c.lineWidth = .7; c.beginPath();
  for (let s = 0; s <= L; s += 7) { const [x, y] = P(s, 0, f.w + 22 + Math.sin(s * .7) * 2); s ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
  for (let s = 0; s <= L; s += 7) { const [x, y] = P(s, 0, f.w + 22); c.beginPath(); c.moveTo(x - 2.4, y - 2.4); c.lineTo(x + 2.4, y + 2.4); c.moveTo(x + 2.4, y - 2.4); c.lineTo(x - 2.4, y + 2.4); c.stroke(); }
  c.restore();
}
function bunkerRubble(f) {
  crater(f.x, f.y, 14);
  const c = (S.map ? S.map.ground : S.ter).getContext('2d');
  for (let i = 0; i < 14; i++) { const a = Math.random() * 6.28, d = Math.random() * f.r * 1.2; c.fillStyle = Math.random() < .5 ? '#7d7a72' : '#5d5a54'; c.fillRect(f.x + Math.cos(a) * d - 2, f.y + Math.sin(a) * d - 2, 3 + Math.random() * 4, 3 + Math.random() * 3); }
}
function breakBunker(f, why) {
  if (f.dead) return; f.dead = true; f.hp = 0; bunkerRubble(f);
  S.fx.push({ k: 'boom', x: f.x, y: f.y, r: 34, t: .7, m: .7 });
  for (let i = 0; i < 6; i++) S.fx.push({ k: 'puff', x: f.x + (Math.random() - .5) * 30, y: f.y + (Math.random() - .5) * 30, r: 14, t: 2.4, m: 2.4, c: '#8d8578', dy: -6 });
  if (why) log(why);
}
// blasts wear bunkers down
function blastForts(x, y, r, dmg) { for (const f of S.forts) if (f.k === 'bunker' && !f.dead) { const d = Math.hypot(f.x - x, f.y - y); if (d < r + f.r) { f.hp -= dmg * (1 - .5 * Math.min(1, d / r)); if (f.hp <= 0) breakBunker(f); } } }
// how much a unit's position shields it: trench, bunker or crater. Rechecked twice a second.
function coverOf(u) {
  u.slowT = false;
  if (big(u) || u.t.fly) return 1;
  let m = 1;
  for (const f of S.forts) {
    if (!f.done || f.dead) continue;
    if (f.k === 'trench') { if (segD(f, u) < f.w) { if (u.t.cls === 'infantry') m = Math.min(m, .5); else u.slowT = true; } }
    else if (Math.hypot(f.x - u.x, f.y - u.y) < f.r + 3) m = Math.min(m, u.t.cls === 'infantry' ? .45 : .6);
  }
  if (m === 1 && u.t.cls === 'infantry') for (const c of S.craters) if (Math.hypot(c.x - u.x, c.y - u.y) < c.r) { m = .75; break; }
  return m;
}
// a squad digging: it stays put, and a full squad digs faster than a broken one
function digTick(u, dt) {
  const d = u.dig, f = d.f;
  if (u.tx != null || u.tgt || u.retreat || f.dead || S.forts.indexOf(f) < 0) { if (!f.done) S.forts.splice(S.forts.indexOf(f), 1); u.dig = null; return; }
  f.p += dt / d.m * (u.t.stats.men ? .5 + .5 * aliveN(u) / u.t.stats.men : 1) * (u.team === 'player' && S.waves && S.waves.prep > 0 ? 1.6 : 1);
  if (Math.random() < dt * 3) S.fx.push({ k: 'puff', x: f.x + (Math.random() - .5) * (f.k === 'trench' ? 60 : 20), y: f.y + (Math.random() - .5) * 20, r: 6, t: 1, m: 1, c: '#7a6448', dy: -4 });
  if (f.p >= 1) { f.p = 1; f.done = true; u.dig = null; if (f.k === 'trench') bakeTrench(f); if (u.team === 'player') log(`${u.t.name}: ${f.k === 'trench' ? 'trench dug' : 'bunker finished'}.`, 'good'); }
}
function startDig(u, k, x, y) {
  if (S.map && TM.blocked(S.map, x, y)) { if (u.team === 'player') log('Can’t dig there.', 'bad'); return; }
  if (u.dig) return;
  const f = addFort(k, x, y, u.team, false); u.dig = { f, m: AB[k].build }; u.tx = null; u.tgt = null;
  if (u.team === 'player') log(`${u.t.name} digging in.`);
}
function drawFort(g, f) {
  if (f.dead) return;
  if (f.k === 'trench') { // unfinished: a marked-out line that fills in as it is dug
    if (f.done) return;
    g.save(); g.strokeStyle = '#d8c79a'; g.globalAlpha = .7; g.setLineDash([6, 5]); g.lineWidth = 2; g.beginPath(); g.moveTo(f.x1, f.y1); g.lineTo(f.x2, f.y2); g.stroke(); g.setLineDash([]);
    g.strokeStyle = '#2a2018'; g.globalAlpha = .85; g.lineWidth = f.w * .8; g.beginPath(); g.moveTo(f.x1, f.y1); g.lineTo(f.x1 + (f.x2 - f.x1) * f.p, f.y1 + (f.y2 - f.y1) * f.p); g.stroke(); g.restore(); return;
  }
  g.save(); g.translate(f.x, f.y); g.rotate(f.a);
  const r = f.r, p = f.done ? 1 : f.p;
  g.globalAlpha = f.done ? 1 : .55 + .45 * p;
  // sandbag ring
  for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; g.fillStyle = i % 2 ? '#8f7c55' : '#a38f66'; g.beginPath(); g.ellipse(Math.cos(a) * (r + 3), Math.sin(a) * (r + 3), 3.4, 2.2, a + 1.57, 0, 7); g.fill(); }
  // poured concrete: an octagon with a bevelled roof and a firing slit toward the enemy
  const oct = k => { g.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + .39; g.lineTo(Math.cos(a) * r * k, Math.sin(a) * r * k); } g.closePath(); };
  oct(1); const gr = g.createLinearGradient(-r, -r, r, r); gr.addColorStop(0, '#b9b6ad'); gr.addColorStop(.5, '#8f8c84'); gr.addColorStop(1, '#5e5c57'); g.fillStyle = gr; g.fill(); g.strokeStyle = '#3c3a36'; g.lineWidth = 1.2; g.stroke();
  oct(.62); g.fillStyle = '#a3a097'; g.fill(); g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = .8; g.stroke();
  g.fillStyle = '#121416'; g.fillRect(r * .62, -r * .42, r * .36, r * .84);
  g.fillStyle = '#5a5850'; for (const [x, y] of [[-6, -6], [6, -6], [-6, 6], [6, 6], [0, 0]]) { g.beginPath(); g.arc(x * r / 21, y * r / 21, .9, 0, 7); g.fill(); }
  if (f.done && f.hp < FORT.bunker.hp * .5) { g.strokeStyle = '#2b2926'; g.lineWidth = 1; g.beginPath(); g.moveTo(-r * .7, -r * .2); g.lineTo(-r * .2, r * .1); g.lineTo(r * .1, -r * .4); g.moveTo(-r * .1, r * .3); g.lineTo(r * .3, r * .7); g.stroke(); }
  if (!f.done) { g.rotate(-f.a); g.strokeStyle = '#ffd27a'; g.lineWidth = 2.5; g.globalAlpha = 1; g.beginPath(); g.arc(0, 0, r + 8, -1.57, -1.57 + p * 6.283); g.stroke(); }
  g.restore();
}
// a defender that saw the attack coming: trench lines and a bunker in front of each objective it holds
function preFortify(team) {
  const th = hqOf(foeOf(team));
  for (const p of S.points) if (p.own === team) {
    const a = Math.atan2(th.y - p.y, th.x - p.x), cx = p.x + Math.cos(a) * 95, cy = p.y + Math.sin(a) * 95;
    for (const s of [-1, 1]) { const x = cx - Math.sin(a) * s * 70, y = cy + Math.cos(a) * s * 70; if (!TM || !S.map || !TM.blocked(S.map, x, y)) addFort('trench', x, y, team, true, a); }
    const bx = p.x + Math.cos(a) * 40, by = p.y + Math.sin(a) * 40; if (!S.map || !TM.blocked(S.map, bx, by)) addFort('bunker', bx, by, team, true, a);
  }
}

// ---------- artillery: shells fall in groups on an area, hitting everyone there ----------
function shells(team, x, y, ab) {
  for (let gI = 0; gI < ab.groups; gI++) {
    const ga = Math.random() * 6.28, gd = ab.groups > 1 ? Math.random() * ab.radius * .55 : 0, gx = x + Math.cos(ga) * gd, gy = y + Math.sin(ga) * gd;
    for (let k = 0; k < ab.shells; k++) {
      const a = Math.random() * 6.28, d = Math.sqrt(Math.random()) * ab.spread, sx = gx + Math.cos(a) * d, sy = gy + Math.sin(a) * d, t = ab.delay + gI * 2.4 + k * .28 + Math.random() * .2;
      S.later.push({ t: Math.max(.05, t - .7), fn: () => S.fx.push({ k: 'shellin', x: sx, y: sy, t: .7, m: .7 }) });
      S.later.push({ t, fn: () => { blast(sx, sy, 44, ab.dmg, null); S.fx.push({ k: 'puff', x: sx, y: sy, r: 26, t: 2.6, m: 2.6, c: '#5a5146', dy: -8 }); } });
    }
  }
}
// the enemy's guns: a couple of barrages a battle on your thickest knot of units, dug in or not
function enemyArt(dt) {
  if (!S.esup || !(S.esup.art > 0)) return;
  S.eArtT -= dt; if (S.eArtT > 0) return;
  S.eArtT = 110 + Math.random() * 70;
  const P = S.units.filter(u => u.team === 'player' && u.seen && !u.lift && !u.t.fly); if (P.length < 3) return;
  const best = P.map(u => [u, P.filter(v => dist(u, v) < 220).length + (u.cov < 1 ? .5 : 0)]).sort((a, b) => b[1] - a[1])[0][0];
  S.esup.art--; shells('enemy', best.x, best.y, { ...AB.artillery, groups: 2 }); log('Incoming enemy artillery!', 'bad');
}

// ---------- requisition: campaign battles earn it every second; it calls in infantry and tanks ----------
const REQ = { start: 120, base: 3, perPoint: 1.2, gunships: 3 };
const callable = () => D.units.filter(t => t.theater === 'ground' && !t.swarm && /^(infantry|vehicle|tank)$/.test(t.cls));
const reqCost = t => Math.round((t.cost.credits + 1.5 * (t.cost.alloys || 0) + (t.cost.fuel || 0)) * .55);
const reqRate = () => (REQ.base + REQ.perPoint * S.points.filter(p => p.own === 'player').length) * (S.role === 'attack' ? ROLE.attRes : 1) * (S.reqMult || 1);
const canCall = t => S.req >= reqCost(t) && cmdUsed() + t.cmd <= S.cap.player;
function callUnit(id) {
  const t = TYPES[id]; if (!t) return;
  if (!canCall(t)) return log(cmdUsed() + t.cmd > S.cap.player ? 'Command limit reached.' : 'Not enough requisition.', 'bad');
  // attacking: you pick a landing zone and a gunship flies the unit in; defending: it drops near your HQ
  if (!S.o.auto) { S.callPend = id; S.targeting = 'callin'; document.body.classList.add('targeting'); return; }
  S.req -= reqCost(t);
  S.queue.push({ id, t: 7, m: 7, orb: 1, temp: 1 }); log(`${t.name} called in. Dropship landing by the HQ in 7 s.`);
}
const gunships = () => S.units.filter(u => u.team === 'player' && u.t.fly && !u.leaving);
function callIn(id, w) {
  const t = TYPES[id]; S.callPend = null; if (!t || !canCall(t)) return;
  S.req -= reqCost(t);
  // an empty gunship already on station picks it up from the HQ edge if one is free; otherwise a new one comes in
  const E = airEntry('player', w.x, w.y, 1500), sx = clamp(E.x, 20, W - 20), sy = clamp(E.y, 20, H - 20);
  const g2 = mk('gs_vulture', 'player', sx, sy); if (!g2) return;
  g2.alt = .5; g2.cargo = [id]; g2.tx = w.x; g2.ty = w.y; g2.am = false; g2.a = Math.atan2(w.y - sy, w.x - sx); g2.lz = { x: w.x, y: w.y };
  S.fx.push({ k: 'tgt', x: w.x, y: w.y, r: 60, t: 3, m: 3 });
  log(`Gunship inbound with ${t.name}. Select it to steer it; it lands when it reaches its move order.`, 'good');
}
// the gunship sets down, the squad or tank rolls off, and it lifts again
function flyTick(u, dt) {
  u.alt = u.alt ?? .5;
  if (u.land) {
    const L = u.land; L.t += dt; u.tx = null; u.tgt = null;
    if (L.t < .9) u.alt = .5 * (1 - L.t / .9);
    else if (!L.done) {
      L.done = 1; u.alt = 0;
      S.fx.push({ k: 'ring', x: u.x, y: u.y, r: 60, c: '#c9b48a', t: .6, m: .6 });
      for (const id of u.cargo) { const n = mk(id, u.team, u.x + Math.cos(u.a) * 26, u.y + Math.sin(u.a) * 26); if (n) { n.temp = 1; unstick(n); n.tx = n.x + Math.cos(u.a) * 70; n.ty = n.y + Math.sin(u.a) * 70; n.a = n.ta = u.a; log(`${n.t.name} is down.`, 'good'); } }
      u.cargo = [];
    } else if (L.t > 1.5) { u.alt = Math.min(.5, (L.t - 1.5) / .8 * .5); if (L.t > 2.3) { u.land = null; u.alt = .5;
      // only so many gunships stay on station; extra ones head home
      const on = gunships().filter(x => !x.cargo.length); if (on.length > REQ.gunships) { u.leaving = true; const h = airEntry('player', u.x, u.y, 1600); u.tx = clamp(h.x, 10, W - 10); u.ty = clamp(h.y, 10, H - 10); u.am = false; log('Gunship heading back to the fleet.'); } } }
    return true;
  }
  if (u.cargo && u.cargo.length && u.tx == null && !u.tgt) { u.land = { t: 0 }; return true; }
  if (u.leaving && u.tx == null) { u.gone = true; return true; }
  return false;
}

// ---------- wave defense: defending only. Time to dig in, then the attack comes in waves ----------
function makeWaves(list, groups) {
  let G = groups;
  if (!G) {
    const all = list.filter(id => TYPES[id]).slice().sort((a, b) => TYPES[a].cmd - TYPES[b].cmd), n = clamp(Math.ceil(all.length / 5), 3, 5), tot = n * (n + 1) / 2;
    G = []; let i0 = 0;
    for (let k = 1; k <= n; k++) { const c = k === n ? all.length - i0 : Math.max(1, Math.round(all.length * k / tot)); G.push(all.slice(i0, i0 + c)); i0 += c; }
    G = G.filter(g => g.length);
  }
  return { prep: S.o.prep ?? 300, groups: G, i: 0, t: 0, last: 0 };
}
// quick battles: five waves that grow, the last one led by a titan
function quickWaves() {
  if (S.o.swarm) { // the swarm comes in floods: broods first, beasts and hulks later, maybe a tunneler at the end
    const G = []; for (let k = 0; k < 5; k++) { const g = []; for (let i = 0; i < 5 + k * 3; i++) g.push(i % 4 === 3 && k ? 'sw_spitter' : 'sw_skitter'); for (let i = 0; i < k; i++) g.push(i % 2 ? 'sw_bile' : 'sw_ravager'); G.push(g); }
    G[4].push('sw_tunneler', Math.random() < .5 ? 'sw_behemoth' : 'sw_sporecol'); return G;
  }
  const pool = D.units.filter(t => t.theater === 'ground' && !t.swarm && t.stats.size < 19 && t.cls !== 'artillery'), G = [];
  for (let k = 0; k < 5; k++) { const g = []; for (let i = 0; i < 3 + k * 2; i++) g.push(pool[Math.floor(Math.random() * pool.length)].id); G.push(g); }
  G[4].push('sd_warden'); return G;
}
function launchWave() {
  const V = S.waves, grp = V.groups[V.i++]; if (!grp) return;
  V.last = grp.length; V.t = 150;
  const ent = [{ x: W - 170, y: 170 }, { x: W * .62, y: 70 }, { x: W - 70, y: H * .45 }];
  grp.forEach((id, k) => {
    const e = ent[k % ent.length], u = mk(id, 'enemy', e.x + (Math.random() - .5) * 140, e.y + (Math.random() - .5) * 140); if (!u) return; unstick(u);
    const p = S.points.slice().sort((a, b) => (dist(a, e) + (a.own === 'enemy' ? 900 : 0)) - (dist(b, e) + (b.own === 'enemy' ? 900 : 0)))[k % 2];
    u.home = { x: p.x + (Math.random() - .5) * 90, y: p.y + (Math.random() - .5) * 90 }; u.tx = u.home.x; u.ty = u.home.y; u.am = true;
  });
  aiCohorts('enemy');
  log(V.i === V.groups.length ? `Final wave: ${grp.length} hostiles inbound!` : `Wave ${V.i} of ${V.groups.length}: ${grp.length} hostiles inbound.`, 'bad');
  buildReq();
}
function waveTick(dt) {
  const V = S.waves; if (!V || V.i >= V.groups.length) return;
  if (V.prep > 0) { V.prep -= dt; if (V.prep <= 0) { V.prep = 0; launchWave(); } return; }
  V.t -= dt;
  const left = S.units.filter(u => u.team === 'enemy').length;
  if (V.t <= 0 || left <= Math.floor(V.last * .25)) launchWave();
}
const wavesDone = () => !S.waves || (S.waves.prep <= 0 && S.waves.i >= S.waves.groups.length);

// ---------- simulation ----------
const big = u => u.t.stats.size >= 19;                                   // titans see over buildings and wade through terrain
const crusher = u => isWalker(u.t.cls) && u.t.stats.size >= 11;          // knights trample trees and hedges
const canDirect = u => !!u && u.team === 'player' && (isWalker(u.t.cls) || u.t.cls === 'tank');
const wxv = () => (TM && S.map ? TM.WEATHER[S.wx] : null) || { sight: 1, acc: 1 };
const sightOf = u => u.t.stats.sight * wxv().sight * (u.leg === 'lantern' ? 1.25 : 1);
const inSmoke = p => S.smokes.some(s => Math.hypot(s.x - p.x, s.y - p.y) < s.r);
const arcs = w => w.fx === 'missile' || (w.fx === 'shell' && (w.traits.blast || 0) >= 40); // lobbed: ignores buildings in the way
// every weapon's own look in battle: style of shot, colours, size, and what the hit looks like.
//  s: tracer | twin | shell | lob | beam | bolt | missile | flame
//  c: main colour, c2: core colour, w: width, L: streak length, jag: lightning, wave: heat shimmer,
//  rings: rail rings, dash: pulse bolts, wob: missile weave, smoke: trail length, h: lob height, imp: impact look
const FXP = {
  // knight guns
  twin_autocannon:   { s: 'twin', c: '#ffd36b', w: 1.2, L: .3, o: 1.6, imp: 'spark' },
  siege_cannon:      { s: 'shell', c: '#ffcf8a', w: 2.6, smoke: .5, imp: 'dust' },
  rotary_cannon:     { s: 'tracer', c: '#ffe08a', w: 1, L: .22, imp: 'spark' },
  stubbers:          { s: 'tracer', c: '#fff2b0', w: .7, L: .18, imp: 'spark' },
  storm_repeater:    { s: 'tracer', c: '#ff8a6b', w: .8, L: .2, imp: 'spark' },
  missile_rack:      { s: 'missile', c: '#ffcf6b', wob: 3, smoke: .45, head: 2.2, imp: 'boom' },
  rail_rifle:        { s: 'beam', c: '#a9e8ff', c2: '#ffffff', w: .8, rings: 5, life: .35, imp: 'spark' },
  thermal_lance:     { s: 'beam', c: '#ff9a4a', c2: '#fff1c8', w: 2, wave: 1.4, imp: 'scorch' },
  flame_projector:   { s: 'flame', c: '#ff9a3c', cols: ['#ffe08a', '#ff9a3c', '#c2410c'], w: 1 },
  light_las:         { s: 'beam', c: '#ff5b5b', c2: '#ffe0e0', w: .9, dash: 2, imp: 'scorch' },
  flak_pod:          { s: 'tracer', c: '#c8d8ff', w: .7, L: .15, imp: 'pop' },
  pulse_impeller:    { s: 'bolt', c: '#6be3ff', c2: '#e8fbff', r: 1.6, n: 1, imp: 'spark' },
  scorch_carronade:  { s: 'beam', c: '#ff6a2a', c2: '#ffe0a0', w: 3, wave: 2.5, life: .4, imp: 'scorch' },
  thunder_cannon:    { s: 'shell', c: '#ffb36b', w: 1.8, smoke: .25, imp: 'dust' },
  // tanks and support
  tank_cannon:       { s: 'shell', c: '#ffe2a8', w: 2.2, smoke: .35, imp: 'dust' },
  lance_gun:         { s: 'shell', c: '#e6f2ff', w: 1.6, L: .5, smoke: .2, imp: 'spark' },
  breaker_cannon:    { s: 'shell', c: '#ffb070', w: 3, smoke: .6, imp: 'dust' },
  hunter_missiles:   { s: 'missile', c: '#9fe0ff', wob: 1, smoke: .6, head: 2.4, imp: 'boom' },
  charge_cannon:     { s: 'beam', c: '#6fd0ff', c2: '#ffffff', w: 6, rings: 7, life: .55, imp: 'melt' },
  flak_quad:         { s: 'tracer', c: '#ffd36b', w: .9, L: .2, imp: 'spark' },
  flak_launcher:     { s: 'tracer', c: '#ffe7a0', w: 1.1, L: .3, imp: 'spark' },
  pyre_flamer:       { s: 'flame', c: '#ff9a3c', cols: ['#fff2b0', '#ff8a2a', '#b8320c'], w: 1.3 },
  demolisher_gun:    { s: 'shell', c: '#ffc070', w: 3.8, smoke: .6, imp: 'quake' },
  colossus_cannon:   { s: 'shell', c: '#ffe2a8', w: 4.2, smoke: .7, imp: 'quake' },
  sponson_las:       { s: 'beam', c: '#ff6060', c2: '#fff0f0', w: 1.2, dash: 1, imp: 'scorch' },
  coax_mg:           { s: 'tracer', c: '#fff2b0', w: .6, L: .16, imp: 'spark' },
  // titan guns
  arc_lance:         { s: 'beam', c: '#7fd7ff', c2: '#ffffff', w: 1.4, jag: 6, imp: 'arcs' },
  heavy_arc_lance:   { s: 'beam', c: '#5fb8ff', c2: '#ffffff', w: 2.2, jag: 9, imp: 'arcs' },
  heavy_rotary:      { s: 'tracer', c: '#ffd27a', w: 1.4, L: .24, imp: 'spark' },
  twin_heavy_rotary: { s: 'twin', c: '#ffc860', w: 1.4, L: .24, o: 2.4, imp: 'spark' },
  sunfire_cannon:    { s: 'beam', c: '#ffb43a', c2: '#fffbe0', w: 7, wave: 4, life: .55, imp: 'melt' },
  doom_gatling:      { s: 'twin', c: '#ffb040', w: 2, L: .3, o: 3.4, imp: 'dust' },
  tower_batteries:   { s: 'beam', c: '#ff5a3b', c2: '#fff0e8', w: 1.8, dash: 3, imp: 'scorch' },
  maw_mandibles:     { melee: 'claw', c: '#ff8ab4', big: 1 },
  acid_torrent:      { s: 'tracer', c: '#9ef03a', w: 3.2, L: .4, imp: 'melt' },
  spore_mortar:      { s: 'lob', c: '#c8ff6a', w: 4, h: 160, smoke: 1, imp: 'quake' },
  las_turret:        { s: 'beam', c: '#ff3b3b', c2: '#fff0f0', w: 1.6, dash: 3, imp: 'scorch' },
  fusion_cannon:     { s: 'beam', c: '#ffd27a', c2: '#fffbe0', w: 5, wave: 3, life: .45, imp: 'melt' },
  quake_mortar:      { s: 'lob', c: '#ffcf8a', w: 3, h: 90, imp: 'quake' },
  apex_missiles:     { s: 'missile', c: '#ffb34a', wob: 5, smoke: .7, head: 2.8, imp: 'boom' },
  spinal_lance:      { s: 'beam', c: '#b48cff', c2: '#ffffff', w: 3.4, rings: 9, life: .5, imp: 'melt' },
  plasma_scourge:    { s: 'bolt', c: '#7fd7ff', c2: '#f0fdff', r: 3.2, n: 1, trail: 1, imp: 'plasma' },
  inferno_gun:       { s: 'flame', c: '#ff9a3c', cols: ['#fff6c0', '#ffb030', '#e2410c'], w: 1.6 },
  grand_bombard:     { s: 'lob', c: '#ffe2a8', w: 4.4, h: 160, imp: 'quake' },
  ripper_claw:       { melee: 'claw', c: '#ffd9a0' },
  crusher_claw:      { melee: 'claw', c: '#ffb070', big: 1 },
  breach_fist:       { melee: 'fist', c: '#9fe0ff' },
  shock_blade:       { melee: 'blade', c: '#9fe0ff' },
  rend_claws:        { melee: 'claw', c: '#f6c0dc' },
  bone_scythes:      { melee: 'claw', c: '#ffe0ee', big: 1 },
  tunnel_maw:        { melee: 'claw', c: '#ff9ab0', big: 1 },
  acid_spit:         { s: 'tracer', c: '#b6f04a', w: 1.6, L: .25, imp: 'spark' },
  bile_mortar:       { s: 'lob', c: '#b6f04a', w: 3.4, h: 130, imp: 'quake' },
  chain_cleaver:     { melee: 'saw', c: '#ffd36b' },
  piston_spike:      { melee: 'spike', c: '#ffffff' },
  grapple_claw:      { melee: 'claw', c: '#ffe08a' },
  reaver_axe:        { melee: 'axe', c: '#ff9b4a' },
  charge_lance:      { melee: 'thrust', c: '#9fe0ff' },
  pile_driver:       { melee: 'spike', c: '#ffcf8a', big: 1 },
  // titan options
  hammer_revolver:   { s: 'shell', c: '#ffe0b0', w: 2.6, smoke: .3, imp: 'dust' },
  twin_las_destructor:{ s: 'beam', c: '#ff4f6a', c2: '#fff0f4', w: 1.5, dash: 2, o: 2, imp: 'scorch' },
  thunder_gatling:   { s: 'tracer', c: '#ffb050', w: 2, L: .28, imp: 'dust' },
  magma_lance:       { s: 'beam', c: '#ff5a1a', c2: '#ffe08a', w: 4, wave: 2, life: .5, imp: 'melt' },
  burst_laser:       { s: 'beam', c: '#ff2a2a', c2: '#ffffff', w: 2.4, dash: 4, life: .35, imp: 'scorch' },
  barrage_launcher:  { s: 'lob', c: '#ffcf6b', w: 2, h: 120, smoke: 1, imp: 'boom' },
  sunfall_annihilator:{ s: 'bolt', c: '#ffe27a', c2: '#ffffff', r: 5, n: 1, trail: 1, imp: 'melt' },
  cyclone_cannon:    { s: 'twin', c: '#ffd27a', w: 1.2, L: .2, o: 3, imp: 'spark' },
  skyfall_rack:      { s: 'missile', c: '#ff7a4a', wob: .5, smoke: 1, head: 4, imp: 'quake' },
  // relics
  ember_lance:       { s: 'beam', c: '#ff7a2a', c2: '#fff6d0', w: 3.6, jag: 4, wave: 1, life: .45, imp: 'melt' },
  halo_projector:    { s: 'beam', c: '#e9b84a', c2: '#fffbe8', w: 1.2, jag: 3, dash: 2, imp: 'arcs' },
  sunspear:          { s: 'beam', c: '#ffe27a', c2: '#ffffff', w: 2.2, rings: 4, imp: 'scorch' },
  phase_blade:       { melee: 'phase', c: '#c9a0ff' },
  // shoulder mounts
  shoulder_missiles: { s: 'missile', c: '#ffd27a', wob: 2, smoke: .35, head: 1.8, imp: 'boom' },
  shoulder_autocannon:{ s: 'twin', c: '#ffe08a', w: 1, L: .22, o: 1, imp: 'spark' },
  shoulder_las:      { s: 'beam', c: '#ff7070', c2: '#fff0f0', w: 1.1, imp: 'scorch' },
  flak_battery:      { s: 'tracer', c: '#c8d8ff', w: .8, L: .14, imp: 'pop' }
};
// unit classes with built-in weapons (placeholders)
const FXP_CLS = { infantry: { s: 'tracer', c: '#fff0a0', w: .5, L: .12, imp: 'none' }, vehicle: { s: 'tracer', c: '#ffe08a', w: .8, L: .18, imp: 'spark' }, artillery: { s: 'lob', c: '#ffcf8a', w: 2.6, h: 110, imp: 'quake' } };
// knights fire the same guns as titans, but their effects are drawn to their own size
const fxSc = u => u && isWalkerT(u.t) ? clamp(u.t.stats.size / 24, .42, 1) : 1, fxScaled = new Map();
const fxpOf = (u, w) => { const P = fxpBase(u, w), k = fxSc(u); if (k >= 1) return P; const key = P; let m = fxScaled.get(key); if (!m) fxScaled.set(key, m = {}); const q = Math.round(k * 20) / 20;
  return m[q] || (m[q] = { ...P, w: (P.w || 1.2) * q, r: P.r && P.r * q, wave: P.wave && P.wave * q, jag: P.jag && P.jag * q, small: q }); };
const fxpBase = (u, w) => FXP[WID.get(w)] || FXP_CLS[u.t.cls] || { s: w.fx === 'beam' ? 'beam' : w.fx === 'missile' ? 'missile' : w.fx === 'flame' ? 'flame' : w.fx === 'shell' ? 'shell' : 'tracer', c: FXC[w.fx || 'bullet'][0], w: 1.2 };
const FXC = { bullet: ['#9fe0ff', '#ffa08f'], shell: ['#ffe2a8', '#ffc28f'], beam: ['#c9f4ff', '#ffb3a8'], missile: ['#ffd27a', '#ffd27a'], blade: ['#ffffff', '#ffffff'], flame: ['#ffb347', '#ffb347'] };
function pickZone(precise) { const wts = precise ? WR.preciseWeights : WR.zoneWeights; let r = Math.random() * (wts.head + wts.body + wts.legs); for (const z of ['head', 'body', 'legs']) { if ((r -= wts[z]) < 0) return z; } return 'body'; }
const CRIT = { head: 'sensors hit', body: 'reactor breached', legs: 'actuators hit' };
const CRITT = { head: 'turret hit', body: 'engine hit', legs: 'tracks hit' };
function critical(e, z) {
  if (e.crit[z]) return; e.crit[z] = true;
  S.fx.push({ k: 'ring', x: e.x, y: e.y, r: e.t.stats.size + 8, c: '#ff8a3d', t: .6, m: .6 });
  if (e.team === 'player' || e.vis) log(`${e.team === 'player' ? '' : 'Hostile '}${e.t.name}: ${(e.t.cls === 'tank' ? CRITT : CRIT)[z]}.`, e.team === 'player' ? 'bad' : 'good');
}
// one hit landing on a unit: shield first, then a zone of armour
// battle pace: weapons hit for less, points take longer to turn and morale wears down slowly,
// so fights last and position (cover, flanks, rear shots) decides more of them
const ROLE = { clock: 1500, attLoss: .6, attRes: 1.3 }; // seconds the defender must hold out
const PACE = { loss: 1.1, dmg: .5, cap: 11, drain: .035, drainAfter: 90, rear: 1.3, cover: 1.25 };
function hitUnit(e, w, dmg, src, d) {
  if (e.lift || e.under) return; // in the air or underground: out of reach
  if (e.t.fly) dmg *= w.traits.aa ? 2 : e.alt > .2 ? .3 : 1; // gunships: small arms barely scratch them in the air, flak tears them up
  e.shT = 0; e.last = src; e.hitT = S.time;
  if (e.sh > 0 && !w.traits.melee) {
    e.sh -= dmg * PACE.dmg * (w.traits.breaker ? 3 : 1) * power(src); e.shHit = S.time;
    if (e.sh <= 0) { e.sh = 0; S.fx.push({ k: 'ring', x: e.x, y: e.y, r: e.t.stats.size * 1.3 + 6, c: '#7fd7ff', t: .6, m: .6 }); if (e.team === 'player') log(`${e.t.name}: ward shield down.`, 'bad'); }
    return;
  }
  const def = e.t.def, z = def ? pickZone(w.traits.precise) : e.t.cls === 'tank' ? pickZone(false) : 'body', armr = def ? def.zones[z] : e.t.stats.armor;
  const pen = w.pen * (w.traits.sear && d <= w.range[0] ? 2 : 1), mult = armr ? clamp(pen / armr, .15, 1) : 1;
  const dealt = dmg * mult * (buff(e, 'shield') ? .5 : 1) * power(src) * toughness(e) * (w.traits.titanbane && e.t.stats.size >= 19 ? 1.5 : 1) * (coB(e, 'bastion') && e.tx == null && !e.tgo && e !== S.dc ? .8 : 1) * (S.o.fort === e.team ? .8 : 1) * PACE.dmg * rearHit(e, src) * guardHit(e, src);
  e.hp -= dealt;
  if ((def || e.t.cls === 'tank') && e.hp > 0) { e.zd[z] += dealt; if (e.zd[z] > e.t.stats.hp * WR.zoneShare[z] * .5 || (w.traits.shred && mult > .5 && Math.random() < .25) || (src && src.dug && mult > .5 && Math.random() < HOLD.crit)) critical(e, z); }
}
// a shield arm blunts hits that come from the front half
function guardHit(e, src) {
  if (!e.guard || !src || src.x == null) return 1;
  let da = Math.atan2(src.y - e.y, src.x - e.x) - e.a; da = Math.atan2(Math.sin(da), Math.cos(da));
  return Math.abs(da) < 1.3 ? 1 - e.guard : 1;
}
// shots into the back of a walker or tank find thinner armour
function rearHit(e, src) {
  if (!src || src.x == null || !(e.t.def || e.t.cls === 'tank')) return 1;
  let da = Math.atan2(e.y - src.y, e.x - src.x) - e.a; da = Math.atan2(Math.sin(da), Math.cos(da));
  return Math.abs(da) < .9 ? PACE.rear : 1;
}
// ---- terrain damage ----
function hitObj(o, w, src, mult = 1) {
  if (!S.map || !o || o.dead) return;
  const amt = w.dmg * mult * clamp(w.pen / o.arm, .2, 1.2) * (w.traits.blast ? 1.6 : 1) * (w.traits.melee ? 2 : 1);
  if (TM.damage(S.map, o, amt)) collapsed(o, src);
}
function collapsed(o, src) {
  const sz = o.r || Math.max(o.w, o.h) / 2;
  if (o.k === 'tree') return;
  S.fx.push({ k: 'boom', x: o.x, y: o.y, r: Math.min(60, sz * .9), t: .8, m: .8 });
  for (let i = 0; i < Math.min(10, sz / 4); i++) S.fx.push({ k: 'puff', x: o.x + (Math.random() - .5) * sz, y: o.y + (Math.random() - .5) * sz, r: 10 + Math.random() * sz * .5, t: 2 + Math.random() * 2, m: 4, c: '#8d8578' });
  if (o.k === 'bld') {
    // a collapsing building hurts anyone sheltering against it
    for (const u of S.units) if (u.hp > 0 && !big(u) && TM.edge(o, u.x, u.y).d < u.t.stats.size + 6) { u.hp -= u.t.stats.hp * (u.t.cls === 'infantry' ? .35 : .12); u.last = src; }
    if (S.map.objs.indexOf(o) >= 0 && (Math.abs(o.x - view.x - vw() / 2) < vw() && Math.abs(o.y - view.y - vh() / 2) < vh())) log('Building collapsed.');
  }
}
// blast at a point: units of the other side and terrain nearby
function splash(u, w, x, y, skip) {
  const r = w.traits.blast; S.fx.push({ k: 'boom', x, y, r: r * .8, t: .4, m: .4 });
  for (const o of S.units) if (o.team !== u.team && o !== skip && o.hp > 0 && Math.hypot(o.x - x, o.y - y) < r + o.t.stats.size) hitUnit(o, w, w.dmg * .6, u, 0);
  if (S.map) {
    for (const ob of TM.near(S.map, x, y, r)) if (!ob.dead && TM.edge(ob, x, y).d < r * .7) hitObj(ob, w, u, .5);
    if (r >= 26 && Math.random() < .6) crater(x, y, r * .25);
  }
}
// ---- shooting ----
function blockOf(u, e) {
  if (!S.map || big(u) || big(e)) return null;
  const b = TM.lineBlock(S.map, u.x, u.y, e.x, e.y, e.t.stats.size + 4);
  return b && TM.edge(b.o, u.x, u.y).d > u.t.stats.size + 4 ? b : null; // a building right next to the shooter does not block
}
// ---- sustained beams: the heaviest energy weapons hold their beam on for a second or two ----
// Damage is spread over the burn and lands on whatever is under the beam's end. Under direct control the beam's end
// follows the mouse, so you can drag it across a line of enemies. Look: layered additive glow (wide haze, coloured body,
// white-hot core), a flickering wavy path, muzzle flare, a molten splash where it lands and a glowing scar left on the ground.
const SUS = { sunfire_cannon: 2, fusion_cannon: 1.7, spinal_lance: 1.8, magma_lance: 1.6, ember_lance: 1.3, charge_cannon: 1.2, thermal_lance: 1, scorch_carronade: .9 };
const susOf = w => w && w.shots === 1 && SUS[WID.get(w)];
const BEAMK = 1.1; // a beam held on target lands a little more than one shot's damage, for the risk of the long burn
function startBeam(u, m, e, pt, bonus) {
  const w = m.w, dur = susOf(w), P = fxpOf(u, w);
  if (S.beams.some(b => b.u === u && b.m === m)) return;
  const miss = e ? clamp(1 - (WR.baseHit + w.acc[1] + e.t.stats.size * WR.sizeBonus + bonus), 0, .8) : 0, ma = Math.random() * 6.283, md = miss * (60 + Math.random() * 60);
  const st = e ? { x: e.x + Math.cos(ma) * md, y: e.y + Math.sin(ma) * md } : { x: pt.x, y: pt.y };
  S.beams.push({ u, m, w, P, e, pt, x: st.x, y: st.y, t: 0, dur, tick: 0, man: u === S.dc, sd: Math.random() * 1e3 });
  spend(u, m); m.rl = Math.max(m.rl, dur + .4);
  const o = muzzle(u, m); S.fx.push({ k: 'flash', x: o.x, y: o.y, a: Math.atan2(st.y - o.y, st.x - o.x), r: 4 + (P.w || 2) * 2, c: P.c, t: .3, m: .3 });
  shake(1.5 + (P.w || 2) * .4);
}
function beamTick(dt) {
  S.beams = S.beams.filter(b => {
    const u = b.u, w = b.w; b.t += dt;
    if (u.hp <= 0 || u.lift || b.t > b.dur + .3) { if (u.hp > 0 && b.ex != null) crater(b.ex, b.ey, 5 + (b.P.w || 2)); return false; }
    const o = muzzle(u, b.m); b.ox = o.x; b.oy = o.y;
    let want = b.man && u === S.dc ? toWorld(mouse.x, mouse.y) : b.e && b.e.hp > 0 ? { x: b.e.x, y: b.e.y } : b.pt || { x: b.x, y: b.y };
    const rd = Math.hypot(want.x - u.x, want.y - u.y), mx = w.range[1] + 30; if (rd > mx) want = { x: u.x + (want.x - u.x) / rd * mx, y: u.y + (want.y - u.y) / rd * mx };
    const dx = want.x - b.x, dy = want.y - b.y, dd = Math.hypot(dx, dy), sp = (b.man ? 560 : 230) * dt;
    if (dd > sp) { b.x += dx / dd * sp; b.y += dy / dd * sp; } else { b.x = want.x; b.y = want.y; }
    let ex = b.x, ey = b.y, blk = null;
    if (S.map && !big(u)) { blk = TM.lineBlock(S.map, o.x, o.y, ex, ey, 0); if (blk) { ex = blk.x; ey = blk.y; } }
    b.ex = ex; b.ey = ey;
    if (b.t < .2 || b.t > b.dur) return true; // warm-up and fade: no damage
    if ((b.tick -= dt) <= 0) {
      b.tick = .1;
      const dmg = w.dmg * BEAMK / ((b.dur - .2) / .1), R = 10 + (b.P.w || 2) * 1.6 + (w.traits.blast || 0) * .3;
      for (const e of S.units) if (e.team !== u.team && e.hp > 0 && !e.t.fly && !e.under && !e.lift && Math.hypot(e.x - ex, e.y - ey) < R + e.t.stats.size) hitUnit(e, w, dmg, u, Math.hypot(e.x - u.x, e.y - u.y));
      if (S.map) { if (blk) hitObj(blk.o, w, u, .35); for (const ob of TM.near(S.map, ex, ey, R)) if (!ob.dead && ob !== (blk && blk.o) && TM.edge(ob, ex, ey).d < R * .6) hitObj(ob, w, u, .2); }
      for (const f of S.forts) if (!f.dead && f.k === 'bunker' && Math.hypot(f.x - ex, f.y - ey) < R + 14) { f.hp -= dmg * .5; if (f.hp <= 0) breakBunker(f); }
      if (S.burns.length < 500) S.burns.push({ x: ex + (Math.random() - .5) * 4, y: ey + (Math.random() - .5) * 4, r: R * (.5 + Math.random() * .3), t: 9, m: 9 });
      S.fx.push({ k: 'imp', st: 'melt', x: ex, y: ey, a: Math.atan2(ey - o.y, ex - o.x), c: b.P.c, r: 4 + (b.P.w || 2), t: .45, m: .45, sd: Math.random() * 1e3 });
      if (Math.random() < .5) S.fx.push({ k: 'puff', x: ex + (Math.random() - .5) * 10, y: ey + (Math.random() - .5) * 10, r: 6 + (b.P.w || 2), t: 1.6, m: 1.6, c: '#2e2a27', dy: -6 });
      shake(.6 + (b.P.w || 2) * .12);
    }
    return true;
  });
  S.burns = S.burns.filter(b => (b.t -= dt) > 0);
  S.shake = Math.max(0, (S.shake || 0) - dt * 9);
}
function shake(k) { if (S) S.shake = Math.min(8, Math.max(S.shake || 0, k)); }
function drawBurns() {
  for (const b of S.burns) { const a = b.t / b.m, hot = Math.max(0, (a - .55) / .45);
    const gr = g.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r); gr.addColorStop(0, `rgba(${Math.round(30 + 225 * hot)},${Math.round(20 + 120 * hot)},${Math.round(10 + 30 * hot)},${.55 * a + .2 * hot})`); gr.addColorStop(1, 'rgba(10,6,4,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.fill(); }
}
function drawBeams() {
  if (!S.beams.length) return;
  g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineJoin = 'round';
  for (const b of S.beams) {
    if (b.ex == null || (!b.u.vis && b.u.team !== 'player')) continue;
    const P = b.P, W = (P.w || 2) * 1.2, x1 = b.ox, y1 = b.oy, x2 = b.ex, y2 = b.ey, dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
    const warm = b.t < .2, fade = b.t > b.dur ? Math.max(0, 1 - (b.t - b.dur) / .3) : 1, k = warm ? b.t / .2 : fade, n = Math.max(6, Math.round(len / 14));
    const path = (amp, ph) => { g.beginPath(); g.moveTo(x1, y1); for (let i = 1; i <= n; i++) { const t = i / n, j = i < n ? Math.sin(t * 19 + S.time * 47 + b.sd + ph) * amp * Math.sin(t * Math.PI) : 0; g.lineTo(x1 + dx * t + nx * j, y1 + dy * t + ny * j); } };
    if (warm) { g.globalAlpha = .55 * k; g.strokeStyle = P.c; g.lineWidth = 1; path(0, 0); g.stroke(); }
    else {
      const fl = .85 + Math.random() * .3;
      g.globalAlpha = .1 * k; g.strokeStyle = P.c; g.lineWidth = W * 11 * fl; path(W * .5, 0); g.stroke();                       // wide haze
      g.globalAlpha = .32 * k; g.lineWidth = W * 5 * fl; path(W * .35, 1); g.stroke();                                               // coloured body
      g.globalAlpha = .85 * k; g.strokeStyle = P.c2 || '#fff'; g.lineWidth = W * 2.2 * fl * k; path(W * .2, 2); g.stroke();          // hot band
      g.globalAlpha = k; g.strokeStyle = '#ffffff'; g.lineWidth = Math.max(1, W * .8 * k); path(W * .1, 3); g.stroke();             // white core
      g.globalAlpha = .18 * k; g.strokeStyle = P.c; g.lineWidth = 1;                                                                  // heat shimmer
      for (const s of [-1, 1]) { g.beginPath(); for (let i = 0; i <= n; i++) { const t = i / n, j = (s * W * 3 + Math.sin(t * 31 - S.time * 23 + s) * W) * Math.sin(t * Math.PI); i ? g.lineTo(x1 + dx * t + nx * j, y1 + dy * t + ny * j) : g.moveTo(x1, y1); } g.stroke(); }
      g.globalAlpha = .9 * k; g.strokeStyle = P.c2 || '#fff'; g.lineWidth = 1.1; const ba = Math.atan2(-dy, -dx);              // molten spray off the impact
      for (let i = 0; i < 7; i++) { const an = ba + (Math.random() - .5) * 2.4, l = W * (2 + Math.random() * 5); g.beginPath(); g.moveTo(x2, y2); g.lineTo(x2 + Math.cos(an) * l, y2 + Math.sin(an) * l); g.stroke(); }
    }
    const glow = (x, y, r) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.3, P.c2 || '#fff'); gr.addColorStop(.6, P.c); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = .9 * k; g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    glow(x1, y1, W * (warm ? 2 + 3 * k : 4.2) * (.9 + Math.random() * .2));
    if (!warm) glow(x2, y2, W * 6.5 * (.85 + Math.random() * .3));
  }
  g.restore(); g.globalAlpha = 1;
}
// holding ground (see stepUnit): how much a dug-in unit gains
const HOLD = { after: 10, sight: .6, reveal: 3, ambushAcc: .25, ambushDmg: 1.5, crit: .15 };
function fireWeapon(u, m, e, bonus = 0) {
  const w = m.w, d = dist(u, e) - e.t.stats.size, M = S.map;
  if (susOf(m.w)) return startBeam(u, m, e, null, bonus);
  u.firedT = S.time; if (u.ambush && u.ambEnd == null) u.ambEnd = S.time + .25; const amb = u.ambush && S.time <= u.ambEnd; if (u.ambush && !amb) u.ambush = false; if (amb) bonus += HOLD.ambushAcc;
  const coT = u.co && u.co.tgt === e;
  let acc = WR.baseHit + (d <= w.range[0] ? w.acc[0] : w.acc[1]) + e.t.stats.size * WR.sizeBonus - (u.crit.head ? .2 : 0) + bonus + accB(u) + (coT && coB(u, 'wall') ? .1 : 0) + (coB(u, 'pack') && d > w.range[0] ? .15 : 0);
  acc = clamp(acc * (inSmoke(e) ? .55 : 1) * (inSmoke(u) ? .75 : 1) * wxv().acc, .05, .97);
  const col = FXC[w.fx || 'bullet'][u.team === 'player' ? 0 : 1], heavy = w.dmg >= 60 || w.fx === 'beam';
  const blk = arcs(w) || w.traits.melee ? null : (u.losFor === e ? u.losBlk : blockOf(u, e));
  for (let i = 0; i < w.shots; i++) {
    if (blk) { // a building is in the way: the shot strikes it instead
      if (i < fxCap(m.w)) shotFX(u, m, blk.x, blk.y, col, i);
      hitObj(blk.o, w, u); if (w.traits.blast) splash(u, w, blk.x, blk.y, null); else if (heavy) S.fx.push({ k: 'boom', x: blk.x, y: blk.y, r: 8, t: .3, m: .3 });
      continue;
    }
    let hits = Math.random() < acc ? 1 : 0;
    if (hits && w.traits.storm && Math.random() < .25) hits++;
    let sc = hits ? 0 : 40 + d * .08, tx = e.x + (Math.random() - .5) * sc + (hits ? (Math.random() - .5) * e.t.stats.size : 0), ty = e.y + (Math.random() - .5) * sc + (hits ? (Math.random() - .5) * e.t.stats.size : 0);
    // cover near a small target can soak the hit
    if (hits && M && e.t.stats.size < 15 && !w.traits.melee) {
      const cv = TM.coverFor(M, e.x, e.y, e.t.stats.size, u.x, u.y);
      if (cv && Math.random() < Math.min(.85, cv.cover * PACE.cover) * (e.t.stats.size > 10 ? .5 : 1) * (w.traits.blast ? .5 : 1)) { hits = 0; tx = cv.r ? cv.x : clamp(e.x, cv.x - cv.w / 2, cv.x + cv.w / 2); ty = cv.r ? cv.y : clamp(e.y, cv.y - cv.h / 2, cv.y + cv.h / 2); hitObj(cv, w, u); S.fx.push({ k: 'puff', x: tx, y: ty, r: 4, t: .5, m: .5, c: '#b9b2a4' }); }
    }
    if (i < fxCap(m.w)) shotFX(u, m, tx, ty, col, i);
    for (let h = 0; h < hits; h++) hitUnit(e, w, w.dmg * (coT && coB(u, 'lance') ? 1.15 : 1) * (amb ? HOLD.ambushDmg : 1), u, d);
    if (w.traits.blast) splash(u, w, tx, ty, e);
    else if (heavy) S.fx.push({ k: 'boom', x: tx, y: ty, r: 10, t: .3, m: .3 });
  }
  spend(u, m);
}
function spend(u, m) { if (m.ammo > 0) m.ammo--; if (u.t.def && u.t.def.reactor) u.heat += m.w.heat * (u.crit.body ? 1.3 : 1); m.rl = m.w.reload; }
// direct control: a shot at a point on the map (a unit there, a building, or open ground)
// where a weapon's shot leaves the model: the barrel tip of that arm, carapace or turret (sprite frame units)
const ARMY = { strider_a: 6, ascendframe: 10.6, strider_l: 7, strider_m: 8.7, strider_r: 8.7, huntframe: 7.6, battleframe: 11.2, siegeframe: 12.3, warframe: 11.5 };
const TANKM = { aa: [-1, 13.2], std: [-1, 18], heavy: [-1, 21.7], td: [-2.5, 21.5], msl: [-2, 3], charge: [-1, 19.6], flame: [-1, 10.6], assault: [-1, 13.6], super: [-1, 21] };
// where each drawn weapon's barrel ends, in sprite units forward of the arm mount (sprites.js)
const WID = new Map(Object.entries(WD.WEAPONS).map(([k, v]) => [v, k]));
const visId = w => { const id = WID.get(w); return (w && w.look) || id; };
const TIPX = { piston_spike: 12, twin_autocannon: 14.1, siege_cannon: 18.7, quake_mortar: 19.5, rotary_cannon: 16, heavy_rotary: 16.6, twin_heavy_rotary: 17, rail_rifle: 18.6, thermal_lance: 17.4, arc_lance: 17.4, heavy_arc_lance: 17.4, flame_projector: 14.6, inferno_gun: 14.6, plasma_scourge: 18.3, fusion_cannon: 18.3 };
const gatling = w => !!(w && w.traits.storm && w.shots >= 6);
const fxCap = w => gatling(w) ? 16 : 4;
// carapace weapons: [forward, lateral spread] in sprite units, by class and drawn weapon
function topTip(c, id) {
  if (c === 'battleframe') return id === 'las_turret' ? [9.8, 1.2] : id === 'flak_battery' ? [5, 1.5] : [1.8, 2];
  if (c === 'siegeframe') return id === 'grand_bombard' ? [21, 0] : [0, 2];
  if (c === 'warframe') return id === 'spinal_lance' ? [17, 0] : id === 'flak_battery' ? [-2, 3] : [-2.4, 2];
  if (c === 'ascendframe') return id === 'las_turret' ? [1.4, 5.2] : [-4.4, 4];
  if (c === 'huntframe') return [2, 1];
  return id === 'light_las' || id === 'flak_pod' ? [4.8, .55] : [0, 1.5];
}
function muzzle(u, m) {
  const c = u.t.cls, sz = u.t.stats.size, at = (a, fw, lat) => ({ x: u.x + Math.cos(a) * fw - Math.sin(a) * lat, y: u.y + Math.sin(a) * fw + Math.cos(a) * lat });
  const jit = (m.bar = ((m.bar || 0) + 1) % 4) - 1.5; // walk across the barrel cluster, shot by shot
  if (c === 'tank') {
    const [rx, tip] = TANKM[u.t.look || 'std'], q = sz * .075, coax = m.slot && m.slot.id === 'coax';
    const r = at(u.a, rx * q, 0), a = u.ta ?? u.a; return { x: r.x + Math.cos(a) * (coax ? 8 : tip - rx) * q - Math.sin(a) * (coax ? 2 : 0) * q, y: r.y + Math.sin(a) * (coax ? 8 : tip - rx) * q + Math.cos(a) * (coax ? 2 : 0) * q };
  }
  if (ARMY[c] != null && m.slot) {
    const q = sz * .0625 * (c === 'strider_l' ? .86 : c === 'strider_a' ? .78 : c === 'ascendframe' ? .92 : 1), id = m.slot.id, v = visId(m.w);
    if (id === 'left' || id === 'right') return at(u.a, m.w.traits.melee ? 11 * q : (TIPX[v] || 15) * q, ((id === 'left' ? -1 : 1) * ARMY[c] + (gatling(m.w) ? jit * .55 : 0)) * q);
    if (id === 'lp' || id === 'rp') return at(u.a, 6.5 * q, (id === 'lp' ? -1 : 1) * 11 * q);
    const [fw, sp] = topTip(c, v); return at(u.a, fw * q, (jit > 0 ? sp : -sp) * q);
  }
  if (c === 'infantry') { const n = Math.max(1, aliveN(u)), f = FORM[Math.floor(Math.random() * Math.min(n, FORM.length))], k = sz / 10 * 1.1; return at(u.a, (f[0] + 2.2) * k, f[1] * k); }
  if (c === 'vehicle') return at(u.a, 2.4 * sz * .075, 0);
  if (c === 'artillery') return at(u.a, 17.6 * sz * .085, 0);
  return { x: u.x, y: u.y };
}
// a shot's trace: beams light the whole line, shells and bullets fly as streaks, missiles trail smoke
function shotFX(u, m, x2, y2, col, i) {
  // rotary guns: every round gets its own tracer, fed out one after another across the volley
  if (gatling(m.w)) { const dl = i * Math.min(.07, Math.min(.9, m.w.reload * .55) / m.w.shots); x2 += (Math.random() - .5) * 8; y2 += (Math.random() - .5) * 8; if (dl > 0) { S.later.push({ t: dl, fn: () => u.hp > 0 && shotFX1(u, m, x2, y2, col, 0, true) }); return; } return shotFX1(u, m, x2, y2, col, 0, true); }
  if (i > 0) { S.later.push({ t: i * .05, fn: () => u.hp > 0 && shotFX1(u, m, x2, y2, col, i) }); return; }
  return shotFX1(u, m, x2, y2, col, i);
}
function shotFX1(u, m, x2, y2, col, i, gat) {
  const w = m.w, P = fxpOf(u, w), o = muzzle(u, m), ang = Math.atan2(y2 - o.y, x2 - o.x);
  if (w.traits.melee || P.melee) { const st = P.melee || 'blade'; S.fx.push({ k: 'slash', st, x: x2, y: y2, a: Math.atan2(y2 - u.y, x2 - u.x), r: u.t.stats.size * (P.big ? .85 : .7), c: P.c || '#fff', t: st === 'fist' || st === 'spike' ? .35 : .28, m: st === 'fist' || st === 'spike' ? .35 : .28 }); if (st === 'fist' || P.big) S.fx.push({ k: 'puff', x: x2, y: y2, r: 5, t: .6, m: .6, c: '#9a8f80', dy: -3 }); return; }
  const d = Math.hypot(x2 - o.x, y2 - o.y), st = P.s;
  let life = (st === 'beam' ? .3 : st === 'missile' ? Math.min(1.1, .3 + d / 650) : st === 'lob' ? Math.min(1.4, .5 + d / 700) : st === 'flame' ? .35 : st === 'bolt' ? Math.min(1.1, .22 + d / (P.trail ? 560 : 800)) : st === 'shell' ? Math.min(.45, .08 + d / 1400) : Math.min(.18, .05 + d / 2600) * (gat ? 1.5 : 1));
  if (st === 'beam' && P.life) life = P.life;
  S.fx.push({ k: 'tr', P, x1: o.x, y1: o.y, x2, y2, c: P.c, t: life, m: life, sd: Math.random() * 1e3 });
  const ks = P.small || 1, fr = (st === 'beam' ? 3 + w.dmg / 60 : 2.5 + Math.sqrt(w.dmg) * .5) * (gat ? .8 : i ? .85 : 1) * ks;
  if (st !== 'lob' || Math.random() < .7) S.fx.push({ k: 'flash', x: o.x, y: o.y, a: ang, r: fr, c: P.c, t: gat ? .06 : .12, m: gat ? .06 : .12 });
  if (gat && Math.random() < .5) S.fx.push({ k: 'puff', x: o.x, y: o.y, r: 1.6, t: .35, m: .35, c: '#8d8a84', dy: -2 });
  if (st === 'missile' || st === 'lob' || (st === 'shell' && w.dmg >= 150)) S.fx.push({ k: 'puff', x: o.x, y: o.y, r: (3 + w.dmg / 80) * ks, t: .8, m: .8, c: '#8d8a84', dy: -4 });
  // the hit itself, when the shot arrives
  const imp = P.imp || 'spark', arrive = st === 'beam' ? .02 : life * (st === 'tracer' || st === 'twin' || st === 'shell' ? .85 : .95);
  const bigP = imp === 'plasma' && P.trail;
  if (imp !== 'none' && S.fx.length < 350 && (!gat || Math.random() < .5)) S.later.push({ t: arrive, fn: () => { S.fx.push({ k: 'imp', st: imp, big: bigP, x: x2, y: y2, a: ang, c: P.c, r: (3 + Math.sqrt(w.dmg) * .45) * (bigP ? 1.6 : 1) * (.35 + .65 * ks), t: bigP ? 1 : imp === 'quake' || imp === 'melt' ? .7 : .4, m: bigP ? 1 : imp === 'quake' || imp === 'melt' ? .7 : .4, sd: Math.random() * 1e3 }); if (bigP) { shake(2.5); if (S.burns.length < 500) S.burns.push({ x: x2, y: y2, r: 10 + Math.sqrt(w.dmg) * .6, t: 7, m: 7 }); } } });
}
function fireAtPoint(u, m, P) {
  const w = m.w;
  if (susOf(w)) return startBeam(u, m, null, P, 0);
  let e = null, bd = 1e9;
  for (const o of S.units) if (o.team !== u.team && o.hp > 0 && (o.vis || u.team !== 'player')) { const d = dist(o, P); if (d < o.t.stats.size + 14 && d < bd) { bd = d; e = o; } }
  if (e && dist(u, e) - e.t.stats.size <= w.range[1]) return fireWeapon(u, m, e, .1);
  const col = FXC[w.fx || 'bullet'][0];
  for (let i = 0; i < w.shots; i++) {
    const sc = Math.hypot(P.x - u.x, P.y - u.y) * .03 + 4, tx = P.x + (Math.random() - .5) * sc, ty = P.y + (Math.random() - .5) * sc;
    const blk = S.map && !arcs(w) && !big(u) ? TM.lineBlock(S.map, u.x, u.y, tx, ty, 0) : null;
    const ex = blk ? blk.x : tx, ey = blk ? blk.y : ty;
    if (i < fxCap(m.w)) shotFX(u, m, ex, ey, col, i);
    if (S.map) { const ob = blk ? blk.o : [...TM.near(S.map, ex, ey, 2)].find(o => !o.dead && TM.inside(o, ex, ey, 2)); if (ob) hitObj(ob, w, u); }
    if (w.traits.blast) splash(u, w, ex, ey, null); else S.fx.push({ k: 'puff', x: ex, y: ey, r: 4, t: .4, m: .4, c: '#b9b2a4' });
  }
  spend(u, m);
}
// shields recharge, the reactor vents, and an overloaded reactor bites back
function systems(u, dt) {
  const d = u.t.def; if (!d) return;
  const wall = coB(u, 'wall'); u.shT += dt; if (u.shT > d.shield.delay * (wall ? .5 : 1) && u.sh < d.shield.max) u.sh = Math.min(d.shield.max, u.sh + d.shield.regen * (wall ? 1.5 : 1) * dt);
  u.quiet = Math.max(0, u.quiet - dt);
  u.heat = Math.max(0, u.heat - d.reactor.vent * (u.crit.body ? .5 : 1) * dt);
  if (u.heat >= d.reactor.max) {
    u.hp -= u.t.stats.hp * WR.overloadDamage; u.quiet = WR.overloadQuiet; u.heat = d.reactor.max * .6;
    S.fx.push({ k: 'boom', x: u.x, y: u.y, r: u.t.stats.size * 1.2, t: .6, m: .6 });
    if (u.team === 'player' || u.vis) log(`${u.team === 'player' ? '' : 'Hostile '}${u.t.name}: reactor overload!`, u.team === 'player' ? 'bad' : 'good');
  }
}
// ---- target choice: what our guns hurt most, focus on what allies already shoot, prefer a clear line of fire ----
function scan(u) {
  if (u.scanAt > S.time) return u.scanT && u.scanT.hp > 0 ? u.scanT : null;
  u.scanAt = S.time + .3 + Math.random() * .15;
  let best = null, bs = -1e9;
  for (const e of S.units) {
    if (e.team === u.team || e.hp <= 0 || (u.team === 'player' ? !e.vis : !e.seen)) continue;
    const d = dist(u, e) - e.t.stats.size; if (d > u.range) continue;
    const ar = e.t.def ? e.t.def.zones.body : e.t.stats.armor; let eff = 0;
    for (const m of u.wp) if (d <= m.w.range[1] && m.ammo !== 0) eff = Math.max(eff, m.w.dmg * m.w.shots * clamp(m.w.pen / (ar || 1), .15, 1) / m.w.reload);
    if (!eff) continue;
    const blk = blockOf(u, e) && !u.wp.some(m => arcs(m.w));
    const sc = eff / Math.max(60, e.hp + (e.sh || 0)) * 120 + (S.focus.get(e) || 0) * .25 + (e === u.scanT ? .4 : 0) + (u.co && u.co.tgt === e ? .6 : 0) - d / u.range * .6 + (e.t.stats.damage || 0) / 400 - (blk ? 2.5 : 0) + (e.cap ? .4 : 0) - (e.t.fly && !u.wp.some(m => m.w.traits.aa) ? 1.5 : 0);
    if (sc > bs) { bs = sc; best = e; }
  }
  u.scanT = best; return best;
}
// ---- movement: paths round buildings, collisions, titans wading through terrain ----
function speedOf(u) {
  const s = u.t.stats;
  return s.speed * (u.leg === 'storm' ? 1.2 : 1) * (coB(u, 'pack') ? 1.2 : 1) * (u.crit.legs ? .6 : 1) * (buff(u, 'speed')?.mult || 1) * (buff(u, 'slow')?.mult || 1) * (u.gsp && u.tx != null ? Math.min(1, u.gsp / s.speed) : 1) * (u.wade > 0 ? .6 : 1) * (u.slowT ? .6 : 1);
}
function collide(u, dt) {
  const M = S.map; if (!M || u.t.fly) { u.x = clamp(u.x, 8, W - 8); u.y = clamp(u.y, 8, H - 8); return; }
  const s = u.t.stats, rad = u.t.cls === 'infantry' ? 5 : s.size * .75;
  for (const o of TM.near(M, u.x, u.y, rad + 4)) {
    if (o.dead || o.k === 'rubble') continue;
    const e = TM.edge(o, u.x, u.y); if (e.d >= rad) continue;
    if (big(u)) { if (dt) { TM.damage(M, o, dt * s.size * (o.k === 'bld' ? 22 : o.k === 'rock' ? 10 : 70)) && collapsed(o, u); u.wade = .25; } continue; }
    if (crusher(u) && dt && (o.k === 'tree' || o.k === 'hedge' || o.k === 'sand' || (o.k === 'wall' && s.size >= 13))) { if (TM.damage(M, o, dt * s.size * 25)) collapsed(o, u); if (!o.solid) continue; }
    if (!o.solid) continue;
    const push = rad - e.d + (e.d === 0 ? Math.max(0, e.pen) : 0);
    u.x += e.nx * push; u.y += e.ny * push;
  }
  u.x = clamp(u.x, 8, W - 8); u.y = clamp(u.y, 8, H - 8);
}
function moveTo(u, mx, my, dt) {
  const M = S.map; let gx = mx, gy = my;
  if (M && !big(u) && !u.t.fly) {
    if (!u.path || Math.hypot(u.pg[0] - mx, u.pg[1] - my) > 30 || S.time - u.pt > 4) { u.path = TM.path(M, u.x, u.y, mx, my); u.pg = [mx, my]; u.pt = S.time; }
    [gx, gy] = u.path[0];
  }
  const dx = gx - u.x, dy = gy - u.y, d = Math.hypot(dx, dy), sp = speedOf(u) * dt;
  if (d <= Math.max(3, sp)) {
    u.x = gx; u.y = gy;
    if (u.path && u.path.length > 1) { u.path.shift(); return Math.atan2(dy, dx); }
    u.path = null; if (mx === u.tx && my === u.ty) { u.tx = null; u.am = false; u.gsp = 0; }
    return null;
  }
  const ox = u.x, oy = u.y;
  u.x += dx / d * sp; u.y += dy / d * sp; collide(u, dt);
  // stuck against something: look for a new path, and give up a move order after a while
  const moved = Math.hypot(u.x - ox, u.y - oy);
  u.stuck = moved < sp * .25 ? (u.stuck || 0) + dt : Math.max(0, (u.stuck || 0) - dt);
  if (u.stuck > .8) { u.pt = -99; u.stuck = 0; u.stuckN = (u.stuckN || 0) + 1; if (u.stuckN > 4 && mx === u.tx) { u.tx = null; u.gsp = 0; u.stuckN = 0; } }
  return Math.atan2(dy, dx);
}
function turn(u, face, dt, rate = 5) { let da = face - u.a; da = Math.atan2(Math.sin(da), Math.cos(da)); u.a += clamp(da, -rate * dt, rate * dt); }
function turret(u, face, dt) {
  let da = face - u.ta; da = Math.atan2(Math.sin(da), Math.cos(da)); u.ta += clamp(da, -2.2 * dt, 2.2 * dt) * (u.t.look === 'heavy' || u.t.look === 'super' ? .6 : 1);
  if (u.t.casemate) { let rel = u.ta - u.a; rel = Math.atan2(Math.sin(rel), Math.cos(rel)); u.ta = u.a + clamp(rel, -.3, .3); da = face - u.ta; da = Math.atan2(Math.sin(da), Math.cos(da)); }
  return Math.abs(da) < .12;
}
const turnRate = u => big(u) ? 1.4 : u.t.cls === 'tank' ? 2.2 : 5;
// ---- direct control (player, one large unit): WASD drives, the mouse aims, buttons fire ----
const ARC = 1.25; // walkers can swing their guns about 70 degrees either side of the hull
const primaryGroup = m => !m.slot || /^(left|right|main)$/.test(m.slot.id);
function dcStep(u, dt) {
  u.tx = null; u.tgt = null; u.pend = null; u.path = null; u.am = false;
  const tr = ((keys.d ? 1 : 0) - (keys.a ? 1 : 0)) * (big(u) ? .7 : u.t.cls === 'tank' ? 1.2 : 1.6) * (u.crit.legs ? .6 : 1);
  u.a += tr * dt; if (u.t.cls === 'tank') u.ta += tr * dt;
  const fwd = (keys.w ? 1 : 0) - (keys.s ? .5 : 0);
  if (fwd) { const sp = speedOf(u) * dt * fwd; u.x += Math.cos(u.a) * sp; u.y += Math.sin(u.a) * sp; collide(u, dt); }
  const P = toWorld(mouse.x, mouse.y), want = Math.atan2(P.y - u.y, P.x - u.x);
  let onTarget;
  if (u.t.cls === 'tank') onTarget = turret(u, want, dt);
  else { let da = want - u.a; da = Math.atan2(Math.sin(da), Math.cos(da)); onTarget = Math.abs(da) <= ARC; if (!onTarget && (mouse.l || mouse.r) && !keys.a && !keys.d) turn(u, want, dt, big(u) ? .7 : 1.6); }
  u.dcAim = { x: P.x, y: P.y, ok: onTarget };
  if (u.quiet) return;
  for (const m of u.wp) {
    const want1 = primaryGroup(m) ? mouse.l : mouse.r;
    if (!want1 || m.rl > 0 || m.ammo === 0 || !onTarget) continue;
    if (Math.hypot(P.x - u.x, P.y - u.y) > m.w.range[1] + 10) continue;
    fireAtPoint(u, m, P);
  }
}
function stepUnit(u, dt) {
  if (u.lift) { u.x = u.lift.x; u.y = u.lift.y; u.tgt = null; if (u.lift.gone || (u.lift.dead && u.lift.boomed)) u.lift = null; return; }
  for (const k in u.cd) u.cd[k] = Math.max(0, u.cd[k] - dt * (coB(u, 'bastion') && AB[k] && AB[k].effect === 'area' ? 1.3 : 1));
  const strain = (u.t.def && u.heat > u.t.def.reactor.max * WR.strain ? .65 : 1) * (coB(u, 'lance') ? 1.1 : 1);
  const moving = u.tx != null || (u === S.dc && (keys.w || keys.s || keys.a || keys.d));
  for (const m of u.wp) {
    m.rl -= dt * strain * quickness(u);
    const ch = m.w.traits.charge; if (!ch) continue;
    if (moving) m.rl = Math.max(m.rl, ch); // moving drains the capacitors
    else if (m.rl > 0 && m.rl < ch && (u.tgt || u === S.dc) && (m.cgT = (m.cgT || 0) - dt) <= 0) { m.cgT = .08; const o = muzzle(u, m), f = 1 - m.rl / ch; S.fx.push({ k: 'imp', st: 'plasma', x: o.x, y: o.y, a: 0, c: '#6fd0ff', r: 2 + f * 6, t: .12, m: .12, sd: 0 }); }
  }
  systems(u, dt); u.wade = Math.max(0, (u.wade || 0) - dt);
  if (u.under) { for (const k in u.cd) u.cd[k] = Math.max(0, u.cd[k] - dt); return burrowTick(u, dt); }
  // swarm creatures knit their wounds closed when left alone
  if (u.t.swarm && S.time - (u.hitT || -9) > 5 && u.hp < u.t.stats.hp) u.hp = Math.min(u.t.stats.hp, u.hp + u.t.stats.hp * .012 * dt);
  if (u.t.fly) { u.trail = u.trail || []; u.trail.push([u.x, u.y - u.alt * 60]); if (u.trail.length > 18) u.trail.shift(); if (flyTick(u, dt)) return; }
  if ((u.covT = (u.covT || 0) - dt) <= 0) { u.covT = .5; u.cov = coverOf(u); }
  if (u.dig) digTick(u, dt);
  // titans walk straight through bunkers
  if (big(u) && S.forts.length) for (const f of S.forts) if (f.k === 'bunker' && !f.dead && Math.hypot(f.x - u.x, f.y - u.y) < u.t.stats.size + f.r * .6) breakBunker(f, u.team === 'player' || u.vis ? `${u.team === 'player' ? '' : 'Hostile '}${u.t.name} flattened a bunker.` : null);
  // holding ground: a unit that has not moved for 10 s is dug in (harder to spot, first volley and crits hit harder)
  if (u.lx == null || Math.hypot(u.x - u.lx, u.y - u.ly) > 1.5 * dt * 20) { u.lx = u.x; u.ly = u.y; u.still = 0; u.dug = false; u.ambush = false; u.ambEnd = null; }
  else if ((u.still += dt) >= HOLD.after && !u.dug && !u.t.fly) { u.dug = true; u.ambush = true; if (u.team === 'player' && S.sel.includes(u) && S.sel.length === 1) log(`${u.t.name} is dug in.`); }
  if (u === S.dc) return dcStep(u, dt);
  if (u.pend) { const p = u.pend, ab = AB[p.ab]; if (Math.hypot(u.x - p.x, u.y - p.y) <= ab.range) { exec(u, p.ab, p.x, p.y); u.pend = null; u.tx = null; } else { u.tx = p.x; u.ty = p.y; } }
  if (u.tgt && (u.tgt.hp <= 0 || (u.team === 'player' && !u.tgt.vis))) u.tgt = null;
  if (u.tgo && (u.tgo.dead || u.tgt || u.tx != null)) u.tgo = null;
  if (u.tgo) { // ordered to shoot a building or other terrain
    const o = u.tgo, d = TM.edge(o, u.x, u.y).d;
    if (d > u.range * .85) { const f = moveTo(u, o.x, o.y, dt); if (f != null) turn(u, f, dt, turnRate(u)); if (u.t.cls === 'tank') turret(u, u.a, dt); return; }
    const want = Math.atan2(o.y - u.y, o.x - u.x); let ok;
    if (u.t.cls === 'tank') { ok = turret(u, want, dt); } else { turn(u, want, dt, turnRate(u)); let da = want - u.a; da = Math.atan2(Math.sin(da), Math.cos(da)); ok = Math.abs(da) < ARC; }
    if (ok && !u.quiet) for (const m of u.wp) if (m.rl <= 0 && m.ammo !== 0 && d <= m.w.range[1] && !m.w.traits.melee) fireAtPoint(u, m, { x: o.x, y: o.y });
    return;
  }
  const tg = u.tgt, tgD = tg ? dist(u, tg) - tg.t.stats.size : 0;
  const near = scan(u);
  const fireAt = tg && tgD <= u.range ? tg : near;
  if (fireAt && (u.losFor !== fireAt || S.time > u.losAt)) { u.losFor = fireAt; u.losAt = S.time + .4; u.losBlk = blockOf(u, fireAt); }
  // a building in the way: units with orders (and the AI) work round it instead of shooting the wall
  const flank = fireAt && u.losBlk && !u.hold && (tg || u.am || u.team === 'enemy' || S.o.auto) && !u.wp.some(m => arcs(m.w));
  let mx = null, my = null;
  const brawl = u.melee && fireAt && !u.hold && !u.retreat && (fireAt.t.def || fireAt.t.cls === 'tank') && (u.team === 'enemy' || S.o.auto || u.am || tg === fireAt || u.tx == null) && dist(u, fireAt) - fireAt.t.stats.size < (big(u) ? 380 : 260);
  if (brawl && dist(u, fireAt) - fireAt.t.stats.size > u.melee * .7) { mx = fireAt.x; my = fireAt.y; }
  else if (flank) { mx = fireAt.x; my = fireAt.y; }
  else if (tg && tgD > u.range * .9 && !u.hold) { mx = tg.x; my = tg.y; }
  else if (!tg && u.tx != null && !(u.am && near) && !u.hold) { mx = u.tx; my = u.ty; }
  else if (!tg && u.tx != null && u.hold && !u.pend) { mx = u.tx; my = u.ty; }
  let face = null;
  if (mx != null) face = moveTo(u, mx, my, dt);
  else if (u.face != null && !fireAt) face = u.face;
  const aim = fireAt ? Math.atan2(fireAt.y - u.y, fireAt.x - u.x) : null;
  if (u.t.cls === 'tank') { if (u.t.casemate && aim != null && mx == null) face = aim; if (face != null) turn(u, face, dt, turnRate(u)); turret(u, aim ?? u.a, dt); }
  else { if (aim != null) face = aim; if (face != null) turn(u, face, dt, turnRate(u)); }
  if (fireAt && !u.quiet && !flank) {
    const fd = dist(u, fireAt) - fireAt.t.stats.size;
    let da = Math.atan2(fireAt.y - u.y, fireAt.x - u.x) - (u.t.cls === 'tank' ? u.ta : u.a); da = Math.abs(Math.atan2(Math.sin(da), Math.cos(da)));
    if (da < (u.t.cls === 'tank' ? .25 : ARC)) for (const m of u.wp) if (m.rl <= 0 && m.ammo !== 0 && fd <= m.w.range[1]) fireWeapon(u, m, fireAt);
  }
}
// ---------- cohorts: walkers bound into one formation (data in units.js) ----------
const CO = D.cohorts || { types: [], packages: [], linkRange: 280, discount: 1 };
const COT = Object.fromEntries(CO.types.map(t => [t.id, t]));
const coMin = tp => (tp.lead ? 1 : 0) + tp.wingN[0];
const sizeOfCls = cls => (D.units.find(t => t.cls === cls) || { stats: { size: 0 } }).stats.size;
// the best single cohort among some walkers: items are { cls, ... }; returns { tpl, idx } or null
function matchCohort(items, only, lean) {
  let best = null;
  for (const tp of CO.types) {
    if (only && tp.id !== only) continue;
    const free = items.map((x, i) => i);
    let lead = -1;
    if (tp.lead) { const c = free.filter(i => tp.lead.includes(items[i].cls)).sort((a, b) => sizeOfCls(items[b].cls) - sizeOfCls(items[a].cls)); if (!c.length) continue; lead = c[0]; }
    const wing = free.filter(i => i !== lead && tp.wing.includes(items[i].cls)).sort((a, b) => sizeOfCls(items[b].cls) - sizeOfCls(items[a].cls)).slice(0, lean ? tp.wingN[0] : tp.wingN[1]);
    if (wing.length < tp.wingN[0]) continue;
    const idx = (lead >= 0 ? [lead] : []).concat(wing), sc = idx.length + (tp.lead ? 2 : 0) + idx.reduce((a, i) => a + sizeOfCls(items[i].cls), 0) / 100;
    if (!best || sc > best.sc) best = { tpl: tp.id, idx, sc };
  }
  return best;
}
// split a whole roster into as many cohorts as it can make
function planCohorts(items) {
  const left = items.map((x, i) => i), out = [];
  // first make as many cohorts as possible at their smallest, then fill them up with what is left
  for (;;) { const m = matchCohort(left.map(i => items[i]), null, true); if (!m) break; const idx = m.idx.map(k => left[k]); out.push({ tpl: m.tpl, idx }); for (const i of idx) left.splice(left.indexOf(i), 1); }
  for (const i of left.slice()) { const c = out.find(o => COT[o.tpl].wing.includes(items[i].cls) && o.idx.length < (COT[o.tpl].lead ? 1 : 0) + COT[o.tpl].wingN[1]); if (c) { c.idx.push(i); left.splice(left.indexOf(i), 1); } }
  return out;
}
let coSeq = 1;
function formCohort(units, tpl, quiet) {
  const tp = COT[tpl]; if (!tp || units.length < coMin(tp)) return null;
  const co = { id: coSeq++, tpl: tp, team: units[0].team, members: units.slice(), lead: null, tgt: null };
  for (const u of units) { if (u.co) leaveCohort(u); u.co = co; }
  S.cohorts.push(co); cohortTick(co);
  if (!quiet && co.team === 'player') log(`${tp.name} formed: ${tp.bonusName}.`, 'good');
  return co;
}
function leaveCohort(u) { const co = u.co; if (!co) return; co.members = co.members.filter(m => m !== u); u.co = null; u.coLinked = false; }
function breakCohort(co, why) {
  for (const m of co.members) { m.co = null; m.coLinked = false; }
  co.members = []; S.cohorts = S.cohorts.filter(c => c !== co);
  if (why && co.team === 'player') log(`${co.tpl.name} ${why}.`, 'bad');
}
function cohortTick(co) {
  co.members = co.members.filter(m => m.hp > 0);
  if (co.members.length < coMin(co.tpl) || (co.tpl.lead && !co.members.some(m => co.tpl.lead.includes(m.t.cls)))) return breakCohort(co, 'broken: too few walkers left');
  co.lead = co.members.reduce((b, m) => m.t.stats.size > b.t.stats.size ? m : b);
  for (const m of co.members) m.coLinked = dist(m, co.lead) <= CO.linkRange;
  // the cohort target: what most members are shooting at
  const n = new Map(); for (const m of co.members) { const t = m.tgt || m.scanT; if (t && t.hp > 0) n.set(t, (n.get(t) || 0) + 1); }
  co.tgt = [...n.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || null;
}
const coB = (u, k) => !!(u.co && u.coLinked && u.co.tpl.bonus === k);
// the enemy binds its walkers into cohorts as it gets them
function aiCohorts(team) {
  const free = S.units.filter(u => u.team === team && !u.co && isWalker(u.t.cls));
  for (const p of planCohorts(free.map(u => ({ cls: u.t.cls })))) formCohort(p.idx.map(i => free[i]), p.tpl, true);
}
// "Form cohort" order: bind the selection, or break a cohort that is selected whole
function cohortOrder() {
  const sel = S.sel.filter(u => u.team === 'player');
  const cos = [...new Set(sel.map(u => u.co).filter(Boolean))];
  if (cos.length === 1 && cos[0].members.every(m => sel.includes(m)) && sel.every(u => u.co === cos[0])) { breakCohort(cos[0]); return log('Cohort stood down.'); }
  const free = sel.filter(u => isWalker(u.t.cls));
  const m = matchCohort(free.map(u => ({ cls: u.t.cls })));
  if (!m) return log('These walkers do not make a cohort. ' + CO.types.map(t => `${t.name}: ${t.lead ? '1 ' + t.lead.map(c => clsName(c)).join('/') + ' + ' : ''}${t.wingN[0]}–${t.wingN[1]} ${t.wing.map(c => clsName(c)).join('/')}`).join('; ') + '.', 'bad');
  const co = formCohort(m.idx.map(i => free[i]), m.tpl);
  S.sel = co.members.slice(); S.pri = co.lead.t;
}
const clsName = c => ({ strider_a: 'Hound', ascendframe: 'Monarch', strider_l: 'Sentry', strider_m: 'Bulwark', strider_r: 'Tempest', huntframe: 'Jackal', battleframe: 'Warden', siegeframe: 'Citadel', warframe: 'Colossus' })[c] || c;
// a ready-made cohort bought in battle: the walkers arrive together, already bound
const pkgCost = pk => { const c = {}; for (const id of pk.units) for (const r of D.resources) c[r.id] = (c[r.id] || 0) + (TYPES[id].cost[r.id] || 0); for (const k in c) c[k] = Math.round(c[k] * CO.discount); return c; };
const pkgCmd = pk => pk.units.reduce((a, id) => a + TYPES[id].cmd, 0);
const pkgBuild = pk => Math.max(...pk.units.map(id => TYPES[id].build)) + 4;
function deployPkg(i) {
  const pk = CO.packages[i]; if (!S || !pk) return;
  const cost = pkgCost(pk);
  if (cmdUsed() + pkgCmd(pk) > S.cap.player) return log('Command limit reached.', 'bad');
  if (!D.resources.every(r => S.res[r.id] >= (cost[r.id] || 0))) return log('Not enough resources.', 'bad');
  D.resources.forEach(r => S.res[r.id] -= cost[r.id] || 0);
  const key = 'pk' + coSeq++ + '_' + pk.tpl, t = pkgBuild(pk);
  askLZ(lz => { pk.units.forEach(id => S.queue.push({ id, t, m: t, pk: key, lz })); log(`${COT[pk.tpl].name} requested. ${lz ? 'Dropping on the landing zone' : 'Arriving'} in ${t} s.`); });
}
// ---------- AI (used by the enemy; also by the player side in test autoplay) ----------
function aiState(team, mult) { return { team, mult, wave: 28 + Math.random() * 10, buy: 20, res: Object.fromEntries(D.resources.map(x => [x.id, x.start * .6 * mult])), think: 0 }; }
const hqOf = team => team === 'enemy' ? S.ehq : S.hq;
const foeOf = team => team === 'enemy' ? 'player' : 'enemy';
const visibleTo = (team, e) => team === 'player' ? e.vis : e.seen;
function aiAbilities(u, foes) {
  const hpF = u.hp / u.t.stats.hp, underFire = S.time - (u.hitT || -9) < 2.5;
  for (const id of u.t.abilities) {
    const ab = AB[id]; if (!ab || ab.order || u.cd[id]) continue;
    let go = false, x = u.x, y = u.y;
    switch (ab.effect) {
      case 'vent': go = u.t.def && u.heat > u.t.def.reactor.max * .72 && !(underFire && u.sh > u.t.def.shield.max * .3); break;
      case 'heal': go = hpF < .5 && (u.heals || 0) < HEALS; break;
      case 'shield': go = underFire && hpF < .75; break;
      case 'speed': go = !!u.retreat || (u.tx != null && Math.hypot(u.tx - u.x, u.ty - u.y) > 350); break;
      case 'smoke': go = (u.retreat || (underFire && hpF < .5)) && ab.range; if (go && u.retreat) { const h = hqOf(u.team), d = Math.hypot(h.x - u.x, h.y - u.y) || 1; x = u.x + (h.x - u.x) / d * 40; y = u.y + (h.y - u.y) / d * 40; } break;
      case 'spawn': go = true; break;
      case 'burrow': { // tunnel under the line to the thickest knot of foes, or behind a held objective
        if (u.tgt || foes.some(f => dist(f, u) < 260)) break;
        const vis = foes.filter(f => visibleTo(u.team, f)); if (!vis.length || Math.random() > .25) break;
        const best = vis.map(f => [f, vis.filter(v => dist(f, v) < 200).length]).sort((a, b) => b[1] - a[1])[0][0];
        if (dist(best, u) > 400) { go = true; x = best.x; y = best.y; } break;
      }
      case 'airlift': { // escape when badly hurt, or hop to a far objective when nothing is near
        if (hpF < .3 && underFire && Math.random() < .5) { const h = hqOf(u.team); go = true; x = h.x + (u.team === 'enemy' ? -120 : 120); y = h.y + (u.team === 'enemy' ? 120 : -120); }
        else if (S.time > 60 && !foes.some(f => visibleTo(u.team, f) && Math.hypot(f.x - u.x, f.y - u.y) < 800) && Math.random() < .03) { const p = S.points.filter(p => p.own !== u.team).sort((a, b) => dist(a, u) - dist(b, u))[0]; if (p && dist(p, u) > 900) { go = true; x = p.x + (Math.random() - .5) * 120; y = p.y + (Math.random() - .5) * 120; } }
        break;
      }
      case 'area': case 'shells': {
        let best = null, bs = 0;
        for (const f of foes) { if (!visibleTo(u.team, f) || Math.hypot(f.x - u.x, f.y - u.y) > ab.range) continue; let sc = 0; for (const g2 of foes) if (Math.hypot(g2.x - f.x, g2.y - f.y) < ab.radius) sc += g2.t.stats.size >= 11 ? 1.5 : 1; if (sc > bs) { bs = sc; best = f; } }
        if (best && bs >= 2 && !S.units.some(a => a.team === u.team && Math.hypot(a.x - best.x, a.y - best.y) < ab.radius * .9)) { go = true; x = best.x; y = best.y; }
        break;
      }
    }
    if (go) { exec(u, id, x, y); return; }
  }
}
function aiThink(team, dt) {
  const A = S.ai[team], foe = foeOf(team), home = hqOf(team);
  const mine = S.units.filter(u => u.team === team), foes = S.units.filter(u => u.team === foe);
  // income and reinforcements, bought against what the other side fields
  const own = S.points.filter(p => p.own === team).length;
  D.resources.forEach(x => A.res[x.id] += (x.base + x.perPoint * own) * dt * A.mult);
  if ((A.buy -= dt) <= 0 && !(S.waves && team === 'enemy')) { A.buy = 14 + Math.random() * 8; if (S.camp) aiOrbit(team, mine); else aiBuy(team, mine, foes); }
  for (const u of mine) {
    if (u === S.dc || (u.aiT -= dt) > 0) continue;
    u.aiT = .5 + Math.random() * .3;
    aiAbilities(u, foes);
    const hpF = u.hp / u.t.stats.hp;
    // pull badly damaged units back to the HQ for repairs
    if (!u.retreat && hpF < .3 && (u.heals || 0) < HEALS && Math.hypot(u.x - home.x, u.y - home.y) > 260 && S.time - (u.hitT || -9) < 6) {
      u.retreat = true; u.tgt = null; u.hold = false; orderMove([u], home.x + (team === 'enemy' ? -90 : 90), home.y + (team === 'enemy' ? 90 : -90)); u.am = false;
      if (team === 'enemy' && u.vis) log(`Hostile ${u.t.name} is falling back.`, 'good');
      continue;
    }
    if (u.retreat) { if (hpF > .85 || ((u.heals || 0) >= HEALS && S.time - (u.repT ?? -9) > 3 && Math.hypot(u.x - home.x, u.y - home.y) < 200)) { u.retreat = false; u.tx = null; } else continue; }
    if (u.tgt || u.pend) { if (u.home && Math.hypot(u.x - u.home.x, u.y - u.home.y) > 1000) { u.tgt = null; u.tx = u.home.x; u.ty = u.home.y; } continue; }
    if (u.tx != null) continue;
    // chase what we can see, focusing on targets already under fire
    let best = null, bs = -1e9;
    for (const f of foes) { if (!visibleTo(team, f)) continue; const d = dist(u, f); if (d > sightOf(u) * 1.5) continue; const sc = -d / 300 + (S.focus.get(f) || 0) * .4 + (1 - f.hp / f.t.stats.hp); if (sc > bs) { bs = sc; best = f; } }
    if (best && u.t.cls !== 'artillery') {
      if (dist(u, best) - best.t.stats.size > u.range) { u.tgt = best; continue; }
      // in range: infantry and light units step into nearby cover
      if (S.map && (u.t.cls === 'infantry' || u.t.stats.size < 11) && !TM.hasCover(S.map, u.x, u.y, u.t.stats.size) && S.time > (u.coverT || 0)) {
        u.coverT = S.time + 8; const sp = TM.coverSpot(S.map, u.x, u.y, 90, best.x, best.y);
        if (sp && dist(sp, best) <= u.range) { u.tx = sp.x; u.ty = sp.y; u.am = false; }
      }
      continue;
    }
    if (!best && u.home && Math.hypot(u.x - u.home.x, u.y - u.home.y) > 50) { u.tx = u.home.x; u.ty = u.home.y; u.am = true; continue; }
    // idle at its post with nothing in sight: dig a trench (or a bunker) if there is none close by
    if (u.t.abilities.includes('trench') && !u.dig && S.time > (u.digT || 0) && S.time - (u.hitT || -9) > 8 && !foes.some(f => visibleTo(team, f) && dist(f, u) < 500)) {
      u.digT = S.time + 25 + Math.random() * 20;
      if (!S.forts.some(f => Math.hypot(f.x - u.x, f.y - u.y) < 90)) { const k = u.t.abilities.includes('bunker') && Math.random() < .3 ? 'bunker' : 'trench'; startDig(u, k, u.x, u.y); continue; }
    }
    if (u.dig) continue;
    // idle at its post: take cover facing the enemy's side of the map
    if (S.map && u.t.cls === 'infantry' && S.time > (u.coverT || 0)) {
      u.coverT = S.time + 12; const th = hqOf(foe), sp = TM.coverSpot(S.map, u.x, u.y, 110, th.x, th.y);
      if (sp && !TM.hasCover(S.map, u.x, u.y, u.t.stats.size)) { u.tx = sp.x; u.ty = sp.y; u.home = { x: sp.x, y: sp.y }; }
    }
  }
  // defend points under capture
  for (const p of S.points) if (p.own === team && S.units.some(f => f.team === foe && dist(f, p) < p.r)) {
    const helpers = mine.filter(u => !u.retreat && !u.tgt && u.tx == null && u !== S.dc && u.t.cls !== 'artillery').sort((a, b) => dist(a, p) - dist(b, p)).slice(0, 3);
    if (helpers.length) orderMove(helpers, p.x, p.y, true);
  }
  // attack waves at the weakest point the other side holds or contests
  const defending = (S.role === 'attack') === (team === 'enemy');
  if ((A.wave -= dt) <= 0 && !(defending && S.points.every(p => p.own === team))) {
    A.wave = (defending ? 55 : 38) + Math.random() * 14;
    const pow = (x, y, t) => S.units.filter(u => u.team === t && Math.hypot(u.x - x, u.y - y) < 320).reduce((a, u) => a + u.hp, 0);
    const goal = S.points.filter(p => p.own !== team).sort((a, b) => (dist(a, home) / 3 + pow(a.x, a.y, foe)) - (dist(b, home) / 3 + pow(b.x, b.y, foe)))[0];
    // everyone not already fighting joins, bar one defender left on each point we hold
    const guards = new Set(S.points.filter(p => p.own === team).map(p => mine.filter(u => !u.retreat && u.t.cls !== 'artillery' && dist(u, p) < 220).sort((a, b) => dist(a, p) - dist(b, p))[0]).filter(Boolean));
    let grp = mine.filter(u => !u.retreat && !u.tgt && u !== S.dc && u.t.cls !== 'artillery' && !guards.has(u)).sort((a, b) => dist(a, goal || home) - dist(b, goal || home)).slice(0, 10);
    grp = [...new Set(grp.flatMap(u => u.co ? u.co.members.filter(m => !m.retreat && m !== S.dc) : [u]))];
    if (goal && grp.length >= 2) {
      grp.forEach(u => u.home = { x: goal.x + (Math.random() - .5) * 90, y: goal.y + (Math.random() - .5) * 90 });
      orderMove(grp, goal.x, goal.y, true);
      // artillery moves up behind the attack, in range of the goal
      mine.filter(u => u.t.cls === 'artillery' && !u.retreat).forEach(u => { const d = dist(u, goal), want = u.range * .8; if (d > want) { const k = (d - want) / d; u.tx = u.x + (goal.x - u.x) * k; u.ty = u.y + (goal.y - u.y) * k; u.home = { x: u.tx, y: u.ty }; } });
      if (team === 'enemy') log(`Hostile movement towards ${goal.name}.`, 'bad');
    }
  }
}
// campaign battles: drop in what is waiting in orbit as command frees up
function aiOrbit(team, mine) {
  const used = mine.reduce((a, u) => a + u.t.cmd, 0) + (team === 'player' ? S.queue.reduce((a, q) => a + TYPES[q.id].cmd, 0) : 0);
  if (team === 'player') { const i = S.orbit.findIndex(b => used + orbCmd(b) <= S.cap.player); if (i >= 0) callOrbit(i); return; }
  S.eorbit = S.eorbit.filter(id => TYPES[id]); if (!S.eorbit.length) return;
  // the next one that fits; if the enemy has nothing left fighting on the ground, the first one lands regardless
  // of the cap, so a force too big for its ships can never be stranded in orbit and stall the battle
  let i = S.eorbit.findIndex(id => used + TYPES[id].cmd <= S.cap.enemy);
  if (i < 0 && !mine.some(u => !u.t.fly)) i = 0; if (i < 0) return;
  const id = S.eorbit.splice(i, 1)[0]; aiSpawn(team, TYPES[id]);
}
function aiSpawn(team, t) {
  const h = hqOf(team), u = mk(t.id, team, h.x + (team === 'enemy' ? -70 : 70) + (Math.random() - .5) * 30, h.y + (team === 'enemy' ? 70 : -70) + (Math.random() - .5) * 30);
  if (!u) return; unstick(u);
  if (isWalkerT(t) && S.time > 5 && t.stats.size < 45) dropUnit(u, u.x, u.y); // a titan the size of a Monarch walks in: no dropship can lift it
  const tgt = S.points.filter(p => p.own === team).sort((a, b) => dist(a, h) - dist(b, h))[0] || S.points[1];
  u.home = { x: tgt.x + (Math.random() - .5) * 100, y: tgt.y + (Math.random() - .5) * 100 }; u.tx = u.home.x; u.ty = u.home.y; u.am = true;
  if (team === 'enemy' && big(u)) log(`Enemy ${t.name} detected entering the field.`, 'bad');
}
// pick a reinforcement: anti-armour when the other side fields armour, anti-infantry against infantry
function aiBuy(team, mine, foes) {
  const A = S.ai[team], used = mine.reduce((a, u) => a + u.t.cmd, 0);
  if (used >= S.cap[team] - 2 || mine.length >= (S.camp ? 36 : 60)) return;
  const armHP = foes.filter(f => (f.t.def ? f.t.def.zones.body : f.t.stats.armor) >= 25).reduce((a, f) => a + f.hp, 0), allHP = foes.reduce((a, f) => a + f.hp, 0) || 1, armour = armHP / allHP;
  const bigOnes = mine.filter(big).length;
  const pool = D.units.filter(t => t.theater === S.th && !!t.swarm === (team === 'enemy' && !!S.o.swarm) && D.resources.every(r => A.res[r.id] >= (t.cost[r.id] || 0)) && used + t.cmd <= S.cap[team] && !(t.stats.size >= 19 && bigOnes >= 1));
  if (!pool.length) return;
  const score = t => { const ws = fitOf(t), at = Math.max(...ws.map(m => m.w.pen)) / 100, soft = ws.reduce((a, m) => a + m.w.shots * (m.w.traits.blast ? 2 : 1), 0) / 8; return ((at * armour + soft * (1 - armour) * .6) * t.stats.hp / 400 + .3) / Math.sqrt(t.cost.credits + 50) * (.7 + Math.random() * .6); };
  const t = pool.sort((a, b) => score(b) - score(a))[0];
  D.resources.forEach(r => A.res[r.id] -= t.cost[r.id] || 0);
  aiSpawn(team, t);
}
function update(dt) {
  beamTick(dt);
  S.time += dt;
  S.inc += dt;
  while (S.inc >= 1) { S.inc -= 1; if (S.camp) S.req += reqRate(); const own = S.points.filter(p => p.own === 'player').length; D.resources.forEach(x => S.res[x.id] += (x.base + x.perPoint * own) * (S.role === 'attack' ? ROLE.attRes : 1)); }
  for (const q of S.queue) q.t -= dt;
  const pks = {};
  S.queue = S.queue.filter(q => {
    // walkers and anything dropped from orbit come down by dropship, launched so they touch down on time
    const air = (q.orb || q.lz || isWalkerT(TYPES[q.id])) && TYPES[q.id].stats.size < 45;
    if (q.t > (air ? 2.9 : 0)) return true;
    const lx = q.lz ? q.lz.x + (Math.random() - .5) * 90 : S.hq.x + 110 + Math.random() * 160, ly = q.lz ? q.lz.y + (Math.random() - .5) * 90 : S.hq.y - 110 - Math.random() * 160;
    const u = mk(q.id, 'player', air ? lx : S.hq.x + (Math.random() - .5) * 60, air ? ly : S.hq.y + (Math.random() - .5) * 60);
    if (u) { if (q.rr) applyRR(u, q.rr); if (q.temp) u.temp = 1; unstick(u); u.tx = q.lz ? u.x : S.hq.x + 160 + Math.random() * 80; u.ty = q.lz ? u.y : S.hq.y - 160 - Math.random() * 80; if (air) dropUnit(u, u.x, u.y); if (q.pk) { (pks[q.pk] = pks[q.pk] || []).push(u); if (q.orb) pks[q.pk].orb = 1; if (q.lz) pks[q.pk].lz = q.lz; } else log(`${u.t.name} has ${q.orb ? 'landed' : 'arrived'}.`, 'good'); }
    return false;
  });
  for (const k in pks) { const us = pks[k], co = formCohort(us, k.split('_')[1], true); if (co && us.orb) co.key = k.split('_')[0]; if (co) { log(`${co.tpl.name} has arrived.`, 'good'); if (us.lz) orderMove(us, us.lz.x, us.lz.y); else orderMove(us, S.hq.x + 220, S.hq.y - 220); const g = [1, 2, 3, 4, 5].find(n => !(S.groups[n] || []).length); if (g) { S.groups[g] = us.slice(); log(`${co.tpl.name} set as group ${g}.`); } } }
  // weather can turn during a long battle
  if (S.map && S.time > S.wxNext) { S.wxNext = S.time + 240 + Math.random() * 240; const n = TM.rollWeather(S.map.biome); if (n !== S.wx) { S.wx = n; log(`The weather turns: ${TM.WEATHER[n].name}.`); $('thName').textContent = (S.o.title || D.scenarios[S.th].name) + ` · ${S.map.name} · ${TM.WEATHER[n].name}`; } }
  // who can see whom (weather shortens sight)
  const P = S.units.filter(u => u.team === 'player'), E = S.units.filter(u => u.team === 'enemy');
  const hid = u => u.dug && S.time - (u.firedT || -9) > HOLD.reveal ? HOLD.sight : 1;
  for (const e of E) e.vis = !S.fog || P.some(p => dist(p, e) <= sightOf(p) * hid(e)) || S.points.some(p => p.own === 'player' && dist(p, e) < 220);
  for (const e of E) if (e.lift || e.under) e.vis = false;
  for (const p of P) p.seen = !S.fog || E.some(e => dist(p, e) <= sightOf(e) * hid(p)) || S.points.some(q => q.own === 'enemy' && dist(q, p) < 220) || dist(p, S.ehq) < 400;
  for (const p of P) if (p.lift) p.seen = false;
  for (const u of S.units) u.cap = S.points.some(p => p.own !== u.team && dist(u, p) < p.r);
  S.focus = new Map(); for (const u of S.units) { const t = u.tgt || u.scanT; if (t) S.focus.set(t, (S.focus.get(t) || 0) + 1); }
  for (const co of S.cohorts.slice()) cohortTick(co);
  if ((S.coT = (S.coT || 0) - dt) <= 0) { S.coT = 5; aiCohorts('enemy'); if (S.o.auto) aiCohorts('player'); }
  aiThink('enemy', dt);
  if (S.o.auto) aiThink('player', dt);
  for (const u of S.units) stepUnit(u, dt);
  separate();
  // repairs at your own HQ, away from the fighting
  // each stay at the HQ that repairs a unit counts as one of its two repairs
  for (const u of S.units) { const h = hqOf(u.team); if (Math.hypot(u.x - h.x, u.y - h.y) < 170 && S.time - (u.hitT || -9) > 5 && u.hp > 0 && u.hp < u.t.stats.hp) {
    if (S.time - (u.repT ?? -9) > 2) { if ((u.heals || 0) >= HEALS) continue; u.heals = (u.heals || 0) + 1; if (u.team === 'player' && u.heals === HEALS) log(`${u.t.name}: last repair of this battle.`); }
    u.repT = S.time; u.hp = Math.min(u.t.stats.hp, u.hp + u.t.stats.hp * .02 * dt); } }
  // burning buildings smoke
  if (S.map && (S.smokeT = (S.smokeT || 0) - dt) <= 0) { S.smokeT = .35; for (const o of S.map.objs) if (!o.dead && o.k === 'bld' && o.st === 2 && Math.random() < .5) S.fx.push({ k: 'puff', x: o.x + (Math.random() - .5) * o.w * .5, y: o.y + (Math.random() - .5) * o.h * .5, r: 8 + Math.random() * 10, t: 2.5, m: 2.5, c: '#3b3631', dy: -6 }); }
  S.later = S.later.filter(l => (l.t -= dt) > 0 || (l.fn(), false));
  if (S.supCd) for (const k in S.supCd) S.supCd[k] = Math.max(0, S.supCd[k] - dt);
  airTick(dt); aaTick(dt); enemyAir(dt); enemyArt(dt); waveTick(dt);
  // gunships that flew home leave the field without counting as losses; half-dug works with no digger are abandoned
  if (S.units.some(u => u.gone)) { S.units = S.units.filter(u => !u.gone); S.sel = S.sel.filter(u => !u.gone); for (const k in S.groups) S.groups[k] = S.groups[k].filter(u => !u.gone); }
  S.forts = S.forts.filter(f => (f.done && !(f.dead && f.k === 'bunker')) || (!f.done && S.units.some(u => u.dig && u.dig.f === f)));
  const dead = S.units.filter(u => u.hp <= 0);
  for (const u of dead) {
    S.fx.push({ k: 'boom', x: u.x, y: u.y, r: u.t.stats.size * 2.2, t: .9, m: .9 });
    if (u.t.cls !== 'infantry') {
      const n = Math.min(26, 8 + u.t.stats.size), col = (u.paint && u.paint.p) || COL[u.team];
      for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, sp = 40 + Math.random() * 160 * (1 + u.t.stats.size / 30), big2 = Math.random() < .35; S.fx.push({ k: 'deb', x: u.x, y: u.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, rot: Math.random() * 6, vr: (Math.random() - .5) * 18, s: big2 ? u.t.stats.size * (.18 + Math.random() * .2) : 1 + Math.random() * 2, c: big2 && Math.random() < .5 ? col : Math.random() < .5 ? '#2b2825' : '#55504a', fire: Math.random() < .4, t: 0, m: 0 }); const d0 = S.fx[S.fx.length - 1]; d0.t = d0.m = .9 + Math.random() * .6; }
      for (let i = 0; i < (u.t.stats.size > 14 ? 3 : 1); i++) { const dl = .15 + i * .2; S.later.push({ t: dl, fn: () => S.fx.push({ k: 'boom', x: u.x + (Math.random() - .5) * u.t.stats.size * 1.6, y: u.y + (Math.random() - .5) * u.t.stats.size * 1.6, r: u.t.stats.size * (1 + Math.random()), t: .7, m: .7 }) }); }
      S.fx.push({ k: 'puff', x: u.x, y: u.y, r: u.t.stats.size * 1.4, t: 3, m: 3, c: '#2e2a26', dy: -8 });
    }
    if (S.map && u.t.cls !== 'infantry') { crater(u.x, u.y, u.t.stats.size * .8); const hz = Math.abs(Math.cos(u.a)) > .7, L = u.t.stats.size * 2, B = u.t.stats.size * 1.2; TM.addWreck(S.map, { x: u.x, y: u.y, w: hz ? L : B, h: hz ? B : L, shade: Math.random(), type: u.t.id, a: +u.a.toFixed(2), ta: u.ta != null ? +u.ta.toFixed(2) : null, fit: u.fit || null }); }
    if (u.last && u.last.hp > 0) u.last.kills++;
    if (u.team === 'player') { S.lost.push(u.t.name); log(`${u.t.name} lost.`, 'bad'); } else S.killed++;
    S.mor[u.team] = Math.max(0, S.mor[u.team] - u.t.cmd * PACE.loss * ((S.role === 'attack') === (u.team === 'player') ? ROLE.attLoss : 1)); // attackers expect losses
    if (u.team !== 'player' && u.vis) log(`Hostile ${u.t.name} destroyed.`, 'good');
    if (u === S.dc) endDirect();
  }
  if (dead.length) {
    S.units = S.units.filter(u => u.hp > 0);
    S.sel = S.sel.filter(u => u.hp > 0);
    for (const k in S.groups) S.groups[k] = S.groups[k].filter(u => u.hp > 0);
    if (S.insp && S.insp.hp <= 0) S.insp = null;
  }
  for (const p of S.points) {
    let a = 0, b = 0;
    for (const u of S.units) if (!u.t.fly && dist(u, p) < p.r) u.team === 'player' ? a++ : b++;
    if (a && !b) p.v = Math.min(1, p.v + dt / PACE.cap); else if (b && !a) p.v = Math.max(-1, p.v - dt / PACE.cap);
    const was = p.own;
    if (p.v >= 1) p.own = 'player'; else if (p.v <= -1) p.own = 'enemy'; else if ((p.own === 'player' && p.v <= 0) || (p.own === 'enemy' && p.v >= 0)) p.own = null;
    if (was !== p.own) log(p.own === 'player' ? `${p.name} captured.` : p.own === 'enemy' ? `${p.name} taken by the enemy.` : `${p.name} neutralised.`, p.own === 'player' ? 'good' : 'bad');
  }
  S.smokes = S.smokes.filter(s => s.until > S.time);
  // morale: holding more of the field wears the other side down; losses cost morale too
  // attack and defence: only the defender loses morale for ground lost; the attacker races the clock
  const att = S.role === 'attack' ? 'player' : 'enemy', dfd = foeOf(att), held = S.points.filter(p => p.own === att).length;
  if (held * 2 > S.points.length && S.time > PACE.drainAfter) S.mor[dfd] = Math.max(0, S.mor[dfd] - (held * 2 - S.points.length) * PACE.drain * dt);
  if (!S.over && S.time > 2) {
    if (S.points.every(p => p.own === att)) { log(att === 'player' ? 'Every objective taken.' : 'Every objective lost.', att === 'player' ? 'good' : 'bad'); return endBattle(att === 'player' ? 'win' : 'loss'); }
    if (S.time >= S.clock) { log(dfd === 'player' ? 'The line held until the clock ran out.' : 'The attack ran out of time.', dfd === 'player' ? 'good' : 'bad'); return endBattle(dfd === 'player' ? 'win' : 'loss'); }
    if (wavesDone() && ((!S.units.some(u => u.team === 'enemy') && !S.eorbit.length) || S.mor.enemy <= 0)) { if (S.waves) log('The last wave is broken.', 'good'); endBattle('win'); }
    else if ((!S.units.some(u => u.team === 'player' && !u.t.fly) && !S.queue.length && !S.orbit.length && !S.units.some(u => u.cargo && u.cargo.length)) || S.mor.player <= 0) endBattle('loss');
  }
}
// units on the same side spread out instead of stacking; the heavy shoulder the light aside
function separate() {
  const U = S.units, n = U.length;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const a = U[i], b = U[j]; if (a.team !== b.team || a.t.fly || b.t.fly) continue;
    const ra = a.t.cls === 'infantry' ? 6 : a.t.stats.size * .8, rb = b.t.cls === 'infantry' ? 6 : b.t.stats.size * .8, dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || .01, ov = ra + rb - d;
    if (ov <= 0) continue;
    const ma = a.t.stats.size * a.t.stats.size, mb = b.t.stats.size * b.t.stats.size, fa = mb / (ma + mb) * .5, fb = ma / (ma + mb) * .5, k = Math.min(ov, 3);
    if (a !== S.dc || b === S.dc) { a.x -= dx / d * k * fa * 2; a.y -= dy / d * k * fa * 2; }
    if (b !== S.dc || a === S.dc) { b.x += dx / d * k * fb * 2; b.y += dy / d * k * fb * 2; }
    if (S.map) { collide(a, 0); collide(b, 0); }
  }
}
function endBattle(kind) {
  if (S.dc) endDirect();
  S.over = true; endTargeting(); menuOpen = false; $('pauseOv').hidden = true;
  const surv = S.units.filter(u => u.team === 'player' && !u.temp && !u.t.fly).map(u => ({ ref: u.ref || null, type: u.t.id, hp: u.hp / u.t.stats.hp, kills: u.kills, paint: u.paint, coh: u.co ? { id: u.co.key || 'b' + u.co.id, tpl: u.co.tpl.id } : null }));
  const fromRR = rr => ({ ref: rr.id || null, type: rr.type, hp: rr.hp ?? 1, kills: rr.kills || 0, paint: rr.paint, coh: rr.coh || null });
  S.queue.forEach(q => !q.temp && surv.push(q.rr ? fromRR(q.rr) : { ref: null, type: q.id, hp: 1, kills: 0 }));
  S.orbit.forEach(b => b.us.forEach(rr => surv.push(fromRR(rr))));
  S.result = { kind, th: S.th, time: S.time, surv, map: S.map ? { seed: S.map.seed, biome: S.map.biome, ruins: S.map.objs.filter(o => o.dead && o.id <= S.map.baseN).map(o => o.id), wrecks: S.map.objs.filter(o => o.bw && !o.dead).slice(-60).map(o => ({ x: Math.round(o.x), y: Math.round(o.y), w: Math.round(o.w), h: Math.round(o.h), shade: +o.shade.toFixed(2), type: o.type, a: o.a, ta: o.ta, fit: o.fit })), forts: S.forts.filter(f => f.done && !f.dead).slice(-120).map(f => ({ k: f.k, x: Math.round(f.x), y: Math.round(f.y), a: +f.a.toFixed(2), ...(f.k === 'bunker' ? { hp: Math.round(f.hp) } : {}) })), craters: S.craters.slice(-150) } : null, esurv: S.units.filter(u => u.team === 'enemy').map(u => u.t.id).concat(S.eorbit, S.waves ? S.waves.groups.slice(S.waves.i).flat() : []), lost: S.lost.slice(), killed: S.killed };
  const head = { win: 'Victory', loss: 'Defeat', retreat: 'Withdrawn' }[kind];
  $('resultOv').innerHTML = `<div class="panel menu"><h2 class="${kind === 'win' ? 'good' : 'bad'}">${head}</h2>
  <dl><dt>Duration</dt><dd>${fmtT(S.time)}</dd><dt>Hostiles destroyed</dt><dd>${S.killed}</dd><dt>Morale</dt><dd>${Math.ceil(S.mor.player)} vs ${Math.ceil(S.mor.enemy)}</dd><dt>Units lost</dt><dd>${S.lost.length ? esc(S.lost.join(', ')) : 'None'}</dd><dt>Survivors</dt><dd>${surv.length}</dd></dl>
  <button class="btn" data-res="ok">${S.camp ? 'Return to campaign' : 'Return to menu'}</button></div>`;
  $('resultOv').hidden = false;
}

// ---------- rendering ----------
// ---------- the Gnawing Tide: drawn as living creatures, legs scuttling as they move ----------
const SWB = '#e4d9c0'; // bone plates
function shade(hex, f) { const n = parseInt(hex.slice(1), 16), c = [n >> 16, n >> 8 & 255, n & 255].map(v => Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f)); return `rgb(${c.join(',')})`; }
function bug(g, x, y, a, L, col, ph, kind) { // one small creature, length L, facing a
  g.save(); g.translate(x, y); g.rotate(a);
  g.strokeStyle = shade(col, -.55); g.lineWidth = L * .09; g.lineCap = 'round';
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const sw = Math.sin(ph + i * 2.1 + (s > 0 ? Math.PI : 0)) * .35, bx = L * (.18 - i * .2); g.beginPath(); g.moveTo(bx, 0); g.lineTo(bx + L * (.12 + sw * .3), s * L * .42); g.lineTo(bx + L * (.02 + sw * .5), s * L * .62); g.stroke(); }
  g.fillStyle = shade(col, -.35); g.beginPath(); g.ellipse(-L * .22, 0, L * .3, L * .2, 0, 0, 7); g.fill();          // abdomen
  g.fillStyle = col; g.beginPath(); g.ellipse(L * .08, 0, L * .22, L * .17, 0, 0, 7); g.fill();                    // thorax
  g.fillStyle = SWB; g.beginPath(); g.ellipse(L * .32, 0, L * .13, L * .11, 0, 0, 7); g.fill();                    // head
  g.strokeStyle = SWB; g.lineWidth = L * .07;
  if (kind === 'spit') { g.fillStyle = '#b6f04a'; g.beginPath(); g.arc(-L * .26, 0, L * .12, 0, 7); g.fill(); }
  else for (const s of [-1, 1]) { g.beginPath(); g.moveTo(L * .3, s * L * .08); g.quadraticCurveTo(L * .55, s * L * .22, L * .5, s * L * .02); g.stroke(); } // claws
  g.restore();
}
function drawSwarm(u) {
  const t = u.t, s = t.stats, k = s.size / 10, col = COL[u.team];
  const mv = u.px == null ? 0 : Math.hypot(u.x - u.px, u.y - u.py); u.px = u.x; u.py = u.y; u.gait = (u.gait || 0) + (mv > .05 ? .45 : .04);
  if (t.cls === 'brood') { // a loose pack, each creature with its own wobble
    g.scale(1 / k, 1 / k); const n = aliveN(u), R = s.size * 1.1;
    g.fillStyle = col + '1c'; g.beginPath(); g.arc(0, 0, s.size, 0, 7); g.fill();
    for (let i = 0; i < n; i++) { const a = i * 2.39996, r = R * Math.sqrt((i + .5) / s.men), x = Math.cos(a) * r + Math.sin(S.time * 3 + i) * .6, y = Math.sin(a) * r + Math.cos(S.time * 2.6 + i * 1.7) * .6;
      g.fillStyle = '#0005'; g.beginPath(); g.ellipse(x + .5, y + .8, 2.2, 1.4, 0, 0, 7); g.fill(); bug(g, x, y, Math.sin(i * 1.3) * .35, 5.2, col, u.gait * 2 + i, t.look); }
    return;
  }
  const ph = u.gait;
  g.save(); g.translate(1.2, 1.8); g.globalAlpha = .35; g.fillStyle = '#000'; g.beginPath(); g.ellipse(-1, 0, 11, 7, 0, 0, 7); g.fill(); g.restore();
  if (t.look === 'worm') { // a segmented burrower with a ring of teeth
    for (let i = 5; i >= 0; i--) { const x = 6 - i * 3.4, y = Math.sin(ph * .6 + i * .9) * 1.2, r = 5.4 - i * .45; g.fillStyle = i % 2 ? shade(col, -.35) : col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = SWB; g.lineWidth = .7; g.beginPath(); g.arc(x, y, r, -1.2, 1.2); g.stroke(); }
    g.fillStyle = '#2a0f18'; g.beginPath(); g.arc(8.8, 0, 3.4, 0, 7); g.fill();
    g.fillStyle = SWB; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + ph * .2; g.beginPath(); g.moveTo(8.8 + Math.cos(a) * 3.4, Math.sin(a) * 3.4); g.lineTo(8.8 + Math.cos(a + .2) * 1.6, Math.sin(a + .2) * 1.6); g.lineTo(8.8 + Math.cos(a + .4) * 3.4, Math.sin(a + .4) * 3.4); g.fill(); }
    return;
  }
  // six-legged beasts: the Ravager with scythe arms, the Bile Hulk with a glowing sac on its back
  const bio = t.look === 'behemoth' || t.look === 'sporecol';
  if (bio) { // bio-titans walk on an extra pair of long, jointed rear legs
    g.strokeStyle = shade(col, -.65); g.lineCap = 'round';
    for (const sd of [-1, 1]) { const sw = Math.sin(ph * .7 + (sd > 0 ? Math.PI : 0)) * .5; g.lineWidth = 1.9; g.beginPath(); g.moveTo(-8, sd * 3); g.lineTo(-10 + sw * 2, sd * 9); g.lineTo(-13 + sw * 3, sd * 11.5); g.stroke(); g.fillStyle = SWB; g.beginPath(); g.arc(-10 + sw * 2, sd * 9, .9, 0, 7); g.fill(); }
  }
  g.strokeStyle = shade(col, -.6); g.lineCap = 'round';
  for (let i = 0; i < 3; i++) for (const sd of [-1, 1]) { const sw = Math.sin(ph + i * 2.1 + (sd > 0 ? Math.PI : 0)) * .4, bx = 2.5 - i * 3; g.lineWidth = 1.5; g.beginPath(); g.moveTo(bx, sd * 3); g.lineTo(bx + 2 + sw * 2.4, sd * 7.5); g.lineTo(bx + .6 + sw * 3.6, sd * 10); g.stroke(); g.fillStyle = SWB; g.beginPath(); g.arc(bx + 2 + sw * 2.4, sd * 7.5, .7, 0, 7); g.fill(); }
  const body = (x, y, rx, ry, c) => { const gr = g.createRadialGradient(x - rx * .3, y - ry * .4, 0, x, y, Math.max(rx, ry)); gr.addColorStop(0, shade(c, .25)); gr.addColorStop(1, shade(c, -.45)); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
  body(-5, 0, 5.4, 4.4, col); body(1.2, 0, 4.4, 3.8, col); body(6, 0, 2.8, 2.6, SWB);
  g.strokeStyle = shade(SWB, -.3); g.lineWidth = .5; for (const x of [-8, -5.5, -3]) { g.beginPath(); g.arc(x + 3, 0, 4, 2.2, 4.1); g.stroke(); }  // carapace ridges
  g.fillStyle = SWB; for (const [x, y] of [[-6, -3.4], [-6, 3.4], [-2, -3.3], [-2, 3.3], [0, 0]]) { g.beginPath(); g.moveTo(x - 1, y); g.lineTo(x + .6, y - .7); g.lineTo(x + .6, y + .7); g.fill(); } // spines
  g.fillStyle = '#ff3b5c'; for (const sd of [-1, 1]) { g.beginPath(); g.arc(7.2, sd * 1.1, .55, 0, 7); g.fill(); }          // eyes
  if (t.look === 'bile') { const p = .7 + .3 * Math.sin(S.time * 3); const gr = g.createRadialGradient(-5, 0, 0, -5, 0, 4.6); gr.addColorStop(0, `rgba(220,255,140,${p})`); gr.addColorStop(.6, 'rgba(150,220,60,.8)'); gr.addColorStop(1, 'rgba(60,110,20,.9)'); g.fillStyle = gr; g.beginPath(); g.arc(-5, 0, 4.4, 0, 7); g.fill(); g.strokeStyle = SWB; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-1, 0); g.lineTo(3.6, 0); g.stroke(); }
  else if (t.look === 'behemoth') { // the Maw Behemoth: a crown of bone horns and two pairs of crushing mandibles
    const sw = S.time - (u.firedT || -9) < .5 ? 1 : 0;
    g.fillStyle = SWB; for (let i = 0; i < 7; i++) { const x = -9 + i * 2.2, h = 2 + (i % 2) * 1.2; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(x - .9, sd * 3.6); g.lineTo(x + .4, sd * (3.6 + h)); g.lineTo(x + .9, sd * 3.6); g.fill(); } }
    g.strokeStyle = SWB; for (const [L, w, o] of [[14.5, 1.9, 3], [11, 1.3, 1.6]]) for (const sd of [-1, 1]) { g.lineWidth = w; g.beginPath(); g.moveTo(6.5, sd * o); g.quadraticCurveTo(L - 2, sd * (o + 4 - sw * 2.5), L, sd * (.6 - sw * .4)); g.stroke(); }
    g.fillStyle = '#3a0c18'; g.beginPath(); g.ellipse(8.2, 0, 1.6, 1.1, 0, 0, 7); g.fill();
  } else if (t.look === 'sporecol') { // the Spore Colossus: glowing spore pods and vent chimneys along its back
    const p = .6 + .4 * Math.sin(S.time * 2.2);
    for (const [x, y, r] of [[-7, -2.2, 2], [-7, 2.2, 2], [-3.6, 0, 2.4], [-.4, -1.8, 1.5], [-.4, 1.8, 1.5]]) { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(230,255,170,${p})`); gr.addColorStop(.7, 'rgba(150,210,60,.85)'); gr.addColorStop(1, 'rgba(50,90,20,.95)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = SWB; g.lineWidth = .35; g.stroke(); }
    g.fillStyle = shade(SWB, -.2); for (const sd of [-1, 1]) for (const x of [-10, -5.2]) { g.beginPath(); g.arc(x, sd * 4.4, 1, 0, 7); g.fill(); g.fillStyle = '#1a2a0a'; g.beginPath(); g.arc(x, sd * 4.4, .5, 0, 7); g.fill(); g.fillStyle = shade(SWB, -.2); }
    if (Math.random() < .08) S.fx.push({ k: 'puff', x: u.x + (Math.random() - .5) * s.size, y: u.y + (Math.random() - .5) * s.size, r: 6, t: 1.6, m: 1.6, c: '#a6d05a', dy: -3 });
    g.strokeStyle = SWB; g.lineWidth = 1.1; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(6.5, sd * 1.8); g.quadraticCurveTo(10, sd * 3.6, 11.2, sd * .8); g.stroke(); }
  }
  else { const sw = u.scanT && S.time - (u.firedT || -9) < .4 ? .9 : 0; g.strokeStyle = SWB; g.lineWidth = 1.3; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(3, sd * 2.6); g.quadraticCurveTo(9, sd * (6 - sw * 3), 12.5, sd * (1.5 - sw)); g.stroke(); } }
}
// burrowing: underground the worm can't be seen or hit; it surfaces in a blast
function burrowTick(u, dt) {
  const b = u.under, dx = b.x - u.x, dy = b.y - u.y, d = Math.hypot(dx, dy), sp = 110 * dt;
  if (Math.random() < dt * 6) S.fx.push({ k: 'puff', x: u.x + (Math.random() - .5) * 14, y: u.y + (Math.random() - .5) * 14, r: 8, t: 1.4, m: 1.4, c: '#6e5a42', dy: -2 });
  if (d > sp) { u.x += dx / d * sp; u.y += dy / d * sp; u.a = Math.atan2(dy, dx); return; }
  u.x = b.x; u.y = b.y; u.under = null; u.tx = null;
  blast(u.x, u.y, 80, 180, u.team); S.fx.push({ k: 'ring', x: u.x, y: u.y, r: 90, c: '#8a6a4a', t: .8, m: .8 });
  for (let i = 0; i < 10; i++) S.fx.push({ k: 'puff', x: u.x + (Math.random() - .5) * 70, y: u.y + (Math.random() - .5) * 70, r: 16, t: 2.2, m: 2.2, c: '#6e5a42', dy: -5 });
  if (u.team === 'enemy') log('Something has burst out of the ground!', 'bad');
}
const swarmPool = t => t.theater === 'ground' && !!t.swarm;
function drawUnit(u, sel) {
  const s = u.t.stats, k = s.size / 10;
  g.save(); g.translate(u.x, u.y);
  if (sel) { g.strokeStyle = '#45c8d8'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(0, 0, s.size + 4, s.size + 4, 0, 0, 7); g.stroke(); }
  if (u.sh > 0) { const hit = u.shHit && S.time - u.shHit < .25, f = u.sh / u.t.def.shield.max; g.strokeStyle = hit ? 'rgba(170,235,255,.85)' : `rgba(127,215,255,${.12 + .25 * f})`; g.lineWidth = hit ? 2.5 : 1.2; g.beginPath(); g.arc(0, 0, s.size * 1.15 + 3, 0, 7); g.stroke(); if (hit) { g.fillStyle = 'rgba(127,215,255,.12)'; g.fill(); } }
  if (buff(u, 'shield')) { g.strokeStyle = '#7fd7ff88'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, s.size + 3, 0, 7); g.stroke(); }
  g.rotate(u.a); g.scale(k, k);
  if (u.t.swarm) drawSwarm(u);
  else if (u.t.cls === 'tank') drawTank(u);
  else if (window.Sprites && Sprites.has(u.t.cls)) {
    // high-detail painted walker: 40-unit sprite frame mapped to 2.5x the unit radius
    const h = SPR / 2, wk = Sprites.walk && Sprites.walk(u.t.cls, COL[u.team], u.paint);
    if (wk) {
      // 3D-rendered walk cycle: the frame follows distance walked, so feet stay planted on the ground
      if (u._wx === undefined) { u._wx = u.x; u._wy = u.y; u.wd = 0; }
      u.wd += Math.min(40, Math.hypot(u.x - u._wx, u.y - u._wy)); u._wx = u.x; u._wy = u.y;
      const loopPx = wk.loop * SPR * k / (2 * wk.ext), f = Math.floor(u.wd / loopPx * wk.n) % wk.n, sx = f * wk.fs;
      g.save(); g.translate(1.4, 2); g.globalAlpha = .4; g.drawImage(wk.shadow, sx, 0, wk.fs, wk.fs, -h, -h, SPR, SPR); g.restore();
      g.drawImage(wk.img, sx, 0, wk.fs, wk.fs, -h, -h, SPR, SPR);
    } else {
      const sp = Sprites.get(u.t.cls, COL[u.team], s.size > 40 ? 512 : 256, u.paint);
      g.save(); g.translate(1.4, 2); g.globalAlpha = .4; g.drawImage(sp.shadow, -h, -h, SPR, SPR); g.restore();
      g.drawImage(sp.img, -h, -h, SPR, SPR);
    }
  } else if (window.Sprites && Sprites.light && (u.t.cls === 'vehicle' || u.t.cls === 'artillery')) {
    const sp = Sprites.light(u.t.cls === 'vehicle' ? 'buggy' : 'arty', COL[u.team], 192, u.paint), F = u.t.cls === 'vehicle' ? 30 : 34, h = F / 2;
    g.save(); g.translate(1.2, 1.6); g.globalAlpha = .4; g.drawImage(sp.shadow, -h, -h, F, F); g.restore();
    g.drawImage(sp.img, -h, -h, F, F);
  } else if (u.t.cls === 'infantry') {
    // soldiers are drawn at true scale (about 0.8 m, 2.6 px across); only the spacing scales with size
    g.scale(1 / k, 1 / k);
    g.fillStyle = COL[u.team] + '22'; g.beginPath(); g.arc(0, 0, s.size, 0, 7); g.fill();
    const men = FORM.slice(0, aliveN(u)).map(([x, y]) => [x * k * 1.1, y * k * 1.1]);
    for (const [x, y] of men) { g.fillStyle = '#0006'; g.beginPath(); g.arc(x + .5, y + .7, 1.3, 0, 7); g.fill(); }
    if (window.Sprites && Sprites.soldier) { const im = Sprites.soldier(COL[u.team], u.paint).img; for (const [x, y] of men) g.drawImage(im, x - 2.22, y - 2.22, 4.44, 4.44); }
    else for (const [x, y] of men) { g.fillStyle = COL.k; g.fillRect(x, y - .3, 2.4, .6); g.fillStyle = COL[u.team]; g.beginPath(); g.arc(x, y, 1.3, 0, 7); g.fill(); }
  } else {
    if (S.th === 'ground') { g.save(); g.translate(1.2, 1.6); g.globalAlpha = .35; for (const [p] of paths(pcls(u.t), aliveN(u))) { g.fillStyle = '#000'; g.fill(p); } g.restore(); }
    const tc = isWalker(u.t.cls) ? paint(COL[u.team]) : COL[u.team];
    for (const [p, r] of paths(pcls(u.t), aliveN(u))) { g.fillStyle = r === 't' ? tc : COL[r]; g.fill(p); }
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
// a top-down tank in a 10-unit frame, facing +x; the turret turns on its own
const TSP = 30; // tank sprite frame in unit-scale space: the hull spans about 21 units, as the vector model did
function drawTank(u) {
  const tc = (u.paint && u.paint.p) || COL[u.team], dk = '#1a2026';
  if (window.Sprites && Sprites.tank) {
    const lk = u.t.look || 'std', hull = Sprites.tank(lk, 'hull', COL[u.team], 192, u.paint), top = Sprites.tank(lk, 'top', COL[u.team], 192, u.paint), h = TSP / 2, rx = (lk === 'td' ? -2.5 : lk === 'msl' ? -2 : -1) * TSP / 40;
    g.save(); g.translate(1.2, 1.6); g.globalAlpha = .4; g.drawImage(hull.shadow, -h, -h, TSP, TSP); g.restore();
    g.drawImage(hull.img, -h, -h, TSP, TSP);
    g.save(); g.translate(rx, 0); g.rotate((u.ta ?? u.a) - u.a); g.translate(-rx, 0);
    g.save(); g.translate(.8, 1.1); g.globalAlpha = .35; g.drawImage(top.shadow, -h, -h, TSP, TSP); g.restore();
    g.drawImage(top.img, -h, -h, TSP, TSP); g.restore();
    return;
  }
  g.save(); g.translate(1, 1.4); g.globalAlpha = .4; g.fillStyle = '#000'; g.fillRect(-10.5, -6.6, 21, 13.2); g.restore();
  g.fillStyle = dk; g.fillRect(-10.5, -6.6, 21, 2.8); g.fillRect(-10.5, 3.8, 21, 2.8);
  g.fillStyle = '#3a4148'; for (let x = -10; x < 10.5; x += 1.6) { g.fillRect(x, -6.4, .7, 2.4); g.fillRect(x, 4, .7, 2.4); }
  g.fillStyle = tc; g.beginPath(); g.moveTo(-9.2, -4.6); g.lineTo(8.2, -4.6); g.lineTo(10, -3); g.lineTo(10, 3); g.lineTo(8.2, 4.6); g.lineTo(-9.2, 4.6); g.closePath(); g.fill();
  g.fillStyle = '#00000038'; g.fillRect(-9.2, -1.2, 4.6, 2.4); g.fillStyle = '#ffffff22'; g.fillRect(-9, -4.4, 17, 1);
  g.fillStyle = '#0006'; for (let y = -3.4; y < 3.6; y += 1.2) g.fillRect(-8.6, y, 3, .5);
  if (u.paint && u.paint.s) { g.fillStyle = u.paint.s; g.fillRect(4.5, -4.6, 1, 9.2); }
  g.rotate((u.ta ?? u.a) - u.a);
  const lk = u.t.look;
  if (lk === 'td') { // low casemate with a long fixed gun
    g.fillStyle = '#0005'; g.fillRect(-6.4, -3.4, 12, 7.6);
    g.fillStyle = dk; g.fillRect(5, -.7, 14.5, 1.4); g.fillRect(18.4, -1.2, 2.2, 2.4);
    g.fillStyle = tc; g.beginPath(); g.moveTo(-7, -3.8); g.lineTo(4, -3.8); g.lineTo(7, -1.6); g.lineTo(7, 1.6); g.lineTo(4, 3.8); g.lineTo(-7, 3.8); g.closePath(); g.fill();
    g.fillStyle = '#ffffff26'; g.fillRect(-6.8, -3.6, 10.5, 1.1); g.fillStyle = dk; g.beginPath(); g.arc(-3.5, 1.4, .9, 0, 7); g.fill(); return;
  }
  if (lk === 'msl') { // armoured missile box with cells
    g.fillStyle = '#0005'; g.fillRect(-6, -3.2, 10, 7.4);
    g.fillStyle = tc; g.fillRect(-6.6, -4, 10, 8); g.fillStyle = dk; for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) { g.beginPath(); g.arc(-4.6 + j * 3, -1.8 + i * 3.6, 1.1, 0, 7); g.fill(); }
    g.fillStyle = '#ffffff22'; g.fillRect(-6.6, -4, 10, 1); return;
  }
  if (lk === 'heavy') g.scale(1.18, 1.18);
  g.fillStyle = '#0005'; g.beginPath(); g.arc(-.6, .5, 4.6, 0, 7); g.fill();
  g.fillStyle = dk; g.fillRect(2.5, -.75, 12.5, 1.5); g.fillRect(13.6, -1.1, 1.8, 2.2);
  g.fillStyle = tc; g.beginPath(); g.moveTo(-5, -3.6); g.lineTo(2, -3.8); g.lineTo(4, -2); g.lineTo(4, 2); g.lineTo(2, 3.8); g.lineTo(-5, 3.6); g.lineTo(-5.8, 0); g.closePath(); g.fill();
  g.fillStyle = '#ffffff26'; g.beginPath(); g.moveTo(-5, -3.6); g.lineTo(2, -3.8); g.lineTo(3, -2.6); g.lineTo(-4.6, -2.4); g.closePath(); g.fill();
  g.fillStyle = dk; g.beginPath(); g.arc(-2, -1.3, 1.1, 0, 7); g.fill(); g.fillStyle = '#5b6670'; g.fillRect(-3.8, 1.2, 2, 1.2);
}
// weather drawn over the battlefield, in screen space
// a destroyed unit's hulk: its own model, burnt black, scorched round the edges, armour torn
const wreckCache = {};
function wreckImg(t, fit) {
  const key = t.id + (fit ? JSON.stringify(fit) : ''); if (wreckCache[key]) return wreckCache[key];
  let src = null, F = SPR;
  if (window.Sprites) {
    if (Sprites.has(t.cls)) src = Sprites.get(t.cls, '#5a5550', 192, fit ? { fit } : null).img;
    else if (t.cls === 'tank') { src = Sprites.tank(t.look || 'std', 'full', '#5a5550', 192).img; F = TSP; }
    else if (t.cls === 'vehicle' || t.cls === 'artillery') { src = Sprites.light(t.cls === 'vehicle' ? 'buggy' : 'arty', '#5a5550', 192).img; F = t.cls === 'vehicle' ? 30 : 34; }
  }
  if (!src) return null;
  const cv = document.createElement('canvas'); cv.width = cv.height = 192; const c = cv.getContext('2d');
  c.drawImage(src, 0, 0); c.globalCompositeOperation = 'source-atop';
  c.fillStyle = 'rgba(18,14,11,.72)'; c.fillRect(0, 0, 192, 192);
  let sd = t.id.length * 977; const r = () => (sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 14; i++) { const x = 40 + r() * 112, y = 40 + r() * 112, gr = c.createRadialGradient(x, y, 0, x, y, 8 + r() * 18); gr.addColorStop(0, r() < .3 ? 'rgba(160,70,20,.55)' : 'rgba(0,0,0,.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(x - 30, y - 30, 60, 60); }
  c.globalCompositeOperation = 'destination-out'; // blown-out holes
  for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(50 + r() * 92, 50 + r() * 92, 3 + r() * 7, 0, 7); c.fill(); }
  return wreckCache[key] = { img: cv, F };
}
// the hulk is blown apart: a torn core where it stood, chunks of its own model thrown round a blast scorch
function drawWreck(t2, o) {
  const t = TYPES[o.type]; if (!t) return;
  const W2 = wreckImg(t, o.fit); if (!W2) return;
  const k = t.stats.size / 10, F = W2.F * k, im = W2.img, N = 192;
  let sd = (Math.round(o.x) * 73856093 ^ Math.round(o.y) * 19349663) >>> 0; const r = () => (sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296;
  t2.save(); t2.translate(o.x, o.y);
  // scorch and blast streaks
  const gr = t2.createRadialGradient(0, 0, 0, 0, 0, F * .85); gr.addColorStop(0, 'rgba(16,12,9,.7)'); gr.addColorStop(.5, 'rgba(24,18,14,.35)'); gr.addColorStop(1, 'rgba(24,18,14,0)'); t2.fillStyle = gr; t2.beginPath(); t2.arc(0, 0, F * .85, 0, 7); t2.fill();
  t2.strokeStyle = 'rgba(14,11,8,.35)'; t2.lineCap = 'round';
  for (let i = 0; i < 16; i++) { const a = r() * 6.283, l = F * (.45 + r() * .6); t2.lineWidth = 1 + r() * 2.5; t2.beginPath(); t2.moveTo(Math.cos(a) * F * .2, Math.sin(a) * F * .2); t2.lineTo(Math.cos(a) * l, Math.sin(a) * l); t2.stroke(); }
  t2.rotate(o.a || 0);
  // thrown chunks: pieces cut from the model's outer parts, flung outward and turned
  const parts = 4 + Math.floor(r() * 3);
  for (let i = 0; i < parts; i++) {
    const ang = i / parts * 6.283 + r() * .8, sx = N / 2 + Math.cos(ang) * N * .22 - N * .1, sy = N / 2 + Math.sin(ang) * N * .22 - N * .1, sw = N * (.14 + r() * .1), sh = N * (.12 + r() * .1);
    const d = F * (.42 + r() * .45), px = Math.cos(ang) * d, py = Math.sin(ang) * d, w = sw / N * F, h = sh / N * F;
    t2.save(); t2.translate(px, py); t2.rotate(r() * 6.283);
    t2.fillStyle = 'rgba(0,0,0,.35)'; t2.fillRect(-w / 2 + 1, -h / 2 + 1.5, w, h);
    t2.drawImage(im, sx, sy, sw, sh, -w / 2, -h / 2, w, h); t2.restore();
  }
  // torn core: the middle of the model inside a jagged outline
  t2.save(); t2.beginPath();
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, rr = F * (.2 + r() * .14); i ? t2.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : t2.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  t2.closePath(); t2.clip(); t2.drawImage(im, -F / 2, -F / 2, F, F); t2.restore();
  // small scrap and still-glowing embers
  for (let i = 0; i < 22; i++) { const a = r() * 6.283, d = F * (.25 + r() * .7); t2.fillStyle = r() < .15 ? 'rgba(200,90,30,.7)' : r() < .5 ? '#2a2724' : '#4a4540'; t2.fillRect(Math.cos(a) * d, Math.sin(a) * d, 1 + r() * 2.2, 1 + r() * 1.6); }
  t2.restore();
}
// draw one shot in its weapon's own style (FXP)
function drawShot(f, a) {
  const P = f.P || { s: 'tracer', c: f.c, w: f.w || 1 }, p = 1 - a, dx = f.x2 - f.x1, dy = f.y2 - f.y1, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
  const L = t => [f.x1 + dx * t, f.y1 + dy * t], W = P.w || 1;
  const line = (x1, y1, x2, y2, c, w, al) => { g.globalAlpha = al; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  const dot = (x, y, r, c, al) => { g.globalAlpha = al; g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  g.lineCap = 'round';
  const st = P.s;
  if (st === 'beam') {
    const o = P.o || 0, beams = o ? [-o, o] : [0];
    for (const off of beams) {
      const ox = nx * off, oy = ny * off;
      const path = () => { g.beginPath(); g.moveTo(f.x1 + ox, f.y1 + oy);
        const n = P.jag ? Math.max(4, Math.round(len / 18)) : P.wave ? Math.max(6, Math.round(len / 10)) : 1;
        for (let i = 1; i <= n; i++) { const t = i / n, [x, y] = L(t); let j = 0;
          if (P.jag && i < n) j = (Math.random() - .5) * P.jag * 2;
          if (P.wave && i < n) j += Math.sin(t * 22 + S.time * 40 + f.sd) * P.wave * a;
          g.lineTo(x + ox + nx * j, y + oy + ny * j); } };
      if (P.dash) { // pulsed: short bright bolts racing down the line
        for (let k = 0; k < P.dash; k++) { const t0 = Math.min(1, p * 1.6 - k * .18), t1 = Math.max(0, t0 - .22); if (t0 <= 0) continue;
          const [x1, y1] = L(t1), [x2, y2] = L(t0); line(x1 + ox, y1 + oy, x2 + ox, y2 + oy, P.c, W * 3.2, .35 * a + .2); line(x1 + ox, y1 + oy, x2 + ox, y2 + oy, P.c2 || '#fff', W, .9); }
        continue;
      }
      g.globalAlpha = a * .35; g.strokeStyle = P.c; g.lineWidth = W * 4; path(); g.stroke();
      g.globalAlpha = a; g.lineWidth = W * 1.6; g.stroke();
      g.strokeStyle = P.c2 || '#fff'; g.lineWidth = Math.max(.6, W * .6 * a); path(); g.stroke();
      if (P.rings) for (let k = 1; k <= P.rings; k++) { const [x, y] = L(k / (P.rings + 1)); g.globalAlpha = a * .7; g.strokeStyle = P.c; g.lineWidth = .7; g.beginPath(); g.ellipse(x + ox, y + oy, W * 1.2 + p * 3, W * 2.6 + p * 5, Math.atan2(dy, dx), 0, 7); g.stroke(); }
    }
  } else if (st === 'bolt') { // plasma: a seething ball of star-stuff with a sputtering tail and crackling arcs
    const q = Math.min(1, p * 1.05), [hx, hy] = L(q), r = (P.r || 2) * (P.trail ? 1.7 : 1.2) * (.9 + Math.random() * .2);
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let k = 1; k <= 12; k++) { const t = q - k * .022 * (P.trail ? 1 : .6); if (t < 0) break; const [x, y] = L(t), j = Math.sin(f.sd + k * 1.7 + S.time * 30) * r * .5 * (k / 12); dot(x + nx * j, y + ny * j, r * (1 - k / 14), P.c, .3 * (1 - k / 12)); }
    let gr = g.createRadialGradient(hx, hy, 0, hx, hy, r * 4.5); gr.addColorStop(0, P.c); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = .45; g.fillStyle = gr; g.beginPath(); g.arc(hx, hy, r * 4.5, 0, 7); g.fill();
    gr = g.createRadialGradient(hx, hy, 0, hx, hy, r * 1.7); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.45, P.c2 || '#fff'); gr.addColorStop(1, P.c); g.globalAlpha = 1; g.fillStyle = gr; g.beginPath(); g.arc(hx, hy, r * 1.5, 0, 7); g.fill();
    if (P.trail) { g.strokeStyle = P.c2 || '#fff'; g.lineWidth = .7; g.globalAlpha = .8; for (let k = 0; k < 3; k++) { let x = hx, y = hy, an = Math.random() * 6.283; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 3; j++) { an += (Math.random() - .5) * 1.4; x += Math.cos(an) * r * .9; y += Math.sin(an) * r * .9; g.lineTo(x, y); } g.stroke(); } }
    g.restore();
  } else if (st === 'flame') {
    const [hx, hy] = L(Math.min(1, p * 1.4)), cs = P.cols || ['#ffe08a', '#ff9a3c', '#c2410c'];
    for (let i = 0; i < 3; i++) { g.globalAlpha = a * (.5 - i * .12); g.strokeStyle = cs[i]; g.lineWidth = (3 + i * 3) * W; g.beginPath(); g.moveTo(f.x1, f.y1); g.lineTo(hx + nx * Math.sin(S.time * 30 + i) * 2, hy + ny * Math.sin(S.time * 30 + i) * 2); g.stroke(); }
  } else if (st === 'missile') {
    const wob = t => Math.sin(t * 9 + f.sd) * (P.wob || 0) * Math.sin(t * Math.PI);
    const pt = t => { const [x, y] = L(t), j = wob(t); return [x + nx * j, y + ny * j]; };
    const [hx, hy] = pt(p), sm = P.smoke || .45;
    g.globalAlpha = .3 * a + .15; g.strokeStyle = '#a9a49b'; g.lineWidth = 1.6 + (P.head || 2) * .4; g.beginPath();
    for (let k = 0; k <= 8; k++) { const t = Math.max(0, p - sm * (1 - k / 8)), [x, y] = pt(t); k ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
    dot(hx, hy, (P.head || 2) * .55, '#fff3c4', 1); dot(hx, hy, P.head || 2.6, P.c, .5);
  } else if (st === 'lob') { // arcs high over the field, with its shadow on the ground
    const t = Math.min(1, p * 1.02), [x, y] = L(t), h = Math.sin(t * Math.PI) * Math.min(P.h || 100, len * .5);
    dot(x, y, (P.w || 2) * .7, '#000', .25);
    if (P.smoke) { const t0 = Math.max(0, t - .2), [x0, y0] = L(t0), h0 = Math.sin(t0 * Math.PI) * Math.min(P.h || 100, len * .5); line(x0, y0 - h0, x, y - h, '#a9a49b', 1.6, .4); }
    dot(x, y - h, (P.w || 2) * .55, '#fff6dc', 1); dot(x, y - h, (P.w || 2), P.c, .45);
  } else { // tracer, twin, shell: bright streaks flying from the muzzle
    const sl = P.L || (st === 'shell' ? .18 : .3), [hx, hy] = L(Math.min(1, p * 1.1)), [sx, sy] = L(Math.max(0, p * 1.1 - sl));
    const offs = st === 'twin' ? [-(P.o || 1.5), P.o || 1.5] : [0];
    for (const o of offs) { line(sx + nx * o, sy + ny * o, hx + nx * o, hy + ny * o, P.c, W * 2.4, .25 * a); line(sx + nx * o, sy + ny * o, hx + nx * o, hy + ny * o, P.c, W * 1.1, Math.min(1, .5 + a)); }
    if (st === 'shell') { dot(hx, hy, W * .7, '#fff6dc', 1); if (P.smoke) { const [qx, qy] = L(Math.max(0, p * 1.1 - P.smoke)); line(qx, qy, sx, sy, '#b9b2a4', W * .9, .25 * a); } }
  }
  g.globalAlpha = 1; g.lineCap = 'butt';
}
// a melee strike, in the weapon's own style
function drawSlash(f, a) {
  const p = 1 - a, c = f.c || '#fff';
  g.lineCap = 'round'; g.globalAlpha = a;
  switch (f.st) {
    case 'claw': for (const o of [-1, 0, 1]) { const ox = Math.cos(f.a + 1.57) * o * f.r * .35, oy = Math.sin(f.a + 1.57) * o * f.r * .35; g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); g.moveTo(f.x + ox - Math.cos(f.a + .5) * f.r * .6, f.y + oy - Math.sin(f.a + .5) * f.r * .6); g.lineTo(f.x + ox + Math.cos(f.a + .5) * f.r * (.6 * p), f.y + oy + Math.sin(f.a + .5) * f.r * (.6 * p)); g.stroke(); } break;
    case 'fist': g.strokeStyle = c; g.lineWidth = 3 * a; g.beginPath(); g.arc(f.x, f.y, f.r * (.3 + p * .9), 0, 7); g.stroke(); g.globalAlpha = a * .5; g.lineWidth = 1.2; g.beginPath(); g.arc(f.x, f.y, f.r * (.15 + p * 1.4), 0, 7); g.stroke(); break;
    case 'spike': g.strokeStyle = c; g.lineWidth = 1.6; for (let k = 0; k < 8; k++) { const an = f.a + (k - 3.5) * .35, r0 = f.r * .15, r1 = f.r * (.4 + p * .7); g.beginPath(); g.moveTo(f.x + Math.cos(an) * r0, f.y + Math.sin(an) * r0); g.lineTo(f.x + Math.cos(an) * r1, f.y + Math.sin(an) * r1); g.stroke(); } break;
    case 'thrust': { const bx = f.x - Math.cos(f.a) * f.r * 1.4, by = f.y - Math.sin(f.a) * f.r * 1.4; g.strokeStyle = c; g.lineWidth = 2.6 * a; g.beginPath(); g.moveTo(bx, by); g.lineTo(f.x + Math.cos(f.a) * f.r * .4 * p, f.y + Math.sin(f.a) * f.r * .4 * p); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(f.x, f.y, 2.5 * a + 1, 0, 7); g.fill(); break; }
    case 'axe': g.strokeStyle = '#fff'; g.lineWidth = 3.4; g.beginPath(); g.arc(f.x, f.y, f.r * 1.1, f.a - 2 + p * 1.2, f.a + p * 2); g.stroke(); g.strokeStyle = c; g.lineWidth = 1.6; g.beginPath(); g.arc(f.x, f.y, f.r * .95, f.a - 1.6 + p, f.a + p * 1.8); g.stroke(); break;
    case 'saw': g.strokeStyle = c; g.lineWidth = 2; g.setLineDash([2, 2]); g.lineDashOffset = -S.time * 60; g.beginPath(); g.arc(f.x, f.y, f.r, f.a - 1.4 + p * .6, f.a + p * 1.4); g.stroke(); g.setLineDash([]); for (let k = 0; k < 4; k++) { const an = f.a + (Math.random() - .5) * 2, rr = f.r * (.8 + Math.random() * .6); g.fillStyle = '#ffd36b'; g.fillRect(f.x + Math.cos(an) * rr, f.y + Math.sin(an) * rr, 1.2, 1.2); } break;
    case 'phase': g.strokeStyle = c; g.shadowColor = c; g.shadowBlur = 8; g.lineWidth = 2.4; g.beginPath(); g.arc(f.x, f.y, f.r, f.a - 1.8 + p, f.a + p * 1.8); g.stroke(); g.shadowBlur = 0; g.strokeStyle = '#fff'; g.lineWidth = 1; g.stroke(); break;
    default: g.strokeStyle = '#fff'; g.lineWidth = 2.2; g.beginPath(); g.arc(f.x, f.y, f.r, f.a - 1.6 + p * .8, f.a + p * 1.6); g.stroke(); g.strokeStyle = c; g.lineWidth = 1; g.beginPath(); g.arc(f.x, f.y, f.r * .8, f.a - 1.2, f.a + 1.2); g.stroke();
  }
  g.globalAlpha = 1; g.lineCap = 'butt';
}
// what a shot looks like where it lands
function drawImpact(f, a) {
  const p = 1 - a, r = f.r;
  switch (f.st) {
    case 'spark': g.strokeStyle = f.c; g.lineWidth = .8; g.globalAlpha = a; for (let k = 0; k < 4; k++) { const an = f.a + Math.PI + (k - 1.5) * .5 + Math.sin(f.sd + k) * .3, l = r * (.4 + p); g.beginPath(); g.moveTo(f.x, f.y); g.lineTo(f.x + Math.cos(an) * l, f.y + Math.sin(an) * l); g.stroke(); } break;
    case 'pop': g.globalAlpha = a * .7; g.fillStyle = '#d8dde6'; g.beginPath(); g.arc(f.x, f.y, r * (.4 + p * .6), 0, 7); g.fill(); break;
    case 'dust': g.globalAlpha = a * .5; g.fillStyle = '#a3967f'; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(f.x + Math.cos(f.sd + k * 2) * r * .5 * p, f.y + Math.sin(f.sd + k * 2) * r * .5 * p, r * (.4 + p * .5), 0, 7); g.fill(); } g.globalAlpha = a; g.fillStyle = '#ffd9a0'; g.beginPath(); g.arc(f.x, f.y, r * .35 * a, 0, 7); g.fill(); break;
    case 'scorch': { g.globalAlpha = a; const gr = g.createRadialGradient(f.x, f.y, 0, f.x, f.y, r); gr.addColorStop(0, '#fff'); gr.addColorStop(.4, f.c); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(f.x, f.y, r, 0, 7); g.fill(); break; }
    case 'arcs': g.strokeStyle = f.c; g.lineWidth = 1; g.globalAlpha = a; for (let k = 0; k < 3; k++) { let x = f.x, y = f.y; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 4; j++) { x += (Math.random() - .5) * r * 1.2; y += (Math.random() - .5) * r * 1.2; g.lineTo(x, y); } g.stroke(); } break;
    case 'plasma': { g.save(); g.globalCompositeOperation = 'lighter';
      if (f.big) { if (p < .25) { g.globalAlpha = 1 - p * 4; g.fillStyle = '#ffffff'; g.beginPath(); g.arc(f.x, f.y, r * (1.5 + p * 6), 0, 7); g.fill(); }
        g.globalAlpha = a * .9; g.strokeStyle = f.c; g.lineWidth = 3 * a + .5; g.beginPath(); g.arc(f.x, f.y, r * (1 + p * 5), 0, 7); g.stroke();
        g.globalAlpha = a * .5; g.lineWidth = 1; g.beginPath(); g.arc(f.x, f.y, r * (.6 + p * 3.2), 0, 7); g.stroke();
        g.fillStyle = '#e8fbff'; for (let k = 0; k < 8; k++) { const an = f.sd + k * .785, d = r * (.5 + p * 4); g.globalAlpha = a; g.beginPath(); g.arc(f.x + Math.cos(an) * d, f.y + Math.sin(an) * d, 1.2 * a + .3, 0, 7); g.fill(); } }
      g.globalAlpha = a; const R = r * (1 + p * (f.big ? 1.6 : 1)); const gr = g.createRadialGradient(f.x, f.y, 0, f.x, f.y, R); gr.addColorStop(0, '#f0fdff'); gr.addColorStop(.5, f.c); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(f.x, f.y, R, 0, 7); g.fill(); g.restore(); break; }
    case 'melt': { g.globalAlpha = a; const R = r * (1.2 + p * .8); const gr = g.createRadialGradient(f.x, f.y, 0, f.x, f.y, R); gr.addColorStop(0, '#fffbe0'); gr.addColorStop(.3, f.c); gr.addColorStop(.7, 'rgba(120,30,10,.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(f.x, f.y, R, 0, 7); g.fill(); break; }
    case 'quake': g.globalAlpha = a * .8; g.strokeStyle = '#d9c7a0'; g.lineWidth = 2; g.beginPath(); g.arc(f.x, f.y, r * (1 + p * 3), 0, 7); g.stroke(); g.globalAlpha = a * .4; g.lineWidth = 1; g.beginPath(); g.arc(f.x, f.y, r * (.5 + p * 2), 0, 7); g.stroke(); break;
    case 'boom': g.globalAlpha = a; g.fillStyle = '#ffd27a'; g.beginPath(); g.arc(f.x, f.y, r * (.5 + p * .5), 0, 7); g.fill(); break;
  }
  g.globalAlpha = 1;
}
function drawWeather(now) {
  const k = S.wx; if (!S.map || !k || k === 'clear') return;
  const w = innerWidth, h = innerHeight, t = now / 1000;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (k === 'fog') {
    g.fillStyle = 'rgba(196,204,210,.26)'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 12; i++) { const x = ((i * 397 + t * 14 * (1 + i % 3)) % (w + 600)) - 300, y = (i * 233) % h, rr = 220 + (i % 4) * 70; const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(220,226,230,.14)'); gr.addColorStop(1, 'rgba(220,226,230,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
  } else if (k === 'rain') {
    g.fillStyle = 'rgba(16,26,40,.22)'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(175,198,220,.32)'; g.lineWidth = 1; g.beginPath();
    for (let i = 0; i < 260; i++) { const x = (i * 7919 + t * 90) % (w + 40) - 20 + Math.sin(i) * 10, y = (i * 104729 % h + t * 900 * (.8 + (i % 5) * .08)) % (h + 30) - 15; g.moveTo(x, y); g.lineTo(x - 4, y + 16); }
    g.stroke();
  } else if (k === 'dust') {
    g.fillStyle = 'rgba(176,124,64,.30)'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) { const x = ((i * 433 + t * 60 * (1 + i % 2)) % (w + 700)) - 350, y = (i * 211) % h, rr = 260 + (i % 3) * 90; const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(190,140,80,.22)'); gr.addColorStop(1, 'rgba(190,140,80,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
    g.fillStyle = 'rgba(225,190,140,.5)';
    for (let i = 0; i < 220; i++) { const x = (i * 7919 + t * 260 * (.7 + (i % 4) * .15)) % (w + 20) - 10, y = (i * 104729 % h + Math.sin(t + i) * 8); g.fillRect(x, y, 2, 1); }
  }
}
// direct control: aim reticle, weapon ranges and a status banner
function drawDirect() {
  const u = S.dc, a = u.dcAim; if (!a) return;
  const z = view.z * dpr; g.setTransform(z, 0, 0, z, -view.x * z, -view.y * z);
  g.lineWidth = 1.2 / view.z * 1.5; g.setLineDash([6, 6]);
  for (const m of u.wp) { g.strokeStyle = primaryGroup(m) ? '#45c8d855' : '#ffd27a44'; g.beginPath(); g.arc(u.x, u.y, m.w.range[1], 0, 7); g.stroke(); }
  g.setLineDash([]);
  if (u.t.cls !== 'tank') { g.strokeStyle = '#45c8d866'; g.beginPath(); for (const s of [-ARC, ARC]) { g.moveTo(u.x, u.y); g.lineTo(u.x + Math.cos(u.a + s) * 120, u.y + Math.sin(u.a + s) * 120); } g.stroke(); }
  const inR = u.wp.some(m => Math.hypot(a.x - u.x, a.y - u.y) <= m.w.range[1] + 10), c = a.ok && inR ? '#7ed6a5' : '#ff5a4e', r = 10 / view.z * 1.5;
  g.strokeStyle = c; g.lineWidth = 2 / view.z * 1.5; g.beginPath(); g.arc(a.x, a.y, r, 0, 7); g.moveTo(a.x - r * 1.8, a.y); g.lineTo(a.x - r * .5, a.y); g.moveTo(a.x + r * .5, a.y); g.lineTo(a.x + r * 1.8, a.y); g.moveTo(a.x, a.y - r * 1.8); g.lineTo(a.x, a.y - r * .5); g.moveTo(a.x, a.y + r * .5); g.lineTo(a.x, a.y + r * 1.8); g.stroke();
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const abl = u.t.abilities.filter(a => AB[a] && !AB[a].order).map((a, i) => `${i + 1} ${AB[a].name}${u.cd[a] ? ' (' + Math.ceil(u.cd[a]) + ')' : ''}`).join('  ');
  const head = `DIRECT CONTROL · ${u.t.name}`, help = 'W/S drive · A/D turn · mouse aims · left click: ' + (u.t.cls === 'tank' ? 'main gun' : 'arms') + ' · right click: ' + (u.t.cls === 'tank' ? 'coaxial' : 'carapace and shoulders') + ' · G or Esc: release';
  g.font = '700 15px "Chakra Petch",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const bw = Math.max(520, g.measureText(help).width + 40);
  g.fillStyle = '#0b1116dd'; g.fillRect(innerWidth / 2 - bw / 2, 62, bw, 74); g.strokeStyle = '#45c8d8'; g.lineWidth = 1; g.strokeRect(innerWidth / 2 - bw / 2 + .5, 62.5, bw, 74);
  g.fillStyle = '#45c8d8'; g.fillText(head, innerWidth / 2, 78);
  g.font = '500 12px "Chakra Petch",sans-serif'; g.fillStyle = '#c9d2d8'; g.fillText(help, innerWidth / 2, 96);
  const ws = u.wp.map(m => `${m.w.name}${m.ammo > 0 ? ' (' + m.ammo + ')' : ''} ${m.ammo === 0 ? 'EMPTY' : u.quiet ? 'QUIET' : m.rl <= 0 ? 'READY' : m.rl.toFixed(1) + 's'}`);
  g.font = '600 12px "Chakra Petch",sans-serif'; g.fillStyle = '#f0c75e'; g.fillText(ws.join('   ·   '), innerWidth / 2, 114);
  g.font = '500 11px "Chakra Petch",sans-serif'; g.fillStyle = '#9fb0bd'; g.fillText(abl, innerWidth / 2, 127);
}
let hover = null;
function render() {
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, cv.width, cv.height);
  if (!S) return;
  const z = view.z * dpr, sk = S.shake || 0, sx = (Math.random() - .5) * sk, sy = (Math.random() - .5) * sk; g.setTransform(z, 0, 0, z, (-view.x + sx) * z, (-view.y + sy) * z);
  g.drawImage(S.ter, 0, 0);
  if (S.map) { if (S.map.dirty && (S.map.drawnAt || 0) < performance.now() - 200) { TM.drawObjs(S.map); S.map.drawnAt = performance.now(); } g.drawImage(S.map.layer, 0, 0); }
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
  for (const f of S.forts) drawFort(g, f);
  for (const s of S.smokes) { const gr = g.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r); const a = Math.min(1, (s.until - S.time) / 2); gr.addColorStop(0, `rgba(200,206,210,${.75 * a})`); gr.addColorStop(1, 'rgba(200,206,210,0)'); g.fillStyle = gr; g.beginPath(); g.arc(s.x, s.y, s.r, 0, 7); g.fill(); }
  const selSet = new Set(S.sel);
  g.setLineDash([5, 5]); g.lineWidth = 1;
  for (const u of S.sel) {
    if (u.tx != null) { g.strokeStyle = u.am ? '#ff9a4e88' : '#45c8d888'; g.beginPath(); g.moveTo(u.x, u.y); g.lineTo(u.tx, u.ty); g.stroke(); }
    if (u.tgt) { g.strokeStyle = '#ff5a4e99'; g.beginPath(); g.moveTo(u.x, u.y); g.lineTo(u.tgt.x, u.tgt.y); g.stroke(); }
    if (opt.sight) { g.strokeStyle = '#ffffff30'; g.beginPath(); g.arc(u.x, u.y, u.t.stats.sight, 0, 7); g.stroke(); g.strokeStyle = '#ff5a4e40'; g.beginPath(); g.arc(u.x, u.y, u.range || u.t.stats.range, 0, 7); g.stroke(); }
  }
  g.setLineDash([]);
  // cohort links: thin lines from each member to its leader, and a tag over the leader
  for (const co of S.cohorts) {
    if (!co.lead || (co.team === 'enemy' && !co.lead.vis)) continue;
    const c = co.team === 'player' ? '#45c8d8' : '#ff5a4e', on = co.members.some(m => selSet.has(m));
    g.strokeStyle = c; g.globalAlpha = on ? .55 : .22; g.lineWidth = 1.2; g.setLineDash([3, 4]); g.beginPath();
    for (const m of co.members) if (m !== co.lead && (m.vis || m.team === 'player')) { g.moveTo(co.lead.x, co.lead.y); g.lineTo(m.x, m.y); }
    g.stroke(); g.setLineDash([]);
    if (on) { g.globalAlpha = .18; g.beginPath(); g.arc(co.lead.x, co.lead.y, CO.linkRange, 0, 7); g.stroke(); }
    g.globalAlpha = .9; g.font = '700 10px "Chakra Petch",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const tx = co.lead.x, ty = co.lead.y + co.lead.t.stats.size + 12, tw = g.measureText(co.tpl.short).width + 8;
    g.fillStyle = '#0b1116cc'; g.fillRect(tx - tw / 2, ty - 7, tw, 14); g.fillStyle = c; g.fillText(co.tpl.short, tx, ty + .5); g.globalAlpha = 1;
  }
  drawBurns();
  for (const u of S.units) if (u.vis && !u.lift && !u.t.fly) drawUnit(u, selSet.has(u) || u === S.insp);
  // a carried walker hangs below its dropship, drawn lifted off the ground
  for (const c of S.air) if (c.carry && c.carry.lift === c && (c.team === 'player' || c.carry.vis)) { const u = c.carry; g.save(); g.translate(0, -c.alt * 60 + 10); drawUnit(u, selSet.has(u)); g.restore(); }
  for (const f of S.fx) {
    const a = f.t / f.m;
    if (f.k === 'tr') drawShot(f, a);
    else if (f.k === 'flash') { const r = f.r * (1.4 - a * .4); g.globalAlpha = a; g.save(); g.translate(f.x, f.y); g.rotate(f.a); const gr = g.createRadialGradient(r * .4, 0, 0, r * .4, 0, r * 1.6); gr.addColorStop(0, '#fffbe8'); gr.addColorStop(.35, f.c); gr.addColorStop(1, 'rgba(255,170,80,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(r * .7, 0, r * 1.6, r * .7, 0, 0, 7); g.fill(); g.restore(); }
    else if (f.k === 'deb') { // a piece of the unit in flight: slows, tumbles, may trail fire
      const e = f.m - f.t, dr = Math.exp(-e * 2.2), px = f.x + f.vx * (1 - dr) / 2.2, py = f.y + f.vy * (1 - dr) / 2.2, h = Math.sin(Math.min(1, e / .8) * Math.PI) * 10 * (f.s > 3 ? .6 : 1);
      g.globalAlpha = Math.min(1, f.t * 2); g.save(); g.translate(px, py - h); g.rotate(f.rot + f.vr * (1 - dr) / 2.2);
      g.fillStyle = f.c; g.fillRect(-f.s / 2, -f.s / 3, f.s, f.s * .66); g.restore();
      if (f.fire && e < .8) { g.globalAlpha = (.8 - e) * .9; g.fillStyle = '#ffb347'; g.beginPath(); g.arc(px, py - h, 1.4, 0, 7); g.fill(); } }
    else if (f.k === 'slash') drawSlash(f, a);
    else if (f.k === 'imp') drawImpact(f, a);
    else if (f.k === 'boom') { // fireball: white-hot core, orange body, dark smoke rolling outward as it fades
      const R = f.r * (1.25 - a * .75);
      g.globalAlpha = Math.min(1, (1 - a) * 1.6) * .5; const sm = g.createRadialGradient(f.x, f.y, R * .5, f.x, f.y, R * 1.25); sm.addColorStop(0, 'rgba(50,44,38,0)'); sm.addColorStop(.6, 'rgba(50,44,38,.8)'); sm.addColorStop(1, 'rgba(50,44,38,0)'); g.fillStyle = sm; g.beginPath(); g.arc(f.x, f.y, R * 1.25, 0, 7); g.fill();
      g.globalAlpha = a; const fb = g.createRadialGradient(f.x, f.y, 0, f.x, f.y, R); fb.addColorStop(0, '#fff6d8'); fb.addColorStop(.25, '#ffd27a'); fb.addColorStop(.6, 'rgba(240,120,40,.75)'); fb.addColorStop(1, 'rgba(200,70,20,0)'); g.fillStyle = fb; g.beginPath(); g.arc(f.x, f.y, R, 0, 7); g.fill(); }
    else if (f.k === 'ring') { g.globalAlpha = a; g.strokeStyle = f.c; g.lineWidth = 2; g.beginPath(); g.arc(f.x, f.y, f.r * (1.6 - a * .6), 0, 7); g.stroke(); }
    else if (f.k === 'puff') { g.globalAlpha = a * .55; g.fillStyle = f.c || '#999'; g.beginPath(); g.arc(f.x, f.y + (f.dy || 0) * (f.m - f.t), f.r * (1.6 - a * .6), 0, 7); g.fill(); }
    else if (f.k === 'line') { g.globalAlpha = a; g.strokeStyle = f.c; g.lineWidth = 2; g.beginPath(); g.moveTo(f.x1, f.y1); g.lineTo(f.x2, f.y2); const mx = (f.x1 + f.x2) / 2, my = (f.y1 + f.y2) / 2; g.moveTo(mx, my); g.lineTo(mx + Math.cos(f.f) * 24, my + Math.sin(f.f) * 24); g.stroke(); }
    else if (f.k === 'bomb') { // a falling bomb, shrinking as it drops toward the ground
      const p = 1 - f.t / f.m, x = f.x1 + (f.x2 - f.x1) * p, y = f.y1 + (f.y2 - f.y1) * p * p; g.fillStyle = '#1a1d20'; g.beginPath(); g.ellipse(x, y, 4 - p * 1.5, 2 - p * .6, Math.atan2(f.y2 - f.y1, f.x2 - f.x1), 0, 7); g.fill();
    }
    else if (f.k === 'beam') { // orbital lance: a column of light narrowing onto the target
      const p = f.t / f.m; g.globalAlpha = Math.min(1, p * 2); const gr = g.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r); gr.addColorStop(0, '#ffffffcc'); gr.addColorStop(.4, '#9fe8ffaa'); gr.addColorStop(1, '#9fe8ff00');
      g.fillStyle = gr; g.beginPath(); g.arc(f.x, f.y, f.r * (1.2 - p * .5), 0, 7); g.fill(); g.fillStyle = '#e8fbff'; g.fillRect(f.x - 10 * p, f.y - 2000, 20 * p, 2000);
    }
    else if (f.k === 'shellin') { // an incoming shell: a bright streak dropping steeply onto its mark
      const p = 1 - f.t / f.m, x = f.x + 70 * (1 - p), y = f.y - 520 * (1 - p); g.globalAlpha = .9; g.strokeStyle = '#fff1c4'; g.lineWidth = 2.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + 9, y - 70); g.lineTo(x, y); g.stroke(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x, y, 2.4, 0, 7); g.fill(); g.lineCap = 'butt';
      g.globalAlpha = .25 + .35 * p; g.strokeStyle = '#ff9a4e'; g.lineWidth = 1.5; g.beginPath(); g.arc(f.x, f.y, 10 + 20 * (1 - p), 0, 7); g.stroke(); }
    else if (f.k === 'tgt') { g.globalAlpha = .5 + .3 * Math.sin(S.time * 14); g.strokeStyle = '#ff9a4e'; g.lineWidth = 2; g.setLineDash([10, 6]); g.beginPath(); g.arc(f.x, f.y, f.r, 0, 7); g.stroke(); g.setLineDash([]); }
    g.globalAlpha = 1;
  }
  drawBeams();
  for (const c of S.air) drawCraft(g, c);
  // gunships are units you control, drawn in the air with their selection ring on the ground below
  for (const u of S.units) if (u.t.fly && (u.vis || u.team === 'player')) {
    if (selSet.has(u) || u === S.insp) { g.strokeStyle = '#45c8d8'; g.lineWidth = 1.5; g.setLineDash([4, 4]); g.beginPath(); g.ellipse(u.x, u.y, 30, 22, 0, 0, 7); g.stroke(); g.setLineDash([]); }
    drawCraft(g, { k: 'gun', team: u.team, x: u.x, y: u.y, alt: u.alt ?? .5, a: u.a, trail: u.trail || [], hp: u.hp, mhp: u.t.stats.hp, dead: false });
    if (u.cargo && u.cargo.length) { g.font = '700 10px "Chakra Petch",sans-serif'; g.textAlign = 'center'; g.fillStyle = '#0b1116cc'; const tx = u.x, ty = u.y - (u.alt ?? .5) * 60 + 36, lab = 'CARRYING ' + TYPES[u.cargo[0]].name.replace(/^PH /, '').toUpperCase(), tw = g.measureText(lab).width + 8; g.fillRect(tx - tw / 2, ty - 7, tw, 14); g.fillStyle = '#f0c75e'; g.fillText(lab, tx, ty + .5); }
  }
  if (S.targeting) {
    const ab = AB[S.targeting], w = toWorld(mouse.x, mouse.y);
    g.strokeStyle = '#45c8d8'; g.lineWidth = 1.5; g.setLineDash([6, 5]);
    g.beginPath(); g.arc(w.x, w.y, ab.radius || 14, 0, 7); g.stroke();
    if (ab.range) for (const u of eligible(S.targeting).filter(u => !u.cd[S.targeting])) { g.strokeStyle = '#45c8d855'; g.beginPath(); g.arc(u.x, u.y, ab.range, 0, 7); g.stroke(); }
    g.setLineDash([]);
  }
  if (rdrag && rdrag.moved) { const a = rdrag.w0, b = toWorld(mouse.x, mouse.y); g.strokeStyle = '#45c8d8'; g.lineWidth = 2 / view.z; g.setLineDash([8, 6]); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); g.setLineDash([]); }
  drawWeather(performance.now());
  if (S.dc) drawDirect();
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (drag && Math.hypot(drag.x1 - drag.x0, drag.y1 - drag.y0) > 5) { g.fillStyle = '#45c8d81c'; g.strokeStyle = '#45c8d8'; g.lineWidth = 1; const x = Math.min(drag.x0, drag.x1), y = Math.min(drag.y0, drag.y1), w = Math.abs(drag.x1 - drag.x0), h = Math.abs(drag.y1 - drag.y0); g.fillRect(x, y, w, h); g.strokeRect(x + .5, y + .5, w, h); }
  if (S.paused) { g.font = '700 22px "Chakra Petch",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000b'; g.fillRect(innerWidth / 2 - 110, 62, 220, 40); g.fillStyle = '#f0c75e'; g.fillText('PAUSED', innerWidth / 2, 83); }
  if (S.targeting) { g.font = '600 14px "Chakra Petch",sans-serif'; g.textAlign = 'left'; g.fillStyle = '#000b'; const t = `${AB[S.targeting].name}: click a target, Esc to cancel`; g.fillRect(mouse.x + 16, mouse.y + 14, g.measureText(t).width + 14, 24); g.fillStyle = '#fff'; g.fillText(t, mouse.x + 23, mouse.y + 27); }
}
function renderMinimap() {
  if (!S) return;
  const sx = mm.width / W, sy = mm.height / H;
  mg.drawImage(S.ter, 0, 0, mm.width, mm.height); if (S.map) mg.drawImage(S.map.layer, 0, 0, mm.width, mm.height); mg.fillStyle = '#0004'; mg.fillRect(0, 0, mm.width, mm.height);
  for (const p of S.points) { mg.fillStyle = p.own ? COL[p.own] : '#c9d2d8'; mg.fillRect(p.x * sx - 6, p.y * sy - 6, 12, 12); mg.fillStyle = '#000'; mg.fillRect(p.x * sx - 3, p.y * sy - 3, 6, 6); }
  [[S.hq, 'player'], [S.ehq, 'enemy']].forEach(([p, t]) => { mg.strokeStyle = COL[t]; mg.lineWidth = 3; mg.strokeRect(p.x * sx - 8, p.y * sy - 8, 16, 16); });
  for (const u of S.units) if (u.vis) { mg.fillStyle = S.sel.includes(u) ? '#fff' : COL[u.team]; const r = Math.max(3, u.t.stats.size * sx * 1.6); mg.fillRect(u.x * sx - r / 2, u.y * sy - r / 2, r, r); }
  mg.strokeStyle = '#fff'; mg.lineWidth = 2; mg.strokeRect(view.x * sx, view.y * sy, vw() * sx, vh() * sy);
}

// ---------- HUD ----------
function log(msg, cls = '') { const d = document.createElement('div'); d.className = cls; d.textContent = msg; const l = $('log'); l.prepend(d); while (l.children.length > 6) l.lastChild.remove(); setTimeout(() => d.remove(), 7000); }
const cmdUsed = () => S.units.filter(u => u.team === 'player').reduce((a, u) => a + u.t.cmd + (u.cargo ? u.cargo.reduce((b, id) => b + TYPES[id].cmd, 0) : 0), 0) + S.queue.reduce((a, q) => a + TYPES[q.id].cmd, 0);
function buildRes() {
  $('res').innerHTML = (S.camp ? [] : D.resources).map(r => `<div class="chip" data-tip="res:${esc(r.id)}"><i style="background:${esc(r.color)}"></i><b id="r_${esc(r.id)}">0</b><small id="i_${esc(r.id)}"></small></div>`).join('') +
    (S.camp ? `<div class="chip" data-tip="res:req"><i style="background:#f0c75e"></i><b id="r_req">0</b><small id="i_req"></small></div>` : '') +
    `<div class="chip" data-tip="res:cmd"><i style="background:#45c8d8"></i><b id="r_cmd">0</b></div>` +
    `<div class="chip mor" data-tip="res:mor"><span class="mb"><i id="m_p"></i></span><b id="m_t">100 · 100</b><span class="mb foe"><i id="m_e"></i></span></div>`;
}
const costHTML = c => D.resources.filter(r => c[r.id]).map(r => `<span style="color:${esc(r.color)}">${c[r.id]}</span>`).join('');
const canAfford = t => D.resources.every(r => S.res[r.id] >= (t.cost[r.id] || 0)) && cmdUsed() + t.cmd <= S.cap.player;
function buildReq() { buildReqRaw(); reqTabs(); }
// the reinforcement panel is split into tabs (support, call-ins, cohorts, units, orbit) and shows compact tiles
function reqTabs() {
  const L = $('reqList'), kids = [...L.children], groups = []; let cur = null;
  for (const k of kids) { if (k.classList.contains('rsec')) { cur = { name: k.textContent.trim(), els: [] }; groups.push(cur); k.remove(); } else if (cur) cur.els.push(k); }
  if (!groups.length) return;
  if (!groups.some(g => g.name === S.reqTab)) S.reqTab = groups[groups.length - 1].name;
  const bar = document.createElement('div'); bar.className = 'rtabs';
  bar.innerHTML = groups.map(g => `<button class="rtab${g.name === S.reqTab ? ' on' : ''}" data-rtab="${esc(g.name)}">${esc(g.name)}<small>${g.els.filter(e => e.matches('button')).length || g.els.reduce((a, e) => a + e.querySelectorAll('button').length, 0) || ''}</small></button>`).join('');
  L.insertBefore(bar, groups[0].els[0] || null);
  const body = document.createElement('div'); body.className = 'rbody';
  groups.forEach(g => { const box = document.createElement('div'); box.className = 'rgrp' + (g.els.some(e => e.classList.contains('ru')) ? ' tiles' : ''); box.hidden = g.name !== S.reqTab; g.els.forEach(e => box.appendChild(e)); body.appendChild(box); });
  L.appendChild(body);
}
function buildReqRaw() {
  $('reqHead').firstChild.textContent = S.camp ? 'Reinforcements ' : 'Requisition ';
  const SK = ['artillery', 'orbital', 'airstrike'].filter(k => S.sup[k] > 0 || S.supCd[k] > 0);
  const wv = S.waves && S.waves.i < S.waves.groups.length ? `<div class="sup wv"><button class="btn" data-wave="go">${S.waves.prep > 0 ? 'Start the first wave now' : 'Call the next wave now (+60 requisition)'}</button></div>` : '';
  const calls = S.camp ? `<div class="rsec">Call in</div>` + callable().map(t => `<button class="ru" data-call="${esc(t.id)}" data-tip="call:${esc(t.id)}">${portrait(t, 'player')}<span><span class="n">${esc(t.name)}</span><span class="c"><span style="color:#f0c75e">${reqCost(t)} req</span><span>⌘${t.cmd}</span></span></span></button>`).join('') : '';
  const sup = wv + (SK.length ? `<div class="rsec">Fire support</div><div class="sup">${SK.map(k => `<button class="btn" data-sup="${k}" data-tip="ab:${k}" ${supportReady(k) ? '' : 'disabled'}><span>${AB[k].name}</span><b>${S.sup[k]} left${S.supCd[k] > 0 ? ' · ' + Math.ceil(S.supCd[k]) + ' s' : ''}</b></button>`).join('')}</div>` : '');
  if (S.camp) {
    $('reqList').innerHTML = sup + calls + (S.orbit.length ? `<div class="rsec">Call down</div>` + S.orbit.map((b, i) => { const tp = b.coh && COT[b.coh.tpl], hp = Math.round(b.us.reduce((a, rr) => a + (rr.hp ?? 1), 0) / b.us.length * 100);
      return `<button class="ru${tp ? ' pk' : ''}" data-orb="${i}" data-tip="orb:${i}">${tp ? `<span class="pkp">${b.us.map(rr => portrait(TYPES[rr.type], 'player', rr.paint)).join('')}</span>` : portrait(TYPES[b.us[0].type], 'player', b.us[0].paint)}<span><span class="n">${esc(tp ? tp.name : TYPES[b.us[0].type].name)}</span><span class="c"><span>${hp}%</span><span>${orbDrop(b)} s</span><span>⌘${orbCmd(b)}</span></span></span></button>`; }).join('')
      : `<div class="rsec">Call down</div><p class="dim orbn">Your whole force is on the ground. In a conquest you fight with what your ships brought: units over your command cap of ${S.cap.player} (more ships at the battle raise it) wait in orbit here and drop in as losses free up command.</p>`);
    return;
  }
  const pk = S.th === 'ground' && CO.packages.length ? `<div class="rsec">Cohorts</div>` + CO.packages.map((p, i) => { const tp = COT[p.tpl]; return `<button class="ru pk" data-pkg="${i}" data-tip="pkg:${i}"><span class="pkp">${p.units.map(id => portrait(TYPES[id], 'player')).join('')}</span><span><span class="n">${esc(tp.name)}</span><span class="c">${costHTML(pkgCost(p))}<span>⌘${pkgCmd(p)}</span></span></span></button>`; }).join('') + `<div class="rsec">Units</div>` : '';
  $('reqList').innerHTML = sup + pk + (pk ? '' : '<div class="rsec">Units</div>') + D.units.filter(t => t.theater === S.th && !t.swarm).map(t => `<button class="ru" data-buy="${esc(t.id)}" data-tip="unit:${esc(t.id)}">${portrait(t, 'player')}<span><span class="n">${esc(t.name)}</span><span class="c">${costHTML(t.cost)}<span>⌘${t.cmd}</span></span></span></button>`).join('');
}
function deploy(id) {
  const t = TYPES[id]; if (!S || !t) return;
  if (!canAfford(t)) return log(cmdUsed() + t.cmd > S.cap.player ? 'Command limit reached.' : 'Not enough resources.', 'bad');
  D.resources.forEach(r => S.res[r.id] -= t.cost[r.id] || 0);
  askLZ(lz => { S.queue.push({ id, t: t.build, m: t.build, lz }); log(`${t.name} requested. ${lz ? 'Dropping on the landing zone' : 'Arriving'} in ${t.build} s.`); });
}
function sortSel() {
  const order = D.units.map(t => t.id);
  S.sel.sort((a, b) => order.indexOf(a.t.id) - order.indexOf(b.t.id) || a.id - b.id);
  const types = [...new Set(S.sel.map(u => u.t))];
  if (!types.includes(S.pri)) S.pri = types[0] || null;
}
function selSig() { return S.sel.map(u => u.id).join(',') + '|' + (S.pri && S.pri.id) + '|' + (S.insp && S.insp.id) + '|' + S.sel.every(u => u.hold) + '|' + S.targeting + '|' + fmMode(S.sel); }
function buildSel() {
  sortSel();
  const cards = S.sel.slice(0, 30).map(u => `<button class="card${u.t === S.pri ? ' pri' : ''}" data-u="${u.id}" title="${esc(u.t.name)}"><svg viewBox="-16 -16 32 32">${shapeSVG(u.t, 'player', -90, u.paint)}</svg><span class="n">${u.t.stats.men ? aliveN(u) : ''}</span><span class="hp"><i style="width:${u.hp / u.t.stats.hp * 100}%"></i></span></button>`);
  if (S.sel.length > 30) cards.push(`<span class="card" style="display:grid;place-items:center">+${S.sel.length - 30}</span>`);
  $('cards').innerHTML = cards.join('');
  const sl = slots(), sel = S.sel.length > 0, allHold = sel && S.sel.every(u => u.hold);
  $('grid').innerHTML = sl.map((id, i) => id ? `<button class="slot${id === 'hold' && allHold ? ' on' : ''}${S.targeting === id ? ' arm' : ''}${id === 'form' && fmMode(S.sel) ? ' on' : ''}" data-i="${i}" data-tip="ab:${id}" ${sel ? '' : 'disabled'}><kbd>${KEYS[i]}</kbd>${icon(id === 'form' && fmMode(S.sel) === 'back' ? { icon: 'formb' } : AB[id])}<span class="cd" style="height:0"></span><span class="cdt"></span></button>` : `<button class="slot" disabled><kbd>${KEYS[i]}</kbd></button>`).join('');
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
  return `<table class="wtab"><tr><th>Weapon</th><th>Range</th><th>Shots</th><th>Dmg</th><th>Pen</th><th>Heat</th><th></th></tr>${u.wp.map(m => { const w = m.w; return `<tr title="${esc(traitTxt(w))}"><td>${esc(w.name)}<small>${esc(traitTxt(w))}</small></td><td>${w.range[0]}/${w.range[1]}</td><td>${w.shots}</td><td>${w.dmg}</td><td>${w.pen}</td><td>${w.heat}</td><td>${m.ammo === 0 ? '<b class="bad">empty</b>' : u.quiet ? '—' : m.rl <= 0 ? '●' : '○'}${m.ammo > 0 ? ` ${m.ammo}` : ''}</td></tr>`; }).join('')}${u.guard ? `<tr><td colspan="7">Shield arm<small>Hits from the front do ${Math.round(u.guard * 100)}% less damage</small></td></tr>` : ''}</table>`;
}
function infoHTML() {
  const focus = S.pri ? S.sel.filter(u => u.t === S.pri) : S.insp ? [S.insp] : [];
  if (!focus.length) return `<div class="empty">No unit selected.<br>Drag across your forces to select them, or click an enemy to inspect it.</div>`;
  const t = focus[0].t, team = focus[0].team, s = t.stats, n = focus.length;
  const hp = focus.reduce((a, u) => a + u.hp, 0), max = s.hp * n, top = focus.reduce((b, u) => u.kills > b.kills ? u : b);
  const bf = [];
  if (focus.some(u => buff(u, 'speed'))) bf.push('Boosted'); if (focus.some(u => buff(u, 'shield'))) bf.push('Shielded'); if (focus.some(u => buff(u, 'slow'))) bf.push('Slowed'); if (focus.some(u => u.hold)) bf.push('Holding'); if (focus.some(u => (u.heals || 0) >= HEALS)) bf.push('No repairs left'); else if (focus.some(u => u.heals)) bf.push(`Repairs left: ${HEALS - Math.max(...focus.map(u => u.heals || 0))}`); if (focus.some(u => u.dug)) bf.push(focus.some(u => u.ambush) ? 'Dug in · ambush ready' : 'Dug in');
  if (S.map && focus.some(u => u.t.stats.size < 15 && TM.hasCover(S.map, u.x, u.y, u.t.stats.size))) bf.push('In cover'); if (focus.some(u => u.retreat)) bf.push('Falling back'); if (focus.some(u => u === S.dc)) bf.push('Direct control'); if (focus.some(u => u.tgo)) bf.push('Firing on terrain');
  const fco = focus.find(u => u.co);
  return `<div class="por">${portrait(t, team, focus[0].paint)}<span class="ph">PLACEHOLDER</span></div>
  <div class="ux"><h2>${n === 1 && focus[0].name ? `<span class="tname">${esc(focus[0].name)}</span> · ` : ''}${esc(t.name)}${n > 1 ? ` ×${n}` : ''}</h2><div class="role">${esc(t.role)} · ${team === 'player' ? esc(D.factions.player.name) : '<span style="color:var(--foe)">Hostile</span>'}${fco ? ` · <span style="color:var(--acc)" title="${esc(fco.co.tpl.desc)}">${esc(fco.co.tpl.name)}: ${esc(fco.co.tpl.bonusName)}${fco.coLinked ? '' : ' (out of link)'}</span>` : ''}</div>
  <div class="vet">${'▲'.repeat(vet(top))}${'△'.repeat(3 - vet(top))}${n === 1 && isTitan(top) ? ` <span class="trk" title="Titan rank from kills, battles fought and battles won: +7% damage, +2% accuracy, +4% reload speed and 3% less damage taken per rank, plus 1% damage per battle won">${esc(TITAN_RANKS[trank(top)].name)} · power ${Math.round(power(top) * 100)}%</span>` : ''}${n === 1 && top.relic ? ` <span class="trk rel" title="Ancient relic machine: +30% damage, 25% less damage taken, 15% faster reloads, +8% accuracy">RELIC</span>` : ''}</div>
  <div class="hpbar"><i style="width:${hp / max * 100}%"></i><span>${Math.ceil(hp)} / ${max}</span></div>
  ${t.def ? sysHTML(focus[0]) : `<ul class="weap">${t.weapons.map(w => `<li>${esc(w)}</li>`).join('')}</ul>`}<div class="buffs">${bf.map(b => `<span>${b}</span>`).join('')}</div></div>
  ${t.def || t.guns ? wpnHTML(focus[0]) : `<dl class="stats"><dt>Armor</dt><dd>${s.armor}</dd><dt>Penetration</dt><dd>${s.pen}</dd><dt>Damage</dt><dd>${s.damage}${s.men ? ' ×' + s.men : ''}</dd><dt>Reload</dt><dd>${s.reload} s</dd><dt>Range</dt><dd>${s.range}</dd><dt>Speed</dt><dd>${s.speed}</dd><dt>Sight</dt><dd>${s.sight}</dd><dt>Kills</dt><dd>${focus.reduce((a, u) => a + u.kills, 0)}</dd></dl>`}`;
}
function updateHUD() {
  if (!S.camp) D.resources.forEach(r => { $('r_' + r.id).textContent = Math.floor(S.res[r.id]); $('i_' + r.id).textContent = '+' + (r.base + r.perPoint * S.points.filter(p => p.own === 'player').length) * 60 + '/m'; });
  $('r_cmd').textContent = cmdUsed() + ' / ' + S.cap.player;
  if (S.camp) { $('r_req').textContent = Math.floor(S.req); $('i_req').textContent = '+' + Math.round(reqRate() * 60) + '/m'; }
  document.querySelectorAll('[data-call]').forEach(b => b.disabled = !canCall(TYPES[b.dataset.call]));
  $('m_p').style.width = S.mor.player + '%'; $('m_e').style.width = S.mor.enemy + '%'; $('m_t').textContent = Math.ceil(S.mor.player) + ' · ' + Math.ceil(S.mor.enemy);
  const V = S.waves;
  $('clock').textContent = V ? (V.prep > 0 ? `PREPARE · first wave in ${fmtT(V.prep)}` : V.i < V.groups.length ? `WAVE ${V.i} OF ${V.groups.length} · next in ${fmtT(Math.max(0, V.t))}` : `FINAL WAVE · ${S.units.filter(u => u.team === 'enemy').length} hostiles left`) : (S.role === 'attack' ? 'ATTACK · ' : 'DEFEND · ') + fmtT(Math.max(0, S.clock - S.time)) + ' left';
  $('pauseBtn').textContent = S.paused ? 'Resume' : 'Pause'; $('pauseBtn').classList.toggle('on', S.paused);
  document.querySelectorAll('[data-buy]').forEach(b => b.disabled = !canAfford(TYPES[b.dataset.buy]));
  document.querySelectorAll('[data-sup]').forEach(b => { const k = b.dataset.sup; b.disabled = !supportReady(k); b.lastChild.textContent = `${S.sup[k]} left${S.supCd[k] > 0 ? ' · ' + Math.ceil(S.supCd[k]) + ' s' : ''}`; });
  document.querySelectorAll('[data-orb]').forEach(b => { const o = S.orbit[b.dataset.orb]; b.disabled = !o || cmdUsed() + orbCmd(o) > S.cap.player; });
  document.querySelectorAll('[data-pkg]').forEach(b => { const p = CO.packages[b.dataset.pkg], c = pkgCost(p); b.disabled = !(D.resources.every(r => S.res[r.id] >= (c[r.id] || 0)) && cmdUsed() + pkgCmd(p) <= S.cap.player); });
  $('queue').innerHTML = S.queue.length ? 'Inbound' + S.queue.map(q => `<div class="q"><span>${esc(TYPES[q.id].name)}</span><span>${Math.ceil(q.t)} s</span></div><div class="bar"><i style="width:${(1 - q.t / q.m) * 100}%"></i></div>`).join('') : '';
  if (S.dc && !S.sel.includes(S.dc)) endDirect();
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
  if (kind === 'pkg') { const p = CO.packages[id], tp = COT[p.tpl]; return `<b>${esc(tp.name)}</b>${p.units.map(u => esc(TYPES[u].name)).join(', ')}, arriving together and already bound.<br><b style="margin-top:4px">${esc(tp.bonusName)}</b>${esc(tp.desc)}<br><small>${Math.round((1 - CO.discount) * 100)}% cheaper than buying them one by one · arrives in ${pkgBuild(p)} s · links within ${CO.linkRange} px of the leader</small>`; }
  if (kind === 'orb') { const b = S.orbit[id]; if (!b) return ''; const tp = b.coh && COT[b.coh.tpl]; return `<b>${esc(tp ? tp.name : TYPES[b.us[0].type].name)}</b>${tp ? b.us.map(rr => esc(TYPES[rr.type].name)).join(', ') + ', landing together and already bound.<br>' : ''}<small>From your ships in orbit. Costs no supply: it needs ${orbCmd(b)} free command and lands in ${orbDrop(b)} s.</small>`; }
  if (kind === 'call') { const t = TYPES[id], s = t.stats; return `<b>${esc(t.name)}</b>${esc(t.role)}<br><small>HP ${s.hp} · armor ${s.armor} · dmg ${s.damage} · range ${s.range}<br>${reqCost(t)} requisition · command ${t.cmd}<br>${S.role === 'attack' ? 'Attacking: pick a landing zone and an armed gunship flies it in. You can steer the gunship, and it stays to fight after landing.' : 'Defending: a dropship lands it by your HQ.'} Called-in units fight this battle only.</small>`; }
  if (kind === 'res' && id === 'req') return `<b>Requisition</b>Earned every second of a conquest battle: ${REQ.base * 60}/min, +${REQ.perPoint * 60}/min per objective you hold${S.role === 'attack' ? ', +30% when attacking' : ''}${S.reqMult > 1 ? ', more from a nearby Hive World' : ''}. Spend it to call in infantry, vehicles and tanks. Titans and knights only come with your ships.`;
  if (kind === 'res' && id === 'mor') return `<b>Morale</b>Yours, then the enemy's. Holding more capture points than the other side wears their morale down, and every unit lost costs morale. A side at zero morale, or with no units left, loses the battle.`;
  if (kind === 'res') { if (id === 'cmd') return `<b>Command</b>Units in the field and inbound, against your cap of ${S.cap.player}.${S.camp ? ` In a conquest every ship at the battle adds ${(D.battleCap || {}).perShip || 15} command. The enemy's cap is ${S.cap.enemy}.` : ''}`; const r = D.resources.find(x => x.id === id); return `<b>${esc(r.name)}</b><small>${r.base * 60}/min base, +${r.perPoint * 60}/min per captured point</small>`; }
  return '';
}

// ---------- input ----------
let drag = null, pan = null;
function pick(sx, sy) {
  const w = toWorld(sx, sy); let best = null, bd = 1e9;
  for (const u of S.units) { if (!u.vis) continue; const d = dist(u, w); if (d < u.t.stats.size + 6 && d < bd) { bd = d; best = u; } }
  return best;
}
let rdrag = null;
function startDirect() {
  const u = (canDirect(S.sel.find(x => x.t === S.pri)) && S.sel.find(x => x.t === S.pri)) || S.sel.find(canDirect); if (!u) return log('Select a walker or tank to take direct control.', 'bad');
  S.dc = u; S.sel = [u]; S.pri = u.t; S.insp = null; u.tx = null; u.tgt = null; u.pend = null; u.hold = false; endTargeting();
  if (view.z < 1.4) view.z = 1.6;
  document.body.classList.add('dc'); log(`Direct control: ${u.t.name}.`, 'good'); S.sig = '!';
}
// abilities under direct control: number keys; aimed ones land at the cursor
function dcAbility(i) {
  const u = S.dc, id = u.t.abilities.filter(a => AB[a] && !AB[a].order)[i]; if (!id) return;
  const ab = AB[id]; if (u.cd[id]) return log(`${ab.name} is not ready.`, 'bad');
  if (ab.target) { const P = toWorld(mouse.x, mouse.y); if (Math.hypot(P.x - u.x, P.y - u.y) > ab.range) return log(`${ab.name}: out of range.`, 'bad'); return exec(u, id, P.x, P.y); }
  exec(u, id, u.x, u.y);
}
function endDirect() { if (S.dc) S.dc.dcAim = null; S.dc = null; mouse.l = mouse.r = false; for (const k of 'wasd') keys[k] = false; document.body.classList.remove('dc'); S.sig = '!'; }
cv.addEventListener('pointerdown', e => {
  if (!S) return;
  mouse.x = e.clientX; mouse.y = e.clientY;
  if (e.button === 1) { pan = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y }; e.preventDefault(); return; }
  if (S.dc) { if (e.button === 0) mouse.l = true; if (e.button === 2) mouse.r = true; cv.setPointerCapture(e.pointerId); return; }
  if (e.button === 2) {
    if (S.targeting) return endTargeting();
    if (!S.sel.some(u => u.team === 'player')) return;
    rdrag = { x0: e.clientX, y0: e.clientY, w0: toWorld(e.clientX, e.clientY), moved: false, am: e.ctrlKey || e.altKey }; cv.setPointerCapture(e.pointerId);
    return;
  }
  if (e.button === 0) {
    if (S.targeting) return applyTarget(toWorld(e.clientX, e.clientY));
    drag = { x0: e.clientX, y0: e.clientY, x1: e.clientX, y1: e.clientY, shift: e.shiftKey, alt: e.altKey }; cv.setPointerCapture(e.pointerId);
  }
});
// right click: attack the unit or building under the cursor, or move; right-drag: line formation
function rightClick(r, sx, sy) {
  const mine = S.sel.filter(u => u.team === 'player'); if (!mine.length) return;
  if (r.moved) return orderLine(mine, r.w0, toWorld(sx, sy), r.am);
  const hit = pick(sx, sy);
  if (hit && hit.team === 'enemy') { mine.forEach(u => { u.tgt = hit; u.tx = null; u.tgo = null; u.pend = null; u.face = null; }); S.fx.push({ k: 'ring', x: hit.x, y: hit.y, r: hit.t.stats.size + 6, c: '#ff5a4e', t: .5, m: .5 }); return; }
  const w = toWorld(sx, sy);
  if (r.am && S.map) { const ob = [...TM.near(S.map, w.x, w.y, 2)].find(o => !o.dead && o.k !== 'rubble' && TM.inside(o, w.x, w.y, 2)); if (ob) { mine.forEach(u => { u.tgo = ob; u.tgt = null; u.tx = null; }); S.fx.push({ k: 'ring', x: ob.x, y: ob.y, r: (ob.r || Math.max(ob.w, ob.h) / 2) + 6, c: '#ff5a4e', t: .5, m: .5 }); return log(`Firing on the ${TM.KIND[ob.k].name.toLowerCase()}.`); } }
  orderMove(mine, w.x, w.y, r.am);
}
addEventListener('pointermove', e => {
  mouse.x = e.clientX; mouse.y = e.clientY;
  if (pan) { view.x = pan.vx - (e.clientX - pan.x) / view.z; view.y = pan.vy - (e.clientY - pan.y) / view.z; clampView(); }
  if (drag) { drag.x1 = e.clientX; drag.y1 = e.clientY; }
  if (rdrag && Math.hypot(e.clientX - rdrag.x0, e.clientY - rdrag.y0) > 24) rdrag.moved = true;
  if (S && e.target === cv) hover = pick(e.clientX, e.clientY);
  const tip = $('tip'), el = e.target.closest && e.target.closest('[data-tip]');
  if (el && S) { tip.innerHTML = tipHTML(el.dataset.tip); tip.style.display = 'block'; const r = tip.getBoundingClientRect(); tip.style.left = clamp(e.clientX + 14, 4, innerWidth - r.width - 4) + 'px'; tip.style.top = clamp(e.clientY - r.height - 12, 50, innerHeight - r.height - 4) + 'px'; }
  else tip.style.display = 'none';
});
addEventListener('pointerup', e => {
  pan = null;
  if (S && S.dc) { if (e.button === 0) mouse.l = false; if (e.button === 2) mouse.r = false; }
  if (rdrag && S && e.button === 2) { const r = rdrag; rdrag = null; return rightClick(r, e.clientX, e.clientY); }
  if (!drag || !S) return; const d = drag; drag = null;
  if (Math.hypot(d.x1 - d.x0, d.y1 - d.y0) < 6) {
    const hit = pick(d.x0, d.y0);
    if (hit && hit.team === 'player') { S.insp = null; const grp = hit.co && !d.alt ? hit.co.members.slice() : [hit]; if (d.shift) S.sel = S.sel.includes(hit) ? S.sel.filter(u => !grp.includes(u)) : [...new Set([...S.sel, ...grp])]; else S.sel = grp; S.pri = hit.t; }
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
  if (t.dataset.rtab) { S.reqTab = t.dataset.rtab; return buildReq(); }
  if (t.dataset.buy) return deploy(t.dataset.buy);
  if (t.dataset.pkg) return deployPkg(+t.dataset.pkg);
  if (t.dataset.orb) return callOrbit(+t.dataset.orb);
  if (t.dataset.call) return callUnit(t.dataset.call);
  if (t.dataset.wave) { const V = S.waves; if (V) { if (V.prep > 0) { V.prep = 0; launchWave(); } else if (V.i < V.groups.length) { V.t = 0; S.req += 60; } } return; }
  if (t.dataset.sup) { if (supportReady(t.dataset.sup)) { S.targeting = t.dataset.sup; document.body.classList.add('targeting'); } return; }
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
  if (k === 'Escape') { e.preventDefault(); if (S.dc) return endDirect(); if (S.targeting) return endTargeting(); return menuOpen ? menu('resume') : openMenu(); }
  if (menuOpen) return;
  const lk = k.toLowerCase();
  if (lk === 'g' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); return S.dc ? endDirect() : startDirect(); }
  if (S.dc && 'wasd'.includes(lk) && lk.length === 1) { keys[lk] = true; e.preventDefault(); return; }
  if (S.dc && /^[1-8]$/.test(k)) { e.preventDefault(); return dcAbility(+k - 1); }
  if (S.dc && KEYS.includes(k.toUpperCase())) return;
  if (k === ' ') { e.preventDefault(); S.paused = !S.paused; return; }
  if (/^[1-5]$/.test(k)) { if (e.ctrlKey || e.metaKey) { e.preventDefault(); S.groups[k] = S.sel.filter(u => u.team === 'player'); log(`Group ${k} set: ${S.groups[k].length} units.`); } else recall(k); return; }
  if (k === 'Tab') { e.preventDefault(); const ts = [...new Set(S.sel.map(u => u.t))]; if (ts.length > 1) S.pri = ts[(ts.indexOf(S.pri) + 1) % ts.length]; return; }
  if ((k === 'a' || k === 'A') && (e.ctrlKey || e.metaKey)) { e.preventDefault(); S.sel = S.units.filter(u => u.team === 'player'); S.pri = null; return; }
  if (k === 'b' || k === 'B') return $('req').classList.toggle('closed');
  if (k.startsWith('Arrow')) { keys[k] = true; e.preventDefault(); return; }
  const i = KEYS.indexOf(k.toUpperCase()); if (i >= 0 && !e.ctrlKey && !e.metaKey) useSlot(i);
});
addEventListener('keyup', e => { keys[e.key] = false; keys[e.key.toLowerCase()] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouse.l = mouse.r = false; });
addEventListener('resize', resize);

// ---------- loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (S) {
    const p = 700 * dt / view.z;
    if (keys.ArrowLeft) view.x -= p; if (keys.ArrowRight) view.x += p; if (keys.ArrowUp) view.y -= p; if (keys.ArrowDown) view.y += p;
    if (keys.ArrowLeft || keys.ArrowRight || keys.ArrowUp || keys.ArrowDown) clampView();
    if (S.dc) { const f = Math.min(1, dt * 4); view.x += (S.dc.x - vw() / 2 - view.x) * f; view.y += (S.dc.y - vh() / 2 + 60 - view.y) * f; clampView(); }
    if (!S.paused && !menuOpen && !S.over) update(dt * speed);
    S.fx = S.fx.filter(f => (f.t -= dt) > 0);
    if ((hudT -= dt) <= 0) { hudT = .15; updateHUD(); }
    if ((mmT -= dt) <= 0) { mmT = .1; renderMinimap(); }
  }
  render();
  requestAnimationFrame(frame);
}
resize(); requestAnimationFrame(frame);
const API = window.GameAPI = { get S() { return S; }, start, step: (dt, n = 1) => { for (let i = 0; i < n && S && !S.over; i++) update(dt); }, startDirect, endDirect, muzzle, orderMove, fx: (u, m, x, y, c, i) => shotFX1(u, m, x, y, c, i), keys, mouse, toWorld, centerOn, view, planCohorts, COT, coMin, portrait, TYPES, opt, rankOf: rr => { const u = { t: TYPES[rr.type], kills: rr.kills || 0, wins: rr.wins || 0, bat: rr.bat || 0, relic: rr.relic }; return { titan: isTitan(u), rank: trank(u), name: TITAN_RANKS[trank(u)].name, next: (TITAN_RANKS[trank(u) + 1] || {}).at, xp: txp(u), power: power(u) }; }, RELIC, onEnd: null, onQuit: null, get speed() { return speed; }, set speed(v) { speed = v; markSpeed(); } };
window.__game = API;
}
