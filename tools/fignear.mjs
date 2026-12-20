import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8211,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:1080,height:1920});
await page.goto('http://127.0.0.1:8211/index.html?scale=1&post=0&aa=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const T=Number(process.argv[2]||146.9);
const info=await page.evaluate(tt=>{const S=window.SCENE,T3=S.THREE; window.renderAt(tt);
 S.scene.updateMatrixWorld(true);
 let cam=S.camera||null; if(!cam){S.scene.traverse(o=>{if(!cam&&o.isPerspectiveCamera)cam=o;});} const cp=new T3.Vector3(); cam.getWorldPosition(cp);
 let k=null; S.scene.traverse(o=>{if(o.isDirectionalLight&&o.castShadow)k=o;});
 const sc=k.shadow.camera; sc.updateMatrixWorld(true);
 const lp=new T3.Vector3(); sc.getWorldPosition(lp);
 const r={cam:cp.toArray().map(v=>+v.toFixed(2)), shadowCamPos:lp.toArray().map(v=>+v.toFixed(2)),
   bounds:[sc.left,sc.right,sc.top,sc.bottom,sc.near,sc.far], near:[], meshesNearCam:0};
 // nearest visible AuxScene to the camera
 const cands=[]; S.scene.traverse(o=>{ if(o.name==='AuxScene'){ let p=o,v=true; while(p){if(p.visible===false)v=false;p=p.parent;}
   if(!v)return; const wp=new T3.Vector3(); o.getWorldPosition(wp); cands.push({o,d:wp.distanceTo(cp),wp:wp.toArray().map(x=>+x.toFixed(2))});}});
 cands.sort((a,b)=>a.d-b.d);
 r.cands=cands.slice(0,3).map(c=>({d:+c.d.toFixed(2),wp:c.wp}));
 if(cands[0]){ const f=cands[0].o; let n=0,cs=0; f.traverse(x=>{if(x.isMesh){n++;if(x.castShadow)cs++;}}); r.heroMeshes=n; r.heroCast=cs;
   const box=new T3.Box3().setFromObject(f); const c=box.getCenter(new T3.Vector3());
   const loc=c.clone().applyMatrix4(sc.matrixWorldInverse);
   r.heroBoxCenter=c.toArray().map(v=>+v.toFixed(2)); r.heroLightSpace=loc.toArray().map(v=>+v.toFixed(2));
   r.heroInBox=(loc.x>sc.left&&loc.x<sc.right&&loc.y>sc.bottom&&loc.y<sc.top&&loc.z>-sc.far&&loc.z<-sc.near);
   r.heroParentChain=(()=>{let p=f,out=[];while(p){out.push((p.name||p.type)+(p.visible===false?'(HIDDEN)':''));p=p.parent;}return out;})();}
 // how many meshes sit within 6 units of camera
 S.scene.traverse(o=>{ if(o.isMesh){ let p=o,v=true; while(p){if(p.visible===false)v=false;p=p.parent;} if(!v)return;
   const wp=new T3.Vector3(); o.getWorldPosition(wp); if(wp.distanceTo(cp)<6) r.meshesNearCam++; }});
 window.__hero=cands[0]?cands[0].o:null;
 return r;});
console.log(JSON.stringify(info,null,1));
const readMap=async()=>await page.evaluate(()=>{const S=window.SCENE;let k=null;S.scene.traverse(o=>{if(o.isDirectionalLight&&o.castShadow)k=o;});const rt=k.shadow.map;const sz=rt.width;const px=new Uint8Array(sz*sz*4);S.renderer.readRenderTargetPixels(rt,0,0,sz,sz,px);let dark=0;for(let i=0;i<px.length;i+=4)if(px[i]<250||px[i+1]<250||px[i+2]<250)dark++;return{dark};});
const r2=await page.evaluate(tt=>{const S=window.SCENE,T3=S.THREE;
 S.scene.traverse(x=>{if(x.isMesh)x.castShadow=false;});
 let cam=S.camera||null; if(!cam){S.scene.traverse(o=>{if(!cam&&o.isPerspectiveCamera)cam=o;});} const cp=new T3.Vector3(); cam.getWorldPosition(cp);
 let set=0; S.scene.traverse(o=>{ if(o.isMesh){ let p=o,v=true; while(p){if(p.visible===false)v=false;p=p.parent;} if(!v)return;
   const wp=new T3.Vector3(); o.getWorldPosition(wp); if(wp.distanceTo(cp)<6){o.castShadow=true;set++;} }});
 window.renderAt(tt); return {set};});
console.log('NEARONLY_set '+JSON.stringify(r2));
console.log('NEARONLY_map '+JSON.stringify(await readMap()));
await browser.close(); server.close();
