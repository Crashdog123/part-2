import { buildKnight, poseKnight, fxKnight } from './knight.mjs';
export const topFov = 13; export const hero = [[17, 9, 18], [1.5, 4.5, 0]];
// Sentry: the scout. Narrow, sharply rounded prow, single ivory spine, sensor mast and a hunting pennant
const V = { port: 'blade', star: 'autocannon', top: 'mast', capW: 3, capL: 5.2, capN: 2.2, bands: 'center', pennant: true, mark: 'emblem' };
export const build = (scene, M) => buildKnight(scene, M, V);
export const pose = poseKnight, fx = fxKnight;
