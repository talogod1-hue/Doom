'use strict';
/* Audio: Karplus-Strong guqin music, ambience beds, synthesized combat sounds. All generated, no files. */

let AC = null, master = null, musicBus = null, sfxBus = null, ambBus = null;
const AMB = {};
function initAudio() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    master = AC.createGain(); master.gain.value = SETTINGS.volume; master.connect(AC.destination);
    const rev = AC.createConvolver(); rev.buffer = impulse(2.6); const revG = AC.createGain(); revG.gain.value = .35; rev.connect(revG); revG.connect(master);
    musicBus = AC.createGain(); musicBus.gain.value = SETTINGS.music * .8; musicBus.connect(master); musicBus.connect(rev);
    sfxBus = AC.createGain(); sfxBus.gain.value = .9; sfxBus.connect(master); const sfxRev = AC.createGain(); sfxRev.gain.value = .15; sfxBus.connect(sfxRev); sfxRev.connect(rev);
    ambBus = AC.createGain(); ambBus.gain.value = .8; ambBus.connect(master);
    const nb = noiseBuffer(3);
    const loop = (type, f, q) => { const s = AC.createBufferSource(); s.buffer = nb; s.loop = true; const fl = AC.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = AC.createGain(); g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(ambBus); s.start(); return { fl, g }; };
    AMB.wind = loop('bandpass', 400, .6); AMB.rain = loop('highpass', 1800, .3); AMB.water = loop('lowpass', 600, .5);
  } catch (e) { AC = null; }
}
function noiseBuffer(sec) { const b = AC.createBuffer(1, AC.sampleRate * sec, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; }
function impulse(sec) { const len = AC.sampleRate * sec, b = AC.createBuffer(2, len, AC.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); } return b; }
function setVolumes() { if (!AC) return; master.gain.value = SETTINGS.volume; musicBus.gain.value = SETTINGS.music * .8; }

/* Karplus-Strong plucked string: a short noise burst through a damped delay line. */
const _ks = {};
function ksBuf(freq, bright) {
  const key = Math.round(freq * 10) + '|' + bright; if (_ks[key]) return _ks[key];
  const sr = AC.sampleRate, len = Math.floor(sr * 3.2), b = AC.createBuffer(1, len, sr), d = b.getChannelData(0);
  const p = Math.max(2, Math.round(sr / freq)), buf = new Float32Array(p); for (let i = 0; i < p; i++) buf[i] = (Math.random() * 2 - 1) * (i < p * .5 ? 1 : .6);
  let idx = 0; const decay = .9965 + bright * .002;
  for (let i = 0; i < len; i++) { const nx = (idx + 1) % p; const v = (buf[idx] * .5 + buf[nx] * .5) * decay; d[i] = buf[idx]; buf[idx] = v; idx = nx; }
  for (let i = 0; i < 200; i++) d[i] *= i / 200;
  return (_ks[key] = b);
}
function pluck(freq, vol, delay, slide, pan) {
  if (!AC) return; const t = AC.currentTime + (delay || 0);
  const s = AC.createBufferSource(); s.buffer = ksBuf(freq, 0); const g = AC.createGain(); g.gain.value = vol || .3;
  const pn = AC.createStereoPanner ? AC.createStereoPanner() : null; if (pn) pn.pan.value = pan || 0;
  if (slide) { s.playbackRate.setValueAtTime(1, t + .12); s.playbackRate.linearRampToValueAtTime(slide, t + .5); }
  s.connect(g); if (pn) { g.connect(pn); pn.connect(musicBus); } else g.connect(musicBus); s.start(t); s.stop(t + 3.2);
}
function tone(f, dur, type, vol, slide, delay, bus) {
  if (!AC) return; const t = AC.currentTime + (delay || 0); const o = AC.createOscillator(), g = AC.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t + dur);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol || .2, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g); g.connect(bus || sfxBus); o.start(t); o.stop(t + dur + .05);
}
function noiseHit(dur, vol, freq, q, type, delay) {
  if (!AC) return; const t = AC.currentTime + (delay || 0); const len = Math.floor(AC.sampleRate * dur), b = AC.createBuffer(1, len, AC.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
  const s = AC.createBufferSource(); s.buffer = b; const f = AC.createBiquadFilter(); f.type = type || 'bandpass'; f.frequency.value = freq || 1200; f.Q.value = q || 1; const g = AC.createGain(); g.gain.value = vol || .3;
  s.connect(f); f.connect(g); g.connect(sfxBus); s.start(t);
}
const SFX = {
  swing: () => noiseHit(.2, .22, 2400 + Math.random() * 800, .9),
  heavy: () => { noiseHit(.35, .3, 900, .7); },
  hit: () => { noiseHit(.12, .45, 1100, 1.3); tone(150, .14, 'triangle', .12, .5); },
  clang: () => { [2093, 2637, 3520].forEach((f, i) => tone(f * rand(.98, 1.02), .7 - i * .15, 'sine', .07, .995, 0)); noiseHit(.08, .4, 5000, 2); },
  hurt: () => { noiseHit(.2, .35, 500, 1); tone(180, .22, 'sawtooth', .07, .5); },
  thunder: () => { noiseHit(1.6, .75, 160, .5, 'lowpass'); noiseHit(.15, .5, 2500, .5, 'highpass'); },
  chime: () => [0, 4, 7, 12, 16].forEach((sv, i) => tone(523 * Math.pow(2, sv / 12), 1.1, 'sine', .08, null, i * .09)),
  pick: () => { tone(880, .3, 'sine', .1); tone(1320, .35, 'sine', .07, null, .07); },
  dodge: () => noiseHit(.25, .16, 1600, .6),
  qi: () => { tone(520, .45, 'triangle', .1, 2); noiseHit(.35, .18, 3200, 2); },
  boom: () => { noiseHit(.7, .65, 120, .7, 'lowpass'); tone(70, .6, 'sine', .3, .5); },
  gong: () => { if (!AC) return; tone(110, 3.5, 'sine', .3, .99, 0, musicBus); tone(166, 3, 'sine', .12, .995, 0, musicBus); tone(233, 2.4, 'sine', .06, .99, 0, musicBus); },
  drink: () => { for (let i = 0; i < 3; i++) tone(300 + i * 60, .15, 'sine', .07, 1.6, i * .14); },
  step: (water) => noiseHit(water ? .18 : .07, water ? .14 : .05, water ? 900 : 300 + Math.random() * 200, water ? .6 : 1.2, water ? 'bandpass' : 'lowpass'),
  draw: () => { noiseHit(.35, .14, 6000, 3); tone(3000, .4, 'sine', .02, 1.2); },
  page: () => noiseHit(.08, .08, 3000, 1)
};

/* ---------------- generative score ----------------
   Pentatonic phrases on a plucked string, with slides like a guqin; mood follows the world. */
let musicT = 2, phraseNotes = [];
const SCALE = [0, 2, 5, 7, 9];
function noteHz(root, deg) { const o = Math.floor(deg / 5), s = SCALE[((deg % 5) + 5) % 5]; return root * Math.pow(2, (o * 12 + s) / 12); }
function updateMusic(dt, mood) {
  if (!AC || state !== 'play' && state !== 'creator' && state !== 'title') return;
  musicT -= dt; if (musicT > 0) return;
  const root = mood === 'boss' ? 146.8 : mood === 'night' ? 130.8 : mood === 'meditate' ? 110 : 146.8;
  if (mood === 'boss') {
    musicT = .42; const beat = Math.floor(clockT / .42) % 8; noiseHit(.12, beat % 4 === 0 ? .35 : .15, beat % 4 === 0 ? 90 : 200, .8, 'lowpass');
    if (beat % 2 === 0) pluck(noteHz(root, pick([0, 2, 3, 4, 5, 7])), .32, 0, null, rand(-.3, .3)); if (beat === 0) pluck(root / 2, .4);
    return;
  }
  if (!phraseNotes.length) { let d = Math.floor(rand(3, 8)); const n = 3 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++) { d += pick([-2, -1, -1, 1, 1, 2, 0]); phraseNotes.push(clamp(d, 0, 11)); } musicT = rand(2.5, 6); if (Math.random() < .5) pluck(root / 2, .22, 0, null, -.2); return; }
  const deg = phraseNotes.shift(); const slide = Math.random() < .18 ? Math.pow(2, (Math.random() < .5 ? -2 : 2) / 12) : null;
  pluck(noteHz(root, deg), mood === 'meditate' ? .22 : .28, 0, slide, rand(-.4, .4)); if (Math.random() < .25) pluck(noteHz(root, deg + 5), .12, .02, null, rand(-.4, .4));
  musicT = pick([.35, .5, .5, .7, 1]) * (mood === 'night' || mood === 'meditate' ? 1.5 : 1);
}

let birdT = 3, cricketT = 2;
function updateAmbience(dt, pos, speed, nearWater) {
  if (!AC) return; const t = AC.currentTime;
  const alt = clamp((pos.y - 20) / 150, 0, 1);
  AMB.wind.g.gain.setTargetAtTime(.04 + alt * .2 + WEATHER.wind * .1 + Math.min(speed / 40, .25), t, .4); AMB.wind.fl.frequency.setTargetAtTime(300 + speed * 18 + Math.sin(clockT * .3) * 120, t, .5);
  AMB.rain.g.gain.setTargetAtTime(WEATHER.rain * .22, t, 1); AMB.water.g.gain.setTargetAtTime(nearWater ? .12 : 0, t, .8);
  birdT -= dt; if (birdT <= 0) { birdT = rand(3, 9); if (LIGHT.dayF > .5 && WEATHER.rain < .3 && alt < .5) { const f = rand(2200, 3800), n = 2 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++) tone(f * rand(.9, 1.1), .09, 'sine', .025, rand(1.2, 1.6), i * .11, ambBus); } }
  cricketT -= dt; if (cricketT <= 0) { cricketT = rand(.8, 2.2); if (LIGHT.night > .6 && WEATHER.rain < .3) for (let i = 0; i < 6; i++) tone(4400, .03, 'square', .006, null, i * .06, ambBus); }
}
