// Front end menus and the conquest campaign layer. Battles run in game.js.
{
const D = window.GAME_DATA, A = window.GameAPI, T = A.TYPES;
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const rng = seed => () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const FAC = D.factionList;
const SAVE = 'cmdui.campaign.v2';
const DIFF = ['Easy', 'Normal', 'Hard', 'Brutal'], ECON = ['Low', 'Medium', 'High', 'Very high'], SIZE = ['Small (24)', 'Medium (40)', 'Large (60)', 'Huge (80)', 'Vast (150)'], RIV = ['1', '2', '3', '4', '5'];

const price = t => (t.cost.credits || 0) + (t.cost.alloys || 0) + (t.cost.fuel || 0);
const tier = t => t.cmd <= 3 ? 0 : t.cmd <= 6 ? 1 : 2;
const vet = k => k >= 9 ? 3 : k >= 5 ? 2 : k >= 2 ? 1 : 0;
let C = load(), sel = null, banner = '', form = null, mapSel = null, screen = 'home';
function load() { try { const c = JSON.parse(localStorage.getItem(SAVE)); return c && c.v === 2 ? c : null; } catch (e) { return null; } }
function save() { try { C ? localStorage.setItem(SAVE, JSON.stringify(C)) : localStorage.removeItem(SAVE); } catch (e) {} }

// ---------- star-chart background (original art, generated) ----------
function chart(seed, w, h) {
  const r = rng(seed); let o = `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice"><rect width="${w}" height="${h}" fill="#0b0f13"/>`;
  o += `<g stroke="#ffffff08">`; for (let x = 0; x < w; x += 50) o += `<path d="M${x} 0V${h}"/>`; for (let y = 0; y < h; y += 50) o += `<path d="M0 ${y}H${w}"/>`; o += '</g>';
  for (let c = 0; c < 4; c++) {
    const cx = r() * w, cy = r() * h;
    for (let k = 1; k < 9; k++) {
      let d = ''; const base = k * (18 + r() * 14);
      for (let i = 0; i <= 36; i++) { const a = i / 36 * 6.283, q = base * (1 + .18 * Math.sin(a * 3 + c) + .08 * Math.sin(a * 7 + k)); d += (i ? 'L' : 'M') + (cx + Math.cos(a) * q * 1.4).toFixed(1) + ' ' + (cy + Math.sin(a) * q).toFixed(1); }
      o += `<path d="${d}Z" fill="none" stroke="#7fa6b0" stroke-opacity="${.05 + .02 * (k % 3)}"/>`;
    }
  }
  for (let i = 0; i < 3; i++) o += `<ellipse cx="${r() * w}" cy="${r() * h}" rx="${200 + r() * 300}" ry="${80 + r() * 120}" fill="none" stroke="#45c8d8" stroke-opacity=".07" stroke-dasharray="6 8" transform="rotate(${r() * 40 - 20})"/>`;
  for (let i = 0; i < 260; i++) o += `<circle cx="${(r() * w).toFixed(0)}" cy="${(r() * h).toFixed(0)}" r="${(r() * 1.2 + .3).toFixed(1)}" fill="#fff" opacity="${(r() * .35).toFixed(2)}"/>`;
  for (let i = 0; i < 14; i++) { const x = r() * w, y = r() * h; o += `<g stroke="#ffffff22"><path d="M${x - 8} ${y}h16M${x} ${y - 8}v16"/></g><text x="${x + 10}" y="${y - 6}" fill="#ffffff2a" font-size="11" font-family="Chakra Petch">S-${10 + Math.floor(r() * 89)}/${Math.floor(r() * 9)}</text>`; }
  return o + '</svg>';
}
$('frontBg').innerHTML = chart(77, 1600, 1000);

const emblem = (size, c = '#45c8d8') => `<svg width="${size}" height="${size}" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="none" stroke="${c}" stroke-opacity=".35" stroke-width="2" stroke-dasharray="4 5"/><ellipse cx="50" cy="50" rx="44" ry="14" fill="none" stroke="${c}" stroke-opacity=".5" transform="rotate(-20 50 50)"/><path d="M50 14 78 26v22c0 17-12 29-28 36-16-7-28-19-28-36V26z" fill="#0c1216" stroke="${c}" stroke-width="3"/><path d="M34 56l16-18 16 18M38 66h24" fill="none" stroke="${c}" stroke-width="4"/></svg>`;

// ---------- front end ----------
const NAV = [['home', 'Home'], ['single', 'Singleplayer'], ['multi', 'Multiplayer'], ['extras', 'Extras'], ['credits', 'Credits'], ['options', 'Options'], ['exit', 'Exit']];
function showFront(sc = screen) {
  screen = sc; $('front').hidden = false; $('camp').hidden = true; $('dlg').hidden = true;
  $('fnav').innerHTML = NAV.map(([k, n]) => `<button data-nav="${k}" class="${k === sc ? 'on' : ''}">${n}</button>`).join('');
  const note = (h, p) => `<div class="panel note"><h2>${h}</h2>${p}</div>`;
  $('fmain').innerHTML = {
    home: `<div class="home">${emblem(150)}<h1>Two Fronts</h1><p>Working title · interface prototype</p></div>`,
    single: `<div class="sect">Singleplayer</div><div class="fbtns">
      ${C ? `<button class="fbtn" data-act="continue"><b>Continue conquest</b><span>${esc(C.name)} · turn ${C.turn} · ${C.won} won, ${C.lost} lost</span></button>` : ''}
      <button class="fbtn" data-act="newcamp"><b>Conquest (dynamic campaign)</b><span>Command a fleet of ships across a galaxy and take planets in land battles</span></button>
      <button class="fbtn" data-act="quick"><b>Quick battle</b><span>A single land battle</span></button>
      <button class="fbtn" data-act="waves"><b>Wave defense</b><span>Five minutes to dig in, then hold against five growing waves</span></button>
      <button class="fbtn" data-act="swarmdef"><b>Swarm defense</b><span>Dig in, then hold against five waves of the Gnawing Tide, an alien swarm</span></button></div>`,
    multi: note('Multiplayer', '<p>Not in this prototype yet. Lobbies and matchmaking will live here.</p>'),
    extras: `<div class="sect">Unit codex</div><div class="codex">${D.units.filter(t => t.theater === 'ground' && !t.swarm).map(t => `<article class="panel cx"><div class="cxp">${A.portrait(t, 'player')}${t.id.startsWith('ph_') ? '<span class="phl">PLACEHOLDER</span>' : ''}</div><div class="cxb"><b>${esc(t.name)}</b><span class="dim">${esc(t.role)} · ⌘${t.cmd} · ${price(t)} supply</span><dl class="stats" style="grid-template-columns:auto 1fr auto 1fr;margin-top:6px"><dt>Health</dt><dd>${t.stats.hp}</dd>${t.def ? `<dt>Shield</dt><dd>${t.def.shield.max}</dd><dt>Armour</dt><dd>${t.def.zones.head}/${t.def.zones.body}/${t.def.zones.legs}</dd><dt>Reactor</dt><dd>${t.def.reactor.max}</dd>` : `<dt>Armor</dt><dd>${t.stats.armor}</dd><dt>Damage</dt><dd>${t.stats.damage}</dd>`}<dt>Range</dt><dd>${t.stats.range}</dd></dl>${t.def ? `<ul class="weap wl">${t.def.slots.map(sl => `<li><span class="sl">${esc(sl.name)}:</span> ${sl.fit ? wLine(WDm.WEAPONS[sl.fit]) : '<span class="dim">empty (needs Pauldron hardpoints)</span>'}${sl.options ? `<br><span class="dim">Refit: ${sl.options.filter(o => o !== sl.fit).map(o => esc(WDm.WEAPONS[o].name)).join(', ')}</span>` : ''}</li>`).join('')}</ul>` : `<ul class="weap">${t.weapons.map(w => `<li>${esc(w)}</li>`).join('')}</ul>`}${window.Sprites && Sprites.has(t.cls) ? `<div class="cxl" title="Sample paint schemes: each ship has its own colours, and every unit rolls its own pattern when recruited">${[0, 1, 2, 3].map(() => { const L = newLivery([]); const pat = rpick(LV.patterns.filter(x => x !== 'plain')); return `<img alt="" title="${PATNAME[pat]}" src="${Sprites.url(t.cls, L.p, { ...L, pat, seed: 1 + Math.floor(Math.random() * 1e6) })}">`; }).join('')}</div>` : ''}</div></article>`).join('')}</div>`,
    credits: note('Credits', '<p>Design: kk</p><p>Interface prototype built with Claude.</p><p>All units and factions are placeholders.</p>'),
    options: `<div class="panel menu" style="width:min(420px,100%)"><h2>Options</h2><div class="lbl">Game speed</div><div class="row">${[.5, 1, 2].map(v => `<button class="btn${A.speed === v ? ' on' : ''}" data-fs="${v}">${v}×</button>`).join('')}</div>
      ${[['hp', 'Always show health bars'], ['sight', 'Show sight ranges of selection'], ['grid', 'Map grid']].map(([k, n]) => `<label>${n} <input type="checkbox" data-fo="${k}" ${A.opt[k] ? 'checked' : ''}></label>`).join('')}
      ${C ? '<button class="btn" data-act="wipe">Delete saved campaign</button>' : ''}</div>`,
    exit: note('Exit', '<p>Close this tab to leave. Campaign progress is saved in this browser after every change.</p>')
  }[sc];
}

// ---------- new conquest dialog ----------
const LEG = D.legions || [];
const legOf = () => C && C.legion ? LEG.find(l => l.id === C.legion) : null;
const legTag = f => { const l = legOf(); return l && f.id == C.legFleet ? `<small class="legt" style="color:${l.color}" title="${esc(l.desc)}">${esc(l.name)} flagship · ${esc(l.ability)}</small>` : ''; };
const legPk = li => D.cohorts.packages.map((p, i) => i).filter(i => !LEG[li] || LEG[li].cohorts.includes(D.cohorts.packages[i].tpl));
function newForm() { form = { name: 'Operation ' + (1 + Math.floor(Math.random() * 90)), f: 0, e: 1, leg: 0, coh: 0, region: 'mixed', diff: 1, econ: 1, size: 1, riv: 0, sw: 0, wv: 0, fog: true }; showForm(); }
function showForm() {
  const f = form, row = (lab, arr, key) => `<label>${lab}</label><div class="opts">${arr.map((n, i) => `<button class="opt${f[key] === i ? ' on' : ''}" data-ff="${key}" data-v="${i}">${n}</button>`).join('')}</div>`;
  $('dlg').innerHTML = `<div class="panel dlg"><header><span>Create conquest</span><button class="x" data-act="closedlg" aria-label="Close">×</button></header>
  <div class="form">
    <label for="cName">Name</label><input type="text" id="cName" maxlength="40" value="${esc(f.name)}">
    <label>Faction</label><div class="pick"><button class="arr" data-fac="f" data-d="-1" aria-label="Previous">◀</button><b style="color:${FAC[f.f].color}">${esc(FAC[f.f].name)}</b><button class="arr" data-fac="f" data-d="1" aria-label="Next">▶</button></div>
    <label>Enemy</label><div class="pick"><button class="arr" data-fac="e" data-d="-1" aria-label="Previous">◀</button><b style="color:${FAC[f.e].color}">${esc(FAC[f.e].name)}</b><button class="arr" data-fac="e" data-d="1" aria-label="Next">▶</button></div>
    ${row('Titan legion', LEG.map(l => `<span style="color:${l.color}">${esc(l.name)}</span>`), 'leg')}
    <label></label><p class="dim cohp"><b style="color:${LEG[f.leg].color}">${esc(LEG[f.leg].ability)}:</b> ${esc(LEG[f.leg].desc)} Applies to every unit aboard your first ship, the legion flagship.</p>
    ${row('Titan cohort', legPk(f.leg).map(i => esc(D.cohorts.types.find(t => t.id === D.cohorts.packages[i].tpl).name.replace(' Cohort', ''))), 'coh')}
    <label></label><p class="dim cohp">${(() => { const p = D.cohorts.packages[legPk(f.leg)[f.coh] ?? 0], tp = D.cohorts.types.find(t => t.id === p.tpl); return `Aboard your first ship: ${p.units.map(id => esc(T[id].name)).join(', ')}. ${esc(tp.bonusName)}: ${esc(tp.desc)} Your second ship carries infantry and tanks.`; })()}</p>
    ${row('Difficulty', DIFF, 'diff')}${row('Economy', ECON, 'econ')}${row('Campaign size', SIZE, 'size')}${row('Rival factions', RIV, 'riv')}${row('Alien swarm', ['Off', 'The Gnawing Tide joins'], 'sw')}${row('Defense battles', ['Wave defense', 'One assault'], 'wv')}
    <label></label><p class="dim cohp">${f.riv ? `${f.riv + 1} AI factions share the map. They fight you and each other; take every capital to win.` : 'One AI faction. Take its capital to win.'}${f.sw ? ' <b style="color:#d9468f">The Gnawing Tide</b>, an alien swarm, also joins: hordes of cheap clawed creatures and beasts that fight everyone, devour the worlds they take, and must have their Hive Nexus taken too.' : ''}${f.riv >= 2 && f.size < 3 ? ' <b>Tip:</b> pick a Huge or Vast map for this many factions.' : ''}</p>
    <label>Advanced</label><label style="display:flex;gap:8px;align-items:center;font:15px Barlow;color:var(--ink)"><input type="checkbox" id="cFog" ${f.fog ? 'checked' : ''} style="width:20px;height:20px;accent-color:var(--acc)"> Fog of war in battles</label>
  </div><footer><button class="btn primary" data-act="create">Continue</button></footer></div>`;
  $('dlg').hidden = false;
}


// ---------- galaxy generation ----------
const CP = D.campaign;
const SYL = ['Ka', 'Vor', 'Tel', 'Ix', 'Mar', 'Dru', 'Sen', 'Ost', 'Hal', 'Cyr', 'Bel', 'Ruk', 'Ae', 'Nor', 'Zan', 'Qel'];
const PLANET = ['#6b8f5a', '#a0784f', '#7a8fa6', '#9a5f5a', '#c2b27a', '#5f8a8a', '#8a6fa0'];
let GW = 1600, GH = 1000;
function makeCampaign(f) {
  const r = rng(Date.now() & 0xffffffff), n = [24, 40, 60, 80, 150][f.size], names = new Set();
  // rival AI factions: the chosen enemy first, then the others in list order
  const HUM = FAC.map((_, i) => i).filter(i => !FAC[i].swarm), SWI = FAC.findIndex(x => x.swarm);
  const foes = [f.e, ...HUM.filter(i => i !== f.f && i !== f.e)].slice(0, Math.min((f.riv || 0) + 1, HUM.length - 1)); if (f.sw && SWI >= 0) foes.push(SWI);
  const K = foes.length, swK = k => !!FAC[foes[k]].swarm;
  GW = Math.round(1600 * Math.sqrt(n / 16)); GH = Math.round(GW * .62);
  const nm = () => { let s; do s = SYL[Math.floor(r() * 16)] + SYL[Math.floor(r() * 16)].toLowerCase() + (r() < .35 ? ' ' + ['Prime', 'IV', 'Reach', 'Deep', 'Minor'][Math.floor(r() * 5)] : ''); while (names.has(s)); names.add(s); return s; };
  // capitals: yours on the left, the rivals spread around the rim of the map
  const pts = [{ x: 120, y: GH / 2 }, ...foes.map((_, i) => { const a = Math.PI + 2 * Math.PI * (i + 1) / (K + 1); return { x: GW / 2 + Math.cos(a) * (GW / 2 - 120), y: GH / 2 + Math.sin(a) * (GH / 2 - 90) }; })];
  let tries = 0;
  while (pts.length < n && tries++ < 20000) {
    const a = r() * 6.283, d = Math.sqrt(r()), x = GW / 2 + Math.cos(a) * d * GW * .46, y = GH / 2 + Math.sin(a) * d * GH * .42;
    if (pts.every(p => Math.hypot(p.x - x, p.y - y) > 135)) pts.push({ x, y });
  }
  const nodes = pts.map((p, i) => ({ id: i, x: p.x, y: p.y, name: i === 0 ? 'Home World' : i <= K ? (swK(i - 1) ? 'Hive Nexus' : K === 1 ? 'Enemy Capital' : nm() + ' Throne') : nm(), hq: i === 0 ? 'player' : i <= K ? 'enemy' : null, ...(i && i <= K ? { ef: i - 1 } : {}), own: 'neutral', stars: 1, size: 9 + r() * 9, biome: ['desert', 'urban', 'forest'][Math.floor(r() * 3)], mapSeed: 1 + Math.floor(r() * 1e9) }));
  // each rival starts with the planets clearly nearer its capital than to yours or to another rival's
  const d0 = p => Math.hypot(p.x - nodes[0].x, p.y - nodes[0].y), dk = (p, k) => Math.hypot(p.x - nodes[k + 1].x, p.y - nodes[k + 1].y);
  nodes.forEach(p => { if (p.hq) return; const ds = foes.map((_, k) => dk(p, k)), k = ds.indexOf(Math.min(...ds)), second = Math.min(...ds.filter((_, j) => j !== k), 1e9), t = d0(p) / (d0(p) + ds[k]);
    if (t > .55 && ds[k] < second * .85) { p.own = 'enemy'; p.ef = k; } p.stars = t < .4 ? 1 : t < .7 ? 2 : 3; });
  nodes[0].own = 'player'; nodes[0].size = 22; for (let k = 1; k <= K; k++) { nodes[k].own = 'enemy'; nodes[k].cap0 = k - 1; nodes[k].stars = 3; nodes[k].size = 22; }
  // hyperlanes: spanning tree on distance, plus short extra lanes
  const links = new Set(), add = (a, b) => links.add(Math.min(a, b) + '-' + Math.max(a, b)), dd = (a, b) => Math.hypot(nodes[a].x - nodes[b].x, nodes[a].y - nodes[b].y);
  const inT = new Set([0]);
  while (inT.size < nodes.length) { let best = null; for (const a of inT) for (let b = 0; b < nodes.length; b++) if (!inT.has(b) && (!best || dd(a, b) < best[2])) best = [a, b, dd(a, b)]; add(best[0], best[1]); inT.add(best[1]); }
  addLanes(nodes, links, r);
  assignTraits(nodes, r);
  const fleets = CP.startShips.map((s, i) => ({ id: i + 1, name: s.name, cls: s.cls || 'assault', at: 0, moves: CP.fleetMoves }));
  fleets.forEach(fl => fl.liv = newLivery(fleets));
  const units = []; let seq = 1;
  // first ship: the titan cohort chosen at setup, already bound; second ship: infantry and tanks
  const pk = D.cohorts.packages[legPk(f.leg || 0)[f.coh || 0] ?? 0], cid = 'c0';
  const start = [pk.units, CP.startMix || CP.startShips[1].units];
  start.forEach((list, i) => fleets[i] && list.forEach(type => T[type] && units.push(rollPaint({ id: seq++, type, hp: 1, kills: 0, ship: i + 1, liv: { ...fleets[i].liv }, ...(i === 0 ? { coh: { id: cid, tpl: pk.tpl } } : {}) }))));
  (CP.homeGarrison || []).forEach(type => T[type] && units.push(rollPaint({ id: seq++, type, hp: 1, kills: 0, ship: null, at: 0 })));
  const pool = D.units.filter(t => t.theater === 'ground' && !t.swarm).sort((a, b) => a.cmd - b.cmd);
  const efleets = foes.map((_, k) => ({ id: k + 1, ef: k, at: k + 1, ships: 2, units: efleet(26 + f.diff * 6, 1, r, swK(k)), moves: 2 }));
  foes.forEach((_, k) => { const eps = nodes.filter(p => p.own === 'enemy' && p.ef === k && !p.hq).sort(() => r() - .5).slice(0, 1 + f.diff + Math.floor(n / 20 / K));
    eps.forEach(p => efleets.push({ id: efleets.length + 1, ef: k, at: p.id, ships: 1, units: efleet(8 + p.stars * 5 + f.diff * 3, p.stars >= 3 ? 1 : 0, r, swK(k)), moves: 2 })); });
  return { legion: (LEG[f.leg || 0] || {}).id || null, legFleet: 1, lanes2: 1, traitsV: 1, v: 2, rp: (WDm.RESEARCH || { points: { start: 0 } }).points.start, res: [], gw: GW, gh: GH, group: [1], name: f.name || 'Conquest', noWaves: f.wv === 1, fac: f.f, foe: f.e, foes, diff: f.diff, econ: f.econ, fog: f.fog, turn: 1, won: 0, lost: 0, supply: [1500, 2500, 3500, 5000][f.econ], nodes, links: [...links].map(s => s.split('-').map(Number)), fleets, units, efleets, seq, fseq: fleets.length + 1, eseq: efleets.length + 1, pending: [], done: null, selF: 1, nameI: 0 };
}

// more hyperlanes: every planet gets at least three where it can, plus most short hops; lanes never cross
// each other or pass through another planet
function addLanes(nodes, set, r) {
  const key = (a, b) => Math.min(a, b) + '-' + Math.max(a, b), P = i => nodes[i];
  const o = (p, q, t) => Math.sign((q.x - p.x) * (t.y - p.y) - (q.y - p.y) * (t.x - p.x));
  const cross = (a, b, c, d) => a !== c && a !== d && b !== c && b !== d && o(P(a), P(b), P(c)) !== o(P(a), P(b), P(d)) && o(P(c), P(d), P(a)) !== o(P(c), P(d), P(b));
  const segD = (n, A, B) => { const dx = B.x - A.x, dy = B.y - A.y, t = Math.max(0, Math.min(1, ((n.x - A.x) * dx + (n.y - A.y) * dy) / (dx * dx + dy * dy))); return Math.hypot(n.x - A.x - dx * t, n.y - A.y - dy * t); };
  const deg = new Array(nodes.length).fill(0), segs = [...set].map(s => s.split('-').map(Number)); segs.forEach(([a, b]) => { deg[a]++; deg[b]++; });
  const pairs = [];
  for (let a = 0; a < nodes.length; a++) for (let b = a + 1; b < nodes.length; b++) { const d = Math.hypot(P(a).x - P(b).x, P(a).y - P(b).y); if (d < 480) pairs.push([a, b, d]); }
  pairs.sort((x, y) => x[2] - y[2]);
  for (const [a, b, d] of pairs) {
    if (set.has(key(a, b))) continue;
    if (!((d < 360 || (d < 480 && Math.min(deg[a], deg[b]) < 2)) && (deg[a] < 3 || deg[b] < 3) || (d < 300 && r() < .8))) continue;
    if (segs.some(([c, e]) => cross(a, b, c, e)) || nodes.some((n, i) => i !== a && i !== b && segD(n, P(a), P(b)) < n.size + 26)) continue;
    set.add(key(a, b)); segs.push([a, b]); deg[a]++; deg[b]++;
  }
}
// planets worth holding: about a third of the galaxy carries one of these, at least one of each kind
const TRAITS = {
  forge:   { name: 'Forge world',       c: '#e0a040', g: 'F', you: '+150 supply each turn. Recruiting and resupply here cost half.', foe: 'The enemy raises new fleets faster.' },
  lab:     { name: 'Research station',  c: '#8fd0ff', g: 'R', you: '+1 research point each turn.', foe: 'Enemy fleets are raised with heavier units.' },
  yard:    { name: 'Orbital shipyard',  c: '#b0c4d8', g: 'S', you: 'Ships cost 40% less and can be commissioned here.', foe: 'Enemy fleets are raised two units larger.' },
  relay:   { name: 'Lane relay',        c: '#c88cff', g: 'L', you: 'Every ship gets one extra jump each turn.', foe: 'Enemy fleets get one extra jump each turn.' },
  fortress:{ name: 'Fortress world',    c: '#e06a5a', g: 'B', you: 'Prepared defences: your units here take 20% less damage.', foe: 'Their units here take 20% less damage.' },
  dock:    { name: 'Repair dock',       c: '#6fdc8c', g: 'D', you: 'Units on ships or in reserve here are fully repaired each turn, free.', foe: 'Enemy fleets here regroup with one extra unit each turn.' }
};
function assignTraits(nodes, r) {
  const free = nodes.filter(n => !n.hq).sort(() => r() - .5), ks = Object.keys(TRAITS), n = Math.max(ks.length, Math.round(free.length / 3));
  free.slice(0, n).forEach((p, i) => p.trait = ks[i % ks.length]);
  forgeShare(nodes, r);
}
// Forge worlds scale with the galaxy: about one planet in eight (3 on a 24-planet map, 10 on 80, 19 on 150), spread out so no two are neighbours if it can be helped
const forgeGoal = nodes => Math.max(3, Math.round(nodes.length / 8));
function forgeShare(nodes, r, links) {
  const have = () => nodes.filter(n => n.trait === 'forge').length;
  const cand = nodes.filter(n => !n.hq && n.trait !== 'forge').sort(() => r() - .5);
  const far = n => nodes.filter(m => m.trait === 'forge').every(m => Math.hypot(m.x - n.x, m.y - n.y) > 260);
  for (const pass of [0, 1]) for (const n of cand) { if (have() >= forgeGoal(nodes)) return; if (n.trait === 'forge' || (pass === 0 && (n.trait || !far(n)))) continue; n.trait = 'forge'; }
}
// older saves: add the new lanes and planet traits once
function migrate(c) {
  if (!c) return;
  c.units.forEach(nameUnit);
  // ship classes replaced cargo bays: older ships become assault transports
  c.fleets.forEach(f => { if (!f.cls) { f.cls = 'assault'; delete f.bay; } });
  const rr = rng(c.nodes.length * 7919 + c.turn);
  if (!c.lanes2) { const set = new Set(c.links.map(([a, b]) => Math.min(a, b) + '-' + Math.max(a, b))); addLanes(c.nodes, set, rr); c.links = [...set].map(s => s.split('-').map(Number)); c.lanes2 = 1; save(); }
  if (!c.traitsV) { assignTraits(c.nodes, rr); c.traitsV = 1; save(); }
  if (!c.forgeV) { forgeShare(c.nodes, rr); c.forgeV = 1; }
  if (!c.fltV) normFleets(c);
  if (!c.upV) { const h = c.nodes.find(n => n.hq === 'player') || c.nodes[0]; if (!h.up) h.up = 'tforge'; c.upV = 1; }
}
const held = (k, side = 'player') => C.nodes.filter(n => n.trait === k && n.own === side);
// ---------- fleets: ships are grouped into fleets that move and fight together ----------
// Each ship carries fl, its fleet's id. A fleet's ships always share a planet; strays are split off into a new fleet.
const ORD = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
function newFlt(c, name) { c.flts = c.flts || []; c.flseq = c.flseq || 1; const x = { id: c.flseq++, name: name || ORD(c.flts.length ? Math.max(...c.flts.map(f => +(f.name.match(/^\d+/) || [0])[0])) + 1 : 1) + ' Fleet' }; c.flts.push(x); return x; }
const fltOf = s => (C.flts || []).find(x => x.id === s.fl);
const shipsIn = fl => C.fleets.filter(s => s.fl === fl.id);
function normFleets(c = C) {
  c.flts = c.flts || [];
  c.fleets.forEach(s => { if (!c.flts.some(x => x.id === s.fl)) { const same = c.fleets.find(o => o !== s && o.at === s.at && c.flts.some(x => x.id === o.fl)); s.fl = same && !c.fltV ? same.fl : newFlt(c).id; } });
  for (const fl of c.flts.slice()) { const ss = c.fleets.filter(s => s.fl === fl.id); if (!ss.length) { c.flts = c.flts.filter(x => x !== fl); continue; } const home = ss[0].at; const stray = ss.filter(s => s.at !== home); if (stray.length) { const by = {}; stray.forEach(s => (by[s.at] = by[s.at] || []).push(s)); for (const at in by) { const nf = newFlt(c, fl.name + ' detachment'); by[at].forEach(s => s.fl = nf.id); } } }
  c.fltV = 1;
}
// ---------- planet upgrades: one per planet you hold, built over a couple of turns, on top of its trait ----------
// An upgrade stays with the planet but only works while you hold it, so losing one hurts.
const UPG = {
  forgew:  { name: 'Forge World',    g: '⚙', c: '#e0a040', cost: 1200, turns: 2, desc: '+200 supply each turn. Recruits bought here cost 25% less, and the planet can keep a reserve.' },
  bastion: { name: 'Bastion World',  g: '▣', c: '#e06a5a', cost: 1000, turns: 2, desc: 'Your troops on this planet take 25% less damage. When you defend here, trench lines and bunkers are already dug and you get 2 extra artillery barrages.' },
  shipw:   { name: 'Shipyard World', g: '⚓', c: '#b0c4d8', cost: 1400, turns: 3, desc: 'Ships can be commissioned here for 30% less (on top of any shipyard discount) and move the turn they are built. Every ship in orbit here has its troops fully repaired each turn, free.' },
  hive:    { name: 'Hive World',     g: '◉', c: '#d9c36a', cost: 1000, turns: 2, desc: '+120 supply each turn. Every battle starts with +100 requisition. Infantry costs 40% less to recruit anywhere. Battles on this planet and the planets next to it earn 50% more requisition.' },
  tforge:  { name: 'Titan Forge',    g: '♜', c: '#ff8a3d', cost: 1800, turns: 3, desc: 'The only place titans can be recruited, and the only place they repair to full strength. Anywhere else a titan repairs to 70% at most. Your Home World starts with one.' },
  sensor:  { name: 'Sensor World',   g: '◎', c: '#7fd7ff', cost: 900,  turns: 2, desc: 'Within 2 jumps: shows each enemy fleet\u2019s exact strength and its likely next move, and reveals troops hidden in forest sectors.' }
};
const upOn = (id, k) => { const n = C.nodes[id]; return !!n && n.own === 'player' && n.up === k && !n.upT; };
const upHeld = k => C.nodes.filter(n => upOn(n.id, k));
const jumpsFrom = (id, max) => { const d = { [id]: 0 }, q = [id]; while (q.length) { const c = q.shift(); if (d[c] >= max) continue; for (const j of nbrs(c)) if (!(j in d)) { d[j] = d[c] + 1; q.push(j); } } return d; };
const sensed = id => upHeld('sensor').some(n => n.id === id || (jumpsFrom(n.id, 2)[id] != null));
const tforgeAt = id => upOn(id, 'tforge');
const titanCap = (u, at) => isTitanT(T[u.type]) && !tforgeAt(at) ? .7 : 1;
const hiveNear = id => upHeld('hive').some(n => n.id === id || nbrs(n.id).includes(id));
// a shipyard you hold cuts the price of every class
const shipCost = (k = 'assault', at) => { const c = (CP.shipClasses[k] || CP.shipClasses.assault).cost; return Math.round(c * (held('yard').length ? .6 : 1) * (at != null && upOn(at, 'shipw') ? .7 : 1)); };
const shipYards = () => [...new Set([0, ...held('yard').map(n => n.id), ...upHeld('shipw').map(n => n.id)])].filter(id => C.nodes[id].own === 'player');

// cargo bays: each refit lets a ship carry more command. Refits happen at your Home World or a shipyard you hold
const BAYS = [CP.shipCapacity, CP.shipCapacity + 10, CP.shipCapacity + 22, CP.shipCapacity + 36], BAYC = [0, 500, 800, 1200], BAYN = ['Standard bays', 'Cargo bays II', 'Cargo bays III', 'Cargo bays IV'];
const capOf = f => CP.shipClasses[(f && f.cls) || 'assault'].cap;
function upBtn(f, locked) {
  const lv = f.bay || 0, nx = lv + 1; if (nx >= BAYS.length) return '<button class="btn" disabled>Bays at maximum</button>';
  const here = shipYards().includes(f.at), ok = here && !locked && C.supply >= BAYC[nx];
  return `<button class="btn" data-c="bay" ${ok ? '' : 'disabled'} title="${here ? `Refit to carry ${BAYS[nx]} command` : 'Refits need your Home World or a shipyard you hold'}">Upgrade bays → ${BAYS[nx]} cmd (${BAYC[nx]})</button>`;
}
// an enemy fleet bought to a command budget: mostly infantry, vehicles and tanks, a few knights,
// and at most `maxBig` titans
// the swarm buys from its own creatures, a third more of them for the budget, and only rarely a burrower
function efleet(budget, maxBig, rnd, sw) {
  const pool = D.units.filter(t => t.theater === 'ground' && !!t.swarm === !!sw), out = []; let used = 0, bigs = 0, rare = 0, tries = 0;
  if (sw) budget = Math.round(budget * 1.3);
  const w = t => t.rare ? .15 : t.cmd >= 10 ? .5 : /strider/.test(t.cls) ? 1 : t.cls === 'infantry' || t.cls === 'brood' ? 3 : 2;
  while (used < budget && tries++ < 200) {
    const ok = pool.filter(t => used + t.cmd <= budget + 1 && !(t.cmd >= 10 && bigs >= maxBig) && !(t.rare && rare)); if (!ok.length) break;
    let x = rnd() * ok.reduce((a, t) => a + w(t), 0), t = ok[0]; for (const o of ok) { x -= w(o); if (x <= 0) { t = o; break; } }
    out.push(t.id); used += t.cmd; if (t.cmd >= 10) bigs++; if (t.rare) rare++;
  }
  return out;
}
// forge worlds: the first time you take one, its vaults may hold an ancient titan or a pair of knights
// carrying relic weapons. They wait in the reserve at that planet.
const RELICS = [
  { type: 'sd_warframe', fit: { left: 'ember_lance', right: 'twin_heavy_rotary', top: 'halo_projector' } },
  { type: 'sd_citadel', fit: { left: 'ember_lance', right: 'heavy_rotary', top: 'halo_projector' } },
  { type: 'sd_sentry', fit: { right: 'sunspear', left: 'phase_blade' } },
  { type: 'sd_bulwark', fit: { right: 'sunspear', left: 'sunspear', top: 'stubbers' } }
];
function searchForge(n) {
  if (n.trait !== 'forge' || n.found) return '';
  n.found = true;
  if (Math.random() > .7) return ` The forge vaults of ${esc(n.name)} were empty.`;
  const titan = Math.random() < .35, picks = titan ? [RELICS[Math.random() < .5 ? 0 : 1]] : [0, 1].map(() => RELICS[2 + Math.floor(Math.random() * 2)]);
  picks.forEach(r => C.units.push(rollPaint({ id: C.seq++, type: r.type, hp: 1, kills: 0, ship: null, at: n.id, fit: { ...r.fit }, relic: 1 })));
  return ` <b class="good">The forge vaults of ${esc(n.name)} held ${titan ? 'an ancient ' + esc(T[picks[0].type].name) : 'two ancient knights'} with relic weapons.</b> ${titan ? 'It waits' : 'They wait'} in the reserve there.`;
}
const bCap = n => { const B = D.battleCap || { base: 30, perShip: 15, max: 100 }; return Math.min(B.max, B.base + B.perShip * Math.max(1, n)); };
// ---------- campaign helpers ----------
const nbrs = id => C.links.filter(l => l.includes(id)).map(l => l[0] === id ? l[1] : l[0]);
const cmdOf = list => list.reduce((a, r) => a + T[r.type].cmd, 0);
const unlocked = () => 2; // every unit can be recruited from turn one; walkers start with their standard weapons and research opens the rest
const COLS = () => ({ p: FAC[C.fac].color, e: FAC[C.foe].color });
// several AI factions can share a map: n.ef / e.ef say which one holds a planet or owns a fleet
const efOf = x => (x && x.ef) || 0;
const foeFac = k => FAC[(C.foes || [C.foe])[k] ?? C.foe] || FAC[C.foe];
const efCol = k => foeFac(k).color;
const isSw = k => !!foeFac(k).swarm;
const capsLeft = () => C.nodes.filter(n => n.hq === 'enemy' && n.own !== 'player');
// a capital fell to you: win when none are left in enemy hands
function capTaken(n, say) { if (n.hq !== 'enemy') return; if (!capsLeft().length) { C.done = 'won'; say('<b class="good">Every enemy capital is taken. The campaign is won.</b>'); } else say(`<b class="good">${esc(n.name)}, a rival capital, is taken. ${capsLeft().length} to go.</b>`); }
const fleet = id => C.fleets.find(f => f.id == id);

// ---------- liveries ----------
// Each ship has one livery (primary, secondary, trim). A unit rolls its pattern
// when recruited and takes the livery of the first ship it serves on; it keeps
// both from then on, even if it later moves to another ship.
const LV = D.liveries || { primary: ['#3d6fb0'], secondary: ['#e8e2d0'], trim: ['#c3ccd3'], patterns: ['plain'] };
const rpick = a => a[Math.floor(Math.random() * a.length)];
function newLivery(fleets) {
  const used = new Set((fleets || (C ? C.fleets : [])).map(f => f.liv && f.liv.p));
  const free = LV.primary.filter(c => !used.has(c)), p = rpick(free.length ? free : LV.primary);
  let sc; do sc = rpick(LV.secondary); while (sc === p);
  return { p, s: sc, t: rpick(LV.trim) };
}
const shipLiv = f => f.liv || (f.liv = newLivery());
// every titan gets its own name when it joins the force (original names, built from two parts)
const TN1 = ['Ferrum', 'Ira', 'Lux', 'Mors', 'Gloria', 'Fulmen', 'Ignis', 'Vox', 'Umbra', 'Sanguis', 'Tonitrus', 'Cineris', 'Furor', 'Ruina', 'Bellum', 'Stella', 'Ferox', 'Saxum', 'Ultio', 'Nox', 'Aurum', 'Tempestas', 'Ossa', 'Clamor'];
const TN2 = ['Invicta', 'Ultrix', 'Ardens', 'Victrix', 'Aeterna', 'Fidelis', 'Mortalis', 'Inferna', 'Caelestis', 'Indomita', 'Vigilans', 'Rubra', 'Aspera', 'Gravis', 'Sanguinea', 'Silens', 'Lucida', 'Feralis', 'Immota', 'Rapax', 'Tacita', 'Ferrata'];
const isTitanT = t => !!(t && t.cls && /frame$/.test(t.cls));
function titanName() { const used = new Set((C ? C.units : []).map(u => u.name)); for (let i = 0; i < 40; i++) { const n = rpick(TN1) + ' ' + rpick(TN2); if (!used.has(n)) return n; } return rpick(TN1) + ' ' + rpick(TN2) + ' ' + ['II', 'III', 'IV'][Math.floor(Math.random() * 3)]; }
const nameUnit = u => { if (!u.name && isTitanT(T[u.type])) u.name = titanName(); return u; };
const rollPaint = u => { u.pat = rpick(LV.patterns); u.pseed = 1 + Math.floor(Math.random() * 1e6); return nameUnit(u); };
function paintOf(u) {
  if (!u.pat) rollPaint(u);
  if (!u.liv && u.ship != null) { const f = fleet(u.ship); if (f) u.liv = { ...shipLiv(f) }; }
  const L = u.liv || C.homeLiv || (C.homeLiv = newLivery([]));
  return { p: L.p, s: L.s, t: L.t, pat: u.pat, seed: u.pseed, fit: u.fit || null };
}
const WDm = window.WEAPON_DATA || { WEAPONS: {}, UNITS: {}, TRAITS: {} };
const wTraits = w => Object.entries(w.traits).map(([k, v]) => (WDm.TRAITS[k] || { name: k }).name + (v > 1 ? ` ${v}` : '')).join(', ');
const wLine = w => w.traits.guard ? `${esc(w.name)} <span class="dim">· shield arm, hits from the front do ${w.traits.guard}% less damage</span>` : `${esc(w.name)} <span class="dim">· ${w.shots > 1 ? w.shots + '×' : ''}${w.dmg} dmg, pen ${w.pen}, ${w.range[0]}/${w.range[1]} m${w.heat ? ', heat ' + w.heat : ''}${Object.keys(w.traits).length ? ' · ' + esc(wTraits(w)) : ''}</span>`;
const defStats = t => { const d = t.def; return d ? `<dt>Ward shield</dt><dd>${d.shield.max} (+${d.shield.regen}/s)</dd><dt>Armour H/B/L</dt><dd>${d.zones.head} / ${d.zones.body} / ${d.zones.legs}</dd><dt>Reactor</dt><dd>${d.reactor.max} heat, vents ${d.reactor.vent}/s</dd>` : ''; };
function fitPanel(t, r, locked) { // the walker's weapons; the Colossus can refit out of combat
  const d = t.def; if (!d) return '';
  const fit = r ? { ...defaultFit(t), ...(r.fit || {}) } : defaultFit(t);
  return `<h3 style="margin-top:10px">Weapons</h3><ul class="fit">${d.slots.map(sl => { const w = fit[sl.id] && WDm.WEAPONS[fit[sl.id]];
    return `<li><b>${esc(sl.name)}</b><div>${w ? wLine(w) : '<span class="dim">empty</span>'}</div></li>`; }).join('')}</ul>
    ${d.refit && r ? `<button class="btn" data-c="refit" ${locked ? 'disabled title="No refits during combat"' : ''} style="margin-top:6px">Refit weapons…</button>` : `<p class="dim" style="font-size:12px;margin:4px 0 0">${r ? 'Loadout fixed at purchase.' : 'You choose the loadout when you recruit it.'}</p>`}`;
}
// ---------- research tree ----------
const RS = WDm.RESEARCH || { nodes: [], points: { start: 0, win: 0, loss: 0 } };
const rnode = id => RS.nodes.find(n => n.id === id);
const researched = id => !!(C && (C.res || []).includes(id));
const wUnlocked = wid => !RS.nodes.some(n => n.unlocks === wid) || RS.nodes.some(n => n.unlocks === wid && researched(n.id));
const nodeName = n => n.unlocks ? WDm.WEAPONS[n.unlocks].name : n.doctrine;
const isArm = sl => sl.id === 'left' || sl.id === 'right';
// which weapons a slot may take right now, and why the others are locked
function slotChoices(t, sl, fit) {
  const d = t.def, other = d.slots.find(o => isArm(sl) && isArm(o) && o !== sl);
  if (sl.needs && !researched(sl.needs)) return (sl.options || []).map(o => ({ id: o, ok: false, why: 'Needs ' + nodeName(rnode(sl.needs)) }));
  const list = [...new Set([sl.fit, ...(sl.options || [])].filter(Boolean))];
  return list.map(o => {
    if (o !== sl.fit && !d.slots.some(x => x.fit === o) && !wUnlocked(o)) return { id: o, ok: false, why: 'Research ' + nodeName(RS.nodes.find(n => n.unlocks === o)) };
    if (other && o !== sl.fit && o === other.fit && !researched('arm_swap') && /^strider/.test(t.cls)) return { id: o, ok: false, why: 'Needs Arm interchange' };
    return { id: o, ok: true };
  });
}
function fitProblem(t, fit) {
  const l = fit.left, r = fit.right;
  if (l && r && l === r && !researched('matched_pair')) return 'The same weapon on both arms needs the Matched pair doctrine.';
  return '';
}
const defaultFit = t => Object.fromEntries(t.def.slots.map(sl => [sl.id, sl.fit]));
let rsel = new Set();
function showResearch() {
  C.res = C.res || []; if (C.rp == null) C.rp = RS.points.start;
  const cw = 150, ch = 112, gx = 34, gy = 26, cols = Math.max(...RS.nodes.map(n => n.col)) + 1, rows = Math.max(...RS.nodes.map(n => n.row)) + 1;
  const pos = n => ({ x: 24 + n.col * (cw + gx), y: 24 + n.row * (ch + gy) });
  const avail = n => n.req.every(r => researched(r) || rsel.has(r));
  const cost = [...rsel].reduce((a, id) => a + rnode(id).cost, 0);
  const lines = RS.nodes.flatMap(n => n.req.map(r => { const a = pos(rnode(r)), b = pos(n); const x1 = a.x + cw, y1 = a.y + ch / 2, x2 = b.x, y2 = b.y + ch / 2, mx = x2 - gx / 2;
    const on = researched(r); return `<path d="M${x1} ${y1}H${mx}V${y2}H${x2}" class="${on ? 'on' : ''}"/>`; })).join('');
  const lock = '<svg viewBox="0 0 24 24" class="lk"><path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2"/><rect x="5" y="11" width="14" height="10" rx="1.5" fill="currentColor"/><path d="M8 14.5h8M8 17.5h8" stroke="#0b1014" stroke-width="1.3"/></svg>';
  const cards = RS.nodes.map(n => { const p = pos(n), done = researched(n.id), ok = !done && avail(n), w = n.unlocks && WDm.WEAPONS[n.unlocks];
    const users = n.unlocks ? D.units.filter(t => t.def && t.def.slots.some(sl => (sl.options || []).includes(n.unlocks))).map(t => t.name.split(' ')[0]) : [];
    return `<button class="rn${done ? ' done' : ok ? '' : ' locked'}${rsel.has(n.id) ? ' sel' : ''}" data-rn="${n.id}" style="left:${p.x}px;top:${p.y}px;width:${cw}px;height:${ch}px" title="${esc(n.desc || (w ? wTraits(w) : ''))}">
      <b>${esc(nodeName(n))}</b>
      ${done ? '<span class="rk">✓ Researched</span>' : ok ? `<span class="rimg">${w ? w.traits.guard ? `Shield arm<br>${w.traits.guard}% less damage from the front` : `${w.shots > 1 ? w.shots + '×' : ''}${w.dmg} dmg · pen ${w.pen}<br>${w.range[1]} m${Object.keys(w.traits).length ? ' · ' + esc(wTraits(w)) : ''}` : esc(n.desc)}</span>` : lock}
      <small>${n.doctrine ? 'Doctrine' : esc(users.slice(0, 3).join(', '))}</small><i class="rc${!done && n.cost > C.rp ? ' bad' : ''}">${done ? '' : n.cost + ' RP'}</i></button>`; }).join('');
  $('camp').innerHTML = `<div class="panel rtree"><div class="rhead"><b>Research tree · Walker weapons</b><span>${C.rp} research points · earn ${RS.points.win} per victory, ${RS.points.loss} per defeat</span><button class="btn" data-c="galaxy" aria-label="Close">✕</button></div>
    ${banner ? `<div class="banner">${banner}</div>` : ''}
    <div class="rwrap"><div class="rgrid" style="width:${24 * 2 + cols * cw + (cols - 1) * gx}px;height:${24 * 2 + rows * ch + (rows - 1) * gy}px"><svg class="rlines">${lines}</svg>${cards}</div></div>
    <div class="rfoot"><button class="btn" data-c="runsel" ${rsel.size ? '' : 'disabled'}>Unselect all</button><span>Cost: <b class="${cost > C.rp ? 'bad' : ''}">${cost}</b> / ${C.rp} RP</span><button class="btn primary" data-c="rgo" ${rsel.size && cost <= C.rp ? '' : 'disabled'}>Research selected</button></div></div>`;
  $('camp').hidden = false;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-rn]'); if (!b || !C) return;
  const n = rnode(b.dataset.rn); if (researched(n.id)) return;
  if (rsel.has(n.id)) { // unselect it and anything that relied on it
    const drop = id => { rsel.delete(id); RS.nodes.filter(x => x.req.includes(id) && rsel.has(x.id)).forEach(x => drop(x.id)); }; drop(n.id);
  } else if (n.req.every(r => researched(r) || rsel.has(r))) rsel.add(n.id);
  banner = ''; showResearch();
});
// ---------- loadout menu (opens when a walker is bought, or to refit a Colossus) ----------
let lo = null;
// named build patterns from weapons.js: one click sets every slot
const patsOf = t => (WDm.PATTERNS || {})[t.id] || [];
function patCheck(t, p) {
  const fit = { ...defaultFit(t), ...p.fit };
  for (const sl of t.def.slots) { const w = fit[sl.id]; if (!w || w === sl.fit) continue; const o = slotChoices(t, sl, fit).find(x => x.id === w); if (!o) return { fit, why: 'Not available on this walker' }; if (!o.ok) return { fit, why: o.why }; }
  const pr = fitProblem(t, fit); return { fit, why: pr ? 'Needs Matched pair' : '' };
}
function patRow(t, fit) {
  const ps = patsOf(t); if (!ps.length) return '';
  const same = f => t.def.slots.every(sl => (f[sl.id] || null) === (fit[sl.id] || null));
  return `<div class="lopat"><h4>Build patterns</h4><div class="lopats">${ps.map((p, i) => { const c = patCheck(t, p);
    return `<button class="lop${same(c.fit) ? ' sel' : ''}${c.why ? ' locked' : ''}" data-lo="pat" data-i="${i}" ${c.why ? 'disabled' : ''} title="${esc(p.desc)}"><b>${esc(p.name)}</b><small>${c.why ? '🔒 ' + esc(c.why) : esc(p.desc)}</small></button>`; }).join('')}</div></div>`;
}
function openLoadout(t, opts) { lo = { t, fit: { ...defaultFit(t), ...(opts.fit || {}) }, ...opts }; renderLoadout(); }
function renderLoadout() {
  const { t, fit } = lo, prob = fitProblem(t, fit), f = fleet(C.selF);
  const L = f ? { ...shipLiv(f), pat: 'plain', seed: 1 } : {};
  const pv = window.Sprites ? `<img class="lopv" alt="" src="${Sprites.url(t.cls, L.p || '#3d6fb0', { ...L, fit })}">` : '';
  $('dlg').innerHTML = `<div class="panel lo"><div class="rhead"><b>${esc(lo.title || 'Configure ' + t.name)}</b><span>${t.def.refit ? 'This walker can be refitted later, out of combat.' : 'The loadout is fixed once the walker is bought.'}</span><button class="btn" data-lo="cancel" aria-label="Close">✕</button></div>
    ${patRow(t, fit)}<div class="lobody"><div class="loslots">${t.def.slots.map(sl => { const ch = slotChoices(t, sl, fit);
      return `<div class="los"><h4>${esc(sl.name)}${sl.needs && !researched(sl.needs) ? ' <span class="dim">· locked</span>' : ''}</h4><div class="loopts">${sl.fit ? '' : `<button class="loo${!fit[sl.id] ? ' sel' : ''}" data-lo="pick" data-slot="${sl.id}" data-w="" ${sl.needs && !researched(sl.needs) ? 'disabled' : ''}><b>Empty</b><small>No shoulder weapon</small></button>`}${ch.map(o => { const w = WDm.WEAPONS[o.id];
        return `<button class="loo${fit[sl.id] === o.id ? ' sel' : ''}${o.ok ? '' : ' locked'}" data-lo="pick" data-slot="${sl.id}" data-w="${o.id}" ${o.ok ? '' : 'disabled'} title="${esc(wTraits(w))}"><b>${esc(w.name)}</b><small>${o.ok ? w.traits.guard ? `Shield arm: ${w.traits.guard}% less damage from the front` : `${w.shots > 1 ? w.shots + '×' : ''}${w.dmg} dmg · pen ${w.pen} · ${w.range[1]} m${w.heat ? ' · heat ' + w.heat : ''}${Object.keys(w.traits).length ? '<br>' + esc(wTraits(w)) : ''}` : '🔒 ' + esc(o.why)}</small></button>`; }).join('')}</div></div>`; }).join('')}</div>
      <div class="loside">${pv}<p class="dim" style="margin:6px 0 0;font-size:12px">${C.rp || 0} research points. Unlock more weapons in the research tree.</p></div></div>
    <div class="rfoot">${prob ? `<span class="bad">${prob}</span>` : '<span></span>'}<span><button class="btn" data-lo="cancel">Cancel</button> <button class="btn primary" data-lo="ok" ${prob ? 'disabled' : ''}>${esc(lo.okLabel || 'Confirm')}</button></span></div></div>`;
  $('dlg').hidden = false;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-lo]'); if (!b || !lo) return;
  const d = b.dataset;
  if (d.lo === 'cancel') { lo = null; $('dlg').hidden = true; return; }
  if (d.lo === 'pick') { lo.fit[d.slot] = d.w || null; return renderLoadout(); }
  if (d.lo === 'pat') { const c = patCheck(lo.t, patsOf(lo.t)[+d.i]); if (!c.why) lo.fit = { ...lo.fit, ...c.fit }; return renderLoadout(); }
  if (d.lo === 'ok') { const done = lo.onOk, fit = { ...lo.fit }; lo = null; $('dlg').hidden = true; done(fit); }
});
const swatch = L => L ? `<span class="sws" title="Livery">${[L.p, L.s, L.t].map(c => `<i style="background:${c}"></i>`).join('')}</span>` : '';
const PATNAME = { plain: 'Plain', stripe: 'Stripe', chevron: 'Chevrons', quarter: 'Quartered', check: 'Checks', hazard: 'Hazard bands', splinter: 'Splinter camo', band: 'Centre band' };
const aboard = id => C.units.filter(u => u.ship != null && u.ship == id);
const reserveAt = pid => C.units.filter(u => u.ship == null && u.at === pid);
// planet panel: list the reserve kept on this planet, and say whether it can keep one
function reserveBox(pn) {
  const rs = reserveAt(pn.id), ok = depotOK(pn.id);
  const note = ok ? '<span class="good">Reserve depot: units can be recruited and kept here.</span>'
    : pn.own === 'player' ? '<span class="dim">No reserve depot. Only your Home World and forge worlds you hold can keep a reserve.</span>'
    : '<span class="dim">No reserve depot. Take it first' + (pn.trait === 'forge' ? ', then units can be kept here.' : '; only your Home World and forge worlds can keep a reserve.') + '</span>';
  if (!rs.length) return `<div class="rbox"><b>Reserve</b> · none here<br>${note}</div>`;
  const cmd = rs.reduce((a, u) => a + (T[u.type] ? T[u.type].cmd : 0), 0);
  const rows = rs.map(u => { const t = T[u.type]; if (!t) return ''; const hp = t.stats.men ? Math.max(1, Math.ceil(u.hp * t.stats.men)) + ' men' : Math.round(u.hp * 100) + '%';
    return `<div class="rrow" title="${esc(t.name)}"><span class="pt">${A.portrait(t, 'player', paintOf(u))}</span><span class="nm">${u.relic ? '<span class="rel">RELIC</span> ' : ''}${esc(t.name)}</span><span class="hb"><i style="width:${u.hp * 100}%"></i></span><span class="ft">${hp} ${'▲'.repeat(vet(u.kills))}</span></div>`; }).join('');
  return `<div class="rbox"><b>Reserve</b> · ${rs.length} unit${rs.length > 1 ? 's' : ''} · ⌘${cmd}<br>${note}<div class="rlist">${rows}</div></div>`;
}
const enemyAt = id => C.efleets.find(f => f.at === id && !f.gone);
const inCombat = f => C.pending.some(p => p.at === f.at);
// recruiting at a forge world you hold costs half
const forgeHere = () => { const f = C && fleet(C.selF); return !!f && C.nodes[f.at].trait === 'forge' && C.nodes[f.at].own === 'player'; };
const buyPrice = t => { const f = C && fleet(C.selF); return Math.round(price(t) * (forgeHere() ? .5 : 1) * (f && upOn(f.at, 'forgew') ? .75 : 1) * (t.cls === 'infantry' && upHeld('hive').length ? .6 : 1)); };
// reserves can only be kept at your Home World or a forge world you hold
const depotOK = id => id != null && C.nodes[id] && C.nodes[id].own === 'player' && (id === 0 || C.nodes[id].trait === 'forge' || upOn(id, 'forgew'));
// resupply (repairs and replacements) costs half again at a forge world you hold
const resupTo = u => { const f = C && fleet(C.selF); return Math.max(u.hp, titanCap(u, f ? f.at : null)); };
const resup = u => Math.round((resupTo(u) - u.hp) * price(T[u.type]) * .5 * (forgeHere() ? .5 : 1));
function step(from, goal) {
  const prev = { [from]: null }, q = [from];
  while (q.length) { const c = q.shift(); if (goal(c)) { let s = c; while (prev[s] != null && prev[s] !== from) s = prev[s]; return s === from ? null : s; } for (const n of nbrs(c)) if (!(n in prev)) { prev[n] = c; q.push(n); } }
  return null;
}
function flash(m) { banner = m; }

// ---------- galaxy screen ----------
let mapPick = null; // selected planet id
function galaxySVG() {
  GW = C.gw || 1600; GH = C.gh || 1000; const cl = COLS(), sf = fleet(C.selF), r = rng(9), k = GW / 1600;
  if (!vb) fitView(true);
  let o = `<svg id="gsvg" viewBox="${vb.x} ${vb.y} ${vb.w} ${vb.h}" preserveAspectRatio="xMidYMid meet"><defs><radialGradient id="gx"><stop offset="0" stop-color="#3a3350" stop-opacity=".55"/><stop offset=".5" stop-color="#1b2740" stop-opacity=".35"/><stop offset="1" stop-color="#05080f" stop-opacity="0"/></radialGradient></defs>
    <rect width="${GW}" height="${GH}" fill="#05080f"/><ellipse cx="${GW / 2}" cy="${GH / 2}" rx="${GW * .52}" ry="${GH * .5}" fill="url(#gx)"/>`;
  for (let i = 0; i < 900 * k; i++) { const arm = i % 2, t = r() * 9, rad = (30 + t * 75) * k, a = t * .9 + arm * 3.14 + (r() - .5) * .6; o += `<circle cx="${(GW / 2 + Math.cos(a) * rad * 1.5).toFixed(0)}" cy="${(GH / 2 + Math.sin(a) * rad * .75).toFixed(0)}" r="${(r() * 1.4 + .3).toFixed(1)}" fill="#cfd8ff" opacity="${(r() * .5).toFixed(2)}"/>`; }
  for (let i = 0; i < 300 * k * k; i++) o += `<circle cx="${(r() * GW).toFixed(0)}" cy="${(r() * GH).toFixed(0)}" r=".8" fill="#fff" opacity="${(r() * .5).toFixed(2)}"/>`;
  const reach = movers().length && !C.done ? new Set(nbrs(sf.at)) : new Set();
  for (const [a, b] of C.links) { const A1 = C.nodes[a], B = C.nodes[b], hot = sf && (a === sf.at || b === sf.at) && reach.size; o += `<line x1="${A1.x}" y1="${A1.y}" x2="${B.x}" y2="${B.y}" stroke="${hot ? '#f0c75e' : '#7fa6c8'}" stroke-opacity="${hot ? .9 : .28}" stroke-width="${hot ? 3 : 2}" stroke-dasharray="${hot ? '' : '8 7'}"/>`; }
  for (const n of C.nodes) {
    const ring = n.own === 'player' ? cl.p : n.own === 'enemy' ? efCol(efOf(n)) : '#8d99a3', pr = n.size, go = reach.has(n.id), fight = C.pending.some(p => p.at === n.id);
    o += `<g class="node${go ? ' go' : ''}" data-planet="${n.id}" transform="translate(${n.x.toFixed(0)} ${n.y.toFixed(0)})"><title>${esc(n.name)}</title>`;
    if (go) o += `<circle r="${pr + 13}" fill="#f0c75e" fill-opacity=".08" stroke="#f0c75e" stroke-dasharray="5 4" stroke-width="2"/>`;
    if (mapPick === n.id) o += `<circle r="${pr + 9}" fill="none" stroke="#fff" stroke-width="1.5"/>`;
    if (fight) o += `<circle r="${pr + 18}" fill="none" stroke="${cl.e}" stroke-width="3" stroke-dasharray="3 4"><animate attributeName="r" values="${pr + 14};${pr + 22};${pr + 14}" dur="1.4s" repeatCount="indefinite"/></circle>`;
    o += `<circle r="${pr + 3.5}" fill="none" stroke="${ring}" stroke-width="3"/><circle r="${pr}" fill="${PLANET[n.id % PLANET.length]}"/><circle r="${pr}" cx="${-pr * .4}" cy="${-pr * .4}" fill="#000" fill-opacity=".35"/><path d="M${-pr * .7} ${pr * .15}q${pr * .6} ${-pr * .45} ${pr * 1.3} ${-pr * .12}" stroke="#fff" stroke-opacity=".25" fill="none"/>`;
    if (n.hq) o += `<text y="5" text-anchor="middle" fill="#fff" font-family="Chakra Petch" font-weight="700" font-size="13">HQ</text>`;
    if (n.up) { const u = UPG[n.up], bx = -pr * .8 - 6, by = -pr * .8 - 6; o += `<g transform="translate(${bx.toFixed(0)} ${by.toFixed(0)})" opacity="${n.upT || n.own !== 'player' ? .45 : 1}"><title>${esc(u.name)}${n.upT ? ' (building)' : n.own !== 'player' ? ' (not yours: inactive)' : ''}</title><rect x="-10" y="-10" width="20" height="20" rx="3" fill="#0b1014" stroke="${u.c}" stroke-width="2"/><text y="5" text-anchor="middle" fill="${u.c}" font-size="13">${u.g}</text></g>`; }
    if (n.trait) { const tr = TRAITS[n.trait], bx = pr * .8 + 6, by = -pr * .8 - 6; o += `<g transform="translate(${bx.toFixed(0)} ${by.toFixed(0)})"><path d="M0 -11L10 -5.5V5.5L0 11L-10 5.5V-5.5Z" fill="#0b1014" stroke="${tr.c}" stroke-width="2"/><text y="4.5" text-anchor="middle" fill="${tr.c}" font-family="Chakra Petch" font-weight="700" font-size="13">${tr.g}</text></g>`; }
    o += `<text y="${pr + 24}" text-anchor="middle" fill="#dfe6eb" fill-opacity=".9" font-family="Chakra Petch" font-size="19" paint-order="stroke" stroke="#05080f" stroke-width="4">${esc(n.name)}</text></g>`;
  }
  const ship = (x, y, c, on, label, tag) => `<g transform="translate(${x} ${y})" ${tag}><path d="M14 0L-9 -8L-4 0L-9 8Z" fill="${c}" stroke="${on ? '#fff' : '#05080f'}" stroke-width="${on ? 2.5 : 1.5}"/>${label}</g>`;
  const byP = {};
  C.fleets.forEach(f => (byP[f.at] = byP[f.at] || []).push(f));
  // one marker per fleet, with its ship count
  for (const at in byP) { const fls = [...new Set(byP[at].map(s => s.fl))].map(id => (C.flts || []).find(x => x.id === id)).filter(Boolean);
    fls.forEach((fl, i) => { const n = C.nodes[at], ss = shipsIn(fl), mv = Math.min(...ss.map(s => s.moves)), on = ss.some(s => grp().includes(s)); o += ship(n.x - n.size - 22, n.y - 16 + i * 22, mv ? cl.p : '#6d7a85', on, `<text x="-14" y="4" text-anchor="end" fill="${mv ? cl.p : '#8796a3'}" font-family="Chakra Petch" font-size="16" font-weight="600" paint-order="stroke" stroke="#05080f" stroke-width="3">${esc(fl.name)}${ss.length > 1 ? ' · ' + ss.length + ' ships' : ''}</text>`, `class="fl" data-fleet="${ss[0].id}" style="cursor:pointer"`); }); }
  C.efleets.forEach(f => { const n = C.nodes[f.at]; o += ship(n.x + n.size + 22, n.y - 10, efCol(efOf(f)), false, `<text x="14" y="18" fill="${efCol(efOf(f))}" font-family="Chakra Petch" font-size="15" paint-order="stroke" stroke="#05080f" stroke-width="3">${efSize(f)}${(f.ships || 1) > 1 ? ' · ' + f.ships + ' ships' : ''}</text>`, '').replace('M14 0L-9 -8L-4 0L-9 8Z', 'M-14 0L9 -8L4 0L9 8Z'); });
  // plotted courses: your ships' routes as a dotted line in your colour, ending in a ring
  C.fleets.forEach(f => { if (!f.route || !f.route.length) return; const pts = [f.at, ...f.route].map(id => C.nodes[id]), e = pts[pts.length - 1];
    o += `<g pointer-events="none"><polyline points="${pts.map(n => n.x.toFixed(0) + ',' + n.y.toFixed(0)).join(' ')}" fill="none" stroke="${cl.p}" stroke-width="3" stroke-dasharray="2 7" stroke-linecap="round" opacity=".9"/><circle cx="${e.x.toFixed(0)}" cy="${e.y.toFixed(0)}" r="${e.size + 15}" fill="none" stroke="${cl.p}" stroke-width="2" stroke-dasharray="4 4"/></g>`; });
  // Sensor Worlds: dashed arrows show where nearby enemy fleets will likely move next
  C.efleets.forEach(f => { if (!sensed(f.at)) return; const nx = efNext(f); if (nx == null) return; const a = C.nodes[f.at], b = C.nodes[nx], L = Math.hypot(b.x - a.x, b.y - a.y) || 1, ux = (b.x - a.x) / L, uy = (b.y - a.y) / L, x1 = a.x + ux * (a.size + 10), y1 = a.y + uy * (a.size + 10), x2 = b.x - ux * (b.size + 16), y2 = b.y - uy * (b.size + 16), c = efCol(efOf(f));
    o += `<g pointer-events="none"><line x1="${x1.toFixed(0)}" y1="${y1.toFixed(0)}" x2="${x2.toFixed(0)}" y2="${y2.toFixed(0)}" stroke="${c}" stroke-width="3" stroke-dasharray="8 6" opacity=".85"/><path d="M${x2.toFixed(0)} ${y2.toFixed(0)}l${(-ux * 14 - uy * 8).toFixed(1)} ${(-uy * 14 + ux * 8).toFixed(1)}l${(uy * 16).toFixed(1)} ${(-ux * 16).toFixed(1)}Z" fill="${c}"/></g>`; });
  return o + '</svg>';
}
const idNames = ids => { const g = {}; ids.forEach(id => T[id] && (g[T[id].name] = (g[T[id].name] || 0) + 1)); return Object.entries(g).map(([k, v]) => `${v > 1 ? v + '× ' : ''}${esc(k)}`).join(', '); };
// enemy fleet strength: exact inside Sensor World range, otherwise only a rough estimate
const efSize = f => sensed(f.at) ? `${f.units.length} units` : `~${Math.max(5, Math.round(f.units.length / 5) * 5)} units`;
// what an enemy fleet will go for: any planet its faction doesn't hold, or one your ships or reserves sit on
const efGoal = e => id => C.nodes[id].own !== 'enemy' || efOf(C.nodes[id]) !== efOf(e) || C.fleets.some(f => f.at === id) || reserveAt(id).length > 0;
// planet panel: the upgrade in place, or the choice of upgrades for a planet you hold
function upBox(n) {
  if (n.up) { const u = UPG[n.up]; return `<p class="trait" style="border-color:${u.c}"><b style="color:${u.c}">Upgrade: ${esc(u.name)}</b><br>${esc(u.desc)}<br>${n.upT ? `<span class="dim">Under construction: ready in ${n.upT} turn${n.upT > 1 ? 's' : ''}.</span>` : n.own === 'player' ? '<span class="good">Active for you.</span>' : '<span class="bad">Inactive while the enemy holds it. Retake the planet to use it.</span>'}${n.own === 'player' && !n.upT ? ` <button class="btn mini" data-c="upgclear" title="Tear it down to build a different upgrade">Replace</button>` : ''}</p>`; }
  if (n.own !== 'player') return '';
  const busy = C.pending.some(p => p.at === n.id) || eTotal(n) > 0;
  return `<div class="upg"><b>Planet upgrade</b> <span class="dim">one per planet${busy ? '; not while fighting here' : ''}</span>${Object.entries(UPG).map(([k, u]) => `<button class="btn" data-c="upg" data-to="${k}" ${!busy && C.supply >= u.cost ? '' : 'disabled'} title="${esc(u.desc)}"><span style="color:${u.c}">${u.g}</span> ${esc(u.name)} <small>${u.cost} · ${u.turns} turns</small></button>`).join('')}</div>`;
}
function showGalaxy() {
  migrate(C); normFleets();
  $('front').hidden = true; $('camp').hidden = false; $('dlg').hidden = true;
  const own = C.nodes.filter(n => n.own === 'player').length, sf = fleet(C.selF) || C.fleets[0];
  if (sf) C.selF = sf.id;
  const pend = C.pending[0], pn = mapPick != null ? C.nodes[mapPick] : null;
  const pips = f => Array.from({ length: Math.max(f.moves, CP.fleetMoves + held('relay').length) }, (_, i) => `<i class="${i < f.moves ? 'on' : ''}"></i>`).join('');
  const pf = pn ? C.fleets.filter(f => f.at === pn.id) : [], pe = pn && enemyAt(pn.id);
  $('camp').innerHTML = `
  <div class="panel ctop gtop"><div><b>Turn ${C.turn}</b><small>${esc(C.name)}</small></div>
    <div class="gstat"><span>Supply <b>${C.supply}</b></span><span>Planets <b>${own} / ${C.nodes.length}</b></span><span>Battles <b class="good">${C.won}</b> / <b class="bad">${C.lost}</b></span>${Object.keys(TRAITS).filter(k => held(k).length).map(k => `<span class="hold" title="${esc(TRAITS[k].name)}: ${esc(TRAITS[k].you)}" style="color:${TRAITS[k].c}">${TRAITS[k].g}${held(k).length > 1 ? '×' + held(k).length : ''}</span>`).join('')}</div>
    <div class="gbtns"><button class="btn" data-c="research">Research · ${C.rp ?? RS.points.start} RP</button><button class="btn" data-c="menu">Save and exit</button><button class="btn primary" data-c="endturn" ${pend || C.done ? 'disabled' : ''}>End turn</button></div></div>
  ${pend ? `<div class="banner fightbar"><span><b class="bad">Ground battle on ${esc(C.nodes[pend.at].name)}${pend.sec != null && C.nodes[pend.at].sec ? ', ' + esc(C.nodes[pend.at].sec[pend.sec].name) : ''}.</b> ${pend.attack ? 'Your attack is ready.' : C.noWaves ? 'Enemy troops are attacking your sector.' : 'Enemy troops are attacking your sector in waves. Dig in before the first one lands.'} ${C.pending.length > 1 ? C.pending.length + ' battles waiting. ' : ''}Battles must be fought or called off before the turn ends.</span><button class="btn primary" data-c="fight">Open planet</button></div>` : banner ? `<div class="banner">${banner}</div>` : ''}
  <div class="gmain">
    <aside class="panel gside">
      <h3>Fleets <span>${(C.flts || []).length} fleets · ${C.fleets.length} / ${CP.maxShips} ships</span></h3>
      <div class="flist">${(C.flts || []).map(fl => { const ss = shipsIn(fl); if (!ss.length) return ''; const lead = ss[0], all = ss.flatMap(s => aboard(s.id)), mv = Math.min(...ss.map(s => s.moves)), on = ss.some(s => grp().includes(s)), rt = ss.find(s => s.route);
        return `<div class="fleetbox${on ? ' sel' : ''}"><button class="fhead" data-fleet="${lead.id}" title="Select the fleet. Shift-click to add it to the selection and move several fleets together."><b>${esc(fl.name)}</b><span>${esc(C.nodes[lead.at].name)} · ${ss.length} ship${ss.length > 1 ? 's' : ''} · ${all.length} units · ⌘${cmdOf(all)} / ${ss.reduce((a, s) => a + capOf(s), 0)}${ss.some(inCombat) ? ' · <span class="bad">in combat</span>' : mv ? '' : ' · exhausted'}${rt ? ` · <span style="color:#f0c75e">to ${esc(C.nodes[rt.route[rt.route.length - 1]].name)}${etaOf(rt) ? ', ' + etaOf(rt) + ' more turn' + (etaOf(rt) > 1 ? 's' : '') : ''}</span>` : ''}</span><span class="pips">${pips({ moves: mv })}</span></button>
          <div class="fmix"><span>${fMix(ss)}</span><button class="fexp" data-fexp="${fl.id}" title="${fOpen.has(fl.id) ? 'Hide the ship list' : 'Show every ship in this fleet'}">${fOpen.has(fl.id) ? 'Collapse ▴' : 'Expand ▾'}</button></div>
          ${!fOpen.has(fl.id) ? '' : ss.map(f => { const u = aboard(f.id); return `<button class="fcard${C.selF === f.id ? ' sel' : ''}" data-fleet="${f.id}" title="Select this ship (Manage forces works on it). Double-click to centre on it."><b>${esc(f.name)} ${swatch(shipLiv(f))}</b>${legTag(f)}<span>${esc(clsOf(f).name)}</span><small>${u.length} units · ${cmdOf(u)} / ${capOf(f)} cmd</small></button>`; }).join('')}</div>`; }).join('') || '<p class="dim">No ships left.</p>'}</div>
      <p class="dim" style="margin:0">${grp().length > 1 ? `${grp().length} ships selected. ${movers().length} can move together from ${esc(C.nodes[sf.at].name)}.` : 'Click a fleet to select it; click a ship inside it to manage that ship. Shift-click fleets to move several together.'}</p>
      <div class="acts"><button class="btn" data-c="fmerge" ${sf && new Set(C.fleets.filter(f => f.at === sf.at).map(f => f.fl)).size > 1 && !C.fleets.some(f => f.at === sf.at && inCombat(f)) ? '' : 'disabled'} title="Every fleet at this planet joins the selected fleet">Merge fleets here</button><button class="btn" data-c="fsplit" ${sf && fltOf(sf) && shipsIn(fltOf(sf)).length > 1 ? '' : 'disabled'} title="The selected ship leaves its fleet and forms a new one">Detach ship</button><button class="btn" data-c="manage" ${sf ? '' : 'disabled'}>Manage forces</button>${grp().some(f => f.route) ? '<button class="btn" data-c="unroute">Cancel course</button>' : ''}<button class="btn" data-c="commission" ${C.fleets.length < CP.maxShips && C.supply >= Math.min(...Object.keys(CP.shipClasses).map(shipCost)) && shipYards().length ? '' : 'disabled'} title="New ship at your Home World, or at a shipyard you hold (select the shipyard first)">Commission ship…</button></div>
      <div class="pinfo">${pn ? `<h3>${esc(pn.name)}</h3><p>${pn.own === 'player' ? 'Held by you' : pn.own === 'enemy' ? `<span style="color:${efCol(efOf(pn))}">Held by ${esc(foeFac(efOf(pn)).name)}</span>` : 'Unclaimed'} · ${'★'.repeat(pn.stars)}${'☆'.repeat(3 - pn.stars)}${pn.hq ? ' · capital' : ''} · ${{ desert: 'Desert', urban: 'Urban', forest: 'Forest' }[planetMap(pn).biome]} world${(pn.ruins || []).length ? `, ${pn.ruins.length} ruins from earlier fighting` : ''}${(pn.wrecks || []).length ? `, ${pn.wrecks.length} wrecks on the field` : ''}${pn.trait === 'forge' && pn.found ? ` · forge vaults searched` : ''}</p>${onGround(pn.id).length || eTotal(pn) ? `<p>${contested(pn) ? `<span class="bad">Contested:</span> you hold ${secCount(pn, 'player')} of ${pn.sec.length} sectors. ` : ''}Troops on the ground: yours <b>${onGround(pn.id).length}</b>, enemy <b class="bad">${eTotal(pn)}</b>.</p>` : ''}<button class="btn" data-c="ground" ${orbit(pn.id).length || onGround(pn.id).length ? '' : 'disabled'} title="Land, march and fight on this planet's sectors">Planet surface</button>${sf && sf.at !== pn.id && !nbrs(sf.at).includes(pn.id) && pathTo(sf.at, pn.id) ? ` <button class="btn" data-c="route" title="The selected ships fly here over the next turns, using their jumps each turn. They stop early where enemy forces block the way.">Plot course here (${pathTo(sf.at, pn.id).length} jumps)</button>` : ''}${pn.trait ? `<p class="trait" style="border-color:${TRAITS[pn.trait].c}"><b style="color:${TRAITS[pn.trait].c}">${TRAITS[pn.trait].name}</b><br>Held by you: ${TRAITS[pn.trait].you}<br><span class="dim">Held by the enemy: ${TRAITS[pn.trait].foe}</span>${pn.own !== 'neutral' ? `<br>${pn.own === 'player' ? '<span class="good">Active for you.</span>' : '<span class="bad">Active for the enemy.</span>'}` : ''}</p>` : ''}${upBox(pn)}<p>${pf.length ? 'Your ships: ' + pf.map(f => esc(f.name)).join(', ') : 'No ships of yours here.'}</p>${reserveBox(pn)}<p>${pe ? `<span style="color:${efCol(efOf(pe))}">${esc(foeFac(efOf(pe)).name)} fleet: ${efSize(pe)} on ${pe.ships || 1} ship${(pe.ships || 1) > 1 ? 's' : ''}</span>${sensed(pe.at) ? `<br><span class="dim">Sensor World scan: ${idNames(pe.units)}.${efDest(pe) != null ? ` Making for ${esc(C.nodes[efDest(pe)].name)}${efNext(pe) !== efDest(pe) ? `, next jump ${esc(C.nodes[efNext(pe)].name)}` : ''}.` : ''}</span>` : ''}` : 'No enemy fleet.'}</p>` : `<p class="dim">Select a ship, then click a planet with a gold ring to move it. Each ship has ${CP.fleetMoves} jumps a turn. Enemy troops on a planet are fought sector by sector: open its Planet surface to land and march.</p>`}</div>
    </aside>
    <div class="panel gmap">${galaxySVG()}<div class="zoom"><button class="btn" data-z="in" aria-label="Zoom in">+</button><button class="btn" data-z="out" aria-label="Zoom out">−</button><button class="btn" data-z="fit">Fit</button><button class="btn" data-z="home">Ships</button></div></div>
  </div>`;
}
function grp() { const g = (C.group || [C.selF]).map(fleet).filter(Boolean); return g.length ? g : C.fleets.slice(0, 1); }
function movers() { const sf = fleet(C.selF); if (!sf) return []; const g = grp().filter(f => f.at === sf.at); return g.length && g.every(f => f.moves > 0 && !inCombat(f)) ? g : []; }
// one jump for a group of ships: shared by clicks and by plotted courses. Returns what happened.
function jump(ms, to) {
  const n = C.nodes[to], names = ms.map(f => esc(f.name)).join(', '); let m;
  ms.forEach(f => { f.from = f.at; f.at = to; f.moves--; });
  if (enemyAt(to)) { const e = enemyAt(to), k = e.units.length; garrison(n, e); m = `<b class="bad">${names}: ${k} enemy troops dug in on ${esc(n.name)}.</b> Open the planet surface to land your troops and take it sector by sector.`; }
  else if (eTotal(n)) m = `${names} reached ${esc(n.name)}. ${eTotal(n)} enemy troops hold ground there: open the planet surface to land.`;
  else if (n.own !== 'player') { n.own = 'player'; m = `${names} took ${esc(n.name)}.` + searchForge(n); capTaken(n, x => m += ' ' + x); }
  else m = `${names} moved to ${esc(n.name)}.`;
  return m;
}
function moveGroup(to) {
  const ms = movers(); if (!ms.length || !nbrs(ms[0].at).includes(to) || C.done) return;
  ms.forEach(f => f.route = null);
  flash(jump(ms, to)); mapPick = to; save(); showGalaxy();
}
// ---------- plotted courses: pick any planet and the ships fly there over the next turns ----------
// A course stops early at a planet with enemy troops or an enemy fleet (a blockade), or if the way is cut.
function pathTo(a, b) {
  const prev = { [a]: null }, q = [a];
  while (q.length) { const c = q.shift(); if (c === b) break; for (const x of nbrs(c)) if (!(x in prev)) { prev[x] = c; q.push(x); } }
  if (!(b in prev) || a === b) return null; const p = []; for (let c = b; c !== a; c = prev[c]) p.unshift(c); return p;
}
const blockade = id => !!enemyAt(id) || eTotal(C.nodes[id]) > 0;
function followRoutes(msg, only) {
  for (const f of only || C.fleets) {
    while (f.route && f.route.length && f.moves > 0 && !inCombat(f) && !C.done) {
      const nx = f.route[0]; if (!nbrs(f.at).includes(nx)) { f.route = null; break; }
      // ships in the same group on the same course move together
      const mates = C.fleets.filter(o => o.at === f.at && o.moves > 0 && o.route && o.route.join() === f.route.join());
      msg.push(jump(mates, nx)); mates.forEach(o => o.route.shift());
      if (blockade(nx)) { mates.forEach(o => { if (o.route && o.route.length) msg.push(`<span class="bad">${esc(o.name)} stopped at ${esc(C.nodes[nx].name)}: enemy forces block the way.</span>`); o.route = null; }); break; }
    }
    if (f.route && !f.route.length) { f.route = null; }
  }
}
const etaOf = f => f.route ? Math.max(0, Math.ceil((f.route.length - f.moves) / (CP.fleetMoves + held('relay').length))) : 0;
// enemy fleets: each picks an objective it can reach, weighing distance against how much it wants the planet
// (yours over unclaimed, upgraded and trait worlds, rival capitals) and how many of your ships guard it
function efDest(e) {
  const goal = efGoal(e);
  if (e.dest != null && goal(e.dest) && e.dest !== e.at && pathTo(e.at, e.dest)) return e.dest;
  const d = jumpsFrom(e.at, 10); let best = null, bs = 1e9;
  for (const id in d) { const n = C.nodes[id]; if (+id === e.at || !goal(+id)) continue;
    const sc = d[id] - (n.own === 'player' ? .5 : 0) - (n.up ? 1 : 0) - (n.trait ? .5 : 0) - (n.hq === 'enemy' ? 1.5 : 0) + C.fleets.filter(f => f.at === +id).length * .8 + (isSw(efOf(e)) && n.own === 'neutral' ? -.5 : 0);
    if (sc < bs) { bs = sc; best = +id; } }
  e.dest = best; return best;
}
function efNext(e) { const t = efDest(e); if (t == null) return null; const p = pathTo(e.at, t); return p ? p[0] : null; }
// a steady pace: 1.2 jumps a turn on average (the swarm 0.9), faster on harder settings and with lane relays
function efJumps(e) { e.prog = (e.prog || 0) + (isSw(efOf(e)) ? .9 : 1.2) + .1 * C.diff + .5 * held('relay', 'enemy').length; const j = Math.floor(e.prog); e.prog -= j; return j; }
// the swarm strips what it takes: upgrades are destroyed, the world loses a star, and taking a held world feeds its fleet
function devour(n, e, msg) {
  if (!isSw(efOf(e))) return;
  const had = n.up; delete n.up; delete n.upT; n.stars = Math.max(1, (n.stars || 1) - 1);
  if (n.own !== 'neutral') e.units.push(...efleet(4, 0, Math.random, true));
  if (n.own === 'player' || had || nbrs(n.id).some(j => C.nodes[j].own === 'player')) msg.push(`<b class="bad">The Gnawing Tide is devouring ${esc(n.name)}${had ? `: its ${esc(UPG[had].name)} is gone` : ''}.</b>`);
}
// ---------- map zoom and pan ----------
let vb = null, drag = null, dragged = false;
function fitView(home) {
  if (home && C) { const h = fleet(C.selF) ? C.nodes[fleet(C.selF).at] : C.nodes[0], w = Math.min(GW, 1700), hh = w * .62; vb = { x: Math.max(-160, Math.min(GW - w, h.x - w * .35)), y: Math.max(0, Math.min(GH - hh, h.y - hh / 2)), w, h: hh }; }
  else vb = { x: 0, y: 0, w: GW, h: GH };
}
function zoomAt(f, cx, cy) {
  const w = Math.max(500, Math.min(GW * 1.1, vb.w * f)), h = w * (vb.h / vb.w);
  vb = { x: cx - (cx - vb.x) * (w / vb.w), y: cy - (cy - vb.y) * (h / vb.h), w, h };
  const sv = $('gsvg'); if (sv) sv.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
}
function svgPt(e) { const sv = $('gsvg'), r = sv.getBoundingClientRect(), sc = Math.max(vb.w / r.width, vb.h / r.height), ox = (r.width * sc - vb.w) / 2, oy = (r.height * sc - vb.h) / 2; return { x: vb.x + (e.clientX - r.left) * sc - ox, y: vb.y + (e.clientY - r.top) * sc - oy, sc }; }
// double-click a ship (in the list or on the map) to jump the map to it
// (the list re-renders on each click, so the double click is detected by timing, not the browser's dblclick)
let lastFleetClick = { id: null, t: 0 };
function jumpToShip(id) {
  const f = fleet(id); if (!f) return;
  C.selF = f.id; const fl = fltOf(f); C.group = fl ? shipsIn(fl).map(s => s.id) : [f.id]; mapPick = f.at; fitView(true); zoomAt(.7, C.nodes[f.at].x, C.nodes[f.at].y); vb.x = C.nodes[f.at].x - vb.w / 2; vb.y = C.nodes[f.at].y - vb.h / 2; save(); showGalaxy();
}
document.addEventListener('wheel', e => { if (!e.target.closest || !e.target.closest('.gmap') || !$('gsvg')) return; e.preventDefault(); const p = svgPt(e); zoomAt(e.deltaY < 0 ? .85 : 1.18, p.x, p.y); }, { passive: false });
document.addEventListener('pointerdown', e => { if (e.button !== 0 || !e.target.closest || !e.target.closest('#gsvg')) return; drag = { x: e.clientX, y: e.clientY, vx: vb.x, vy: vb.y, sc: svgPt(e).sc }; dragged = false; });
document.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 5) dragged = true; if (dragged) { vb.x = drag.vx - dx * drag.sc; vb.y = drag.vy - dy * drag.sc; $('gsvg').setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`); } });
document.addEventListener('pointerup', () => { drag = null; });
// rival AI factions fight each other off-screen: the stronger side, with some luck, wins and takes losses in proportion
const strength = ids => cmdIds(ids) * (.75 + Math.random() * .5);
function bleed(ids, frac) { const k = Math.round(ids.length * Math.min(.9, frac)); ids.sort(() => Math.random() - .5).splice(0, k); }
function clash(a, b, n, log) {
  const sa = strength(a.units), sb = strength(b.units), win = sa >= sb ? a : b, lose = win === a ? b : a;
  bleed(win.units, Math.min(sa, sb) / Math.max(sa, sb) * .6); lose.units = []; lose.gone = true; log.push(n);
  return win === a;
}
function clashGround(e, n, log) {
  const g = Object.values(n.eg).flat(), se = strength(e.units), sg = strength(g) * 1.2; log.push(n);
  if (se > sg) { bleed(e.units, sg / se * .6); n.eg = {}; n.sec && n.sec.forEach(c => { if (!c.water) c.own = 'enemy'; }); return true; }
  for (const k in n.eg) bleed(n.eg[k], se / sg * .5); e.units = []; e.gone = true; return false;
}
function endTurn() {
  const msg = [], rivalLog = [];
  C.turn++;
  const income = 100 + 50 * C.nodes.filter(x => x.own === 'player').length + 150 * held('forge').length + 200 * upHeld('forgew').length + 120 * upHeld('hive').length; C.supply += income; msg.push(`Turn ${C.turn}: supply +${income}${held('forge').length || upHeld('forgew').length || upHeld('hive').length ? ' (forge and hive worlds included)' : ''}.`);
  // planet upgrades under construction; a planet lost mid-build stops the work
  C.nodes.forEach(n => { if (n.upT && n.own === 'player') { n.upT--; if (!n.upT) msg.push(`<b class="good">${esc(n.name)} is now a ${esc(UPG[n.up].name)}.</b>`); } });
  // Shipyard Worlds repair the troops aboard every ship in orbit
  let yardFix = 0; const shipws = upHeld('shipw').map(n => n.id);
  C.units.forEach(u => { if (u.ship == null) return; const at = (fleet(u.ship) || {}).at; if (shipws.includes(at) && !C.pending.some(p => p.at === at)) { const to = Math.max(u.hp, titanCap(u, at)); if (to > u.hp) { u.hp = to; yardFix++; } } });
  if (yardFix) msg.push(`Shipyard Worlds repaired ${yardFix} units aboard ships in orbit.`);
  if (held('lab').length) { C.rp = (C.rp ?? RS.points.start) + held('lab').length; msg.push(`Research stations: +${held('lab').length} RP.`); }
  const docks = held('dock').map(n => n.id); let fixed = 0;
  C.units.forEach(u => { const at = u.ship != null ? (fleet(u.ship) || {}).at : u.at; if (docks.includes(at) && u.hp < titanCap(u, at) && !C.pending.some(p => p.at === at)) { u.hp = titanCap(u, at); fixed++; } });
  if (fixed) msg.push(`Repair docks restored ${fixed} units.`);
  C.fleets.forEach(f => f.moves = CP.fleetMoves + held('relay').length);
  // the enemy expands its fleets: ships join at the capital or an enemy-held shipyard, bringing more troops
  const eYards = new Set([...C.nodes.filter(n => n.hq === 'enemy' && n.own === 'enemy').map(n => n.id), ...held('yard', 'enemy').map(n => n.id)]);
  for (const e of C.efleets) {
    e.ships = e.ships || 1;
    const p = (eYards.has(e.at) ? .45 : .12) + C.diff * .04;
    if (e.ships < 5 && Math.random() < p && (!eYards.has(e.at) || efOf(C.nodes[e.at]) === efOf(e) || !C.nodes[e.at].hq)) { e.ships++; e.units.push(...efleet(10 + C.diff * 3 + Math.min(12, C.turn * .5), C.turn >= 6 ? 1 : 0, Math.random, isSw(efOf(e)))); if (e.ships >= 3) msg.push(`<span style="color:${efCol(efOf(e))}">${isSw(efOf(e)) ? 'A Gnawing Tide hive fleet' : `A ${esc(foeFac(efOf(e)).name)} fleet`} at ${esc(C.nodes[e.at].name)} grew to ${e.ships} ships.</span>`); }
  }
  // enemy fleets advance
  for (const e of C.efleets) {
    if (e.gone) continue;
    if (held('dock', 'enemy').some(n => n.id === e.at) && e.units.length < 24) e.units.push(e.units[Math.floor(Math.random() * e.units.length)]);
    // fleets now steer for a chosen objective at a steady pace (see efDest), instead of wandering at random
    const jumps = efJumps(e);
    for (let k = 0; k < jumps; k++) {
      if (e.gone) break;
      const nx = efNext(e);
      if (nx == null) break;
      const there = C.efleets.find(o => o !== e && o.at === nx && !o.gone);
      if (there && efOf(there) === efOf(e)) break;
      if (there && !clash(e, there, C.nodes[nx], rivalLog)) break; // lost the fight for the system
      const n = C.nodes[nx];
      if (n.own === 'enemy' && efOf(n) !== efOf(e) && eTotal(n) && !onGround(nx).length) { if (!clashGround(e, n, rivalLog)) break; }
      e.at = nx;
      if (onGround(nx).length) { const c = invade(n, e); msg.push(`<b class="bad">An enemy fleet landed ${e.units.length} troops on ${esc(n.name)}, in ${esc(c.name)}.</b>`); break; }
      if (eTotal(n)) { garrison(n, e); break; } // reinforces its own troops already on the ground
      if (n.own === 'enemy' && efOf(n) !== efOf(e)) { rivalLog.push(n); n.ef = efOf(e); devour(n, e, msg); }
      if (n.own !== 'enemy' && isSw(efOf(e))) devour(n, e, msg);
      if (n.own !== 'enemy') { if (n.own === 'player' || nbrs(nx).some(j => C.nodes[j].own === 'player')) msg.push(`<span class="bad">${esc(n.name)} fell to ${esc(foeFac(efOf(e)).name)}.</span>`); n.own = 'enemy'; n.ef = efOf(e); if (n.sec) n.sec.forEach(c => { if (!c.water) c.own = 'enemy'; }); if (n.hq === 'player') { C.done = 'lost'; msg.push('<b class="bad">Your Home World has fallen. The campaign is lost.</b>'); } }
    }
  }
  C.efleets = C.efleets.filter(e => !e.gone && e.units.length);
  // your ships with a plotted course carry on along it with this turn's jumps
  followRoutes(msg);
  if (rivalLog.length) msg.push(`Rival factions fought over ${rivalLog.length} planet${rivalLog.length > 1 ? 's' : ''}.`);
  // each faction still holding its own capital raises new fleets there
  const every0 = held('forge', 'enemy').length >= 2 ? 1 : 2;
  (C.foes || [C.foe]).forEach((_, k) => {
    const cap = C.nodes.find(n => n.hq === 'enemy' && n.own === 'enemy' && efOf(n) === k && (n.cap0 ?? efOf(n)) === k); if (!cap || enemyAt(cap.id)) return;
    const every = isSw(k) ? 3 : every0;
    if (!(C.turn % every === 0 || (held('forge', 'enemy').length && Math.random() < .3))) return;
    const mine = C.nodes.filter(n => n.own === 'enemy' && efOf(n) === k), yards = mine.filter(n => n.trait === 'yard').length, labs = mine.filter(n => n.trait === 'lab').length;
    const budget = 14 + C.diff * 4 + Math.min(24, C.turn * 1.2) + 8 * Math.min(1, yards), big = C.turn >= 6 || labs ? 1 : 0;
    C.efleets.push({ id: C.eseq++, ef: k, at: cap.id, moves: 2, ships: 1 + Math.min(2, Math.floor(C.turn / 8)), units: efleet(budget, big + Math.min(1, labs), Math.random, isSw(k)) });
    msg.push(`<span style="color:${efCol(k)}">${isSw(k) ? 'A new Gnawing Tide hive fleet spawned at the Hive Nexus.' : `A new ${esc(foeFac(k).name)} fleet left its capital.`}</span>`);
  });
  // a faction with no planets and no fleets left is gone
  (C.foes || [C.foe]).forEach((_, k) => { if (!(C.dead || []).includes(k) && !C.nodes.some(n => n.own === 'enemy' && efOf(n) === k) && !C.efleets.some(e => efOf(e) === k)) { C.dead = [...(C.dead || []), k]; msg.push(`<b>${esc(foeFac(k).name)} has been wiped out.</b>`); } });
  // the ground war runs on the same turns: troops get their marches back, then the enemy's troops move
  // supply on the ground: cut-off troops wear down and march one sector; manufactorums pay out
  let works = 0, worn = 0;
  C.nodes.forEach(n => {
    if (!n.sec) return; const sp = supplied(n, 'player'), se = supplied(n, 'enemy');
    works += n.sec.filter(c => c.feat === 'works' && c.own === 'player').length;
    onGround(n.id).forEach(u => { const cut = !sp.has(secOf(u)) && eTotal(n); u.gm = cut ? 1 : GM(); if (cut) { u.hp = Math.max(.15, u.hp - .08); worn++; } });
    if (n.eg) for (const s in n.eg) if (!se.has(+s) && onGround(n.id).length) n.eg[s] = n.eg[s].filter(() => Math.random() > .12);
  });
  C.units.forEach(u => { if (u.ship == null && u.gm == null) u.gm = GM(); });
  if (works) { C.supply += works * 60; msg.push(`Manufactorums: +${works * 60} supply.`); }
  if (worn) msg.push(`<span class="bad">${worn} of your units are cut off from supply and wearing down.</span>`);
  enemyGround(msg);
  C.nodes.forEach(n => settle(n, msg));
  flash(msg.join(' ')); save(); showGalaxy();
}

// ---------- ship forces screen ----------
const resLiv = () => { const f = C && fleet(C.selF); return f ? { ...shipLiv(f), pat: 'plain', seed: 1 } : undefined; };
// cohorts aboard a ship: walkers bound together deploy side by side and share a bonus in battle
function cohortList(mine) {
  const g = {}; mine.forEach(u => { if (u.coh) (g[u.coh.id] = g[u.coh.id] || { tpl: A.COT[u.coh.tpl], us: [] }).us.push(u); });
  const L = Object.values(g).filter(x => x.tpl);
  return L.length ? `<div class="cohl">${L.map(x => `<p><b>${esc(x.tpl.name)}</b> <span class="dim">(${esc(x.tpl.bonusName)})</span>: ${x.us.map(u => esc(T[u.type].name)).join(', ')}</p>`).join('')}</div>` : '';
}
function formShipCohorts(f) {
  const mine = aboard(f.id); mine.forEach(u => delete u.coh);
  const walk = mine.filter(u => /strider|frame/.test(T[u.type].cls));
  const plan = A.planCohorts(walk.map(u => ({ cls: T[u.type].cls })));
  plan.forEach(p => { const id = 'c' + C.seq++; p.idx.forEach(i => walk[i].coh = { id, tpl: p.tpl }); });
  return plan.length ? `${plan.length} cohort${plan.length > 1 ? 's' : ''} formed: ${plan.map(p => esc(A.COT[p.tpl].name)).join(', ')}.` : 'These walkers do not make a cohort. A cohort needs a titan with two or more knights, a Jackal with one to three Jackals or Sentries, or three to five knights.';
}
// drop cohorts that lost too many walkers
function pruneCohorts() {
  const g = {}; C.units.forEach(u => { if (u.coh) (g[u.coh.id] = g[u.coh.id] || []).push(u); });
  for (const k in g) { const tp = A.COT[g[k][0].coh.tpl]; if (!tp || g[k].length < A.coMin(tp) || new Set(g[k].map(u => u.ship ?? 'r' + u.at)).size > 1) g[k].forEach(u => delete u.coh); }
}
// titan rank and relic bonus, shown on the ship screen
function expRow(r) {
  const k = A.rankOf(r); let o = r.name ? `<dt>Name</dt><dd><b class="tname">${esc(r.name)}</b></dd>` : '';
  if (k.titan) o += `<dt>Titan rank</dt><dd><b>${esc(k.name)}</b> · ${k.xp} XP${k.next ? ` (next at ${k.next})` : ' (max)'} · power ${Math.round(k.power * 100)}%</dd>`;
  if (r.relic) o += `<dt>Relic</dt><dd class="good">Ancient machine: +${Math.round((A.RELIC.dmg - 1) * 100)}% damage, ${Math.round((1 - A.RELIC.taken) * 100)}% less damage taken, ${Math.round((A.RELIC.reload - 1) * 100)}% faster reloads</dd>`;
  return o;
}
function card(kind, id, t, r) {
  const lock = kind === 'res' && tier(t) > unlocked();
  const foot = r ? `<span>${t.stats.men ? Math.max(1, Math.ceil(r.hp * t.stats.men)) + ' men' : Math.round(r.hp * 100) + '%'}</span><span class="v">${'▲'.repeat(vet(r.kills))}${(k => k.titan && k.rank ? ` ★${k.rank}` : '')(A.rankOf(r))}</span>` : `<span>${buyPrice(t)}</span><span>⌘${t.cmd}</span>`;
  return `<button class="uc${sel && sel.kind === kind && sel.id == id ? ' sel' : ''}${lock ? ' lock' : ''}" ${lock ? '' : 'draggable="true"'} data-card="${kind}" data-id="${esc(id)}" title="${esc(t.name)}${r && r.coh ? ' · ' + esc(A.COT[r.coh.tpl].name) : ''}">${r && r.relic ? '<span class="rel">RELIC</span>' : ''}${r && r.coh && A.COT[r.coh.tpl] ? `<span class="coh">${esc(A.COT[r.coh.tpl].short)}</span>` : ''}${A.portrait(t, 'player', r ? paintOf(r) : resLiv())}<span class="nm">${esc(t.name)}</span>${r ? `<span class="hb"><i style="width:${r.hp * 100}%"></i></span>` : ''}<span class="ft">${foot}</span></button>`;
}
function crewFor(t, r) {
  if (t.stats.men) return Array.from({ length: t.stats.men }, (_, i) => `Trooper ${i + 1}${r && i >= Math.ceil(r.hp * t.stats.men) ? ' (casualty)' : ''}`);
  return { vehicle: ['Commander', 'Driver', 'Gunner'], tank: ['Commander', 'Driver', 'Gunner', 'Loader'], walker: ['Pilot', 'Gunner'], strider_a: ['Pilot'], ascendframe: ['Grand Princeps', 'Moderati', 'Moderati', 'Tower commander', 'Battery crew', 'Reactor adept', 'Steersman'], strider_l: ['Pilot', 'Sensor officer'], strider_m: ['Pilot', 'Gunner', 'Sensor officer'], strider_r: ['Pilot', 'Gunner', 'Missile officer'], huntframe: ['Commander', 'Pilot', 'Gunner', 'Engineer'], battleframe: ['Commander', 'Pilot', 'Gunner', 'Turret gunner', 'Engineer'], siegeframe: ['Princeps', 'Pilot', 'Bombard master', 'Loader crew', 'Gunner', 'Engineer'], warframe: ['Commander', 'Pilot', 'Gunner', 'Missile officer', 'Engineer'], artillery: ['Section lead', 'Loader', 'Gunner'] }[t.cls] || ['Crew'];
}
function showShip() {
  const f = fleet(C.selF); if (!f) return showGalaxy();
  const pl = C.nodes[f.at], locked = inCombat(f);
  const res = D.units.filter(t => t.theater === 'ground' && !t.swarm), mine = aboard(f.id), resv = reserveAt(f.at);
  let s = null, r = null;
  if (sel) { if (sel.kind === 'res') s = T[sel.id]; else { r = C.units.find(x => x.id == sel.id); s = r && T[r.type]; } if (!s) sel = null; }
  const fits = t => cmdOf(mine) + t.cmd <= capOf(f);
  const allRes = mine.concat(resv).reduce((a, u) => a + resup(u), 0), rc = r ? resup(r) : 0;
  const canBuy = sel && sel.kind === 'res' && tier(s) <= unlocked() && C.supply >= buyPrice(s) && !locked;
  const others = C.fleets.filter(o => o.id !== f.id && o.at === f.at);
  $('camp').innerHTML = `
  <div class="panel ctop"><div><b>${esc(f.name)}</b>${legTag(f)}<small>at ${esc(pl.name)} · ${f.moves} of ${CP.fleetMoves + held('relay').length} jumps left${locked ? ' · <span class="bad">in combat</span>' : ''}</small></div>
    <div class="tabs ftabs">${(C.flts || []).map(fl => { const ss = shipsIn(fl); if (!ss.length) return ''; return `<div class="ftab${ss.includes(f) ? ' on' : ''}"><small>${esc(fl.name)} · ${esc(C.nodes[ss[0].at].name)}</small><div>${ss.map(o => `<button class="btn${o.id === f.id ? ' on' : ''}" data-tab="${o.id}" title="${esc(clsOf(o).name)} · ${cmdOf(aboard(o.id))} / ${capOf(o)} command">${esc(o.name)}</button>`).join('')}</div></div>`; }).join('')}</div>
    <div><small>Supply ${C.supply}</small></div></div>
  ${banner ? `<div class="banner">${banner}</div>` : ''}
  <div class="cmain">
    <section class="panel ccol"><h3>Reinforcements <span>${forgeHere() ? '<b class="good" title="Recruiting and resupply both cost half at a forge world you hold">Forge world: half price recruits and resupply</b> · ' : ''}Supply ${C.supply} · drag a card to recruit</span></h3><div class="ucards">${res.map(t => card('res', t.id, t)).join('')}</div>
      <div class="acts"><button class="btn" data-c="recruit" ${canBuy && depotOK(f.at) ? '' : 'disabled'} title="${depotOK(f.at) ? '' : 'Reserves can only be kept at your Home World or a forge world you hold'}">Recruit to reserve${sel && sel.kind === 'res' ? ' (' + buyPrice(s) + ')' : ''}</button><button class="btn" data-c="recruitship" ${canBuy && fits(s) ? '' : 'disabled'}>Recruit to ship</button></div></section>
    <section class="panel ccol" data-drop="resv"><h3>Reserve <span>at ${esc(pl.name)} · ${resv.length} units${depotOK(f.at) ? '' : ' · <span class="bad">no depot here</span>'}</span></h3><div class="ucards">${resv.map(x => card('resv', x.id, T[x.type], x)).join('') || `<span class="dim">${depotOK(f.at) ? 'No units in reserve here. Recruit units, or unload them from a ship to keep them here.' : 'Reserves are only kept at your Home World or a forge world you hold. Use Move to … to pass units between ships here.'}</span>`}</div>
      <div class="acts">${locked ? '<span class="bad" style="font-size:13px;margin-right:auto">No transfers during combat.</span>' : ''}<button class="btn" data-c="dismiss" ${r ? '' : 'disabled'}>Dismiss</button><button class="btn" data-c="board" ${r && r.ship == null && !locked && fits(T[r.type]) ? '' : 'disabled'}>Load onto ship →</button></div></section>
    <section class="panel ccol" data-drop="ship"><h3>${esc(f.name)}<span>${swatch(shipLiv(f))} ${cmdOf(mine)} / ${capOf(f)} command · ${esc(clsOf(f).name)}</span></h3><div class="ucards">${mine.map(x => card('mine', x.id, T[x.type], x)).join('') || '<span class="dim">This ship is empty.</span>'}</div>
      <div class="acts"><button class="btn" data-c="unload" ${r && r.ship == f.id && !locked && depotOK(f.at) ? '' : 'disabled'} title="${depotOK(f.at) ? '' : 'Reserves can only be kept at your Home World or a forge world you hold'}">← Unload to reserve</button>${others.length ? others.map(o => `<button class="btn" data-c="xfer" data-to="${o.id}" ${r && r.ship == f.id && !locked && cmdOf(aboard(o.id)) + T[r.type].cmd <= capOf(o) ? '' : 'disabled'}>Move to ${esc(o.name)} →</button>`).join('') : ''}<button class="btn" data-c="resup" ${r && rc && C.supply >= rc ? '' : 'disabled'}>Resupply${r ? ` (${rc})` : ''}</button><button class="btn" data-c="resupall" ${allRes && C.supply >= allRes ? '' : 'disabled'}>Resupply all (${allRes})</button>${upBtn(f, locked)}<button class="btn" data-c="cohorts" ${locked ? 'disabled' : ''} title="Bind the walkers aboard into cohorts: they deploy together and fight with a shared bonus">${mine.some(x => x.coh) ? 'Re-form cohorts' : 'Form cohorts'}</button>${mine.some(x => x.coh) ? `<button class="btn" data-c="nocohorts" ${locked ? 'disabled' : ''}>Stand down</button>` : ''}</div>
      ${cohortList(mine)}
      ${others.length ? `<p class="dim" style="margin:6px 0 0">Also at ${esc(pl.name)}: ${others.map(o => `<a href="#" data-tab="${o.id}">${esc(o.name)}</a>`).join(', ')}. Unload here, then load from the other ship's tab.</p>` : ''}</section>
  </div>
  <div class="cdet">
    <section class="panel"><h3>${s ? (r && r.name ? `<span class="tname">${esc(r.name)}</span> · ` : '') + esc(s.name) : 'Crew'}</h3>${s ? `<ul class="crew">${crewFor(s, r).map(c => `<li>${esc(c)}</li>`).join('')}</ul>${fitPanel(s, r, locked)}` : '<span class="dim">Select a unit card.</span>'}</section>
    <section class="panel prev">${s ? A.portrait(s, 'player', r ? paintOf(r) : resLiv()) + `<span class="cap">${r && r.name ? `<b class="tname">${esc(r.name)}</b><br>` : ''}${esc(s.name)}</span><span class="phl">PLACEHOLDER</span>` : chart(5, 600, 300)}</section>
    <section class="panel"><h3>Specifications</h3>${s ? `<dl class="stats" style="grid-template-columns:auto 1fr"><dt>Role</dt><dd>${esc(s.role)}</dd>${r ? `<dt>Paint</dt><dd>${PATNAME[paintOf(r).pat] || 'Plain'} ${swatch(r.liv || C.homeLiv)}</dd>` : ''}<dt>Health</dt><dd>${s.stats.hp}</dd>${s.def ? defStats(s) : `<dt>Armor / pen</dt><dd>${s.stats.armor} / ${s.stats.pen}</dd><dt>Damage</dt><dd>${s.stats.damage}</dd>`}<dt>Range</dt><dd>${s.stats.range}</dd><dt>Speed</dt><dd>${s.stats.speed}</dd><dt>Command</dt><dd>${s.cmd}</dd>${r ? `<dt>Kills</dt><dd>${r.kills}</dd><dt>Battles</dt><dd>${r.bat || 0} fought, ${r.wins || 0} won</dd>${expRow(r)}` : ''}</dl>${s.def ? '' : `<ul class="weap">${s.weapons.map(w => `<li>${esc(w)}</li>`).join('')}</ul>`}${sel.kind === 'res' && tier(s) > unlocked() ? `<p class="bad" style="font-size:13px">Unlocks after ${tier(s) * 2} victories.</p>` : ''}` : ''}</section>
  </div>
  <div class="panel cfoot"><button class="btn" data-c="galaxy">← Galaxy map</button><button class="btn" data-c="research">Research · ${C.rp ?? RS.points.start} RP</button></div>`;
  save(); // keeps lazily rolled paint
}

// ---------- ground war ----------
// A planet's surface is split into 15 to 20 sectors. Ships carry troops between planets; on a planet, troops
// land in a sector, march sector to sector (CP.groundMoves a turn, on the same turns as the ships) and fight
// where armies meet. Enemy troops on a planet are held per sector in n.eg: { sector: [unit type ids] }.
const SECW = 1000, SECH = 620, SECA = ['Ashfall', 'Cinder', 'Hollow', 'Iron', 'Saltmarsh', 'Gallows', 'Kiln', 'Sable', 'Pyre', 'Vigil', 'Rust', 'Grave', 'Ember', 'Thorn', 'Glass', 'Vesper', 'Bleak', 'Mourn', 'Cobalt', 'Lantern'], SECB = ['Ridge', 'Basin', 'Spire', 'Causeway', 'Delta', 'Reach', 'Mesa', 'Gate', 'Flats', 'Steppe', 'Crags', 'Hold', 'Trench', 'Narrows', 'Fields', 'Works'];
// cells are a Voronoi split of the planet face; each edge remembers which neighbour cut it, which gives adjacency
function makeSectors(n) {
  // 20 to 26 sectors: more for richer worlds and capitals. Points are spread by best-candidate sampling
  const r = rng(n.id * 977 + (n.mapSeed || 1)), K = 20 + n.stars + (n.hq ? 3 : 0), pts = [];
  for (let i = 0; i < K; i++) { let best = null, bd = -1; for (let k = 0; k < 24; k++) { const c = { x: 40 + r() * (SECW - 80), y: 40 + r() * (SECH - 80) }, d = pts.reduce((m, q) => Math.min(m, (q.x - c.x) ** 2 + (q.y - c.y) ** 2), 1e12); if (d > bd) { bd = d; best = c; } } pts.push(best); }
  const used = new Set(), names = pts.map(() => { let nm; do nm = SECA[Math.floor(r() * SECA.length)] + ' ' + SECB[Math.floor(r() * SECB.length)]; while (used.has(nm)); used.add(nm); return nm; });
  const cells = pts.map((p, i) => {
    let poly = [{ x: 0, y: 0, t: -1 }, { x: SECW, y: 0, t: -1 }, { x: SECW, y: SECH, t: -1 }, { x: 0, y: SECH, t: -1 }];
    pts.forEach((q, j) => {
      if (j === i) return;
      const mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2, dx = q.x - p.x, dy = q.y - p.y, side = v => (v.x - mx) * dx + (v.y - my) * dy <= 0, out = [];
      const cut = (a, b) => { const da = (a.x - mx) * dx + (a.y - my) * dy, db = (b.x - mx) * dx + (b.y - my) * dy, k = da / (da - db); return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }; };
      poly.forEach((a, k) => { const b = poly[(k + 1) % poly.length], ia = side(a), ib = side(b);
        if (ia) out.push(a); if (ia && !ib) out.push({ ...cut(a, b), t: j }); if (!ia && ib) out.push({ ...cut(a, b), t: a.t }); });
      poly = out;
    });
    const cx = poly.reduce((s, v) => s + v.x, 0) / poly.length, cy = poly.reduce((s, v) => s + v.y, 0) / poly.length;
    return { id: i, name: names[i % names.length], vp: 1 + Math.floor(r() * 3), x: Math.round(cx), y: Math.round(cy), poly: poly.map(v => [Math.round(v.x), Math.round(v.y)]), nb: [...new Set(poly.map(v => v.t).filter(t => t >= 0))], own: n.own };
  });
  cells.forEach(c => c.nb.forEach(j => { if (!cells[j].nb.includes(c.id)) cells[j].nb.push(c.id); }));
  waterways(n, cells, r);
  return cells;
}
// the edge two neighbouring cells share: their common corners
function sharedEdge(a, b) { const pts = a.poly.filter(([x, y]) => b.poly.some(([u, v]) => Math.abs(u - x) < 3 && Math.abs(v - y) < 3)); return pts.length >= 2 ? [pts[0], pts[pts.length - 1]] : null; }
function landLinked(cells) { // every land cell reachable from the first one
  const land = cells.filter(c => !c.water); if (!land.length) return true;
  const seen = new Set([land[0].id]), q = [land[0].id];
  while (q.length) cells[q.pop()].nb.forEach(j => { if (!cells[j].water && !seen.has(j)) { seen.add(j); q.push(j); } });
  return seen.size === land.length;
}
// some worlds have an ocean along one side, a river with two or three crossings, or both. Water cells can't be
// entered; a river cuts the links between the cells either side of it except at its bridges
function waterways(n, cells, r) {
  const x = r(), ocean = x < .25 || (x > .85), river = (x >= .25 && x < .6) || x > .85;
  const unlink = (a, b) => { a.nb = a.nb.filter(j => j !== b.id); b.nb = b.nb.filter(j => j !== a.id); };
  if (ocean) {
    const edge = c => c.poly.some(([x, y]) => x <= 0 || y <= 0 || x >= SECW || y >= SECH), side = Math.floor(r() * 4);
    const score = c => [c.x, c.y, SECW - c.x, SECH - c.y][side];
    const sea = [cells.filter(edge).sort((a, b) => score(a) - score(b))[0]], want = 3 + Math.floor(r() * 3);
    sea[0].water = 1;
    while (sea.length < want) {
      const next = cells.filter(c => !c.water && edge(c) && c.nb.some(j => cells[j].water)).sort((a, b) => score(a) - score(b))[0];
      if (!next) break; next.water = 1; if (!landLinked(cells)) { delete next.water; break; } sea.push(next);
    }
    cells.forEach(c => { if (c.water) { c.own = 'water'; [...c.nb].forEach(j => unlink(c, cells[j])); c.nb = []; } });
  }
  if (river) {
    // a wandering line from one side of the map to the other; each cell is on its left or right bank
    const vert = r() < .5, a0 = (vert ? SECW : SECH) * (.3 + r() * .4), amp = 60 + r() * 70, f = .004 + r() * .004, ph = r() * 6.28;
    const bank = c => vert ? Math.sign(c.x - (a0 + amp * Math.sin(c.y * f + ph))) : Math.sign(c.y - (a0 + amp * Math.sin(c.x * f + ph)));
    const cross = [];
    cells.forEach(a => { if (a.water) return; a.nb.forEach(j => { const b = cells[j]; if (j > a.id && !b.water && bank(a) !== bank(b)) cross.push([a, b]); }); });
    if (cross.length >= 3) {
      cross.sort(() => r() - .5);
      const bridges = cross.slice(0, 2 + (cross.length > 9 ? 1 : 0));
      n.river = cross.map(([a, b]) => ({ a: a.id, b: b.id, e: sharedEdge(a, b), br: bridges.some(q => q[0] === a && q[1] === b) ? 1 : 0 })).filter(x => x.e);
      cross.forEach(([a, b]) => { if (!bridges.some(q => q[0] === a && q[1] === b)) unlink(a, b); });
      if (!landLinked(cells)) { // never cut the planet in two: put a link back and call it a ford
        for (const q of n.river) if (!q.br) { cells[q.a].nb.push(q.b); cells[q.b].nb.push(q.a); q.br = 2; if (landLinked(cells)) break; }
      }
    }
  }
}
// older saves made fewer sectors; remake them at the new size while nobody stands on them
const secs = n => { if (n.sec && n.sec.length < 20 && !onGround(n.id).length && !eTotal(n)) { n.sec = null; delete n.river; } if (!n.sec) n.sec = makeSectors(n); if (!n.sec[0].ter) tactics(n, n.sec); return n.sec; };
// ---------- planet tactics ----------
// terrain decides the battlefield and how well a sector defends; key sectors are worth planning around
const TER = {
  plains: { name: 'Plains', biome: 'desert', taken: 1, c: '#c9b77a', desc: 'Open ground. No bonus to anyone.' },
  hills:  { name: 'Hills', biome: 'desert', taken: .85, c: '#b08a5a', desc: 'Defenders take 15% less damage.' },
  city:   { name: 'City', biome: 'urban', taken: .85, c: '#9aa6b2', desc: 'Urban battlefield. Defenders take 15% less damage.' },
  forest: { name: 'Forest', biome: 'forest', taken: .95, c: '#6f9a5a', hide: true, desc: 'Forest battlefield. Troops here are hidden unless your troops are next to it.' },
  water:  { name: 'Water', biome: 'desert', taken: 1, c: '#4a90c0', desc: 'Sea. No army can cross it.' },
  wastes: { name: 'Wastes', biome: 'desert', taken: 1, c: '#a08f7a', slow: true, desc: 'Marching in costs 2 moves.' }
};
const FEAT = {
  port:    { name: 'Spaceport', g: '⇩', vp: 3, desc: 'Ships can land troops or assault here, not only on the planet edge, and it supplies the sectors linked to it.' },
  works:   { name: 'Manufactorum', g: '⚙', vp: 3, desc: '+60 supply each turn while you hold it.' },
  bastion: { name: 'Bastion', g: '▣', vp: 2, desc: 'Defenders here take 25% less damage.' }
};
function tactics(n, cs) {
  const r = rng(n.id * 331 + cs.length), tk = ['plains', 'hills', 'city', 'forest', 'wastes'], w = [3, 2, 2, 2, 1];
  cs.forEach(c => { let x = r() * 10, i = 0; while ((x -= w[i]) > 0) i++; c.ter = c.water ? 'water' : tk[i]; });
  // the middle of the planet tends to be the city; ports sit inland, so landing deep needs one
  const mid = cs.filter(c => !c.water).sort((a, b) => Math.hypot(a.x - SECW / 2, a.y - SECH / 2) - Math.hypot(b.x - SECW / 2, b.y - SECH / 2));
  mid[0].ter = 'city';
  const inland = mid.filter(c => !edgeCell(c)), pick = (list, k, f) => list.filter(c => !c.feat).sort(() => r() - .5).slice(0, k).forEach(c => { c.feat = f; c.vp = FEAT[f].vp; });
  pick(inland, 1 + (n.stars >= 2 ? 1 : 0), 'port'); pick(cs.filter(c => !c.water), 2, 'works'); pick(mid.slice(0, 6), 1 + (n.hq ? 1 : 0), 'bastion');
}
// you can land on ground you hold, on the planet edge, or at a spaceport; an assault from orbit only on the edge or a spaceport
const dropOK = (c, assault) => c.water ? false : assault ? edgeCell(c) || c.feat === 'port' : c.own === 'player' || edgeCell(c) || c.feat === 'port';
// march cost into a sector
const mcost = c => TER[c.ter] && TER[c.ter].slow ? 2 : 1;
// attackers get +10% damage for each other sector of theirs next to the target that has troops in it, up to +30%
function flankOf(n, target, from, side) {
  const cs = secs(n); let k = 0;
  cs[target].nb.forEach(j => { if (j === from) return; if (side === 'player' ? armyIn(n, j).length : eIn(n, j).length) k++; });
  return Math.min(3, k);
}
const defTaken = c => (TER[c.ter] ? TER[c.ter].taken : 1) * (c.feat === 'bastion' ? .75 : 1);
const hiddenE = (n, c) => TER[c.ter] && TER[c.ter].hide && !sensed(n.id) && !c.nb.some(j => armyIn(n, j).length) && !armyIn(n, c.id).length;
const GM = () => CP.groundMoves || 2;
const onGround = pid => C.units.filter(u => u.ship == null && u.at === pid);
const eTotal = n => n.eg ? Object.values(n.eg).reduce((a, l) => a + l.length, 0) : 0;
const eIn = (n, s) => (n.eg && n.eg[s]) || [];
const cmdIds = ids => ids.reduce((a, id) => a + (T[id] ? T[id].cmd : 0), 0);
const orbit = pid => C.fleets.filter(f => f.at === pid);
const clsOf = f => CP.shipClasses[(f && f.cls) || 'assault'];
// Fleet list: each fleet shows its make-up in one line ("2× Assault, 1× Battleship"); the ship cards appear only when expanded.
const fOpen = new Set(), SHORT = { assault: 'Assault', battle: 'Battleship', carrier: 'Carrier' };
const fMix = ss => Object.keys(CP.shipClasses).map(k => [k, ss.filter(s => (s.cls || 'assault') === k).length]).filter(x => x[1]).map(([k, n]) => `${n}× ${SHORT[k] || CP.shipClasses[k].name}`).join(', ');
const contested = n => !!n.sec && eTotal(n) > 0 && onGround(n.id).length > 0;
const secCount = (n, side) => secs(n).filter(c => c.own === side).length;
// units set down without a sector (reserves, recruits, relics) stand in the held sector nearest the centre
function defSec(n) {
  const cs = secs(n), d = c => Math.hypot(c.x - SECW / 2, c.y - SECH / 2);
  const mine = cs.filter(c => c.own === 'player' && !eIn(n, c.id).length);
  return (mine.length ? mine : cs.filter(c => !c.water)).slice().sort((a, b) => d(a) - d(b))[0].id;
}
const secOf = u => { const n = C.nodes[u.at]; if (u.sec == null || !secs(n)[u.sec]) u.sec = defSec(n); return u.sec; };
const armyIn = (n, s) => onGround(n.id).filter(u => secOf(u) === s);
const edgeCell = c => c.poly.some(([x, y]) => x <= 0 || y <= 0 || x >= SECW || y >= SECH);
// sectors linked by held ground to a held edge sector or spaceport are supplied. Unsupplied troops lose
// strength every turn and march only one sector
function supplied(n, side) {
  const cs = secs(n), seen = new Set(), q = cs.filter(c => c.own === side && (edgeCell(c) || c.feat === 'port')).map(c => c.id);
  while (q.length) { const id = q.pop(); if (seen.has(id)) continue; seen.add(id); cs[id].nb.forEach(j => { if (cs[j].own === side) q.push(j); }); }
  return seen;
}
// an enemy fleet dug in on a planet: its troops spread over the sectors in stacks of about four
function garrison(n, e) {
  const cs = secs(n); n.ef = efOf(e); if (n.own !== 'player') { n.own = 'enemy'; cs.forEach(c => { if (!c.water && !armyIn(n, c.id).length) c.own = 'enemy'; }); }
  n.eg = n.eg || {};
  const free = cs.filter(c => c.own === 'enemy').sort(() => Math.random() - .5), k = Math.max(1, Math.min(free.length, Math.ceil(e.units.length / 4)));
  e.units.forEach((id, i) => { const c = free[i % k]; (n.eg[c.id] = n.eg[c.id] || []).push(id); });
  C.efleets = C.efleets.filter(x => x !== e);
}
// an enemy fleet invading: it lands everything on one edge sector, as far as it can from your troops
function invade(n, e) {
  const cs = secs(n), mine = onGround(n.id).map(secOf), far = c => mine.reduce((m, s) => Math.min(m, Math.hypot(cs[s].x - c.x, cs[s].y - c.y)), 1e9);
  const c = cs.filter(c => !c.water && edgeCell(c) && !mine.includes(c.id)).sort((a, b) => far(b) - far(a))[0] || cs[0];
  c.own = 'enemy'; n.ef = efOf(e); n.eg = n.eg || {}; (n.eg[c.id] = n.eg[c.id] || []).push(...e.units);
  C.efleets = C.efleets.filter(x => x !== e);
  return c;
}
// whoever is the only side left on the ground holds the whole planet
function settle(n, msg) {
  if (!n.sec) return;
  const mine = onGround(n.id).length, theirs = eTotal(n);
  if (!theirs && n.eg) delete n.eg;
  if (!theirs && (mine || orbit(n.id).length)) {
    n.sec.forEach(c => { if (!c.water) c.own = 'player'; });
    if (n.own !== 'player') { n.own = 'player'; msg.push(`<b class="good">${esc(n.name)} is yours: no enemy troops are left on it.</b>`); const fnd = searchForge(n); if (fnd) msg.push(fnd); capTaken(n, m => msg.push(m)); }
  } else if (theirs && !mine) {
    n.sec.forEach(c => { if (!c.water) c.own = 'enemy'; });
    if (n.own === 'player') { n.own = 'enemy'; msg.push(`<b class="bad">${esc(n.name)} fell: you have no troops left on it.</b>`); if (n.hq === 'player') { C.done = 'lost'; msg.push('<b class="bad">Your Home World has fallen. The campaign is lost.</b>'); } }
  }
}
// the enemy's ground turn: each stack attacks a weaker neighbour, walks into empty ground, or closes in
function enemyGround(msg) {
  for (const n of C.nodes) {
    if (!eTotal(n) || !onGround(n.id).length) continue;
    const cs = secs(n); let attacked = C.pending.some(p => p.at === n.id && !p.attack);
    const stacks = Object.keys(n.eg).map(Number).filter(s => n.eg[s].length).sort(() => Math.random() - .5);
    // distance in sectors from every sector to your nearest troops
    const dist = {}, q = onGround(n.id).map(secOf); q.forEach(s => dist[s] = 0);
    for (let i = 0; i < q.length; i++) cs[q[i]].nb.forEach(j => { if (dist[j] == null) { dist[j] = dist[q[i]] + 1; q.push(j); } });
    for (const s of stacks) {
      const st = n.eg[s]; if (!st || !st.length) continue;
      const nb = cs[s].nb.map(j => cs[j]);
      const foe = nb.filter(c => armyIn(n, c.id).length).sort((a, b) => cmdOf(armyIn(n, a.id)) - cmdOf(armyIn(n, b.id)))[0];
      if (foe && !attacked && cmdIds(st) * (1 + .1 * flankOf(n, foe.id, s, 'enemy')) >= .8 * cmdOf(armyIn(n, foe.id)) / defTaken(foe) && Math.random() < .75) {
        C.pending.push({ at: n.id, attack: false, sec: foe.id, from: s, eids: st.slice() }); n.eg[s] = []; attacked = true;
        msg.push(`<b class="bad">Enemy troops on ${esc(n.name)} are attacking ${esc(foe.name)}.</b>`); continue;
      }
      if (foe) continue; // in contact but too weak: hold
      const open = nb.filter(c => c.own !== 'enemy' && !eIn(n, c.id).length);
      if (open.length && Math.random() < .6) { const c = open[Math.floor(Math.random() * open.length)]; const go = st.length > 3 ? st.splice(1) : st.splice(0); (n.eg[c.id] = n.eg[c.id] || []).push(...go); c.own = 'enemy'; if (!st.length) delete n.eg[s]; continue; }
      const step = nb.filter(c => dist[c.id] != null && dist[c.id] < (dist[s] ?? 99) && !armyIn(n, c.id).length).sort((a, b) => dist[a.id] - dist[b.id])[0];
      if (step && Math.random() < .5) { const go = st.length >= 4 ? st.splice(0, Math.ceil(st.length / 2)) : st.splice(0); (n.eg[step.id] = n.eg[step.id] || []).push(...go); if (step.own !== 'enemy') step.own = 'enemy'; if (!st.length) delete n.eg[s]; }
    }
  }
}

// ---------- planet surface screen ----------
let gp = null, gsel = null, gto = null; // planet shown, selected sector, march target
function openGround(pid) { gp = pid; gsel = null; gto = null; return showGround(); }
function showGround() {
  const n = C.nodes[gp]; if (!n) return showGalaxy();
  const cs = secs(n), cl = COLS(), sp = supplied(n, 'player'), here = orbit(n.id), pend = C.pending.filter(p => p.at === n.id);
  if (gsel != null && !cs[gsel]) gsel = null;
  const army = gsel != null ? armyIn(n, gsel) : [], ready = army.filter(u => (u.gm ?? GM()) > 0), es = gsel != null ? eIn(n, gsel) : [];
  if (gto != null && !(gsel != null && cs[gsel].nb.includes(gto) && ready.length)) gto = null;
  const canGo = gto != null ? ready.filter(u => eIn(n, gto).length || (u.gm ?? GM()) >= mcost(cs[gto])) : [];
  cl.e = efCol(efOf(n));
  const fill = c => c.own === 'player' ? cl.p : c.own === 'enemy' ? cl.e : '#59646e';
  const mark = (c, k, col, dy) => k ? `<g transform="translate(${c.x + dy},${c.y + 30})"><rect x="-17" y="-10" width="34" height="20" rx="3" fill="#05080f" stroke="${col}" stroke-width="2"/><text y="5" text-anchor="middle" fill="${col}" font-size="13" font-weight="700">${k}</text></g>` : '';
  const svg = `<svg id="ssvg" viewBox="-10 -10 ${SECW + 20} ${SECH + 20}" preserveAspectRatio="xMidYMid meet"><defs><pattern id="waves" width="40" height="16" patternUnits="userSpaceOnUse"><path d="M0 8q10-6 20 0t20 0" fill="none" stroke="#5fa0cc" stroke-opacity=".35" stroke-width="1.5"/></pattern><pattern id="hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3" height="8" fill="#ffffff14"/></pattern></defs><rect x="0" y="0" width="${SECW}" height="${SECH}" fill="#0c1218" stroke="#2a3640"/>
    ${cs.filter(c => c.water).map(c => `<polygon points="${c.poly.map(v => v.join(',')).join(' ')}" fill="#17405f" stroke="#0c1218" stroke-width="3"/><polygon points="${c.poly.map(v => v.join(',')).join(' ')}" fill="url(#waves)" pointer-events="none"/><text x="${c.x}" y="${c.y}" text-anchor="middle" fill="#7fb6dc" font-family="Chakra Petch" font-size="13" font-style="italic" opacity=".8">open sea</text>`).join('')}
    ${cs.filter(c => !c.water).map(c => { const on = c.id === gsel, go = gsel != null && ready.length && cs[gsel].nb.includes(c.id), tg = c.id === gto, fight = pend.some(p => p.sec === c.id), uns = c.own === 'player' && !sp.has(c.id);
      return `<g data-sec="${c.id}" style="cursor:pointer"><polygon points="${c.poly.map(v => v.join(',')).join(' ')}" fill="${fill(c)}" fill-opacity="${on ? .55 : tg ? .45 : .22}" stroke="${on || tg ? '#f2c14e' : fight ? '#ff5a4e' : '#0c1218'}" stroke-width="${on || tg ? 5 : fight ? 4 : 3}" stroke-linejoin="round" ${go && !tg ? 'stroke-dasharray="10 6"' : ''}/>${TER[c.ter].hide || c.ter === 'hills' || c.ter === 'wastes' ? `<polygon points="${c.poly.map(v => v.join(',')).join(' ')}" fill="url(#hatch)" pointer-events="none"/>` : ''}
      <text x="${c.x}" y="${c.y - 6}" text-anchor="middle" fill="#e6edf2" font-family="Chakra Petch" font-size="14" font-weight="600" paint-order="stroke" stroke="#05080f" stroke-width="4">${esc(c.name)}</text>
      <text x="${c.x}" y="${c.y + 10}" text-anchor="middle" fill="#c7d0d8" font-size="11" paint-order="stroke" stroke="#05080f" stroke-width="3"><tspan fill="${TER[c.ter].c}">${TER[c.ter].name}</tspan> · ${c.vp} VP${uns ? ' · <tspan fill="#ff7a6b" font-weight="700">UNSUPPLIED</tspan>' : ''}</text>
      ${c.feat ? `<g transform="translate(${c.x},${c.y - 34})"><circle r="12" fill="#05080f" stroke="#f2c14e" stroke-width="2"/><text y="5" text-anchor="middle" fill="#f2c14e" font-size="14" font-weight="700">${FEAT[c.feat].g}</text></g>` : ''}
      ${mark(c, armyIn(n, c.id).length, cl.p, eIn(n, c.id).length ? -20 : 0)}${mark(c, eIn(n, c.id).length ? (hiddenE(n, c) ? '?' : eIn(n, c.id).length) : 0, cl.e, armyIn(n, c.id).length ? 20 : 0)}${fight ? `<text x="${c.x}" y="${c.y - 24}" text-anchor="middle" font-size="18">⚔</text>` : ''}</g>`; }).join('')}${(n.river || []).map(q => { const [[x1, y1], [x2, y2]] = q.e; return `<line pointer-events="none" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#0a2233" stroke-width="18" stroke-linecap="round"/>`; }).join('')}${(n.river || []).map(q => { const [[x1, y1], [x2, y2]] = q.e; return `<line pointer-events="none" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#3b82b8" stroke-width="12" stroke-linecap="round"/>`; }).join('')}${(n.river || []).filter(q => q.br).map(q => { const [[x1, y1], [x2, y2]] = q.e, mx = (x1 + x2) / 2, my = (y1 + y2) / 2, a = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI; return q.br === 2 ? `<g transform="translate(${mx},${my}) rotate(${a})" pointer-events="none"><rect x="-12" y="-9" width="24" height="18" rx="6" fill="#8fc3e6" opacity=".7"/><text y="4" text-anchor="middle" font-size="9" fill="#0c1218" transform="rotate(${-a})">FORD</text></g>` : `<g transform="translate(${mx},${my}) rotate(${a})" pointer-events="none"><rect x="-7" y="-17" width="14" height="34" fill="#8a7454" stroke="#2a2014" stroke-width="2"/><path d="M-7 -12h14M-7 -6h14M-7 0h14M-7 6h14M-7 12h14" stroke="#5a4a32" stroke-width="1"/><path d="M-9 -17v34M9 -17v34" stroke="#c3ccd3" stroke-width="2"/></g>`; }).join('')}</svg>`;
  const c = gsel != null ? cs[gsel] : null, t = gto != null ? cs[gto] : null;
  const names = us => { const g = {}; us.forEach(u => g[T[u.type].name] = (g[T[u.type].name] || 0) + 1); return Object.entries(g).map(([k, v]) => `${v > 1 ? v + '× ' : ''}${esc(k)}`).join(', '); };
  const enames = ids => { const g = {}; ids.forEach(id => T[id] && (g[T[id].name] = (g[T[id].name] || 0) + 1)); return Object.entries(g).map(([k, v]) => `${v > 1 ? v + '× ' : ''}${esc(k)}`).join(', '); };
  let acts = '';
  if (c) {
    if (t && eIn(n, t.id).length) { const fl = flankOf(n, t.id, gsel, 'player'), seen = !hiddenE(n, t); acts += `<div class="odds"><b>Attack on ${esc(t.name)}</b><span>Your ⌘${cmdOf(ready)} against ${seen ? '⌘' + cmdIds(eIn(n, t.id)) : 'unknown forces (forest)'}</span>${fl ? `<span class="good">Flanking from ${fl} more sector${fl > 1 ? 's' : ''}: +${fl * 10}% damage</span>` : '<span class="dim">No flanking. Put troops in other sectors next to it for +10% damage each.</span>'}${defTaken(t) < 1 ? `<span class="bad">They defend in ${esc(TER[t.ter].name)}${t.feat === 'bastion' ? ' and a Bastion' : ''}: ${Math.round((1 - defTaken(t)) * 100)}% less damage taken</span>` : ''}</div><button class="btn primary" data-c="gmarch">Attack ${esc(t.name)} (${ready.length} units)</button>`; }
    else if (t) acts += `<button class="btn primary" data-c="gmarch" ${canGo.length ? '' : 'disabled'}>March to ${esc(t.name)} (${canGo.length} units${mcost(t) > 1 ? ', costs 2 moves' : ''})</button>`;
    else if (ready.length) acts += `<p class="dim" style="margin:0">Click a neighbouring sector (dashed) to march there or attack it.</p>`;
    const dz = dropOK(c, es.length > 0);
    // landing buttons live in the In orbit panel below
    if (here.some(f => aboard(f.id).length) && !dz) acts += `<p class="dim" style="margin:0">${es.length ? 'Assaults from orbit can only hit the planet edge or a spaceport.' : 'Ships can only land troops on ground you hold, the planet edge, or a spaceport.'}</p>`;
    if (army.length) here.filter(f => clsOf(f).cap > cmdOf(aboard(f.id))).forEach(f => acts += `<button class="btn" data-c="gboard" data-to="${f.id}">Embark onto ${esc(f.name)} (${capOf(f) - cmdOf(aboard(f.id))} cmd free)</button>`);
    if (es.length) here.filter(f => clsOf(f).bomb).forEach(f => acts += `<button class="btn" data-c="gbomb" data-to="${f.id}" ${f.bombT === C.turn ? 'disabled' : ''}>Bombard from ${esc(f.name)}${f.bombT === C.turn ? ' (fired this turn)' : ''}</button>`);
  }
  $('dlg').hidden = true; $('front').hidden = true; $('camp').hidden = false;
  $('camp').innerHTML = `
  <div class="panel ctop gtop"><div><b>${esc(n.name)}</b><small>Planet surface · turn ${C.turn}</small></div>
    <div class="gstat"><span>Your sectors <b class="good">${secCount(n, 'player')}</b></span><span>Enemy sectors <b class="bad">${secCount(n, 'enemy')}</b></span><span>Your troops <b>${onGround(n.id).length}</b></span><span>Enemy troops <b>${eTotal(n)}</b></span><span>In orbit <b>${here.map(f => esc(f.name) + ' (' + esc(clsOf(f).name) + ')').join(', ') || 'none'}</b></span></div>
    <div class="gbtns"><button class="btn" data-c="galaxy">← Galaxy map</button></div></div>
  ${banner ? `<div class="banner">${banner}</div>` : ''}
  ${pend.map((p, i) => `<div class="banner fightbar"><span><b class="bad">Battle for ${esc(cs[p.sec].name)}.</b> ${p.attack ? `You attack with ${p.ids.length} units against ${eIn(n, p.sec).length}.` : `${p.eids.length} enemy units attack your ${armyIn(n, p.sec).length} there.`} ${p.attack ? 'Take every point before the clock runs out.' : 'Hold the points until the clock runs out.'}</span>${p.attack ? `<button class="btn" data-c="gcancel" data-to="${C.pending.indexOf(p)}">Call off</button>` : ''}<button class="btn primary" data-c="gfight" data-to="${C.pending.indexOf(p)}">Fight</button></div>`).join('')}
  <div class="gmain">
    <aside class="panel gside">
      ${c ? `<h3>${esc(c.name)} <span>${c.vp} VP</span></h3>
      <p>${c.own === 'player' ? '<span class="good">Held by you</span>' : c.own === 'enemy' ? '<span class="bad">Enemy held</span>' : 'Unclaimed'}${c.own === 'player' && !sp.has(c.id) ? ' · <span class="bad">unsupplied: troops here lose strength each turn and march one sector</span>' : ''}${edgeCell(c) ? ' · planet edge' : ''}</p>
      <p class="terr"><b style="color:${TER[c.ter].c}">${TER[c.ter].name}.</b> ${TER[c.ter].desc}${c.feat ? `<br><b style="color:#f2c14e">${FEAT[c.feat].g} ${FEAT[c.feat].name}.</b> ${FEAT[c.feat].desc}` : ''}</p>
      <p>${army.length ? `Your troops (${army.length}, ⌘${cmdOf(army)}, ${ready.length} can move): ${names(army)}` : 'None of your troops here.'}</p>
      ${es.length ? hiddenE(n, c) ? '<p class="bad">Enemy troops are hidden in the forest. Move next to it to see them.</p>' : `<p class="bad">Enemy troops (${es.length}, ⌘${cmdIds(es)}): ${enames(es)}</p>` : ''}
      <div class="acts" style="flex-direction:column;align-items:stretch">${acts}</div>` : `<h3>Planet surface</h3><p class="dim">Click a sector. Land troops from ships in orbit on the planet edge, a spaceport or ground you hold. March up to ${GM()} sectors a turn and attack enemy sectors next to yours. The planet is yours once no enemy troops are left on it.</p>
      <ul class="tips"><li><b>Flank:</b> every other sector of yours with troops next to the target adds +10% damage, up to +30%.</li><li><b>Supply:</b> keep a line of held sectors back to the edge or a spaceport. Cut-off troops wear down and slow to one sector a turn. The enemy suffers the same.</li><li><b>Ground:</b> hills and cities defend better, forests hide troops, wastes cost 2 moves.</li><li><b>Key sectors:</b> ${FEAT.port.g} spaceports let you land deep, ${FEAT.works.g} manufactorums pay 60 supply a turn, ${FEAT.bastion.g} bastions are hard to crack.</li><li><b>Orbit:</b> battleships bombard a sector once a turn; carriers and battleships add air and orbital strikes to your battles.</li></ul>`}
      ${orbitBox(n, here, c, es)}
    </aside>
    <div class="panel gmap smap">${svg}</div>
  </div>`;
  save(); // keeps sectors made on first view
}
// planet surface: what is in orbit, ship by ship, and what each ship can still put on the ground
function orbitBox(n, here, c, es) {
  if (!here.length) return `<div class="orbit"><h4>In orbit</h4><p class="dim">No ships of yours are over ${esc(n.name)}. Bring a fleet here to land more troops.</p></div>`;
  const dz = c ? dropOK(c, es.length > 0) : false, tot = here.flatMap(f => aboard(f.id));
  const grp = us => { const g = {}; us.forEach(u => { const t = T[u.type]; (g[u.type] = g[u.type] || { t, n: 0, hp: 0 }).n++; g[u.type].hp += u.hp; }); return Object.values(g).sort((a, b) => b.t.cmd - a.t.cmd); };
  return `<div class="orbit"><h4>In orbit <span>${here.length} ship${here.length > 1 ? 's' : ''} · ${tot.length} units · ⌘${cmdOf(tot)} ready to deploy</span></h4>
    ${here.map(f => { const us = aboard(f.id); return `<div class="oship"><div class="ohead"><b>${esc(f.name)}</b><span>${esc(clsOf(f).name)} · ⌘${cmdOf(us)} / ${capOf(f)}${clsOf(f).bomb ? ' · bombardment' : ''}${clsOf(f).air ? ' · ' + clsOf(f).air + ' air strikes' : ''}</span></div>
      ${us.length ? `<ul>${grp(us).map(g => `<li><span>${g.n > 1 ? g.n + '× ' : ''}${esc(g.t.name)}</span><i style="--h:${Math.round(g.hp / g.n * 100)}%"></i></li>`).join('')}</ul>` : '<p class="dim">Empty.</p>'}
      ${us.length ? `<button class="btn mini" data-c="gland" data-to="${f.id}" ${dz ? '' : 'disabled'} title="${c ? dz ? 'Land every unit aboard on ' + esc(c.name) : es.length ? 'Assaults from orbit need an edge sector or a spaceport' : 'Land on ground you hold, the planet edge, or a spaceport' : 'Select a sector to land on first'}">${c ? (es.length ? 'Assault ' : 'Deploy to ') + esc(c.name) : 'Select a sector to deploy'}</button>` : ''}</div>`; }).join('')}</div>`;
}
function groundAct(c, to) {
  const n = C.nodes[gp], cs = secs(n), msg = [];
  if (c === 'gmarch') {
    const t = cs[gto], go = armyIn(n, gsel).filter(u => (u.gm ?? GM()) > 0 && (eIn(n, gto).length || (u.gm ?? GM()) >= mcost(cs[gto]))); if (!t || !go.length) return;
    if (C.pending.some(p => p.at === n.id && !p.attack && p.sec === gsel)) { banner = `<span class="bad">${esc(cs[gsel].name)} is under attack: its troops cannot leave until the battle is fought.</span>`; save(); return showGround(); }
    if (eIn(n, t.id).length) { C.pending.push({ at: n.id, attack: true, sec: t.id, from: gsel, ids: go.map(u => u.id) }); go.forEach(u => u.gm = 0); banner = `Attack on ${esc(t.name)} ordered. Fight it from the bar above.`; }
    else { go.forEach(u => { u.sec = t.id; u.gm = (u.gm ?? GM()) - mcost(t); }); if (t.own !== 'player') { msg.push(`Took ${esc(t.name)}.`); t.own = 'player'; } else msg.push(`${go.length} units marched to ${esc(t.name)}.`); gsel = t.id; }
    gto = null;
  }
  if (c === 'gland') {
    const f = fleet(+to), us = f ? aboard(f.id) : []; if (!us.length || gsel == null || !dropOK(cs[gsel], eIn(n, gsel).length > 0)) return;
    if (eIn(n, gsel).length) { C.pending.push({ at: n.id, attack: true, sec: gsel, ship: f.id, ids: us.map(u => u.id) }); banner = `${esc(f.name)} will drop its troops onto ${esc(cs[gsel].name)}. Fight it from the bar above.`; }
    else { us.forEach(u => { if (f.id == C.legFleet) u.legion = 1; u.ship = null; u.at = n.id; u.sec = gsel; u.gm = GM() - 1; }); if (cs[gsel].own !== 'player') cs[gsel].own = 'player'; cs[gsel].lz = 1; msg.push(`${esc(f.name)} landed ${us.length} units in ${esc(cs[gsel].name)}.`); }
  }
  if (c === 'gboard') {
    const f = fleet(+to); if (!f) return; let n0 = 0;
    for (const u of armyIn(n, gsel)) { if (cmdOf(aboard(f.id)) + T[u.type].cmd > capOf(f)) continue; u.ship = f.id; delete u.sec; n0++; }
    msg.push(n0 ? `${n0} units embarked onto ${esc(f.name)}.` : `${esc(f.name)} has no room for these units.`);
  }
  if (c === 'gbomb') {
    const f = fleet(+to), st = eIn(n, gsel); if (!f || f.bombT === C.turn || !st.length) return;
    f.bombT = C.turn; const k = Math.max(1, Math.round(st.length * .2)); st.sort(() => Math.random() - .5).splice(0, k);
    msg.push(`${esc(f.name)} bombarded ${esc(cs[gsel].name)}: ${k} enemy unit${k > 1 ? 's' : ''} destroyed.`); if (!st.length) delete n.eg[gsel];
  }
  if (c === 'gcancel') { const p = C.pending[+to]; if (p && p.attack) { C.pending.splice(+to, 1); p.ids.forEach(id => { const u = C.units.find(x => x.id === id); if (u) u.gm = 1; }); banner = 'Attack called off.'; } }
  if (c === 'gfight') return startBattle(+to);
  settle(n, msg); if (msg.length) banner = msg.join(' ');
  save(); return showGround();
}

// ---------- battle hand-off ----------
function startBattle(i = 0) {
  if (C.pending[i]) C.pending.unshift(C.pending.splice(i, 1)[0]);
  const p = C.pending[0]; if (!p) return;
  const n = C.nodes[p.at], cell = secs(n)[p.sec], here = orbit(p.at);
  const sent = p.attack ? C.units.filter(u => p.ids.includes(u.id)) : armyIn(n, p.sec);
  const foes = p.attack ? eIn(n, p.sec).slice() : p.eids;
  if (!sent.length || !foes.length) { // nothing left to fight with: the attacker walks in, or the attack lapses
    C.pending.shift(); const msg = [];
    if (!p.attack && !sent.length) { cell.own = 'enemy'; n.eg = n.eg || {}; (n.eg[p.sec] = n.eg[p.sec] || []).push(...foes); msg.push(`<span class="bad">The enemy took ${esc(cell.name)} unopposed.</span>`); }
    if (p.attack && !foes.length) { sent.forEach(u => { u.ship = null; u.at = n.id; u.sec = p.sec; }); cell.own = 'player'; msg.push(`Took ${esc(cell.name)} unopposed.`); }
    settle(n, msg); flash(msg.join(' ')); save(); return gp === n.id ? showGround() : showGalaxy();
  }
  const shipsFor = c => Math.max(1, Math.min(7, Math.ceil((c - D.battleCap.base) / D.battleCap.perShip)));
  const support = { bomb: here.reduce((a, f) => a + (clsOf(f).bomb || 0), 0), air: here.reduce((a, f) => a + (clsOf(f).air || 0), 0) };
  C.inBattle = { at: p.at, sec: p.sec, attack: p.attack, ids: sent.map(u => u.id) }; save();
  $('camp').hidden = true;
  const fort = n.trait === 'fortress' && n.own !== 'neutral' ? n.own : null;
  // flanking and defensive ground
  const fl = flankOf(n, p.sec, p.from, p.attack ? 'player' : 'enemy'), dt = defTaken(cell);
  const mods = p.attack ? { player: { dmg: 1 + .1 * fl }, enemy: { taken: dt } } : { player: { taken: dt }, enemy: { dmg: 1 + .1 * fl } };
  const bast = upOn(n.id, 'bastion'); if (bast) mods.player.taken = (mods.player.taken || 1) * .75;
  try {
  A.start('ground', { swarm: isSw(efOf(n)), fort, camp: true, mods, role: p.attack ? 'attack' : 'defend', waves: !p.attack && !C.noWaves, prefort: bast && !p.attack, artBonus: bast ? 2 : 0, reqMult: hiveNear(n.id) ? 1.5 : 1, reqBonus: 100 * upHeld('hive').length, support, ships: shipsFor(cmdOf(sent)), eships: shipsFor(cmdIds(foes)), roster: sent.map(u => ({ ...u, paint: paintOf(u), leg: C.legion && (u.legion || u.ship == C.legFleet) ? C.legion : null })), livery: { ...shipLiv(here[0] || C.fleets[0] || { liv: C.homeLiv || newLivery([]) }), pats: LV.patterns }, enemy: foes, fog: C.fog, seed: 1000 + n.id * 17 + p.sec * 31 + C.turn, map: planetMap(n, cell), aiMult: [.6, .85, 1.1, 1.4][C.diff ?? 1] || .85, resMult: [.6, 1, 1.4, 2][C.econ], colors: { player: COLS().p, enemy: efCol(efOf(n)) }, title: `${n.name} · ${cell.name} · ${p.attack ? 'assault' : 'defence'}${fort ? ' · fortress ' + (fort === 'player' ? '(yours)' : '(enemy)') : ''}` });
  } catch (e) { // a battle that cannot start must never lock the turn: report it and set the fight aside
    console.error(e); C.inBattle = null; C.pending.push(C.pending.shift()); $('camp').hidden = false; save();
    flash(`<b class="bad">That battle could not start (${esc(e.message)}). It has been moved to the back of the queue.</b>`); return gp === n.id ? showGround() : showGalaxy();
  }
}
// each sector of a planet has its own battlefield, keeping its own ruins and wrecks
function planetMap(n, cell) { if (!n.biome) n.biome = ['desert', 'urban', 'forest'][Math.floor(Math.random() * 3)]; if (!n.mapSeed) n.mapSeed = 1 + Math.floor(Math.random() * 1e9); const k = cell || n; return { seed: cell ? (n.mapSeed + (cell.id + 1) * 7919) % 2147483647 : n.mapSeed, biome: cell && TER[cell.ter] ? TER[cell.ter].biome : n.biome, ruins: k.mapV === 2 ? k.ruins || [] : [], wrecks: k.mapV === 2 ? k.wrecks || [] : [], forts: k.forts || [], craters: k.craters || [] }; }
A.onEnd = res => {
  if (!C || !C.inBattle) return showFront('single');
  const b = C.inBattle, n = C.nodes[b.at], cs = secs(n), cell = cs[b.sec], p = C.pending[0] || {};
  if (res.map) { cell.ruins = res.map.ruins; cell.wrecks = res.map.wrecks || []; cell.forts = res.map.forts || []; cell.craters = res.map.craters || []; cell.mapV = 2; }
  const ids = new Set(b.ids), msg = [];
  C.units.forEach(u => { if (ids.has(u.id) && u.ship != null && u.ship == C.legFleet) u.legion = 1; });
  C.units = C.units.filter(u => !ids.has(u.id) || res.surv.some(s => s.ref === u.id));
  const keep = s => s.paint ? { pat: s.paint.pat, pseed: s.paint.seed, liv: { p: s.paint.p, s: s.paint.s, t: s.paint.t } } : {};
  const surv = [];
  res.surv.forEach(s => { let u = C.units.find(y => y.id === s.ref); if (u) { u.hp = s.hp; u.kills = s.kills; u.bat = (u.bat || 0) + 1; if (res.kind === 'win') u.wins = (u.wins || 0) + 1; if (s.coh) u.coh = s.coh; else delete u.coh; } else { u = { id: C.seq++, type: s.type, hp: s.hp, kills: s.kills, ...keep(s), ...(s.coh ? { coh: s.coh } : {}) }; C.units.push(u); } surv.push(u); });
  const put = (us, sec) => us.forEach(u => { u.ship = null; u.at = n.id; u.sec = sec; });
  const retreatTo = side => cell.nb.map(j => cs[j]).find(c => c.own === side && (side === 'player' ? !eIn(n, c.id).length : !armyIn(n, c.id).length));
  n.eg = n.eg || {};
  const won = res.kind === 'win';
  if (won) { C.won++; const gain = 50 * n.stars + 40 * cell.vp; C.supply += gain; C.rp = (C.rp ?? RS.points.start) + RS.points.win; msg.push(`<b class="good">${b.attack ? 'Took' : 'Held'} ${esc(cell.name)} on ${esc(n.name)}.</b> +${gain} supply, +${RS.points.win} research points.`); }
  else { C.lost++; C.rp = (C.rp ?? RS.points.start) + RS.points.loss; msg.push(`<b class="bad">${res.kind === 'retreat' ? 'Withdrew from' : b.attack ? 'Failed to take' : 'Lost'} ${esc(cell.name)} on ${esc(n.name)}.</b> ${surv.length} units survived.`); }
  if (b.attack && won) {
    put(surv, cell.id); cell.own = 'player';
    const back = retreatTo('enemy'); delete n.eg[cell.id];
    if (res.esurv.length) { if (back) { (n.eg[back.id] = n.eg[back.id] || []).push(...res.esurv); msg.push(`${res.esurv.length} enemy units fell back to ${esc(back.name)}.`); } else msg.push(`${res.esurv.length} enemy units were cut off and destroyed.`); }
  } else if (b.attack) {
    if (p.ship != null && fleet(p.ship) && fleet(p.ship).at === n.id) surv.forEach(u => { u.ship = p.ship; delete u.sec; }); else put(surv, p.from ?? defSec(n));
    n.eg[cell.id] = res.esurv; if (!res.esurv.length) delete n.eg[cell.id];
  } else if (won) {
    put(surv, cell.id);
    const home = cs[p.from] && cs[p.from].own === 'enemy' ? cs[p.from] : retreatTo('enemy');
    if (res.esurv.length) { if (home) (n.eg[home.id] = n.eg[home.id] || []).push(...res.esurv); else msg.push(`The ${res.esurv.length} attackers left had nowhere to fall back to and were destroyed.`); }
  } else {
    cell.own = 'enemy'; n.eg[cell.id] = (n.eg[cell.id] || []).concat(res.esurv); if (!n.eg[cell.id].length) delete n.eg[cell.id];
    const back = retreatTo('player');
    if (back) { put(surv, back.id); if (surv.length) msg.push(`Survivors fell back to ${esc(back.name)}.`); }
    else { const f = orbit(n.id).find(f => cmdOf(aboard(f.id)) + cmdOf(surv) <= capOf(f)); if (f) { surv.forEach(u => { u.ship = f.id; delete u.sec; }); if (surv.length) msg.push(`Survivors were lifted off by ${esc(f.name)}.`); } else if (surv.length) { C.units = C.units.filter(u => !surv.includes(u)); msg.push(`${surv.length} survivors were cut off and captured.`); } }
  }
  pruneCohorts();
  C.pending.shift(); C.inBattle = null;
  settle(n, msg);
  if (!C.fleets.length && !C.done && C.supply < CP.shipCost) { C.done = 'lost'; msg.push('<b class="bad">No ships and no supply to build one. The campaign is lost.</b>'); }
  flash(msg.join(' ')); sel = null; save();
  if (gp === n.id && !C.done) return showGround();
  showGalaxy();
};
A.onQuit = () => { if (C && C.inBattle) { C.inBattle = null; save(); return showGalaxy(); } showFront('single'); };

// ---------- clicks ----------
document.addEventListener('input', e => { if (e.target.id === 'cName' && form) form.name = e.target.value; });
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'cFog' && form) form.fog = t.checked;
  if (t.dataset.fo) A.opt[t.dataset.fo] = t.checked;
});
document.addEventListener('click', e => {
  if (dragged) { dragged = false; return; }
  const b = e.target.closest('button, a[data-tab], [data-planet], [data-fleet], [data-sec]'); if (!b) return; if (b.tagName === 'A') e.preventDefault();
  const d = b.dataset;
  if (d.fexp) { const id = isNaN(+d.fexp) ? d.fexp : +d.fexp; fOpen.has(id) ? fOpen.delete(id) : fOpen.add(id); return showGalaxy(); }
  if (d.nav) return showFront(d.nav);
  if (d.fs) { A.speed = +d.fs; return showFront('options'); }
  if (d.act === 'quick') { $('front').hidden = true; if (C) C.inBattle = null; return A.start('ground'); }
  if (d.act === 'swarmdef') { $('front').hidden = true; if (C) C.inBattle = null; const sw = FAC.find(x => x.swarm); return A.start('ground', { role: 'defend', waves: true, swarm: true, colors: { player: FAC[0].color, enemy: sw ? sw.color : '#d9468f' }, title: 'Swarm defense' }); }
  if (d.act === 'waves') { $('front').hidden = true; if (C) C.inBattle = null; return A.start('ground', { role: 'defend', waves: true }); }
  if (d.act === 'newcamp') return newForm();
  if (d.act === 'continue') { vb = null; banner = ''; return showGalaxy(); }
  if (d.act === 'wipe') { C = null; save(); return showFront('options'); }
  if (d.act === 'closedlg') { $('dlg').hidden = true; return; }
  if (d.fac) { const k = d.fac, other = k === 'f' ? 'e' : 'f'; let v = form[k]; do v = (v + +d.d + FAC.length) % FAC.length; while (v === form[other] || FAC[v].swarm); form[k] = v; return showForm(); }
  if (d.ff) { form[d.ff] = +d.v; if (d.ff === 'leg') form.coh = 0; return showForm(); }
  if (d.act === 'create') { vb = null; C = makeCampaign(form); sel = null; mapPick = 0; banner = 'Campaign started. Select a ship and click a planet with a gold ring to move it.'; save(); return showGalaxy(); }
  if (!C) return;
  if (d.fleet != null && !(e.shiftKey || e.ctrlKey || e.metaKey)) { const now = performance.now(), dbl = lastFleetClick.id === +d.fleet && now - lastFleetClick.t < 450; lastFleetClick = { id: +d.fleet, t: dbl ? 0 : now }; if (dbl) return jumpToShip(+d.fleet); }
  if (d.fleet != null) { const id = +d.fleet; if (e.shiftKey || e.ctrlKey || e.metaKey) { const g = grp().map(f => f.id), fl = fltOf(fleet(id)), mine = fl ? shipsIn(fl).map(s => s.id) : [id]; C.group = g.includes(id) ? g.filter(x => !mine.includes(x)) : [...new Set([...g, ...mine])]; if (!C.group.length) C.group = [id]; C.selF = C.group.includes(C.selF) ? C.selF : C.group[0]; } else { C.selF = id; const fl = fltOf(fleet(id)); C.group = fl ? shipsIn(fl).map(s => s.id) : [id]; } mapPick = fleet(C.selF).at; save(); return showGalaxy(); }
  if (d.z) { if (d.z === 'fit') fitView(); else if (d.z === 'home') fitView(true); else zoomAt(d.z === 'in' ? .75 : 1.33, vb.x + vb.w / 2, vb.y + vb.h / 2); return showGalaxy(); }
  if (d.sec != null) { const s = +d.sec, n = C.nodes[gp], cs = secs(n); if (gsel != null && cs[gsel].nb.includes(s) && armyIn(n, gsel).some(u => (u.gm ?? GM()) > 0) && gto !== s) gto = s; else { gsel = gsel === s && gto == null ? null : s; gto = null; } return showGround(); }
  if (d.planet != null) { const id = +d.planet, f = fleet(C.selF); if (f && b.classList.contains('go')) return moveGroup(id); mapPick = id; return showGalaxy(); }
  if (d.tab) { C.selF = +d.tab; C.group = [C.selF]; sel = null; banner = ''; return showShip(); }
  if (d.card) { sel = { kind: d.card, id: d.id }; return showShip(); }
  if (d.c) { xferTo = d.to; return doAction(d.c); }
});
let pendFit = null, xferTo = null;
function doAction(c) {
  {
    const f = fleet(C.selF), r = sel && sel.kind !== 'res' ? C.units.find(x => x.id == sel.id) : null;
    switch (c) {
      case 'menu': save(); return showFront('single');
      case 'endturn': return endTurn();
      case 'cohorts': banner = formShipCohorts(f); break;
      case 'bay': { const lv = f.bay || 0, c = BAYC[lv + 1]; if (!c || C.supply < c || !shipYards().includes(f.at) || inCombat(f)) return; C.supply -= c; f.bay = lv + 1; banner = `${esc(f.name)} refitted with ${BAYN[f.bay]}: it now carries ${capOf(f)} command.`; break; }
      case 'nocohorts': aboard(f.id).forEach(u => delete u.coh); banner = 'Cohorts stood down.'; break;
      case 'refit': { const t = T[r.type]; return openLoadout(t, { fit: r.fit, title: 'Refit ' + t.name, okLabel: 'Apply refit', onOk: fit => { r.fit = fit; banner = `${esc(t.name)} refitted.`; save(); showShip(); } }); }
      case 'research': banner = ''; rsel = new Set(); return showResearch();
      case 'runsel': rsel = new Set(); return showResearch();
      case 'rgo': { const cost = [...rsel].reduce((a, id) => a + rnode(id).cost, 0); if (cost > C.rp) return; C.rp -= cost; C.res = [...(C.res || []), ...rsel]; banner = `Researched: ${[...rsel].map(id => esc(nodeName(rnode(id)))).join(', ')}.`; rsel = new Set(); save(); return showResearch(); }
      case 'fight': banner = ''; return openGround(C.pending[0].at);
      case 'ground': banner = ''; return openGround(mapPick);
      case 'gmarch': case 'gland': case 'gboard': case 'gbomb': case 'gcancel': case 'gfight': banner = ''; return groundAct(c, xferTo);
      case 'allhere': { const sf = fleet(C.selF); C.group = C.fleets.filter(f => f.at === sf.at).map(f => f.id); save(); return showGalaxy(); }
      case 'manage': banner = ''; sel = null; return showShip();
      case 'galaxy': banner = ''; gp = null; return showGalaxy();
      case 'fmerge': { const sf = fleet(C.selF), fl = sf && fltOf(sf); if (!fl) return; C.fleets.filter(f => f.at === sf.at).forEach(f => f.fl = fl.id); normFleets(); C.group = shipsIn(fl).map(s => s.id); flash(`Every ship at ${esc(C.nodes[sf.at].name)} joined the ${esc(fl.name)}.`); save(); return showGalaxy(); }
      case 'fsplit': { const sf = fleet(C.selF), fl = sf && fltOf(sf); if (!fl || shipsIn(fl).length < 2) return; const nf = newFlt(C); sf.fl = nf.id; sf.route = null; C.group = [sf.id]; flash(`${esc(sf.name)} left the ${esc(fl.name)} and now forms the ${esc(nf.name)}.`); save(); return showGalaxy(); }
      case 'route': { const sf = fleet(C.selF), ms = movers(); if (!sf || mapPick == null) return; const p = pathTo(sf.at, mapPick); if (!p) return;
        const g = grp().filter(f => f.at === sf.at && !inCombat(f)); g.forEach(f => f.route = p.slice()); const out = []; followRoutes(out, g);
        flash((out.length ? out.join(' ') + ' ' : '') + (g.some(f => f.route) ? `Course plotted to ${esc(C.nodes[mapPick].name)}: about ${etaOf(g.find(f => f.route))} more turn${etaOf(g.find(f => f.route)) === 1 ? '' : 's'}.` : '')); save(); return showGalaxy(); }
      case 'unroute': { grp().forEach(f => f.route = null); flash('Course cancelled.'); save(); return showGalaxy(); }
      case 'upg': { const n = C.nodes[mapPick], u = UPG[xferTo]; if (!n || !u || n.own !== 'player' || n.up || C.supply < u.cost) return; C.supply -= u.cost; n.up = xferTo; n.upT = u.turns; flash(`Building a ${esc(u.name)} on ${esc(n.name)}: ready in ${u.turns} turns.`); save(); return showGalaxy(); }
      case 'upgclear': { const n = C.nodes[mapPick]; if (!n || n.own !== 'player') return; flash(`The ${esc(UPG[n.up].name)} on ${esc(n.name)} was torn down.`); delete n.up; delete n.upT; save(); return showGalaxy(); }
      case 'commission': {
        const yd0 = shipYards(), at0 = yd0.includes(mapPick) ? mapPick : yd0[0]; if (at0 == null) return; const sc = k => shipCost(k, at0);
        $('dlg').innerHTML = `<div class="panel dlg"><header><span>Commission a ship at ${esc(C.nodes[at0].name)}</span><button class="x" data-act="closedlg" aria-label="Close">×</button></header>
          <div class="shipcls">${Object.entries(CP.shipClasses).map(([k, v]) => `<button class="btn scls" data-c="commit" data-to="${k}" ${C.supply >= sc(k) ? '' : 'disabled'}><b>${esc(v.name)}</b><span>Carries ⌘${v.cap}${v.bomb ? ' · orbital bombardment' : ''}${v.air ? ' · ' + v.air + ' air strikes a battle' : ''}</span><small>${esc(v.desc)}</small><em>${sc(k)} supply</em></button>`).join('')}</div>${upOn(at0, 'shipw') ? '<p class="good" style="margin:10px 4px 0">Shipyard World: 30% off, and the ship can move this turn.</p>' : ''}</div>`;
        $('dlg').hidden = false; return;
      }
      case 'commit': {
        const k = CP.shipClasses[xferTo] ? xferTo : 'assault';
        const yd = shipYards(), at = yd.includes(mapPick) ? mapPick : yd[0]; if (at == null || C.supply < shipCost(k, at)) return; $('dlg').hidden = true;
        const name = CP.shipNames[C.nameI++ % CP.shipNames.length];
        C.supply -= shipCost(k, at); const nf = { id: C.fseq++, name, cls: k, at, moves: upOn(at, 'shipw') ? CP.fleetMoves + held('relay').length : 0, liv: newLivery() }; nf.fl = newFlt(C).id; C.fleets.push(nf); C.selF = nf.id; C.group = [nf.id];
        flash(`${esc(CP.shipClasses[k].name)} ${esc(name)} commissioned at ${esc(C.nodes[at].name)}. ${nf.moves ? 'It can move this turn.' : 'It can move next turn.'} Recruit units onto it from Manage forces.`); save(); return showGalaxy();
      }
      case 'recruit': case 'recruitship': if (isTitanT(T[sel.id]) && !tforgeAt(f.at)) { banner = `<span class="bad">Titans can only be recruited at a Titan Forge you hold.</span>`; return showShip(); }
        if (T[sel.id].def && !pendFit) { const t = T[sel.id]; return openLoadout(t, { okLabel: `Recruit (${buyPrice(t)})`, onOk: fit => { pendFit = fit; doAction(c); pendFit = null; } }); }
    }
    switch (c) {
      case 'recruit': { if (!depotOK(f.at)) return; const t = T[sel.id]; C.supply -= buyPrice(t); C.units.push(rollPaint({ id: C.seq++, type: t.id, hp: 1, kills: 0, ship: null, at: f.at, ...(pendFit ? { fit: pendFit } : {}) })); banner = `${esc(t.name)} recruited into the reserve at ${esc(C.nodes[f.at].name)}.`; break; }
      case 'recruitship': { const t = T[sel.id]; C.supply -= buyPrice(t); C.units.push(rollPaint({ id: C.seq++, type: t.id, hp: 1, kills: 0, ship: f.id, liv: { ...shipLiv(f) }, ...(pendFit ? { fit: pendFit } : {}) })); banner = `${esc(t.name)} recruited aboard ${esc(f.name)}.`; break; }
      case 'board': paintOf(r); if (!r.liv) r.liv = { ...shipLiv(f) }; r.ship = f.id; delete r.at; sel = { kind: 'mine', id: r.id }; break;
      case 'unload': if (!depotOK(f.at)) return; r.ship = null; r.at = f.at; sel = { kind: 'resv', id: r.id }; break;
      case 'xfer': { const o = fleet(+xferTo); if (!o || o.at !== f.at || inCombat(f) || inCombat(o) || !r || r.ship != f.id || cmdOf(aboard(o.id)) + T[r.type].cmd > capOf(o)) return; r.ship = o.id; banner = `${esc(T[r.type].name)} moved to ${esc(o.name)}.`; sel = null; break; }
      case 'resup': C.supply -= resup(r); r.hp = resupTo(r); break;
      case 'resupall': aboard(f.id).concat(reserveAt(f.at)).forEach(u => { C.supply -= resup(u); u.hp = resupTo(u); }); break;
      case 'dismiss': C.supply += Math.round(price(T[r.type]) * .3); C.units = C.units.filter(x => x !== r); sel = null; break;
    }
    pruneCohorts(); save(); return showShip();
  }
}
// ---------- drag and drop on the ship forces screen ----------
let dragCard = null;
document.addEventListener('dragstart', e => { const c = e.target.closest && e.target.closest('.uc[data-card]'); if (!c) return; dragCard = { kind: c.dataset.card, id: c.dataset.id }; e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', c.dataset.id); } catch (x) {} c.classList.add('dragging'); document.body.classList.add('dnd'); });
document.addEventListener('dragend', () => { dragCard = null; document.body.classList.remove('dnd'); document.querySelectorAll('.dropok,.dragging').forEach(x => x.classList.remove('dropok', 'dragging')); });
const dropAction = (from, zone) => ({ 'res>resv': 'recruit', 'res>ship': 'recruitship', 'resv>ship': 'board', 'mine>resv': 'unload' })[from + '>' + zone];
document.addEventListener('dragover', e => { const z = e.target.closest && e.target.closest('[data-drop]'); if (!z || !dragCard || !dropAction(dragCard.kind, z.dataset.drop)) return; e.preventDefault(); z.classList.add('dropok'); });
document.addEventListener('dragleave', e => { const z = e.target.closest && e.target.closest('[data-drop]'); if (z && !z.contains(e.relatedTarget)) z.classList.remove('dropok'); });
document.addEventListener('drop', e => {
  const z = e.target.closest && e.target.closest('[data-drop]'); if (!z || !dragCard) return; e.preventDefault();
  const act = dropAction(dragCard.kind, z.dataset.drop); if (!act) return;
  const f = fleet(C.selF), locked = inCombat(f), fits = t => cmdOf(aboard(f.id)) + t.cmd <= capOf(f);
  sel = { kind: dragCard.kind, id: dragCard.id };
  const t = dragCard.kind === 'res' ? T[dragCard.id] : T[(C.units.find(x => x.id == dragCard.id) || {}).type];
  let why = '';
  if (!t) return;
  if (locked) why = 'No transfers during combat.';
  else if ((act === 'recruit' || act === 'unload') && !depotOK(f.at)) why = 'Reserves can only be kept at your Home World or a forge world you hold.';
  else if (dragCard.kind === 'res' && tier(t) > unlocked()) why = `${esc(t.name)} is still locked.`;
  else if (dragCard.kind === 'res' && isTitanT(t) && !tforgeAt(f.at)) why = 'Titans can only be recruited at a Titan Forge you hold. Your Home World has one; build more with planet upgrades.';
  else if (dragCard.kind === 'res' && C.supply < buyPrice(t)) why = 'Not enough supply.';
  else if ((act === 'recruitship' || act === 'board') && !fits(t)) why = `${esc(f.name)} has no room for that unit.`;
  if (why) { banner = `<span class="bad">${why}</span>`; return showShip(); }
  doAction(act);
});
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('dlg').hidden) $('dlg').hidden = true; });
showFront('home');
}
