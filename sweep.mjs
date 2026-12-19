import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT=process.cwd();
const MIME={'.html':'text/html','.js':'text/javascript','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{const p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});r.end(b);});});
await new Promise(r=>srv.listen(8093,r));
const br=await puppeteer.launch({headless:'new',executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const pg=await br.newPage(); await pg.setViewport({width:400,height:400});
await pg.goto('http://127.0.0.1:8093/hair_sheet.html',{waitUntil:'domcontentloaded'});
await pg.waitForFunction('window.READY===true',{timeout:60000});
const ids=await pg.evaluate(()=>window.styles().map(s=>s.id).filter(i=>i!=='beard'));
const ytops=[-0.04,-0.02,0.0];
fs.mkdirSync('/tmp/sweep',{recursive:true});
for(const id of ids){
  for(const yt of ytops){
    await pg.evaluate((i,y)=>{ window.setStyle(i, 5, 'regular', false); window.__setYTop && window.__setYTop(y); window.setView('front'); window.renderOnce(); }, id, yt);
    await pg.screenshot({path:`/tmp/sweep/${id}__${yt}.png`});
  }
}
await br.close(); srv.close(); console.log('done');
