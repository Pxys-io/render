import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8106,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:540,height:960});
page.on('pageerror',e=>console.error('PAGE ERROR:',e.message));
await page.goto('http://127.0.0.1:8106/index.html?scale=1&post=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const t=Number(process.argv[2]||169.6);
const res=await page.evaluate((tt)=>{
  window.renderAt(tt);
  const S=window.SCENE||{};
  const cast=(S.qhCast||[]).map((a,i)=>({name:'qhCast'+i, group:a.group||a}));
  if(S.walker) cast.push({name:'walker', group:S.walker.group||S.walker});
  if(S.crowd&&S.crowd.children) S.crowd.children.forEach((g,i)=>cast.push({name:'crowd'+i, group:g}));
  const rows=[];
  for(const c of cast){
    const g=c.group; if(!g||!g.updateMatrixWorld) continue;
    g.updateMatrixWorld(true);
    const inv=g.matrixWorld.clone().invert();
    g.traverse(o=>{
      if(!o.isMesh||!o.geometry) return;
      o.geometry.computeBoundingBox();
      const bb=o.geometry.boundingBox.clone().applyMatrix4(inv.multiply(o.matrixWorld));
      const cy=(bb.min.y+bb.max.y)/2;
      if(cy<1.0) return;
      rows.push({actor:c.name, name:o.name||'(none)',
        mat:(o.material&&o.material.color)?o.material.color.getHexString():'-',
        w:+((bb.max.x-bb.min.x)).toFixed(2), h:+((bb.max.y-bb.min.y)).toFixed(2),
        d:+((bb.max.z-bb.min.z)).toFixed(2), y:+cy.toFixed(2), vis:o.visible});
    });
  }
  rows.sort((p,q)=>p.actor.localeCompare(q.actor)||q.y-p.y);
  return {keys:Object.keys(S), rows};
}, t);
console.log('SCENE keys:',res.keys.join(','));
console.log(res.rows.map(r=>`${r.actor}\t${r.name}\t${r.mat}\t${r.w}x${r.h}x${r.d}\ty=${r.y}\tvis=${r.vis}`).join('\n'));
await browser.close(); server.close();
