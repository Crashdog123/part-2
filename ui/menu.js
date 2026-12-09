// Front end menus and the conquest campaign layer. Battles run in game.js.
{
const D = window.GAME_DATA, A = window.GameAPI, T = A.TYPES;
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const rng = seed => () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const FAC = D.factionList;
const SAVE = 'cmdui.campaign.v1';
const DIFF = ['Easy', 'Normal', 'Hard', 'Brutal'], ECON = ['Low', 'Medium', 'High', 'Very high'], SIZE = ['Small', 'Medium', 'Large', 'Very large'];

const price = t => (t.cost.credits || 0) + (t.cost.alloys || 0) + (t.cost.fuel || 0);
const tier = t => t.cmd <= 3 ? 0 : t.cmd <= 6 ? 1 : 2;
const vet = k => k >= 9 ? 3 : k >= 5 ? 2 : k >= 2 ? 1 : 0;
let C = migrate(load()), sel = null, banner = '', form = null, mapSel = null, screen = 'home';
function load() { try { return JSON.parse(localStorage.getItem(SAVE)); } catch (e) { return null; } }
function migrate(c) { if (c && c.army == null) { c.army = 0; c.foes = []; c.fseq = 1; c.defend = false; c.nodes.forEach(n => n.type = 'ground'); c.roster = c.roster.filter(r => T[r.type] && T[r.type].theater === 'ground'); } return c; }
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
      ${C ? `<button class="fbtn" data-act="continue"><b>Continue conquest</b><span>${esc(C.name)} · operation day ${C.day} · ${C.won} won, ${C.lost} lost</span></button>` : ''}
      <button class="fbtn" data-act="newcamp"><b>Conquest (dynamic campaign)</b><span>Move your battlegroup from planet to planet and take them in land battles</span></button>
      <button class="fbtn" data-act="quick"><b>Quick battle</b><span>A single land battle</span></button></div>`,
    multi: note('Multiplayer', '<p>Not in this prototype yet. Lobbies and matchmaking will live here.</p>'),
    extras: note('Extras', '<p>Unit codex, replays and editor tools will live here.</p>'),
    credits: note('Credits', '<p>Design: kk</p><p>Interface prototype built with Claude.</p><p>All units and factions are placeholders.</p>'),
    options: `<div class="panel menu" style="width:min(420px,100%)"><h2>Options</h2><div class="lbl">Game speed</div><div class="row">${[.5, 1, 2].map(v => `<button class="btn${A.speed === v ? ' on' : ''}" data-fs="${v}">${v}×</button>`).join('')}</div>
      ${[['hp', 'Always show health bars'], ['sight', 'Show sight ranges of selection'], ['grid', 'Map grid']].map(([k, n]) => `<label>${n} <input type="checkbox" data-fo="${k}" ${A.opt[k] ? 'checked' : ''}></label>`).join('')}
      ${C ? '<button class="btn" data-act="wipe">Delete saved campaign</button>' : ''}</div>`,
    exit: note('Exit', '<p>Close this tab to leave. Campaign progress is saved in this browser after every change.</p>')
  }[sc];
}

// ---------- new conquest dialog ----------
function newForm() { form = { name: 'Operation ' + (1 + Math.floor(Math.random() * 90)), f: 0, e: 1, region: 'mixed', diff: 1, econ: 1, size: 1, fog: true }; showForm(); }
function showForm() {
  const f = form, row = (lab, arr, key) => `<label>${lab}</label><div class="opts">${arr.map((n, i) => `<button class="opt${f[key] === i ? ' on' : ''}" data-ff="${key}" data-v="${i}">${n}</button>`).join('')}</div>`;
  $('dlg').innerHTML = `<div class="panel dlg"><header><span>Create conquest</span><button class="x" data-act="closedlg" aria-label="Close">×</button></header>
  <div class="form">
    <label for="cName">Name</label><input type="text" id="cName" maxlength="40" value="${esc(f.name)}">
    <label>Faction</label><div class="pick"><button class="arr" data-fac="f" data-d="-1" aria-label="Previous">◀</button><b style="color:${FAC[f.f].color}">${esc(FAC[f.f].name)}</b><button class="arr" data-fac="f" data-d="1" aria-label="Next">▶</button></div>
    <label>Enemy</label><div class="pick"><button class="arr" data-fac="e" data-d="-1" aria-label="Previous">◀</button><b style="color:${FAC[f.e].color}">${esc(FAC[f.e].name)}</b><button class="arr" data-fac="e" data-d="1" aria-label="Next">▶</button></div>
    ${row('Difficulty', DIFF, 'diff')}${row('Economy', ECON, 'econ')}${row('Campaign size', SIZE, 'size')}
    <label>Advanced</label><label style="display:flex;gap:8px;align-items:center;font:15px Barlow;color:var(--ink)"><input type="checkbox" id="cFog" ${f.fog ? 'checked' : ''} style="width:20px;height:20px;accent-color:var(--acc)"> Fog of war in battles</label>
  </div><footer><button class="btn primary" data-act="create">Continue</button></footer></div>`;
  $('dlg').hidden = false;
}

// ---------- campaign generation ----------
const SYL = ['Ka', 'Vor', 'Tel', 'Ix', 'Mar', 'Dru', 'Sen', 'Ost', 'Hal', 'Cyr', 'Bel', 'Ruk', 'Ae', 'Nor', 'Zan', 'Qel'];
function makeCampaign(f) {
  const r = rng(Date.now() & 0xffffffff), n = [8, 12, 16, 20][f.size], cols = Math.max(3, Math.round(n / 3)), names = new Set();
  const nm = () => { let s; do s = SYL[Math.floor(r() * 16)] + SYL[Math.floor(r() * 16)].toLowerCase() + (r() < .4 ? ' ' + ['Prime', 'IV', 'Reach', 'Deep', 'Gate'][Math.floor(r() * 5)] : ''); while (names.has(s)); names.add(s); return s; };
  const typ = () => 'ground';
  const nodes = [{ id: 0, x: .05, y: .5, col: -1, hq: 'player', own: 'player', type: typ(), stars: 0, name: 'Forward HQ' }];
  for (let c = 0; c < cols; c++) {
    const k = Math.floor(n / cols) + (c < n % cols ? 1 : 0);
    for (let j = 0; j < k; j++) nodes.push({ id: nodes.length, x: .16 + .68 * (c + .5) / cols + (r() - .5) * .05, y: (j + 1) / (k + 1) + (r() - .5) * .08, col: c, own: c === 0 ? 'neutral' : 'enemy', type: typ(), stars: 1 + Math.min(2, Math.floor(c / cols * 3)), name: nm() });
  }
  nodes.push({ id: nodes.length, x: .95, y: .5, col: cols, hq: 'enemy', own: 'enemy', type: typ(), stars: 3, name: 'Enemy HQ' });
  const links = new Set(), add = (a, b) => links.add(Math.min(a, b) + '-' + Math.max(a, b));
  const byCol = c => nodes.filter(x => x.col === c), near = (a, list) => list.reduce((b, x) => Math.hypot(x.x - a.x, x.y - a.y) < Math.hypot(b.x - a.x, b.y - a.y) ? x : b);
  for (let c = -1; c < cols; c++) {
    const A1 = byCol(c), B = byCol(c + 1);
    A1.forEach(a => add(a.id, near(a, B).id)); B.forEach(b => add(b.id, near(b, A1).id));
    if (c >= 0) A1.forEach((a, i) => { if (A1[i + 1] && r() < .45) add(a.id, A1[i + 1].id); });
  }
  const roster = []; let seq = 1;
  const ths = ['ground'];
  ths.forEach(th => D.scenarios[th].player.forEach(type => roster.push({ id: seq++, type, hp: 1, kills: 0, dep: true })));
  const eh = nodes[nodes.length - 1], mid = nodes.filter(x => x.col === Math.floor(cols / 2));
  const foes = [{ id: 1, at: eh.id }]; if (f.diff >= 2 && mid.length) foes.push({ id: 2, at: mid[Math.floor(r() * mid.length)].id });
  return { v: 1, name: f.name || 'Conquest', fac: f.f, foe: f.e, region: 'ground', army: 0, foes, fseq: 3, defend: false, diff: f.diff, econ: f.econ, fog: f.fog, day: 1, won: 0, lost: 0, supply: [1500, 2500, 3500, 5000][f.econ], nodes, links: [...links].map(s => s.split('-').map(Number)), target: null, roster, seq, done: null };
}
const nbrs = id => C.links.filter(l => l.includes(id)).map(l => l[0] === id ? l[1] : l[0]);

const cmdOf = list => list.reduce((a, r) => a + T[r.type].cmd, 0);
const unlocked = () => Math.min(2, Math.floor(C.won / 2));

// ---------- campaign hub (army management) ----------
function card(kind, id, t, r) {
  const lock = kind === 'res' && tier(t) > unlocked();
  const foot = r ? `<span>${t.stats.men ? Math.max(1, Math.ceil(r.hp * t.stats.men)) + ' men' : Math.round(r.hp * 100) + '%'}</span><span class="v">${'▲'.repeat(vet(r.kills))}</span>` : `<span>${price(t)}</span><span>⌘${t.cmd}</span>`;
  return `<button class="uc${sel && sel.kind === kind && sel.id == id ? ' sel' : ''}${lock ? ' lock' : ''}" data-card="${kind}" data-id="${esc(id)}" title="${esc(t.name)}">${A.portrait(t, 'player')}<span class="nm">${esc(t.name)}</span>${r ? `<span class="hb"><i style="width:${r.hp * 100}%"></i></span>` : ''}<span class="ft">${foot}</span></button>`;
}
function crewFor(t, r) {
  if (t.stats.men) return Array.from({ length: t.stats.men }, (_, i) => `${t.cls === 'fighter' ? 'Pilot' : 'Trooper'} ${i + 1}${r && i >= Math.ceil(r.hp * t.stats.men) ? ' (casualty)' : ''}`);
  return { vehicle: ['Commander', 'Driver', 'Gunner'], walker: ['Pilot', 'Gunner'], artillery: ['Section lead', 'Loader', 'Gunner'], corvette: ['Captain', 'Helm', 'Gunnery'], frigate: ['Captain', 'Helm', 'Gunnery', 'Engineering'], cruiser: ['Captain', 'First officer', 'Helm', 'Gunnery', 'Engineering'], carrier: ['Captain', 'Flight control', 'Helm', 'Engineering'] }[t.cls] || ['Crew'];
}
function showCamp() {
  $('front').hidden = true; $('camp').hidden = false; $('dlg').hidden = true;
  const res = D.units.filter(t => t.theater === 'ground');
  const vets = C.roster.filter(r => !r.dep), dep = C.roster.filter(r => r.dep);
  const own = C.nodes.filter(n => n.own === 'player').length, pct = own / C.nodes.length * 100;
  const strength = C.roster.reduce((a, r) => a + price(T[r.type]), 0);
  const tgt = C.target != null ? C.nodes[C.target] : null;
  let s = null, r = null;
  if (sel) { if (sel.kind === 'res') s = T[sel.id]; else { r = C.roster.find(x => x.id == sel.id); s = r && T[r.type]; } if (!s) sel = null; }
  const resupAll = C.roster.reduce((a, x) => a + Math.round((1 - x.hp) * price(T[x.type]) * .5), 0);
  const ready = tgt && dep.some(x => T[x.type].theater === 'ground');
  const rc = r && Math.round((1 - r.hp) * price(s) * .5);
  $('camp').innerHTML = `
  <div class="panel ctop"><div><b>Operation day ${C.day}</b><small>${esc(C.name)} · army strength ${strength}</small></div>
    <div class="fbar" title="Sectors held"><i style="width:${pct}%"></i><span><span>${own} held</span><span>${C.nodes.length - own} contested</span></span></div>
    <div><small>Battles won ${C.won}<br>Battles lost ${C.lost}</small></div></div>
  ${banner ? `<div class="banner">${banner}</div>` : ''}
  <div class="cmain">
    <section class="panel ccol"><h3>Reinforcements <span>Supply ${C.supply}</span></h3><div class="ucards">${res.map(t => card('res', t.id, t)).join('')}</div>
      <div class="acts"><button class="btn" data-c="recruit" ${sel && sel.kind === 'res' && tier(s) <= unlocked() && C.supply >= price(s) ? '' : 'disabled'}>Recruit${sel && sel.kind === 'res' ? ' (' + price(s) + ')' : ''}</button></div></section>
    <section class="panel ccol"><h3>Veterans <span>${vets.length} in reserve</span></h3><div class="ucards">${vets.map(x => card('vet', x.id, T[x.type], x)).join('') || '<span style="color:var(--dim);font-size:13px">No units in reserve. Recruit some, or withdraw deployed units.</span>'}</div>
      <div class="acts"><button class="btn" data-c="resupall" ${resupAll && C.supply >= resupAll ? '' : 'disabled'}>Resupply all (${resupAll})</button><button class="btn" data-c="resup" ${r && rc && C.supply >= rc ? '' : 'disabled'}>Resupply${r ? ` (${rc})` : ''}</button><button class="btn" data-c="dismiss" ${r ? '' : 'disabled'}>Dismiss</button><button class="btn" data-c="deploy" ${r && !r.dep ? '' : 'disabled'}>Deploy →</button></div></section>
    <section class="panel ccol"><h3>Deployed <span>${cmdOf(dep)} / ${D.commandCap} command</span></h3><div class="ucards">${dep.map(x => card('dep', x.id, T[x.type], x)).join('') || '<span style="color:var(--dim);font-size:13px">Nothing deployed.</span>'}</div>
      <div class="acts"><button class="btn" data-c="withdraw" ${r && r.dep ? '' : 'disabled'}>← Withdraw</button></div></section>
  </div>
  <div class="cdet">
    <section class="panel"><h3>${s ? esc(s.name) : 'Crew'}</h3>${s ? `<ul class="crew">${crewFor(s, r).map(c => `<li>${esc(c)}</li>`).join('')}</ul>` : '<span style="color:var(--dim);font-size:13px">Select a unit card.</span>'}</section>
    <section class="panel prev">${s ? A.portrait(s, 'player') + `<span class="cap">${esc(s.name)}</span><span class="phl">PLACEHOLDER</span>` : chart(5, 600, 300)}</section>
    <section class="panel"><h3>Specifications</h3>${s ? `<dl class="stats" style="grid-template-columns:auto 1fr"><dt>Role</dt><dd>${esc(s.role)}</dd><dt>Health</dt><dd>${s.stats.hp}</dd><dt>Armor / pen</dt><dd>${s.stats.armor} / ${s.stats.pen}</dd><dt>Damage</dt><dd>${s.stats.damage}</dd><dt>Range</dt><dd>${s.stats.range}</dd><dt>Speed</dt><dd>${s.stats.speed}</dd><dt>Command</dt><dd>${s.cmd}</dd>${r ? `<dt>Kills</dt><dd>${r.kills}</dd>` : ''}</dl><ul class="weap">${s.weapons.map(w => `<li>${esc(w)}</li>`).join('')}</ul>${sel.kind === 'res' && tier(s) > unlocked() ? `<p class="bad" style="font-size:13px">Unlocks after ${tier(s) * 2} victories.</p>` : ''}` : ''}</section>
  </div>
  <div class="panel cfoot"><button class="btn" data-c="menu">Save and exit</button><button class="btn" data-c="opmap">Operation map</button>
    <span class="loc">Battlegroup at <b>${esc(C.nodes[C.army].name)}</b> · ${tgt ? `${C.defend ? '<span class="bad">Defending</span>' : 'Target'}: <b>${esc(tgt.name)}</b> ${'★'.repeat(tgt.stars)}${'☆'.repeat(3 - tgt.stars)}` : 'no target. Open the operation map to move or attack.'}</span>
    <button class="btn primary" data-c="battle" ${ready && !C.done ? '' : 'disabled'} title="${tgt && !ready ? 'Deploy at least one unit' : ''}">${C.defend ? 'Defend' : 'Start battle'}</button></div>`;
}

// ---------- operation map: planets, routes and battlegroups ----------
const PLANET = ['#6b8f5a', '#a0784f', '#7a8fa6', '#9a5f5a', '#c2b27a', '#5f8a8a'];
const foeAt = id => C.foes.find(f => f.at === id);
const canGo = n => n.id !== C.army && nbrs(C.army).includes(n.id) && !C.defend && !C.done;
const hostile = n => n.own === 'enemy' || !!foeAt(n.id);
function step(from, goal) { // first hop on a shortest route
  const prev = { [from]: null }, q = [from];
  while (q.length) { const c = q.shift(); if (goal(c)) { let s = c; while (prev[s] != null && prev[s] !== from) s = prev[s]; return s === from ? null : s; } for (const n of nbrs(c)) if (!(n in prev)) { prev[n] = c; q.push(n); } }
  return null;
}
const token = (x, y, c, label) => `<g transform="translate(${x} ${y})"><rect x="-17" y="-11" width="34" height="22" fill="#0c1115" stroke="${c}" stroke-width="2"/><path d="M-9 4l9-6 9 6M-9 -1l9-6 9 6" fill="none" stroke="${c}" stroke-width="2"/><text y="-16" text-anchor="middle" fill="${c}" font-family="Chakra Petch" font-weight="600" font-size="11" paint-order="stroke" stroke="#0b0f13" stroke-width="3">${label}</text></g>`;
function showMap() {
  const W = 1000, H = 600, cl = COLS();
  let o = chart(31 + C.day, W, H).replace('</svg>', '');
  for (const [a, b] of C.links) { const A1 = C.nodes[a], B = C.nodes[b], mine = A1.own === 'player' && B.own === 'player', live = (a === C.army || b === C.army); o += `<line x1="${A1.x * W}" y1="${A1.y * H}" x2="${B.x * W}" y2="${B.y * H}" stroke="${live ? '#f0c75e' : mine ? cl.p : '#b2433a'}" stroke-width="${live ? 2.5 : 1.5}" stroke-opacity="${live ? .9 : .55}" stroke-dasharray="${live ? '' : '6 5'}"/>`; }
  for (const n of C.nodes) {
    const x = n.x * W, y = n.y * H, ring = n.own === 'player' ? cl.p : n.own === 'enemy' ? cl.e : '#9aa6ae', go = canGo(n), on = mapSel === n.id, pr = n.hq ? 20 : 11 + n.stars * 2;
    o += `<g class="node${go ? '' : ' off'}" data-node="${n.id}" transform="translate(${x} ${y})"><title>${esc(n.name)}${go ? (hostile(n) ? ' · attack' : ' · move here') : ''}</title>`;
    if (go) o += `<circle r="${pr + (on ? 13 : 9)}" fill="none" stroke="#f0c75e" stroke-dasharray="4 4" stroke-width="${on ? 2.5 : 1.5}"/>`;
    o += `<circle r="${pr + 3}" fill="none" stroke="${ring}" stroke-width="3"/><circle r="${pr}" fill="${PLANET[n.id % PLANET.length]}"/><circle r="${pr}" cx="${-pr * .35}" cy="${-pr * .35}" fill="#000" fill-opacity=".35" style="mix-blend-mode:multiply"/><path d="M${-pr * .6} ${pr * .1}q${pr * .5} ${-pr * .4} ${pr * 1.1} ${-pr * .1}" stroke="#fff" stroke-opacity=".25" fill="none"/>`;
    if (n.hq) o += `<text y="5" text-anchor="middle" fill="#fff" font-family="Chakra Petch" font-weight="700" font-size="13">HQ</text>`;
    if (!n.hq) o += `<text y="${pr + 15}" text-anchor="middle" fill="#f0c75e" font-size="10">${'★'.repeat(n.stars)}${'☆'.repeat(3 - n.stars)}</text>`;
    o += `<text y="${pr + (n.hq ? 16 : 28)}" text-anchor="middle" fill="#dfe6eb" fill-opacity=".85" font-family="Chakra Petch" font-size="12">${esc(n.name)}</text></g>`;
  }
  const an = C.nodes[C.army]; o += token(an.x * W - 20, an.y * H - (an.hq ? 20 : 15) - 24, cl.p, '1st BG');
  C.foes.forEach((f, i) => { const n = C.nodes[f.at]; o += token(n.x * W + (f.at === C.army ? 20 : 0), n.y * H - (n.hq ? 20 : 15) - 24, cl.e, 'Hostile'); });
  const s = mapSel != null ? C.nodes[mapSel] : null, act = s ? (hostile(s) ? 'Attack' : 'Move') : 'Confirm';
  const info = C.done ? `<b class="${C.done === 'won' ? 'good' : 'bad'}">Campaign ${C.done}.</b> Start a new conquest from the Singleplayer menu.` : C.defend ? `<b class="bad">An enemy battlegroup is attacking ${esc(C.nodes[C.target].name)}.</b> Defend it from the army screen.`
    : s ? `<b style="color:var(--ink)">${esc(s.name)}</b> · ${s.stars ? s.stars + ' star threat' : 'headquarters'}${foeAt(s.id) ? ' · enemy battlegroup present' : ''} · ${hostile(s) ? 'attacking starts a land battle' : 'moving takes one day'}${s.hq === 'enemy' ? ' · capturing it wins the campaign' : ''}`
    : 'Your battlegroup moves one planet per day along the routes. Gold rings mark where it can go.';
  $('dlg').innerHTML = `<div class="panel opmap"><header style="display:flex;justify-content:space-between;align-items:center"><b style="font:600 18px Chakra Petch">Operation map · day ${C.day}</b><button class="x" data-act="closedlg" aria-label="Close">×</button></header>
    <div class="mapw">${o}</svg></div>
    <div class="bar"><span>${info}</span><button class="btn primary" data-act="confirm" ${s && !C.defend ? '' : 'disabled'}>${act}</button></div></div>`;
  $('dlg').hidden = false;
}
const COLS = () => ({ p: FAC[C.fac].color, e: FAC[C.foe].color });
function endDay(msg) {
  C.day++;
  const income = 150 + 60 * C.nodes.filter(x => x.own === 'player').length; C.supply += income; msg.push(`Daily supply +${income}.`);
  if (C.done) return;
  const eh = C.nodes.find(n => n.hq === 'enemy');
  if (C.day % 3 === 0 && eh.own === 'enemy' && C.foes.length < 2 + C.diff && !foeAt(eh.id)) { C.foes.push({ id: C.fseq++, at: eh.id }); msg.push('A new enemy battlegroup has formed.'); }
  for (const f of C.foes) {
    if (C.defend || Math.random() > .3 + C.diff * .1) continue;
    const nx = step(f.at, id => id === C.army || C.nodes[id].own !== 'enemy');
    if (nx == null || foeAt(nx)) continue;
    if (nx === C.army || C.nodes[nx].hq === 'player') { C.defend = true; C.target = nx; f.att = true; msg.push(`<b class="bad">Enemy battlegroup attacking ${esc(C.nodes[nx].name)}.</b>`); continue; }
    f.at = nx; const n = C.nodes[nx];
    if (n.own !== 'enemy') { msg.push(`<span class="bad">${esc(n.name)} fell to the enemy.</span>`); n.own = 'enemy'; }
  }
}

// ---------- battle hand-off ----------
function startBattle() {
  const n = C.nodes[C.target], r = rng(Date.now() & 0xffffff);
  const sent = C.roster.filter(x => x.dep && T[x.type].theater === 'ground');
  const pool = D.units.filter(t => t.theater === 'ground').sort((a, b) => a.cmd - b.cmd);
  const stars = n.stars || 2, count = 3 + stars * 2 + C.diff + (n.hq ? 2 : 0) + (foeAt(n.id) && !C.defend ? 2 : 0), bias = 1 + stars * .5 + C.diff * .4;
  const enemy = Array.from({ length: count }, () => pool[Math.min(pool.length - 1, Math.floor(Math.pow(r(), 1 / bias) * pool.length))].id);
  C.inBattle = { node: n.id, sent: sent.map(x => x.id), defend: !!C.defend }; save();
  $('camp').hidden = true;
  A.start('ground', { camp: true, roster: sent, enemy, fog: C.fog, seed: 1000 + n.id * 17 + C.day, resMult: [.6, 1, 1.4, 2][C.econ], colors: { player: COLS().p, enemy: COLS().e }, title: `${n.name} · ${C.defend ? 'defence' : 'assault'}` });
}
A.onEnd = res => {
  if (!C || !C.inBattle) return showFront('single');
  const n = C.nodes[C.inBattle.node], sent = new Set(C.inBattle.sent), def = C.inBattle.defend;
  C.roster = C.roster.filter(x => !sent.has(x.id) || res.surv.some(s => s.ref === x.id));
  res.surv.forEach(s => { const x = C.roster.find(y => y.id === s.ref); if (x) { x.hp = s.hp; x.kills = s.kills; } else C.roster.push({ id: C.seq++, type: s.type, hp: s.hp, kills: s.kills, dep: true }); });
  C.inBattle = null; C.target = null; C.defend = false;
  const msg = [];
  if (res.kind === 'win') {
    C.won++; const gain = 250 * (n.stars || 2); C.supply += gain;
    if (def) { C.foes = C.foes.filter(f => !f.att); msg.push(`<b class="good">${esc(n.name)} held.</b> The attacking battlegroup was destroyed, +${gain} supply.`); }
    else { n.own = 'player'; C.army = n.id; C.foes = C.foes.filter(f => f.at !== n.id); msg.push(`<b class="good">Victory at ${esc(n.name)}.</b> Your battlegroup moved in, +${gain} supply.`); }
    if (n.hq === 'enemy') { msg.push('<b class="good">Enemy HQ taken. The campaign is won.</b>'); C.done = 'won'; }
  } else {
    C.lost++;
    msg.push(`<b class="bad">${res.kind === 'retreat' ? 'Withdrew from' : 'Defeat at'} ${esc(n.name)}.</b> ${res.surv.length} units came back.`);
    if (def) {
      const f = C.foes.find(x => x.att); if (f) { f.at = n.id; f.att = false; }
      n.own = 'enemy';
      if (n.hq === 'player') { C.done = 'lost'; msg.push('<b class="bad">Your HQ has fallen. The campaign is lost.</b>'); }
      const back = nbrs(n.id).find(i => C.nodes[i].own === 'player' && !foeAt(i)); C.army = back != null ? back : 0;
      msg.push(`Your battlegroup fell back to ${esc(C.nodes[C.army].name)}.`);
    }
  }
  C.foes.forEach(f => f.att = false);
  endDay(msg); banner = msg.join(' '); sel = null; save(); showCamp();
};
A.onQuit = () => { if (C && C.inBattle) { C.inBattle = null; save(); return showCamp(); } showFront('single'); };

// ---------- clicks ----------
document.addEventListener('input', e => { if (e.target.id === 'cName' && form) form.name = e.target.value; });
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'cFog' && form) form.fog = t.checked;
  if (t.dataset.fo) A.opt[t.dataset.fo] = t.checked;
});
document.addEventListener('click', e => {
  const b = e.target.closest('button, .node'); if (!b) return;
  const d = b.dataset;
  if (d.nav) return showFront(d.nav);
  if (d.fs) { A.speed = +d.fs; return showFront('options'); }
  if (d.act === 'quick') { $('front').hidden = true; if (C) C.inBattle = null; return A.start('ground'); }
  if (d.act === 'newcamp') return newForm();
  if (d.act === 'continue') { banner = ''; return showCamp(); }
  if (d.act === 'wipe') { C = null; save(); return showFront('options'); }
  if (d.act === 'closedlg') { $('dlg').hidden = true; return; }
  if (d.fac) { const k = d.fac, other = k === 'f' ? 'e' : 'f'; let v = form[k]; do v = (v + +d.d + FAC.length) % FAC.length; while (v === form[other]); form[k] = v; return showForm(); }
  if (d.ff) { form[d.ff] = +d.v; return showForm(); }
  if (d.act === 'create') { C = makeCampaign(form); sel = null; banner = `Campaign started. Open the operation map to choose your first battle.`; save(); return showCamp(); }
  if (d.node != null) { const n = C.nodes[+d.node]; if (canGo(n)) { mapSel = n.id; showMap(); } return; }
  if (d.act === 'confirm') {
    const n = C.nodes[mapSel]; if (!n || !canGo(n)) return; $('dlg').hidden = true; mapSel = null;
    if (hostile(n)) { C.target = n.id; banner = `Battlegroup ready to assault ${esc(n.name)}. Check your deployed units, then start the battle.`; }
    else { C.army = n.id; C.target = null; if (n.own === 'neutral') n.own = 'player'; const msg = [`Battlegroup moved to ${esc(n.name)}.`]; endDay(msg); banner = msg.join(' '); }
    save(); return showCamp();
  }
  if (d.card) { sel = { kind: d.card, id: d.id }; return showCamp(); }
  if (d.c) {
    const r = sel && sel.kind !== 'res' ? C.roster.find(x => x.id == sel.id) : null;
    switch (d.c) {
      case 'recruit': { const t = T[sel.id]; if (C.supply < price(t)) return; C.supply -= price(t); const x = { id: C.seq++, type: t.id, hp: 1, kills: 0, dep: false }; C.roster.push(x); banner = `${esc(t.name)} recruited into reserve.`; break; }
      case 'resup': { const c = Math.round((1 - r.hp) * price(T[r.type]) * .5); C.supply -= c; r.hp = 1; break; }
      case 'resupall': { C.roster.forEach(x => { C.supply -= Math.round((1 - x.hp) * price(T[x.type]) * .5); x.hp = 1; }); break; }
      case 'dismiss': { C.supply += Math.round(price(T[r.type]) * .3); C.roster = C.roster.filter(x => x !== r); sel = null; break; }
      case 'deploy': { if (cmdOf(C.roster.filter(x => x.dep)) + T[r.type].cmd > D.commandCap) { banner = '<span class="bad">Command limit reached. Withdraw a unit first.</span>'; break; } r.dep = true; sel = { kind: 'dep', id: r.id }; break; }
      case 'withdraw': r.dep = false; sel = { kind: 'vet', id: r.id }; break;
      case 'opmap': mapSel = C.defend ? null : C.target; return showMap();
      case 'menu': save(); return showFront('single');
      case 'battle': return startBattle();
    }
    save(); return showCamp();
  }
});
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('dlg').hidden) $('dlg').hidden = true; });
showFront('home');
}
