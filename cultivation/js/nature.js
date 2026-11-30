'use strict';
/* Nature: terrain, grass, water, trees, rocks, colliders, wildlife, precipitation. */

const GLSL_VN = `
float th21(vec2 p){p=fract(p*vec2(233.34,851.73));p+=dot(p,p+23.45);return fract(p.x*p.y);}
float vn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(th21(i),th21(i+vec2(1.,0.)),f.x),mix(th21(i+vec2(0.,1.)),th21(i+vec2(1.,1.)),f.x),f.y);}`;
const GLSL_TH = `
uniform sampler2D uH;
float hdec(vec2 uv){vec4 t=texture2D(uH,uv);return (t.r*65280.+t.g*255.)/65535.*600.-100.;}
float tH(vec2 p){vec2 f=(p+${HALF.toFixed(1)})/${CELL.toFixed(6)};f=clamp(f,vec2(0.),vec2(${(W1 - 1.001).toFixed(3)}));vec2 i=floor(f),t=f-i;vec2 uv=(i+.5)/${W1.toFixed(1)};float px=1./${W1.toFixed(1)};
 return mix(mix(hdec(uv),hdec(uv+vec2(px,0.)),t.x),mix(hdec(uv+vec2(0.,px)),hdec(uv+vec2(px,px)),t.x),t.y);}`;

/* ---------------- terrain colours (sRGB 0..1) + data textures ---------------- */
const TCOL = new Float32Array(W1 * W1 * 3);      // sRGB colours, also used by the maps
const HTEX_DATA = new Uint8Array(W1 * W1 * 4), MASK_DATA = new Uint8Array(W1 * W1 * 4);
for (let iz = 0; iz <= N; iz++) for (let ix = 0; ix <= N; ix++) {
  const i = iz * W1 + ix, x = -HALF + ix * CELL, z = -HALF + iz * CELL, h = HGT[i];
  const hl = HGT[iz * W1 + Math.max(ix - 1, 0)], hr = HGT[iz * W1 + Math.min(ix + 1, N)], hu = HGT[Math.max(iz - 1, 0) * W1 + ix], hd = HGT[Math.min(iz + 1, N) * W1 + ix];
  const slope = Math.hypot(hr - hl, hd - hu) / (2 * CELL);
  const { west, east, north } = biome(x, z); const nv = vnoise(x * .05, z * .05) * .1 - .05; const patch = fbm(x * .02 + 9, z * .02 + 3, 3);
  let r = .36, g = .52, b = .2;                                   // meadow
  r = lerp(r, .44, patch * .6); g = lerp(g, .55, patch * .3);       // dry patches
  r = lerp(r, .62, west); g = lerp(g, .48, west); b = lerp(b, .2, west);   // autumn
  r = lerp(r, .26, east); g = lerp(g, .46, east); b = lerp(b, .2, east);   // lush
  r = lerp(r, .5, north); g = lerp(g, .54, north); b = lerp(b, .46, north); // tundra
  const rd = roadDist(x, z); let road = 0; if (rd < 5) { road = 1 - smoothstep(2.2, 5, rd); r = lerp(r, .55, road); g = lerp(g, .47, road); b = lerp(b, .36, road); }
  const sl = lerp(125, 42, north) + nv * 140; const sn = smoothstep(sl, sl + 14, h) * (1 - smoothstep(.9, 1.3, slope) * .6);
  r = lerp(r, .9, sn); g = lerp(g, .92, sn); b = lerp(b, .96, sn);
  const sd = 1 - smoothstep(1.2, 3.6, h); r = lerp(r, .72, sd); g = lerp(g, .66, sd); b = lerp(b, .5, sd);
  if (h < -1) { const k = clamp(-h / 25, 0, 1); r *= 1 - k * .55; g *= 1 - k * .45; b *= 1 - k * .3; }
  TCOL[i * 3] = clamp(r + nv, 0, 1); TCOL[i * 3 + 1] = clamp(g + nv, 0, 1); TCOL[i * 3 + 2] = clamp(b + nv * .6, 0, 1);
  const e = Math.round(clamp((h + 100) / 600, 0, 1) * 65535); HTEX_DATA[i * 4] = e >> 8; HTEX_DATA[i * 4 + 1] = e & 255; HTEX_DATA[i * 4 + 3] = 255;
  let dens = (1 - sn) * (1 - sd) * (1 - road) * (1 - smoothstep(.55, .85, slope)) * (h > 1.2 ? 1 : 0) * lerp(.65, 1, fbm(x * .05, z * .05, 2) * 1.6);
  if (Math.hypot(x - LOC.village.x, z - LOC.village.z) < 44) dens *= .3;
  for (const s of SHRINES) if (Math.hypot(x - s.x, z - s.z) < 5) dens *= .2;
  dens *= 1 - north * .35;
  MASK_DATA[i * 4] = TCOL[i * 3] * 255 * 1.05; MASK_DATA[i * 4 + 1] = TCOL[i * 3 + 1] * 255 * 1.08; MASK_DATA[i * 4 + 2] = TCOL[i * 3 + 2] * 255; MASK_DATA[i * 4 + 3] = clamp(dens, 0, 1) * 255;
}
const HTEX = new THREE.DataTexture(HTEX_DATA, W1, W1, THREE.RGBAFormat); HTEX.minFilter = HTEX.magFilter = THREE.NearestFilter; HTEX.needsUpdate = true;
const MASKTEX = new THREE.DataTexture(MASK_DATA, W1, W1, THREE.RGBAFormat); MASKTEX.minFilter = MASKTEX.magFilter = THREE.LinearFilter; MASKTEX.needsUpdate = true;

/* ---------------- terrain mesh ---------------- */
const terrainMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .93, metalness: 0 });
const terrainU = { uWet: { value: 0 } };
terrainMat.onBeforeCompile = sh => {
  sh.uniforms.uWet = terrainU.uWet;
  sh.vertexShader = 'varying vec3 vWP;\nvarying vec3 vWN;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;\nvWN=normalize(mat3(modelMatrix)*objectNormal);');
  sh.fragmentShader = 'varying vec3 vWP;\nvarying vec3 vWN;\nuniform float uWet;\n' + GLSL_VN + '\n' + sh.fragmentShader
    .replace('#include <color_fragment>', `#include <color_fragment>
      float n1=vn2(vWP.xz*.07),n2=vn2(vWP.xz*.55),n3=vn2(vWP.xz*2.7),n4=vn2(vWP.xz*9.);
      float det=.8+.28*n1+.14*(n2-.5)+.1*(n3-.5)+.06*(n4-.5);
      float slope=1.-vWN.y;
      float rk=smoothstep(.3,.46,slope+(n2-.5)*.14);
      float strata=vn2(vec2(vWP.y*1.6+n2*2.,(vWP.x+vWP.z)*.12));
      vec3 rockC=mix(vec3(.09,.085,.08),vec3(.24,.22,.2),strata)*(.75+.5*n3);
      float snowy=smoothstep(.75,.85,diffuseColor.b);
      rockC=mix(rockC,rockC*1.6+.05,snowy*.5);
      diffuseColor.rgb=mix(diffuseColor.rgb*det,rockC,rk);
      diffuseColor.rgb*=1.-uWet*.25*(1.-snowy);`)
    .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor=mix(roughnessFactor,.35,uWet*(1.-smoothstep(.75,.85,diffuseColor.b)));`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {vec2 q=vWP.xz*1.3;float e=.3;float h0=vn2(q)+.45*vn2(q*3.1);float hx=vn2(q+vec2(e,0.))+.45*vn2((q+vec2(e,0.))*3.1);float hz=vn2(q+vec2(0.,e))+.45*vn2((q+vec2(0.,e))*3.1);
       float rk2=smoothstep(.3,.46,1.-vWN.y);
       vec3 wn=normalize(vWN+vec3(h0-hx,0.,h0-hz)*(.45+rk2*1.2));
       normal=normalize((viewMatrix*vec4(wn,0.)).xyz);}`);
};
{
  const pos = new Float32Array(W1 * W1 * 3), cl = new Float32Array(W1 * W1 * 3);
  for (let iz = 0; iz <= N; iz++) for (let ix = 0; ix <= N; ix++) { const i = iz * W1 + ix; pos[i * 3] = -HALF + ix * CELL; pos[i * 3 + 1] = HGT[i]; pos[i * 3 + 2] = -HALF + iz * CELL; for (let k = 0; k < 3; k++) cl[i * 3 + k] = Math.pow(TCOL[i * 3 + k], 2.2); }
  const idx = new Uint32Array(N * N * 6); let k = 0;
  for (let iz = 0; iz < N; iz++) for (let ix = 0; ix < N; ix++) { const a = iz * W1 + ix, b = (iz + 1) * W1 + ix, c = (iz + 1) * W1 + ix + 1, d = iz * W1 + ix + 1; idx[k++] = a; idx[k++] = b; idx[k++] = d; idx[k++] = b; idx[k++] = c; idx[k++] = d; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(cl, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeVertexNormals();
  const t = new THREE.Mesh(g, terrainMat); t.receiveShadow = true; t.castShadow = true; scene.add(t);
}

/* ---------------- colliders ---------------- */
const CG = new Map(), CGS = 12;
function addCollider(x, z, r) { const k = Math.floor(x / CGS) * 100000 + Math.floor(z / CGS); let a = CG.get(k); if (!a) { a = []; CG.set(k, a); } a.push({ x, z, r }); }
function pushOut(p, r) {
  const cx = Math.floor(p.x / CGS), cz = Math.floor(p.z / CGS);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const a = CG.get((cx + i) * 100000 + cz + j); if (!a) continue; for (const c of a) { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + r; if (d < m && d > 1e-4) { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m; } } }
}
const PLATFORMS = [];
function nearFlat(x, z, pad) { for (const f of FLATS) if (Math.hypot(x - f.x, z - f.z) < f.r + pad) return true; return false; }
function groundAt(x, z, y) { let g = terrainH(x, z); for (const pl of PLATFORMS) { if (Math.hypot(x - pl.x, z - pl.z) < pl.r && y >= pl.top - 1.2) g = Math.max(g, pl.top); } return g; }

/* ---------------- grass + wildflowers ---------------- */
const MAXG = 110000;
const grassGeo = new THREE.InstancedBufferGeometry();
{
  const lv = [0, .28, .52, .72, .87, 1], pos = [], idx = [];
  lv.forEach(y => { pos.push(-.5, y, 0, .5, y, 0); });
  for (let i = 0; i < lv.length - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  grassGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); grassGeo.setIndex(idx);
  grassGeo.setAttribute('aOff', new THREE.InstancedBufferAttribute(new Float32Array(MAXG * 4), 4));
  grassGeo.instanceCount = 0;
}
const grassU = {
  uH: { value: HTEX }, uMask: { value: MASKTEX }, uCenter: { value: new THREE.Vector2() }, uR: { value: 38 }, uTime: { value: 0 },
  uSun: { value: new V3(0, 1, 0) }, uSunCol: { value: new THREE.Color() }, uAmb: { value: new THREE.Color() }, uFogCol: { value: new THREE.Color() }, uFogD: { value: .002 },
  uPlayer: { value: new V3() }, uWind: { value: new THREE.Vector2(.4, .2) }, uSnow: { value: 0 },
  uFogSun: FOGU.uFogSun, uFogSunCol: FOGU.uFogSunCol, uFogH: FOGU.uFogH
};
const grassMat = new THREE.ShaderMaterial({
  uniforms: grassU, side: THREE.DoubleSide,
  vertexShader: `attribute vec4 aOff;uniform sampler2D uMask;uniform vec2 uCenter,uWind;uniform float uR,uTime;uniform vec3 uPlayer,uSun;uniform float uFogD;
  varying vec3 vCol;varying float vY,vTrans;varying vec3 vN,vWP;${GLSL_TH}${GLSL_VN}
  void main(){
    vec2 wp=aOff.xy+2.*uR*floor((uCenter-aOff.xy)/(2.*uR)+.5);
    float r1=aOff.z,r2=aOff.w;
    vec4 m=texture2D(uMask,(wp+${HALF.toFixed(1)})/${WORLD.toFixed(1)});
    float dist=length(wp-uCenter);
    float dens=m.a*(1.-smoothstep(uR*.72,uR,dist));
    float alive=step(r1,dens);
    float y=position.y;
    float flower=step(r2,.045)*step(.35,m.a);
    float dry=smoothstep(.42,.72,vn2(wp*.025+3.)+vn2(wp*.09)*.25);
    float hgt=(.35+.75*r2)*(.55+.75*m.a)*(1.+dry*.9)*alive*(flower>.5?1.15:1.);
    float ang=fract(r1*17.31)*6.2831;
    vec2 fw=vec2(sin(ang),cos(ang)),side=vec2(fw.y,-fw.x);
    float w=flower>.5?(y>.84?3.2:.35):(1.-y*.88);
    vec3 p=vec3(wp.x,tH(wp),wp.y);
    p.xz+=side*position.x*.075*w;
    p.y+=y*hgt;
    float bend=y*y*hgt;
    vec2 wind=uWind*(.55+.45*sin(uTime*1.7+wp.x*.31+wp.y*.23))+uWind*.35*sin(uTime*4.1+wp.x*1.3+wp.y*.7);
    p.xz+=fw*bend*.3+wind*bend*.7;
    vec2 dp=wp-uPlayer.xz;float dl=length(dp);
    float push=(1.-smoothstep(.15,1.3,dl))*step(abs(uPlayer.y-p.y),2.2);
    p.xz+=dp/max(dl,.01)*push*bend*1.1;p.y-=push*bend*.5;
    vec3 base=pow(m.rgb,vec3(2.2))*(.7+.55*r2);
    base=mix(base,vec3(.42,.3,.09)*(.8+.4*r2),dry*.75);
    vec3 fc=fract(r1*7.)<.3?vec3(.95,.35,.55):fract(r1*7.)<.55?vec3(.95,.92,.85):fract(r1*7.)<.8?vec3(.95,.72,.15):vec3(.55,.4,.95);
    vCol=mix(base*.3,base*1.15,y);if(flower>.5&&y>.82)vCol=fc;
    vY=y;vN=normalize(vec3(fw.x*.5,1.,fw.y*.5));
    vec4 mv=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
    if(alive<.5)gl_Position=vec4(0.,0.,-2.,1.);
    vWP=p;
    vTrans=pow(max(dot(normalize(p-cameraPosition),uSun),0.),4.);
  }`,
  fragmentShader: `uniform vec3 uSun,uSunCol,uAmb,uFogCol;uniform float uSnow,uFogD;varying vec3 vCol,vN,vWP;varying float vY,vTrans;${GLSL_FOGFN}
  void main(){float nl=max(dot(vN,uSun),0.);vec3 c=vCol*(uSunCol*(nl*.85+.15)*(.35+.65*vY)+uAmb*1.1)+vCol*uSunCol*vTrans*vY*1.2;
    c=mix(c,vec3(.8,.82,.86)*(uAmb+uSunCol*.4),uSnow*vY*.7);
    c=applyFog(c,vWP,uFogCol,uFogD);gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <encodings_fragment>
  }`
});
const grassMesh = new THREE.Mesh(grassGeo, grassMat); grassMesh.frustumCulled = false; scene.add(grassMesh);
function setGrass(q) {
  const R = q.grassR, n = q.grass, a = grassGeo.attributes.aOff.array;
  for (let i = 0; i < n; i++) { a[i * 4] = rand(-R, R); a[i * 4 + 1] = rand(-R, R); a[i * 4 + 2] = Math.random(); a[i * 4 + 3] = Math.random(); }
  grassGeo.attributes.aOff.needsUpdate = true; grassGeo.instanceCount = n; grassU.uR.value = R; grassMesh.visible = n > 0;
}
qualityHooks.push(setGrass);

/* ---------------- water ---------------- */
const waterU = { uFogSun: FOGU.uFogSun, uFogSunCol: FOGU.uFogSunCol, uFogH: FOGU.uFogH, uH: { value: HTEX }, uTime: { value: 0 }, uSun: { value: new V3() }, uSunCol: { value: new THREE.Color() }, uZen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uAmb: { value: new THREE.Color() }, uFogCol: { value: new THREE.Color() }, uFogD: { value: .002 }, uRain: { value: 0 } };
const waterMat = new THREE.ShaderMaterial({
  uniforms: waterU, transparent: true, depthWrite: false,
  vertexShader: 'varying vec3 vWP;void main(){vec4 w=modelMatrix*vec4(position,1.);vWP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader: `uniform float uTime,uFogD,uRain;uniform vec3 uSun,uSunCol,uZen,uHor,uAmb,uFogCol;varying vec3 vWP;${GLSL_VN}${GLSL_TH}${GLSL_FOGFN}
  float wv(vec2 q){return vn2(q*.32+vec2(uTime*.11,uTime*.05))*.6+vn2(q*1.05-vec2(uTime*.19,-uTime*.14))*.3+vn2(q*3.4+uTime*.45)*(.1+uRain*.25);}
  void main(){vec2 p=vWP.xz;float e=.12;float h0=wv(p);vec3 n=normalize(vec3(-(wv(p+vec2(e,0.))-h0)/e*.4,1.,-(wv(p+vec2(0.,e))-h0)/e*.4));
    vec3 V=normalize(cameraPosition-vWP);float fres=.02+.98*pow(1.-max(dot(n,V),0.),5.);
    vec3 R=reflect(-V,n);vec3 sky=mix(uHor,uZen,pow(clamp(R.y,0.,1.),.5));
    float spec=pow(max(dot(R,uSun),0.),400.)*14.+pow(max(dot(R,uSun),0.),40.)*.25;
    float depth=max(${WATER.toFixed(1)}-tH(p),0.);
    vec3 wc=mix(vec3(.04,.24,.22),vec3(.004,.03,.06),1.-exp(-depth*.2))*(uAmb*1.4+uSunCol*.25);
    vec3 c=mix(wc,sky,fres)+uSunCol*spec;
    float foam=(1.-smoothstep(0.,.7,depth))*smoothstep(.5,.78,vn2(p*2.2+uTime*.35));
    c=mix(c,(uAmb+uSunCol*.6)*.9,foam*.75);
    float a=mix(.3,.95,smoothstep(0.,2.8,depth));a=max(a,fres*.92);a=max(a,foam);
    c=applyFog(c,vWP,uFogCol,uFogD);
    gl_FragColor=vec4(c,a);
    #include <tonemapping_fragment>
    #include <encodings_fragment>
  }`
});
const water = new THREE.Mesh(new THREE.PlaneGeometry(WORLD + 600, WORLD + 600, 1, 1), waterMat);
water.rotation.x = -Math.PI / 2; water.position.y = WATER; water.renderOrder = 1; scene.add(water);

/* ---------------- foliage textures ---------------- */
function leafCanvas(kind) {
  return canvasTex(256, 256, (x, w, h) => {
    x.clearRect(0, 0, w, h);
    const leaf = (px, py, l, wd, a, colr) => { x.save(); x.translate(px, py); x.rotate(a); x.fillStyle = colr; x.beginPath(); x.ellipse(0, 0, l, wd, 0, 0, Math.PI * 2); x.fill(); x.strokeStyle = 'rgba(0,0,0,.15)'; x.lineWidth = .7; x.beginPath(); x.moveTo(-l, 0); x.lineTo(l, 0); x.stroke(); x.restore(); };
    const blob = (c1, c2) => { for (let i = 0; i < 26; i++) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * w * .3; const g = x.createRadialGradient(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r, 2, w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r, w * .16); g.addColorStop(0, c1); g.addColorStop(.7, c2); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); } };
    const inDisk = () => { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * w * .44; return [w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r]; };
    if (kind === 'pine') {
      for (let b = 0; b < 5; b++) { const y0 = 40 + b * 40; x.strokeStyle = '#3a2a1e'; x.lineWidth = 2; x.beginPath(); x.moveTo(10, y0); x.lineTo(w - 10, y0 + rand(-6, 6)); x.stroke();
        for (let i = 0; i < 140; i++) { const px = rand(14, w - 14), py = y0 + rand(-3, 3); const g = 50 + Math.random() * 50; x.strokeStyle = `rgb(${g * .35},${g},${g * .55})`; x.lineWidth = 1.3; x.beginPath(); x.moveTo(px, py); x.lineTo(px + rand(-8, 8), py + rand(-26, 26)); x.stroke(); } }
    } else if (kind === 'bamboo') {
      for (let i = 0; i < 26; i++) { const g = 120 + Math.random() * 60; leaf(rand(30, w - 30), rand(30, h - 30), rand(32, 50), rand(5, 8), rand(-.6, .6) + (i % 2 ? .5 : -.5), `rgb(${g * .55},${g},${g * .4})`); }
    } else if (kind === 'blossom') {
      blob('rgba(236,170,190,1)', 'rgba(200,130,150,.9)');
      for (let i = 0; i < 40; i++) { const [px, py] = inDisk(); leaf(px, py, rand(7, 11), rand(3.5, 5), rand(0, 6), `rgb(${70 + rand(0, 30)},${110 + rand(0, 40)},${50})`); }
      for (let i = 0; i < 160; i++) { const [px, py] = inDisk(); const s = rand(4, 7); const pk = Math.random(); x.fillStyle = pk < .6 ? `rgb(250,${190 + rand(0, 30)},${205 + rand(0, 25)})` : pk < .9 ? 'rgb(255,232,240)' : 'rgb(236,150,180)';
        for (let p = 0; p < 5; p++) { const a = p / 5 * 6.28; x.beginPath(); x.ellipse(px + Math.cos(a) * s * .55, py + Math.sin(a) * s * .55, s * .55, s * .38, a, 0, 6.28); x.fill(); } x.fillStyle = '#e8c060'; x.fillRect(px - 1, py - 1, 2, 2); }
    } else if (kind === 'maple') {
      blob('rgba(190,70,30,1)', 'rgba(150,45,20,.9)');
      const pal = ['#c8361f', '#e0582a', '#e88a2c', '#f0b23a', '#a82418', '#d9471f'];
      for (let i = 0; i < 70; i++) { const [px, py] = inDisk(); const s = rand(9, 14); x.fillStyle = pal[i % pal.length]; x.save(); x.translate(px, py); x.rotate(rand(0, 6.28));
        for (let p = 0; p < 5; p++) { const a = p / 5 * 6.28 - 1.57; x.beginPath(); x.ellipse(Math.cos(a) * s * .45, Math.sin(a) * s * .45, s * .5, s * .2, a, 0, 6.28); x.fill(); } x.restore(); }
    } else {
      blob('rgba(60,100,40,1)', 'rgba(40,75,30,.9)');
      for (let i = 0; i < 90; i++) { const [px, py] = inDisk(); const g = 80 + Math.random() * 70; leaf(px, py, rand(10, 16), rand(5, 8), rand(0, 6.28), `rgb(${g * .45},${g},${g * .35})`); }
    }
  });
}
const WINDU = { uTime: { value: 0 }, uWindS: { value: .5 } };
function windify(mat, k, flutter) {
  mat.customProgramCacheKey = () => 'wind' + k + '|' + !!flutter;
  mat.onBeforeCompile = sh => {
    sh.uniforms.uTime = WINDU.uTime; sh.uniforms.uWindS = WINDU.uWindS;
    sh.vertexShader = 'uniform float uTime,uWindS;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 ip=vec3(instanceMatrix[3][0],0.,instanceMatrix[3][2]);
      #else
        vec3 ip=vec3(0.);
      #endif
      float sw=uWindS*(sin(uTime*1.25+ip.x*.07+ip.z*.05)*.6+sin(uTime*2.7+ip.x*.13+ip.z*.09)*.25+.3);
      float hk=pow(max(transformed.y,0.)*.1,2.)*${k.toFixed(3)};
      transformed.x+=sw*hk;transformed.z+=sw*hk*.55;
      ${flutter ? 'transformed+=normal*sin(uTime*7.+(transformed.x+transformed.z)*3.+ip.x)*.04*uWindS*min(transformed.y*.2,1.);' : ''}`);
  };
  return mat;
}
const LEAF = {};
for (const k of ['broad', 'blossom', 'maple', 'pine', 'bamboo']) {
  const map = leafCanvas(k);
  LEAF[k] = { map, mat: windify(new THREE.MeshStandardMaterial({ map, alphaTest: .38, side: THREE.DoubleSide, roughness: .78, metalness: 0 }), 1, true),
    depth: new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: .38 }) };
}
const BARK = windify(new THREE.MeshStandardMaterial({ map: TEX.bark, roughness: .95 }), .35, false);
const BAMBOO_BARK = windify(new THREE.MeshStandardMaterial({ map: TEX.birch, roughness: .6 }), 1, false);

/* ---------------- tree geometry ---------------- */
function lcg(seed) { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
function makeTreeGeo(kind, seed) {
  const r = lcg(seed * 7919 + 13); const trunk = [], leaves = []; let C = new V3();
  const card = (cx, cy, cz, s, rx, ry, rz, sw) => { const g = new THREE.PlaneGeometry(s * (sw || 1), s); g.rotateZ(rz); g.rotateX(rx); g.rotateY(ry); g.translate(cx, cy, cz); leaves.push(g); };
  if (kind === 'pine') {
    const H = 10 + r() * 5; trunk.push(cylBetween(new V3(0, -.5, 0), new V3(0, H, 0), .4, .05, 8));
    for (let k = 0; k < 11; k++) { const y = H * (.2 + .78 * k / 11), rad = (1 - k / 11) * 3.1 + .45;
      for (let j = 0; j < 6; j++) { const a = j / 6 * 6.28 + r() * .8 + k; const g = new THREE.PlaneGeometry(rad * 1.7, rad * 1.1); g.rotateX(-Math.PI / 2 + .45); g.translate(0, 0, rad * .55); g.rotateY(a); g.translate(0, y, 0); leaves.push(g); } }
    C.set(0, H * .5, 0);
  } else if (kind === 'bamboo') {
    const H = 9 + r() * 5, lean = new V3((r() - .5) * .9, H, (r() - .5) * .9); const segs = 6; let prev = new V3(0, -.3, 0);
    for (let i = 1; i <= segs; i++) { const p = lean.clone().multiplyScalar(i / segs); p.x *= (i / segs); p.z *= (i / segs); trunk.push(cylBetween(prev, p, .075, .065, 6)); trunk.push(tg(new THREE.TorusGeometry(.075, .018, 4, 8), p.x, p.y, p.z, Math.PI / 2)); prev = p; }
    for (let i = 0; i < 16; i++) { const t = .45 + r() * .55; const p = lean.clone().multiplyScalar(t); p.x *= t; p.z *= t; const a = r() * 6.28; card(p.x + Math.cos(a) * .7, p.y - .2, p.z + Math.sin(a) * .7, 1.5 + r() * .6, -.3 + r() * .6, a, r() * 6.28, 1.2); }
    C.set(lean.x * .7, H * .75, lean.z * .7);
  } else {
    const H = (kind === 'blossom' ? 6 : 7.5) + r() * 2.5;
    const p0 = new V3(0, -.4, 0), p1 = new V3((r() - .5) * 1.2, H * .45, (r() - .5) * 1.2), p2 = new V3(p1.x + (r() - .5) * 1.6, H * .78, p1.z + (r() - .5) * 1.6);
    trunk.push(cylBetween(p0, p1, .38, .25, 9), cylBetween(p1, p2, .25, .14, 8));
    const clusters = [p2.clone().add(new V3(0, 1.3, 0))];
    const nb = 5 + Math.floor(r() * 3);
    for (let i = 0; i < nb; i++) { const s = p1.clone().lerp(p2, r()); const a = i / nb * 6.28 + r(); const d = new V3(Math.cos(a), .55 + r() * .6, Math.sin(a)).normalize(); const L = 2.2 + r() * 1.6; const e = s.clone().addScaledVector(d, L); trunk.push(cylBetween(s, e, .13, .04, 5)); clusters.push(e);
      if (r() < .6) { const m = s.clone().lerp(e, .6); const d2 = d.clone().add(new V3(r() - .5, .3, r() - .5)).normalize(); const e2 = m.clone().addScaledVector(d2, 1.3); trunk.push(cylBetween(m, e2, .05, .02, 4)); clusters.push(e2); } }
    for (const c of clusters) C.add(c); C.multiplyScalar(1 / clusters.length);
    for (const c of clusters) { const n = kind === 'blossom' ? 9 : 8; for (let j = 0; j < n; j++) { const s = 2 + r() * 1.1; const o = new V3(r() - .5, r() - .5, r() - .5).normalize().multiplyScalar(r() * 1.2); card(c.x + o.x, c.y + o.y, c.z + o.z, s, r() * 6.28, r() * 6.28, r() * 6.28); } }
  }
  const lg = mergeGeos(leaves);
  const p = lg.attributes.position, nrm = lg.attributes.normal, v = new V3();
  for (let i = 0; i < p.count; i++) { v.set(p.getX(i) - C.x, (p.getY(i) - C.y) * (kind === 'pine' ? .5 : 1), p.getZ(i) - C.z).normalize(); v.y = v.y * .7 + .3; v.normalize(); nrm.setXYZ(i, v.x, v.y, v.z); }
  return { trunk: mergeGeos(trunk), leaves: lg };
}
const TREE_GEO = {};
for (const k of ['broad', 'blossom', 'maple', 'pine', 'bamboo']) TREE_GEO[k] = [0, 1, 2].map(i => makeTreeGeo(k, i + 1 + k.length * 10));

/* ---------------- tree + rock scatter ---------------- */
const TREE_CHUNK = 175, TREES = new Map(), TREE_MESHES = [];
function addTree(kind, x, y, z, s, rot, tint) {
  const cx = Math.floor((x + HALF) / TREE_CHUNK), cz = Math.floor((z + HALF) / TREE_CHUNK), key = cx * 100 + cz;
  let ch = TREES.get(key); if (!ch) { ch = { cx: -HALF + (cx + .5) * TREE_CHUNK, cz: -HALF + (cz + .5) * TREE_CHUNK, lists: {}, meshes: [] }; TREES.set(key, ch); }
  const v = Math.floor(Math.random() * 3), k = kind + v; (ch.lists[k] = ch.lists[k] || []).push({ x, y, z, s, rot, tint, kind, v });
}
const ROCKS = [];
for (let gx = -HALF + 40; gx < HALF - 40; gx += 6.2) for (let gz = -HALF + 40; gz < HALF - 40; gz += 6.2) {
  const x = gx + (srand() - .5) * 5.5, z = gz + (srand() - .5) * 5.5; const r1 = srand(), r2 = srand(), r3 = srand();
  const h = terrainH(x, z); if (h < 2.4) continue;
  const sl = Math.abs(terrainH(x + 2, z) - terrainH(x - 2, z)) + Math.abs(terrainH(x, z + 2) - terrainH(x, z - 2));
  if (nearFlat(x, z, 5) || roadDist(x, z) < 6) continue;
  if (sl > 4.2) { if (r1 < .05 && h < 260) { const s = 1.5 + r2 * 4.5; ROCKS.push({ x, y: h - s * .35, z, s, r: r3 * 6.3, big: true }); addCollider(x, z, s * .8); } continue; }
  const forest = fbm(x * .012 + 40, z * .012 + 40, 3); const { west, east, north } = biome(x, z);
  let dens = smoothstep(.42, .62, forest) * .85 + .025; if (east > .5) dens = smoothstep(.36, .56, forest) * 1.2 + .04;
  if (r1 > dens * .5) { if (r1 > .982 && h < 160) { const s = .5 + r3 * 1.6; ROCKS.push({ x, y: h - s * .3, z, s, r: r2 * 6.3 }); addCollider(x, z, .8 * s); } continue; }
  const s = .85 + r2 * .55, rot = r3 * 6.3, tint = .82 + r3 * .3;
  if (north > .5 || h > 95) { addTree('pine', x, h, z, s * 1.05, rot, tint); addCollider(x, z, .45 * s); }
  else if (west > .5) { addTree(r3 < .78 ? 'maple' : 'pine', x, h, z, s, rot, tint); addCollider(x, z, .45 * s); }
  else if (east > .5) { if (r3 < .85) { const n = 3 + Math.floor(r2 * 5); for (let i = 0; i < n; i++) { const bx = x + (srand() - .5) * 3.2, bz = z + (srand() - .5) * 3.2; addTree('bamboo', bx, terrainH(bx, bz), bz, .85 + srand() * .4, srand() * 6.3, .85 + srand() * .3); } addCollider(x, z, 1.1); } else { addTree('blossom', x, h, z, s, rot, tint); addCollider(x, z, .45 * s); } }
  else { addTree(r3 < .36 ? 'blossom' : r3 < .78 ? 'pine' : 'broad', x, h, z, s, rot, tint); addCollider(x, z, .45 * s); }
}
{
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  for (const ch of TREES.values()) for (const k in ch.lists) {
    const list = ch.lists[k]; for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
    const kind = list[0].kind, geo = TREE_GEO[kind][list[0].v];
    for (const part of ['trunk', 'leaves']) {
      const g = new THREE.BufferGeometry(); const src = geo[part]; for (const a in src.attributes) g.setAttribute(a, src.attributes[a]);
      g.boundingSphere = new THREE.Sphere(new V3(0, 10, 0), TREE_CHUNK * .75 + 20);
      const mat = part === 'trunk' ? (kind === 'bamboo' ? BAMBOO_BARK : BARK) : LEAF[kind].mat;
      const im = new THREE.InstancedMesh(g, mat, list.length); im.position.set(ch.cx, 0, ch.cz);
      list.forEach((t, i) => { e.set(0, t.rot, 0); q.setFromEuler(e); m4.compose(new V3(t.x - ch.cx, t.y, t.z - ch.cz), q, new V3(t.s, t.s, t.s)); im.setMatrixAt(i, m4); c.setRGB(t.tint, t.tint, t.tint * (part === 'leaves' ? .95 : 1)); im.setColorAt(i, c); });
      im.castShadow = true; im.receiveShadow = true; if (part === 'leaves') im.customDepthMaterial = LEAF[kind].depth;
      im.userData.total = list.length; scene.add(im); ch.meshes.push(im); TREE_MESHES.push(im);
    }
  }
  // rocks
  const rockGeos = [0, 1, 2].map(i => { const g = new THREE.IcosahedronGeometry(1, 3); const p = g.attributes.position; const v = new V3();
    for (let k = 0; k < p.count; k++) { v.fromBufferAttribute(p, k); const n = fbm(v.x * 1.3 + i * 7, v.z * 1.3 + v.y * 1.7 + i * 3, 4); v.multiplyScalar(.75 + n * .6); v.y *= .7; p.setXYZ(k, v.x, v.y, v.z); }
    g.computeVertexNormals(); return g; });
  const rockMat = new THREE.MeshStandardMaterial({ map: TEX.rock, roughness: .92 });
  const byV = [[], [], []]; ROCKS.forEach((r, i) => byV[i % 3].push(r));
  byV.forEach((list, vi) => { if (!list.length) return; const im = new THREE.InstancedMesh(rockGeos[vi], rockMat, list.length);
    list.forEach((t, i) => { e.set(t.r * .3, t.r, 0); q.setFromEuler(e); m4.compose(new V3(t.x, t.y, t.z), q, new V3(t.s * 1.2, t.s, t.s)); im.setMatrixAt(i, m4); const b = biome(t.x, t.z); c.setRGB(.95 + b.north * .1, .93, .9 + b.north * .15); im.setColorAt(i, c); });
    im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; scene.add(im); });
}
function setTreeQuality(q) { for (const im of TREE_MESHES) im.count = Math.max(1, Math.floor(im.userData.total * q.trees)); }
qualityHooks.push(setTreeQuality);

/* ---------------- wildlife ---------------- */
const birds = [];
{
  const bm = SM('#2a2622', .8, 0, { side: THREE.DoubleSide });
  const wingG = new THREE.BufferGeometry(); wingG.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .15, 0, 0, -.15, .9, 0, -.1], 3)); wingG.computeVertexNormals();
  for (let f = 0; f < 4; f++) { const fl = { c: new V3(rand(-400, 400), 0, rand(-400, 300)), r: rand(40, 90), a: Math.random() * 6.28, sp: rand(.08, .15), alt: rand(45, 80), list: [] };
    for (let i = 0; i < 8; i++) { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.ConeGeometry(.12, .7, 5), bm); b.rotation.x = Math.PI / 2; g.add(b);
      const wl = new THREE.Mesh(wingG, bm), wr = new THREE.Mesh(wingG, bm); wr.scale.x = -1; g.add(wl, wr); g.userData = { wl, wr, o: new V3(rand(-6, 6), rand(-3, 3), rand(-6, 6)), ph: Math.random() * 6 }; scene.add(g); fl.list.push(g); }
    birds.push(fl); }
}
const BUTTER = [];
{
  const tex = ['#f2c14e', '#7fb8f0', '#f08fb0', '#ffffff'].map(cl => canvasTex(64, 64, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = cl; x.beginPath(); x.ellipse(40, 24, 22, 18, .3, 0, 6.28); x.fill(); x.beginPath(); x.ellipse(36, 46, 14, 12, -.3, 0, 6.28); x.fill(); x.fillStyle = 'rgba(0,0,0,.6)'; x.beginPath(); x.arc(44, 22, 5, 0, 6.28); x.fill(); x.fillRect(0, 30, 6, 4); }));
  const wg = new THREE.PlaneGeometry(.22, .22); wg.translate(.11, 0, 0);
  for (let i = 0; i < 26; i++) { const m = new THREE.MeshStandardMaterial({ map: tex[i % 4], alphaTest: .4, side: THREE.DoubleSide, roughness: .7 }); const g = new THREE.Group(); const l = new THREE.Mesh(wg, m), r = new THREE.Mesh(wg, m); r.scale.x = -1; g.add(l, r); scene.add(g); BUTTER.push({ g, l, r, p: new V3(), t: Math.random() * 10, home: new V3(), on: false }); }
}
const FF_N = 160;
const ffGeo = new THREE.BufferGeometry(); { const a = new Float32Array(FF_N * 3), ph = new Float32Array(FF_N); for (let i = 0; i < FF_N; i++) { a[i * 3] = rand(-35, 35); a[i * 3 + 1] = rand(.3, 4); a[i * 3 + 2] = rand(-35, 35); ph[i] = Math.random() * 6.28; } ffGeo.setAttribute('position', new THREE.BufferAttribute(a, 3)); ffGeo.setAttribute('aPh', new THREE.BufferAttribute(ph, 1)); }
const ffU = { uTime: { value: 0 }, uAmt: { value: 0 }, uCenter: { value: new V3() }, uScale: { value: 300 } };
const fireflies = new THREE.Points(ffGeo, new THREE.ShaderMaterial({ uniforms: ffU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: `attribute float aPh;uniform float uTime,uAmt,uScale;uniform vec3 uCenter;varying float vA;
    void main(){vec3 p=position;p.xz=uCenter.xz+mod(p.xz-uCenter.xz+35.,70.)-35.;p.y+=uCenter.y+sin(uTime*.7+aPh)*.6;p.x+=sin(uTime*.4+aPh*3.)*1.5;p.z+=cos(uTime*.5+aPh*2.)*1.5;
      vec4 mv=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;vA=uAmt*max(0.,sin(uTime*2.+aPh*5.))*smoothstep(60.,10.,-mv.z);gl_PointSize=uScale*.12/-mv.z;}`,
  fragmentShader: `varying float vA;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(1.6,2.,.6)*vA*smoothstep(.5,0.,d),1.);}` }));
fireflies.frustumCulled = false; scene.add(fireflies);

/* ---------------- precipitation ---------------- */
const PRE_N = 5000, PRE_S = 50;
const rainGeo = new THREE.BufferGeometry(); { const a = new Float32Array(PRE_N * 2 * 4); for (let i = 0; i < PRE_N; i++) { const x = Math.random(), y = Math.random(), z = Math.random(); a.set([x, y, z, 0, x, y, z, 1], i * 8); } rainGeo.setAttribute('aD', new THREE.BufferAttribute(a, 4)); rainGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(PRE_N * 2 * 3), 3)); }
const preU = { uCam: { value: new V3() }, uTime: { value: 0 }, uWind: { value: new THREE.Vector2() }, uAmt: { value: 0 }, uCol: { value: new THREE.Color() } };
const rain = new THREE.LineSegments(rainGeo, new THREE.ShaderMaterial({ uniforms: preU, transparent: true, depthWrite: false,
  vertexShader: `attribute vec4 aD;uniform vec3 uCam;uniform float uTime;uniform vec2 uWind;varying float vA;uniform float uAmt;
    void main(){float S=${PRE_S.toFixed(1)};vec3 p=aD.xyz*S;p.y-=uTime*22.;p.xz-=uWind*uTime*3.;vec3 o=uCam-S*.5;p=o+mod(p-o,S);
      p-=vec3(uWind.x*.08,1.,uWind.y*.08)*aD.w*.9;vA=step(fract(aD.x*91.7),uAmt)*.55;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader: `uniform vec3 uCol;varying float vA;void main(){if(vA<.01)discard;gl_FragColor=vec4(uCol,vA);}` }));
rain.frustumCulled = false; scene.add(rain);
const snowGeo = new THREE.BufferGeometry(); { const a = new Float32Array(PRE_N * 4); for (let i = 0; i < PRE_N; i++) a.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4); snowGeo.setAttribute('aD', new THREE.BufferAttribute(a, 4)); snowGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(PRE_N * 3), 3)); }
const snowU = { uCam: preU.uCam, uTime: preU.uTime, uWind: preU.uWind, uAmt: { value: 0 }, uCol: preU.uCol, uScale: ffU.uScale };
const snow = new THREE.Points(snowGeo, new THREE.ShaderMaterial({ uniforms: snowU, transparent: true, depthWrite: false,
  vertexShader: `attribute vec4 aD;uniform vec3 uCam;uniform float uTime,uAmt,uScale;uniform vec2 uWind;varying float vA;
    void main(){float S=${PRE_S.toFixed(1)};vec3 p=aD.xyz*S;p.y-=uTime*(1.6+aD.w);p.x+=sin(uTime*.8+aD.w*20.)*1.2-uWind.x*uTime*1.5;p.z+=cos(uTime*.6+aD.w*13.)*1.2;vec3 o=uCam-S*.5;p=o+mod(p-o,S);
      vA=step(aD.w,uAmt);vec4 mv=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=uScale*.05/-mv.z;}`,
  fragmentShader: `uniform vec3 uCol;varying float vA;void main(){if(vA<.01)discard;float d=length(gl_PointCoord-.5);gl_FragColor=vec4(uCol*1.2,smoothstep(.5,.1,d)*.9);}` }));
snow.frustumCulled = false; scene.add(snow);

/* ---------------- per-frame ---------------- */
function updateNature(dt, center) {
  const q = Q(), t = clockT;
  WINDU.uTime.value = t; WINDU.uWindS.value = .35 + WEATHER.wind * .9;
  const fogD = scene.fog.density;
  grassU.uCenter.value.set(camera.position.x, camera.position.z); grassU.uTime.value = t; grassU.uSun.value.copy(LIGHT.lightDir);
  grassU.uSunCol.value.copy(sun.color).multiplyScalar(sun.intensity * (LIGHT.night > .5 ? 1 : .55)); grassU.uAmb.value.copy(LIGHT.amb).multiplyScalar(.75);
  grassU.uFogCol.value.copy(LIGHT.fog); grassU.uFogD.value = fogD; grassU.uPlayer.value.copy(center);
  grassU.uWind.value.set(.35 + WEATHER.wind * .9, .15 + WEATHER.wind * .4); grassU.uSnow.value = smoothstep(150, 330, -center.z);
  waterU.uTime.value = t; waterU.uSun.value.copy(LIGHT.lightDir); waterU.uSunCol.value.copy(sun.color).multiplyScalar(sun.intensity * .6); waterU.uZen.value.copy(LIGHT.zen); waterU.uHor.value.copy(LIGHT.hor);
  waterU.uAmb.value.copy(LIGHT.amb); waterU.uFogCol.value.copy(LIGHT.fog); waterU.uFogD.value = fogD; waterU.uRain.value = WEATHER.rain;
  terrainU.uWet.value = WEATHER.wet;
  // chunk visibility
  const vd = q.view + TREE_CHUNK * .75;
  for (const ch of TREES.values()) { const v = Math.hypot(ch.cx - camera.position.x, ch.cz - camera.position.z) < vd; for (const m of ch.meshes) m.visible = v; }
  // birds
  const day = LIGHT.dayF > .4 && WEATHER.rain < .5;
  for (const fl of birds) { fl.a += dt * fl.sp; const cx = fl.c.x + Math.cos(fl.a) * fl.r, cz = fl.c.z + Math.sin(fl.a) * fl.r; const cy = Math.max(terrainH(cx, cz), 0) + fl.alt;
    const dir = Math.atan2(-Math.sin(fl.a), Math.cos(fl.a));
    for (const b of fl.list) { const u = b.userData; b.visible = day; b.position.set(cx + u.o.x, cy + u.o.y + Math.sin(t * 2 + u.ph) * .8, cz + u.o.z); b.rotation.y = dir; const fla = Math.sin(t * 9 + u.ph) * .7; u.wl.rotation.z = fla; u.wr.rotation.z = -fla; } }
  // butterflies around the player in fair daylight
  const bOn = LIGHT.dayF > .5 && WEATHER.rain < .2 && center.y < 120;
  for (const b of BUTTER) { b.t += dt;
    if (!b.on || b.p.distanceTo(center) > 40) { const a = Math.random() * 6.28, r = rand(6, 30); b.home.set(center.x + Math.cos(a) * r, 0, center.z + Math.sin(a) * r); b.home.y = terrainH(b.home.x, b.home.z) + rand(.6, 2); b.p.copy(b.home); b.on = true; }
    b.p.x = b.home.x + Math.sin(b.t * .7 + b.home.z) * 2.5; b.p.z = b.home.z + Math.cos(b.t * .55 + b.home.x) * 2.5; b.p.y = b.home.y + Math.sin(b.t * 1.7) * .5;
    b.g.visible = bOn && b.home.y > WATER + .5; b.g.position.copy(b.p); b.g.rotation.y = b.t * .7; const f = Math.sin(b.t * 22) * 1.1; b.l.rotation.y = f; b.r.rotation.y = -f; }
  ffU.uTime.value = t; ffU.uAmt.value = LIGHT.night * (1 - WEATHER.rain) * (center.y < 140 ? 1 : 0); ffU.uCenter.value.set(center.x, terrainH(center.x, center.z), center.z); ffU.uScale.value = innerHeight * renderer.getPixelRatio();
  // precipitation: rain, or snow in the north and high up
  const cold = Math.max(smoothstep(150, 330, -center.z), smoothstep(120, 180, center.y));
  preU.uCam.value.copy(camera.position); preU.uTime.value = t; preU.uWind.value.set(WEATHER.wind * 2, WEATHER.wind); preU.uCol.value.copy(LIGHT.amb).multiplyScalar(1.6).addScalar(.05);
  preU.uAmt.value = WEATHER.rain * (1 - cold); snowU.uAmt.value = WEATHER.rain * cold + (cold > .5 ? .08 : 0);
  rain.visible = preU.uAmt.value > .01; snow.visible = snowU.uAmt.value > .01;
}
