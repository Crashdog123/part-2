import { buildKnight, poseKnight, fxKnight } from './knight.mjs';
export const topFov = 13; export const hero = [[17, 9, 18], [1.5, 4.5, 0]];
// Tempest: the missile knight. Sleek shell with twin racing stripes, a missile rack and rear ammunition drums
const V = { port: 'rotary', star: 'siege', top: 'rack', capW: 3.7, capL: 5, capN: 3, bands: 'twin', drums: true, mark: 'V' };
export const build = (scene, M) => buildKnight(scene, M, V);
export const pose = poseKnight, fx = fxKnight;
