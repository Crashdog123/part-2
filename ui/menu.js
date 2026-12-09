// Front end menus and the conquest campaign layer. Battles run in game.js.
{
const D = window.GAME_DATA, A = window.GameAPI, T = A.TYPES;
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const rng = seed => () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const FAC = D.factionList;
const SAVE = 'cmdui.campaign.v1';
const DIFF = ['Easy', 'Normal', 'Hard', 'Brutal'], ECON = ['Low', 'Medium', 'High', 'Very high'], SIZE = ['Small', 'Medium', 'Large', 'Very large'];
const REGIONS = [['ground', 'Surface', 'Planetary ground war'], ['space', 'Orbital', 'Fleet actions in orbit'], ['mixed', 'Combined', 'Surface and orbital sectors']];
const thName = t => t === 'ground' ? 'Surface' : 'Orbital';
const price = t => (t.cost.credits || 0) + (t.cost.alloys || 0) + (t.cost.fuel || 0);
const tier = t => t.cmd <= 3 ? 0 : t.cmd <= 6 ? 1 : 2;
const vet = k => k >= 9 ? 3 : k >= 5 ? 2 : k >= 2 ? 1 : 0;
let C = load(), sel = null, banner = '', form = null, mapSel = null, screen = 'home';
function load() { try { return JSON.parse(localStorage.getItem(SAVE)); } catch (e) { return null; } }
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
  const quickCards = `<div class="ths" style="max-width:1040px;margin-top:16px">${['ground', 'space'].map(th => `<button class="th" data-quick="${th}">${A.portrait(D.units.find(u => u.theater === th && u.cls !== 'infantry' && u.cls !== 'fighter'), 'player').replace('<svg', '<svg style="height:150px;width:100%"')}<div><b>${th === 'ground' ? 'Surface battle' : 'Orbital battle'}</b><span>${th === 'ground' ? 'Infantry, armour, walkers and artillery.' : 'Strike craft, escorts and capital ships.'}</span></div></button>`).join('')}</div>`;
  $('fmain').innerHTML = {
    home: `<div class="home">${emblem(150)}<h1>Two Fronts</h1><p>Working title · interface prototype</p></div>`,
    single: `<div class="sect">Singleplayer</div><div class="fbtns">
      ${C ? `<button class="fbtn" data-act="continue"><b>Continue conquest</b><span>${esc(C.name)} · operation day ${C.day} · ${C.won} won, ${C.lost} lost</span></button>` : ''}
      <button class="fbtn" data-act="newcamp"><b>Conquest (dynamic campaign)</b><span>Take sectors on planets and in orbit across a randomised operation map</span></button>
      <button class="fbtn" data-act="quick"><b>Quick battle</b><span>A single skirmish on a surface or orbital map</span></button></div><div id="quickPick" hidden>${quickCards}</div>`,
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
const regionArt = k => k === 'ground' ? `<svg viewBox="0 0 90 46"><rect width="90" height="46" fill="#2c3727"/><path d="M0 34 20 20 34 28 54 12 90 30V46H0z" fill="#3c4a33"/></svg>`
  : k === 'space' ? `<svg viewBox="0 0 90 46"><rect width="90" height="46" fill="#070b14"/><circle cx="62" cy="30" r="18" fill="#2e4766"/><ellipse cx="62" cy="30" rx="30" ry="7" fill="none" stroke="#8fb6dd" stroke-opacity=".6"/></svg>`
  : `<svg viewBox="0 0 90 46"><rect width="90" height="46" fill="#070b14"/><path d="M0 46V30L18 22 32 28 45 22V46z" fill="#3c4a33"/><circle cx="68" cy="20" r="12" fill="#2e4766"/><path d="M45 0V46" stroke="#45c8d8" stroke-opacity=".4"/></svg>`;
function showForm() {
  const f = form, row = (lab, arr, key) => `<label>${lab}</label><div class="opts">${arr.map((n, i) => `<button class="opt${f[key] === i ? ' on' : ''}" data-ff="${key}" data-v="${i}">${n}</button>`).join('')}</div>`;
  $('dlg').innerHTML = `<div class="panel dlg"><header><span>Create conquest</span><button class="x" data-act="closedlg" aria-label="Close">×</button></header>
  <div class="form">
    <label for="cName">Name</label><input type="text" id="cName" maxlength="40" value="${esc(f.name)}">
    <label>Faction</label><div class="pick"><button class="arr" data-fac="f" data-d="-1" aria-label="Previous">◀</button><b style="color:${FAC[f.f].color}">${esc(FAC[f.f].name)}</b><button class="arr" data-fac="f" data-d="1" aria-label="Next">▶</button></div>
    <label>Region</label><div class="opts three">${REGIONS.map(([k, n, d]) => `<button class="opt${f.region === k ? ' on' : ''}" data-reg="${k}" title="${d}">${regionArt(k)}${n}</button>`).join('')}</div>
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
  const typ = () => f.region === 'mixed' ? (r() < .5 ? 'ground' : 'space') : f.region;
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
  const ths = f.region === 'mixed' ? ['ground', 'space'] : [f.region];
  ths.forEach(th => D.scenarios[th].player.forEach(type => roster.push({ id: seq++, type, hp: 1, kills: 0, dep: true })));
  return { v: 1, name: f.name || 'Conquest', fac: f.f, foe: f.e, region: f.region, diff: f.diff, econ: f.econ, fog: f.fog, day: 1, won: 0, lost: 0, supply: [1500, 2500, 3500, 5000][f.econ], nodes, links: [...links].map(s => s.split('-').map(Number)), target: null, roster, seq, done: null };
}
const nbrs = id => C.links.filter(l => l.includes(id)).map(l => l[0] === id ? l[1] : l[0]);
const attackable = nd => nd.own !== 'player' && nbrs(nd.id).some(i => C.nodes[i].own === 'player');
const cmdOf = list => list.reduce((a, r) => a + T[r.type].cmd, 0);
const unlocked = () => Math.min(2, Math.floor(C.won / 2));

// ---------- campaign hub (army management) ----------
function card(kind, id, t, r) {
  const lock = kind === 'res' && tier(t) > unlocked();
  const foot = r ? `<span>${t.stats.men ? Math.max(1, Math.ceil(r.hp * t.stats.men)) + ' men' : Math.round(r.hp * 100) + '%'}</span><span class="v">${'▲'.repeat(vet(r.kills))}</span>` : `<span>${price(t)}</span><span>⌘${t.cmd}</span>`;
  return `<button class="uc${sel && sel.kind === kind && sel.id == id ? ' sel' : ''}${lock ? ' lock' : ''}" data-card="${kind}" data-id="${esc(id)}" title="${esc(t.name)}">${A.portrait(t, 'player')}<span class="nm">${esc(t.name)}</span>${C.region === 'mixed' ? `<span class="th">${thName(t.theater)}</span>` : ''}${r ? `<span class="hb"><i style="width:${r.hp * 100}%"></i></span>` : ''}<span class="ft">${foot}</span></button>`;
}
function crewFor(t, r) {
  if (t.stats.men) return Array.from({ length: t.stats.men }, (_, i) => `${t.cls === 'fighter' ? 'Pilot' : 'Trooper'} ${i + 1}${r && i >= Math.ceil(r.hp * t.stats.men) ? ' (casualty)' : ''}`);
  return { vehicle: ['Commander', 'Driver', 'Gunner'], walker: ['Pilot', 'Gunner'], artillery: ['Section lead', 'Loader', 'Gunner'], corvette: ['Captain', 'Helm', 'Gunnery'], frigate: ['Captain', 'Helm', 'Gunnery', 'Engineering'], cruiser: ['Captain', 'First officer', 'Helm', 'Gunnery', 'Engineering'], carrier: ['Captain', 'Flight control', 'Helm', 'Engineering'] }[t.cls] || ['Crew'];
}
function showCamp() {
  $('front').hidden = true; $('camp').hidden = false; $('dlg').hidden = true;
  const res = D.units.filter(t => C.region === 'mixed' || t.theater === C.region);
  const vets = C.roster.filter(r => !r.dep), dep = C.roster.filter(r => r.dep);
  const own = C.nodes.filter(n => n.own === 'player').length, pct = own / C.nodes.length * 100;
  const strength = C.roster.reduce((a, r) => a + price(T[r.type]), 0);
  const tgt = C.target != null ? C.nodes[C.target] : null;
  let s = null, r = null;
  if (sel) { if (sel.kind === 'res') s = T[sel.id]; else { r = C.roster.find(x => x.id == sel.id); s = r && T[r.type]; } if (!s) sel = null; }
  const resupAll = C.roster.reduce((a, x) => a + Math.round((1 - x.hp) * price(T[x.type]) * .5), 0);
  const ready = tgt && dep.some(x => T[x.type].theater === tgt.type);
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
    <section class="panel"><h3>Specifications</h3>${s ? `<dl class="stats" style="grid-template-columns:auto 1fr"><dt>Role</dt><dd>${esc(s.role)}</dd><dt>Theater</dt><dd>${thName(s.theater)}</dd><dt>Health</dt><dd>${s.stats.hp}</dd><dt>Armor / pen</dt><dd>${s.stats.armor} / ${s.stats.pen}</dd><dt>Damage</dt><dd>${s.stats.damage}</dd><dt>Range</dt><dd>${s.stats.range}</dd><dt>Speed</dt><dd>${s.stats.speed}</dd><dt>Command</dt><dd>${s.cmd}</dd>${r ? `<dt>Kills</dt><dd>${r.kills}</dd>` : ''}</dl><ul class="weap">${s.weapons.map(w => `<li>${esc(w)}</li>`).join('')}</ul>${sel.kind === 'res' && tier(s) > unlocked() ? `<p class="bad" style="font-size:13px">Unlocks after ${tier(s) * 2} victories.</p>` : ''}` : ''}</section>
  </div>
  <div class="panel cfoot"><button class="btn" data-c="menu">Save and exit</button><button class="btn" data-c="opmap">Operation map</button>
    <span class="loc">Battle location: ${tgt ? `<b>${esc(tgt.name)}</b> · ${thName(tgt.type)} · ${'★'.repeat(tgt.stars)}${'☆'.repeat(3 - tgt.stars)}` : 'none chosen. Open the operation map.'}</span>
    <button class="btn primary" data-c="battle" ${ready ? '' : 'disabled'} title="${tgt && !ready ? 'Deploy at least one ' + thName(tgt.type).toLowerCase() + ' unit' : ''}">Start battle</button></div>`;
}

// ---------- operation map ----------
const nodeIcon = (t, c) => t === 'ground' ? `<path d="M-9 6 -3 -4 1 2 4 -2 9 6Z" fill="${c}"/>` : `<circle r="5" fill="${c}"/><ellipse rx="10" ry="3" fill="none" stroke="${c}" stroke-width="1.5" transform="rotate(-20)"/>`;
function showMap() {
  const W = 1000, H = 600, col = n => n.own === 'player' ? COLS().p : n.own === 'enemy' ? COLS().e : '#9aa6ae';
  let o = chart(31 + C.day, W, H).replace('</svg>', '');
  for (const [a, b] of C.links) { const A1 = C.nodes[a], B = C.nodes[b], both = A1.own === 'player' && B.own === 'player'; o += `<line x1="${A1.x * W}" y1="${A1.y * H}" x2="${B.x * W}" y2="${B.y * H}" stroke="${both ? COLS().p : A1.own === 'player' || B.own === 'player' ? '#d9a54a' : '#b2433a'}" stroke-width="2" stroke-opacity=".75"/>`; }
  for (const n of C.nodes) {
    const x = n.x * W, y = n.y * H, can = attackable(n), c = col(n), on = mapSel === n.id;
    o += `<g class="node${can ? '' : ' off'}" data-node="${n.id}" transform="translate(${x} ${y})"><title>${esc(n.name)} · ${thName(n.type)}${can ? ' · can attack' : ''}</title>`;
    if (can) o += `<circle r="${on ? 28 : 24}" fill="${c}" fill-opacity=".12" stroke="#f0c75e" stroke-dasharray="4 4" stroke-width="${on ? 2.5 : 1.5}"/>`;
    if (n.hq) o += `<path d="M0 -24 24 0 0 24 -24 0Z" fill="#0c1115" stroke="${c}" stroke-width="3"/><text y="5" text-anchor="middle" fill="${c}" font-family="Chakra Petch" font-weight="700" font-size="14">HQ</text>`;
    else o += `<path d="M0 -15 15 0 0 15 -15 0Z" fill="#0c1115" stroke="${c}" stroke-width="2"/>${nodeIcon(n.type, c)}`;
    if (!n.hq) o += `<text y="34" text-anchor="middle" fill="#f0c75e" font-size="11">${'★'.repeat(n.stars)}${'☆'.repeat(3 - n.stars)}</text>`;
    o += `<text y="${n.hq ? 42 : 48}" text-anchor="middle" fill="#dfe6eb" fill-opacity=".85" font-family="Chakra Petch" font-size="12">${esc(n.name)}</text></g>`;
  }
  const s = mapSel != null ? C.nodes[mapSel] : null;
  $('dlg').innerHTML = `<div class="panel opmap"><header style="display:flex;justify-content:space-between;align-items:center"><b style="font:600 18px Chakra Petch">Operation map · attacking</b><button class="x" data-act="closedlg" aria-label="Close">×</button></header>
    <div class="mapw">${o}</svg></div>
    <div class="bar"><span>${s ? `<b style="color:var(--ink)">${esc(s.name)}</b> · ${thName(s.type)} sector · ${s.stars} star threat${s.hq ? ' · capturing it wins the campaign' : ''}` : 'Pick a sector next to one you hold. Gold rings mark where you can attack.'}</span><button class="btn primary" data-act="confirm" ${s ? '' : 'disabled'}>Confirm</button></div></div>`;
  $('dlg').hidden = false;
}
const COLS = () => ({ p: FAC[C.fac].color, e: FAC[C.foe].color });

// ---------- battle hand-off ----------
function startBattle() {
  const n = C.nodes[C.target], th = n.type, r = rng(Date.now() & 0xffffff);
  const sent = C.roster.filter(x => x.dep && T[x.type].theater === th);
  const pool = D.units.filter(t => t.theater === th).sort((a, b) => a.cmd - b.cmd);
  const count = 3 + n.stars * 2 + C.diff + (n.hq ? 2 : 0), bias = 1 + n.stars * .5 + C.diff * .4;
  const enemy = Array.from({ length: count }, () => pool[Math.min(pool.length - 1, Math.floor(Math.pow(r(), 1 / bias) * pool.length))].id);
  C.inBattle = { node: n.id, sent: sent.map(x => x.id) }; save();
  $('camp').hidden = true;
  A.start(th, { camp: true, roster: sent, enemy, fog: C.fog, seed: 1000 + n.id * 17 + C.day, resMult: [.6, 1, 1.4, 2][C.econ], colors: { player: COLS().p, enemy: COLS().e }, title: `${n.name} · ${thName(th)} battle` });
}
A.onEnd = res => {
  if (!C || !C.inBattle) return showFront('single');
  const n = C.nodes[C.inBattle.node], sent = new Set(C.inBattle.sent);
  C.roster = C.roster.filter(x => !sent.has(x.id) || res.surv.some(s => s.ref === x.id));
  res.surv.forEach(s => { const x = C.roster.find(y => y.id === s.ref); if (x) { x.hp = s.hp; x.kills = s.kills; } else C.roster.push({ id: C.seq++, type: s.type, hp: s.hp, kills: s.kills, dep: true }); });
  C.day++; C.inBattle = null; C.target = null;
  const held = C.nodes.filter(x => x.own === 'player').length;
  let msg;
  if (res.kind === 'win') {
    n.own = 'player'; C.won++; const gain = 250 * n.stars; C.supply += gain;
    msg = `<b class="good">Victory at ${esc(n.name)}.</b> Sector secured, +${gain} supply.`;
    if (n.hq) { msg = `<b class="good">Enemy HQ taken. The campaign is won.</b> You can keep playing to clear remaining sectors.`; C.done = 'won'; }
  } else {
    C.lost++; msg = `<b class="bad">${res.kind === 'retreat' ? 'Withdrew from' : 'Defeat at'} ${esc(n.name)}.</b> ${res.surv.length} units came back.`;
    const exposed = C.nodes.filter(x => x.own === 'player' && !x.hq && nbrs(x.id).some(i => C.nodes[i].own === 'enemy'));
    if (exposed.length && Math.random() < .3 + C.diff * .15) { const lostN = exposed[Math.floor(Math.random() * exposed.length)]; lostN.own = 'enemy'; msg += ` The enemy counterattacked and took ${esc(lostN.name)}.`; }
  }
  const income = 150 + 60 * held; C.supply += income; msg += ` Daily supply +${income}.`;
  banner = msg; sel = null; save(); showCamp();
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
  if (d.quick) { $('front').hidden = true; C && (C.inBattle = null); return A.start(d.quick); }
  if (d.act === 'quick') return $('quickPick').hidden = !$('quickPick').hidden;
  if (d.act === 'newcamp') return newForm();
  if (d.act === 'continue') { banner = ''; return showCamp(); }
  if (d.act === 'wipe') { C = null; save(); return showFront('options'); }
  if (d.act === 'closedlg') { $('dlg').hidden = true; return; }
  if (d.fac) { const k = d.fac, other = k === 'f' ? 'e' : 'f'; let v = form[k]; do v = (v + +d.d + FAC.length) % FAC.length; while (v === form[other]); form[k] = v; return showForm(); }
  if (d.reg) { form.region = d.reg; return showForm(); }
  if (d.ff) { form[d.ff] = +d.v; return showForm(); }
  if (d.act === 'create') { C = makeCampaign(form); sel = null; banner = `Campaign started. Open the operation map to choose your first battle.`; save(); return showCamp(); }
  if (d.node != null) { const n = C.nodes[+d.node]; if (attackable(n)) { mapSel = n.id; showMap(); } return; }
  if (d.act === 'confirm') { C.target = mapSel; save(); $('dlg').hidden = true; banner = ''; return showCamp(); }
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
      case 'opmap': mapSel = C.target; return showMap();
      case 'menu': save(); return showFront('single');
      case 'battle': return startBattle();
    }
    save(); return showCamp();
  }
});
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('dlg').hidden) $('dlg').hidden = true; });
showFront('home');
}
