import { buildKnight, poseKnight, fxKnight } from './knight.mjs';
export const topFov = 13; export const hero = [[17, 9, 18], [1.5, 4.5, 0]];
const V = { port: 'blade', star: 'autocannon', top: 'mast', capW: 3.2, capL: 5, mark: 'emblem' };
export const build = (scene, M) => buildKnight(scene, M, V);
export const pose = poseKnight, fx = fxKnight;
