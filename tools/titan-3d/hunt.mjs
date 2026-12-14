// Jackal Hunter-Frame: original design. A lean, hunched stalker on reverse-jointed legs, with a claw and a plasma gun.
import { THREE, rbox, cyl, torus, sphere, plate, rivetRow, hose, decal, emblemTex, textTex, curved, dome, capsule, hatch, grille, leg, pauldron, plasma, claw, exhaustStack, stackSmoke, footDust, walk } from './parts.mjs';
export const hero = [[30, 15, 32], [1.5, 8, 0]];
export const groundX = t => t * 2;
export function build(scene, M) {
  const R = {}; const root = new THREE.Group(); scene.add(root); R.root = root;
  const pelvis = new THREE.Group(); pelvis.position.y = 7; root.add(pelvis); R.pelvis = pelvis;
  capsule(.75, 2.8, M.gun, [0, -.1, 0], [Math.PI / 2, 0, 0], pelvis); dome(1.3, .8, 1.6, M.frame, [0, .2, 0], [Math.PI, 0, 0], pelvis, Math.PI / 2);
  R.legs = [-1, 1].map(s => leg(scene, M, pelvis, [0, -.1, s * 2.1], s, { scale: .82, rev: true, L1: 5, L2: 5.4, bulk: 1.3 }));
  const torso = new THREE.Group(); torso.position.y = 1.2; torso.rotation.z = -.22; pelvis.add(torso); R.torso = torso;
  // lean, hunched body: a long ellipsoid under overlapping rounded back plates
  dome(3.3, 1.7, 2.3, M.frame, [0, .6, 0], [0, 0, 0], torso, Math.PI);
  for (let i = 0; i < 4; i++) dome(1.7 - i * .08, 1.1, 2.3 - i * .1, i % 2 ? M.band : M.armor, [1.6 - i * 1.15, 1.1 + i * .02, 0], [0, 0, .18], torso, Math.PI / 2);
  for (const s of [-1, 1]) curved(3.4, .16, 44, 1.7, M.armor, [0, .3, 0], [0, s * Math.PI / 2, 0], torso);
  decal(torso, textTex('VII'), 1.1, [0, .5, 2.03], [0, 0, 0]);
  for (let i = 0; i < 5; i++) sphere(.22, M.brass, [2.2 - i * 1.1, 2.25 - Math.abs(i - 2) * .06, 0], torso);
  grille(M, torso, [-2.4, 1.85, 0], 1, 5, Math.PI / 2);
  // sensor head: a long snout with a cluster of red eyes
  const head = new THREE.Group(); head.position.set(2.7, .9, 0); torso.add(head); R.head = head;
  capsule(.55, 1.6, M.frame, [.9, 0, 0], [0, 0, Math.PI / 2], head); dome(1.4, .7, .7, M.armor, [1, .05, 0], [0, 0, 0], head, Math.PI / 2);
  const red = M.glass.clone(); red.emissive.set('#ff2a1a'); red.color.set('#300'); R.eyes = red;
  for (const [x, y, z, r] of [[2.3, .05, -.32, .16], [2.3, .05, .32, .16], [2.5, -.18, 0, .12], [2, .3, -.5, .1], [2, .3, .5, .1], [2.15, -.3, -.45, .08], [2.15, -.3, .45, .08]]) sphere(r, red, [x, y, z], head);
  // back vents
  const back = new THREE.Group(); back.position.set(-2.8, .6, 0); torso.add(back); capsule(.7, 1.2, M.frame, [0, 0, 0], [Math.PI / 2, 0, 0], back);
  R.vent = curved(.72, .05, 60, 1.2, M.hot, [0, 0, 0], [Math.PI / 2, Math.PI, 0], back, .02);
  R.stacks = [-1, 1].map(s => exhaustStack(M, back, [0, .72, s * .6], s, .6));
  R.arms = [];
  for (const s of [-1, 1]) { const sh = new THREE.Group(); sh.position.set(.8, .6, s * 2.8); sh.rotation.z = .22; torso.add(sh); sphere(.9, M.frame, [0, 0, 0], sh); pauldron(M, sh, s, s > 0 ? null : 'emblem', 1, 'swept');
    const arm = new THREE.Group(); arm.position.set(.2, -.8, s * .3); sh.add(arm); capsule(.5, .8, M.frame, [0, -.3, 0], [0, 0, 0], arm); const gun = new THREE.Group(); gun.position.set(.5, -1, 0); arm.add(gun); R.arms.push({ s, gun }); }
  R.W = [claw(M, R.arms[0].gun, .45, .9), plasma(M, R.arms[1].gun, .72, .9)];
  return R;
}
export function pose(R, t) { walk(R, t, { S: 2.2, steps: 2, bob: .22, roll: .06, lift: 1.4 }); R.torso.rotation.y = Math.sin(t * Math.PI * 4) * .05; R.root.updateMatrixWorld(true); }
export function fx(R, t, F) {
  for (const w of R.W) w.fx(t, F);
  R.eyes.emissiveIntensity = t > .3 && t < .9 ? 4 : 1.6;
  const heat = .8 + .4 * Math.sin(t * Math.PI * 8); R.vent.material.emissiveIntensity = heat; stackSmoke(F, R.stacks, t, heat); footDust(F, R.legs);
}
