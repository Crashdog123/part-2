// Knight walkers (original designs): small, fast war-walkers about a third of a titan's size. Each has a big
// pointed gothic carapace shield over its body, a visored helm under the front of it, two arm weapons and long legs.
import { THREE, mesh, rbox, cyl, torus, sphere, plate, rivetRow, hose, decal, emblemTex, textTex, curved, dome, capsule, hatch, grille, superD, leg, rotary, cannon, footDust, walk } from './parts.mjs';
const K = .55;
let SHN = 2.6; function ogive(W, L) { return superD(W, L, SHN).map(([z, x]) => [x, z]); }
export function buildKnight(scene, M, v) {
  const R = { v }; const root = new THREE.Group(); scene.add(root); R.root = root;
  const pelvis = new THREE.Group(); root.add(pelvis); R.pelvis = pelvis;
  capsule(.6, 2, M.gun, [0, -.1, 0], [Math.PI / 2, 0, 0], pelvis); dome(.9, .6, 1.1, M.frame, [0, .1, 0], [Math.PI, 0, 0], pelvis, Math.PI / 2);
  R.legs = [-1, 1].map(s => leg(scene, M, pelvis, [0, -.1, s * 1.35], s, { scale: K * (v.legK || 1), bulk: 1.3 }));
  const torso = new THREE.Group(); torso.position.y = .9; pelvis.add(torso); R.torso = torso;
  dome(1.7, 1.2, 1.5, M.frame, [0, .2, 0], [0, 0, 0], torso, Math.PI);
  // the carapace shield: a pointed gothic plate in layers, sloping forward over the helm
  const cap = new THREE.Group(); cap.position.set(-1.4, 1.35, 0); cap.rotation.z = -.16; torso.add(cap); R.cap = cap;
  SHN = v.capN || 2.6;
  const W = v.capW || 3.6, L = v.capL || 4.6, lay = (pts, th, mat, y) => plate(pts, th, mat, [0, y, 0], [Math.PI / 2, 0, 0], cap, .12);
  lay(ogive(W * 1.04, L * 1.03).map(([x, z]) => [x - .06, z]), .16, M.brass, -.02);
  lay(ogive(W, L), .26, M.armor, .12);
  const bands = v.bands || 'center';
  if (bands === 'center') { // Sentry: a single ivory field with a long spine
    lay(ogive(W * .78, L * .8).map(([x, z]) => [x + .4, z]), .12, M.band, .27);
    lay(ogive(W * .62, L * .66).map(([x, z]) => [x + .55, z]), .12, M.armor, .36);
    lay(ogive(W * .34, L * .34).map(([x, z]) => [x + 2.2, z]), .1, M.band, .46);
  } else if (bands === 'cross') { // Bulwark: a broad ivory cross over the shield
    rbox(L * .86, .14, W * .2, .07, M.band, [L * .45, .44, 0], [0, 0, 0], cap); rbox(L * .2, .14, W * .86, .07, M.band, [L * .55, .45, 0], [0, 0, 0], cap);
  } else if (bands === 'twin') { // Tempest: two racing stripes from prow to tail
    for (const z of [-1, 1]) rbox(L * .8, .14, W * .1, .05, M.band, [L * .5, .44, z * W * .16], [0, 0, 0], cap);
  } else if (bands === 'chevron') { // Hound: stacked rounded chevrons pointing forward
    for (let i = 0; i < 3; i++) lay(superD(W * (.8 - i * .12), .5, 3).map(([z, x]) => [x + L * (.18 + i * .22), z]), .1, i % 2 ? M.armor : M.band, .27 + i * .02);
  }
  for (const [x, z] of ogive(W * .93, L * .93).filter((_, i) => i % 2)) sphere(.045, M.brass, [x + .15, .27, z], cap);
  if (v.slab) { rbox(L * .47, .2, W * .52, .1, M.brass, [L * .3, .45, 0], [0, 0, 0], cap); rbox(L * .45, .3, W * .5, .14, M.armor, [L * .3, .58, 0], [0, 0, 0], cap); hatch(M, cap, [L * .2, .75, -W * .12], .3); }
  if (v.hazard) for (let i = 0; i < 5; i++) plate([[0, 0], [.25, 0], [.55, .3], [.3, .3]], .05, i % 2 ? M.gun : M.brass, [.1 + i * .3, .3, -W * .42], [Math.PI / 2, 0, 0], cap, .01);
  capsule(.08, L * .8, M.brass, [L * .45, .5, 0], [0, 0, Math.PI / 2], cap);
  decal(cap, v.mark === 'emblem' ? emblemTex() : textTex(v.mark || 'I'), 1, [1.5, .44 + (v.slab ? .33 : 0), 0], [-Math.PI / 2, 0, -Math.PI / 2]);
  // personal touches that read from above
  if (v.pennant) { const pm = new THREE.Group(); pm.position.set(.2, .5, -W * .3); cap.add(pm); cyl(.05, .05, 3, M.brass, [0, 1.5, 0], [0, 0, 0], pm, 8); sphere(.12, M.brass, [0, 3.05, 0], pm);
    const cl = new THREE.Mesh(new THREE.PlaneGeometry(1.5, .7, 6, 1), new THREE.MeshStandardMaterial({ color: '#7d1d18', side: THREE.DoubleSide, roughness: .85 })); cl.position.set(-.75, 2.6, 0); cl.rotation.x = Math.PI / 2; cl.castShadow = true; pm.add(cl); R.pennant = cl; }
  if (v.bumper) { const bp = curved(1.9, .3, 120, .7, M.armor, [L * .55, .2, 0], [0, 0, 0], cap, .08); bp.rotation.y = -Math.PI / 6 * 0; for (const z of [-1, 1]) dome(.4, .3, .4, M.brass, [L * .95, .3, z * W * .3], [0, 0, 0], cap, Math.PI / 2); }
  if (v.skirts) for (const z of [-1, 1]) { rbox(L * .55, .5, .35, .14, M.armor, [L * .3, -.2, z * (W * .52)], [z * .35, 0, 0], cap); rivetRow(cap, M.brass, [L * .08, 0, z * W * .6], [L * .52, 0, z * W * .6], 5, .06); }
  if (v.drums) for (const z of [-1, 1]) { cyl(.55, .55, 1.1, M.gun, [-.4, .5, z * .9], [Math.PI / 2, 0, 0], cap, 20); torus(.56, .06, M.brass, [-.4, .5, z * .9], [0, 0, 0], cap); dome(.5, .2, .5, M.band, [-.4, 1.05, z * .9], [0, 0, 0], cap, Math.PI / 2); }
  // helm under the carapace prow: a hooded face with a visor band
  const head = new THREE.Group(); head.position.set(1.7, .55, 0); torso.add(head); sphere(.55, M.frame, [0, 0, 0], head); dome(.62, .62, .62, M.armor, [.02, 0, 0], [0, 0, -.45], head, Math.PI * .6);
  const visor = new THREE.Mesh(new THREE.TorusGeometry(.58, .045, 8, 32, Math.PI * .6), M.glass); visor.rotation.set(Math.PI / 2, 0, -Math.PI * .3); head.add(visor);
  // rear: a small reactor with a vent and exhaust port
  const reac = new THREE.Group(); reac.position.set(-1.6, .4, 0); torso.add(reac); capsule(.55, .9, M.frame, [0, 0, 0], [Math.PI / 2, 0, 0], reac);
  R.vent = curved(.57, .04, 60, .9, M.hot, [0, 0, 0], [Math.PI / 2, Math.PI, 0], reac, .02);
  // arms hang under the carapace edges with small shoulder guards
  R.arms = [];
  for (const s of [-1, 1]) { const sh = new THREE.Group(); sh.position.set(.3, .4, s * 1.75); torso.add(sh); sphere(.5, M.frame, [0, 0, 0], sh);
    dome(.85, .6, .7, M.armor, [0, .2, s * .1], [s * .5, 0, 0], sh, Math.PI / 2); const rim = torus(1, .04, M.brass, [0, .2, s * .1], [Math.PI / 2 + s * .5, 0, 0], sh); rim.scale.set(.85, .7, 1);
    const arm = new THREE.Group(); arm.position.set(.1, -.5, s * .15); sh.add(arm); capsule(.32, .5, M.frame, [0, -.2, 0], [0, 0, 0], arm);
    const gun = new THREE.Group(); gun.position.set(.3, -.7, 0); arm.add(gun); R.arms.push({ s, sh, arm, gun }); }
  R.W = [];
  for (const [i, w] of [[0, v.port], [1, v.star]]) { const g = R.arms[i].gun; if (w !== 'rotary' && w !== 'siege') g.scale.setScalar(K); R.W.push(WEAP[w](M, g, R, i)); }
  if (v.top) R.W.push(WEAP[v.top](M, cap, R));
  return R;
}
// ---------- knight weapons ----------
const WEAP = {
  // twin autocannon: two barrels that recoil in turn
  autocannon(M, g) { capsule(.75, 1.2, M.armor, [.4, 0, 0], [0, 0, Math.PI / 2], g); const bars = [-1, 1].map(s => { const b = new THREE.Group(); b.position.z = s * .35; g.add(b); cyl(.2, .22, 4.2, M.gun, [3.2, 0, 0], [0, 0, Math.PI / 2], b, 12); cyl(.32, .32, .7, M.frame, [5.2, 0, 0], [0, 0, Math.PI / 2], b, 12); torus(.24, .06, M.brass, [2, 0, 0], [0, Math.PI / 2, 0], b); return b; });
    return { fx(t, F) { const on = t > .1 && t < .5; bars.forEach((b, i) => { const ph = (t * 16 + i * .5) % 1, kick = on && ph < .25 ? (1 - ph / .25) * .6 : 0; b.position.x = -kick; if (on && ph < .12) { const m = F.world(b, [5.8, 0, 0]); F.glow(m, 1.4, '#ffbb66'); F.glow(m, .6, '#ffffff'); F.light(m, '#ffaa55', 25); F.beam(F.world(b, [7 + ph * 40, 0, 0]), F.world(b, [10 + ph * 40, 0, 0]), .04, '#ffd27a', .9); } }); } }; },
  // shock blade: a long blade with a glowing edge that sweeps in a cut
  blade(M, g, R, i) { capsule(.6, 1, M.armor, [.3, 0, 0], [0, 0, Math.PI / 2], g); const sw = new THREE.Group(); sw.position.x = 1.2; g.add(sw);
    cyl(.35, .35, .5, M.brass, [.2, 0, 0], [0, 0, Math.PI / 2], sw, 16); plate([[0, -.35], [5.2, -.2], [6.4, 0], [5.2, .25], [0, .35]], .18, M.steel, [.4, 0, 0], [Math.PI / 2, 0, 0], sw, .03);
    const edge = M.coil.clone(); const e = rbox(5.4, .06, .08, .02, edge, [3.2, 0, .34], [0, 0, 0], sw);
    return { fx(t, F) { const a = t - .55, sweep = a > -.15 && a < .2 ? (a < 0 ? (a + .15) / .15 * -.9 : -.9 + a / .2 * 1.9) : 0; sw.rotation.y = sweep * (R.arms[i].s); edge.emissiveIntensity = a > -.15 && a < .25 ? 5 : 1.5;
      if (a > 0 && a < .12) for (let k = 0; k < 7; k++) F.glow(F.world(sw, [1 + k * .85, 0, 0]), .7, '#9fe8ff', .7 * (1 - a / .12)); } }; },
  // flame projector: a tank-fed nozzle throwing a turbulent jet of fire
  flamer(M, g) { capsule(.7, 1, M.armor, [.3, 0, 0], [0, 0, Math.PI / 2], g); for (const s of [-1, 1]) capsule(.28, 1, M.red, [-.2, .5, s * .4], [0, 0, Math.PI / 2], g); cyl(.22, .32, 2.6, M.gun, [2.4, 0, 0], [0, 0, Math.PI / 2], g, 12); torus(.3, .07, M.brass, [3.6, 0, 0], [0, Math.PI / 2, 0], g); const pilot = sphere(.1, M.hot.clone(), [3.8, -.2, 0], g);
    return { fx(t, F) { pilot.material.emissiveIntensity = 3; F.glow(F.world(g, [3.8, -.2, 0]), .5, '#5ab8ff', .8); const on = t > .15 && t < .55; if (!on) return; const p0 = (t - .15) / .4;
      for (let k = 0; k < 16; k++) { const f = ((t * 6 + k / 16) % 1), d = f * 9, w = F.world(g, [4 + d, Math.sin(k * 3 + t * 40) * f * .9, Math.cos(k * 2 + t * 30) * f * .9]); F.glow(w, (.6 + f * 2.6), f < .5 ? '#ffd27a' : '#ff6a1a', .9 * (1 - f * .7)); if (f > .7) F.smoke(w.clone().add(F.V(0, .6, 0)), 1 + f, .3, '#3a3430'); }
      F.light(F.world(g, [6, 0, 0]), '#ff8a30', 60); } }; },
  // piston spike: a ram that punches forward
  spike(M, g) { capsule(.7, 1.2, M.armor, [.4, 0, 0], [0, 0, Math.PI / 2], g); cyl(.4, .4, 1.6, M.gun, [1.8, 0, 0], [0, 0, Math.PI / 2], g, 16); const ram = new THREE.Group(); g.add(ram); cyl(.18, .18, 2, M.steel, [2.6, 0, 0], [0, 0, Math.PI / 2], ram, 12); mesh(new THREE.ConeGeometry(.42, 1.4, 12), M.steel, [4.2, 0, 0], [0, 0, -Math.PI / 2], ram); torus(.42, .06, M.brass, [3.5, 0, 0], [0, Math.PI / 2, 0], ram);
    return { fx(t, F) { const a = t - .7, out = a > 0 && a < .2 ? (a < .04 ? a / .04 : 1 - (a - .04) / .16) * 1.6 : 0; ram.position.x = out; if (a > .02 && a < .08) { const m = F.world(ram, [5, 0, 0]); F.glow(m, 1.6, '#ffffff', .8); F.light(m, '#ffe0b0', 40); for (let k = 0; k < 6; k++) F.glow(F.world(ram, [5 + Math.random() * .3, (k - 3) * .2, (k % 2 - .5) * .5]), .3, '#ffcc66', .9); } } }; },
  rotary(M, g) { return rotary(M, g, [.6, .9], K); },
  siege(M, g) { return cannon(M, g, .2, { scale: K, len: 5, w: .5, ram: true }); },
  // twin stubbers on the carapace: a small pintle mount that chatters
  stubbers(M, cap) { const m = new THREE.Group(); m.position.set(1, .55, 0); cap.add(m); cyl(.35, .4, .2, M.frame, [0, 0, 0], [0, 0, 0], m, 16); const tur = new THREE.Group(); tur.position.y = .2; m.add(tur); rbox(.6, .3, .6, .12, M.armor, [0, 0, 0], [0, 0, 0], tur); for (const s of [-1, 1]) cyl(.05, .05, 1.2, M.gun, [.8, 0, s * .15], [0, 0, Math.PI / 2], tur, 8);
    return { fx(t, F) { tur.rotation.y = Math.sin(t * Math.PI * 2) * .5; if (t > .3 && t < .6 && Math.floor(t * 72) % 2) for (const s of [-1, 1]) { const a = F.world(tur, [1.45, 0, s * .15]); F.glow(a, .45, '#ffbb66'); F.beam(F.world(tur, [3 + (t * 30 % 1) * 8, 0, s * .15]), F.world(tur, [4.5 + (t * 30 % 1) * 8, 0, s * .15]), .03, '#ffd27a', .9); } } }; },
  // six-cell missile rack: caps pop and missiles climb away
  rack(M, cap) { const r = new THREE.Group(); r.position.set(.6, .7, 0); cap.add(r); rbox(1.58, .4, 1.22, .12, M.brass, [0, -.1, 0], [0, 0, 0], r); rbox(1.5, .55, 1.15, .15, M.gun, [0, 0, 0], [0, 0, 0], r); const caps = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) caps.push(cyl(.17, .17, .06, M.red, [-.45 + i * .45, .3, -.25 + j * .5], [0, 0, 0], r, 14));
    return { fx(t, F) { caps.forEach((c, i) => c.visible = !(t > .25 + i * .04)); let ri = 0; caps.forEach((c, i) => { const age = t - (.25 + i * .04); if (age < 0 || age > .3) return; const o = F.world(r, [-.45 + (i >> 1) * .45, .35, -.25 + (i & 1) * .5]), pos = o.clone().add(F.V(age * 30, age * 22 - age * age * 20, ((i & 1) - .5) * age * 6)); const rk = F.rockets[ri++]; rk.visible = true; rk.position.copy(pos); rk.scale.setScalar(.6); rk.rotation.set(0, 0, Math.atan2(22 - 40 * age, 30)); F.glow(pos, .9, '#ffaa55'); for (let k = 1; k < 4; k++) { const a2 = Math.max(0, age - k * .025); F.smoke(o.clone().add(F.V(a2 * 30, a2 * 22 - a2 * a2 * 20, ((i & 1) - .5) * a2 * 6)), .5 + k * .3, .4 - k * .08, '#9a948c'); } }); } }; },
  mast(M, cap) { cyl(.05, .07, 1.4, M.gun, [.2, 1.1, .7], [0, 0, 0], cap, 8); const s = sphere(.13, M.glass, [.2, 1.85, .7], cap); dome(.35, .12, .35, M.frame, [.2, 1.75, .7], [Math.PI, 0, 0], cap, Math.PI / 2); return { fx(t, F) { if (Math.floor(t * 6) % 2) F.glow(F.world(cap, [.2, 1.85, .7]), .5, '#5dff8a', .8); } }; },
};
export function poseKnight(R, t) { walk(R, t, { S: 1.1, steps: 2, bob: .12, roll: .05, lift: .7 }); if (R.pennant) R.pennant.rotation.y = Math.sin(t * Math.PI * 4) * .25; R.torso.rotation.y = Math.sin(t * Math.PI * 4) * .05; R.root.updateMatrixWorld(true); }
export function fxKnight(R, t, F) { for (const w of R.W) w.fx(t, F); R.vent.material.emissiveIntensity = .8 + .3 * Math.sin(t * Math.PI * 8); footDust(F, R.legs); }
