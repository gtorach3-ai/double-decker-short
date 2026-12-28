// How a Double Decker Bus Works - helpers, textures, street scene, lights and camera.
import * as THREE from 'three';

const Q = new URLSearchParams(location.search);
const WW = +(Q.get('w') || 1080), HH = +(Q.get('h') || 1920);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const lerp = (a, b, k) => a + (b - a) * k;
const ld = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

const NOCAP = Q.get('cap') === '0';
const SCRIPT = await (await fetch('../film/script.json')).json();
const DUR = +(Q.get('dur') || SCRIPT.duration);
let LINES = [];
try { LINES = await (await fetch('../film/lines.json')).json(); } catch { LINES = []; }
const FONT = new FontFace('Anton', 'url(../film/Anton.ttf)');
try { await FONT.load(); document.fonts.add(FONT); } catch (e) { console.log('font load failed', e.message); }

// ---------- tiny helpers ----------
const rng = seed => { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
function canvasTex(w, h, draw, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace;
  if (rx !== 1 || ry !== 1) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); }
  return t;
}
function noiseTex(cols, seed, n = 16, rx = 1, ry = 1) {
  return canvasTex(n, n, g => { const r = rng(seed); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { g.fillStyle = cols[Math.floor(r() * cols.length)]; g.fillRect(i, j, 1, 1); } }, rx, ry);
}
const lam = (tex, extra = {}) => new THREE.MeshLambertMaterial({ map: tex, ...extra });
const basic = (color, extra = {}) => new THREE.MeshBasicMaterial({ color, ...extra });

// ---------- textures ----------
const T = {
  bodyRed: noiseTex(['#c9271d', '#bd211a', '#d42f22', '#b01e17'], 1),
  roof: noiseTex(['#b9221a', '#ad1d16', '#c4281e'], 2),
  cream: noiseTex(['#f3e6c6', '#ead9b4', '#f8eed6'], 3),
  seat: canvasTex(16, 16, g => {
    g.fillStyle = '#2c4a86'; g.fillRect(0, 0, 16, 16);
    for (let j = 1; j < 16; j += 4) for (let i = 1; i < 16; i += 4) { g.fillStyle = '#7f5fb0'; g.fillRect(i, j, 2, 2); g.fillStyle = '#3f7fb8'; g.fillRect(i + 2, j + 2, 1, 1); }
  }),
  floor: noiseTex(['#6b7076', '#62676d', '#74797f', '#5c6167'], 5),
  metal: noiseTex(['#3a4048', '#333941', '#454b54'], 6),
  frame: noiseTex(['#333941', '#2c323a', '#3d444d'], 7),
  chrome: noiseTex(['#c9d1d9', '#b6bfc8', '#dde4ea'], 8),
  tire: canvasTex(16, 16, g => { g.fillStyle = '#16181c'; g.fillRect(0, 0, 16, 16); g.fillStyle = '#23272e'; for (let i = 0; i < 16; i += 4) g.fillRect(i, 0, 1, 16); }),
  engine: noiseTex(['#b5331f', '#9e2a18', '#c93a24', '#8f2414'], 9),
  tank: noiseTex(['#7b8894', '#6c7884', '#8a96a2'], 10),
  fuel: noiseTex(['#3d6a8f', '#345c7e', '#48789e'], 11),
  gear: noiseTex(['#4a5a6e', '#3f4d5f', '#56687e'], 12),
  yellow: noiseTex(['#e9b62c', '#dba61f', '#f2c544'], 13),
  stair: noiseTex(['#8a9099', '#7d838c', '#969ca5'], 14),
  road: noiseTex(['#3b3e44', '#36393e', '#42454b', '#313439'], 15, 16, 30, 2),
  pave: noiseTex(['#b8b3a8', '#aca79c', '#c6c1b6'], 16),
  grass: noiseTex(['#5f9a44', '#6aa84e', '#548c3b', '#74b258'], 17, 16, 50, 50),
  dark: noiseTex(['#1e2228', '#181b20'], 18),
  glass: new THREE.MeshLambertMaterial({ color: 0xa8def5, transparent: true, opacity: 0.42, depthWrite: false }),
  dest: canvasTex(256, 48, (g, w, h) => {
    g.fillStyle = '#111214'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffb52e'; g.font = 'bold 34px Arial, sans-serif'; g.textBaseline = 'middle';
    g.fillText('24  TOWN CENTRE', 8, h / 2 + 2);
  }),
  busStop: canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#c9271d'; g.lineWidth = 12; g.beginPath(); g.arc(w / 2, 52, 40, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#141414'; g.fillRect(w / 2 - 34, 38, 68, 26);
    g.fillStyle = '#f4f1ea'; g.fillRect(w / 2 - 28, 43, 22, 14);
    g.fillStyle = '#c9271d'; g.fillRect(w / 2, 43, 28, 14);
    g.fillStyle = '#141414'; g.font = 'bold 22px Arial, sans-serif'; g.textAlign = 'center'; g.fillText('BUS STOP', w / 2, 116);
  }),
};

// ---------- renderer / scene ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(WW, HH);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
scene.background = canvasTex(8, 256, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0.0, '#1b66c4'); gr.addColorStop(0.45, '#5aa8ee'); gr.addColorStop(0.78, '#b7ddf8'); gr.addColorStop(1.0, '#e6f3fd');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
});
scene.fog = new THREE.Fog(0xcfe6f8, 42, 130);
const cam = new THREE.PerspectiveCamera(40, WW / HH, 0.08, 300);
function look(p, tgt, fov) { cam.position.set(p[0], p[1], p[2]); cam.fov = fov; cam.updateProjectionMatrix(); cam.lookAt(tgt[0], tgt[1], tgt[2]); }

scene.add(new THREE.HemisphereLight(0xdcecff, 0x87806f, 1.15));
const sun = new THREE.DirectionalLight(0xfff0d2, 2.4);
sun.position.set(11, 17, 10); sun.target.position.set(0, 1.5, 0); scene.add(sun.target);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -8, near: 1, far: 55 });
sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03; sun.shadow.radius = 2.5;
scene.add(sun);

// ---------- helpers for meshes ----------
const world = new THREE.Group(); scene.add(world);
function box(w, h, d, mat, x, y, z, ry = 0, parent = world) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
function cyl(r, h, mat, x, y, z, axis = 'y', parent = world, seg = 14) {
  const g = new THREE.CylinderGeometry(r, r, h, seg);
  if (axis === 'x') g.rotateZ(Math.PI / 2); else if (axis === 'z') g.rotateX(Math.PI / 2);
  const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}

// ---------- street ----------
const M = {
  road: lam(T.road), pave: lam(T.pave), grass: lam(T.grass), metal: lam(T.metal), cream: lam(T.cream),
  lampRed: lam(T.bodyRed), dark: lam(T.dark), glass: T.glass,
  lampGlow: basic(0xfff6d8), dash: basic(0xf0c23a), sign: basic(0xffffff, { map: T.busStop }),
};
{
  const g = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), M.grass);
  g.rotation.x = -Math.PI / 2; g.position.y = -0.02; g.receiveShadow = true; world.add(g);
  const rd = new THREE.Mesh(new THREE.PlaneGeometry(220, 8.4), M.road);
  rd.rotation.x = -Math.PI / 2; rd.position.y = 0.01; rd.receiveShadow = true; world.add(rd);
  for (const z of [-6.2, 6.2]) {
    const sw = box(220, 0.16, 4.0, M.pave, 0, 0.08, z); sw.castShadow = false;
    box(220, 0.2, 0.22, M.cream, 0, 0.09, z + (z > 0 ? -2.05 : 2.05));
  }
  // road dashes + lamp posts + bus stop sign that scroll with the drive
  // (kept in groups the shots move, so the bus looks like it is driving)
  const movers = new THREE.Group(); world.add(movers); world.userData.movers = movers;
  for (let k = 0; k < 36; k++) { const d = box(1.7, 0.02, 0.16, M.dash, -64 + 4 * k, 0.035, 0, 0, movers); d.castShadow = false; }
  const lamps = new THREE.Group(); world.add(lamps); world.userData.lamps = lamps;
  for (let k = 0; k < 12; k++) {
    const x = -60 + 12 * k, z = -5.3;
    box(0.16, 5.0, 0.16, M.lampRed, x, 2.5, z, 0, lamps);
    box(0.7, 0.16, 0.34, M.lampRed, x + 0.32, 5.05, z, 0, lamps);
    box(0.36, 0.1, 0.26, M.lampGlow, x + 0.5, 4.95, z, 0, lamps);
    box(0.5, 0.2, 0.5, M.metal, x, 0.26, z, 0, lamps);
  }
  // one bus stop sign on the far pavement (scrolls with the lamps)
  const sx = 9.0, sz = -5.1;
  box(0.1, 3.1, 0.1, M.metal, sx, 1.75, sz, 0, lamps);
  const sg = box(0.62, 0.62, 0.08, M.sign, sx, 3.0, sz + 0.08, 0, lamps); sg.castShadow = false;
  // far skyline: simple blocky buildings with pixel windows
  const cols = [['#b5654a', '#f6e7b8'], ['#8c9aa8', '#e8f2ff'], ['#d8c7a8', '#5a6b7a'], ['#7d8b6a', '#f2e6b0'], ['#c9a06a', '#f8f0d8'], ['#9a7a92', '#f4e2c6']];
  const spec = [[-44, 9, 9], [-33, 11, 12], [-21, 8, 8], [-11, 10, 14], [1, 9, 10], [12, 10, 13], [24, 8, 9], [35, 11, 12], [46, 9, 8]];
  spec.forEach(([x, w, h], i) => {
    const [c1, c2] = cols[i % cols.length];
    const tex = canvasTex(32, 32, (g) => {
      g.fillStyle = c1; g.fillRect(0, 0, 32, 32);
      const r = rng(100 + i);
      for (let yy = 3; yy < 29; yy += 6) for (let xx = 3; xx < 29; xx += 6) {
        g.fillStyle = r() < 0.72 ? c2 : '#40506a'; g.fillRect(xx, yy, 4, 4);
        g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(xx, yy, 4, 1);
      }
    }, Math.max(1, Math.round(w / 3)), Math.max(1, Math.round(h / 4)));
    const b = box(w, h, 8, lam(tex), x, h / 2, -19); b.castShadow = false;
  });
  // clouds
  const cm = basic(0xffffff);
  for (const [x, y, z, s] of [[-24, 17, -38, 5], [-6, 21, -46, 6], [14, 16, -36, 4.5], [30, 20, -44, 5.5], [44, 15, -40, 4]]) {
    const cg = new THREE.Group(); cg.position.set(x, y, z); world.add(cg);
    box(2.2 * s, 0.5 * s, 1.0 * s, cm, 0, 0, 0, 0, cg).castShadow = false;
    box(1.3 * s, 0.45 * s, 0.9 * s, cm, 0.3 * s, 0.3 * s, 0, 0, cg).castShadow = false;
    box(1.0 * s, 0.35 * s, 0.8 * s, cm, -0.5 * s, 0.22 * s, 0.05, 0, cg).castShadow = false;
  }
}

const WORLD = () => world.userData;
export { THREE, Q, NOCAP, WW, HH, clamp, ease, lerp, ld, rng, canvasTex, lam, basic, noiseTex, SCRIPT, DUR, LINES, renderer, scene, sun, cam, look, world, WORLD, M, box, cyl, T };
