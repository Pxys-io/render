// THE BELL OF KELLSPORT - a Roblox-style short. 1080x1920, 24fps.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const W = 1080, H = 1920;
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({canvas, antialias:true, preserveDrawingBuffer:true, powerPreference:'high-performance'});
const QS = new URLSearchParams(location.search);
const SS = Number(QS.get('scale')||1);
canvas.width = W*SS; canvas.height = H*SS;
renderer.setPixelRatio(1); renderer.setSize(W*SS, H*SS, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const lerp=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);
const mod=(a,b)=>((a%b)+b)%b;
const easeOut=t=>1-Math.pow(1-t,3);
const easeIn=t=>t*t*t;
function seeded(s){ let x=Math.sin(s*127.1)*43758.5453; return ()=>(x=Math.sin(x*127.1+31.7)*43758.5453, x-Math.floor(x)); }

// ---------------------------------------------------------------- textures
function cvTex(w,h,draw){
  const c=document.createElement('canvas'); c.width=w; c.height=h;
  const g=c.getContext('2d'); draw(g,w,h);
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; t.needsUpdate=true;
  return t;
}
function glowTex(r=255,gr=150,b=80){
  return cvTex(128,128,(g)=>{
    const rg=g.createRadialGradient(64,64,0,64,64,64);
    rg.addColorStop(0,`rgba(${r},${gr},${b},1)`);
    rg.addColorStop(0.22,`rgba(${r},${gr},${b},0.62)`);
    rg.addColorStop(0.55,`rgba(${r},${Math.round(gr*0.7)},${Math.round(b*0.55)},0.18)`);
    rg.addColorStop(1,`rgba(${r},${Math.round(gr*0.5)},${Math.round(b*0.4)},0)`);
    g.fillStyle=rg; g.fillRect(0,0,128,128);
  });
}
const STONE = cvTex(512,512,(g,w,h)=>{
  g.fillStyle='#9a9484'; g.fillRect(0,0,w,h);
  const R=seeded(7);
  for(let y=0;y<h;y+=64){
    const off=(y/64)%2?32:0;
    for(let x=-64;x<w;x+=96){
      const v=0.82+R()*0.34;
      g.fillStyle=`rgb(${Math.round(196*v)},${Math.round(188*v)},${Math.round(170*v)})`;
      g.fillRect(x+off+3,y+3,90,58);
      g.fillStyle='rgba(255,255,255,0.06)'; g.fillRect(x+off+3,y+3,90,6);
      g.fillStyle='rgba(0,0,0,0.18)'; g.fillRect(x+off+3,y+55,90,6);
    }
  }
  for(let i=0;i<900;i++){ g.fillStyle=`rgba(0,0,0,${R()*0.10})`; g.fillRect(R()*w,R()*h,R()*8,R()*8); }
});
STONE.wrapS=STONE.wrapT=THREE.RepeatWrapping;
const PLASTER = cvTex(256,256,(g,w,h)=>{
  g.fillStyle='#ffffff'; g.fillRect(0,0,w,h);
  const R=seeded(21);
  for(let i=0;i<2600;i++){ const a=R()*0.13; g.fillStyle=`rgba(0,0,0,${a})`; g.fillRect(R()*w,R()*h,R()*3+1,R()*3+1); }
  for(let i=0;i<900;i++){ const a=R()*0.10; g.fillStyle=`rgba(255,255,255,${a})`; g.fillRect(R()*w,R()*h,R()*4+1,R()*4+1); }
});
PLASTER.wrapS=PLASTER.wrapT=THREE.RepeatWrapping;
const WOOD = cvTex(256,256,(g,w,h)=>{
  g.fillStyle='#6b4a30'; g.fillRect(0,0,w,h);
  const R=seeded(33);
  for(let y=0;y<h;y+=32){
    const v=0.8+R()*0.45;
    g.fillStyle=`rgb(${Math.round(107*v)},${Math.round(74*v)},${Math.round(48*v)})`;
    g.fillRect(0,y+2,w,28);
    for(let i=0;i<70;i++){ g.fillStyle=`rgba(0,0,0,${R()*0.16})`; g.fillRect(R()*w,y+3+R()*24,R()*40+4,1); }
  }
});
WOOD.wrapS=WOOD.wrapT=THREE.RepeatWrapping;
const COBBLE = cvTex(512,512,(g,w,h)=>{
  g.fillStyle='#7a746a'; g.fillRect(0,0,w,h);
  const R=seeded(51);
  for(let y=0;y<h;y+=40){
    const off=(y/40)%2?24:0;
    for(let x=-48;x<w;x+=52){
      const v=0.8+R()*0.45;
      g.fillStyle=`rgb(${Math.round(168*v)},${Math.round(162*v)},${Math.round(150*v)})`;
      g.beginPath(); g.ellipse(x+off+24,y+20,22,15,0,0,7); g.fill();
      g.fillStyle='rgba(255,255,255,0.05)'; g.beginPath(); g.ellipse(x+off+20,y+14,14,7,0,0,7); g.fill();
    }
  }
});
COBBLE.wrapS=COBBLE.wrapT=THREE.RepeatWrapping;
const SLATE = cvTex(256,256,(g,w,h)=>{
  g.fillStyle='#2a2f38'; g.fillRect(0,0,w,h);
  const R=seeded(67);
  for(let y=0;y<h;y+=26){
    const off=(y/26)%2?14:0;
    for(let x=-28;x<w;x+=28){
      const v=0.75+R()*0.5;
      g.fillStyle=`rgb(${Math.round(58*v)},${Math.round(64*v)},${Math.round(74*v)})`;
      g.fillRect(x+off+1,y+1,26,22);
    }
  }
});
SLATE.wrapS=SLATE.wrapT=THREE.RepeatWrapping;
function skyTex(mode){
  return cvTex(1024,1024,(g,w,h)=>{
    const lg=g.createLinearGradient(0,0,0,h);
    if(mode==='day'){
      lg.addColorStop(0.00,'#0f4a96');
      lg.addColorStop(0.32,'#2470c0');
      lg.addColorStop(0.58,'#58a0d8');
      lg.addColorStop(0.82,'#a4c8e4');
      lg.addColorStop(1.00,'#cfe0ec');
    } else if(mode==='night'){
      lg.addColorStop(0.00,'#05070f');
      lg.addColorStop(0.42,'#0a1226');
      lg.addColorStop(0.62,'#132038');
      lg.addColorStop(0.78,'#1b2a3c');
      lg.addColorStop(1.00,'#0d1620');
    } else if(mode==='storm'){
      lg.addColorStop(0.00,'#0a0f14');
      lg.addColorStop(0.45,'#16202a');
      lg.addColorStop(0.70,'#22303a');
      lg.addColorStop(0.86,'#2e3c44');
      lg.addColorStop(1.00,'#101a20');
    } else if(mode==='dawn'){
      lg.addColorStop(0.00,'#1d2a45');
      lg.addColorStop(0.40,'#3f4a6e');
      lg.addColorStop(0.62,'#8a7a8c');
      lg.addColorStop(0.80,'#d3a48c');
      lg.addColorStop(1.00,'#e8c6a8');
    } else {
      lg.addColorStop(0.00,'#12142c');
      lg.addColorStop(0.34,'#2a2a52');
      lg.addColorStop(0.56,'#5b3f63');
      lg.addColorStop(0.72,'#a05a58');
      lg.addColorStop(0.85,'#d98a5a');
      lg.addColorStop(1.00,'#2a2030');
    }
    g.fillStyle=lg; g.fillRect(0,0,w,h);
    const R=seeded(mode==='night'?11:mode==='dawn'?13:mode==='storm'?17:19);
    // stars
    if(mode==='night'||mode==='storm'){
      for(let i=0;i<420;i++){
        const x=R()*w, y=R()*h*0.66, s=R()*1.9+0.4;
        g.fillStyle=`rgba(220,235,255,${0.25+R()*0.6})`;
        g.beginPath(); g.arc(x,y,s,0,7); g.fill();
      }
    }
    // cloud banks
    const n = mode==='storm'?42:mode==='dawn'?22:mode==='day'?34:26;
    for(let i=0;i<n;i++){
      const cx=R()*w, cy=h*(0.28+R()*0.42), rw=90+R()*260, rh=26+R()*70;
      const a=mode==='storm'?0.30:mode==='night'?0.16:mode==='day'?0.55:0.20;
      const grd=g.createRadialGradient(cx,cy,0,cx,cy,rw);
      const col = mode==='storm'?'140,150,158':mode==='dawn'?'236,200,190':mode==='night'?'60,78,112':mode==='day'?'255,255,255':'150,120,150';
      grd.addColorStop(0,`rgba(${col},${a})`);
      grd.addColorStop(0.6,`rgba(${col},${a*0.45})`);
      grd.addColorStop(1,`rgba(${col},0)`);
      g.save(); g.translate(cx,cy); g.scale(1,rh/rw); g.translate(-cx,-cy);
      g.fillStyle=grd; g.beginPath(); g.arc(cx,cy,rw,0,7); g.fill(); g.restore();
    }
  });
}
const SKY={day:skyTex('day'),dusk:skyTex('dusk'),night:skyTex('night'),storm:skyTex('storm'),dawn:skyTex('dawn')};

// ---------------------------------------------------------------- materials
function M(color,o={}){ return new THREE.MeshStandardMaterial(Object.assign({color, roughness:0.86, metalness:0.0, flatShading:true},o)); }
const MAT={
  stone: new THREE.MeshStandardMaterial({map:STONE, color:0x9aa6b2, roughness:0.92, metalness:0.02}),
  stoneDark: new THREE.MeshStandardMaterial({map:STONE, color:0x6b7784, roughness:0.95}),
  quay: new THREE.MeshStandardMaterial({map:STONE, color:0x8b96a2, roughness:0.9}),
  cobble: new THREE.MeshStandardMaterial({map:COBBLE, color:0x8a9098, roughness:0.95}),
  wood: new THREE.MeshStandardMaterial({map:WOOD, color:0xb08050, roughness:0.85}),
  woodDark: new THREE.MeshStandardMaterial({map:WOOD, color:0x6a4a32, roughness:0.88}),
  slate: new THREE.MeshStandardMaterial({map:SLATE, color:0x8a94a4, roughness:0.8}),
  bronze: new THREE.MeshStandardMaterial({color:0xc08a42, roughness:0.42, metalness:0.45, emissive:0x2a1a08, emissiveIntensity:1.0, flatShading:false}),
  bronzeDark: new THREE.MeshStandardMaterial({color:0x6b4a20, roughness:0.5, metalness:0.85}),
  iron: new THREE.MeshStandardMaterial({color:0x1e242c, roughness:0.55, metalness:0.75}),
  rope: new THREE.MeshStandardMaterial({color:0x8a7050, roughness:1.0}),
};
function plaster(color){ return new THREE.MeshStandardMaterial({map:PLASTER, color, roughness:0.9}); }
function lampMat(color=0xffd79a, i=2.4){ return new THREE.MeshStandardMaterial({color:0xfff0d0, emissive:color, emissiveIntensity:i, roughness:0.4}); }

// ---------------------------------------------------------------- primitives
function box(w,h,d,material,x=0,y=0,z=0,parent=null){
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
  m.position.set(x,y,z); m.castShadow=true; m.receiveShadow=true;
  if(parent) parent.add(m); return m;
}
function rbox(w,h,d,r,material,x=0,y=0,z=0,parent=null){
  const m=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,2,r),material);
  m.position.set(x,y,z); m.castShadow=true; m.receiveShadow=true;
  if(parent) parent.add(m); return m;
}
function plane(w,h,material,parent=null){
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),material);
  if(parent) parent.add(m); return m;
}
function cyl(rt,rb,h,seg,material,x=0,y=0,z=0,parent=null){
  const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg),material);
  m.position.set(x,y,z); m.castShadow=true; m.receiveShadow=true;
  if(parent) parent.add(m); return m;
}
function sprite(tex,color,scale,parent,opacity=1){
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,color,transparent:true,opacity,blending:THREE.AdditiveBlending,depthWrite:false}));
  s.scale.set(scale,scale,1); if(parent) parent.add(s); return s;
}
// roblox studs along the top face of a slab
function studs(parent,x0,z0,w,d,step=0.55,r=0.06,h=0.05,mat=null){
  const m=mat||MAT.stoneDark;
  const nx=Math.max(1,Math.round(w/step)), nz=Math.max(1,Math.round(d/step));
  const geo=new THREE.CylinderGeometry(r,r,h,10);
  const inst=new THREE.InstancedMesh(geo,m,nx*nz);
  let i=0; const mtx=new THREE.Matrix4();
  for(let a=0;a<nx;a++) for(let b=0;b<nz;b++){
    mtx.makeTranslation(x0+ (a+0.5)*(w/nx), 0, z0 + (b+0.5)*(d/nz));
    inst.setMatrixAt(i++,mtx);
  }
  inst.instanceMatrix.needsUpdate=true; parent.add(inst); return inst;
}

// ---------------------------------------------------------------- character
const EXPR={
  neutral:{brow:0,browY:0,eye:1.0,curve:0.10,open:0.00},
  flat:{brow:-0.06,browY:0.004,eye:0.98,curve:0.00,open:0.02},
  curious:{brow:0.22,browY:0.010,eye:1.08,curve:0.06,open:0.18},
  worried:{brow:-0.26,browY:0.006,eye:0.94,curve:-0.24,open:0.00},
  scared:{brow:-0.44,browY:0.014,eye:1.30,curve:-0.10,open:0.55},
  wonder:{brow:0.20,browY:0.018,eye:1.18,curve:0.02,open:0.30},
  smile:{brow:0.10,browY:0.004,eye:0.96,curve:0.62,open:0.12},
  grim:{brow:-0.30,browY:0.002,eye:0.86,curve:-0.14,open:0.00},
  shout:{brow:-0.10,browY:0.020,eye:1.14,curve:-0.05,open:0.85},
  sad:{brow:-0.46,browY:0.000,eye:0.72,curve:-0.48,open:0.10},
};
const FACE={};
function faceTexMouth(curve,open){
  const k='m'+curve.toFixed(2)+'_'+open.toFixed(2);
  if(FACE[k]) return FACE[k];
  const t=cvTex(128,80,(g,w,h)=>{
    g.clearRect(0,0,w,h);
    g.strokeStyle='#241416'; g.lineWidth=9; g.lineCap='round'; g.lineJoin='round';
    const y0=40-curve*16, ym=40+(curve>0?10+curve*12:-6+curve*8), y1=40-curve*16;
    g.beginPath(); g.moveTo(14,y0); g.quadraticCurveTo(64,ym,114,y1); g.stroke();
    if(open>0.02){
      g.fillStyle='#241416';
      g.beginPath(); g.ellipse(64,40+open*16,26,6+open*20,0,0,Math.PI*2); g.fill();
    }
  });
  FACE[k]=t; return t;
}
const EYETEX=cvTex(64,64,(g)=>{
  g.clearRect(0,0,64,64);
  g.fillStyle='#f4f1ea'; g.beginPath(); g.ellipse(32,32,26,30,0,0,7); g.fill();
  g.fillStyle='#1a1416'; g.beginPath(); g.ellipse(32,34,15,18,0,0,7); g.fill();
  g.fillStyle='#ffffff'; g.beginPath(); g.ellipse(27,27,4,5,0,0,7); g.fill();
});
function avatar(cfg){
  const s=cfg.scale||1;
  const g=new THREE.Group();
  const skin=M(cfg.skin??0xf0c090,{roughness:0.6});
  const cloth=M(cfg.cloth??0x2f6bd8,{roughness:0.62});
  const pants=M(cfg.pants??0x22335c,{roughness:0.62});
  const hairM=M(cfg.hair??0x2a1a12,{roughness:0.65});
  const shoeM=M(cfg.shoe??0x14161c,{roughness:0.55});
  const hipY=0.76, torsoH=0.60, torsoW=0.64, torsoD=0.34, headS=0.58;
  const legMk=(x)=>{
    const leg=new THREE.Group(); leg.position.set(x,hipY,0); g.add(leg);
    rbox(0.27,0.60,0.29,0.035,pants,0,-0.30,0,leg);
    rbox(0.29,0.15,0.38,0.03,shoeM,0,-0.68,0.04,leg);
    return leg;
  };
  const legL=legMk(-0.17), legR=legMk(0.17);
  const torso=rbox(torsoW,torsoH,torsoD,0.04,cloth,0,hipY+torsoH/2,0,g);
  rbox(0.20,0.09,0.20,0.03,skin,0,hipY+torsoH+0.05,0,g);
  const head=new THREE.Group(); head.position.set(0,hipY+torsoH+headS/2+0.10,0); g.add(head);
  rbox(headS,headS,headS,0.05,skin,0,0,0,head);
  const hair=rbox(headS*1.03,0.16,headS*1.03,0.05,hairM,0,headS*0.44,0,head); hair.userData.facePart=true;
  const backHair=rbox(headS*1.03,0.22,0.10,0.04,hairM,0,headS*0.22,-headS*0.47,head); backHair.userData.facePart=true;
  const fz=headS/2+0.008;
  const mkQuad=(w,h,mat,x,y)=>{
    const q=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);
    q.position.set(x,y,fz); q.userData.facePart=true; head.add(q); return q;
  };
  const eyeMat=new THREE.MeshBasicMaterial({map:EYETEX,transparent:true,depthWrite:false});
  const eyeL=mkQuad(0.13,0.15,eyeMat,-0.135,0.02);
  const eyeR=mkQuad(0.13,0.15,eyeMat,0.135,0.02);
  const browMat=new THREE.MeshBasicMaterial({color:0x241416,transparent:true,depthWrite:false});
  const browL=mkQuad(0.15,0.032,browMat,-0.135,0.115);
  const browR=mkQuad(0.15,0.032,browMat,0.135,0.115);
  const mouthMat=new THREE.MeshBasicMaterial({map:faceTexMouth(0.1,0),transparent:true,depthWrite:false});
  const mouth=mkQuad(0.26,0.16,mouthMat,0,-0.145);
  const mkArm=(x)=>{
    const a=new THREE.Group(); a.position.set(x,hipY+torsoH-0.05,0); g.add(a);
    rbox(0.20,0.56,0.22,0.035,cloth,0,-0.28,0,a);
    rbox(0.21,0.17,0.23,0.03,skin,0,-0.62,0,a);
    return a;
  };
  const armL=mkArm(-(torsoW/2+0.11)), armR=mkArm(torsoW/2+0.11);
  if(cfg.cap){
    const cm=M(cfg.cap,{roughness:0.7});
    const c1=rbox(headS*1.06,0.16,headS*1.06,0.05,cm,0,headS*0.50,0,head); c1.userData.facePart=true;
    const c2=rbox(headS*1.02,0.06,headS*0.44,0.03,cm,0,headS*0.44,headS*0.34,head); c2.userData.facePart=true;
  }
  if(cfg.skirt){
    const sm=M(cfg.skirt,{roughness:0.9});
    const sk=new THREE.Mesh(new THREE.CylinderGeometry(0.34,0.52,0.62,10),sm);
    sk.position.set(0,hipY-0.16,0); sk.castShadow=true; g.add(sk);
    legL.visible=false; legR.visible=false;
    const ls=new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.08,0.22,8),skin);
    ls.position.set(-0.14,hipY-0.55,0); g.add(ls);
    const rs=ls.clone(); rs.position.x=0.14; g.add(rs);
  }
  if(cfg.apron){
    const am=box(0.52,0.52,0.04,M(cfg.apron,{roughness:0.95}),0,hipY+0.16,torsoD/2+0.02,g);
    am.castShadow=false;
  }
  if(cfg.topHat){
    const hm=M(cfg.topHat,{roughness:0.6});
    const br=new THREE.Mesh(new THREE.CylinderGeometry(0.42,0.42,0.05,14),hm);
    br.position.set(0,headS*0.50,0); br.castShadow=true; head.add(br);
    const tt=new THREE.Mesh(new THREE.CylinderGeometry(0.26,0.27,0.46,14),hm);
    tt.position.set(0,headS*0.72,0); tt.castShadow=true; head.add(tt);
  }
  if(cfg.moustache){
    box(0.26,0.05,0.03,M(cfg.moustache,{roughness:0.9}),0,-0.055,fz+0.005,head);
  }
  if(cfg.scarf){
    box(0.46,0.13,0.38,M(cfg.scarf,{roughness:0.95}),0,hipY+torsoH+0.02,0,g);
  }
  if(cfg.beard){
    const bm=M(cfg.beard,{roughness:0.95});
    const b1=rbox(headS*0.92,0.20,0.12,0.04,bm,0,-headS*0.36,headS*0.44,head); b1.userData.facePart=true;
  }
  g.scale.setScalar(s);
  const a={group:g,head,armL,armR,legL,legR,torso,eyeL,eyeR,browL,browR,mouth,mouthMat,expr:'neutral',
           blinkAt:cfg.blinkAt??1.7,blinkRate:cfg.blinkRate??3.6,cfg};
  setFace(a,cfg.expr||'neutral');
  return a;
}
function setFace(a,kind){
  if(a.expr===kind) return;
  const e=EXPR[kind]||EXPR.neutral;
  a.expr=kind;
  a.browL.rotation.z=e.brow*0.6; a.browR.rotation.z=-e.brow*0.6;
  a.browL.position.y=0.115+e.browY; a.browR.position.y=0.115+e.browY;
  a.eyeL.scale.set(1,e.eye,1); a.eyeR.scale.set(1,e.eye,1);
  a.mouthMat.map=faceTexMouth(e.curve,e.open); a.mouthMat.needsUpdate=true;
  a.mouth.scale.y=1+e.open*0.5;
  a.mouth.position.y=-0.145-e.open*0.02;
}
function blink(a,t){
  const p=mod(t+a.blinkAt,a.blinkRate);
  const b=p<0.13?Math.sin(p/0.13*Math.PI):0;
  a.eyeL.scale.y=(a.eyeL.userData.ey??1)*(1-b*0.92);
  a.eyeR.scale.y=a.eyeL.scale.y;
}
function pose(a,x,z,ry=0,y=0){
  a.group.position.set(x,y,z); a.group.rotation.y=ry;
  a.armL.rotation.set(0,0,0); a.armR.rotation.set(0,0,0);
  a.legL.rotation.set(0,0,0); a.legR.rotation.set(0,0,0);
  a.head.rotation.set(0,0,0);
  return a;
}
function walk(a,t,speed=1.6,amp=0.55){
  const p=t*speed*Math.PI*2;
  a.legL.rotation.x=Math.sin(p)*amp; a.legR.rotation.x=-Math.sin(p)*amp;
  a.armL.rotation.x=-Math.sin(p)*amp*0.8; a.armR.rotation.x=Math.sin(p)*amp*0.8;
  a.group.position.y=Math.abs(Math.sin(p))*0.045;
}
// ================================================================ WORLD
const winMats=[];
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x8fb8dc);
scene.fog=new THREE.FogExp2(0xa8c4dc,0.006);

const skyMat=new THREE.MeshBasicMaterial({map:SKY.day,side:THREE.BackSide,fog:false,depthWrite:false});
const sky=new THREE.Mesh(new THREE.SphereGeometry(600,32,24),skyMat);
scene.add(sky);

// ---- sea
const seaGeo=new THREE.PlaneGeometry(300,360,64,72);
seaGeo.rotateX(-Math.PI/2);
const seaMat=new THREE.MeshStandardMaterial({color:0x1f6b8c,roughness:0.16,metalness:0.35,flatShading:true});
const sea=new THREE.Mesh(seaGeo,seaMat);
sea.position.set(0,0,-160); sea.receiveShadow=true;
scene.add(sea);
const seaBase=Float32Array.from(seaGeo.attributes.position.array);
const farSea=new THREE.Mesh(new THREE.PlaneGeometry(2000,2000),new THREE.MeshStandardMaterial({color:0x2a6f92,roughness:0.2,metalness:0.3}));
farSea.rotation.x=-Math.PI/2; farSea.position.set(0,-0.35,-900); scene.add(farSea);
function seaWave(x,z,t){
  return Math.sin(x*0.16+t*0.9)*0.26 + Math.sin(z*0.21-t*0.72)*0.22 + Math.sin((x*0.08+z*0.13)+t*1.45)*0.14;
}
function updateSea(t,amp=1){
  const p=seaGeo.attributes.position; const a=p.array;
  for(let i=0;i<a.length;i+=3){
    const x=seaBase[i], z=seaBase[i+2];
    a[i+1]=seaWave(x,z,t)*amp*(1-Math.min(1,Math.max(0,(z-20)/120)));
  }
  p.needsUpdate=true;
}

// ---- harbour ground and square
const world=new THREE.Group(); scene.add(world);
const ground=new THREE.Group(); world.add(ground);
const deckMat=new THREE.MeshStandardMaterial({map:COBBLE,color:0xe0d8c8,roughness:0.95});
deckMat.map=COBBLE.clone(); deckMat.map.repeat.set(16,10); deckMat.map.needsUpdate=true;
const deck=box(160,2.4,80,deckMat,0,1.2,40,ground); deck.castShadow=false;
const wallMat=new THREE.MeshStandardMaterial({map:STONE,color:0xc8c0b0,roughness:0.95});
wallMat.map=STONE.clone(); wallMat.map.repeat.set(12,1.4); wallMat.map.needsUpdate=true;
box(160,3.0,1.6,wallMat,0,1.5,0.2,ground);
const coping=new THREE.Group(); ground.add(coping); coping.position.set(0,2.4,0);
box(160,0.5,2.0,MAT.stone,0,0.0,0.2,coping);
studs(coping,-80,-0.6,160,1.8,0.8,0.075,0.05,MAT.stoneDark).position.y=0.26;
for(let i=-8;i<=8;i++){
  const b=new THREE.Group(); b.position.set(i*9.4,2.4,1.5); ground.add(b);
  cyl(0.26,0.32,1.1,10,MAT.iron,0,0.55,0,b);
  cyl(0.42,0.42,0.14,10,MAT.iron,0,1.12,0,b);
  const r=new THREE.Mesh(new THREE.TorusGeometry(0.34,0.075,6,12),MAT.rope); r.rotation.x=Math.PI/2; r.position.y=0.42; b.add(r);
}
function crate(x,z,s=1,ry=0){
  const c=new THREE.Group(); c.position.set(x,2.4,z); c.rotation.y=ry; ground.add(c);
  box(1.1*s,1.1*s,1.1*s,MAT.wood,0,0.55*s,0,c);
  box(1.16*s,0.09,1.16*s,MAT.woodDark,0,0.55*s,0,c);
  box(1.16*s,0.09,1.16*s,MAT.woodDark,0,1.0*s,0,c);
  studs(c,-0.55*s,-0.55*s,1.1*s,1.1*s,0.34*s,0.05*s,0.04*s,MAT.woodDark).position.y=1.1*s;
  return c;
}
function barrel(x,z,s=1){
  const g2=new THREE.Group(); g2.position.set(x,2.4,z); ground.add(g2);
  cyl(0.42*s,0.46*s,1.05*s,12,MAT.woodDark,0,0.52*s,0,g2);
  cyl(0.45*s,0.45*s,0.08,12,MAT.iron,0,0.30*s,0,g2);
  cyl(0.45*s,0.45*s,0.08,12,MAT.iron,0,0.74*s,0,g2);
  return g2;
}
crate(-6.2,3.4,1.15,0.3); crate(-5.0,4.1,0.85,-0.4); crate(8.4,3.2,1.0,0.15);
barrel(11.0,3.8); barrel(11.9,3.2,0.9); barrel(-9.2,3.6,1.05);
const coil=new THREE.Group(); coil.position.set(3.0,2.42,4.6); ground.add(coil);
for(let i=0;i<3;i++){
  const t2=new THREE.Mesh(new THREE.TorusGeometry(0.55-i*0.11,0.085,6,16),MAT.rope);
  t2.rotation.x=Math.PI/2; t2.position.y=i*0.09; coil.add(t2);
}
const netMat=new THREE.MeshStandardMaterial({color:0x3a4a40,roughness:1,transparent:true,opacity:0.9,side:THREE.DoubleSide});
for(let i=0;i<3;i++){
  const p=plane(2.6,1.5,netMat,ground); p.position.set(-1.4+i*0.05,2.9,5.6+i*0.08); p.rotation.set(-0.25,0.1*i,0.05);
}

// ---- cottages
function cottage(x,z,w,d,h,opts={}){
  const g2=new THREE.Group(); g2.position.set(x,2.4,z); g2.rotation.y=opts.ry||0; ground.add(g2);
  const wallM=plaster(opts.color??0xf0e4cc);
  box(w,h,d,wallM,0,h/2,0,g2);
  box(w+0.2,0.5,d+0.2,MAT.stoneDark,0,0.25,0,g2);
  const rH=opts.roofH??(w*0.42), over=0.55;
  const roofM=new THREE.MeshStandardMaterial({map:SLATE,color:opts.roof??0xc05a38,roughness:0.9});
  roofM.map=SLATE.clone(); roofM.map.repeat.set(3,2); roofM.map.needsUpdate=true;
  const slope=Math.atan2(rH,(w/2+over));
  const slabL=box(Math.hypot(w/2+over,rH)+0.12,0.24,d+over*2,roofM,0,0,0,g2);
  slabL.position.set(-(w/4+over/2),h+rH/2,0); slabL.rotation.z=slope;
  const slabR=box(Math.hypot(w/2+over,rH)+0.12,0.24,d+over*2,roofM,0,0,0,g2);
  slabR.position.set((w/4+over/2),h+rH/2,0); slabR.rotation.z=-slope;
  const shape=new THREE.Shape();
  shape.moveTo(-w/2,0); shape.lineTo(w/2,0); shape.lineTo(0,rH); shape.lineTo(-w/2,0);
  const gableGeo=new THREE.ShapeGeometry(shape);
  for(const sgn of [1,-1]){
    const m2=new THREE.Mesh(gableGeo,wallM);
    m2.position.set(0,h,sgn*(d/2+0.01)); if(sgn<0) m2.rotation.y=Math.PI;
    m2.castShadow=true; g2.add(m2);
  }
  box(w+0.3,0.16,0.3,MAT.woodDark,0,h+0.06,d/2+0.1,g2);
  box(0.7,1.6,0.7,MAT.stoneDark,w*0.26,h+rH*0.75,0,g2);
  const dz=d/2+0.04;
  const doorX=opts.doorX??-w*0.24;
  const doorCol=opts.door??0x7a3a28;
  box(1.0,2.0,0.14,M(doorCol,{roughness:0.7}),doorX,1.0,dz,g2);
  box(1.24,0.16,0.22,MAT.stone,doorX,2.08,dz,g2);
  // awning over the door
  if(opts.awning){
    const aw=box(1.7,0.1,0.9,M(opts.awning,{roughness:0.9}),doorX,2.45,dz+0.42,g2);
    aw.rotation.x=-0.28;
    box(0.06,0.5,0.06,MAT.woodDark,doorX-0.7,2.2,dz+0.72,g2);
    box(0.06,0.5,0.06,MAT.woodDark,doorX+0.7,2.2,dz+0.72,g2);
  }
  const lit=opts.lit!==false;
  const winM=lit?lampMat(0xffd9a0,0.35):new THREE.MeshStandardMaterial({color:0x2a3440,roughness:0.35,metalness:0.4});
  if(lit) winMats.push(winM);
  const shCol=opts.shutter??0x2f6b6a;
  const addWin=(wx,wy,wz,ww=0.9,wh=1.05)=>{
    box(ww,wh,0.1,winM,wx,wy,wz,g2);
    box(ww+0.16,0.14,0.16,MAT.stone,wx,wy+wh/2+0.08,wz,g2);
    box(ww+0.16,0.14,0.16,MAT.stone,wx,wy-wh/2-0.08,wz,g2);
    box(0.07,wh,0.14,MAT.woodDark,wx,wy,wz+0.02,g2);
    box(ww,0.06,0.14,MAT.woodDark,wx,wy,wz+0.02,g2);
    const sm=M(shCol,{roughness:0.8});
    const s1=box(ww*0.52,wh*1.02,0.07,sm,wx-ww*0.78,wy,wz+0.08,g2); s1.rotation.y=0.35;
    const s2=box(ww*0.52,wh*1.02,0.07,sm,wx+ww*0.78,wy,wz+0.08,g2); s2.rotation.y=-0.35;
    // window box with flowers
    box(ww*1.1,0.22,0.3,M(0x6a4a34,{roughness:0.9}),wx,wy-wh/2-0.22,wz+0.16,g2);
    for(let i=0;i<4;i++){
      const fm=M([0xd0403a,0xe07a9a,0xe8c84a][i%3],{roughness:0.9});
      const s=new THREE.Mesh(new THREE.SphereGeometry(0.11,7,6),fm);
      s.position.set(wx-0.32+i*0.22, wy-wh/2-0.10, wz+0.18); g2.add(s);
    }
  };
  const floors=h>8?3:2;
  for(let fi=0;fi<floors;fi++){
    const fy=h*(0.30+fi*0.26);
    if(fi===0 && opts.awning) continue;
    addWin(w*0.24,fy,dz);
    if(d>5) addWin(-w*0.22,fy+0.1,dz);
  }
  for(const sx of [-1,1]) for(let k=0;k<Math.max(1,Math.round(d/4));k++){
    const wz=(k+0.5)*(d/Math.max(1,Math.round(d/4)))-d/2;
    box(0.1,1.05,0.9,winM,sx*(w/2+0.03),h*0.6,wz,g2);
  }
  if(opts.lamp){
    const lg=new THREE.Group(); lg.position.set(doorX,2.7,dz+0.2); g2.add(lg);
    box(0.16,0.5,0.16,MAT.iron,0,0,0,lg);
    box(0.26,0.3,0.26,lampMat(0xffd9a0,0.9),0,0.34,0,lg);
  }
  return g2;
}
// west row (facing the square, +x)
cottage(-24,10,9,8,11,{color:0xf2e6ce,ry:Math.PI/2,doorX:-1.4,shutter:0x2f6b6a,roof:0xbb5a36,awning:0xa83a30});
cottage(-24,24,10,9,12,{color:0xe8d6b8,ry:Math.PI/2,doorX:1.2,shutter:0x3a5a8a,roof:0xc4603a});
cottage(-24,38,9,8,10.5,{color:0xf4ead6,ry:Math.PI/2,doorX:-1.0,shutter:0x6a7a3a,roof:0xb0532f,awning:0x2f6b6a});
// east row
cottage(24,10,9,8,11,{color:0xf0e2c8,ry:-Math.PI/2,doorX:1.4,shutter:0x8a4a5a,roof:0xbb5a36,awning:0xd8a03a});
cottage(24,24,10,9,12.5,{color:0xe6d8bc,ry:-Math.PI/2,doorX:-1.2,shutter:0x2f6b6a,roof:0xc4603a});
cottage(24,38,9,8,10.5,{color:0xf6ecd8,ry:-Math.PI/2,doorX:1.0,shutter:0x3a5a8a,roof:0xb0532f});
// south row (facing the square, -z)
cottage(-10,44,12,9,11.5,{color:0xf4e8d0,ry:Math.PI,doorX:0,shutter:0x6a7a3a,roof:0xbb5a36,awning:0x8a3a2a});
cottage(6,46,11,9,12,{color:0xeadcc0,ry:Math.PI,doorX:-1.2,shutter:0x2f6b6a,roof:0xc4603a});
cottage(22,45,10,8,10.5,{color:0xf2e6cc,ry:Math.PI,doorX:1.2,shutter:0x8a4a5a,roof:0xb0532f});

// ---- the square: well, stalls, bunting, flowers
const square=new THREE.Group(); world.add(square);
const wellM=new THREE.MeshStandardMaterial({map:STONE.clone(),color:0xd8d0c0,roughness:0.9});
wellM.map.repeat.set(3,1); wellM.map.needsUpdate=true;
const well=new THREE.Group(); well.position.set(1,2.4,22); square.add(well);
cyl(2.0,2.1,1.5,16,wellM,0,0.75,0,well);
cyl(1.75,1.75,0.2,16,new THREE.MeshStandardMaterial({color:0x101820,roughness:0.4}),0,1.45,0,well);
cyl(2.15,2.2,0.18,16,MAT.stoneDark,0,1.55,0,well);
for(const sx of [-1,1]) box(0.22,3.2,0.22,MAT.woodDark,sx*1.5,3.1,0,well);
box(3.4,0.2,0.22,MAT.woodDark,0,4.6,0,well);
const wroofL=box(2.2,0.12,1.3,M(0xb85a34,{roughness:0.9}),-0.55,4.95,0,well); wroofL.rotation.z=0.5;
const wroofR=box(2.2,0.12,1.3,M(0xb85a34,{roughness:0.9}),0.55,4.95,0,well); wroofR.rotation.z=-0.5;
cyl(0.09,0.09,1.4,8,MAT.woodDark,0,4.35,0,well).rotation.z=Math.PI/2;
cyl(0.02,0.02,1.6,6,MAT.rope,0,3.6,0,well);
cyl(0.22,0.26,0.32,10,MAT.woodDark,0,2.9,0,well);
// stalls with striped awnings
function stall(x,z,ry,c1,c2){
  const g2=new THREE.Group(); g2.position.set(x,2.4,z); g2.rotation.y=ry; square.add(g2);
  box(3.2,0.9,1.6,MAT.wood,0,0.95,0,g2);
  for(const sx of [-1.35,1.35]) for(const sz of [-0.6,0.6]) box(0.12,2.3,0.12,MAT.woodDark,sx,1.15,sz,g2);
  for(let i=0;i<7;i++){
    const a2=box(0.47,0.09,2.3,M(i%2?c1:c2,{roughness:0.9,side:THREE.DoubleSide}),-1.4+i*0.47,2.42,0,g2);
    a2.rotation.x=-0.16;
  }
  box(3.2,0.08,0.12,MAT.woodDark,0,2.55,-0.85,g2);
  const goods=[[0xd0402a,0.30],[0xe0b040,0.26],[0x6a9a3a,0.22],[0xc85a7a,0.24]];
  for(let i=0;i<8;i++){
    const gd=goods[i%4];
    const b2=new THREE.Mesh(new THREE.SphereGeometry(gd[1],8,6),M(gd[0],{roughness:0.85}));
    b2.position.set(-1.2+ (i%4)*0.62, 1.42+Math.floor(i/4)*0.02, -0.25+Math.floor(i/4)*0.5); g2.add(b2);
  }
  box(0.5,0.5,0.4,MAT.woodDark,0,1.7,0.3,g2);
  return g2;
}
stall(-9,12,0.10,0xf0e0c0,0xc0402a);
stall(11,14,-0.12,0xf0e0c0,0x2f6b6a);
stall(-13,30,0.22,0xf0e0c0,0xd8a03a);
stall(13,32,-0.18,0xf0e0c0,0x3a5a8a);
// bunting across the square, on real ropes
const bunting=new THREE.Group(); square.add(bunting);
{
  const cols=[0xd94f3a,0xe8b64a,0x3f8a6a,0xf0e8d8,0x4a6a9a,0xc85a7a];
  const lines=[[-19,8,19,8,8.2],[-19,9,19,30,8.8],[-18,34,18,14,8.4],[-16,7,16,38,8.0]];
  let li=0;
  for(const [x0,z0,x1,z1,y] of lines){
    const pts=[];
    for(let i=0;i<=10;i++){
      const u=i/10;
      pts.push(new THREE.Vector3(lerp(x0,x1,u), y-Math.sin(u*Math.PI)*1.1, lerp(z0,z1,u)));
    }
    const curve=new THREE.CatmullRomCurve3(pts);
    const rope=new THREE.Mesh(new THREE.TubeGeometry(curve,24,0.035,5,false),MAT.rope);
    bunting.add(rope);
    const n=22;
    for(let i=0;i<n;i++){
      const u=(i+0.5)/n;
      const p2=curve.getPoint(u);
      const f=new THREE.Mesh(new THREE.ConeGeometry(0.24,0.5,3),M(cols[(i+li)%cols.length],{roughness:0.9,side:THREE.DoubleSide}));
      f.position.set(p2.x,p2.y-0.24,p2.z);
      f.rotation.x=Math.PI; f.rotation.y=0.4;
      f.userData.phase=i*0.6+li; bunting.add(f);
    }
    li++;
  }
}
// flower barrels + laundry
for(const [bx,bz] of [[-6,7],[6,7],[-17,20],[17,20],[-6,38],[6,38]]){
  const b2=barrel(bx,bz,0.9);
  for(let i=0;i<5;i++){
    const s=new THREE.Mesh(new THREE.SphereGeometry(0.16,7,6),M([0xd0403a,0xe07a9a,0xe8c84a,0xf0e8d8][i%4],{roughness:0.9}));
    s.position.set((i%3-1)*0.22,1.05+(i%2)*0.12,(i%2-0.5)*0.2); b2.add(s);
  }
}
// ---- bell tower
const tower=new THREE.Group(); tower.position.set(-14,2.4,18); ground.add(tower);
const TW=6.8, TH=21;
const towerMat=new THREE.MeshStandardMaterial({map:STONE.clone(),color:0xf6f0e0,roughness:0.92});
towerMat.map.repeat.set(2,6); towerMat.map.needsUpdate=true;
box(TW,TH,TW,towerMat,0,TH/2,0,tower);
for(let i=0;i<4;i++){
  const y=4.2+i*4.6;
  box(TW+0.22,0.26,TW+0.22,M(0xd8ccb4,{roughness:0.92}),0,y,0,tower);
}
box(TW+1.4,0.6,TW+1.4,MAT.stone,0,0.3,0,tower);
const doorM=M(0x5a3a26,{roughness:0.75});
box(2.0,3.2,0.3,doorM,0,1.6,TW/2+0.06,tower);
const arch=new THREE.Mesh(new THREE.CylinderGeometry(1.0,1.0,0.3,16,1,false,0,Math.PI),doorM);
arch.rotation.set(Math.PI/2,0,0); arch.position.set(0,3.2,TW/2+0.06); arch.castShadow=true; tower.add(arch);
box(2.5,0.24,0.55,MAT.stone,0,3.95,TW/2+0.1,tower);
for(let i=0;i<3;i++){
  const wy=6+i*4.4;
  box(0.9,1.8,0.26,new THREE.MeshStandardMaterial({color:0x1a2430,roughness:0.4}),0.9,wy,TW/2+0.05,tower);
  box(1.1,0.16,0.3,MAT.stone,0.9,wy+0.98,TW/2+0.06,tower);
}
// a clock face above the door
const clockTex=cvTex(256,256,(g,w,h)=>{
  g.clearRect(0,0,w,h);
  g.fillStyle='#f4ecd8'; g.beginPath(); g.arc(128,128,118,0,7); g.fill();
  g.strokeStyle='#2a2a2e'; g.lineWidth=10; g.beginPath(); g.arc(128,128,118,0,7); g.stroke();
  for(let i=0;i<12;i++){ const a=i/12*Math.PI*2; g.lineWidth=6; g.beginPath(); g.moveTo(128+Math.sin(a)*96,128-Math.cos(a)*96); g.lineTo(128+Math.sin(a)*108,128-Math.cos(a)*108); g.stroke(); }
  g.lineWidth=12; g.beginPath(); g.moveTo(128,128); g.lineTo(128+Math.sin(-0.5)*62,128-Math.cos(-0.5)*62); g.stroke();
  g.lineWidth=9; g.beginPath(); g.moveTo(128,128); g.lineTo(128+Math.sin(2.6)*84,128-Math.cos(2.6)*84); g.stroke();
});
const clockFace=new THREE.Mesh(new THREE.CircleGeometry(1.0,24),new THREE.MeshBasicMaterial({map:clockTex,transparent:true}));
clockFace.position.set(0,9.2,TW/2+0.06); tower.add(clockFace);
const belY=TH;
for(const sx of [-1,1]) for(const sz of [-1,1]){
  box(1.3,5.0,1.3,M(0xe0d6c0,{roughness:0.9}),sx*(TW/2-0.72),belY+2.5,sz*(TW/2-0.72),tower);
}
box(TW,0.5,TW,MAT.stone,0,belY+0.25,0,tower);
box(TW+0.6,0.45,TW+0.6,M(0xd8ccb4,{roughness:0.9}),0,belY+5.1,0,tower);
const roofM2=new THREE.MeshStandardMaterial({map:SLATE.clone(),color:0xb85a34,roughness:0.9});
roofM2.map.repeat.set(3,2); roofM2.map.needsUpdate=true;
const roof=new THREE.Mesh(new THREE.ConeGeometry(TW*0.9,3.6,4),roofM2);
roof.rotation.y=Math.PI/4; roof.position.y=belY+7.0; roof.castShadow=true; tower.add(roof);
const ball=new THREE.Mesh(new THREE.SphereGeometry(0.3,10,8),MAT.bronze); ball.position.y=belY+9.0; tower.add(ball);
const bellProfile=[];
for(let i=0;i<=18;i++){
  const u=i/18;
  const r=0.28+1.35*Math.pow(u,0.62);
  bellProfile.push(new THREE.Vector2(r,1.9-u*2.2));
}
const bellGeo=new THREE.LatheGeometry(bellProfile,28);
const bell=new THREE.Mesh(bellGeo,MAT.bronze);
bell.castShadow=true;
const bellPivot=new THREE.Group(); bellPivot.position.set(0,belY+4.5,0); tower.add(bellPivot);
bellPivot.add(bell); bell.position.set(0,-2.2,0);
box(3.0,0.34,0.44,MAT.woodDark,0,belY+4.6,0,tower);
cyl(0.1,0.1,0.9,8,MAT.bronzeDark,0,-4.3,0,bellPivot);
tower.userData={bell:bellPivot,bellMesh:bell,roof};

// ---- boats
function boat(x,z,s=1,ry=0,hull=0x2a4a6a){
  const g2=new THREE.Group(); g2.position.set(x,0,z); g2.rotation.y=ry; g2.scale.setScalar(s); world.add(g2);
  const sh=new THREE.Shape();
  sh.moveTo(-2.6,0.9); sh.lineTo(-2.3,0.05); sh.lineTo(1.5,0.0); sh.lineTo(2.5,0.75); sh.lineTo(2.2,0.95); sh.lineTo(-2.6,0.95);
  const hullGeo=new THREE.ExtrudeGeometry(sh,{depth:1.5,bevelEnabled:false});
  hullGeo.translate(0,0,-0.75);
  const hm=new THREE.Mesh(hullGeo,new THREE.MeshStandardMaterial({color:hull,roughness:0.6,flatShading:true}));
  hm.castShadow=true; hm.receiveShadow=true; g2.add(hm);
  box(4.6,0.16,1.7,MAT.wood,0,0.98,0,g2);
  box(1.5,0.9,1.2,M(0xf0e8d8,{roughness:0.85}),-1.1,1.5,0,g2);
  box(1.6,0.12,1.3,M(0x8a3a2a,{roughness:0.9}),-1.1,1.98,0,g2);
  cyl(0.07,0.09,3.4,6,MAT.woodDark,1.0,2.4,0,g2);
  box(0.05,2.0,1.4,new THREE.MeshStandardMaterial({color:0xf4ead2,roughness:0.95,side:THREE.DoubleSide}),1.0,2.4,0,g2);
  const lg=new THREE.Group(); lg.position.set(1.9,1.45,0); g2.add(lg);
  box(0.16,0.5,0.16,MAT.iron,0,0,0,lg);
  box(0.28,0.34,0.28,lampMat(0xffc06a,1.2),0,0.3,0,lg);
  const gl=sprite(glowTex(255,180,110),0xffb877,2.2,lg,0.5); gl.position.y=0.3;
  g2.userData={lantern:lg,glow:gl};
  return g2;
}
const boats=[boat(-8,-11,1.0,0.25,0x2a4a6a),boat(8,-17,0.9,-0.4,0x8a3a2a),boat(19,-26,1.05,0.12,0x2f6b5a),boat(-20,-21,0.95,0.5,0x3a5a8a),boat(2,-34,0.85,-0.2,0x2a4a6a)];
const glints=[];
boats.forEach(b=>{
  const s=sprite(glowTex(255,170,95),0xffb070,5.0,world,0.18);
  s.scale.set(1.6,9,1);
  s.position.set(b.position.x+1.9*b.scale.x,0.25,b.position.z+2.6);
  glints.push(s);
});

// ---- lighthouse
const lh=new THREE.Group(); lh.position.set(78,0,-96); world.add(lh);
cyl(2.0,3.0,26,12,M(0xf0e8d8,{roughness:0.9}),0,13,0,lh);
cyl(2.06,2.2,3.0,12,M(0xb03a30,{roughness:0.9}),0,20,0,lh);
box(3.2,0.4,3.2,MAT.iron,0,26.1,0,lh);
box(1.6,1.4,1.6,lampMat(0xfff0c0,2.0),0,27.1,0,lh);
const lhGlow=sprite(glowTex(255,240,190),0xfff2cc,16,lh,0.25); lhGlow.position.y=27.1;

// ---- distant headland
const head=new THREE.Mesh(new THREE.BoxGeometry(120,26,60),M(0x4a5a52,{roughness:1}));
head.position.set(-120,4,-160); head.rotation.y=0.2; world.add(head);
const head2=new THREE.Mesh(new THREE.BoxGeometry(90,18,50),M(0x3a4a44,{roughness:1}));
head2.position.set(160,3,-200); head2.rotation.y=-0.3; world.add(head2);

// ---- gulls
const gulls=[];
function gull(){
  const g2=new THREE.Group();
  const m2=M(0xf4f4f0,{roughness:0.9});
  box(0.5,0.16,0.16,m2,0,0,0,g2);
  const wl=box(0.9,0.05,0.28,m2,-0.5,0,0,g2); const wr=box(0.9,0.05,0.28,m2,0.5,0,0,g2);
  g2.userData={wl,wr}; g2.scale.setScalar(0.7); world.add(g2); gulls.push(g2); return g2;
}
const gull1=gull(), gull2=gull(), gull3=gull();

// ---- street lamps
const lamps=[];
function streetLamp(x,z){
  const g2=new THREE.Group(); g2.position.set(x,2.4,z); ground.add(g2);
  cyl(0.09,0.13,4.6,8,MAT.iron,0,2.3,0,g2);
  box(0.5,0.1,0.5,MAT.iron,0,4.6,0,g2);
  const bulb=box(0.36,0.5,0.36,lampMat(0xffd9a0,0.6),0,4.9,0,g2);
  const gl=sprite(glowTex(255,190,120),0xffc080,4.4,g2,0.22); gl.position.y=4.9;
  const pl=new THREE.PointLight(0xffb070,6,16,2); pl.position.set(0,4.8,0); g2.add(pl);
  g2.userData={lamp:true,glow:gl,light:pl,bulb};
  lamps.push(g2); return g2;
}
streetLamp(-7,9); streetLamp(8,9); streetLamp(-17,28); streetLamp(18,28);
const towerLamp=new THREE.PointLight(0xffb070,4,12,2); towerLamp.position.set(-14,6.2,23.2); world.add(towerLamp);
// ================================================================ INTERIORS
const TOWER_IN_POS=V(400,0,0);
const COT_POS=V(800,0,0);

// ---- inside the bell tower
const towerIn=new THREE.Group(); towerIn.position.copy(TOWER_IN_POS); scene.add(towerIn);
{
  const wallMatIn=new THREE.MeshStandardMaterial({map:STONE,color:0x8d99a6,roughness:0.95,side:THREE.BackSide});
  wallMatIn.map=STONE.clone(); wallMatIn.map.repeat.set(6,4); wallMatIn.map.needsUpdate=true;
  const wall=new THREE.Mesh(new THREE.CylinderGeometry(4.6,4.6,9.2,28,1,true),wallMatIn);
  wall.position.y=4.6; wall.receiveShadow=true; towerIn.add(wall);
  const floorM=new THREE.MeshStandardMaterial({map:STONE,color:0x6f7a86,roughness:0.95});
  floorM.map=STONE.clone(); floorM.map.repeat.set(4,4); floorM.map.needsUpdate=true;
  const fl=new THREE.Mesh(new THREE.CircleGeometry(4.6,28),floorM);
  fl.rotation.x=-Math.PI/2; fl.position.y=0.01; fl.receiveShadow=true; towerIn.add(fl);
  const ceil=new THREE.Mesh(new THREE.CircleGeometry(4.6,28),M(0x1a1e24));
  ceil.rotation.x=Math.PI/2; ceil.position.y=9.1; towerIn.add(ceil);
  // window: a lit rectangle in the wall with a stone frame
  const winTex=cvTex(256,384,(g,w,h)=>{
    const lg=g.createLinearGradient(0,0,0,h);
    lg.addColorStop(0,'#1b2a4a'); lg.addColorStop(0.45,'#3c4a72'); lg.addColorStop(0.62,'#8a6a72');
    lg.addColorStop(0.72,'#26364a'); lg.addColorStop(1,'#0e1a24');
    g.fillStyle=lg; g.fillRect(0,0,w,h);
    for(let i=0;i<9;i++){ g.fillStyle='rgba(255,190,140,'+(0.10+i*0.012)+')'; g.fillRect(0,h*0.66+i*4,w,2); }
  });
  const win=new THREE.Mesh(new THREE.PlaneGeometry(1.5,2.3),new THREE.MeshBasicMaterial({map:winTex}));
  win.position.set(0,5.2,-4.42); towerIn.add(win);
  box(1.9,0.3,0.4,MAT.stoneDark,0,6.5,-4.35,towerIn);
  box(1.9,0.3,0.4,MAT.stoneDark,0,3.9,-4.35,towerIn);
  box(0.3,2.9,0.4,MAT.stoneDark,-0.85,5.2,-4.35,towerIn);
  box(0.3,2.9,0.4,MAT.stoneDark,0.85,5.2,-4.35,towerIn);
  box(0.12,2.3,0.12,MAT.iron,0,5.2,-4.3,towerIn);
  box(1.5,0.12,0.12,MAT.iron,0,5.2,-4.3,towerIn);
  // bell above
  const b2=new THREE.Mesh(new THREE.LatheGeometry(bellProfile.map(p=>new THREE.Vector2(p.x*1.05,p.y)),32),MAT.bronze);
  b2.position.set(0,7.0,0); b2.castShadow=true; towerIn.add(b2);
  const yoke=box(3.6,0.4,0.5,MAT.woodDark,0,8.6,0,towerIn);
  box(0.35,1.2,0.35,MAT.iron,-1.7,8.0,0,towerIn);
  box(0.35,1.2,0.35,MAT.iron,1.7,8.0,0,towerIn);
  cyl(0.12,0.12,1.0,8,MAT.bronzeDark,0,5.35,0,towerIn);
  // beams
  for(let i=0;i<4;i++){
    const bm=box(8.4,0.34,0.34,MAT.woodDark,0,8.2-i*0.1,0,towerIn);
    bm.rotation.y=i*Math.PI/2;
  }
  // the rope, hanging from the bell through the floor
  const rope=new THREE.Mesh(new THREE.CylinderGeometry(0.055,0.055,6.2,8),MAT.rope);
  rope.position.set(0,3.3,0); rope.castShadow=true; towerIn.add(rope);
  const ropeTail=new THREE.Mesh(new THREE.CylinderGeometry(0.075,0.075,0.9,8),MAT.rope);
  ropeTail.position.set(0,0.5,0); towerIn.add(ropeTail);
  // hatch in the floor
  box(1.2,0.08,1.2,M(0x14181e),0,0.03,0,towerIn);
  // ladder up the wall
  const ladder=new THREE.Group(); ladder.position.set(3.1,0,-1.6); ladder.rotation.y=-0.5; towerIn.add(ladder);
  box(0.14,6.6,0.14,MAT.woodDark,-0.35,3.3,0,ladder);
  box(0.14,6.6,0.14,MAT.woodDark,0.35,3.3,0,ladder);
  for(let i=0;i<9;i++) box(0.8,0.09,0.12,MAT.woodDark,0,0.6+i*0.72,0,ladder);
  // wall lantern
  const lampG=new THREE.Group(); lampG.position.set(-2.6,3.0,-3.4); towerIn.add(lampG);
  box(0.2,0.5,0.2,MAT.iron,0,0,0,lampG);
  box(0.34,0.42,0.34,lampMat(0xffb060,4.0),0,0.38,0,lampG);
  const lglow=sprite(glowTex(255,175,105),0xffb877,3.0,lampG,0.6); lglow.position.y=0.38;
  const tlamp=new THREE.PointLight(0xffa055,16,14,2); tlamp.position.set(-2.6,3.4,-3.4); towerIn.add(tlamp);
  // dust motes
  const dustN=260, dg=new THREE.BufferGeometry(), dp=new Float32Array(dustN*3);
  const R=seeded(5);
  for(let i=0;i<dustN;i++){ dp[i*3]=(R()-0.5)*7; dp[i*3+1]=R()*7; dp[i*3+2]=(R()-0.5)*7; }
  dg.setAttribute('position',new THREE.BufferAttribute(dp,3));
  const dust=new THREE.Points(dg,new THREE.PointsMaterial({color:0xffe0b0,size:0.045,transparent:true,opacity:0.5,depthWrite:false}));
  towerIn.add(dust);
  towerIn.userData={rope,dust,win,lamps:[tlamp],bellMesh:b2};
}

// ---- grandfather's cottage, inside
const cottageIn=new THREE.Group(); cottageIn.position.copy(COT_POS); scene.add(cottageIn);
{
  const wm=new THREE.MeshStandardMaterial({map:PLASTER.clone(),color:0xd8cbb2,roughness:0.95});
  wm.map.repeat.set(3,2); wm.map.needsUpdate=true;
  box(7.4,3.4,0.2,wm,0,1.7,3.0,cottageIn);
  box(0.2,3.4,6.2,wm,-3.6,1.7,0,cottageIn);
  box(0.2,3.4,6.2,wm,3.6,1.7,0,cottageIn);
  box(7.4,3.4,0.2,wm,0,1.7,-3.0,cottageIn);
  const fm=new THREE.MeshStandardMaterial({map:WOOD.clone(),color:0x8a6238,roughness:0.9});
  fm.map.repeat.set(4,3); fm.map.needsUpdate=true;
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(7.2,6.0),fm);
  floor.rotation.x=-Math.PI/2; floor.position.y=0.02; floor.receiveShadow=true; cottageIn.add(floor);
  box(7.4,0.2,6.2,MAT.woodDark,0,3.35,0,cottageIn);
  // window (sea beyond)
  const seaWin=cvTex(256,256,(g,w,h)=>{
    const lg=g.createLinearGradient(0,0,0,h);
    lg.addColorStop(0,'#20283f'); lg.addColorStop(0.5,'#4a4a66'); lg.addColorStop(0.58,'#2a3446'); lg.addColorStop(1,'#101820');
    g.fillStyle=lg; g.fillRect(0,0,w,h);
    for(let i=0;i<16;i++){ g.fillStyle='rgba(190,200,230,'+(0.05+(i%4)*0.03)+')'; g.fillRect(0,h*0.58+i*5,w,2); }
    const rg=g.createRadialGradient(170,120,0,170,120,60);
    rg.addColorStop(0,'rgba(255,220,180,0.55)'); rg.addColorStop(1,'rgba(255,200,150,0)');
    g.fillStyle=rg; g.fillRect(0,0,w,h);
  });
  const win=new THREE.Mesh(new THREE.PlaneGeometry(2.6,1.7),new THREE.MeshBasicMaterial({map:seaWin}));
  win.position.set(0.4,1.95,-2.92); cottageIn.add(win);
  box(3.0,0.18,0.3,MAT.woodDark,0.4,2.85,-2.88,cottageIn);
  box(3.0,0.18,0.3,MAT.woodDark,0.4,1.05,-2.88,cottageIn);
  box(0.18,1.9,0.3,MAT.woodDark,-0.95,1.95,-2.88,cottageIn);
  box(0.18,1.9,0.3,MAT.woodDark,1.75,1.95,-2.88,cottageIn);
  box(0.08,1.7,0.1,MAT.woodDark,0.4,1.95,-2.86,cottageIn);
  // armchair facing the window
  const ch=new THREE.Group(); ch.position.set(0.4,0,0.2); ch.rotation.y=Math.PI; cottageIn.add(ch);
  box(1.2,0.45,1.1,M(0x5c3b32,{roughness:0.9}),0,0.42,0,ch);
  box(1.2,1.1,0.22,M(0x5c3b32,{roughness:0.9}),0,0.95,-0.45,ch);
  box(0.2,0.5,1.0,M(0x4a2f28),-0.52,0.7,0,ch);
  box(0.2,0.5,1.0,M(0x4a2f28),0.52,0.7,0,ch);
  for(const sx of [-1,1]) for(const sz of [-1,1]) box(0.16,0.2,0.16,MAT.woodDark,sx*0.48,0.1,sz*0.42,ch);
  // small table + lamp
  const tb=new THREE.Group(); tb.position.set(-1.9,0,0.9); cottageIn.add(tb);
  box(1.1,0.1,1.1,MAT.wood,0,0.78,0,tb);
  for(const sx of [-1,1]) for(const sz of [-1,1]) box(0.1,0.78,0.1,MAT.woodDark,sx*0.45,0.39,sz*0.45,tb);
  cyl(0.16,0.2,0.06,10,MAT.iron,0,0.86,0,tb);
  cyl(0.09,0.09,0.3,8,MAT.iron,0,0.95,0,tb);
  box(0.3,0.34,0.3,lampMat(0xffbe78,3.6),0,1.2,0,tb);
  sprite(glowTex(255,180,110),0xffc08a,3.2,tb,0.6).position.y=1.2;
  const cotLamp=new THREE.PointLight(0xffa860,18,12,2); cotLamp.position.set(-1.9,1.3,0.9); cottageIn.add(cotLamp);
  // fireplace
  box(2.0,1.8,0.5,MAT.stoneDark,2.2,0.9,2.7,cottageIn);
  box(1.2,0.9,0.3,new THREE.MeshStandardMaterial({color:0x140c08,roughness:1}),2.2,0.55,2.55,cottageIn);
  const fire=new THREE.Mesh(new THREE.PlaneGeometry(0.9,0.6),new THREE.MeshBasicMaterial({color:0xff8a3a,transparent:true,opacity:0.9}));
  fire.position.set(2.2,0.55,2.38); cottageIn.add(fire);
  const fireGlow=sprite(glowTex(255,140,60),0xff9040,4.0,cottageIn,0.5); fireGlow.position.set(2.2,0.6,2.2);
  const fireLight=new THREE.PointLight(0xff7a30,12,9,2); fireLight.position.set(2.2,0.7,2.0); cottageIn.add(fireLight);
  // rug
  const rug=new THREE.Mesh(new THREE.PlaneGeometry(3.2,2.4),M(0x6b2f2c,{roughness:1}));
  rug.rotation.x=-Math.PI/2; rug.position.set(0.2,0.03,1.0); cottageIn.add(rug);
  // mantle bits
  box(0.3,0.4,0.2,MAT.woodDark,1.6,1.95,2.75,cottageIn);
  box(0.24,0.3,0.16,MAT.woodDark,2.7,1.9,2.75,cottageIn);
  cottageIn.userData={fire,fireGlow,fireLight,cotLamp,win};
}

// ---- rain
const rainN=2600;
const rainGeo=new THREE.BufferGeometry();
const rainPos=new Float32Array(rainN*3);
const rainSeed=seeded(77);
for(let i=0;i<rainN;i++){
  rainPos[i*3]=(rainSeed()-0.5)*90;
  rainPos[i*3+1]=rainSeed()*26;
  rainPos[i*3+2]=(rainSeed()-0.5)*90;
}
rainGeo.setAttribute('position',new THREE.BufferAttribute(rainPos,3));
const rain=new THREE.Points(rainGeo,new THREE.PointsMaterial({color:0xaec6dd,size:0.09,transparent:true,opacity:0.55,depthWrite:false}));
rain.visible=false; world.add(rain);
function updateRain(t,rate=14){
  const p=rainGeo.attributes.position, a=p.array;
  for(let i=0;i<rainN;i++){
    a[i*3+1]-=rate*0.016*(0.7+((i*37)%10)/14);
    if(a[i*3+1]<0){ a[i*3+1]=26; }
    a[i*3]+=0.012;
  }
  p.needsUpdate=true;
}

// ---- fair dressing (only in the fair shots)
const fair=new THREE.Group(); fair.visible=false; world.add(fair);
{
  // bunting between the cottages
  const flagCols=[0xd94f3a,0xe8b64a,0x3f8a6a,0xd8d2c0,0x4a6a9a];
  for(let line=0;line<3;line++){
    const y=8.6-line*0.5, z0=6.0+line*4.5;
    for(let i=0;i<26;i++){
      const x=-30+i*2.4;
      const sag=Math.sin((i/25)*Math.PI)*0.7;
      const f=new THREE.Mesh(new THREE.ConeGeometry(0.22,0.5,3),M(flagCols[i%5],{roughness:0.9,side:THREE.DoubleSide}));
      f.position.set(x,y-sag,z0); f.rotation.x=Math.PI; f.userData.phase=i*0.7; fair.add(f);
    }
  }
  // stalls
  const stall=(x,z,ry,c1,c2)=>{
    const g2=new THREE.Group(); g2.position.set(x,2.4,z); g2.rotation.y=ry; fair.add(g2);
    box(3.0,1.0,1.6,MAT.wood,0,0.5,0,g2);
    for(const sx of [-1.2,1.2]) for(const sz of [-0.6,0.6]) box(0.12,2.4,0.12,MAT.woodDark,sx,1.2,sz,g2);
    // striped awning
    for(let i=0;i<6;i++){
      const a2=box(0.5,0.08,2.2,M(i%2?c1:c2,{roughness:0.9}),-1.25+i*0.5,2.5,0,g2);
      a2.rotation.x=-0.18;
    }
    box(3.0,0.1,0.1,MAT.woodDark,0,2.62,-0.9,g2);
    // goods
    for(let i=0;i<4;i++) box(0.3,0.3,0.3,M(0xc8b070),-1.0+i*0.6,1.15,0,g2);
    return g2;
  };
  stall(-4.0,8.6,0.1,0xe0d6c0,0xc04030);
  stall(2.5,9.4,-0.08,0xe0d6c0,0x3f7a6a);
  stall(9.0,8.4,0.15,0xe0d6c0,0x4a6a9a);
  // flag poles
  for(let i=0;i<5;i++){
    const px=-16+i*8, pz=7.2;
    cyl(0.06,0.08,5.0,6,MAT.woodDark,px,2.5,pz,fair);
    const fl2=box(0.05,0.7,1.0,M(0xd94f3a,{side:THREE.DoubleSide}),px,4.6,pz+0.5,fair);
    fl2.userData.phase=i*1.3;
  }
}
// ================================================================ CAST
const CAST={};
const boy=avatar({skin:0xf2c39a,cloth:0x4b5a44,pants:0x2a2a30,hair:0x3a2418,shoe:0x1a1a1e,cap:0x2e241c,scale:0.9,expr:'neutral'});
const grandad=avatar({skin:0xd8ab86,cloth:0x2a3446,pants:0x22262e,hair:0xa8a49a,shoe:0x14161a,cap:0x24282e,beard:0xb4b0a6,scale:1.0,expr:'flat'});
const father=avatar({skin:0xe2b189,cloth:0x5a4632,pants:0x2a2620,hair:0x2a1e16,shoe:0x1a1612,cap:0x3a3026,scale:1.02,expr:'flat'});
const ringer=avatar({skin:0xe0b48c,cloth:0x23282e,pants:0x1a1c22,hair:0x2a2018,shoe:0x121216,scale:1.02,expr:'flat'});
const cast=[boy,grandad,father,ringer];
cast.forEach(a=>{a.group.visible=false;scene.add(a.group);});

// crowd: dressed villagers going about their day
const crowd=[];
{
  const R=seeded(303);
  const coats=[0x3a4450,0x4a3a34,0x2e3a34,0x50464a,0x3a3a48,0x5a4a3a,0x2a3238,0x6a5a48];
  const dresses=[0xe0c040,0xc85a7a,0x5a8ab0,0xd07a4a,0x8a6ab0,0xe0e0d0];
  const shirts=[0xe8e0d0,0xd8d8e0,0xc8d8e0,0xe0d0c0];
  const hats=[0x2a2420,0x4a3a2a,0x6a5a48,0x303030];
  for(let i=0;i<40;i++){
    const isDress=i%3===1;
    const cfg={
      skin:[0xe8bc95,0xf0c8a0,0xd8a880,0xc08a68][i%4],
      cloth:isDress?dresses[i%dresses.length]:shirts[i%shirts.length],
      pants:isDress?0x000000:coats[i%coats.length],
      hair:[0x2a1c14,0x4a2a18,0x1a1410,0x6a4a2a][i%4],
      shoe:0x1a1a1e, scale:0.9+((i*7)%5)*0.035,
      expr:'neutral'
    };
    if(isDress){ cfg.skirt=dresses[i%dresses.length]; }
    else if(i%4===0){ cfg.topHat=hats[i%hats.length]; cfg.moustache=0x2a1c14; }
    else if(i%5===2){ cfg.apron=0xf0ece0; }
    else if(i%3===0){ cfg.cap=hats[i%hats.length]; }
    const a=avatar(cfg);
    a.group.visible=false; scene.add(a.group);
    a.userData={homeX:(R()-0.5)*32, homeZ:6+R()*32, phase:R()*6.28, speed:0.55+R()*0.5, dir:R()>0.5?1:-1};
    crowd.push(a);
  }
}

// ---- the boy's bedroom
const BED_POS=V(1200,0,0);
const bedroom=new THREE.Group(); bedroom.position.copy(BED_POS); scene.add(bedroom);
{
  const wm=new THREE.MeshStandardMaterial({map:PLASTER.clone(),color:0xb9b2a4,roughness:0.95});
  wm.map.repeat.set(3,2); wm.map.needsUpdate=true;
  box(5.2,2.9,0.2,wm,0,1.45,2.2,bedroom);
  box(0.2,2.9,4.4,wm,-2.5,1.45,0,bedroom);
  box(0.2,2.9,4.4,wm,2.5,1.45,0,bedroom);
  box(5.2,2.9,0.2,wm,0,1.45,-2.2,bedroom);
  box(5.2,0.2,4.4,MAT.woodDark,0,2.85,0,bedroom);
  const fl=new THREE.Mesh(new THREE.PlaneGeometry(5.0,4.2),MAT.wood);
  fl.rotation.x=-Math.PI/2; fl.position.y=0.02; bedroom.add(fl);
  // window with rain
  const rainWin=cvTex(256,256,(g,w,h)=>{
    const lg=g.createLinearGradient(0,0,0,h);
    lg.addColorStop(0,'#0d1626'); lg.addColorStop(0.55,'#1a2638'); lg.addColorStop(1,'#080e18');
    g.fillStyle=lg; g.fillRect(0,0,w,h);
    const R2=seeded(9);
    for(let i=0;i<70;i++){
      const x=R2()*w, y=R2()*h;
      g.strokeStyle=`rgba(180,205,230,${0.10+R2()*0.22})`; g.lineWidth=1+R2()*1.6;
      g.beginPath(); g.moveTo(x,y); g.lineTo(x+3,y+12+R2()*22); g.stroke();
    }
  });
  const win=new THREE.Mesh(new THREE.PlaneGeometry(1.8,1.5),new THREE.MeshBasicMaterial({map:rainWin}));
  win.position.set(-0.4,1.75,-2.08); bedroom.add(win);
  box(2.1,0.14,0.24,MAT.woodDark,-0.4,2.55,-2.04,bedroom);
  box(2.1,0.14,0.24,MAT.woodDark,-0.4,0.95,-2.04,bedroom);
  box(0.14,1.7,0.24,MAT.woodDark,-1.4,1.75,-2.04,bedroom);
  box(0.14,1.7,0.24,MAT.woodDark,0.6,1.75,-2.04,bedroom);
  // bed
  const bed=new THREE.Group(); bed.position.set(0.9,0,0.5); bedroom.add(bed);
  box(1.5,0.35,2.4,MAT.woodDark,0,0.42,0,bed);
  box(1.42,0.24,2.3,M(0xd8d2c4,{roughness:0.95}),0,0.66,0,bed);
  box(1.46,0.22,1.5,M(0x4a5a6a,{roughness:0.95}),0,0.80,0.35,bed);
  box(1.0,0.18,0.5,M(0xe8e2d4,{roughness:0.95}),0,0.78,-0.9,bed);
  box(1.5,0.9,0.14,MAT.woodDark,0,0.9,-1.2,bed);
  // nightstand + candle
  box(0.7,0.6,0.7,MAT.wood,-1.0,0.3,-0.6,bedroom);
  cyl(0.07,0.07,0.3,8,M(0xe8e0cc),-1.0,0.75,-0.6,bedroom);
  const flame=new THREE.Mesh(new THREE.ConeGeometry(0.05,0.14,6),new THREE.MeshBasicMaterial({color:0xffc070}));
  flame.position.set(-1.0,0.97,-0.6); bedroom.add(flame);
  const cg=sprite(glowTex(255,170,90),0xffb070,1.6,bedroom,0.5); cg.position.set(-1.0,0.98,-0.6);
  const cl=new THREE.PointLight(0xff9a50,6,7,2); cl.position.set(-1.0,1.0,-0.5); bedroom.add(cl);
  // chair with clothes
  box(0.8,0.1,0.8,MAT.woodDark,1.9,0.45,-1.3,bedroom);
  box(0.8,0.9,0.1,MAT.woodDark,1.9,0.9,-1.65,bedroom);
  box(0.6,0.4,0.5,M(0x3a4a3a),1.9,0.7,-1.35,bedroom);
  bedroom.userData={flame,cg,cl,win};
}

// ================================================================ LIGHT RIG
const hemi=new THREE.HemisphereLight(0x4a6a90,0x1a1c20,0.55); scene.add(hemi);
const keyL=new THREE.DirectionalLight(0xbcd2ff,1.2); keyL.castShadow=true;
keyL.shadow.mapSize.set(2048,2048);
keyL.shadow.camera.left=-42; keyL.shadow.camera.right=42;
keyL.shadow.camera.top=42; keyL.shadow.camera.bottom=-42;
keyL.shadow.camera.near=1; keyL.shadow.camera.far=140;
keyL.shadow.bias=-0.0009; keyL.shadow.normalBias=0.03;
scene.add(keyL); scene.add(keyL.target);
const rimL=new THREE.DirectionalLight(0xff9a55,1.0); scene.add(rimL);
const fillL=new THREE.DirectionalLight(0x4a7a9a,0.4); scene.add(fillL);
const faceL=new THREE.DirectionalLight(0xffe8d0,0.0); scene.add(faceL);
const faceKeyL=new THREE.PointLight(0xfff4e6,0,5,2); scene.add(faceKeyL);

function setCam(p,l,fov=40,roll=0){
  cam.position.copy(p); cam.up.set(Math.sin(roll),Math.cos(roll),0);
  cam.lookAt(l); cam.fov=fov; cam.updateProjectionMatrix();
}
const cam=new THREE.PerspectiveCamera(40,W/H,0.1,900);
scene.add(cam);
function shake(t,amp=0.004){
  cam.position.x+=Math.sin(t*23.7)*amp;
  cam.position.y+=Math.cos(t*19.3)*amp*0.8;
}

function setSky(kind){ skyMat.map=SKY[kind]; skyMat.needsUpdate=true; }
function setFog(color,dens){ scene.fog.color.setHex(color); scene.fog.density=dens; }
function lightsOff(){
  keyL.intensity=0; rimL.intensity=0; fillL.intensity=0; faceL.intensity=0; faceKeyL.intensity=0;
  hemi.intensity=0.35;
}
function showOnly(list){ cast.forEach(a=>a.group.visible=false); (list||[]).forEach(a=>a.group.visible=true); }
function hideCrowd(){ crowd.forEach(c=>c.group.visible=false); }
function placeCrowd(visible,opts={}){
  if(!visible){ hideCrowd(); return; }
  const spread=opts.spread??1;
  crowd.forEach((c,i)=>{
    c.group.visible=true;
    const x=(opts.x??0)+c.userData.homeX*spread;
    const z=(opts.z??4.0)+c.userData.homeZ*0.5;
    c.group.position.set(x,2.4,z);
    c.group.rotation.y=(opts.ry??Math.PI)+Math.sin(c.userData.phase)*0.5;
    c.userData.baseY=2.4;
  });
}

function dayRig(){
  setSky('day'); setFog(0xa8c8e0,0.0038);
  hemi.color.setHex(0x9fc8f0); hemi.groundColor.setHex(0xa08a68); hemi.intensity=0.62;
  keyL.color.setHex(0xfff0d0); keyL.intensity=3.6; keyL.position.set(30,46,-36); keyL.target.position.set(-2,4,20);
  rimL.color.setHex(0xffc89a); rimL.intensity=0.55; rimL.position.set(28,22,40);
  fillL.color.setHex(0xb0cce8); fillL.intensity=0.35; fillL.position.set(20,12,30);
}
function goldenRig(){
  setSky('dawn'); setFog(0xd8c0a8,0.008);
  hemi.color.setHex(0xd8c8b0); hemi.groundColor.setHex(0x8a7050); hemi.intensity=0.8;
  keyL.color.setHex(0xffd0a0); keyL.intensity=2.2; keyL.position.set(-40,20,-30); keyL.target.position.set(0,3,10);
  rimL.color.setHex(0xffb070); rimL.intensity=0.8; rimL.position.set(30,10,-20);
  fillL.color.setHex(0x9fb0c8); fillL.intensity=0.4;
}

// ================================================================ WORLD MOTION
function updateWorld(t,o={}){
  updateSea(t,o.seaAmp??1);
  // boats bob
  boats.forEach((b,i)=>{
    b.position.y=Math.sin(t*0.9+i*1.7)*0.12*(o.seaAmp??1);
    b.rotation.z=Math.sin(t*0.7+i)*0.045*(o.seaAmp??1);
    b.rotation.x=Math.sin(t*0.55+i*2.1)*0.03*(o.seaAmp??1);
  });
  // lamps flicker
  lamps.forEach((l,i)=>{
    const f=0.88+0.12*Math.sin(t*9.0+i*2.3)+0.05*Math.sin(t*27.0+i);
    if(l.userData.light) l.userData.light.intensity=14*f;
    if(l.userData.glow) l.userData.glow.material.opacity=0.62*f;
  });
  towerLamp.intensity=9+1.4*Math.sin(t*7.7);
  // gulls
  gulls.forEach((g,i)=>{
    const sp=0.16+i*0.03, ph=i*2.1;
    g.position.set(-30+mod(t*sp*10+ph*8,90), 16+i*3+Math.sin(t*0.9+i)*1.4, -12+i*6+Math.cos(t*0.5+i)*3);
    g.rotation.y=-0.4+Math.sin(t*0.4+i)*0.3;
    const f=Math.sin(t*7+i*1.4)*0.7;
    g.userData.wl.rotation.z=f; g.userData.wr.rotation.z=-f;
  });
  lhGlow.material.opacity=0.22+0.08*Math.sin(t*2.1);
  // fair flags
  fair.children.forEach((c,i)=>{ if(c.userData.phase!==undefined) c.rotation.z=Math.sin(t*2.4+c.userData.phase)*0.16; });
  // glints shimmer
  glints.forEach((g,i)=>{ g.material.opacity=0.20+0.12*Math.sin(t*2.2+i*1.3); });
  // crowd sway
  crowd.forEach((c,i)=>{
    if(!c.group.visible) return;
    c.group.position.y=(c.userData.baseY??2.4)+Math.abs(Math.sin(t*1.6+c.userData.phase))*0.02;
    c.head.rotation.y=Math.sin(t*0.6+c.userData.phase)*0.25;
    c.torso.scale.y=1+0.02*Math.sin(t*2.2+c.userData.phase);
  });
  // interiors
  towerIn.userData.dust.rotation.y=t*0.05;
  towerIn.userData.rope.rotation.z=Math.sin(t*0.8)*0.012;
  cottageIn.userData.fire.material.opacity=0.75+0.2*Math.sin(t*8.3)+0.06*Math.sin(t*21.7);
  cottageIn.userData.fireLight.intensity=11+3*Math.sin(t*7.1)+1.2*Math.sin(t*19.3);
  cottageIn.userData.fireGlow.material.opacity=0.45+0.12*Math.sin(t*6.4);
  bedroom.userData.flame.scale.y=0.9+0.2*Math.sin(t*11.0)+0.08*Math.sin(t*23.0);
  bedroom.userData.cg.material.opacity=0.45+0.1*Math.sin(t*9.0);
  bedroom.userData.cl.intensity=5.5+1.2*Math.sin(t*10.0);
  if(rain.visible) updateRain(t,o.rainRate??16);
  [boy,grandad,father,ringer].forEach(a=>{ if(a.group.visible) blink(a,t); });
}

// ---- the sound of the bell, drawn as rings in the air
const rings=[];
for(let i=0;i<3;i++){
  const r=new THREE.Mesh(new THREE.TorusGeometry(1,0.05,6,48),
    new THREE.MeshBasicMaterial({color:0xffd9a0,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));
  r.visible=false; scene.add(r); rings.push(r);
}
function bellRings(t,origin,scale=1,strength=1){
  rings.forEach((r,i)=>{
    const ph=mod(t*0.55+i*0.33,1);
    r.visible=ph<0.85;
    r.position.copy(origin);
    const s=(0.6+ph*7.5)*scale;
    r.scale.set(s,s,s);
    r.rotation.set(Math.PI/2*0.0,0,0);
    r.material.opacity=Math.max(0,(1-ph)*0.35*strength);
  });
}
// ================================================================ SHOTS A
const SH={};
function camIn(base,p,l,fov){ setCam(p.clone().add(base), l.clone().add(base), fov); }
function setVisible(w,tin,cot,bed){
  world.visible=w; towerIn.visible=tin; cottageIn.visible=cot; bedroom.visible=bed;
  rings.forEach(r=>{ if(!w) r.visible=false; });
}
function duskRig(){
  setSky('dusk'); setFog(0x2a3450,0.010);
  hemi.color.setHex(0x5a6a90); hemi.groundColor.setHex(0x2a2a30); hemi.intensity=0.65;
  keyL.color.setHex(0xbcd0ff); keyL.intensity=1.6; keyL.position.set(-26,34,34); keyL.target.position.set(0,4,10);
  rimL.color.setHex(0xff8a4a); rimL.intensity=1.6; rimL.position.set(28,10,-26);
  fillL.color.setHex(0x3f6f9a); fillL.intensity=0.5; fillL.position.set(-14,8,26);
}
function nightRig(){
  setSky('night'); setFog(0x152238,0.011);
  hemi.color.setHex(0x5a7aa8); hemi.groundColor.setHex(0x2e3644); hemi.intensity=0.95;
  keyL.color.setHex(0xa8c0f0); keyL.intensity=2.4; keyL.position.set(-20,34,26); keyL.target.position.set(0,4,10);
  rimL.color.setHex(0xffa060); rimL.intensity=2.0; rimL.position.set(24,8,-20);
  fillL.color.setHex(0x4a6a9a); fillL.intensity=1.0; fillL.position.set(-10,6,20);
}

// 1. the harbour and the square, wide
SH.harbour_wide=(t,D)=>{
  setVisible(true,false,false,false); rain.visible=false;
  placeCrowd(true,{spread:1.0});
  showOnly([]); dayRig();
  const k=smooth(clamp(t/D,0,1));
  setCam(V(20-k*2.6,13.0-k*1.2,-56+k*4), V(-2,7.0,22), 42); shake(t,0.004);
};
// 2. the tower over the roofs
SH.tower_low=(t,D)=>{
  setVisible(true,false,false,false); rain.visible=false;
  placeCrowd(true,{spread:0.9});
  showOnly([]); dayRig();
  const k=smooth(clamp(t/D,0,1));
  setCam(V(-1.0+0.8*k,3.2,-2.0-0.6*k), V(-14,14.0+1.0*k,18), 52); shake(t,0.003);
};
// 3. grandfather at the rope
SH.grandad_rope=(t,D)=>{
  setVisible(false,true,false,false); hideCrowd(); rain.visible=false;
  showOnly([grandad]); dayRig();
  const a=grandad;
  pose(a,0.10+TOWER_IN_POS.x,0.35+TOWER_IN_POS.z,Math.PI*1.0);
  setFace(a,'flat',t);
  a.armL.rotation.x=-2.35; a.armR.rotation.x=-2.35;
  a.armL.rotation.z=0.18; a.armR.rotation.z=-0.18;
  a.head.rotation.x=0.22;
  const pull=Math.sin(t*2.1)*0.06;
  a.group.position.y=pull*0.6; a.armL.rotation.x=-2.35+pull; a.armR.rotation.x=-2.35+pull;
  keyL.intensity=0.9; rimL.intensity=0.5;
  towerIn.userData.bellMesh.rotation.z=Math.sin(t*1.7)*0.10;
  camIn(TOWER_IN_POS,V(3.30,1.45,2.70), V(0.0,2.10,0.0), 46); shake(t,0.003);
};
// 4. his face
SH.grandad_face=(t,D)=>{
  setVisible(false,true,false,false); hideCrowd(); rain.visible=false;
  showOnly([grandad]); dayRig();
  const a=grandad;
  pose(a,TOWER_IN_POS.x,0.35+TOWER_IN_POS.z,0);
  setFace(a,'flat',t);
  a.head.rotation.set(0.10+0.03*Math.sin(t*1.3),0.06,0);
  a.armL.rotation.x=-2.30; a.armR.rotation.x=-2.30;
  keyL.intensity=0.5; rimL.intensity=0.4;
  faceL.intensity=0.55; faceL.position.set(0.4+TOWER_IN_POS.x,2.4,1.2+TOWER_IN_POS.z);
  faceKeyL.intensity=0.75; faceKeyL.position.set(0.18+TOWER_IN_POS.x,1.86,0.95+TOWER_IN_POS.z); faceKeyL.color.setHex(0xffe8c8);
  const k=smooth(clamp(t/D,0,1));
  camIn(TOWER_IN_POS,V(0.30-0.05*k,1.86,2.35-0.15*k), V(0,1.74,0.35), 30); shake(t,0.002);
};
// 5. the bell swinging
SH.bell_swing=(t,D)=>{
  setVisible(true,false,false,false); hideCrowd(); rain.visible=false;
  showOnly([]); dayRig();
  const k=smooth(clamp(t/D,0,1));
  tower.userData.bell.rotation.z=Math.sin(t*1.5)*0.34;
  rimL.intensity=2.2; rimL.position.set(-6,30,26); rimL.color.setHex(0xffd0a0);
  setCam(V(-12.0+0.4*k,26.3,24.6-0.5*k), V(-14,25.0,18), 46); shake(t,0.004);
  bellRings(t, V(-14,25.2,18), 0.55, 0.5);
};
// 6. a lamp going out on the water
SH.lamp_out=(t,D)=>{
  setVisible(true,false,false,false); hideCrowd(); rain.visible=false;
  showOnly([]); duskRig();
  const b=boats[0];
  const lg=b.userData.lantern;
  const k=clamp(t/(D*0.85),0,1);
  const flick=0.55+0.45*Math.abs(Math.sin(t*13.0))*Math.abs(Math.cos(t*7.3));
  const fade=1-smooth(k);
  lg.children[1].material.emissiveIntensity=4.0*fade*flick+0.2;
  b.userData.glow.material.opacity=0.8*fade*flick;
  setCam(V(-4.4,1.9,-7.0+0.5*k), V(-6.05,1.72,-11), 40); shake(t,0.003);
};
// 7. the boy on the quay
SH.boy_quay=(t,D)=>{
  setVisible(true,false,false,false); rain.visible=false;
  placeCrowd(true,{spread:0.8,z:8.0});
  showOnly([boy]); dayRig();
  const k=smooth(clamp(t/D,0,1));
  pose(boy,-3.4,9.0,Math.PI*0.78);
  setFace(boy,'neutral',t);
  boy.head.rotation.x=-0.26-0.10*k;
  boy.armL.rotation.x=0.05; boy.armR.rotation.x=-0.05;
  rimL.intensity=0.9;
  setCam(V(1.6-0.4*k,3.55,12.6-0.5*k), V(-9.0,7.4,16.5), 48); shake(t,0.004);
};
// 8. the square, the fair
SH.fair=(t,D)=>{
  setVisible(true,false,false,false); rain.visible=false;
  fair.visible=false; placeCrowd(true,{spread:1.0});
  showOnly([boy]); dayRig();
  const k=smooth(clamp(t/D,0,1));
  const bx=-8.0+k*9.0;
  pose(boy,bx,20.0,Math.PI*1.58);
  walk(boy,t*1.05,1.1,0.45);
  boy.group.position.y=2.4+Math.abs(Math.sin(t*1.05*6.28))*0.03;
  setFace(boy,'wonder',t);
  keyL.intensity=2.9;
  setCam(V(13.0-1.2*k,7.2,7.0+1.4*k), V(-5.0,5.2,25.0), 46); shake(t,0.004);
};
// 9. the tower door
SH.tower_door=(t,D)=>{
  setVisible(true,false,false,false); hideCrowd(); rain.visible=false;
  showOnly([boy]); dayRig();
  const k=smooth(clamp(t/D,0,1));
  pose(boy,-14,22.6,Math.PI);
  boy.group.position.y=2.4;
  boy.armL.rotation.x=-1.15+0.5*k; boy.armR.rotation.x=-1.15+0.5*k;
  boy.head.rotation.x=-0.10;
  setFace(boy,'worried',t);
  keyL.intensity=1.8;
  setCam(V(-10.6+0.35*k,3.9,26.0-0.6*k), V(-14,4.6,21.4), 42); shake(t,0.004);
};
// 10. climbing the ladder
SH.climb=(t,D)=>{
  setVisible(false,true,false,false); hideCrowd(); rain.visible=false;
  showOnly([boy]); dayRig();
  const k=smooth(clamp(t/D,0,1));
  boy.group.rotation.set(0,-0.5+Math.PI,0);
  boy.group.position.set(2.98+TOWER_IN_POS.x,0.5+k*1.7,-1.60+TOWER_IN_POS.z);
  const p=t*2.4;
  boy.legL.rotation.x=Math.sin(p)*0.5+0.3; boy.legR.rotation.x=-Math.sin(p)*0.5+0.3;
  boy.armL.rotation.x=-2.2+Math.sin(p)*0.4; boy.armR.rotation.x=-2.2-Math.sin(p)*0.4;
  boy.head.rotation.x=-0.35;
  setFace(boy,'worried',t);
  keyL.intensity=1.1; rimL.intensity=0.5;
  towerIn.userData.lamps.forEach(l=>l.intensity=22);
  camIn(TOWER_IN_POS,V(2.35,0.85,0.35), V(3.0,2.5+k*1.2,-1.6), 50); shake(t,0.004);
};
// 11. hands on the rope
SH.hands_rope=(t,D)=>{
  setVisible(false,true,false,false); hideCrowd(); rain.visible=false;
  showOnly([boy]); dayRig();
  pose(boy,TOWER_IN_POS.x,0.30+TOWER_IN_POS.z,0);
  boy.group.position.y=0;
  const k=clamp(t/(D*0.7),0,1);
  const pull=smooth(k);
  boy.armL.rotation.x=-2.5+pull*0.9; boy.armR.rotation.x=-2.5+pull*0.9;
  boy.head.rotation.x=0.15-pull*0.25;
  setFace(boy,pull>0.6?'grim':'worried',t);
  towerIn.userData.rope.position.y=3.3-pull*0.22;
  keyL.intensity=0.8; rimL.intensity=0.5;
  camIn(TOWER_IN_POS,V(1.75,1.40,1.55), V(0.0,1.85,0.10), 42); shake(t,0.002);
};
// 12. the sound goes out
SH.bell_sound=(t,D)=>{
  setVisible(true,false,false,false); hideCrowd(); rain.visible=false;
  showOnly([]); dayRig();
  const k=smooth(clamp(t/D,0,1));
  tower.userData.bell.rotation.z=Math.sin(t*2.0)*0.42;
  setCam(V(-6.0+k*1.2,30.0-k*1.2,34.0-k*2.0), V(-14,24.0,18), 46); shake(t,0.006);
  bellRings(t, V(-14,25.2,18), 1.15, 1.0);
};
// 13. the square answers (overhead)
SH.village_answer=(t,D)=>{
  setVisible(true,false,false,false); rain.visible=false;
  placeCrowd(true,{spread:1.0});
  showOnly([]); dayRig();
  tower.userData.bell.rotation.z=Math.sin(t*1.8)*0.30;
  const k=smooth(clamp(t/D,0,1));
  setCam(V(-14,35.0,11.0), V(-1,2.4,25.0), 62-k*2); shake(t,0.004);
};
// ================================================================ SHOTS B
// 14. the harbour, flat calm
SH.boats_calm=(t,D)=>{
  setVisible(true,false,false,false); rain.visible=false;
  placeCrowd(true,{spread:0.9});
  showOnly([]); goldenRig();
  const k=smooth(clamp(t/D,0,1));
  setCam(V(4.0,8.4,14.0-k*1.0), V(-1.0,1.2,-26), 44); shake(t,0.003);
};
// 15. father on the deck, looking up
SH.father_look=(t,D)=>{
  setVisible(true,false,false,false); hideCrowd(); rain.visible=false;
  showOnly([father]); goldenRig();
  const b=boats[1];
  const by=Math.sin(t*0.9+1.7)*0.12;
  father.group.position.set(10.0,1.15+by,-16.1);
  father.group.rotation.y=Math.PI*1.15;
  setFace(father,'flat',t);
  father.head.rotation.x=-0.42; father.head.rotation.y=0.22;
  father.armL.rotation.x=0.08; father.armR.rotation.x=0.06;
  keyL.intensity=0.8; rimL.intensity=1.2; rimL.position.set(2,8,6);
  faceL.intensity=0.7; faceL.position.set(10,4,-8); faceL.color.setHex(0xffd0a0);
  const k=smooth(clamp(t/D,0,1));
  setCam(V(13.4-0.5*k,2.45+by, -10.6+0.5*k), V(10.0,2.85+by,-16.1), 36); shake(t,0.004);
};
// 16. the boy in the tower
SH.boy_guilt=(t,D)=>{
  setVisible(false,true,false,false); hideCrowd(); rain.visible=false;
  showOnly([boy]); duskRig();
  pose(boy,TOWER_IN_POS.x,0.55+TOWER_IN_POS.z,0.15);
  setFace(boy,'sad',t);
  boy.head.rotation.set(0.34+0.05*Math.sin(t*0.9),0.10,0);
  boy.armL.rotation.x=0.10; boy.armR.rotation.x=0.04;
  keyL.intensity=0.2; rimL.intensity=0.9; rimL.position.set(0,6,-6); rimL.color.setHex(0x9fc0ff);
  faceKeyL.intensity=0.7; faceKeyL.position.set(-0.3+TOWER_IN_POS.x,1.9,-0.4+TOWER_IN_POS.z); faceKeyL.color.setHex(0xbcd2ff);
  const k=smooth(clamp(t/D,0,1));
  camIn(TOWER_IN_POS,V(0.45-0.05*k,1.80,2.55), V(0,1.72,0.45), 32); shake(t,0.002);
};
// 17. lying awake, rain
SH.bedroom_rain=(t,D)=>{
  setVisible(false,false,false,true); hideCrowd(); rain.visible=false;
  showOnly([boy]); nightRig();
  boy.group.rotation.set(0,0.75,0);
  boy.group.position.set(0.86+BED_POS.x,0.70,0.95+BED_POS.z);
  boy.legL.rotation.x=-1.35; boy.legR.rotation.x=-1.35;
  boy.head.rotation.x=0.10; boy.head.rotation.y=0.35;
  boy.armL.rotation.x=0.4; boy.armR.rotation.x=-0.3;
  setFace(boy,'worried',t);
  keyL.intensity=2.2; rimL.intensity=0.5; keyL.color.setHex(0x9fbce8);
  keyL.position.set(-6,10,-4);
  faceKeyL.intensity=1.6; faceKeyL.position.set(0.2+BED_POS.x,1.7,-0.4+BED_POS.z); faceKeyL.color.setHex(0xffb070);
  const k=smooth(clamp(t/D,0,1));
  camIn(BED_POS,V(-1.95,1.95,2.00), V(0.55,1.55,-0.55), 64); shake(t,0.003);
  // lightning
  const fl=Math.max(0,Math.sin(t*1.1)-0.86)*7;
  hemi.intensity=0.32+fl*0.5; keyL.intensity=0.5+fl*1.6;
};
// 18. the bell rings by itself
SH.bell_alone=(t,D)=>{
  setVisible(true,false,false,false); hideCrowd(); rain.visible=true;
  showOnly([]); nightRig();
  const k=smooth(clamp(t/D,0,1));
  tower.userData.bell.rotation.z=Math.sin(t*1.35)*0.40;
  setFog(0x0a1018,0.020);
  setCam(V(-9.4+0.5*k,26.8,23.4-0.6*k), V(-14,25.2,18), 46); shake(t,0.006);
  bellRings(t, V(-14,25.2,18), 0.8, 0.8);
  const fl=Math.max(0,Math.sin(t*0.7)-0.9)*9;
  hemi.intensity=0.32+fl*0.6; keyL.intensity=0.6+fl*1.4;
};
// 19. the tower, empty, the rope still
SH.tower_empty=(t,D)=>{
  setVisible(false,true,false,false); hideCrowd(); rain.visible=false;
  showOnly([]); nightRig();
  towerIn.userData.bellMesh.rotation.z=Math.sin(t*1.25)*0.13;
  towerIn.userData.lamps.forEach(l=>l.intensity=4);
  const k=smooth(clamp(t/D,0,1));
  camIn(TOWER_IN_POS,V(1.7-0.6*k,1.30+k*2.6,3.5-k*0.8), V(0,4.0+k*3.2,0), 52); shake(t,0.003);
};
// 20. the village counting the lights
SH.crowd_count=(t,D)=>{
  setVisible(true,false,false,false); rain.visible=true;
  placeCrowd(true,{x:0,z:3.0,spread:1.05});
  showOnly([]); nightRig();
  setFog(0x152238,0.013);
  lamps.forEach(l=>{ if(l.userData.light) l.userData.light.intensity=26; });
  hemi.intensity=1.15;
  const k=smooth(clamp(t/D,0,1));
  setCam(V(2.0-0.6*k,3.9,20.5-k*1.0), V(-0.5,3.1,2.0), 46); shake(t,0.005);
};
// 21. one light missing
SH.missing_light=(t,D)=>{
  setVisible(true,false,false,false); hideCrowd(); rain.visible=true;
  showOnly([]); nightRig();
  hemi.intensity=1.1;
  boats[2].visible=false;
  const k=smooth(clamp(t/D,0,1));
  setCam(V(0.5,1.55,-4.0-k*1.2), V(2.0,1.25,-30), 38); shake(t,0.004);
};
// 22. the empty boat at dawn
SH.empty_boat=(t,D)=>{
  setVisible(true,false,false,false); hideCrowd(); rain.visible=false;
  showOnly([]);
  setSky('dawn'); setFog(0x6a6a78,0.030);
  hemi.color.setHex(0x8a90b0); hemi.groundColor.setHex(0x2a3038); hemi.intensity=0.75;
  keyL.color.setHex(0xffd8b0); keyL.intensity=1.0; keyL.position.set(-30,16,-60); keyL.target.position.set(0,0,-30);
  rimL.intensity=0.5; fillL.intensity=0.5;
  boats[4].position.set(6,0,-40); boats[4].rotation.y=0.6;
  boats[4].userData.lantern.children[1].material.emissiveIntensity=4.0;
  boats[4].userData.glow.material.opacity=0.7;
  boats.forEach((b,i)=>{ if(i!==4) b.visible=false; });
  const k=smooth(clamp(t/D,0,1));
  setCam(V(2.6+0.6*k,2.5, -31.0-1.2*k), V(6.0,1.35,-40), 40); shake(t,0.004);
};
// 23. grandfather in the chair
SH.grandad_chair=(t,D)=>{
  setVisible(false,false,true,false); hideCrowd(); rain.visible=false;
  showOnly([grandad]); nightRig();
  const a=grandad;
  a.group.position.set(0.4+COT_POS.x,0.52,0.35+COT_POS.z); a.group.rotation.y=0.18;
  a.legL.rotation.x=-1.45; a.legR.rotation.x=-1.45;
  a.armL.rotation.x=-0.75; a.armR.rotation.x=-0.75;
  a.head.rotation.x=0.06;
  setFace(a,'sad',t);
  keyL.intensity=0.25; rimL.intensity=0.3;
  const k=smooth(clamp(t/D,0,1));
  camIn(COT_POS,V(-2.35+0.3*k,1.95,2.75-0.2*k), V(0.4,1.85,0.2), 48); shake(t,0.003);
};
// 24. the rest of the rule
SH.grandad_close=(t,D)=>{
  setVisible(false,false,true,false); hideCrowd(); rain.visible=false;
  showOnly([grandad]); nightRig();
  const a=grandad;
  a.group.position.set(0.4+COT_POS.x,0.52,0.35+COT_POS.z); a.group.rotation.y=0.18;
  a.legL.rotation.x=-1.45; a.legR.rotation.x=-1.45;
  a.armL.rotation.x=-0.75; a.armR.rotation.x=-0.70;
  a.head.rotation.set(0.04,0.10+0.04*Math.sin(t*0.7),0);
  setFace(a,'grim',t);
  keyL.intensity=0; rimL.intensity=0;
  faceKeyL.intensity=0.85; faceKeyL.position.set(0.95+COT_POS.x,2.25,-1.10+COT_POS.z); faceKeyL.color.setHex(0xffc890);
  faceL.intensity=0.3; faceL.position.set(0.4+COT_POS.x,1.8,-2.0+COT_POS.z);
  const k=smooth(clamp(t/D,0,1));
  camIn(COT_POS,V(0.05,2.14,2.35), V(0.4,2.10,0.35), 34); shake(t,0.002);
};
// 25. the rule: the bell and the rope
SH.rule_bell=(t,D)=>{
  setVisible(false,true,false,false); hideCrowd(); rain.visible=false;
  showOnly([]); nightRig();
  towerIn.userData.lamps.forEach(l=>l.intensity=22);
  towerIn.userData.rope.rotation.z=Math.sin(t*0.9)*0.02;
  const k=smooth(clamp(t/D,0,1));
  camIn(TOWER_IN_POS,V(0.9,1.05,2.6-0.3*k), V(0,6.2,0), 48); shake(t,0.003);
};
// 26. the ringer, thirty years on
SH.ringer_hands=(t,D)=>{
  setVisible(false,true,false,false); hideCrowd(); rain.visible=false;
  showOnly([ringer]); nightRig();
  const a=ringer;
  pose(a,0.05+TOWER_IN_POS.x,0.32+TOWER_IN_POS.z,Math.PI);
  const k=clamp(t/(D*0.8),0,1);
  const pull=smooth(k);
  a.armL.rotation.x=-2.45+pull*0.85; a.armR.rotation.x=-2.45+pull*0.85;
  a.head.rotation.x=0.18-pull*0.22;
  setFace(a,'grim',t);
  towerIn.userData.bellMesh.rotation.z=Math.sin(t*1.9)*0.16;
  keyL.intensity=0.4; rimL.intensity=0.5;
  camIn(TOWER_IN_POS,V(2.45,1.55,2.10), V(0.0,1.70,0.05), 44); shake(t,0.003);
};
// 27. he rings it true
SH.ringer_bell=(t,D)=>{
  setVisible(false,true,false,false); hideCrowd(); rain.visible=false;
  showOnly([ringer]); nightRig();
  const a=ringer;
  pose(a,TOWER_IN_POS.x,0.35+TOWER_IN_POS.z,Math.PI);
  a.armL.rotation.x=-1.55; a.armR.rotation.x=-1.55;
  a.head.rotation.x=-0.35;
  setFace(a,'flat',t);
  towerIn.userData.bellMesh.rotation.z=Math.sin(t*2.2)*0.30;
  const k=smooth(clamp(t/D,0,1));
  camIn(TOWER_IN_POS,V(2.9-0.3*k,1.75,2.3-0.3*k), V(-0.1,3.0,0), 52); shake(t,0.005);
  bellRings(t, V(0,7.0,0), 0.35, 0.5);
};
// 28. the storm
SH.storm_tower=(t,D)=>{
  setVisible(true,false,false,false); hideCrowd(); rain.visible=true;
  showOnly([]);
  setSky('storm'); setFog(0x0c1218,0.020);
  hemi.color.setHex(0x2a3a4a); hemi.groundColor.setHex(0x101418); hemi.intensity=0.3;
  keyL.color.setHex(0x9fb4cc); keyL.intensity=0.7; keyL.position.set(-18,30,18);
  rimL.intensity=0.6;
  tower.userData.bell.rotation.z=Math.sin(t*1.9)*0.38;
  const k=smooth(clamp(t/D,0,1));
  setCam(V(3.0-1.6*k,7.0+6.0*k,34.0-6.0*k), V(-14,20.0+4.0*k,18), 50); shake(t,0.007);
  const fl=Math.max(0,Math.sin(t*0.9)-0.93)*11;
  hemi.intensity=0.3+fl*0.7; keyL.intensity=0.7+fl*2.0;
};
// 29. the belfry, empty
SH.belfry_empty=(t,D)=>{
  setVisible(true,false,false,false); hideCrowd(); rain.visible=true;
  showOnly([]);
  setSky('storm'); setFog(0x0c1218,0.022);
  hemi.intensity=0.28; keyL.intensity=0.6; rimL.intensity=0.5;
  tower.userData.bell.rotation.z=Math.sin(t*1.6)*0.26;
  const k=smooth(clamp(t/D,0,1));
  setCam(V(-9.8+0.3*k,25.7,25.0-0.4*k), V(-14,25.5,18), 46); shake(t,0.005);
};
// 30. the tower, alone
SH.tower_final=(t,D)=>{
  setVisible(true,false,false,false); hideCrowd(); rain.visible=false;
  showOnly([]);
  setSky('night'); setFog(0x070c14,0.018);
  hemi.color.setHex(0x1e2c44); hemi.intensity=0.24;
  keyL.color.setHex(0x8fa8d8); keyL.intensity=0.5; keyL.position.set(-24,30,26);
  rimL.intensity=0.5;
  tower.userData.bell.rotation.z=Math.sin(t*1.2)*0.22;
  const k=smooth(clamp(t/D,0,1));
  setCam(V(9.0-3.6*k,3.4+1.6*k,42.0-4.0*k), V(-12.0,17.0+3.0*k,18), 46); shake(t,0.004);
  bellRings(t, V(-14,25.2,18), 1.6, 0.35);
};
// ================================================================ BOOT
const capEl=document.getElementById('cap');
const fadeEl=document.getElementById('fade');
let TL=null, LINES=[], curLine=-1;

function buildCaptions(){
  capEl.innerHTML='';
  LINES=TL.lines;
  LINES.forEach((ln,i)=>{
    const d=document.createElement('div');
    d.className='line';
    ln.words.forEach(w=>{
      const s=document.createElement('span');
      s.className='w'+(ln.stress?' stress':''); s.textContent=w.text;
      d.appendChild(s);
    });
    capEl.appendChild(d);
    ln.el=d; ln.spans=Array.from(d.children);
  });
}
function updateCaptions(t){
  let idx=-1;
  for(let i=0;i<LINES.length;i++){ if(t>=LINES[i].start-0.06 && t<=LINES[i].end+0.10) idx=i; }
  if(idx!==curLine){
    if(curLine>=0 && LINES[curLine]) LINES[curLine].el.classList.remove('on');
    if(idx>=0) LINES[idx].el.classList.add('on');
    curLine=idx;
  }
  if(idx>=0){
    const ln=LINES[idx];
    for(let i=0;i<ln.words.length;i++){
      const w=ln.words[i];
      const on=(t>=w.start-0.02 && t<=w.end+0.06);
      ln.spans[i].classList.toggle('pop',on);
    }
  }
}

function shotAt(t){
  let i=0;
  for(let k=0;k<TL.shots.length;k++){ if(t>=TL.shots[k].start-0.001) i=k; }
  return TL.shots[i];
}

window.renderAt=(t)=>{
  const s=shotAt(t);
  const D=Math.max(s.end-s.start,0.001);
  const local=clamp(t-s.start,0,D);
  lightsOff();
  fair.visible=false;
  boats.forEach(b=>{ b.visible=true; });
  winMats.forEach(m=>{ m.emissiveIntensity=2.2; });
  const fn=SH[s.name]||SH.harbour_wide;
  fn(local,D);
  updateWorld(t,{seaAmp:(s.sea??1),rainRate:(s.rain??16)});
  updateCaptions(t);
  if(fadeEl) fadeEl.style.opacity=String(TL.fade?fadeOpacity(t):0);
  renderer.render(scene,cam);
  return s.name;
};
function fadeOpacity(t){
  const f=TL.fade;
  if(t<f.in) return 1-(t/f.in);
  if(t>f.out) return clamp((t-f.out)/(TL.total-f.out),0,1);
  return 0;
}

fetch('/timeline.json').then(r=>r.json()).then(j=>{
  TL=j; buildCaptions();
  window.SHOTNAMES=()=>TL.shots.map(s=>[s.name,s.start,s.end]);
  window.READY=true;
}).catch(e=>{ window.ERR=String(e); });

window.SCENE={scene,cam,world,towerIn,cottageIn,bedroom,SH,THREE,renderer};
