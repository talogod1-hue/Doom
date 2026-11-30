'use strict';
/* Azure Dao: core utilities, world layout, heightfield and settings.
   Scripts share one global scope and load in order:
   core, gfx, nature, character, world, audio, game, ui. */

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const easeOut = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const easeInOut = t => { t = clamp(t, 0, 1); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const wrapA = a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
const DAMP = (c, t, k, dt) => c + (t - c) * (1 - Math.exp(-k * dt));
let _seed = 20261130;
const srand = () => { _seed = (Math.imul(_seed, 1664525) + 1013904223) | 0; return (_seed >>> 0) / 4294967296; };
const V3 = THREE.Vector3;
const dxz = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
function col(h) { return new THREE.Color(h).convertSRGBToLinear(); }

/* global game state shared by all modules */
let state = 'title', menu = null, clockT = 0;

/* ---------------- noise ---------------- */
function hash(x, y) { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, o) { let s = 0, a = .5, f = 1; for (let i = 0; i < o; i++) { s += a * vnoise(x * f, y * f); f *= 2.03; a *= .5; } return s; }

/* ---------------- world layout ---------------- */
const WORLD = 1400, HALF = 700, WATER = 0;
const LOC = { village: { x: 0, z: 160 }, lake: { x: -260, z: 330 }, fox: { x: -430, z: -10 }, ape: { x: 430, z: 60 }, serpent: { x: 80, z: -370 }, summit: { x: -40, z: -560 }, cross: { x: 0, z: -60 }, tomb: { x: 190, z: -190 } };
const SHRINES = [
  { id: 'village', name: 'Qingyun Village', x: 16, z: 146 },
  { id: 'lake', name: 'Azure Mirror Lake', x: -170, z: 250 },
  { id: 'cross', name: 'Jade Crossroads', x: 8, z: -60 },
  { id: 'west', name: 'Crimson Maple Vale', x: -320, z: 30 },
  { id: 'east', name: 'Whispering Bamboo Sea', x: 320, z: 110 },
  { id: 'north', name: 'Frostveil Pass', x: 30, z: -270 },
  { id: 'tomb', name: 'Sword Tomb', x: 168, z: -170 },
  { id: 'summit', name: 'Foot of Mount Tianque', x: -40, z: -472 }
];
const SPRINGS = [{ x: -56, z: 118 }, { x: -372, z: -86 }, { x: 372, z: 176 }, { x: -24, z: -300 }, { x: -140, z: 330 }, { x: 210, z: -40 }];
const REGIONS = [
  { name: 'Qingyun Village', sub: 'Where every path begins', x: 0, z: 160, r: 60 },
  { name: 'Mount Tianque', sub: 'The peak that pierces Heaven', x: -40, z: -560, r: 120 },
  { name: 'Sword Tomb', sub: 'Where ten thousand blades rest', x: 190, z: -190, r: 60 },
  { name: 'Azure Mirror Lake', sub: 'Still waters, restless spirits', x: -260, z: 330, r: 170 },
  { name: 'Crimson Maple Vale', sub: 'Domain of the Fox Empress', x: -410, z: 0, r: 240 },
  { name: 'Whispering Bamboo Sea', sub: 'Domain of the Thunder Ape', x: 410, z: 70, r: 240 },
  { name: 'Frostveil Peaks', sub: 'Domain of the Frost Serpent', x: 60, z: -360, r: 210 }
];
const FLATS = [{ x: 0, z: 160, r: 46, b: 22 }, { x: LOC.fox.x, z: LOC.fox.z, r: 34, b: 18 }, { x: LOC.ape.x, z: LOC.ape.z, r: 34, b: 18 }, { x: LOC.serpent.x, z: LOC.serpent.z, r: 36, b: 18 }, { x: LOC.summit.x, z: LOC.summit.z, r: 30, b: 16 }, { x: LOC.tomb.x, z: LOC.tomb.z, r: 24, b: 16 }];
for (const s of SHRINES) if (s.id !== 'village') FLATS.push({ x: s.x, z: s.z, r: 7, b: 9 });
for (const s of SPRINGS) FLATS.push({ x: s.x, z: s.z, r: 7, b: 8 });
const ROADS = [[{ x: 0, z: 200 }, { x: 0, z: 250 }], [LOC.village, { x: 0, z: 100 }], [{ x: 0, z: 100 }, LOC.cross], [LOC.cross, { x: 30, z: -270 }], [{ x: 30, z: -270 }, { x: -40, z: -472 }], [{ x: -40, z: -472 }, LOC.summit], [{ x: 30, z: -270 }, LOC.serpent], [LOC.cross, { x: -320, z: 30 }], [{ x: -320, z: 30 }, LOC.fox], [LOC.cross, { x: 320, z: 110 }], [{ x: 320, z: 110 }, LOC.ape], [{ x: -20, z: 165 }, { x: -170, z: 250 }], [LOC.cross, { x: 168, z: -170 }]];
function segDist(px, pz, a, b) { const vx = b.x - a.x, vz = b.z - a.z, wx = px - a.x, wz = pz - a.z; const t = clamp((wx * vx + wz * vz) / (vx * vx + vz * vz), 0, 1); return Math.hypot(wx - vx * t, wz - vz * t); }
function roadDist(x, z) { let d = 1e9; for (const r of ROADS) d = Math.min(d, segDist(x, z, r[0], r[1])); return d; }

function baseHeight(x, z) {
  let h = (fbm(x * .0035 + 11.3, z * .0035 + 7.1, 5) - .42) * 70;
  const r = 1 - Math.abs(vnoise(x * .007 + 3.7, z * .007 + 9.2) * 2 - 1); h += r * r * r * 30;
  const north = smoothstep(150, 450, -z); h += north * (40 + 70 * fbm(x * .012 + 5, z * .012 + 1, 3));
  const ds = Math.hypot(x - LOC.summit.x, z - LOC.summit.z); h += 170 * Math.exp(-(ds * ds) / (2 * 85 * 85));
  const dl = Math.hypot(x - LOC.lake.x, z - LOC.lake.z); h -= 55 * Math.exp(-(dl * dl) / (2 * 120 * 120));
  const e = Math.max(Math.abs(x), Math.abs(z)); h += smoothstep(HALF - 130, HALF, e) * 150;
  h += (fbm(x * .03 + 2, z * .03 + 8, 3) - .45) * 3.2; // small undulation
  const rd = roadDist(x, z); if (rd < 10) h = lerp(h, h * .85 + 1.5, 1 - smoothstep(4, 10, rd));
  return h;
}
for (const f of FLATS) f.h = Math.max(baseHeight(f.x, f.z), 3.2);
function heightAt(x, z) {
  let h = baseHeight(x, z);
  for (const f of FLATS) { const dx = x - f.x, dz = z - f.z, d2 = dx * dx + dz * dz, R = f.r + f.b; if (d2 > R * R) continue; const t = 1 - smoothstep(f.r, R, Math.sqrt(d2)); h = lerp(h, f.h, t); }
  return h;
}
const N = 320, CELL = WORLD / N, W1 = N + 1;
const HGT = new Float32Array(W1 * W1);
for (let iz = 0; iz <= N; iz++) for (let ix = 0; ix <= N; ix++) HGT[iz * W1 + ix] = heightAt(-HALF + ix * CELL, -HALF + iz * CELL);
function terrainH(x, z) {
  const fx = (x + HALF) / CELL, fz = (z + HALF) / CELL; let ix = Math.floor(fx), iz = Math.floor(fz);
  ix = clamp(ix, 0, N - 1); iz = clamp(iz, 0, N - 1); const u = clamp(fx - ix, 0, 1), v = clamp(fz - iz, 0, 1);
  const ha = HGT[iz * W1 + ix], hd = HGT[iz * W1 + ix + 1], hb = HGT[(iz + 1) * W1 + ix], hc = HGT[(iz + 1) * W1 + ix + 1];
  if (u + v <= 1) return ha + (hd - ha) * u + (hb - ha) * v; return hc + (hb - hc) * (1 - u) + (hd - hc) * (1 - v);
}
function biome(x, z) { return { west: smoothstep(-110, -260, x), east: smoothstep(110, 260, x), north: smoothstep(170, 330, -z) }; }

/* ---------------- device + settings ---------------- */
const isTouch = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
const QUALITY = {
  low: { dpr: 1, shadow: 1024, grass: 0, grassR: 20, bloom: false, trees: .45, view: 380, fxaa: false, label: 'Low' },
  medium: { dpr: 1, shadow: 2048, grass: 26000, grassR: 28, bloom: true, trees: .7, view: 520, fxaa: true, label: 'Medium' },
  high: { dpr: 1.5, shadow: 2048, grass: 60000, grassR: 38, bloom: true, trees: 1, view: 720, fxaa: true, label: 'High' },
  ultra: { dpr: 2, shadow: 4096, grass: 110000, grassR: 48, bloom: true, trees: 1, view: 950, fxaa: true, label: 'Ultra' }
};
const SET_KEY = 'azure-dao-settings-v2';
let SETTINGS = Object.assign({ quality: isTouch ? 'low' : 'high', fov: 60, sens: 1, invertY: false, shake: true, volume: .7, music: .6 },
  (() => { try { return JSON.parse(localStorage.getItem(SET_KEY) || '{}'); } catch (e) { return {}; } })());
if (!QUALITY[SETTINGS.quality]) SETTINGS.quality = 'high';
function saveSettings() { try { localStorage.setItem(SET_KEY, JSON.stringify(SETTINGS)); } catch (e) { } }
const Q = () => QUALITY[SETTINGS.quality];
