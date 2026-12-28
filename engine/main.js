// Overlay (vignette, captions, part labels, title card) and window.frame(t).
import { THREE, NOCAP, SCRIPT, LINES, WW, HH, DUR, clamp, ease, renderer, scene, cam } from './base.js';
import { resetBus, updateBus } from './bus.js';
import { SHOTS } from './shots.js';

const out = document.createElement('canvas'); out.width = WW; out.height = HH;
const ctx = out.getContext('2d');
const vig = (() => {
  const c = document.createElement('canvas'); c.width = WW; c.height = HH; const g = c.getContext('2d');
  const R = Math.hypot(WW, HH) * 0.62;
  const gr = g.createRadialGradient(WW / 2, HH * 0.46, WW * 0.5, WW / 2, HH * 0.46, R);
  gr.addColorStop(0, 'rgba(8,16,32,0)'); gr.addColorStop(0.7, 'rgba(8,16,32,0.08)'); gr.addColorStop(1, 'rgba(8,14,28,0.34)');
  g.fillStyle = gr; g.fillRect(0, 0, WW, HH); return c;
})();
const CAPS = { size: Math.round(WW * 0.086), maxW: WW * 0.86 };
const S = WW / 1080;

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r); ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h); ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r); ctx.arcTo(x, y, x + r, y, r); ctx.closePath();
}

function drawCaptions(t) {
  const line = LINES.find(l => t >= l.start - 0.08 && t <= l.end + 0.16);
  if (!line) return;
  const size = CAPS.size;
  ctx.font = `${size}px Anton, Impact, sans-serif`;
  ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
  let cur = 0; line.words.forEach((w, i) => { if (t >= w.start - 0.02) cur = i; });
  const rows = []; let row = [], rowW = 0;
  for (const w of line.words) {
    const wd = ctx.measureText(w.w + ' ').width;
    if (row.length && rowW + wd > CAPS.maxW) { rows.push(row); row = []; rowW = 0; }
    row.push({ ...w, wd }); rowW += wd;
  }
  if (row.length) rows.push(row);
  const lh = size * 1.06;
  const y0 = HH * 0.82 - (rows.length - 1) * lh;
  let idx = -1;
  rows.forEach((r, ri) => {
    const total = r.reduce((a, w) => a + w.wd, 0);
    let x = WW / 2 - total / 2;
    for (const w of r) {
      idx++;
      const hot = idx === cur;
      ctx.save();
      ctx.translate(x + w.wd / 2, y0 + ri * lh);
      ctx.textAlign = 'center';
      if (hot) ctx.scale(1.06, 1.06);
      ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = size * 0.12; ctx.shadowOffsetY = size * 0.06;
      ctx.strokeStyle = '#12161c'; ctx.lineWidth = size * 0.16; ctx.strokeText(w.w, 0, 0);
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = hot ? '#ffd75e' : '#ffffff'; ctx.fillText(w.w, 0, 0);
      ctx.restore();
      x += w.wd;
    }
  });
}

function drawLabels(t, sh) {
  const Ls = sh.labels; if (!Ls) return;
  const lt0 = sh.t0 + 0.3, lt1 = sh.t1 - 0.15;
  const a = Math.min(ease(clamp((t - lt0 + 0.2) / 0.25)), ease(clamp((lt1 + 0.2 - t) / 0.25)));
  if (a <= 0.01) return;
  const size = Math.round(46 * S);
  for (const L of Ls) {
    const v = new THREE.Vector3(L.p[0], L.p[1], L.p[2]).project(cam);
    if (v.z > 1) continue;
    const ax = (v.x * 0.5 + 0.5) * WW, ay = (-v.y * 0.5 + 0.5) * HH;
    ctx.save(); ctx.globalAlpha = a;
    ctx.font = `${size}px Anton, Impact, sans-serif`;
    const tw = ctx.measureText(L.x).width;
    const padX = 28 * S, hh = size * 1.56;
    let bx = ax + (L.off ? L.off[0] * S : 0), by = ay + (L.off ? L.off[1] * S : -150 * S);
    bx = Math.max(padX + tw / 2 + 12 * S, Math.min(WW - padX - tw / 2 - 12 * S, bx));
    by = Math.max(hh / 2 + 24 * S, Math.min(HH * 0.685, by));
    const w = tw + padX * 2, x0 = bx - w / 2, y0 = by - hh / 2;
    // leader line from the part to the label
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(18,20,26,0.92)'; ctx.lineWidth = 10 * S;
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    ctx.strokeStyle = '#ffd75e'; ctx.lineWidth = 5 * S; ctx.stroke();
    ctx.beginPath(); ctx.arc(ax, ay, 11 * S, 0, Math.PI * 2); ctx.fillStyle = '#ffd75e'; ctx.fill();
    ctx.lineWidth = 4.5 * S; ctx.strokeStyle = '#12141a'; ctx.stroke();
    // pill
    roundRect(x0, y0, w, hh, hh / 2); ctx.fillStyle = '#ffd75e'; ctx.fill();
    ctx.lineWidth = 5 * S; ctx.strokeStyle = '#12141a'; ctx.stroke();
    ctx.fillStyle = '#12141a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(L.x, bx, by + size * 0.05);
    ctx.restore();
  }
}

function drawCard(t) {
  const c = SCRIPT.card; if (!c || t < c.t0) return;
  const a = ease(clamp((t - c.t0) / 0.4));
  if (a <= 0) return;
  const size = Math.round(WW * 0.148);
  ctx.save();
  ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `${size}px Anton, Impact, sans-serif`;
  ctx.lineJoin = 'round'; ctx.strokeStyle = '#12161c'; ctx.lineWidth = size * 0.12;
  c.lines.forEach((ln, i) => {
    const y = HH * 0.105 + i * size * 0.98 + (1 - a) * size * 0.2;
    ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = size * 0.16; ctx.shadowOffsetY = size * 0.06;
    ctx.strokeText(ln, WW / 2, y);
    ctx.shadowColor = 'transparent';
    const gr = ctx.createLinearGradient(0, y - size * 0.5, 0, y + size * 0.5);
    gr.addColorStop(0, '#fff7dc'); gr.addColorStop(0.5, '#ffd166'); gr.addColorStop(1, '#f2a72e');
    ctx.fillStyle = gr; ctx.fillText(ln, WW / 2, y);
  });
  ctx.restore();
}

function composite(t, sh) {
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  ctx.drawImage(renderer.domElement, 0, 0, WW, HH);
  ctx.drawImage(vig, 0, 0);
  if (!NOCAP) { drawLabels(t, sh); drawCaptions(t); drawCard(t); }
}

function frame(t) {
  t = Math.max(0, Math.min(DUR - 0.0001, t));
  resetBus();
  let sh = SHOTS[SHOTS.length - 1];
  for (const s of SHOTS) if (t >= s.t0 && t < s.t1) { sh = s; break; }
  const u = clamp((t - sh.t0) / (sh.t1 - sh.t0));
  sh.fn(t, u, sh);
  updateBus(t);
  renderer.render(scene, cam);
  composite(t, sh);
  return out.toDataURL('image/jpeg', 0.93);
}
window.frame = frame; window.DUR = DUR;
frame(0);
window.ready = true;
