// Warden Battle-Frame: original design. A broad, flat-fronted battle titan carrying a twin-las turret on its back,
// shield vanes on both flanks, a battle cannon and a rotary cannon.
import { THREE, rbox, cyl, torus, sphere, plate, rivetRow, hose, decal, emblemTex, textTex, curved, dome, capsule, hatch, grille, leg, pauldron, cannon, rotary, lasTurret, exhaustStack, stackSmoke, footDust, walk } from './parts.mjs';
export const hero = [[33, 16, 35], [1.5, 9.2, 0]];
export function build(scene, M) {
  const R = {}; const root = new THREE.Group(); scene.add(root); R.root = root;
  const pelvis = new THREE.Group(); pelvis.position.y = 7.1; root.add(pelvis); R.pelvis = pelvis;
  capsule(.85, 3.2, M.gun, [0, -.1, 0], [Math.PI / 2, 0, 0], pelvis); dome(1.5, 1, 1.9, M.frame, [0, .2, 0], [Math.PI, 0, 0], pelvis, Math.PI / 2);
  curved(1.5, .16, 70, 1.5, M.band, [0, -.7, 0], [0, 0, 0], pelvis); curved(1.5, .16, 70, 1.5, M.armor, [0, -.7, 0], [0, Math.PI, 0], pelvis);
  R.legs = [-1, 1].map(s => leg(scene, M, pelvis, [0, -.1, s * 2.5], s, { scale: .93 }));
  const waist = new THREE.Group(); waist.position.y = .9; pelvis.add(waist); R.waist = waist;
  cyl(1.4, 1.6, 1, M.gun, [0, 0, 0], [0, 0, 0], waist, 32); torus(1.5, .1, M.brass, [0, .3, 0], [Math.PI / 2, 0, 0], waist);
  const torso = new THREE.Group(); torso.position.y = .6; torso.rotation.z = -.05; waist.add(torso); R.torso = torso;
  // a broad, rounded hull with a big domed front shield carrying the emblem
  dome(3, 2.2, 3.2, M.frame, [-.3, 1.6, 0], [0, 0, 0], torso, Math.PI);
  dome(2.6, 2.3, 3.1, M.armor, [.3, 1.7, 0], [0, 0, -Math.PI / 2], torso, Math.PI / 2);
  const ring = torus(1, .14, M.band, [2.55, 1.7, 0], [0, Math.PI / 2, 0], torso); ring.scale.set(1.8, 1.6, 1);
  decal(torso, emblemTex(), 2.1, [2.9, 1.7, 0], [0, Math.PI / 2, 0]);
  dome(3.6, 1.1, 3.9, M.armor, [-.3, 3.6, 0], [0, 0, 0], torso, Math.PI / 2);
  // hooded cockpit with a visor band, set on top of the shield
  const head = new THREE.Group(); head.position.set(2.4, 3.5, 0); torso.add(head); sphere(.8, M.frame, [0, 0, 0], head); dome(.9, .9, .9, M.armor, [0, 0, 0], [0, 0, -.4], head, Math.PI * .6);
  const visor = new THREE.Mesh(new THREE.TorusGeometry(.82, .06, 8, 32, Math.PI * .6), M.glass); visor.rotation.set(Math.PI / 2, 0, -Math.PI * .3); head.add(visor);
  // rounded side skirts with a band, and the shield projector strips along them
  for (const s of [-1, 1]) { curved(3.1, .2, 50, 2.4, M.armor, [-.3, 1.3, 0], [0, s * Math.PI / 2, 0], torso); curved(3.2, .08, 48, .55, M.band, [-.3, 1.1, 0], [0, s * Math.PI / 2, 0], torso); }
  R.vaneStrips = [];
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const x = -1.4 + i * 1.1; R.vaneStrips.push(rbox(.8, .12, .06, .03, M.coil.clone(), [x, 2.05, s * 3.28], [0, 0, 0], torso)); }
  grille(M, torso, [-2.7, 4.2, -1.4], 1.2, 5, 0); grille(M, torso, [-2.7, 4.2, 1.4], 1.2, 5, 0); hatch(M, torso, [1.5, 4.5, -1.6], .45); decal(torso, textTex('II'), 1.1, [1.5, 4.62, 1.5], [-Math.PI / 2, 0, -Math.PI / 2]);
  R.turret = lasTurret(M, torso, [-.4, 4.5, 0], .32, .55, 1.2);
  const reac = new THREE.Group(); reac.position.set(-2.7, 1.6, 0); torso.add(reac); capsule(1, 1.4, M.frame, [0, 0, 0], [Math.PI / 2, 0, 0], reac);
  R.vent = curved(1.02, .05, 60, 1.4, M.hot, [0, 0, 0], [Math.PI / 2, Math.PI, 0], reac, .02);
  R.stacks = [-1, 1].map(s => exhaustStack(M, reac, [0, 1.02, s * .8], s, .8));
  R.arms = [];
  for (const s of [-1, 1]) { const sh = new THREE.Group(); sh.position.set(.1, 2.6, s * 3.6); torso.add(sh); sphere(1.15, M.frame, [0, 0, 0], sh); pauldron(M, sh, s, s > 0 ? 'II' : 'emblem', 1.3, 'lamellar');
    const arm = new THREE.Group(); arm.position.set(.2, -.9, s * .4); sh.add(arm); capsule(.75, 1.1, M.frame, [0, -.4, 0], [0, 0, 0], arm); const gun = new THREE.Group(); gun.position.set(.6, -1.4, 0); gun.scale.setScalar(1.2); arm.add(gun); R.arms.push({ s, gun }); }
  R.W = [cannon(M, R.arms[0].gun, .18, { len: 6.5, w: .5, ram: true }), rotary(M, R.arms[1].gun, [.62, .9])];
  return R;
}
export function pose(R, t) { walk(R, t, { S: 2.2 }); R.waist.rotation.y = Math.sin(t * Math.PI * 2) * .05; R.root.updateMatrixWorld(true); }
export function fx(R, t, F) {
  for (const w of R.W) w.fx(t, F); R.turret.fx(t, F);
  const pulse = .5 + .5 * Math.sin(t * Math.PI * 6); R.vaneStrips.forEach((m, i) => m.material.emissiveIntensity = 1.5 + 2.5 * pulse * (.6 + .4 * Math.sin(i + t * 20)));
  const heat = .7 + .3 * Math.sin(t * Math.PI * 6); R.vent.material.emissiveIntensity = .9 * heat; stackSmoke(F, R.stacks, t, heat); footDust(F, R.legs);
}
