// Face audit: the rule is that a shot carrying a narration line shows the face of the subject of
// that line; a back-facing shot is allowed only for a walking-away beat at the end of a scene.
import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT=process.cwd();
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
const PORT=Number(process.env.PORT ?? 8130);
await new Promise(r=>server.listen(PORT,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:270,height:480});
page.on('pageerror',e=>console.error('PAGE ERROR:',e.message));
await page.goto(`http://127.0.0.1:${PORT}/index.html?scale=0.25&post=0&strict=0`,{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const shots=await page.evaluate(()=>window.SHOTNAMES());
const A=Number(process.argv[2]??0), B=Number(process.argv[3]??shots.length);
const ALIAS={grown:'father'};
const FACE_MIN=Number(process.env.FACE_MIN ?? 0.30);
const rows=[];
for(let i=A;i<Math.min(B,shots.length);i++){
  const [name,s,e]=shots[i];
  const r=await page.evaluate((tt)=>window.SHOTAUDIT(tt), s+(e-s)*0.5);
  const want=ALIAS[r.subj]||r.subj;
  const p=r.people.find(x=>x.who===want);
  const verdict = !p ? 'NO-SUBJECT' : (p.face>=FACE_MIN ? 'face' : 'BACK');
  rows.push({i, name, t:+(s+(e-s)*0.5).toFixed(1), subj:r.subj, face:p?p.face:null, dist:p?p.dist:null, share:p?p.share:null, verdict,
             others:r.people.filter(x=>x.who!==want && (x.share>0.25 || x.dist<1.6)).map(x=>`${x.who}:share${x.share}/dist${x.dist}`)});
}
await browser.close(); server.close();
try{fs.appendFileSync('/tmp/face_rows.jsonl', rows.map(r=>JSON.stringify(r)).join('\n')+'\n');}catch(e){}
const bad=rows.filter(r=>r.verdict!=='face');
console.log(`range ${A}..${Math.min(B,shots.length)-1}: ${rows.length} shots, ${bad.length} not facing camera`);
for(const r of bad) console.log(`  ${r.i} ${r.name} @${r.t}s subj=${r.subj} face=${r.face} ${r.verdict}`);
