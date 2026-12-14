import { buildKnight, poseKnight, fxKnight } from './knight.mjs';
export const topFov = 13; export const hero = [[17, 9, 18], [1.5, 4.5, 0]];
// Bulwark: the shield-bearer. Broad squared shield with rounded corners, an ivory cross, side skirts and a gun deck
const V = { port: 'rotary', star: 'siege', top: 'stubbers', capW: 4.2, capL: 4.6, capN: 5, bands: 'cross', skirts: true, slab: true, mark: 'III' };
export const build = (scene, M) => buildKnight(scene, M, V);
export const pose = poseKnight, fx = fxKnight;
