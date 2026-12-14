// Colossus Warframe: original design. A broad, round-shouldered line titan: a domed armoured body under a wide
// sloped carapace, a hooded head with a glowing visor band set low in the chest, missile pods, a fusion lance and a rotary.
import { THREE, mesh, rbox, cyl, torus, sphere, plate, rivetRow, hose, decal, emblemTex, textTex, curved, dome, capsule, hatch, grille, leg, pauldron, lance, rotary, exhaustStack, stackSmoke, footDust, walk } from './parts.mjs';

export function buildColossus(scene, M, o = {}) {
  const R = {}; const root = new THREE.Group(); scene.add(root); R.root = root;
  const pelvis = new THREE.Group(); pelvis.position.y = 7.6; root.add(pelvis); R.pelvis = pelvis;
  capsule(1.1, 4.2, M.gun, [0, -.1, 0], [Math.PI / 2, 0, 0], pelvis);
  dome(1.5, 1, 1.9, M.frame, [0, .2, 0], [Math.PI, 0, 0], pelvis, Math.PI / 2);
  // a rounded loin plate front and back
  curved(1.5, .16, 70, 1.6, M.band, [0, -.7, 0], [0, 0, 0], pelvis); curved(1.5, .16, 70, 1.6, M.armor, [0, -.7, 0], [0, Math.PI, 0], pelvis);
  R.legs = [-1, 1].map(s => leg(scene, M, pelvis, [0, -.1, s * 2.6], s));
  const waist = new THREE.Group(); waist.position.y = .9; pelvis.add(waist); R.waist = waist;
  cyl(1.3, 1.5, 1, M.gun, [0, 0, 0], [0, 0, 0], waist, 48); torus(1.42, .1, M.brass, [0, .3, 0], [Math.PI / 2, 0, 0], waist);
  const torso = new THREE.Group(); torso.position.y = .6; torso.rotation.z = -.1; waist.add(torso); R.torso = torso;
  // body: a big ellipsoid core, a domed front cuirass with an ivory chest band, and a rounded belly
  dome(3, 2.4, 3.1, M.frame, [-.2, 1.8, 0], [0, 0, 0], torso, Math.PI);
  dome(2.8, 2.6, 3, M.armor, [.1, 1.8, 0], [0, 0, -Math.PI / 2], torso, Math.PI / 2);
  dome(2.86, 2.66, 3.06, M.ivory, [.1, 1.8, 0], [0, 0, -Math.PI / 2], torso, Math.PI / 2, Math.PI * .34, Math.PI * .83).scale.x = .99;
  decal(torso, emblemTex('#2c5b8a'), 2, [2.92, 1.5, 0], [0, Math.PI / 2, 0]);
  dome(2.1, 1.2, 2.2, M.armor, [.2, .5, 0], [Math.PI, 0, 0], torso, Math.PI / 2);
  // head: a hooded dome with a glowing visor band, tucked under the carapace brow
  const head = new THREE.Group(); head.position.set(2.9, 2.8, 0); head.scale.setScalar(1.15); torso.add(head); R.head = head;
  sphere(.95, M.frame, [0, 0, 0], head);
  dome(1.05, 1.05, 1.05, M.armor, [.05, 0, 0], [0, 0, -.35], head, Math.PI * .62);
  const visor = new THREE.Mesh(new THREE.TorusGeometry(.96, .07, 8, 32, Math.PI * .6), M.glass); visor.rotation.set(Math.PI / 2, 0, -Math.PI * .3); visor.position.set(0, -.05, 0); head.add(visor);
  dome(.5, .3, .25, M.brass, [.4, .95, 0], [0, 0, -.4], head, Math.PI / 2);
  // carapace: a wide, gently sloped shell over the shoulders, with an ivory rim band
  const deck = new THREE.Group(); deck.position.set(-.3, 3.5, 0); torso.add(deck); R.deck = deck;
  dome(4, 1.2, 4.4, M.armor, [0, 0, 0], [0, 0, 0], deck, Math.PI / 2);
  dome(2.3, .6, 2.6, M.ivory, [.3, .75, 0], [0, 0, 0], deck, Math.PI / 2);
  decal(deck, textTex('IV'), 1.4, [.3, 1.36, 0], [-Math.PI / 2, 0, Math.PI / 2]);
  // carapace top details that read from above: a hatch, vent grilles, a cable run and a sensor mast
  hatch(M, deck, [1.2, 1.25, 0], .55); grille(M, deck, [-2.6, .75, 0], 1.4, 7, Math.PI / 2);
  hose(deck, [[1.2, 1.2, -.6], [0, 1.3, -1.2], [-1.6, 1.1, -1.4]], .09, M.rubber, M.brass);
  cyl(.06, .08, 1.6, M.gun, [-.4, 2, .9], [0, 0, 0], deck, 8); sphere(.14, M.glass, [-.4, 2.85, .9], deck);
  R.pods = [];
  for (const s of [-1, 1]) { const pod = new THREE.Group(); pod.position.set(-1.1, 1.4, s * 2.3); deck.add(pod); rbox(1.9, 1.1, 1.2, .35, M.gun, [0, 0, 0], [0, 0, 0], pod); rbox(1.95, .14, 1.25, .06, M.brass, [0, .5, 0], [0, 0, 0], pod);
    const caps = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) caps.push(cyl(.19, .19, .1, M.red, [-.6 + i * .4, .58, -.27 + j * .54], [0, 0, 0], pod, 16)); R.pods.push({ pod, caps, s }); }
  // back: a rounded reactor with a glowing vent and two flush exhaust ports
  const reac = new THREE.Group(); reac.position.set(-3, 1.9, 0); torso.add(reac); R.reactor = reac;
  capsule(1.1, 1.6, M.frame, [0, 0, 0], [Math.PI / 2, 0, 0], reac);
  R.vent = curved(1.12, .05, 60, 1.6, M.hot, [0, 0, 0], [Math.PI / 2, Math.PI, 0], reac, .02);
  R.stacks = [-1, 1].map(s => exhaustStack(M, reac, [0, 1.12, s * .9], s));
  hose(torso, [[-1.8, 1, -1.8], [-2.3, .2, -2.3], [-1.2, -.2, -2.6]], .13, M.rubber, M.gun);
  hose(torso, [[-1.8, 1, 1.8], [-2.3, .2, 2.3], [-1.2, -.2, 2.6]], .13, M.rubber, M.gun);
  // shoulders and weapon arms
  R.arms = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(0, 2.7, s * 3.6); torso.add(sh);
    sphere(1.2, M.frame, [0, 0, 0], sh); pauldron(M, sh, s, s > 0 ? null : 'emblem', o.pk || 1.35, o.pstyle);
    const arm = new THREE.Group(); arm.position.set(.2, -.9, s * .3); sh.add(arm);
    capsule(.75, 1.1, M.frame, [0, -.4, 0], [0, 0, 0], arm);
    const gun = new THREE.Group(); gun.position.set(.6, -1.4, 0); gun.scale.setScalar(1.25); arm.add(gun);
    R.arms.push({ s, sh, arm, gun });
  }
  const [port, star] = R.arms;
  R.W = [lance(M, port.gun), rotary(M, star.gun)];
  return R;
}
export function poseColossus(R, t) {
  walk(R, t, { S: 2.2 });
  R.waist.rotation.y = Math.sin(t * Math.PI * 2) * .06; R.torso.rotation.x = -Math.sin(t * Math.PI * 2) * .03;
  R.root.updateMatrixWorld(true);
}
// weapons timeline over one loop: rotary burst, missile salvo, lance charge then beam; exhaust always smokes
export function fxColossus(R, t, F) {
  const { V, world, smoke, glow } = F;
  for (const w of R.W) w.fx(t, F);
  missileSalvo(R, t, F, .18);
  const heat = .7 + .3 * Math.sin(t * Math.PI * 6) + (t > .62 && t < .85 ? .8 : 0);
  R.vent.material.emissiveIntensity = .9 * heat; stackSmoke(F, R.stacks, t, heat); footDust(F, R.legs);
}
export function missileSalvo(R, t, F, t00) { const { V, world, smoke, glow } = F;
  R.pods.forEach(P => P.caps.forEach((c, i) => c.visible = !(t > t00 + i * .02 + (P.s > 0 ? .01 : 0))));
  let ri = 0; for (const P of R.pods) for (let i = 0; i < 4; i++) { const t0 = t00 + i * .04 + (P.s > 0 ? .02 : 0), age = t - t0; if (age < 0 || age > .35) continue;
    const o = world(P.pod, [-.75 + i * .5, .7, 0]), pos = o.clone().add(V(age * 40, age * 30 - age * age * 30, P.s * age * 4)), r = F.rockets[ri++]; r.visible = true; r.position.copy(pos); r.rotation.set(0, 0, Math.atan2(30 - 60 * age, 40));
    glow(pos.clone().add(V(-.5, -.3, 0)), 1.4, '#ffaa55'); for (let k = 1; k < 5; k++) { const a2 = Math.max(0, age - k * .025); smoke(o.clone().add(V(a2 * 40, a2 * 30 - a2 * a2 * 30, P.s * a2 * 4)), .7 + k * .35, .45 - k * .07, '#9a948c'); } } }
export { buildColossus as build, poseColossus as pose, fxColossus as fx };
