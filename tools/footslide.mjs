import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8471,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:320,height:568});
await page.goto('http://127.0.0.1:8471/index.html?scale=1&post=0&aa=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const out=await page.evaluate(async()=>{
  const THREE=await import('three');
  const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
  const S=window.SCENE; window.NORENDER=true;
  const gltf=await new GLTFLoader().loadAsync('/assets/test/clothedman.glb');
  gltf.scene.updateMatrixWorld(true);
  let sk=null; gltf.scene.traverse(o=>{ if(o.isSkinnedMesh&&!sk)sk=o; });
  const cast=S.qhCast[0].group; const cb=new THREE.Box3().setFromObject(cast); const castH=cb.max.y-cb.min.y;
  const rb=new THREE.Box3().setFromObject(gltf.scene); const k=castH/(rb.max.y-rb.min.y);
  const wrap=new THREE.Group(); gltf.scene.scale.setScalar(k); gltf.scene.position.y=-rb.min.y*k;
  wrap.add(gltf.scene); S.scene.add(wrap);
  gltf.scene.traverse(o=>{ if(o.isMesh){o.castShadow=true;o.receiveShadow=true;} if(o.isSkinnedMesh)o.frustumCulled=false; });
  const bone=n=>sk.skeleton.bones.find(b=>b.name===n);
  const map={armL:['LeftArm'],armR:['RightArm'],legL:['LeftUpLeg'],legR:['RightUpLeg'],head:['Head']};
  const ch={},bind={};
  for(const [n,names] of Object.entries(map)){ ch[n]=new THREE.Object3D(); bind[n]=names.map(x=>{const b=bone(x);return b?{b,q:b.quaternion.clone()}:null;}); }
  const sync=()=>{ for(const n of Object.keys(ch)){ const c=ch[n];
    const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(c.rotation.x,c.rotation.y,c.rotation.z,'XYZ'));
    for(const t of bind[n]) if(t) t.b.quaternion.copy(t.q).multiply(q); } gltf.scene.updateMatrixWorld(true); };
  const L=bone('LeftFoot'), R=bone('RightFoot');
  const rows=[];
  for(let t=21.0;t<=23.4;t+=0.3){
    window.renderAt(t);
    const s=window.SHOTAT(t); const who=s&&s.subject&&window.ACTORS[s.subject]&&window.ACTORS[s.subject]();
    const c=who?(who.group||who):cast;
    const wp=new THREE.Vector3(); c.updateWorldMatrix(true,true); c.getWorldPosition(wp);
    wrap.position.set(wp.x,wp.y,wp.z); wrap.rotation.y=c.rotation.y+(c.model?c.model.rotation.y:0);
    for(const n of Object.keys(map)){ const src=who&&who[n]; if(src&&src.rotation) ch[n].rotation.copy(src.rotation); }
    sync();
    const lp=new THREE.Vector3(); L.getWorldPosition(lp);
    const rp=new THREE.Vector3(); R.getWorldPosition(rp);
    rows.push({t:+t.toFixed(1), lx:+lp.x.toFixed(3), ly:+lp.y.toFixed(3), rx:+rp.x.toFixed(3), ry:+rp.y.toFixed(3)});
  }
  // planted foot = the lower one each frame; measure its horizontal travel while planted
  let slide=0;
  for(let i=1;i<rows.length;i++){
    const a=rows[i-1], b=rows[i];
    const aLow = a.ly<=a.ry, bLow = b.ly<=b.ry;
    if(aLow&&bLow) slide+=Math.hypot(b.lx-a.lx,0);
    else if(!aLow&&!bLow) slide+=Math.hypot(b.rx-a.rx,0);
  }
  return {rows, slideTotal:+slide.toFixed(3), groundY:rows[0].ly};
});
console.log(JSON.stringify(out));
await browser.close(); server.close();
