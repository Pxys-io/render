import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT=process.cwd();
const MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.hdr':'application/octet-stream','.ttf':'font/ttf'};
const server=http.createServer((q,r)=>{const p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){r.writeHead(404);r.end('nf');return;}r.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});r.end(b);});});
await new Promise(r=>server.listen(8623,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:540,height:960});
page.on('console',m=>{ if(m.type()==='error'||/shader|program/i.test(m.text())) console.log('CONSOLE',m.type(),m.text().slice(0,600)); });
page.on('pageerror',e=>console.log('PAGEERROR',String(e).slice(0,600)));
await page.goto('http://127.0.0.1:8623/films/the-tide-mark/scene.html?scale=0.5',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true',{timeout:180000});
const info=await page.evaluate(()=>{
  const out={};
  const scene = window.SCENE.scene;
  out.hasScene = !!scene;
  out.programs = window.SCENE.renderer.info.programs.map(p=>p.name+':'+(p.diagnostics?JSON.stringify(p.diagnostics).slice(0,300):'ok'));
  const band = scene.getObjectByName('whitewashBandMesh');
  out.band = !!band;
  if (band) {
    out.verts = band.geometry.attributes.position.count;
    out.visible = band.visible;
    out.mat = band.material.type;
    out.opacity = band.material.opacity;
    out.map = !!band.material.map;
    out.hasUv = !!band.geometry.attributes.uv;
    out.program = band.material.program ? 'prog' : 'noprog';
    band.material.color.set(0xff0000);
    band.material.opacity = 1;
  }
  return out;
});
console.log(JSON.stringify(info));
await page.evaluate(()=>window.SHOTNOW({t:18,light:'night',camZ:7,camY:1.05,fov:32,lookY:0.85}));
await new Promise(r=>setTimeout(r,300));
const buf=await page.screenshot({type:'png'});
fs.writeFileSync('/downloads/probe84.png',buf);
await browser.close(); server.close();
