import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
import { writePng } from './pngwrite.mjs';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary','.hdr':'application/octet-stream'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8593,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:540,height:960});
page.on('pageerror',e=>console.log('PAGEERR',String(e).slice(0,200)));
await page.goto('http://127.0.0.1:8593/index.html?scale=1&post=0&aa=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const T=Number(process.argv[2]||146.9);
const TILT=Number(process.argv[3]||0.34);
const IDS=['qwantani_sunset_puresky'];
await page.evaluate(async(ids)=>{
  const THREE=await import('three');
  const {RGBELoader}=await import('three/addons/loaders/RGBELoader.js');
  window.__T=THREE;
  const pm=new THREE.PMREMGenerator(window.SCENE.renderer); pm.compileEquirectangularShader();
  window.__S={pm,cache:{}};
  for(const id of ids){ const t=await new RGBELoader().loadAsync('/assets/hdri/'+id+'_1k.hdr');
    t.mapping=THREE.EquirectangularReflectionMapping; window.__S.cache[id]=t; }
},IDS);
await page.evaluate((a)=>{ window.NORENDER=true; window.renderAt(a.tt); window.SCENE.cam.rotation.x += a.tilt; window.SCENE.cam.updateMatrixWorld(true); },{tt:T,tilt:TILT});
const shoot=async(f,fn,arg)=>{ await page.evaluate(fn,arg);
  const r=await page.evaluate(()=>{const g=window.SCENE.renderer.getContext();const w=g.drawingBufferWidth,h=g.drawingBufferHeight,px=new Uint8Array(w*h*4);g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,px);let s='';const CH=0x8000;for(let i=0;i<px.length;i+=CH)s+=String.fromCharCode.apply(null,px.subarray(i,i+CH));return{s:btoa(s),w,h};});
  writePng(f,Buffer.from(r.s,'base64'),r.w,r.h,true); console.log('shot',f); };
const yaw=await page.evaluate(()=>{ const d=new (window.SCENE.cam.position.constructor)(); window.SCENE.cam.getWorldDirection(d);
  return +(Math.atan2(d.x,d.z)*180/Math.PI).toFixed(1); });
console.log('CAMYAW '+yaw);
for(const [bi,tag] of [[0.15,'bi015'],[1.0,'bi100'],[2.0,'bi200']]){
  await shoot('/downloads/bictrl_'+tag+'.png',(arg)=>{ const S=window.SCENE,TH=window.__T;
    const t=window.__S.cache[arg.id];
    S.scene.background=t; S.scene.backgroundIntensity=arg.bi;
    S.scene.backgroundRotation=new TH.Euler(0,Math.PI/2,0);
    S.scene.environment=window.__S.pm.fromEquirectangular(t).texture; S.scene.environmentIntensity=0.15;
    S.scene.environmentRotation=new TH.Euler(0,Math.PI/2,0);
    S.renderer.render(S.scene,S.cam); },{id:'qwantani_sunset_puresky',bi});
}


await browser.close(); server.close();
