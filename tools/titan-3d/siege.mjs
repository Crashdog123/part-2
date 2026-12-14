// Citadel Siege-Frame: original design. A heavy two-legged siege titan with a huge bombard on its back,
// shell hoppers over each shoulder and a rounded, low-slung body. It walks, braces low, then fires.
import { THREE, rbox, cyl, torus, sphere, hose, decal, emblemTex, textTex, curved, dome, capsule, hatch, grille, leg, pauldron, cannon, rotary, exhaustStack, stackSmoke, footDust, walk } from './parts.mjs';
export const hero = [[36, 17, 37], [3, 9.8, 0]];
const WALK = .45;
export const groundX = t => t < WALK ? t / WALK : 1;
export function build(scene, M) {
  const R = {}; const root = new THREE.Group(); scene.add(root); R.root = root;
  const pelvis = new THREE.Group(); root.add(pelvis); R.pelvis = pelvis;
  capsule(1, 3.8, M.gun, [0, -.1, 0], [Math.PI / 2, 0, 0], pelvis); dome(1.7, 1.1, 2.1, M.frame, [0, .2, 0], [Math.PI, 0, 0], pelvis, Math.PI / 2);
  curved(1.7, .16, 70, 1.7, M.band, [0, -.8, 0], [0, 0, 0], pelvis); curved(1.7, .16, 70, 1.7, M.armor, [0, -.8, 0], [0, Math.PI, 0], pelvis);
  R.legs = [-1, 1].map(s => leg(scene, M, pelvis, [0, -.1, s * 2.9], s, { scale: 1.08, L1: 4.3, L2: 4.5, bulk: 1.5 }));
  const torso = new THREE.Group(); torso.position.y = 1.3; pelvis.add(torso); R.torso = torso;
  // low, wide body: a squat ellipsoid with a front glacis and a band
  dome(3.6, 2.1, 3.4, M.frame, [-.2, 1.2, 0], [0, 0, 0], torso, Math.PI);
  dome(2.8, 2.2, 3.3, M.armor, [.6, 1.3, 0], [0, 0, -Math.PI / 2], torso, Math.PI / 2);
  const ring = torus(1, .14, M.band, [2.6, 1.3, 0], [0, Math.PI / 2, 0], torso); ring.scale.set(1.5, 1.2, 1);
  decal(torso, emblemTex(), 1.6, [2.98, 1.3, 0], [0, Math.PI / 2, 0]);
  dome(3.8, 1.1, 3.6, M.armor, [-.2, 3.1, 0], [0, 0, 0], torso, Math.PI / 2);
  decal(torso, textTex('IX'), 1.2, [-1.6, 3.62, 0], [-Math.PI / 2, 0, Math.PI / 2]);
  grille(M, torso, [-2.8, 3.7, 0], 1.6, 8, Math.PI / 2); hatch(M, torso, [1.8, 3.6, -1.5], .5); hatch(M, torso, [1.8, 3.6, 1.5], .5);
  // a small hooded cab low at the front
  const head = new THREE.Group(); head.position.set(2.9, .6, 0); torso.add(head); sphere(.7, M.frame, [0, 0, 0], head); dome(.8, .8, .8, M.armor, [0, 0, 0], [0, 0, -.4], head, Math.PI * .6);
  const visor = new THREE.Mesh(new THREE.TorusGeometry(.72, .06, 8, 32, Math.PI * .6), M.glass); visor.rotation.set(Math.PI / 2, 0, -Math.PI * .3); head.add(visor);
  // shoulders carry shell hoppers full of brass rounds
  R.arms = [];
  for (const s of [-1, 1]) { const sh = new THREE.Group(); sh.position.set(0, 2.2, s * 3.7); torso.add(sh); sphere(1.2, M.frame, [0, 0, 0], sh); pauldron(M, sh, s, null, 1.3, 'slab');
    const hp = new THREE.Group(); hp.position.set(-.4, 2.3, s * .5); sh.add(hp); rbox(2.4, 1, 1.4, .4, M.gun, [0, 0, 0], [0, 0, 0], hp);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { cyl(.22, .22, .5, M.brass, [-.8 + i * .53, .6, -.3 + j * .6], [0, 0, 0], hp, 16); dome(.22, .25, .22, M.brass, [-.8 + i * .53, .85, -.3 + j * .6], [0, 0, 0], hp, Math.PI / 2); }
    hose(torso, [[-.4, 4, s * 3.2], [.6, 4.4, s * 2], [1.2, 4.2, s * .9]], .16, M.gun, M.brass);
    const arm = new THREE.Group(); arm.position.set(.2, -1, s * .3); sh.add(arm); capsule(.6, .9, M.frame, [0, -.4, 0], [0, 0, 0], arm); const gun = new THREE.Group(); gun.position.set(.6, -1.2, 0); arm.add(gun); R.arms.push({ s, gun }); }
  // short rotary on the right arm for close defence; the left arm carries a shell rack
  R.rot = rotary(M, R.arms[1].gun, [.7, .92], .8);
  capsule(.7, 1.2, M.armor, [.4, 0, 0], [0, 0, Math.PI / 2], R.arms[0].gun);
  // the bombard: a huge barrel on a ring mount on the back
  const mount = new THREE.Group(); mount.position.set(-.4, 4, 0); torso.add(mount); cyl(1.6, 1.8, .7, M.frame, [0, 0, 0], [0, 0, 0], mount, 48); torus(1.7, .1, M.brass, [0, .35, 0], [Math.PI / 2, 0, 0], mount);
  const gun = new THREE.Group(); gun.position.set(0, 1, 0); gun.rotation.z = .08; mount.add(gun);
  R.bombard = cannon(M, gun, .58, { scale: 1.05, len: 4.8, w: .5, ram: true });
  const reac = new THREE.Group(); reac.position.set(-3, 1.3, 0); torso.add(reac); capsule(1, 1.6, M.frame, [0, 0, 0], [Math.PI / 2, 0, 0], reac);
  R.vent = dome(1.02, 1.02, 1.6, M.hot, [0, 0, 0], [0, 0, Math.PI / 2], reac, Math.PI / 4);
  R.stacks = [-1, 1].map(s => exhaustStack(M, reac, [0, 1.02, s * .9], s, .8));
  return R;
}
export function pose(R, t) {
  const dep = t < WALK ? 0 : Math.min(1, (t - WALK) / .1), lower = dep * 1.3;
  walk(R, t < WALK ? t / WALK : 0, { S: 2.2, bob: t < WALK ? .18 : 0, lift: .9, lower });
  // recoil rocks the whole body back when the bombard fires
  const a = t - .58; R.torso.rotation.z = (a > 0 && a < .25 ? Math.sin(a / .25 * Math.PI) * .08 : 0) - dep * .04;
  R.root.updateMatrixWorld(true);
}
export function fx(R, t, F) {
  R.bombard.fx(t, F); R.rot.fx(t, F);
  const heat = .7 + .3 * Math.sin(t * Math.PI * 6); R.vent.material.emissiveIntensity = .9 * heat; stackSmoke(F, R.stacks, t, heat);
  if (t < WALK) footDust(F, R.legs);
  // bracing: dust puffs out around both feet
  if (t > WALK && t < WALK + .2) { const p = (t - WALK) / .2; for (const L of R.legs) { const w = F.world(L.foot, [0, -.7, 0]); for (let k = 0; k < 5; k++) { const an = k / 5 * Math.PI * 2; F.smoke(w.clone().add(F.V(Math.cos(an) * p * 2.5, .3 + p, Math.sin(an) * p * 2.5)), 1 + p * 2.5, .4 * (1 - p), '#6e6253'); } } }
  const a = t - .58; if (a > 0 && a < .3) { const p = a / .3, c = F.world(R.pelvis, [4, -8.5, 0]); for (let k = 0; k < 12; k++) { const an = k / 12 * Math.PI * 2; F.smoke(c.clone().add(F.V(Math.cos(an) * (2 + p * 9), .3, Math.sin(an) * (2 + p * 9))), 1.5 + p * 3, .35 * (1 - p), '#5e5448'); } }
}
