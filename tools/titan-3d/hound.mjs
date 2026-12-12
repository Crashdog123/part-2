import { buildKnight, poseKnight, fxKnight } from './knight.mjs';
export const topFov = 13; export const hero = [[17, 9, 18], [1.5, 4.5, 0]];
const V = { port: 'spike', star: 'flamer', top: null, capW: 3.4, capL: 4, hazard: true, mark: 'VI', legK: .9 };
export const build = (scene, M) => buildKnight(scene, M, V);
export const pose = poseKnight, fx = fxKnight;
