// node engine/render.mjs <out.mp4> [w] [h] [fps] [--dur=5.6] [--stills=t1,t2,...] [--xq=&foo=1]
// Frames are drawn by engine/main.js (three.js in headless Chrome) and piped to ffmpeg.
import http from 'http';
import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import puppeteer from 'puppeteer-core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');           // repo root (serves /, /engine, /film, /node_modules)
const args = process.argv.slice(2);
const pos = args.filter(a => !a.startsWith('--'));
const opt = Object.fromEntries(args.filter(a => a.startsWith('--')).map(a => { const [k, ...v] = a.slice(2).split('='); return [k, v.join('=')]; }));
const OUT = path.resolve(ROOT, pos[0] || 'out/video.mp4');
const W = pos[1] || '1080', H = pos[2] || '1920', FPS = +(pos[3] || 30);
const STILLS = opt.stills ? opt.stills.split(',').map(Number) : null;

const CHROME = process.env.CHROME || [
  '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/opt/google/chrome/chrome',
  '/usr/bin/chromium', '/usr/bin/chromium-browser',
  path.join(__dirname, 'chrome-headless-shell/chrome-headless-shell'),
].find(f => fs.existsSync(f));
if (!CHROME) { console.error('No Chrome found. Set CHROME=/path/to/chrome'); process.exit(1); }

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.ttf': 'font/ttf', '.otf': 'font/otf', '.png': 'image/png', '.jpg': 'image/jpeg' };

(async () => {
  const srv = http.createServer((q, r) => {
    const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(r);
  }).listen(0);
  const port = srv.address().port;
  const browser = await puppeteer.launch({
    executablePath: CHROME, headless: true,
    args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--force-device-scale-factor=1'],
    defaultViewport: { width: +W, height: +H, deviceScaleFactor: 1 },
  });
  const page = await browser.newPage();
  page.on('pageerror', e => console.log('PAGE ERROR', e.message));
  page.on('console', m => { const s = m.text(); if (!s.startsWith('[.WebGL-') && m.type() !== 'warning') console.log('console:', s); });
  page.on('requestfailed', r => console.log('FAIL', r.url()));
  const xq = opt.xq ? '&' + opt.xq.replace(/^&/, '') : '';
  const durQ = opt.dur ? `&dur=${opt.dur}` : '';
  await page.goto(`http://127.0.0.1:${port}/engine/index.html?w=${W}&h=${H}${durQ}${xq}`);
  await page.waitForFunction('window.ready === true', { timeout: 180000 });
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  if (STILLS) {
    for (const s of STILLS) {
      const d = await page.evaluate(t => window.frame(t), s);
      const f = path.join(path.dirname(OUT), `still-${s}.jpg`);
      fs.writeFileSync(f, Buffer.from(d.split(',')[1], 'base64'));
      console.log('still', f);
    }
  } else {
    const dur = await page.evaluate(() => window.DUR);
    const n = Math.round(dur * FPS), t0 = Date.now();
    const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
      '-c:v', 'libx264', '-crf', '18', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-r', String(FPS), OUT], { stdio: ['pipe', 'inherit', 'inherit'] });
    const done = new Promise(r => ff.on('close', r));
    for (let f = 0; f < n; f++) {
      const d = await page.evaluate(t => window.frame(t), f / FPS);
      if (!ff.stdin.write(Buffer.from(d.split(',')[1], 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
      if (f % 30 === 0) console.log(`\r${f}/${n} frames  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    }
    ff.stdin.end();
    const code = await done;
    if (code !== 0) { console.error('ffmpeg failed', code); process.exit(1); }
    console.log(`\n${n} frames in ${((Date.now() - t0) / 1000).toFixed(0)}s -> ${OUT}`);
  }
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
