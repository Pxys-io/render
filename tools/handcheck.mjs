import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8144,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:540,height:960});
await page.goto('http://127.0.0.1:8144/index.html?scale=0.5&post=0&aa=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const T=Number(process.argv[2]||100.5);
const out=await page.evaluate(tt=>{ const S=window.SCENE,T3=S.THREE; window.renderAt(tt);
  const rows=[];
  const check=(label,root)=>{ if(!root) return;
    let hands=0, arms=0, minY=null, handMinY=null;
    root.traverse(o=>{ if(!o.isMesh||!o.visible) return;
      if(/hand/i.test(o.name||'')){ hands++; const b=new T3.Box3().setFromObject(o); if(handMinY===null||b.min.y<handMinY) handMinY=+b.min.y.toFixed(2); }
      if(/arm|fore|shoulder|sleeve/i.test(o.name||'')){ arms++; const b=new T3.Box3().setFromObject(o); if(minY===null||b.min.y<minY) minY=+b.min.y.toFixed(2); }
    });
    rows.push({who:label, hands, arms, armLowY:minY, handLowY:handMinY});
  };
  (S.qhCast||[]).forEach((a,i)=>check('qhCast'+i, a.group||a));
  if(S.crowd&&S.crowd.members) S.crowd.members.slice(0,6).forEach((m,i)=>check('crowd'+i, m.group||m));
  if(S.walker) check('walker', S.walker.group||S.walker);
  if(S.dog) check('dog', S.dog.group||S.dog);
  return rows;
}, T);
console.log(JSON.stringify(out,null,0));
await browser.close(); server.close();
