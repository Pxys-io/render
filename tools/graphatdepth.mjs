import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8361,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:320,height:568});
await page.goto('http://127.0.0.1:8361/index.html?scale=1&post=0&aa=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const T=Number(process.argv[2]||146.9);
const out=await page.evaluate(tt=>{const S=window.SCENE,T3=S.THREE;
 const log=[]; window.__L=log;
 const chainVis=o=>{let p=o,v=true;while(p){if(p.visible===false)v=false;p=p.parent;}return v;};
 const rootOf=o=>{let p=o;while(p.parent)p=p.parent;return p;};
 // instrument the shadow pass
 const sm=S.renderer.shadowMap, orig=sm.render.bind(sm);
 sm.render=function(lights,scene,camera){
   const figs=[]; scene.traverse(o=>{ if(o.name==='AuxScene'){ figs.push({chain:chainVis(o), rootIsScene:rootOf(o)===scene}); }});
   log.push({phase:'depth', sameScene:scene===S.scene, type:scene&&scene.type, kids:scene&&scene.children?scene.children.length:-1, nLights:lights?lights.length:-1, figTotal:figs.length, figVisible:figs.filter(f=>f.chain&&f.rootIsScene).length});
   return orig.call(this,lights,scene,camera);
 };
 window.renderAt(tt);
 sm.render=orig;
 const figsAfter=[]; S.scene.traverse(o=>{ if(o.name==='AuxScene'){ figsAfter.push(chainVis(o)&&rootOf(o)===S.scene); }});
 return {depth:log.slice(0,3), depthCalls:log.length, beautyVisibleFig:figsAfter.filter(Boolean).length, kidsAfter:S.scene.children.length};
},T);
console.log(JSON.stringify(out));
await browser.close(); server.close();
