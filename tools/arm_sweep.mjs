import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8097,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage();
await page.setViewport({width:540,height:960,deviceScaleFactor:0.5});
page.on('pageerror',e=>console.error('PAGE ERROR:',e.message));
await page.goto('http://127.0.0.1:8097/index.html?scale=0.25&post=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true || window.ERR',{timeout:90000});
const shots=await page.evaluate(()=>window.SHOTNAMES());
const rows=[];
for(let i=0;i<shots.length;i++){
  const [name,s,e]=shots[i];
  const r=await page.evaluate((t)=>{
    const S=window.SCENE, THREE=S.THREE;
    window.renderAt(t);
    S.cam.updateMatrixWorld(); S.cam.updateProjectionMatrix();
    const fwd=new THREE.Vector3(); S.cam.getWorldDirection(fwd);
    const people=[['boy',S.qhCast[0]],['mother',S.qhCast[1]],['father',S.qhCast[2]],['grandad',S.qhCast[3]],['walker',S.walker]];
    const res=[];
    for(const [n,o] of people){
      const a=o&&(o.group||o); if(!a||!a.visible) continue;
      for(const limb of ['armL','armR']){
        const node=o[limb]; if(!node) continue;
        node.updateWorldMatrix(true,false);
        const q=new THREE.Quaternion(); node.getWorldQuaternion(q);
        const up=new THREE.Vector3(0,1,0).applyQuaternion(q).normalize();
        const bb=new THREE.Box3().setFromObject(node);
        const size=bb.getSize(new THREE.Vector3());
        // the limb's long axis, signed so it points from the joint toward the far end
        const c=bb.getCenter(new THREE.Vector3());
        const pivot=new THREE.Vector3(); node.getWorldPosition(pivot);
        const axis=(c.clone().sub(pivot)).normalize();
        const far=c.clone().addScaledVector(axis, size.length()*0.5);
        const p0=pivot.clone().project(S.cam), p1=far.clone().project(S.cam);
        if(p0.z>0.99||p1.z>0.99||Math.abs(p0.x)>2||Math.abs(p1.x)>2) continue;
        const dx=p1.x-p0.x, dy=p1.y-p0.y;
        const screen=Math.hypot(dx,dy);
        if(screen>1.6) continue;                     // nonsense projection, not a real arm
        const angleDeg=Math.atan2(Math.abs(dy),Math.abs(dx))*180/Math.PI;
        const endOn=Math.abs(axis.dot(fwd));
        res.push({who:n,limb,screen:+screen.toFixed(3),angleDeg:+angleDeg.toFixed(0),endOn:+endOn.toFixed(2)});
      }
    }
    return res;
  }, s+(e-s)*0.5);
  for(const a of r){
    const beam = a.screen>0.20 && a.angleDeg<25;
    const stub = a.endOn>0.88 && a.screen<0.18;
    // foreshortened but unreadable: the arm points at the lens at an angle, so it is neither
    // a beam across the frame nor a stub, and still reads as a slab with a block on the end
    const slab = !beam && !stub && a.endOn>0.55 && a.screen>0.18 && a.angleDeg<40;
    const tag = beam?'BEAM':stub?'STUB':slab?'SLAB':null;
    if(tag) rows.push(`${i}\t${name}\t${s.toFixed(1)}s\t${a.who}.${a.limb}\t${tag}\tscreen=${a.screen} angle=${a.angleDeg}deg endOn=${a.endOn}`);
  }
}
console.log(rows.length? rows.join('\n') : 'clean');
console.log('FLAGGED', rows.length);
await browser.close(); server.close();
