// One frame per shot, at the camera the cut gives it, before the shards start.
// The blank check in render.mjs finds a dead shot at the end of a shard, four hours late; the cut gate
// cannot see one at all, because a blank frame is different from every other frame. This asks the only
// question neither of them asks: does this shot draw anything.
//   node tools/preflight-blank.mjs films/<slug>/timeline.json films/<slug>/index.html
import puppeteer from 'puppeteer'; import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT = '/downloads/render';
const [TL, PAGE] = [process.argv[2], process.argv[3]];
if (!TL || !PAGE) { console.error('usage: node tools/preflight-blank.mjs <timeline.json> <page>'); process.exit(2); }
const MIME = {'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.gltf':'model/gltf+json','.bin':'application/octet-stream','.jpg':'image/jpeg','.glb':'model/gltf-binary'};
const server = http.createServer((q, r) => {
  const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end('nf'); return; }
    r.writeHead(200, {'Content-Type': MIME[path.extname(p)] || 'application/octet-stream'}); r.end(b); });
});
await new Promise(r => server.listen(8671, r));
const browser = await puppeteer.launch({headless:'new', args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--hide-scrollbars']});
const page = await browser.newPage();
// small: the question is whether anything drew, not what it looks like
await page.setViewport({width:270, height:480, deviceScaleFactor:1});
page.on('pageerror', e => console.error('PAGE ERROR:', e.message));
await page.goto('http://127.0.0.1:8671' + (PAGE.startsWith('/') ? PAGE : '/' + PAGE), {waitUntil:'domcontentloaded', timeout:120000});
await page.waitForFunction('window.READY===true', {timeout:120000});
const tlObj = JSON.parse(fs.readFileSync(TL, 'utf8'));
const shots = tlObj.shots;
// the page is told which timeline to render, so the check measures the cut it names
await page.evaluate((o) => { if (window.__setTimeline) window.__setTimeline(o); }, tlObj);
const THRESH = Number(process.env.BLANK_MEAN || 12);
const bad = [];
for (const sh of shots) {
  const t = sh.start + sh.dur * 0.5;
  const m = await page.evaluate((tt) => {
    const S = window.SCENE; window.renderAt(tt);
    const g = S.renderer.getContext(), w = g.drawingBufferWidth, h = g.drawingBufferHeight;
    const px = new Uint8Array(w*h*4); g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,px);
    let sum=0,n=0,mx=0; for (let k=0;k<px.length;k+=4){ const v=px[k]*0.299+px[k+1]*0.587+px[k+2]*0.114; sum+=v; n++; if(v>mx)mx=v; }
    return { mean:+(sum/n).toFixed(1), max:+mx.toFixed(1) };
  }, t);
  if (m.mean < THRESH) { bad.push({ i: sh.i, t: +t.toFixed(2), rig: sh.rigName, mean: m.mean, max: m.max }); console.log('  BLANK', sh.i, t.toFixed(2)+'s', sh.rigName, 'mean', m.mean, 'max', m.max); }
}
await browser.close(); server.close();
if (bad.length) { console.log('PREFLIGHT FAIL: '+bad.length+' shot(s) draw nothing'); console.log(JSON.stringify(bad)); process.exit(3); }
console.log('preflight: '+shots.length+' shots, every one draws');
