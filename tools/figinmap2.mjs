import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8191,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:1080,height:1920});
await page.goto('http://127.0.0.1:8191/index.html?scale=1&post=0&aa=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const T=Number(process.argv[2]||146.9);
const info=await page.evaluate(tt=>{const S=window.SCENE;window.renderAt(tt);
 const out=[];for(const k of Object.keys(S.qhCast||{})){const c=S.qhCast[k];const g=c.group;
   let n=0,cs=0; g.traverse(x=>{if(x.isMesh){n++;if(x.castShadow)cs++;}});
   out.push({k,gvis:g.visible,mvis:c.model.visible,n,cs,layer:g.layers.mask,pos:g.position.toArray().map(v=>+v.toFixed(2))});}
 return out;});
console.log('CAST '+JSON.stringify(info));
const readMap=async()=>await page.evaluate(()=>{const S=window.SCENE;let k=null;S.scene.traverse(o=>{if(o.isDirectionalLight&&o.castShadow)k=o;});const rt=k.shadow.map;const sz=rt.width;const px=new Uint8Array(sz*sz*4);S.renderer.readRenderTargetPixels(rt,0,0,sz,sz,px);let dark=0;for(let i=0;i<px.length;i+=4)if(px[i]<250||px[i+1]<250||px[i+2]<250)dark++;return{sz,dark};});
await page.evaluate(tt=>window.renderAt(tt),T);
console.log('ALL '+JSON.stringify(await readMap()));
const r=await page.evaluate(tt=>{const S=window.SCENE;
 S.scene.traverse(x=>{if(x.isMesh)x.castShadow=false;});
 let set=0;for(const k of Object.keys(S.qhCast||{})){const g=S.qhCast[k].group;if(g.visible){g.traverse(x=>{if(x.isMesh){x.castShadow=true;set++;}});}}
 window.renderAt(tt);return{set};});
console.log('VISONLY_set '+JSON.stringify(r));
console.log('VISONLY '+JSON.stringify(await readMap()));
await browser.close(); server.close();
