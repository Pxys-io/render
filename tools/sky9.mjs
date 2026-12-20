import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
import { writePng } from './pngwrite.mjs';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary','.hdr':'application/octet-stream'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8581,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:1080,height:1920});
await page.goto('http://127.0.0.1:8581/index.html?scale=1&post=0&aa=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const T=Number(process.argv[2]||146.9);
const IDS=[['belfast','belfast_sunset_puresky.hdr'],['qwantani','qwantani_dusk_2_puresky_1k.hdr'],['kloofendal','kloofendal_48d_partly_cloudy_puresky_1k.hdr']];
await page.evaluate(async(ids)=>{
  const THREE=await import('three');
  const {RGBELoader}=await import('three/addons/loaders/RGBELoader.js');
  window.__S={THREE, loader:new RGBELoader(), pmrem:new THREE.PMREMGenerator(window.SCENE.renderer)};
  window.__S.pmrem.compileEquirectangularShader();
  window.__S.cache={};
  for(const id of ids){ const t=await window.__S.loader.loadAsync('/assets/hdri/'+id[1]); t.mapping=THREE.EquirectangularReflectionMapping; window.__S.cache[id[0]]=t; }
},IDS);
const shoot=async(f,apply,arg)=>{
  await page.evaluate(apply,arg);
  const r=await page.evaluate(()=>{const g=window.SCENE.renderer.getContext();const w=g.drawingBufferWidth,h=g.drawingBufferHeight,px=new Uint8Array(w*h*4);g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,px);let s='';const CH=0x8000;for(let i=0;i<px.length;i+=CH)s+=String.fromCharCode.apply(null,px.subarray(i,i+CH));return{s:btoa(s),w,h};});
  writePng(f,Buffer.from(r.s,'base64'),r.w,r.h,true); console.log('shot',f);
};
await shoot('/downloads/inshot_base.png',(tt)=>{ window.SCENE.scene.background=null; window.SCENE.scene.environment=null; window.renderAt(tt); },T);
for(const [id,ei] of [['belfast',0.25]]){
  const list=await page.evaluate(async()=>{ const S=window.SCENE; const out=[];
    S.scene.traverse(o=>{ if(o.isMesh&&o.geometry){ o.geometry.computeBoundingSphere&&o.geometry.computeBoundingSphere();
      const r=o.geometry.boundingSphere?o.geometry.boundingSphere.radius:0;
      const p=new (S.cam.position.constructor)(); o.getWorldPosition(p);
      if(r>80||p.distanceTo(S.cam.position)>120){ out.push({name:o.name||'(unnamed)',r:Math.round(r),d:Math.round(p.distanceTo(S.cam.position)),vis:o.visible,mat:o.material&&o.material.type,map:!!(o.material&&o.material.map)}); } }); return out; });
  console.log('FAR MESHES '+JSON.stringify(list));
  await shoot('/downloads/sky8_'+id+'.png',(arg)=>{ const S=window.SCENE; window.renderAt(arg.tt);
    // the film's own sky dome (radius 600) sits in front of any HDRI - hide big spheres so the
    // HDRI itself is what the camera sees
    S.scene.traverse(o=>{ if(o.isMesh&&o.geometry&&o.geometry.parameters&&o.geometry.parameters.radius>30) o.visible=false; });
    const t=window.__S.cache[arg.id]; S.scene.background=new window.__S.THREE.Color(0xff00ff); S.scene.environment=window.__S.pmrem.fromEquirectangular(t).texture;
    S.scene.environmentIntensity=arg.ei;
    S.scene.backgroundIntensity=1.0;
    S.renderer.render(S.scene,S.cam); },{tt:T,id:id,ei:ei});
}
await browser.close(); server.close();
