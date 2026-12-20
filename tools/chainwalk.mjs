import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8521,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:1280,height:800});
page.on('pageerror',e=>console.log('PAGEERR',String(e).slice(0,160)));
const f=fs.readdirSync('/downloads').find(n=>/BlockVillage/i.test(n));
await page.goto('http://127.0.0.1:8521/'+encodeURIComponent(f),{waitUntil:'domcontentloaded'});
await page.waitForFunction('typeof buildCharacterRig === "function"',{timeout:60000});
await new Promise(r=>setTimeout(r,2500));
const out=await page.evaluate(()=>{
  const data={x:0,z:0,rotY:0,height:1.0,skin:'#e0ac69',bottomColor:'#2b3a55',shoeColor:'#222',shoes:'sneakers',
    topColor:'#c0392b',topAccent:'#eee',pattern:'plain',top:'shirt',bodyShape:'default',torsoW:1.0,limbT:1.0,
    bottom:'pants',headS:1.0,headShape:'classicCyl',hair:'short',hairColor:'#2a1a0a',hairTip:'#2a1a0a',
    hat:'none',hatColor:'#333',hatAccent:'#999',accessory:'none'};
  const rig=buildCharacterRig(data);
  const lines=[];
  (function walk(o,d){ if(d>6) return;
    const kind=o.isMesh?'mesh':(o.isGroup?'group':o.type);
    const name=o.name||'';
    lines.push(' '.repeat(d*2)+kind+(name?(' ['+name+']'):'')+(o.isMesh&&o.geometry?(' '+o.geometry.type):''));
    o.children.forEach(c=>walk(c,d+1));
  })(rig,0);
  // joint count: groups with children that have mesh children
  let groups=0,meshes=0; rig.traverse(o=>{ if(o.isMesh)meshes++; if(o.isGroup)groups++; });
  return {lines:lines.slice(0,70), groups, meshes, total:lines.length};
});
console.log(JSON.stringify(out,null,0).slice(0,3500));
await browser.close(); server.close();
