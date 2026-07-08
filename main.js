/* ============================================================
   LONGWAVE — interactions
   Progressive enhancement: the page is fully readable without this file.
   Non-globe features (reveals, stripes, counters) run first and never
   depend on three.js, so a CDN miss can't hide the content.
   ============================================================ */
'use strict';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;

/* ---------- shared diverging color ramp (cool baseline → amber → hot) ---------- */
const RAMP = [[43,111,176],[58,160,255],[127,178,201],[217,196,138],[255,158,44],[255,94,58],[216,52,28]];
function ramp(t){
  t = clamp(t, 0, 1);
  const s = t * (RAMP.length - 1), i = Math.floor(s), f = s - i;
  const a = RAMP[i], b = RAMP[Math.min(i + 1, RAMP.length - 1)];
  return [lerp(a[0],b[0],f), lerp(a[1],b[1],f), lerp(a[2],b[2],f)];
}
const rgbStr = (c) => `rgb(${c[0]|0},${c[1]|0},${c[2]|0})`;

/* ============================================================
   DATA MODEL — four layers. Synthetic but shaped to look real.
   ============================================================ */
const LAYERS = [
  {
    id:'temp', name:'Temperature anomaly', accent:'#ff9e2c',
    desc:'Deviation from the 1951–1980 mean, per grid cell.',
    metric:'+1.28', unit:'°C', metricLbl:'Global temp anomaly · 2024',
    metricSub:'vs 1951–1980 baseline · <span class="up">▲ +0.31°C / decade</span>',
    legendTitle:'Temperature anomaly',
    ticks:['−0.5','+0.75','+2.0','+3.0 °C'],
    note:'Deviation from the 1951–1980 mean. Cool baseline through amber to extreme heat — each node is a reporting cell, brighter is hotter.',
    signals:[{c:'Svalbard',v:'+4.1 °C'},{c:'C. Siberia',v:'+3.4 °C'},{c:'Sahel belt',v:'+2.2 °C'}],
    tMap:(i)=>0.34 + i*0.62, seeds:'land', density:520
  },
  {
    id:'emissions', name:'CO₂ emissions', accent:'#ffb454',
    desc:'Annual territorial flux, gigatonnes CO₂.',
    metric:'37.4', unit:'Gt/yr', metricLbl:'CO₂ emissions · 2024',
    metricSub:'territorial · <span class="up">▲ 0.8% YoY</span>',
    legendTitle:'CO₂ emissions',
    ticks:['0','14','28','40 Gt'],
    note:'Annual territorial emissions, gridded to source regions. Low flux in amber rising to saturated heat over industrial cores.',
    signals:[{c:'E. China',v:'11.5 Gt'},{c:'N. America',v:'5.1 Gt'},{c:'S. Asia',v:'3.9 Gt'}],
    tMap:(i)=>0.55 + i*0.45,
    seeds:[[36,112],[40,-90],[22,80],[50,12],[35,138],[-24,133],[-10,-52],[6,8]], density:150
  },
  {
    id:'ice', name:'Ice-mass loss', accent:'#3aa0ff',
    desc:'Land-ice mass balance, gigatonnes per year.',
    metric:'−273', unit:'Gt/yr', metricLbl:'Land-ice loss · 2024',
    metricSub:'GRACE-style mass balance · <span class="up">▲ accelerating</span>',
    legendTitle:'Ice-mass loss',
    ticks:['0','−90','−180','−280 Gt'],
    note:'Land-ice mass balance from gravimetry. Deep cool marks the fastest loss — poles and mountain glaciers dominate the signal.',
    signals:[{c:'Greenland',v:'−271 Gt'},{c:'Antarctica',v:'−148 Gt'},{c:'Alaska',v:'−66 Gt'}],
    tMap:(i)=>0.02 + i*0.34,
    seeds:[[72,-40],[78,-42],[-75,0],[-80,90],[-72,-60],[61,-145],[64,-18],[47,9],[36,77],[-50,-73]], density:150
  },
  {
    id:'heat', name:'Population heat risk', accent:'#ff5e3a',
    desc:'People exposed to extreme-heat days, index.',
    metric:'2.3', unit:'B people', metricLbl:'Population heat risk · 2024',
    metricSub:'≥ 30 extreme-heat days · <span class="up">▲ 180 M since 2015</span>',
    legendTitle:'Population heat risk',
    ticks:['low','med','high','extreme'],
    note:'Population-weighted exposure to extreme-heat days. Amber through deep red tracks where heat meets density.',
    signals:[{c:'S. Asia',v:'1.1 B'},{c:'Sahel',v:'420 M'},{c:'Gulf',v:'210 M'}],
    tMap:(i)=>0.6 + i*0.4,
    seeds:[[22,80],[28,77],[15,32],[18,8],[26,50],[31,31],[-2,-60],[9,7],[33,44]], density:150
  }
];
const byId = Object.fromEntries(LAYERS.map(l => [l.id, l]));

/* continent seeds so land dots & 'land' points cluster like Earth (abstract, no texture) */
const CONTINENTS = [ [48,-100],[54,-112],[36,-92],[8,-66],[-14,-58],[-34,-62],[2,20],[8,4],[-6,24],
  [-24,26],[52,15],[46,3],[60,60],[55,90],[48,110],[30,78],[22,100],[-25,133],[-32,120],[72,-40],[64,-45] ];

/* ============================================================
   1 · REVEALS + HERO INTRO
   ============================================================ */
const hero = document.querySelector('.hero');
const revealHero = () => hero && hero.classList.add('loaded');
requestAnimationFrame(revealHero);
setTimeout(revealHero, 300);           // fallback: rAF is paused in background tabs — never trap the hero hidden
const io = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting){ e.target.classList.add('is-in'); io.unobserve(e.target); }
}, { threshold:0.12, rootMargin:'0px 0px -8% 0px' });
document.querySelectorAll('.reveal').forEach(el => io.observe(el));

/* ============================================================
   2 · SVG FALLBACK DOTS (populated regardless; shown only w/o WebGL)
   ============================================================ */
(function fillFallback(){
  const g = document.querySelector('.fb-dots'); if (!g) return;
  const ns = 'http://www.w3.org/2000/svg';
  let out = '';
  for (let i = 0; i < 460; i++){
    const y = 1 - (i / 459) * 2, rad = Math.sqrt(1 - y*y), th = i * 2.399963;
    const x = Math.cos(th) * rad, z = Math.sin(th) * rad;
    if (z < 0.02) continue;                                   // front hemisphere only
    const dir = [x, y, z];
    let land = 0;
    for (const [la, lo] of CONTINENTS){
      const p = ll(la, lo), d = p[0]*dir[0] + p[1]*dir[1] + p[2]*dir[2];
      land = Math.max(land, Math.exp(-Math.pow(Math.acos(clamp(d,-1,1)) / 0.34, 2)));
    }
    if (land < 0.32) continue;
    const px = 200 + x * 150, py = 200 - y * 150, r = 1.1 + land * 1.4;
    const hot = Math.abs(y) > 0.55 ? 0.7 : 0.35;
    const c = ramp(0.34 + hot * 0.5), col = `rgb(${c[0]|0},${c[1]|0},${c[2]|0})`;
    out += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${r.toFixed(1)}" fill="${col}" opacity="${(0.35 + land*0.5).toFixed(2)}"/>`;
  }
  g.innerHTML = out;
})();
function ll(lat, lon){                                         // lat/lon → unit vec3 (array)
  const phi = (90 - lat) * Math.PI/180, theta = (lon + 180) * Math.PI/180;
  return [-Math.sin(phi)*Math.cos(theta), Math.cos(phi), Math.sin(phi)*Math.sin(theta)];
}
function landness(dir){
  let m = 0;
  for (const [la, lo] of CONTINENTS){
    const p = ll(la, lo), d = p[0]*dir[0] + p[1]*dir[1] + p[2]*dir[2];
    m = Math.max(m, Math.exp(-Math.pow(Math.acos(clamp(d,-1,1)) / 0.34, 2)));
  }
  return m;
}

/* ============================================================
   3 · LAYER PANEL + LEGEND + METRIC CARD
   ============================================================ */
const enabled = new Set(['temp']);
let focus = 'temp';
const panel = document.getElementById('layerPanel');
let globeApi = null;                                          // set once the globe inits (may stay null)

if (panel){
  LAYERS.forEach(l => {
    const b = document.createElement('button');
    b.className = 'lcard'; b.type = 'button';
    b.style.setProperty('--lc', l.accent);
    const c0 = ramp(l.tMap(0.15)), c1 = ramp(l.tMap(1));
    b.style.setProperty('--sw', `linear-gradient(135deg, ${rgbStr(c0)}, ${rgbStr(c1)})`);
    b.setAttribute('aria-pressed', enabled.has(l.id) ? 'true' : 'false');
    b.innerHTML = `<span class="lc-swatch" aria-hidden="true"></span>
      <span class="lc-body">
        <span class="lc-name">${l.name}</span>
        <span class="lc-desc">${l.desc}</span>
        <span class="lc-metric">reads <b>${l.metric} ${l.unit}</b></span>
      </span>
      <span class="lc-switch" aria-hidden="true"></span>`;
    b.addEventListener('click', () => {
      if (enabled.has(l.id)){
        if (enabled.size > 1){ enabled.delete(l.id); }        // keep at least one layer on
        else { return; }
      } else {
        enabled.add(l.id); focus = l.id;
      }
      if (!enabled.has(focus)) focus = [...enabled][enabled.size - 1];
      else if (enabled.has(l.id)) focus = l.id;
      b.setAttribute('aria-pressed', enabled.has(l.id) ? 'true' : 'false');
      syncLayers();
    });
    panel.appendChild(b);
  });
}

const el = (id) => document.getElementById(id);
function syncLayers(){
  const L = byId[focus];
  // metric card
  el('metricVal').textContent = L.metric;
  el('metricUnit').textContent = L.unit;
  el('metricLbl').textContent = L.metricLbl;
  el('metricSub').innerHTML = L.metricSub;
  el('capLayer').textContent = L.name.toLowerCase();
  // legend
  el('legendTitle').textContent = L.legendTitle;
  el('legendActive').textContent = enabled.size + ' active';
  el('legendNote').textContent = L.note;
  const tk = el('legendTicks'); tk.innerHTML = L.ticks.map(t => `<span>${t}</span>`).join('');
  // signals
  const read = el('legendRead');
  read.innerHTML = L.signals.map((s, i) => {
    const c = ramp(L.tMap(1 - i * 0.22));
    return `<li><span class="lr-city"><span class="lr-dot" style="color:${rgbStr(c)}"></span>${s.c}</span><span class="lr-val">${s.v}</span></li>`;
  }).join('');
  // globe
  if (globeApi) globeApi.setLayers([...enabled], focus);
}

/* ============================================================
   4 · WARMING STRIPES (canvas) + scrubber + play
   ============================================================ */
const AMIN = -0.25, AMAX = 1.45;
const YEARS = []; for (let y = 1980; y <= 2024; y++) YEARS.push(y);
const SERIES = YEARS.map((y) => {
  const t = (y - 1980) / 44;
  let a = 0.16 + t * 1.02;                                    // baseline warming trend
  a += 0.11 * Math.sin((y - 1980) * 0.9) + 0.06 * Math.sin((y - 1980) * 2.3);
  if (y === 1998) a += 0.16;                                  // El Niño spikes
  if (y === 2016) a += 0.14;
  if (y === 2023) a += 0.10;
  if (y === 2024) a = 1.28;                                   // pin the record year
  if (y === 1982 || y === 1992) a -= 0.10;                    // volcanic dips (El Chichón / Pinatubo)
  return { y, a: Math.round(a * 100) / 100 };
});
const NOTES = { 1991:'Pinatubo eruption cools the year', 1998:'strong El Niño spike',
  2016:'record shattered by El Niño', 2023:'near-record warmth', 2024:'warmest year in the instrumental record' };
function noteFor(d){
  if (NOTES[d.y]) return NOTES[d.y];
  return `${d.a > 0 ? '+' : ''}${d.a.toFixed(2)} °C above the 1951–1980 mean`;
}

const stripes = document.getElementById('stripes');
const sctx = stripes && stripes.getContext('2d');
let sW = 0, sH = 0, sdpr = 1, stripeProgress = 1, selYear = 2024;   // start fully drawn — the fill is a replay-on-scroll enhancement, never a gate
function sizeStripes(){
  if (!stripes) return;
  const r = stripes.getBoundingClientRect();
  sdpr = Math.min(devicePixelRatio || 1, 2);
  sW = stripes.width = Math.max(280, r.width) * sdpr;
  sH = stripes.height = Math.max(160, r.height) * sdpr;
  drawStripes();
}
function drawStripes(){
  if (!sctx) return;
  sctx.clearRect(0, 0, sW, sH);
  const n = SERIES.length, gap = 2 * sdpr, bw = (sW - gap * (n - 1)) / n;
  const shown = Math.floor(stripeProgress * n + 0.001);
  const y0 = sH * 0.5;                                        // baseline (anomaly 0) reference
  for (let i = 0; i < n; i++){
    if (i > shown) break;
    const d = SERIES[i], t = (d.a - AMIN) / (AMAX - AMIN);
    const c = ramp(t), x = i * (bw + gap);
    sctx.fillStyle = rgbStr(c);
    sctx.fillRect(x, 0, Math.ceil(bw), sH);
    // selected-year caret outline
    if (d.y === selYear){
      sctx.strokeStyle = '#e6ebf0'; sctx.lineWidth = 2 * sdpr;
      sctx.strokeRect(x + sctx.lineWidth/2, sctx.lineWidth/2, Math.ceil(bw) - sctx.lineWidth, sH - sctx.lineWidth);
    }
  }
  // baseline + trend line over drawn bars
  sctx.strokeStyle = 'rgba(230,235,240,.18)'; sctx.lineWidth = 1 * sdpr;
  sctx.setLineDash([4 * sdpr, 4 * sdpr]);
  sctx.beginPath(); sctx.moveTo(0, y0); sctx.lineTo(sW, y0); sctx.stroke();
  sctx.setLineDash([]);
  sctx.beginPath();
  for (let i = 0; i <= shown && i < n; i++){
    const d = SERIES[i], x = i * (bw + gap) + bw/2;
    const yy = sH - ((d.a - AMIN) / (AMAX - AMIN)) * sH;
    i === 0 ? sctx.moveTo(x, yy) : sctx.lineTo(x, yy);
  }
  sctx.strokeStyle = 'rgba(230,235,240,.55)'; sctx.lineWidth = 1.5 * sdpr; sctx.stroke();
}
function setYear(y, moveCursor){
  selYear = clamp(y, 1980, 2024);
  const d = SERIES[selYear - 1980];
  el('roYear').textContent = d.y;
  el('roAnom').textContent = (d.a > 0 ? '+' : '') + d.a.toFixed(2);
  el('roNote').textContent = noteFor(d);
  const scrub = document.getElementById('scrub');
  if (scrub && +scrub.value !== selYear) scrub.value = selYear;
  drawStripes();
  if (moveCursor && stripes){
    const cur = document.getElementById('chartCursor');
    const n = SERIES.length, frac = (selYear - 1980 + 0.5) / n;
    cur.style.left = (frac * 100) + '%'; cur.classList.add('on');
  }
}
if (stripes){
  const cursor = document.getElementById('chartCursor');
  const yearFromX = (clientX) => {
    const r = stripes.getBoundingClientRect();
    return 1980 + Math.round(clamp((clientX - r.left) / r.width, 0, 1) * (SERIES.length - 1));
  };
  stripes.addEventListener('pointermove', (e) => {
    const r = stripes.getBoundingClientRect();
    cursor.style.left = clamp(e.clientX - r.left, 0, r.width) + 'px';
    cursor.classList.add('on');
    setYear(yearFromX(e.clientX), false);
  });
  stripes.addEventListener('pointerleave', () => { setYear(2024, true); });
  const scrub = document.getElementById('scrub');
  scrub && scrub.addEventListener('input', () => setYear(+scrub.value, true));

  // play trend
  const playBtn = document.getElementById('playBtn');
  let playing = false, praf = 0;
  playBtn && playBtn.addEventListener('click', () => {
    if (playing){ playing = false; cancelAnimationFrame(praf); playBtn.textContent = '▶ Play trend'; playBtn.setAttribute('aria-pressed','false'); return; }
    playing = true; playBtn.textContent = '❚❚ Pause'; playBtn.setAttribute('aria-pressed','true');
    let y = 1980; const t0 = performance.now();
    const step = (t) => {
      if (!playing) return;
      const p = clamp((t - t0) / 5200, 0, 1);
      y = Math.round(1980 + p * 44);
      setYear(y, true);
      if (p < 1){ praf = requestAnimationFrame(step); }
      else { playing = false; playBtn.textContent = '▶ Play trend'; playBtn.setAttribute('aria-pressed','false'); }
    };
    praf = requestAnimationFrame(step);
  });

  // animate the stripes filling in on first view
  const scio = new IntersectionObserver((ents) => {
    for (const e of ents){
      if (!e.isIntersecting) continue;
      scio.unobserve(e.target);
      if (reduce){ stripeProgress = 1; drawStripes(); continue; }
      stripeProgress = 0; drawStripes();                 // reset for the left-to-right reveal
      const t0 = performance.now(), dur = 1400;
      let done = false;
      const finish = () => { if (done) return; done = true; stripeProgress = 1; drawStripes(); };
      const tick = (t) => {
        if (done) return;
        stripeProgress = clamp((t - t0) / dur, 0, 1);
        drawStripes();
        if (stripeProgress < 1) requestAnimationFrame(tick); else finish();
      };
      requestAnimationFrame(tick);
      setTimeout(finish, 1800);   // guarantee a full draw even where rAF is throttled/paused; can't be clobbered
    }
  }, { threshold:0.3 });
  scio.observe(stripes);
  addEventListener('resize', sizeStripes, { passive:true });
  sizeStripes();
  setYear(2024, true);
}

/* ============================================================
   5 · ANIMATED COUNTERS
   ============================================================ */
const cio = new IntersectionObserver((entries) => {
  for (const e of entries){
    if (!e.isIntersecting) continue;
    const node = e.target, to = parseFloat(node.dataset.to), dec = +(node.dataset.dec || 0);
    cio.unobserve(node);
    if (reduce){ node.textContent = to.toFixed(dec); continue; }
    const dur = 1300, t0 = performance.now();
    let settled = false;
    const tick = (t) => {
      if (settled) return;
      const p = clamp((t - t0) / dur, 0, 1), e2 = 1 - Math.pow(1 - p, 3);
      node.textContent = (to * e2).toFixed(dec);
      if (p < 1) requestAnimationFrame(tick); else settled = true;
    };
    requestAnimationFrame(tick);
    setTimeout(() => { if (!settled){ settled = true; node.textContent = to.toFixed(dec); } }, 1700); // never leave counters at 0
  }
}, { threshold:0.5 });
document.querySelectorAll('.s-num').forEach(c => cio.observe(c));

/* ---------- HUD coordinate ticker (feels live) ---------- */
(function hud(){
  const node = document.getElementById('hudCoord'); if (!node) return;
  const spots = ['14.6°N · 121.0°E','78.2°N · 15.6°E','−33.9°S · 18.4°E','40.7°N · 74.0°W','1.3°N · 103.8°E','64.1°N · 21.9°W'];
  let i = 0;
  if (reduce) return;
  setInterval(() => { i = (i + 1) % spots.length; node.textContent = spots[i]; }, 2600);
})();

/* ============================================================
   6 · THREE.JS DATA GLOBE  (dynamic import — page survives a CDN miss)
   ============================================================ */
function webglOK(){
  try { const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); }
  catch(e){ return false; }
}
const stage = document.querySelector('.globe-stage');
const canvas = document.getElementById('globe');

if (!canvas || !stage || !webglOK()){
  stage && stage.classList.add('no-webgl');
  syncLayers();
} else {
  initGlobe().catch(() => { stage.classList.add('no-webgl'); syncLayers(); });
}

async function initGlobe(){
  const THREE = await import('three');
  const R = 1;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias:true, alpha:true, powerPreference:'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(0, 0.15, 3.05);

  const tilt = new THREE.Group(); scene.add(tilt);           // drag-x tilt
  const spin = new THREE.Group(); tilt.add(spin);            // auto + drag-y spin
  tilt.rotation.x = 0.32;

  // glow point sprite (canvas, no external asset)
  const glow = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), grd = g.createRadialGradient(32,32,0,32,32,32);
    grd.addColorStop(0,'rgba(255,255,255,1)'); grd.addColorStop(.28,'rgba(255,255,255,.8)');
    grd.addColorStop(.55,'rgba(255,255,255,.28)'); grd.addColorStop(1,'rgba(255,255,255,0)');
    g.fillStyle = grd; g.fillRect(0,0,64,64);
    const t = new THREE.CanvasTexture(c); t.needsUpdate = true; return t;
  })();

  const disposables = [];
  const track = (o) => { disposables.push(o); return o; };

  /* --- core sphere (very dark, gives the points something to sit on) --- */
  const coreGeo = track(new THREE.SphereGeometry(R * 0.992, 48, 48));
  const coreMat = track(new THREE.MeshBasicMaterial({ color:0x0a1018 }));
  spin.add(new THREE.Mesh(coreGeo, coreMat));

  /* --- atmosphere rim glow (fresnel shader) --- */
  const atmoGeo = track(new THREE.SphereGeometry(R * 1.16, 48, 48));
  const atmoMat = track(new THREE.ShaderMaterial({
    transparent:true, blending:THREE.AdditiveBlending, side:THREE.BackSide, depthWrite:false,
    uniforms:{ uColor:{ value:new THREE.Color(0x2f7fd6) } },
    vertexShader:`varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader:`varying vec3 vN; uniform vec3 uColor; void main(){ float i = pow(0.62 - dot(vN, vec3(0.0,0.0,1.0)), 2.4); gl_FragColor = vec4(uColor, 1.0) * clamp(i,0.0,1.0); }`
  }));
  tilt.add(new THREE.Mesh(atmoGeo, atmoMat));

  /* --- graticule (lat/long instrument grid) --- */
  const gpts = [];
  for (let la = -60; la <= 60; la += 30){
    const rr = Math.cos(la * Math.PI/180) * R * 0.995, yy = Math.sin(la * Math.PI/180) * R * 0.995;
    for (let k = 0; k < 96; k++){
      const a0 = k/96*Math.PI*2, a1 = (k+1)/96*Math.PI*2;
      gpts.push(Math.cos(a0)*rr, yy, Math.sin(a0)*rr, Math.cos(a1)*rr, yy, Math.sin(a1)*rr);
    }
  }
  for (let lo = 0; lo < 180; lo += 30){
    for (let k = 0; k < 96; k++){
      const a0 = k/96*Math.PI*2, a1 = (k+1)/96*Math.PI*2, lr = lo*Math.PI/180;
      const P = (a) => [Math.cos(a)*Math.cos(lr)*R*0.995, Math.sin(a)*R*0.995, Math.cos(a)*Math.sin(lr)*R*0.995];
      const p0 = P(a0), p1 = P(a1); gpts.push(...p0, ...p1);
    }
  }
  const gGeo = track(new THREE.BufferGeometry());
  gGeo.setAttribute('position', new THREE.Float32BufferAttribute(gpts, 3));
  const gMat = track(new THREE.LineBasicMaterial({ color:0x2a3a4a, transparent:true, opacity:0.5 }));
  spin.add(new THREE.LineSegments(gGeo, gMat));

  /* --- land dot-field (procedural continents, no texture) --- */
  const N = 3200, lpos = [], lcol = [];
  for (let i = 0; i < N; i++){
    const y = 1 - (i/(N-1))*2, rad = Math.sqrt(1 - y*y), th = i*2.399963;
    const dir = [Math.cos(th)*rad, y, Math.sin(th)*rad];
    const land = landness(dir);
    const isLand = land > 0.34;
    if (!isLand && Math.random() > 0.16) continue;            // sparse ocean grid
    const r = R * 1.002;
    lpos.push(dir[0]*r, dir[1]*r, dir[2]*r);
    if (isLand){ const b = 0.5 + land*0.5; lcol.push(0.34*b, 0.46*b, 0.56*b); }
    else lcol.push(0.08, 0.13, 0.2);
  }
  const lGeo = track(new THREE.BufferGeometry());
  lGeo.setAttribute('position', new THREE.Float32BufferAttribute(lpos, 3));
  lGeo.setAttribute('color', new THREE.Float32BufferAttribute(lcol, 3));
  const lMat = track(new THREE.PointsMaterial({ size:0.02, map:glow, vertexColors:true, transparent:true,
    depthWrite:false, blending:THREE.AdditiveBlending, sizeAttenuation:true }));
  spin.add(new THREE.Points(lGeo, lMat));

  /* --- per-layer heat nodes --- */
  const layerObjs = {};
  function seededPoints(L){
    const pts = [];
    if (L.seeds === 'land'){
      let guard = 0;
      while (pts.length < L.density && guard < L.density * 40){
        guard++;
        const u = Math.random()*2 - 1, ph = Math.random()*Math.PI*2, rr = Math.sqrt(1 - u*u);
        const dir = [Math.cos(ph)*rr, u, Math.sin(ph)*rr];
        const land = landness(dir);
        if (land < 0.36) continue;
        const inten = clamp(0.35 + Math.abs(u)*0.7 + (Math.random()-0.5)*0.25, 0, 1); // Arctic amplification
        pts.push({ dir, inten });
      }
    } else {
      for (let s = 0; s < L.density; s++){
        const [la, lo] = L.seeds[s % L.seeds.length];
        const jl = la + (Math.random()-0.5)*16, jo = lo + (Math.random()-0.5)*22;
        const dir = ll(jl, jo);
        const inten = clamp(0.45 + Math.random()*0.55, 0, 1);
        pts.push({ dir, inten });
      }
    }
    return pts;
  }
  LAYERS.forEach(L => {
    const pts = seededPoints(L), pos = [], col = [];
    for (const p of pts){
      const r = R * 1.012;
      pos.push(p.dir[0]*r, p.dir[1]*r, p.dir[2]*r);
      const c = ramp(L.tMap(p.inten)), b = 0.55 + p.inten*0.55;
      col.push(c[0]/255*b, c[1]/255*b, c[2]/255*b);
    }
    const geo = track(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const mat = track(new THREE.PointsMaterial({ size:0.055, map:glow, vertexColors:true, transparent:true,
      depthWrite:false, blending:THREE.AdditiveBlending, sizeAttenuation:true }));
    const obj = new THREE.Points(geo, mat);
    obj.visible = false; spin.add(obj);
    // arcs: connect a few of this layer's strongest nodes
    const arcs = [];
    const strong = pts.slice().sort((a,b)=>b.inten-a.inten).slice(0, 10);
    for (let a = 0; a < 6 && strong.length > 1; a++){
      const p1 = strong[a % strong.length], p2 = strong[(a*3 + 1) % strong.length];
      if (p1 === p2) continue;
      const v1 = new THREE.Vector3(...p1.dir).multiplyScalar(R*1.01);
      const v2 = new THREE.Vector3(...p2.dir).multiplyScalar(R*1.01);
      const mid = v1.clone().add(v2).multiplyScalar(0.5).normalize().multiplyScalar(R*1.45);
      const curve = new THREE.QuadraticBezierCurve3(v1, mid, v2);
      const cp = curve.getPoints(50);
      const ag = track(new THREE.BufferGeometry().setFromPoints(cp));
      const am = track(new THREE.LineBasicMaterial({ color:new THREE.Color(L.accent), transparent:true, opacity:0.28, blending:THREE.AdditiveBlending, depthWrite:false }));
      const line = new THREE.Line(ag, am); line.visible = false; spin.add(line);
      // travelling pulse
      const sm = track(new THREE.SpriteMaterial({ map:glow, color:new THREE.Color(L.accent), transparent:true, blending:THREE.AdditiveBlending, depthWrite:false }));
      const sprite = new THREE.Sprite(sm); sprite.scale.setScalar(0.09); sprite.visible = false; spin.add(sprite);
      arcs.push({ line, sprite, curve, t:Math.random(), speed:0.14 + Math.random()*0.12 });
    }
    // expanding rings at the two strongest nodes
    const rings = [];
    for (let a = 0; a < 2 && strong.length; a++){
      const p = strong[a], n = new THREE.Vector3(...p.dir);
      const rg = track(new THREE.RingGeometry(0.045, 0.06, 40));
      const rm = track(new THREE.MeshBasicMaterial({ color:new THREE.Color(L.accent), transparent:true, opacity:0, side:THREE.DoubleSide, blending:THREE.AdditiveBlending, depthWrite:false }));
      const ring = new THREE.Mesh(rg, rm);
      ring.position.copy(n.clone().multiplyScalar(R*1.006));
      ring.lookAt(n.clone().multiplyScalar(2));
      ring.visible = false; spin.add(ring);
      rings.push({ ring, phase:a*0.5 });
    }
    layerObjs[L.id] = { obj, arcs, rings };
  });

  globeApi = {
    setLayers(list, foc){
      LAYERS.forEach(L => {
        const on = list.includes(L.id), o = layerObjs[L.id];
        o.obj.visible = on;
        o.arcs.forEach(a => { a.line.visible = on; a.sprite.visible = on; });
        o.rings.forEach(r => { r.ring.visible = on && L.id === foc; });   // rings only on focused layer to reduce noise
      });
      atmoMat.uniforms.uColor.value.set(byId[foc].accent === '#3aa0ff' ? 0x2f7fd6 : 0x2f6fb0);
    }
  };

  /* --- sizing --- */
  function resize(){
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize); ro.observe(stage); resize();

  /* --- drag to spin --- */
  let dragging = false, px = 0, py = 0, velY = 0, velX = 0;
  const onDown = (e) => { dragging = true; stage.classList.add('dragging'); px = e.clientX; py = e.clientY; canvas.setPointerCapture?.(e.pointerId); };
  const onMove = (e) => {
    if (!dragging) return;
    const dx = e.clientX - px, dy = e.clientY - py; px = e.clientX; py = e.clientY;
    velY = dx * 0.005; velX = dy * 0.005;
    spin.rotation.y += velY; tilt.rotation.x = clamp(tilt.rotation.x + velX, -0.75, 0.75);
    if (reduce) renderer.render(scene, camera);              // on-demand render when frozen
    e.preventDefault();
  };
  const onUp = () => { dragging = false; stage.classList.remove('dragging'); };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove, { passive:false });
  addEventListener('pointerup', onUp);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault(), false);

  /* --- render loop (or single frozen frame under reduced motion) --- */
  syncLayers();                                              // paints legend/metric + sets initial layers
  let raf = 0, last = performance.now();
  function frame(now){
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!dragging){
      spin.rotation.y += 0.055 * dt + velY;
      velY *= 0.94; velX *= 0.9;
      tilt.rotation.x = clamp(tilt.rotation.x + velX, -0.75, 0.75);
    }
    // arcs + rings animation (only for visible layers)
    for (const id in layerObjs){
      const o = layerObjs[id];
      if (o.obj.visible){
        for (const a of o.arcs){
          a.t = (a.t + a.speed * dt) % 1;
          a.curve.getPoint(a.t, a.sprite.position);
        }
        for (const r of o.rings){
          if (!r.ring.visible) continue;
          r.phase = (r.phase + dt * 0.55) % 1;
          const s = r.phase; r.ring.scale.setScalar(0.4 + s * 3.4);
          r.ring.material.opacity = (1 - s) * 0.6;
        }
      }
    }
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  }
  if (reduce){
    renderer.render(scene, camera);                          // frozen single frame
  } else {
    raf = requestAnimationFrame(frame);
    document.addEventListener('visibilitychange', () => {    // pause when tab hidden
      if (document.hidden){ cancelAnimationFrame(raf); raf = 0; }
      else if (!raf){ last = performance.now(); raf = requestAnimationFrame(frame); }
    });
  }

  /* --- dispose --- */
  addEventListener('pagehide', () => {
    cancelAnimationFrame(raf); ro.disconnect();
    disposables.forEach(d => d.dispose && d.dispose());
    glow.dispose(); renderer.dispose();
  }, { once:true });
}

/* first paint of legend/metric even if globe never initialised */
if (!globeApi) syncLayers();
