// Front end menus and the conquest campaign layer. Battles run in game.js.
{
const D = window.GAME_DATA, A = window.GameAPI, T = A.TYPES;
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const rng = seed => () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const FAC = D.factionList;
const SAVE = 'cmdui.campaign.v2';
const DIFF = ['Easy', 'Normal', 'Hard', 'Brutal'], ECON = ['Low', 'Medium', 'High', 'Very high'], SIZE = ['Small (24)', 'Medium (40)', 'Large (60)', 'Huge (80)'];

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
      <button class="fbtn" data-act="quick"><b>Quick battle</b><span>A single land battle</span></button></div>`,
    multi: note('Multiplayer', '<p>Not in this prototype yet. Lobbies and matchmaking will live here.</p>'),
    extras: `<div class="sect">Unit codex</div><div class="codex">${D.units.filter(t => t.theater === 'ground').map(t => `<article class="panel cx"><div class="cxp">${A.portrait(t, 'player')}${t.id.startsWith('ph_') ? '<span class="phl">PLACEHOLDER</span>' : ''}</div><div class="cxb"><b>${esc(t.name)}</b><span class="dim">${esc(t.role)} · ⌘${t.cmd} · ${price(t)} supply</span><dl class="stats" style="grid-template-columns:auto 1fr auto 1fr;margin-top:6px"><dt>Health</dt><dd>${t.stats.hp}</dd>${t.def ? `<dt>Shield</dt><dd>${t.def.shield.max}</dd><dt>Armour</dt><dd>${t.def.zones.head}/${t.def.zones.body}/${t.def.zones.legs}</dd><dt>Reactor</dt><dd>${t.def.reactor.max}</dd>` : `<dt>Armor</dt><dd>${t.stats.armor}</dd><dt>Damage</dt><dd>${t.stats.damage}</dd>`}<dt>Range</dt><dd>${t.stats.range}</dd></dl>${t.def ? `<ul class="weap wl">${t.def.slots.map(sl => `<li><span class="sl">${esc(sl.name)}:</span> ${sl.fit ? wLine(WDm.WEAPONS[sl.fit]) : '<span class="dim">empty (needs Pauldron hardpoints)</span>'}${sl.options ? `<br><span class="dim">Refit: ${sl.options.filter(o => o !== sl.fit).map(o => esc(WDm.WEAPONS[o].name)).join(', ')}</span>` : ''}</li>`).join('')}</ul>` : `<ul class="weap">${t.weapons.map(w => `<li>${esc(w)}</li>`).join('')}</ul>`}${window.Sprites && Sprites.has(t.cls) ? `<div class="cxl" title="Sample paint schemes: each ship has its own colours, and every unit rolls its own pattern when recruited">${[0, 1, 2, 3].map(() => { const L = newLivery([]); const pat = rpick(LV.patterns.filter(x => x !== 'plain')); return `<img alt="" title="${PATNAME[pat]}" src="${Sprites.url(t.cls, L.p, { ...L, pat, seed: 1 + Math.floor(Math.random() * 1e6) })}">`; }).join('')}</div>` : ''}</div></article>`).join('')}</div>`,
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
function newForm() { form = { name: 'Operation ' + (1 + Math.floor(Math.random() * 90)), f: 0, e: 1, leg: 0, coh: 0, region: 'mixed', diff: 1, econ: 1, size: 1, fog: true }; showForm(); }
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
    ${row('Difficulty', DIFF, 'diff')}${row('Economy', ECON, 'econ')}${row('Campaign size', SIZE, 'size')}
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
  const r = rng(Date.now() & 0xffffffff), n = [24, 40, 60, 80][f.size], names = new Set();
  GW = Math.round(1600 * Math.sqrt(n / 16)); GH = Math.round(GW * .62);
  const nm = () => { let s; do s = SYL[Math.floor(r() * 16)] + SYL[Math.floor(r() * 16)].toLowerCase() + (r() < .35 ? ' ' + ['Prime', 'IV', 'Reach', 'Deep', 'Minor'][Math.floor(r() * 5)] : ''); while (names.has(s)); names.add(s); return s; };
  const pts = [{ x: 120, y: GH / 2 }, { x: GW - 120, y: GH / 2 }];
  let tries = 0;
  while (pts.length < n && tries++ < 20000) {
    const a = r() * 6.283, d = Math.sqrt(r()), x = GW / 2 + Math.cos(a) * d * GW * .46, y = GH / 2 + Math.sin(a) * d * GH * .42;
    if (pts.every(p => Math.hypot(p.x - x, p.y - y) > 135)) pts.push({ x, y });
  }
  const nodes = pts.map((p, i) => ({ id: i, x: p.x, y: p.y, name: i === 0 ? 'Home World' : i === 1 ? 'Enemy Capital' : nm(), hq: i === 0 ? 'player' : i === 1 ? 'enemy' : null, own: 'neutral', stars: 1, size: 9 + r() * 9, biome: ['desert', 'urban', 'forest'][Math.floor(r() * 3)], mapSeed: 1 + Math.floor(r() * 1e9) }));
  const d0 = p => Math.hypot(p.x - nodes[0].x, p.y - nodes[0].y), d1 = p => Math.hypot(p.x - nodes[1].x, p.y - nodes[1].y);
  nodes.forEach(p => { const t = d0(p) / (d0(p) + d1(p)); if (!p.hq) { p.own = t > .55 ? 'enemy' : 'neutral'; p.stars = t < .4 ? 1 : t < .7 ? 2 : 3; } });
  nodes[0].own = 'player'; nodes[1].own = 'enemy'; nodes[1].stars = 3; nodes[1].size = 22; nodes[0].size = 22;
  // hyperlanes: spanning tree on distance, plus short extra lanes
  const links = new Set(), add = (a, b) => links.add(Math.min(a, b) + '-' + Math.max(a, b)), dd = (a, b) => Math.hypot(nodes[a].x - nodes[b].x, nodes[a].y - nodes[b].y);
  const inT = new Set([0]);
  while (inT.size < nodes.length) { let best = null; for (const a of inT) for (let b = 0; b < nodes.length; b++) if (!inT.has(b) && (!best || dd(a, b) < best[2])) best = [a, b, dd(a, b)]; add(best[0], best[1]); inT.add(best[1]); }
  addLanes(nodes, links, r);
  assignTraits(nodes, r);
  const fleets = CP.startShips.map((s, i) => ({ id: i + 1, name: s.name, at: 0, moves: CP.fleetMoves }));
  fleets.forEach(fl => fl.liv = newLivery(fleets));
  const units = []; let seq = 1;
  // first ship: the titan cohort chosen at setup, already bound; second ship: infantry and tanks
  const pk = D.cohorts.packages[legPk(f.leg || 0)[f.coh || 0] ?? 0], cid = 'c0';
  const start = [pk.units, CP.startMix || CP.startShips[1].units];
  start.forEach((list, i) => fleets[i] && list.forEach(type => T[type] && units.push(rollPaint({ id: seq++, type, hp: 1, kills: 0, ship: i + 1, liv: { ...fleets[i].liv }, ...(i === 0 ? { coh: { id: cid, tpl: pk.tpl } } : {}) }))));
  const pool = D.units.filter(t => t.theater === 'ground').sort((a, b) => a.cmd - b.cmd);
  const efleets = [{ id: 1, at: 1, ships: 2, units: efleet(26 + f.diff * 6, 1, r), moves: 2 }];
  const eps = nodes.filter(p => p.own === 'enemy' && !p.hq).sort(() => r() - .5).slice(0, 1 + f.diff + Math.floor(n / 20));
  eps.forEach((p, i) => efleets.push({ id: i + 2, at: p.id, ships: 1, units: efleet(8 + p.stars * 5 + f.diff * 3, p.stars >= 3 ? 1 : 0, r), moves: 2 }));
  return { legion: (LEG[f.leg || 0] || {}).id || null, legFleet: 1, lanes2: 1, traitsV: 1, v: 2, rp: (WDm.RESEARCH || { points: { start: 0 } }).points.start, res: [], gw: GW, gh: GH, group: [1], name: f.name || 'Conquest', fac: f.f, foe: f.e, diff: f.diff, econ: f.econ, fog: f.fog, turn: 1, won: 0, lost: 0, supply: [1500, 2500, 3500, 5000][f.econ], nodes, links: [...links].map(s => s.split('-').map(Number)), fleets, units, efleets, seq, fseq: fleets.length + 1, eseq: efleets.length + 1, pending: [], done: null, selF: 1, nameI: 0 };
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
}
// older saves: add the new lanes and planet traits once
function migrate(c) {
  if (!c) return;
  c.units.forEach(nameUnit);
  const rr = rng(c.nodes.length * 7919 + c.turn);
  if (!c.lanes2) { const set = new Set(c.links.map(([a, b]) => Math.min(a, b) + '-' + Math.max(a, b))); addLanes(c.nodes, set, rr); c.links = [...set].map(s => s.split('-').map(Number)); c.lanes2 = 1; save(); }
  if (!c.traitsV) { assignTraits(c.nodes, rr); c.traitsV = 1; save(); }
}
const held = (k, side = 'player') => C.nodes.filter(n => n.trait === k && n.own === side);
const shipCost = () => held('yard').length ? Math.round(CP.shipCost * .6) : CP.shipCost;
const shipYards = () => [0, ...held('yard').map(n => n.id)].filter(id => C.nodes[id].own === 'player');

// cargo bays: each refit lets a ship carry more command. Refits happen at your Home World or a shipyard you hold
const BAYS = [CP.shipCapacity, CP.shipCapacity + 10, CP.shipCapacity + 22, CP.shipCapacity + 36], BAYC = [0, 500, 800, 1200], BAYN = ['Standard bays', 'Cargo bays II', 'Cargo bays III', 'Cargo bays IV'];
const capOf = f => BAYS[(f && f.bay) || 0];
function upBtn(f, locked) {
  const lv = f.bay || 0, nx = lv + 1; if (nx >= BAYS.length) return '<button class="btn" disabled>Bays at maximum</button>';
  const here = shipYards().includes(f.at), ok = here && !locked && C.supply >= BAYC[nx];
  return `<button class="btn" data-c="bay" ${ok ? '' : 'disabled'} title="${here ? `Refit to carry ${BAYS[nx]} command` : 'Refits need your Home World or a shipyard you hold'}">Upgrade bays → ${BAYS[nx]} cmd (${BAYC[nx]})</button>`;
}
// an enemy fleet bought to a command budget: mostly infantry, vehicles and tanks, a few knights,
// and at most `maxBig` titans
function efleet(budget, maxBig, rnd) {
  const pool = D.units.filter(t => t.theater === 'ground'), out = []; let used = 0, bigs = 0, tries = 0;
  const w = t => t.cmd >= 10 ? .5 : /strider/.test(t.cls) ? 1 : t.cls === 'infantry' ? 3 : 2;
  while (used < budget && tries++ < 200) {
    const ok = pool.filter(t => used + t.cmd <= budget + 1 && !(t.cmd >= 10 && bigs >= maxBig)); if (!ok.length) break;
    let x = rnd() * ok.reduce((a, t) => a + w(t), 0), t = ok[0]; for (const o of ok) { x -= w(o); if (x <= 0) { t = o; break; } }
    out.push(t.id); used += t.cmd; if (t.cmd >= 10) bigs++;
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
const enemyAt = id => C.efleets.find(f => f.at === id);
const inCombat = f => C.pending.some(p => p.at === f.at);
// recruiting at a forge world you hold costs half
const forgeHere = () => { const f = C && fleet(C.selF); return !!f && C.nodes[f.at].trait === 'forge' && C.nodes[f.at].own === 'player'; };
const buyPrice = t => forgeHere() ? Math.round(price(t) / 2) : price(t);
// reserves can only be kept at your Home World or a forge world you hold
const depotOK = id => id != null && C.nodes[id] && C.nodes[id].own === 'player' && (id === 0 || C.nodes[id].trait === 'forge');
// resupply (repairs and replacements) costs half again at a forge world you hold
const resup = u => Math.round((1 - u.hp) * price(T[u.type]) * .5 * (forgeHere() ? .5 : 1));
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
    const ring = n.own === 'player' ? cl.p : n.own === 'enemy' ? cl.e : '#8d99a3', pr = n.size, go = reach.has(n.id), fight = C.pending.some(p => p.at === n.id);
    o += `<g class="node${go ? ' go' : ''}" data-planet="${n.id}" transform="translate(${n.x.toFixed(0)} ${n.y.toFixed(0)})"><title>${esc(n.name)}</title>`;
    if (go) o += `<circle r="${pr + 13}" fill="#f0c75e" fill-opacity=".08" stroke="#f0c75e" stroke-dasharray="5 4" stroke-width="2"/>`;
    if (mapPick === n.id) o += `<circle r="${pr + 9}" fill="none" stroke="#fff" stroke-width="1.5"/>`;
    if (fight) o += `<circle r="${pr + 18}" fill="none" stroke="${cl.e}" stroke-width="3" stroke-dasharray="3 4"><animate attributeName="r" values="${pr + 14};${pr + 22};${pr + 14}" dur="1.4s" repeatCount="indefinite"/></circle>`;
    o += `<circle r="${pr + 3.5}" fill="none" stroke="${ring}" stroke-width="3"/><circle r="${pr}" fill="${PLANET[n.id % PLANET.length]}"/><circle r="${pr}" cx="${-pr * .4}" cy="${-pr * .4}" fill="#000" fill-opacity=".35"/><path d="M${-pr * .7} ${pr * .15}q${pr * .6} ${-pr * .45} ${pr * 1.3} ${-pr * .12}" stroke="#fff" stroke-opacity=".25" fill="none"/>`;
    if (n.hq) o += `<text y="5" text-anchor="middle" fill="#fff" font-family="Chakra Petch" font-weight="700" font-size="13">HQ</text>`;
    if (n.trait) { const tr = TRAITS[n.trait], bx = pr * .8 + 6, by = -pr * .8 - 6; o += `<g transform="translate(${bx.toFixed(0)} ${by.toFixed(0)})"><path d="M0 -11L10 -5.5V5.5L0 11L-10 5.5V-5.5Z" fill="#0b1014" stroke="${tr.c}" stroke-width="2"/><text y="4.5" text-anchor="middle" fill="${tr.c}" font-family="Chakra Petch" font-weight="700" font-size="13">${tr.g}</text></g>`; }
    o += `<text y="${pr + 24}" text-anchor="middle" fill="#dfe6eb" fill-opacity=".9" font-family="Chakra Petch" font-size="19" paint-order="stroke" stroke="#05080f" stroke-width="4">${esc(n.name)}</text></g>`;
  }
  const ship = (x, y, c, on, label, tag) => `<g transform="translate(${x} ${y})" ${tag}><path d="M14 0L-9 -8L-4 0L-9 8Z" fill="${c}" stroke="${on ? '#fff' : '#05080f'}" stroke-width="${on ? 2.5 : 1.5}"/>${label}</g>`;
  const byP = {};
  C.fleets.forEach(f => (byP[f.at] = byP[f.at] || []).push(f));
  for (const at in byP) byP[at].forEach((f, i) => { const n = C.nodes[at]; o += ship(n.x - n.size - 22, n.y - 16 + i * 22, f.moves ? cl.p : '#6d7a85', grp().includes(f), `<text x="-14" y="4" text-anchor="end" fill="${f.moves ? cl.p : '#8796a3'}" font-family="Chakra Petch" font-size="16" font-weight="600" paint-order="stroke" stroke="#05080f" stroke-width="3">${esc(f.name)}</text>`, `class="fl" data-fleet="${f.id}" style="cursor:pointer"`); });
  C.efleets.forEach(f => { const n = C.nodes[f.at]; o += ship(n.x + n.size + 22, n.y - 10, cl.e, false, `<text x="14" y="18" fill="${cl.e}" font-family="Chakra Petch" font-size="15" paint-order="stroke" stroke="#05080f" stroke-width="3">${f.units.length} units${(f.ships || 1) > 1 ? ' · ' + f.ships + ' ships' : ''}</text>`, '').replace('M14 0L-9 -8L-4 0L-9 8Z', 'M-14 0L9 -8L4 0L9 8Z'); });
  return o + '</svg>';
}
function showGalaxy() {
  migrate(C);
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
  ${pend ? `<div class="banner fightbar"><span><b class="bad">Combat at ${esc(C.nodes[pend.at].name)}.</b> ${[...C.fleets.filter(f => f.at === pend.at).map(f => esc(f.name)), ...(reserveAt(pend.at).length ? ['your reserve'] : [])].join(' and ')} against an enemy fleet of ${enemyAt(pend.at) ? enemyAt(pend.at).units.length : 0} units. Battle command: yours ${bCap(C.fleets.filter(f => f.at === pend.at).length)}, theirs ${bCap(enemyAt(pend.at) ? enemyAt(pend.at).ships || 1 : 1)}. Ships here cannot move or transfer until it is fought.</span><button class="btn primary" data-c="fight">Open sector map</button></div>` : banner ? `<div class="banner">${banner}</div>` : ''}
  <div class="gmain">
    <aside class="panel gside">
      <h3>Ships <span>${C.fleets.length} / ${CP.maxShips}</span></h3>
      <div class="flist">${C.fleets.map(f => { const u = aboard(f.id); return `<button class="fcard${grp().includes(f) ? ' sel' : ''}" data-fleet="${f.id}" title="Shift-click to add to the group"><b>${esc(f.name)} ${swatch(shipLiv(f))}</b>${legTag(f)}<span>${esc(C.nodes[f.at].name)}</span><span class="pips">${pips(f)}</span><small>${u.length} units · ${cmdOf(u)} / ${capOf(f)} cmd${inCombat(f) ? ' · <span class="bad">in combat</span>' : f.moves ? '' : ' · exhausted'}</small></button>`; }).join('') || '<p class="dim">No ships left.</p>'}</div>
      <p class="dim" style="margin:0">${grp().length > 1 ? `${grp().length} ships selected. ${movers().length} can move together from ${esc(C.nodes[sf.at].name)}.` : 'Shift-click ships to move several together.'}</p>
      <div class="acts"><button class="btn" data-c="allhere" ${sf && C.fleets.filter(f => f.at === sf.at).length > 1 ? '' : 'disabled'}>Select all ships here</button><button class="btn" data-c="manage" ${sf ? '' : 'disabled'}>Manage forces</button><button class="btn" data-c="commission" ${C.fleets.length < CP.maxShips && C.supply >= shipCost() && shipYards().length ? '' : 'disabled'} title="New ship at your Home World, or at a shipyard you hold (select the shipyard first)">Commission ship (${shipCost()})</button></div>
      <div class="pinfo">${pn ? `<h3>${esc(pn.name)}</h3><p>${pn.own === 'player' ? 'Held by you' : pn.own === 'enemy' ? '<span class="bad">Enemy held</span>' : 'Unclaimed'} · ${'★'.repeat(pn.stars)}${'☆'.repeat(3 - pn.stars)}${pn.hq ? ' · capital' : ''} · ${{ desert: 'Desert', urban: 'Urban', forest: 'Forest' }[planetMap(pn).biome]} world${(pn.ruins || []).length ? `, ${pn.ruins.length} ruins from earlier fighting` : ''}${(pn.wrecks || []).length ? `, ${pn.wrecks.length} wrecks on the field` : ''}${pn.trait === 'forge' && pn.found ? ` · forge vaults searched` : ''}</p>${contested(pn) ? `<p class="bad">Contested: you hold ${secCount(pn, 'player')} of ${pn.sec.length} sectors.</p>` : ''}${pn.trait ? `<p class="trait" style="border-color:${TRAITS[pn.trait].c}"><b style="color:${TRAITS[pn.trait].c}">${TRAITS[pn.trait].name}</b><br>Held by you: ${TRAITS[pn.trait].you}<br><span class="dim">Held by the enemy: ${TRAITS[pn.trait].foe}</span>${pn.own !== 'neutral' ? `<br>${pn.own === 'player' ? '<span class="good">Active for you.</span>' : '<span class="bad">Active for the enemy.</span>'}` : ''}</p>` : ''}<p>${pf.length ? 'Your ships: ' + pf.map(f => esc(f.name)).join(', ') : 'No ships of yours here.'}</p>${reserveBox(pn)}<p>${pe ? `<span class="bad">Enemy fleet: ${pe.units.length} units on ${pe.ships || 1} ship${(pe.ships || 1) > 1 ? 's' : ''}</span>` : 'No enemy fleet.'}</p>` : `<p class="dim">Select a ship, then click a planet with a gold ring to move it. Each ship has ${CP.fleetMoves} jumps a turn. Moving onto a planet with an enemy fleet forces a battle.</p>`}</div>
    </aside>
    <div class="panel gmap">${galaxySVG()}<div class="zoom"><button class="btn" data-z="in" aria-label="Zoom in">+</button><button class="btn" data-z="out" aria-label="Zoom out">−</button><button class="btn" data-z="fit">Fit</button><button class="btn" data-z="home">Ships</button></div></div>
  </div>`;
}
function grp() { const g = (C.group || [C.selF]).map(fleet).filter(Boolean); return g.length ? g : C.fleets.slice(0, 1); }
function movers() { const sf = fleet(C.selF); return sf ? grp().filter(f => f.at === sf.at && f.moves > 0 && !inCombat(f)) : []; }
function moveGroup(to) {
  const ms = movers(); if (!ms.length || !nbrs(ms[0].at).includes(to) || C.done) return;
  const n = C.nodes[to], names = ms.map(f => esc(f.name)).join(', ');
  ms.forEach(f => { f.from = f.at; f.at = to; f.moves--; });
  if (enemyAt(to)) { if (!C.pending.some(p => p.at === to)) C.pending.push({ at: to, attack: true }); ms.forEach(f => f.moves = 0); flash(''); }
  else if (n.own !== 'player') { n.own = 'player'; flash(`${names} took ${esc(n.name)}.` + searchForge(n)); if (n.hq === 'enemy') { C.done = 'won'; flash('<b class="good">Enemy capital taken. The campaign is won.</b>'); } }
  else flash(`${names} moved to ${esc(n.name)}.`);
  mapPick = to; save(); showGalaxy();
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
  C.selF = f.id; C.group = [f.id]; mapPick = f.at; fitView(true); zoomAt(.7, C.nodes[f.at].x, C.nodes[f.at].y); vb.x = C.nodes[f.at].x - vb.w / 2; vb.y = C.nodes[f.at].y - vb.h / 2; save(); showGalaxy();
}
document.addEventListener('wheel', e => { if (!e.target.closest || !e.target.closest('.gmap') || !$('gsvg')) return; e.preventDefault(); const p = svgPt(e); zoomAt(e.deltaY < 0 ? .85 : 1.18, p.x, p.y); }, { passive: false });
document.addEventListener('pointerdown', e => { if (e.button !== 0 || !e.target.closest || !e.target.closest('#gsvg')) return; drag = { x: e.clientX, y: e.clientY, vx: vb.x, vy: vb.y, sc: svgPt(e).sc }; dragged = false; });
document.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 5) dragged = true; if (dragged) { vb.x = drag.vx - dx * drag.sc; vb.y = drag.vy - dy * drag.sc; $('gsvg').setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`); } });
document.addEventListener('pointerup', () => { drag = null; });
function endTurn() {
  const msg = [];
  C.turn++;
  const income = 100 + 50 * C.nodes.filter(x => x.own === 'player').length + 150 * held('forge').length; C.supply += income; msg.push(`Turn ${C.turn}: supply +${income}${held('forge').length ? ' (forge worlds included)' : ''}.`);
  if (held('lab').length) { C.rp = (C.rp ?? RS.points.start) + held('lab').length; msg.push(`Research stations: +${held('lab').length} RP.`); }
  const docks = held('dock').map(n => n.id); let fixed = 0;
  C.units.forEach(u => { const at = u.ship != null ? (fleet(u.ship) || {}).at : u.at; if (docks.includes(at) && u.hp < 1 && !C.pending.some(p => p.at === at)) { u.hp = 1; fixed++; } });
  if (fixed) msg.push(`Repair docks restored ${fixed} units.`);
  C.fleets.forEach(f => f.moves = CP.fleetMoves + held('relay').length);
  // the enemy expands its fleets: ships join at the capital or an enemy-held shipyard, bringing more troops
  const eYards = new Set([1, ...held('yard', 'enemy').map(n => n.id)]);
  for (const e of C.efleets) {
    e.ships = e.ships || 1;
    const p = (eYards.has(e.at) ? .45 : .12) + C.diff * .04;
    if (e.ships < 5 && Math.random() < p) { e.ships++; e.units.push(...efleet(10 + C.diff * 3 + Math.min(12, C.turn * .5), C.turn >= 6 ? 1 : 0, Math.random)); if (e.ships >= 3) msg.push(`<span class="bad">An enemy fleet at ${esc(C.nodes[e.at].name)} grew to ${e.ships} ships.</span>`); }
  }
  // enemy fleets advance
  for (const e of C.efleets) {
    if (contested(C.nodes[e.at])) continue;
    if (held('dock', 'enemy').some(n => n.id === e.at) && e.units.length < 24) e.units.push(e.units[Math.floor(Math.random() * e.units.length)]);
    for (let k = 0; k < 2 + held('relay', 'enemy').length; k++) {
      if (Math.random() > .6 + C.diff * .12) break;
      const nx = step(e.at, id => C.nodes[id].own !== 'enemy' || C.fleets.some(f => f.at === id) || reserveAt(id).length > 0);
      if (nx == null || enemyAt(nx)) break;
      e.at = nx; const n = C.nodes[nx];
      if (C.fleets.some(f => f.at === nx) || reserveAt(nx).length) { if (!C.pending.some(p => p.at === nx)) C.pending.push({ at: nx, attack: false }); msg.push(`<b class="bad">An enemy fleet attacks ${esc(n.name)}.</b>`); break; }
      if (n.own !== 'enemy') { msg.push(`<span class="bad">${esc(n.name)} fell to the enemy.</span>`); n.own = 'enemy'; if (n.hq === 'player') { C.done = 'lost'; msg.push('<b class="bad">Your Home World has fallen. The campaign is lost.</b>'); } }
    }
  }
  const every = held('forge', 'enemy').length >= 2 ? 1 : 2;
  if ((C.turn % every === 0 || (held('forge', 'enemy').length && Math.random() < .3)) && C.nodes[1].own === 'enemy' && !enemyAt(1)) {
    const budget = 14 + C.diff * 4 + Math.min(24, C.turn * 1.2) + 8 * Math.min(1, held('yard', 'enemy').length), big = C.turn >= 6 || held('lab', 'enemy').length ? 1 : 0;
    C.efleets.push({ id: C.eseq++, at: 1, moves: 2, ships: 1 + Math.min(2, Math.floor(C.turn / 8)), units: efleet(budget, big + Math.min(1, held('lab', 'enemy').length), Math.random) });
    msg.push('A new enemy fleet left their capital.');
  }
  // planets still contested: whoever has the initiative attacks another sector. Leaving a contested planet gives it up
  C.nodes.filter(contested).forEach(n => {
    if (!enemyAt(n.id)) { n.sec.forEach(c => c.own = 'player'); delete n.cont; if (n.own !== 'player') { n.own = 'player'; msg.push(`The enemy left ${esc(n.name)}: it is yours.`); } return; }
    if (!forcesAt(n.id)) { n.sec.forEach(c => c.own = 'enemy'); delete n.cont; if (n.own === 'player') n.own = 'enemy'; msg.push(`<span class="bad">You left ${esc(n.name)}: the enemy holds every sector.</span>`); return; }
    if (!C.pending.some(p => p.at === n.id)) { C.pending.push({ at: n.id, attack: n.cont !== 'defend' }); msg.push(`<b class="${n.cont === 'defend' ? 'bad' : 'good'}">${esc(n.name)} is contested: ${n.cont === 'defend' ? 'the enemy pushes into another sector' : 'your forces can push into another sector'}.</b>`); }
  });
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
  return { vehicle: ['Commander', 'Driver', 'Gunner'], tank: ['Commander', 'Driver', 'Gunner', 'Loader'], walker: ['Pilot', 'Gunner'], strider_l: ['Pilot', 'Sensor officer'], strider_m: ['Pilot', 'Gunner', 'Sensor officer'], strider_r: ['Pilot', 'Gunner', 'Missile officer'], huntframe: ['Commander', 'Pilot', 'Gunner', 'Engineer'], battleframe: ['Commander', 'Pilot', 'Gunner', 'Turret gunner', 'Engineer'], siegeframe: ['Princeps', 'Pilot', 'Bombard master', 'Loader crew', 'Gunner', 'Engineer'], warframe: ['Commander', 'Pilot', 'Gunner', 'Missile officer', 'Engineer'], artillery: ['Section lead', 'Loader', 'Gunner'] }[t.cls] || ['Crew'];
}
function showShip() {
  const f = fleet(C.selF); if (!f) return showGalaxy();
  const pl = C.nodes[f.at], locked = inCombat(f);
  const res = D.units.filter(t => t.theater === 'ground'), mine = aboard(f.id), resv = reserveAt(f.at);
  let s = null, r = null;
  if (sel) { if (sel.kind === 'res') s = T[sel.id]; else { r = C.units.find(x => x.id == sel.id); s = r && T[r.type]; } if (!s) sel = null; }
  const fits = t => cmdOf(mine) + t.cmd <= capOf(f);
  const allRes = mine.concat(resv).reduce((a, u) => a + resup(u), 0), rc = r ? resup(r) : 0;
  const canBuy = sel && sel.kind === 'res' && tier(s) <= unlocked() && C.supply >= buyPrice(s) && !locked;
  const others = C.fleets.filter(o => o.id !== f.id && o.at === f.at);
  $('camp').innerHTML = `
  <div class="panel ctop"><div><b>${esc(f.name)}</b>${legTag(f)}<small>at ${esc(pl.name)} · ${f.moves} of ${CP.fleetMoves + held('relay').length} jumps left${locked ? ' · <span class="bad">in combat</span>' : ''}</small></div>
    <div class="tabs">${C.fleets.map(o => `<button class="btn${o.id === f.id ? ' on' : ''}" data-tab="${o.id}">${esc(o.name)}</button>`).join('')}</div>
    <div><small>Supply ${C.supply}</small></div></div>
  ${banner ? `<div class="banner">${banner}</div>` : ''}
  <div class="cmain">
    <section class="panel ccol"><h3>Reinforcements <span>${forgeHere() ? '<b class="good" title="Recruiting and resupply both cost half at a forge world you hold">Forge world: half price recruits and resupply</b> · ' : ''}Supply ${C.supply} · drag a card to recruit</span></h3><div class="ucards">${res.map(t => card('res', t.id, t)).join('')}</div>
      <div class="acts"><button class="btn" data-c="recruit" ${canBuy && depotOK(f.at) ? '' : 'disabled'} title="${depotOK(f.at) ? '' : 'Reserves can only be kept at your Home World or a forge world you hold'}">Recruit to reserve${sel && sel.kind === 'res' ? ' (' + buyPrice(s) + ')' : ''}</button><button class="btn" data-c="recruitship" ${canBuy && fits(s) ? '' : 'disabled'}>Recruit to ship</button></div></section>
    <section class="panel ccol" data-drop="resv"><h3>Reserve <span>at ${esc(pl.name)} · ${resv.length} units${depotOK(f.at) ? '' : ' · <span class="bad">no depot here</span>'}</span></h3><div class="ucards">${resv.map(x => card('resv', x.id, T[x.type], x)).join('') || `<span class="dim">${depotOK(f.at) ? 'No units in reserve here. Recruit units, or unload them from a ship to keep them here.' : 'Reserves are only kept at your Home World or a forge world you hold. Use Move to … to pass units between ships here.'}</span>`}</div>
      <div class="acts">${locked ? '<span class="bad" style="font-size:13px;margin-right:auto">No transfers during combat.</span>' : ''}<button class="btn" data-c="dismiss" ${r ? '' : 'disabled'}>Dismiss</button><button class="btn" data-c="board" ${r && r.ship == null && !locked && fits(T[r.type]) ? '' : 'disabled'}>Load onto ship →</button></div></section>
    <section class="panel ccol" data-drop="ship"><h3>${esc(f.name)}<span>${swatch(shipLiv(f))} ${cmdOf(mine)} / ${capOf(f)} command · ${BAYN[f.bay || 0]}</span></h3><div class="ucards">${mine.map(x => card('mine', x.id, T[x.type], x)).join('') || '<span class="dim">This ship is empty.</span>'}</div>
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

// ---------- battle hand-off ----------
function startBattle() {
  const p = C.pending[0]; if (!p) return;
  const n = C.nodes[p.at], e = enemyAt(p.at), here = C.fleets.filter(f => f.at === p.at);
  const sent = C.units.filter(u => here.some(f => f.id == u.ship) || (u.ship == null && u.at === p.at));
  const cell = p.sec != null ? secs(n)[p.sec] : null;
  C.inBattle = { at: p.at, attack: p.attack, ships: here.map(f => f.id), sec: p.sec }; save();
  $('camp').hidden = true;
  const fort = n.trait === 'fortress' && n.own !== 'neutral' ? n.own : null;
  A.start('ground', { fort, camp: true, role: p.attack ? 'attack' : 'defend', ships: here.length, eships: e ? e.ships || 1 : 1, roster: sent.map(u => ({ ...u, paint: paintOf(u), leg: C.legion && u.ship != null && u.ship == C.legFleet ? C.legion : null })), livery: { ...shipLiv(here[0] || C.fleets[0] || { liv: C.homeLiv || newLivery([]) }), pats: LV.patterns }, enemy: e ? e.units : [], fog: C.fog, seed: 1000 + n.id * 17 + C.turn, map: planetMap(n, cell), aiMult: [.6, .85, 1.1, 1.4][C.diff ?? 1] || .85, resMult: [.6, 1, 1.4, 2][C.econ], colors: { player: COLS().p, enemy: COLS().e }, title: `${n.name}${cell ? ' · ' + cell.name : ''} · ${p.attack ? 'assault' : 'defence'}${fort ? ' · fortress ' + (fort === 'player' ? '(yours)' : '(enemy)') : ''}` });
}
// each planet keeps one battlefield: its biome and map seed are fixed the first time it is fought over
// each sector of a planet has its own battlefield, keeping its own ruins and wrecks
function planetMap(n, cell) { if (!n.biome) n.biome = ['desert', 'urban', 'forest'][Math.floor(Math.random() * 3)]; if (!n.mapSeed) n.mapSeed = 1 + Math.floor(Math.random() * 1e9); const k = cell || n; return { seed: cell ? (n.mapSeed + (cell.id + 1) * 7919) % 2147483647 : n.mapSeed, biome: n.biome, ruins: k.mapV === 2 ? k.ruins || [] : [], wrecks: k.mapV === 2 ? k.wrecks || [] : [] }; }
// ---------- planet sectors: a contested planet is fought over one sector at a time ----------
const SECW = 1000, SECH = 620, SECA = ['Ashfall', 'Cinder', 'Hollow', 'Iron', 'Saltmarsh', 'Gallows', 'Kiln', 'Sable', 'Pyre', 'Vigil', 'Rust', 'Grave', 'Ember', 'Thorn', 'Glass', 'Vesper', 'Bleak', 'Mourn', 'Cobalt', 'Lantern'], SECB = ['Ridge', 'Basin', 'Spire', 'Causeway', 'Delta', 'Reach', 'Mesa', 'Gate', 'Flats', 'Steppe', 'Crags', 'Hold', 'Trench', 'Narrows', 'Fields', 'Works'];
// cells are a Voronoi split of the planet face; each edge remembers which neighbour cut it, which gives adjacency
function makeSectors(n) {
  // 15 to 20 sectors: more for richer worlds and capitals. Points are spread by best-candidate sampling
  const r = rng(n.id * 977 + (n.mapSeed || 1)), K = 14 + n.stars + (n.hq ? 3 : 0), pts = [];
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
    return { id: i, name: names[i % names.length], vp: 1 + Math.floor(r() * 3), x: Math.round(cx), y: Math.round(cy), poly: poly.map(v => [Math.round(v.x), Math.round(v.y)]), nb: [...new Set(poly.map(v => v.t).filter(t => t >= 0))], own: n.own === 'player' ? 'player' : 'enemy' };
  });
  cells.forEach(c => c.nb.forEach(j => { if (!cells[j].nb.includes(c.id)) cells[j].nb.push(c.id); }));
  return cells;
}
// older saves made 5 to 8 sectors; remake them at the new size unless a fight is under way
const secs = n => { if (n.sec && n.sec.length < 15 && !(n.sec.some(c => c.own === 'player') && n.sec.some(c => c.own === 'enemy'))) n.sec = null; return n.sec || (n.sec = makeSectors(n)); };
const secCount = (n, side) => secs(n).filter(c => c.own === side).length;
const contested = n => !!n.sec && secCount(n, 'player') > 0 && secCount(n, 'enemy') > 0;
const forcesAt = at => C.fleets.some(f => f.at === at) || reserveAt(at).length > 0;
// a fresh landing: the newcomer gets one edge sector, the holder keeps the rest
function landing(n, attack) {
  const cs = secs(n); if (contested(n)) return;
  const holder = attack ? 'enemy' : 'player', lander = attack ? 'player' : 'enemy';
  cs.forEach(c => { c.own = holder; delete c.land; });
  const edge = cs.slice().sort((a, b) => attack ? a.x - b.x : b.x - a.x)[0]; edge.own = lander; edge.land = lander;
  const next = edge.nb.map(j => cs[j]).sort((a, b) => attack ? a.x - b.x : b.x - a.x)[0]; if (next) next.own = lander; // a landing takes the beachhead and one sector beside it
}
// sectors cut off from every sector you can land in (your landing zone and the edge cells) are unsupplied
function supplied(n, side) {
  const cs = secs(n), seen = new Set(), q = cs.filter(c => c.own === side && c.land === side).map(c => c.id);
  if (!q.length) cs.filter(c => c.own === side && c.poly.some(([x, y]) => x <= 0 || y <= 0 || x >= SECW || y >= SECH)).forEach(c => q.push(c.id));
  while (q.length) { const id = q.pop(); if (seen.has(id)) continue; seen.add(id); cs[id].nb.forEach(j => { if (cs[j].own === side) q.push(j); }); }
  return seen;
}
const targets = (n, side) => secs(n).filter(c => c.own !== side && c.nb.some(j => secs(n)[j].own === side));
let secPick = null;
function showSectors() {
  const p = C.pending[0]; if (!p) return showGalaxy();
  const n = C.nodes[p.at], e = enemyAt(p.at); landing(n, p.attack);
  const cs = secs(n), mine = p.attack ? 'player' : 'enemy', tg = targets(n, mine);
  if (!p.attack && (p.tgt == null || !tg.some(c => c.id === p.tgt))) p.tgt = tg[Math.floor(Math.random() * tg.length)].id;
  if (p.attack && (secPick == null || !tg.some(c => c.id === secPick))) secPick = tg[0] ? tg[0].id : null;
  const tgt = p.attack ? secPick : p.tgt, sp = supplied(n, 'player'), se = supplied(n, 'enemy'), cl = COLS();
  const fill = c => c.own === 'player' ? cl.p : cl.e;
  const svg = `<svg id="ssvg" viewBox="-10 -10 ${SECW + 20} ${SECH + 20}" preserveAspectRatio="xMidYMid meet"><rect x="0" y="0" width="${SECW}" height="${SECH}" fill="#0c1218" stroke="#2a3640"/>
    ${cs.map(c => { const go = p.attack && tg.includes(c), on = c.id === tgt, uns = !(c.own === 'player' ? sp : se).has(c.id);
      return `<g class="sec${go ? ' go' : ''}" ${go ? `data-sec="${c.id}" style="cursor:pointer"` : ''}><polygon points="${c.poly.map(v => v.join(',')).join(' ')}" fill="${fill(c)}" fill-opacity="${on ? .5 : .2}" stroke="${on ? '#f2c14e' : '#0c1218'}" stroke-width="${on ? 5 : 3}" stroke-linejoin="round"/>
      <text x="${c.x}" y="${c.y - 8}" text-anchor="middle" fill="#e6edf2" font-family="Chakra Petch" font-size="15" font-weight="600" paint-order="stroke" stroke="#05080f" stroke-width="4">${esc(c.name)}</text>
      <text x="${c.x}" y="${c.y + 12}" text-anchor="middle" fill="#c7d0d8" font-size="12" paint-order="stroke" stroke="#05080f" stroke-width="3">${c.vp} VP${c.land ? ' · landing' : ''}</text>
      ${uns ? `<text x="${c.x}" y="${c.y + 28}" text-anchor="middle" fill="#ff7a6b" font-size="11" font-weight="700" letter-spacing="1" paint-order="stroke" stroke="#05080f" stroke-width="3">UNSUPPLIED</text>` : ''}</g>`; }).join('')}
    ${tgt != null ? `<circle cx="${cs[tgt].x}" cy="${cs[tgt].y - 34}" r="8" fill="none" stroke="#f2c14e" stroke-width="3"/><path d="M${cs[tgt].x - 12} ${cs[tgt].y - 34}h24M${cs[tgt].x} ${cs[tgt].y - 46}v24" stroke="#f2c14e" stroke-width="2"/>` : ''}</svg>`;
  const t = tgt != null ? cs[tgt] : null, hp = cs.filter(c => c.own === 'player'), he = cs.filter(c => c.own === 'enemy');
  const vp = side => cs.filter(c => c.own === side).reduce((a, c) => a + c.vp, 0);
  $('dlg').hidden = true;
  $('camp').innerHTML = `
  <div class="panel ctop gtop"><div><b>${esc(n.name)}</b><small>Planetary contention · turn ${C.turn}</small></div>
    <div class="gstat"><span>Your sectors <b class="good">${hp.length}</b> · ${vp('player')} VP</span><span>Enemy sectors <b class="bad">${he.length}</b> · ${vp('enemy')} VP</span><span>Enemy forces <b>${e ? e.units.length : 0}</b> units</span></div>
    <div class="gbtns"><button class="btn" data-c="galaxy">← Galaxy map</button></div></div>
  <div class="gmain">
    <aside class="panel gside">
      <h3>${p.attack ? 'Your assault' : 'Enemy assault'}</h3>
      <p>${p.attack ? 'You have the initiative. Pick an enemy sector next to one you hold and attack it: you must take every point on that battlefield before the clock runs out.' : `The enemy is attacking <b>${esc(t.name)}</b>. Hold the points until the clock runs out to keep it.`}</p>
      ${t ? `<div class="pinfo"><h3>${esc(t.name)}</h3><p>${t.own === 'player' ? 'Held by you' : '<span class="bad">Enemy held</span>'} · ${t.vp} VP</p><p class="dim">Borders: ${t.nb.map(j => esc(cs[j].name)).join(', ')}</p></div>` : ''}
      <p class="dim">Win and the sector is yours. Take every sector, or destroy every enemy unit on the planet, and the planet falls. Lose your last sector and your forces are thrown off. Sectors cut off from your landing zone are unsupplied.</p>
      <div class="acts"><button class="btn primary" data-c="secgo" ${t ? '' : 'disabled'}>${p.attack ? 'Assault' : 'Defend'} ${t ? esc(t.name) : ''}</button></div>
    </aside>
    <div class="panel gmap smap">${svg}</div>
  </div>`;
}
A.onEnd = res => {
  if (!C || !C.inBattle) return showFront('single');
  const b = C.inBattle, n = C.nodes[b.at], cell = b.sec != null && n.sec ? n.sec[b.sec] : null, mk = cell || n;
  if (res.map) { mk.ruins = res.map.ruins; mk.wrecks = res.map.wrecks || []; mk.mapV = 2; }
  const ships = new Set(b.ships), e = enemyAt(b.at);
  const fought = u => ships.has(u.ship) || (u.ship == null && u.at === b.at);
  C.units = C.units.filter(u => !fought(u) || res.surv.some(s => s.ref === u.id));
  const keep = s => s.paint ? { pat: s.paint.pat, pseed: s.paint.seed, liv: { p: s.paint.p, s: s.paint.s, t: s.paint.t } } : {};
  res.surv.forEach(s => { const u = C.units.find(y => y.id === s.ref); if (u) { u.hp = s.hp; u.kills = s.kills; u.bat = (u.bat || 0) + 1; if (res.kind === 'win') u.wins = (u.wins || 0) + 1; if (s.coh) u.coh = s.coh; else delete u.coh; } else C.units.push(b.ships.length ? { id: C.seq++, type: s.type, hp: s.hp, kills: s.kills, ship: b.ships[0], ...keep(s), ...(s.coh ? { coh: s.coh } : {}) } : { id: C.seq++, type: s.type, hp: s.hp, kills: s.kills, ship: null, at: b.at, ...keep(s), ...(s.coh ? { coh: s.coh } : {}) }); });
  pruneCohorts();
  const msg = [];
  const gone = C.fleets.filter(f => ships.has(f.id) && !aboard(f.id).length);
  if (gone.length) { C.fleets = C.fleets.filter(f => !gone.includes(f)); msg.push(`<span class="bad">Lost with all hands: ${gone.map(f => esc(f.name)).join(', ')}.</span>`); }
  const capture = () => { if (n.own !== 'player') { n.own = 'player'; const fnd = searchForge(n); if (fnd) msg.push(fnd); if (n.hq === 'enemy') { C.done = 'won'; msg.push('<b class="good">Enemy capital taken. The campaign is won.</b>'); } } };
  const thrownOff = () => {
    C.fleets.filter(f => ships.has(f.id) || f.at === b.at).forEach(f => { const back = [f.from, ...nbrs(f.at)].find(i => i != null && i !== f.at && !enemyAt(i)); if (back != null) f.at = back; f.moves = 0; msg.push(`${esc(f.name)} fell back to ${esc(C.nodes[f.at].name)}.`); });
    const caught = reserveAt(b.at); if (caught.length) { C.units = C.units.filter(u => !caught.includes(u)); msg.push(`${caught.length} reserve units at ${esc(n.name)} were captured.`); }
    if (n.sec) n.sec.forEach(c => c.own = 'enemy'); delete n.cont;
    if (n.own === 'player') { n.own = 'enemy'; if (n.hq === 'player') { C.done = 'lost'; msg.push('<b class="bad">Your Home World has fallen. The campaign is lost.</b>'); } }
  };
  if (cell) {
    // sector battle: the planet only changes hands when one side holds every sector or has no troops left on it
    const k = n.sec.length, mineN = () => secCount(n, 'player');
    if (e) { e.units = res.esurv; if (!e.units.length) C.efleets = C.efleets.filter(x => x !== e); }
    const eLeft = enemyAt(b.at);
    if (res.kind === 'win') {
      C.won++; const gain = 60 * n.stars + 40 * cell.vp; C.supply += gain; C.rp = (C.rp ?? RS.points.start) + RS.points.win;
      cell.own = 'player';
      msg.unshift(`<b class="good">${b.attack ? 'Took' : 'Held'} ${esc(cell.name)} on ${esc(n.name)}.</b> +${gain} supply, +${RS.points.win} research points.`);
      if (!eLeft || !secCount(n, 'enemy')) {
        if (eLeft) { C.efleets = C.efleets.filter(x => x !== eLeft); msg.push(`With no ground left to hold, the last ${eLeft.units.length} enemy units on ${esc(n.name)} were destroyed.`); }
        else msg.push(`No enemy forces remain on ${esc(n.name)}.`);
        n.sec.forEach(c => c.own = 'player'); delete n.cont; capture();
      } else { n.cont = 'attack'; msg.push(`${esc(n.name)} is still contested: you hold ${mineN()} of ${k} sectors and ${eLeft.units.length} enemy units remain. You have the initiative next turn.`); }
    } else {
      C.lost++; C.rp = (C.rp ?? RS.points.start) + RS.points.loss;
      if (!b.attack) cell.own = 'enemy';
      msg.unshift(`<b class="bad">${res.kind === 'retreat' ? 'Withdrew from' : b.attack ? 'Failed to take' : 'Lost'} ${esc(cell.name)} on ${esc(n.name)}.</b> ${res.surv.length} units survived.`);
      if (!eLeft) { n.sec.forEach(c => c.own = 'player'); delete n.cont; msg.push(`The enemy has no forces left on ${esc(n.name)}.`); capture(); }
      else if (res.kind === 'retreat' || !mineN() || !forcesAt(b.at)) thrownOff();
      else { n.cont = 'defend'; msg.push(`You still hold ${mineN()} of ${k} sectors. The enemy has the initiative next turn.`); }
    }
  } else if (res.kind === 'win') {
    C.won++; const gain = 200 * n.stars; C.supply += gain; C.rp = (C.rp ?? RS.points.start) + RS.points.win;
    C.efleets = C.efleets.filter(x => x !== e);
    msg.unshift(`<b class="good">Victory at ${esc(n.name)}.</b> Enemy fleet destroyed, +${gain} supply, +${RS.points.win} research points.`);
    capture();
  } else {
    C.lost++; C.rp = (C.rp ?? RS.points.start) + RS.points.loss;
    if (e) { e.units = res.esurv; if (!e.units.length) C.efleets = C.efleets.filter(x => x !== e); }
    msg.unshift(`<b class="bad">${res.kind === 'retreat' ? 'Withdrew from' : 'Defeat at'} ${esc(n.name)}.</b> ${res.surv.length} units survived.`);
    if (enemyAt(b.at)) thrownOff();
  }
  C.pending.shift(); C.inBattle = null;
  if (!C.fleets.some(f => f.id === C.selF)) C.selF = C.fleets[0] && C.fleets[0].id;
  C.group = (C.group || []).filter(id => C.fleets.some(f => f.id === id));
  if (!C.fleets.length && !C.done && C.supply < CP.shipCost) { C.done = 'lost'; msg.push('<b class="bad">No ships and no supply to build one. The campaign is lost.</b>'); }
  flash(msg.join(' ')); sel = null; save(); showGalaxy();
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
  if (d.nav) return showFront(d.nav);
  if (d.fs) { A.speed = +d.fs; return showFront('options'); }
  if (d.act === 'quick') { $('front').hidden = true; if (C) C.inBattle = null; return A.start('ground'); }
  if (d.act === 'newcamp') return newForm();
  if (d.act === 'continue') { vb = null; banner = ''; return showGalaxy(); }
  if (d.act === 'wipe') { C = null; save(); return showFront('options'); }
  if (d.act === 'closedlg') { $('dlg').hidden = true; return; }
  if (d.fac) { const k = d.fac, other = k === 'f' ? 'e' : 'f'; let v = form[k]; do v = (v + +d.d + FAC.length) % FAC.length; while (v === form[other]); form[k] = v; return showForm(); }
  if (d.ff) { form[d.ff] = +d.v; if (d.ff === 'leg') form.coh = 0; return showForm(); }
  if (d.act === 'create') { vb = null; C = makeCampaign(form); sel = null; mapPick = 0; banner = 'Campaign started. Select a ship and click a planet with a gold ring to move it.'; save(); return showGalaxy(); }
  if (!C) return;
  if (d.fleet != null && !(e.shiftKey || e.ctrlKey || e.metaKey)) { const now = performance.now(), dbl = lastFleetClick.id === +d.fleet && now - lastFleetClick.t < 450; lastFleetClick = { id: +d.fleet, t: dbl ? 0 : now }; if (dbl) return jumpToShip(+d.fleet); }
  if (d.fleet != null) { const id = +d.fleet; if (e.shiftKey || e.ctrlKey || e.metaKey) { const g = grp().map(f => f.id); C.group = g.includes(id) ? g.filter(x => x !== id) : [...g, id]; if (!C.group.length) C.group = [id]; C.selF = C.group.includes(C.selF) ? C.selF : C.group[0]; } else { C.selF = id; C.group = [id]; } mapPick = fleet(C.selF).at; save(); return showGalaxy(); }
  if (d.z) { if (d.z === 'fit') fitView(); else if (d.z === 'home') fitView(true); else zoomAt(d.z === 'in' ? .75 : 1.33, vb.x + vb.w / 2, vb.y + vb.h / 2); return showGalaxy(); }
  if (d.sec != null) { secPick = +d.sec; return showSectors(); }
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
      case 'fight': secPick = null; return showSectors();
      case 'secgo': { const p = C.pending[0]; if (!p) return; p.sec = p.attack ? secPick : p.tgt; if (p.sec == null) return; return startBattle(); }
      case 'allhere': { const sf = fleet(C.selF); C.group = C.fleets.filter(f => f.at === sf.at).map(f => f.id); save(); return showGalaxy(); }
      case 'manage': banner = ''; sel = null; return showShip();
      case 'galaxy': banner = ''; return showGalaxy();
      case 'commission': {
        const name = CP.shipNames[C.nameI++ % CP.shipNames.length];
        const yd = shipYards(), at = yd.includes(mapPick) ? mapPick : yd[0]; if (at == null) return;
        C.supply -= shipCost(); const nf = { id: C.fseq++, name, at, moves: 0, liv: newLivery() }; C.fleets.push(nf); C.selF = nf.id; C.group = [nf.id];
        flash(`${esc(name)} commissioned at ${esc(C.nodes[at].name)}. It can move next turn. Recruit units onto it from Manage forces.`); save(); return showGalaxy();
      }
      case 'recruit': case 'recruitship': if (T[sel.id].def && !pendFit) { const t = T[sel.id]; return openLoadout(t, { okLabel: `Recruit (${buyPrice(t)})`, onOk: fit => { pendFit = fit; doAction(c); pendFit = null; } }); }
    }
    switch (c) {
      case 'recruit': { if (!depotOK(f.at)) return; const t = T[sel.id]; C.supply -= buyPrice(t); C.units.push(rollPaint({ id: C.seq++, type: t.id, hp: 1, kills: 0, ship: null, at: f.at, ...(pendFit ? { fit: pendFit } : {}) })); banner = `${esc(t.name)} recruited into the reserve at ${esc(C.nodes[f.at].name)}.`; break; }
      case 'recruitship': { const t = T[sel.id]; C.supply -= buyPrice(t); C.units.push(rollPaint({ id: C.seq++, type: t.id, hp: 1, kills: 0, ship: f.id, liv: { ...shipLiv(f) }, ...(pendFit ? { fit: pendFit } : {}) })); banner = `${esc(t.name)} recruited aboard ${esc(f.name)}.`; break; }
      case 'board': paintOf(r); if (!r.liv) r.liv = { ...shipLiv(f) }; r.ship = f.id; delete r.at; sel = { kind: 'mine', id: r.id }; break;
      case 'unload': if (!depotOK(f.at)) return; r.ship = null; r.at = f.at; sel = { kind: 'resv', id: r.id }; break;
      case 'xfer': { const o = fleet(+xferTo); if (!o || o.at !== f.at || inCombat(f) || inCombat(o) || !r || r.ship != f.id || cmdOf(aboard(o.id)) + T[r.type].cmd > capOf(o)) return; r.ship = o.id; banner = `${esc(T[r.type].name)} moved to ${esc(o.name)}.`; sel = null; break; }
      case 'resup': C.supply -= resup(r); r.hp = 1; break;
      case 'resupall': aboard(f.id).concat(reserveAt(f.at)).forEach(u => { C.supply -= resup(u); u.hp = 1; }); break;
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
  else if (dragCard.kind === 'res' && C.supply < buyPrice(t)) why = 'Not enough supply.';
  else if ((act === 'recruitship' || act === 'board') && !fits(t)) why = `${esc(f.name)} has no room for that unit.`;
  if (why) { banner = `<span class="bad">${why}</span>`; return showShip(); }
  doAction(act);
});
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('dlg').hidden) $('dlg').hidden = true; });
showFront('home');
}
