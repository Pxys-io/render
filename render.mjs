// Renders a range of frames of THE SECOND MOON at 1080x1920.
// Env: START (inclusive, default 0), END (exclusive, default 569), FPS (default 24), OUT (default frames)
import puppeteer from 'puppeteer';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { writePng } from './tools/pngwrite.mjs';

const ROOT = process.cwd();
const START = Number(process.env.START ?? 0);
const END = Number(process.env.END ?? 3072);
const FPS = Number(process.env.FPS ?? 24);
const OUT = path.resolve(ROOT, process.env.OUT ?? 'frames');
const PAGE = process.env.PAGE ?? 'index.html';   // the film's page, not a fixed one
const POST = process.env.POST ?? '1';
const AA = process.env.AA ?? '1';
const BUDGET = Number(process.env.BUDGET ?? 0);   // seconds of rendering; stop cleanly before the call is killed
const SCALE = Number(process.env.SCALE ?? 1);   // preview passes render small; a delivered film is 1
const W = Math.round(1080 * SCALE), H = Math.round(1920 * SCALE);

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.gltf': 'model/gltf+json', '.bin': 'application/octet-stream', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.glb': 'model/gltf-binary' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  fs.readFile(p, (e, b) => {
    if (e) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
    res.end(b);
  });
});
await new Promise(r => server.listen(Number(process.env.PORT ?? 8099), r));

fs.mkdirSync(OUT, { recursive: true });

const browser = await puppeteer.launch({
  headless: 'new',
  args: ['--no-sandbox', '--disable-setuid-sandbox', '--use-gl=angle', '--use-angle=swiftshader',
         '--enable-unsafe-swiftshader', '--disable-dev-shm-usage', '--hide-scrollbars']
});
const page = await browser.newPage();
await page.setCacheEnabled(false);
await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
page.on('pageerror', e => console.error('PAGE ERROR:', e.message));
await page.setCacheEnabled(false);
// THE PAGE'S OWN SCALE, NOT A HARDCODED 1. A 1080x1920 canvas behind a half-size viewport still
// shades 2 Mpixel per frame, so a preview pass measured 12 s a frame at SCALE=1 and 12 s at SCALE=0.5:
// the viewport was smaller and the canvas was not. SCALE now reaches the page.
await page.goto(`http://127.0.0.1:${Number(process.env.PORT ?? 8099)}/${PAGE}?scale=${SCALE}&post=${POST}&aa=${AA}&strict=${process.env.STRICT ?? '1'}&cb=${Date.now()}`, { waitUntil: 'domcontentloaded' });
await page.waitForFunction('window.READY===true || window.ERR', { timeout: 120000 });
const err = await page.evaluate(() => window.ERR || null);
if (err) { console.error('SCENE LOAD ERROR:', err); process.exit(1); }

// MAT=lambert swaps the physically based material for a diffuse one. PBR fragment shading over
// 2 Mpixel is the whole render cost on a software rasteriser: 8.8 s a frame against 4.8 s.
if ((process.env.MAT || '') === 'lambert') {
  const n = await page.evaluate(() => {
    const S = window.SCENE, T3 = S.THREE; let n = 0;
    S.scene.traverse(x => {
      if (!x.isMesh || !x.material || !x.material.isMeshStandardMaterial) return;
      const o = x.material;
      x.material = new T3.MeshLambertMaterial({
        color: o.color ? o.color.clone() : 0xffffff, map: o.map || null,
        transparent: o.transparent, opacity: o.opacity, side: o.side,
      });
      n++;
    });
    return n;
  });
  console.log('material swap: lambert on', n, 'meshes');
}

console.log(`rendering frames ${START}..${END - 1} at ${FPS}fps into ${OUT}`);
const t0 = Date.now();
const marginBoxes = [];
const midFrames = [];
const subjFrames = [];
let written = 0;
const blank = [];
for (let i = START; i < END; i++) {
  if (BUDGET && (Date.now() - t0) / 1000 > BUDGET) { console.log(`budget reached after ${written} frames`); break; }
  const t = i / FPS;
  await page.evaluate(tt => window.renderAt(tt), t);
  if (process.env.SUBJ) {
    const sb = await page.evaluate(() => window.__SUBJGATE ?? null);
    if (sb) subjFrames.push({ i, t, ...sb });
  }
  if (process.env.MID) {
    const mh = await page.evaluate(() => window.__MIDHITS ?? null);
    if (mh !== null) midFrames.push({ i, t, mh });
    if (process.env.MID === '2') {
      const tc = await page.evaluate(() => window.__TOWNCAM ?? null);
      if (tc) console.log('towncam', JSON.stringify(tc));
    }
  }
  if (process.env.MARGIN) {
    const sb = await page.evaluate(() => window.__SIGNBOX || null);
    if (sb) marginBoxes.push(sb);
    if (process.env.MARGIN === '2') console.log('frame', i, 't', t, 'signbox', JSON.stringify(sb));
  }
  const name = `f_${String(i).padStart(5, '0')}.png`;
  // read the framebuffer raw and encode the PNG here, not in the page: Chromium's in-page PNG
  // encode costs 3-4 s a frame at 1080x1920 on this box, the same encode in Node costs half a
  // second. page.screenshot() is not an option - it returns a stale buffer.
  const shot = await page.evaluate(() => {
    const g = window.SCENE.renderer.getContext();
    const w = g.drawingBufferWidth, h = g.drawingBufferHeight;
    const px = new Uint8Array(w * h * 4);
    g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, px);
    let s = ''; const CH = 0x8000;
    // A SHARD THAT DRAWS NOTHING MUST FAIL. The buffer is already here, so the statistics are free:
    // a frame that came out black reached the encode once, and the shard reported success.
    let sum = 0, sum2 = 0, n = 0, mx = 0;
    for (let k = 0; k < px.length; k += 4 * 13) {
      const v = (px[k] + px[k + 1] + px[k + 2]) / 3;
      sum += v; sum2 += v * v; n++; if (v > mx) mx = v;
    }
    const mean = sum / n, sd = Math.sqrt(Math.max(0, sum2 / n - mean * mean));
    for (let k = 0; k < px.length; k += CH) s += String.fromCharCode.apply(null, px.subarray(k, k + CH));
    return { s: btoa(s), w, h, mean: +mean.toFixed(2), sd: +sd.toFixed(2), mx };
  });
  writePng(path.join(OUT, name), Buffer.from(shot.s, 'base64'), shot.w, shot.h, true);
  written++;
  if (shot.mx < 40 || shot.sd < 2.0) blank.push({ i, t: +t.toFixed(2), mean: shot.mean, sd: shot.sd, mx: shot.mx });
  if (i % 20 === 0) console.log('frame', i, 'of', END - 1);
}
if (process.env.MARGIN) {
  if (!marginBoxes.length) { console.error('MARGIN FAIL: no sign shot recorded a box in this pass'); process.exitCode = 1; }
  else {
    const edge = Math.min(...marginBoxes.flatMap(b => [b.x0, b.y0, 1 - b.x1, 1 - b.y1]));
    const worst = marginBoxes.reduce((a, b) => (Math.min(b.x0, b.y0, 1 - b.x1, 1 - b.y1) < Math.min(a.x0, a.y0, 1 - a.x1, 1 - a.y1) ? b : a));
    console.log('sign box margin', edge.toFixed(3), 'worst shot', JSON.stringify(worst), 'shots', marginBoxes.length);
    if (edge < 0.05) { console.error('MARGIN FAIL: board comes within 5% of the frame edge'); process.exitCode = 1; }
  }
}
if (process.env.MID) {
  const fails = midFrames.filter(m => m.mh.hits >= 2 || m.mh.centre === 1);
  const one = midFrames.filter(m => m.mh.hits === 1 && m.mh.centre === 0);
  console.log('middle-third gate: fails in', fails.length, 'of', midFrames.length, 'frames', JSON.stringify(fails.slice(0, 12)));
  if (process.env.MID === '2') for (const f of fails.slice(0, 12)) console.log('  blocked t', f.t, JSON.stringify(f.mh.names || []));
  console.log('one point clipped (not a fail) in', one.length, 'frames');
}
if (process.env.SUBJ) {
  if (process.env.SUBJ === '2') console.log('subj', JSON.stringify(subjFrames));
  const cov = subjFrames.filter(b => b.cover >= 0.25).sort((a, b) => b.cover - a.cover);
  console.log('prop covers 25%+ of the middle third in', cov.length, 'of', subjFrames.length, 'frames', JSON.stringify(cov.slice(0, 8).map(c => ({ t: c.t, cover: c.cover, name: c.coverName }))));
  const out = subjFrames.filter(b => b.visible !== false && (!b.inside || !b.centred || b.bigger || b.cover >= 0.25));
  const skipped = subjFrames.filter(b => b.visible === false);
  if (skipped.length) console.log('subject gate skipped (subject not in the scene):', skipped.length, 'frames');
  console.log('subject gate: fails in', out.length, 'of', subjFrames.length, 'frames', JSON.stringify(out.slice(0, 8)));
}
await browser.close();
server.close();
console.log('done', written, 'frames, last', START + written - 1);
if (blank.length) {
  console.error('BLANK FRAME FAIL:', blank.length, 'frame(s) drew nothing', JSON.stringify(blank.slice(0, 8)));
  process.exitCode = 3;
} else {
  console.log('blank-frame check: 0 of', written, 'frames drew nothing');
}
