import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
import { writePng } from './pngwrite.mjs';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8161,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:1080,height:1920});
await page.goto('http://127.0.0.1:8161/index.html?scale=1&post=0&aa=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const T=Number(process.argv[2]||146.9);
const grab=async(f)=>{ const r=await page.evaluate(()=>{const g=window.SCENE.renderer.getContext();const w=g.drawingBufferWidth,h=g.drawingBufferHeight,px=new Uint8Array(w*h*4);g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,px);let s='';const CH=0x8000;for(let i=0;i<px.length;i+=CH)s+=String.fromCharCode.apply(null,px.subarray(i,i+CH));return{s:btoa(s),w,h};});const buf=Buffer.from(r.s,'base64');writePng(f,buf,r.w,r.h,true);return buf; };

const struct=await page.evaluate(()=>{const S=window.SCENE;const out={roots:[]};
 for(const c of S.scene.children){ out.roots.push({name:c.name||'(anon)',type:c.type,vis:c.visible}); }
 out.castKeys=Object.keys(S.qhCast||{});
 return out;});
console.log('STRUCT '+JSON.stringify(struct));
await page.evaluate(tt=>window.renderAt(tt),T); const A=await grab('/downloads/shd_A_on.png');
await page.evaluate(()=>{const S=window.SCENE;window.__cf=[];S.scene.traverse(x=>{if(x.isMesh){window.__cf.push([x,x.castShadow]);x.castShadow=false;}});});
await page.evaluate(tt=>window.renderAt(tt),T); const B=await grab('/downloads/shd_B_off.png');
let diff=0,maxd=0;for(let i=0;i<A.length;i+=4){const d=Math.abs(A[i]-B[i])+Math.abs(A[i+1]-B[i+1])+Math.abs(A[i+2]-B[i+2]);if(d>6)diff++;if(d>maxd)maxd=d;}
console.log('DIFF shadowOn_vs_off pixels='+diff+' max='+maxd+' total='+(A.length/4));
await page.evaluate(()=>{window.__cf.forEach(([x,v])=>x.castShadow=v);});
await page.evaluate(tt=>window.renderAt(tt),T);
const m=await page.evaluate(()=>{const S=window.SCENE;let k=null;S.scene.traverse(o=>{if(o.isDirectionalLight&&o.castShadow)k=o;});
 const rt=k.shadow.map; if(!rt)return{err:'nomap'};const sz=rt.width;const px=new Uint8Array(sz*sz*4);S.renderer.readRenderTargetPixels(rt,0,0,sz,sz,px);
 let dark=0;for(let i=0;i<px.length;i+=4)if(px[i]<250||px[i+1]<250||px[i+2]<250)dark++;
 // control: read the main canvas into a target we know is non-empty
 const ctl=S.renderer.getRenderTarget(); return {sz,dark,total:sz*sz,mapSize:k.shadow.mapSize.x,lightPos:k.position.toArray().map(v=>+v.toFixed(2)),target:k.target.position.toArray().map(v=>+v.toFixed(2)),camNear:k.shadow.camera.near,camFar:k.shadow.camera.far,bias:k.shadow.bias,nb:k.shadow.normalBias};});
console.log('MAP '+JSON.stringify(m));
await browser.close(); server.close();
