import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8281,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:1080,height:1920});
await page.goto('http://127.0.0.1:8281/index.html?scale=1&post=0&aa=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const T=Number(process.argv[2]||146.9);
const readMap=async()=>await page.evaluate(()=>{const S=window.SCENE;let k=null;S.scene.traverse(o=>{if(o.isDirectionalLight&&o.castShadow)k=o;});const rt=k.shadow.map;const sz=rt.width;const px=new Uint8Array(sz*sz*4);S.renderer.readRenderTargetPixels(rt,0,0,sz,sz,px);let dark=0;for(let i=0;i<px.length;i+=4)if(px[i]<250||px[i+1]<250||px[i+2]<250)dark++;return dark;});
const step=async(label,fn)=>{ if(fn) await page.evaluate(fn,T); const d=await readMap(); console.log(label+' dark='+d); return d; };
const E=Number(process.argv[3]||0);
if(E>0){ await page.evaluate(({tt,e})=>{const S=window.SCENE,T3=S.THREE;let k=null;S.scene.traverse(o=>{if(o.isDirectionalLight&&o.castShadow)k=o;});
 const d0=k.position.clone().sub(k.target.position).normalize();const az=Math.atan2(d0.x,d0.z);const er=e*Math.PI/180;
 const dir=new T3.Vector3(Math.sin(az)*Math.cos(er),Math.sin(er),Math.cos(az)*Math.cos(er)).normalize();
 k.position.copy(k.target.position).add(dir.multiplyScalar(60));k.updateMatrixWorld(true);window.renderAt(tt);},{tt:T,e:E}); }
else { await page.evaluate(tt=>window.renderAt(tt),T); }
const A=await step('A_base');
// B: culling off on figures
const B=await step('B_figNoCull',()=>{const S=window.SCENE;S.scene.traverse(o=>{if(o.name==='AuxScene')o.traverse(x=>{if(x.isMesh){x.frustumCulled=false;}});});S.renderer.render(S.scene,S.cam);});
// C: world hidden, figures casting
const C=await step('C_worldOff',()=>{const S=window.SCENE;S.world.visible=false;if(S.city)S.city.visible=false;S.renderer.render(S.scene,S.cam);});
// D: world hidden, figures not casting
const D=await step('D_worldOff_figOff',()=>{const S=window.SCENE;S.scene.traverse(o=>{if(o.name==='AuxScene')o.traverse(x=>{if(x.isMesh)x.castShadow=false;});});S.renderer.render(S.scene,S.cam);});
console.log('SUMMARY A='+A+' B='+B+' C='+C+' D='+D+' figContributionWorldOn='+(A-B)+' figContributionWorldOff='+(C-D));
await browser.close(); server.close();
