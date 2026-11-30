'use strict';
/* World set pieces: village, arenas, Sword Tomb, shrines, springs, floating isles, herbs, NPCs. */

const MAT = {
  plaster: new THREE.MeshStandardMaterial({ map: TEX.plaster, roughness: .92 }),
  wood: new THREE.MeshStandardMaterial({ map: TEX.wood, roughness: .55 }),
  dark: new THREE.MeshStandardMaterial({ map: TEX.darkwood, roughness: .7 }),
  roof: new THREE.MeshStandardMaterial({ map: TEX.roof, roughness: .6, metalness: .05, side: THREE.DoubleSide }),
  stone: new THREE.MeshStandardMaterial({ map: TEX.stone, roughness: .9 }),
  rock: new THREE.MeshStandardMaterial({ map: TEX.rock, roughness: .95 }),
  gold: SM('#c9a44a', .3, .9), lacquer: SM('#1f1a1e', .3, .1), paper: SM('#efe4c8', .9, 0, { side: THREE.DoubleSide }),
  lantern: new THREE.MeshStandardMaterial({ color: col('#ffcf8a'), emissive: col('#ff9a3c'), emissiveIntensity: 1, roughness: .8 })
};
function curvedRoof(r, h) {
  const g = new THREE.ConeGeometry(r, h, 4, 8, true); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const t = (p.getY(i) + h / 2) / h; if (t < .999) { const k = Math.pow(1 - t, 1.9) / (1 - t); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
    if (t < .02) p.setY(i, p.getY(i) + h * .12 * (Math.abs(p.getX(i)) + Math.abs(p.getZ(i))) / r); }
  g.computeVertexNormals(); g.rotateY(Math.PI / 4); const m = new THREE.Mesh(g, MAT.roof); m.castShadow = m.receiveShadow = true; return m;
}
function placeGroup(g, x, z, rot, y) { g.position.set(x, y == null ? terrainH(x, z) : y, z); g.rotation.y = rot || 0; g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); scene.add(g); return g; }
function house(x, z, rot, w, d) {
  const g = new THREE.Group();
  mk(new THREE.BoxGeometry(w + 1.2, .6, d + 1.2), MAT.stone, 0, .2, 0, g);
  mk(new THREE.BoxGeometry(w, 3, d), MAT.plaster, 0, 2, 0, g);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) mk(new THREE.CylinderGeometry(.17, .19, 3.2, 10), MAT.wood, sx * w / 2, 2.05, sz * d / 2, g);
  for (let i = -1; i <= 1; i += 2) mk(new THREE.CylinderGeometry(.13, .13, 3, 8), MAT.wood, i * w * .18, 2, d / 2 + .02, g);
  mk(new THREE.BoxGeometry(w + .4, .3, d + .4), MAT.dark, 0, 3.55, 0, g);
  const rf = curvedRoof(w * .8 * 1.41, 2.8); rf.scale.z = d / w; rf.position.y = 5.05; g.add(rf);
  mk(new THREE.BoxGeometry(w * .9, .25, .25), MAT.dark, 0, 6.35, 0, g);
  mk(new THREE.BoxGeometry(1.3, 2.2, .12), MAT.dark, 0, 1.6, d / 2 + .04, g);
  for (const sx of [-1, 1]) { const wdw = mk(new THREE.BoxGeometry(1, .9, .1), MAT.paper, sx * w * .32, 2.3, d / 2 + .04, g); for (let k = 0; k < 3; k++) mk(new THREE.BoxGeometry(.04, .9, .12), MAT.dark, sx * w * .32 + (k - 1) * .3, 2.3, d / 2 + .05, g); }
  placeGroup(g, x, z, rot); addCollider(x, z, Math.max(w, d) * .62); return g;
}
function pagoda(x, z, floors) {
  const g = new THREE.Group(); mk(new THREE.BoxGeometry(9, .9, 9), MAT.stone, 0, .45, 0, g); let y = .9;
  for (let i = 0; i < floors; i++) { const s = 6.2 - i * .85; mk(new THREE.BoxGeometry(s, 2.5, s), i % 2 ? MAT.plaster : MAT.wood, 0, y + 1.25, 0, g);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) mk(new THREE.CylinderGeometry(.14, .14, 2.5, 8), MAT.wood, sx * s / 2, y + 1.25, sz * s / 2, g);
    const rf = curvedRoof(s * .82 * 1.41, 1.9); rf.position.y = y + 2.5 + .75; g.add(rf); y += 2.5 + 1.15; }
  mk(new THREE.CylinderGeometry(.06, .12, 3.4, 8), MAT.gold, 0, y + 1.3, 0, g);
  for (let i = 0; i < 4; i++) { const r = mk(new THREE.TorusGeometry(.4 - i * .07, .05, 8, 16), MAT.gold, 0, y + .5 + i * .55, 0, g); r.rotation.x = Math.PI / 2; }
  placeGroup(g, x, z, 0); addCollider(x, z, 4.8); return g;
}
function gate(x, z, rot, s) {
  s = s || 1; const g = new THREE.Group();
  for (const sx of [-1, 1]) { mk(new THREE.CylinderGeometry(.32 * s, .38 * s, 7 * s, 12), MAT.wood, sx * 3.2 * s, 3.5 * s, 0, g); mk(new THREE.CylinderGeometry(.55 * s, .6 * s, .6 * s, 10), MAT.stone, sx * 3.2 * s, .3 * s, 0, g); }
  mk(new THREE.BoxGeometry(9.6 * s, .55 * s, 1 * s), MAT.lacquer, 0, 7.25 * s, 0, g); mk(new THREE.BoxGeometry(8.2 * s, .45 * s, .6 * s), MAT.wood, 0, 6.6 * s, 0, g); mk(new THREE.BoxGeometry(8 * s, .35 * s, .45 * s), MAT.wood, 0, 5.5 * s, 0, g);
  mk(new THREE.BoxGeometry(1.3 * s, 1.1 * s, .2 * s), SM('#1f2a44', .5), 0, 6.05 * s, .32 * s, g);
  for (const sx of [-1, 1]) { const tip = mk(new THREE.BoxGeometry(1 * s, .4 * s, 1 * s), MAT.lacquer, sx * 5 * s, 7.45 * s, 0, g); tip.rotation.z = sx * .35; }
  placeGroup(g, x, z, rot); const c = Math.cos(rot || 0), sn = Math.sin(rot || 0); for (const sx of [-1, 1]) addCollider(x + sx * 3.2 * s * c, z - sx * 3.2 * s * sn, .55 * s); return g;
}
function lantern(x, z) { const g = new THREE.Group(); mk(new THREE.CylinderGeometry(.16, .26, 2.2, 8), MAT.stone, 0, 1.1, 0, g); mk(new THREE.BoxGeometry(.7, .65, .7), MAT.lantern, 0, 2.55, 0, g); const r = curvedRoof(.7, .55); r.position.y = 3.15; g.add(r); placeGroup(g, x, z, 0); addCollider(x, z, .35); }
function hangLantern(parent, x, y, z) { const l = new THREE.Mesh(new THREE.SphereGeometry(.32, 12, 10), new THREE.MeshStandardMaterial({ color: col('#d8342a'), emissive: col('#ff6a3a'), emissiveIntensity: .8, roughness: .7 })); l.scale.y = 1.25; l.position.set(x, y, z); parent.add(l); }
function pillarRing(cx, cz, R, n) {
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, x = cx + Math.cos(a) * R, z = cz + Math.sin(a) * R; const h = 6 + ((i * 7) % 3); const g = new THREE.Group();
    mk(new THREE.CylinderGeometry(.75, .95, h, 10), MAT.stone, 0, h / 2, 0, g); mk(new THREE.BoxGeometry(1.9, .5, 1.9), MAT.stone, 0, h + .25, 0, g);
    if (i % 3 === 0) { const br = mk(new THREE.BoxGeometry(1.4, .8, 1.2), MAT.rock, .6, .3, .8, g); br.rotation.set(.3, .5, .2); }
    placeGroup(g, x, z, a); addCollider(x, z, 1.05); }
}

/* ---------------- Qingyun Village ---------------- */
{
  pagoda(-24, 138, 5);
  const hs = [[-26, 172, Math.PI / 2, 7, 5.5], [26, 176, -Math.PI / 2, 8, 6], [-14, 196, 0, 6, 5], [18, 198, 0, 7, 5], [30, 130, -Math.PI / 2, 6, 5], [-34, 152, Math.PI / 2, 6, 5], [-30, 116, Math.PI / 2, 6.5, 5]];
  for (const h of hs) { const g = house(...h); hangLantern(g, 0, 3.1, h[4] / 2 + .6); }
  gate(0, 206, 0, 1); gate(0, 114, 0, .9);
  for (const [lx, lz] of [[-5, 200], [5, 200], [-5, 120], [5, 120], [-5, 160], [5, 140], [-5, 140], [5, 180]]) lantern(lx, lz);
  // market stalls
  for (const [sx, sz, r] of [[10, 160, -Math.PI / 2], [10, 170, -Math.PI / 2], [-12, 176, Math.PI / 2]]) {
    const g = new THREE.Group(); for (const a of [-1, 1]) for (const b of [-1, 1]) mk(new THREE.CylinderGeometry(.07, .07, 2.6, 6), MAT.wood, a * 1.2, 1.3, b * .9, g);
    const cv = mk(new THREE.BoxGeometry(2.8, .06, 2.2), SM(pick(['#a3283a', '#2d4f73', '#b8933f']), .9), 0, 2.65, 0, g); cv.rotation.x = .12;
    mk(new THREE.BoxGeometry(2.4, .9, 1.4), MAT.dark, 0, .45, 0, g); for (let i = 0; i < 5; i++) mk(new THREE.SphereGeometry(.16, 8, 6), SM(pick(['#e8a03a', '#c0392b', '#7fae3a']), .7), rand(-1, 1), 1.05, rand(-.5, .5), g);
    placeGroup(g, sx, sz, r); addCollider(sx, sz, 1.4);
  }
}
pillarRing(LOC.fox.x, LOC.fox.z, 30, 10); pillarRing(LOC.ape.x, LOC.ape.z, 30, 10); pillarRing(LOC.serpent.x, LOC.serpent.z, 32, 10); pillarRing(LOC.summit.x, LOC.summit.z, 27, 12);
gate(LOC.fox.x + 28, LOC.fox.z + 8, Math.PI / 2, 1.2); gate(LOC.ape.x - 28, LOC.ape.z + 5, Math.PI / 2, 1.2); gate(LOC.serpent.x + 6, LOC.serpent.z + 30, 0, 1.2);
pagoda(-300, 60, 3); pagoda(300, 140, 4); pagoda(52, -280, 3);

/* ---------------- Sword Tomb: a colossal blade surrounded by thousands of lesser ones ---------------- */
const swordTomb = (() => {
  const x = LOC.tomb.x, z = LOC.tomb.z, y = terrainH(x, z);
  const g = new THREE.Group(); const steel = new THREE.MeshStandardMaterial({ color: col('#9aa3ad'), metalness: .9, roughness: .38 });
  const blade = new THREE.Mesh(bladeGeo(46, 4.2, 0), steel); blade.rotation.x = Math.PI / 2; blade.position.y = 38.2; g.add(blade);
  mk(new THREE.BoxGeometry(10, 1.6, 2.2), MAT.gold, 0, 38.5, 0, g); mk(new THREE.CylinderGeometry(.8, .8, 9, 12), MAT.lacquer, 0, 43.5, 0, g); mk(new THREE.SphereGeometry(1.3, 16, 12), MAT.gold, 0, 48.6, 0, g);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; const from = new V3(Math.cos(a) * 22, -1, Math.sin(a) * 22), to = new V3(Math.cos(a) * 1.5, 30, Math.sin(a) * .8); const n = 26;
    for (let k = 0; k < n; k++) { const p = from.clone().lerp(to, k / n); p.y -= Math.sin(k / n * Math.PI) * 4; const l = new THREE.Mesh(new THREE.TorusGeometry(.55, .14, 6, 10), SM('#3a3a40', .5, .8)); l.position.copy(p); l.lookAt(to); if (k % 2) l.rotateZ(Math.PI / 2); g.add(l); } }
  g.rotation.set(.12, .4, -.08); placeGroup(g, x, z, .4, y);
  addCollider(x, z, 3);
  // lesser swords planted in the ground
  const sg = mergeGeos([tg(new THREE.BoxGeometry(.08, 1.6, .02), 0, .8, 0), tg(new THREE.BoxGeometry(.3, .05, .06), 0, 0, 0), tg(new THREE.CylinderGeometry(.025, .025, .3, 6), 0, -.15, 0)]);
  const n = 260, im = new THREE.InstancedMesh(sg, steel, n); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, r = 6 + Math.pow(Math.random(), .7) * 34; const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; e.set(Math.PI + rand(-.3, .3), rand(0, 6), rand(-.3, .3)); q.setFromEuler(e); m4.compose(new V3(px, terrainH(px, pz) + .9, pz), q, new V3(1, rand(.8, 1.3), 1)); im.setMatrixAt(i, m4); }
  im.castShadow = true; im.frustumCulled = false; scene.add(im);
  const aura = new THREE.Mesh(new THREE.CylinderGeometry(4, 6, 70, 16, 1, true), glowMat(0x9fd8ff, .07, 1.5)); aura.position.set(x, y + 25, z); scene.add(aura);
  return { x, z, y, aura };
})();

/* ---------------- floating isles with qi crystals ---------------- */
const ISLANDS = [{ x: 110, z: 190, y: 70 }, { x: -210, z: 70, y: 85 }, { x: 230, z: -130, y: 95 }, { x: -300, z: -250, y: 110 }, { x: 300, z: -330, y: 120 }, { x: -150, z: -400, y: 150 }];
const crystals = [];
ISLANDS.forEach((s, i) => {
  const y = Math.max(terrainH(s.x, s.z), 0) + s.y; s.top = y + .75; const g = new THREE.Group();
  const top = mk(new THREE.CylinderGeometry(8, 7.4, 1.5, 24), SM('#5f7f3a', .95), 0, 0, 0, g);
  const ug = new THREE.ConeGeometry(7.6, 16, 18, 6); ug.rotateX(Math.PI); const p = ug.attributes.position, v = new V3();
  for (let k = 0; k < p.count; k++) { v.fromBufferAttribute(p, k); const n = vnoise(v.x * .4 + i * 9, v.z * .4 + v.y * .3) * .6 + .7; v.x *= n; v.z *= n; p.setXYZ(k, v.x, v.y, v.z); } ug.computeVertexNormals();
  mk(ug, MAT.rock, 0, -8.6, 0, g);
  for (let k = 0; k < 5; k++) { const a = k * 1.4; mk(new THREE.IcosahedronGeometry(.9, 1), MAT.rock, Math.cos(a) * 5.6, 1, Math.sin(a) * 5.6, g); }
  const tgeo = TREE_GEO.blossom[i % 3]; const tr = new THREE.Mesh(tgeo.trunk, BARK); tr.position.set(-3.5, .6, 2); tr.scale.setScalar(.8); g.add(tr); const lv = new THREE.Mesh(tgeo.leaves, LEAF.blossom.mat); lv.customDepthMaterial = LEAF.blossom.depth; lv.position.copy(tr.position); lv.scale.setScalar(.8); g.add(lv);
  placeGroup(g, s.x, s.z, i, y); PLATFORMS.push({ x: s.x, z: s.z, r: 7.6, top: s.top });
  const cm = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: col('#bff0ff'), emissive: col('#2aa8d8'), emissiveIntensity: 1.6, roughness: .1, metalness: .2, transparent: true, opacity: .9 }));
  cm.position.set(s.x, s.top + 2, s.z); cm.scale.set(.9, 1.5, .9); scene.add(cm); cm.add(new THREE.Mesh(new THREE.SphereGeometry(2.2, 16, 12), glowMat(0x6fdcff, .12, 1.5)));
  crystals.push({ id: 'c' + i, mesh: cm, x: s.x, z: s.z, y: s.top });
});

/* ---------------- spirit springs ---------------- */
const springPts = [];
SPRINGS.forEach(s => {
  const y = terrainH(s.x, s.z) + .1; s.y = y;
  const disc = new THREE.Mesh(new THREE.CircleGeometry(5, 40), new THREE.MeshStandardMaterial({ color: col('#4fe0d0'), emissive: col('#2ad8c8'), emissiveIntensity: .9, roughness: .05, metalness: .3, transparent: true, opacity: .85 }));
  disc.rotation.x = -Math.PI / 2; disc.position.set(s.x, y, s.z); scene.add(disc);
  for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2; const r = mk(new THREE.IcosahedronGeometry(rand(.6, 1.1), 1), MAT.rock, s.x + Math.cos(a) * 5.4, y + .1, s.z + Math.sin(a) * 5.4); scene.add(r); }
  const n = 70, arr = new Float32Array(n * 3), sp = [];
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, rr = Math.random() * 4.5; arr[i * 3] = s.x + Math.cos(a) * rr; arr[i * 3 + 1] = y + Math.random() * 14; arr[i * 3 + 2] = s.z + Math.sin(a) * rr; sp.push(1 + Math.random() * 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: col('#9ffff0').multiplyScalar(2), size: .5, map: DOT_TEX, transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(pts);
  springPts.push({ pts, arr, sp, y, s });
});

/* ---------------- lotus shrines ---------------- */
const shrineObjs = {};
SHRINES.forEach(s => {
  const g = new THREE.Group();
  mk(new THREE.CylinderGeometry(2.3, 2.7, .7, 12), MAT.stone, 0, .35, 0, g); mk(new THREE.CylinderGeometry(.5, .7, 1.2, 10), MAT.stone, 0, 1.3, 0, g);
  const petalM = new THREE.MeshStandardMaterial({ color: col('#f7b8cc'), emissive: col('#c0507a'), emissiveIntensity: .5, roughness: .5 });
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; const p = mk(new THREE.SphereGeometry(.5, 12, 8), petalM, Math.cos(a) * .62, 2.05, Math.sin(a) * .62, g); p.scale.set(.45, .3, 1.1); p.rotation.y = -a + Math.PI / 2; p.rotation.x = -.55; }
  const orbM = new THREE.MeshBasicMaterial({ color: col('#7fe9d6').multiplyScalar(2.5) }); const orb = new THREE.Mesh(new THREE.SphereGeometry(.42, 16, 12), orbM); orb.position.y = 2.75; g.add(orb);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.35, .7, 120, 12, 1, true), glowMat(0x9ff3e3, .12, 1.5)); beam.position.y = 62; g.add(beam);
  placeGroup(g, s.x, s.z, 0); beam.castShadow = false; addCollider(s.x, s.z, 1.9); shrineObjs[s.id] = { g, orb, orbM, beam, s };
});
const barrier = new THREE.Mesh(new THREE.SphereGeometry(31, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: col('#ffd27a').multiplyScalar(1.5), transparent: true, opacity: .16, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
barrier.position.set(LOC.summit.x, FLATS[4].h - 1, LOC.summit.z); scene.add(barrier);

/* ---------------- spirit herbs ---------------- */
const herbs = [];
{
  const stem = mergeGeos([tg(new THREE.CylinderGeometry(.03, .045, .8, 5), 0, .4, 0), tg(new THREE.SphereGeometry(.2, 6, 4), .2, .5, 0, 0, 0, .4, 1.6, .25, .8), tg(new THREE.SphereGeometry(.2, 6, 4), -.2, .4, 0, 0, 0, -.4, 1.6, .25, .8), tg(new THREE.SphereGeometry(.18, 6, 4), 0, .62, .15, .5, 0, 0, .8, .25, 1.5)]);
  const stemM = SM('#3f7a32', .8);
  for (let i = 0; i < 120; i++) {
    let x, z, h, tries = 0; do { x = rand(-560, 560); z = rand(-560, 560); h = terrainH(x, z); tries++; } while ((h < 3 || h > 160) && tries < 30); if (h < 3) continue;
    const g = new THREE.Group(); const c = ['#a07aff', '#ff6db0', '#6dffd8', '#ffd36d'][i % 4];
    g.add(new THREE.Mesh(stem, stemM)); const b = new THREE.Mesh(new THREE.SphereGeometry(.16, 12, 10), new THREE.MeshBasicMaterial({ color: col(c).multiplyScalar(3) })); b.position.y = .95; g.add(b);
    const gl = new THREE.Mesh(new THREE.SphereGeometry(.55, 10, 8), glowMat(c, .2, 1.2)); gl.position.y = .95; g.add(gl);
    g.position.set(x, h, z); scene.add(g); herbs.push({ g, bulb: b, x, z, y: h, alive: true, t: 0 });
  }
}

/* ---------------- villagers ---------------- */
const NPCS = [];
function addNPC(x, z, look, opts, name, lines, face) {
  const c = buildCharacter(look, Object.assign({ noWeapon: true }, opts)); c.root.position.set(x, terrainH(x, z), z); c.root.rotation.y = face || 0; c.addTo(scene); addCollider(x, z, .5);
  NPCS.push({ c, x, z, name, lines, face: face || 0 });
}
addNPC(-6, 160, { frame: .1, build: .2, hair: 'topknot', hairColor: '#e8e6ea', headwear: 'crown', outfit: 'hermit', c1: '#8c7a63', c2: '#e8e2d6', c3: '#4a3a2a', sash: '#2f6f5f', cape: 'none', facial: 'mustache', skin: '#e6b38c', eyeShape: 'almond', brow: 'straight', browThick: .8 }, { beard: true }, 'Elder Mo', [
  'Ah, young one. Your spiritual root has finally awakened. I felt it from across the village.',
  'Grave news. Three Calamity Beasts have broken their seals: the Crimson Fox Empress in the western maples, the Thunder Ape King in the eastern bamboo sea, and the Frost Serpent Lord in the northern peaks.',
  'Each guards a Heaven Seal. Gather all three and the barrier on Mount Tianque will open, where the Fallen Immortal Yan Wuji plots to devour the realm.',
  'Meditate (C) to cultivate, best beside a spirit spring. When your foundation brims, press B while meditating to brave the Heavenly Tribulation.',
  'A true master does not only strike. Deflect (V) just as a blow lands and even a beast\'s stance will crumble. Break their posture, then finish them.',
  'Rest at Lotus Shrines (E). Before a shrine\'s mirror you may even change your appearance. Now go, and may the Dao guide your blade.'], Math.PI * .1);
addNPC(10, 186, PRESETS[5][1], {}, 'Lin Xue', ['They say the floating isles hold crystals of pure qi. If only I could ride a sword like the old masters...', 'Watch the beasts closely. They glow red just before they strike.', 'Have you seen the Sword Tomb to the north-east? Ten thousand blades, and one of them big enough to split a mountain.'], Math.PI);
addNPC(-18, 128, PRESETS[4][1], {}, 'Guard Tie', ['Timing is everything. Roll (tap Shift) through an attack and it cannot touch you.', 'Lock on with T or middle mouse. Heavy blows (right click) crush an enemy\'s posture faster.', 'When the gold bar under a foe\'s health fills, they are open. Strike then for a Fatal Blow.'], 0);
addNPC(14, -66, { frame: .5, hair: 'long', hairColor: '#4a2f1f', headwear: 'douli', outfit: 'swordsman', c1: '#3a3a3f', c2: '#d9d2c0', cape: 'cape', capeColor: '#3a3a3f' }, {}, 'Wanderer Bai', ['I have walked these roads for thirty years. The Sword Tomb lies north-east of here. Commune with the great blade and your own sword will sing.', 'Rain makes the stones slick and the spirits restless. Snow falls on Frostveil even in summer.'], -Math.PI / 2);
