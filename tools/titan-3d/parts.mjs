// Shared titan parts: legs with IK walk, pauldrons, weapons with their firing effects.
import { THREE, mesh, rbox, cyl, torus, sphere, plate, shell, rivetRow, hose, decal, piston, ik, emblemTex, textTex, curved, dome, capsule } from './kit.mjs';
export { THREE, mesh, rbox, cyl, torus, sphere, plate, shell, rivetRow, hose, decal, piston, ik, emblemTex, textTex, curved, dome, capsule };

// ---------- legs ----------
// smooth armoured leg: rounded frame, curved thigh and shin plates with a broad ivory band, domed knee, rounded foot
export function leg(scene, M, parent, pos, s, o = {}) {
  // k scales lengths; b scales girth, so legs read as heavy pillars
  const k = o.scale || 1, b = k * (o.bulk || 1.4), L1 = (o.L1 || 4.7) * k, L2 = (o.L2 || 4.9) * k, fwd = o.rev ? -1 : 1, ay = fwd > 0 ? 0 : Math.PI;
  const hip = new THREE.Group(); hip.position.set(...pos); parent.add(hip);
  sphere(.95 * b, M.frame, [0, 0, 0], hip);
  const thigh = new THREE.Group(); hip.add(thigh);
  capsule(.6 * b, L1 - .8 * k, M.frame, [0, -L1 / 2, 0], [0, 0, 0], thigh);
  curved(.95 * b, .2 * b, 160, L1 * .72, M.armor, [0, -L1 * .5, 0], [0, ay, 0], thigh, .08 * b);
  hose(thigh, [[-fwd * .55 * b, -.3 * k, s * .55 * b], [-fwd * .85 * b, -L1 / 2, s * .6 * b], [-fwd * .55 * b, -L1 * .95, s * .5 * b]], .12 * b, M.rubber, M.gun);
  const knee = new THREE.Group(); knee.position.y = -L1; thigh.add(knee);
  sphere(.85 * b, M.gun, [0, 0, 0], knee);
  dome(1.08 * b, 1 * b, 1.08 * b, M.armor, [fwd * .25 * b, 0, 0], [0, 0, -fwd * Math.PI / 2], knee, Math.PI / 2);
  torus(1.05 * b, .08 * b, M.brass, [fwd * .25 * b, 0, 0], [0, Math.PI / 2, 0], knee);
  const shin = new THREE.Group(); knee.add(shin);
  capsule(.55 * b, L2 - .8 * k, M.frame, [0, -L2 / 2, 0], [0, 0, 0], shin);
  // greave flares out toward the ankle, like a heavy boot
  const gv = curved(1.15 * b, .26 * b, 210, L2 * .8, M.armor, [0, -L2 * .52, 0], [0, ay, 0], shin, .1 * b);
  curved(1.32 * b, .12 * b, 206, L2 * .28, M.band, [0, -L2 * .74, 0], [0, ay, 0], shin, .05 * b);
  torus(1.12 * b, .07 * b, M.brass, [0, -L2 * .12, 0], [Math.PI / 2, 0, 0], shin);
  const ankle = new THREE.Group(); ankle.position.y = -L2; shin.add(ankle);
  sphere(.65 * b, M.gun, [0, 0, 0], ankle);
  const foot = new THREE.Group(); ankle.add(foot);
  dome(1.6 * b, .75 * b, 1.15 * b, M.armor, [.3 * b, -.75 * k, 0], [0, 0, 0], foot, Math.PI / 2);
  for (const [z, a] of [[-.65, -.3], [0, 0], [.65, .3]]) { const toe = new THREE.Group(); toe.position.set(1.3 * b, -.75 * k, z * b); toe.rotation.y = -a; foot.add(toe); dome(1.15 * b, .42 * b, .34 * b, M.gun, [.5 * b, 0, 0], [0, 0, 0], toe, Math.PI / 2); }
  dome(.85 * b, .48 * b, .55 * b, M.armor, [-1.05 * b, -.75 * k, 0], [0, 0, 0], foot, Math.PI / 2);
  const L = { s, hip, thigh, knee, shin, ankle, foot, L1, L2, rev: !!o.rev, k, ankleH: 1.15 * k };
  L.pistons = [piston(scene, thigh, [-fwd * .8 * b, -L1 * .3, 0], shin, [-fwd * .75 * b, -1.4 * k, 0], M, .18 * b)];
  return L;
}
// place a leg for a foot position (fx forward of the hip, lift above the ground)
export function poseLeg(L, hipWorldY, fx, lift, ph, stance) {
  const fy = L.ankleH + lift - hipWorldY;
  let a1, kb;
  if (L.rev) { const [a, b] = ik(-fx, fy, L.L1, L.L2); a1 = -a; kb = -b; } else[a1, kb] = ik(fx, fy, L.L1, L.L2);
  L.thigh.rotation.z = a1; L.shin.rotation.z = kb; L.ankle.rotation.z = -(a1 + kb) + (stance ? 0 : Math.sin((ph - .6) / .4 * Math.PI) * -.25);
}
// a walk phase → foot position along the stride
export function stride(ph, S, lift = 1.1) { const stance = ph < .6; return { stance, fx: stance ? S - ph / .6 * 2 * S : -S + (ph - .6) / .4 * 2 * S, lift: stance ? 0 : Math.sin((ph - .6) / .4 * Math.PI) * lift }; }

// ---------- pauldron ----------
// a smooth domed shoulder guard with a broad ivory band and a brass rim
// smooth outline: a superellipse half (flat inner edge, rounded outer edge and corners); n near 2 is round, higher is squarer
export function superD(W, L, n = 3, steps = 40) { const pts = []; for (let i = 0; i <= steps; i++) { const th = i / steps * Math.PI, c = Math.cos(th), s = Math.sin(th); pts.push([W / 2 * Math.sign(c) * Math.pow(Math.abs(c), 2 / n), L * Math.pow(s, 2 / n) - .0001 * i]); } return pts; }
// rounded pauldron: layered smooth plates, a brass rim, a raised ridge, an emblem field and a hanging side skirt
function pauldronClassic(M, parent, s, mark, k = 1) {
  const pd = new THREE.Group(); pd.position.set(0, .75 * k, s * .1 * k); pd.rotation.x = s * .5; parent.add(pd);
  const W = 4.6 * k, L = 3.1 * k, flat = (pts, th, mat, y, dy = 0, bevel = .14) => plate(pts.map(([x, z]) => [x, (z + dy) * s]), th, mat, [0, y, 0], [Math.PI / 2, 0, 0], pd, bevel * k);
  flat(superD(W * 1.03, L * 1.03, 3.2), .2 * k, M.brass, .02 * k, -.06 * k);
  flat(superD(W, L, 3.2), .34 * k, M.armor, .2 * k);
  flat(superD(W * .78, L * .74, 3), .16 * k, M.band, .44 * k, .3 * k, .1);
  flat(superD(W * .58, L * .52, 2.8), .16 * k, M.armor, .6 * k, .42 * k, .1);
  capsule(.13 * k, L * .45, M.brass, [0, .8 * k, s * L * .55], [Math.PI / 2, 0, 0], pd);
  const rim = superD(W * .94, L * .94, 3.2); for (let i = 2; i < rim.length - 2; i += 3) { const [x, z] = rim[i]; sphere(.07 * k, M.brass, [x, .42 * k, z * s], pd); }
  for (let j = 0; j < 2; j++) curved(W * .55, .14 * k, 70, .8 * k, j ? M.band : M.armor, [0, -.35 * k - j * .65 * k, s * (L * .55 - W * .55 + j * .1 * k)], [0, s > 0 ? -Math.PI / 2 : Math.PI / 2, 0], pd, .05 * k);
  decal(pd, mark && mark !== 'emblem' ? textTex(mark) : emblemTex('#2c5b8a'), 1.3 * k, [0, .86 * k, s * 1.2 * k], [-Math.PI / 2, 0, -Math.PI / 2]);
  return pd;
}
// each titan class wears its own shoulder style, so the five read apart from above
//  classic: layered rounded plate (Colossus)   lamellar: four overlapping lames stepping outward (Warden)
//  slab: broad squared plate with rounded corners, ribbed and bolted (Citadel)   swept: long narrow plate raked back (Jackal)
//  crown: oversized gilded plate ringed with rounded brass merlons (Monarch)
export function pauldron(M, parent, s, mark, k = 1, style = 'classic') {
  if (style === 'classic') return pauldronClassic(M, parent, s, mark, k);
  const pd = new THREE.Group(); pd.position.set(0, .75 * k, s * .1 * k); pd.rotation.x = s * .5; parent.add(pd);
  const flat = (pts, th, mat, y, dx = 0, dz = 0, bevel = .14) => plate(pts.map(([x, z]) => [x + dx, (z + dz) * s]), th, mat, [0, y, 0], [Math.PI / 2, 0, 0], pd, bevel * k);
  const emblem = (sz, p) => decal(pd, mark && mark !== 'emblem' ? textTex(mark) : emblemTex('#2c5b8a'), sz * k, [p[0], p[1], p[2] * s], [-Math.PI / 2, 0, -Math.PI / 2]);
  if (style === 'lamellar') {
    const W = 4.4 * k, L = 3.4 * k;
    for (let i = 3; i >= 0; i--) { const f = 1 - i * .07, z0 = i * L * .2, y = .55 * k - i * .16 * k;
      flat(superD(W * f * 1.03, L * .52 + .08 * k, 3.4), .14 * k, M.brass, y - .1 * k, 0, z0 - .05 * k);
      flat(superD(W * f, L * .52, 3.4), .26 * k, i % 2 ? M.band : M.armor, y, 0, z0); }
    flat(superD(W * .5, L * .3, 2.6), .14 * k, M.armor, .86 * k, 0, .1 * k);
    rivetRow(pd, M.brass, [-W * .4, .7 * k, s * L * .3], [W * .4, .7 * k, s * L * .3], 7, .07 * k);
    emblem(1.1, [0, 1.02 * k, .25 * L]);
  } else if (style === 'slab') {
    const W = 5 * k, L = 3.5 * k;
    flat(superD(W * 1.03, L * 1.03, 7), .2 * k, M.brass, .02 * k, 0, -.06 * k, .3);
    flat(superD(W, L, 7), .4 * k, M.armor, .22 * k, 0, 0, .3);
    for (let i = 0; i < 3; i++) rbox(W * .82, .14 * k, .32 * k, .07 * k, i === 1 ? M.band : M.gun, [0, .68 * k, s * (L * .28 + i * L * .22)], [0, 0, 0], pd);
    for (const x of [-1, 1]) for (let i = 0; i < 4; i++) sphere(.11 * k, M.brass, [x * W * .43, .66 * k, s * (L * .15 + i * L * .23)], pd);
    emblem(1, [-W * .2, .78 * k, .1 * L]);
  } else if (style === 'swept') {
    const W = 4.8 * k, L = 2.3 * k;
    const g = new THREE.Group(); g.rotation.y = -s * .32; pd.add(g); const fl = (pts, th, mat, y, dx = 0, dz = 0) => plate(pts.map(([x, z]) => [x + dx, (z + dz) * s]), th, mat, [0, y, 0], [Math.PI / 2, 0, 0], g, .12 * k);
    const ell = (w, l) => superD(w, l, 2.2);
    fl(ell(W * 1.04, L * 1.05), .16 * k, M.brass, .02 * k, -.4 * k, -.05 * k);
    fl(ell(W, L), .3 * k, M.armor, .2 * k, -.4 * k);
    fl(ell(W * .8, L * .3).map(([x, z]) => [x, z]), .1 * k, M.band, .42 * k, -.2 * k, L * .3);
    capsule(.1 * k, W * .5, M.brass, [-.2 * k, .52 * k, s * L * .15], [0, 0, Math.PI / 2], g);
  } else if (style === 'crown') {
    const W = 5.2 * k, L = 3.6 * k;
    flat(superD(W * 1.05, L * 1.05, 3.2), .22 * k, M.brass, .02 * k, 0, -.08 * k);
    flat(superD(W, L, 3.2), .36 * k, M.armor, .22 * k);
    flat(superD(W * .8, L * .78, 3), .14 * k, M.brass, .46 * k, 0, .25 * k, .1);
    flat(superD(W * .7, L * .66, 3), .16 * k, M.band, .58 * k, 0, .35 * k, .1);
    const rim = superD(W * .92, L * .92, 3.2); for (let i = 1; i < rim.length - 1; i += 5) { const [x, z] = rim[i]; dome(.3 * k, .3 * k, .3 * k, M.brass, [x, .58 * k, z * s], [0, 0, 0], pd, Math.PI / 2); }
    sphere(.4 * k, M.brass, [0, .85 * k, s * L * .55], pd);
    emblem(1.4, [0, .76 * k, .4 * L]);
  }
  return pd;
}

// ---------- weapons: each returns { g, muzzle, fx(t, F) } ----------
// fusion lance: coils charge in sequence, then a sustained beam
export function lance(M, g, win = [.45, .62, .8], len = 1) {
  capsule(.75, 1.6, M.armor, [.6, 0, 0], [0, 0, Math.PI / 2], g); curved(.8, .12, 140, 1.4, M.band, [.6, 0, 0], [0, 0, Math.PI / 2], g);
  cyl(.38, .45, 5.6 * len, M.gun, [1.6 + 2.8 * len, 0, 0], [0, 0, Math.PI / 2], g); const coils = [];
  for (let i = 0; i < 6; i++) { torus(.62, .12, M.frame, [2.4 + i * .65 * len, 0, 0], [0, Math.PI / 2, 0], g); const c = torus(.5, .09, M.coil.clone(), [2.4 + i * .65 * len, 0, 0], [0, Math.PI / 2, 0], g); coils.push(c); }
  const tipX = 1.6 + 5.6 * len; cyl(.6, .45, .7, M.frame, [tipX + .1, 0, 0], [0, 0, Math.PI / 2], g); const tip = cyl(.32, .32, .05, M.coil.clone(), [tipX + .46, 0, 0], [0, 0, Math.PI / 2], g);
  hose(g, [[-.4, .3, .5], [-.2, .8, 1.1], [1.6, .9, .7], [2.6, .6, .3]], .1, M.rubber, M.brass);
  const muzzle = [tipX + .5, 0, 0], [c0, c1, c2] = win;
  return { g, muzzle, fx(t, F) {
    const { world, glow, light, beam } = F; const ch = t < c0 ? 0 : t < c1 ? (t - c0) / (c1 - c0) : t < c2 ? 1 : Math.max(0, 1 - (t - c2) / .2);
    const lit = Math.floor(ch * 6.99); coils.forEach((m, i) => m.material.emissiveIntensity = i < lit ? 3.5 + (t > c1 && t < c2 ? 3 : 0) : 0); tip.material.emissiveIntensity = ch * 6;
    if (t > c0 && t < c1) { const m = world(g, muzzle); glow(m, .6 + ch * 2, '#7fe1ff', .9); light(m, '#58d8ff', 30 * ch); }
    if (t > c1 && t < c2) { const a = world(g, muzzle), b = world(g, [muzzle[0] + 40, 0, 0]), k = 1 - Math.abs((t - (c1 + c2) / 2) / ((c2 - c1) / 2)) * .5;
      beam(a, b, .9 * k, '#ff7a2a', .35); beam(a, b, .45 * k, '#ffb066', .7); beam(a, b, .18, '#ffffff', 1); glow(a, 4 * k, '#ffcf8a'); glow(a, 1.6, '#ffffff'); light(a, '#ffa050', 140 * k);
      for (let i = 0; i < 6; i++) glow(a.clone().lerp(b, (i + ((t * 40) % 1)) / 6 * .6), 2.4, '#ff9a40', .5); } } };
}
// rotary cannon: spins up, fires a burst of tracers, spins down
export function rotary(M, g, win = [.06, .45], scale = 1) {
  const k = scale; capsule(.8 * k, 1.2 * k, M.armor, [.4 * k, 0, 0], [0, 0, Math.PI / 2], g); curved(.85 * k, .12 * k, 140, 1 * k, M.band, [.4 * k, 0, 0], [0, 0, Math.PI / 2], g);
  const spin = new THREE.Group(); spin.position.x = 1.5 * k; g.add(spin);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; cyl(.13 * k, .13 * k, 4.4 * k, M.gun, [2.2 * k, Math.cos(a) * .38 * k, Math.sin(a) * .38 * k], [0, 0, Math.PI / 2], spin, 10); }
  for (const x of [.6, 2.2, 3.9]) cyl(.62 * k, .62 * k, .25 * k, M.frame, [x * k, 0, 0], [0, 0, Math.PI / 2], spin, 6);
  cyl(.3 * k, .3 * k, 4.4 * k, M.frame, [2.2 * k, 0, 0], [0, 0, Math.PI / 2], spin, 10); cyl(.72 * k, .72 * k, .4 * k, M.brass, [.2 * k, 0, 0], [0, 0, Math.PI / 2], spin, 24);
  hose(g, [[-.5 * k, .5 * k, -.6 * k], [-1.2 * k, 1.6 * k, -.4 * k], [-2.3 * k, 3.2 * k, .2 * k]], .16 * k, M.gun, M.brass);
  const muzzle = [5.9 * k, 0, 0], [w0, w1] = win;
  return { g, muzzle, fx(t, F) {
    const { V, world, glow, light, beam, smoke } = F; const sv = t < w0 ? t / w0 : t < w1 ? 1 : t < w1 + .1 ? 1 - (t - w1) / .1 : 0; spin.rotation.x = t * 60 * (.3 + sv);
    if (t > w0 && t < w1) { const m = world(g, muzzle), f = Math.floor(t * 144) % 2; glow(m, (f ? 2.6 : 1.8) * k, '#ffbb66'); glow(m, k, '#ffffff'); light(m, '#ffaa55', 60);
      for (let j = 0; j < 3; j++) { const ph = (t * 9 + j / 3) % 1, a = world(g, [muzzle[0] + 2 + ph * 30, (j - 1) * .2, (j - 1) * .15]); beam(a, a.clone().add(V(3.5, -.25, 0)), .06, '#ffd27a', .9); }
      for (let j = 0; j < 4; j++) { const ph = (t * 3 + j / 4) % 1; smoke(world(g, [muzzle[0] + ph * 2, ph * 1.2, 0]), (.8 + ph * 2) * k, .35 * (1 - ph), '#8a847c'); } } } };
}
// heavy cannon: barrel slides back on recoil, muzzle flash, hot tip, smoke cloud
export function cannon(M, g, t0 = .2, o = {}) {
  const k = o.scale || 1, len = (o.len || 6) * k, w = (o.w || .45) * k;
  capsule(.85 * k, 1.6 * k, M.armor, [.4 * k, 0, 0], [0, 0, Math.PI / 2], g); curved(.9 * k, .12 * k, 140, 1.4 * k, M.band, [.4 * k, 0, 0], [0, 0, Math.PI / 2], g);
  const bar = new THREE.Group(); g.add(bar);
  cyl(w * 1.6, w * 1.6, 1.4 * k, M.frame, [2.2 * k, 0, 0], [0, 0, Math.PI / 2], bar); cyl(w, w * 1.1, len, M.gun, [1.7 * k + len / 2, 0, 0], [0, 0, Math.PI / 2], bar);
  for (const f of [.3, .55]) torus(w * 1.05, w * .22, M.brass, [1.7 * k + len * f, 0, 0], [0, Math.PI / 2, 0], bar);
  const tipX = 1.7 * k + len; capsule(w * 1.3, .9 * k, M.frame, [tipX + .3 * k, 0, 0], [0, 0, Math.PI / 2], bar); for (const dx of [-.25, .25]) torus(w * 1.32, w * .12, M.gun, [tipX + .3 * k + dx * k, 0, 0], [0, Math.PI / 2, 0], bar);
  const hot = mesh(new THREE.CylinderGeometry(w * 1.02, w * 1.02, len * .35, 16), M.hot.clone(), [tipX - len * .17, 0, 0], [0, 0, Math.PI / 2], bar);
  if (o.ram) for (const s of [-1, 1]) cyl(.12 * k, .12 * k, 1.6 * k, M.steel, [1.4 * k, s * w * 1.4, 0], [0, 0, Math.PI / 2], g);
  const muzzle = [tipX + 1 * k, 0, 0];
  return { g, muzzle, fx(t, F) {
    const { V, world, glow, light, smoke } = F; const a = t - t0, rec = a > 0 && a < .14 ? (a < .02 ? a / .02 : 1 - (a - .02) / .12) * 1.2 * k : 0; bar.position.x = -rec;
    hot.material.emissiveIntensity = a > 0 && a < .45 ? 2.5 * (1 - a / .45) : 0;
    if (a > 0 && a < .05) { const m = world(g, muzzle); glow(m, 6 * k, '#ffc46a'); glow(m, 2.5 * k, '#ffffff'); light(m, '#ffb060', 220); for (const s of [-1, 1]) glow(world(g, [muzzle[0] - .6 * k, 0, s * 1.6 * k]), 2.4 * k, '#ff9a40', .8); }
    if (a > 0 && a < .5) for (let j = 0; j < 10; j++) { const p = a / .5, sp = (j / 10) * Math.PI * 2, m = world(g, [muzzle[0] + p * 4 * k + Math.cos(sp) * p * 1.6 * k, Math.sin(sp) * p * 1.4 * k + p * 1.2, Math.sin(sp * 1.7) * p * 1.8 * k]); smoke(m, (1 + p * 3.5) * k, .55 * (1 - p), '#8b857d'); } } };
}
// plasma gun: three coils charge, then it throws a glowing ball
export function plasma(M, g, t0 = .7, k = 1) {
  capsule(.75 * k, 1.2 * k, M.armor, [.4 * k, 0, 0], [0, 0, Math.PI / 2], g);
  cyl(.5 * k, .55 * k, 4 * k, M.gun, [3.2 * k, 0, 0], [0, 0, Math.PI / 2], g); const coils = [];
  for (let i = 0; i < 3; i++) { cyl(.85 * k, .85 * k, .55 * k, M.frame, [2.2 * k + i * 1.1 * k, 0, 0], [0, 0, Math.PI / 2], g, 8); coils.push(torus(.68 * k, .14 * k, M.coil.clone(), [2.2 * k + i * 1.1 * k, 0, 0], [0, Math.PI / 2, 0], g)); }
  rbox(.9 * k, 1.3 * k, 1.3 * k, .2 * k, M.frame, [5.4 * k, 0, 0], [0, 0, 0], g); const tip = cyl(.38 * k, .38 * k, .05, M.coil.clone(), [5.86 * k, 0, 0], [0, 0, Math.PI / 2], g);
  hose(g, [[-.4 * k, .5 * k, 0], [.8 * k, 1.1 * k, .3 * k], [2 * k, .7 * k, .4 * k]], .12 * k, M.rubber, M.brass);
  const muzzle = [5.9 * k, 0, 0];
  return { g, muzzle, fx(t, F) {
    const { V, world, glow, light } = F; const ch = t < t0 ? Math.min(1, t / (t0 - .05)) : Math.max(0, 1 - (t - t0) / .12);
    coils.forEach((c, i) => c.material.emissiveIntensity = ch > (i + .5) / 3 ? 4 : .2); tip.material.emissiveIntensity = ch * 6;
    if (t < t0) { const m = world(g, muzzle); glow(m, ch * 1.8 * k, '#7fe1ff', .9); light(m, '#58d8ff', 25 * ch); }
    const a = t - t0; if (a > 0 && a < .22) { const p = a / .22, m = world(g, [muzzle[0] + p * 34, 0, 0]); glow(m, 3.2 * k, '#58d8ff'); glow(m, 1.6 * k, '#e8fbff'); light(m, '#58d8ff', 70);
      for (let j = 1; j < 8; j++) glow(world(g, [muzzle[0] + Math.max(0, p * 34 - j * 1.4), Math.sin(j * 2 + t * 50) * .3, Math.cos(j * 3 + t * 40) * .3]), (3 - j * .32) * k, '#3fb8ff', .55 - j * .06);
      if (a < .04) { const mm = world(g, muzzle); glow(mm, 5 * k, '#9feaff'); } } } };
}
// twin las turret on a ring: tracks side to side and fires red bolts
export function lasTurret(M, parent, pos, t0 = .62, t1 = .9, k = 1) {
  const ring = new THREE.Group(); ring.position.set(...pos); parent.add(ring);
  cyl(1.6 * k, 1.8 * k, .5 * k, M.frame, [0, 0, 0], [0, 0, 0], ring, 32); torus(1.7 * k, .08 * k, M.brass, [0, .25 * k, 0], [Math.PI / 2, 0, 0], ring);
  const tur = new THREE.Group(); tur.position.y = .5 * k; ring.add(tur);
  dome(1.7 * k, .9 * k, 1.4 * k, M.armor, [0, 0, 0], [0, 0, 0], tur, Math.PI / 2); dome(1.0 * k, .55 * k, .8 * k, M.band, [.3 * k, .3 * k, 0], [0, 0, 0], tur, Math.PI / 2);
  for (const s of [-1, 1]) { cyl(.14 * k, .16 * k, 3.4 * k, M.gun, [3 * k, 0, s * .45 * k], [0, 0, Math.PI / 2], tur, 10); for (let i = 0; i < 4; i++) torus(.18 * k, .05 * k, M.frame, [1.9 * k + i * .45 * k, 0, s * .45 * k], [0, Math.PI / 2, 0], tur); }
  return { ring, tur, fx(t, F) { const { world, glow, beam, light } = F; tur.rotation.y = Math.sin(t * Math.PI * 2) * .5;
    if (t > t0 && t < t1 && Math.floor(t * 40) % 3 === 0) for (const s of [-1, 1]) { const a = world(tur, [4.8 * k, 0, s * .45 * k]), b = world(tur, [40, 0, s * .45 * k]); beam(a, b, .22, '#ff3a2a', .5); beam(a, b, .08, '#ffd0c8', 1); glow(a, 2.2 * k, '#ff5a40'); if (k >= 1) light(a, '#ff4030', 50); } } };
}
// smoke from exhaust stacks; dust where feet plant
export function stackSmoke(F, stacks, t, heat) { for (const S of stacks) { S.mouth.material.emissiveIntensity = .9 * heat; const m = F.world(S.st, S.top); for (let k = 0; k < 6; k++) { const ph = (t * 2 + k / 6 + (S.s > 0 ? .08 : 0)) % 1; F.smoke(m.clone().add(F.V(-ph * 4, ph * 3.5, S.s * ph * .8)), (.7 + ph * 2.6) * (S.k || 1), .5 * (1 - ph), '#4d4844'); } } }
export function footDust(F, legs) { for (const L of legs) if (L.ph < .12) { const f = F.world(L.foot, [.6 * L.k, -.6 * L.k, 0]); for (let k = 0; k < 4; k++) F.smoke(f.clone().add(F.V((k - 1.5) * .7 * L.k, .2 + L.ph * 4, (k % 2 - .5) * 1.4 * L.k)), (1 + L.ph * 14) * L.k, .32 * (1 - L.ph / .12), '#6e6253'); } }
export function exhaustStack(M, parent, pos, s, k = 1) { const st = new THREE.Group(); st.position.set(...pos); parent.add(st); const ring = torus(.42 * k, .1 * k, M.gun, [0, 0, 0], [Math.PI / 2, 0, 0], st); const mouth = cyl(.36 * k, .36 * k, .05, M.hot, [0, .02, 0], [0, 0, 0], st); return { st, mouth, s, k, top: [0, .2, 0] }; }
// walk any set of legs: phases per leg, stride S; body bobs twice per loop and rolls toward the planted foot
export function walk(R, t, o = {}) {
  const S = o.S ?? 2.2, L0 = R.legs[0], H = o.H ?? (.9 * Math.sqrt((L0.L1 + L0.L2) ** 2 - (S * .7) ** 2) + L0.ankleH + .1 - (o.lower || 0)), bobA = o.bob ?? .16, per = o.steps ?? 1;
  const bob = Math.cos(t * Math.PI * 4 * per); R.pelvis.position.y = H + bob * bobA - .1;
  R.pelvis.rotation.x = Math.sin(t * Math.PI * 2 * per) * (o.roll ?? .045);
  R.root.updateMatrixWorld(true);
  const hipW = new THREE.Vector3();
  R.legs.forEach((L, i) => { const ph = ((t * per + (o.phase ? o.phase[i] : (L.s > 0 ? .5 : 0))) % 1 + 1) % 1, st = o.planted ? { stance: true, fx: o.planted[i] ?? 0, lift: 0 } : stride(ph, S, o.lift ?? 1.1);
    L.ph = o.planted ? 1 : ph; L.hip.getWorldPosition(hipW); poseLeg(L, hipW.y, st.fx - .25 + (o.fwd ? o.fwd[i] : 0), st.lift, ph, st.stance); });
  R.root.updateMatrixWorld(true); for (const L of R.legs) for (const p of L.pistons) p.update();
}
// claw: three jointed fingers open wide, then the arm lunges and they snap shut
export function claw(M, g, t0 = .45, k = 1) {
  rbox(2.4 * k, 1.4 * k, 1.4 * k, .25 * k, M.armor, [.5 * k, 0, 0], [0, 0, 0], g); plate([[-1.2, 0], [1.2, 0], [1, .5], [-1, .5]].map(([x, y]) => [x * k, y * k]), 1.45 * k, M.ivory, [.5 * k, .68 * k, 0], [0, 0, 0], g, .06);
  const fore = new THREE.Group(); g.add(fore); cyl(.45 * k, .55 * k, 2.4 * k, M.gun, [2.6 * k, 0, 0], [0, 0, Math.PI / 2], fore); for (let i = 0; i < 3; i++) torus(.55 * k, .1 * k, M.brass, [1.9 * k + i * .6 * k, 0, 0], [0, Math.PI / 2, 0], fore);
  cyl(.12 * k, .12 * k, 2 * k, M.steel, [2.4 * k, .6 * k, 0], [0, 0, Math.PI / 2], fore, 10);
  sphere(.7 * k, M.frame, [3.9 * k, 0, 0], fore);
  const fingers = [];
  for (let i = 0; i < 3; i++) { const rot = new THREE.Group(); rot.position.x = 4 * k; rot.rotation.x = i / 3 * Math.PI * 2 + .5; fore.add(rot);
    const hinge = new THREE.Group(); hinge.position.y = .45 * k; rot.add(hinge); sphere(.22 * k, M.brass, [0, 0, 0], hinge);
    rbox(1.6 * k, .38 * k, .42 * k, .1 * k, M.armor, [.8 * k, 0, 0], [0, 0, 0], hinge);
    const tip = new THREE.Group(); tip.position.x = 1.6 * k; hinge.add(tip); sphere(.18 * k, M.gun, [0, 0, 0], tip);
    plate([[0, .2], [1.4, .05], [2, -.35], [1.3, -.15], [0, -.2]].map(([x, y]) => [x * k, y * k]), .22 * k, M.steel, [0, 0, 0], [0, 0, 0], tip, .03);
    fingers.push({ hinge, tip }); }
  return { g, fx(t, F) {
    const open = t < t0 - .3 ? 0 : t < t0 ? (t - (t0 - .3)) / .3 : t < t0 + .05 ? 1 - (t - t0) / .05 : 0;
    for (const f of fingers) { f.hinge.rotation.z = open * .7 - .05; f.tip.rotation.z = -open * .3 - .45 * (1 - open); }
    const a = t - t0, lunge = a > -.08 && a < .14 ? Math.sin(Math.max(0, (a + .08) / .22) * Math.PI) * 1.6 * k : 0; fore.position.x = lunge;
    if (a > .02 && a < .1) { const p = (a - .02) / .08; for (let i = 0; i < 9; i++) { const an = -1.2 + i / 8 * 2.4 + p * .6, w = F.world(g, [5.6 * k + Math.cos(an) * 2.4, Math.sin(an) * .8, Math.sin(an) * 2.4]); F.glow(w, .7, '#ffffff', (1 - p)); F.glow(w, 1.3, '#9fd6ff', (1 - p) * .5); } F.light(F.world(g, [7 * k, 0, 0]), '#cfe8ff', 60 * (1 - p)); } } };
}

export function hatch(M, parent, pos, r = .6) { const g = new THREE.Group(); g.position.set(...pos); parent.add(g); cyl(r, r * 1.05, .18, M.armor, [0, 0, 0], [0, 0, 0], g, 32); torus(r, .06, M.brass, [0, .09, 0], [Math.PI / 2, 0, 0], g); cyl(r * .2, r * .2, .1, M.gun, [r * .5, .12, 0], [0, 0, 0], g, 12); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; sphere(.05, M.brass, [Math.cos(a) * r * .8, .1, Math.sin(a) * r * .8], g); } return g; }
export function grille(M, parent, pos, w = 1.6, n = 6, rot = 0) { const g = new THREE.Group(); g.position.set(...pos); g.rotation.y = rot; parent.add(g); rbox(w + .3, .12, n * .22 + .2, .05, M.gun, [0, 0, 0], [0, 0, 0], g); for (let i = 0; i < n; i++) capsule(.06, w, M.frame, [0, .08, -n * .11 + .11 + i * .22], [0, 0, Math.PI / 2], g); return g; }
