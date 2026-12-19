// Does the word strip ever stand on a figure? Walks every shot, samples the shot, and reports
// what is still inside the caption band after the lens has been shifted. A head or a hand in
// the band is a failure; a body the lens could not clear in one lift is a warning.
import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8113,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage();
page.on('pageerror',e=>console.error('PAGE ERROR:',e.message));
await page.goto('http://127.0.0.1:8113/index.html?scale=0.25&post=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const shots=await page.evaluate(()=>window.SHOTNAMES().map((r,i)=>({i,name:r[0],start:r[1],end:r[2]})));
const A=Number(process.argv[2]||0), N=Number(process.argv[3]||0);
const pick=N?shots.slice(A,A+N):shots;
const FR=(process.argv[4]||'0.5').split(',').map(Number);
const rows=[];
for(const s of pick){
  for(const f of FR){
    const t=s.start+(s.end-s.start)*f;
    const r=await page.evaluate(t=>window.BANDSCAN(t), t);
    const bad=r.hits.filter(h=>h.head||h.hand);
    rows.push({shot:s.name,i:s.i,t:+t.toFixed(2),hits:r.hits,head:bad.length});
  }
}
const headBad=rows.filter(r=>r.head>0);
const bodyBad=rows.filter(r=>r.hits.length&&!r.head);
console.log(JSON.stringify({samples:rows.length,
  head_or_hand_in_band:headBad.length, body_still_in_band:bodyBad.length,
  worstHead:headBad.slice(0,12).map(r=>({shot:r.shot,t:r.t,hits:r.hits})),
  worstBody:bodyBad.slice(0,8).map(r=>({shot:r.shot,t:r.t,hits:r.hits}))},null,1));
await browser.close(); server.close();
process.exit(headBad.length?1:0);
