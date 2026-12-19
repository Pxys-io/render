// Preflight: run the shot list and judge it before a single frame is rendered on a runner.
// Two things per shot, both from the pixels and the camera rather than from a projection guess:
//  - the declared subject must own at least its floor share of the frame;
//  - no other body may stand closer than MIN_DIST to the lens or take more than MAX_SHARE of the
//    frame height, which is what puts a cut, unlit figure against the edge as an accident.
import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT = process.cwd();
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
const PORT=Number(process.env.PORT ?? 8123);
await new Promise(r=>server.listen(PORT,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:270,height:480});
page.on('pageerror',e=>console.error('PAGE ERROR:',e.message));
await page.goto(`http://127.0.0.1:${PORT}/index.html?scale=1&post=0&strict=0`,{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const shots=await page.evaluate(()=>window.SHOTNAMES());
const subjects=await page.evaluate(()=>window.SHOTSUBJECTS());
const FLOOR={boy:1.5,mother:1.5,father:1.5,grandad:1.5,walker:1.5,dog:0.8,crowd:2.0};
const ALIAS={grown:'father'};
const MIN_DIST=Number(process.env.MIN_DIST ?? 1.6);   // units from the lens
const MAX_SHARE=Number(process.env.MAX_SHARE ?? 0.62); // share of frame height for a non-subject
const SUBJ_MIN=Number(process.env.SUBJ_MIN ?? 0.25);  // below this the subject is not carrying the shot
const A=Number(process.argv[2]??0), B=Number(process.argv[3]??shots.length);
const fails=[];
for(let i=A;i<Math.min(B,shots.length);i++){
  const [name,s,e]=shots[i];
  const r=await page.evaluate((tt)=>window.IDPASS(tt), s+(e-s)*0.5);
  const decl=(subjects[i]||'').toString();
  const want=ALIAS[decl]||decl;
  const sub=r.subs.find(x=>x.who===want)||(decl.startsWith('crowd')?r.subs.find(x=>x.who==='crowd'):null);
  if(want && !decl.startsWith('pt:')){
    if(!sub || sub.pct < (FLOOR[want]??1.5)) fails.push(`${i} ${name} @${(s+(e-s)*0.5).toFixed(1)}s subject ${want} ${sub?sub.pct+'%':'absent'} under floor ${FLOOR[want]}%`);
  }
  // An intrusion is a body standing on the lens. The test is relative, not absolute: in a crowd
  // shot the crowd filling the frame is the point, so what is wrong is one body much closer to
  // the lens than the rest of the scene, or one body dominating a shot that is about someone else.
  const clr=(r.clearance||[]).filter(c=>c.dist>0);
  const dists=clr.map(c=>c.dist).sort((a,b)=>a-b);
  const median=dists.length?dists[Math.floor(dists.length/2)]:0;
  const isCrowdShot=(want==='crowd');
  const subjShare = sub ? sub.pct/100 : 0;
  for(const c of clr){
    if(c.who===want) continue;
    if(isCrowdShot && c.who.startsWith('crowd')){
      if(median>0 && c.dist < 0.30*median && c.share > 0.50)
        fails.push(`${i} ${name} @${(s+(e-s)*0.5).toFixed(1)}s ${c.who} is ${c.dist} units from the lens, a third of the scene's median ${median.toFixed(1)}`);
      continue;
    }
    if(subjShare >= SUBJ_MIN) continue;
    if(c.share > MAX_SHARE) fails.push(`${i} ${name} @${(s+(e-s)*0.5).toFixed(1)}s ${c.who} takes ${(c.share*100).toFixed(0)}% of frame height while the subject takes ${(subjShare*100).toFixed(0)}%`);
    else if(c.dist < MIN_DIST && c.share > 0.30) fails.push(`${i} ${name} @${(s+(e-s)*0.5).toFixed(1)}s ${c.who} ${c.dist} units from the lens`);
  }
}
await browser.close(); server.close();
if(fails.length){ console.error(fails.join('\n')); console.error(`PREFLIGHT FAILED: ${fails.length} problem(s)`); process.exit(1); }
console.log(`preflight clean on shots ${A}..${Math.min(B,shots.length)-1}`);
