// The double-decker bus model, built from boxes and cylinders with pixel textures.
// Parts live in groups so shots can hide the near side / roof for cutaway views and highlight parts.
import { THREE, T, lam, box, cyl, scene, noiseTex } from './base.js';
const noiseTex2 = (cols, seed) => noiseTex(cols, seed);

export const bus = new THREE.Group(); scene.add(bus);
export const G = {};
{
  const add = (g, m) => { g.add(m); return m; };
  for (const name of ['shell', 'roof', 'right', 'interior', 'frame', 'mech', 'wheels']) { const g = new THREE.Group(); g.name = name; bus.add(g); G[name] = g; }
  // ---- materials ----
  const Mb = lam(T.bodyRed), Mc = lam(T.cream), Mroof = lam(T.roof);
  const Mmetal = lam(T.metal), Mchrome = lam(T.chrome), Mframe = lam(T.frame), Mengine = lam(T.engine);
  const Mtank = lam(T.tank), Mfuel = lam(T.fuel), Mgear = lam(T.gear), Myellow = lam(T.yellow);
  const Mseat = lam(T.seat), Mfloor = lam(T.floor), Mdark = lam(T.dark), Mtire = lam(T.tire), Mstair = lam(T.stair);
  const Mglass = T.glass;

  // ---------- side walls ----------
  const pillars = [-4.4, -3.14, -1.88, -0.62, 0.64, 1.9, 3.16, 4.36];
  function sideWall(parent, z, sgn) {
    box(9.2, 0.72, 0.07, Mb, 0, 1.15, z, 0, parent);                 // lower skirt 0.79..1.51
    box(9.2, 0.62, 0.03, Mglass, 0, 1.82, z, 0, parent).castShadow = false;
    for (const x of pillars) box(0.16, 0.62, 0.075, Mb, x, 1.82, z, 0, parent);
    box(9.2, 0.1, 0.03, Mc, 0, 1.12, z + sgn * 0.055, 0, parent);     // cream stripe
    box(9.2, 0.2, 0.07, Mc, 0, 2.27, z, 0, parent);                   // cream band between decks
    box(9.2, 0.2, 0.07, Mb, 0, 2.47, z, 0, parent);                   // upper skirt 2.37..2.57
    box(9.2, 0.86, 0.03, Mglass, 0, 3.02, z, 0, parent).castShadow = false;
    for (const x of pillars) box(0.16, 0.86, 0.075, Mb, x, 3.02, z, 0, parent);
    box(9.2, 0.46, 0.07, Mb, 0, 3.68, z, 0, parent);                  // upper band 3.45..3.91
  }
  sideWall(G.shell, -1.25, -1);
  sideWall(G.right, 1.25, 1);
  // front door on the near side
  box(0.66, 1.44, 0.03, Mglass, 4.0, 1.56, 1.288, 0, G.right).castShadow = false;
  box(0.1, 1.54, 0.06, Mdark, 3.66, 1.55, 1.27, 0, G.right);
  box(0.1, 1.54, 0.06, Mdark, 4.34, 1.55, 1.27, 0, G.right);
  box(0.76, 0.1, 0.06, Mdark, 4.0, 2.31, 1.27, 0, G.right);
  box(0.76, 0.08, 0.06, Mdark, 4.0, 0.81, 1.27, 0, G.right);
  box(0.06, 1.44, 0.06, Mdark, 4.0, 1.56, 1.27, 0, G.right);
  // ---------- roof ----------
  box(9.26, 0.2, 2.6, Mroof, 0, 4.01, 0, 0, G.roof);
  box(9.3, 0.07, 2.64, Mc, 0, 3.93, 0, 0, G.roof);
  // ---------- front ----------
  box(0.08, 0.72, 2.5, Mb, 4.58, 1.15, 0, 0, G.shell);
  box(0.035, 0.62, 2.3, Mglass, 4.61, 1.82, 0, 0, G.shell).castShadow = false;
  for (const z of [-1.17, 1.17]) box(0.09, 0.62, 0.16, Mb, 4.59, 1.82, z, 0, G.shell);
  box(0.08, 0.2, 2.5, Mc, 4.58, 2.27, 0, 0, G.shell);
  box(0.035, 0.86, 2.3, Mglass, 4.61, 3.02, 0, 0, G.shell).castShadow = false;
  for (const z of [-1.17, 1.17]) box(0.09, 0.86, 0.16, Mb, 4.59, 3.02, z, 0, G.shell);
  box(0.08, 0.46, 2.5, Mb, 4.58, 3.68, 0, 0, G.shell);
  for (const z of [-0.82, 0.82]) box(0.06, 0.2, 0.3, new THREE.MeshBasicMaterial({ color: 0xfff3cf }), 4.64, 0.99, z, 0, G.shell).castShadow = false;
  box(0.06, 0.26, 0.7, Mdark, 4.63, 1.05, 0, 0, G.shell);
  box(0.16, 0.34, 2.5, Mmetal, 4.58, 0.62, 0, 0, G.shell);
  box(0.05, 0.3, 1.5, new THREE.MeshBasicMaterial({ map: T.dest }), 4.635, 3.68, 0, 0, G.shell).castShadow = false;
  // ---------- rear ----------
  box(0.08, 0.72, 2.5, Mb, -4.58, 1.15, 0, 0, G.shell);
  box(0.035, 0.62, 2.3, Mglass, -4.61, 1.82, 0, 0, G.shell).castShadow = false;
  for (const z of [-1.17, 1.17]) box(0.09, 0.62, 0.16, Mb, -4.59, 1.82, z, 0, G.shell);
  box(0.08, 0.2, 2.5, Mc, -4.58, 2.27, 0, 0, G.shell);
  box(0.08, 0.2, 2.5, Mb, -4.58, 2.47, 0, 0, G.shell);
  box(0.035, 0.86, 2.3, Mglass, -4.61, 3.02, 0, 0, G.shell).castShadow = false;
  for (const z of [-1.17, 1.17]) box(0.09, 0.86, 0.16, Mb, -4.59, 3.02, z, 0, G.shell);
  box(0.08, 0.46, 2.5, Mb, -4.58, 3.68, 0, 0, G.shell);
  for (const z of [-0.95, 0.95]) box(0.06, 0.2, 0.2, new THREE.MeshBasicMaterial({ color: 0xe8301e }), -4.64, 1.05, z, 0, G.shell).castShadow = false;
  box(0.14, 0.16, 2.5, Mmetal, -4.58, 0.38, 0, 0, G.shell);

  // ---------- frame (chassis rails and cross members) ----------
  for (const z of [-0.72, 0.72]) box(9.3, 0.16, 0.14, Mframe, 0, 0.6, z, 0, G.frame);
  for (const x of [-4.45, -3.3, -2.1, -0.8, 0.5, 1.8, 3.0, 4.2]) box(0.14, 0.14, 1.58, Mframe, x, 0.6, 0, 0, G.frame);

  // ---------- interior: floors, stairs, seats, driver ----------
  box(7.9, 0.14, 2.42, Mfloor, 0.6, 0.72, 0, 0, G.interior);        // lower floor, top at 0.79
  box(6.46, 0.12, 2.42, Mfloor, -1.33, 2.42, 0, 0, G.interior);     // top deck floor (rear part)
  box(1.11, 0.12, 2.42, Mfloor, 4.0, 2.42, 0, 0, G.interior);       // top deck floor (front part)
  box(1.55, 0.12, 1.56, Mfloor, 2.675, 2.42, 0.43, 0, G.interior);  // top deck floor (beside the stairwell)
  // stairs: 9 steps up to the top deck
  for (let i = 0; i < 9; i++) {
    const sx = 3.27 - i * 0.16, top = 0.79 + (i + 1) * 0.188;
    box(0.25, 0.06, 0.72, Mstair, sx, top - 0.03, -0.8, 0, G.interior);
    box(0.05, 0.065, 0.72, Myellow, sx + 0.105, top - 0.03, -0.8, 0, G.interior);
  }
  box(0.08, 1.7, 0.1, Mdark, 3.36, 1.64, -0.4, 0, G.interior);      // stair posts
  box(0.08, 0.95, 0.1, Mdark, 1.92, 2.95, -0.4, 0, G.interior);
  const rail = box(2.24, 0.07, 0.07, Myellow, 2.64, 2.62, -0.4, 0, G.interior); rail.rotation.z = 0.865;
  // seats
  function seat(parent, x, baseY, z, w = 0.46) {
    box(0.46, 0.3, 0.38, Mdark, x, baseY + 0.15, z, 0, parent);
    box(w, 0.13, 0.46, Mseat, x, baseY + 0.36, z, 0, parent);
    box(0.13, 0.62, 0.46, Mseat, x - 0.26, baseY + 0.72, z, 0, parent);
    box(0.1, 0.16, 0.34, Mseat, x - 0.27, baseY + 1.1, z, 0, parent);
  }
  for (const x of [-2.6, -1.6, -0.6, 0.4, 1.4]) for (const z of [-0.58, 0.58]) seat(G.interior, x, 0.79, z);
  for (const x of [-3.6, -2.6, -1.6, -0.6, 0.4, 1.4]) for (const z of [-0.58, 0.58]) seat(G.interior, x, 2.48, z);
  seat(G.interior, 2.6, 2.48, 0.58);
  // driver seat, steering wheel, dashboard
  box(0.42, 0.34, 0.42, Mdark, 3.86, 0.96, 0.45, 0, G.interior);
  box(0.42, 0.13, 0.44, Mseat, 3.86, 1.16, 0.45, 0, G.interior);
  box(0.13, 0.58, 0.44, Mseat, 3.62, 1.5, 0.45, 0, G.interior);
  box(0.18, 0.34, 2.3, Mdark, 4.42, 1.2, 0, 0, G.interior);
  const sw = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.035, 8, 18), Mdark);
  sw.position.set(4.12, 1.5, 0.45); sw.rotation.set(0, 1.12, 0); G.interior.add(sw);
  cyl(0.04, 0.4, Mmetal, 4.26, 1.38, 0.45, 'x', G.interior, 8);
  // blocky driver: navy uniform, cap, hands on the wheel
  const Mskin = lam(noiseTex2(['#e0a578', '#d59a6c', '#e8b086'], 21)), Mnavy = lam(noiseTex2(['#1f2d52', '#1a2748', '#263660'], 22));
  box(0.42, 0.56, 0.38, Mnavy, 3.88, 1.52, 0.45, 0, G.interior);
  box(0.32, 0.32, 0.3, Mskin, 3.92, 1.96, 0.45, 0, G.interior);
  box(0.36, 0.12, 0.34, Mnavy, 3.92, 2.13, 0.45, 0, G.interior);
  box(0.16, 0.05, 0.30, Mnavy, 4.12, 2.1, 0.45, 0, G.interior);
  for (const z of [0.28, 0.62]) {
    const arm = box(0.4, 0.12, 0.12, Mnavy, 4.0, 1.6, z, 0, G.interior); arm.rotation.z = -0.38;
    box(0.13, 0.15, 0.13, Mskin, 4.16, 1.52, z + (z < 0.45 ? 0.04 : -0.04), 0, G.interior);
  }

  // ---------- mechanical parts ----------
  // engine (rear): block, yellow valve cover, 4 cylinders with moving pistons
  box(0.9, 0.66, 0.9, Mengine, -3.9, 0.42, 0, 0, G.mech);
  box(0.7, 0.16, 0.7, Mdark, -3.9, 0.08, 0, 0, G.mech);
  box(0.9, 0.12, 0.72, Myellow, -3.9, 0.81, 0, 0, G.mech);
  const pistons = [];
  [-4.2, -4.0, -3.8, -3.6].forEach((x, i) => {
    box(0.16, 0.16, 0.18, Mdark, x, 0.95, 0, 0, G.mech);
    const p = box(0.095, 0.32, 0.095, new THREE.MeshBasicMaterial({ color: 0xd2d9e2 }), x, 1.19, 0, 0, G.mech); p.userData.y0 = 1.19; p.userData.i = i; pistons.push(p);
  });
  cyl(0.27, 0.1, Mmetal, -3.4, 0.45, 0, 'x', G.mech);               // flywheel
  box(0.56, 0.5, 0.62, Mgear, -3.0, 0.42, 0, 0, G.mech);            // gearbox
  // driveshaft with a visible stripe so the spin shows
  const shaft = new THREE.Group(); shaft.position.set(-2.42, 0.44, 0); G.mech.add(shaft);
  cyl(0.075, 0.62, Mchrome, 0, 0, 0, 'x', shaft, 10);
  box(0.62, 0.05, 0.05, Mdark, 0, 0.075, 0, 0, shaft);
  const diff = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), Mmetal); diff.position.set(-2.1, 0.5, 0); diff.castShadow = true; G.mech.add(diff);
  cyl(0.075, 2.0, Mmetal, -2.1, 0.55, 0, 'z', G.mech);              // rear axle
  cyl(0.07, 2.0, Mmetal, 3.0, 0.55, 0, 'z', G.mech);                // front axle
  // air tanks + fuel tank
  for (const z of [-0.38, 0.38]) { cyl(0.17, 0.95, Mtank, 0.45, 0.4, z, 'x', G.mech); for (const x of [0.12, 0.78]) box(0.06, 0.38, 0.38, Mdark, x, 0.4, z, 0, G.mech); }
  box(1.15, 0.5, 0.55, Mfuel, 2.05, 0.4, 0.52, 0, G.mech);
  for (const x of [1.65, 2.45]) box(0.06, 0.54, 0.59, Mc, x, 0.4, 0.52, 0, G.mech);
  cyl(0.07, 0.1, Mmetal, 2.5, 0.7, 0.6, 'y', G.mech, 10);
  // exhaust
  cyl(0.055, 0.7, Mdark, -4.5, 0.3, -0.8, 'x', G.mech, 8);
  box(0.5, 0.2, 0.22, Mmetal, -3.8, 0.28, -0.82, 0, G.mech);
  // brake discs (glow red in the brake shot)
  const brakeDiscs = [];
  for (const ax of [3.0, -2.1]) for (const z of [-1.44, 1.44]) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.05, 18), new THREE.MeshBasicMaterial({ color: 0xff4a1e, transparent: true, opacity: 0.9 }));
    m.geometry.rotateX(Math.PI / 2); m.position.set(ax, 0.55, z); m.visible = false; G.mech.add(m); brakeDiscs.push(m);
  }
  // wheels
  const tireGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.36, 18); tireGeo.rotateX(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.38, 14); hubGeo.rotateX(Math.PI / 2);
  const capGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.4, 10); capGeo.rotateX(Math.PI / 2);
  const wheels = [];
  for (const ax of [3.0, -2.1]) for (const z of [-1.22, 1.22]) {
    const w = new THREE.Group(); w.position.set(ax, 0.55, z); G.wheels.add(w);
    const t = new THREE.Mesh(tireGeo, Mtire); t.castShadow = true; w.add(t);
    w.add(new THREE.Mesh(hubGeo, Mchrome)); w.add(new THREE.Mesh(capGeo, Mmetal));
    for (let k = 0; k < 5; k++) { const a = k * Math.PI * 2 / 5; const h = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.42), Mdark); h.position.set(0.19 * Math.cos(a), 0.19 * Math.sin(a), 0); w.add(h); }
    wheels.push(w);
  }
  // exhaust smoke puffs
  const smokes = [];
  for (let i = 0; i < 7; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshBasicMaterial({ color: 0xe6eaee, transparent: true, opacity: 0.5, depthWrite: false }));
    m.visible = false; bus.add(m); smokes.push(m);
  }
  // ---------- state + API ----------
  const HLMATS = { frame: Mframe, engine: Mengine, fuel: Mfuel, tank: Mtank, gear: Mgear };
  const HLCOL = { frame: 0xffb62e, engine: 0xff5a1a, fuel: 0xffb62e, tank: 0x2f9bff, gear: 0xffb62e };
  const ST = { spin: 0, piston: 0, smoke: 0, hl: null, brake: 0 };

  function setView(v) {
    G.shell.visible = !!v.shell; G.roof.visible = !!(v.roof ?? v.shell); G.right.visible = !!(v.right ?? v.shell);
    G.interior.visible = !!v.interior; G.frame.visible = !!v.frame; G.mech.visible = !!v.mech; G.wheels.visible = v.wheels !== false;
  }
  function setWheel(i, v) { wheels[i].visible = v; }
  function resetBus() { ST.spin = 0; ST.piston = 0; ST.smoke = 0; ST.hl = null; ST.brake = 0; for (const w of wheels) w.visible = true; }
  function updateBus(t) {
    for (const w of wheels) w.rotation.z = ST.spin;
    shaft.rotation.x = ST.spin * 2.8;
    for (const p of pistons) p.position.y = p.userData.y0 + ST.piston * (0.085 * Math.sin(t * 30 + p.userData.i * Math.PI / 2) + 0.085);
    const k = ST.hl ? 0.42 + 0.24 * Math.sin(t * 7) : 0;
    for (const key in HLMATS) {
      const m = HLMATS[key];
      if (ST.hl === key) { m.emissive.setHex(HLCOL[key]); m.emissiveIntensity = k; }
      else { m.emissive.setHex(0x000000); m.emissiveIntensity = 0; }
    }
    for (const b of brakeDiscs) { b.visible = ST.brake > 0.01; b.material.opacity = Math.min(1, 0.55 + 0.45 * ST.brake); b.scale.setScalar(0.92 + 0.16 * ST.brake); }
    for (let i = 0; i < smokes.length; i++) {
      const s = smokes[i]; const ph = ((t * 0.85 + i / smokes.length) % 1);
      s.visible = ST.smoke > 0.01;
      s.position.set(-4.9 - ph * 0.9, 0.55 + ph * 1.8, -0.8 + Math.sin(i * 2.1 + ph * 4) * 0.18);
      s.scale.setScalar(ST.smoke * (0.45 + 1.5 * ph));
      s.material.opacity = ST.smoke * 0.6 * Math.sin(Math.PI * ph);
    }
  }
  Object.assign(G, { ST, setView, setWheel, resetBus, updateBus });
}
export const ST = G.ST, setView = G.setView, setWheel = G.setWheel, resetBus = G.resetBus, updateBus = G.updateBus;
