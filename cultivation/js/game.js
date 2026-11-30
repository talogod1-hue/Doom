'use strict';
/* Gameplay: save data, player, weapons, combat (deflect/posture), enemies and bosses, cultivation, effects. */

const REALMS = ['Qi Condensation', 'Foundation Establishment', 'Core Formation', 'Nascent Soul', 'Soul Transformation', 'True Immortal'];
const REALM_NEED = [100, 260, 600, 1200, 99999];
const REALM_MULT = [1, 1.45, 2, 2.7, 3.6, 5];
const SAVE_KEY = 'azure-dao-save-v2', OLD_SAVE_KEY = 'azure-dao-save-v1';
function freshSave() { return { realm: 0, cult: 0, stats: { vit: 1, spi: 1, str: 1, end: 1 }, stones: 0, bosses: {}, shrines: { village: true }, lastShrine: 'village', talked: false, crystals: {}, gourdMax: 3, lost: null, day: .36, look: makeLook(), npc: {}, blade: 0, tomb: false, created: false, kills: 0, deflects: 0, deaths: 0, playTime: 0 }; }
let S = freshSave();
function loadSave() {
  try {
    let r = localStorage.getItem(SAVE_KEY);
    if (r) { const o = Object.assign(freshSave(), JSON.parse(r)); o.look = makeLook(o.look); return o; }
    r = localStorage.getItem(OLD_SAVE_KEY);
    if (r) { const o = Object.assign(freshSave(), JSON.parse(r)); o.look = makeLook(); o.created = false; return o; }
  } catch (e) { } return null;
}
function writeSave() { try { S.day = dayT; localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { } }

/* ---------------- weapons ---------------- */
const WEAPONS = {
  jian: { name: 'Jian', desc: 'Balanced straight sword. Swift thrusts and clean cuts.', combo: 3, speed: 1, dmg: [1, 1.05, 1.5], heavy: 2.5, reach: [3, 3, 3.4], arc: [1.35, 1.35, .8], lunge: [4, 4, 7], slash: ['h', 'h2', 't'], posture: 1 },
  saber: { name: 'Dao', desc: 'Heavy curved saber. Slow, wide, crushing posture.', combo: 3, speed: .82, dmg: [1.3, 1.3, 1.8], heavy: 3.1, reach: [3.2, 3.2, 3.6], arc: [1.6, 1.6, 3.2], lunge: [3, 3, 2], slash: ['d', 'd2', 'spin'], posture: 1.45 },
  spear: { name: 'Spear', desc: 'Longest reach. Piercing thrusts and a sweeping arc.', combo: 3, speed: .95, dmg: [1.05, 1.05, 1.45], heavy: 2.7, reach: [4.6, 4.6, 4.2], arc: [.7, .7, 1.9], lunge: [5, 5, 3], slash: ['t', 't', 'h'], posture: 1.1 },
  twin: { name: 'Twin Blades', desc: 'Two short swords. Relentless four-strike flurries.', combo: 4, speed: 1.35, dmg: [.72, .72, .8, 1.25], heavy: 2.1, reach: [2.7, 2.7, 2.9, 2.9], arc: [1.4, 1.4, .9, 1.6], lunge: [3, 3, 5, 4], slash: ['h', 'h2', 't', 'x'], posture: .8 }
};
const W = () => WEAPONS[S.look.weapon] || WEAPONS.jian;
function actDef(name) {
  const w = W();
  if (name.startsWith('light')) { const i = +name.slice(5) - 1; return { dur: (i === w.combo - 1 ? .62 : .46) / w.speed, hit: .5, dmg: w.dmg[i], sta: 12, reach: w.reach[i], arc: w.arc[i], lunge: w.lunge[i], slash: w.slash[i], posture: w.posture }; }
  if (name === 'heavy') return { dur: (S.look.weapon === 'twin' ? 1 : .9) / w.speed, hit: S.look.weapon === 'twin' ? .5 : .58, multi: S.look.weapon === 'twin' || S.look.weapon === 'saber' ? 0 : 0, dmg: w.heavy, sta: 26, reach: w.reach[0] + .4, arc: S.look.weapon === 'twin' ? 3.2 : 1.6, lunge: S.look.weapon === 'spear' ? 9 : 6, slash: S.look.weapon === 'twin' ? 'spin' : S.look.weapon === 'spear' ? 't' : 'v', posture: w.posture * 2.2 };
  return { dodge: { dur: .55, sta: 17 }, drink: { dur: .95 }, cast: { dur: .45 }, palm: { dur: .7 }, rain: { dur: .9 }, hurt: { dur: .4 }, parry: { dur: .5, sta: 6 } }[name];
}

/* ---------------- player ---------------- */
let PC = null;
function buildPlayer() {
  if (PC) { PC.removeFrom(scene); PC.dispose(); }
  PC = buildCharacter(S.look, { drawn: false }); PC.addTo(scene); patchAllFog(PC.root); for (const r of PC.ribbons) patchFog(r.mesh.material); PC.root.position.copy(P.pos);
  const a = AURA_COLORS[S.look.aura] || 0x7fd8ff; auraCol.setHex(a);
  for (const w of [PC.weaponR, PC.weaponL]) if (w) { w.userData.metal.emissive = col('#000000'); }
}
const auraCol = new THREE.Color(0x7fd8ff);
const flySword = (() => { const g = new THREE.Group(); const m = new THREE.Mesh(bladeGeo(2.8, .32, 0), new THREE.MeshStandardMaterial({ color: col('#d8e4ee'), metalness: .95, roughness: .2, emissive: col('#2a6fa0'), emissiveIntensity: .4 })); m.rotation.z = Math.PI / 2; m.position.z = -1.2; g.add(m); g.add(tg(new THREE.Mesh(new THREE.BoxGeometry(.9, .1, .15), MAT.gold), 0, 0, -1.25)); const tr = new THREE.Mesh(new THREE.PlaneGeometry(.25, 6), glowMat(0x7fe9ff, .35, 2)); tr.rotation.x = -Math.PI / 2; tr.position.z = -4.3; g.add(tr); g.visible = false; scene.add(g); return g; })();
const P = { pos: new V3(0, 0, 236), vel: new V3(), vy: 0, onGround: true, jumps: 0, facing: Math.PI, hp: 100, qi: 50, sta: 100, staDelay: 0,
  action: null, actT: 0, actDur: 0, hitDone: false, queued: false, combo: 0, iframes: 0, dead: false, deadT: 0, meditating: false, flying: false, gliding: false, lock: null, gourd: 3,
  phase: 0, moveAmt: 0, sprinting: false, drinkHealed: false, airT: 0, onWater: false, parryT: 0, combatT: 0, lastStep: 0, A: null };
function maxHP() { return 100 + S.stats.vit * 22 + S.realm * 70; }
function maxQi() { return 50 + S.stats.spi * 16 + S.realm * 40; }
function maxSta() { return 80 + S.stats.end * 10 + S.realm * 12; }
function dmgMult() { return (1 + S.stats.str * .12) * REALM_MULT[S.realm] * (S.tomb ? 1.1 : 1) * (1 + (S.blade || 0) * .06); }
function baseDmg() { return 18 * dmgMult(); }

/* ---------------- enemies ---------------- */
function regionLook(x, z, seed) {
  const b = biome(x, z); const r = lcg(seed); const p = a => a[Math.floor(r() * a.length)];
  const pal = b.north > .5 ? ['#dfe8ef', '#9fb8c8', '#3a4a6a'] : b.west > .5 ? ['#7a1f2b', '#3a1a1a', '#c96b4f'] : b.east > .5 ? ['#2f5d4a', '#4a5a3a', '#1f2a20'] : ['#3a3a3f', '#5a4a3a', '#2a2a30'];
  return makeLook({ frame: r() < .3 ? .8 : r() * .3, build: .3 + r() * .6, height: .95 + r() * .1, skin: p(PAL.skin.slice(1, 6)), eyeShape: 'sharp', brow: 'sword', browThick: .7, eyeColor: '#2b1d14',
    hair: p(['ponytail', 'topknot', 'wild', 'bun', 'short']), hairColor: p(['#141112', '#2a1c15', '#4a2f1f']), bangs: p(['side', 'none']), headwear: p(['none', 'headband', 'douli', 'none', 'hood']),
    outfit: p(['assassin', 'swordsman', 'guard', 'hermit']), c1: pal[0], c2: pal[1], c3: '#8f6b47', sash: pal[2], pattern: p(['plain', 'lattice', 'plain']), cape: p(['none', 'none', 'scarf', 'cape']), capeColor: pal[2], pendant: false, gourd: false,
    weapon: p(['jian', 'saber', 'spear', 'saber']), blade: '#a9b0b8', tassel: pal[2], sheath: 'back', facial: r() < .3 ? 'stubble' : 'none' });
}
const EDEF = {
  wolf: { name: 'Spirit Wolf', hp: 60, dmg: 10, speed: 7.5, aggro: 24, radius: .8, height: 1.5, stones: 16, cult: 6, posture: 55, build: () => makeWolf('#5d6270', '#7ff3ff', 1), attacks: [{ type: 'melee', range: 2.4, windup: .55, recover: .7, dmg: 1, lunge: 7, w: 1 }] },
  fox: { name: 'Ember Fox Spirit', hp: 70, dmg: 12, speed: 8.5, aggro: 24, radius: .8, height: 1.5, stones: 20, cult: 8, posture: 55, build: () => makeWolf('#a8461c', '#ffe066', 3, .9), attacks: [{ type: 'melee', range: 2.4, windup: .5, recover: .6, dmg: 1, lunge: 8, w: 2 }, { type: 'proj', range: 16, windup: .7, recover: .9, dmg: .8, count: 1, spread: 0, speed: 18, color: 0xff7a3d, w: 1 }] },
  frostwolf: { name: 'Frostfang Wolf', hp: 90, dmg: 14, speed: 8, aggro: 26, radius: .9, height: 1.6, stones: 24, cult: 10, posture: 70, build: () => makeWolf('#b9c4cf', '#3cc8ff', 1, 1.15), attacks: [{ type: 'melee', range: 2.6, windup: .55, recover: .6, dmg: 1, lunge: 8, w: 1 }] },
  bandit: { name: 'Rogue Cultivator', hp: 110, dmg: 14, speed: 5.5, aggro: 22, radius: .6, height: 1.9, stones: 30, cult: 12, posture: 80, human: true, attacks: [{ type: 'melee', range: 2.8, windup: .6, recover: .6, dmg: 1, lunge: 5, w: 3 }, { type: 'proj', range: 18, windup: .8, recover: .9, dmg: .9, count: 1, spread: 0, speed: 22, color: 0xb06dff, w: 1 }] },
  golem: { name: 'Stone Sentinel', hp: 300, dmg: 24, speed: 3.4, aggro: 20, radius: 1.5, height: 4.2, stones: 70, cult: 25, posture: 220, build: makeGolem, attacks: [{ type: 'melee', range: 3.8, windup: .95, recover: 1, dmg: 1, lunge: 3, w: 2 }, { type: 'aoe', range: 5, windup: 1.2, recover: 1.2, dmg: 1.3, radius: 6, center: 'self', w: 1 }] },
  foxboss: { boss: true, id: 'fox', name: 'Huli Jing, the Crimson Fox Empress', hp: 950, dmg: 22, speed: 7.5, aggro: 30, radius: 1.1, height: 2.9, stones: 900, cult: 250, posture: 420,
    build: () => buildCharacter(makeLook({ frame: 1, height: 1.02, build: .2, skin: '#f7e0cc', eyeShape: 'phoenix', eyeSize: .7, eyeColor: '#b0862a', brow: 'arched', lip: '#9b2b3a', mark: 'flame', markColor: '#c0392b', shadow: .7, shadowColor: '#a3283a', hair: 'long', hairColor: '#ecebf2', hairLen: 1, bangs: 'center', headwear: 'circlet', outfit: 'dancer', c1: '#a3283a', c2: '#f5f3ee', c3: '#e9c46a', sash: '#151418', pattern: 'lotus', cape: 'silk', capeColor: '#e05a3a', weapon: 'jian', blade: '#ffb08a', tassel: '#e9c46a' }), { ears: true, tails: 9, scale: 1.5, drawn: true }),
    attacks: [{ type: 'melee', range: 3.8, windup: .55, recover: .55, dmg: 1, lunge: 6, w: 3 }, { type: 'dash', range: 18, windup: .6, active: .45, recover: .7, dmg: 1.2, speed: 36, w: 2 }, { type: 'proj', range: 28, windup: .7, recover: .8, dmg: .75, count: 5, spread: .9, speed: 20, color: 0xff6a3d, w: 2 }, { type: 'aoe', range: 8, windup: 1, recover: .9, dmg: 1.4, radius: 7.5, center: 'self', w: 2, phase: 2 }, { type: 'rain', range: 30, windup: .8, recover: 1.2, dmg: 1, count: 6, radius: 3, fx: 'fire', w: 1, phase: 2 }] },
  apeboss: { boss: true, id: 'ape', name: 'Lei Hou, the Thunder Ape King', hp: 1350, dmg: 28, speed: 6.5, aggro: 30, radius: 1.7, height: 4.4, stones: 1300, cult: 320, posture: 560,
    build: () => buildCharacter(makeLook({ frame: 0, build: 1, height: 1, head: .92, skin: '#7a5a42', faceW: .9, jaw: 1, eyeShape: 'round', eyeColor: '#e9c46a', brow: 'sword', browThick: 1, facial: 'goatee', hair: 'wild', hairColor: '#6b4226', hairLen: .8, bangs: 'none', headwear: 'crown', outfit: 'monk', c1: '#4a3020', c2: '#6b4a2a', c3: '#e9c46a', sash: '#3cc8d8', cape: 'shawl', capeColor: '#6b4226', pendant: false, gourd: true }), { scale: 2.4, noWeapon: true, beard: true }),
    attacks: [{ type: 'melee', range: 5, windup: .75, recover: .7, dmg: 1, lunge: 5, w: 3 }, { type: 'leap', range: 26, windup: .6, active: .8, recover: 1, dmg: 1.3, radius: 6.5, w: 2 }, { type: 'aoe', range: 7, windup: 1.1, recover: 1, dmg: 1.3, radius: 7.5, center: 'self', w: 2 }, { type: 'rain', range: 30, windup: .7, recover: 1.2, dmg: 1.1, count: 7, radius: 3.2, fx: 'thunder', w: 2, phase: 2 }] },
  serpentboss: { boss: true, id: 'serpent', name: 'Bing Long, the Frost Serpent Lord', hp: 1900, dmg: 32, speed: 8, aggro: 34, radius: 2.2, height: 4, stones: 1800, cult: 420, posture: 700, build: makeSerpent,
    attacks: [{ type: 'melee', range: 5.5, windup: .7, recover: .7, dmg: 1.1, lunge: 10, w: 3 }, { type: 'proj', range: 30, windup: .9, recover: .9, dmg: .7, count: 7, spread: .7, speed: 24, color: 0x9fe8ff, w: 2 }, { type: 'aoe', range: 9, windup: 1.1, recover: 1, dmg: 1.3, radius: 9, center: 'self', w: 2 }, { type: 'rain', range: 32, windup: .7, recover: 1.2, dmg: 1.1, count: 8, radius: 3, fx: 'ice', w: 2, phase: 2 }, { type: 'dash', range: 22, windup: .8, active: .6, recover: 1, dmg: 1.3, speed: 30, w: 1, phase: 2 }] },
  immortalboss: { boss: true, id: 'immortal', name: 'Yan Wuji, the Fallen Immortal', hp: 3300, dmg: 40, speed: 8.5, aggro: 30, radius: 1, height: 2.6, stones: 5000, cult: 0, posture: 800,
    build: () => buildCharacter(makeLook({ frame: .2, height: 1.05, build: .4, skin: '#f3d6c8', eyeShape: 'sharp', eyeColor: '#7a5acf', brow: 'sword', mark: 'flame', markColor: '#7a5acf', shadow: .5, shadowColor: '#5a3a6a', hair: 'long', hairColor: '#ecebf2', hairLen: 1, bangs: 'center', headwear: 'crown', outfit: 'scholar', c1: '#2a1d3d', c2: '#15101f', c3: '#e9c46a', sash: '#a07aff', pattern: 'cloud', cape: 'silk', capeColor: '#a07aff', weapon: 'jian', blade: '#d0b0ff', tassel: '#a07aff' }), { scale: 1.35, halo: true, drawn: true }),
    attacks: [{ type: 'melee', range: 3.6, windup: .45, recover: .45, dmg: 1, lunge: 8, w: 3 }, { type: 'dash', range: 20, windup: .5, active: .4, recover: .6, dmg: 1.1, speed: 42, w: 2 }, { type: 'proj', range: 30, windup: .7, recover: .7, dmg: .6, count: 6, spread: 1.6, speed: 16, homing: 2.4, color: 0xc59aff, w: 2 }, { type: 'rain', range: 30, windup: .6, recover: 1, dmg: 1, count: 10, radius: 3, fx: 'sword', w: 2 }, { type: 'aoe', range: 9, windup: 1, recover: .8, dmg: 1.4, radius: 9, center: 'self', w: 2, phase: 2 }] }
};
const CAMPS = [{ x: 60, z: 60, t: 'wolf', n: 3 }, { x: -90, z: 80, t: 'wolf', n: 2 }, { x: 130, z: -10, t: 'wolf', n: 3 }, { x: -60, z: -10, t: 'bandit', n: 2 }, { x: 90, z: 240, t: 'wolf', n: 2 },
  { x: -190, z: 370, t: 'bandit', n: 3 }, { x: -340, z: 220, t: 'wolf', n: 3 }, { x: -110, z: 290, t: 'bandit', n: 2 },
  { x: -260, z: -50, t: 'fox', n: 3 }, { x: -370, z: 120, t: 'bandit', n: 3 }, { x: -500, z: -140, t: 'golem', n: 1 }, { x: -230, z: 110, t: 'fox', n: 2 }, { x: -480, z: 140, t: 'fox', n: 3 },
  { x: 260, z: 20, t: 'bandit', n: 3 }, { x: 370, z: 230, t: 'wolf', n: 3 }, { x: 520, z: -70, t: 'golem', n: 1 }, { x: 220, z: 200, t: 'bandit', n: 2 }, { x: 500, z: 180, t: 'bandit', n: 3 },
  { x: -80, z: -250, t: 'frostwolf', n: 3 }, { x: 160, z: -250, t: 'bandit', n: 3 }, { x: -110, z: -420, t: 'golem', n: 1 }, { x: 190, z: -440, t: 'frostwolf', n: 3 }, { x: -20, z: -410, t: 'golem', n: 1 }, { x: -200, z: -180, t: 'frostwolf', n: 2 }, { x: 230, z: -220, t: 'bandit', n: 2 }];
const enemies = [];
let immortalSwords = null;
function spawnEnemy(type, x, z, lvl, seed) {
  const d = EDEF[type]; const model = d.human ? buildCharacter(regionLook(x, z, seed), { drawn: true }) : d.build(); model.addTo(scene);
  const e = { type, d, model, boss: !!d.boss, pos: new V3(x, terrainH(x, z), z), home: new V3(x, 0, z), facing: Math.random() * 6.28, lvl,
    maxHp: Math.round(d.hp * (d.boss ? 1 : Math.pow(lvl, 1.35))), dmg: d.dmg * (d.boss ? 1 : lvl), speed: d.speed, state: 'idle', stT: 0, atk: null, atkCd: 1, flash: 0,
    posture: 0, maxPosture: d.posture * (d.boss ? 1 : Math.pow(lvl, .8)), postureT: 0, dead: false, deadT: 0, wander: new V3(x, 0, z), wanderT: 0, phase: 1, moveAmt: 0, animPhase: Math.random() * 6,
    hitOnce: false, ind: null, leapFrom: null, leapTo: null, knock: new V3(), showBar: 0, aggroed: false, atkT: 0, vel: new V3(), height: (d.boss && model.height ? model.height : d.height) };
  e.hp = e.maxHp; if (model.kind === 'serpent') model.segs.forEach((s, i) => s.position.set(x, e.pos.y + 1.5, z - i * 1.6));
  enemies.push(e); return e;
}
function populate() {
  if (!enemies.length) {
    let seed = 1;
    for (const c of CAMPS) { const lvl = 1 + Math.hypot(c.x - LOC.village.x, c.z - LOC.village.z) / 220; for (let i = 0; i < c.n; i++) { const a = i / c.n * 6.28, r = c.n > 1 ? 5 : 0; spawnEnemy(c.t, c.x + Math.cos(a) * r, c.z + Math.sin(a) * r, lvl, seed++); } }
    for (const [t, l] of [['foxboss', LOC.fox], ['apeboss', LOC.ape], ['serpentboss', LOC.serpent], ['immortalboss', LOC.summit]]) spawnEnemy(t, l.x, l.z, 1, seed++);
    immortalSwords = []; const im = enemies.find(e => e.d.id === 'immortal');
    for (let i = 0; i < 6; i++) { const w = makeWeapon('jian', makeLook({ blade: '#d0b0ff', tassel: '#a07aff' }), 1.6); w.traverse(o => { if (o.isMesh) o.castShadow = true; }); scene.add(w); immortalSwords.push(w); }
    im.swords = immortalSwords;
  }
  for (const b of ebars.values()) b.remove(); ebars.clear();
  for (const s of strikes.slice()) if (s.owner !== 'trib') { removeInd(s.ind); strikes.splice(strikes.indexOf(s), 1); }
  for (const pr of projs) scene.remove(pr.mesh); projs.length = 0;
  for (const e of enemies) {
    if (e.ind) { removeInd(e.ind); e.ind = null; }
    const gone = e.boss && S.bosses[e.d.id];
    e.removed = gone; e.dead = gone; e.state = gone ? 'dead' : 'idle'; e.deadT = 99; e.hp = e.maxHp; e.posture = 0; e.phase = 1; e.speed = e.d.speed; e.aggroed = false; e.atkCd = 1;
    e.pos.set(e.home.x, terrainH(e.home.x, e.home.z), e.home.z); e.knock.set(0, 0, 0);
    if (e.model.kind !== 'serpent') { e.model.root.rotation.set(0, 0, 0); e.model.root.position.copy(e.pos); }
    else e.model.segs.forEach((s, i) => s.position.set(e.pos.x, e.pos.y + 1.5, e.pos.z - i * 1.6));
    e.model.setVisible(!gone);
    if (e.swords) for (const w of e.swords) w.visible = !gone;
  }
}

/* ---------------- effects ---------------- */
const fxs = [];
function addFx(mesh, life, update) { scene.add(mesh); fxs.push({ mesh, life, max: life, update }); }
function slashFx(kind, colr, big) {
  const c = colr == null ? auraCol.getHex() : colr; const grp = new THREE.Group(); grp.position.copy(P.pos).add(new V3(0, 1.15, 0)); grp.rotation.y = P.facing;
  const R = (big ? 2.6 : 2.1) * (kind === 'spin' ? 1.1 : 1);
  const mkArc = (len, rx, ry, rz, z) => { const m = new THREE.Mesh(new THREE.TorusGeometry(R, .06, 3, 32, len), glowMat(c, .9, 2.4)); m.rotation.set(rx, ry, rz); m.position.z = z || 0; grp.add(m); const m2 = new THREE.Mesh(new THREE.TorusGeometry(R, .22, 3, 32, len), glowMat(c, .2, 1.4)); m2.rotation.copy(m.rotation); m2.position.copy(m.position); grp.add(m2); };
  if (kind === 'v') mkArc(Math.PI, 0, Math.PI / 2, Math.PI / 2, .8);
  else if (kind === 'd') mkArc(Math.PI, .6, Math.PI / 2, Math.PI / 2, .6);
  else if (kind === 'd2') mkArc(Math.PI, -.6, Math.PI / 2, Math.PI / 2, .6);
  else if (kind === 'spin') mkArc(Math.PI * 2, Math.PI / 2, 0, 0, 0);
  else if (kind === 'x') { mkArc(Math.PI, .7, Math.PI / 2, Math.PI / 2, .6); mkArc(Math.PI, -.7, Math.PI / 2, Math.PI / 2, .6); }
  else if (kind === 't') { const m = new THREE.Mesh(new THREE.ConeGeometry(.12, 4.2, 6, 1, true), glowMat(c, .7, 2.4)); m.rotation.x = Math.PI / 2; m.position.z = 2.4; grp.add(m); }
  else mkArc(Math.PI * 1.05, Math.PI / 2 + (kind === 'h2' ? .22 : -.18), 0, 0, .3);
  addFx(grp, .24, (f, t) => { grp.children.forEach((m, i) => m.material.opacity = (i % 2 ? .2 : .9) * t); grp.scale.setScalar(1 + (1 - t) * .25); });
}
function sparks(pos, colr, n) {
  const g = new THREE.Group(); const dirs = [];
  for (let i = 0; i < (n || 14); i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(.03, .03, .35), glowMat(colr || 0xffd27a, 1, 3)); const d = new V3(rand(-1, 1), rand(-.3, 1), rand(-1, 1)).normalize(); m.lookAt(d); g.add(m); dirs.push(d.multiplyScalar(rand(4, 10))); }
  g.position.copy(pos); addFx(g, .35, (f, t) => { g.children.forEach((m, i) => { m.position.addScaledVector(dirs[i], 1 / 60); dirs[i].y -= .3; m.material.opacity = t; }); });
}
function ringBurst(x, y, z, r, colr, life) { const m = new THREE.Mesh(new THREE.RingGeometry(.85, 1, 64), glowMat(colr, .9, 2)); m.material.side = THREE.DoubleSide; m.rotation.x = -Math.PI / 2; m.position.set(x, y + .25, z); addFx(m, life || .45, (f, t) => { m.scale.setScalar(r * (1.3 - t * .5)); m.material.opacity = t; }); }
function bolt(x, z, colr, h) {
  const y = terrainH(x, z); const g = new THREE.Group(); let px = x, py = y + h, pz = z;
  for (let i = 0; i < 8; i++) { const ny = py - h / 8, nx = x + (i < 7 ? rand(-1.4, 1.4) : 0), nz = z + (i < 7 ? rand(-1.4, 1.4) : 0); const a = new V3(px, py, pz), b = new V3(nx, ny, nz); const seg = new THREE.Mesh(cylBetween(a, b, .14, .14, 5), glowMat(colr || 0xcfe6ff, 1, 4)); g.add(seg); px = nx; py = ny; pz = nz; }
  addFx(g, .35, (f, t) => g.children.forEach(c => c.material.opacity = t)); ringBurst(x, y, z, 4, colr || 0xcfe6ff, .5);
  const L = new THREE.PointLight(0xcfe6ff, 30, 60, 2); L.position.set(x, y + 6, z); addFx(L, .2, (f, t) => L.intensity = 30 * t);
}
function spikes(x, z, colr, kind) {
  const y = terrainH(x, z); const g = new THREE.Group();
  for (let i = 0; i < 6; i++) { const s = kind === 'sword' ? makeWeapon('jian', makeLook({ blade: '#' + new THREE.Color(colr).getHexString() }), 2.2) : new THREE.Mesh(new THREE.ConeGeometry(.45, 3.4, 6), new THREE.MeshStandardMaterial({ color: col('#bfe8ff'), roughness: .05, metalness: .1, transparent: true, opacity: .85, emissive: col('#2a7fb0'), emissiveIntensity: .5 }));
    if (kind === 'sword') s.rotation.x = Math.PI / 2; const holder = new THREE.Group(); holder.add(s); holder.position.set(rand(-1.5, 1.5), 0, rand(-1.5, 1.5)); holder.rotation.set(rand(-.3, .3), rand(0, 6), rand(-.3, .3)); g.add(holder); }
  g.position.set(x, y, z);
  addFx(g, .9, (f, t) => { const k = t > .75 ? (1 - t) / .25 : 1; g.children.forEach(c => { c.position.y = lerp(kind === 'sword' ? 6 : -2.5, kind === 'sword' ? 0 : .6, k) * (t < .2 ? t / .2 : 1); }); });
  ringBurst(x, y, z, 3.4, colr, .4);
}
function fireBurst(x, z) { const y = terrainH(x, z); const m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), glowMat(0xff7a3d, .9, 3)); m.position.set(x, y + 1, z); addFx(m, .5, (f, t) => { m.scale.setScalar(3.4 * (1.3 - t)); m.material.opacity = t * .9; }); ringBurst(x, y, z, 3.2, 0xffb347, .5); }
function pillarFx(x, y, z, colr, life, r) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r || 2, r || 2, 300, 24, 1, true), glowMat(colr, .6, 2.5)); m.position.set(x, y + 150, z); addFx(m, life, (f, t) => { m.material.opacity = .6 * t; m.scale.x = m.scale.z = 1 + (1 - t) * .6; }); }
const inds = [];
function addInd(x, z, r, dur, colr) {
  const y = terrainH(x, z); const g = new THREE.Group(); const c = col(colr == null ? '#ff3b4a' : '#' + new THREE.Color(colr).getHexString()).multiplyScalar(1.6);
  const ring = new THREE.Mesh(new THREE.RingGeometry(.93, 1, 64), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .85, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  const fill = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .25, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  ring.rotation.x = fill.rotation.x = -Math.PI / 2; g.add(ring, fill); g.position.set(x, y + .35, z); ring.scale.setScalar(r); fill.scale.setScalar(.01); ring.renderOrder = fill.renderOrder = 3; scene.add(g);
  const o = { g, fill, r, dur, t: 0, x, z }; inds.push(o); return o;
}
function removeInd(o) { scene.remove(o.g); const i = inds.indexOf(o); if (i >= 0) inds.splice(i, 1); }
const strikes = [];
function addStrike(x, z, r, delay, dmg, fx, owner) { const ind = addInd(x, z, r, delay, fx === 'ice' ? 0x4fd8ff : fx === 'sword' ? 0xb07aff : fx === 'fire' ? 0xff7a3d : fx === 'psword' ? auraCol.getHex() : 0xffe14a); strikes.push({ x, z, r, t: delay, dmg, fx, ind, owner }); }
const projs = [];
function addProj(pos, dir, speed, dmg, colr, owner, opt) {
  opt = opt || {}; let mesh = new THREE.Group();
  if (opt.crescent) { const c = new THREE.Mesh(new THREE.TorusGeometry(1.5, .1, 4, 32, Math.PI), glowMat(colr, .95, 3)); c.rotation.x = Math.PI / 2; mesh.add(c); const c2 = new THREE.Mesh(new THREE.TorusGeometry(1.2, .32, 4, 24, Math.PI), glowMat(colr, .3, 1.5)); c2.rotation.copy(c.rotation); mesh.add(c2); }
  else if (opt.sword) { const w = makeWeapon('jian', makeLook({ blade: '#d0b0ff' }), 1.3); mesh.add(w); mesh.add(new THREE.Mesh(new THREE.SphereGeometry(.4, 8, 6), glowMat(colr, .35, 2))); }
  else { mesh.add(new THREE.Mesh(new THREE.SphereGeometry(.28, 12, 10), new THREE.MeshBasicMaterial({ color: col('#ffffff').multiplyScalar(3) }))); mesh.add(new THREE.Mesh(new THREE.SphereGeometry(.7, 12, 10), glowMat(colr, .55, 2.5))); }
  mesh.position.copy(pos); scene.add(mesh); projs.push({ mesh, vel: dir.clone().normalize().multiplyScalar(speed), speed, dmg, owner, life: opt.life || 2.5, homing: opt.homing || 0, pierce: opt.pierce, hit: new Set(), radius: opt.radius || .8, src: opt.src || null });
}

/* ---------------- player actions ---------------- */
function startAction(n) { const A = actDef(n); P.action = n; P.A = A; P.actT = 0; P.actDur = A.dur; P.hitDone = false; P.queued = false; if (A.sta) { P.sta -= A.sta; P.staDelay = .75; } P.meditating = false; }
function engage() { if (P.combatT <= 0 && PC && PC.weaponR && !PC.drawn) { PC.setDrawn(true); SFX.draw(); } P.combatT = 8; }
function faceTarget() { if (P.lock && !P.lock.dead) P.facing = Math.atan2(P.lock.pos.x - P.pos.x, P.lock.pos.z - P.pos.z); else { const m = moveInput(); if (m.lengthSq() > .01) P.facing = Math.atan2(m.x, m.z); } }
function tryAttack(heavy) {
  if (P.dead || P.flying) return; if (P.meditating) { P.meditating = false; return; }
  if (P.action && P.action.startsWith('light') && !heavy) { if (P.actT / P.actDur > .35) P.queued = true; return; }
  if (P.action && P.action !== 'hurt') return; if (P.sta <= 0) return; engage(); faceTarget();
  if (heavy) { startAction('heavy'); SFX.heavy(); } else { P.combo = 0; startAction('light1'); SFX.swing(); }
}
function tryDodge() {
  if (P.dead || P.flying || P.sta <= 0) return; if (P.action && P.action !== 'hurt' && P.action !== 'parry' && !(P.action.startsWith('light') && P.actT / P.actDur > .45) && P.action !== 'cast') return;
  const m = moveInput(); P.dodgeDir = m.lengthSq() > .01 ? m.normalize() : new V3(-Math.sin(P.facing), 0, -Math.cos(P.facing)); if (m.lengthSq() > .01) P.facing = Math.atan2(P.dodgeDir.x, P.dodgeDir.z);
  startAction('dodge'); P.iframes = .38; SFX.dodge();
}
function tryParry() { if (P.dead || P.flying || P.meditating) return; if (P.action && P.action !== 'hurt' && !(P.action.startsWith('light') && P.actT / P.actDur > .5)) return; engage(); faceTarget(); startAction('parry'); P.parryT = .22; }
function tryJump() {
  if (P.dead || P.meditating || (P.action && P.action !== 'hurt') || P.flying) return;
  if (P.onGround || P.onWater) { P.vy = 9.5; P.onGround = false; P.jumps = 1; SFX.dodge(); }
  else if (P.jumps < 2 + (S.realm >= 1 ? 1 : 0)) { P.vy = 9; P.jumps++; ringBurst(P.pos.x, P.pos.y - .2, P.pos.z, 1.6, auraCol.getHex(), .35); SFX.qi(); }
}
function tryDrink() { if (P.dead || P.flying || P.action) return; if (P.gourd <= 0) { logMsg('The Jade Gourd is empty. Rest at a Lotus Shrine.'); return; } P.gourd--; startAction('drink'); P.drinkHealed = false; SFX.drink(); }
const SKILLS = [{ k: 1, name: 'Azure Crescent', glyph: '劍', cost: 15, realm: 0 }, { k: 2, name: 'Thunder Palm', glyph: '雷', cost: 30, realm: 1 }, { k: 3, name: 'Heavenly Sword Rain', glyph: '雨', cost: 50, realm: 3 }, { k: 'F', name: 'Sword Flight', glyph: '飛', cost: 0, realm: 2 }];
function castSkill(n) {
  const sk = SKILLS[n - 1]; if (P.dead) return; if (S.realm < sk.realm) { logMsg(`${sk.name} awakens at ${REALMS[sk.realm]}.`); return; } if (P.qi < sk.cost) { logMsg('Not enough Qi.'); return; } if (P.action && P.action !== 'hurt') return;
  P.qi -= sk.cost; faceTarget(); P.meditating = false; engage();
  if (n === 1) { startAction('cast'); const dir = new V3(Math.sin(P.facing), 0, Math.cos(P.facing)); if (P.lock && !P.lock.dead) dir.copy(P.lock.pos).add(new V3(0, P.lock.height * .4, 0)).sub(P.pos.clone().add(new V3(0, 1.2, 0)));
    addProj(P.pos.clone().add(new V3(0, 1.2, 0)).addScaledVector(dir.clone().setY(0).normalize(), 1), dir, 42, baseDmg() * 1.7, auraCol.getHex(), 'player', { crescent: true, pierce: true, life: 1.1, radius: 1.8 }); SFX.qi(); }
  if (n === 2) startAction('palm');
  if (n === 3) { startAction('rain'); const c = (P.lock && !P.lock.dead) ? P.lock.pos.clone() : P.pos.clone().add(new V3(Math.sin(P.facing) * 8, 0, Math.cos(P.facing) * 8));
    for (let i = 0; i < 12; i++) { const a = Math.random() * 6.28, r = i === 0 ? 0 : Math.random() * 6; addStrike(c.x + Math.cos(a) * r, c.z + Math.sin(a) * r, 3, .5 + i * .09, baseDmg() * 1.3, 'psword', 'player'); } SFX.qi(); }
}
function toggleMeditate() { if (P.dead || P.flying) return; if (P.meditating) { P.meditating = false; return; } if (!P.onGround || P.action) return; P.meditating = true; P.vel.set(0, 0, 0); logMsg(nearSpring() ? 'You sink into meditation beside the spirit spring. Qi floods in.' : 'You sink into meditation. Spirit springs cultivate much faster.'); }
function toggleFly() { if (P.dead) return; if (S.realm < 2) { logMsg('Sword Flight awakens at Core Formation.'); return; } if (P.flying) { P.flying = false; flySword.visible = false; return; } if (P.qi < 10) { logMsg('Not enough Qi to ride your sword.'); return; } P.flying = true; P.meditating = false; P.action = null; P.vy = 0; flySword.visible = true; SFX.qi(); }
function toggleLock() {
  if (P.lock) { P.lock = null; return; } let best = null, bs = 1e9; const f = new V3(Math.sin(cam.yaw), 0, Math.cos(cam.yaw));
  for (const e of enemies) { if (e.dead || !e.model.visible) continue; const d = dxz(e.pos, P.pos); if (d > 40) continue; const to = new V3(e.pos.x - P.pos.x, 0, e.pos.z - P.pos.z).normalize(); const sc = d * (2 - to.dot(f)); if (sc < bs) { bs = sc; best = e; } }
  P.lock = best;
}
function nearSpring() { for (const s of SPRINGS) if (Math.hypot(P.pos.x - s.x, P.pos.z - s.z) < 8) return true; return false; }
function hurtPlayer(d, from, src, kind) {
  if (P.dead || P.iframes > 0 || state !== 'play') return null;
  if (P.action === 'parry' && kind !== 'aoe' && kind !== 'trib' && from) {
    const ang = Math.abs(wrapA(Math.atan2(from.x - P.pos.x, from.z - P.pos.z) - P.facing));
    if (ang < 1.75) {
      const hp = PC ? PC.handPos(false).add(new V3(Math.sin(P.facing) * .4, 0, Math.cos(P.facing) * .4)) : P.pos.clone().add(new V3(0, 1.3, 0));
      if (P.parryT > 0) {
        SFX.clang(); sparks(hp, 0xffe7a3, 22); hitstop = .13; shake = Math.max(shake, .25); dmgNum(hp, 'Deflect', 'crit'); P.qi = Math.min(maxQi(), P.qi + 8); P.sta = Math.min(maxSta(), P.sta + 15); S.deflects++;
        if (src && !src.dead) { addPosture(src, src.maxPosture * (src.boss ? .24 : .5)); if (!src.boss && src.state !== 'broken') { src.state = 'stagger'; src.stT = 0; } }
        return 'parried';
      }
      SFX.clang(); sparks(hp, 0xffffff, 6); P.sta -= 18; P.staDelay = .8;
      if (P.sta > 0) { d *= .3; dmgNum(P.pos.clone().add(new V3(0, 2, 0)), Math.round(d), 'pl'); P.hp -= Math.round(d); if (P.hp <= 0) die(); return 'blocked'; }
      dmgNum(hp, 'Guard Broken', 'pl');
    }
  }
  d = Math.round(d * (1 - Math.min(.35, S.stats.vit * .01))); P.hp -= d; dmgNum(P.pos.clone().add(new V3(0, 2, 0)), d, 'pl'); flashRed(); if (SETTINGS.shake) shake = .35; SFX.hurt(); P.meditating = false; P.iframes = .45; P.combatT = 8;
  if (P.hp <= 0) { die(); return 'hit'; }
  if (!P.flying && (!P.action || P.action.startsWith('light') || ['cast', 'drink', 'parry'].includes(P.action))) { startAction('hurt'); if (from && from.x != null) { const k = new V3(P.pos.x - from.x, 0, P.pos.z - from.z).normalize(); P.vel.addScaledVector(k, 6); } }
  return 'hit';
}
function die() {
  P.dead = true; P.deadT = 0; P.hp = 0; P.flying = false; flySword.visible = false; P.meditating = false; P.lock = null; S.deaths++; if (trib) endTrib(false);
  if (S.stones > 0) { S.lost = { x: P.pos.x, z: P.pos.z, y: Math.max(terrainH(P.pos.x, P.pos.z), WATER), amt: S.stones }; S.stones = 0; } else S.lost = null;
  $('death').hidden = false; SFX.gong(); hideBoss(); writeSave();
}
function respawn() {
  const sh = SHRINES.find(s => s.id === S.lastShrine) || SHRINES[0]; P.pos.set(sh.x + 3, terrainH(sh.x + 3, sh.z + 3), sh.z + 3); P.vel.set(0, 0, 0); P.vy = 0; P.dead = false; P.action = null;
  P.hp = maxHP(); P.qi = maxQi(); P.sta = maxSta(); P.gourd = S.gourdMax; $('death').hidden = true; populate(); updateLost(); banner('Reborn', 'at ' + sh.name, null, 2200);
}

/* ---------------- hit logic ---------------- */
function enemyDist(e, p) { if (e.model.kind === 'serpent') { let d = dxz(e.pos, p); for (let i = 0; i < e.model.segs.length; i += 2) d = Math.min(d, dxz(e.model.segs[i].position, p)); return d; } return dxz(e.pos, p); }
function addPosture(e, v) {
  if (e.dead || e.state === 'broken') return; e.posture += v; e.postureT = 2;
  if (e.posture >= e.maxPosture) { e.posture = e.maxPosture; e.state = 'broken'; e.stT = 0; if (e.ind) { removeInd(e.ind); e.ind = null; } SFX.clang(); banner('', 'Posture broken: strike now', 'var(--gold)', 1400); if (e.boss) logMsg(e.d.name.split(',')[0] + ' is open to a Fatal Blow!'); }
}
function playerHit(a) {
  let any = false;
  for (const e of enemies) {
    if (e.dead) continue; const d = enemyDist(e, P.pos); if (d > a.reach + e.d.radius) continue;
    const ang = Math.abs(wrapA(Math.atan2(e.pos.x - P.pos.x, e.pos.z - P.pos.z) - P.facing)); if (ang > a.arc && d > e.d.radius + 1) continue; if (Math.abs(e.pos.y - P.pos.y) > e.height + 2) continue;
    const crit = Math.random() < .1; damageEnemy(e, baseDmg() * a.dmg * (crit ? 1.8 : 1) * rand(.92, 1.08), a.posture, crit); any = true;
  }
  if (any) { hitstop = a.dmg > 2 ? .09 : .05; if (SETTINGS.shake) shake = Math.max(shake, a.dmg > 2 ? .3 : .15); SFX.hit(); }
}
function damageEnemy(e, dmg, posture, crit) {
  if (e.dead) return;
  if (e.state === 'broken') { dmg *= 2.6; e.posture = 0; e.state = 'chase'; e.atkCd = .6; dmgNum(e.pos.clone().add(new V3(0, e.height, 0)), 'Fatal Blow', 'crit'); flashWhite(.25); hitstop = .16; SFX.gong(); crit = true; }
  e.hp -= dmg; e.flash = .12; e.showBar = 4; dmgNum(e.pos.clone().add(new V3(0, e.height * .8, 0)), dmg, crit ? 'crit' : '');
  sparks(e.pos.clone().add(new V3(0, e.height * .55, 0)), e.model.kind === 'golem' ? 0xcfc8b8 : 0xff4a4a, 8);
  if (!e.aggroed) { e.aggroed = true; if (e.boss) showBoss(e); } if (e.state === 'idle' || e.state === 'return') e.state = 'chase';
  addPosture(e, dmg * (posture || 1) * .55 / (1 + S.realm * .15));
  if (!e.boss && e.state !== 'broken') { const k = new V3(e.pos.x - P.pos.x, 0, e.pos.z - P.pos.z).normalize(); e.knock.addScaledVector(k, 3.5); }
  if (e.boss && e.phase === 1 && e.hp < e.maxHp * .5) { e.phase = 2; e.speed *= 1.2; banner(e.d.name.split(',')[0], 'unleashes true power', null, 2400); SFX.gong(); if (SETTINGS.shake) shake = .6; }
  if (e.hp <= 0) killEnemy(e);
}
function killEnemy(e) {
  e.dead = true; e.deadT = 0; e.state = 'dead'; S.kills++; { const gq = S.npc && S.npc.gu; if (gq && gq.q === 'active' && ['wolf', 'fox', 'frostwolf'].includes(e.type)) { gq.n++; logMsg(`Old Gu's favour: ${Math.min(gq.n, 5)}/5 wolves`); } } if (e.ind) { removeInd(e.ind); e.ind = null; } if (P.lock === e) P.lock = null; const b = ebars.get(e); if (b) { b.remove(); ebars.delete(e); }
  const st = Math.round(e.d.stones * (e.boss ? 1 : e.lvl)); S.stones += st; gainCult(e.boss ? e.d.cult : Math.round(e.d.cult * e.lvl)); logMsg(`+${st} spirit stones`);
  if (e.boss) {
    S.bosses[e.d.id] = true; hideBoss(); SFX.gong(); flashWhite(.8); pillarFx(e.pos.x, e.pos.y, e.pos.z, 0xffe7a3, 3, 3);
    if (e.d.id === 'immortal') { S.realm = 5; P.hp = maxHP(); if (e.swords) for (const w of e.swords) w.visible = false; setTimeout(() => banner('TRUE IMMORTAL', 'You have ascended beyond Heaven itself', 'var(--gold)', 7000), 1200); logMsg('Yan Wuji falls. The Heavens bow to you.'); }
    else { S.gourdMax++; P.gourd++; const n = ['fox', 'ape', 'serpent'].filter(k => S.bosses[k]).length; setTimeout(() => banner('HEAVEN SEAL OBTAINED', `${n} of 3 seals · The Jade Gourd swells (+1)`, 'var(--gold)', 4500), 900); }
    writeSave();
  }
}

/* ---------------- cultivation + tribulation ---------------- */
function cultNeed() { return REALM_NEED[Math.min(S.realm, 4)]; }
function gainCult(n) { if (S.realm >= 4) { S.cult = Math.min(S.cult + n, cultNeed()); return; } const was = S.cult >= cultNeed(); S.cult = Math.min(S.cult + n, cultNeed()); if (!was && S.cult >= cultNeed()) { logMsg('Your foundation is brimming. Meditate (C) and press B to face the Heavenly Tribulation.'); SFX.chime(); } }
let trib = null;
function tryBreakthrough() {
  if (P.dead || trib) return; if (S.realm >= 4) { logMsg(S.realm === 4 ? 'Only the Fallen Immortal stands between you and true immortality.' : 'You have already ascended.'); return; }
  if (S.cult < cultNeed()) { logMsg(`Cultivation insufficient (${Math.floor(S.cult)}/${cultNeed()}).`); return; } if (!P.meditating) { logMsg('Sit in meditation (C) first, then press B.'); return; }
  P.meditating = false; trib = { t: 0, next: 1.6, count: 0, total: 8 + S.realm * 3 }; banner('HEAVENLY TRIBULATION', 'Survive the lightning of Heaven', '#c9b6ff', 3500); SFX.thunder();
  for (const e of enemies) if (!e.boss && dxz(e.pos, P.pos) < 40 && !e.dead) e.state = 'return';
}
function updateTrib(dt) {
  WEATHER.trib = DAMP(WEATHER.trib, trib ? 1 : 0, 1.5, dt); if (!trib) return; trib.t += dt; trib.next -= dt;
  if (trib.next <= 0 && trib.count < trib.total) { trib.count++; trib.next = Math.max(.45, 1.25 - trib.count * .05); const n = trib.count > trib.total * .6 ? 2 : 1;
    for (let i = 0; i < n; i++) { const lead = P.vel.clone().multiplyScalar(.5); addStrike(P.pos.x + lead.x + (i ? rand(-5, 5) : rand(-1.5, 1.5)), P.pos.z + lead.z + (i ? rand(-5, 5) : rand(-1.5, 1.5)), 3.4, 1.15, maxHP() * .22, 'trib', 'trib'); } }
  if (trib.count >= trib.total && !strikes.some(s => s.owner === 'trib')) endTrib(true);
}
function endTrib(ok) {
  if (!trib) return; trib = null; for (const s of strikes.slice()) if (s.owner === 'trib') { removeInd(s.ind); strikes.splice(strikes.indexOf(s), 1); }
  if (ok) { S.realm++; S.cult = 0; P.hp = maxHP(); P.qi = maxQi(); P.sta = maxSta(); pillarFx(P.pos.x, P.pos.y, P.pos.z, 0xffe7a3, 3.5, 2.5); flashWhite(.9); SFX.chime(); SFX.gong();
    const un = { 1: 'Thunder Palm (2) and a triple jump awaken.', 2: 'Sword Flight (F) awakens. The sky is yours.', 3: 'Heavenly Sword Rain (3) awakens.', 4: 'Your soul burns bright. Mount Tianque awaits.' }[S.realm] || '';
    banner('BREAKTHROUGH', REALMS[S.realm], 'var(--gold)', 4500); logMsg(un); writeSave(); }
  else { S.cult = Math.floor(S.cult * .7); logMsg('The tribulation shattered you. Some cultivation was lost.'); }
}

/* ---------------- interaction ---------------- */
let interactTarget = null, lostMesh = null;
function updateLost() {
  if (lostMesh) { scene.remove(lostMesh); lostMesh = null; } if (!S.lost) return;
  lostMesh = new THREE.Group(); const o = new THREE.Mesh(new THREE.OctahedronGeometry(.45, 0), new THREE.MeshBasicMaterial({ color: col('#ffe7a3').multiplyScalar(3) })); o.position.y = 1.2; lostMesh.add(o);
  const g = new THREE.Mesh(new THREE.SphereGeometry(1.4, 12, 8), glowMat(0xffd27a, .25, 1.5)); g.position.y = 1.2; lostMesh.add(g); const b = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, 40, 8, 1, true), glowMat(0xffd27a, .15, 1.5)); b.position.y = 20; lostMesh.add(b);
  lostMesh.position.set(S.lost.x, S.lost.y, S.lost.z); scene.add(lostMesh);
}
function findInteract() {
  let best = null, bd = 3.6;
  for (const s of SHRINES) { const d = Math.hypot(P.pos.x - s.x, P.pos.z - s.z); if (d < bd + .8) { bd = d; best = { type: 'shrine', s, label: S.shrines[s.id] ? 'Rest at Lotus Shrine' : 'Awaken Lotus Shrine' }; } }
  for (const n of NPCS) { const d = Math.hypot(P.pos.x - n.x, P.pos.z - n.z); if (d < bd) { bd = d; best = { type: 'npc', n, label: 'Speak with ' + n.name + (n.title ? ' · ' + n.title : '') }; } }
  for (const h of herbs) { if (!h.alive) continue; const d = Math.hypot(P.pos.x - h.x, P.pos.z - h.z); if (d < bd && Math.abs(P.pos.y - h.y) < 3) { bd = d; best = { type: 'herb', h, label: 'Gather spirit herb' }; } }
  for (const c of crystals) { if (S.crystals[c.id]) continue; const d = Math.hypot(P.pos.x - c.x, P.pos.z - c.z); if (d < 4 && Math.abs(P.pos.y - c.y) < 4) best = { type: 'crystal', c, label: 'Absorb qi crystal' }; }
  if (!S.tomb && Math.hypot(P.pos.x - swordTomb.x, P.pos.z - swordTomb.z) < 10) best = { type: 'tomb', label: 'Commune with the Sword Tomb' };
  if (S.lost && Math.hypot(P.pos.x - S.lost.x, P.pos.z - S.lost.z) < bd + 1) best = { type: 'lost', label: 'Reclaim lingering essence' };
  return best;
}
function interact() {
  if (P.dead || P.flying) return; const t = interactTarget; if (!t) return;
  if (t.type === 'shrine') { if (!S.shrines[t.s.id]) { S.shrines[t.s.id] = true; banner('LOTUS SHRINE AWAKENED', t.s.name, '#9ff3e3', 3000); SFX.chime(); } S.lastShrine = t.s.id; openShrine(t.s); }
  if (t.type === 'npc') openDialog(t.n);
  if (t.type === 'herb') { t.h.alive = false; t.h.t = 150; t.h.g.visible = false; const c = 14 + S.realm * 6; gainCult(c); P.qi = Math.min(maxQi(), P.qi + 20); P.hp = Math.min(maxHP(), P.hp + maxHP() * .08); logMsg('Spirit herb refined: cultivation +' + c); SFX.pick(); const lq = S.npc && S.npc.lin; if (lq && lq.q === 'active') { lq.n++; logMsg(`Lin Xue's favour: ${Math.min(lq.n, 3)}/3 herbs`); } }
  if (t.type === 'crystal') { S.crystals[t.c.id] = true; t.c.mesh.visible = false; gainCult(180); P.qi = maxQi(); banner('QI CRYSTAL ABSORBED', 'Cultivation +180', '#9fe8ff', 3000); SFX.chime(); pillarFx(t.c.x, t.c.y, t.c.z, 0x9fe8ff, 1.5, 1.5); writeSave(); }
  if (t.type === 'tomb') { S.tomb = true; gainCult(100); banner('SWORD INTENT AWAKENED', 'Ten thousand blades answer you · damage +10%', '#bfe0ff', 4500); SFX.chime(); SFX.gong(); pillarFx(swordTomb.x, swordTomb.y, swordTomb.z, 0xbfe0ff, 3, 5); writeSave(); }
  if (t.type === 'lost') { S.stones += S.lost.amt; logMsg(`Reclaimed ${S.lost.amt} spirit stones.`); S.lost = null; updateLost(); SFX.pick(); writeSave(); }
}

/* ---------------- enemy AI ---------------- */
function enemyFace(e, tx, tz, dt, rate) { const a = Math.atan2(tx - e.pos.x, tz - e.pos.z); e.facing += wrapA(a - e.facing) * Math.min(1, dt * (rate || 8)); }
function updateEnemy(e, dt) {
  if (e.removed) return;
  const d = enemyDist(e, P.pos); const near = d < 110; e.model.setVisible(near || (e.boss && d < 280));
  if (e.swords) updateImmortalSwords(e, dt, d < 280 && !e.dead);
  if (e.dead) { e.deadT += dt; if (e.deadT < 3) { if (e.model.kind === 'serpent') { e.model.segs.forEach(s => s.position.y -= dt * 1.5); e.model.head.position.y -= dt * 1.5; } else { e.model.root.rotation.z = Math.min(Math.PI / 2, e.deadT * 2.5); if (e.deadT > 1.2) e.model.root.position.y -= dt * 1.2; } } else e.model.setVisible(false); return; }
  if (!near && e.state === 'idle' && !e.boss) return;
  e.atkCd -= dt; e.flash -= dt; e.showBar -= dt; e.postureT -= dt; if (e.postureT <= 0 && e.state !== 'broken') e.posture = Math.max(0, e.posture - e.maxPosture * .12 * dt);
  let moveSp = 0, tgt = null; let a = e.atk; const targetable = !P.dead && !(trib && !e.boss);
  switch (e.state) {
    case 'idle': e.wanderT -= dt; if (e.wanderT <= 0) { e.wanderT = rand(3, 7); e.wander.set(e.home.x + rand(-8, 8), 0, e.home.z + rand(-8, 8)); } if (!e.boss && Math.hypot(e.wander.x - e.pos.x, e.wander.z - e.pos.z) > 1.5) { tgt = e.wander; moveSp = e.speed * .3; }
      if (targetable && d < e.d.aggro && Math.abs(P.pos.y - e.pos.y) < 12) { if (e.boss && e.d.id === 'immortal' && ['fox', 'ape', 'serpent'].filter(k => S.bosses[k]).length < 3) break; e.state = 'chase'; e.aggroed = true; if (e.boss) { showBoss(e); banner(e.d.name.split(',')[0], e.d.name.split(', ')[1] || '', '#ff8f8f', 2600); SFX.gong(); } }
      break;
    case 'chase': {
      if (!targetable || Math.hypot(P.pos.x - e.home.x, P.pos.z - e.home.z) > (e.boss ? 55 : 60)) { e.state = 'return'; if (e.boss && bossActive === e) hideBoss(); break; }
      if (d < 30) P.combatT = Math.max(P.combatT, 4);
      const cands = e.d.attacks.filter(x => x.range >= d && (!x.phase || e.phase >= x.phase));
      if (e.atkCd <= 0 && cands.length) { let tw = 0; for (const c of cands) tw += c.w; let r = Math.random() * tw; let pk = cands[0]; for (const c of cands) { r -= c.w; if (r <= 0) { pk = c; break; } } startEnemyAtk(e, pk); }
      else { const minR = Math.min(...e.d.attacks.map(x => x.range)); if (d > minR * .7) { tgt = P.pos; moveSp = e.speed * (d > 12 ? 1 : .8); } else { enemyFace(e, P.pos.x, P.pos.z, dt, 6); if (!e.boss && e.d.human) { const sd = new V3(Math.cos(e.facing), 0, -Math.sin(e.facing)); e.pos.addScaledVector(sd, Math.sin(clockT * .7 + e.lvl * 9) * dt * 1.6); e.moveAmt = DAMP(e.moveAmt, .3, 4, dt); } } }
      break; }
    case 'windup': e.stT += dt; if (a.type !== 'leap') enemyFace(e, P.pos.x, P.pos.z, dt, a.type === 'dash' ? 10 : 5);
      if (a.type === 'melee' && e.stT > a.windup * .6) { const f = new V3(Math.sin(e.facing), 0, Math.cos(e.facing)); if (d > e.d.radius + 1) e.pos.addScaledVector(f, a.lunge * dt); }
      if (e.ind) { e.ind.t = e.stT; if (a.center === 'self') { e.ind.g.position.x = e.pos.x; e.ind.g.position.z = e.pos.z; } }
      if (e.stT >= a.windup) { e.state = 'active'; e.stT = 0; e.atkT = 0; e.hitOnce = false; beginActive(e); } break;
    case 'active': e.stT += dt; e.atkT += dt; activeTick(e, dt); break;
    case 'recover': e.stT += dt; e.atkT += dt; if (e.stT >= a.recover) { e.state = 'chase'; e.atkCd = e.boss ? rand(.2, .7) : rand(.6, 1.6); } break;
    case 'stagger': e.stT += dt; if (e.stT > .9) { e.state = 'chase'; e.atkCd = .4; } break;
    case 'broken': e.stT += dt; if (e.stT > (e.boss ? 2.8 : 2.2)) { e.state = 'chase'; e.posture = e.maxPosture * .4; e.atkCd = .3; } break;
    case 'return': tgt = e.home; moveSp = e.speed; e.hp = Math.min(e.maxHp, e.hp + e.maxHp * .3 * dt);
      if (Math.hypot(e.pos.x - e.home.x, e.pos.z - e.home.z) < 2) { e.state = 'idle'; e.hp = e.maxHp; e.phase = 1; e.speed = e.d.speed; e.aggroed = false; e.posture = 0; }
      if (targetable && d < e.d.aggro * .6 && Math.hypot(P.pos.x - e.home.x, P.pos.z - e.home.z) < 45) e.state = 'chase'; break;
  }
  a = e.atk;
  const ox = e.pos.x, oz = e.pos.z;
  if (tgt && moveSp > 0) { const dx = tgt.x - e.pos.x, dz = tgt.z - e.pos.z, l = Math.hypot(dx, dz); if (l > .01) { e.pos.x += dx / l * moveSp * dt; e.pos.z += dz / l * moveSp * dt; } enemyFace(e, tgt.x, tgt.z, dt, 6); e.moveAmt = DAMP(e.moveAmt, moveSp / 6, 8, dt); } else if (e.state !== 'chase') e.moveAmt = DAMP(e.moveAmt, 0, 8, dt);
  e.pos.addScaledVector(e.knock, dt); e.knock.multiplyScalar(Math.exp(-dt * 6));
  if (e.model.kind !== 'serpent') pushOut(e.pos, e.d.radius * .6);
  if (!(e.state === 'active' && a && a.type === 'leap')) { const g = terrainH(e.pos.x, e.pos.z); e.pos.y = e.model.kind === 'serpent' ? Math.max(g, WATER - .5) : Math.max(g, WATER - .9); }
  if (e.model.kind !== 'serpent') { const pd = dxz(e.pos, P.pos), mr = e.d.radius * .8 + .5; if (pd < mr && pd > .01 && Math.abs(P.pos.y - e.pos.y) < 2) { e.pos.x += (e.pos.x - P.pos.x) / pd * (mr - pd); e.pos.z += (e.pos.z - P.pos.z) / pd * (mr - pd); } }
  e.vel.set((e.pos.x - ox) / Math.max(dt, 1e-3), 0, (e.pos.z - oz) / Math.max(dt, 1e-3));
  const sp = Math.hypot(e.vel.x, e.vel.z); e.animPhase += dt * (2 + sp * 1.9);
  if (!e.model.visible) return;
  const m = e.model; const tele = e.state === 'windup' ? (.5 + .5 * Math.sin(e.stT * 30)) : 0;
  for (const mt of m.mats) { if (!mt.emissive) continue; if (!mt.userData.base) mt.userData.base = mt.emissive.clone(); if (e.flash > 0) mt.emissive.setRGB(.8, .8, .8); else if (tele) mt.emissive.setRGB(.9 * tele, .05, .05); else if (e.state === 'broken') mt.emissive.setRGB(.25, .2, .05); else mt.emissive.copy(mt.userData.base); }
  if (m.kind === 'serpent') { updateSerpentModel(e, dt); m.update(dt); }
  else {
    m.root.position.copy(e.pos); if (!e.dead) m.root.rotation.y = e.facing;
    let act = null, at = 0;
    if (m.kind === 'char') {
      const heavyish = a && (a.type === 'aoe' || a.type === 'leap'), track = !a ? 'light1' : heavyish ? 'heavy' : a.type === 'proj' || a.type === 'rain' ? 'cast' : a.type === 'dash' ? 'light3' : 'light' + (1 + (Math.floor(e.lvl * 7 + e.stT) % 2));
      if (e.state === 'windup') { act = track; at = .3 * clamp(e.stT / a.windup, 0, 1); } else if (e.state === 'active' || e.state === 'recover') { act = track; at = .3 + .7 * clamp(e.atkT / .45, 0, 1); }
      else if (e.state === 'stagger' || e.state === 'broken') { act = 'stagger'; at = clamp(e.stT / .4, 0, 1); }
      if (a && a.type === 'leap' && e.state === 'active') { act = 'leap'; at = .5; }
      m.update(dt, { speed: Math.max(sp / 6, e.moveAmt), phase: e.animPhase, action: act, t: at, time: clockT + e.lvl, vel: e.vel, air: a && a.type === 'leap' && e.state === 'active' });
      if (e.d.id === 'immortal') m.root.position.y += .5 + Math.sin(clockT * 2) * .15;
    } else {
      act = e.state === 'windup' ? 'windup' : e.state === 'active' ? 'strike' : (e.state === 'stagger' || e.state === 'broken') ? 'stagger' : null;
      m.update(dt, { speed: sp / 6, phase: e.animPhase, action: act, time: clockT });
    }
  }
  if (e.showBar > 0 && !e.boss && near) { const b = ebarFor(e); const spn = toScreen(e.pos.clone().add(new V3(0, e.height + .5, 0))); b.style.display = spn.vis ? 'block' : 'none'; b.style.left = spn.x + 'px'; b.style.top = spn.y + 'px'; b.children[0].style.transform = `scaleX(${Math.max(0, e.hp / e.maxHp)})`; b.children[1].style.transform = `scaleX(${e.posture / e.maxPosture})`; }
  else { const b = ebars.get(e); if (b) b.style.display = 'none'; }
}
function updateImmortalSwords(e, dt, vis) {
  const n = e.swords.length; for (let i = 0; i < n; i++) { const w = e.swords[i]; w.visible = vis; if (!vis) continue; const a = clockT * 1.2 + i / n * 6.28; const r = e.state === 'windup' ? 2.2 : 3.4;
    w.position.set(e.pos.x + Math.cos(a) * r, e.pos.y + 3 + Math.sin(clockT * 2 + i) * .4, e.pos.z + Math.sin(a) * r); w.lookAt(w.position.x, w.position.y + (e.state === 'windup' ? 1 : -1), w.position.z); }
}
function startEnemyAtk(e, a) {
  e.atk = a; e.state = 'windup'; e.stT = 0;
  if (a.type === 'aoe') e.ind = addInd(e.pos.x, e.pos.z, a.radius, a.windup);
  if (a.type === 'leap') { e.leapFrom = e.pos.clone(); e.leapTo = P.pos.clone().add(P.vel.clone().multiplyScalar(.4)); e.ind = addInd(e.leapTo.x, e.leapTo.z, a.radius, a.windup + a.active); }
  if (e.boss && Math.random() < .5) SFX.swing();
}
function beginActive(e) {
  const a = e.atk; const f = new V3(Math.sin(e.facing), 0, Math.cos(e.facing));
  if (a.type === 'melee') { const d = enemyDist(e, P.pos); const ang = Math.abs(wrapA(Math.atan2(P.pos.x - e.pos.x, P.pos.z - e.pos.z) - e.facing)); if (d < a.range + .7 && (ang < 1.3 || d < e.d.radius + .8) && Math.abs(P.pos.y - e.pos.y) < 2.6) hurtPlayer(e.dmg * a.dmg, e.pos, e, 'melee'); SFX.swing(); }
  if (a.type === 'aoe') { if (e.ind) { removeInd(e.ind); e.ind = null; } const g = terrainH(e.pos.x, e.pos.z); ringBurst(e.pos.x, g, e.pos.z, a.radius, e.d.id === 'serpent' ? 0x9fe8ff : 0xffb347, .5); if (dxz(e.pos, P.pos) < a.radius && P.pos.y - g < 2.6) hurtPlayer(e.dmg * a.dmg, e.pos, e, 'aoe'); SFX.boom(); if (SETTINGS.shake) shake = Math.max(shake, .3); }
  if (a.type === 'proj') { const base = new V3(P.pos.x - e.pos.x, 0, P.pos.z - e.pos.z).normalize(); const from = e.pos.clone().add(new V3(0, e.height * .55, 0));
    for (let i = 0; i < a.count; i++) { const off = a.count > 1 ? (i / (a.count - 1) - .5) * a.spread : 0; const dir = base.clone().applyAxisAngle(new V3(0, 1, 0), off); dir.y = (P.pos.y + 1 - from.y) / Math.max(4, dxz(e.pos, P.pos)); addProj(from.clone().addScaledVector(dir, 1.2), dir, a.speed, e.dmg * a.dmg, a.color, 'enemy', { homing: a.homing, sword: e.d.id === 'immortal', life: a.homing ? 3.5 : 2.5, src: e }); } SFX.qi(); }
  if (a.type === 'dash') e.dashDir = f.clone();
  if (a.type === 'rain') for (let i = 0; i < a.count; i++) { const an = Math.random() * 6.28, r = i === 0 ? 0 : rand(2, 8); addStrike(P.pos.x + Math.cos(an) * r, P.pos.z + Math.sin(an) * r, a.radius, 1 + i * .14, e.dmg * a.dmg, a.fx, 'enemy'); }
}
function activeTick(e, dt) {
  const a = e.atk;
  if (a.type === 'dash') { e.pos.addScaledVector(e.dashDir, a.speed * dt); if (!e.hitOnce && dxz(e.pos, P.pos) < e.d.radius + 1.4 && Math.abs(P.pos.y - e.pos.y) < 2.6) { e.hitOnce = true; hurtPlayer(e.dmg * a.dmg, e.pos, e, 'melee'); } if (e.stT >= a.active) endActive(e); return; }
  if (a.type === 'leap') { const k = clamp(e.stT / a.active, 0, 1); e.pos.x = lerp(e.leapFrom.x, e.leapTo.x, k); e.pos.z = lerp(e.leapFrom.z, e.leapTo.z, k); const g = terrainH(e.pos.x, e.pos.z); e.pos.y = lerp(e.leapFrom.y, g, k) + Math.sin(k * Math.PI) * 10; if (e.ind) e.ind.t = a.windup + e.stT;
    if (k >= 1) { if (e.ind) { removeInd(e.ind); e.ind = null; } ringBurst(e.pos.x, g, e.pos.z, a.radius, 0xffe14a, .55); bolt(e.pos.x, e.pos.z, 0xfff6a0, 30); if (dxz(e.pos, P.pos) < a.radius && P.pos.y - g < 2.6) hurtPlayer(e.dmg * a.dmg, e.pos, e, 'aoe'); SFX.boom(); SFX.thunder(); if (SETTINGS.shake) shake = .6; endActive(e); } return; }
  if (e.stT >= .15) endActive(e);
}
function endActive(e) { e.state = 'recover'; e.stT = 0; }
function updateSerpentModel(e, dt) {
  const m = e.model; const t = clockT; m.head.position.set(e.pos.x, e.pos.y + 1.8 + Math.sin(t * 2) * .3, e.pos.z); m.head.rotation.y = e.facing;
  let rx = 0; if (e.state === 'windup') rx = -.4; else if (e.state === 'active') rx = .35; else if (e.state === 'broken') rx = .5; m.head.rotation.x = DAMP(m.head.rotation.x, rx, 12, dt);
  let prev = m.head.position; const sp = 1.7;
  for (let i = 0; i < m.segs.length; i++) { const s = m.segs[i].position; const dx = s.x - prev.x, dz = s.z - prev.z; const l = Math.hypot(dx, dz) || 1; if (l > sp) { s.x = prev.x + dx / l * sp; s.z = prev.z + dz / l * sp; } const g = Math.max(terrainH(s.x, s.z), WATER - .5); s.y = g + 1.2 * (1 - i / 32) + Math.sin(t * 3 - i * .5) * .35; m.segs[i].lookAt(prev.x, s.y, prev.z); prev = s; }
}

/* ---------------- player update ---------------- */
let hitstop = 0, shake = 0;
const cam = { yaw: Math.PI, pitch: .22, dist: 5.4, photo: false };
function updatePlayer(dt) {
  const p = P;
  if (p.dead) { p.deadT += dt; if (PC) { PC.root.rotation.x = DAMP(PC.root.rotation.x, -Math.PI / 2 + .1, 3, dt); PC.update(dt, { speed: 0, time: clockT, vel: p.vel.set(0, 0, 0) }); } if (p.deadT > 3.2) { if (PC) PC.root.rotation.x = 0; respawn(); } return; }
  p.iframes = Math.max(0, p.iframes - dt); p.parryT -= dt; p.combatT -= dt;
  if (PC && PC.weaponR && PC.drawn && p.combatT <= 0 && !p.action) PC.setDrawn(false);
  const mv = moveInput(), mlen = mv.length(); const mH = maxHP(), mQ = maxQi(), mS = maxSta();
  p.sprinting = shiftHeld && performance.now() - shiftDown > 200 && mlen > .1 && p.sta > 0 && !p.action && !p.flying;
  if (p.meditating && (mlen > .1 || !p.onGround)) p.meditating = false;
  if (p.action) {
    p.actT += dt; const A = p.A; const t = p.actT / p.actDur;
    if (A.hit && !p.hitDone && t >= A.hit) { p.hitDone = true; playerHit(A); slashFx(A.slash, null, p.action === 'heavy'); }
    if (p.action === 'palm' && !p.hitDone && t >= .4) { p.hitDone = true; const f = new V3(Math.sin(p.facing), 0, Math.cos(p.facing)); const c = p.pos.clone().addScaledVector(f, 3); ringBurst(c.x, p.pos.y, c.z, 6, 0xcfe6ff, .5); for (let i = 0; i < 4; i++) bolt(c.x + rand(-3, 3), c.z + rand(-3, 3), 0xcfe6ff, 18); SFX.thunder(); if (SETTINGS.shake) shake = .4;
      for (const e of enemies) { if (e.dead) continue; if (enemyDist(e, c) < 6 + e.d.radius) damageEnemy(e, baseDmg() * 2.6, 3); } }
    if (p.action === 'drink' && !p.drinkHealed && t > .5) { p.drinkHealed = true; const h = mH * .5; p.hp = Math.min(mH, p.hp + h); dmgNum(p.pos.clone().add(new V3(0, 2.2, 0)), '+' + Math.round(h), 'heal'); ringBurst(p.pos.x, p.pos.y, p.pos.z, 2, 0x8ff0c0, .6); }
    if (t >= 1) { const w = W(); if (p.queued && p.action.startsWith('light') && p.sta > 0) { p.combo = (p.combo + 1) % w.combo; faceTarget(); startAction('light' + (p.combo + 1)); SFX.swing(); } else { p.action = null; p.combo = 0; } }
  }
  const target = new V3(); let ctrl = p.onGround ? 14 : 4;
  if (p.flying) {
    const fwd = new V3(Math.sin(cam.yaw) * Math.cos(cam.pitch), -Math.sin(cam.pitch) * .9, Math.cos(cam.yaw) * Math.cos(cam.pitch)); let ix = 0, iz = 0;
    if (keys.KeyW || keys.ArrowUp) iz++; if (keys.KeyS || keys.ArrowDown) iz--; if (keys.KeyA) ix--; if (keys.KeyD) ix++; iz += touch.my; ix += touch.mx;
    const rt = new V3(-Math.cos(cam.yaw), 0, Math.sin(cam.yaw)); const spd = shiftHeld ? 42 : 24; const v = fwd.multiplyScalar(iz * spd).addScaledVector(rt, ix * spd * .7);
    if (keys.Space || touch.jump) v.y += 14; if (keys.ControlLeft || keys.KeyX) v.y -= 14;
    p.vel.lerp(v, 1 - Math.exp(-dt * 4)); p.pos.addScaledVector(p.vel, dt); p.qi -= dt * (shiftHeld ? 6 : 3); if (p.vel.lengthSq() > 1) p.facing = Math.atan2(p.vel.x, p.vel.z);
    const g = groundAt(p.pos.x, p.pos.z, p.pos.y); if (p.pos.y < g + .6) { p.pos.y = g + .6; if (p.vel.y < 0) p.vel.y = 0; } if (p.pos.y > 400) p.pos.y = 400;
    if (p.qi <= 0) { p.qi = 0; p.flying = false; flySword.visible = false; logMsg('Your qi runs dry. You drop from the sky.'); p.vy = 0; }
    flySword.position.set(p.pos.x, p.pos.y + .02, p.pos.z); flySword.rotation.set(0, p.facing, 0); p.onGround = false;
  } else {
    if (p.action === 'dodge') { const t = p.actT / p.actDur; target.copy(p.dodgeDir).multiplyScalar(t < .75 ? 12 : 4); ctrl = 30; }
    else if (p.action && p.A.lunge) { const t = p.actT / p.actDur; const f = new V3(Math.sin(p.facing), 0, Math.cos(p.facing)); let lg = p.A.lunge; if (p.lock && !p.lock.dead && enemyDist(p.lock, p.pos) < p.lock.d.radius + 1.5) lg = 0; if (t > .15 && t < .55) target.copy(f).multiplyScalar(lg); ctrl = 20; }
    else if (p.action) { target.set(0, 0, 0); ctrl = 10; }
    else if (!p.meditating) { let spd = p.sprinting ? 11 : 6; if (p.onWater && !p.sprinting) spd *= .5; if (p.gliding) spd = 12; target.copy(mv).multiplyScalar(spd); }
    p.vel.x = DAMP(p.vel.x, target.x, ctrl, dt); p.vel.z = DAMP(p.vel.z, target.z, ctrl, dt); p.pos.x += p.vel.x * dt; p.pos.z += p.vel.z * dt;
    if (!p.action && mlen > .1 && !p.meditating) { const lockFace = p.lock && !p.lock.dead && !p.sprinting; const want = lockFace ? Math.atan2(p.lock.pos.x - p.pos.x, p.lock.pos.z - p.pos.z) : Math.atan2(mv.x, mv.z); p.facing += wrapA(want - p.facing) * Math.min(1, dt * 11); }
    else if (p.lock && !p.lock.dead && !p.action && !p.meditating) { const want = Math.atan2(p.lock.pos.x - p.pos.x, p.lock.pos.z - p.pos.z); p.facing += wrapA(want - p.facing) * Math.min(1, dt * 8); }
    const holdJump = keys.Space || touch.jump; p.gliding = !p.onGround && p.vy < 0 && holdJump && !p.action && p.airT > .25;
    p.vy -= (p.gliding ? 5 : 26) * dt; if (p.gliding) p.vy = Math.max(p.vy, -2.6); p.pos.y += p.vy * dt;
    let g = groundAt(p.pos.x, p.pos.z, p.pos.y); const terr = terrainH(p.pos.x, p.pos.z); p.onWater = false;
    if (terr < WATER - .3 && g <= WATER) { if (p.sprinting && p.sta > 0) { g = WATER; p.onWater = true; if (Math.random() < dt * 12) ringBurst(p.pos.x, WATER - .2, p.pos.z, 1.2, 0xffffff, .5); } else { g = Math.max(terr, WATER - 1.15); p.onWater = true; } }
    if (p.pos.y <= g) { if (!p.onGround && p.airT > .5) { ringBurst(p.pos.x, g, p.pos.z, 1.4, 0xffffff, .3); SFX.step(p.onWater); } p.pos.y = g; p.vy = 0; p.onGround = true; p.jumps = 0; p.airT = 0; }
    else { p.onGround = p.pos.y - g < .05; if (!p.onGround) p.airT += dt; }
  }
  if (!(p.flying && p.pos.y > terrainH(p.pos.x, p.pos.z) + 10)) pushOut(p.pos, .4);
  p.pos.x = clamp(p.pos.x, -HALF + 25, HALF - 25); p.pos.z = clamp(p.pos.z, -HALF + 25, HALF - 25);
  const seals = ['fox', 'ape', 'serpent'].filter(k => S.bosses[k]).length; barrier.visible = seals < 3;
  if (seals < 3) { const bd = Math.hypot(p.pos.x - LOC.summit.x, p.pos.z - LOC.summit.z); if (bd < 32) { const k = 32 / bd; p.pos.x = LOC.summit.x + (p.pos.x - LOC.summit.x) * k; p.pos.z = LOC.summit.z + (p.pos.z - LOC.summit.z) * k; if (!p.barMsg || clockT - p.barMsg > 4) { p.barMsg = clockT; logMsg(`A Heavenly barrier bars the way. Heaven Seals: ${seals}/3`); } } }
  if (p.action || p.sprinting) p.staDelay = Math.max(p.staDelay, p.sprinting ? .3 : 0); p.staDelay -= dt;
  if (p.sprinting) p.sta -= dt * (p.onWater ? 16 : 10); else if (p.staDelay <= 0) p.sta = Math.min(mS, p.sta + dt * (p.meditating ? 60 : 40));
  if (p.gliding) p.sta = Math.max(0, p.sta - dt * 4);
  if (!p.flying) p.qi = Math.min(mQ, p.qi + dt * (p.meditating ? 14 : 1.6));
  if (p.meditating) { const sp = nearSpring(); gainCult(dt * (sp ? 12 : 2) * (1 + S.realm * .25) * (nearMusician() ? 1.5 : 1)); p.hp = Math.min(mH, p.hp + dt * mH * .03); }
  p.hp = Math.min(p.hp, mH); if (p.pos.y < -40) p.pos.y = terrainH(p.pos.x, p.pos.z);
  const hs = Math.hypot(p.vel.x, p.vel.z); p.moveAmt = DAMP(p.moveAmt, hs / 6, 10, dt);
  const prevPh = p.phase; p.phase += dt * (2 + hs * 1.9);
  if (p.onGround && hs > 1 && Math.floor(prevPh / Math.PI) !== Math.floor(p.phase / Math.PI)) SFX.step(p.onWater);
  if (PC) {
    PC.root.position.copy(p.pos); if (p.onWater && !p.sprinting && terrainH(p.pos.x, p.pos.z) < WATER - .3) PC.root.position.y = p.pos.y;
    PC.root.rotation.y = p.facing; PC.root.visible = !(p.iframes > 0 && p.action !== 'dodge' && p.action !== 'parry' && Math.floor(clockT * 30) % 2 === 0);
    PC.update(dt, { speed: p.flying ? 0 : p.moveAmt, phase: p.phase, action: p.meditating ? null : p.action, t: p.action ? p.actT / p.actDur : 0, time: clockT, air: !p.onGround && !p.flying, glide: p.gliding, fly: p.flying, sprint: p.sprinting, meditate: p.meditating, vel: p.vel });
  }
  if (p.lock && (p.lock.dead || dxz(p.lock.pos, p.pos) > 50)) p.lock = null;
}
function updateProjs(dt) {
  for (let i = projs.length - 1; i >= 0; i--) {
    const pr = projs[i]; pr.life -= dt;
    if (pr.homing && pr.owner === 'enemy') { const to = P.pos.clone().add(new V3(0, 1, 0)).sub(pr.mesh.position).normalize().multiplyScalar(pr.speed); pr.vel.lerp(to, Math.min(1, dt * pr.homing * .5)); pr.vel.setLength(pr.speed); }
    pr.mesh.position.addScaledVector(pr.vel, dt); pr.mesh.lookAt(pr.mesh.position.clone().add(pr.vel)); let dead = pr.life <= 0;
    if (pr.mesh.position.y < terrainH(pr.mesh.position.x, pr.mesh.position.z) - .2) dead = true;
    if (pr.owner === 'enemy') { if (!P.dead && pr.mesh.position.distanceTo(P.pos.clone().add(new V3(0, 1, 0))) < pr.radius + .3) {
      const r = hurtPlayer(pr.dmg, pr.mesh.position, pr.src, 'proj'); if (r === 'parried') { pr.owner = 'player'; pr.vel.negate().multiplyScalar(1.3); pr.dmg *= 1.5; pr.hit = new Set(); pr.life = 2; pr.homing = 0; continue; } dead = true; } }
    else for (const e of enemies) { if (e.dead || pr.hit.has(e)) continue; const ep = e.pos.clone().add(new V3(0, e.height * .4, 0)); const d = e.model.kind === 'serpent' ? enemyDist(e, pr.mesh.position) : ep.distanceTo(pr.mesh.position); if (d < pr.radius + e.d.radius) { pr.hit.add(e); damageEnemy(e, pr.dmg * rand(.9, 1.1), 1.5); SFX.hit(); if (!pr.pierce) { dead = true; break; } } }
    if (dead) { scene.remove(pr.mesh); projs.splice(i, 1); }
  }
}
function updateStrikes(dt) {
  for (let i = strikes.length - 1; i >= 0; i--) {
    const s = strikes[i]; s.t -= dt; s.ind.t = s.ind.dur - s.t; if (s.t > 0) continue; removeInd(s.ind); strikes.splice(i, 1);
    const g = terrainH(s.x, s.z);
    if (s.fx === 'thunder' || s.fx === 'trib') { bolt(s.x, s.z, s.fx === 'trib' ? 0xd8c8ff : 0xfff6a0, 60); SFX.thunder(); if (s.fx === 'trib') flashWhite(.3); }
    else if (s.fx === 'ice') spikes(s.x, s.z, 0x9fe8ff, 'ice'); else if (s.fx === 'sword' || s.fx === 'psword') spikes(s.x, s.z, s.fx === 'psword' ? auraCol.getHex() : 0xc59aff, 'sword'); else if (s.fx === 'fire') fireBurst(s.x, s.z);
    if (SETTINGS.shake) shake = Math.max(shake, .2);
    if (s.owner === 'player') { for (const e of enemies) { if (e.dead) continue; if (enemyDist(e, { x: s.x, z: s.z }) < s.r + e.d.radius) damageEnemy(e, s.dmg, 1.5); } SFX.hit(); }
    else if (Math.hypot(P.pos.x - s.x, P.pos.z - s.z) < s.r && P.pos.y - g < 3) hurtPlayer(s.dmg, { x: s.x, z: s.z }, null, s.owner === 'trib' ? 'trib' : 'aoe');
  }
}
function updateFx(dt) {
  for (let i = fxs.length - 1; i >= 0; i--) { const f = fxs[i]; f.life -= dt; if (f.update) f.update(f, Math.max(0, f.life / f.max)); if (f.life <= 0) { scene.remove(f.mesh); fxs.splice(i, 1); } }
  for (const o of inds) { const k = clamp(o.t / o.dur, 0, 1); o.fill.scale.setScalar(Math.max(.01, o.r * k)); o.g.children[0].material.opacity = .55 + .4 * Math.sin(clockT * 20); }
}
function updateCamera(dt) {
  const target = P.pos.clone().add(new V3(0, P.meditating ? .9 : 1.55, 0));
  if (P.lock && !P.lock.dead) { const want = Math.atan2(P.lock.pos.x - P.pos.x, P.lock.pos.z - P.pos.z); cam.yaw += wrapA(want - cam.yaw) * Math.min(1, dt * 5); cam.pitch = DAMP(cam.pitch, .22, 3, dt); }
  const dir = new V3(Math.sin(cam.yaw) * Math.cos(cam.pitch), -Math.sin(cam.pitch), Math.cos(cam.yaw) * Math.cos(cam.pitch));
  let dist = cam.dist + (P.flying ? 4 : 0) + (bossActive ? 2.5 : 0) + (P.sprinting ? .8 : 0);
  const pos = target.clone().addScaledVector(dir, -dist);
  for (let k = 0; k < 4; k++) { const g = terrainH(pos.x, pos.z) + .5; if (pos.y < g - 1.5 && dist > 2.5) { dist *= .85; pos.copy(target).addScaledVector(dir, -dist); } else break; }
  const g = Math.max(terrainH(pos.x, pos.z), WATER) + .5; if (pos.y < g) pos.y = g;
  if (shake > 0) { shake = Math.max(0, shake - dt * 1.8); pos.x += rand(-1, 1) * shake * .3; pos.y += rand(-1, 1) * shake * .3; }
  camera.position.lerp(pos, 1 - Math.exp(-dt * 16)); camera.lookAt(target); camera.updateMatrixWorld();
  const fovT = SETTINGS.fov + (P.sprinting || P.flying ? 9 : 0); if (Math.abs(camera.fov - fovT) > .1) { camera.fov = DAMP(camera.fov, fovT, 4, dt); camera.updateProjectionMatrix(); }
}
function updateWorldAnim(dt) {
  for (const h of herbs) { if (!h.alive) { h.t -= dt; if (h.t <= 0) { h.alive = true; h.g.visible = true; } continue; } h.g.visible = Math.abs(h.x - P.pos.x) < 140 && Math.abs(h.z - P.pos.z) < 140; if (h.g.visible) { h.bulb.position.y = .95 + Math.sin(clockT * 2 + h.x) * .08; h.g.rotation.y += dt * .5; } }
  for (const c of crystals) { c.mesh.rotation.y += dt; c.mesh.position.y = c.y + 2 + Math.sin(clockT * 1.5) * .3; }
  for (const id in shrineObjs) { const o = shrineObjs[id]; const on = !!S.shrines[id]; o.orbM.color.copy(col(on ? '#ffe7a3' : '#7fe9d6')).multiplyScalar(2.5); o.orb.position.y = 2.75 + Math.sin(clockT * 2) * .1; }
  for (const sp of springPts) { if (Math.abs(sp.s.x - P.pos.x) > 200 || Math.abs(sp.s.z - P.pos.z) > 200) continue; for (let i = 0; i < sp.sp.length; i++) { sp.arr[i * 3 + 1] += dt * sp.sp[i]; if (sp.arr[i * 3 + 1] > sp.y + 14) sp.arr[i * 3 + 1] = sp.y; } sp.pts.geometry.attributes.position.needsUpdate = true; }
  barrier.material.opacity = .12 + Math.sin(clockT * 2) * .05; swordTomb.aura.material.opacity = S.tomb ? .03 : .06 + Math.sin(clockT) * .02;
  MAT.lantern.emissiveIntensity = lerp(3, .6, LIGHT.dayF);
  if (lostMesh) lostMesh.children[0].rotation.y += dt * 2;
  updateNPCs(dt);
}
const _zero = new V3();
