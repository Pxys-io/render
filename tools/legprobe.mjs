import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8561,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:320,height:568});
await page.goto('http://127.0.0.1:8561/index.html?scale=1&post=0&aa=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const out=await page.evaluate(async()=>{
  const M=await import('/src_shared/blockbody.js');
  const S=window.SCENE; window.NORENDER=true; window.renderAt(2.3);
  const data={x:0,z:0,rotY:0,height:0.76,skin:'#e0ac69',bottomColor:'#2b3a55',shoeColor:'#1e1e22',shoes:'sneakers',
    topColor:'#c0392b',topAccent:'#eeeeee',pattern:'plain',top:'shirt',bodyShape:'default',torsoW:1.0,limbT:1.0,
    bottom:'pants',headS:0.95,headShape:'classicCyl',hair:'short',hairColor:'#2a1a0a',hairTip:'#2a1a0a',
    hat:'none',hatColor:'#333333',hatAccent:'#999999',accessory:'none'};
  const f=M.buildCharacterRig(data);
  f.root.updateMatrixWorld(true);
  const V=S.THREE?S.THREE.Vector3:null;
  const rows=[];
  for(const side of ['leftLeg','rightLeg']){
    const L=f[side]; if(!L){rows.push({side,missing:true});continue;}
    for(const part of ['hip','knee']){
      const g=L[part]; if(!g){rows.push({side,part,missing:true});continue;}
      g.updateMatrixWorld(true);
      const p=new (g.position.constructor)(); g.getWorldPosition(p);
      let lo=1e9,hi=-1e9,n=0;
      g.traverse(o=>{ if(o.isMesh){ n++; o.geometry.computeBoundingBox(); const bx=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld); lo=Math.min(lo,bx.min.y); hi=Math.max(hi,bx.max.y); } });
      rows.push({side,part,y:+p.y.toFixed(3),x:+p.x.toFixed(3),meshes:n,yMin:+lo.toFixed(3),yMax:+hi.toFixed(3),vis:g.visible});
    }
  }
  // where is the hips group and the lowest vertex of the whole body
  let lo=1e9,hi=-1e9; f.root.traverse(o=>{ if(o.isMesh){ o.geometry.computeBoundingBox(); const bx=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld); lo=Math.min(lo,bx.min.y); hi=Math.max(hi,bx.max.y);} });
  return {rows, bodyMinY:+lo.toFixed(3), bodyMaxY:+hi.toFixed(3), hipsY:+f.hips.position.y.toFixed(3)};
});
console.log(JSON.stringify(out));
await browser.close(); server.close();
