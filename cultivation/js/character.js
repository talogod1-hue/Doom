'use strict';
/* Characters: customization data, procedural rigged humans with painted faces,
   cloth and hair ribbons (verlet), outfits, weapons, procedural animation, beasts. */

const LOOK_OPTS = {
  hair: [['ponytail', 'High Ponytail'], ['long', 'Long Flowing'], ['twintails', 'Twin Tails'], ['topknot', 'Topknot'], ['halfup', 'Half-Up'], ['braid', 'Braid'], ['bun', 'Low Bun'], ['sideswept', 'Over Shoulder'], ['wild', 'Wild Mane'], ['short', 'Short'], ['shaved', 'Shaved']],
  bangs: [['side', 'Side Swept'], ['center', 'Center Part'], ['straight', 'Straight Fringe'], ['none', 'Forehead Bare']],
  headwear: [['none', 'None'], ['pin', 'Jade Hairpin'], ['crown', 'Gold Guan'], ['headband', 'Ribbon Band'], ['circlet', 'Circlet'], ['douli', 'Bamboo Hat'], ['foxmask', 'Fox Mask'], ['hood', 'Hood']],
  outfit: [['swordsman', 'Wandering Swordsman'], ['scholar', 'Pavilion Scholar'], ['assassin', 'Night Shadow'], ['monk', 'Temple Ascetic'], ['guard', 'Imperial Guard'], ['hermit', 'Mountain Hermit'], ['dancer', 'Silk Dancer']],
  pattern: [['plain', 'Plain'], ['cloud', 'Auspicious Cloud'], ['wave', 'Sea Wave'], ['lotus', 'Lotus'], ['bamboo', 'Bamboo'], ['lattice', 'Lattice']],
  cape: [['none', 'None'], ['scarf', 'Long Scarf'], ['cape', 'Cape'], ['shawl', 'Shawl'], ['silk', 'Floating Silk']],
  eyeShape: [['almond', 'Almond'], ['phoenix', 'Phoenix'], ['round', 'Round'], ['sharp', 'Sharp']],
  brow: [['sword', 'Sword'], ['straight', 'Straight'], ['arched', 'Willow'], ['thin', 'Thin']],
  mark: [['none', 'None'], ['dot', 'Cinnabar Dot'], ['flame', 'Flame Seal'], ['lotus', 'Lotus Seal'], ['scar', 'Scar'], ['beauty', 'Beauty Mark'], ['tear', 'Tear Mark']],
  facial: [['none', 'None'], ['stubble', 'Stubble'], ['mustache', 'Mustache'], ['goatee', 'Goatee']],
  weapon: [['jian', 'Jian'], ['saber', 'Dao'], ['spear', 'Spear'], ['twin', 'Twin Blades']],
  aura: [['azure', 'Azure'], ['crimson', 'Crimson'], ['gold', 'Gold'], ['violet', 'Violet'], ['jade', 'Jade'], ['silver', 'Silver']],
  sheath: [['back', 'On Back'], ['waist', 'At Waist']]
};
const AURA_COLORS = { azure: 0x7fd8ff, crimson: 0xff5a5a, gold: 0xffd27a, violet: 0xc08aff, jade: 0x6ff0c0, silver: 0xe8eef8 };
const PAL = {
  skin: ['#f7e0cc', '#f1c9a5', '#e6b38c', '#d59c74', '#bd835c', '#9a6747', '#77492f', '#f3d6c8'],
  hair: ['#141112', '#2a1c15', '#4a2f1f', '#6b4226', '#8f6b47', '#cfc6bb', '#ecebf2', '#7a1f2b', '#2c3e63', '#c8a24a'],
  eye: ['#2b1d14', '#4a3424', '#6b4a2a', '#3b6aa0', '#3f8f6a', '#8a8f99', '#b0862a', '#9b2b3a', '#7a5acf'],
  fabric: ['#2d4f73', '#1c2738', '#e8e2d6', '#f5f3ee', '#7a1f2b', '#a3283a', '#2f5d4a', '#5a3d6b', '#b8933f', '#3a3a3f', '#9fb8c8', '#c96b4f', '#151418', '#6b7f4a', '#d9a7b8', '#b8662f'],
  lip: ['#b5555a', '#c9707a', '#9b3a44', '#a86a5a', '#d4897f', '#7a3a3f'],
  accent: ['#c0392b', '#e9c46a', '#2f6f5f', '#7a5acf', '#151418', '#f5f3ee']
};
const OUTFITS = {
  swordsman: { coat: .8, gap: .8, sleeves: 'fitted', bracers: true, boots: true, c: ['#2d4f73', '#e8e2d6', '#b8933f', '#7a1f2b'] },
  scholar: { coat: 1, gap: 0, sleeves: 'wide', c: ['#e8e2d6', '#5a7a8c', '#2d4f73', '#2d4f73'] },
  assassin: { coat: .42, gap: .55, sleeves: 'fitted', bracers: true, boots: true, c: ['#1f1d24', '#3a3a3f', '#7a1f2b', '#7a1f2b'] },
  monk: { coat: .95, gap: 0, sleeves: 'wide', bareR: true, c: ['#b8662f', '#e8c88a', '#6b3a1f', '#6b3a1f'] },
  guard: { coat: .7, gap: .65, sleeves: 'fitted', bracers: true, boots: true, armor: true, c: ['#7a1f2b', '#2b2b30', '#c9a44a', '#1f1d24'] },
  hermit: { coat: .92, gap: .35, sleeves: 'wide', c: ['#6b7f6a', '#d9d2c0', '#4a3a2a', '#4a3a2a'] },
  dancer: { coat: 1, gap: 0, sleeves: 'wide', silk: true, c: ['#d9a7b8', '#f7efe8', '#c9a44a', '#9b2b4a'] }
};
const DEFAULT_LOOK = {
  name: 'Wanderer', frame: .25, height: 1, build: .45, head: 1, skin: '#f1c9a5',
  faceW: .5, jaw: .5, eyeShape: 'phoenix', eyeSize: .5, eyeColor: '#2b1d14', brow: 'sword', browThick: .55, lip: '#a86a5a', mark: 'none', markColor: '#c0392b', shadow: .15, shadowColor: '#8a3a3a', facial: 'none',
  hair: 'ponytail', hairColor: '#141112', hairLen: .6, bangs: 'side', headwear: 'pin',
  outfit: 'swordsman', c1: '#2d4f73', c2: '#e8e2d6', c3: '#b8933f', sash: '#7a1f2b', pattern: 'cloud',
  cape: 'scarf', capeColor: '#e8e2d6', pendant: true, gourd: true,
  weapon: 'jian', blade: '#d8e4ee', tassel: '#a3283a', aura: 'azure', sheath: 'back'
};
const PRESETS = [
  ['Azure Swordsman', {}],
  ['Crimson Swordswoman', { frame: .85, height: .97, build: .3, eyeShape: 'phoenix', eyeSize: .62, brow: 'arched', browThick: .35, lip: '#b5555a', mark: 'dot', shadow: .45, shadowColor: '#a83a4a', hair: 'long', hairLen: .85, bangs: 'center', headwear: 'circlet', outfit: 'swordsman', c1: '#a3283a', c2: '#f5f3ee', c3: '#e9c46a', sash: '#151418', pattern: 'lotus', cape: 'silk', capeColor: '#f5f3ee', weapon: 'jian', tassel: '#e9c46a', aura: 'crimson' }],
  ['Pavilion Scholar', { frame: .35, build: .25, eyeShape: 'almond', brow: 'straight', browThick: .4, hair: 'topknot', bangs: 'center', headwear: 'crown', outfit: 'scholar', c1: '#f5f3ee', c2: '#5a7a8c', c3: '#2d4f73', sash: '#2d4f73', pattern: 'bamboo', cape: 'none', weapon: 'jian', aura: 'jade', sheath: 'waist' }],
  ['Night Shadow', { frame: .6, build: .4, eyeShape: 'sharp', eyeColor: '#9b2b3a', brow: 'sword', mark: 'scar', hair: 'ponytail', hairColor: '#141112', bangs: 'side', headwear: 'foxmask', outfit: 'assassin', c1: '#1c1b22', c2: '#2c2b32', c3: '#7a1f2b', sash: '#7a1f2b', pattern: 'lattice', cape: 'scarf', capeColor: '#7a1f2b', weapon: 'twin', blade: '#a9b3bd', tassel: '#151418', aura: 'violet', pendant: false }],
  ['Iron Guard', { frame: .05, height: 1.07, build: .9, faceW: .7, jaw: .8, eyeShape: 'sharp', brow: 'sword', browThick: .85, facial: 'goatee', hair: 'topknot', bangs: 'none', headwear: 'crown', outfit: 'guard', c1: '#7a1f2b', c2: '#2b2b30', c3: '#c9a44a', sash: '#151418', pattern: 'plain', cape: 'cape', capeColor: '#7a1f2b', weapon: 'spear', tassel: '#c0392b', aura: 'gold' }],
  ['Silk Dancer', { frame: 1, height: .95, build: .2, faceW: .35, jaw: .25, eyeShape: 'round', eyeSize: .7, eyeColor: '#6b4a2a', brow: 'thin', lip: '#c9707a', mark: 'lotus', markColor: '#c0392b', shadow: .5, shadowColor: '#c96b8a', hair: 'twintails', hairColor: '#2a1c15', hairLen: .7, bangs: 'straight', headwear: 'headband', outfit: 'dancer', c1: '#d9a7b8', c2: '#f7efe8', c3: '#c9a44a', sash: '#9b2b4a', pattern: 'cloud', cape: 'silk', capeColor: '#f7efe8', weapon: 'twin', blade: '#e8eef8', tassel: '#d9a7b8', aura: 'gold', gourd: false }],
  ['Mountain Hermit', { frame: .15, height: 1.02, build: .35, eyeShape: 'almond', brow: 'straight', facial: 'mustache', hair: 'long', hairColor: '#cfc6bb', hairLen: .7, bangs: 'center', headwear: 'douli', outfit: 'hermit', c1: '#6b7f6a', c2: '#d9d2c0', c3: '#4a3a2a', sash: '#4a3a2a', pattern: 'wave', cape: 'shawl', capeColor: '#8f6b47', weapon: 'saber', aura: 'silver' }]
];
function makeLook(over) { return Object.assign({}, DEFAULT_LOOK, over || {}); }
function randomLook() {
  const o = pick(LOOK_OPTS.outfit)[0], oc = OUTFITS[o].c, f = Math.random();
  return makeLook({
    name: pick(['Lin Feng', 'Yue Qing', 'Shen Lan', 'Bai Xue', 'Mo Chen', 'Su Wan', 'Lu Yan', 'Gu Yun']), frame: f, height: rand(.94, 1.06), build: Math.random(), head: rand(.95, 1.05), skin: pick(PAL.skin),
    faceW: Math.random(), jaw: Math.random(), eyeShape: pick(LOOK_OPTS.eyeShape)[0], eyeSize: Math.random(), eyeColor: pick(PAL.eye), brow: pick(LOOK_OPTS.brow)[0], browThick: Math.random(),
    lip: pick(PAL.lip), mark: Math.random() < .5 ? 'none' : pick(LOOK_OPTS.mark)[0], shadow: Math.random() * .6, shadowColor: pick(['#8a3a3a', '#a83a4a', '#5a3a6a', '#3a4a6a']), facial: f < .4 && Math.random() < .4 ? pick(LOOK_OPTS.facial)[0] : 'none',
    hair: pick(LOOK_OPTS.hair.slice(0, 10))[0], hairColor: pick(PAL.hair), hairLen: Math.random(), bangs: pick(LOOK_OPTS.bangs)[0], headwear: pick(LOOK_OPTS.headwear)[0],
    outfit: o, c1: Math.random() < .5 ? oc[0] : pick(PAL.fabric), c2: oc[1], c3: oc[2], sash: pick(PAL.fabric), pattern: pick(LOOK_OPTS.pattern)[0],
    cape: pick(LOOK_OPTS.cape)[0], capeColor: pick(PAL.fabric), pendant: Math.random() < .6, gourd: Math.random() < .5,
    weapon: pick(LOOK_OPTS.weapon)[0], blade: pick(['#d8e4ee', '#c9ccd2', '#e8d8b8', '#b8c8e8']), tassel: pick(PAL.accent), aura: pick(LOOK_OPTS.aura)[0], sheath: pick(['back', 'waist'])
  });
}

/* ---------------- textures ---------------- */
const _TC = {};
const cacheTex = (k, fn) => _TC[k] || (_TC[k] = fn());
function shade(hex, k) { const c = new THREE.Color(hex); c.multiplyScalar(k); return '#' + c.getHexString(); }
function fabricTex(a, b, c, pattern) {
  return cacheTex('fab' + a + b + c + pattern, () => canvasTex(256, 256, (x, w, h) => {
    x.fillStyle = a; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) { x.fillStyle = Math.random() < .5 ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.04)'; x.fillRect(Math.random() * w, Math.random() * h, rand(1, 3), 1); }
    x.globalAlpha = .55; x.strokeStyle = c; x.fillStyle = b; x.lineWidth = 2.2;
    const grid = (fn, step) => { for (let gy = 0; gy < h + step; gy += step) for (let gx = 0; gx < w + step; gx += step) fn(gx + ((gy / step) % 2) * step / 2, gy); };
    if (pattern === 'cloud') grid((px, py) => { x.beginPath(); x.arc(px, py, 10, Math.PI * .1, Math.PI * 1.5); x.stroke(); x.beginPath(); x.arc(px + 12, py - 4, 7, Math.PI, Math.PI * 2.3); x.stroke(); x.beginPath(); x.arc(px - 12, py + 2, 6, Math.PI * .6, Math.PI * 1.9); x.stroke(); }, 64);
    else if (pattern === 'wave') { for (let gy = 0; gy < h; gy += 26) for (let gx = 0; gx < w + 30; gx += 30) { x.beginPath(); x.arc(gx + (gy / 26 % 2) * 15, gy + 20, 13, Math.PI, 0); x.stroke(); x.beginPath(); x.arc(gx + (gy / 26 % 2) * 15, gy + 20, 7, Math.PI, 0); x.stroke(); } }
    else if (pattern === 'lotus') grid((px, py) => { x.fillStyle = c; for (let p = 0; p < 5; p++) { const an = -Math.PI / 2 + (p - 2) * .45; x.beginPath(); x.ellipse(px + Math.cos(an) * 7, py + Math.sin(an) * 7, 8, 3.5, an, 0, 6.28); x.fill(); } }, 70);
    else if (pattern === 'bamboo') { for (let gx = 20; gx < w; gx += 64) { x.lineWidth = 5; x.beginPath(); x.moveTo(gx, 0); x.lineTo(gx, h); x.stroke(); for (let gy = 30; gy < h; gy += 50) { x.lineWidth = 1.5; x.beginPath(); x.moveTo(gx - 6, gy); x.lineTo(gx + 6, gy); x.stroke(); x.fillStyle = c; x.beginPath(); x.ellipse(gx + 14, gy + 8, 13, 3, .5, 0, 6.28); x.fill(); } } }
    else if (pattern === 'lattice') { x.lineWidth = 1.5; for (let i = -h; i < w; i += 22) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + h, h); x.stroke(); x.beginPath(); x.moveTo(i + h, 0); x.lineTo(i, h); x.stroke(); } }
    x.globalAlpha = 1;
  }, [2, 2]));
}
const hairTex = () => cacheTex('hair', () => canvasTex(128, 256, (x, w, h) => {
  x.clearRect(0, 0, w, h);
  for (let i = 0; i < 520; i++) { const px = rand(4, w - 4), v = 150 + Math.random() * 105; x.strokeStyle = `rgba(${v},${v},${v},${rand(.5, 1)})`; x.lineWidth = rand(.6, 2.2); x.beginPath(); x.moveTo(px, 0); const end = h * rand(.75, 1); x.bezierCurveTo(px + rand(-6, 6), h * .3, px + rand(-8, 8), h * .65, px + rand(-10, 10), end); x.stroke(); }
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.15, 'rgba(255,255,255,.18)'); g.addColorStop(.3, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
}, null));
const furTex = () => cacheTex('fur', () => canvasTex(128, 128, (x, w, h) => {
  x.fillStyle = '#d8d8d8'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 1500; i++) { const v = 150 + Math.random() * 105; x.strokeStyle = `rgba(${v},${v},${v},.6)`; x.lineWidth = rand(.5, 1.5); const px = Math.random() * w, py = Math.random() * h; x.beginPath(); x.moveTo(px, py); x.lineTo(px + rand(-2, 2), py + rand(4, 10)); x.stroke(); }
}, [2, 2]));
const scaleTex = () => cacheTex('scale', () => canvasTex(128, 128, (x, w, h) => {
  x.fillStyle = '#c8d8e4'; x.fillRect(0, 0, w, h);
  for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) { const px = c * 16 + (r % 2) * 8, py = r * 14; const g = x.createRadialGradient(px, py, 1, px, py, 10); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#8aa0b4'); x.fillStyle = g; x.beginPath(); x.arc(px, py, 9, 0, Math.PI); x.fill(); }
}, [3, 2]));
function faceTex(L) {
  const key = ['face', L.skin, L.eyeShape, L.eyeSize, L.eyeColor, L.brow, L.browThick, L.hairColor, L.lip, L.mark, L.markColor, L.shadow, L.shadowColor, L.facial].join('|');
  return cacheTex(key, () => canvasTex(1024, 512, (x, w, h) => {
    x.fillStyle = L.skin; x.fillRect(0, 0, w, h);
    const cx = 256, cy = 256;
    let g = x.createRadialGradient(cx, cy + 10, 30, cx, cy, 190); g.addColorStop(0, 'rgba(255,240,230,.18)'); g.addColorStop(1, 'rgba(90,40,30,.22)'); x.fillStyle = g; x.fillRect(0, 0, 512, h);
    for (const s of [-1, 1]) { g = x.createRadialGradient(cx + s * 50, cy + 18, 2, cx + s * 50, cy + 18, 30); g.addColorStop(0, 'rgba(220,90,90,.16)'); g.addColorStop(1, 'rgba(220,90,90,0)'); x.fillStyle = g; x.fillRect(cx + s * 50 - 30, cy - 12, 60, 60); }
    const k = .8 + L.eyeSize * .5;
    for (const s of [-1, 1]) {
      const ex = cx + s * 39, ey = cy - 18, ew = 22 * k, eh = 9 * k * (L.eyeShape === 'round' ? 1.4 : L.eyeShape === 'sharp' ? .72 : 1), lift = L.eyeShape === 'phoenix' ? 6 : L.eyeShape === 'sharp' ? 3 : 0;
      if (L.shadow > 0) { g = x.createRadialGradient(ex + s * 6, ey - 4, 2, ex + s * 6, ey - 4, 30); const c = new THREE.Color(L.shadowColor); g.addColorStop(0, `rgba(${c.r * 255 | 0},${c.g * 255 | 0},${c.b * 255 | 0},${L.shadow * .7})`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(ex - 40, ey - 40, 80, 70); }
      const inx = ex - s * ew, outx = ex + s * ew;
      const path = () => { x.beginPath(); x.moveTo(inx, ey + 1); x.quadraticCurveTo(ex - s * 2, ey - eh * 1.35, outx, ey - lift); x.quadraticCurveTo(ex + s * 3, ey + eh * 1.05, inx, ey + 1); };
      x.save(); path(); x.fillStyle = '#efe6df'; x.fill(); x.clip();
      x.fillStyle = L.eyeColor; x.beginPath(); x.arc(ex, ey - 1, 8.5 * k, 0, 6.28); x.fill();
      x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.arc(ex, ey - 1, 8.5 * k, 0, 6.28); x.lineWidth = 1.5; x.stroke();
      x.fillStyle = '#0a0606'; x.beginPath(); x.arc(ex, ey - 1, 3.6 * k, 0, 6.28); x.fill();
      x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(ex - 30, ey - eh * 1.4, 60, eh * .55);
      x.fillStyle = '#fff'; x.beginPath(); x.arc(ex + 3, ey - 4, 2.2 * k, 0, 6.28); x.fill();
      x.restore();
      x.strokeStyle = '#1a1210'; x.lineWidth = 2.6; x.beginPath(); x.moveTo(inx, ey + 1); x.quadraticCurveTo(ex - s * 2, ey - eh * 1.35, outx, ey - lift); if (lift) x.lineTo(outx + s * 6, ey - lift - 3); x.stroke();
      x.strokeStyle = 'rgba(80,40,30,.35)'; x.lineWidth = 1; x.beginPath(); x.moveTo(inx + s * 4, ey + 3); x.quadraticCurveTo(ex, ey + eh * 1.15, outx, ey - lift + 2); x.stroke();
      // brows
      const bt = 2 + L.browThick * 4.5; x.fillStyle = L.hairColor; x.strokeStyle = L.hairColor; const by = ey - 22;
      x.beginPath();
      if (L.brow === 'sword') { x.moveTo(ex - s * 22, by + 4); x.lineTo(ex + s * 24, by - 7); x.lineTo(ex + s * 24, by - 7 + bt * .5); x.lineTo(ex - s * 22, by + 4 + bt); }
      else if (L.brow === 'straight') { x.moveTo(ex - s * 22, by); x.lineTo(ex + s * 22, by - 1); x.lineTo(ex + s * 22, by - 1 + bt * .7); x.lineTo(ex - s * 22, by + bt); }
      else if (L.brow === 'arched') { x.moveTo(ex - s * 22, by + 3); x.quadraticCurveTo(ex, by - 8, ex + s * 24, by); x.quadraticCurveTo(ex, by - 8 + bt, ex - s * 22, by + 3 + bt); }
      else { x.moveTo(ex - s * 20, by + 2); x.quadraticCurveTo(ex, by - 6, ex + s * 22, by + 1); x.quadraticCurveTo(ex, by - 6 + bt * .5, ex - s * 20, by + 2 + bt * .5); }
      x.closePath(); x.fill();
    }
    x.strokeStyle = 'rgba(110,60,45,.35)'; x.lineWidth = 2; x.beginPath(); x.moveTo(cx - 4, cy - 10); x.quadraticCurveTo(cx - 7, cy + 12, cx - 9, cy + 20); x.stroke();
    x.fillStyle = 'rgba(90,45,35,.45)'; x.beginPath(); x.ellipse(cx - 6, cy + 22, 3, 1.6, .3, 0, 6.28); x.fill(); x.beginPath(); x.ellipse(cx + 6, cy + 22, 3, 1.6, -.3, 0, 6.28); x.fill();
    const my = cy + 42; x.fillStyle = L.lip;
    x.beginPath(); x.moveTo(cx - 15, my); x.quadraticCurveTo(cx - 6, my - 7, cx, my - 3); x.quadraticCurveTo(cx + 6, my - 7, cx + 15, my); x.quadraticCurveTo(cx, my + 2, cx - 15, my); x.fill();
    x.beginPath(); x.moveTo(cx - 13, my + 1); x.quadraticCurveTo(cx, my + 11, cx + 13, my + 1); x.fill();
    x.strokeStyle = 'rgba(60,20,20,.6)'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(cx - 15, my); x.quadraticCurveTo(cx, my + 2, cx + 15, my); x.stroke();
    x.fillStyle = L.markColor; x.strokeStyle = L.markColor;
    if (L.mark === 'dot') { x.beginPath(); x.arc(cx, cy - 64, 4, 0, 6.28); x.fill(); }
    else if (L.mark === 'flame') { x.beginPath(); x.moveTo(cx, cy - 82); x.quadraticCurveTo(cx + 9, cy - 64, cx, cy - 52); x.quadraticCurveTo(cx - 9, cy - 64, cx, cy - 82); x.fill(); }
    else if (L.mark === 'lotus') { for (let p = 0; p < 3; p++) { const an = -Math.PI / 2 + (p - 1) * .6; x.beginPath(); x.ellipse(cx + Math.cos(an) * 6, cy - 60 + Math.sin(an) * 6, 7, 3, an, 0, 6.28); x.fill(); } }
    else if (L.mark === 'scar') { x.strokeStyle = 'rgba(150,60,60,.75)'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(cx + 26, cy - 50); x.lineTo(cx + 52, cy + 10); x.stroke(); }
    else if (L.mark === 'beauty') { x.fillStyle = '#2a1812'; x.beginPath(); x.arc(cx + 46, cy + 4, 2.4, 0, 6.28); x.fill(); }
    else if (L.mark === 'tear') { x.beginPath(); x.moveTo(cx - 40, cy - 2); x.quadraticCurveTo(cx - 34, cy + 10, cx - 40, cy + 12); x.quadraticCurveTo(cx - 46, cy + 10, cx - 40, cy - 2); x.fill(); }
    const hc = new THREE.Color(L.hairColor);
    if (L.facial === 'stubble') { for (let i = 0; i < 900; i++) { const a = rand(.2, 2.95), r = rand(45, 78); x.fillStyle = `rgba(${hc.r * 255 | 0},${hc.g * 255 | 0},${hc.b * 255 | 0},.35)`; x.fillRect(cx + Math.cos(a) * r * 1.1, cy + 6 + Math.sin(a) * r * .75, 1.4, 1.4); } }
    if (L.facial === 'mustache' || L.facial === 'goatee') { x.strokeStyle = L.hairColor; x.lineWidth = 4; x.beginPath(); x.moveTo(cx - 20, my + 6); x.quadraticCurveTo(cx - 10, my - 8, cx, my - 6); x.quadraticCurveTo(cx + 10, my - 8, cx + 20, my + 6); x.stroke(); }
    if (L.facial === 'goatee') { x.fillStyle = L.hairColor; x.beginPath(); x.moveTo(cx - 10, my + 14); x.quadraticCurveTo(cx, my + 38, cx + 10, my + 14); x.fill(); }
  }));
}

/* ---------------- verlet ribbons: hair, scarves, sashes, tails ---------------- */
const _rq = new THREE.Quaternion();
class Ribbon {
  constructor(anchor, off, rest, n, len, width, mat, o) {
    o = o || {}; this.anchor = anchor; this.off = off.clone(); this.rest = rest.clone().normalize(); this.n = n; this.seg = len / (n - 1); this.width = width;
    this.taper = o.taper == null ? .35 : o.taper; this.stiff = o.stiff == null ? .06 : o.stiff; this.grav = o.grav == null ? 9.8 : o.grav; this.damp = o.damp == null ? .93 : o.damp; this.float = o.float || 0; this.windK = o.wind == null ? 1 : o.wind;
    this.p = []; this.q = []; for (let i = 0; i < n; i++) { this.p.push(new V3()); this.q.push(new V3()); }
    const pos = new Float32Array(n * 6), uv = new Float32Array(n * 4), idx = [];
    for (let i = 0; i < n; i++) { const v = 1 - i / (n - 1); uv.set([0, v, 1, v], i * 4); if (i < n - 1) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    this.geo = new THREE.BufferGeometry(); this.geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); this.geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); this.geo.setIndex(idx);
    this.mesh = new THREE.Mesh(this.geo, mat); this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.receiveShadow = true;
    this.init = false; this._aw = new V3(); this._rw = new V3(); this._sd = new V3(); this._t = new V3();
  }
  update(dt, cols, wind) {
    const aw = this._aw.copy(this.off); this.anchor.localToWorld(aw);
    this.anchor.getWorldQuaternion(_rq); const rw = this._rw.copy(this.rest).applyQuaternion(_rq), sd = this._sd.set(1, 0, 0).applyQuaternion(_rq);
    const n = this.n, seg = this.seg;
    if (!this.init || aw.distanceToSquared(this.p[0]) > 16) { for (let i = 0; i < n; i++) { this.p[i].copy(aw).addScaledVector(rw, seg * i); this.q[i].copy(this.p[i]); } this.init = true; }
    const h = Math.min(dt, 1 / 30), h2 = h * h;
    this.p[0].copy(aw); this.q[0].copy(aw);
    for (let i = 1; i < n; i++) {
      const p = this.p[i], q = this.q[i]; const vx = (p.x - q.x) * this.damp, vy = (p.y - q.y) * this.damp, vz = (p.z - q.z) * this.damp; q.copy(p);
      const fl = this.float ? Math.sin(clockT * 1.7 + i * .7) * this.float : 0;
      p.x += vx + wind.x * this.windK * h2; p.y += vy + (-this.grav + fl * 6) * h2; p.z += vz + wind.z * this.windK * h2;
      const k = this.stiff * (1 - i / n * .6); const t = this._t.copy(aw).addScaledVector(rw, seg * i); p.lerp(t, k);
    }
    for (let it = 0; it < 2; it++) for (let i = 1; i < n; i++) { const a = this.p[i - 1], b = this.p[i]; const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-4; const f = seg / l; b.set(a.x + dx * f, a.y + dy * f, a.z + dz * f); }
    if (cols) for (const c of cols) for (let i = 1; i < n; i++) { const p = this.p[i]; const dx = p.x - c.x, dy = p.y - c.y, dz = p.z - c.z, l = dx * dx + dy * dy + dz * dz; if (l < c.r * c.r) { const d = Math.sqrt(l) || 1e-4, f = c.r / d; p.set(c.x + dx * f, c.y + dy * f, c.z + dz * f); } }
    const pos = this.geo.attributes.position.array;
    for (let i = 0; i < n; i++) { const w = this.width * (1 - (i / (n - 1)) * (1 - this.taper)) * .5, p = this.p[i]; pos[i * 6] = p.x - sd.x * w; pos[i * 6 + 1] = p.y - sd.y * w; pos[i * 6 + 2] = p.z - sd.z * w; pos[i * 6 + 3] = p.x + sd.x * w; pos[i * 6 + 4] = p.y + sd.y * w; pos[i * 6 + 5] = p.z + sd.z * w; }
    this.geo.attributes.position.needsUpdate = true; this.geo.computeVertexNormals();
  }
}

/* ---------------- character construction ---------------- */
function latheMesh(pts, mat, segs, z, phiStart, phiLen) {
  const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), segs || 20, phiStart || 0, phiLen || Math.PI * 2);
  if (z) g.scale(1, 1, z); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m;
}
function limb(len, r0, r1, mat, segs) { const g = new THREE.CylinderGeometry(r1, r0, len, segs || 10, 3); g.translate(0, -len / 2, 0); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m; }
function capsule(r, len, mat) { const pts = []; for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + i / 6 * Math.PI / 2; pts.push([Math.cos(a) * r, -len / 2 + Math.sin(a) * r]); } for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; pts.push([Math.cos(a) * r, len / 2 + Math.sin(a) * r]); } return latheMesh(pts, mat, 12); }
function hairCard(w, len, bend) { const g = new THREE.PlaneGeometry(w, len, 1, 6); g.translate(0, -len / 2, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = -p.getY(i) / len; p.setZ(i, p.getZ(i) + bend * t * t); } g.computeVertexNormals(); return g; }
function bladeGeo(len, w, curve, ring) {
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0);
  if (curve) { s.quadraticCurveTo(w * .6 + curve * .4, len * .55, curve + w * .1, len); s.quadraticCurveTo(curve * .5 - w * .3, len * .6, -w / 2, 0); }
  else { s.lineTo(w * .45, len * .86); s.lineTo(0, len); s.lineTo(-w * .45, len * .86); s.lineTo(-w / 2, 0); }
  const g = new THREE.ExtrudeGeometry(s, { depth: .006, bevelEnabled: true, bevelThickness: .003, bevelSize: .005, bevelSegments: 1, steps: 1 });
  g.translate(0, 0, -.003); g.rotateX(Math.PI / 2); g.rotateZ(Math.PI / 2); return g;
}
function makeWeapon(type, L, sc) {
  const metal = new THREE.MeshStandardMaterial({ color: col(L.blade), metalness: .95, roughness: .22 });
  const gold = SM('#c9a44a', .35, .9), dark = SM('#1e1a1c', .6, .2), wrap = SM(L.tassel, .9, 0);
  const tasselMat = new THREE.MeshStandardMaterial({ color: col(L.tassel), roughness: .9, side: THREE.DoubleSide, map: hairTex(), alphaTest: .3 });
  const mkSword = (len, wdt, curve) => {
    const g = new THREE.Group(); const b = new THREE.Mesh(bladeGeo(len, wdt, curve), metal); b.position.z = .07; b.castShadow = true; g.add(b);
    const fix = m => { m.castShadow = true; return m; };
    g.add(fix(tg(new THREE.Mesh(new THREE.BoxGeometry(.15, .028, .04), gold), 0, 0, .05)));
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(.016, .016, .19, 8), dark); grip.rotation.x = Math.PI / 2; grip.position.z = -.05; g.add(fix(grip));
    const pm = curve ? new THREE.Mesh(new THREE.TorusGeometry(.03, .008, 6, 12), gold) : new THREE.Mesh(new THREE.SphereGeometry(.022, 8, 6), gold); pm.position.z = -.155; g.add(fix(pm));
    g.userData.tip = new V3(0, 0, len + .07); g.userData.tassel = new V3(0, 0, -.17); return g;
  };
  let w;
  if (type === 'saber') w = mkSword(.8 * sc, .055, .09);
  else if (type === 'spear') {
    w = new THREE.Group(); const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.017, .019, 2.1 * sc, 8), SM('#5a3a22', .7, 0)); shaft.rotation.x = Math.PI / 2; shaft.position.z = .35 * sc; shaft.castShadow = true; w.add(shaft);
    const head = new THREE.Mesh(bladeGeo(.32 * sc, .06, 0), metal); head.position.z = 1.38 * sc; head.castShadow = true; w.add(head);
    const tas = new THREE.Mesh(new THREE.ConeGeometry(.06, .2, 10, 1, true), tasselMat); tas.rotation.x = -Math.PI / 2; tas.position.z = 1.32 * sc; w.add(tas);
    const butt = new THREE.Mesh(new THREE.ConeGeometry(.022, .08, 8), gold); butt.rotation.x = -Math.PI / 2; butt.position.z = -.72 * sc; w.add(butt);
    w.userData.tip = new V3(0, 0, 1.7 * sc); w.userData.tassel = null;
  } else w = mkSword((type === 'twin' ? .55 : .82) * sc, type === 'twin' ? .034 : .04, 0);
  w.userData.metal = metal; w.userData.tasselMat = tasselMat; return w;
}
function makeScabbard(type, sc) {
  const g = new THREE.Group(); const len = (type === 'twin' ? .6 : type === 'saber' ? .86 : .88) * sc;
  const body = new THREE.Mesh(new THREE.BoxGeometry(.05, .025, len), SM('#2a1a18', .35, .1)); body.position.z = .08 + len / 2; body.castShadow = true; g.add(body);
  for (const z of [.1, .08 + len - .03]) { const c = new THREE.Mesh(new THREE.BoxGeometry(.056, .031, .05), SM('#c9a44a', .35, .9)); c.position.z = z; g.add(c); }
  return g;
}

function buildCharacter(L, opts) {
  opts = opts || {}; L = makeLook(L); const sc = opts.scale || 1;
  const O = OUTFITS[L.outfit] || OUTFITS.swordsman;
  const f = L.frame, b = L.build, H = 1.78 * L.height * lerp(1, .93, f), s = H / 1.78;
  const shW = lerp(.2, .165, f) * (1 + b * .18) * s, hipR = lerp(.13, .152, f) * s * (1 + b * .05), waistR = lerp(.125, .1, f) * s * (1 + b * .15), chestR = lerp(.155, .14, f) * s * (1 + b * .2), neckR = .05 * s * (1 + b * .12);
  const thighL = .43 * s, shinL = .43 * s, hipH = thighL + shinL + .07 * s, upL = .29 * s, foreL = .25 * s, headR = .104 * s * L.head;
  const mats = [], ribbons = [];
  const M = (hex, rough, metal, extra) => { const m = new THREE.MeshStandardMaterial(Object.assign({ color: col(hex), roughness: rough == null ? .8 : rough, metalness: metal || 0 }, extra || {})); mats.push(m); return m; };
  const fab1 = M('#ffffff', .85, 0, { map: fabricTex(L.c1, L.c2, L.c3, L.pattern) }), fab1d = M('#ffffff', .85, 0, { map: fabricTex(L.c1, L.c2, L.c3, L.pattern), side: THREE.DoubleSide });
  const fab2 = M(L.c2, .9), fab3 = M(L.c3, .55, L.outfit === 'guard' ? .6 : .1), sashM = M(L.sash, .75), pants = M(shade(L.c2, .45), .9), leather = M('#2a1e18', .55);
  const skin = M(L.skin, .55), faceM = M('#ffffff', .55, 0, { map: faceTex(L) });
  const hairM = M(shade(L.hairColor, .85), .72, 0, { map: hairTex(), alphaTest: .4, side: THREE.DoubleSide }); const hairSolid = M(L.hairColor, .5, 0);
  const capeM = M(L.capeColor, .85, 0, { side: THREE.DoubleSide, map: fabricTex(L.capeColor, shade(L.capeColor, 1.2), shade(L.capeColor, .7), 'plain') });
  const root = new THREE.Group(); root.scale.setScalar(sc);
  const add = (p, m, x, y, z) => { m.position.set(x || 0, y || 0, z || 0); p.add(m); return m; };
  const J = n => { const o = new THREE.Object3D(); o.name = n; return o; };
  const R = {};
  R.hips = add(root, J('hips'), 0, hipH, 0);
  add(R.hips, latheMesh([[hipR * .7, -.13 * s], [hipR * .92, -.09 * s], [hipR, -.03 * s], [hipR * .96, .06 * s]], pants, 18, .82));
  for (const side of [1, -1]) {
    const k = side > 0 ? 'L' : 'R';
    const th = R['th' + k] = add(R.hips, J('th' + k), side * hipR * .55, -.05 * s, 0);
    add(th, limb(thighL, .082 * s * (1 + b * .2), .058 * s, pants));
    const kn = R['kn' + k] = add(th, J('kn' + k), 0, -thighL, 0);
    add(kn, limb(shinL, .056 * s, .042 * s, pants));
    if (O.boots) add(kn, limb(shinL * .72, .062 * s, .052 * s, leather), 0, -shinL * .28, 0);
    const an = R['an' + k] = add(kn, J('an' + k), 0, -shinL, 0);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(.085 * s, .065 * s, .24 * s), leather); foot.castShadow = true; add(an, foot, 0, -.035 * s, .055 * s);
  }
  R.sp = add(R.hips, J('sp'), 0, .06 * s, 0);
  add(R.sp, latheMesh([[hipR * .95, -.09 * s], [waistR, .05 * s], [waistR * 1.06, .2 * s]], fab1, 20, .8));
  const belt = add(R.sp, new THREE.Mesh(new THREE.CylinderGeometry(waistR * 1.1, waistR * 1.12, .075 * s, 20, 1, true), sashM), 0, .02 * s, 0); belt.scale.z = .82; belt.castShadow = true;
  add(R.sp, new THREE.Mesh(new THREE.BoxGeometry(.06 * s, .05 * s, .02 * s), sashM), .03 * s, .02 * s, waistR * .88);
  R.ch = add(R.sp, J('ch'), 0, .2 * s, 0);
  const torso = add(R.ch, latheMesh([[waistR * 1.05, -.03 * s], [chestR * (1 + f * .06), .08 * s], [chestR * 1.03, .16 * s], [shW * .72, .235 * s], [neckR * 1.3, .29 * s]], fab1, 22, .72 + f * .05));
  for (const side of [1, -1]) { const cl = new THREE.Mesh(new THREE.BoxGeometry(.03 * s, .22 * s, .012 * s), fab2); cl.rotation.z = side * .5; cl.rotation.x = -.18; add(R.ch, cl, side * .035 * s, .16 * s, chestR * .74); const tr = new THREE.Mesh(new THREE.BoxGeometry(.008 * s, .22 * s, .014 * s), fab3); tr.rotation.copy(cl.rotation); add(R.ch, tr, side * .052 * s, .16 * s, chestR * .745); }
  if (O.bareR) { const d = new THREE.Mesh(new THREE.BoxGeometry(.09 * s, .5 * s, .02 * s), fab2); d.rotation.z = .75; add(R.ch, d, 0, .12 * s, chestR * .76); }
  if (O.armor) {
    const pl = new THREE.Mesh(new THREE.CylinderGeometry(chestR * 1.07, waistR * 1.1, .26 * s, 16, 1, true, -1.1, 2.2), M(L.c3, .35, .75, { side: THREE.DoubleSide })); pl.scale.z = .78; add(R.ch, pl, 0, .1 * s, 0);
    for (let i = 0; i < 4; i++) { const r = new THREE.Mesh(new THREE.BoxGeometry(.26 * s, .012 * s, .01 * s), M('#2a2a2e', .4, .7)); add(R.ch, r, 0, .02 * s + i * .05 * s, chestR * .82); }
  }
  R.nk = add(R.ch, J('nk'), 0, .28 * s, 0);
  add(R.nk, new THREE.Mesh(new THREE.CylinderGeometry(neckR * .9, neckR, .1 * s, 12), skin), 0, .04 * s, 0);
  R.hd = add(R.nk, J('hd'), 0, .08 * s + headR * .95, .01 * s);
  // head with painted face
  {
    const g = new THREE.SphereGeometry(1, 40, 28); const p = g.attributes.position; const narrow = .38 - L.jaw * .24;
    for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (y < 0) { x *= 1 - (-y) * narrow; z *= 1 - (-y) * .12; } const nose = Math.exp(-(x * x) / .012 - Math.pow(y + .12, 2) / .03) * (z > 0 ? 1 : 0); z += nose * .09; p.setXYZ(i, x, y, z); }
    g.computeVertexNormals(); const head = new THREE.Mesh(g, faceM); head.scale.set(headR * lerp(.92, 1.06, L.faceW), headR * 1.17, headR * 1.06); head.castShadow = true; R.hd.add(head);
    for (const side of [1, -1]) add(R.hd, new THREE.Mesh(new THREE.SphereGeometry(headR * .22, 8, 6), skin), side * headR * .98, -headR * .05, -headR * .05).scale.set(.45, 1, .8);
  }
  const hr = headR * 1.08;
  const onHead = (az, el, r) => new V3(Math.sin(az) * Math.cos(el) * r, Math.sin(el) * r, Math.cos(az) * Math.cos(el) * r);
  if (L.hair !== 'shaved' && L.headwear !== 'hood') {
    const g = new THREE.SphereGeometry(1, 36, 24, 0, Math.PI * 2, 0, Math.PI * .86); const p = g.attributes.position; const v = new V3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const th = Math.acos(clamp(v.y, -1, 1)); const front = v.z / Math.max(1e-3, Math.hypot(v.x, v.z)); const lim = lerp(Math.PI * .8, Math.PI * .3, (front + 1) / 2) + (Math.abs(v.x) > .5 && v.z > -.2 ? .12 : 0);
      if (th > lim) { const az = Math.atan2(v.x, v.z); v.set(Math.sin(lim) * Math.sin(az), Math.cos(lim), Math.sin(lim) * Math.cos(az)); } p.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals(); const cap = new THREE.Mesh(g, hairSolid); cap.scale.set(hr * lerp(.92, 1.06, L.faceW), hr * 1.13, hr * 1.07); cap.position.y = headR * .03; cap.castShadow = true; R.hd.add(cap);
    if (L.hair !== 'short' && L.hair !== 'wild') { // fringe
      const bang = (az, el, w, len, rz, bend) => { const m = new THREE.Mesh(hairCard(w * s, len * s * .62, bend * s), hairM); m.position.copy(onHead(az, el + .1, hr * 1.02)); m.rotation.set(-.15, az, rz); m.castShadow = true; R.hd.add(m); };
      if (L.bangs === 'straight') for (let i = -3; i <= 3; i++) bang(i * .22, .62, .045, .085, 0, .02);
      else if (L.bangs === 'side') { for (let i = 0; i < 5; i++) bang(.45 - i * .2, .66 - i * .03, .05, .1 + i * .01, -.55, .025); }
      else if (L.bangs === 'center') { for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) bang(sd * (.12 + i * .2), .68 - i * .04, .045, .11, sd * .5, .025); }
    }
    if (L.hair === 'short' || L.hair === 'wild') for (let i = 0; i < 14; i++) { const az = i / 14 * 6.28, m = new THREE.Mesh(hairCard(.05 * s, .09 * s, .04 * s), hairM); m.position.copy(onHead(az, .55, hr)); m.rotation.set(-.6, az, 0); R.hd.add(m); }
    // side locks frame the face
    if (!['short', 'shaved'].includes(L.hair)) for (const sd of [-1, 1]) ribbons.push(new Ribbon(R.hd, onHead(sd * 1.15, .05, hr * .98), new V3(sd * .15, -1, .2), 5, (.16 + L.hairLen * .14) * s, .035 * s, hairM, { taper: .3, stiff: .15 }));
    const len = (.35 + L.hairLen * .45) * s;
    const tail = (off, rest, n, l, w, o) => ribbons.push(new Ribbon(R.hd, off, rest, n, l, w, hairM, o || { taper: .25, stiff: .05 }));
    const tie = (pos) => { const t = new THREE.Mesh(new THREE.TorusGeometry(headR * .17, headR * .06, 6, 12), M(L.c3, .5, .3)); t.position.copy(pos); t.rotation.x = 1.2; R.hd.add(t); };
    const knot = (pos, r) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), hairSolid); m.position.copy(pos); m.castShadow = true; R.hd.add(m); };
    if (L.hair === 'ponytail') { const at = new V3(0, hr * .78, -hr * .62); tie(at); knot(at, headR * .2); tail(at, new V3(0, -.7, -1), 8, len * 1.1, .085 * s); }
    else if (L.hair === 'long') { for (const x of [-.07, 0, .07]) tail(new V3(x * s, hr * .3, -hr * .92), new V3(x * 2, -1, -.25), 8, len * 1.15, .1 * s); }
    else if (L.hair === 'twintails') { for (const sd of [-1, 1]) { const at = new V3(sd * hr * .8, hr * .55, -hr * .3); tie(at); knot(at, headR * .18); tail(at, new V3(sd * .35, -1, -.2), 8, len, .07 * s); } }
    else if (L.hair === 'topknot') { knot(new V3(0, hr * 1.05, -hr * .15), headR * .36); tie(new V3(0, hr * .92, -hr * .12)); }
    else if (L.hair === 'halfup') { knot(new V3(0, hr * .62, -hr * .82), headR * .26); for (const x of [-.05, .05]) tail(new V3(x * s, hr * .1, -hr * .95), new V3(x * 2, -1, -.25), 8, len, .1 * s); }
    else if (L.hair === 'braid') { tail(new V3(0, -hr * .1, -hr * .9), new V3(0, -1, -.2), 9, len * 1.25, .055 * s, { taper: .5, stiff: .06 }); }
    else if (L.hair === 'bun') { knot(new V3(0, -hr * .05, -hr * 1.02), headR * .42); }
    else if (L.hair === 'sideswept') { tail(new V3(hr * .5, hr * .2, -hr * .55), new V3(.45, -1, .55), 8, len * 1.05, .12 * s); }
    else if (L.hair === 'wild') { for (let i = 0; i < 7; i++) { const az = Math.PI + (i - 3) * .38; tail(onHead(az, .1, hr * .9), new V3(Math.sin(az) * .4, -1, Math.cos(az) * .4), 6, len * .75, .08 * s, { taper: .15, stiff: .08 }); } }
  }
  // headwear
  const gold = M('#c9a44a', .3, .9);
  if (L.headwear === 'pin') { const p = new THREE.Mesh(new THREE.CylinderGeometry(.005 * s, .005 * s, .22 * s, 6), gold); p.rotation.z = 1.3; add(R.hd, p, 0, hr * .85, -hr * .5); add(R.hd, new THREE.Mesh(new THREE.SphereGeometry(.014 * s, 8, 6), M('#3fae8a', .2, .1)), .1 * s, hr * .87, -hr * .5); }
  else if (L.headwear === 'crown') { const c = new THREE.Mesh(new THREE.CylinderGeometry(headR * .3, headR * .26, headR * .32, 12, 1, true), M('#c9a44a', .3, .9, { side: THREE.DoubleSide })); add(R.hd, c, 0, hr * 1.12, -hr * .1); const p = new THREE.Mesh(new THREE.CylinderGeometry(.004 * s, .004 * s, .2 * s, 6), gold); p.rotation.z = Math.PI / 2; add(R.hd, p, 0, hr * 1.12, -hr * .1); }
  else if (L.headwear === 'headband') { const t = new THREE.Mesh(new THREE.TorusGeometry(hr * 1.01, .012 * s, 6, 28), M(L.sash, .7)); t.rotation.x = Math.PI / 2 - .25; t.scale.set(1, 1.05, 1); add(R.hd, t, 0, hr * .45, -hr * .05); for (const sd of [-1, 1]) ribbons.push(new Ribbon(R.hd, new V3(sd * .02 * s, hr * .3, -hr * 1.02), new V3(sd * .2, -.6, -1), 6, .38 * s, .035 * s, M(L.sash, .7, 0, { side: THREE.DoubleSide }), { taper: .7, stiff: .03 })); }
  else if (L.headwear === 'circlet') { const t = new THREE.Mesh(new THREE.TorusGeometry(hr * 1.0, .006 * s, 6, 32), gold); t.rotation.x = Math.PI / 2 - .3; add(R.hd, t, 0, hr * .5, 0); add(R.hd, new THREE.Mesh(new THREE.OctahedronGeometry(.015 * s), M('#c0392b', .2, .2)), 0, hr * .62, hr * .9); }
  else if (L.headwear === 'douli') { const hat = new THREE.Mesh(new THREE.ConeGeometry(.36 * s, .16 * s, 28, 1, true), M('#b8955a', .9, 0, { side: THREE.DoubleSide })); add(R.hd, hat, 0, hr * 1.25, 0); const veil = new THREE.Mesh(new THREE.CylinderGeometry(.33 * s, .35 * s, .34 * s, 28, 1, true, Math.PI * .2, Math.PI * 1.6), new THREE.MeshStandardMaterial({ color: 0xf0f0f0, transparent: true, opacity: .35, side: THREE.DoubleSide, roughness: 1, depthWrite: false })); add(R.hd, veil, 0, hr * 1.2 - .17 * s, 0); }
  else if (L.headwear === 'foxmask') { const m = new THREE.Mesh(new THREE.SphereGeometry(headR * .75, 16, 12, 0, Math.PI * 2, 0, Math.PI * .5), M('#f2efe8', .4)); m.rotation.set(-Math.PI / 2, 0, 0); m.scale.set(1, 1, .45); m.position.copy(onHead(1.35, .1, hr * 1.02)); m.lookAt(m.position.clone().multiplyScalar(3)); m.rotateX(Math.PI / 2); R.hd.add(m); for (const sd of [-1, 1]) { const e = new THREE.Mesh(new THREE.ConeGeometry(headR * .16, headR * .4, 4), M('#c0392b', .5)); e.position.copy(onHead(1.35 + sd * .3, .55, hr * 1.04)); R.hd.add(e); } }
  else if (L.headwear === 'hood') { const hood = new THREE.Mesh(new THREE.SphereGeometry(hr * 1.22, 24, 16, 0, Math.PI * 2, 0, Math.PI * .62), M(L.capeColor === '#e8e2d6' ? L.c1 : L.capeColor, .9, 0, { side: THREE.DoubleSide })); hood.rotation.x = -.35; hood.scale.set(1, 1.1, 1.1); add(R.hd, hood, 0, headR * .1, -headR * .1); }
  if (opts.ears) for (const sd of [-1, 1]) { const e = new THREE.Mesh(new THREE.ConeGeometry(headR * .3, headR * .75, 6), M(L.hairColor, .7, 0, { map: furTex() })); e.position.copy(onHead(sd * .55, .9, hr)); e.rotation.z = -sd * .3; R.hd.add(e); }
  if (opts.beard) { const bd = new THREE.Mesh(new THREE.ConeGeometry(headR * .45, headR * 1.4, 10), hairSolid); bd.rotation.x = Math.PI + .25; add(R.hd, bd, 0, -headR * 1.2, headR * .5); }
  if (opts.halo) { const h = new THREE.Mesh(new THREE.TorusGeometry(headR * 2.3, headR * .07, 8, 40), glowMat(0xc59aff, .7, 2)); add(R.hd, h, 0, headR * .4, -headR * 1.5); }
  // arms
  for (const side of [1, -1]) {
    const k = side > 0 ? 'L' : 'R', bare = O.bareR && side < 0, arm = bare ? skin : fab1;
    const sh = R['s' + k] = add(R.ch, J('s' + k), side * shW, .215 * s, 0);
    add(sh, new THREE.Mesh(new THREE.SphereGeometry(.058 * s * (1 + b * .3), 12, 10), arm));
    add(sh, limb(upL, .05 * s * (1 + b * .25), .041 * s * (1 + b * .2), arm));
    if (O.armor) { const pd = new THREE.Mesh(new THREE.SphereGeometry(.085 * s, 14, 10, 0, Math.PI * 2, 0, Math.PI * .5), M(L.c3, .35, .75, { side: THREE.DoubleSide })); pd.scale.set(1.1, .8, 1); pd.rotation.z = side * .3; add(sh, pd, side * .01 * s, .01 * s, 0); }
    const el = R['e' + k] = add(sh, J('e' + k), 0, -upL, 0);
    add(el, limb(foreL, .04 * s * (1 + b * .2), .031 * s, bare ? skin : (O.sleeves === 'wide' ? skin : arm)));
    if (O.bracers) add(el, limb(foreL * .6, .045 * s, .038 * s, leather), 0, -foreL * .35, 0);
    if (O.sleeves === 'wide' && !bare) { const sl = latheMesh([[.045 * s, .02 * s], [.08 * s, -.1 * s], [.13 * s, -.22 * s], [.155 * s, -.3 * s]], fab1d, 16, .85); sl.userData.sleeve = true; add(el, sl); R['sleeve' + k] = sl; }
    const hd = R['h' + k] = add(el, J('h' + k), 0, -foreL, 0);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), skin); hand.scale.set(.03 * s, .052 * s, .02 * s); add(hd, hand, 0, -.04 * s, .005 * s); hand.castShadow = true;
    add(hd, new THREE.Mesh(new THREE.SphereGeometry(.012 * s, 6, 5), skin), -side * .025 * s, -.03 * s, .015 * s);
  }
  // robe / coat with deformation data
  const coatL = lerp(.28, .98, O.coat) * s * .92, gap = O.gap;
  const coat = latheMesh([[waistR * 1.1, .14 * s], [hipR * 1.12, 0], [hipR * 1.15 + coatL * .1, -coatL * .33], [hipR * 1.12 + coatL * .24, -coatL * .72], [hipR * 1.1 + coatL * .32, -coatL]], L.outfit === 'dancer' ? M('#ffffff', .85, 0, { map: fabricTex(L.c2, L.c1, L.c3, L.pattern), side: THREE.DoubleSide }) : fab1d, 30, .86, gap / 2, Math.PI * 2 - gap);
  R.hips.add(coat);
  const cb = Float32Array.from(coat.geometry.attributes.position.array);
  // accessories
  const tasselM = M(L.tassel, .9, 0, { side: THREE.DoubleSide, map: hairTex(), alphaTest: .3 });
  for (const sd of [1, .55]) ribbons.push(new Ribbon(R.sp, new V3(waistR * .5 * sd, .02 * s, -waistR * .85), new V3(.1, -1, -.15), 6, .42 * s * sd + .1, .05 * s, M(L.sash, .75, 0, { side: THREE.DoubleSide }), { taper: .6, stiff: .04 }));
  if (L.pendant) { const pd = new THREE.Mesh(new THREE.TorusGeometry(.025 * s, .01 * s, 8, 16), M('#3fae8a', .15, .1)); add(R.sp, pd, waistR * .55, -.09 * s, waistR * .8); ribbons.push(new Ribbon(R.sp, new V3(waistR * .55, -.12 * s, waistR * .8), new V3(0, -1, .1), 4, .14 * s, .025 * s, tasselM, { taper: .8, stiff: .05 })); }
  if (L.gourd) { const g1 = new THREE.Mesh(new THREE.SphereGeometry(.055 * s, 12, 10), M('#a8742e', .4)), g2 = new THREE.Mesh(new THREE.SphereGeometry(.04 * s, 12, 10), M('#a8742e', .4)); add(R.sp, g1, -waistR * 1.05, -.12 * s, 0); add(R.sp, g2, -waistR * 1.05, -.04 * s, 0); }
  const capeAt = (x, y, z) => new V3(x, y, z);
  if (L.cape === 'scarf') { const r = new THREE.Mesh(new THREE.TorusGeometry(neckR * 1.5, .022 * s, 8, 18), capeM); r.rotation.x = Math.PI / 2; add(R.ch, r, 0, .27 * s, 0); for (const sd of [-1, 1]) ribbons.push(new Ribbon(R.ch, capeAt(sd * .03 * s, .26 * s, -neckR * 1.3), new V3(sd * .1, -.4, -1), 8, (.75 + (sd > 0 ? .2 : 0)) * s, .085 * s, capeM, { taper: .8, stiff: .02, wind: 1.6 })); }
  else if (L.cape === 'cape') ribbons.push(new Ribbon(R.ch, capeAt(0, .24 * s, -chestR * .78), new V3(0, -1, -.12), 8, 1.1 * s, shW * 2.3, capeM, { taper: .85, stiff: .03, wind: 1.3 }));
  else if (L.cape === 'shawl') ribbons.push(new Ribbon(R.ch, capeAt(0, .25 * s, -chestR * .7), new V3(0, -1, -.15), 5, .5 * s, shW * 2.5, capeM, { taper: .9, stiff: .05 }));
  if (L.cape === 'silk' || O.silk) for (const sd of [-1, 1]) ribbons.push(new Ribbon(R.ch, capeAt(sd * shW * .85, .2 * s, -.08 * s), new V3(sd * .5, -.25, -1), 10, 1.5 * s, .07 * s, capeM, { taper: .7, stiff: .015, grav: 2, float: 1.2, wind: 2, damp: .96 }));
  if (opts.tails) for (let i = 0; i < opts.tails; i++) { const a = (i / (opts.tails - 1) - .5) * 2.2; ribbons.push(new Ribbon(R.hips, new V3(Math.sin(a) * .06, -.05 * s, -hipR * .9), new V3(Math.sin(a) * .9, .35, -1), 7, 1.1 * s, .26 * s, M(L.hairColor, .9, 0, { map: furTex(), side: THREE.DoubleSide }), { taper: .25, stiff: .05, grav: 1.5, float: .8, wind: 1 })); }
  // weapons + sheath
  let weaponR = null, weaponL = null; const anchors = [];
  if (!opts.noWeapon) {
    weaponR = makeWeapon(L.weapon, L, 1); if (L.weapon === 'twin') weaponL = makeWeapon('twin', L, 1);
    const mkAnchor = (parent, pos, dir, idx) => { const a = J('sheath' + idx); a.position.copy(pos); a.quaternion.setFromUnitVectors(new V3(0, 0, 1), dir.normalize()); parent.add(a); if (L.weapon !== 'spear') a.add(makeScabbard(L.weapon, 1)); anchors.push(a); return a; };
    if (L.sheath === 'waist' && L.weapon !== 'spear') { mkAnchor(R.hips, new V3(hipR * 1.15, .02 * s, .05 * s), new V3(.12, -.35, -1), 0); if (weaponL) mkAnchor(R.hips, new V3(-hipR * 1.15, .02 * s, .05 * s), new V3(-.12, -.35, -1), 1); }
    else { mkAnchor(R.ch, new V3(-.13 * s, .3 * s, -chestR * .9), new V3(.5, -1, -.05), 0); if (weaponL) mkAnchor(R.ch, new V3(.13 * s, .3 * s, -chestR * .9), new V3(-.5, -1, -.05), 1); }
    for (const w of [weaponR, weaponL]) if (w && w.userData.tassel) ribbons.push(new Ribbon(w, w.userData.tassel, new V3(0, 0, -1), 4, .22, .03, tasselM, { taper: .5, stiff: .04 }));
  }
  const ch = {
    kind: 'char', look: L, root, R, mats, ribbons, weaponR, weaponL, anchors, s, sc, hipH, headR, chestR, hipR, coat, coatBase: cb, coatL, drawn: true, cur: {}, cols: [{ x: 0, y: 0, z: 0, r: headR * 1.25 * sc }, { x: 0, y: 0, z: 0, r: chestR * 1.3 * sc }, { x: 0, y: 0, z: 0, r: hipR * 1.45 * sc }, { x: 0, y: 0, z: 0, r: .1 * s * sc }, { x: 0, y: 0, z: 0, r: .1 * s * sc }],
    vel: new V3(), lv: new V3(), _coatT: 0, visible: true, height: H * sc
  };
  ch.setDrawn = v => {
    if (!ch.weaponR) return; ch.drawn = v;
    const place = (w, hand, anc) => { if (!w) return; (v ? hand : anc).add(w); w.position.set(0, v ? -.045 * s : 0, v ? .005 : 0); w.rotation.set(0, 0, 0); };
    place(ch.weaponR, R.hR, anchors[0]); place(ch.weaponL, R.hL, anchors[1] || anchors[0]);
  };
  ch.setDrawn(!!opts.drawn);
  ch.addTo = sceneRef => { sceneRef.add(root); for (const r of ribbons) sceneRef.add(r.mesh); };
  ch.removeFrom = sceneRef => { sceneRef.remove(root); for (const r of ribbons) sceneRef.remove(r.mesh); };
  ch.setVisible = v => { if (ch.visible === v) return; ch.visible = v; root.visible = v; for (const r of ribbons) { r.mesh.visible = v; if (v) r.init = false; } };
  ch.update = (dt, st) => updateCharacter(ch, dt, st);
  ch.dispose = () => { root.traverse(o => { if (o.geometry) o.geometry.dispose(); }); for (const r of ribbons) r.geo.dispose(); for (const m of mats) m.dispose(); };
  ch.handPos = (left, out) => (left ? R.hL : R.hR).getWorldPosition(out || new V3());
  return ch;
}

/* ---------------- animation ---------------- */
const REST = { hipsY: 0, hipsX: 0, hipsYaw: 0, hipsZ: 0, spX: 0, spY: 0, spZ: 0, chX: 0, chY: 0, nkX: 0, nkY: 0, sLx: 0, sLy: 0, sLz: .1, eL: -.15, sRx: 0, sRy: 0, sRz: -.1, eR: -.15, wRx: 0, wRy: 0, wRz: 0, wLx: 0, wLy: 0, wLz: 0, tLx: 0, tLz: 0, kL: 0, tRx: 0, tRz: 0, kR: 0, aLx: 0, aRx: 0 };
const TR = (...keys) => keys;
const J_L1 = TR([0, { sRx: -1.2, sRz: -1.35, eR: -.5, chY: -.65, spY: -.15 }], [.28, { sRx: -1.25, sRz: -1.4, eR: -.45, chY: -.7, spY: -.2 }], [.58, { sRx: -1.45, sRz: 1.05, eR: -.08, chY: .7, spY: .25 }], [1, { sRx: -1.1, sRz: .7, eR: -.35, chY: .35, spY: .1 }]);
const J_L2 = TR([0, { sRx: -1.3, sRz: 1, eR: -.9, chY: .6, spY: .2 }], [.28, { sRx: -1.3, sRz: 1.05, eR: -.95, chY: .65, spY: .22 }], [.58, { sRx: -1.4, sRz: -1.3, eR: -.1, chY: -.7, spY: -.25 }], [1, { sRx: -1.05, sRz: -.8, eR: -.35, chY: -.3, spY: -.1 }]);
const J_L3 = TR([0, { sRx: -.8, sRz: -.25, eR: -1.9, chY: -.5, spX: -.05, tLx: 0, kL: .2 }], [.35, { sRx: -.8, sRz: -.25, eR: -2, chY: -.55, spX: -.08, tLx: 0, kL: .2 }], [.55, { sRx: -1.55, sRz: 0, eR: -.02, chY: .25, spX: .3, tLx: -.75, kL: .55 }], [1, { sRx: -1.35, sRz: 0, eR: -.25, chY: .15, spX: .2, tLx: -.5, kL: .4 }]);
const J_HV = TR([0, { sRx: -.3, sRz: -.4, eR: -.3, sLx: -.3, sLz: .3, eL: -.3, spX: 0 }], [.45, { sRx: -3, sRz: -.2, eR: -.5, sLx: -2.8, sLz: -.3, eL: -.6, spX: -.25 }], [.62, { sRx: -.45, sRz: .15, eR: -.05, sLx: -.55, sLz: -.4, eL: -.2, spX: .5 }], [1, { sRx: -.6, sRz: .1, eR: -.2, sLx: -.4, sLz: -.1, eL: -.3, spX: .3 }]);
const SP_T = TR([0, { sRx: -.6, sRz: -.15, eR: -1.7, sLx: -1, sLz: -.55, eL: -.9, chY: -.6, spX: 0, tLx: 0, kL: .15 }], [.35, { sRx: -.6, sRz: -.15, eR: -1.75, sLx: -1, sLz: -.55, eL: -.95, chY: -.62, spX: 0, tLx: 0, kL: .15 }], [.55, { sRx: -1.5, sRz: -.05, eR: -.05, sLx: -1.35, sLz: -.3, eL: -.3, chY: -.15, spX: .25, tLx: -.65, kL: .5 }], [1, { sRx: -1.3, sRz: -.1, eR: -.4, sLx: -1.2, sLz: -.4, eL: -.6, chY: -.3, spX: .15, tLx: -.4, kL: .35 }]);
const TRACKS = {
  jian: { light1: J_L1, light2: J_L2, light3: J_L3, heavy: J_HV },
  saber: {
    light1: TR([0, { sRx: -2.6, sRz: -.9, eR: -.6, chY: -.5, spX: -.1 }], [.32, { sRx: -2.7, sRz: -.95, eR: -.65, chY: -.55, spX: -.12 }], [.6, { sRx: -.35, sRz: .85, eR: -.05, chY: .55, spX: .35 }], [1, { sRx: -.5, sRz: .6, eR: -.3, chY: .3, spX: .2 }]),
    light2: TR([0, { sRx: -.25, sRz: .9, eR: -.4, chY: .5, spX: .25 }], [.32, { sRx: -.2, sRz: .95, eR: -.4, chY: .55, spX: .28 }], [.6, { sRx: -2.5, sRz: -.8, eR: -.3, chY: -.55, spX: -.15 }], [1, { sRx: -2.1, sRz: -.6, eR: -.5, chY: -.35, spX: -.05 }]),
    light3: TR([0, { sRx: -1.5, sRz: -1.45, eR: -.05, hipsYaw: 0 }], [.2, { sRx: -1.5, sRz: -1.45, eR: -.05, hipsYaw: 0 }], [.72, { sRx: -1.5, sRz: -1.45, eR: -.05, hipsYaw: -6.283 }], [1, { sRx: -1.2, sRz: -.6, eR: -.3, hipsYaw: -6.283 }]),
    heavy: J_HV
  },
  spear: {
    light1: SP_T, light2: SP_T,
    light3: TR([0, { sRx: -1.35, sRz: -1.45, eR: -.15, sLx: -1.2, sLz: -.8, eL: -.6, chY: -.8 }], [.3, { sRx: -1.35, sRz: -1.5, eR: -.15, sLx: -1.2, sLz: -.85, eL: -.6, chY: -.85 }], [.65, { sRx: -1.4, sRz: 1.25, eR: -.1, sLx: -1.3, sLz: .4, eL: -.4, chY: .85 }], [1, { sRx: -1.2, sRz: .8, eR: -.3, sLx: -1.1, sLz: .2, eL: -.5, chY: .5 }]),
    heavy: SP_T
  },
  twin: {
    light1: J_L1,
    light2: TR([0, { sLx: -1.2, sLz: 1.35, eL: -.5, chY: .65 }], [.28, { sLx: -1.25, sLz: 1.4, eL: -.45, chY: .7 }], [.58, { sLx: -1.45, sLz: -1.05, eL: -.08, chY: -.7 }], [1, { sLx: -1.1, sLz: -.7, eL: -.35, chY: -.35 }]),
    light3: J_L3,
    light4: TR([0, { sRx: -2.3, sRz: -.6, eR: -.4, sLx: -2.3, sLz: .6, eL: -.4, spX: -.1 }], [.3, { sRx: -2.35, sRz: -.6, eR: -.4, sLx: -2.35, sLz: .6, eL: -.4, spX: -.12 }], [.58, { sRx: -.6, sRz: .9, eR: -.1, sLx: -.6, sLz: -.9, eL: -.1, spX: .35 }], [1, { sRx: -.7, sRz: .6, eR: -.3, sLx: -.7, sLz: -.6, eL: -.3, spX: .2 }]),
    heavy: TR([0, { sRx: -.2, sRz: -1.5, eR: 0, sLx: -.2, sLz: 1.5, eL: 0, hipsYaw: 0 }], [.15, { sRx: -.2, sRz: -1.5, eR: 0, sLx: -.2, sLz: 1.5, eL: 0, hipsYaw: 0 }], [.85, { sRx: -.2, sRz: -1.5, eR: 0, sLx: -.2, sLz: 1.5, eL: 0, hipsYaw: -12.566 }], [1, { sRx: -.5, sRz: -.6, eR: -.3, sLx: -.5, sLz: .6, eL: -.3, hipsYaw: -12.566 }])
  },
  common: {
    dodge: TR([0, { hipsX: 0, hipsY: 0, tLx: -.3, kL: .4, tRx: -.3, kR: .4, sRx: -.5, sLx: -.5, eR: -.8, eL: -.8, spX: .3 }], [.15, { hipsX: .7, hipsY: -.3, tLx: -1.6, kL: 2.2, tRx: -1.6, kR: 2.2, sRx: -1, sLx: -1, eR: -1.6, eL: -1.6, spX: .6 }], [.7, { hipsX: 5.9, hipsY: -.35, tLx: -1.6, kL: 2.2, tRx: -1.6, kR: 2.2, sRx: -1, sLx: -1, eR: -1.6, eL: -1.6, spX: .6 }], [1, { hipsX: 6.283, hipsY: 0, tLx: -.2, kL: .3, tRx: -.1, kR: .2, sRx: -.3, sLx: -.3, eR: -.5, eL: -.5, spX: .1 }]),
    cast: TR([0, { sRx: -.6, eR: -1.2, chY: -.2 }], [.35, { sRx: -1.55, eR: -.02, chY: -.45 }], [1, { sRx: -1.4, eR: -.15, chY: -.3 }]),
    palm: TR([0, { sLx: -.5, sLz: .3, eL: -1.6, chY: .5, tLx: 0, kL: .2 }], [.4, { sLx: -1.55, sLz: -.1, eL: -.02, chY: -.2, tLx: -.7, kL: .5 }], [1, { sLx: -1.4, sLz: -.1, eL: -.1, chY: -.1, tLx: -.5, kL: .4 }]),
    rain: TR([0, { sRx: -.5, sLx: -.5, sRz: -.3, sLz: .3, nkX: 0 }], [.4, { sRx: -3, sLx: -3, sRz: .25, sLz: -.25, nkX: -.4 }], [1, { sRx: -2.9, sLx: -2.9, sRz: .25, sLz: -.25, nkX: -.35 }]),
    drink: TR([0, { sRx: -.5, sRz: -.1, eR: -1, nkX: 0 }], [.4, { sRx: -1.9, sRz: .45, eR: -2.2, nkX: -.45 }], [.8, { sRx: -1.9, sRz: .45, eR: -2.2, nkX: -.45 }], [1, { sRx: -.6, sRz: -.1, eR: -.8, nkX: 0 }]),
    hurt: TR([0, { spX: 0, sRx: 0, sLx: 0, nkX: 0 }], [.3, { spX: -.4, sRx: .5, sLx: .5, nkX: .35 }], [1, { spX: -.1, sRx: .1, sLx: .1, nkX: .1 }]),
    parry: TR([0, { sRx: -.8, sRz: .3, eR: -1.4, wRz: 0, chY: .2 }], [.22, { sRx: -1.25, sRz: .95, eR: -1.55, wRz: 1.45, chY: .35 }], [1, { sRx: -1.2, sRz: .9, eR: -1.5, wRz: 1.4, chY: .3 }]),
    stagger: TR([0, { spX: 0, nkX: 0, sRx: 0, sLx: 0, tLx: 0, kL: 0, hipsY: 0 }], [.3, { spX: .6, nkX: .4, sRx: .3, sLx: .3, tLx: -.8, kL: 1.6, hipsY: -.35 }], [1, { spX: .6, nkX: .4, sRx: .3, sLx: .3, tLx: -.8, kL: 1.6, hipsY: -.35 }]),
    leap: TR([0, { tLx: -1.2, kL: 1.8, tRx: -.3, kR: 1, sRx: -2.6, sLx: -2.6, eR: -.4, eL: -.4, spX: -.2 }], [1, { tLx: -1.2, kL: 1.8, tRx: -.3, kR: 1, sRx: -2.6, sLx: -2.6, eR: -.4, eL: -.4, spX: -.2 }])
  }
};
const DIRECT = { dodge: ['hipsX'], light3: ['hipsYaw'], heavy: ['hipsYaw'] };
function sampleTrack(tr, t) {
  if (t <= tr[0][0]) return tr[0][1]; const out = {};
  for (let i = 0; i < tr.length - 1; i++) { if (t <= tr[i + 1][0]) { const a = tr[i][1], b = tr[i + 1][1], k = easeInOut((t - tr[i][0]) / (tr[i + 1][0] - tr[i][0])); for (const key in a) out[key] = lerp(a[key], b[key] != null ? b[key] : a[key], k); return out; } }
  return tr[tr.length - 1][1];
}
function trackFor(L, action) { const w = TRACKS[L.weapon] || TRACKS.jian; return w[action] || TRACKS.common[action] || (action.startsWith('light') ? w.light1 : null); }
const _P = {};
function updateCharacter(ch, dt, st) {
  const R = ch.R, s = ch.s, L = ch.look; for (const k in REST) _P[k] = REST[k];
  const sp = Math.min(st.speed || 0, 1.8), amp = Math.min(1, sp), run = smoothstep(.55, 1.15, sp), ph = st.phase || 0, tm = st.time || 0;
  const drawn = ch.drawn && ch.weaponR;
  if (st.meditate) { _P.hipsY = .2 * s - ch.hipH; _P.tLx = _P.tRx = -1.45; _P.tLz = .7; _P.tRz = -.7; _P.kL = _P.kR = 2.45; _P.sLx = _P.sRx = -.55; _P.sLz = .3; _P.sRz = -.3; _P.eL = _P.eR = -.75; _P.nkX = .12; _P.chX = Math.sin(tm * 1.2) * .02; }
  else if (st.air && !st.action) { _P.tLx = -1; _P.kL = 1.4; _P.tRx = -.15; _P.kR = .6; _P.sLz = .7; _P.sRz = -.7; _P.sLx = -.3; _P.sRx = -.2; _P.spX = .1;
    if (st.glide) { _P.sLz = 1.45; _P.sRz = -1.45; _P.sLx = _P.sRx = 0; _P.eL = _P.eR = -.1; _P.tLx = .25; _P.tRx = .45; _P.kL = .4; _P.kR = .7; _P.spX = .55; } }
  else if (st.fly) { _P.spX = .2; _P.tLx = -.25; _P.kL = .35; _P.tRx = .3; _P.kR = .4; _P.sLx = .7; _P.sRx = .7; _P.sLz = .3; _P.sRz = -.3; _P.eL = _P.eR = -.1; _P.nkX = -.1; }
  else if (sp > .06) {
    const st2 = .5 + run * .45; _P.tLx = -Math.sin(ph) * st2 * amp; _P.tRx = Math.sin(ph) * st2 * amp;
    _P.kL = (Math.max(0, Math.sin(ph + 1.5)) * (.55 + run * 1.1) + .08) * amp; _P.kR = (Math.max(0, Math.sin(ph + Math.PI + 1.5)) * (.55 + run * 1.1) + .08) * amp;
    _P.aLx = -_P.tLx * .3; _P.aRx = -_P.tRx * .3;
    _P.sLx = Math.sin(ph) * (.35 + run * .55) * amp; _P.sRx = -Math.sin(ph) * (.35 + run * .55) * amp; _P.eL = _P.eR = -.2 - run * 1.05 * amp;
    _P.hipsY = (-Math.abs(Math.cos(ph)) * .045 - run * .05) * amp * s; _P.hipsYaw = Math.sin(ph) * .1 * amp; _P.chY = -Math.sin(ph) * .2 * amp; _P.spX = .05 + run * .2; _P.nkX = -run * .1;
    if (st.sprint) { _P.sLx = _P.sRx = .95; _P.eL = _P.eR = -.1; _P.sLz = .3; _P.sRz = -.3; _P.spX = .42; _P.chY = 0; _P.nkX = -.3; }
    else if (drawn && !st.action) { _P.sRx = -.35 + _P.sRx * .3; _P.eR = -.7; }
  } else {
    const br = Math.sin(tm * 1.8); _P.chX = br * .015; _P.hipsZ = Math.sin(tm * .45) * .015; _P.sLz += br * .01; _P.sRz -= br * .01; _P.nkY = Math.sin(tm * .3) * .12;
    if (drawn) { if (L.weapon === 'spear') { _P.sRx = -.45; _P.eR = -.9; _P.sLx = -.7; _P.sLz = -.3; _P.eL = -1.1; _P.chY = -.3; } else { _P.sRx = -.3; _P.eR = -.75; _P.wRx = .3; if (ch.weaponL) { _P.sLx = -.3; _P.eL = -.75; } } _P.tLx = -.15; _P.kL = .2; _P.tRx = .1; _P.kR = .1; }
  }
  let direct = null;
  if (st.action) { const tr = trackFor(L, st.action); if (tr) { const o = sampleTrack(tr, clamp(st.t || 0, 0, 1)); for (const k in o) _P[k] = o[k]; direct = DIRECT[st.action] || (st.action.startsWith('light') ? DIRECT.light3 : null); } }
  const c = ch.cur; const kk = 1 - Math.exp(-18 * dt);
  for (const k in _P) { const t = k === 'hipsY' && st.action === 'dodge' ? _P[k] * s : _P[k]; if (c[k] == null) c[k] = t;
    if (direct && direct.includes(k)) c[k] = t; else { if (k === 'hipsX' || k === 'hipsYaw') c[k] = wrapA(c[k]); c[k] += (t - c[k]) * kk; } }
  R.hips.position.y = ch.hipH + c.hipsY; R.hips.rotation.set(c.hipsX, c.hipsYaw, c.hipsZ);
  R.sp.rotation.set(c.spX, c.spY, c.spZ); R.ch.rotation.set(c.chX, c.chY, 0); R.nk.rotation.set(c.nkX, c.nkY, 0);
  R.sL.rotation.set(c.sLx, c.sLy, c.sLz); R.eL.rotation.x = c.eL; R.sR.rotation.set(c.sRx, c.sRy, c.sRz); R.eR.rotation.x = c.eR;
  R.hR.rotation.set(c.wRx, c.wRy, c.wRz); R.hL.rotation.set(c.wLx, c.wLy, c.wLz);
  R.thL.rotation.set(c.tLx, 0, c.tLz); R.knL.rotation.x = c.kL; R.anL.rotation.x = c.aLx; R.thR.rotation.set(c.tRx, 0, c.tRz); R.knR.rotation.x = c.kR; R.anR.rotation.x = c.aRx;
  for (const k of ['L', 'R']) { const sl = R['sleeve' + k]; if (sl) sl.rotation.x = -(R['s' + k].rotation.x + R['e' + k].rotation.x) * .55; }
  ch.root.updateMatrixWorld(true);
  if (!ch.visible) return;
  // cloth: velocity in local space drives the coat hem
  if (st.vel) ch.vel.lerp(st.vel, 1 - Math.exp(-dt * 6));
  const yaw = ch.root.rotation.y, cs = Math.cos(yaw), sn = Math.sin(yaw);
  ch.lv.set(ch.vel.x * cs - ch.vel.z * sn, ch.vel.y, ch.vel.x * sn + ch.vel.z * cs);
  const p = ch.coat.geometry.attributes.position, base = ch.coatBase, Lc = ch.coatL; const swing = st.meditate ? 0 : 1;
  const sL = Math.sin(-c.tLx) * swing, sR2 = Math.sin(-c.tRx) * swing; const speed = Math.hypot(ch.lv.x, ch.lv.z);
  for (let i = 0; i < p.count; i++) {
    const bx = base[i * 3], by = base[i * 3 + 1], bz = base[i * 3 + 2]; const t = clamp(-by / Lc, 0, 1); if (t <= 0) continue;
    const wl = smoothstep(-.02, .09, bx), wr = smoothstep(.02, -.09, bx); const t2 = t * t;
    let x = bx, y = by, z = bz;
    z += (sL * wl + sR2 * wr) * t * Lc * .75 * (bz > 0 ? 1 : .5);
    z -= clamp(ch.lv.z, -12, 12) * t2 * .045; x -= clamp(ch.lv.x, -12, 12) * t2 * .045; y += Math.min(speed, 12) * t2 * .012 + Math.max(-ch.lv.y, 0) * t2 * .02;
    const fl = Math.sin(tm * 9 + Math.atan2(bx, bz) * 3 + t * 4) * Math.min(speed, 10) * t2 * .004; x += fl; z += fl;
    if (st.meditate) { y = by * .35; x = bx * (1 + t * .9); z = bz * (1 + t * .9) + t * .1; }
    p.setXYZ(i, x, y, z);
  }
  p.needsUpdate = true; ch._coatT -= dt; if (ch._coatT <= 0) { ch.coat.geometry.computeVertexNormals(); ch._coatT = .1; }
  // ribbons
  const cl = ch.cols; const tmp = _rtmp;
  R.hd.getWorldPosition(tmp); cl[0].x = tmp.x; cl[0].y = tmp.y; cl[0].z = tmp.z;
  R.ch.localToWorld(tmp.set(0, .1 * s, -.02 * s)); cl[1].x = tmp.x; cl[1].y = tmp.y; cl[1].z = tmp.z;
  R.hips.localToWorld(tmp.set(0, -.02 * s, 0)); cl[2].x = tmp.x; cl[2].y = tmp.y; cl[2].z = tmp.z;
  R.thL.localToWorld(tmp.set(0, -.22 * s, 0)); cl[3].x = tmp.x; cl[3].y = tmp.y; cl[3].z = tmp.z;
  R.thR.localToWorld(tmp.set(0, -.22 * s, 0)); cl[4].x = tmp.x; cl[4].y = tmp.y; cl[4].z = tmp.z;
  const wind = _rwind.set(WEATHER.wind * 3 - ch.vel.x * 1.5, 0, WEATHER.wind * 1.2 - ch.vel.z * 1.5);
  for (const r of ch.ribbons) r.update(dt, cl, wind);
}
const _rtmp = new V3(), _rwind = new V3();

/* ---------------- beasts ---------------- */
function beastWrap(o) {
  o.ribbons = o.ribbons || []; o.visible = true;
  o.addTo = sc => { sc.add(o.root); for (const r of o.ribbons) sc.add(r.mesh); };
  o.removeFrom = sc => { sc.remove(o.root); for (const r of o.ribbons) sc.remove(r.mesh); };
  o.setVisible = v => { if (o.visible === v) return; o.visible = v; o.root.visible = v; for (const r of o.ribbons) { r.mesh.visible = v; if (v) r.init = false; } };
  return o;
}
function makeWolf(hex, eye, tailN, scale) {
  const mats = []; const M = (h, r, ex) => { const m = new THREE.MeshStandardMaterial(Object.assign({ color: col(h), roughness: r == null ? .95 : r }, ex || {})); mats.push(m); return m; };
  const fur = M(hex, .95, { map: furTex() }), dark = M(shade(hex, .55), .9, { map: furTex() }), em = new THREE.MeshBasicMaterial({ color: col(eye).multiplyScalar(3) });
  const root = new THREE.Group(), body = new THREE.Group(); body.position.y = .95; root.add(body); root.scale.setScalar(scale || 1);
  const torso = new THREE.Mesh(new THREE.SphereGeometry(.4, 18, 12), fur); torso.scale.set(.62, .7, 1.85); torso.castShadow = true; body.add(torso);
  const chest = new THREE.Mesh(new THREE.SphereGeometry(.34, 16, 12), fur); chest.position.set(0, .05, .45); chest.scale.set(.85, 1.05, 1.05); chest.castShadow = true; body.add(chest);
  const head = new THREE.Group(); head.position.set(0, .3, .78); body.add(head);
  const sk = new THREE.Mesh(new THREE.SphereGeometry(.22, 16, 12), fur); sk.scale.set(1, .95, 1.1); sk.castShadow = true; head.add(sk);
  const snout = new THREE.Mesh(new THREE.ConeGeometry(.12, .36, 12), dark); snout.rotation.x = Math.PI / 2; snout.position.set(0, -.06, .3); snout.scale.set(1, 1, .75); head.add(snout);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(.035, 8, 6), M('#111111', .3)); nose.position.set(0, -.04, .47); head.add(nose);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.ConeGeometry(.07, .2, 6), fur); e.position.set(s * .12, .22, -.05); e.rotation.z = -s * .2; head.add(e); const ey = new THREE.Mesh(new THREE.SphereGeometry(.028, 8, 6), em); ey.position.set(s * .1, .05, .17); head.add(ey); }
  const legs = [];
  for (const [x, z] of [[-.18, .48], [.18, .48], [-.18, -.5], [.18, -.5]]) { const l = new THREE.Group(); l.position.set(x * .85, -.12, z); body.add(l); const u = limb(.46, .075, .05, fur); l.add(u); const k = new THREE.Group(); k.position.y = -.46; l.add(k); k.add(limb(.4, .045, .035, dark)); const paw = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 6), dark); paw.position.set(0, -.41, .03); k.add(paw); legs.push({ l, k }); }
  const tailAnchor = new THREE.Object3D(); tailAnchor.position.set(0, .15, -.65); body.add(tailAnchor);
  const ribbons = []; for (let i = 0; i < (tailN || 1); i++) ribbons.push(new Ribbon(tailAnchor, new V3((i - (tailN - 1) / 2) * .12, 0, 0), new V3((i - (tailN - 1) / 2) * .5, -.3, -1), 6, .75, .18, M(hex, .95, { map: furTex(), side: THREE.DoubleSide }), { taper: .2, stiff: .08, grav: 3 }));
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const o = beastWrap({ kind: 'quad', root, mats, ribbons, height: 1.4 * (scale || 1) });
  o.update = (dt, st) => {
    const ph = (st.phase || 0) * 1.4, amp = Math.min(1, st.speed || 0);
    legs.forEach((g, i) => { const off = (i === 0 || i === 3) ? 0 : Math.PI; g.l.rotation.x = Math.sin(ph + off) * .7 * amp; g.k.rotation.x = Math.max(0, Math.sin(ph + off + 1.2)) * .9 * amp; });
    let bx = 0, hx = 0, by = .95; if (st.action === 'windup') { bx = -.2; hx = -.35; by = .82; } else if (st.action === 'strike') { bx = .25; hx = .35; } else if (st.action === 'stagger') { bx = -.35; by = .6; }
    body.rotation.x = DAMP(body.rotation.x, bx, 14, dt); head.rotation.x = DAMP(head.rotation.x, hx, 14, dt); body.position.y = DAMP(body.position.y, by + Math.abs(Math.cos(ph)) * .06 * amp, 14, dt);
    root.updateMatrixWorld(true); if (o.visible) for (const r of ribbons) r.update(dt, null, _rwind.set(WEATHER.wind * 2, 0, WEATHER.wind));
  };
  return o;
}
function makeGolem() {
  const mats = []; const rock = new THREE.MeshStandardMaterial({ map: TEX.rock, roughness: .95, color: col('#9a958e') }); mats.push(rock);
  const moss = new THREE.MeshStandardMaterial({ color: col('#4f6f3a'), roughness: 1 }); mats.push(moss);
  const rune = new THREE.MeshBasicMaterial({ color: col('#7ff3ff').multiplyScalar(3) });
  const rg = (r, d) => { const g = new THREE.IcosahedronGeometry(r, d || 1); const p = g.attributes.position, v = new V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(.85 + vnoise(v.x * 4 + r, v.z * 4 + v.y * 3) * .3); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; };
  const root = new THREE.Group(), body = new THREE.Group(); body.position.y = 1.8; root.add(body);
  const t = new THREE.Mesh(rg(.95), rock); t.scale.set(1.3, 1.1, .9); t.position.y = .5; body.add(t);
  body.add(tg(new THREE.Mesh(rg(.7), moss), 0, 1.15, -.1, 0, 0, 0, 1.5, .4, 1.1));
  const r1 = new THREE.Mesh(new THREE.TorusGeometry(.18, .03, 6, 16), rune); r1.position.set(0, .6, .86); body.add(r1);
  const head = new THREE.Group(); head.position.y = 1.55; body.add(head); head.add(new THREE.Mesh(rg(.38), rock));
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.06, 8, 6), rune); e.position.set(s * .13, .02, .32); head.add(e); }
  const arms = [];
  for (const s of [-1, 1]) { const sh = new THREE.Group(); sh.position.set(s * 1.2, .95, 0); body.add(sh); sh.add(new THREE.Mesh(rg(.45), rock)); const up = new THREE.Mesh(rg(.35), rock); up.scale.set(1, 1.6, 1); up.position.y = -.55; sh.add(up); const el = new THREE.Group(); el.position.y = -1.05; sh.add(el); const fist = new THREE.Mesh(rg(.52), moss); fist.position.y = -.35; el.add(fist); arms.push({ sh, el }); }
  const legs = []; for (const s of [-1, 1]) { const h = new THREE.Group(); h.position.set(s * .5, -.35, 0); body.add(h); const lg = new THREE.Mesh(rg(.4), rock); lg.scale.set(1, 1.6, 1); lg.position.y = -.7; h.add(lg); legs.push(h); }
  root.scale.setScalar(1.25); root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  const o = beastWrap({ kind: 'golem', root, mats, height: 4.2 });
  o.update = (dt, st) => {
    const ph = st.phase || 0, amp = Math.min(1, st.speed || 0);
    legs[0].rotation.x = Math.sin(ph) * .5 * amp; legs[1].rotation.x = -Math.sin(ph) * .5 * amp;
    let ax = Math.sin(ph) * .3 * amp, bx = 0;
    if (st.action === 'windup') { ax = -2.6; bx = -.2; } else if (st.action === 'strike') { ax = -.2; bx = .35; } else if (st.action === 'stagger') { bx = -.3; }
    arms.forEach((a, i) => { a.sh.rotation.x = DAMP(a.sh.rotation.x, st.action ? ax : (i ? ax : -ax), 10, dt); a.el.rotation.x = DAMP(a.el.rotation.x, st.action === 'windup' ? -.6 : -.2, 10, dt); });
    body.rotation.x = DAMP(body.rotation.x, bx, 10, dt); body.position.y = 1.8 + Math.abs(Math.cos(ph)) * .08 * amp;
  };
  return o;
}
function makeSerpent() {
  const mats = []; const M = (h, r, ex) => { const m = new THREE.MeshStandardMaterial(Object.assign({ color: col(h), roughness: r }, ex || {})); mats.push(m); return m; };
  const scaleM = M('#9fd0ee', .35, { map: scaleTex(), metalness: .25 }), belly = M('#eaf4fa', .6), horn = M('#e8f2f8', .3), em = new THREE.MeshBasicMaterial({ color: col('#3cf0ff').multiplyScalar(3) });
  const root = new THREE.Group(); const head = new THREE.Group(); root.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), scaleM); skull.scale.set(1.05, .75, 1.5); head.add(skull);
  const snout = new THREE.Mesh(new THREE.SphereGeometry(.75, 16, 12), scaleM); snout.scale.set(.9, .55, 1.3); snout.position.set(0, -.1, 1.25); head.add(snout);
  const jaw = new THREE.Mesh(new THREE.SphereGeometry(.7, 16, 10), belly); jaw.scale.set(.85, .35, 1.4); jaw.position.set(0, -.5, .9); head.add(jaw);
  const ribbons = [];
  for (const s of [-1, 1]) {
    const h = new THREE.Mesh(new THREE.ConeGeometry(.16, 1.9, 8), horn); h.rotation.set(-1.15, 0, -s * .35); h.position.set(s * .6, .7, -.6); head.add(h);
    const e = new THREE.Mesh(new THREE.SphereGeometry(.16, 10, 8), em); e.position.set(s * .7, .25, .65); head.add(e);
    ribbons.push(new Ribbon(head, new V3(s * .55, -.25, 1.9), new V3(s * .6, -.4, -.6), 8, 2.6, .07, M('#e8f2f8', .5, { side: THREE.DoubleSide }), { taper: .2, stiff: .02, grav: 1, float: 1, wind: 2 }));
  }
  const segs = [];
  for (let i = 0; i < 26; i++) { const r = 1.3 * (1 - i / 32); const g = new THREE.Group(); root.add(g); const b = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), scaleM); b.scale.set(1, .85, 1.3); g.add(b); const bl = new THREE.Mesh(new THREE.SphereGeometry(r * .8, 12, 8), belly); bl.scale.set(1, .5, 1.25); bl.position.y = -r * .45; g.add(bl); if (i % 2 === 0) { const fn = new THREE.Mesh(new THREE.ConeGeometry(r * .3, r * 1.4, 4), horn); fn.position.y = r * .85; fn.rotation.x = -.5; g.add(fn); } segs.push(g); }
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const o = beastWrap({ kind: 'serpent', root, head, segs, mats, ribbons, height: 4 });
  o.update = (dt) => { root.updateMatrixWorld(true); if (o.visible) for (const r of ribbons) r.update(dt, null, _rwind.set(WEATHER.wind * 2, 0, WEATHER.wind)); };
  return o;
}
