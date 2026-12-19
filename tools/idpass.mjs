import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8106,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:270,height:480,deviceScaleFactor:1});
page.on('pageerror',e=>console.error('PAGE ERROR:',e.message));
await page.goto('http://127.0.0.1:8106/index.html?scale=1&post=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const shots=await page.evaluate(()=>window.SHOTNAMES());
const subjects=await page.evaluate(()=>window.SHOTSUBJECTS());
const floor={boy:1.5,mother:1.5,father:1.5,grandad:1.5,walker:1.5,dog:0.8,crowd:2.0};
const A=Number(process.argv[2]??0), B=Number(process.argv[3]??shots.length);
const lines=[]; let fails=0;
for(let i=A;i<Math.min(B,shots.length);i++){
  const [name,s,e]=shots[i];
  const r=await page.evaluate((tt)=>window.IDPASS(tt), s+(e-s)*0.5);
  const subj=(r.subs.find(x=>x.pct>0)||{who:'none'});
  const parts=r.subs.filter(x=>x.px>0).map(x=>`${x.who}:${x.pct}%${x.edgePct>12?'/EDGE'+x.edgePct:''}`);
  // judge against the shot's own declared subject, not whichever actor happens to be visible
  const decl=(subjects[i]||'').toString();
  const alias={grown:'father',boy_grown:'father'};
  const want=alias[decl]||decl;
  const named=r.subs.filter(x=>x.who===want || (decl.startsWith('crowd')&&x.who==='crowd'));
  const bad = decl && !decl.startsWith('pt:')
    ? (named.length? named.filter(x=>x.pct<floor[x.who]||x.edgePct>25) : [{who:decl,px:0,pct:0,edgePct:0}])
    : [];
  if(bad.length) fails++;
  lines.push(`${i}\t${name}\tMID=${(s+(e-s)*0.5).toFixed(1)}\tsubj=${decl||'-'}\t${parts.join(' ')||'NOTHING'}\t${bad.length?'FAIL '+bad.map(b=>`${b.who}@${b.pct}%`).join(','):'ok'}`);
}
console.log(lines.join('\n'));
console.log('SHOTS_WITH_A_FAILING_SUBJECT', fails);
await browser.close(); server.close();
