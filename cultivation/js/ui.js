'use strict';
/* UI: HUD, input, menus, map, touch controls, character creator, photo mode, settings, main loop. */

/* ---------------- HUD helpers ---------------- */
const dmgLayer = $('dmg'); const nums = []; const _sv = new V3();
function toScreen(v) { _sv.copy(v).project(camera); return { x: (_sv.x * .5 + .5) * innerWidth, y: (-_sv.y * .5 + .5) * innerHeight, vis: _sv.z < 1 && _sv.z > -1 }; }
function dmgNum(pos, val, cls) { const el = document.createElement('div'); el.className = 'num ' + (cls || ''); el.textContent = typeof val === 'number' ? Math.round(val) : val; dmgLayer.appendChild(el); nums.push({ el, pos: pos.clone(), t: 0, dx: rand(-20, 20) }); }
function logMsg(t) { const l = $('log'); const d = document.createElement('div'); d.textContent = t; l.appendChild(d); setTimeout(() => { d.style.opacity = 0; }, 4500); setTimeout(() => d.remove(), 5600); while (l.children.length > 5) l.firstChild.remove(); }
let bannerTO = null;
function banner(t, s, colr, dur) { $('bannerT').textContent = t; $('bannerS').textContent = s || ''; $('bannerT').style.color = colr || 'var(--paper)'; $('banner').style.opacity = 1; clearTimeout(bannerTO); bannerTO = setTimeout(() => $('banner').style.opacity = 0, dur || 3200); }
function flashRed() { gradePass.uniforms.uRed.value = .9; }
function flashWhite(v) { gradePass.uniforms.uFlash.value = v || .6; }
const ebars = new Map();
function ebarFor(e) { let b = ebars.get(e); if (!b) { b = document.createElement('div'); b.className = 'ebar'; b.innerHTML = '<i></i><u></u>'; dmgLayer.appendChild(b); ebars.set(e, b); } return b; }
let bossActive = null;
function showBoss(e) { bossActive = e; $('boss').style.display = 'block'; $('bossName').textContent = e.d.name; }
function hideBoss() { bossActive = null; $('boss').style.display = 'none'; }

/* ---------------- input ---------------- */
const keys = {}; let mouseLocked = false; const touch = { mx: 0, my: 0, jump: false };
let shiftDown = 0, shiftHeld = false;
function moveInput() { let ix = 0, iz = 0; if (keys.KeyW || keys.ArrowUp) iz += 1; if (keys.KeyS || keys.ArrowDown) iz -= 1; if (keys.KeyA || keys.ArrowLeft) ix -= 1; if (keys.KeyD || keys.ArrowRight) ix += 1; ix += touch.mx; iz += touch.my; const l = Math.hypot(ix, iz); if (l > 1) { ix /= l; iz /= l; } const fx = Math.sin(cam.yaw), fz = Math.cos(cam.yaw); return new V3(fx * iz - fz * ix, 0, fz * iz + fx * ix); }
function lockPointer() { if (isTouch) return; try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => { }); } catch (e) { } }
addEventListener('keydown', e => {
  if (e.target && e.target.tagName === 'INPUT' && e.target.type === 'text') return;
  if (['Space', 'Tab', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault(); keys[e.code] = true; if (e.repeat) return; onKey(e.code);
});
addEventListener('keyup', e => { keys[e.code] = false; if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight') && state === 'play' && !menu) { if (performance.now() - shiftDown < 210 && !P.flying) tryDodge(); shiftHeld = false; } });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; shiftHeld = false; });
let pauseAt = 0;
function onKey(c) {
  initAudio();
  if (state === 'dialog') { if (c === 'KeyE' || c === 'Space' || c === 'Enter') nextDialog(); const d = { Digit1: 0, Digit2: 1, Digit3: 2 }[c]; if (d != null) chooseDialog(d); return; }
  if (state === 'photo') { if (c === 'KeyP' || c === 'Escape') exitPhoto(); if (c === 'KeyH') $('photoHint').hidden = !$('photoHint').hidden; return; }
  if (c === 'Escape') { if (menu) { if (performance.now() - pauseAt < 400) return; closeMenus(); } else if (state === 'play') openPause(); return; }
  if (c === 'KeyM') { if (menu === 'map') closeMenus(); else if (state === 'play' && !menu) openMap(); return; }
  if (state !== 'play' || menu) return;
  if (c === 'ShiftLeft' || c === 'ShiftRight') { shiftDown = performance.now(); shiftHeld = true; }
  if (c === 'KeyQ') tryDodge(); if (c === 'Space') tryJump(); if (c === 'KeyV') tryParry();
  if (c === 'Digit1') castSkill(1); if (c === 'Digit2') castSkill(2); if (c === 'Digit3') castSkill(3);
  if (c === 'KeyR') tryDrink(); if (c === 'KeyE') interact(); if (c === 'KeyC') toggleMeditate(); if (c === 'KeyB') tryBreakthrough(); if (c === 'KeyF') toggleFly(); if (c === 'KeyT') toggleLock(); if (c === 'KeyP') enterPhoto();
}
let dragLook = false;
canvas.addEventListener('mousedown', e => {
  initAudio(); dragLook = true;
  if (state === 'photo') { if (!mouseLocked) lockPointer(); return; }
  if (state !== 'play' || menu) return; if (!mouseLocked) lockPointer();
  if (e.button === 0) tryAttack(false); else if (e.button === 2) tryAttack(true); else if (e.button === 1) { e.preventDefault(); toggleLock(); }
});
addEventListener('mouseup', () => { dragLook = false; });
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('mousemove', e => {
  if (state === 'creator') { if (dragLook) creatorSpin += e.movementX * .01; return; }
  if ((state !== 'play' && state !== 'photo') || menu) return;
  if (mouseLocked || (dragLook && !isTouch)) { const k = SETTINGS.sens; cam.yaw -= e.movementX * .0024 * k; cam.pitch = clamp(cam.pitch + e.movementY * .002 * k * (SETTINGS.invertY ? -1 : 1), -.6, 1.3); }
});
addEventListener('wheel', e => { if (state === 'creator') { creatorZoom = clamp(creatorZoom + Math.sign(e.deltaY) * .3, 1.2, 5); return; } if (state === 'photo') { camera.fov = clamp(camera.fov + Math.sign(e.deltaY) * 3, 15, 100); camera.updateProjectionMatrix(); return; } cam.dist = clamp(cam.dist + Math.sign(e.deltaY) * .6, 2.2, 14); }, { passive: true });
document.addEventListener('pointerlockchange', () => { const was = mouseLocked; mouseLocked = document.pointerLockElement === canvas; if (was && !mouseLocked && state === 'play' && !menu) openPause(); });

/* ---------------- touch ---------------- */
if (isTouch) {
  document.body.classList.add('touch'); $('touch').style.display = 'block';
  const T = $('touch');
  const btns = [['ATK', 'big', 96, 30, () => tryAttack(false)], ['HVY', '', 28, 100, () => tryAttack(true)], ['ROLL', '', 112, 118, () => tryDodge()], ['JUMP', '', 184, 44, () => { touch.jump = true; tryJump(); }, () => { touch.jump = false; }], ['V', '', 196, 116, () => tryParry()],
    ['1', 'sm', 28, 184, () => castSkill(1)], ['2', 'sm', 80, 184, () => castSkill(2)], ['3', 'sm', 132, 184, () => castSkill(3)], ['R', 'sm', 184, 184, () => tryDrink()], ['E', 'sm', 250, 40, () => interact()], ['C', 'sm', 250, 92, () => toggleMeditate()], ['F', 'sm', 250, 144, () => toggleFly()], ['B', 'sm', 250, 196, () => tryBreakthrough()], ['LOCK', 'sm', 302, 40, () => toggleLock()]];
  for (const [l, c, r, b, fn, up] of btns) { const el = document.createElement('button'); el.className = 'tb ' + c; el.textContent = l; el.style.right = `calc(${r}px + env(safe-area-inset-right,0px))`; el.style.bottom = `calc(${b}px + env(safe-area-inset-bottom,0px))`;
    el.addEventListener('touchstart', ev => { ev.preventDefault(); initAudio(); if (state === 'dialog') { nextDialog(); return; } if (state === 'play' && !menu) fn(); }, { passive: false }); if (up) el.addEventListener('touchend', ev => { ev.preventDefault(); up(); }, { passive: false }); T.appendChild(el); }
  [['MAP', () => { if (menu === 'map') closeMenus(); else if (state === 'play' && !menu) openMap(); }], ['II', () => { if (state === 'play' && !menu) openPause(); }]].forEach(([l, fn], i) => { const el = document.createElement('button'); el.className = 'tb sm'; el.textContent = l; el.style.left = '50%'; el.style.marginLeft = (i * 52 - 50) + 'px'; el.style.top = 'calc(10px + env(safe-area-inset-top,0px))'; el.addEventListener('touchstart', ev => { ev.preventDefault(); fn(); }, { passive: false }); T.appendChild(el); });
  const joy = $('joy'), knob = joy.querySelector('i'); let jid = null, jc = { x: 0, y: 0 }, lookId = null, lx = 0, ly = 0;
  joy.addEventListener('touchstart', e => { e.preventDefault(); const t = e.changedTouches[0]; jid = t.identifier; const r = joy.getBoundingClientRect(); jc = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, { passive: false });
  addEventListener('touchstart', e => { for (const t of e.changedTouches) if (t.target === canvas && lookId === null && t.clientX > innerWidth * .35) { lookId = t.identifier; lx = t.clientX; ly = t.clientY; } if (state === 'dialog' && e.target === canvas) nextDialog(); }, { passive: false });
  addEventListener('touchmove', e => { for (const t of e.changedTouches) {
    if (t.identifier === jid) { let dx = (t.clientX - jc.x) / 55, dy = (t.clientY - jc.y) / 55; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } touch.mx = dx; touch.my = -dy; knob.style.transform = `translate(${dx * 38}px,${dy * 38}px)`; }
    if (t.identifier === lookId) { if (state === 'creator') creatorSpin += (t.clientX - lx) * .012; else { cam.yaw -= (t.clientX - lx) * .006 * SETTINGS.sens; cam.pitch = clamp(cam.pitch + (t.clientY - ly) * .004 * SETTINGS.sens, -.6, 1.3); } lx = t.clientX; ly = t.clientY; } }
    if (e.target === canvas || e.target === joy) e.preventDefault(); }, { passive: false });
  const end = e => { for (const t of e.changedTouches) { if (t.identifier === jid) { jid = null; touch.mx = touch.my = 0; knob.style.transform = ''; } if (t.identifier === lookId) lookId = null; } };
  addEventListener('touchend', end); addEventListener('touchcancel', end);
}

/* ---------------- dialog ---------------- */
let dlg = null;
function openDialog(npc) { dlg = { npc, i: 0, lines: npc.talk ? npc.talk() : npc.lines }; state = 'dialog'; $('dialog').style.display = 'block'; showDlg(); if (mouseLocked) document.exitPointerLock(); SFX.page(); }
function curLine() { const l = dlg.lines[dlg.i]; return typeof l === 'string' ? { t: l } : l; }
function showDlg() {
  const l = curLine(); $('dlgWho').textContent = dlg.npc.name + (dlg.npc.title ? ' · ' + dlg.npc.title : ''); $('dlgTxt').textContent = l.t;
  const ch = $('dlgCh'); ch.innerHTML = (l.choices || []).map((c, i) => `<button data-i="${i}"><kbd>${i + 1}</kbd>${c.label}</button>`).join(''); ch.hidden = !l.choices; $('dlgMore').hidden = !!l.choices;
  ch.querySelectorAll('button').forEach(b => b.onclick = e => { e.stopPropagation(); chooseDialog(+b.dataset.i); });
}
function chooseDialog(i) { if (!dlg) return; const l = curLine(); if (!l.choices || !l.choices[i]) return; SFX.page(); const res = l.choices[i].fn(); if (res && res.length) { dlg.lines = res; dlg.i = 0; showDlg(); } else endDialog(); }
function endDialog() { const n = dlg.npc; dlg = null; $('dialog').style.display = 'none'; state = 'play'; if (n.onEnd) n.onEnd(); }
function nextDialog() { if (!dlg || curLine().choices) return; dlg.i++; SFX.page(); if (dlg.i >= dlg.lines.length) { endDialog(); return; } showDlg(); }
$('dialog').addEventListener('click', nextDialog);

/* ---------------- menus ---------------- */
const KEYS = [['WASD / Arrows', 'Move'], ['Mouse', 'Look (click to capture)'], ['Shift hold / tap', 'Qinggong sprint / Roll (invincible)'], ['Space', 'Jump · double jump · hold to glide'], ['Left click', 'Light combo'], ['Right click', 'Heavy strike'], ['V', 'Deflect: perfect timing breaks posture'], ['T / Middle click', 'Lock on'], ['1 · 2 · 3', 'Azure Crescent · Thunder Palm · Sword Rain'], ['R', 'Drink from the Jade Gourd'], ['C · B', 'Meditate · Attempt breakthrough'], ['F', 'Sword Flight (Core Formation)'], ['E', 'Interact'], ['M', 'World map'], ['P', 'Photo mode'], ['Mouse wheel', 'Camera distance']];
$('keyTable').innerHTML = KEYS.map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join('');
function closeMenus() {
  for (const id of ['pause', 'shrine', 'mapScreen']) $(id).hidden = true; const wasShrine = menu === 'shrine'; menu = null; if (wasShrine) writeSave();
  if (state === 'titlehelp') { state = 'title'; $('title').hidden = false; $('btnResume').textContent = 'Resume'; }
}
function openPause() { pauseAt = performance.now(); menu = 'pause'; $('pause').hidden = false; renderSettings(); setPauseTab('controls'); if (mouseLocked) document.exitPointerLock(); }
function setPauseTab(t) { document.querySelectorAll('#pause .tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === t)); $('pControls').hidden = t !== 'controls'; $('pSettings').hidden = t !== 'settings'; $('pJourney').hidden = t !== 'journey'; if (t === 'journey') renderJourney(); }
document.querySelectorAll('#pause .tabs button').forEach(b => b.onclick = () => setPauseTab(b.dataset.tab));
$('btnResume').onclick = () => closeMenus();
let resetArm = false;
$('btnReset').onclick = () => { if (!resetArm) { resetArm = true; $('btnReset').textContent = 'Click again to confirm'; setTimeout(() => { resetArm = false; $('btnReset').textContent = 'Abandon Save'; }, 3000); return; } try { localStorage.removeItem(SAVE_KEY); localStorage.removeItem(OLD_SAVE_KEY); } catch (e) { } S = freshSave(); closeMenus(); openCreator('new'); };
function renderJourney() {
  const t = Math.floor(S.playTime / 60);
  $('pJourney').innerHTML = `<div class="stat"><div><b>${escapeHtml(S.look.name)}</b><small>${REALMS[S.realm]} · ${W().name}</small></div><div></div><div></div></div>` +
    [['Heaven Seals', ['fox', 'ape', 'serpent'].filter(k => S.bosses[k]).length + ' / 3'], ['Foes defeated', S.kills], ['Perfect deflects', S.deflects], ['Deaths', S.deaths], ['Shrines awakened', Object.keys(S.shrines).length + ' / ' + SHRINES.length], ['Qi crystals', Object.keys(S.crystals).length + ' / ' + crystals.length], ['Sword Intent', S.tomb ? 'Awakened' : 'Dormant'], ['Blade temper', (S.blade || 0) + ' / 5'], ['Favours done', ['lin', 'gu'].filter(k => S.npc && S.npc[k] && S.npc[k].q === 'done').length + ' / 2'], ['Time on the path', `${Math.floor(t / 60)}h ${t % 60}m`]]
      .map(([a, b]) => `<div class="stat"><div><b>${a}</b></div><div class="v">${b}</div><div></div></div>`).join('');
}
function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function renderSettings() {
  const q = Object.keys(QUALITY).map(k => `<button data-q="${k}" class="${SETTINGS.quality === k ? 'on' : ''}">${QUALITY[k].label}</button>`).join('');
  const sl = (id, label, min, max, step, val) => `<label class="srow"><span>${label}</span><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}"></label>`;
  const tg2 = (id, label, on) => `<label class="srow"><span>${label}</span><input type="checkbox" id="${id}" ${on ? 'checked' : ''}></label>`;
  $('pSettings').innerHTML = `<div class="srow"><span>Graphics</span><div class="row">${q}</div></div>` + sl('sFov', 'Field of view', 45, 90, 1, SETTINGS.fov) + sl('sSens', 'Look sensitivity', .3, 2.5, .05, SETTINGS.sens) + tg2('sInv', 'Invert vertical look', SETTINGS.invertY) + tg2('sShake', 'Camera shake', SETTINGS.shake) + sl('sVol', 'Master volume', 0, 1, .01, SETTINGS.volume) + sl('sMus', 'Music', 0, 1, .01, SETTINGS.music) + `<p class="note">Lower graphics if the frame rate drops. Grass density, shadow quality, bloom and draw distance scale with it.</p>`;
  $('pSettings').querySelectorAll('button[data-q]').forEach(b => b.onclick = () => { SETTINGS.quality = b.dataset.q; saveSettings(); applyQuality(); renderSettings(); });
  const bind = (id, key, num) => { $(id).oninput = e => { SETTINGS[key] = num ? +e.target.value : e.target.checked; saveSettings(); setVolumes(); if (key === 'fov') { camera.fov = SETTINGS.fov; camera.updateProjectionMatrix(); } }; };
  bind('sFov', 'fov', 1); bind('sSens', 'sens', 1); bind('sInv', 'invertY'); bind('sShake', 'shake'); bind('sVol', 'volume', 1); bind('sMus', 'music', 1);
}
let shrineTab = 'attr', curShrine = null;
function openShrine(s) {
  curShrine = s; menu = 'shrine'; if (mouseLocked) document.exitPointerLock(); P.hp = maxHP(); P.qi = maxQi(); P.sta = maxSta(); P.gourd = S.gourdMax; P.meditating = false; populate(); if (trib) endTrib(false);
  $('shrineTitle').textContent = 'Lotus Shrine · ' + s.name; renderShrine(); $('shrine').hidden = false; writeSave();
}
function lvlCost() { const L = S.stats.vit + S.stats.spi + S.stats.str + S.stats.end - 4; return Math.floor(45 * Math.pow(1.17, L)); }
const STATS = [['vit', 'Vitality', '+22 max health, small damage reduction'], ['spi', 'Spirit', '+16 max qi'], ['str', 'Strength', '+12% weapon damage'], ['end', 'Endurance', '+10 max stamina']];
function renderShrine() {
  document.querySelectorAll('#shrine .tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === shrineTab)); $('tabAttr').hidden = shrineTab !== 'attr'; $('tabTravel').hidden = shrineTab !== 'travel';
  const c = lvlCost();
  $('tabAttr').innerHTML = `<p style="margin-top:0">Spirit stones: <b style="color:var(--paper)">${S.stones}</b> · Next tempering costs <b style="color:var(--gold)">${c}</b></p>` + STATS.map(([k, n, d]) => `<div class="stat"><div><b>${n}</b><small>${d}</small></div><div class="v">${S.stats[k]}</div><button data-stat="${k}" ${S.stones < c ? 'disabled' : ''}>Temper</button></div>`).join('');
  $('tabAttr').querySelectorAll('button[data-stat]').forEach(b => b.onclick = () => { const c2 = lvlCost(); if (S.stones < c2) return; S.stones -= c2; S.stats[b.dataset.stat]++; P.hp = maxHP(); P.qi = maxQi(); P.sta = maxSta(); SFX.pick(); renderShrine(); });
  $('tabTravel').innerHTML = SHRINES.filter(s => S.shrines[s.id]).map(s => `<div class="stat"><div><b>${s.name}</b><small>${s.id === curShrine.id ? 'You are here' : 'Awakened shrine'}</small></div><div></div><button data-go="${s.id}" ${s.id === curShrine.id ? 'disabled' : ''}>Travel</button></div>`).join('') + `<p>Find more shrines by following their pillars of light.</p>`;
  $('tabTravel').querySelectorAll('button[data-go]').forEach(b => b.onclick = () => { const s = SHRINES.find(x => x.id === b.dataset.go); S.lastShrine = s.id; P.pos.set(s.x + 3, terrainH(s.x + 3, s.z + 3), s.z + 3); P.vel.set(0, 0, 0); curShrine = s; closeMenus(); banner(s.name, 'Lotus Shrine', null, 2200); });
}
document.querySelectorAll('#shrine .tabs button').forEach(b => b.onclick = () => { shrineTab = b.dataset.tab; renderShrine(); });
$('btnLeave').onclick = closeMenus;
$('btnMirror').onclick = () => { closeMenus(); openCreator('edit'); };
function openMap() { menu = 'map'; if (mouseLocked) document.exitPointerLock(); $('mapScreen').hidden = false; drawBigMap(); }
$('mapScreen').addEventListener('click', closeMenus);

/* ---------------- maps + compass ---------------- */
const mapImg = document.createElement('canvas'); mapImg.width = mapImg.height = N;
{
  const c = mapImg.getContext('2d'); const id = c.createImageData(N, N);
  for (let iz = 0; iz < N; iz++) for (let ix = 0; ix < N; ix++) { const i = iz * W1 + ix, o = (iz * N + ix) * 4; let r = TCOL[i * 3], g = TCOL[i * 3 + 1], b = TCOL[i * 3 + 2]; const h = HGT[i];
    if (h < WATER) { const k = clamp(-h / 25, 0, 1); r = lerp(.4, .1, k); g = lerp(.66, .32, k); b = lerp(.82, .58, k); }
    const sh = clamp(1 + (HGT[i] - HGT[iz * W1 + Math.max(ix - 1, 0)]) * .05, .65, 1.3); id.data[o] = r * 255 * sh; id.data[o + 1] = g * 255 * sh; id.data[o + 2] = b * 255 * sh; id.data[o + 3] = 255; }
  c.putImageData(id, 0, 0);
}
const w2m = (x, z, S2) => ({ x: (x + HALF) / WORLD * S2, y: (z + HALF) / WORLD * S2 });
function drawMarker(c, x, y, type, sz) {
  c.save(); c.translate(x, y);
  if (type === 'shrine') { c.fillStyle = '#9ff3e3'; c.strokeStyle = '#0d0b14'; c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 - Math.PI / 2; c.ellipse(Math.cos(a) * sz * .45, Math.sin(a) * sz * .45, sz * .35, sz * .2, a, 0, Math.PI * 2); } c.fill(); }
  else if (type === 'shrineOff') { c.strokeStyle = '#9ff3e3'; c.lineWidth = 1.5; c.beginPath(); c.arc(0, 0, sz * .5, 0, Math.PI * 2); c.stroke(); }
  else if (type === 'boss' || type === 'bossDone') { c.fillStyle = type === 'boss' ? '#e04a55' : '#6f6880'; c.strokeStyle = '#0d0b14'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -sz * .8); c.lineTo(sz * .7, 0); c.lineTo(0, sz * .8); c.lineTo(-sz * .7, 0); c.closePath(); c.fill(); c.stroke(); }
  else if (type === 'spring') { c.fillStyle = '#6ff0e0'; c.beginPath(); c.arc(0, 0, sz * .35, 0, Math.PI * 2); c.fill(); }
  else if (type === 'crystal') { c.fillStyle = '#9fe8ff'; c.beginPath(); c.moveTo(0, -sz * .5); c.lineTo(sz * .3, 0); c.lineTo(0, sz * .5); c.lineTo(-sz * .3, 0); c.fill(); }
  else if (type === 'tomb') { c.strokeStyle = S.tomb ? '#8a8f99' : '#bfe0ff'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -sz * .7); c.lineTo(0, sz * .6); c.moveTo(-sz * .35, -sz * .25); c.lineTo(sz * .35, -sz * .25); c.stroke(); }
  else if (type === 'lost') { c.fillStyle = '#ffd27a'; c.beginPath(); c.arc(0, 0, sz * .4, 0, Math.PI * 2); c.fill(); }
  c.restore();
}
function mapMarkers(c, S2, sz) {
  for (const s of SPRINGS) { const p = w2m(s.x, s.z, S2); drawMarker(c, p.x, p.y, 'spring', sz); }
  for (const cr of crystals) { if (S.crystals[cr.id]) continue; const p = w2m(cr.x, cr.z, S2); drawMarker(c, p.x, p.y, 'crystal', sz); }
  { const p = w2m(LOC.tomb.x, LOC.tomb.z, S2); drawMarker(c, p.x, p.y, 'tomb', sz * 1.3); }
  for (const s of SHRINES) { const p = w2m(s.x, s.z, S2); drawMarker(c, p.x, p.y, S.shrines[s.id] ? 'shrine' : 'shrineOff', sz * 1.3); }
  for (const [id, l] of [['fox', LOC.fox], ['ape', LOC.ape], ['serpent', LOC.serpent], ['immortal', LOC.summit]]) { const p = w2m(l.x, l.z, S2); drawMarker(c, p.x, p.y, S.bosses[id] ? 'bossDone' : 'boss', sz * 1.2); }
  if (S.lost) { const p = w2m(S.lost.x, S.lost.z, S2); drawMarker(c, p.x, p.y, 'lost', sz); }
}
function drawPlayerArrow(c, x, y, sz) { c.save(); c.translate(x, y); c.rotate(-P.facing + Math.PI); c.fillStyle = '#fff'; c.strokeStyle = '#0d0b14'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -sz); c.lineTo(sz * .65, sz * .7); c.lineTo(0, sz * .35); c.lineTo(-sz * .65, sz * .7); c.closePath(); c.fill(); c.stroke(); c.restore(); }
const mmc = $('minimap').getContext('2d');
function drawMinimap() {
  const Sz = 300, R = 150; mmc.clearRect(0, 0, Sz, Sz); mmc.save(); mmc.beginPath(); mmc.arc(R, R, R, 0, Math.PI * 2); mmc.clip(); mmc.fillStyle = '#163a55'; mmc.fillRect(0, 0, Sz, Sz);
  const big = WORLD * Sz / 260; const p = w2m(P.pos.x, P.pos.z, big); mmc.translate(R - p.x, R - p.y); mmc.drawImage(mapImg, 0, 0, big, big); mapMarkers(mmc, big, 16); mmc.restore();
  drawPlayerArrow(mmc, R, R, 11); mmc.strokeStyle = 'rgba(233,196,106,.5)'; mmc.lineWidth = 3; mmc.beginPath(); mmc.arc(R, R, R - 2, 0, Math.PI * 2); mmc.stroke(); mmc.fillStyle = '#e9c46a'; mmc.font = 'bold 20px serif'; mmc.textAlign = 'center'; mmc.fillText('N', R, 24);
}
function drawBigMap() {
  const c = $('bigmap'), x = c.getContext('2d'), Sz = 900; const px = Math.min(innerWidth, innerHeight) * .9; c.style.width = c.style.height = px + 'px'; x.clearRect(0, 0, Sz, Sz); x.drawImage(mapImg, 0, 0, Sz, Sz); x.fillStyle = 'rgba(13,11,22,.15)'; x.fillRect(0, 0, Sz, Sz);
  x.font = '600 22px "Shippori Mincho B1",Georgia,serif'; x.textAlign = 'center';
  for (const r of REGIONS) { const p = w2m(r.x, r.z, Sz); x.fillStyle = 'rgba(13,11,22,.6)'; const w = x.measureText(r.name).width; x.fillRect(p.x - w / 2 - 6, p.y - 48, w + 12, 28); x.fillStyle = '#f3ead8'; x.fillText(r.name, p.x, p.y - 27); }
  mapMarkers(x, Sz, 22); const p = w2m(P.pos.x, P.pos.z, Sz); drawPlayerArrow(x, p.x, p.y, 16);
  x.font = '15px "Zen Kaku Gothic New",sans-serif'; x.textAlign = 'left'; x.fillStyle = 'rgba(13,11,22,.75)'; x.fillRect(12, Sz - 142, 300, 130);
  [['shrine', 'Lotus Shrine (awakened)'], ['boss', 'Calamity Beast'], ['spring', 'Spirit spring'], ['crystal', 'Qi crystal (floating isle)'], ['tomb', 'Sword Tomb']].forEach(([t, l], i) => { drawMarker(x, 32, Sz - 120 + i * 24, t, 20); x.fillStyle = '#f3ead8'; x.fillText(l, 52, Sz - 115 + i * 24); });
  x.textAlign = 'right'; x.fillStyle = '#a8a1b8'; x.fillText('Click or press M to close', Sz - 14, Sz - 14);
}
const ccx = $('compass').getContext('2d');
function objective() {
  if (!S.talked) return { t: 'Speak with Elder Mo in Qingyun Village', x: -6, z: 160 };
  const seals = ['fox', 'ape', 'serpent'].filter(k => S.bosses[k]).length;
  if (seals < 3) { let best = null, bd = 1e9; for (const o of [['fox', LOC.fox, 'the Crimson Fox Empress (west)'], ['ape', LOC.ape, 'the Thunder Ape King (east)'], ['serpent', LOC.serpent, 'the Frost Serpent Lord (north)']]) { if (S.bosses[o[0]]) continue; const d = Math.hypot(P.pos.x - o[1].x, P.pos.z - o[1].z); if (d < bd) { bd = d; best = o; } } return { t: 'Defeat ' + best[2], x: best[1].x, z: best[1].z, seals }; }
  if (!S.bosses.immortal) return { t: 'Ascend Mount Tianque and face the Fallen Immortal', x: LOC.summit.x, z: LOC.summit.z, seals };
  return { t: 'You are a True Immortal. The world is yours to wander.', x: null, seals };
}
function drawCompass() {
  const Wd = 680, H = 60; ccx.clearRect(0, 0, Wd, H); const g = ccx.createLinearGradient(0, 0, Wd, 0); g.addColorStop(0, 'rgba(13,11,22,0)'); g.addColorStop(.2, 'rgba(13,11,22,.55)'); g.addColorStop(.8, 'rgba(13,11,22,.55)'); g.addColorStop(1, 'rgba(13,11,22,0)'); ccx.fillStyle = g; ccx.fillRect(0, 8, Wd, 44);
  const head = Math.atan2(Math.sin(cam.yaw), -Math.cos(cam.yaw)); const px = Wd / Math.PI; const at = b => Wd / 2 + wrapA(b - head) * px; ccx.textAlign = 'center';
  for (let d = 0; d < 360; d += 15) { const x = at(d * Math.PI / 180); if (x < 0 || x > Wd) continue; const card = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[d]; ccx.fillStyle = card ? '#e9c46a' : 'rgba(243,234,216,.5)'; if (card) { ccx.font = '600 24px "Shippori Mincho B1",serif'; ccx.fillText(card, x, 40); } else ccx.fillRect(x - 1, d % 45 ? 36 : 30, 2, d % 45 ? 8 : 14); }
  const ob = objective(); if (ob.x != null) { const x = clamp(at(Math.atan2(ob.x - P.pos.x, -(ob.z - P.pos.z))), 12, Wd - 12); ccx.fillStyle = '#4fd1b5'; ccx.beginPath(); ccx.moveTo(x, 14); ccx.lineTo(x + 8, 24); ccx.lineTo(x, 34); ccx.lineTo(x - 8, 24); ccx.fill(); }
  if (S.lost) { const x = clamp(at(Math.atan2(S.lost.x - P.pos.x, -(S.lost.z - P.pos.z))), 12, Wd - 12); ccx.fillStyle = '#ffd27a'; ccx.beginPath(); ccx.arc(x, 24, 6, 0, Math.PI * 2); ccx.fill(); }
}

/* ---------------- HUD update ---------------- */
let hpGhost = 100, bossGhost = 1;
function updateHUD(dt) {
  const mH = maxHP(); $('hpBar').style.transform = `scaleX(${clamp(P.hp / mH, 0, 1)})`; hpGhost = Math.max(P.hp, DAMP(hpGhost, P.hp, 2, dt)); $('hpGhost').style.transform = `scaleX(${clamp(hpGhost / mH, 0, 1)})`;
  $('qiBar').style.transform = `scaleX(${clamp(P.qi / maxQi(), 0, 1)})`; $('stBar').style.transform = `scaleX(${clamp(P.sta / maxSta(), 0, 1)})`;
  const need = cultNeed(); $('cultBar').style.transform = `scaleX(${S.realm >= 4 ? 1 : clamp(S.cult / need, 0, 1)})`;
  $('realmName').textContent = S.look.name + ' · ' + REALMS[S.realm];
  $('cultLabel').textContent = S.realm >= 5 ? 'Ascended' : S.realm >= 4 ? 'Peak of the mortal Dao' : (S.cult >= need ? 'Foundation brimming · meditate, then B to break through' : `Cultivation ${Math.floor(S.cult)} / ${need}`);
  $('stoneNum').textContent = S.stones; $('gourdNum').textContent = `Jade Gourd ${P.gourd}/${S.gourdMax} · ${W().name}`;
  const sl = $('skills'); if (!sl.children.length) sl.innerHTML = SKILLS.map(s => `<div class="slot" data-k="${s.k}"><kbd>${s.k}</kbd>${s.glyph}<span>${s.cost || ''}</span></div>`).join('');
  SKILLS.forEach((s, i) => { const el = sl.children[i]; el.classList.toggle('locked', S.realm < s.realm); el.classList.toggle('low', S.realm >= s.realm && P.qi < s.cost); el.title = s.name; });
  if (bossActive) { const b = bossActive; $('bossBar').style.transform = `scaleX(${clamp(b.hp / b.maxHp, 0, 1)})`; bossGhost = Math.max(b.hp / b.maxHp, DAMP(bossGhost, b.hp / b.maxHp, 2, dt)); $('bossGhost').style.transform = `scaleX(${bossGhost})`; $('bossPost').style.transform = `scaleX(${b.posture / b.maxPosture})`; $('boss').classList.toggle('broken', b.state === 'broken'); }
  const ob = objective(); $('quest').innerHTML = `<h4>${ob.seals != null ? 'HEAVEN SEALS ' + ob.seals + '/3' : 'THE PATH'}</h4>${ob.t}`;
  interactTarget = state === 'play' && !P.dead ? findInteract() : null; const pr = $('prompt');
  if (interactTarget) { pr.style.display = 'block'; pr.innerHTML = `<kbd>E</kbd>${interactTarget.label}`; }
  else if (P.meditating && S.cult >= cultNeed() && S.realm < 4) { pr.style.display = 'block'; pr.innerHTML = '<kbd>B</kbd>Attempt breakthrough'; } else pr.style.display = 'none';
  const ret = $('reticle'); if (P.lock && !P.lock.dead) { const sp = toScreen(P.lock.pos.clone().add(new V3(0, P.lock.height * .55, 0))); ret.style.display = sp.vis ? 'block' : 'none'; ret.style.left = sp.x + 'px'; ret.style.top = sp.y + 'px'; ret.classList.toggle('broken', P.lock.state === 'broken'); } else ret.style.display = 'none';
  for (let i = nums.length - 1; i >= 0; i--) { const n = nums[i]; n.t += dt; const sp = toScreen(n.pos); n.el.style.left = (sp.x + n.dx * n.t) + 'px'; n.el.style.top = (sp.y - n.t * 60) + 'px'; n.el.style.opacity = sp.vis ? Math.max(0, 1 - n.t / 1.1) : 0; if (n.t > 1.1) { n.el.remove(); nums.splice(i, 1); } }
  gradePass.uniforms.uFlash.value = DAMP(gradePass.uniforms.uFlash.value, 0, 5, dt); gradePass.uniforms.uRed.value = Math.max(DAMP(gradePass.uniforms.uRed.value, 0, 4, dt), P.hp / mH < .25 ? .35 + Math.sin(clockT * 5) * .1 : 0);
}
let regionName = '', regionT = 0;
function updateRegion(dt) { regionT -= dt; if (regionT > 0) return; regionT = .5; let r = null; for (const g of REGIONS) if (Math.hypot(P.pos.x - g.x, P.pos.z - g.z) < g.r) { r = g; break; } const name = r ? r.name : 'Jade Plains'; if (name !== regionName) { if (regionName) banner(name, r ? r.sub : 'Wild grass and wandering spirits', null, 2800); regionName = name; } }

/* ---------------- character creator ---------------- */
const studio = new THREE.Scene(); studio.background = col('#14121c');
const studioCam = new THREE.PerspectiveCamera(32, innerWidth / innerHeight, .05, 60);
{
  const key = new THREE.DirectionalLight(0xfff1e0, 1.5); key.position.set(2.5, 4, 3); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -2, right: 2, top: 3, bottom: -1, near: .5, far: 12 }); key.shadow.bias = -.0005; studio.add(key);
  const rim = new THREE.DirectionalLight(0x8fb8ff, 1.1); rim.position.set(-3, 2.5, -3); studio.add(rim);
  studio.add(new THREE.HemisphereLight(0xcfd8ff, 0x2a2420, .35));
  const floor = new THREE.Mesh(new THREE.CircleGeometry(2.6, 64), new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (x, w, h) => { const g = x.createRadialGradient(128, 128, 10, 128, 128, 128); g.addColorStop(0, '#5a5048'); g.addColorStop(.7, '#2a2420'); g.addColorStop(1, '#14121c'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(233,196,106,.35)'; x.lineWidth = 2; x.beginPath(); x.arc(128, 128, 96, 0, 6.28); x.stroke(); }), roughness: .8 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; studio.add(floor);
  const back = new THREE.Mesh(new THREE.SphereGeometry(14, 32, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, map: canvasTex(64, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0e0d16'); g.addColorStop(.45, '#2a2a3e'); g.addColorStop(.55, '#3a3040'); g.addColorStop(1, '#0e0d16'); x.fillStyle = g; x.fillRect(0, 0, w, h); }) })); studio.add(back);
}
let creatorMode = 'new', creatorLook = null, creatorChar = null, creatorSpin = 0, creatorZoom = 3.4, creatorView = 'body', creatorTab = 'Presets', rebuildT = 0;
const CTABS = [
  ['Presets', [{ t: 'presets' }]],
  ['Body', [{ k: 'frame', t: 'range', l: 'Frame', lo: 'Broad', hi: 'Slender' }, { k: 'height', t: 'range', l: 'Height', min: .9, max: 1.1 }, { k: 'build', t: 'range', l: 'Build', lo: 'Lean', hi: 'Powerful' }, { k: 'head', t: 'range', l: 'Head size', min: .9, max: 1.1 }, { k: 'skin', t: 'color', l: 'Skin tone', pal: PAL.skin }]],
  ['Face', [{ k: 'faceW', t: 'range', l: 'Face width' }, { k: 'jaw', t: 'range', l: 'Jaw', lo: 'Pointed', hi: 'Square' }, { k: 'eyeShape', t: 'chips', l: 'Eyes', opts: LOOK_OPTS.eyeShape }, { k: 'eyeSize', t: 'range', l: 'Eye size' }, { k: 'eyeColor', t: 'color', l: 'Eye colour', pal: PAL.eye }, { k: 'brow', t: 'chips', l: 'Brows', opts: LOOK_OPTS.brow }, { k: 'browThick', t: 'range', l: 'Brow weight' }, { k: 'lip', t: 'color', l: 'Lips', pal: PAL.lip }, { k: 'shadow', t: 'range', l: 'Eye makeup' }, { k: 'shadowColor', t: 'color', l: 'Makeup colour', pal: ['#8a3a3a', '#a83a4a', '#c96b8a', '#5a3a6a', '#3a4a6a', '#a8742e'] }, { k: 'mark', t: 'chips', l: 'Forehead & face marks', opts: LOOK_OPTS.mark }, { k: 'markColor', t: 'color', l: 'Mark colour', pal: PAL.accent }, { k: 'facial', t: 'chips', l: 'Facial hair', opts: LOOK_OPTS.facial }]],
  ['Hair', [{ k: 'hair', t: 'chips', l: 'Style', opts: LOOK_OPTS.hair }, { k: 'bangs', t: 'chips', l: 'Fringe', opts: LOOK_OPTS.bangs }, { k: 'hairColor', t: 'color', l: 'Colour', pal: PAL.hair }, { k: 'hairLen', t: 'range', l: 'Length' }, { k: 'headwear', t: 'chips', l: 'Headwear', opts: LOOK_OPTS.headwear }]],
  ['Attire', [{ k: 'outfit', t: 'chips', l: 'Style', opts: LOOK_OPTS.outfit, outfit: true }, { k: 'c1', t: 'color', l: 'Outer robe', pal: PAL.fabric }, { k: 'c2', t: 'color', l: 'Inner layer', pal: PAL.fabric }, { k: 'c3', t: 'color', l: 'Trim & embroidery', pal: PAL.fabric }, { k: 'sash', t: 'color', l: 'Sash', pal: PAL.fabric }, { k: 'pattern', t: 'chips', l: 'Embroidery', opts: LOOK_OPTS.pattern }]],
  ['Adornment', [{ k: 'cape', t: 'chips', l: 'Drape', opts: LOOK_OPTS.cape }, { k: 'capeColor', t: 'color', l: 'Drape colour', pal: PAL.fabric }, { k: 'pendant', t: 'toggle', l: 'Jade pendant' }, { k: 'gourd', t: 'toggle', l: 'Wine gourd' }]],
  ['Weapon', [{ k: 'weapon', t: 'chips', l: 'Weapon', opts: LOOK_OPTS.weapon, desc: true }, { k: 'blade', t: 'color', l: 'Blade', pal: ['#d8e4ee', '#c9ccd2', '#e8d8b8', '#b8c8e8', '#d0b0ff', '#ffb08a', '#3a3a40'] }, { k: 'tassel', t: 'color', l: 'Tassel', pal: PAL.accent.concat(['#a3283a', '#2d4f73']) }, { k: 'sheath', t: 'chips', l: 'Carry', opts: LOOK_OPTS.sheath }, { k: 'aura', t: 'chips', l: 'Qi aura', opts: LOOK_OPTS.aura }]]
];
function openCreator(mode) {
  creatorMode = mode; creatorLook = makeLook(JSON.parse(JSON.stringify(mode === 'edit' ? S.look : (S.look || DEFAULT_LOOK)))); state = 'creator'; menu = null;
  $('title').hidden = true; $('creator').hidden = false; document.body.classList.add('creating'); if (mouseLocked) document.exitPointerLock();
  $('crName').value = creatorLook.name; $('crGo').textContent = mode === 'edit' ? 'Keep This Appearance' : 'Begin Journey'; $('crCancel').hidden = mode !== 'edit';
  renderPass.scene = studio; renderPass.camera = studioCam; studio.environment = scene.environment;
  renderCreatorTabs(); renderCreatorPanel(); rebuildPreview();
}
function closeCreator() { $('creator').hidden = true; document.body.classList.remove('creating'); renderPass.scene = scene; renderPass.camera = camera; if (creatorChar) { creatorChar.removeFrom(studio); creatorChar.dispose(); creatorChar = null; } }
function rebuildPreview() { if (creatorChar) { creatorChar.removeFrom(studio); creatorChar.dispose(); } creatorChar = buildCharacter(creatorLook, { drawn: creatorTab === 'Weapon' }); creatorChar.addTo(studio); }
function renderCreatorTabs() { $('crTabs').innerHTML = CTABS.map(([n]) => `<button class="${n === creatorTab ? 'on' : ''}" data-t="${n}">${n}</button>`).join(''); $('crTabs').querySelectorAll('button').forEach(b => b.onclick = () => { const was = creatorTab; creatorTab = b.dataset.t; creatorView = creatorTab === 'Face' || creatorTab === 'Hair' ? 'face' : 'body'; renderCreatorTabs(); renderCreatorPanel(); if ((was === 'Weapon') !== (creatorTab === 'Weapon')) rebuildPreview(); SFX.page(); }); }
function setLook(k, v, opts) { creatorLook[k] = v; if (opts && opts.outfit) { const oc = OUTFITS[v].c; creatorLook.c1 = oc[0]; creatorLook.c2 = oc[1]; creatorLook.c3 = oc[2]; creatorLook.sash = oc[3]; } rebuildT = .08; }
function renderCreatorPanel() {
  const tab = CTABS.find(t => t[0] === creatorTab)[1]; const L = creatorLook; let h = '';
  for (const it of tab) {
    if (it.t === 'presets') { h += `<p class="note">Start from a preset, then make it yours in the other tabs.</p><div class="presets">` + PRESETS.map(([n], i) => `<button data-p="${i}">${n}</button>`).join('') + `<button data-p="rand">Randomize</button></div>`; continue; }
    h += `<div class="cr-item"><div class="cr-label">${it.l}${it.t === 'range' ? `<span>${it.lo ? '' : Math.round(((L[it.k] - (it.min || 0)) / ((it.max || 1) - (it.min || 0))) * 100)}</span>` : ''}</div>`;
    if (it.t === 'range') h += `<div class="cr-range">${it.lo ? `<small>${it.lo}</small>` : ''}<input type="range" id="cr_${it.k}" min="${it.min || 0}" max="${it.max || 1}" step=".01" value="${L[it.k]}" data-k="${it.k}">${it.hi ? `<small>${it.hi}</small>` : ''}</div>`;
    else if (it.t === 'chips') h += `<div class="chips">` + it.opts.map(([v, n]) => `<button class="${L[it.k] === v ? 'on' : ''}" data-k="${it.k}" data-v="${v}" ${it.outfit ? 'data-outfit="1"' : ''}>${n}</button>`).join('') + `</div>` + (it.desc ? `<p class="note">${WEAPONS[L.weapon].desc}</p>` : '');
    else if (it.t === 'color') h += `<div class="swatches">` + it.pal.map(c => `<button class="sw ${L[it.k].toLowerCase() === c.toLowerCase() ? 'on' : ''}" style="background:${c}" data-k="${it.k}" data-c="${c}" aria-label="${c}"></button>`).join('') + `<input type="color" id="cr_${it.k}" value="${L[it.k]}" data-k="${it.k}" title="Custom colour"></div>`;
    else if (it.t === 'toggle') h += `<div class="chips"><button class="${L[it.k] ? 'on' : ''}" data-k="${it.k}" data-tog="1">${L[it.k] ? 'Worn' : 'Not worn'}</button></div>`;
    h += `</div>`;
  }
  const P2 = $('crPanel'); P2.innerHTML = h;
  P2.querySelectorAll('button[data-p]').forEach(b => b.onclick = () => { const nm = creatorLook.name; creatorLook = b.dataset.p === 'rand' ? randomLook() : makeLook(JSON.parse(JSON.stringify(PRESETS[+b.dataset.p][1]))); if (b.dataset.p !== 'rand') creatorLook.name = nm; $('crName').value = creatorLook.name; rebuildT = .01; renderCreatorPanel(); SFX.page(); });
  P2.querySelectorAll('input[type=range]').forEach(i => i.oninput = () => { setLook(i.dataset.k, +i.value); const sp = i.closest('.cr-item').querySelector('.cr-label span'); if (sp) sp.textContent = Math.round(((+i.value - +i.min) / (+i.max - +i.min)) * 100); });
  P2.querySelectorAll('button[data-v]').forEach(b => b.onclick = () => { setLook(b.dataset.k, b.dataset.v, { outfit: !!b.dataset.outfit }); renderCreatorPanel(); SFX.page(); });
  P2.querySelectorAll('button[data-c]').forEach(b => b.onclick = () => { setLook(b.dataset.k, b.dataset.c); renderCreatorPanel(); });
  P2.querySelectorAll('input[type=color]').forEach(i => i.oninput = () => setLook(i.dataset.k, i.value));
  P2.querySelectorAll('button[data-tog]').forEach(b => b.onclick = () => { setLook(b.dataset.k, !creatorLook[b.dataset.k]); renderCreatorPanel(); });
}
$('crName').addEventListener('input', e => { creatorLook.name = e.target.value.slice(0, 24) || 'Wanderer'; });
$('crRandom').onclick = () => { creatorLook = randomLook(); $('crName').value = creatorLook.name; rebuildT = .01; renderCreatorPanel(); SFX.page(); };
$('crView').onclick = () => { creatorView = creatorView === 'face' ? 'body' : 'face'; };
$('crCancel').onclick = () => { closeCreator(); state = 'play'; };
$('crGo').onclick = () => {
  creatorLook.name = ($('crName').value || 'Wanderer').slice(0, 24); S.look = makeLook(creatorLook); S.created = true; closeCreator();
  if (creatorMode === 'edit') { buildPlayer(); state = 'play'; writeSave(); banner(S.look.name, 'A new reflection in the lotus mirror', null, 2400); }
  else startGame(false);
};
function updateCreator(dt) {
  clockT += dt; renderer.toneMappingExposure = .78; raysPass.uniforms.uStr.value = 0; if (rebuildT > 0) { rebuildT -= dt; if (rebuildT <= 0) rebuildPreview(); }
  const c = creatorChar; if (!c) return; c.root.rotation.y = DAMP(c.root.rotation.y, .35 + creatorSpin, 8, dt);
  c.update(dt, { speed: 0, phase: 0, time: clockT, vel: _zero });
  const face = creatorView === 'face', H = c.height; const ty = face ? H * .93 : H * .55, dist = face ? 1.15 : creatorZoom;
  studioCam.position.set(Math.sin(.15) * dist, ty + (face ? .02 : .25), Math.cos(.15) * dist); studioCam.lookAt(0, ty, 0);
  studioCam.aspect = innerWidth / innerHeight; studioCam.setViewOffset(innerWidth, innerHeight, innerWidth > 760 ? -innerWidth * .16 : 0, innerWidth > 760 ? 0 : innerHeight * .22, innerWidth, innerHeight); studioCam.updateProjectionMatrix();
  updateMusic(dt, 'meditate');
}

/* ---------------- photo mode ---------------- */
const photoCam = { pos: new V3(), yaw: 0, pitch: 0 };
function enterPhoto() { if (P.dead) return; state = 'photo'; document.body.classList.add('photo'); $('photoHint').hidden = false; photoCam.pos.copy(camera.position); photoCam.yaw = cam.yaw; photoCam.pitch = cam.pitch * .5; }
function exitPhoto() { state = 'play'; document.body.classList.remove('photo'); camera.fov = SETTINGS.fov; camera.updateProjectionMatrix(); }
function updatePhoto(dt) {
  const k = (keys.ShiftLeft ? 24 : 6) * dt; const f = new V3(Math.sin(cam.yaw) * Math.cos(cam.pitch), -Math.sin(cam.pitch), Math.cos(cam.yaw) * Math.cos(cam.pitch)), r = new V3(-Math.cos(cam.yaw), 0, Math.sin(cam.yaw));
  if (keys.KeyW) photoCam.pos.addScaledVector(f, k); if (keys.KeyS) photoCam.pos.addScaledVector(f, -k); if (keys.KeyA) photoCam.pos.addScaledVector(r, -k); if (keys.KeyD) photoCam.pos.addScaledVector(r, k); if (keys.Space) photoCam.pos.y += k; if (keys.KeyC) photoCam.pos.y -= k;
  photoCam.pos.x += touch.mx * k * 2; photoCam.pos.addScaledVector(f, touch.my * k * 2);
  photoCam.pos.y = Math.max(photoCam.pos.y, terrainH(photoCam.pos.x, photoCam.pos.z) + .3); if (photoCam.pos.distanceTo(P.pos) > 60) photoCam.pos.sub(P.pos).setLength(60).add(P.pos);
  camera.position.copy(photoCam.pos); camera.lookAt(photoCam.pos.clone().add(f)); camera.updateMatrixWorld();
  if (keys.BracketLeft) dayT = (dayT - dt * .05 + 1) % 1; if (keys.BracketRight) dayT = (dayT + dt * .05) % 1;
  updateSky(dt, P.pos, true); updateNature(dt * .3, P.pos); clockT += dt * .3;
}

/* ---------------- main loop ---------------- */
let saveT = 0, mmT = 0, last = performance.now();
function mood() { if (bossActive) return 'boss'; if (P.meditating) return 'meditate'; return LIGHT.night > .5 ? 'night' : 'day'; }
function update(dt) {
  clockT += dt; S.playTime += dt;
  updateWeather(dt); updateSky(dt, P.pos); updatePlayer(dt); updateTrib(dt);
  for (const e of enemies) updateEnemy(e, dt);
  updateProjs(dt); updateStrikes(dt); updateFx(dt); updateWorldAnim(dt); updateNature(dt, P.pos); updateCamera(dt); updateHUD(dt); updateRegion(dt);
  updateMusic(dt, mood()); updateAmbience(dt, P.pos, Math.hypot(P.vel.x, P.vel.z), terrainH(P.pos.x, P.pos.z) < 1.5);
  saveT += dt; if (saveT > 20) { saveT = 0; writeSave(); }
  mmT -= dt; if (mmT <= 0) { mmT = .1; drawMinimap(); drawCompass(); }
}
let titleA = 0;
function titleCam(dt) {
  clockT += dt; titleA += dt * .04; const cx = -10 + Math.sin(titleA) * 70, cz = 160 + Math.cos(titleA) * 70;
  camera.position.set(cx, terrainH(cx, cz) + 22, cz); camera.lookAt(-24, 18, 138); camera.updateMatrixWorld();
  updateWeather(dt); updateSky(dt * .25, new V3(-10, terrainH(-10, 160), 160)); updateNature(dt, camera.position);
  updateNPCs(dt);
  updateMusic(dt, 'day');
}
function frame(now) {
  requestAnimationFrame(frame); let dt = Math.min(.05, (now - last) / 1000); last = now;
  if (state === 'play' && !menu) { if (hitstop > 0) { hitstop -= dt; dt *= .08; } update(dt); }
  else if (state === 'title' || state === 'titlehelp') titleCam(dt);
  else if (state === 'creator') updateCreator(dt);
  else if (state === 'photo') updatePhoto(dt);
  else { updateHUD(0); }
  composer.render();
}

/* ---------------- start ---------------- */
function startGame(cont) {
  if (!cont) { const look = S.look; S = freshSave(); S.look = look; S.created = true; try { localStorage.removeItem(OLD_SAVE_KEY); } catch (e) { } }
  dayT = S.day || .36; const sh = SHRINES.find(s => s.id === S.lastShrine) || SHRINES[0];
  if (!cont) { P.pos.set(0, terrainH(0, 236), 236); P.facing = Math.PI; cam.yaw = Math.PI; } else P.pos.set(sh.x + 3, terrainH(sh.x + 3, sh.z + 3), sh.z + 3);
  P.hp = maxHP(); P.qi = maxQi(); P.sta = maxSta(); P.gourd = S.gourdMax; P.dead = false; P.action = null; P.flying = false; P.meditating = false; P.vel.set(0, 0, 0); P.vy = 0;
  buildPlayer(); patchAllFog(); for (const c of crystals) c.mesh.visible = !S.crystals[c.id]; populate(); updateLost(); hideBoss();
  $('title').hidden = true; $('death').hidden = true; state = 'play'; menu = null; regionName = ''; writeSave();
  camera.position.copy(P.pos).add(new V3(0, 3, 6));
  if (!cont) { setTimeout(() => banner(S.look.name.toUpperCase(), 'Seek Elder Mo in Qingyun Village', null, 4200), 400); logMsg(isTouch ? 'Left stick to move, drag the right side to look.' : 'Click to capture the mouse. Esc pauses, P for photo mode.'); }
  else banner('Welcome back, ' + S.look.name, REALMS[S.realm], null, 2500);
  lockPointer();
}
const existing = loadSave(); if (existing) $('btnContinue').hidden = false;
$('btnContinue').onclick = () => { initAudio(); S = loadSave() || freshSave(); if (!S.created) { openCreator('new'); return; } startGame(true); };
$('btnNew').onclick = () => { initAudio(); S = freshSave(); openCreator('new'); };
$('btnHelp').onclick = () => { $('title').hidden = true; menu = 'pause'; state = 'titlehelp'; $('pause').hidden = false; renderSettings(); setPauseTab('controls'); $('btnResume').textContent = 'Back'; };
setWeather('cloudy'); WEATHER.cover = .55; WEATHER.mist = .35; dayT = .705; applyQuality(); refreshEnv(); patchAllFog();
setInterval(() => { if (state === 'play' || state === 'title') patchAllFog(); }, 3000);
window.__game = { P, S: () => S, enemies, startGame, openCreator, update, setState: v => state = v, cam, WEATHER, setWeather };
requestAnimationFrame(frame);
