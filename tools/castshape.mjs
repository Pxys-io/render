import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8181,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:1080,height:1920});
await page.goto('http://127.0.0.1:8181/index.html?scale=1&post=0&aa=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const s=await page.evaluate(()=>{const S=window.SCENE;const c=S.qhCast[2];const out={keys:Object.keys(c)};
 out.fields={};for(const k of Object.keys(c)){const v=c[k];out.fields[k]=(v&&v.isObject3D)?('Object3D:'+v.type+':'+(v.name||'')+':vis='+v.visible+':cast='+v.castShadow):(typeof v);}
 // find any Object3D reachable and count meshes + castShadow
 const objs=[];for(const k of Object.keys(c)){const v=c[k];if(v&&v.isObject3D)objs.push(k);}
 out.objKeys=objs;
 if(objs.length){const r=c[objs[0]];let n=0,cs=0,layer=r.layers.mask;r.traverse(x=>{if(x.isMesh){n++;if(x.castShadow)cs++;}});out.mesh=n;out.castTrue=cs;out.layer=layer;}
 return out;});
console.log(JSON.stringify(s));
await browser.close(); server.close();
