import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8096,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage();
await page.setViewport({width:540,height:960,deviceScaleFactor:0.5});
await page.goto('http://127.0.0.1:8096/index.html?scale=0.25&post=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true || window.ERR',{timeout:90000});
const shots=await page.evaluate(()=>window.SHOTNAMES());
const out=[];
for(let i=0;i<shots.length;i++){
  const [name,s,e]=shots[i];
  const r=await page.evaluate((t)=>{
    window.FAILURES=[];
    const S=window.SCENE, THREE=S.THREE;
    window.renderAt(t);
    S.cam.updateMatrixWorld(); S.cam.updateProjectionMatrix();
    const groups=[['boy',S.qhCast[0]],['mother',S.qhCast[1]],['father',S.qhCast[2]],['grandad',S.qhCast[3]],
                  ['dog',S.dog],['walker',S.walker]];
    S.crowd.forEach((c,k)=>groups.push(['crowd'+k,c]));
    const vis=[], inFrame=[];
    for(const [n,o] of groups){
      const g=o&&(o.group||o); if(!g) continue;
      if(!g.visible) continue;
      g.updateWorldMatrix(true,true);
      const v=new THREE.Vector3(); g.getWorldPosition(v);
      vis.push(n);
      const p=v.clone().project(S.cam);
      if(p.z<1 && Math.abs(p.x)<0.95 && Math.abs(p.y)<0.95) inFrame.push(n);
    }
    return {vis:vis.length, inFrame:inFrame.length, names:inFrame.slice(0,4), fails:window.FAILURES.slice()};
  }, s+(e-s)*0.5);
  out.push(`${i}\t${name}\tvis=${r.vis}\tinFrame=${r.inFrame}\t${r.names.join(',')}\t${(r.fails||[]).join(' | ')}`);
}
console.log(out.join('\n'));
await browser.close(); server.close();
