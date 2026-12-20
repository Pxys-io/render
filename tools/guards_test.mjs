import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT=process.cwd();
const MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.hdr':'application/octet-stream','.ttf':'font/ttf'};
const server=http.createServer((q,r)=>{const p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){r.writeHead(404);r.end('nf');return;}r.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});r.end(b);});});
await new Promise(r=>server.listen(8619,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:540,height:960});
await page.goto('http://127.0.0.1:8619/films/the-tide-mark/scene.html?scale=0.5',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true',{timeout:180000});
const r = await page.evaluate(()=>{
  const out={};
  // a healthy render must not throw
  try { window.SHOT({t:18,camZ:3}); out.healthy='passed'; } catch(e){ out.healthy='THREW: '+e.message; }
  // now break one material's shader the way the band's was broken, and the render must refuse
  const band = window.SCENE.scene.getObjectByName('whitewashBandMesh');
  const m = band.material;
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = sh => { prev(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nfloat broken = vUv.x;'); };
  m.customProgramCacheKey = () => 'broken_' + Math.random();
  m.needsUpdate = true;
  try { window.SHOT({t:18,camZ:3}); out.broken='DID NOT THROW'; } catch(e){ out.broken='threw: '+e.message.slice(0,120); }
  return out;
});
console.log(JSON.stringify(r,null,1));
await browser.close(); server.close();
