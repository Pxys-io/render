import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT=process.cwd();
const MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.hdr':'application/octet-stream','.ttf':'font/ttf'};
const server=http.createServer((q,r)=>{const p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){r.writeHead(404);r.end('nf');return;}r.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});r.end(b);});});
await new Promise(r=>server.listen(8619,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:1080,height:1920});
page.on('pageerror',e=>console.error('PAGE ERR',e.message));
await page.goto('http://127.0.0.1:8619/films/the-tide-mark/scene.html?scale=1',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true',{timeout:120000});
await page.waitForFunction('window.SCENE && window.SCENE.skyReady===true',{timeout:120000}).catch(()=>{});
const info = await page.evaluate(()=>{
  const S=window.SCENE; let n=0, withBump=0, withUv=0, scales=new Set(), types=new Set();
  S.scene.traverse(o=>{
    if(!o.isMesh || !o.name.startsWith('stone_')) return;
    n++;
    const m=o.material;
    if(m.bumpMap) withBump++;
    if(o.geometry.attributes.uv) withUv++;
    if(m.bumpScale!==undefined) scales.add(m.bumpScale);
    types.add(m.type);
  });
  return {stones:n, withBump, withUv, scales:[...scales], types:[...types]};
});
console.log('stone survey', JSON.stringify(info));
const pose={t:18,camZ:3,camY:1.9,fov:28,lookY:1.85};
for (const bs of [0, 2.0, 6.0]) {
  const url = await page.evaluate((o, b)=>{
    const S=window.SCENE;
    S.scene.traverse(m=>{ if(m.isMesh && m.name.startsWith('stone_')) { m.material.bumpScale = b; m.material.needsUpdate = true; } });
    return window.SHOTNOW(o);
  }, pose, bs);
  fs.writeFileSync(`/tmp/bump_${bs}.png`, Buffer.from(url.split(',')[1],'base64'));
  process.stdout.write('.');
}
console.log('\nrendered both');
await browser.close(); server.close();
