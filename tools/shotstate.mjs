import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8381,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:320,height:568});
await page.goto('http://127.0.0.1:8381/index.html?scale=1&post=0&aa=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const out=await page.evaluate(()=>{const S=window.SCENE,T3=S.THREE; window.NORENDER=true;
 const rows=[];
 for(const [name,start,end] of window.SHOTNAMES()){
   const t=(start+end)/2;
   try{ window.renderAt(t); }catch(e){ rows.push({shot:name,err:String(e.message).slice(0,40)}); continue; }
   let k=null; S.scene.traverse(o=>{if(o.isDirectionalLight&&o.castShadow)k=o;});
   const d=k.position.clone().sub(k.target.position).normalize();
   rows.push({shot:name,t:+t.toFixed(1),world:S.world.visible,city:S.city.visible,hall:S.hall.visible,elev:+(Math.asin(Math.max(-1,Math.min(1,d.y)))*180/Math.PI).toFixed(1)});
 }
 // collapse: per shot name, the range of elevations
 const by={}; rows.forEach(r=>{ if(!by[r.shot]) by[r.shot]={world:[],city:[],elev:[]}; by[r.shot].world.push(r.world); by[r.shot].city.push(r.city); by[r.shot].elev.push(r.elev); });
 const sum=Object.entries(by).map(([n,v])=>({shot:n,world:v.world[0],city:v.city[0],elevMin:Math.min(...v.elev),elevMax:Math.max(...v.elev)}));
 return sum;
});
console.log(JSON.stringify(out));
await browser.close(); server.close();
