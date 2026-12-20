import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8147,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:270,height:480});
await page.goto('http://127.0.0.1:8147/index.html?scale=0.25&post=0&aa=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const times=process.argv.slice(2).map(Number);
const out=await page.evaluate(tts=>{ const S=window.SCENE,T3=S.THREE; const res=[];
  for(const t of tts){
    let shot=null; try{ window.renderAt(t); }catch(e){ res.push({t,err:String(e).slice(0,80)}); continue; }
    const cam=S.cam; cam.updateMatrixWorld(true);
    // the subject group for the current shot, as the gate resolves it
    const subj=window.CURRENT_SUBJECT||null;
    const g=subj&&subj.group?subj.group:null;
    if(!g){ res.push({t,no:true}); continue; }
    const b=new T3.Box3().setFromObject(g);
    const pts=[]; for(const x of [b.min.x,b.max.x]) for(const y of [b.min.y,b.max.y]) for(const z of [b.min.z,b.max.z]) pts.push(new T3.Vector3(x,y,z).project(cam));
    const ys=pts.map(p=>p.y), xs=pts.map(p=>p.x);
    const lo=Math.min(...ys), hi=Math.max(...ys), xlo=Math.min(...xs), xhi=Math.max(...xs);
    res.push({t, ylo:+lo.toFixed(2), yhi:+hi.toFixed(2), xlo:+xlo.toFixed(2), xhi:+xhi.toFixed(2)});
  }
  return res;
}, times);
const BAND_LO=-0.740, BAND_HI=-0.573;
let hit=0;
for(const r of out){ if(r.err||r.no){ console.log(JSON.stringify(r)); continue; }
  const overlap = !(r.yhi < BAND_LO || r.ylo > BAND_HI) && !(r.xhi < -0.92 || r.xlo > 0.92);
  if(overlap) hit++;
  console.log(r.t, 'subj y', r.ylo, r.yhi, overlap?'IN BAND':'clear');
}
console.log('in band', hit, 'of', out.length);
await browser.close(); server.close();
