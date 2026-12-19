import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { buildAvatar } from './roblox_avatar.js';
import { CAST } from './roblox_cast.js';
const W = 1080, H = 1920;
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({canvas, antialias:true, preserveDrawingBuffer:true, powerPreference:'high-performance'});
const QS=new URLSearchParams(location.search);
const SS=Number(QS.get('scale')||1);
const NOSHADOW=!!QS.get('noshadow'), NOREFL=!!QS.get('norefl');
canvas.width=W*SS; canvas.height=H*SS;
renderer.setPixelRatio(1); renderer.setSize(W*SS, H*SS, false);
renderer.shadowMap.enabled = !NOSHADOW;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.00;
// HDRI sky: real clouds, a real horizon, and image based lighting on every material
const pmrem=new THREE.PMREMGenerator(renderer);
window.__envReady=false;
window.__applyEnv=()=>{
  // IBL only, kept low: the dusk lighting was tuned against the gradient sky, and a
  // bright sunset HDRI at full strength washes the whole street out to daylight.
  scene.environment=window.__env;
  if(scene.environment) scene.environmentIntensity=0.10;
};
new RGBELoader().load('sky/dusk.hdr',(tex)=>{
  tex.mapping=THREE.EquirectangularReflectionMapping;
  const env=pmrem.fromEquirectangular(tex).texture;
  window.__env=env; window.__envTex=tex; window.__envReady=true;
  if(window.__applyEnv) window.__applyEnv();
});

const V = (x,y,z)=>new THREE.Vector3(x,y,z);
const clamp = (x,a,b)=>Math.min(b,Math.max(a,x));
const lerp = (a,b,t)=>a+(b-a)*t;
const ease = t=>t<0.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
const smooth = t=>t*t*(3-2*t);
const mod = (a,b)=>((a%b)+b)%b;
function seeded(s){ let x=Math.sin(s*127.1)*43758.5453; return ()=> (x=Math.sin(x*127.1+31.7)*43758.5453, x-Math.floor(x)); }

function cvTex(w,h,draw){
  const c=document.createElement('canvas'); c.width=w; c.height=h;
  const g=c.getContext('2d'); draw(g,w,h);
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4;
  t.needsUpdate=true; return t;
}
function glowTex(r=255,gr=140,b=70){
  return cvTex(256,256,(g)=>{
    const rg=g.createRadialGradient(128,128,0,128,128,128);
    rg.addColorStop(0,`rgba(${r},${gr},${b},1)`);
    rg.addColorStop(0.25,`rgba(${r},${gr},${b},0.55)`);
    rg.addColorStop(0.6,`rgba(${r},${Math.round(gr*0.7)},${Math.round(b*0.6)},0.16)`);
    rg.addColorStop(1,`rgba(${r},${Math.round(gr*0.6)},${Math.round(b*0.5)},0)`);
    g.fillStyle=rg; g.fillRect(0,0,256,256);
  });
}

const poolTex=(()=>{ let t=null; return ()=>{ if(t) return t;
  t=cvTex(256,512,(g)=>{
    g.clearRect(0,0,256,512);
    const rg=g.createRadialGradient(128,150,0,128,150,118);
    rg.addColorStop(0,'rgba(255,214,150,0.95)');
    rg.addColorStop(0.30,'rgba(255,190,120,0.55)');
    rg.addColorStop(0.62,'rgba(240,160,95,0.20)');
    rg.addColorStop(1,'rgba(210,130,80,0)');
    g.fillStyle=rg; g.fillRect(0,0,256,512);
    const lg=g.createLinearGradient(0,150,0,500);
    lg.addColorStop(0,'rgba(255,205,140,0.50)');
    lg.addColorStop(0.45,'rgba(255,185,115,0.20)');
    lg.addColorStop(1,'rgba(255,170,100,0)');
    g.fillStyle=lg;
    g.beginPath(); g.ellipse(128,325,44,175,0,0,Math.PI*2); g.fill();
  });
  return t; }; })();

const waterTex=(()=>{ let t=null; return ()=>{ if(t) return t;
  t=cvTex(256,256,(g)=>{
    // graded reflection: violet sky at the far edge, dark near the camera
    const lg=g.createLinearGradient(0,0,0,256);
    lg.addColorStop(0.00,'#6a5f9a');
    lg.addColorStop(0.16,'#4a4478');
    lg.addColorStop(0.34,'#2a2a48');
    lg.addColorStop(0.62,'#141727');
    lg.addColorStop(1.00,'#0a0c14');
    g.fillStyle=lg; g.fillRect(0,0,256,256);
    // moon sitting in the far half
    const rg=g.createRadialGradient(118,52,0,118,52,44);
    rg.addColorStop(0,'rgba(226,232,255,0.95)');
    rg.addColorStop(0.35,'rgba(190,200,240,0.45)');
    rg.addColorStop(1,'rgba(150,160,210,0)');
    g.fillStyle=rg; g.fillRect(0,0,256,256);
    // warm lamp smear down the middle, toward the viewer
    const wg=g.createLinearGradient(0,60,0,190);
    wg.addColorStop(0,'rgba(255,206,140,0.85)');
    wg.addColorStop(0.35,'rgba(255,180,110,0.35)');
    wg.addColorStop(1,'rgba(255,160,95,0)');
    g.fillStyle=wg;
    g.beginPath(); g.ellipse(126,120,20,66,0,0,Math.PI*2); g.fill();
    // a second, fainter smear
    const wg2=g.createLinearGradient(0,70,0,150);
    wg2.addColorStop(0,'rgba(200,190,255,0.40)');
    wg2.addColorStop(1,'rgba(160,150,230,0)');
    g.fillStyle=wg2;
    g.beginPath(); g.ellipse(180,110,9,44,0,0,Math.PI*2); g.fill();
  });
  return t; }; })();
const softEdgeTex=(()=>{ let t=null; return ()=>{ if(t) return t;
  t=cvTex(256,256,(g)=>{
    g.fillStyle='#000'; g.fillRect(0,0,256,256);
    const rg=g.createRadialGradient(128,128,0,128,128,128);
    rg.addColorStop(0,'#ffffff');
    rg.addColorStop(0.66,'#ededed');
    rg.addColorStop(0.86,'#7a7a7a');
    rg.addColorStop(0.96,'#1e1e1e');
    rg.addColorStop(1,'#000000');
    g.fillStyle=rg; g.fillRect(0,0,256,256);
  });
  return t; }; })();
const noiseTex=(()=>{
  const R=seeded(99);
  return cvTex(128,128,(g,w,h)=>{
    const im=g.createImageData(w,h);
    for(let i=0;i<w*h;i++){ const v=180+R()*75; im.data[i*4]=v; im.data[i*4+1]=v; im.data[i*4+2]=v; im.data[i*4+3]=255; }
    g.putImageData(im,0,0);
  });
})();
function M(color, o={}){ return new THREE.MeshStandardMaterial(Object.assign({color, roughness:0.9, metalness:0.0, flatShading:true}, o)); }
function box(w,h,d,material,x=0,y=0,z=0,parent=null){
  // chamfer every hard edge: a razor 90 catches a specular line and reads as cheap
  const r=Math.min(0.022, Math.min(w,h,d)*0.30);
  const seg=(Math.max(w,h,d)>0.8)?2:1;
  const m=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,seg,r), material);
  m.position.set(x,y,z); if(parent) parent.add(m); return m;
}
function plane(w,h,material,parent=null){
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h), material);
  if(parent) parent.add(m); return m;
}
function faceTex(kind){
  return cvTex(256,256,(g)=>{
    g.clearRect(0,0,256,256);
    g.fillStyle='#07070a';
    const ey=104;
    if(kind==='wide'){ g.beginPath(); g.arc(104,ey,15,0,7); g.arc(152,ey,15,0,7); g.fill(); }
    else { g.fillRect(90,ey-11,26,22); g.fillRect(140,ey-11,26,22); }
    g.strokeStyle='#07070a'; g.lineWidth=9; g.lineCap='round';
    g.beginPath();
    if(kind==='smile'){ g.arc(128,138,40,0.10*Math.PI,0.90*Math.PI); }
    else if(kind==='flat'){ g.moveTo(108,176); g.lineTo(148,176); }
    else if(kind==='frown'){ g.arc(128,196,34,1.15*Math.PI,1.85*Math.PI); }
    else { g.arc(128,152,24,0.18*Math.PI,0.82*Math.PI); }
    g.stroke();
  });
}
const FACE={};
function faceTexMouth(curve, open){
  const k='m'+curve.toFixed(2)+'_'+open.toFixed(2);
  if(FACE[k]) return FACE[k];
  const t=cvTex(128,80,(g,w,h)=>{
    g.clearRect(0,0,w,h);
    if(open>0.15){
      g.fillStyle='#2a1418';
      g.beginPath(); g.ellipse(64, 40, 22+open*10, 7+open*22, 0, 0, Math.PI*2); g.fill();
      g.strokeStyle='#7d4a4a'; g.lineWidth=4; g.stroke();
    } else {
      g.strokeStyle='#4a2c2a'; g.lineWidth=7; g.lineCap='round'; g.lineJoin='round';
      const y0=40, ym=40+curve*34, y1=40;
      g.beginPath(); g.moveTo(10,y0); g.quadraticCurveTo(64,ym,118,y1); g.stroke();
    }
  });
  FACE[k]=t; return t;
}
function faceTexEye(scale){
  const k='e'+scale.toFixed(2);
  if(FACE[k]) return FACE[k];
  const t=cvTex(64,64,(g)=>{
    g.clearRect(0,0,64,64);
    g.fillStyle='#20181a'; g.beginPath(); g.ellipse(32,33,19,25,0,0,7); g.fill();
    g.fillStyle='#ffffff'; g.beginPath(); g.ellipse(26,26,4,5,0,0,7); g.fill();
  });
  FACE[k]=t; return t;
}
const EXPR={
  neutral:{brow:0,browY:0,eye:1.0,curve:0.55,open:0.00},
  flat:{brow:-0.06,browY:0.004,eye:0.98,curve:0.12,open:0.02},
  curious:{brow:0.22,browY:0.010,eye:1.08,curve:0.06,open:0.18},
  worried:{brow:-0.26,browY:0.006,eye:0.94,curve:-0.24,open:0.00},
  scared:{brow:-0.44,browY:0.014,eye:1.30,curve:-0.10,open:0.55},
  wonder:{brow:0.20,browY:0.018,eye:1.18,curve:0.02,open:0.30},
  smile:{brow:0.10,browY:0.004,eye:0.96,curve:0.62,open:0.12},
  crying:{brow:-0.52,browY:0.004,eye:0.68,curve:-0.55,open:0.32},
};
function avatar(cfg){
  const s=cfg.scale||1;
  const g=new THREE.Group();
  const skin=M(cfg.skin??0xf0c090,{roughness:0.55});
  const cloth=M(cfg.cloth??0x2f6bd8,{roughness:0.55});
  const pants=M(cfg.pants??0x22335c,{roughness:0.55});
  const hairM=M(cfg.hair??0x2a1a12,{roughness:0.6});
  const shoeM=M(cfg.shoe??0x14161c,{roughness:0.5});
  const hipY=0.76, torsoH=0.60, torsoW=0.64, torsoD=0.34, headS=0.58;
  const rb=(w,h,d,r,mat,x,y,z,par)=>{ const m=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,2,r), mat); m.position.set(x,y,z); par.add(m); return m; };
  const mkLeg=(x)=>{
    const leg=new THREE.Group(); leg.position.set(x,hipY,0); g.add(leg);
    rb(0.27,0.60,0.29,0.035,pants,0,-0.30,0,leg);
    rb(0.29,0.15,0.38,0.03,shoeM,0,-0.68,0.04,leg);
    rb(0.305,0.045,0.40,0.018,M(cfg.sole??0x0b0c10,{roughness:0.75}),0,-0.762,0.04,leg);
    rb(0.27,0.10,0.10,0.03,shoeM,0,-0.70,0.235,leg);
    return leg;
  };
  const legL=mkLeg(-0.17), legR=mkLeg(0.17);
  const torso=rb(torsoW,torsoH,torsoD,0.04,cloth,0,hipY+torsoH/2,0,g);
  const beltM=M(cfg.belt??0x1d1a18,{roughness:0.45});
  rb(torsoW+0.012,0.085,torsoD+0.012,0.02,beltM,0,hipY+0.06,0,g);
  rb(0.09,0.075,0.03,0.012,M(0x9a8a52,{roughness:0.35,metalness:0.6}),0,hipY+0.06,torsoD/2+0.02,g);
  rb(0.20,0.09,0.20,0.03,skin,0,hipY+torsoH+0.05,0,g);
  const colM=M(cfg.collar??cfg.cloth??0x2f6bd8,{roughness:0.5});
  rb(0.30,0.075,0.075,0.022,colM,-0.10,hipY+torsoH+0.02,torsoD/2-0.055,g).rotation.z=0.34;
  rb(0.30,0.075,0.075,0.022,colM, 0.10,hipY+torsoH+0.02,torsoD/2-0.055,g).rotation.z=-0.34;
  const head=new THREE.Group(); head.position.set(0,hipY+torsoH+headS/2+0.10,0); g.add(head);
  rb(headS,headS,headS,0.05,skin,0,0,0,head);
  // nose so the head has a front
  const nose=rb(0.072,0.088,0.055,0.016,skin,0,-0.040,headS/2+0.016,head);
  nose.rotation.x=0.30;
  // fringe and side hair give the hairline a shape
  rb(headS*0.96,0.10,headS*0.30,0.03,hairM,0,headS*0.34,headS*0.36,head).userData.facePart=true;
  rb(0.075,headS*0.52,headS*0.72,0.03,hairM,-headS*0.49,headS*0.10,-0.02,head).userData.facePart=true;
  rb(0.075,headS*0.52,headS*0.72,0.03,hairM, headS*0.49,headS*0.10,-0.02,head).userData.facePart=true;
  const hair=rb(headS*1.03,0.16,headS*1.03,0.05,hairM,0,headS*0.44,0,head); hair.userData.facePart=true;
  const backHair=rb(headS*1.03,0.22,0.10,0.04,hairM,0,headS*0.22,-headS*0.47,head); backHair.userData.facePart=true;
  // ---- flat decal face
  const fz=headS/2+0.008;
  const mkQuad=(w,h,mat,x,y)=>{
    const q=new THREE.Mesh(new THREE.PlaneGeometry(w,h), mat);
    q.position.set(x,y,fz); q.userData.facePart=true; head.add(q); return q;
  };
  const eyeMat=new THREE.MeshBasicMaterial({map:faceTexEye(1), transparent:true, depthWrite:false});
  const eyeL=mkQuad(0.052,0.062,eyeMat,-0.150,0.062);
  const eyeR=mkQuad(0.052,0.062,eyeMat,0.150,0.062);
  const browMat=new THREE.MeshBasicMaterial({color:0x6b4c44, transparent:true, depthWrite:false});
  const browL=mkQuad(0.084,0.014,browMat,-0.138,0.128);
  const browR=mkQuad(0.084,0.014,browMat,0.138,0.120);
  browL.rotation.z=-0.07; browR.rotation.z=0.11;
  const mouthMat=new THREE.MeshBasicMaterial({map:faceTexMouth(0.1,0), transparent:true, depthWrite:false});
  const mouth=mkQuad(0.155,0.090,mouthMat,0,-0.142);
  const mkArm=(x)=>{
    const a=new THREE.Group(); a.position.set(x,hipY+torsoH-0.05,0); g.add(a);
    rb(0.20,0.56,0.22,0.035,cloth,0,-0.28,0,a).userData.part='arm';
    const palm=rb(0.19,0.13,0.21,0.03,skin,0,-0.60,0,a); palm.userData.part='hand';
    rb(0.175,0.09,0.075,0.022,skin,0,-0.70,0.055,a).userData.part='hand';
    rb(0.06,0.10,0.08,0.02,skin,-0.10,-0.66,0.02,a).userData.part='hand';
    return a;
  };
  const armL=mkArm(-(torsoW/2+0.11)), armR=mkArm(torsoW/2+0.11);
  if(cfg.coat){ const cm=M(cfg.coat,{roughness:0.62});
    const c=rb(torsoW+0.055,torsoH+0.10,torsoD+0.055,0.045,cm,0,hipY+torsoH/2-0.01,0,g); c.userData.part='coat';
    rb(0.15,0.30,0.035,0.02,cm,-0.135,hipY+torsoH*0.70,torsoD/2+0.035,g);
    rb(0.15,0.30,0.035,0.02,cm, 0.135,hipY+torsoH*0.70,torsoD/2+0.035,g);
    rb(torsoW+0.08,0.11,torsoD+0.08,0.03,cm,0,hipY-0.015,0,g);
    rb(torsoW+0.06,0.14,torsoD+0.06,0.03,cm,0,hipY+torsoH+0.10,0,g);
  }
  if(cfg.dress){ const dm=M(cfg.dress,{roughness:0.75});
    const sk=new THREE.Mesh(new THREE.CylinderGeometry(torsoW*0.50,torsoW*0.95,0.40,10), dm);
    sk.position.set(0,hipY-0.16,0); g.add(sk);
  }
  if(cfg.mustache){ const mm=M(cfg.mustache,{roughness:0.7}); rb(0.24,0.05,0.035,0.012,mm,0,-0.075,fz+0.006,head); }
  if(cfg.tophat){ const tm=M(cfg.tophat,{roughness:0.5});
    rb(0.52,0.44,0.52,0.03,tm,0,headS*0.56,0,head).userData.facePart=true;
    rb(0.66,0.055,0.66,0.02,tm,0,headS*0.335,0,head).userData.facePart=true;
  }
  if(cfg.hold){
    const hm=M(cfg.hold.color??0x8a6a3a,{roughness:0.8});
    rb(cfg.hold.w??0.26,cfg.hold.h??0.22,cfg.hold.d??0.22,0.02,hm,0,-0.74,0.10,armR).userData.part='hold';
  }
  if(cfg.brim){ const bm=M(cfg.brim,{roughness:0.6}); const br=rb(headS*1.04,0.075,headS*0.62,0.03,bm,0,headS*0.33,headS*0.40,head); br.userData.facePart=true; }
  if(cfg.hood){
    const hd=M(cfg.hood,{roughness:0.55});
    const h=rb(headS*1.12,headS*0.86,headS*0.72,0.05,hd,0,0.06,-0.20,head); h.userData.facePart=true;
    const rim=rb(headS*1.16,0.12,headS*0.86,0.04,hd,0,0.30,-0.12,head); rim.userData.facePart=true;
  }
  g.scale.setScalar(s);
  const a={group:g, head, armL, armR, legL, legR, torso, eyeL, eyeR, browL, browR, mouth, mouthMat, mouthScale:cfg.mouthScale??1,
           expr:'neutral', blinkAt:cfg.blinkAt??1.7, blinkRate:cfg.blinkRate??3.6, cfg};
  setFace(a, cfg.expr||'neutral');
  return a;
}
function setFace(a, kind){
  const e=EXPR[kind]||EXPR.neutral;
  a.expr=kind;
  a.browL.rotation.z=e.brow*0.6; a.browR.rotation.z=-e.brow*0.6;
  a.browL.position.y=0.115+e.browY; a.browR.position.y=0.115+e.browY;
  a.eyeL.scale.set(1,e.eye,1); a.eyeR.scale.set(1,e.eye,1);
  a.mouthMat.map=faceTexMouth(e.curve,e.open); a.mouthMat.needsUpdate=true;
  const ms=a.mouthScale||1;
  a.mouth.scale.set(ms, ms*(1+e.open*0.5), 1);
  a.mouth.position.y=-0.200-e.open*0.015-(1-ms)*0.11;
}
function blink(a,t){
  const cyc=mod(t-a.blinkAt, a.blinkRate);
  const k = cyc<0.13 ? Math.abs(Math.sin(cyc/0.13*Math.PI)) : 0;
  const e=(EXPR[a.expr]||EXPR.neutral).eye;
  a.eyeL.scale.y=e*(1-0.9*k); a.eyeR.scale.y=e*(1-0.9*k);
}
function makeRain(n, opts={}){
  const area=opts.area??18, yTop=opts.yTop??12, len=opts.len??0.42, spd=opts.spd??9;
  const geo=new THREE.BoxGeometry(opts.thick??0.012, len, opts.thick??0.012);
  const m=new THREE.MeshBasicMaterial({color:opts.color??0xbcd2e2, transparent:true, opacity:opts.opacity??0.42, depthWrite:false, blending:THREE.AdditiveBlending});
  const inst=new THREE.InstancedMesh(geo,m,n);
  inst.frustumCulled=false;
  const R=seeded(opts.seed??7); const seeds=[];
  for(let i=0;i<n;i++) seeds.push({x:(R()-0.5)*area, z:(R()-0.5)*area, ph:R()*yTop, sp:0.8+R()*0.5, ln:0.45+R()*1.5});
  inst.userData={seeds, area, yTop, spd, cx:opts.cx??0, cz:opts.cz??0};
  const d=new THREE.Object3D();
  inst.userData.update=(t)=>{
    for(let i=0;i<seeds.length;i++){
      const s=seeds[i];
      const y = yTop - mod(s.ph + s.sp*spd*t, yTop);
      d.position.set(inst.userData.cx+s.x - y*0.12, y, inst.userData.cz+s.z);
      d.rotation.set(0.12,0,0.06); d.scale.set(1,s.ln,1);
      d.updateMatrix(); inst.setMatrixAt(i,d.matrix);
    }
    inst.instanceMatrix.needsUpdate=true;
  };
  return inst;
}
function rippleSet(n, radius, color=0x9fd0e0){
  const g=new THREE.Group(); const rings=[];
  for(let i=0;i<n;i++){
    const m=new THREE.Mesh(new THREE.RingGeometry(0.962,1.0,44),
      new THREE.MeshBasicMaterial({color, transparent:true, opacity:0.32, side:THREE.DoubleSide, depthWrite:false, blending:THREE.AdditiveBlending}));
    m.rotation.x=-Math.PI/2; g.add(m); rings.push(m);
  }
  g.userData.update=(t, rate=0.9, maxR=radius)=>{
    for(let i=0;i<rings.length;i++){
      const ph=mod(t*rate + i/rings.length, 1);
      const r=0.02+ph*maxR;
      rings[i].scale.set(r,r,r);
      rings[i].material.opacity=(1-ph)*0.34;
    }
  };
  return g;
}

// ============================== STREET WORLD ==============================
const STREET_PUDDLES=[
  {x:-1.15,z:3.20,rx:1.00,rz:1.25},
  {x:-1.9,z:9.4,rx:0.95,rz:1.35},
  {x:2.0,z:13.0,rx:0.85,rz:1.2},
  {x:7.4,z:4.2,rx:1.15,rz:1.5},
  {x:-2.6,z:17.6,rx:0.75,rz:1.0},
  {x:2.70,z:4.05,rx:2.00,rz:2.30},
];
function irregularDisc(seg=56,seed=3,amp=0.16){
  const R=seeded(seed); const pos=[]; const idx=[];
  const rr=[]; for(let i=0;i<seg;i++) rr.push(1+ (R()-0.5)*amp*2);
  // smooth the radii so the outline wobbles rather than spikes
  for(let k=0;k<2;k++) for(let i=0;i<seg;i++) rr[i]=(rr[i]+rr[(i+1)%seg]+rr[(i+seg-1)%seg])/3;
  pos.push(0,0,0);
  for(let i=0;i<seg;i++){ const a=i/seg*Math.PI*2; pos.push(Math.cos(a)*rr[i],0,Math.sin(a)*rr[i]); }
  for(let i=0;i<seg;i++){ idx.push(0,1+i,1+((i+1)%seg)); }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
function groundWithHoles(puddles){
  const shape=new THREE.Shape();
  shape.moveTo(-45,-90); shape.lineTo(45,-90); shape.lineTo(45,95); shape.lineTo(-45,95); shape.closePath();

  const geo=new THREE.ShapeGeometry(shape,16);
  geo.rotateX(-Math.PI/2);
  return geo;
}
function skyTexture(){
  return cvTex(64,1024,(g,w,h)=>{
    const gr=g.createLinearGradient(0,0,0,h);
    gr.addColorStop(0.00,'#040f2e');
    gr.addColorStop(0.22,'#0a2a63');
    gr.addColorStop(0.36,'#123f7c');
    gr.addColorStop(0.44,'#1d5490');
    gr.addColorStop(0.472,'#3f76a6');
    gr.addColorStop(0.490,'#8aa9bd');
    gr.addColorStop(0.500,'#e0b183');
    gr.addColorStop(0.512,'#f6cd9c');
    gr.addColorStop(0.545,'#c79a76');
    gr.addColorStop(0.70,'#8d7a6c');
    gr.addColorStop(1.00,'#443f39');
    g.fillStyle=gr; g.fillRect(0,0,w,h);
  });
}
function houseSet(x,z,w,d,h,opts={}){
  const g=new THREE.Group();
  const rnd=seeded((x*7.3+z*3.1)||1.7);
  const wallC=opts.wall??0xc9b49a;
  const wall=M(wallC,{roughness:0.95});
  const trimC=opts.trim??0x8f8578;
  const trimM=M(trimC,{roughness:0.9});
  const stoneM=M(opts.stone??0x6e665c,{roughness:1.0});
  box(w,h,d,wall,0,h/2,0,g);
  // stone base course, slightly proud of the wall
  box(w+0.10,0.62,d+0.10,stoneM,0,0.31,0,g);
  box(w+0.14,0.10,d+0.14,trimM,0,0.66,0,g);
  // pitched roof: two slabs plus individual tile courses and a ridge
  const roofM=M(opts.roof??0xa85a3e,{roughness:0.98});
  const tileM=M(opts.tile??0x8e4a33,{roughness:0.95});
  const pitch=Math.atan2(h*0.52,w*0.56);
  const rl=Math.hypot(w*0.56,h*0.52);
  for(const sgn of [-1,1]){
    const slab=new THREE.Mesh(new THREE.BoxGeometry(rl,d+0.30,0.10),roofM);
    slab.position.set(sgn*w*0.28,h+h*0.26,0);
    slab.rotation.z=sgn*pitch*-1; g.add(slab);
    for(let r=0;r<5;r++){
      const f=(r+0.5)/5;
      const tx=sgn*w*0.56*(1-f)*0.98, ty=h+h*0.52*f+0.05;
      const t=new THREE.Mesh(new THREE.BoxGeometry(rl/5*0.94,d+0.26,0.055),tileM);
      t.position.set(tx,ty,0); t.rotation.z=sgn*pitch*-1; g.add(t);
    }
  }
  box(0.34,d+0.34,0.22,tileM,0,h+h*0.53,0,g);
  // chimney
  const chx=w*0.26*(rnd()>0.5?1:-1);
  box(0.44,1.15,0.44,stoneM,chx,h+h*0.30,d*0.18,g);
  box(0.54,0.12,0.54,trimM,chx,h+h*0.88,d*0.18,g);
  // gutter along the eave
  box(w*1.06,0.11,0.16,trimM,0,h*1.02,d/2+0.02,g);
  const winM=new THREE.MeshStandardMaterial({color:0x2a1408, emissive:opts.win??0xffd27a, emissiveIntensity:Math.min(opts.winI??0.9,0.9), roughness:0.6});
  const darkM=new THREE.MeshStandardMaterial({color:0x0a0b0e, roughness:0.5, metalness:0.3});
  const nw=opts.win??1;
  const shutM=M(opts.shut??0x2f6b4f,{roughness:0.85});
  const awnM=M(opts.awn??0xb8402f,{roughness:0.9});
  const boxM=M(0x6b4a30,{roughness:1.0});
  const flwM=M(0xd94f6a,{roughness:0.9});
  for(let i=0;i<2;i++){
    const lit = i< (nw>1?2:1);
    const wx=-w*0.24+i*w*0.48;
    // recessed pane behind a frame
    const p=plane(0.80,1.00, lit? winM:darkM, g);
    p.position.set(wx, h*0.62, d/2-0.055);
    box(0.07,1.10,0.10,trimM,wx-0.435,h*0.62,d/2-0.02,g);
    box(0.07,1.10,0.10,trimM,wx+0.435,h*0.62,d/2-0.02,g);
    box(0.94,0.07,0.10,trimM,wx,h*0.62+0.535,d/2-0.02,g);
    box(0.94,0.07,0.10,trimM,wx,h*0.62-0.535,d/2-0.02,g);
    box(0.06,1.00,0.07,trimM,wx,h*0.62,d/2-0.03,g);
    box(0.80,0.06,0.07,trimM,wx,h*0.62,d/2-0.03,g);
    // sill and lintel
    box(1.04,0.10,0.26,trimM,wx,h*0.62-0.60,d/2+0.09,g);
    box(1.04,0.14,0.18,trimM,wx,h*0.62+0.62,d/2+0.05,g);
    box(0.34,1.04,0.06,shutM,wx-0.62,h*0.62,d/2+0.03,g);
    box(0.34,1.04,0.06,shutM,wx+0.62,h*0.62,d/2+0.03,g);
    const aw=box(1.70,0.07,0.62,awnM,wx,h*0.735,d/2+0.30,g); aw.rotation.x=0.22;
    box(0.9,0.16,0.20,boxM,wx,h*0.555,d/2+0.16,g);
    box(0.82,0.10,0.16,flwM,wx,h*0.625,d/2+0.17,g);
  }
  // door with casing and a knocker
  box(1.12,2.06,0.10,trimM,0,1.03,d/2+0.02,g);
  const door=box(0.95,1.9,0.08,darkM,0,0.95,d/2+0.06,g);
  box(0.30,0.52,0.05,trimM,-0.22,1.22,d/2+0.11,g);
  box(0.30,0.52,0.05,trimM, 0.22,1.22,d/2+0.11,g);
  box(0.09,0.09,0.09,M(0x8a7a44,{roughness:0.4,metalness:0.7}),0,1.05,d/2+0.12,g);
  const step=box(1.4,0.14,0.7,M(0x171a1e),0,0.07,d/2+0.35,g);
  g.position.set(x,0,z);
  g.rotation.y = x<0 ? Math.PI/2 : -Math.PI/2;
  return g;
}
function lampSet(x,z,rot=0){
  const g=new THREE.Group();
  const metal=M(0x0e1114,{roughness:0.6,metalness:0.5});
  const pole=new THREE.Mesh(new THREE.CylinderGeometry(0.075,0.10,6.2,8),metal);
  pole.position.y=3.1; g.add(pole);
  box(0.9,0.09,0.12,metal,0.42,6.15,0,g);
  const head=box(0.42,0.16,0.3,new THREE.MeshStandardMaterial({color:0x201008,emissive:0xffd98a,emissiveIntensity:2.6}),0.82,6.02,0,g);
  const L=new THREE.PointLight(0xffc46a, 7.5, 17, 2.0);
  L.position.set(0.82,5.6,0); g.add(L);
  const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(255,150,80), color:0xffffff, transparent:true, opacity:0.20, blending:THREE.AdditiveBlending, depthWrite:false}));
  glow.scale.set(3.4,3.4,1); glow.position.set(0.82,5.95,0); g.add(glow);
  g.position.set(x,0,z); g.rotation.y=rot;
  g.userData.light=L; g.userData.glow=glow;
  return g;
}
function poleSet(x,z){
  const g=new THREE.Group();
  const wood=M(0x0d0f12);
  const p=new THREE.Mesh(new THREE.CylinderGeometry(0.10,0.13,7.6,6),wood); p.position.y=3.8; g.add(p);
  box(1.6,0.08,0.09,wood,0.4,7.1,0,g);
  box(1.1,0.08,0.09,wood,-0.3,6.6,0,g);
  g.position.set(x,0,z);
  return g;
}
function churchSet(x,z){
  const g=new THREE.Group();
  const stone=M(0x9d968a,{roughness:0.95});
  const stoneD=M(0x7c766c,{roughness:0.95});
  box(6.4,0.7,6.4,stoneD,0,0.35,0,g);
  box(5.2,15,5.2,stone,0,8.2,0,g);
  box(5.6,0.35,5.6,stoneD,0,15.9,0,g);
  for(const sx of [-1,1]) for(const sz of [-1,1]) box(0.55,11,0.55,stoneD,sx*2.75,5.6,sz*2.75,g);
  box(1.7,2.7,0.18,new THREE.MeshStandardMaterial({color:0x2a2018,roughness:0.9}),0,2.0,2.62,g);
  const arch=new THREE.Mesh(new THREE.CylinderGeometry(0.85,0.85,0.18,16,1,false,0,Math.PI),M(0x07060a));
  arch.rotation.z=Math.PI/2; arch.rotation.y=Math.PI/2; arch.position.set(0,3.35,2.62); g.add(arch);
  const doorGlow=plane(1.5,2.5,new THREE.MeshBasicMaterial({color:0xffb877, transparent:true, opacity:0.9}),g);
  doorGlow.position.set(0,2.05,2.72);
  const win=new THREE.Group(); win.position.set(-1.15,8.2,2.62); g.add(win);
  box(0.95,2.3,0.10,new THREE.MeshStandardMaterial({color:0xffc890, emissive:0xffb066, emissiveIntensity:3.2, roughness:0.6}),0,0,0,win);
  box(0.10,2.4,0.14,stoneD,0,0,0.03,win);
  box(1.05,0.10,0.14,stoneD,0,0.2,0.03,win); box(1.05,0.10,0.14,stoneD,0,-0.5,0.03,win);
  const winL=new THREE.PointLight(0xffa050, 9, 14, 2); winL.position.set(-1.15,8.2,3.6); g.add(winL);
  const faceL=new THREE.PointLight(0xffb070, 26, 30, 2); faceL.position.set(2.5,12,-9.0); g.add(faceL);
  const faceL2=new THREE.PointLight(0xffb880, 14, 22, 2); faceL2.position.set(-3.0,6.5,-7.0); g.add(faceL2);
  for(const sx of [-1,1]) for(const sz of [-1,1]) box(0.42,2.2,0.42,stoneD,sx*2.1,16.9,sz*2.1,g);
  box(5.0,0.35,5.0,stoneD,0,18.2,0,g);
  const bell=new THREE.Group(); bell.position.set(0,16.9,2.35); g.add(bell);
  const bellM=M(0x33230f,{roughness:0.45,metalness:0.7});
  const cup=new THREE.Mesh(new THREE.CylinderGeometry(0.36,0.58,0.85,12,1,true),bellM); cup.position.y=-0.45; bell.add(cup);
  box(0.08,1.15,0.08,bellM,0,0.15,0,bell);
  bell.rotation.x=0.25;
  // clock face, louvres and buttresses so the landmark reads
  const clk=new THREE.Mesh(new THREE.CylinderGeometry(0.78,0.78,0.14,24), M(0xf0e9d8,{roughness:0.7}));
  clk.rotation.x=Math.PI/2; clk.position.set(0,11.30,2.64); g.add(clk);
  const clkRim=new THREE.Mesh(new THREE.TorusGeometry(0.80,0.075,8,24), M(0x4a443c,{roughness:0.6}));
  clkRim.position.set(0,11.30,2.68); g.add(clkRim);
  const handM=M(0x201c18,{roughness:0.6});
  const h1=box(0.09,0.52,0.05,handM,0,11.52,2.72,g); h1.rotation.z=0.55;
  const h2=box(0.07,0.70,0.05,handM,0.14,11.34,2.72,g); h2.rotation.z=-1.25;
  for(let i=0;i<5;i++) box(1.72,0.10,0.10,stoneD,0,17.10-i*0.42,2.62,g);
  for(const sx of [-1,1]) for(const sz of [-1,1]){
    box(0.9,3.2,0.9,stoneD,sx*2.55,1.9,sz*2.55,g);
    box(0.7,2.2,0.7,stone,sx*2.55,4.7,sz*2.55,g);
  }
  for(const sz of [-1,1]) box(5.9,0.22,5.9,stoneD,0,15.35,sz*0.0,g);
  const spire=new THREE.Mesh(new THREE.ConeGeometry(3.4,8.5,4),M(0x4c4740));
  spire.position.y=22.5; spire.rotation.y=Math.PI/4; g.add(spire);
  const crossM=M(0x2a2620,{metalness:0.6,roughness:0.5});
  box(0.14,1.5,0.14,crossM,0,27.2,0,g);
  box(0.85,0.14,0.14,crossM,0,27.6,0,g);
  g.userData.bell=bell;
  g.position.set(x,0,z);
  return g;
}
function buildStreet(){
  const root=new THREE.Group();
  const deco=new THREE.Group(); root.add(deco);
  const sky=new THREE.Mesh(new THREE.SphereGeometry(160,32,24), new THREE.MeshBasicMaterial({map:skyTexture(), side:THREE.BackSide, depthWrite:false, fog:false}));
  sky.name='skyDome'; root.add(sky);
  const nTex=noiseTex.clone(); nTex.wrapS=nTex.wrapT=THREE.RepeatWrapping; nTex.repeat.set(26,26); nTex.needsUpdate=true;
  const ground=new THREE.Mesh(groundWithHoles(STREET_PUDDLES), M(0x33363b,{roughness:0.62,metalness:0.10,map:nTex}));
  ground.position.y=-0.035; ground.receiveShadow=false; root.add(ground);
  // road strip + sidewalks
  const nRoad=noiseTex.clone(); nRoad.wrapS=nRoad.wrapT=THREE.RepeatWrapping; nRoad.repeat.set(14,120); nRoad.needsUpdate=true;
  const cobT=cvTex(256,256,(g,w,h)=>{
    g.fillStyle='#0b0d10'; g.fillRect(0,0,w,h);
    const R=seeded(11);
    for(let y=0;y<6;y++) for(let x=0;x<6;x++){
      const ox=(y%2)*21, px=x*42+ox, py=y*42;
      const v=0.62+R()*0.80;
      const hue=R()*12-6;
      g.fillStyle='rgb('+Math.round((152+hue)*v)+','+Math.round((156+hue)*v)+','+Math.round((164*v))+')';
      g.fillRect(px+2,py+2,38,38);
      g.fillStyle='rgba(3,4,6,1.0)'; g.fillRect(px,py,42,5.6); g.fillRect(px,py,5.6,42);
      g.fillStyle='rgba(196,220,244,'+(0.10+R()*0.16).toFixed(3)+')';
      g.fillRect(px+5,py+5,32,4);
    }
  });
  cobT.wrapS=cobT.wrapT=THREE.RepeatWrapping; cobT.repeat.set(4.8,70); cobT.needsUpdate=true;
  const road=plane(7.2,105,M(0x2e3238,{roughness:0.40,metalness:0.16,map:cobT})); road.rotation.x=-Math.PI/2; road.position.set(0,0.004,30); root.add(road);
  const cobbleT=cvTex(256,256,(g,w,h)=>{
    g.fillStyle='#3a3730'; g.fillRect(0,0,w,h);
    const R=seeded(7);
    for(let y=0;y<8;y++) for(let x=0;x<8;x++){
      const ox=(y%2)*16, px=x*32+ox, py=y*32;
      const v=0.55+R()*0.60;
      g.fillStyle='rgb('+Math.round((96+R()*20)*v)+','+Math.round((88+R()*20)*v)+','+Math.round((74+R()*20)*v)+')';
      g.fillRect(px+1.5,py+1.5,29,29);
      g.fillStyle='rgba(34,32,28,0.8)'; g.fillRect(px,py,32,2.4); g.fillRect(px,py,2.4,32);
    }
  });
  cobbleT.wrapS=cobbleT.wrapT=THREE.RepeatWrapping; cobbleT.repeat.set(0.9,44); cobbleT.needsUpdate=true;
  const walkM=M(0x4b483f,{roughness:0.54,metalness:0.10,map:cobbleT});
  for(const s of [-1,1]){ const w=box(1.9,0.14,105,walkM,s*4.6,0.07,30,root); }
  const curbM=M(0x9a8e7c);
  for(const s of [-1,1]) box(0.18,0.2,105,curbM,s*3.62,0.1,30,root);
  // houses
  const hs=[[-9.2,2,7,7,4.6],[9.4,4,8,7,5.0],[-9.6,14,7,6,4.2],[9.8,17,8,7,4.8],[-9.2,26,7,7,4.4],[9.4,29,8,6,4.4],[-9.8,40,7,7,4.6],[9.8,43,8,7,5.0]];
  const PAL=[{wall:0xcdb79b,roof:0xa8543a},{wall:0xdcc6a6,roof:0x8f4a34},{wall:0xc0a88c,roof:0xb06a45},
             {wall:0xe2d0b2,roof:0x94513a},{wall:0xc7a98d,roof:0x9c5c3c},{wall:0xd5bda0,roof:0xa85f3e}];
  hs.forEach((h,i)=>{ const pa=PAL[i%PAL.length];
    deco.add(houseSet(h[0],h[1],h[2],h[3],h[4],{win: i%3===0?2:1, winI: i%2? 0.7:1.1, wall:pa.wall, roof:pa.roof})); });
  deco.add(lampSet(-4.9,-1.0,0)); deco.add(lampSet(4.9,10.5,Math.PI)); deco.add(lampSet(-4.9,14,0)); deco.add(lampSet(4.9,21,Math.PI));
  deco.add(lampSet(4.9,30,Math.PI)); deco.add(lampSet(-4.9,38,0));
  deco.add(poleSet(5.2,10)); deco.add(poleSet(-5.3,24));
  const church=churchSet(1.5,62);
  church.traverse(o=>{ if(o.isMesh && o.material && o.material.color && !o.material.emissive){
    const c=o.material.color; const {r,g,b}=c;
    if(r>0.18 && r>=g && g>=b*0.85 && r<0.85) c.setHex(0xb0a898);
  } }); church.rotation.y=Math.PI; deco.add(church);
  root.userData.church=church;
  // ---- bunting: a real sagging line tied to the houses on both sides
  const flagCols=[0xd94f4f,0xf2c53d,0x4f8ad9,0xf2f2ee,0x59a86a,0xd97fb0];
  const ropeM=M(0x2e2820,{roughness:0.9});
  [3.2,10.8,18.6,26.4].forEach((bz,bi)=>{
    const half=5.62, yEnd=5.10, sag=0.78;
    const N=26;
    let prev=null;
    for(let i=0;i<=N;i++){
      const u=i/N, fx=-half+u*2*half;
      const fy=yEnd-sag*(1-Math.pow((fx/half),2));
      if(prev){
        const dx=fx-prev[0], dy=fy-prev[1];
        const len=Math.hypot(dx,dy);
        const seg=box(len,0.028,0.028,ropeM,(fx+prev[0])/2,(fy+prev[1])/2,bz,deco);
        seg.rotation.z=Math.atan2(dy,dx);
      }
      prev=[fx,fy];
    }
    // anchor plates on the house walls
    box(0.22,0.34,0.22,M(0x2a2620),-half,yEnd-0.12,bz,deco);
    box(0.22,0.34,0.22,M(0x2a2620), half,yEnd-0.12,bz,deco);
    for(let i=1;i<19;i++){
      const u=i/19, fx=-half+u*2*half;
      const fy=yEnd-sag*(1-Math.pow((fx/half),2));
      const f=box(0.24,0.30,0.015,M(flagCols[(i+bi)%flagCols.length],{roughness:0.95}),fx,fy-0.17,bz,deco);
      f.rotation.z=0.10*Math.sin(i*1.7+bi);
    }
  });

  // ---- villagers: the street is inhabited
  const crowd=new THREE.Group(); root.add(crowd); root.userData.crowd=crowd;
  const VIL=[
    {x:3.85,z:2.95,ry:-2.35,skin:0xd8a882,cloth:0x2f5f9c,pants:0x232a38,coat:0x2f5f9c,scale:0.97,face:'neutral'},
    {x:4.55,z:3.35,ry:0.75,skin:0xe2b48c,cloth:0x7a3f5e,pants:0x2c2430,coat:0x7a3f5e,hair:0x241610,scale:0.93,face:'smile'},
    {x:-4.30,z:5.40,ry:1.55,skin:0xd4a078,cloth:0x2e6f74,pants:0x25302f,coat:0x2e6f74,scale:0.95,face:'neutral',hold:{color:0xa88a52,w:0.44,h:0.34,d:0.34}},
    {x:5.15,z:8.60,ry:-1.57,skin:0xdcae86,cloth:0x4a5f8c,pants:0x232a34,coat:0x4a5f8c,brim:0x22283a,scale:0.98,face:'flat'},
    {x:-3.05,z:10.50,ry:2.55,skin:0xf2cba6,cloth:0xe8a83c,pants:0x2c2a2e,dress:0xe8a83c,hair:0x2c1c12,scale:0.60,face:'wonder'},
    {x:-4.55,z:12.20,ry:0.95,skin:0xe6b892,cloth:0xb0442e,pants:0x2a2226,coat:0xb0442e,hair:0x241a14,scale:0.92,face:'neutral'},
    {x:4.40,z:13.40,ry:-2.60,skin:0xe0b088,cloth:0x8a5a3a,pants:0x2a2622,coat:0x8a5a3a,brim:0x241e18,scale:1.02,face:'neutral'},
    {x:-4.35,z:15.60,ry:1.35,skin:0xd4a078,cloth:0x2f6b5c,pants:0x24302c,coat:0x2f6b5c,tophat:0x201c1a,mustache:0x2a1a12,scale:0.99,face:'neutral'},
    {x:3.30,z:16.90,ry:-2.85,skin:0xefc9a4,cloth:0xd8663c,pants:0x2e2a2c,coat:0xd8663c,hair:0x1c1310,scale:0.90,face:'neutral'},
    {x:4.75,z:18.60,ry:-1.20,skin:0xe6bc96,cloth:0x6a5a9c,pants:0x272436,coat:0x6a5a9c,brim:0x2a2438,scale:0.96,face:'neutral'},
    {x:-4.45,z:20.40,ry:1.80,skin:0xf0cba8,cloth:0x3a4f6e,pants:0x232a34,dress:0x3a4f6e,hair:0x241810,scale:0.88,face:'neutral'},
    {x:-3.60,z:22.20,ry:2.90,skin:0xdca87e,cloth:0x9c4a3a,pants:0x2a2426,coat:0x9c4a3a,brim:0x241c18,scale:0.95,face:'neutral'},
    {x:4.60,z:23.60,ry:-2.05,skin:0xe4b58e,cloth:0x8a6a3a,pants:0x2a2620,coat:0x8a6a3a,tophat:0x241d16,mustache:0x2a1a12,scale:0.99,face:'neutral'},
    {x:-1.95,z:31.00,ry:Math.PI,skin:0xe8bc94,cloth:0x4a6a8c,pants:0x252c36,coat:0x4a6a8c,hair:0x241a14,scale:0.91,face:'neutral',walk:1},
    {x:2.10,z:34.00,ry:Math.PI,skin:0xd8a882,cloth:0x3a6fb0,pants:0x2b3242,coat:0x2f5f9c,scale:0.95,face:'neutral',walk:1},
  ];
  const VR=seeded(21);
  const villagers=VIL.map((c,i)=>{
    const r1=VR(),r2=VR(),r3=VR(),r4=VR(),r5=VR();
    const cfg=Object.assign({},c,{mouthScale:c.dress?0.92:1,mustache:c.dress?0: c.mustache});
    // hats, scarves and bags so the crowd is not one mesh repeated
    if(r1>0.78 && !cfg.tophat && !cfg.hood) cfg.tophat=0x2a2320;
    else if(r1>0.50 && !cfg.brim) cfg.brim=(r2>0.5?0x3a2f26:0x24242c);
    if(r2>0.72) cfg.hold={color:(r4>0.5?0x6b4a2e:0x2f3a44),w:0.22,h:0.26,d:0.14};
    cfg.scale=(c.scale||1)*(0.93+r3*0.14);
    const a=avatar(cfg);
    const sy=(Math.abs(c.x)>3.6)?0.145:0.005;
    const brk = (i%5===2);                      // a few step out of the line toward camera
    const jx=(r4-0.5)*0.55, jz=(r5-0.5)*1.1 - (brk?1.7:0);
    a.group.position.set(c.x+jx,sy,c.z+jz);
    a.group.rotation.y=c.ry+(r2-0.5)*0.60;
    a.userData={baseZ:c.z+jz,walk:c.walk||0};
    setFace(a,c.face||'neutral');
    crowd.add(a.group); crowd.userData.ph=crowd.userData.ph||[];
    return a;
  });
  villagers.forEach((a,i)=>{ a.blinkAt=1.2+i*0.37; });
  crowd.visible=false;
  root.userData.villagers=villagers;

  // puddles: painted reflection (sky, moon, house silhouettes) + wet sheen on top
  const reflTex=(seed)=>{
    const R=seeded(seed);
    return cvTex(512,512,(g,w,h)=>{
      const gr=g.createLinearGradient(0,0,0,h);
      gr.addColorStop(0.00,'#141a22'); gr.addColorStop(0.22,'#1b232c');
      gr.addColorStop(0.36,'#26323e'); gr.addColorStop(0.44,'#6f9cc4');
      gr.addColorStop(0.50,'#cfe4f6'); gr.addColorStop(0.55,'#ffe0b0');
      gr.addColorStop(0.62,'#3c4650'); gr.addColorStop(0.80,'#20262d'); gr.addColorStop(1.00,'#14181e');
      g.fillStyle=gr; g.fillRect(0,0,w,h);
      g.globalCompositeOperation='lighter';
      g.filter='blur(18px)';
      for(let i=0;i<9;i++){
        const x=w*(0.05+R()*0.9), wd=w*(0.02+R()*0.05), top=h*(0.20+R()*0.25);
        const lg=g.createLinearGradient(x,top,x,h*0.95);
        lg.addColorStop(0,'rgba(255,226,180,0.34)'); lg.addColorStop(0.4,'rgba(220,180,140,0.14)');
        lg.addColorStop(1,'rgba(180,150,120,0)');
        g.fillStyle=lg; g.fillRect(x-wd/2,top,wd,h*0.95-top);
      }
      g.filter='none'; g.globalCompositeOperation='source-over';
      g.fillStyle='rgba(4,3,3,0.55)';
      g.fillRect(0,h*0.72,w,h*0.28);
    });
  };
  const waterMat=new THREE.MeshStandardMaterial({color:0x24404f, roughness:0.06, metalness:0.35, transparent:true, opacity:0.42, depthWrite:false});
  const rimMat=new THREE.MeshStandardMaterial({color:0x1b2026, roughness:0.35, metalness:0.25, transparent:true, opacity:0.55});
  STREET_PUDDLES.forEach((p,i)=>{
    let refl;
    if(i===5 && !NOREFL){
      refl=new Reflector(new THREE.CircleGeometry(1,64), {clipBias:0.004, textureWidth:512, textureHeight:512, color:0x8fa0b0});
      refl.rotation.x=-Math.PI/2; refl.scale.set(p.rx,p.rz,1); refl.position.set(p.x,0.03,p.z);
      refl.visible=false; root.userData.heroMirror=refl;
      const hd=new THREE.Mesh(new THREE.CircleGeometry(1,48), new THREE.MeshBasicMaterial({map:waterTex(), alphaMap:softEdgeTex(), transparent:true, opacity:1.0, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-6, polygonOffsetUnits:-6}));
      hd.rotation.x=-Math.PI/2; hd.scale.set(p.rx,p.rz,1); hd.position.set(p.x,0.015,p.z); hd.renderOrder=1;
      root.userData.heroDisc=hd;
    } else if(false){
      refl=new Reflector(new THREE.CircleGeometry(1,48), {clipBias:0.004, textureWidth:768, textureHeight:768, color:0x2f383e});
      refl.rotation.x=-Math.PI/2; refl.scale.set(p.rx,p.rz,1); refl.position.set(p.x,0.015,p.z);
    } else {
      refl=new THREE.Mesh(irregularDisc(64,i*7+3,0.20), new THREE.MeshBasicMaterial({map:waterTex(), alphaMap:softEdgeTex(), transparent:true, opacity:1.0, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-6, polygonOffsetUnits:-6}));
      refl.rotation.x=-Math.PI/2; refl.scale.set(p.rx,p.rz,1); refl.position.set(p.x,0.015,p.z);
      refl.renderOrder=1;
    }
    root.add(refl);
    (root.userData.puddleDiscs=root.userData.puddleDiscs||[]).push(refl);
    const m=new THREE.Mesh(irregularDisc(48,i*11+5,0.22), waterMat);
    m.rotation.x=-Math.PI/2; m.scale.set(p.rx,p.rz,1); m.position.set(p.x,0.032,p.z);
    m.renderOrder=6; root.add(m);
    const rings=new THREE.Group(); rings.position.set(p.x,0.040,p.z); root.add(rings);
    for(let r=0;r<3;r++){
      const rg=new THREE.Mesh(new THREE.RingGeometry(0.62,0.70,40),
        new THREE.MeshBasicMaterial({color:0xdceaf6, transparent:true, opacity:0.0, depthWrite:false, side:THREE.DoubleSide}));
      rg.rotation.x=-Math.PI/2; rg.userData.ph=r/3; rings.add(rg);
    }
    (root.userData.puddleRings=root.userData.puddleRings||[]).push({g:rings,rx:p.rx,rz:p.rz});

  });
  // haze planes
  const hazeT=cvTex(256,256,(g)=>{
    const rg=g.createRadialGradient(128,128,10,128,128,128);
    rg.addColorStop(0,'rgba(255,120,70,0.55)'); rg.addColorStop(0.5,'rgba(210,80,45,0.18)'); rg.addColorStop(1,'rgba(160,50,30,0)');
    g.fillStyle=rg; g.fillRect(0,0,256,256);
  });
  const shaftT=cvTex(128,256,(g,w,h)=>{
    const gr=g.createLinearGradient(0,0,0,h);
    gr.addColorStop(0,'rgba(255,180,120,0.55)'); gr.addColorStop(0.45,'rgba(255,140,85,0.18)');
    gr.addColorStop(1,'rgba(255,120,70,0)');
    g.fillStyle=gr; g.fillRect(0,0,w,h);
    const side=g.createLinearGradient(0,0,w,0);
    side.addColorStop(0,'rgba(0,0,0,1)'); side.addColorStop(0.25,'rgba(0,0,0,0)');
    side.addColorStop(0.75,'rgba(0,0,0,0)'); side.addColorStop(1,'rgba(0,0,0,1)');
    g.globalCompositeOperation='destination-out'; g.fillStyle=side; g.fillRect(0,0,w,h);
  });
  const addShaft=(x,z,rot,sc)=>{
    const m=new THREE.Mesh(new THREE.PlaneGeometry(3.2,9), new THREE.MeshBasicMaterial({map:shaftT, transparent:true, opacity:0.07, blending:THREE.AdditiveBlending, depthWrite:false, side:THREE.DoubleSide, fog:false}));
    m.position.set(x,4.6,z); m.rotation.set(0.18,rot,0.10); m.scale.setScalar(sc);
    root.add(m); return m;
  };
  const shafts=[addShaft(-4.9,-1.0,0.5,1.0),addShaft(4.9,6.5,-0.4,1.1),addShaft(-4.9,14,0.3,1.0),addShaft(4.9,21,-0.5,1.0),addShaft(-4.9,33,0.4,1.0)];
  root.userData.shafts=shafts;
  const haze=[];
  for(let i=0;i<4;i++){
    const s=new THREE.Sprite(new THREE.SpriteMaterial({map:hazeT, transparent:true, opacity:0.05, blending:THREE.AdditiveBlending, depthWrite:false}));
    s.scale.set(26,14,1); s.position.set(-6+i*5, 2.2+i*0.5, 8+i*7); root.add(s); haze.push(s);
  }
  root.userData.haze=haze;
  const moonTex=cvTex(256,256,(g)=>{
    const rg=g.createRadialGradient(128,128,0,128,128,128);
    rg.addColorStop(0,'rgba(255,252,242,1)'); rg.addColorStop(0.34,'rgba(255,248,232,1)');
    rg.addColorStop(0.40,'rgba(255,240,215,0.55)'); rg.addColorStop(0.62,'rgba(255,225,190,0.16)');
    rg.addColorStop(1,'rgba(255,210,170,0)');
    g.fillStyle=rg; g.fillRect(0,0,256,256);
  });
  const mkMoon=(p,r)=>{
    const gl=new THREE.Sprite(new THREE.SpriteMaterial({map:moonTex, transparent:true, opacity:0.10, blending:THREE.AdditiveBlending, depthWrite:false}));
    gl.scale.set(r*4.2,r*4.2,1); gl.position.set(p.x,0.13,p.z+0.15); gl.renderOrder=2; root.add(gl);
    return {gl};
  };
  const mkPool=(r)=>{
    const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(255,235,205), transparent:true, opacity:0.5, blending:THREE.AdditiveBlending, depthWrite:false}));
    sp.scale.set(r,r,1); sp.renderOrder=2; sp.visible=false; root.add(sp); return sp;
  };
  root.userData.poolA=mkPool(2.6); root.userData.poolB=mkPool(2.2);
  root.userData.poolA.material.opacity=0.0; root.userData.poolB.material.opacity=0.0;
  root.userData.moonA=mkMoon(STREET_PUDDLES[0],0.30);
  root.userData.moonB=mkMoon(STREET_PUDDLES[3],0.26);
  root.userData.moonC=mkMoon(STREET_PUDDLES[2],0.22);
  // lights
  const hemi=new THREE.HemisphereLight(0x9fc6ff, 0x6a5642, 0.60); root.add(hemi);
  const dir=new THREE.DirectionalLight(0xffd7a2, 3.60); dir.position.set(-13,5.0,-9); root.add(dir);
  dir.castShadow=true; dir.shadow.mapSize.set(1024,1024);
  dir.shadow.camera.left=-22; dir.shadow.camera.right=22; dir.shadow.camera.top=28; dir.shadow.camera.bottom=-14;
  dir.shadow.camera.near=1; dir.shadow.camera.far=70; dir.shadow.bias=-0.0006; dir.shadow.normalBias=0.05; dir.shadow.radius=4;
  root.userData.sun=dir;
  const fill=new THREE.DirectionalLight(0x8fb8ec, 0.95); fill.position.set(7,7,22); root.add(fill);
  const rim=new THREE.DirectionalLight(0xffb070, 0.55); rim.position.set(3,4,-16); root.add(rim);
  // clouds
  const cloudTex=cvTex(256,128,(g,w,h)=>{
    g.clearRect(0,0,w,h);
    const R=seeded(21);
    for(let i=0;i<9;i++){
      const cx=40+R()*176, cy=54+R()*40, r=26+R()*34;
      const rg=g.createRadialGradient(cx,cy,2,cx,cy,r);
      rg.addColorStop(0,'rgba(255,252,246,0.85)'); rg.addColorStop(0.55,'rgba(250,246,240,0.35)');
      rg.addColorStop(1,'rgba(245,240,235,0)');
      g.fillStyle=rg; g.beginPath(); g.arc(cx,cy,r,0,Math.PI*2); g.fill();
    }
  });
  const clouds=[];
  for(let i=0;i<7;i++){
    const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:cloudTex, transparent:true, opacity:0.55, depthWrite:false, fog:false}));
    sp.scale.set(34+i*6, 13+i*2, 1);
    sp.position.set(-46+i*16, 26+ (i%3)*5, 34+ (i%4)*16);
    root.add(sp); clouds.push(sp);
  }
  root.userData.clouds=clouds;
  // rain
  const rainFar=makeRain(1100,{area:40,yTop:15,spd:10,len:0.34,thick:0.007,opacity:0.13,seed:3,cz:12});
  const rainNear=makeRain(280,{area:11,yTop:8,spd:13,len:0.44,thick:0.006,opacity:0.10,seed:9,cz:4});
  root.add(rainFar); root.add(rainNear);
  root.userData.rain=[rainFar,rainNear];

// ---------------- ROBLOX STREET DRESSING ----------------
function studGrid(par,x,y,z,w,d,mat,step=0.42,r=0.055,h=0.035){
  const nx=Math.max(1,Math.round(w/step)), nz=Math.max(1,Math.round(d/step));
  const g0=new THREE.CylinderGeometry(r,r,h,8);
  const im=new THREE.InstancedMesh(g0,mat,nx*nz); const m=new THREE.Matrix4();
  let i=0;
  for(let a=0;a<nx;a++)for(let b=0;b<nz;b++){
    const px=x-w/2+(a+0.5)*w/nx, pz=z-d/2+(b+0.5)*d/nz;
    m.makeTranslation(px,y,pz); im.setMatrixAt(i++,m);
  }
  im.castShadow=true; im.receiveShadow=true; par.add(im); return im;
}
function dressDriveway(root){
  const g=new THREE.Group();
  const wood=M(0x7d7468,{roughness:0.9}), woodD=M(0x5f584f,{roughness:0.9});
  const green=M(0x2a6a4c,{roughness:0.95}), greenD=M(0x1e523c,{roughness:0.95});
  const metal=M(0x4a5560,{roughness:0.5,metalness:0.4});
  // picket fence between street and house front (x ~ 5.85)
  for(let z=1.4; z<=9.6; z+=0.66){ box(0.11,1.06,0.17,wood,5.85,0.53,z,g); }
  box(0.07,0.11,8.4,woodD,5.85,0.80,5.5,g);
  box(0.07,0.11,8.4,woodD,5.85,0.34,5.5,g);
  // hedge blocks behind fence
  for(let z=1.8; z<=9.2; z+=1.15){
    const hh=0.9+((z*7)%3)*0.10;
    box(1.0,hh,1.05,(Math.round(z*3)%2)?green:greenD,6.55,hh/2,z,g);
    studGrid(g,6.55,hh+0.02,z,1.0,1.05,greenD);
  }
  // mailbox on a post
  box(0.14,1.0,0.14,woodD,6.35,0.5,2.2,g);
  const mb=box(0.52,0.40,0.36,M(0x2b3a52,{roughness:0.5}),6.35,1.20,2.2,g);
  box(0.06,0.5,0.06,M(0xc03a2a,{roughness:0.6}),6.60,1.55,2.2,g);
  studGrid(g,6.35,1.41,2.2,0.52,0.36,metal);
  // bin
  box(0.66,0.92,0.62,M(0x3c4a44,{roughness:0.7}),5.5,0.46,8.3,g);
  box(0.72,0.09,0.68,M(0x2c3a36,{roughness:0.7}),5.5,0.96,8.3,g);
  studGrid(g,5.5,1.02,8.3,0.72,0.68,metal);
  // a bike leaned on the fence (blocky)
  box(0.10,0.10,1.1,M(0xc0453a,{roughness:0.5}),5.62,0.62,6.9,g);
  // parked car further down the street
  const car=new THREE.Group();
  const body=box(1.85,0.72,4.0,M(0x2f6bd8,{roughness:0.42,metalness:0.15}),0,0.55,0,car);
  box(1.62,0.62,1.9,M(0x9fd0e8,{roughness:0.2,metalness:0.1}),0,1.16,-0.25,car);
  box(1.70,0.30,3.6,M(0x1d3f86,{roughness:0.5}),0,0.30,0,car);
  [[-0.95,1.35],[0.95,1.35],[-0.95,-1.35],[0.95,-1.35]].forEach(w=>{
    const t=new THREE.Mesh(new THREE.CylinderGeometry(0.34,0.34,0.22,12),M(0x14161c,{roughness:0.8}));
    t.rotation.z=Math.PI/2; t.position.set(w[0],0.34,w[1]); car.add(t);
  });
  studGrid(car,0,0.92,0.5,1.85,3.2,M(0x2558b8));
  car.position.set(-2.55,0,20.5); car.rotation.y=0.06; g.add(car);
  // traffic sign
  box(0.10,2.2,0.10,metal,-3.2,1.1,9.0,g);
  box(0.86,0.86,0.08,M(0xd8d2c0,{roughness:0.7}),-3.2,2.05,9.0,g);
  box(0.60,0.60,0.10,M(0xc03a2a,{roughness:0.6}),-3.2,2.05,9.05,g);
  // a couple of foreground blocks near camera: curb stub + hydrant
  box(0.42,0.72,0.42,M(0xb0342a,{roughness:0.6}),4.05,0.36,1.40,g);
  box(0.52,0.16,0.52,M(0x8a2a22,{roughness:0.6}),4.05,0.78,1.40,g);
  studGrid(g,4.05,0.87,1.40,0.52,0.52,metal);
  root.add(g); return g;
}
  dressDriveway(root);
  root.traverse(o=>{ if(o.isMesh && o.geometry && o.geometry.type!=='Sprite'){
    o.receiveShadow=true;
    if(o.geometry.boundingSphere===null) o.geometry.computeBoundingSphere();
    o.castShadow = (o.geometry.boundingSphere? o.geometry.boundingSphere.radius : 0) > 0.85;
  } });
  return root;
}

// ============================== INTERIOR ==============================
function buildInterior(){
  const root=new THREE.Group();
  const wallM=M(0x123033,{roughness:1.0});
  const wallD=M(0x0d2326,{roughness:1.0});
  const floorM=M(0x0a1a1c,{roughness:0.55,metalness:0.15});
  const ceilM=M(0x0a1a1d,{roughness:1.0});
  const RX=3.5, RZ=3.0, HH=2.75;
  const fl=plane(RX*2,RZ*2,floorM); fl.rotation.x=-Math.PI/2; fl.position.y=0; root.add(fl);
  const ce=plane(RX*2,RZ*2,ceilM); ce.rotation.x=Math.PI/2; ce.position.y=HH; root.add(ce);
  const back=plane(RX*2,HH,wallM); back.position.set(0,HH/2,-RZ); root.add(back);
  const front=plane(RX*2,HH,wallD); front.position.set(0,HH/2,RZ); front.rotation.y=Math.PI; root.add(front);
  const left=plane(RZ*2,HH,wallM); left.rotation.y=Math.PI/2; left.position.set(-RX,HH/2,0); root.add(left);
  // right wall with doorway gap
  const seg=(z0,z1)=>{ const w=z1-z0; const m=plane(w,HH,wallD); m.rotation.y=-Math.PI/2; m.position.set(RX,HH/2,(z0+z1)/2); root.add(m); };
  seg(-RZ,-2.1); seg(-0.9,RZ);
  const doorTop=plane(1.2,HH-2.05,wallD); doorTop.rotation.y=-Math.PI/2; doorTop.position.set(RX,(2.05+HH)/2,-1.5); root.add(doorTop);
  // hallway beyond doorway
  const hallM=M(0x081417,{roughness:1});
  const hallBack=plane(2.4,HH,hallM); hallBack.rotation.y=-Math.PI/2; hallBack.position.set(RX+2.2,HH/2,-1.5); root.add(hallBack);
  const hallGlow=new THREE.PointLight(0x2ad0c0, 4, 5, 2); hallGlow.position.set(RX+1.2,1.9,-1.5); root.add(hallGlow);
  // window on left wall (red outside)
  const winG=new THREE.Group(); winG.position.set(-RX+0.02,1.62,1.15); winG.rotation.y=Math.PI/2; root.add(winG);
  const winPane=plane(1.9,1.35,new THREE.MeshBasicMaterial({map:cvTex(128,96,(g,w,h)=>{
    const gr=g.createLinearGradient(0,0,0,h); gr.addColorStop(0,'#c2502c'); gr.addColorStop(0.55,'#7a2a18'); gr.addColorStop(1,'#1a0a08');
    g.fillStyle=gr; g.fillRect(0,0,w,h);
    g.strokeStyle='rgba(220,190,180,0.35)'; g.lineWidth=1;
    for(let i=0;i<70;i++){ const x=Math.random()*w, y=Math.random()*h; g.beginPath(); g.moveTo(x,y); g.lineTo(x-2,y+7); g.stroke(); }
  })}),winG);
  winPane.position.z=0.02;
  const frameM=M(0x0a1214);
  box(2.0,0.09,0.10,frameM,0,0.70,0.04,winG); box(2.0,0.09,0.10,frameM,0,-0.70,0.04,winG);
  box(0.09,1.5,0.10,frameM,-0.98,0,0.04,winG); box(0.09,1.5,0.10,frameM,0.98,0,0.04,winG);
  box(0.07,1.42,0.08,frameM,0,0,0.05,winG); box(1.94,0.07,0.08,frameM,0,0.06,0.05,winG);
  const winLight=new THREE.PointLight(0xff5a2a, 9, 6, 2); winLight.position.set(-RX+0.7,1.6,1.15); root.add(winLight);
  // kitchen counter
  const counterM=M(0x143034,{roughness:0.5,metalness:0.2});
  box(2.6,0.9,0.62,counterM,-2.1,0.45,-RZ+0.33,root);
  box(2.7,0.06,0.66,M(0x1b4045,{roughness:0.25,metalness:0.4}),-2.1,0.93,-RZ+0.33,root);
  box(2.4,0.7,0.34,M(0x102a2e),-2.1,1.85,-RZ+0.18,root);
  // wall clock
  const clock=new THREE.Group(); clock.position.set(-1.75,1.96,-RZ+0.05); root.add(clock);
  const face=new THREE.Mesh(new THREE.CylinderGeometry(0.27,0.27,0.05,32),M(0x9c968a,{roughness:0.7}));
  face.rotation.x=Math.PI/2; clock.add(face);
  const rim=new THREE.Mesh(new THREE.TorusGeometry(0.275,0.022,8,32),M(0x0a1214)); clock.add(rim);
  const handM=new THREE.MeshBasicMaterial({color:0x0a0a0c});
  const mkHand=(len,wid,z,col)=>{
    const p=new THREE.Group(); p.position.set(0,0,z); clock.add(p);
    const h=box(wid,len,0.010,new THREE.MeshBasicMaterial({color:col}),0,len/2-0.02,0,p);
    return p;
  };
  const mP=mkHand(0.155,0.016,0.030,0x14171a);
  const hP=mkHand(0.105,0.022,0.038,0x14171a);
  const sP=mkHand(0.175,0.006,0.046,0x8a2b20);
  root.userData.clock={mP,hP,sP};
  // front-wall dressing: framed picture, cabinet, coat on a hook
  const picG=new THREE.Group(); picG.position.set(0.95,1.72,RZ-0.03); picG.rotation.y=Math.PI; root.add(picG);
  box(0.86,0.62,0.05,M(0x0a1214),0,0,0,picG);
  const picArt=plane(0.74,0.50,new THREE.MeshStandardMaterial({map:cvTex(128,96,(g,w,h)=>{
    const gr=g.createLinearGradient(0,0,0,h); gr.addColorStop(0,'#2a3c4a'); gr.addColorStop(0.55,'#5e7a6a'); gr.addColorStop(1,'#1a2a24');
    g.fillStyle=gr; g.fillRect(0,0,w,h);
    g.fillStyle='rgba(220,230,240,0.55)'; g.beginPath(); g.arc(w*0.62,h*0.34,9,0,7); g.fill();
    g.fillStyle='rgba(10,20,18,0.75)';
    for(let i=0;i<7;i++){ const x=i*(w/6.5); g.beginPath(); g.moveTo(x,h); g.lineTo(x+w*0.06,h*0.42); g.lineTo(x+w*0.12,h); g.fill(); }
  }),roughness:0.8}),picG);
  picArt.position.z=0.035;
  box(0.90,0.06,0.06,M(0x0a1214),0,0.32,0.02,picG);
  const cab=new THREE.Group(); cab.position.set(-1.55,0,RZ-0.22); root.add(cab);
  box(1.5,0.86,0.40,M(0x123034,{roughness:0.55}),0,0.43,0,cab);
  box(1.56,0.05,0.44,M(0x1b4045,{roughness:0.3,metalness:0.35}),0,0.88,0,cab);
  for(const hx of [-0.36,0.36]) box(0.05,0.05,0.05,M(0x9c968a,{metalness:0.6,roughness:0.4}),hx,0.55,0.21,cab);
  const coat=new THREE.Group(); coat.position.set(2.35,1.62,RZ-0.06); root.add(coat);
  box(0.10,0.10,0.06,M(0x0a1214),0,0.20,0,coat);
  box(0.42,0.72,0.10,M(0x2a3a2e,{roughness:0.95}),0,-0.20,0.06,coat);
  box(0.44,0.16,0.12,M(0x223028,{roughness:0.95}),0,0.14,0.06,coat);
  // table + chairs
  const tbl=new THREE.Group(); tbl.position.set(-1.35,0,1.35); root.add(tbl);
  box(1.3,0.06,0.95,M(0x1d3a3c,{roughness:0.5}),0,0.74,0,tbl);
  for(const sx of [-0.55,0.55]) for(const sz of [-0.38,0.38]) box(0.07,0.74,0.07,M(0x12262a),sx,0.37,sz,tbl);
  const chair=(x,z,rot)=>{ const c=new THREE.Group(); c.position.set(x,0,z); c.rotation.y=rot; tbl.add(c);
    box(0.46,0.06,0.46,M(0x16333a),0,0.46,0,c); box(0.46,0.52,0.06,M(0x16333a),0,0.72,-0.2,c);
    for(const sx of [-0.19,0.19]) for(const sz of [-0.19,0.19]) box(0.05,0.46,0.05,M(0x0f2226),sx,0.23,sz,c);
    return c; };
  chair(-0.75,1.15,0.2); chair(0.55,1.45,-0.5); chair(-1.35,1.05,Math.PI*0.95);
  const plate=new THREE.Mesh(new THREE.CylinderGeometry(0.16,0.14,0.025,24),M(0xb9b6a8,{roughness:0.5})); plate.position.set(-0.4,0.79,0.3); tbl.add(plate);
  const phone=box(0.10,0.012,0.19,new THREE.MeshStandardMaterial({color:0x05060a,emissive:0x6fd8ff,emissiveIntensity:1.6}),0.1,0.78,0.15,tbl);
  phone.rotation.y=0.3;
  // couch
  const couchM=M(0x24444f,{roughness:0.92});
  const couch=new THREE.Group(); couch.position.set(1.55,0,-0.15); root.add(couch);
  box(2.0,0.42,0.85,couchM,0,0.21,0,couch);
  box(2.0,0.62,0.20,couchM,0,0.72,0.36,couch);
  box(0.18,0.55,0.85,couchM,-0.95,0.45,0,couch); box(0.18,0.55,0.85,couchM,0.95,0.45,0,couch);
  // TV on back wall
  const tv=new THREE.Group(); tv.position.set(1.55,1.66,-RZ+0.06); root.add(tv);
  box(1.5,0.9,0.06,M(0x05070a),0,0,0,tv);
  const tvScreen=plane(1.38,0.78,new THREE.MeshBasicMaterial({map:cvTex(128,72,(g,w,h)=>{
    const gr=g.createLinearGradient(0,0,w,h); gr.addColorStop(0,'#123c4a'); gr.addColorStop(0.5,'#1d6b78'); gr.addColorStop(1,'#0a2430');
    g.fillStyle=gr; g.fillRect(0,0,w,h);
    g.fillStyle='rgba(200,255,255,0.25)';
    for(let i=0;i<8;i++) g.fillRect(Math.random()*w,Math.random()*h,20,3);
  })}),tv); tvScreen.position.z=0.04;
  const tvLight=new THREE.PointLight(0xa8ecff, 55, 11, 2); tvLight.position.set(1.55,1.15,-RZ+1.1); root.add(tvLight);
  const lampShade=new THREE.Mesh(new THREE.CylinderGeometry(0.20,0.26,0.26,12,1,true),new THREE.MeshStandardMaterial({color:0x6a4a2a, emissive:0xffb066, emissiveIntensity:0.9, side:THREE.DoubleSide}));
  lampShade.position.set(-2.9,1.45,1.9); root.add(lampShade);
  box(0.06,1.45,0.06,M(0x0d1c20),-2.9,0.72,1.9,root);
  const warmLamp=new THREE.PointLight(0xffb066, 26, 9, 2); warmLamp.position.set(-2.9,1.42,1.9); root.add(warmLamp);
  // ceiling lamp
  const lampC=new THREE.Mesh(new THREE.ConeGeometry(0.28,0.22,12),M(0x0d2428)); lampC.position.set(0,HH-0.12,0.4); root.add(lampC);
  const bulb=new THREE.Mesh(new THREE.SphereGeometry(0.07,10,8),new THREE.MeshBasicMaterial({color:0xbdf6ea})); bulb.position.set(0,HH-0.26,0.4); root.add(bulb);
  const amb=new THREE.AmbientLight(0x6f9aa2, 0.55); root.add(amb);
  const roomKey=new THREE.DirectionalLight(0xffe0c0, 1.5); roomKey.position.set(-3,3.2,2.5);
  roomKey.castShadow=true; roomKey.shadow.mapSize.set(1024,1024);
  roomKey.shadow.camera.left=-5; roomKey.shadow.camera.right=5; roomKey.shadow.camera.top=4; roomKey.shadow.camera.bottom=-4;
  roomKey.shadow.bias=-0.0009; root.add(roomKey);
  const tealL=new THREE.PointLight(0xe6f2ec, 3.0, 9, 2); tealL.position.set(0,HH-0.20,0.6); root.add(tealL);
  const intAmb=new THREE.AmbientLight(0x2e6a78, 0.85); root.add(intAmb); root.userData.intAmb=intAmb;
  const counterL=new THREE.PointLight(0xffb070, 3.2, 4.0, 2); counterL.position.set(-2.1,2.2,-2.2); root.add(counterL);
  root.userData.lights={tealL,tvLight,winLight,counterL};
  root.traverse(o=>{ if(o.isMesh){ o.castShadow=true; o.receiveShadow=true; } });
  return root;
}

// ============================== UNDERWATER ==============================
function buildUnderwater(){
  const root=new THREE.Group();
  root.fog=new THREE.FogExp2(0x04161c, 0.10);
  const surfT=cvTex(256,256,(g,w,h)=>{
    const gr=g.createLinearGradient(0,0,0,h);
    gr.addColorStop(0,'#e0703c'); gr.addColorStop(0.4,'#a8402a'); gr.addColorStop(0.75,'#3a1410'); gr.addColorStop(1,'#0a1a20');
    g.fillStyle=gr; g.fillRect(0,0,w,h);
    g.globalCompositeOperation='lighter';
    for(let i=0;i<40;i++){ g.strokeStyle='rgba(255,180,130,0.10)'; g.lineWidth=2+Math.random()*4;
      g.beginPath(); g.moveTo(0,Math.random()*h); g.bezierCurveTo(w*0.3,Math.random()*h,w*0.6,Math.random()*h,w,Math.random()*h); g.stroke(); }
  });
  const surf=new THREE.Mesh(new THREE.PlaneGeometry(30,30,1,1), new THREE.MeshBasicMaterial({map:surfT, transparent:true, opacity:0.66, side:THREE.DoubleSide, fog:false}));
  surf.rotation.x=Math.PI/2; surf.position.y=2.0; root.add(surf);
  const surf2=new THREE.Mesh(new THREE.PlaneGeometry(30,30), new THREE.MeshBasicMaterial({map:surfT, transparent:true, opacity:0.35, blending:THREE.AdditiveBlending, side:THREE.DoubleSide, fog:false}));
  surf2.rotation.x=Math.PI/2; surf2.position.y=1.75; root.add(surf2);
  root.userData.surf=surf; root.userData.surf2=surf2;
  // murk volume
  const murk=new THREE.Mesh(new THREE.PlaneGeometry(60,60), new THREE.MeshBasicMaterial({color:0x03141a, transparent:true, opacity:0.95, fog:false}));
  murk.position.set(0,0,44); root.add(murk);
  const legs=new THREE.Group(); legs.position.set(0.6,0,7.2); root.add(legs);
  const lm=new THREE.MeshBasicMaterial({color:0x02080a, fog:false});
  box(0.18,1.4,0.20,lm,-0.14,2.25,0,legs); box(0.18,1.4,0.20,lm,0.14,2.25,0,legs);
  const lglow=new THREE.PointLight(0xff8a50, 5, 8, 2); lglow.position.set(0.6,1.9,6.4); root.add(lglow);
  // particles
  const R=seeded(21); const pn=260;
  const pg=new THREE.BufferGeometry(); const pos=new Float32Array(pn*3);
  for(let i=0;i<pn;i++){ pos[i*3]=(R()-0.5)*14; pos[i*3+1]=(R()-0.5)*7; pos[i*3+2]=-R()*18+2; }
  pg.setAttribute('position', new THREE.BufferAttribute(pos,3));
  const pts=new THREE.Points(pg, new THREE.PointsMaterial({color:0x9fd8d8, size:0.035, transparent:true, opacity:0.5, blending:THREE.AdditiveBlending, depthWrite:false}));
  root.add(pts); root.userData.particles=pts;
  // the thing below
  const thing=new THREE.Group(); thing.position.set(0.4,-1.1,-5.5); root.add(thing);
  const bodyM=new THREE.MeshBasicMaterial({color:0x02080a, fog:false});
  const body=box(1.9,2.6,0.9,bodyM,0,0,0,thing);
  const sh1=box(0.5,2.2,0.5,bodyM,-1.15,0.2,0,thing); sh1.rotation.z=0.25;
  const sh2=box(0.5,2.2,0.5,bodyM,1.15,0.2,0,thing); sh2.rotation.z=-0.25; sh2.userData=sh2.userData||{}; sh2.userData.arm=true;
  const eyeM=new THREE.MeshBasicMaterial({color:0xdff6ff, fog:false});
  const e1=new THREE.Mesh(new THREE.SphereGeometry(0.055,8,8),eyeM); e1.position.set(-0.22,0.72,0.46); thing.add(e1);
  const e2=new THREE.Mesh(new THREE.SphereGeometry(0.055,8,8),eyeM); e2.position.set(0.22,0.72,0.46); thing.add(e2);
  const eyeGlow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(220,245,255), transparent:true, opacity:0.5, blending:THREE.AdditiveBlending, depthWrite:false, fog:false}));
  eyeGlow.scale.set(1.6,1.0,1); eyeGlow.position.set(0,0.72,0.5); thing.add(eyeGlow);
  const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(70,130,150), transparent:true, opacity:0.42, blending:THREE.AdditiveBlending, depthWrite:false, fog:false}));
  halo.scale.set(7,6,1); halo.position.set(0,0.4,-0.9); thing.add(halo);
  root.userData.thing=thing;
  const topL=new THREE.PointLight(0xff9a60, 12, 14, 2); topL.position.set(0,1.9,0); root.add(topL);
  const amb=new THREE.AmbientLight(0x1a4a52, 1.1); root.add(amb);
  return root;
}

// ============================== ASSEMBLY ==============================
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x05060a);
const street=buildStreet(); scene.add(street);
const interior=buildInterior(); scene.add(interior);
const underwater=buildUnderwater(); scene.add(underwater);
interior.visible=false; underwater.visible=false;
// ---- image based lighting from a procedural sky

const envScene=new THREE.Scene();
const envSky=new THREE.Mesh(new THREE.SphereGeometry(80,32,20),
  new THREE.MeshBasicMaterial({map:skyTexture(), side:THREE.BackSide}));
envScene.add(envSky);
const sunDisc=new THREE.Mesh(new THREE.CircleGeometry(6,32), new THREE.MeshBasicMaterial({color:0xfff0d0}));
sunDisc.position.set(-26,30,-18); sunDisc.lookAt(0,0,0); envScene.add(sunDisc);
const envRT=pmrem.fromScene(envScene, 0.06);
scene.environment=envRT.texture;
scene.environmentIntensity=0.55;
const keyL=new THREE.DirectionalLight(0xffb27a,0); scene.add(keyL);
const outL=new THREE.PointLight(0x9fc0e0,0,7,2); scene.add(outL);
const rimL=new THREE.DirectionalLight(0xff6a34,0); scene.add(rimL);
const fillL=new THREE.DirectionalLight(0x3fd8c8,0); scene.add(fillL);
const faceL=new THREE.DirectionalLight(0xffe8d0,0); scene.add(faceL);
const faceKeyL=new THREE.PointLight(0xfff4e6,0,4.5,2.0); scene.add(faceKeyL);
const cam=new THREE.PerspectiveCamera(38, W/H, 0.12, 260);
function setCam(pos, look, fov=38, roll=0){
  cam.position.copy(pos); cam.fov=fov; cam.updateProjectionMatrix();
  cam.lookAt(look); if(roll) cam.rotateZ(roll);
}
function shake(t, amp=0.006){
  cam.position.x += Math.sin(t*13.1)*amp + Math.sin(t*7.3)*amp*0.6;
  cam.position.y += Math.sin(t*11.7+1.3)*amp*0.8;
  cam.rotateZ(Math.sin(t*5.1)*amp*0.12);
}
// characters
const ethan=avatar({skin:0xe0a878, cloth:0x2b3d55, pants:0x1a2433, hair:0x120e0c, face:'neutral', scale:0.94, coat:0x24344a});
const lily=avatar({skin:0xfad6b0, cloth:0xf2c53d, pants:0x2a2c34, hair:0x2a1a12, hood:0xe8b52e, brim:0xe8b52e, dress:0xf2c53d, face:'flat', scale:0.66, mouthScale:0.92});
const mom=avatar({skin:0x9aa8a8, cloth:0x54646e, pants:0x2a3238, hair:0x1a1414, face:'wide', scale:0.95});
const eRefl=avatar({skin:0x8f6a52, cloth:0x0d1319, pants:0x0a1016, hair:0x0a0808, face:'wide', scale:0.94});
const lRefl=avatar({skin:0x9c7a5e, cloth:0x8a6418, pants:0x171719, hair:0x1a1010, hood:0x8a6418, face:'smile', scale:0.66});
[eRefl,lRefl].forEach(a=>{ a.group.traverse(o=>{ if(o.isMesh){
  const isDecal = o.geometry && o.geometry.type==='PlaneGeometry';
  if(isDecal){ o.renderOrder=6; o.material.depthWrite=false; o.material.depthTest=true; o.material.side=THREE.DoubleSide; o.material.polygonOffset=true; o.material.polygonOffsetFactor=-4; o.material.polygonOffsetUnits=-4; return; }
  o.renderOrder=3;
  const c = o.userData.pale ? 0xe6f2f4 : (o.userData.part==='arm' ? 0x6d90ab : (o.userData.part==='hand' ? 0xa8c4d4 : 0x4e7a96));
  o.material = new THREE.MeshBasicMaterial({color:c, transparent:true, opacity:0.92, depthWrite:false, depthTest:true, side:THREE.DoubleSide}); } }); });
const threat=avatar({skin:0x05080b, cloth:0x05080b, pants:0x05080b, hair:0x05080b, face:'wide', scale:1.0});
threat.group.traverse(o=>{ if(o.isMesh){ o.material=new THREE.MeshBasicMaterial({color:0x05080b, transparent:true, depthWrite:false}); o.renderOrder=3; } });
const eyeMat=new THREE.MeshBasicMaterial({color:0xcfeeff, transparent:true, depthWrite:false});
[-0.11,0.11].forEach(x=>{ const e=new THREE.Mesh(new THREE.SphereGeometry(0.035,10,10), eyeMat); e.position.set(x,0.02,0.235); e.renderOrder=5; threat.head.add(e); });
const eyeG=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(190,240,255), transparent:true, opacity:0.75, blending:THREE.AdditiveBlending, depthWrite:false}));
eyeG.scale.set(0.9,0.55,1); eyeG.position.set(0,0.02,0.26); eyeG.renderOrder=5; threat.head.add(eyeG);
threat.group.visible=false; street.add(threat.group);
const reflChars=new THREE.Group(); reflChars.scale.y=-1; street.add(reflChars);
reflChars.add(eRefl.group); reflChars.add(lRefl.group);
scene.add(ethan.group); scene.add(lily.group); scene.add(mom.group);
[ethan,lily,mom,eRefl,lRefl].forEach(a=>{ a.group.visible=false; });
// props
const props=new THREE.Group(); street.add(props);
const bucket=new THREE.Group();
const bkt=new THREE.Mesh(new THREE.CylinderGeometry(0.30,0.25,0.36,12), M(0x9aa4a8,{roughness:0.45,metalness:0.35}));
bkt.position.y=0.18; bucket.add(bkt);
const bktIn=new THREE.Mesh(new THREE.CylinderGeometry(0.26,0.22,0.30,12), M(0x2a3340,{roughness:0.6}));
bktIn.position.y=0.22; bucket.add(bktIn);
const standing=new THREE.Mesh(new THREE.CylinderGeometry(0.245,0.235,0.26,16), new THREE.MeshStandardMaterial({color:0x2e5c86, roughness:0.03, metalness:0.30, transparent:true, opacity:0.72}));
standing.position.y=0.50; bucket.add(standing);
const moonIn=new THREE.Mesh(new THREE.CircleGeometry(0.085,18), new THREE.MeshBasicMaterial({color:0xfff6dc}));
moonIn.rotation.x=-Math.PI/2; moonIn.position.set(0.06,0.646,0.03); bucket.add(moonIn);
const moonHalo=new THREE.Mesh(new THREE.CircleGeometry(0.175,18), new THREE.MeshBasicMaterial({color:0xdfeeff, transparent:true, opacity:0.30}));
moonHalo.rotation.x=-Math.PI/2; moonHalo.position.set(0.06,0.644,0.03); bucket.add(moonHalo);
const meniscus=new THREE.Mesh(new THREE.CircleGeometry(0.246,16), new THREE.MeshStandardMaterial({color:0x27507a, roughness:0.03, metalness:0.10, transparent:true, opacity:0.62}));
meniscus.rotation.x=-Math.PI/2; meniscus.position.y=0.632; bucket.add(meniscus);
bucket.position.set(5.05,0.145,6.10); bucket.visible=false; props.add(bucket);
const drive=plane(3.4,5.2,M(0x6a6458,{roughness:0.9})); drive.rotation.x=-Math.PI/2; drive.position.set(8.4,0.006,4.2); props.add(drive);
// wet pavement patch + contact shadow for the driveway beat (toggled per shot)
const wetTex=cvTex(256,256,(g,w,h)=>{
  g.fillStyle='#15181c'; g.fillRect(0,0,w,h);
  const R=seeded(23);
  for(let i=0;i<140;i++){ const x=R()*w,y=R()*h,r=6+R()*34;
    const rg=g.createRadialGradient(x,y,1,x,y,r);
    rg.addColorStop(0,'rgba(120,140,168,'+(0.05+R()*0.10).toFixed(3)+')'); rg.addColorStop(1,'rgba(0,0,0,0)');
    g.fillStyle=rg; g.beginPath(); g.arc(x,y,r,0,7); g.fill(); }
  for(let i=0;i<70;i++){ g.fillStyle='rgba(0,0,0,'+(0.20+R()*0.30).toFixed(2)+')';
    g.fillRect(R()*w,R()*h,10+R()*46,3+R()*7); }
  const pg=g.createRadialGradient(128,150,8,128,150,96);
  pg.addColorStop(0,'rgba(150,170,200,0.16)'); pg.addColorStop(0.7,'rgba(130,150,182,0.05)'); pg.addColorStop(1,'rgba(0,0,0,0)');
  g.fillStyle=pg; g.beginPath(); g.ellipse(128,150,96,60,0,0,7); g.fill();
});
wetTex.wrapS=wetTex.wrapT=THREE.RepeatWrapping; wetTex.repeat.set(1,2); wetTex.needsUpdate=true;
const driveWet=plane(1.9,4.2,M(0x191c20,{roughness:0.58,metalness:0.05,map:wetTex}));
driveWet.rotation.x=-Math.PI/2; driveWet.position.set(4.6,0.145,5.2); driveWet.visible=false; driveWet.receiveShadow=true; props.add(driveWet);
const shadT=cvTex(128,128,(g,w,h)=>{
  const rg=g.createRadialGradient(w/2,h/2,3,w/2,h/2,w/2);
  rg.addColorStop(0,'rgba(0,0,0,0.88)'); rg.addColorStop(0.45,'rgba(0,0,0,0.55)'); rg.addColorStop(1,'rgba(0,0,0,0)');
  g.fillStyle=rg; g.fillRect(0,0,w,h);
});
const driveShadow=new THREE.Mesh(new THREE.PlaneGeometry(1.15,0.80),
  new THREE.MeshBasicMaterial({map:shadT,transparent:true,depthWrite:false,depthTest:true,fog:false}));
driveShadow.rotation.x=-Math.PI/2; driveShadow.position.y=0.158; driveShadow.renderOrder=3;
driveShadow.visible=false; props.add(driveShadow);
const driveContact=new THREE.Mesh(new THREE.PlaneGeometry(0.40,0.20),
  new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:0.55,depthWrite:false,depthTest:true,fog:false}));
driveContact.rotation.x=-Math.PI/2; driveContact.position.y=0.160; driveContact.renderOrder=4;
driveContact.visible=false; props.add(driveContact);
box(3.4,2.3,0.16,M(0x101216),8.4,1.15,7.55,props);
const garageWin=plane(1.2,0.7,new THREE.MeshStandardMaterial({color:0x3a1e0c, emissive:0xffa257, emissiveIntensity:1.2}),props);
garageWin.position.set(8.4,1.55,7.45); garageWin.rotation.y=Math.PI;
const porch=new THREE.PointLight(0xffc078, 6, 8, 2); porch.position.set(8.0,2.9,7.0); props.add(porch);
box(0.22,0.22,0.14,new THREE.MeshStandardMaterial({color:0x2a1a10, emissive:0xffb066, emissiveIntensity:2.4}),7.15,2.9,7.45,props);
const toy=box(0.26,0.2,0.18,M(0xd94f3a,{roughness:0.6}),7.05,0.10,4.9,props);
const signG=new THREE.Group(); signG.position.set(-4.30,0,8.2); props.add(signG);
const sp=new THREE.Mesh(new THREE.CylinderGeometry(0.055,0.06,3.6,8),M(0x0d1013,{metalness:0.5,roughness:0.6})); sp.position.y=1.8; signG.add(sp);
const plateSign=box(1.5,0.42,0.05,new THREE.MeshStandardMaterial({color:0x1c3a3c, emissive:0x0a2a2c, emissiveIntensity:0.6, roughness:0.5}),0.35,3.35,0,signG);
const signTex=cvTex(512,160,(g,w,h)=>{
  g.fillStyle='#1e3f41'; g.fillRect(0,0,w,h);
  g.strokeStyle='rgba(215,225,220,0.85)'; g.lineWidth=6; g.strokeRect(10,10,w-20,h-20);
  g.fillStyle='#e6efe9'; g.font='bold 74px sans-serif'; g.textBaseline='middle';
  g.fillText('HOLLOW ST',28,h/2-6);
  g.font='bold 30px sans-serif'; g.fillStyle='rgba(220,235,230,0.75)';
  g.fillText('NO. 9',28,h-34);
  g.globalAlpha=0.22;
  for(let i=0;i<26;i++){ g.fillStyle='#0a1416'; g.fillRect(Math.random()*w,Math.random()*h,6+Math.random()*22,2+Math.random()*4); }
});
const signFace=plane(1.44,0.40,new THREE.MeshBasicMaterial({map:signTex}),signG);
signFace.position.set(0.35,3.35,0.031);
const signFaceB=plane(1.44,0.40,new THREE.MeshBasicMaterial({map:signTex}),signG);
signFaceB.position.set(0.35,3.35,-0.031); signFaceB.rotation.y=Math.PI;
// ---- sunset backdrop (house_sunset beat)
const sunsetG=new THREE.Group(); sunsetG.visible=false; street.add(sunsetG);
const sunT=cvTex(64,256,(g,w,h)=>{
  const gr=g.createLinearGradient(0,0,0,h);
  gr.addColorStop(0,'#241030'); gr.addColorStop(0.30,'#5e2038'); gr.addColorStop(0.52,'#a8402a');
  gr.addColorStop(0.66,'#e0703c'); gr.addColorStop(0.76,'#ffc070'); gr.addColorStop(0.84,'#c2521f');
  gr.addColorStop(1,'#2a1018');
  g.fillStyle=gr; g.fillRect(0,0,w,h);
});
const sunP=new THREE.Mesh(new THREE.PlaneGeometry(120,60), new THREE.MeshBasicMaterial({map:sunT, fog:false, transparent:true, opacity:0.96, depthWrite:false}));
sunP.position.set(-20,15,46); sunP.lookAt(1.1,3.0,2.2); sunsetG.add(sunP);
const sunGlow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(255,190,120), transparent:true, opacity:0.55, blending:THREE.AdditiveBlending, depthWrite:false, fog:false}));
sunGlow.scale.set(46,30,1); sunGlow.position.set(-13,9,44); sunsetG.add(sunGlow);
const sunRim=new THREE.DirectionalLight(0xff9a55, 2.2); sunRim.position.set(-14,7,30); sunsetG.add(sunRim);
// mailbox
box(0.3,0.3,0.5,M(0x101418),-3.9,0.5,5.0,props);
box(0.08,0.5,0.08,M(0x0d1013),-3.9,0.25,5.0,props);
// ripple rings on the two hero puddles
const ripA=rippleSet(7,1.0); ripA.position.set(0.7,0.02,3.4); street.add(ripA);
const ripB=rippleSet(6,0.9); ripB.position.set(7.4,0.02,4.2); street.add(ripB);
const ripC=rippleSet(5,0.8); ripC.position.set(2.0,0.02,12.4); street.add(ripC);
const waterGlowA=street.userData.poolA, waterGlowB=street.userData.poolB;
[ripA,ripB,ripC].forEach(r=>r.visible=false);

function visStreet(){ if(typeof sunsetG!=='undefined') sunsetG.visible=false; street.visible=true; interior.visible=false; underwater.visible=false; house.visible=false; scene.fog=new THREE.FogExp2(0xd6b79e,0.0052); scene.background=new THREE.Color(0x6f9ad0); }
function visInterior(){ street.visible=false; interior.visible=true; underwater.visible=false; house.visible=false; scene.fog=new THREE.FogExp2(0x07161a,0.045); scene.background=new THREE.Color(0x04100f); }
function visUnder(){ street.visible=false; interior.visible=false; underwater.visible=true; house.visible=false; scene.fog=new THREE.FogExp2(0x04161c,0.10); scene.background=new THREE.Color(0x03141a); }
function reflHead(a,x,z,ry,headY){
  const s=a.group.scale.y||1;
  const hy=1.69*s;
  a.group.position.set(x, headY-hy, z);
  a.group.rotation.y=ry;
  return a;
}
function pose(a,x,z,ry=0,y=0){
  a.group.position.set(x,y,z); a.group.rotation.y=ry;
  a.armL.rotation.set(0,0,0); a.armR.rotation.set(0,0,0);
  a.legL.rotation.set(0,0,0); a.legR.rotation.set(0,0,0);
  a.head.rotation.set(0,0,0);
}
function breathe(a,t,amp=0.03,spd=1.6){
  const b=Math.sin(t*spd*Math.PI*2)*amp;
  a.torso.scale.y=1+b*0.5; a.head.position.y += 0; a.group.position.y += 0;
}

// ============================== SHOTS ==============================
const ALL=[ethan,lily,mom,eRefl,lRefl];
function hideAll(){ ALL.forEach(a=>a.group.visible=false); if(driveWet){driveWet.visible=false;driveShadow.visible=false;driveContact.visible=false;} if(street.userData.crowd) street.userData.crowd.visible=false;
  if(window.__castById){ for(const k in window.__castById) window.__castById[k].visible=false; } (street.userData.puddleDiscs||[]).forEach(m=>m.visible=true); }
// stage a GLB cast member on a shot's mark. The exported files have no skeleton, so these are
// stills: the figure is placed once per frame and only the camera moves.
function placeCast(id,x,z,yaw,yBase){
  const by=window.__castById||{}, m=by[id]; if(!m) return null;
  if(m.parent!==scene) scene.attach(m);
  m.visible=true;
  m.position.set(x,(m.userData.groundY||0)+(yBase||0),z);
  m.rotation.set(0,yaw,0);
  return m;
}
function stageCast(id,x,z,yaw,yBase){
  const by=window.__castById||{};
  for(const k in by) by[k].visible=false;
  return placeCast(id,x,z,yaw,yBase);
}
function idle(a,t,ph=0,amp=1){
  a.armL.rotation.x=Math.sin(t*1.05+ph)*0.07*amp;
  a.armR.rotation.x=-Math.sin(t*0.92+ph*1.3)*0.07*amp;
  a.head.rotation.y=Math.sin(t*0.55+ph*0.7)*0.16*amp;
  a.head.rotation.z=Math.sin(t*0.8+ph)*0.02*amp;
  blink(a,t);
}
function showCrowd(t){
  const c=street.userData.crowd, v=street.userData.villagers; if(!c) return;
  c.visible=true;
  v.forEach((a,i)=>{
    const u=a.userData||{};
    if(u.walk){ a.group.position.z=u.baseZ-mod(t*0.9+i,26); walkCycle(a,t,1.25,0.42); }
    else idle(a,t,i*1.7,1);
    blink(a,t+i*0.31);
  });
}

const moonRefl=new THREE.Group();
const mrDisc=new THREE.Mesh(new THREE.CircleGeometry(0.30,32), new THREE.MeshBasicMaterial({color:0xfff8e2, transparent:true, opacity:0.95}));
mrDisc.rotation.x=-Math.PI/2; mrDisc.position.y=0.006; moonRefl.add(mrDisc);
const mrCore=new THREE.Mesh(new THREE.CircleGeometry(0.155,28), new THREE.MeshBasicMaterial({color:0xffffff}));
mrCore.rotation.x=-Math.PI/2; mrCore.position.y=0.008; moonRefl.add(mrCore);
const mrHalo=new THREE.Mesh(new THREE.CircleGeometry(0.52,32), new THREE.MeshBasicMaterial({color:0xdce9ff, transparent:true, opacity:0.30}));
mrHalo.rotation.x=-Math.PI/2; mrHalo.position.y=0.004; moonRefl.add(mrHalo);
moonRefl.scale.set(1,1,0.62);
street.add(moonRefl); moonRefl.visible=false;
function placeMoon(P,C){
  moonRefl.visible=true;
  moonRefl.position.set(P.x, P.y+0.012, P.z);
  const d=C.distanceTo(P);
  const s=clamp(d/4.2,0.75,1.6);
  moonRefl.scale.set(s,s,s*0.62);
  const sway=Math.sin(performance.now()*0.0009)*0.012;
  mrHalo.position.x=sway; mrDisc.position.x=sway*0.6;
}

const SH={};
function walkCycle(a,t,rate=1.55,amp=0.55){
  const ph=t*2*Math.PI*rate;
  a.legL.rotation.x=Math.sin(ph)*amp;
  a.legR.rotation.x=-Math.sin(ph)*amp;
  a.armL.rotation.x=-Math.sin(ph)*amp*0.78;
  a.armR.rotation.x=Math.sin(ph)*amp*0.78;
  a.group.position.y=Math.abs(Math.sin(ph))*0.045;
  a.head.rotation.z=Math.sin(ph)*0.03;
}
SH.street_wide=(t,D)=>{
  visStreet(); hideAll(); ripC.visible=true; ripA.visible=false; ripB.visible=false;
  showCrowd(t);
  stageCast('ethan',0.55,6.20,0.0,0.145);   // still, walking is not honest on a rigless mesh
  const k=smooth(clamp(t/D,0,1));
  ethan.group.visible=true;
  pose(ethan,0.55,5.4+t*1.30,0);
  walkCycle(ethan,t,1.62,0.58);
  setFace(ethan,'flat',t);
  setCam(V(0.95,1.70,-6.6+3.2*k), V(0.10,1.95,24), 40); shake(t,0.005);
};
SH.puddle_moon=(t,D)=>{
  visStreet(); hideAll(); ripA.visible=true; ripB.visible=false; ripC.visible=false;
  const k=smooth(clamp(t/D,0,1));
  const C=V(0.66+0.05*k,1.48-0.08*k,0.52+0.26*k);
  setCam(C, V(0.70,0.04,3.32), 44); shake(t,0.003);
  placeMoon(V(0.70,0.02,3.40), C);
};
SH.clock=(t,D)=>{
  visInterior(); hideAll();
  const k=smooth(clamp(t/D,0,1));
  setCam(V(1.05-0.14*k,1.62+0.04*k,-0.10-0.35*k), V(-0.45,1.85,-2.95), 38-2*k); shake(t,0.0025);
  const c=interior.userData.clock;
  const mins=lerp(4.2, -2.72, k*1.0);
  c.mP.rotation.z=mins; c.hP.rotation.z=0.9+k*0.12;
  c.sP.rotation.z=-(t*6.283*0.9);
};
function hideNearPuddles(limit){
  const d=street.userData.puddleDiscs||[];
  d.forEach((m,i)=>{ m.visible = !(i<limit); });
}
SH.ethan_puddle=(t,D)=>{
  visStreet(); hideAll();
  stageCast('ethan',0.70,7.10,3.14,0.005); ripA.visible=true; ripB.visible=false; ripC.visible=false;
  ethan.group.visible=true;
  hideNearPuddles(1); eRefl.group.visible=false;
  pose(ethan,0.70,7.10,Math.PI);
  setFace(ethan,'worried',t);
  const c=smooth(clamp(t/1.15,0,1));
  ethan.group.position.y=-0.13*c;
  ethan.legL.rotation.x=-0.48*c; ethan.legR.rotation.x=0.34*c;
  ethan.head.rotation.x=0.30+0.38*c; ethan.armL.rotation.x=-0.30-0.30*c; ethan.armR.rotation.x=-0.20-0.25*c;
  ethan.torso.rotation.x=0.16*c;
  rimL.intensity=2.2; rimL.position.set(-3.6,5.2,7.4); rimL.color.setHex(0xff7a3c);
  fillL.intensity=0.55; fillL.position.set(1.5,1.2,3.2); fillL.color.setHex(0x4a7a9a);
  faceKeyL.intensity=1.15; faceKeyL.distance=1.5; faceKeyL.position.set(0.70,1.82,5.95); faceKeyL.color.setHex(0xfff0dc);
  keyL.intensity=3.0; keyL.position.set(-2.0,3.0,8.0); keyL.color.setHex(0xbcd4f0);
  const k=smooth(clamp(t/D,0,1));
  waterGlowA.visible=false; waterGlowA.position.set(0.70,0.075,5.15); waterGlowA.material.opacity=0.05; waterGlowA.scale.set(1.9,1.9,1);
  setCam(V(0.70,1.32-0.05*k,1.15+0.16*k), V(0.70,0.88,7.10), 42); shake(t,0.004);
};
SH.underwater=(t,D)=>{
  visUnder(); hideAll(); threat.group.visible=false;
  const k=smooth(clamp(t/D,0,1));
  const u=underwater.userData;
  u.thing.position.set(0.42+0.06*Math.sin(t*0.7), -1.35+0.85*k, -8.6+1.3*k);
  u.thing.scale.setScalar(0.88);
  const wv=smooth(clamp((k-0.45)/0.4,0,1));
  const arm=u.thing.children.find(o=>o.userData&&o.userData.arm);
  if(arm){ arm.rotation.z=0.25-1.15*wv+Math.sin(t*7.5)*0.42*wv; arm.rotation.x=-0.35*wv; }
  u.thing.rotation.z=Math.sin(t*0.6)*0.03;
  setCam(V(1.05,0.42-0.05*k,3.30-0.55*k), V(0.45,0.72+0.20*k,-5.3), 46); shake(t,0.005);
};
SH.ethan_hall=(t,D)=>{
  visInterior(); hideAll();
  stageCast('ethan',0.40,1.05,2.95,0);
  ethan.group.visible=true; pose(ethan,0.40,1.05,Math.PI*0.80);
  setFace(ethan,'flat',t);
  ethan.head.rotation.set(-0.02+0.05*Math.sin(t*1.4),0.16,0);
  ethan.armL.rotation.x=0.05; ethan.armR.rotation.x=-0.05;
  keyL.intensity=2.6; keyL.position.set(-2.10,0.75,1.55); keyL.color.setHex(0xffdcbb);
  rimL.intensity=0.42; rimL.position.set(2.2,2.5,2.8); rimL.color.setHex(0xff5a26);
  fillL.intensity=0.9; fillL.position.set(1.6,0.45,-1.4); fillL.color.setHex(0xffb27a);
  const k=smooth(clamp(t/D,0,1));
  setCam(V(1.15,1.58,-3.15+0.55*k), V(0.42,1.18,1.05), 36); shake(t,0.003);
};
SH.driveway_lily=(t,D)=>{
  visStreet(); hideAll(); ripB.visible=true; ripA.visible=false; ripC.visible=false;
  driveWet.visible=true; driveShadow.visible=true; driveContact.visible=true;
  const newLily=(window.__castById||{}).lily;
  lily.group.visible=!newLily; lRefl.group.visible=false;
  if(newLily){ street.userData.crowd.visible=true;
    street.userData.crowd.traverse(o=>{ if(o.userData&&o.userData.castId) o.visible=(o.userData.castId==='lily'); }); }
  pose(lily,4.95+0.10*Math.sin(t*0.9),5.40-t*0.55,Math.PI*0.86,0.14);
  walkCycle(lily,t,1.05,0.40);
  lily.group.position.y=0.14+Math.abs(Math.sin(t*2*Math.PI*1.05))*0.03;
  setFace(lily,'wonder',t);
  rimL.intensity=0.42; rimL.position.set(6.6,3.9,8.8); rimL.color.setHex(0xff9a5c);
  keyL.intensity=0.95; keyL.position.set(3.0,3.4,2.4); keyL.color.setHex(0xc6dbf5);
  fillL.intensity=0.5; fillL.position.set(2.6,3.4,4.2); fillL.color.setHex(0x8fa8cc);
  faceKeyL.intensity=0.85; faceKeyL.distance=2.6; faceKeyL.position.set(4.45,1.75,4.10); faceKeyL.color.setHex(0xfff0dc);
  const k=smooth(clamp(t/D,0,1));
  lily.head.rotation.x=-0.18-0.22*k;
  lily.armL.rotation.x=-0.30; lily.armR.rotation.x=-0.22;
  const lz=5.40-t*0.55, lx=5.30+0.10*Math.sin(t*0.9);
  if(newLily){
    // the exported Lily walks the driveway: group transform only, no skeletal rig yet
    // the pavement top is y=0.14, so her soles sit on it, not 14 cm inside it
    // groundY lifts the model so its soles sit at y=0; the pavement top is 0.145
    const GY=(newLily.userData.groundY||0)+0.145;
    newLily.visible=true;
    newLily.position.set(lx, GY, lz);
    newLily.rotation.y=Math.PI+0.35*Math.sin(t*0.8);
    newLily.position.y=GY+Math.abs(Math.sin(t*2*Math.PI*1.05))*0.022;
    driveShadow.position.set(lx,0.158,lz);
    driveContact.position.set(lx+0.03,0.160,lz-0.02);
    driveShadow.rotation.z=0.2*Math.sin(t*0.9);
  }
  setCam(V(lx-2.05,1.40,lz-3.25), V(lx,1.10,lz), 44); shake(t,0.004);
};
SH.lily_reflection=(t,D)=>{
  visStreet(); hideAll(); ripB.visible=false; ripA.visible=false; ripC.visible=false;
  lily.group.visible=true; lRefl.group.visible=true;
  if(street.userData.heroMirror){ street.userData.heroMirror.visible=true; street.userData.heroDisc.visible=false; }
  const k=smooth(clamp(t/D,0,1));
  pose(lily,3.35,5.35,Math.PI*1.02); setFace(lily,'worried',t);
  lily.head.rotation.set(0.30+0.10*k,0.05,0);
  lily.armL.rotation.x=0.08; lily.armR.rotation.x=0.06;
  setFace(lRefl,'smile',t);
  rimL.intensity=1.5; rimL.position.set(2.2,4.2,8.2); rimL.color.setHex(0xff6a30);
  keyL.intensity=1.6; keyL.position.set(1.4,3.2,2.4); keyL.color.setHex(0xc6dbf5);
  fillL.intensity=0.5; fillL.position.set(5.0,1.4,3.6); fillL.color.setHex(0x7aa0cc);
  // the reflection lies flat in the water, drawn over the puddle surface
  lRefl.group.visible=false;
  lily.group.updateMatrixWorld(true);
  const hv=new THREE.Vector3(); lily.head.getWorldPosition(hv);
  if(window.__heroMirror) window.__heroMirror.material.uniforms.uRip.value=t*1.4;
  faceL.intensity=1.2; faceL.position.set(2.60,2.30,7.60); faceL.color.setHex(0xfff0dc);
  faceKeyL.intensity=4.2; faceKeyL.position.set(3.28,1.52,4.30); faceKeyL.color.setHex(0xfff6ea);
  waterGlowB.visible=false;
  setCam(V(2.70,0.30,1.35), V(3.00,0.38,5.10), 52); shake(t,0.002);
};
SH.house_sunset=(t,D)=>{
  visStreet(); hideAll(); ripA.visible=false; ripB.visible=false; ripC.visible=false;
  sunsetG.visible=false;
  scene.fog=new THREE.FogExp2(0xe0b090,0.010); scene.background=new THREE.Color(0x9fbede);
  const k=smooth(clamp(t/D,0,1));
  setCam(V(1.10,1.55+0.30*k,2.20-0.30*k), V(-6.0,5.0+5.0*k,14.0), 46); shake(t,0.005);
};
SH.empty_chair=(t,D)=>{
  visInterior(); hideAll();
  const k=smooth(clamp(t/D,0,1));
  setCam(V(0.60-0.08*k,1.35,-0.70+0.18*k), V(-2.60,0.85,2.45), 46); shake(t,0.0025);
};
SH.living_room=(t,D)=>{
  visInterior(); hideAll();
  stageCast('ethan',0.95,0.05,3.33,0.30); placeCast('lily',2.15,0.05,2.92,0.30);
  ethan.group.visible=true; lily.group.visible=true;
  pose(ethan,0.95,0.05,Math.PI*0.94,0.40); ethan.legL.rotation.x=-1.35; ethan.legR.rotation.x=-1.35;
  pose(lily,2.15,0.05,Math.PI*1.04,0.40); lily.legL.rotation.x=-1.35; lily.legR.rotation.x=-1.35;
  setFace(ethan,'flat',t); setFace(lily,'flat',t);
  ethan.head.rotation.set(-0.05,-0.16,0); lily.head.rotation.set(-0.05,-0.22,0.04);
  const k=smooth(clamp(t/D,0,1));
  const L=interior.userData.lights;
  if(L){ L.tvLight.intensity=95; L.tealL.intensity=5.4; L.counterL.intensity=6.0; }
  if(interior.userData.intAmb) interior.userData.intAmb.intensity=1.7;
  // three-quarter from behind and left: both of them in frame, the TV and its light facing them
  setCam(V(1.50,2.45,2.88), V(1.50,1.10,-1.00), 70); shake(t,0.003);
  keyL.intensity=7.0; keyL.position.set(-2.4,2.4,2.2); keyL.color.setHex(0xffd8b0);
};
SH.street_sign=(t,D)=>{
  visStreet(); hideAll(); ripA.visible=false; ripB.visible=false; ripC.visible=false;
  const k=smooth(clamp(t/D,0,1));
  signG.rotation.z=Math.sin(t*1.9)*0.035+Math.sin(t*0.7)*0.012;
  signG.rotation.x=Math.sin(t*1.3+1.0)*0.018;
  setCam(V(-0.55,1.52+0.10*k,3.05+0.20*k), V(-3.95,3.30+0.55*k,8.20), 46); shake(t,0.004);
};
SH.puddle_moon2=(t,D)=>{
  visStreet(); hideAll(); ripC.visible=true; ripA.visible=false; ripB.visible=false;
  const k=smooth(clamp(t/D,0,1));
  const C=V(2.00,1.80-0.08*k,9.10+0.25*k);
  setCam(C, V(2.00,0.30,13.00), 46); shake(t,0.003);
  placeMoon(V(2.0,0,13.0), C);
};
SH.church=(t,D)=>{
  visStreet(); hideAll(); ripA.visible=false; ripB.visible=false; ripC.visible=false;
  const k=smooth(clamp(t/D,0,1));
  setCam(V(1.6,1.85+0.35*k,20.5-2.2*k), V(1.5,12.0+2.5*k,62), 40); shake(t,0.004);
  const b=street.userData.church.userData.bell;
  b.rotation.x=0.25+0.42*Math.sin(t*2.4);
};

// ============================== UPDATE + RENDER ==============================
function updateWorld(t){
  const rl=street.userData.rain; rl.forEach(r=>r.userData.update(t));
  street.userData.haze.forEach((s,i)=>{
    s.position.x += 0;
    s.position.x = -7+i*5 + Math.sin(t*0.30+i*1.7)*2.2;
    s.position.y = 2.0+i*0.45 + Math.sin(t*0.22+i)*0.5;
    s.material.opacity = 0.045+0.018*Math.sin(t*0.5+i*2.1);
  });
  const lamps=[-4.9,4.9,-4.9];
  street.children.forEach(o=>{
    if(o.userData && o.userData.light){
      const fl=0.86+0.14*Math.sin(t*17.0+o.position.z*3.1)+0.06*Math.sin(t*41.0);
      o.userData.light.intensity=7.5*fl;
      o.userData.glow.material.opacity=0.10+0.05*fl;
    }
  });
  if(street.userData.puddleRings) street.userData.puddleRings.forEach((pr,i)=>{
    pr.g.children.forEach((rg,j)=>{
      const ph=(t*0.42+rg.userData.ph+i*0.13)%1;
      const sc=0.35+ph*0.95;
      rg.scale.set(sc*pr.rx,sc*pr.rz,1);
      rg.material.opacity=0.20*(1-ph)*(1-ph);
    });
  });
  if(street.userData.waters) street.userData.waters.forEach((rt,i)=>{ rt.offset.y=Math.sin(t*0.35+i)*0.006; rt.offset.x=Math.cos(t*0.27+i*2)*0.005; });
  if(street.userData.shafts) street.userData.shafts.forEach((m,i)=>{ m.material.opacity=0.05+0.03*Math.sin(t*0.6+i*1.3); });
  if(ripA.visible) ripA.userData.update(t,1.15,0.40);
  if(ripB.visible) ripB.userData.update(t,1.05,0.34);
  if(ripC.visible) ripC.userData.update(t,1.25,0.32);
  const L=interior.userData.lights;
  const fl=0.82+0.18*Math.sin(t*9.3)+0.10*Math.sin(t*23.7+1.1);
  L.tvLight.intensity=9*fl;
  L.tealL.intensity=10.5+0.6*Math.sin(t*1.3);
  const u=underwater.userData;
  u.surf.position.y=2.0+Math.sin(t*0.9)*0.06;
  u.surf2.position.y=1.78+Math.sin(t*1.1+1.0)*0.09;
  u.surf2.material.opacity=0.26+0.10*Math.sin(t*1.7);
  u.particles.rotation.y=t*0.02;
  u.particles.position.y=Math.sin(t*0.5)*0.15;
  if(street.userData.clouds) street.userData.clouds.forEach((c,i)=>{
    c.position.x += 0;
    c.position.x = -46+i*16 + Math.sin(t*0.045+i*1.3)*6.0;
    c.position.y = 26+(i%3)*5 + Math.sin(t*0.06+i)*0.8;
  });
  ethan.torso.scale.y=1+0.012*Math.sin(t*3.1);
  lily.torso.scale.y=1+0.014*Math.sin(t*3.6);
  [ethan,lily,mom,eRefl,lRefl].forEach(a=>{ if(a.group.visible) blink(a,t); });
}
let TL=null;
function shotAt(t){
  if(street.userData.heroMirror){ street.userData.heroMirror.visible=false; street.userData.heroDisc.visible=true; }
  let i=0;
  for(let k=0;k<TL.shots.length;k++){ if(t>=TL.shots[k].start) i=k; }
  return TL.shots[i];
}

// ---- camera test presets for the reflection beat
// hero mirror: smile only in the reflection pass, plus a ripple warp on its UVs
(()=>{
  const hm=street.userData.heroMirror; if(!hm) return;
  hm.material.uniforms.uRip={value:0};
  hm.material.onBeforeCompile=(sh)=>{
    sh.uniforms.uRip=hm.material.uniforms.uRip;
    sh.fragmentShader='uniform float uRip;\n'+sh.fragmentShader.replace(
      'vec4 base = texture2DProj( tDiffuse, vUv );',
      `vec2 uvw = vUv.xy / vUv.w;
       uvw.x += sin(uvw.y*46.0 + uRip)*0.0038 + sin(uvw.y*17.0 - uRip*0.7)*0.0026;
       uvw.y += cos(uvw.x*38.0 + uRip*0.9)*0.0032;
       vec4 base = texture2D( tDiffuse, uvw );`);
  };
  hm.material.needsUpdate=true;
  const orig=hm.onBeforeRender;
  hm.onBeforeRender=function(...a){
    const prev=lily.expr;
    setFace(lily,'smile',0);
    orig.apply(this,a);
    setFace(lily,prev,0);
  };
  window.__heroMirror=hm;
})();
window.__camPresets=[
 ()=>{ cam.fov=46; cam.updateProjectionMatrix(); cam.position.set(4.30,1.40,8.30); cam.lookAt(2.60,0.25,4.00); },
 ()=>{ cam.fov=50; cam.updateProjectionMatrix(); cam.position.set(3.20,0.55,6.60); cam.lookAt(2.55,0.52,3.70); },
 ()=>{ cam.fov=48; cam.updateProjectionMatrix(); cam.position.set(5.95,1.30,4.15); cam.lookAt(2.50,0.40,4.05); },
 ()=>{ cam.fov=50; cam.updateProjectionMatrix(); cam.position.set(3.95,3.00,7.30); cam.lookAt(2.70,0.15,4.15); },
 ()=>{ cam.fov=52; cam.updateProjectionMatrix(); cam.position.set(2.70,0.30,1.35); cam.lookAt(3.00,0.50,5.10); },
 ()=>{ cam.fov=50; cam.updateProjectionMatrix(); cam.position.set(3.35,4.30,5.50); cam.lookAt(3.30,0.00,5.10); },
];
const __origRef=SH.lily_reflection;
SH.lily_reflection=(t,D)=>{ __origRef(t,D); if(window.__camIdx!=null&&window.__camPresets[window.__camIdx]) window.__camPresets[window.__camIdx](); };


// ============================== HOUSE INTERIOR (known coordinates) ==============================
function buildHouse(){
  const g=new THREE.Group();
  const W=5.0, D=4.0, HH=2.6;
  const wallM=M(0x5c6a63,{roughness:0.95});
  const wallD=M(0x44514b,{roughness:0.95});
  const floorM=M(0x4a3d30,{roughness:0.94,metalness:0.0});
  const ceilM=M(0x6b6558,{roughness:1.0});
  const fl=plane(W,D,floorM); fl.rotation.x=-Math.PI/2; g.add(fl);
  const ce=plane(W,D,ceilM); ce.rotation.x=Math.PI/2; ce.position.y=HH; g.add(ce);
  // back wall, built around a real doorway at x=1.45 (opening 0.90..2.00, 0..2.12)
  box(3.40,HH,0.10,wallM,-0.80,HH/2,-D/2,g);
  box(0.50,HH,0.10,wallM,2.25,HH/2,-D/2,g);
  box(1.10,0.48,0.10,wallM,1.45,2.36,-D/2,g);
  // the porch view through the door: layered, never a flat void
  const porch=new THREE.Group(); g.add(porch);
  const skyTex=cvTex(8,128,(gg,w,h)=>{
    const gr=gg.createLinearGradient(0,0,0,h);
    gr.addColorStop(0.00,'#080f1e'); gr.addColorStop(0.45,'#101c33');
    gr.addColorStop(0.78,'#22304b'); gr.addColorStop(1.00,'#39415a');
    gg.fillStyle=gr; gg.fillRect(0,0,w,h);
  });
  const night=new THREE.Mesh(new THREE.PlaneGeometry(6.0,4.4), new THREE.MeshBasicMaterial({map:skyTex}));
  night.position.set(0.6,1.7,-4.30); porch.add(night);
  const farM=new THREE.MeshBasicMaterial({color:0x161f2f});
  box(1.70,1.60,0.10,farM,0.05,0.80,-3.95,porch);
  box(1.30,1.15,0.10,farM,2.05,0.58,-3.95,porch);
  box(0.16,0.55,0.10,farM,-0.85,1.90,-3.95,porch);
  const roofM=new THREE.MeshBasicMaterial({color:0x0b111c});
  box(1.86,0.14,0.16,roofM,0.05,1.66,-3.94,porch);
  box(1.44,0.12,0.16,roofM,2.05,1.20,-3.94,porch);
  box(0.24,0.10,0.14,roofM,-0.85,2.20,-3.94,porch);
  const litw=new THREE.Mesh(new THREE.PlaneGeometry(0.20,0.24), new THREE.MeshBasicMaterial({color:0xffcf8e}));
  litw.position.set(1.22,0.95,-3.89); porch.add(litw);
  const postM=M(0x171b22,{roughness:0.9});
  box(0.075,2.40,0.075,postM,0.86,1.20,-2.72,porch);
  box(0.075,2.40,0.075,postM,2.04,1.20,-2.72,porch);
  box(0.42,0.10,0.10,postM,0.84,2.34,-2.72,porch);
  box(0.42,0.10,0.10,postM,2.06,2.34,-2.72,porch);
  const rainTex=cvTex(128,512,(gg,w,h)=>{
    gg.clearRect(0,0,w,h);
    const R=seeded(5);
    for(let i=0;i<150;i++){ const x=R()*w, y=R()*h, len=9+R()*20;
      gg.strokeStyle='rgba(198,218,238,'+(0.05+R()*0.11).toFixed(3)+')'; gg.lineWidth=0.55;
      gg.beginPath(); gg.moveTo(x,y); gg.lineTo(x+1.1,y+len); gg.stroke(); }
  });
  rainTex.wrapS=rainTex.wrapT=THREE.RepeatWrapping;
  const rainA=new THREE.Mesh(new THREE.PlaneGeometry(1.5,2.2), new THREE.MeshBasicMaterial({map:rainTex,transparent:true,opacity:0.55,depthWrite:false}));
  rainA.position.set(1.45,1.35,-3.30); porch.add(rainA);
  const rainB=rainA.clone(); rainB.material=rainA.material.clone(); rainB.material.opacity=0.32;
  rainB.position.set(1.45,1.35,-3.80); rainB.scale.set(1.35,1.10,1); porch.add(rainB);
  const haloTex=cvTex(128,128,(gg,w,h)=>{
    const gr=gg.createRadialGradient(w/2,h/2,2,w/2,h/2,w/2);
    gr.addColorStop(0,'rgba(206,224,248,0.55)'); gr.addColorStop(0.35,'rgba(150,180,220,0.20)');
    gr.addColorStop(1,'rgba(120,150,190,0.0)');
    gg.fillStyle=gr; gg.fillRect(0,0,w,h);
  });
  const halo=new THREE.Mesh(new THREE.PlaneGeometry(1.5,1.5), new THREE.MeshBasicMaterial({map:haloTex, transparent:true, depthWrite:false}));
  halo.position.set(1.28,1.62,-4.17); porch.add(halo);
  const nglow=new THREE.Mesh(new THREE.CircleGeometry(0.155,32), new THREE.MeshBasicMaterial({color:0xe6eeff, transparent:true, opacity:0.9}));
  nglow.position.set(1.28,1.62,-4.14); porch.add(nglow);
  const nstep=new THREE.Mesh(new THREE.PlaneGeometry(1.6,0.34), new THREE.MeshBasicMaterial({color:0x1a2331}));
  nstep.position.set(1.45,0.02,-2.40); nstep.rotation.x=-Math.PI/2; g.add(nstep);
  // a mat on the threshold so the floor in front of the door is not a blank pale slab
  const mat=new THREE.Mesh(new THREE.PlaneGeometry(0.92,0.58), new THREE.MeshStandardMaterial({color:0x2a2018,roughness:0.95}));
  mat.rotation.x=-Math.PI/2; mat.position.set(1.45,0.012,-1.72); mat.receiveShadow=true; g.add(mat);
  const matRim=new THREE.Mesh(new THREE.PlaneGeometry(0.98,0.64), new THREE.MeshBasicMaterial({color:0x14181f}));
  matRim.rotation.x=-Math.PI/2; matRim.position.set(1.45,0.008,-1.72); g.add(matRim);
  const front=plane(W,HH,wallM); front.position.set(0,HH/2,D/2); front.rotation.y=Math.PI; g.add(front);
  const left=plane(D,HH,wallD); left.rotation.y=Math.PI/2; left.position.set(-W/2,HH/2,0); g.add(left);
  const right=plane(D,HH,wallD); right.rotation.y=-Math.PI/2; right.position.set(W/2,HH/2,0); g.add(right);
  // skirting
  box(W,0.12,0.05,M(0x2e2a26),0,0.06,-D/2+0.03,g);
  // ---- front door in the back wall, with a glass panel
  const doorM=M(0x6b4a2e,{roughness:0.8});
  const door=new THREE.Group(); door.position.set(0.90,0,-D/2+0.02); g.add(door);
  box(1.08,2.10,0.07,doorM,0.55,1.05,0,door);
  const glass=new THREE.Mesh(new THREE.PlaneGeometry(0.52,0.60), new THREE.MeshBasicMaterial({color:0xffd9a0, transparent:true, opacity:0.92}));
  glass.position.set(0.55,1.55,0.05); door.add(glass);
  const knob=new THREE.Mesh(new THREE.SphereGeometry(0.05,8,8), M(0xb8a070,{metalness:0.7,roughness:0.4}));
  knob.position.set(0.93,1.02,0.08); door.add(knob);
  // recessed panels so the door is not a slab
  const panM=M(0x543823,{roughness:0.85});
  box(0.36,0.52,0.03,panM,0.31,0.42,0.05,door);
  box(0.36,0.52,0.03,panM,0.79,0.42,0.05,door);
  box(0.36,0.30,0.03,panM,0.31,1.86,0.05,door);
  box(0.36,0.30,0.03,panM,0.79,1.86,0.05,door);
  // brass knocker
  const knk=new THREE.Mesh(new THREE.TorusGeometry(0.055,0.014,6,12), M(0xb8a070,{metalness:0.85,roughness:0.35}));
  knk.position.set(0.55,1.10,0.07); door.add(knk);
  // casing
  const casM=M(0x7d5a3a,{roughness:0.88});
  const casL=box(0.07,2.20,0.09,casM,0.875,1.10,0.02,g);
  const casR=box(0.07,2.20,0.09,casM,2.025,1.10,0.02,g);
  const casT=box(1.20,0.07,0.09,casM,1.45,2.185,0.02,g);
  g.userData.casing=[casL,casR,casT];
  g.userData.glass=glass; g.userData.door=door;
  // ---- mirror on the left wall
  const mir=new THREE.Group(); mir.position.set(-W/2+0.05,1.45,0.0); mir.rotation.y=Math.PI/2; g.add(mir);
  box(1.15,1.55,0.07,M(0x7a5f3a,{roughness:0.75}),0,0,0,mir);
  const sheet=new THREE.Mesh(new THREE.PlaneGeometry(1.02,1.42), M(0xe8e2d4,{roughness:0.98,side:THREE.DoubleSide}));
  sheet.position.set(0,0.02,0.05); mir.add(sheet);
  const fold=new THREE.Mesh(new THREE.BoxGeometry(1.02,0.09,0.09), M(0xd8d1c2,{roughness:0.98}));
  fold.position.set(0,-0.62,0.07); mir.add(fold);
  g.userData.mirror=mir; g.userData.sheet=sheet;
  // ---- bed against the right wall, running along z
  const bed=new THREE.Group(); bed.position.set(1.55,0,-0.55); g.add(bed);
  box(1.15,0.20,2.00,M(0x6b4a2e,{roughness:0.9}),0,0.22,0,bed);
  box(1.08,0.26,1.92,M(0xe8e2d4,{roughness:0.95}),0,0.44,0,bed);
  box(1.10,0.12,1.20,M(0x9c4a4a,{roughness:0.95}),0,0.58,0.30,bed);
  box(0.62,0.16,0.32,M(0xf2eee2,{roughness:0.95}),0,0.58,-0.74,bed);
  // blanket folded back over the foot of the bed
  const blkM=M(0xb9c2c6,{roughness:0.98});
  const blk=new THREE.Group(); blk.position.set(1.55,0,-0.22); g.add(blk);
  box(1.02,0.17,1.30,blkM,0,0.655,0,blk);
  box(1.02,0.06,0.16,M(0xd6dde0,{roughness:0.98}),0,0.62,-0.63,blk);
  box(0.96,0.15,0.38,M(0xcfd6d8,{roughness:0.98}),0,0.74,0.30,blk);
  g.userData.blanket=blk; g.userData.bed=bed;
  // ---- kitchen counter + sink on the left front
  const ctr=new THREE.Group(); ctr.position.set(-1.85,0,1.30); g.add(ctr);
  box(1.30,0.86,0.70,M(0x8a7f6e,{roughness:0.9}),0,0.43,0,ctr);
  box(1.34,0.07,0.74,M(0xb8ad98,{roughness:0.55}),0,0.89,0,ctr);
  const basin=box(0.52,0.12,0.40,M(0x9aa4a8,{roughness:0.35,metalness:0.5}),0,0.90,0,ctr);
  const tap=new THREE.Group(); tap.position.set(0,0.95,-0.24); ctr.add(tap);
  const tapM=M(0xb8a070,{metalness:0.8,roughness:0.3});
  box(0.05,0.26,0.05,tapM,0,0.13,0,tap);
  box(0.05,0.05,0.22,tapM,0,0.26,0.10,tap);
  // counter dressing so the tap shot has context: dispenser, mug, folded towel
  const soapM=M(0x2f6f5e,{roughness:0.7});
  box(0.11,0.21,0.11,soapM,0.40,1.03,-0.10,ctr);
  box(0.05,0.08,0.05,M(0xc9c2b4,{roughness:0.6}),0.40,1.17,-0.10,ctr);
  const mug=new THREE.Mesh(new THREE.CylinderGeometry(0.058,0.050,0.12,10),M(0xe6dfd0,{roughness:0.85}));
  mug.position.set(-0.34,0.99,0.14); ctr.add(mug);
  const towM=M(0xcdd6dc,{roughness:0.98});
  box(0.27,0.05,0.21,towM,0.08,0.95,0.20,ctr);
  box(0.23,0.05,0.19,towM,0.08,1.00,0.20,ctr);
  g.userData.ctr=ctr; g.userData.tap=tap;
  // ---- light
  const lamp=new THREE.PointLight(0xffd9a8, 9, 9, 2); lamp.position.set(0.2,2.35,0.2); g.add(lamp);
  const amb=new THREE.AmbientLight(0x9fb4c4, 0.75); g.add(amb);
  g.userData.lamp=lamp; g.userData.amb=amb;
  return g;
}
const house=buildHouse(); scene.add(house); house.visible=false;
function visHouse(){ street.visible=false; interior.visible=false; underwater.visible=false; house.visible=true;
  scene.fog=new THREE.FogExp2(0x2a2c30,0.030); scene.background=new THREE.Color(0x14161a); }

// ---------------- interior props for the new beats ----------------
const bed=new THREE.Group();
box(1.30,0.22,2.10,M(0x4a3a2c,{roughness:0.9}),0,0.24,0,bed);
box(1.22,0.26,2.00,M(0xe8e2d4,{roughness:0.95}),0,0.46,0,bed);
box(1.24,0.10,1.30,M(0x8a3b3b,{roughness:0.95}),0,0.60,-0.34,bed);
box(0.72,0.16,0.34,M(0xf2eee2,{roughness:0.95}),0,0.60,0.86,bed);
bed.position.set(2.55,0,1.30); bed.rotation.y=Math.PI/2; bed.visible=false; interior.add(bed);

const mirrorSheet=new THREE.Group();
box(1.30,1.66,0.09,M(0x6b5636,{roughness:0.85}),0,0,0,mirrorSheet);
const sheetM=new THREE.Mesh(new THREE.PlaneGeometry(1.16,1.52), M(0xe6e0d2,{roughness:0.98,side:THREE.DoubleSide}));
sheetM.position.set(0,0.02,0.06); mirrorSheet.add(sheetM);
const fold=new THREE.Mesh(new THREE.BoxGeometry(1.16,0.10,0.10), M(0xd6cfc0,{roughness:0.98}));
fold.position.set(0,-0.62,0.09); mirrorSheet.add(fold);
mirrorSheet.position.set(-2.20,1.58,-2.92); mirrorSheet.visible=false; interior.add(mirrorSheet);

// ---------------- new beats ----------------
SH.bucket_still=(t,D)=>{
  visStreet(); hideAll();
  stageCast('lily',4.32,7.95,2.62,0.145); ripB.visible=false; ripA.visible=false; ripC.visible=false;
  bucket.visible=true; bucket.rotation.y=0.35;
  const k=smooth(clamp(t/D,0,1));
  // the water in the bucket does not settle: it stands proud of the rim
  standing.position.y=0.50+0.012*Math.sin(t*2.2);
  meniscus.position.y=0.632+0.012*Math.sin(t*2.2);
  standing.rotation.y=0.02*Math.sin(t*1.1);
  lily.group.visible=true; pose(lily,4.42,6.62,Math.PI*0.72,0.145);
  setFace(lily,'scared',t);
  keyL.intensity=2.4; keyL.position.set(3.4,3.0,3.2); keyL.color.setHex(0xffd9ac);
  moonIn.position.x=0.06+0.010*Math.sin(t*1.3); moonHalo.position.x=moonIn.position.x;
  setCam(V(5.98+0.05*k,1.68,5.00), V(4.95,1.20,6.60), 54); shake(t,0.003);
};
SH.dry_driveway=(t,D)=>{
  visStreet(); hideAll(); ripB.visible=false; ripA.visible=false; ripC.visible=false;
  bucket.visible=true; bucket.rotation.y=0.35; standing.visible=false; meniscus.visible=false;
  scene.fog=new THREE.FogExp2(0xe8dcc8,0.009); scene.background=new THREE.Color(0xbfd6e8);
  const k=smooth(clamp(t/D,0,1));
  bucket.rotation.z=0.035*Math.sin(t*1.9);
  setCam(V(3.55,1.66,4.05-0.18*k), V(5.05,0.22,6.25), 40); shake(t,0.003);
};
SH.lily_asleep=(t,D)=>{
  visHouse(); hideAll();
  { const m=stageCast('lily',1.55,0.0,0,0); if(m){ m.rotation.set(-Math.PI/2,0,0); m.position.set(1.55,0.66,-0.62); } }
  lily.group.visible=true;
  lily.group.rotation.set(-Math.PI/2,0,0);
  lily.group.position.set(1.55,0.62,0.02);
  lily.legL.rotation.x=0.14; lily.legR.rotation.x=0.08;
  lily.armL.rotation.x=-0.10; lily.armR.rotation.x=-0.55;
  lily.armL.rotation.z=0.14; lily.armR.rotation.z=-0.52;
  lily.group.rotation.set(-Math.PI/2,0,-0.10);
  lily.head.rotation.set(0.42,0.0,0.40); setFace(lily,'neutral',t);
  const k=smooth(clamp(t/D,0,1));
  if(house.userData.blanket) house.userData.blanket.visible=true;
  if(house.userData.casing) house.userData.casing.forEach(c=>c.visible=false);
  // cool moon off the window on her left, a soft warm rim behind
  keyL.intensity=5.0; keyL.position.set(-2.1,2.2,-1.9); keyL.color.setHex(0x9fc0e8);
  rimL.intensity=1.15; rimL.position.set(3.2,1.6,-1.0); rimL.color.setHex(0x8fb8e0);
  setCam(V(-0.36,1.66,1.76-0.10*k), V(1.54,0.74,-0.60), 52); shake(t,0.002);
};
SH.mirrors_sheets=(t,D)=>{
  visHouse(); hideAll();
  stageCast('ethan',-1.05,0.34,-0.951,0);
  ethan.group.visible=true; pose(ethan,-1.05,0.34,-Math.PI/2+0.62);
  setFace(ethan,'crying',t); ethan.head.rotation.x=0.08;
  ethan.armL.rotation.x=-1.30; ethan.armR.rotation.x=-1.30;
  const k=smooth(clamp(t/D,0,1));
  keyL.intensity=2.2; keyL.position.set(0.2,2.3,1.4); keyL.color.setHex(0xffd9b0);
  const sh=house.userData.sheet;
  if(sh){ sh.rotation.z=-0.05*k; sh.position.y=0.02-0.09*k; }
  ethan.armL.rotation.x=-1.30+0.10*Math.sin(t*1.7);
  ethan.armR.rotation.x=-1.30+0.10*Math.sin(t*1.7+0.6);
  setCam(V(0.62,1.60,2.46-0.14*k), V(-1.62,1.28,0.42), 76); shake(t,0.003);
};

SH.door_knock=(t,D)=>{
  visHouse(); hideAll();
  const k=smooth(clamp(t/D,0,1));
  const g=house.userData.glass; if(g){ g.material.opacity=0.80; g.material.color.setHex(0xffd9a0); }
  if(house.userData.bed) house.userData.bed.visible=false;
  const dr=house.userData.door;
  if(dr) dr.rotation.y=0;
  if(dr){ // three knocks, a beat apart
    let hit=0;
    for(const b of [0.10,0.34,0.58]){
      const u=(t/D-b); if(u>0 && u<0.10) hit=Math.max(hit,1-u/0.10);
    }
    dr.position.z=-2.0+0.045*hit;
    dr.rotation.x=0.012*hit*Math.sin(t*70);
  }
  keyL.intensity=1.5; keyL.position.set(1.2,2.2,0.8); keyL.color.setHex(0xffd0a0);
  setCam(V(0.30+0.05*k,1.44,1.70-0.30*k), V(1.40,1.16,-1.90), 58); shake(t,0.006);
};
SH.porch_nobody=(t,D)=>{
  visHouse(); hideAll();
  const k=smooth(clamp(t/D,0,1));
  const g=house.userData.glass; if(g){ g.material.opacity=0.97; g.material.color.setHex(0xffe6bc); }
  keyL.intensity=0.8; keyL.position.set(1.2,1.9,0.4); keyL.color.setHex(0xffc890);
  const gg=house.userData.glass;
  if(gg) gg.material.opacity=0.97+0.03*Math.sin(t*7.3);
  if(house.userData.bed) house.userData.bed.visible=false;
  if(interior.userData.intAmb) interior.userData.intAmb.intensity=0.18;
  const dr=house.userData.door, ng=house.userData.nglow;
  const op=clamp((t/D-0.14)/0.40,0,1);
  if(dr) dr.rotation.y=-1.56*smooth(op);
  if(ng){ ng.position.set(1.28,1.62,-4.14); ng.material.opacity=0.90; }
  keyL.intensity=0.62-0.34*op; keyL.position.set(1.2,1.9,0.4); keyL.color.setHex(0xffc890);
  outL.intensity=0.95*op; outL.position.set(1.5,1.7,-2.6); outL.color.setHex(0x9fc0e0);
  setCam(V(1.50+0.04*k,1.46,1.62-0.20*k), V(1.47,1.20,-2.30), 54); shake(t,0.004);
};
SH.kitchen_taps=(t,D)=>{
  visHouse(); hideAll();
  const k=smooth(clamp(t/D,0,1));
  const tp=house.userData.tap;
  if(tp) tp.rotation.y=0.10*Math.sin(t*1.6);
  keyL.intensity=1.9; keyL.position.set(-1.0,2.1,0.9); keyL.color.setHex(0xffd9b0);
  setCam(V(-0.75,1.34,0.10-0.10*k), V(-1.95,0.92,1.30), 52); shake(t,0.002);
};

// ---------------- insert shots for the fast cut ----------------
SH.ethan_face=(t,D)=>{
  visInterior(); hideAll();
  { const L=interior.userData.lights; if(L){ L.tvLight.intensity=0; L.tealL.intensity=0; L.counterL.intensity=0; } if(interior.userData.intAmb) interior.userData.intAmb.intensity=0.45; }
  stageCast('ethan',0.40,1.80,2.83,0);
  ethan.group.visible=true; pose(ethan,0.40,1.05,Math.PI*0.80);
  setFace(ethan,'flat',t);
  ethan.head.rotation.set(-0.02+0.03*Math.sin(t*1.4),0.10,0);
  ethan.armL.rotation.x=0.05; ethan.armR.rotation.x=-0.05;
  keyL.intensity=2.6; keyL.position.set(-2.10,0.75,1.55); keyL.color.setHex(0xffdcbb);
  rimL.intensity=0.42; rimL.position.set(2.2,2.5,2.8); rimL.color.setHex(0xff5a26);
  fillL.intensity=0.9; fillL.position.set(1.6,0.45,-1.4); fillL.color.setHex(0xffb27a);
  const k=smooth(clamp(t/D,0,1));
  setCam(V(1.05+0.04*k,1.62,-0.10+0.12*k), V(0.40,1.05,1.80), 42); shake(t,0.002);
};
SH.lily_face=(t,D)=>{
  visStreet(); hideAll();
  stageCast('lily',4.95,5.40,3.31,0.145); ripB.visible=true; ripA.visible=false; ripC.visible=false;
  lily.group.visible=true;
  pose(lily,4.95,5.40,Math.PI*0.86,0.14);
  setFace(lily,'wonder',t);
  lily.head.rotation.set(-0.10,0.06,0);
  rimL.intensity=0.9; rimL.position.set(6.6,3.9,8.8); rimL.color.setHex(0xff9a5c);
  keyL.intensity=1.3; keyL.position.set(3.0,3.4,2.4); keyL.color.setHex(0xc6dbf5);
  fillL.intensity=0.9; fillL.position.set(2.6,3.4,4.2); fillL.color.setHex(0x9ab8e0);
  faceKeyL.intensity=2.2; faceKeyL.distance=1.9; faceKeyL.position.set(4.55,1.58,4.35); faceKeyL.color.setHex(0xfff0dc);
  const k=smooth(clamp(t/D,0,1));
  setCam(V(4.62+0.05*k,1.28,3.05), V(4.95,1.10,5.36), 44); shake(t,0.002);
};
SH.puddle_cu=(t,D)=>{
  visStreet(); hideAll(); ripA.visible=false; ripB.visible=false; ripC.visible=true;
  const k=smooth(clamp(t/D,0,1));
  const C=V(2.00,1.42-0.08*k,9.55+0.18*k);
  setCam(C, V(1.85,0.34,12.60), 47); shake(t,0.002);
  placeMoon(V(2.0,0,13.0), C);
};
SH.church_cu=(t,D)=>{
  visStreet(); hideAll(); ripA.visible=false; ripB.visible=false; ripC.visible=false;
  const k=smooth(clamp(t/D,0,1));
  setCam(V(1.60,7.20+0.30*k,44.0-1.0*k), V(1.50,11.80,60.0), 26); shake(t,0.003);
  const b=street.userData.church.userData.bell;
  b.rotation.x=0.25+0.42*Math.sin(t*2.4);
};
SH.rain_sky=(t,D)=>{
  visStreet(); hideAll(); ripA.visible=false; ripB.visible=false; ripC.visible=false;
  const k=smooth(clamp(t/D,0,1));
  setCam(V(2.20,1.10+0.10*k,6.50), V(2.00,7.00,9.50), 54); shake(t,0.005);
};
SH.door_cu=(t,D)=>{
  visHouse(); hideAll();
  const k=smooth(clamp(t/D,0,1));
  const d=house.userData.door;
  if(d){ d.rotation.y=0.02*Math.sin(t*3.1); }
  keyL.intensity=2.4; keyL.position.set(1.2,2.2,-0.4); keyL.color.setHex(0xffd9b0);
  fillL.intensity=0.5; fillL.position.set(0.4,1.6,0.9); fillL.color.setHex(0x8fa8c8);
  setCam(V(1.42,1.38,0.28-0.10*k), V(1.45,1.24,-1.90), 44); shake(t,0.002);
};
SH.tap_cu=(t,D)=>{
  visHouse(); hideAll();
  const k=smooth(clamp(t/D,0,1));
  const tp=house.userData.tap;
  if(tp) tp.rotation.y=0.10*Math.sin(t*1.6);
  keyL.intensity=1.7; keyL.position.set(-1.0,2.1,0.9); keyL.color.setHex(0xffd9b0);
  fillL.intensity=1.35; fillL.position.set(-2.9,2.0,1.9); fillL.color.setHex(0x9fb6d8);
  setCam(V(-0.95,1.32,-0.05), V(-2.20,0.92,1.30), 54); shake(t,0.002);
};
SH.refl_cu=(t,D)=>{
  visStreet(); hideAll();
  stageCast('lily',3.40,9.30,3.30,0.005); ripB.visible=false; ripA.visible=false; ripC.visible=false;
  lily.group.visible=true;
  if(street.userData.heroMirror){ street.userData.heroMirror.visible=true; street.userData.heroDisc.visible=false; }
  const k=smooth(clamp(t/D,0,1));
  pose(lily,3.35,5.35,Math.PI*1.02); setFace(lily,'worried',t);
  lily.head.rotation.set(0.30+0.10*k,0.05,0);
  lRefl.group.visible=false;
  if(window.__heroMirror) window.__heroMirror.material.uniforms.uRip.value=t*1.4;
  faceL.intensity=1.2; faceL.position.set(2.60,2.30,7.60); faceL.color.setHex(0xfff0dc);
  faceKeyL.intensity=4.2; faceKeyL.position.set(3.28,1.52,4.30); faceKeyL.color.setHex(0xfff6ea);
  waterGlowB.visible=false;
  setCam(V(2.92,0.44,3.55+0.10*k), V(3.00,0.30,5.10), 34); shake(t,0.002);
};
SH.driveway_dry_cu=(t,D)=>{
  visStreet(); hideAll(); ripB.visible=false; ripA.visible=false; ripC.visible=false;
  bucket.visible=true; bucket.rotation.y=0.35; standing.visible=false; meniscus.visible=false;
  scene.fog=new THREE.FogExp2(0xe8dcc8,0.009); scene.background=new THREE.Color(0xbfd6e8);
  const k=smooth(clamp(t/D,0,1));
  setCam(V(4.35,1.15,3.30-0.12*k), V(5.05,0.30,6.25), 46); shake(t,0.002);
};
SH.hall_dark=(t,D)=>{
  visInterior(); hideAll();
  stageCast('ethan',0.55,1.10,3.01,0);
  ethan.group.visible=true; pose(ethan,0.55,1.10,Math.PI*0.92);
  setFace(ethan,'flat',t);
  const k=smooth(clamp(t/D,0,1));
  const L=interior.userData.lights;
  if(L){ L.tvLight.intensity=0; L.tealL.intensity=0; L.counterL.intensity=0; }
  if(interior.userData.intAmb) interior.userData.intAmb.intensity=0.35;
  keyL.intensity=1.1; keyL.position.set(0.2,2.2,2.4); keyL.color.setHex(0x6f8fb8);
  rimL.intensity=0.6; rimL.position.set(2.4,2.0,1.2); rimL.color.setHex(0x2a5a72);
  setCam(V(1.10-0.06*k,1.50,-3.0+0.3*k), V(0.55,1.35,1.10), 44); shake(t,0.002);
};
SH.bucket_ground=(t,D)=>{
  visStreet(); hideAll(); ripB.visible=false; ripA.visible=false; ripC.visible=false;
  bucket.visible=true; bucket.rotation.set(1.30,0.35,0.10);
  standing.visible=false; meniscus.visible=false;
  const k=smooth(clamp(t/D,0,1));
  keyL.intensity=1.8; keyL.position.set(3.4,3.0,3.2); keyL.color.setHex(0xffd9ac);
  setCam(V(5.55,1.30,4.55-0.10*k), V(5.00,0.24,6.25), 42); shake(t,0.002);
};


// ---------------- cast source: exported .glb characters from cast/, else the bundled set ----------------
async function loadCastConfig(){
  const fallback={unitMetres:0.46, manifest:'assets/roblox/manifest.json', specs:CAST, placement:{},
                  hideOldCast:false, facing:'-Z', source:'catalog', src:'bundled'};
  try{
    const r=await fetch('cast/config.json');
    if(!r.ok){ window.ERR='cast/config.json '+r.status+' - refusing to fall back to the procedural cast'; return fallback; }
    const j=await r.json();
    if(j.source==='glb' && Array.isArray(j.characters) && j.characters.length){
      return {source:'glb', dir:j.dir||'cast/glb/', characters:j.characters,
              placement:j.placement||{}, hideOldCast:!!j.hideOldCast,
              facing:(j.facing||'+Z'), src:'cast/config.json'};
    }
    const specs=Array.isArray(j)?j:(j.specs||j.characters||[]);
    if(!specs.length) return fallback;
    return { source:'catalog', unitMetres:j.unitMetres||0.46, manifest:j.manifest||'assets/roblox/manifest.json',
             specs, placement:j.placement||{}, hideOldCast:!!j.hideOldCast,
             facing:(j.facing||'-Z'), src:'cast/config.json' };
  }catch(e){ console.log('CASTCFG',String(e)); window.ERR='cast config unavailable: '+e; return fallback; }
}
(async ()=>{
  try{
    const cfg=await loadCastConfig();
    const loader=new GLTFLoader();
    const spots=[[-3.30,9.6],[-1.55,10.4],[1.35,10.1],[3.20,9.4],[-4.35,12.6],[-0.55,13.4],[2.05,12.9],[4.15,13.2]];
    const g=new THREE.Group(); g.name='cast'; window.__castGroup=g; window.__castCfg=cfg;
    console.log('CASTSRC', cfg.src, cfg.source, (cfg.characters||cfg.specs).length, 'characters, facing', cfg.facing);

    if(cfg.source==='glb'){
      for(let i=0;i<cfg.characters.length;i++){
        const c=cfg.characters[i];
        const gltf=await loader.loadAsync(cfg.dir+c.file);
        const a=gltf.scene; a.updateMatrixWorld(true);
        // head-to-sole measured in the file itself, so a differently-scaled export still lands at the right height
        // full bounding box, not head-to-sole: the cast manifest's height_units are
        // measured the same way, so scaling the bbox is what makes cast01 land on 1.72 m
        const wbb=new THREE.Box3().setFromObject(a);
        const top=wbb.max.y, bot=wbb.min.y;
        const authoredH=Math.max(0.001, top-bot);
        const wantH=c.heightMetres||1.72;
        const k=wantH/authoredH;
        const place=cfg.placement[c.id]||null;
        const [px,pz]=place?[place[0],place[1]]:spots[i%spots.length];
        const baseRot=(cfg.rotate!=null)?Number(cfg.rotate):((cfg.facing==='+Z')?0:Math.PI);
        const rot=place&&place[2]!=null?place[2]:baseRot+(i%2?0.18:-0.14);
        a.scale.setScalar(k);
        a.position.set(px, -(bot*k), pz);
        a.userData.groundY = -(bot*k);
        a.rotation.y=rot;
        a.updateMatrixWorld(true);
        // wig shards: no hair vertex above the cap brim may sit outside the cap volume
        {
          const caps=[], hairs=[];
          a.traverse(o=>{ if(!o.isMesh) return; const n=o.name||'';
            if(/_Hair$/i.test(n)) hairs.push(o); else if(/^mesh_\d+$/.test(n)) caps.push(o); });
          if(caps.length&&hairs.length){
            const box=new THREE.Box3();
            caps.forEach(m=>{ m.updateWorldMatrix(true,false); box.union(new THREE.Box3().setFromObject(m)); });
            const cx=(box.min.x+box.max.x)/2, cz=(box.min.z+box.max.z)/2;
            const R=Math.min(box.max.x-box.min.x,box.max.z-box.min.z)/2-0.012;
            const brim=box.min.y+0.004, capTop=box.max.y-0.010;
            const inv=new THREE.Matrix4(), v=new THREE.Vector3();
            for(const hm of hairs){
              hm.updateWorldMatrix(true,false); inv.copy(hm.matrixWorld).invert();
              const pos=hm.geometry.attributes.position; let moved=0;
              for(let i=0;i<pos.count;i++){
                v.fromBufferAttribute(pos,i).applyMatrix4(hm.matrixWorld);
                if(v.y>brim){
                  // cap is a cylinder: pull the hair inside its wall, not just its bounding box
                  const dx=v.x-cx, dz=v.z-cz, rr=Math.hypot(dx,dz);
                  let nx=v.x, nz=v.z;
                  if(rr>R){ const k=R/rr; nx=cx+dx*k; nz=cz+dz*k; }
                  const ny=Math.min(v.y,capTop);
                  if(nx!==v.x||ny!==v.y||nz!==v.z){ moved++; v.set(nx,ny,nz).applyMatrix4(inv); pos.setXYZ(i,v.x,v.y,v.z); }
                }
              }
              pos.needsUpdate=true; hm.geometry.computeBoundingBox();
              console.log('HAIRCLAMP', c.id, hm.name, moved, 'of', pos.count);
            }
          }
        }
        a.traverse(o=>{ if(o.isMesh){ o.castShadow=true; o.receiveShadow=true; } });
        a.userData.castId=c.id||('cast'+i);
        (window.__castById=window.__castById||{})[a.userData.castId]=a;
        console.log('CASTITEM', a.userData.castId, 'wanted', wantH+'m', 'authored', authoredH.toFixed(3)+'u',
                    'k', k.toFixed(4), 'computed', (authoredH*k).toFixed(3)+'m', 'rot', rot.toFixed(2));
        g.add(a);
      }
    } else {
      const manifest=await (await fetch(cfg.manifest)).json();
      for(let i=0;i<cfg.specs.length;i++){
        const spec=cfg.specs[i];
        const a=await buildAvatar(loader,spec,manifest);
        a.updateMatrixWorld(true);
        const box=new THREE.Box3().setFromObject(a);
        let top=-1e9, bot=1e9;
        a.traverse(o=>{ if(o.isMesh && /Head|Foot/i.test(o.name||o.userData.part||'')){
          o.updateWorldMatrix(true,false); const gg=o.geometry; if(!gg.boundingBox) gg.computeBoundingBox();
          const bb=gg.boundingBox.clone().applyMatrix4(o.matrixWorld);
          top=Math.max(top,bb.max.y); bot=Math.min(bot,bb.min.y); } });
        const authoredH=Math.max(0.001, top-bot);
        const wantH=spec.heightMetres||1.72;
        const k=wantH/authoredH;
        const place=cfg.placement[spec.id]||null;
        const [px,pz]=place?[place[0],place[1]]:spots[i%spots.length];
        const base_rot=(cfg.facing==='+Z')?0:Math.PI;
        const rot=place&&place[2]!=null?place[2]:base_rot+(i%2?0.18:-0.14);
        a.scale.setScalar(k);
        a.position.set(px, -(bot*k), pz);
        a.rotation.y=rot;
        a.userData.castId=spec.id||('cast'+i);
        console.log('CASTITEM', a.userData.castId, 'wanted', wantH+'m', 'authored', authoredH.toFixed(3)+'u',
                    'k', k.toFixed(4), 'computed', (authoredH*k).toFixed(3)+'m', 'rot', rot.toFixed(2));
        g.add(a);
      }
    }
    street.userData.crowd.add(g);
    (street.userData.villagers||[]).forEach(a=>{ a.group.visible=false; });
    if(cfg.hideOldCast) window.__hideOldCast=true;
    window.__castReady=true; window.__checkReady();
  }catch(e){ console.log('CASTERR',String(e)); window.ERR=window.ERR||('cast load failed: '+e); window.__castReady=true; window.__checkReady(); }
})();

window.__scene=scene; window.__cam=cam; window.__renderer=renderer; window.__dbg={get lRefl(){return lRefl;},get lily(){return lily;}};
let composer=null;
function ensureComposer(){
  if(composer) return composer;
  composer=new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene,cam));
  if(QS.has('gtao')){
    const g=new GTAOPass(scene,cam,W,H);
    g.output=GTAOPass.OUTPUT.Default;
    const p=g.updateGtaoMaterial?g:null;
    g.blendIntensity=0.85;
    try{ g.gtaoMaterial.uniforms.radius.value=0.30; g.gtaoMaterial.uniforms.distanceExponent.value=1.4; g.gtaoMaterial.uniforms.thickness.value=1.0; g.gtaoMaterial.uniforms.scale.value=1.0; }catch(e){ console.log('GTAOPARAM',String(e)); }
    composer.addPass(g);
  }
  const bloom=new UnrealBloomPass(new THREE.Vector2(W,H),0.32,0.72,0.86);
  composer.addPass(bloom);
  return composer;
}
window.renderAt=(t)=>{
  const s=shotAt(t);
  const local=t-s.start, D=s.end-s.start;
  const fn=SH[s.name]||SH.street_wide;
  keyL.intensity=0; rimL.intensity=0; fillL.intensity=0;
  fn(local,Math.max(D,0.001));
  const RIG=0.40;
  keyL.intensity*=RIG; rimL.intensity*=RIG; fillL.intensity*=RIG; faceL.intensity*=RIG;
  updateWorld(t);
  // shots set their own visibility every frame, so hiding the old builder is a per-frame force
  if(window.__hideOldCast){ [ethan,lily,mom].forEach(o=>{ if(o){ o.visible=false; if(o.group) o.group.visible=false; } }); }
  if(window.POST===false){ renderer.render(scene,cam); }
  else { ensureComposer().render(); }
  return s.name;
};
window.SHOTNAMES=()=>TL.shots.map(s=>[s.name,s.start,s.end]);
window.__tlReady=false; window.__castReady=false;
window.__checkReady=()=>{ if(window.__tlReady&&window.__castReady) window.READY=true; };
fetch('/timeline.json').then(r=>r.json()).then(j=>{ TL=j; window.__tlReady=true; window.__checkReady(); })
  .catch(e=>{ window.ERR=String(e); });
window.SCENE={scene,cam,street,interior,underwater,ethan,lily,mom,renderer,THREE};
