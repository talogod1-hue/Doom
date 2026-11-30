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
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.25, .9, 120, 12, 1, true), glowMat(0x9ff3e3, .05, 1)); beam.position.y = 62; g.add(beam);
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

/* ---------------- villagers ----------------
   Each villager has a trade with a looping activity and a prop, a day post and a night post
   they walk between, memory of how often you have spoken, dialogue that reacts to your progress,
   the hour and the weather, remarks as you pass, and some offer favours or services. */
const NPCS = [];
function npcMem(id) { S.npc = S.npc || {}; return S.npc[id] = S.npc[id] || { talks: 0, q: null, n: 0 }; }
function npcCtx() { return { seals: ['fox', 'ape', 'serpent'].filter(k => S.bosses[k]).length, realm: S.realm, night: LIGHT.night > .5, rain: WEATHER.rain > .4, immortal: !!S.bosses.immortal }; }
const LOOP = { sweep: .7, hammer: .9, read: .12, flute: .3, fish: .18, wave: 1.6, stir: .5 };
const PROP_FOR = { sweep: 'broom', hammer: 'hammer', read: 'scroll', flute: 'flute', fish: 'rod', stir: 'ladle' };
TRACKS.common.sweep = TR([0, { sRx: -.6, sRz: .5, eR: -.6, sLx: -.8, sLz: -.3, eL: -.5, chY: .4, spX: .25 }], [.5, { sRx: -.5, sRz: -.3, eR: -.5, sLx: -.7, sLz: -.6, eL: -.6, chY: -.4, spX: .25 }], [1, { sRx: -.6, sRz: .5, eR: -.6, sLx: -.8, sLz: -.3, eL: -.5, chY: .4, spX: .25 }]);
TRACKS.common.hammer = TR([0, { sRx: -2.5, eR: -.9, sLx: -.7, eL: -1, spX: .1 }], [.32, { sRx: -.55, eR: -.2, sLx: -.7, eL: -1, spX: .38 }], [.5, { sRx: -.7, eR: -.35, sLx: -.7, eL: -1, spX: .3 }], [1, { sRx: -2.5, eR: -.9, sLx: -.7, eL: -1, spX: .1 }]);
TRACKS.common.read = TR([0, { sRx: -.9, sRz: .3, eR: -1.3, sLx: -.9, sLz: -.3, eL: -1.3, nkX: .35, nkY: .15 }], [.5, { sRx: -.9, sRz: .3, eR: -1.3, sLx: -.9, sLz: -.3, eL: -1.3, nkX: .4, nkY: -.15 }], [1, { sRx: -.9, sRz: .3, eR: -1.3, sLx: -.9, sLz: -.3, eL: -1.3, nkX: .35, nkY: .15 }]);
TRACKS.common.flute = TR([0, { sRx: -1.2, sRz: .6, eR: -1.9, sLx: -1.3, sLz: -.5, eL: -1.8, nkX: -.05, nkY: .3, chY: .08 }], [.5, { sRx: -1.25, sRz: .6, eR: -1.95, sLx: -1.32, sLz: -.5, eL: -1.85, nkX: .08, nkY: .3, chY: -.08 }], [1, { sRx: -1.2, sRz: .6, eR: -1.9, sLx: -1.3, sLz: -.5, eL: -1.8, nkX: -.05, nkY: .3, chY: .08 }]);
TRACKS.common.fish = TR([0, { sRx: -1, eR: -.6, sLx: -1, sLz: -.3, eL: -.8, spX: .1 }], [.5, { sRx: -1.12, eR: -.5, sLx: -1.08, sLz: -.3, eL: -.7, spX: .14 }], [1, { sRx: -1, eR: -.6, sLx: -1, sLz: -.3, eL: -.8, spX: .1 }]);
TRACKS.common.stir = TR([0, { sRx: -.9, sRz: .2, eR: -1, sLx: -.4, sLz: .2, eL: -.6, spX: .3, chY: .2 }], [.5, { sRx: -.8, sRz: -.3, eR: -1.1, sLx: -.4, sLz: .2, eL: -.6, spX: .32, chY: -.2 }], [1, { sRx: -.9, sRz: .2, eR: -1, sLx: -.4, sLz: .2, eL: -.6, spX: .3, chY: .2 }]);
TRACKS.common.wave = TR([0, { sRx: -2.8, sRz: -.5, eR: -.6 }], [.25, { sRx: -2.8, sRz: -.1, eR: -.3 }], [.5, { sRx: -2.8, sRz: -.5, eR: -.6 }], [.75, { sRx: -2.8, sRz: -.1, eR: -.3 }], [1, { sRx: -2.8, sRz: -.5, eR: -.6 }]);

function makeProp(kind) {
  const g = new THREE.Group(); const wood = MAT.dark;
  const rod = (len, r0, r1, m) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, len, 6), m || wood); c.rotation.x = Math.PI / 2; c.position.z = len / 2 - .1; c.castShadow = true; return c; };
  if (kind === 'broom') { g.add(rod(1.35, .018, .016)); const b = new THREE.Mesh(new THREE.ConeGeometry(.15, .42, 12, 1, true), SM('#b8955a', .95, 0, { side: THREE.DoubleSide })); b.rotation.x = -Math.PI / 2; b.position.z = 1.35; g.add(b); g.rotation.x = 1.1; }
  else if (kind === 'hammer') { g.add(rod(.45, .02, .018)); const h = new THREE.Mesh(new THREE.BoxGeometry(.09, .09, .18), SM('#3a3a40', .4, .8)); h.position.z = .32; h.rotation.y = Math.PI / 2; g.add(h); }
  else if (kind === 'scroll') { const s = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, .34, 8), MAT.dark); s.rotation.z = Math.PI / 2; g.add(s); const p = new THREE.Mesh(new THREE.PlaneGeometry(.32, .26), MAT.paper); p.position.set(0, .02, .12); p.rotation.x = -1.1; g.add(p); g.position.set(-.08, 0, .1); }
  else if (kind === 'flute') { const f = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .52, 8), SM('#6b8a3a', .5)); f.rotation.z = Math.PI / 2; f.position.x = .2; g.add(f); }
  else if (kind === 'rod') { g.add(rod(3.4, .022, .006)); const line = new THREE.Mesh(new THREE.CylinderGeometry(.003, .003, 2.8, 3), SM('#dddddd', .5)); line.position.set(0, -1.1, 3.2); g.add(line); g.rotation.x = -.55; }
  else if (kind === 'ladle') { g.add(rod(.7, .015, .015)); const b = new THREE.Mesh(new THREE.SphereGeometry(.06, 8, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), SM('#5a4a3a', .7)); b.position.z = .6; g.add(b); g.rotation.x = 1.3; }
  else if (kind === 'lantern') { const l = new THREE.Mesh(new THREE.SphereGeometry(.13, 12, 10), new THREE.MeshStandardMaterial({ color: col('#d8342a'), emissive: col('#ff7a3a'), emissiveIntensity: 2.2, roughness: .7 })); l.scale.y = 1.3; l.position.y = -.25; g.add(l); }
  g.visible = false; return g;
}
function addVillager(def) {
  const c = buildCharacter(def.look, Object.assign({ noWeapon: true }, def.opts || {})); c.addTo(scene);
  const props = {}; for (const k of new Set(Object.values(PROP_FOR).concat(['lantern']))) { const p = makeProp(k); c.R.hR.add(p); props[k] = p; }
  const d = def.posts.day.route ? { x: def.posts.day.route[0][0], z: def.posts.day.route[0][1] } : def.posts.day; const n = Object.assign({}, def, { c, props, pos: new V3(d.x, terrainH(d.x, d.z), d.z), x: d.x, z: d.z, facing: d.face || 0, barkT: rand(2, 8), path: 0, wait: 0, phase: 0, waveT: 0, bubble: null, bubbleT: 0, lastLoop: 0, vel: new V3(), lines: [] });
  NPCS.push(n); return n;
}
function npcSay(n, text) { if (!n.bubble) { n.bubble = document.createElement('div'); n.bubble.className = 'bubble'; $('dmg').appendChild(n.bubble); } n.bubble.textContent = text; n.bubbleT = 4.5; }
function nearMusician() { const q = NPCS.find(n => n.id === 'qin'); return q && !(LIGHT.night > .5) && Math.hypot(P.pos.x - q.pos.x, P.pos.z - q.pos.z) < 12; }
function shoreNear(fx, fz, tx, tz) { for (let t = 0; t <= 1; t += .005) { const x = lerp(fx, tx, t), z = lerp(fz, tz, t); if (terrainH(x, z) < .35) { const b = Math.max(0, t - .012); return { x: lerp(fx, tx, b), z: lerp(fz, tz, b), face: Math.atan2(tx - fx, tz - fz) }; } } return { x: fx, z: fz, face: 0 }; }

function updateNPCs(dt) {
  const night = LIGHT.night > .5, inPlay = state === 'play';
  for (const n of NPCS) {
    const d = Math.hypot(P.pos.x - n.pos.x, P.pos.z - n.pos.z); const vis = d < 95 || state === 'title' || state === 'titlehelp'; n.c.setVisible(vis);
    const post = (night && n.posts.night) || n.posts.day; const talking = dlg && dlg.npc === n;
    let tx = post.x, tz = post.z;
    if (post.route) { const r = post.route[n.path % post.route.length]; tx = r[0]; tz = r[1]; if (Math.hypot(tx - n.pos.x, tz - n.pos.z) < .6) { n.wait += dt; if (n.wait > (post.pause || 3)) { n.wait = 0; n.path++; } } }
    if (post.circle) { const a = clockT * post.circle.speed + post.circle.off; tx = post.x + Math.cos(a) * post.circle.r; tz = post.z + Math.sin(a) * post.circle.r; }
    const dx = tx - n.pos.x, dz = tz - n.pos.z, dist = Math.hypot(dx, dz); let speed = 0;
    if (dist > .35 && !talking) { speed = post.run ? 4.2 : 1.5; const step = Math.min(dist, speed * dt); n.pos.x += dx / dist * step; n.pos.z += dz / dist * step; n.facing += wrapA(Math.atan2(dx, dz) - n.facing) * Math.min(1, dt * 6); }
    if (inPlay && d < .85 && d > .01) { P.pos.x = n.pos.x + (P.pos.x - n.pos.x) / d * .85; P.pos.z = n.pos.z + (P.pos.z - n.pos.z) / d * .85; }
    n.pos.y = terrainH(n.pos.x, n.pos.z); n.x = n.pos.x; n.z = n.pos.z;
    let want = n.facing; if (talking || (d < 3.5 && speed === 0 && !post.seated)) want = Math.atan2(P.pos.x - n.pos.x, P.pos.z - n.pos.z); else if (speed === 0 && post.face != null) want = post.face;
    n.facing += wrapA(want - n.facing) * Math.min(1, dt * 4);
    n.waveT -= dt; let act = null;
    if (speed === 0 && !talking) act = n.waveT > 0 && !post.seated ? 'wave' : post.act || null;
    for (const k in n.props) n.props[k].visible = (act && PROP_FOR[act] === k) || (k === 'lantern' && post.lantern && act !== 'wave');
    const loopT = act && LOOP[act] ? (clockT * LOOP[act] + n.pos.x * .13) % 1 : 0;
    n.phase += dt * (2 + speed * 1.9); n.vel.set(speed ? dx / dist * speed : 0, 0, speed ? dz / dist * speed : 0);
    if (vis) {
      n.c.root.position.copy(n.pos); n.c.root.rotation.y = n.facing;
      n.c.update(dt, { speed: speed / 6, phase: n.phase, action: act === 'meditate' ? null : act, t: loopT, time: clockT + n.pos.x, vel: n.vel, meditate: act === 'meditate' || (post.seated && speed === 0) });
    }
    // trade effects: forge sparks, flute melody
    if (act === 'hammer' && n.lastLoop < .32 && loopT >= .32 && d < 45) { sparks(n.forge.clone(), 0xffb347, 7); if (d < 18) tone(1800 + Math.random() * 400, .25, 'triangle', .03, .9); }
    if (act === 'flute' && d < 26 && inPlay) { n.noteT = (n.noteT || 0) - dt; if (n.noteT <= 0) { n.noteT = pick([.4, .6, .6, .9, 1.4]); const v = .05 * (1 - d / 26); tone(noteHz(523, pick([0, 1, 2, 3, 4, 5, 7])), n.noteT + .3, 'sine', v, Math.random() < .2 ? 1.06 : null, 0, musicBus); } }
    n.lastLoop = loopT;
    // passing remarks
    n.barkT -= dt;
    if (inPlay && d < 7 && n.barkT <= 0 && !talking && !P.dead) { n.barkT = rand(16, 28); npcSay(n, pick(n.barks(npcCtx()))); if (!post.seated) n.waveT = 1.4; }
    if (n.bubble) { n.bubbleT -= dt; const sp = toScreen(n.pos.clone().add(new V3(0, n.c.height + .5, 0))); const on = n.bubbleT > 0 && sp.vis && inPlay && vis; n.bubble.style.display = on ? 'block' : 'none'; if (on) { n.bubble.style.left = sp.x + 'px'; n.bubble.style.top = sp.y + 'px'; n.bubble.style.opacity = Math.min(1, n.bubbleT); } }
  }
}

/* forge */
const FORGE = { x: 23, z: 151 };
{
  const g = new THREE.Group(); const iron = SM('#2c2c30', .45, .85);
  mk(new THREE.BoxGeometry(.5, .5, .3), MAT.stone, 0, .25, 0, g); mk(new THREE.BoxGeometry(.75, .18, .32), iron, 0, .59, 0, g); mk(new THREE.ConeGeometry(.12, .3, 4), iron, .44, .6, 0, g).rotation.z = -Math.PI / 2;
  mk(new THREE.CylinderGeometry(.55, .45, .7, 12), MAT.stone, -1.4, .35, .2, g);
  const coals = new THREE.Mesh(new THREE.SphereGeometry(.42, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: col('#3a1a10'), emissive: col('#ff5a1a'), emissiveIntensity: 2.4, roughness: 1 })); coals.position.set(-1.4, .68, .2); g.add(coals);
  g.add(tg(new THREE.Mesh(new THREE.SphereGeometry(.7, 10, 8), glowMat(0xff7a2a, .18, 1.5)), -1.4, .9, .2));
  for (let i = 0; i < 4; i++) mk(new THREE.BoxGeometry(.06, .9, .02), SM('#8a8f99', .3, .9), .9 + i * .14, .45, -.5, g).rotation.z = .12;
  placeGroup(g, FORGE.x, FORGE.z, -Math.PI / 2); addCollider(FORGE.x, FORGE.z, .6); addCollider(FORGE.x, FORGE.z - 1.4, .6);
}
const GU_SPOT = shoreNear(SHRINES[1].x + 4, SHRINES[1].z + 6, LOC.lake.x, LOC.lake.z);

/* ---------------- the villagers ---------------- */
const TIPS = ['Deflect (V) the instant a blow lands. A perfect deflect cracks a foe\'s posture; a broken foe takes a Fatal Blow.', 'Meditate (C) beside a spirit spring and your cultivation runs five times faster.', 'When your foundation brims, sit and press B. Heaven will test you with lightning. Keep moving.', 'Before a Lotus Shrine\'s mirror you may change your face and attire. Vanity is a small vice.', 'Tap Shift to roll through a strike. Hold it to run on the wind, even across water.'];
addVillager({ id: 'mo', name: 'Elder Mo', title: 'Village Head', look: { frame: .1, build: .2, hair: 'topknot', hairColor: '#e8e6ea', headwear: 'crown', outfit: 'hermit', c1: '#8c7a63', c2: '#e8e2d6', c3: '#4a3a2a', sash: '#2f6f5f', cape: 'none', facial: 'mustache', skin: '#e6b38c', eyeShape: 'almond', brow: 'straight', browThick: .8 }, opts: { beard: true },
  posts: { day: { x: -17, z: 143, face: 1.2, act: 'read' }, night: { x: -19, z: 133, face: Math.PI, seated: true } },
  barks: c => c.night ? ['The stars are sharp tonight.', 'Mm. Breathe with the night, young one.'] : c.seals ? ['The village talks of nothing but you.', 'Do not let the praise go to your dantian.'] : ['Ah, the young cultivator.', 'Have you spoken with Lin Xue? She worries about everyone.'],
  talk() { const m = npcMem('mo'), c = npcCtx(); m.talks++;
    if (!S.talked) return ['Ah, young one. Your spiritual root has finally awakened. I felt it from across the village.', 'Grave news. Three Calamity Beasts have broken their seals: the Crimson Fox Empress in the western maples, the Thunder Ape King in the eastern bamboo sea, and the Frost Serpent Lord in the northern peaks.', 'Each guards a Heaven Seal. Gather all three and the barrier on Mount Tianque will open, where the Fallen Immortal Yan Wuji plots to devour the realm.', TIPS[1], TIPS[0], 'Our village is small but not useless. Ouyang can temper your blade, Lin Xue knows every herb, and old Gu by the lake knows every rumour. Now go.'];
    if (c.immortal) return ['The sky itself bowed when Yan Wuji fell. I have lived ninety winters and never felt Heaven so quiet.', 'You need not call me Elder anymore. Though I suspect you will anyway.'];
    if (c.seals === 3) return ['All three seals. The barrier on Mount Tianque will open to you now.', 'Yan Wuji was my senior brother once, before his hunger for Heaven hollowed him out. End it cleanly, if you can.'];
    if (c.seals) return [`${c.seals} seal${c.seals > 1 ? 's' : ''} already. Word travels fast in a village this small; Lin Xue has told everyone twice.`, pick(['The beasts that remain will have felt their kin fall. Expect them to be wary.', 'You fight well. Now learn to rest well. A tired sword is a dull one.'])];
    if (c.night) return ['Still awake? The night\'s qi is thin but quiet. Good for meditation, poor for sleep.', pick(TIPS)];
    return [pick(['Back so soon? Then a lesson.', 'Listen well; I only repeat myself four or five times.']), pick(TIPS)]; },
  onEnd() { if (!S.talked) { S.talked = true; writeSave(); logMsg('Quest: Gather the three Heaven Seals.'); } } });

addVillager({ id: 'lin', name: 'Lin Xue', title: 'Herbalist', look: PRESETS[5][1],
  posts: { day: { x: 8.5, z: 161, face: -Math.PI / 2, act: 'stir' }, night: { x: 18, z: 201.5, face: Math.PI, lantern: true } },
  barks: c => c.rain ? ['Rain! Good for herbs, bad for my knees.', 'Come in out of the wet!'] : c.night ? ['Shh, the herbs are sleeping.', 'Off to bed soon...'] : ['Herbs! Fresh herbs! Well, mostly fresh.', 'You look pale. Eat something.', 'Have you seen any glowing herbs?'],
  talk() { const m = npcMem('lin'); m.talks++;
    if (m.q === null) return ['Oh! You are the one Elder Mo keeps sighing about. I am Lin Xue. I keep the herb stall.', { t: 'Frost withered my spirit herbs last week. Could you bring me three of the glowing ones from the wilds?', choices: [
      { label: 'I will gather them', fn: () => { m.q = 'active'; m.n = 0; logMsg('Favour: gather 3 spirit herbs for Lin Xue (0/3).'); return ['Wonderful! They glow at the tip: violet, pink, jade or gold. Any colour will do.']; } },
      { label: 'Not now', fn: () => ['Of course. My stall is here whenever you change your mind.'] }] }];
    if (m.q === 'active') { if (m.n >= 3) { m.q = 'done'; S.stones += 300; gainCult(60); P.gourd = Math.min(S.gourdMax, P.gourd + 1); writeSave(); SFX.chime(); return ['Three, and so fresh! Here, take these stones, and drink this spirit dew. It warms the meridians.', '(+300 spirit stones, +60 cultivation, one gourd draught restored)']; } return [`${m.n} of 3 so far. They glow brightest at dusk, so look for the light.`]; }
    const c = npcCtx(); if (c.rain) return ['Rain makes the herbs drink deep. Tomorrow\'s harvest will be lovely.'];
    return [pick(['They say the floating isles hold crystals of pure qi. If only I could ride a sword like the old masters...', 'Watch the beasts closely. They glow red just before they strike.', `You have felled ${S.kills} foes? Goodness. Do you wash your hands afterwards?`, 'The Sword Tomb hums at night. I can hear it from my window.'])]; } });

addVillager({ id: 'tie', name: 'Captain Tie', title: 'Gate Watch', look: PRESETS[4][1],
  posts: { day: { route: [[-6, 120], [6, 120], [6, 127], [-6, 127]], pause: 4 }, night: { x: 3, z: 203, face: Math.PI, lantern: true } },
  barks: c => c.night ? ['Halt! Oh. It is you.', 'Quiet night. Too quiet.'] : ['Keep your guard up.', 'Shoulders back, cultivator!', S.deflects > 10 ? 'Those deflects are getting sharp.' : 'Practise your deflects!'],
  talk() { const m = npcMem('tie'); m.talks++; const lines = [];
    if (m.talks === 1) lines.push('Captain Tie, gate watch. Thirty years with a spear, and nothing has come through this gate that I did not allow.');
    if (S.deflects >= 25) lines.push(`${S.deflects} clean deflections. I could not teach you anything more if I tried. Which I will not.`);
    else if (S.deflects >= 5) lines.push(`${S.deflects} clean deflections. Better. Now do it against something with nine tails.`);
    else lines.push('Timing is everything. Deflect (V) just as the blow lands, not a breath before.');
    lines.push(pick(['Lock on with T or middle mouse. A heavy blow crushes posture faster than a light one.', 'When the gold bar under a foe\'s health fills, they are open. Strike then for a Fatal Blow.', 'Roll (tap Shift) through an attack and it cannot touch you.']));
    return lines; } });

addVillager({ id: 'ouyang', name: 'Ouyang', title: 'Blacksmith', look: { frame: 0, build: 1, height: 1.03, skin: '#bd835c', faceW: .8, jaw: .9, eyeShape: 'round', brow: 'sword', browThick: .9, facial: 'stubble', hair: 'topknot', hairColor: '#2a1c15', bangs: 'none', headwear: 'headband', outfit: 'monk', c1: '#5a3d2a', c2: '#3a2a20', c3: '#8f6b47', sash: '#2a1e18', cape: 'none', pendant: false, gourd: false },
  posts: { day: { x: FORGE.x - .9, z: FORGE.z, face: Math.PI / 2, act: 'hammer' }, night: { x: FORGE.x - 2, z: FORGE.z + 2.2, face: -Math.PI / 2, seated: true } },
  barks: c => c.night ? ['Coals stay warm all night.', 'Even a smith must rest.'] : ['Mind the sparks!', 'Your blade could use a temper.', 'Hah! Good steel sings.'],
  talk() { const m = npcMem('ouyang'); m.talks++; const lvl = S.blade || 0, cost = Math.round(180 * Math.pow(lvl + 1, 1.6));
    const intro = m.talks === 1 ? 'Ouyang. I fix ploughs and I forge blades, and I am better at the second.' : pick(['Back again? Let me see that edge.', 'The forge is hot. What do you need?']);
    if (lvl >= 5) return [intro, 'Your blade is as fine as my hammer can make it. Any finer and it would need a heavenly forge.'];
    return [intro, { t: `I can fold qi-steel into your ${W().name}. Temper ${lvl + 1} of 5 costs ${cost} spirit stones and adds 6% damage. You carry ${S.stones}.`, choices: [
      { label: `Temper (${cost} stones)`, fn: () => { if (S.stones < cost) return ['Hah, your purse is lighter than your blade. Come back with more stones.']; S.stones -= cost; S.blade = lvl + 1; SFX.clang(); sparks(new V3(FORGE.x, terrainH(FORGE.x, FORGE.z) + .8, FORGE.z), 0xffb347, 24); writeSave(); return [`Done. Temper ${S.blade}. Feel the weight? That is intent, not iron.`]; } },
      { label: 'Maybe later', fn: () => ['The forge is always hot.'] }] }]; } });
const _ou = NPCS[NPCS.length - 1]; _ou.forge = new V3(FORGE.x, terrainH(FORGE.x, FORGE.z) + .75, FORGE.z);

addVillager({ id: 'gu', name: 'Old Gu', title: 'Fisherman', look: { frame: .05, build: .3, height: .96, skin: '#9a6747', faceW: .6, eyeShape: 'almond', brow: 'straight', facial: 'goatee', hair: 'bun', hairColor: '#cfc6bb', bangs: 'none', headwear: 'douli', outfit: 'hermit', c1: '#4a5a4a', c2: '#c9c0a8', c3: '#3a3020', sash: '#3a3020', cape: 'shawl', capeColor: '#8f7a52', pendant: false, gourd: true },
  posts: { day: { x: GU_SPOT.x, z: GU_SPOT.z, face: GU_SPOT.face, act: 'fish' }, night: { x: GU_SPOT.x, z: GU_SPOT.z, face: GU_SPOT.face, act: 'fish', lantern: true } },
  barks: c => c.rain ? ['Fish bite best in the rain. So do I.', 'Ahh, rain on the lake. Beautiful.'] : ['Shh. You will scare the carp.', 'Nothing biting today.', 'The lake remembers everything.'],
  talk() { const m = npcMem('gu'); m.talks++;
    if (m.q === null) return ['Eh? A visitor. Sit, sit. Not there, that is where the eel sleeps.', { t: 'Wolves have been stealing my catch along the lake road. Thin out five of them and I will tell you a secret the old cultivators left behind.', choices: [
      { label: 'Consider it done', fn: () => { m.q = 'active'; m.n = 0; logMsg('Favour: defeat 5 wolves for Old Gu (0/5).'); return ['Hah! Mind their teeth. And their friends\' teeth.']; } },
      { label: 'I am busy', fn: () => ['Busy, busy. The fish are never busy.'] }] }];
    if (m.q === 'active') { if (m.n >= 5) { m.q = 'done'; S.stones += 400; gainCult(80); writeSave(); SFX.chime(); return ['Five! My catch thanks you, and so does my belly.', 'The secret: the old cultivators hid qi crystals on the floating isles. Ride your sword up there once you reach Core Formation. They are worth more than any fish.', '(+400 spirit stones, +80 cultivation)']; } return [`${m.n} of 5 wolves. The lake road and the hills west of the village are thick with them.`]; }
    const c = npcCtx();
    return [c.night ? 'The moon on the water. At my age, you learn to look at things twice.' : pick(['The serpent in the north once drank from this lake. Before it grew greedy.', 'The lake was a crater, they say, from when an immortal fell. I do not believe it. Mostly.', `They say a cultivator called ${S.look.name} is clearing the roads. That wouldn't be you, would it?`])]; } });

addVillager({ id: 'bai', name: 'Wanderer Bai', title: 'Swordsman Without a Sect', look: { frame: .5, hair: 'long', hairColor: '#4a2f1f', headwear: 'douli', outfit: 'swordsman', c1: '#3a3a3f', c2: '#d9d2c0', cape: 'cape', capeColor: '#3a3a3f' },
  posts: { day: { x: 14, z: -66, face: -Math.PI / 2 }, night: { x: 12, z: -56, face: -2, act: 'flute', seated: true } },
  barks: c => c.night ? ['...'] : ['The road is long.', 'Have you been to the Sword Tomb?', 'Every blade has a voice.'],
  talk() { npcMem('bai').talks++; const c = npcCtx();
    if (!S.tomb) return ['I have walked these roads for thirty years. The Sword Tomb lies north-east of here.', 'Commune with the great blade and your own sword will sing.'];
    if (c.night) return ['You hear the flute? I learned it from a woman who sits by the spring west of the village. She plays better than I do.'];
    return [pick(['Your blade sings now. I can hear it from here.', 'Snow falls on Frostveil even in summer. Dress warmly, or cultivate harder.', 'Rain makes the stones slick and the spirits restless.'])]; } });

addVillager({ id: 'qin', name: 'Qin Yue', title: 'Flute Player', look: { frame: .9, height: .97, build: .15, skin: '#f7e0cc', eyeShape: 'almond', eyeSize: .6, eyeColor: '#3f8f6a', brow: 'thin', lip: '#c9707a', mark: 'tear', markColor: '#2f6f5f', hair: 'halfup', hairColor: '#2a1c15', hairLen: .9, bangs: 'center', headwear: 'pin', outfit: 'dancer', c1: '#9fb8c8', c2: '#f5f3ee', c3: '#2f6f5f', sash: '#2f6f5f', pattern: 'wave', cape: 'silk', capeColor: '#f5f3ee', pendant: true },
  posts: { day: { x: SPRINGS[0].x + 5.5, z: SPRINGS[0].z - 5, face: -.8, act: 'flute', seated: true }, night: { x: -8, z: 176, face: Math.PI / 2, act: 'flute', seated: true } },
  barks: c => ['...', 'Listen to the water.'],
  talk() { const m = npcMem('qin'); m.talks++;
    if (m.talks === 1) return ['(She finishes the phrase before lowering the flute.)', 'I play for the spring. The qi here likes music. Meditate near me while I play and you will feel it gather faster.'];
    return [pick(['This piece is called "Wind Over Bamboo". My teacher wrote it. My teacher was the wind.', 'Sit with me a while. Cultivation is not a race.', 'At night I play for the village. By day, for the spring.'])]; } });

for (const [i, nm] of [[0, 'Ah Bao'], [1, 'Xiao Mei']]) addVillager({ id: 'kid' + i, name: nm, title: 'Village Child', opts: { scale: .62 },
  look: i ? { frame: 1, head: 1.1, build: .1, hair: 'twintails', hairColor: '#2a1c15', bangs: 'straight', headwear: 'none', outfit: 'dancer', c1: '#e8a03a', c2: '#f5f3ee', cape: 'none', pendant: false, gourd: false, eyeShape: 'round', eyeSize: .9 } : { frame: .3, head: 1.1, build: .1, hair: 'topknot', hairColor: '#141112', bangs: 'straight', headwear: 'none', outfit: 'assassin', c1: '#2d4f73', c2: '#e8e2d6', cape: 'scarf', capeColor: '#a3283a', pendant: false, gourd: false, eyeShape: 'round', eyeSize: .9 },
  posts: { day: { x: 2, z: 166, circle: { r: 5 + i, speed: .55, off: i * 2.4 }, run: true }, night: { x: -14 + i, z: 192.5, face: Math.PI } },
  barks: c => i ? ['Bao, wait for me!', 'Are you a real immortal?', 'Teach me to fly!'] : ['You can\'t catch me!', 'I\'m going to be a cultivator too!', 'Hiyaa! Sword Rain!'],
  talk() { npcMem('kid' + i).talks++; return [i ? pick(['Is it true you fought a giant fox? Was it fluffy?', 'Mama says I have to be a herbalist. I want to be a swordswoman.']) : pick(['When I grow up I\'ll have a sword as big as the Sword Tomb!', 'Watch! Hiyaa! ...that was a Thunder Palm. You couldn\'t see it because it was too fast.'])]; } });
