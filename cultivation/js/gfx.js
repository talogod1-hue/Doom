'use strict';
/* Rendering: renderer, post-processing, sky, lighting, weather, textures, material helpers. */

const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.outputEncoding = THREE.sRGBEncoding;
const MAX_ANISO = Math.min(8, renderer.capabilities.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 1);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(SETTINGS.fov, innerWidth / innerHeight, .1, 1600);
scene.fog = new THREE.FogExp2(0x9fb8d0, .0022);

/* ---------------- post-processing ----------------
   The scene is tone-mapped (ACES) and sRGB-encoded straight into the composer targets,
   so bloom and grading work on display values and need no float render targets. */
const rt = new THREE.WebGLRenderTarget(innerWidth, innerHeight, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat });
rt.texture.encoding = THREE.sRGBEncoding;
const composer = new THREE.EffectComposer(renderer, rt);
const renderPass = new THREE.RenderPass(scene, camera);
composer.addPass(renderPass);
const RaysShader = {
  uniforms: { tDiffuse: { value: null }, uSun: { value: new THREE.Vector2(.5, .5) }, uStr: { value: 0 }, uTint: { value: new THREE.Vector3(1, .9, .7) } },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform sampler2D tDiffuse;uniform vec2 uSun;uniform float uStr;uniform vec3 uTint;varying vec2 vUv;
  void main(){vec3 base=texture2D(tDiffuse,vUv).rgb;if(uStr<.001){gl_FragColor=vec4(base,1.);return;}
    vec2 d=(vUv-uSun)*(.92/56.);vec2 uv=vUv;float w=1.;vec3 acc=vec3(0.);
    for(int i=0;i<56;i++){uv-=d;vec3 c=texture2D(tDiffuse,clamp(uv,0.,1.)).rgb;float l=max(dot(c,vec3(.3,.59,.11))-.62,0.)*2.6;acc+=c*l*w;w*=.968;}
    gl_FragColor=vec4(base+acc/56.*uStr*uTint,1.);}`
};
const raysPass = new THREE.ShaderPass(RaysShader);
composer.addPass(raysPass);
const bloomPass = new THREE.UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), .32, .55, .86);
composer.addPass(bloomPass);
const GradeShader = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uSat: { value: .94 }, uContrast: { value: 1.1 }, uVignette: { value: .42 }, uTint: { value: new THREE.Vector3(1.03, 1, .93) }, uLift: { value: new THREE.Vector3(0, 0, 0) }, uFlash: { value: 0 }, uRed: { value: 0 } },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform sampler2D tDiffuse;uniform float uTime,uSat,uContrast,uVignette,uFlash,uRed;uniform vec3 uTint,uLift;varying vec2 vUv;
  float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){vec3 c=texture2D(tDiffuse,vUv).rgb;
    float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,uSat);
    c=(c-.5)*uContrast+.5;c=c*uTint+uLift*(1.-c);
    float d=length((vUv-.5)*vec2(1.15,1.));c*=1.-uVignette*smoothstep(.35,.95,d);
    c=mix(c,vec3(.6,.02,.05),uRed*smoothstep(.25,.9,d));
    c+=uFlash;
    c+=(h(vUv*vec2(1931.,1453.)+fract(uTime))-.5)*.018;
    gl_FragColor=vec4(clamp(c,0.,1.),1.);}`
};
const gradePass = new THREE.ShaderPass(GradeShader);
composer.addPass(gradePass);
const fxaaPass = new THREE.ShaderPass(THREE.FXAAShader);
composer.addPass(fxaaPass);

/* ---------------- sky ---------------- */
const SKY_GLSL_NOISE = `
float sh21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float svn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=sh21(i),b=sh21(i+vec2(1.,0.)),c=sh21(i+vec2(0.,1.)),d=sh21(i+vec2(1.,1.));return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
float sfb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*svn(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}`;
const skyUniforms = {
  uSun: { value: new V3(0, 1, 0) }, uZen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSunCol: { value: new THREE.Color() },
  uCloudCol: { value: new THREE.Color() }, uCloudShade: { value: new THREE.Color() }, uTime: { value: 0 }, uCover: { value: .35 }, uNight: { value: 0 }, uTrib: { value: 0 }
};
const skyMat = new THREE.ShaderMaterial({
  uniforms: skyUniforms, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}',
  fragmentShader: `uniform vec3 uSun,uZen,uHor,uSunCol,uCloudCol,uCloudShade;uniform float uTime,uCover,uNight,uTrib;varying vec3 vD;${SKY_GLSL_NOISE}
  void main(){vec3 d=normalize(vD);float y=d.y;float mu=dot(d,uSun);
    vec3 c=mix(uHor,uZen,pow(clamp(y,0.,1.),.42));
    if(y<0.)c=mix(uHor,uHor*.55,clamp(-y*5.,0.,1.));
    c+=uSunCol*.22*pow(max(mu,0.),5.)*(1.-clamp(y*2.5,0.,1.));
    c+=uSunCol*pow(max(mu,0.),220.)*1.2;
    c+=uSunCol*smoothstep(.99955,.99972,mu)*18.*(1.-uNight)*(1.-uCover*.8);
    float mm=dot(d,-uSun);c+=vec3(.85,.9,1.)*smoothstep(.99965,.9998,mm)*2.5*uNight;c+=vec3(.2,.25,.4)*pow(max(mm,0.),40.)*.25*uNight;
    if(y>0.){vec2 sp=d.xz/(y+1.)*340.;float st=sh21(floor(sp));float tw=.6+.4*sin(uTime*2.7+st*60.);c+=vec3(.9,.95,1.)*step(.9965,st)*smoothstep(0.,.25,y)*uNight*(1.-uCover)*tw*1.6;}
    if(y>0.){vec2 cp=d.xz/(y*1.5+.1);cp=cp*1.1+vec2(uTime*.004,uTime*.0015);
      float n=sfb(cp),n2=sfb(cp*2.9+5.3);float dens=n*.78+n2*.32;
      float cov=smoothstep(1.02-uCover,1.32-uCover*.7,dens);
      float fade=smoothstep(0.,.16,y);
      float lit=clamp(.5+(sfb(cp+uSun.xz*.09)-n)*3.,0.,1.);
      vec3 cc=mix(uCloudShade,uCloudCol,lit);
      cc+=uSunCol*pow(max(mu,0.),10.)*.55*(1.-cov*.6);
      c=mix(c,cc,cov*fade);}
    c=mix(c,vec3(.12,.06,.2)*(1.+.5*sin(uTime*9.)),uTrib*.8);
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <encodings_fragment>
  }`
});
const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), skyMat);
skyMesh.scale.setScalar(1400); skyMesh.renderOrder = -10; skyMesh.frustumCulled = false;
scene.add(skyMesh);
const envScene = new THREE.Scene();
const envSky = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), skyMat);
envScene.add(envSky);
const pmrem = new THREE.PMREMGenerator(renderer);
let envRT = null, envTimer = 0;
function refreshEnv() {
  const old = envRT;
  envRT = pmrem.fromScene(envScene, 0, .1, 200);
  scene.environment = envRT.texture;
  if (old) old.dispose();
}

/* ---------------- atmospheric fog ----------------
   Replaces three's fog with height fog that pools in valleys and glows toward the sun.
   Applied to every lit material through onBeforeCompile; shared uniforms live in FOGU. */
const FOGU = { uFogSun: { value: new V3(0, 1, 0) }, uFogSunCol: { value: new THREE.Color() }, uFogH: { value: new V3(0, .011, 1) } };
const FOG_FRAG = `#ifdef USE_FOG
  float fdd=fogDensity*fogDepth;float hf=exp(-max(vFogWP.y-uFogH.x,0.)*uFogH.y);
  float fogFactor=1.-exp(-fdd*fdd*(.4+2.*hf));
  vec3 fvd=normalize(vFogWP-cameraPosition);float fsa=pow(max(dot(fvd,uFogSun),0.),5.);
  gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(fogColor,uFogSunCol,fsa*uFogH.z),fogFactor);
#endif`;
function patchFog(m) {
  if (!m || m.userData.fogP || m.fog === false || m.isShaderMaterial || m.isMeshDepthMaterial) return; m.userData.fogP = true;
  const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => {
    if (prev) prev(sh, r); Object.assign(sh.uniforms, FOGU);
    sh.vertexShader = sh.vertexShader.replace('#include <fog_pars_vertex>', '#include <fog_pars_vertex>\n#ifdef USE_FOG\nvarying vec3 vFogWP;\n#endif')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\n#ifdef USE_FOG\n#ifdef USE_INSTANCING\nvFogWP=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;\n#else\nvFogWP=(modelMatrix*vec4(transformed,1.)).xyz;\n#endif\n#endif');
    sh.fragmentShader = sh.fragmentShader.replace('#include <fog_pars_fragment>', '#include <fog_pars_fragment>\n#ifdef USE_FOG\nvarying vec3 vFogWP;uniform vec3 uFogSun,uFogSunCol,uFogH;\n#endif').replace('#include <fog_fragment>', FOG_FRAG);
  };
  m.customProgramCacheKey = () => 'fogp|' + prevKey; m.needsUpdate = true;
}
function patchAllFog(root) { (root || scene).traverse(o => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) patchFog(m); }); }
const GLSL_FOGFN = `uniform vec3 uFogSun,uFogSunCol,uFogH;
vec3 applyFog(vec3 c,vec3 wp,vec3 fogCol,float dens){float fd=length(wp-cameraPosition)*dens;float hf=exp(-max(wp.y-uFogH.x,0.)*uFogH.y);float f=1.-exp(-fd*fd*(.4+2.*hf));
  float sa=pow(max(dot(normalize(wp-cameraPosition),uFogSun),0.),5.);return mix(c,mix(fogCol,uFogSunCol,sa*uFogH.z),f);}`;

/* ---------------- lights ---------------- */
const sun = new THREE.DirectionalLight(0xffffff, 2.4);
sun.castShadow = true;
Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 500 });
sun.shadow.bias = -.0004; sun.shadow.normalBias = .035;
scene.add(sun); scene.add(sun.target);
const hemi = new THREE.HemisphereLight(0xbfd8ff, 0x4a4030, .25);
scene.add(hemi);

/* ---------------- time of day + weather ---------------- */
let dayT = .36;
const LIGHT = { sunDir: new V3(0, 1, 0), lightDir: new V3(0, 1, 0), sunCol: new THREE.Color(1, 1, 1), amb: new THREE.Color(.3, .35, .4), zen: new THREE.Color(), hor: new THREE.Color(), fog: new THREE.Color(), dayF: 1, night: 0 };
const WEATHER = { kind: 'clear', cover: .3, rain: 0, wet: 0, wind: .5, timer: 160, target: { cover: .3, rain: 0, wind: .5 }, storm: 0, trib: 0 };
const WEATHER_KINDS = {
  clear: { cover: .22, rain: 0, wind: .45, w: 5 }, cloudy: { cover: .62, rain: 0, wind: .7, w: 3 },
  rain: { cover: .92, rain: 1, wind: 1, w: 2 }, mist: { cover: .5, rain: 0, wind: .25, w: 1.5, mist: 1 }
};
function setWeather(k) { WEATHER.kind = k; WEATHER.target = WEATHER_KINDS[k]; WEATHER.timer = rand(140, 300); }
function updateWeather(dt) {
  WEATHER.timer -= dt;
  if (WEATHER.timer <= 0) { let tw = 0; for (const k in WEATHER_KINDS) tw += WEATHER_KINDS[k].w; let r = Math.random() * tw; for (const k in WEATHER_KINDS) { r -= WEATHER_KINDS[k].w; if (r <= 0) { setWeather(k); break; } } }
  const t = WEATHER.target, k = 1 - Math.exp(-dt / 12);
  WEATHER.cover = lerp(WEATHER.cover, t.cover, k); WEATHER.rain = lerp(WEATHER.rain, t.rain, k); WEATHER.wind = lerp(WEATHER.wind, t.wind, k);
  WEATHER.mist = lerp(WEATHER.mist || 0, t.mist || 0, k);
  WEATHER.wet = lerp(WEATHER.wet, WEATHER.rain > .3 ? 1 : 0, dt / 40);
}
const _c1 = new THREE.Color(), _c2 = new THREE.Color(), _c3 = new V3(), _c4 = new V3();
function mixC(out, a, b, t) { return out.setRGB(lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)); }
const SKYPAL = {
  zenDay: [.09, .25, .72], horDay: [.62, .78, .98], zenDusk: [.12, .12, .32], horDusk: [1.2, .52, .26], zenNight: [.003, .006, .02], horNight: [.018, .028, .06],
  sunDay: [1.6, 1.48, 1.3], sunDusk: [1.7, .7, .3], overcastZen: [.32, .35, .4], overcastHor: [.55, .58, .62]
};
function updateSky(dt, center, freezeTime) {
  if (!freezeTime) dayT = (dayT + dt / 720) % 1;
  const th = Math.PI * 2 * (dayT - .25);
  const sd = LIGHT.sunDir.set(Math.cos(th), Math.sin(th), .35).normalize();
  const el = sd.y;
  const dayF = smoothstep(-.12, .22, el), dusk = Math.exp(-el * el * 26) * (el > -.25 ? 1 : 0), night = 1 - smoothstep(-.18, .02, el);
  LIGHT.dayF = dayF; LIGHT.night = night;
  const cov = WEATHER.cover, oc = smoothstep(.45, .95, cov);
  mixC(_c1, SKYPAL.zenNight, SKYPAL.zenDay, dayF); mixC(_c2, [_c1.r, _c1.g, _c1.b], SKYPAL.zenDusk, dusk * .6); LIGHT.zen.copy(_c2);
  mixC(_c1, SKYPAL.horNight, SKYPAL.horDay, dayF); mixC(_c2, [_c1.r, _c1.g, _c1.b], SKYPAL.horDusk, dusk * .8); LIGHT.hor.copy(_c2);
  // overcast desaturates toward grey, scaled by daylight
  const g = lerp(.04, 1, dayF);
  LIGHT.zen.lerp(_c1.setRGB(SKYPAL.overcastZen[0] * g, SKYPAL.overcastZen[1] * g, SKYPAL.overcastZen[2] * g), oc * .85);
  LIGHT.hor.lerp(_c1.setRGB(SKYPAL.overcastHor[0] * g, SKYPAL.overcastHor[1] * g, SKYPAL.overcastHor[2] * g), oc * .85);
  mixC(LIGHT.sunCol, SKYPAL.sunDay, SKYPAL.sunDusk, clamp(dusk * 1.2, 0, 1));
  if (WEATHER.trib > 0) { LIGHT.zen.lerp(_c1.setRGB(.05, .02, .1), WEATHER.trib * .8); LIGHT.hor.lerp(_c1.setRGB(.15, .1, .22), WEATHER.trib * .8); }
  skyUniforms.uSun.value.copy(sd); skyUniforms.uZen.value.copy(LIGHT.zen); skyUniforms.uHor.value.copy(LIGHT.hor);
  skyUniforms.uSunCol.value.copy(LIGHT.sunCol).multiplyScalar(dayF * (1 - oc * .7) + .02);
  skyUniforms.uCloudCol.value.setRGB(lerp(.04, 1.25, dayF), lerp(.045, 1.22, dayF), lerp(.07, 1.2, dayF)).lerp(_c1.setRGB(1.3, .7, .45), dusk * .6).multiplyScalar(1 - oc * .45);
  skyUniforms.uCloudShade.value.copy(LIGHT.hor).multiplyScalar(.55).lerp(_c1.setRGB(.25 * g, .27 * g, .3 * g), oc);
  skyUniforms.uCover.value = cov; skyUniforms.uNight.value = night; skyUniforms.uTime.value = clockT; skyUniforms.uTrib.value = WEATHER.trib;
  // sun / moon light
  const moon = el < -.04;
  LIGHT.lightDir.copy(moon ? sd.clone().negate() : sd);
  sun.intensity = moon ? .28 * (1 - oc * .6) : lerp(.15, 2.6, dayF) * (1 - oc * .62);
  if (moon) sun.color.setRGB(.55, .65, 1); else sun.color.copy(LIGHT.sunCol).multiplyScalar(1 / 1.6);
  hemi.intensity = lerp(.08, .3, dayF); hemi.color.copy(LIGHT.zen).multiplyScalar(2).addScalar(.1);
  sun.position.copy(center).addScaledVector(LIGHT.lightDir, 220); sun.target.position.copy(center);
  LIGHT.amb.copy(LIGHT.hor).multiplyScalar(.55).lerp(LIGHT.zen, .3);
  // fog = aerial perspective, thicker with mist and rain
  LIGHT.fog.copy(LIGHT.hor).multiplyScalar(.95);
  scene.fog.color.copy(LIGHT.fog);
  const q = Q(); scene.fog.density = (1.35 / q.view) * (1 + WEATHER.mist * 1.3 + WEATHER.rain * 1.2);
  FOGU.uFogSun.value.copy(sd); FOGU.uFogSunCol.value.copy(LIGHT.sunCol).multiplyScalar((.55 + dusk * .9) * dayF * (1 - oc * .6)).add(LIGHT.fog);
  FOGU.uFogH.value.set(center.y - 25, .012 + WEATHER.mist * .004, 1);
  // light shafts: project the sun into screen space and fade when it is behind the camera or the sky is overcast
  const sp = _c3.copy(camera.position).addScaledVector(sd, 1000).project(camera); const fwd = _c4.set(0, 0, -1).applyQuaternion(camera.quaternion);
  const facing = smoothstep(.1, .55, fwd.dot(sd)); raysPass.uniforms.uSun.value.set(sp.x * .5 + .5, sp.y * .5 + .5);
  raysPass.uniforms.uStr.value = (q.bloom ? 1 : 0) * facing * smoothstep(-.04, .08, el) * (1 - oc * .7) * (.7 + dusk * .8) * (1 + WEATHER.mist);
  raysPass.uniforms.uTint.value.set(LIGHT.sunCol.r / 1.6, LIGHT.sunCol.g / 1.6, LIGHT.sunCol.b / 1.6);
  gradePass.uniforms.uTint.value.set(lerp(.95, 1.04, dayF) + dusk * .04, 1, lerp(1.08, .93, dayF) - dusk * .04);
  skyMesh.position.copy(camera.position);
  envTimer -= dt; if (envTimer <= 0 || !envRT) { envTimer = 2.5; refreshEnv(); }
  renderer.toneMappingExposure = lerp(1.6, 1.0, dayF) * (1 + oc * .15);
  gradePass.uniforms.uTime.value = clockT;
}

/* ---------------- procedural textures ---------------- */
function canvasTex(w, h, draw, repeat, linear) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h);
  const t = new THREE.CanvasTexture(c); if (!linear) t.encoding = THREE.sRGBEncoding; t.anisotropy = MAX_ANISO;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}
function speckle(x, w, h, n, cols, smin, smax) { for (let i = 0; i < n; i++) { x.fillStyle = cols[i % cols.length]; const s = rand(smin, smax); x.fillRect(Math.random() * w, Math.random() * h, s, s); } }
const TEX = {
  roof: canvasTex(256, 256, (x, w, h) => {
    x.fillStyle = '#2c3640'; x.fillRect(0, 0, w, h);
    for (let r = 0; r < 16; r++) for (let c = 0; c < 9; c++) {
      const cx = c * 32 + (r % 2) * 16, cy = r * 16; const g = x.createLinearGradient(cx - 14, 0, cx + 14, 0);
      const b = 40 + Math.random() * 18; g.addColorStop(0, `rgb(${b * .6},${b * .7},${b * .8})`); g.addColorStop(.5, `rgb(${b + 30},${b + 38},${b + 46})`); g.addColorStop(1, `rgb(${b * .6},${b * .7},${b * .8})`);
      x.fillStyle = g; x.beginPath(); x.ellipse(cx, cy + 8, 14, 9, 0, 0, Math.PI * 2); x.fill();
    }
  }, [3, 2]),
  plaster: canvasTex(256, 256, (x, w, h) => {
    x.fillStyle = '#e9dfcc'; x.fillRect(0, 0, w, h); speckle(x, w, h, 3000, ['rgba(120,100,70,.06)', 'rgba(255,255,255,.08)'], 1, 4);
    const g = x.createLinearGradient(0, h * .7, 0, h); g.addColorStop(0, 'rgba(90,80,60,0)'); g.addColorStop(1, 'rgba(90,80,60,.28)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  }, [2, 1]),
  wood: canvasTex(128, 256, (x, w, h) => {
    x.fillStyle = '#8e2a22'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { x.strokeStyle = `rgba(${40 + Math.random() * 40},10,8,${.15 + Math.random() * .2})`; x.lineWidth = rand(.5, 2); x.beginPath(); const px = Math.random() * w; x.moveTo(px, 0); x.bezierCurveTo(px + rand(-6, 6), h * .3, px + rand(-6, 6), h * .6, px + rand(-4, 4), h); x.stroke(); }
    speckle(x, w, h, 400, ['rgba(255,220,200,.05)'], 1, 2);
  }, [1, 1]),
  darkwood: canvasTex(128, 256, (x, w, h) => {
    x.fillStyle = '#3a2a20'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 80; i++) { x.strokeStyle = `rgba(${15 + Math.random() * 30},${10 + Math.random() * 15},5,${.2 + Math.random() * .3})`; x.lineWidth = rand(.5, 2.5); x.beginPath(); const px = Math.random() * w; x.moveTo(px, 0); x.lineTo(px + rand(-8, 8), h); x.stroke(); }
  }, [1, 2]),
  stone: canvasTex(256, 256, (x, w, h) => {
    x.fillStyle = '#7d7a76'; x.fillRect(0, 0, w, h);
    for (let r = 0; r < 8; r++) for (let c = 0; c < 5; c++) {
      const bx = c * 52 + (r % 2) * 26 - 10, by = r * 32; const v = 105 + Math.random() * 40;
      x.fillStyle = `rgb(${v},${v - 4},${v - 9})`; x.fillRect(bx + 2, by + 2, 48, 28);
      speckle(x, w, h, 0, [], 1, 1);
    }
    speckle(x, w, h, 4000, ['rgba(0,0,0,.08)', 'rgba(255,255,255,.06)', 'rgba(60,90,40,.06)'], 1, 3);
  }, [2, 1]),
  rock: canvasTex(256, 256, (x, w, h) => {
    x.fillStyle = '#6f6b66'; x.fillRect(0, 0, w, h);
    speckle(x, w, h, 9000, ['rgba(0,0,0,.1)', 'rgba(255,255,255,.08)', 'rgba(90,110,60,.07)', 'rgba(140,120,100,.1)'], 1, 4);
    for (let i = 0; i < 40; i++) { x.strokeStyle = 'rgba(30,28,26,.25)'; x.lineWidth = rand(.5, 1.5); x.beginPath(); let px = Math.random() * w, py = Math.random() * h; x.moveTo(px, py); for (let k = 0; k < 4; k++) { px += rand(-20, 20); py += rand(-6, 12); x.lineTo(px, py); } x.stroke(); }
  }, [2, 2]),
  bark: canvasTex(128, 256, (x, w, h) => {
    x.fillStyle = '#4a3a2e'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { const v = 30 + Math.random() * 50; x.strokeStyle = `rgba(${v},${v * .8},${v * .6},.6)`; x.lineWidth = rand(1, 4); x.beginPath(); const px = Math.random() * w; x.moveTo(px, 0); x.bezierCurveTo(px + rand(-8, 8), h * .3, px + rand(-8, 8), h * .7, px + rand(-5, 5), h); x.stroke(); }
  }, [2, 3]),
  birch: canvasTex(128, 256, (x, w, h) => {
    x.fillStyle = '#6a8a3a'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) { x.fillStyle = 'rgba(220,230,160,.5)'; x.fillRect(0, i * 64 + 58, w, 5); }
    for (let i = 0; i < 40; i++) { x.strokeStyle = 'rgba(40,70,20,.3)'; x.beginPath(); const px = Math.random() * w; x.moveTo(px, 0); x.lineTo(px, h); x.stroke(); }
  }, [1, 4])
};
TEX.roof.repeat.set(4, 3);

const DOT_TEX = canvasTex(64, 64, (x, w, h) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 31); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.4, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
/* ---------------- material helpers ---------------- */
const _mcache = {};
function SM(hex, rough, metal, extra) {
  const key = hex + '|' + rough + '|' + metal;
  if (!extra && _mcache[key]) return _mcache[key];
  const m = new THREE.MeshStandardMaterial(Object.assign({ color: col(hex), roughness: rough == null ? .8 : rough, metalness: metal || 0 }, extra || {}));
  if (!extra) _mcache[key] = m; return m;
}
function glowMat(hex, op, boost) {
  const c = col(hex).multiplyScalar(boost || 2.2);
  return new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op == null ? .85 : op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
}
function mk(geo, mat, x, y, z, parent) { const m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.castShadow = true; m.receiveShadow = true; if (parent) parent.add(m); return m; }
function tg(g, x, y, z, rx, ry, rz, sx, sy, sz) { g.applyMatrix4(new THREE.Matrix4().compose(new V3(x || 0, y || 0, z || 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)), new V3(sx || 1, sy || sx || 1, sz || sx || 1))); return g; }
function mergeGeos(geos) {
  let total = 0; const parts = geos.map(g => { const n = g.index ? g.toNonIndexed() : g; total += n.attributes.position.count; return n; });
  const hasUV = parts.every(p => p.attributes.uv);
  const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), uv = hasUV ? new Float32Array(total * 2) : null; let o = 0;
  for (const g of parts) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); if (uv) uv.set(g.attributes.uv.array, o * 2); o += g.attributes.position.count; }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  if (uv) out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.computeBoundingSphere(); return out;
}
function cylBetween(a, b, r0, r1, seg) {
  const d = new V3().subVectors(b, a), len = d.length();
  const g = new THREE.CylinderGeometry(r1, r0, len, seg || 7, 1, false); g.translate(0, len / 2, 0);
  const q = new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize());
  g.applyMatrix4(new THREE.Matrix4().compose(a, q, new V3(1, 1, 1))); return g;
}

/* ---------------- quality ---------------- */
const qualityHooks = [];
function applyQuality() {
  const q = Q(); const dpr = Math.min(window.devicePixelRatio || 1, q.dpr);
  renderer.setPixelRatio(dpr); renderer.setSize(innerWidth, innerHeight);
  composer.setPixelRatio(dpr); composer.setSize(innerWidth, innerHeight);
  bloomPass.enabled = q.bloom; fxaaPass.enabled = q.fxaa;
  fxaaPass.material.uniforms.resolution.value.set(1 / (innerWidth * dpr), 1 / (innerHeight * dpr));
  if (sun.shadow.mapSize.x !== q.shadow) { sun.shadow.mapSize.set(q.shadow, q.shadow); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  camera.far = q.view + 500; camera.fov = SETTINGS.fov; camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  for (const h of qualityHooks) h(q);
}
addEventListener('resize', applyQuality);
