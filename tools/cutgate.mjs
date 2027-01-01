// THE PICTURE GATE. A subject label is not a picture: two shots can carry different labels and be
// the same image. This renders one representative frame per shot, hashes the picture (64-bit dhash
// over a 9x8 greyscale), and compares consecutive shots. A pair inside the threshold is the same
// shot twice, whatever the cut list says, and the build fails here rather than at the judge.
//
//   node tools/cutgate.mjs films/<slug>/timeline.json films/<slug>/index.html [threshold]
//
// Exit 3 on a near-duplicate consecutive pair. Writes tools/cutgate.json for the record.
import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT = process.cwd();
const TL = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const PAGE = process.argv[3] || 'index.html';
const THRESH = Number(process.argv[4] || 8);
const MIME = { '.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.wav':'audio/wav','.mp3':'audio/mpeg','.hdr':'application/octet-stream','.ttf':'font/ttf' };
const PORT = Number(process.env.PORT || 8641);
const server = http.createServer((req,res)=>{ const p=path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  fs.readFile(p,(e,b)=>{ if(e){res.writeHead(404);res.end('nf');return;} res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'}); res.end(b); }); });
await new Promise(r=>server.listen(Number(process.env.PORT || 8641),r));
const browser = await puppeteer.launch({ headless:'new', args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--hide-scrollbars'] });
const page = await browser.newPage();
await page.setViewport({ width: 216, height: 384, deviceScaleFactor: 1 });
page.on('pageerror', e=>console.error('PAGE ERROR:', e.message));
await page.goto(`http://127.0.0.1:${PORT}/${PAGE}?scale=0.2`, { waitUntil:'domcontentloaded', timeout:180000 });
await page.waitForFunction('window.READY===true || window.ERR', { timeout:180000 });
const err = await page.evaluate(() => window.ERR || null);
if (err) { console.error('SCENE LOAD ERROR:', err); process.exit(1); }
const shots = [];
for (const sh of TL.shots) {
  const t = sh.start + sh.dur / 2;
  await page.evaluate((s) => { window.__shot = s; }, sh);
  const h = await page.evaluate((tt, rig) => { try {
    // renderAt drives the story state (which plate is used, where the chair has turned), then the
    // camera is set from the rig this timeline names. Without this the page's own timeline decided
    // the picture and the gate would have measured a film that is not the one being built.
    window.renderAt(tt);
    if (!window.SCENE || !window.SCENE.RIGS) return { error: 'SCENE.RIGS missing: ' + Object.keys(window.SCENE || {}).join(',') };
    // resolve by name, the same way the page does: an index means different cameras in the cut and in
    // the page, and a gate that measures a different film than the one being rendered is worse than no gate
    const T3 = window.SCENE.THREE, RL = (window.SCENE.RIGS || []);
    // THE PAGE HAS ALREADY SET THE CAMERA FROM THE SHOT, MOVE INCLUDED. This block used to override it with
    // the rig's own position and the timeline's `push` field, which the timeline does not carry: every shot
    // on one rig then rendered the same frame and the gate reported 104 pairs at distance 0.0. Measured on
    // the film's own frames for shots 4 and 5 (same rig, 1.3 s apart): RMS 1.75, not 0. The override now
    // runs only when the page has no timeline of its own, which is the case it was written for.
    const R = (!window.TIMELINE) ? (RL.find(r => r.name === rig) || RL[rig]) : null;
    if (R && R.p && R.look) {
      // the gate measures the cut that will be built, so a shot's own lens and push have to be applied
      // here as well as in the page: without them the gate measures a film nobody is making
      const C = window.SCENE.cam;
      C.fov = (window.__shot && typeof window.__shot.fov === 'number') ? window.__shot.fov : R.fov;
      let P = R.p;
      if (window.__shot && window.__shot.push) {
        const dir = new T3.Vector3(R.look[0]-R.p[0], R.look[1]-R.p[1], R.look[2]-R.p[2]).normalize();
        P = [R.p[0]+dir.x*window.__shot.push, R.p[1]+dir.y*window.__shot.push, R.p[2]+dir.z*window.__shot.push];
      }
      C.position.set(...P); C.lookAt(new T3.Vector3(...R.look));
      C.updateProjectionMatrix(); C.updateMatrixWorld(true);
      window.SCENE.renderer.render(window.SCENE.scene, C);
    }
    const S = window.SCENE, g = S.renderer.getContext();
    const w = g.drawingBufferWidth, hh = g.drawingBufferHeight;
    const px = new Uint8Array(w * hh * 4);
    g.readPixels(0, 0, w, hh, g.RGBA, g.UNSIGNED_BYTE, px);
    // a 32x32 greyscale thumb. A 64-bit difference hash compressed the whole room into distances
    // 22..40, which cannot tell a repeat from a different shot; the thumb keeps the values.
    const T = 32, thumb = new Array(T * T).fill(0);
    for (let ty = 0; ty < T; ty++) for (let tx = 0; tx < T; tx++) {
      let sum = 0, n = 0;
      const x0 = Math.floor(tx * w / T), x1 = Math.floor((tx + 1) * w / T);
      const y0 = Math.floor(ty * hh / T), y1 = Math.floor((ty + 1) * hh / T);
      for (let y = y0; y < y1; y += 2) for (let x = x0; x < x1; x += 2) {
        const k = (y * w + x) * 4;
        sum += (px[k] * 0.299 + px[k+1] * 0.587 + px[k+2] * 0.114); n++;
      }
      thumb[ty * T + tx] = Math.round(sum / Math.max(1, n));
    }
    return thumb;
  } catch (e) { return { error: String(e && e.message || e) }; }
  }, t, sh.rigName ?? (sh.rig ?? 0));
  if (h && h.error) { console.error('shot', sh.start, 'could not be rendered:', h.error); process.exit(1); }
  shots.push({ n: sh.n ?? shots.length, start: sh.start, subject: sh.subject ?? null, rig: sh.rig ?? null, t: +t.toFixed(2), hash: h });
}
await browser.close(); server.close();
// RMS difference between two thumbs, 0..255
const rms = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) { const d = a[i] - b[i]; s += d * d; } return Math.sqrt(s / a.length); };
// Consecutive is not enough: the repeats the judge caught were two shots apart. Any two shots inside
// WINDOW seconds are compared, because that is the distance at which the eye reads them as one shot.
// WINDOW IS NOT THE WHOLE FILM, THOUGH. THE CURTAIN came out with the same room picture on lines 3, 8,
// 13, 26 and 30 - one camera, one state, one subject, up to 81 s apart - and a 12 s window cannot see
// it. So every pair in the film is also compared and the closest ones are printed, separately from the
// fail: a repeat an act apart is a cut decision, and the number is what the decision needs.
const WINDOW = Number(process.env.WINDOW || 12);
const pairs = [];
for (let i = 1; i < shots.length; i++) {
  for (let j = i - 1; j >= 0 && shots[i].t - shots[j].t <= WINDOW; j--) {
    const d = rms(shots[j].hash, shots[i].hash);
    pairs.push({ a: shots[j].n, b: shots[i].n, ta: shots[j].t, tb: shots[i].t, gap: +(shots[i].t - shots[j].t).toFixed(1), sa: shots[j].subject, sb: shots[i].subject, dist: +d.toFixed(1) });
  }
}
pairs.sort((x, y) => x.dist - y.dist);
// the whole film, no window: repeats that are far apart are still repeats
const all = [];
for (let i = 0; i < shots.length; i++) for (let j = i + 1; j < shots.length; j++) {
  all.push({ a: shots[i].n, b: shots[j].n, ta: shots[i].t, tb: shots[j].t,
    gap: +(shots[j].t - shots[i].t).toFixed(1), sa: shots[i].subject, sb: shots[j].subject,
    dist: +rms(shots[i].hash, shots[j].hash).toFixed(1) });
}
all.sort((x, y) => x.dist - y.dist);
const fails = pairs.filter(p => p.dist < THRESH);
console.log(`cut gate: ${shots.length} shots, threshold ${THRESH}, window ${WINDOW}s`);
for (const p of pairs.slice(0, 12)) console.log(`  ${p.dist.toFixed(1).padStart(5)}  shot ${p.a} (${p.sa}) -> ${p.b} (${p.sb})  ${p.gap}s apart`);
fs.writeFileSync('tools/cutgate.json', JSON.stringify({ threshold: THRESH, shots, pairs: pairs.slice().sort((a,b)=>a.a-b.a), all }, null, 1));
console.log('cut gate: closest pairs in the whole film (no window):');
for (const p of all.slice(0, 10)) console.log(`  ${p.dist.toFixed(1).padStart(5)}  shot ${p.a} (${p.sa}) -> ${p.b} (${p.sb})  ${p.gap}s apart`);
const repeats = all.filter(p => p.dist < THRESH);
console.log('cut gate: ' + repeats.length + ' pair(s) in the whole film below the threshold');
if (fails.length) { console.error('CUT GATE FAIL:', fails.length, 'pair(s) inside', WINDOW+'s are the same picture:', JSON.stringify(fails.slice(0, 8))); process.exitCode = 3; }
else console.log('cut gate: 0 pairs inside '+WINDOW+'s below the threshold');
