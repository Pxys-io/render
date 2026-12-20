import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
import { writePng } from './pngwrite.mjs';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8441,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:1080,height:1920});
await page.goto('http://127.0.0.1:8441/index.html?scale=1&post=0&aa=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const setup=await page.evaluate(async()=>{
  const THREE=await import('three');
  const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
  const S=window.SCENE;
  const gltf=await new GLTFLoader().loadAsync('/assets/test/clothedman.glb');
  const box=new THREE.Box3().setFromObject(gltf.scene); const size=box.getSize(new THREE.Vector3());
  const k=1.75/size.y; gltf.scene.scale.setScalar(k);
  const HOME=new THREE.Vector3(200,0,200); gltf.scene.position.copy(HOME);
  gltf.scene.traverse(o=>{ if(o.isMesh){o.castShadow=true;o.receiveShadow=true;} });
  S.scene.add(gltf.scene);
  let sk=null; gltf.scene.traverse(o=>{ if(o.isSkinnedMesh&&!sk) sk=o; });
  const bone=n=>sk.skeleton.bones.find(b=>b.name===n);
  // the beats' interface: eight channels, each an Object3D whose rotation is applied to a bone
  const channels={};
  const bind={};
  const map={ armL:['LeftArm'], armR:['RightArm'], legL:['LeftUpLeg'], legR:['RightUpLeg'], head:['Head'] };
  for(const [ch,names] of Object.entries(map)){
    const o=new THREE.Object3D(); channels[ch]=o;
    bind[ch]=names.map(n=>{const b=bone(n); return b?{b,q:b.quaternion.clone()}:null;});
  }
  const sync=()=>{
    for(const ch of Object.keys(channels)){
      const c=channels[ch];
      const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(c.rotation.x,c.rotation.y,c.rotation.z,'XYZ'));
      for(const t of bind[ch]) if(t) t.b.quaternion.copy(t.q).multiply(q);
    }
    gltf.scene.updateMatrixWorld(true);
  };
  const cam=S.cam; cam.position.set(HOME.x,1.5,HOME.z+4.2); cam.up.set(0,1,0); cam.lookAt(new THREE.Vector3(HOME.x,1.0,HOME.z));
  cam.fov=40; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  window.__P={channels,sync,scene:gltf.scene,sk};
  return {bones:sk.skeleton.bones.length, height:+size.y.toFixed(2)};
});
console.log('SETUP '+JSON.stringify(setup));
const shoot=async(f,pose)=>{ await page.evaluate(p=>{const P=window.__P;
  P.channels.armL.rotation.set(p.armL,0,0); P.channels.armR.rotation.set(p.armR,0,0);
  P.channels.legL.rotation.set(p.legL,0,0); P.channels.legR.rotation.set(p.legR,0,0);
  P.channels.head.rotation.set(p.head,0,0);
  P.sync(); const S=window.SCENE; S.renderer.render(S.scene,S.cam);},pose);
  const r=await page.evaluate(()=>{const g=window.SCENE.renderer.getContext();const w=g.drawingBufferWidth,h=g.drawingBufferHeight,px=new Uint8Array(w*h*4);g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,px);let s='';const CH=0x8000;for(let i=0;i<px.length;i+=CH)s+=String.fromCharCode.apply(null,px.subarray(i,i+CH));return{s:btoa(s),w,h};});
  writePng(f,Buffer.from(r.s,'base64'),r.w,r.h,true);
};
await shoot('/downloads/pose_neutral.png',{armL:0,armR:0,legL:0,legR:0,head:0});
await shoot('/downloads/pose_walk.png',{armL:-0.75,armR:0.75,legL:0.55,legR:-0.55,head:0.08});
// the same pose with the head hidden: collapse the Head bone so the geometry goes with it
await page.evaluate(()=>{const P=window.__P; const b=P.sk.skeleton.bones.find(x=>x.name==='Head'); if(b) b.scale.setScalar(0.001); P.scene.updateMatrixWorld(true);});
await shoot('/downloads/pose_walk_nohead.png',{armL:-0.75,armR:0.75,legL:0.55,legR:-0.55,head:0.08});
console.log('shot');
await browser.close(); server.close();
