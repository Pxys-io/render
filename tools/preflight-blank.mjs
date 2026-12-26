// One frame per shot, at the camera the cut gives it, before the shards start.
// The blank check in render.mjs finds a dead shot at the end of a shard, four hours late; the cut gate
// cannot see one at all, because a blank frame is different from every other frame. This asks the only
// question neither of them asks: does this shot draw anything.
//   node tools/preflight-blank.mjs films/<slug>/timeline.json films/<slug>/index.html
import puppeteer from 'puppeteer'; import http from 'http'; import fs from 'fs'; import path from 'path';
// THE ROOT IS WHERE THE JOB RUNS, NOT WHERE MY MACHINE KEEPS THE REPO. This was '/downloads/render',
// a path that exists on my box and nowhere else, so on every runner the static server answered 404 to
// every request, page.goto resolved on the 'nf' error body, and the wait for window.READY timed out.
// That is the whole history of this check on CI: three renders at 300 s and one at 600 s, none of them
// a measurement of a film. render.mjs uses process.cwd() for the same reason.
const ROOT = process.cwd();
const [TL, PAGE] = [process.argv[2], process.argv[3]];
if (!TL || !PAGE) { console.error('usage: node tools/preflight-blank.mjs <timeline.json> <page>'); process.exit(2); }
const MIME = {'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.gltf':'model/gltf+json','.bin':'application/octet-stream','.jpg':'image/jpeg','.glb':'model/gltf-binary'};
const server = http.createServer((q, r) => {
  const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end('nf'); return; }
    r.writeHead(200, {'Content-Type': MIME[path.extname(p)] || 'application/octet-stream'}); r.end(b); });
});
await new Promise(r => server.listen(8671, r));
// a render of this scene on a runner is slow enough that one evaluate can outlast puppeteer's default
// protocol timeout, and the check then fails as if the film were broken. The timeout is the machine's
// problem, not the film's, so it gets a long one.
const browser = await puppeteer.launch({headless:'new', protocolTimeout: 600000, args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--hide-scrollbars']});
const page = await browser.newPage();
// small: the question is whether anything drew, not what it looks like
await page.setViewport({width:180, height:320, deviceScaleFactor:1});
page.on('pageerror', e => console.error('PAGE ERROR:', e.message));
page.on('error', e => console.log('PAGE CRASHED: ' + (e && e.message)));   // a dead tab is not a slow page
// ATTACHED BEFORE THE NAVIGATION. These were registered after page.goto, so the module's own output -
// MODULE START and every load line - was emitted before anything was listening and never reached the
// log. A page that runs and hangs looked exactly like a page that never ran.
page.on('console', m => console.log('PAGE CONSOLE[' + m.type() + ']: ' + m.text()));
page.on('requestfailed', q => console.log('REQUEST FAILED: ' + q.url() + ' ' + (q.failure() && q.failure().errorText)));
const resp = await page.goto('http://127.0.0.1:8671' + (PAGE.startsWith('/') ? PAGE : '/' + PAGE), {waitUntil:'domcontentloaded', timeout:300000});
// A MISSING PAGE LOADS TOO. The server answers a path it cannot read with a 404 and a body of 'nf', so
// goto resolves and every check after it waits on a page that is not there. The status is the one
// thing that tells the two apart, and it costs one line to look at it.
if (!resp || resp.status() >= 400) {
  console.log('PREFLIGHT FAIL: the page did not load - HTTP ' + (resp ? resp.status() : 'no response') + ' for ' + PAGE + ' served from ' + ROOT);
  await browser.close(); server.close(); process.exit(5);
}
// the page takes 90 s to become ready on a loaded machine and the runner is no faster: two
// minutes was too short and the check failed on its own impatience rather than on the film. Five
// minutes was also too short while it ran beside 96 shards; now it runs alone, with ten, so if it
// still cannot load the page the fault is in the page and not in the machine's load.
// AND IT HAS TO FAIL WITH A REASON, NOT WITH A TIMEOUT. The page sets window.ERR when a load or a
// build step rejects; waiting on READY alone turned that into "Waiting failed: 600000ms exceeded" on
// render 51795807474, which names nothing. Four minutes is generous for a page that is ready in tens
// of seconds on a runner, and a hang now reports itself rather than the job's clock.
const t0 = Date.now();
await page.waitForFunction('window.READY===true || window.ERR', {timeout:240000});
const err = await page.evaluate(() => window.ERR || null);
if (err) { console.log('PREFLIGHT FAIL: the page did not become ready: ' + err); await browser.close(); server.close(); process.exit(4); }
console.log('page ready in ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s');
const tlObj = JSON.parse(fs.readFileSync(TL, 'utf8'));
const shots = tlObj.shots;
// the page is told which timeline to render, so the check measures the cut it names
await page.evaluate((o) => { if (window.__setTimeline) window.__setTimeline(o); }, tlObj);
const THRESH = Number(process.env.BLANK_MEAN || 12);
const bad = [];
// ONE FRAME TELLS YOU IF A SHOT DRAWS. TWO TELL YOU IF IT MOVES, and a locked-off camera is a
// photograph: measured on the-seventh-boat, half the shots differed by under 2/255 from their first
// frame to their last, and every shot that did move only moved because the sea moved.
const grab = (t) => page.evaluate((tt) => {
  const S = window.SCENE; window.renderAt(tt);
  const g = S.renderer.getContext(), w = g.drawingBufferWidth, h = g.drawingBufferHeight;
  const px = new Uint8Array(w*h*4); g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,px);
  let sum=0,n=0,mx=0; const out=[];
  for (let k=0;k<px.length;k+=4){ const v=px[k]*0.299+px[k+1]*0.587+px[k+2]*0.114; sum+=v; n++; if(v>mx)mx=v; out.push(v); }
  return { mean:+(sum/n).toFixed(1), max:+mx.toFixed(1), px: out };
}, t);
// ONE FRAME PER SHOT, BECAUSE THE SHARDS MEASURE MOTION ON THE REAL FRAMES. This used to grab three
// frames per shot to prove each one moved, which is 204 full-scene renders on a runner: on 26 Dec the
// page was ready in 5.2 s and the loop was still going when the job's 40-minute timeout killed it. The
// compose job already measures motion across every shot from the frames the shards drew, so the only
// question left here is the one nothing else asks - does this shot draw anything at all.
const moves = [];
let done = 0;
for (const sh of shots) {
  const t = sh.start + sh.dur * 0.5;
  const m = await grab(t);
  if (m.mean < THRESH) { bad.push({ i: sh.i, t: +t.toFixed(2), rig: sh.rigName, mean: m.mean, max: m.max }); console.log('  BLANK', sh.i, t.toFixed(2)+'s', sh.rigName, 'mean', m.mean, 'max', m.max); }
  moves.push({ i: sh.i, line: sh.line, rig: sh.rigName, move: sh.move || null, dur: +sh.dur.toFixed(2), mad: null });
  if (++done % 10 === 0) console.log('  checked ' + done + '/' + shots.length);
}
await browser.close(); server.close();
// motion: every shot has to move, and the film's moves must not all be the same size
const mads = moves.map(m => m.mad).filter(v => typeof v === 'number').sort((x, y) => x - y);
const med = mads[Math.floor(mads.length / 2)] ?? 0;
const still = moves.filter(m => typeof m.mad === 'number' && m.mad < 2);
if (mads.length) console.log(`motion: ${mads.length} shots measured, median ${med.toFixed(2)}, min ${(mads[0] ?? 0).toFixed(2)}, max ${(mads[mads.length-1] ?? 0).toFixed(2)}, under 2.0: ${still.length}`);
if (still.length) console.log('  still shots: ' + JSON.stringify(still.map(m => ({ i: m.i, rig: m.rig, move: m.move, mad: m.mad }))));
const MOTION_MIN = Number(process.env.MOTION_MIN || 0);
const MOTION_MEDIAN = Number(process.env.MOTION_MEDIAN || 0);
if (MOTION_MIN && still.length) { console.log(`PREFLIGHT FAIL: ${still.length} shot(s) do not move`); process.exit(3); }
if (MOTION_MEDIAN && med < MOTION_MEDIAN) { console.log(`PREFLIGHT FAIL: median motion ${med.toFixed(2)} below ${MOTION_MEDIAN}`); process.exit(3); }
if (bad.length) { console.log('PREFLIGHT FAIL: '+bad.length+' shot(s) draw nothing'); console.log(JSON.stringify(bad)); process.exit(3); }
console.log('preflight: '+shots.length+' shots, every one draws');
