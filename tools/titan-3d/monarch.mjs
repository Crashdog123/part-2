// Monarch Ascendant-Frame: original design. The Colossus chassis carrying a stepped bastion tower with lit windows,
// banners, an antenna and four corner turrets that pick their own targets.
import { THREE, rbox, cyl, torus, sphere, plate, rivetRow, decal, emblemTex, lasTurret, dome, capsule, superD } from './parts.mjs';
import { build as buildC, pose as poseC, fx as fxC } from './colossus.mjs';
export const topFov = 30;
export const hero = [[38, 20, 40], [1.5, 11.8, 0]];
function bannerTex() { const c = document.createElement('canvas'); c.width = 128; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#7d1d18'; x.fillRect(0, 0, 128, 256); x.fillStyle = '#d8d0bb'; x.fillRect(0, 0, 128, 18); x.fillRect(10, 30, 108, 4); x.fillRect(10, 222, 108, 4);
  x.fillStyle = '#b48b45'; x.beginPath(); x.moveTo(64, 60); x.lineTo(100, 130); x.lineTo(64, 190); x.lineTo(28, 130); x.closePath(); x.fill(); x.fillStyle = '#7d1d18'; x.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 - 1.57, r = i % 2 ? 10 : 24; x.lineTo(64 + Math.cos(a) * r, 126 + Math.sin(a) * r); } x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
export function build(scene, M) {
  const R = buildC(scene, M, { pstyle: 'crown', pk: 1.4 });
  R.pods.forEach(p => p.pod.visible = false);
  const tw = new THREE.Group(); tw.position.set(-.2, .3, 0); R.deck.add(tw); R.tower = tw;
  // three stepped tiers with battlements
  // three round, stepped tiers, each ringed with lit windows and a brass band
  const tiers = [[2.1, 1.7], [1.6, 1.5], [1.1, 1.3]]; let y = 0; R.windows = [];
  const win = M.hot.clone(); win.emissive.set('#ffc46a'); R.win = win;
  tiers.forEach(([r, h], i) => { cyl(r * .92, r, h, i % 2 ? M.band : M.armor, [0, y + h / 2, 0], [0, 0, 0], tw, 48);
    const n = Math.round(r * 7); for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2; const wm = capsule(.07, .3, win, [Math.cos(a) * r * .97, y + h * .5, Math.sin(a) * r * .97], [0, 0, 0], tw); wm.castShadow = false; R.windows.push(wm); }
    torus(r * .93, .07, M.brass, [0, y + h, 0], [Math.PI / 2, 0, 0], tw); dome(r * .93, .25, r * .93, M.frame, [0, y + h, 0], [0, 0, 0], tw, Math.PI / 2); y += h + .1; });
  // spire, antenna and beacon
  cyl(.5, .7, 1.6, M.armor, [0, y + .8, 0], [0, 0, 0], tw); cyl(.04, .06, 3.2, M.gun, [0, y + 3.2, 0], [0, 0, 0], tw, 8);
  const bea = M.hot.clone(); bea.emissive.set('#ff4a2a'); R.beacon = bea; sphere(.18, bea, [0, y + 4.85, 0], tw); torus(.55, .06, M.brass, [0, y + 1.6, 0], [Math.PI / 2, 0, 0], tw);
  // banners on crossbars, front and back
  const bt = bannerTex(); R.banners = [];
  for (const x of [2.3, -2.3]) { const mast = new THREE.Group(); mast.position.set(x, 1.4, 0); tw.add(mast); cyl(.05, .05, 2.2, M.brass, [0, 0, 0], [Math.PI / 2, 0, 0], mast, 8);
    for (const z of [-.6, .6]) { const pv = new THREE.Group(); pv.position.set(0, 0, z); mast.add(pv); const m = new THREE.Mesh(new THREE.PlaneGeometry(.9, 1.8, 1, 6), new THREE.MeshStandardMaterial({ map: bt, side: THREE.DoubleSide, roughness: .85 })); m.position.y = -.9; m.rotation.y = Math.PI / 2; m.castShadow = true; pv.add(m); R.banners.push(pv); } }
  // a royal mantle draped from the shoulders down the back, gold-edged, so the Monarch reads apart from the Colossus
  const man = new THREE.Group(); man.position.set(-2.6, .1, 0); man.rotation.z = .55; R.deck.add(man);
  plate(superD(7.4, 3.4, 2.6).map(([z, x]) => [-x, z]), .1, M.brass, [0, -.04, 0], [Math.PI / 2, 0, 0], man, .05);
  plate(superD(7, 3.2, 2.6).map(([z, x]) => [-x, z]), .14, M.red, [0, .04, 0], [Math.PI / 2, 0, 0], man, .05);
  for (let i = -2; i <= 2; i++) capsule(.06, 2.4, M.brass, [-1.4, .14, i * 1.2], [0, 0, Math.PI / 2], man);
  // corner turrets on the deck
  R.corner = [[1.4, -1.6], [1.4, 1.6], [-1.4, -1.6], [-1.4, 1.6]].map(([x, z], i) => lasTurret(M, R.deck, [x, .35, z], .1 + i * .2, .22 + i * .2, .38));
  return R;
}
export function pose(R, t) { poseC(R, t); R.banners.forEach((b, i) => { b.rotation.z = Math.sin(t * Math.PI * 4 + i) * .12 + .18; b.rotation.x = Math.sin(t * Math.PI * 2 + i * 1.3) * .08; }); R.root.updateMatrixWorld(true); }
export function fx(R, t, F) {
  // reuse the Colossus effects but without the missile salvo (no pods)
  for (const w of R.W) w.fx(t, F);
  const heat = .7 + .3 * Math.sin(t * Math.PI * 6) + (t > .62 && t < .85 ? .8 : 0); R.vent.material.emissiveIntensity = .9 * heat;
  R.corner.forEach((c, i) => { c.fx((t + i * .23) % 1, F); c.tur.rotation.y = Math.sin(t * Math.PI * 2 + i * 1.7) * .7 + (i > 1 ? Math.PI : 0); });
  R.win.emissiveIntensity = 2.2 + Math.sin(t * Math.PI * 14) * .3; R.beacon.emissiveIntensity = Math.floor(t * 8) % 2 ? 6 : .3;
  if (Math.floor(t * 8) % 2) F.glow(F.world(R.tower, [0, 9.1, 0]), 1.6, '#ff5a3a');
  const { stackSmoke, footDust } = F.parts; stackSmoke(F, R.stacks, t, heat); footDust(F, R.legs);
}
