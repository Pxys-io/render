import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8541,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:320,height:568});
page.on('pageerror',e=>console.log('PAGEERR',String(e).slice(0,200)));
await page.goto('http://127.0.0.1:8541/index.html?scale=1&post=0&aa=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const out=await page.evaluate(async()=>{
  const M=await import('/src_shared/blockbody.js');
  const data={x:0,z:0,rotY:0,height:1.0,skin:'#e0ac69',bottomColor:'#2b3a55',shoeColor:'#222',shoes:'sneakers',
    topColor:'#c0392b',topAccent:'#eeeeee',pattern:'plain',top:'shirt',bodyShape:'default',torsoW:1.0,limbT:1.0,
    bottom:'pants',headS:1.0,headShape:'classicCyl',hair:'short',hairColor:'#2a1a0a',hairTip:'#2a1a0a',
    hat:'none',hatColor:'#333333',hatAccent:'#999999',accessory:'none'};
  const rig=M.buildCharacterRig(data);
  const shape={isObject3D:!!(rig&&rig.isObject3D), type:rig&&rig.type, keys:rig?Object.keys(rig).slice(0,12):null};
  const lines=[];
  try{ (function walk(o,d){ if(!o||d>5) return;
    lines.push(' '.repeat(d*2)+(o.isMesh?'mesh':(o.isGroup?'group':o.type))+(o.name?(' ['+o.name+']'):''));
    (o.children||[]).forEach(c=>walk(c,d+1));
  })(rig.root,0); }catch(e){ lines.push('WALKERR '+e.message); }
  let meshes=0,groups=0; if(rig.root&&rig.root.traverse) rig.root.traverse(o=>{ if(o.isMesh)meshes++; if(o.isGroup)groups++; });
  const limb=(x)=>x?Object.keys(x).map(k=>k+':'+(x[k]&&x[k].type?x[k].type:(typeof x[k]))):null;
  lines.push('LEFTARM '+JSON.stringify(limb(rig.leftArm)));
  lines.push('LEFTLEG '+JSON.stringify(limb(rig.leftLeg)));
  if(rig.leftArm&&rig.leftArm.sh) lines.push('SH children '+rig.leftArm.sh.children.length+' ELBOW children '+(rig.leftArm.elbow?rig.leftArm.elbow.children.length:'none'));
  if(rig.leftLeg) lines.push('LEG keys '+JSON.stringify(limb(rig.leftLeg)));
  return {shape, lines, meshes, groups};
});
console.log('SHAPE '+JSON.stringify(out.shape));
console.log('MESHES '+out.meshes+' GROUPS '+out.groups);
console.log(out.lines.join('\n').slice(0,3000));
await browser.close(); server.close();
