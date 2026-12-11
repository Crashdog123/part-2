// 3D titan kit: procedural textures, bevelled armour, joints, pistons, weapons and effects.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

let seed = 11;
export const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
export const setSeed = s => { seed = s >>> 0; };

// ---------- procedural textures ----------
function canvas(n) { const c = document.createElement('canvas'); c.width = c.height = n; return [c, c.getContext('2d')]; }
function heightToNormal(hc, strength = 3) {
  const n = hc.width, d = hc.getContext('2d').getImageData(0, 0, n, n).data, [c, x] = canvas(n), o = x.createImageData(n, n);
  const h = (i, j) => d[(((j + n) % n) * n + ((i + n) % n)) * 4] / 255;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const dx = (h(i + 1, j) - h(i - 1, j)) * strength, dy = (h(i, j + 1) - h(i, j - 1)) * strength;
    const l = Math.hypot(dx, dy, 1), k = (j * n + i) * 4;
    o.data[k] = (-dx / l * .5 + .5) * 255; o.data[k + 1] = (dy / l * .5 + .5) * 255; o.data[k + 2] = (1 / l * .5 + .5) * 255; o.data[k + 3] = 255;
  }
  x.putImageData(o, 0, 0); return c;
}
// armour: painted panels with seams, rivets, chipped edges, grime streaks and scratches
export function armorTex(base, o = {}) {
  const N = 512, [cc, c] = canvas(N), [hc, h] = canvas(N), [rc, r] = canvas(N);
  c.fillStyle = base; c.fillRect(0, 0, N, N); h.fillStyle = '#808080'; h.fillRect(0, 0, N, N); r.fillStyle = `rgb(${o.rough ?? 190},${o.rough ?? 190},${o.rough ?? 190})`; r.fillRect(0, 0, N, N);
  // mottled paint
  for (let i = 0; i < 400; i++) { const x = rnd() * N, y = rnd() * N, s = 10 + rnd() * 40; c.fillStyle = `rgba(${rnd() < .5 ? '0,0,0' : '255,255,255'},${.01 + rnd() * .02})`; c.beginPath(); c.arc(x, y, s, 0, 7); c.fill(); }
  if (o.stripes) { c.save(); c.translate(N / 2, N / 2); c.rotate(-Math.PI / 4); for (let i = -12; i < 12; i++) { c.fillStyle = i % 2 ? o.stripes[0] : o.stripes[1]; c.fillRect(i * 120, -N, 120, N * 2); } c.restore(); }
  // panels: recursive split into plates; seams are grooves in the height map
  const panels = [];
  const split = (x, y, w, hh, d) => { if (d > (o.depth ?? 1) || (w < 90 || hh < 90) || (d > 1 && rnd() < .3)) { panels.push([x, y, w, hh]); return; } if (w > hh) { const s = w * (.35 + rnd() * .3); split(x, y, s, hh, d + 1); split(x + s, y, w - s, hh, d + 1); } else { const s = hh * (.35 + rnd() * .3); split(x, y, w, s, d + 1); split(x, y + s, w, hh - s, d + 1); } };
  split(0, 0, N, N, 0);
  for (const [x, y, w, hh] of panels) {
    // slight per-panel tone shift
    c.fillStyle = `rgba(${rnd() < .5 ? '0,0,0' : '255,255,255'},${rnd() * .05})`; c.fillRect(x + 2, y + 2, w - 4, hh - 4);
    c.strokeStyle = 'rgba(0,0,0,.65)'; c.lineWidth = 2.5; c.strokeRect(x + 1, y + 1, w - 2, hh - 2);
    c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 1; c.strokeRect(x + 3.5, y + 3.5, w - 7, hh - 7);
    h.strokeStyle = '#000'; h.lineWidth = 3; h.strokeRect(x + 1, y + 1, w - 2, hh - 2);
    r.strokeStyle = 'rgb(230,230,230)'; r.lineWidth = 3; r.strokeRect(x + 1, y + 1, w - 2, hh - 2);
    // rivets along the panel edges
    if (rnd() < .25) { const step = 26 + rnd() * 10; for (let k = x + 10; k < x + w - 6; k += step) for (const yy of [y + 8, y + hh - 8]) rivet(k, yy); for (let k = y + 10 + step; k < y + hh - 12; k += step) for (const xx of [x + 8, x + w - 8]) rivet(xx, k); }
    // chipped paint near the panel edges: bare metal shows through
    for (let k = 0; k < 5; k++) { const e = rnd() * 4 | 0, t = rnd(), px = e < 2 ? x + t * w : (e === 2 ? x + 3 : x + w - 3), py = e >= 2 ? y + t * hh : (e === 0 ? y + 3 : y + hh - 3), s = 1 + rnd() * 4; c.fillStyle = 'rgba(170,165,155,.85)'; c.beginPath(); c.ellipse(px, py, s * 1.6, s, rnd() * 3, 0, 7); c.fill(); r.fillStyle = 'rgb(90,90,90)'; r.beginPath(); r.ellipse(px, py, s * 1.6, s, 0, 0, 7); r.fill(); }
  }
  function rivet(x, y) { c.fillStyle = 'rgba(0,0,0,.5)'; c.beginPath(); c.arc(x + 1, y + 1, 3.2, 0, 7); c.fill(); c.fillStyle = 'rgba(220,220,215,.55)'; c.beginPath(); c.arc(x - .6, y - .6, 2.1, 0, 7); c.fill(); const g = h.createRadialGradient(x, y, 0, x, y, 4); g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(128,128,128,0)'); h.fillStyle = g; h.beginPath(); h.arc(x, y, 4, 0, 7); h.fill(); }
  // scratches
  for (let i = 0; i < 20; i++) { const x = rnd() * N, y = rnd() * N, a = rnd() * 6.3, l = 6 + rnd() * 30; c.strokeStyle = `rgba(200,200,195,${.1 + rnd() * .2})`; c.lineWidth = .7; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
  // grime streaks running down (texture v goes down)
  for (let i = 0; i < 25; i++) { const x = rnd() * N, y = rnd() * N, l = 30 + rnd() * 140, g = c.createLinearGradient(0, y, 0, y + l); g.addColorStop(0, `rgba(30,22,14,${.12 + rnd() * .2})`); g.addColorStop(1, 'rgba(30,22,14,0)'); c.fillStyle = g; c.fillRect(x, y, 2 + rnd() * 5, l); }
  // carbon scorch
  for (let i = 0; i < (o.scorch ?? 3); i++) { const x = rnd() * N, y = rnd() * N, s = 20 + rnd() * 50, g = c.createRadialGradient(x, y, 0, x, y, s); g.addColorStop(0, 'rgba(10,8,6,.55)'); g.addColorStop(1, 'rgba(10,8,6,0)'); c.fillStyle = g; c.fillRect(x - s, y - s, s * 2, s * 2); }
  const t = (cv, srgb) => { const tx = new THREE.CanvasTexture(cv); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = 8; if (srgb) tx.colorSpace = THREE.SRGBColorSpace; return tx; };
  return { map: t(cc, true), normalMap: t(heightToNormal(hc, 4)), roughnessMap: t(rc) };
}
export function groundTex() {
  const N = 1024, [cc, c] = canvas(N), [hc, h] = canvas(N);
  c.fillStyle = '#3a352f'; c.fillRect(0, 0, N, N); h.fillStyle = '#808080'; h.fillRect(0, 0, N, N);
  const blob = (ctx, x, y, s, col) => { for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) { const g = ctx.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, s); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(x + dx - s, y + dy - s, s * 2, s * 2); } };
  for (let i = 0; i < 260; i++) blob(c, rnd() * N, rnd() * N, 20 + rnd() * 120, `rgba(${rnd() < .5 ? '20,18,16' : '95,85,70'},${.1 + rnd() * .2})`);
  for (let i = 0; i < 4000; i++) { const x = rnd() * N, y = rnd() * N, s = .5 + rnd() * 2.5; c.fillStyle = `rgba(${rnd() < .5 ? '15,13,11' : '140,130,115'},${.3 + rnd() * .4})`; c.fillRect(x, y, s, s); blob(h, x, y, s * 2, rnd() < .5 ? 'rgba(255,255,255,.6)' : 'rgba(0,0,0,.5)'); }
  // cracks
  for (let i = 0; i < 40; i++) { let x = rnd() * N, y = rnd() * N, a = rnd() * 6.3; c.strokeStyle = 'rgba(12,10,8,.6)'; h.strokeStyle = 'rgba(0,0,0,.8)'; c.lineWidth = h.lineWidth = 1 + rnd() * 1.5; c.beginPath(); h.beginPath(); c.moveTo(x, y); h.moveTo(x, y); for (let k = 0; k < 12; k++) { a += (rnd() - .5) * 1.2; x += Math.cos(a) * 9; y += Math.sin(a) * 9; c.lineTo(x, y); h.lineTo(x, y); } c.stroke(); h.stroke(); }
  // footprints and craters from earlier fighting
  for (let i = 0; i < 6; i++) { const x = rnd() * N, y = rnd() * N, s = 30 + rnd() * 50; blob(c, x, y, s * 1.4, 'rgba(10,9,8,.5)'); blob(h, x, y, s, 'rgba(0,0,0,.9)'); blob(h, x, y, s * 1.3, 'rgba(255,255,255,.3)'); }
  const t = (cv, srgb) => { const tx = new THREE.CanvasTexture(cv); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = 8; if (srgb) tx.colorSpace = THREE.SRGBColorSpace; return tx; };
  return { map: t(cc, true), normalMap: t(heightToNormal(hc, 2.5)) };
}
export function softSprite(inner = 'rgba(255,255,255,1)') { const [c, x] = canvas(128), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, inner); g.addColorStop(.4, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
export function smokeSprite() { const [c, x] = canvas(128); for (let i = 0; i < 26; i++) { const px = 64 + (rnd() - .5) * 50, py = 64 + (rnd() - .5) * 50, s = 14 + rnd() * 26, g = x.createRadialGradient(px, py, 0, px, py, s); g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
// emblem decal: an original winged chevron with a star, on transparent canvas
export function emblemTex(col = '#e9e2cf') { const [c, x] = canvas(256); x.translate(128, 128); x.fillStyle = col; x.strokeStyle = 'rgba(0,0,0,.6)'; x.lineWidth = 5;
  const wing = s => { x.beginPath(); x.moveTo(0, 20); for (let i = 0; i < 5; i++) { x.lineTo(s * (40 + i * 16), -30 + i * 8); x.lineTo(s * (36 + i * 16), -10 + i * 9); } x.lineTo(s * 20, 40); x.closePath(); x.fill(); x.stroke(); };
  wing(1); wing(-1); x.beginPath(); x.moveTo(0, -70); x.lineTo(38, 10); x.lineTo(0, 60); x.lineTo(-38, 10); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = '#7a1f1a'; x.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 - 1.57, r = i % 2 ? 9 : 22; x.lineTo(Math.cos(a) * r, -5 + Math.sin(a) * r); } x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
export function textTex(txt, col = '#e9e2cf') { const [c, x] = canvas(256); x.font = '700 150px "Times New Roman",serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = col; x.strokeStyle = 'rgba(0,0,0,.5)'; x.lineWidth = 6; x.strokeText(txt, 128, 136); x.fillText(txt, 128, 136); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

// ---------- materials ----------
export function materials(primary = '#2f5d8c', secondary = '#d8d0bb') {
  for (const m of []) m;
  const A = armorTex(primary), S = armorTex(secondary, { depth: 0 }), F = armorTex('#2b2d30', { rough: 150, scorch: 6 }), H = armorTex(primary, { stripes: ['#d8d0bb', primary], depth: 1 });
  return {
    armor: new THREE.MeshStandardMaterial({ ...A, metalness: .35, roughness: .85, envMapIntensity: .8 }),
    band: new THREE.MeshStandardMaterial({ color: secondary, metalness: .1, roughness: .75, envMapIntensity: .5 }),
    ivory: new THREE.MeshStandardMaterial({ ...S, metalness: .2, roughness: 1.3 }),
    stripe: new THREE.MeshStandardMaterial({ ...H, metalness: .4, roughness: .6 }),
    frame: new THREE.MeshStandardMaterial({ ...F, metalness: .7, roughness: 1.1 }),
    brass: new THREE.MeshStandardMaterial({ color: '#b48b45', metalness: 1, roughness: .32, normalMap: F.normalMap }),
    steel: new THREE.MeshStandardMaterial({ color: '#c9ccd0', metalness: 1, roughness: .18 }),
    gun: new THREE.MeshStandardMaterial({ color: '#33363a', metalness: .9, roughness: .38, normalMap: F.normalMap }),
    rubber: new THREE.MeshStandardMaterial({ color: '#141414', metalness: .1, roughness: .75 }),
    red: new THREE.MeshStandardMaterial({ color: '#7d1d18', metalness: .4, roughness: .5, normalMap: A.normalMap }),
    glass: new THREE.MeshStandardMaterial({ color: '#0d2a1e', emissive: '#39ff8c', emissiveIntensity: 2.2, metalness: .2, roughness: .1 }),
    hot: new THREE.MeshStandardMaterial({ color: '#2a0d04', emissive: '#ff6a1a', emissiveIntensity: 0, roughness: .6 }),
    coil: new THREE.MeshStandardMaterial({ color: '#10222c', emissive: '#58d8ff', emissiveIntensity: 0, roughness: .3, metalness: .5 }),
  };
}

// ---------- geometry helpers ----------
export function mesh(geo, mat, p = [0, 0, 0], r = [0, 0, 0], parent) { const m = new THREE.Mesh(geo, mat); m.position.set(...p); m.rotation.set(...r); m.castShadow = m.receiveShadow = true; parent && parent.add(m); return m; }
export const rbox = (w, h, d, rad, mat, p, r, parent) => mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(rad, w / 2.1, h / 2.1, d / 2.1)), mat, p, r, parent);
export const cyl = (rt, rb, h, mat, p, r, parent, seg = 24) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg, 1), mat, p, r, parent);
export const torus = (R, tube, mat, p, r, parent) => mesh(new THREE.TorusGeometry(R, tube, 10, 32), mat, p, r, parent);
export const sphere = (rad, mat, p, parent) => mesh(new THREE.SphereGeometry(rad, 24, 16), mat, p, [0, 0, 0], parent);
// an extruded armour plate from a 2D outline (in the x-y plane), with a bevelled rim
export function plate(pts, depth, mat, p, r, parent, bevel = .08) {
  const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2 });
  g.translate(0, 0, -depth / 2);
  // box-ish UVs so the panel texture lands at a sensible scale
  const pos = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) * .18 + pos.getZ(i) * .1, pos.getY(i) * .18);
  return mesh(g, mat, p, r, parent);
}
// a curved shell (part of a sphere), used for pauldrons, knee guards and the carapace
export function shell(rad, phiLen, thetaLen, mat, p, r, parent, sx = 1, sy = 1, sz = 1) { const g = new THREE.SphereGeometry(rad, 32, 16, 0, phiLen, 0, thetaLen); g.scale(sx, sy, sz); const m = mesh(g, mat, p, r, parent); m.material = mat; mat.side = THREE.DoubleSide; return m; }
export function rivetRow(parent, mat, a, b, n, rad = .06) { const g = new THREE.SphereGeometry(rad, 8, 6); const im = new THREE.InstancedMesh(g, mat, n); const m4 = new THREE.Matrix4(); for (let i = 0; i < n; i++) { const t = n === 1 ? .5 : i / (n - 1); m4.makeTranslation(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t); im.setMatrixAt(i, m4); } im.castShadow = true; parent.add(im); return im; }
export function cable(parent, pts, rad, mat) { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))); return mesh(new THREE.TubeGeometry(c, 40, rad, 8), mat, [0, 0, 0], [0, 0, 0], parent); }
// ribbed hose: a cable with collar rings
export function hose(parent, pts, rad, mat, ring) { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))); mesh(new THREE.TubeGeometry(c, 40, rad, 8), mat, [0, 0, 0], [0, 0, 0], parent); for (let i = 1; i < 12; i++) { const p = c.getPoint(i / 12), tg = c.getTangent(i / 12); const m = torus(rad * 1.05, rad * .35, ring, [p.x, p.y, p.z], [0, 0, 0], parent); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tg); } }
export function decal(parent, tex, size, p, r) { const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: .6, metalness: .2, polygonOffset: true, polygonOffsetFactor: -4 })); m.position.set(...p); m.rotation.set(...r); parent.add(m); return m; }
// a hydraulic piston between two objects: housing on a, rod on b; call .update() each frame
export function piston(scene, objA, la, objB, lb, mats, rad = .14) {
  const house = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, 1, 14), mats.gun), rod = new THREE.Mesh(new THREE.CylinderGeometry(rad * .55, rad * .55, 1, 12), mats.steel);
  const capA = new THREE.Mesh(new THREE.SphereGeometry(rad * 1.3, 12, 8), mats.brass), capB = capA.clone();
  for (const m of [house, rod, capA, capB]) { m.castShadow = true; scene.add(m); }
  const A = new THREE.Vector3(), B = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  return { update() { objA.localToWorld(A.set(...la)); objB.localToWorld(B.set(...lb)); const d = B.clone().sub(A), L = d.length(), dir = d.clone().normalize(), q = new THREE.Quaternion().setFromUnitVectors(up, dir);
    house.quaternion.copy(q); house.scale.set(1, L * .55, 1); house.position.copy(A).addScaledVector(dir, L * .275);
    rod.quaternion.copy(q); rod.scale.set(1, L * .6, 1); rod.position.copy(B).addScaledVector(dir, -L * .3);
    capA.position.copy(A); capB.position.copy(B); } };
}
// 2-bone IK in the leg plane: returns [thigh angle, knee bend]
export function ik(fx, fy, L1, L2) { let d = Math.hypot(fx, fy); d = Math.min(d, L1 + L2 - .001); const base = Math.atan2(fx, -fy), a = Math.acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)), b = Math.acos((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2)); return [base + a, -(Math.PI - b)]; }
// a curved armour plate: an arc of a ring (radius R, thickness th, arc in degrees centred on +x), extruded h along y
export function curved(R, th, arc, h, mat, p, r, parent, bevel = .06) {
  const a = arc / 2 * Math.PI / 180, s = new THREE.Shape(); s.absarc(0, 0, R, -a, a, false); s.absarc(0, 0, R - th, a, -a, true);
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 32 });
  g.rotateX(Math.PI / 2); g.translate(0, h / 2, 0);
  const pos = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < pos.count; i++) uv.setXY(i, Math.atan2(pos.getZ(i), pos.getX(i)) * R * .3, pos.getY(i) * .3);
  return mesh(g, mat, p, r, parent);
}
// a smooth dome or ellipsoid section: phi range around y, theta from the top
export function dome(rx, ry, rz, mat, p, r, parent, theta = Math.PI / 2, phi = Math.PI * 2, phi0 = 0) { const g = new THREE.SphereGeometry(1, 48, 24, phi0, phi, 0, theta); g.scale(rx, ry, rz); mat.side = THREE.DoubleSide; const m = mesh(g, mat, p, r, parent); return m; }
export const capsule = (rad, len, mat, p, r, parent) => mesh(new THREE.CapsuleGeometry(rad, len, 8, 20), mat, p, r, parent);
export { THREE };
