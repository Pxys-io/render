import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8171,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:1080,height:1920});
await page.goto('http://127.0.0.1:8171/index.html?scale=1&post=0&aa=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const T=Number(process.argv[2]||146.9);
const keyInfo=await page.evaluate(()=>{const S=window.SCENE;const out={cast:[]};
 for(const k of Object.keys(S.qhCast||{})){const c=S.qhCast[k]; const r=c&&c.root?c.root:c; const isObj=r&&typeof r.traverse==='function';
   let n=0,castN=0; if(isObj)r.traverse(x=>{if(x.isMesh){n++;if(x.castShadow)castN++;}});
   out.cast.push({k,isObj,name:isObj?(r.name||'?'):typeof r,n,castN,layer:isObj?r.layers.mask:null,vis:isObj?r.visible:null});}
 return out;});
console.log('CAST '+JSON.stringify(keyInfo));
const readMap=async()=>await page.evaluate(()=>{const S=window.SCENE;let k=null;S.scene.traverse(o=>{if(o.isDirectionalLight&&o.castShadow)k=o;});const rt=k.shadow.map;if(!rt)return{err:'nomap'};const sz=rt.width;const px=new Uint8Array(sz*sz*4);S.renderer.readRenderTargetPixels(rt,0,0,sz,sz,px);let dark=0;for(let i=0;i<px.length;i+=4)if(px[i]<250||px[i+1]<250||px[i+2]<250)dark++;return{sz,dark};});
// baseline all cast
await page.evaluate(tt=>window.renderAt(tt),T);
console.log('ALL '+JSON.stringify(await readMap()));
// figure only
const res=await page.evaluate(tt=>{const S=window.SCENE;
 S.scene.traverse(x=>{if(x.isMesh)x.castShadow=false;});
 const c=S.qhCast[2]; const r=c&&c.root?c.root:c; let n=0;
 if(r&&r.traverse) r.traverse(x=>{if(x.isMesh){x.castShadow=true;n++;}});
 window.renderAt(tt); return {set:n};});
console.log('FIGONLY_set '+JSON.stringify(res));
console.log('FIGONLY '+JSON.stringify(await readMap()));
await browser.close(); server.close();
