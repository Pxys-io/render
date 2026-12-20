import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8201,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:1080,height:1920});
await page.goto('http://127.0.0.1:8201/index.html?scale=1&post=0&aa=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const T=Number(process.argv[2]||146.9);
const out=await page.evaluate(tt=>{const S=window.SCENE,T3=S.THREE; window.renderAt(tt);
 const res={aux:[],frustum:null};
 const chainVis=o=>{let p=o,v=true;while(p){if(p.visible===false)v=false;p=p.parent;}return v;};
 S.scene.traverse(o=>{ if(o.name==='AuxScene'){ let n=0; o.traverse(x=>{if(x.isMesh)n++;});
   const wp=new T3.Vector3(); o.getWorldPosition(wp);
   res.aux.push({n, vis:o.visible, chain:chainVis(o), layer:o.layers.mask, parent:(o.parent&&(o.parent.name||o.parent.type))||null, wp:wp.toArray().map(v=>+v.toFixed(2))});}});
 // shadow camera + figure bbox in light space
 let k=null; S.scene.traverse(o=>{if(o.isDirectionalLight&&o.castShadow)k=o;});
 const sc=k.shadow.camera; sc.updateMatrixWorld(true); sc.updateProjectionMatrix();
 const fig=S.qhCast[0].group; const box=new T3.Box3().setFromObject(fig);
 const p=box.getCenter(new T3.Vector3());
 const local=p.clone().applyMatrix4(sc.matrixWorldInverse);
 const ndc=local.clone().project(sc);
 res.frustum={camLeft:sc.left,camRight:sc.right,camTop:sc.top,camBottom:sc.bottom,near:sc.near,far:sc.far,
   figCenterWorld:p.toArray().map(v=>+v.toFixed(2)), lightSpace:local.toArray().map(v=>+v.toFixed(2)), ndc:ndc.toArray().map(v=>+v.toFixed(3)),
   inside:(ndc.x>-1&&ndc.x<1&&ndc.y>-1&&ndc.y<1&&ndc.z>-1&&ndc.z<1)};
 // also count visible meshes total and visible near the figure
 let visMeshes=0; S.scene.traverse(o=>{if(o.isMesh&&chainVis(o))visMeshes++;});
 res.visMeshes=visMeshes;
 res.figChainVis=chainVis(fig);
 return res;});
console.log(JSON.stringify(out,null,1));
await browser.close(); server.close();
