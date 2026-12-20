import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
import { writePng } from './pngwrite.mjs';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8451,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:1080,height:1920});
await page.goto('http://127.0.0.1:8451/index.html?scale=1&post=0&aa=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const setup=await page.evaluate(async()=>{
  const THREE=await import('three');
  const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
  const S=window.SCENE;
  const gltf=await new GLTFLoader().loadAsync('/assets/test/clothedman.glb');
  gltf.scene.updateMatrixWorld(true);
  let sk=null; gltf.scene.traverse(o=>{ if(o.isSkinnedMesh&&!sk) sk=o; });
  // match the current cast actor's height so the beat's camera framing still means something
  const cast=S.qhCast[0].group;
  const cb=new THREE.Box3().setFromObject(cast); const castH=cb.max.y-cb.min.y;
  const rb=new THREE.Box3().setFromObject(gltf.scene); const rigH=rb.max.y-rb.min.y;
  const k=castH/Math.max(rigH,1e-6);
  const wrap=new THREE.Group();
  gltf.scene.scale.setScalar(k);
  gltf.scene.position.y=-rb.min.y*k;         // feet on the group origin
  wrap.add(gltf.scene); S.scene.add(wrap);
  wrap.visible=false;
  gltf.scene.traverse(o=>{ if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}
    // a skinned mesh keeps the bounding sphere it had in bind pose; once the skeleton moves it,
    // three culls it out of the beauty pass while the shadow pass still draws it - the figure
    // vanishes and leaves its shadow on the ground
    if(o.isSkinnedMesh) o.frustumCulled=false; });
  const bone=n=>sk.skeleton.bones.find(b=>b.name===n);
  const map={ armL:['LeftArm'], armR:['RightArm'], legL:['LeftUpLeg'], legR:['RightUpLeg'], head:['Head'] };
  const ch={}; const bind={};
  for(const [name,names] of Object.entries(map)){ ch[name]=new THREE.Object3D(); bind[name]=names.map(n=>{const b=bone(n);return b?{b,q:b.quaternion.clone()}:null;}); }
  const sync=()=>{ for(const n of Object.keys(ch)){ const c=ch[n];
      const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(c.rotation.x,c.rotation.y,c.rotation.z,'XYZ'));
      for(const t of bind[n]) if(t) t.b.quaternion.copy(t.q).multiply(q); }
    gltf.scene.updateMatrixWorld(true); };
  window.__B={wrap,ch,sync,sk,cast,actor:S.qhCast[0],castH:+castH.toFixed(2),k:+k.toFixed(3),hand:bone('LeftHand'),foot:bone('LeftFoot')};
  return {castH:+castH.toFixed(2), rigH:+rigH.toFixed(2), scale:+k.toFixed(3)};
});
console.log('SETUP '+JSON.stringify(setup));
const shot=async(t,file)=>{
  const stat=await page.evaluate(tt=>{const S=window.SCENE,B=window.__B,THREE=B.cast.parent?null:null;
    window.renderAt(tt);
    // the shot's own subject, asked of the film rather than guessed: the same lookup renderAt uses
    let A=null;
    try{ const s=window.SHOTAT(tt); const who=s&&s.subject&&window.ACTORS[s.subject]&&window.ACTORS[s.subject](); A=who||null; }catch(e){}
    if(!A) A=B.actor;
    const c=(A.group||A);
    const wp=new (Object.getPrototypeOf(B.hand.position).constructor)();
    c.updateWorldMatrix(true,true); c.getWorldPosition(wp);
    B.wrap.position.set(wp.x,wp.y,wp.z);   // the actor's own ground height, not zero
    B.wrap.rotation.y=c.rotation.y + (c.model? c.model.rotation.y:0);
    for(const n of ['armL','armR','legL','legR','head']){
      const src=A[n]; if(src&&src.rotation) B.ch[n].rotation.copy(src.rotation);
    }
    window.__LASTA=A&&(A.name||'?');
    B.sync();
    B.wrap.visible=true;
    // hide the current cast so only the rig is on screen
    const saved=[]; S.qhCast.forEach(a=>{saved.push([a.group,a.group.visible]); a.group.visible=false;});
    S.renderer.render(S.scene,S.cam);
    const hp=new (Object.getPrototypeOf(B.hand.position).constructor)(); B.hand.getWorldPosition(hp);
    const fp=new (Object.getPrototypeOf(B.hand.position).constructor)(); B.foot.getWorldPosition(fp);
    saved.forEach(([g,v])=>g.visible=v);
    return {t:tt, actor:window.__LASTA, handY:+hp.y.toFixed(3), handX:+hp.x.toFixed(2), footY:+fp.y.toFixed(3)};
  },t);
  const r=await page.evaluate(()=>{const g=window.SCENE.renderer.getContext();const w=g.drawingBufferWidth,h=g.drawingBufferHeight,px=new Uint8Array(w*h*4);g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,px);let s='';const CH=0x8000;for(let i=0;i<px.length;i+=CH)s+=String.fromCharCode.apply(null,px.subarray(i,i+CH));return{s:btoa(s),w,h};});
  writePng(file,Buffer.from(r.s,'base64'),r.w,r.h,true);
  return stat;
};
for(const t of [21.4,22.7]) console.log(JSON.stringify(await shot(t,`/downloads/beat2_${String(t).replace('.','_')}.png`)));
await browser.close(); server.close();
