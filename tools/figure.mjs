import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
import { writePng } from './pngwrite.mjs';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary','.hdr':'application/octet-stream','.jpg':'image/jpeg'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8598,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:1080,height:1920});
page.on('pageerror',e=>console.log('PAGEERR',String(e).slice(0,300)));
await page.goto('http://127.0.0.1:8598/index.html?scale=1&post=0&aa=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const T=Number(process.argv[2]||146.9);
const TAG=process.argv[3]||'fig';
const info=await page.evaluate(async(a)=>{
  const THREE=await import('three');
  const M=await import('/src_shared/blockbody.js');
  const S=window.SCENE;
  window.NORENDER=true; window.renderAt(a.t);
  const src=window.QHCAST.qh40;
  const sp=src.group.position.clone(), sry=src.group.rotation.y;
  const hOf0=(o)=>{let lo=1e9,hi=-1e9; o.traverse(x=>{ if(x.isMesh){ x.geometry.computeBoundingBox(); const bx=x.geometry.boundingBox.clone().applyMatrix4(x.matrixWorld); lo=Math.min(lo,bx.min.y); hi=Math.max(hi,bx.max.y);} }); return hi-lo; };
  src.group.updateMatrixWorld(true);
  const srcH=hOf0(src.group);
  src.group.visible=false;
  const base={x:0,z:0,rotY:0,skin:'#e0ac69',bottomColor:'#2b3a55',shoeColor:'#1e1e22',shoes:'sneakers',
    topColor:'#c0392b',topAccent:'#eeeeee',pattern:'plain',top:'shirt',bodyShape:'default',torsoW:1.0,limbT:1.0,
    bottom:'pants',headShape:'classicCyl',hair:'short',hairColor:'#2a1a0a',hairTip:'#2a1a0a',
    hat:'none',hatColor:'#333333',hatAccent:'#999999',accessory:'none',
    mouthShape:'serious',browShape:'none',noseShape:'none'};
  const father=Object.assign({},base,{height:0.76,headS:0.95,limbT:1.0,torsoW:1.02,bodyShape:'default',
    topColor:'#2f3b52',bottomColor:'#2a2a30',hairColor:'#22150c',hair:'short',noFace:true});
  const boy=Object.assign({},base,{height:0.50,headS:1.30,limbT:0.94,torsoW:0.86,bodyShape:'slim',
    topColor:'#7a8f4a',bottomColor:'#3a3a44',hairColor:'#3a2414',hair:'short',noFace:true});
  const F=M.buildCharacterRig(father), B=M.buildCharacterRig(boy);
  S.scene.add(F.root); S.scene.add(B.root);
  const hOf=(o)=>{let lo=1e9,hi=-1e9; o.traverse(x=>{ if(x.isMesh){ x.geometry.computeBoundingBox(); const bx=x.geometry.boundingBox.clone().applyMatrix4(x.matrixWorld); lo=Math.min(lo,bx.min.y); hi=Math.max(hi,bx.max.y);} }); return hi-lo; };
  F.root.updateMatrixWorld(true); B.root.updateMatrixWorld(true);
  const h0F=hOf(F.root), h0B=hOf(B.root);
  const HF=srcH>0.3? srcH : 1.78, HB=HF*0.64;
  F.root.scale.setScalar(HF/h0F); B.root.scale.setScalar(HB/h0B);
  const groundAt=(x,z)=>{ const rc=new THREE.Raycaster(new THREE.Vector3(x,12,z), new THREE.Vector3(0,-1,0), 0.1, 40);
    const hits=[]; S.scene.traverse(o=>{ if(o.isMesh&&o.receiveShadow&&o.visible) hits.push(o); });
    const h=rc.intersectObjects(hits,false); return h.length? h[0].point.y : 0; };
  const feet=(o,x,z)=>{ o.position.set(x,0,z); o.updateMatrixWorld(true);
    let lo=1e9; o.traverse(m=>{ if(m.isMesh){ m.geometry.computeBoundingBox(); const bx=m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld); lo=Math.min(lo,bx.min.y); } });
    const gy=groundAt(x,z); o.position.y=gy-lo; o.updateMatrixWorld(true); return gy; };
  // stand them where the camera is actually looking, not where a named actor happens to be:
  // march the view ray to the ground plane, then set them side by side along the camera's own right
  const dir=new THREE.Vector3(); S.cam.getWorldDirection(dir); dir.normalize();
  const tGround=(0 - S.cam.position.y)/dir.y;
  const look=S.cam.position.clone().addScaledVector(dir,Math.min(tGround,7.5));
  const right=new THREE.Vector3().crossVectors(dir,new THREE.Vector3(0,1,0)).normalize();
  const Fp=look.clone().addScaledVector(right,-0.32).addScaledVector(dir,0.55);
  const Bp=look.clone().addScaledVector(right, 0.62).addScaledVector(dir,0.50);
  const fx=Fp.x, fz=Fp.z, bx=Bp.x, bz=Bp.z;
  const gyF=sp.y, gyB=sp.y;
  feet(F.root,fx,fz); feet(B.root,bx,bz);
  F.root.position.y=sp.y; B.root.position.y=sp.y;
  // facing: set by direction, then proved by reading the rig's own forward vector back
  const q=new THREE.Quaternion();
  const fwdQ=(o)=>{ o.getWorldQuaternion(q); return new THREE.Vector3(0,0,-1).applyQuaternion(q); };  // this rig faces local -Z
  const setFacing=(root,d)=>{ const y=Math.atan2(d.x,d.z); root.rotation.y=y; root.updateMatrixWorld(true);
    if(fwdQ(root).dot(d)<0){ root.rotation.y=y+Math.PI; root.updateMatrixWorld(true); } };
  const toBoy=new THREE.Vector3(bx-fx,0,bz-fz).normalize();
  const toFat=new THREE.Vector3(fx-bx,0,fz-bz).normalize();
  const away=dir.clone().setY(0).normalize();
  // he walks on down the street but has turned back over his shoulder toward the boy
  const fFace=away.clone().lerp(toBoy,0.34).normalize();
  setFacing(F.root,fFace);
  // the boy's rig faces the opposite local axis to the father's (proved by reading both backs:
  // father -Z, boy +Z), so his target is negated to get the same world-facing
  setFacing(B.root,away.clone().negate());
  // head: sign of yaw and pitch read off the head's own forward vector, not assumed
  // aim the head by measuring the result, not by assuming a sign: four candidates, keep the one
  // whose forward vector points most at the target (and, for him, most downward)
  // the head's own face axis is local +Z (the mouth is at z +0.324 in head space) even though the
  // root's facing axis is -Z, so the head is measured on its own axis, not the root's
  const hfwd=(o)=>{ o.getWorldQuaternion(q); return new THREE.Vector3(0,0,1).applyQuaternion(q); };
  const headAim=(rig,toward,pitchMag,share,up)=>{
    const h=rig.head, nk=rig.neck;
    const put=(y,p)=>{ h.rotation.set(p*0.62,y,0); if(nk) nk.rotation.set(p*0.38, y*0.30, 0); rig.root.updateMatrixWorld(true); return hfwd(h); };
    h.rotation.set(0,0,0); if(nk) nk.rotation.x=0; rig.root.updateMatrixWorld(true);
    const f0=hfwd(h).clone();
    let best=null,bs=-1e9;
    [[share,pitchMag],[-share,pitchMag],[share,-pitchMag],[-share,-pitchMag]].forEach(([y,p])=>{
      const f=put(y,p); const s=f.dot(toward)+(up?1:(f.y-f0.y)*1.6);
      if(s>bs){bs=s;best=[y,p];}
    });
    const f=put(best[0],best[1]);
    return {yaw:+best[0].toFixed(3),pitch:+best[1].toFixed(3),aim:+f.dot(toward).toFixed(3),fy:+f.y.toFixed(3)};
  };
  const hF=headAim(F,toBoy,0.42,1.25,false);        // down at his son
  const hB=headAim(B,toFat,0.22,0.40,true);        // up at his father
  window.__AIM={hF,hB};
  const zAxis=(o)=>{ o.getWorldQuaternion(q); return new THREE.Vector3(0,0,1).applyQuaternion(q); };
  window.__DOTS={Fz:zAxis(F.root).dot(away).toFixed(2), Bz:zAxis(B.root).dot(away).toFixed(2),
                 Frot:F.root.rotation.y.toFixed(2), Brot:B.root.rotation.y.toFixed(2)};
  const ad=(rig,gy)=>({group:rig.root, legL:rig.leftLeg.hip, legR:rig.rightLeg.hip,
    armL:rig.leftArm.sh, armR:rig.rightArm.sh,
    kneeL:rig.leftLeg.knee, kneeR:rig.rightLeg.knee,
    elbowL:rig.leftArm.elbow, elbowR:rig.rightArm.elbow, _gy:gy});
  // the beat's own cadence, from the shot: walk(qh40,t,1.15,0.30)
  window.__FIG={F,B,ad,gyF,gyB};
  window.WALK(ad(F,gyF), a.t+a.ph, 1.15, 0.30, gyF);
  window.WALK(ad(B,gyB), a.t+a.ph+0.55, 1.15, 0.44, gyB);
  if(a.diag){ return {postHip:F.leftLeg.hip.rotation.x, postKnee:F.leftLeg.knee.rotation.x,
     kneeKids:F.leftLeg.knee.children.length, hipKids:F.leftLeg.hip.children.length,
     kneeChildTypes:F.leftLeg.knee.children.map(c=>c.type+':'+(c.isMesh?'mesh':'grp')).slice(0,6),
     hasWALK:typeof window.WALK}; }
  const matte=(root)=>{ root.traverse(o=>{ if(!o.isMesh||!o.material) return;
    const ms=Array.isArray(o.material)?o.material:[o.material];
    ms.forEach(m=>{ if(m.isMeshStandardMaterial){ m.roughness=Math.max(m.roughness,0.82); m.metalness=0.0; m.envMapIntensity=0.45; } });
    o.castShadow=true; o.receiveShadow=true; }); };
  matte(F.root); matte(B.root);
  B.root.traverse(o=>{ if(o.isMesh){o.castShadow=true;o.receiveShadow=true;} });
  S.scene.updateMatrixWorld(true);
  if(a.side){ const c=S.cam; c.position.set(fx+2.6, 0.62, fz+0.05); c.lookAt(new THREE.Vector3(fx,0.55,fz)); c.fov=46; c.updateProjectionMatrix(); c.updateMatrixWorld(true); }
  S.renderer.render(S.scene,S.cam);
  const kF=F.root.position.clone();
  return {kneeL:+F.leftLeg.knee.rotation.x.toFixed(2), kneeR:+F.rightLeg.knee.rotation.x.toFixed(2), hipL:+F.leftLeg.hip.rotation.x.toFixed(2), hipR:+F.rightLeg.hip.rotation.x.toFixed(2), elbowL:+F.leftArm.elbow.rotation.x.toFixed(2), look:[+look.x.toFixed(1),+look.z.toFixed(1)],srcH:+srcH.toFixed(2),h0F:+h0F.toFixed(2),h0B:+h0B.toFixed(2),fatherH:+hOf(F.root).toFixed(2), boyH:+hOf(B.root).toFixed(2), at:[+kF.x.toFixed(2),+kF.y.toFixed(2),+kF.z.toFixed(2)],
    srcPos:[+sp.x.toFixed(2),+sp.y.toFixed(2),+sp.z.toFixed(2)], camY:+S.cam.position.y.toFixed(2), camXZ:[+S.cam.position.x.toFixed(1),+S.cam.position.z.toFixed(1)], dist:+Math.hypot(S.cam.position.x-sp.x,S.cam.position.z-sp.z).toFixed(1)};
}, {t:T,ph:Number(process.argv[4]||0),diag:process.argv[5]==='diag',side:process.argv[5]==='side'});
console.log('FIG '+JSON.stringify(info));
console.log('DOTS '+JSON.stringify(await page.evaluate(()=>window.__DOTS)));
const r=await page.evaluate(()=>{const g=window.SCENE.renderer.getContext();const w=g.drawingBufferWidth,h=g.drawingBufferHeight,px=new Uint8Array(w*h*4);g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,px);let s='';const CH=0x8000;for(let i=0;i<px.length;i+=CH)s+=String.fromCharCode.apply(null,px.subarray(i,i+CH));return{s:btoa(s),w,h};});
writePng('/downloads/'+TAG+'.png',Buffer.from(r.s,'base64'),r.w,r.h,true); console.log('shot /downloads/'+TAG+'.png');
await browser.close(); server.close();
