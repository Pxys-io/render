import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
import { writePng } from './pngwrite.mjs';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8551,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:1080,height:1920});
page.on('pageerror',e=>console.log('PAGEERR',String(e).slice(0,160)));
await page.goto('http://127.0.0.1:8551/index.html?scale=1&post=0&aa=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const HDRIS=[['belfast_sunset_puresky','belfast_sunset_puresky.hdr'],['qwantani','qwantani_dusk_2_puresky_1k.hdr'],['kloofendal','kloofendal_48d_partly_cloudy_puresky_1k.hdr']];
const info=await page.evaluate(async(HDRIS)=>{
  const M=await import('/src_shared/blockbody.js');
  const S=window.SCENE; window.NORENDER=true; window.renderAt(2.3);   // stage a street shot for its light
  const base={x:0,z:0,rotY:0,skin:'#e0ac69',bottomColor:'#2b3a55',shoeColor:'#1e1e22',shoes:'sneakers',
    topColor:'#c0392b',topAccent:'#eeeeee',pattern:'plain',top:'shirt',bodyShape:'default',torsoW:1.0,limbT:1.0,
    bottom:'pants',headShape:'classicCyl',hair:'short',hairColor:'#2a1a0a',hairTip:'#2a1a0a',
    hat:'none',hatColor:'#333333',hatAccent:'#999999',accessory:'none'};
  const father=Object.assign({},base,{x:0.55,z:26.6,rotY:186,height:0.76,headS:0.95,limbT:1.0,torsoW:1.02,bodyShape:'default',
    topColor:'#2f3b52',bottomColor:'#2a2a30',hairColor:'#22150c',hair:'short'});
  const boy=Object.assign({},base,{x:-0.62,z:26.35,rotY:172,height:0.50,headS:1.30,limbT:0.94,torsoW:0.86,bodyShape:'slim',
    topColor:'#7a8f4a',bottomColor:'#3a3a44',hairColor:'#3a2414',hair:'short'});
  const f=M.buildCharacterRig(father), b=M.buildCharacterRig(boy);
  S.scene.add(f.root); S.scene.add(b.root);
  // an HDRI as both the visible sky and the ambient light
  const THREE2=await import('three');
  const {RGBELoader}=await import('three/addons/loaders/RGBELoader.js');
  window.__ENV={THREE:THREE2, loader:new RGBELoader(), pmrem:new THREE2.PMREMGenerator(S.renderer)};
  window.__ENV.pmrem.compileEquirectangularShader();
  const hOf=(o)=>{let lo=1e9,hi=-1e9; o.traverse(x=>{ if(x.isMesh){ x.geometry.computeBoundingBox(); const bx=x.geometry.boundingBox.clone().applyMatrix4(x.matrixWorld); lo=Math.min(lo,bx.min.y); hi=Math.max(hi,bx.max.y);} }); return hi-lo; };
  f.root.updateMatrixWorld(true); b.root.updateMatrixWorld(true);
  const hf0=hOf(f.root), hb0=hOf(b.root);
  f.root.scale.setScalar(1.55/hf0); b.root.scale.setScalar(1.05/hb0);
  // feet on the paving: put each body where its own lowest vertex sits at ground level, not where
  // its origin does - the origin is at the hips, so 2.4 buried them to the knee
  // place on the paving by raycasting down onto the set, not by assuming a ground height
  const groundAt=(x,z)=>{ const T=S.THREE; const rc=new T.Raycaster(new T.Vector3(x,12,z), new T.Vector3(0,-1,0), 0.1, 40);
    const hits=[]; S.world.traverse(o=>{ if(o.isMesh&&o.receiveShadow) hits.push(o); });
    const h=rc.intersectObjects(hits,false); return h.length? h[0].point.y : 2.4; };
  const feet=(o,x,z)=>{ o.position.set(x,0,z); o.updateMatrixWorld(true);
    let lo=1e9; o.traverse(m=>{ if(m.isMesh){ m.geometry.computeBoundingBox(); const bx=m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld); lo=Math.min(lo,bx.min.y); } });
    o.position.y = groundAt(x,z) - lo; o.updateMatrixWorld(true); };
  feet(f.root,0.55,26.6); feet(b.root,-0.62,26.35);
  // a bent knee is what separates a leg from a column: hip swings, knee answers it
  const pose=(r,hipL,hipR,knL,knR)=>{ r.leftLeg.hip.rotation.x=hipL; r.rightLeg.hip.rotation.x=hipR;
    r.leftLeg.knee.rotation.x=knL; r.rightLeg.knee.rotation.x=knR; r.root.updateMatrixWorld(true); };
  pose(f, 0.22,-0.18, -0.30,-0.06);
  pose(b, -0.16,0.20, -0.08,-0.34);
  f.root.traverse(o=>{ if(o.isMesh){o.castShadow=true;o.receiveShadow=true;} });
  b.root.traverse(o=>{ if(o.isMesh){o.castShadow=true;o.receiveShadow=true;} });
  const cam=S.cam; cam.position.set(2.1,3.75,21.5); cam.up.set(0,1,0); cam.lookAt(new (f.root.position.constructor)(-0.05,2.85,26.5));
  cam.fov=42; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);

  const bb=(o)=>{const B=new (S.THREE?S.THREE.Box3:Object)();return null;};
  const h=(o)=>{let lo=1e9,hi=-1e9; o.traverse(x=>{ if(x.isMesh){ x.geometry.computeBoundingBox(); const bx=x.geometry.boundingBox.clone().applyMatrix4(x.matrixWorld); lo=Math.min(lo,bx.min.y); hi=Math.max(hi,bx.max.y);} }); return +(hi-lo).toFixed(2); };
  return {fatherH:h(f.root), boyH:h(b.root)};
},HDRIS);
console.log('BUILT '+JSON.stringify(info));
for(const id of HDRIS){
  await page.evaluate(async(id)=>{
    const S=window.SCENE, E=window.__ENV, THREE=E.THREE;
    const tex=await E.loader.loadAsync('/assets/hdri/'+id[1]);
    tex.mapping=THREE.EquirectangularReflectionMapping;
    const env=E.pmrem.fromEquirectangular(tex).texture;
    S.scene.background=tex; S.scene.environment=env;
    S.scene.environmentIntensity=0.25;   // the sky you see; the key still shapes the street
    // the film's own sky dome would sit in front of the HDRI - hide anything that is a big sphere
    if(!window.__domeHidden){ window.__domeHidden=[]; S.scene.traverse(o=>{ if(o.isMesh&&o.geometry&&o.geometry.parameters&&o.geometry.parameters.radius>30){ window.__domeHidden.push([o,o.visible]); o.visible=false; } }); }
    S.renderer.render(S.scene,S.cam);
  },id);
  const r=await page.evaluate(()=>{const g=window.SCENE.renderer.getContext();const w=g.drawingBufferWidth,h=g.drawingBufferHeight,px=new Uint8Array(w*h*4);g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,px);let s='';const CH=0x8000;for(let i=0;i<px.length;i+=CH)s+=String.fromCharCode.apply(null,px.subarray(i,i+CH));return{s:btoa(s),w,h};});
  writePng('/downloads/sky3_'+id[0]+'.png',Buffer.from(r.s,'base64'),r.w,r.h,true);
  console.log('shot',id[0]);
}
await browser.close(); server.close();
