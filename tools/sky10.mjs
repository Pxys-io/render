import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
import { writePng } from './pngwrite.mjs';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary','.hdr':'application/octet-stream'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8591,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:1080,height:1920});
page.on('pageerror',e=>console.log('PAGEERR',String(e).slice(0,200)));
await page.goto('http://127.0.0.1:8591/index.html?scale=1&post=0&aa=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const T=Number(process.argv[2]||146.9);
await page.evaluate(async()=>{
  const THREE=await import('three');
  const {RGBELoader}=await import('three/addons/loaders/RGBELoader.js');
  window.__S={THREE, pmrem:new THREE.PMREMGenerator(window.SCENE.renderer)};
  window.__S.pmrem.compileEquirectangularShader();
  const t=await new RGBELoader().loadAsync('/assets/hdri/belfast_sunset_puresky.hdr');
  t.mapping=THREE.EquirectangularReflectionMapping; window.__S.tex=t;
},T);
const shoot=async(f,fn,arg)=>{ await page.evaluate(fn,arg);
  const r=await page.evaluate(()=>{const g=window.SCENE.renderer.getContext();const w=g.drawingBufferWidth,h=g.drawingBufferHeight,px=new Uint8Array(w*h*4);g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,px);let s='';const CH=0x8000;for(let i=0;i<px.length;i+=CH)s+=String.fromCharCode.apply(null,px.subarray(i,i+CH));return{s:btoa(s),w,h};});
  writePng(f,Buffer.from(r.s,'base64'),r.w,r.h,true); console.log('shot',f); };
// the split: HDRI is the sky you see (backgroundIntensity 1.0), its light contribution drops (environmentIntensity 0.15)
await shoot('/downloads/sky10_split.png',(a)=>{ const S=window.SCENE,TH=window.__S.THREE; window.renderAt(a.tt);
  const t=window.__S.tex; S.scene.background=t; S.scene.backgroundIntensity=1.0;
  S.scene.environment=window.__S.pmrem.fromEquirectangular(t).texture; S.scene.environmentIntensity=a.ei;
  S.renderer.render(S.scene,S.cam); },{tt:T,ei:0.15});
// control: same light, magenta background. if the sky stays, the sky is not the background texture
await shoot('/downloads/sky10_magenta.png',(a)=>{ const S=window.SCENE,TH=window.__S.THREE;
  S.scene.background=new TH.Color(0xff00ff); S.scene.backgroundIntensity=1.0;
  S.renderer.render(S.scene,S.cam); },{});
// who draws the sky: list meshes whose material carries a texture, plus big/far meshes
const who=await page.evaluate(()=>{ const S=window.SCENE; const out=[];
  S.scene.traverse(o=>{ if(!o.isMesh) return; const m=o.material;
    let r=0; try{ o.geometry.computeBoundingSphere(); r=o.geometry.boundingSphere?o.geometry.boundingSphere.radius:0; }catch(e){}
    const hasMap=!!(m&&m.map); const maps=[].concat(m||[]).filter(x=>x&&x.map).length;
    if(hasMap||r>100) out.push({n:o.name||'-',vis:o.visible,r:Math.round(r),mat:m&&m.type,maps:maps,mapKind:(m&&m.map&&m.map.mapping)||null,side:m&&m.side}); });
  return out.slice(0,25); });
console.log('WHO '+JSON.stringify(who));
await browser.close(); server.close();
