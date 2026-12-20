// THE BELL OF KELLSPORT - a Roblox-style short. 1080x1920, 24fps.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { loadHairLibrary, applyHair, applyBrows, applyFacePiece, hairReady } from './src_shared/hair_real.js';
import { loadCast, makeActor, seatNecks, CAST_FILES, METRES_PER_UNIT } from './src_shared/cast.js';

// vendored CC0 hair meshes (assets/hair/, licence per file in assets/hair/CREDITS.md).
// Loaded before anything is built, so avatar() can attach hair synchronously.
const HAIR_N = await loadHairLibrary('assets/hair/');
const CAST_N = await loadCast('assets/cast/');
const CROWD_KEYS = ['ginger_woman','black_haired_woman','dark_cap_man','flat_cap_man','child_yellow','blonde_green','grey_haired','pale_jacket','lily','ethan'];   // the approved ten; beats pose them like the old cast
const HAIR_ALIAS = { bowl:'buzzed', sidepart:'simple_parted', bun:'buns', ponytail:'ponytail',
  crop:'buzzed', curls:'long', braids:'dread_ponytail', hatover:'ranger_hood', bald:'buzzed' };
const hairId = (s) => (s && (HAIR_ALIAS[s] || s)) || 'buzzed';

const W = 1080, H = 1920;
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({canvas, antialias:(new URLSearchParams(location.search)).get('aa')!=='0', preserveDrawingBuffer:true, powerPreference:'high-performance'});
const QS = new URLSearchParams(location.search);
const SS = Number(QS.get('scale')||1.5);
canvas.width = W*SS; canvas.height = H*SS;
canvas.style.width = W+'px'; canvas.style.height = H+'px';
renderer.setPixelRatio(1); renderer.setSize(W*SS, H*SS, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.95;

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
const STONE = cvTex(1024,1024,(g,w,h)=>{
  g.fillStyle='#8f897a'; g.fillRect(0,0,w,h);
  const R=seeded(7);
  let y=0, row=0;
  while(y<h){
    const rh=52+Math.round(R()*34);            // course height varies
    let x=-120+Math.round(R()*40);
    while(x<w){
      const bw=64+Math.round(R()*74);          // block width varies within a course
      const v=0.80+R()*0.36;
      const warm=R()*0.10;
      g.fillStyle=`rgb(${Math.round(196*v*(1+warm))},${Math.round(188*v)},${Math.round(170*v*(1-warm*0.6))})`;
      g.fillRect(x+3,y+3,bw-6,rh-6);
      g.fillStyle='rgba(255,255,255,0.07)'; g.fillRect(x+3,y+3,bw-6,5);
      g.fillStyle='rgba(0,0,0,0.20)'; g.fillRect(x+3,y+rh-9,bw-6,6);
      g.fillStyle='rgba(0,0,0,0.10)'; g.fillRect(x+bw-5,y+3,4,rh-6);
      x+=bw;
    }
    y+=rh; row++;
  }
  // large-scale mottling so the tile does not read as a grid
  for(let i=0;i<26;i++){
    const cx=R()*w, cy=R()*h, r=180+R()*420;
    const grd=g.createRadialGradient(cx,cy,0,cx,cy,r);
    const dark=R()>0.5;
    grd.addColorStop(0,dark?'rgba(60,54,44,0.16)':'rgba(240,236,222,0.14)');
    grd.addColorStop(1,'rgba(0,0,0,0)');
    g.fillStyle=grd; g.beginPath(); g.arc(cx,cy,r,0,7); g.fill();
  }
  for(let i=0;i<1800;i++){ g.fillStyle=`rgba(0,0,0,${R()*0.09})`; g.fillRect(R()*w,R()*h,R()*9,R()*9); }
  // moss in the joints
  for(let i=0;i<420;i++){ g.fillStyle=`rgba(90,110,70,${R()*0.16})`; g.fillRect(R()*w,R()*h,R()*12+2,R()*5+1); }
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
const COBBLE = cvTex(1024,1024,(g,w,h)=>{
  g.fillStyle='#6b665d'; g.fillRect(0,0,w,h);
  const R=seeded(51);
  let y=0;
  while(y<h){
    const rh=40+Math.round(R()*18);
    let x=-70+Math.round(R()*40);
    while(x<w){
      const sw=46+Math.round(R()*26);
      const v=0.80+R()*0.36;                        // tighter value spread
      const warm=(R()-0.5)*0.12;
      const r=Math.round(150*v*(1+warm)), gg=Math.round(146*v), b=Math.round(136*v*(1-warm*0.7));
      g.fillStyle=`rgb(${r},${gg},${b})`;
      // polygonal stone: a rounded rectangle, not a circle, so the joints are thin
      const x0=x+1, y0=y+1, w0=sw-3, h0=rh-3, rad=Math.min(9, w0*0.3);
      g.beginPath();
      g.moveTo(x0+rad,y0); g.lineTo(x0+w0-rad,y0); g.quadraticCurveTo(x0+w0,y0,x0+w0,y0+rad);
      g.lineTo(x0+w0,y0+h0-rad); g.quadraticCurveTo(x0+w0,y0+h0,x0+w0-rad,y0+h0);
      g.lineTo(x0+rad,y0+h0); g.quadraticCurveTo(x0,y0+h0,x0,y0+h0-rad);
      g.lineTo(x0,y0+rad); g.quadraticCurveTo(x0,y0,x0+rad,y0);
      g.closePath(); g.fill();
      g.fillStyle='rgba(255,255,255,0.045)'; g.fillRect(x0+3,y0+2,w0-6,3);
      g.fillStyle='rgba(0,0,0,0.10)'; g.fillRect(x0+3,y0+h0-4,w0-6,3);
      x+=sw+1+Math.round(R()*3);
    }
    y+=rh+1;
  }
  for(let i=0;i<6000;i++){
    const a=0.015+R()*0.05;
    g.fillStyle=(R()>0.5?`rgba(0,0,0,${a})`:`rgba(235,232,220,${a*0.6})`);
    g.fillRect(R()*w,R()*h,1+R()*3,1+R()*3);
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
    // cloud banks, kept above the horizon line (v = 0.5 on the sky sphere)
    const n = mode==='storm'?52:mode==='dawn'?28:mode==='day'?34:32;
    for(let i=0;i<n;i++){
      const cx=R()*w, cy=h*(0.04+R()*0.38), rw=120+R()*330, rh=34+R()*90;
      const a=mode==='storm'?0.42:mode==='night'?0.20:mode==='day'?0.62:0.30;
      const grd=g.createRadialGradient(cx,cy,0,cx,cy,rw);
      const col = mode==='storm'?'140,150,158':mode==='dawn'?'236,200,190':mode==='night'?'60,78,112':mode==='day'?'255,255,255':'150,120,150';
      grd.addColorStop(0,`rgba(${col},${a})`);
      grd.addColorStop(0.6,`rgba(${col},${a*0.45})`);
      grd.addColorStop(1,`rgba(${col},0)`);
      g.save(); g.translate(cx,cy); g.scale(1,rh/rw); g.translate(-cx,-cy);
      g.fillStyle=grd; g.beginPath(); g.arc(cx,cy,rw,0,7); g.fill(); g.restore();
    }
    // horizon haze band: softens the join between sky and ground
    const hz=g.createLinearGradient(0,h*0.34,0,h*0.53);
    const hazeCol = mode==='night' ? '70,88,120' : mode==='storm' ? '150,162,172'
                  : mode==='dawn' ? '240,206,180' : '226,238,248';
    hz.addColorStop(0,`rgba(${hazeCol},0)`);
    hz.addColorStop(0.55,`rgba(${hazeCol},${mode==='day'?0.16:0.20})`);
    hz.addColorStop(0.92,`rgba(${hazeCol},${mode==='day'?0.40:0.36})`);
    hz.addColorStop(1,`rgba(${hazeCol},${mode==='day'?0.34:0.28})`);
    g.fillStyle=hz; g.fillRect(0,h*0.34,w,h*0.19);
  });
}
const SKY={day:skyTex('day'),dusk:skyTex('dusk'),night:skyTex('night'),storm:skyTex('storm'),dawn:skyTex('dawn')};

// ---------------------------------------------------------------- materials
function M(color,o={}){ return new THREE.MeshStandardMaterial(Object.assign({color, roughness:0.86, metalness:0.0, flatShading:true},o)); }
const GRAIN = cvTex(256,256,(g,w,h)=>{
  const R=seeded(91);
  g.fillStyle='#808080'; g.fillRect(0,0,w,h);
  for(let i=0;i<5200;i++){
    const v=Math.round(96+R()*64);
    g.fillStyle=`rgb(${v},${v},${v})`;
    g.fillRect(R()*w,R()*h,1+R()*2.4,1+R()*2.4);
  }
});
GRAIN.wrapS=GRAIN.wrapT=THREE.RepeatWrapping;
const MAT={
  stone: new THREE.MeshStandardMaterial({map:STONE, color:0x9aa6b2, roughness:0.92, metalness:0.02, bumpMap:GRAIN, bumpScale:0.055}),
  stoneDark: new THREE.MeshStandardMaterial({map:STONE, color:0x6b7784, roughness:0.95}),
  quay: new THREE.MeshStandardMaterial({map:STONE, color:0x8b96a2, roughness:0.9}),
  cobble: new THREE.MeshStandardMaterial({map:COBBLE, color:0x8a9098, roughness:0.95, bumpMap:GRAIN, bumpScale:0.07}),
  wood: new THREE.MeshStandardMaterial({map:WOOD, color:0xb08050, roughness:0.82, bumpMap:GRAIN, bumpScale:0.03}),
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
  // every hard edge is chamfered: nothing keeps a razor 90 that catches a
  // specular line. radius scales with the smallest dimension so thin plates
  // still bevel safely.
  const mn=Math.min(Math.abs(w),Math.abs(h),Math.abs(d));
  const r=Math.min(0.035, mn*0.22);
  let m;
  if(r>0.004){
    m=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,2,r),material);
  } else {
    m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
  }
  m.position.set(x,y,z); m.castShadow=true; m.receiveShadow=true;
  if(parent) parent.add(m); return m;
}
const CONTACTTEX=cvTex(128,128,(g)=>{
  const rg=g.createRadialGradient(64,64,0,64,64,64);
  rg.addColorStop(0,'rgba(0,0,0,0.55)');
  rg.addColorStop(0.55,'rgba(0,0,0,0.28)');
  rg.addColorStop(1,'rgba(0,0,0,0)');
  g.fillStyle=rg; g.fillRect(0,0,128,128);
});
const CONTACTMAT=new THREE.MeshBasicMaterial({map:CONTACTTEX,transparent:true,depthWrite:false,opacity:0.85});
// the ground under a person has to be unmistakably darker: the prop contact texture tops out at
// 0.55 alpha, which vanishes on bright paving. this one is a real shadow at the centre.
const PEOPLETEX=cvTex(128,128,(g)=>{
  const rg=g.createRadialGradient(64,64,0,64,64,62);
  rg.addColorStop(0,'rgba(0,0,0,0.92)');
  rg.addColorStop(0.42,'rgba(0,0,0,0.62)');
  rg.addColorStop(0.75,'rgba(0,0,0,0.24)');
  rg.addColorStop(1,'rgba(0,0,0,0)');
  g.fillStyle=rg; g.fillRect(0,0,128,128);
});
const PEOPLEMAT=new THREE.MeshBasicMaterial({map:PEOPLETEX,transparent:true,depthWrite:false,opacity:1,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6});
function contactShadow(parent,x,y,z,r,op=0.85){
  const m=new THREE.Mesh(new THREE.PlaneGeometry(r*2,r*2),CONTACTMAT.clone());
  m.material.opacity=op;
  m.rotation.x=-Math.PI/2; m.position.set(x,y+0.012,z);
  m.renderOrder=2; parent.add(m); return m;
}
function addContactShadows(root,groundY=0){
  const box3=new THREE.Box3();
  root.traverse(o=>{
    if(!o.isMesh||!o.castShadow) return;
    box3.setFromObject(o);
    const sz=new THREE.Vector3(); box3.getSize(sz);
    const w=Math.max(sz.x,sz.z);
    if(w<0.15||w>5.0) return;
    if(sz.y>6.0) return;
    if(box3.min.y-groundY>0.25) return;
    const cx=(box3.min.x+box3.max.x)/2, cz=(box3.min.z+box3.max.z)/2;
    contactShadow(root,cx,groundY,cz,w*0.72,0.55);
  });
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
function clothTex(base){
  return cvTex(64,64,(g,w,h)=>{
    g.fillStyle='#ffffff'; g.fillRect(0,0,w,h);
    const R=seeded(77);
    for(let i=0;i<2200;i++){
      const x=R()*w, y=R()*h, a=0.012+R()*0.035;
      g.fillStyle=(R()>0.5?`rgba(0,0,0,${a})`:`rgba(255,255,255,${a})`);
      g.fillRect(x,y,1+R()*1.6,1+R()*1.6);
    }
    for(let i=0;i<26;i++){
      g.strokeStyle=`rgba(0,0,0,${0.012+R()*0.022})`; g.lineWidth=0.6;
      const y=R()*h; g.beginPath(); g.moveTo(0,y); g.lineTo(w,y+R()*3-1.5); g.stroke();
    }
  });
}
const CLOTHTEX=clothTex();
function clothMat(color,o={}){
  const t=CLOTHTEX.clone(); t.needsUpdate=true; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(6,6);
  return new THREE.MeshStandardMaterial(Object.assign({color, map:t, roughness:0.82, metalness:0.0},o));
}

// ---------------------------------------------------------------- hair library
// Silhouette first: volume above and behind the head, fringe at its own angle,
// at least one shape that breaks the head outline.
function hairMat(base){
  return new THREE.MeshStandardMaterial({color:base, roughness:0.52, metalness:0.06,
    bumpMap:GRAIN, bumpScale:0.015});
}
function addHair(head, style, base, headS){
  const hm = hairMat(base);
  const hmDark = hairMat(new THREE.Color(base).multiplyScalar(0.72).getHex());
  const S = headS;
  // Every piece used to be built at or above 1.0 head widths, so the hair stood off the skull at
  // the temples and read as a hat. Inside the silhouette now: 0.94 across, and the front pieces
  // narrower still, so the hair sits on the head instead of over it.
  const cap=(w,h,d,x,y,z)=>{ const m=rbox(w*0.94,h,d*0.94,Math.min(0.06,Math.min(w,h,d)*0.3),hm,x*0.94,y,z*0.94,head); m.userData.facePart=true; return m; };
  switch(style){
    case 'bowl':
      cap(S*1.06,0.20,S*1.06,0,S*0.40,0);
      cap(S*1.02,0.10,S*0.30,0,S*0.26,S*0.44);          // fringe
      cap(S*1.02,0.22,0.10,0,S*0.20,-S*0.48);           // back
      break;
    case 'sidepart':
      cap(S*1.06,0.17,S*1.06,0,S*0.42,0);
      { const f=cap(S*0.62,0.12,S*0.26,-S*0.16,S*0.30,S*0.46); f.rotation.z=-0.22; }
      { const f2=cap(S*0.40,0.10,S*0.24,S*0.24,S*0.32,S*0.45); f2.rotation.z=0.30; }
      cap(S*1.02,0.24,0.10,0,S*0.18,-S*0.48);
      break;
    case 'bun':
      cap(S*1.04,0.16,S*1.04,0,S*0.42,0);
      cap(S*1.00,0.10,S*0.26,0,S*0.30,S*0.45);
      { const b=new THREE.Mesh(new THREE.SphereGeometry(S*0.24,12,10),hm);
        b.position.set(0,S*0.40,-S*0.56); b.scale.set(1,1,0.9); b.castShadow=true; head.add(b); }
      break;
    case 'ponytail':
      cap(S*1.05,0.17,S*1.05,0,S*0.42,0);
      cap(S*1.00,0.12,S*0.24,0,S*0.30,S*0.46);
      { const t=cyl(S*0.11,S*0.06,S*0.62,8,hm,0,S*0.02,-S*0.62,head); t.rotation.x=0.35; }
      { const tie=rbox(S*0.16,S*0.10,S*0.14,0.02,hmDark,0,S*0.30,-S*0.52,head); }
      break;
    case 'crop':
      cap(S*1.05,0.15,S*1.05,0,S*0.44,0);
      cap(S*1.02,0.09,S*0.20,0,S*0.34,S*0.47);
      break;
    case 'curls': {
      cap(S*1.04,0.14,S*1.04,0,S*0.42,0);
      const R=seeded(1234);
      for(let i=0;i<14;i++){
        const a=(i/14)*Math.PI*2;
        const r=new THREE.Mesh(new THREE.SphereGeometry(S*(0.10+R()*0.05),8,7),hm);
        r.position.set(Math.cos(a)*S*0.44, S*(0.30+R()*0.26), Math.sin(a)*S*0.40-S*0.10);
        r.castShadow=true; head.add(r);
      }
      break; }
    case 'braids': {
      cap(S*1.04,0.15,S*1.04,0,S*0.42,0);
      cap(S*1.00,0.10,S*0.22,0,S*0.31,S*0.46);
      for(const sx of [-1,1]){
        for(let k=0;k<5;k++){
          const b=new THREE.Mesh(new THREE.SphereGeometry(S*0.075,8,7),k%2?hm:hmDark);
          b.position.set(sx*S*0.42, S*0.18-k*S*0.16, -S*0.20-k*0.012);
          b.castShadow=true; head.add(b);
        }
      }
      break; }
    case 'hatover':
      cap(S*1.05,0.14,S*1.05,0,S*0.43,0);
      cap(S*1.00,0.20,0.10,0,S*0.16,-S*0.48);
      { const brim=new THREE.Mesh(new THREE.CylinderGeometry(S*0.78,S*0.80,0.055,18),M(0x3a2e22,{roughness:0.7}));
        brim.position.set(0,S*0.50,0); brim.castShadow=true; head.add(brim); }
      { const crown=rbox(S*0.92,0.30,S*0.92,0.08,M(0x3a2e22,{roughness:0.7}),0,S*0.66,0,head); }
      break;
    case 'bald':
    default:
      cap(S*1.03,0.12,S*1.03,0,S*0.45,0);
      cap(S*1.00,0.20,0.09,0,S*0.18,-S*0.48);
      break;
  }
}

function avatar(cfg){
  const s=cfg.scale||1;
  const g=new THREE.Group();
  const skin=M(cfg.skin??0xf0c090,{roughness:0.55});
  const cloth=clothMat(cfg.cloth??0x2f6bd8);
  const pants=clothMat(cfg.pants??0x22335c,{roughness:0.86});
  const hairM=M(cfg.hair??0x2a1a12,{roughness:0.62});
  const shoeM=M(cfg.shoe??0x14161c,{roughness:0.48});
  const darkM=M(0x1a1614,{roughness:0.7});
  const metalM=M(0x9a8a5a,{roughness:0.34,metalness:0.75});
  const trim=clothMat(cfg.trim??(cfg.cloth??0x2f6bd8),{roughness:0.78});
  const hipY=0.80, torsoH=0.66, torsoW=0.74, torsoD=0.36, headS=0.42;
  // ---- legs: thigh, shin, boot with sole and cuff
  const legMk=(x)=>{
    const leg=new THREE.Group(); leg.position.set(x,hipY,0); g.add(leg);
    rbox(0.27,0.34,0.29,0.05,pants,0,-0.17,0,leg);
    rbox(0.25,0.30,0.27,0.05,pants,0,-0.47,0,leg);
    rbox(0.27,0.09,0.29,0.03,darkM,0,-0.62,0,leg);           // boot cuff
    rbox(0.28,0.16,0.34,0.045,shoeM,0,-0.70,0.03,leg);        // boot
    rbox(0.30,0.045,0.38,0.018,darkM,0,-0.775,0.04,leg);      // sole
    return leg;
  };
  const legL=legMk(-0.17), legR=legMk(0.17);
  // ---- torso: chest, collar, belt, buttons
  let torso;
  {
    const geo=new RoundedBoxGeometry(torsoW,torsoH,torsoD,3,0.06);
    const pos=geo.attributes.position;
    for(let i=0;i<pos.count;i++){
      const y=pos.getY(i);
      const t=(y/(torsoH*0.5));                 // -1 at the waist, +1 at the shoulders
      const k=1+0.14*t;                          // shoulders wider, waist narrower
      pos.setX(i,pos.getX(i)*k);
      pos.setZ(i,pos.getZ(i)*(1+0.05*t));
    }
    pos.needsUpdate=true; geo.computeVertexNormals();
    torso=new THREE.Mesh(geo,cloth);
    torso.position.set(0,hipY+torsoH/2,0);
    torso.castShadow=true; torso.receiveShadow=true; g.add(torso);
  }
  rbox(0.21,0.16,0.20,0.045,skin,0,hipY+torsoH+0.06,0,g);     // neck
  rbox(torsoW*0.62,0.07,0.06,0.02,trim,0,hipY+torsoH-0.02,torsoD/2-0.01,g);   // collar front
  rbox(torsoW*0.62,0.07,0.06,0.02,trim,0,hipY+torsoH-0.02,-torsoD/2+0.01,g);  // collar back
  rbox(torsoW*1.02,0.10,torsoD*1.06,0.02,darkM,0,hipY+0.10,0,g);              // belt
  rbox(0.09,0.08,0.03,0.012,metalM,0,hipY+0.10,torsoD*0.54,g);                // buckle
  for(let i=0;i<3;i++){ rbox(0.022,0.022,0.02,0.008,metalM,0,hipY+torsoH*0.72-i*0.13,torsoD/2+0.005,g); }
  // ---- head
  // head: taller than wide and rounded, which is what vendored hair shells expect.
  // proportions taken from hair/real-meshes (HEADW = HEAD/1.35, HEADD = HEADW*1.15, bevel 0.30 of width)
  const headH=headS*1.06, headW=headH/1.35, headD=headW*1.15;
  const head=new THREE.Group(); head.position.set(0,hipY+torsoH+headH/2+0.10,0); g.add(head);
  head.userData.headSize=headH; head.userData.headWidth=headW; head.userData.headDepth=headD;
  head.userData.hairColor=cfg.hair??0x2a1a12;
  {
    const geo=new RoundedBoxGeometry(headW,headH,headD,8,headW*0.30);
    const pos=geo.attributes.position;
    for(let i=0;i<pos.count;i++){                 // a little jaw taper, on top of the bevel
      const y=pos.getY(i);
      if(y<0){ const k=1+(y/(headH*0.5))*0.12; pos.setX(i,pos.getX(i)*k); pos.setZ(i,pos.getZ(i)*(0.6+k*0.4)); }
    }
    pos.needsUpdate=true; geo.computeVertexNormals();
    const hm2=new THREE.Mesh(geo,skin); hm2.castShadow=true; hm2.receiveShadow=true; head.add(hm2);
  }
  const FS=headS/0.54;                                                 // face features scale with the head
  rbox(0.09*FS,0.11*FS,0.09*FS,0.03,skin,0,-0.045*FS,headD/2+0.02*FS,head);   // nose
  rbox(0.05*FS,0.11*FS,0.09*FS,0.022,skin,-headW/2-0.005,0.01,0,head);   // ear L
  rbox(0.05*FS,0.11*FS,0.09*FS,0.022,skin,headW/2+0.005,0.01,0,head);    // ear R
  // hair: vendored CC0 meshes, fitted by the library
  const hid=hairId(cfg.hairId||cfg.hairStyle);
  applyHair(head, hid, cfg.hairSeed??((cfg.seed??7)+3));
  if(cfg.beardId) applyFacePiece(head, cfg.beardId, cfg.hairSeed??3);
  const fz=headD/2+0.010;
  const mkQuad=(w,h,mat,x,y)=>{
    const q=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);
    q.position.set(x,y,fz); q.userData.facePart=true; head.add(q); return q;
  };
  // ---- face: smaller eyes, thin asymmetric brows, shaped mouth
  const eyeMat=new THREE.MeshBasicMaterial({map:EYETEX,transparent:true,depthWrite:false});
  const fv=cfg.faceVar||{};
  const eyeGap=(fv.eyeGap??1.0), eyeScale=(fv.eyeScale??1.0), mouthW=(fv.mouthW??1.0);
  const eyeL=mkQuad(0.092*FS*eyeScale,0.112*FS*eyeScale,eyeMat,-0.112*FS*eyeGap,0.014*FS);
  const eyeR=mkQuad(0.092*FS*eyeScale,0.112*FS*eyeScale,eyeMat,0.116*FS*eyeGap,0.011*FS);
  eyeL.userData.ey=1; eyeR.userData.ey=1;
  const browMat=new THREE.MeshBasicMaterial({color:0x241416,transparent:true,depthWrite:false});
  const browL=mkQuad(0.100*FS*(fv.browW??1.0),0.013*FS,browMat,-0.112*FS*eyeGap,0.108*FS+(fv.browY??0));
  const browR=mkQuad(0.088*FS*(fv.browW??0.94),0.012*FS,browMat,0.114*FS*eyeGap,0.100*FS+(fv.browY??0));
  browL.userData.tilt=0.10; browR.userData.tilt=-0.03;
  // vendored eyebrow meshes replace the flat bars, which read as heavy at close range
  if(applyBrows(head, cfg.browKind||'regular', cfg.hairSeed??3)){ browL.visible=false; browR.visible=false; }
  const mouthMat=new THREE.MeshBasicMaterial({map:faceTexMouth(0.1,0),transparent:true,depthWrite:false});
  const mouth=mkQuad(0.20*FS*mouthW,0.13*FS,mouthMat,0,-0.145*FS);
  // ---- arms: upper, forearm, cuff, hand, thumb
  const mkArm=(x)=>{
    const a=new THREE.Group(); a.position.set(x,hipY+torsoH-0.05,0); g.add(a);
    { // one tapered limb: wide at the shoulder, narrow at the wrist, no seam
      const geo=new RoundedBoxGeometry(0.215,0.62,0.235,3,0.055);
      const pos=geo.attributes.position;
      for(let i=0;i<pos.count;i++){
        const y=pos.getY(i);
        const t=(y/0.31);                        // +1 shoulder, -1 wrist
        const k=0.86+0.14*t;
        pos.setX(i,pos.getX(i)*k); pos.setZ(i,pos.getZ(i)*k);
      }
      pos.needsUpdate=true; geo.computeVertexNormals();
      const limb=new THREE.Mesh(geo,cloth); limb.position.set(0,-0.30,0);
      limb.castShadow=true; limb.receiveShadow=true; a.add(limb);
    }
    // the shoulder: without this the sleeve is a tube standing beside the torso with a gap at
    // the joint, which is what reads as a stack of boxes rather than a body
    const cap=new THREE.Mesh(new THREE.SphereGeometry(0.145,14,10),cloth);
    cap.position.set(0,-0.02,0); cap.scale.set(1.05,0.92,1.0);
    cap.castShadow=true; cap.receiveShadow=true; a.add(cap);
    rbox(0.195,0.055,0.215,0.02,trim,0,-0.565,0,a);            // cuff
    rbox(0.150,0.145,0.170,0.04,skin,0,-0.655,0.005,a);        // hand
    rbox(0.045,0.085,0.055,0.018,skin,0.080,-0.635,0.02,a);    // thumb
    return a;
  };
  const armL=mkArm(-(torsoW*0.5+0.055)), armR=mkArm(torsoW*0.5+0.055);
  if(cfg.cap && cfg.hatsOnHair){
    // the cap was two boxes: a crown 1.07 head-widths across sitting on top of the skull and a
    // brim pushed forward over the brow. From any angle that reads as a lid, and it threw a hard
    // shadow across the eyes. The crown is now a rounded shell inside the skull's silhouette,
    // seated down over it, and the brim is shorter, thinner and angled down.
    const cm=clothMat(cfg.cap,{roughness:0.8});
    const crown=new THREE.Mesh(new RoundedBoxGeometry(headS*0.96,0.135,headS*0.94,3,0.055),cm);
    crown.position.set(0,headS*0.455,0); crown.castShadow=true; crown.userData.facePart=true; head.add(crown);
    const brim=new THREE.Mesh(new RoundedBoxGeometry(headS*0.92,0.038,headS*0.26,2,0.016),cm);
    brim.position.set(0,headS*0.405,headS*0.30); brim.rotation.x=0.10;
    brim.castShadow=true; brim.userData.facePart=true; head.add(brim);
  }
  if(cfg.skirt){
    const sm=clothMat(cfg.skirt,{roughness:0.9});
    const sk=new THREE.Mesh(new THREE.CylinderGeometry(0.30,0.52,0.72,16,1,false),sm);
    sk.position.set(0,hipY-0.10,0); sk.castShadow=true; sk.receiveShadow=true; g.add(sk);
    const hem=new THREE.Mesh(new THREE.CylinderGeometry(0.52,0.545,0.07,16),darkM);
    hem.position.set(0,hipY-0.44,0); g.add(hem);
    legL.visible=false; legR.visible=false;
    for(const sx of [-1,1]){
      rbox(0.13,0.34,0.14,0.04,skin,sx*0.13,hipY-0.52,0,g);              // shin
      rbox(0.15,0.11,0.30,0.035,shoeM,sx*0.13,hipY-0.70,0.04,g);         // shoe
      rbox(0.16,0.035,0.33,0.014,darkM,sx*0.13,hipY-0.755,0.05,g);       // sole
    }
  }
  if(cfg.apron && !cfg.skirt){
    const am=M(cfg.apron,{roughness:0.95});
    rbox(0.40,0.46,0.05,0.02,am,0,hipY+0.10,torsoD/2+0.03,g);          // bib
    rbox(0.055,0.34,0.05,0.015,am,-0.13,hipY+torsoH-0.04,torsoD/2+0.01,g); // strap L
    rbox(0.055,0.34,0.05,0.015,am,0.13,hipY+torsoH-0.04,torsoD/2+0.01,g);  // strap R
    rbox(0.62,0.30,0.06,0.02,am,0,hipY-0.12,torsoD/2+0.06,g);           // skirt of the apron
    rbox(0.60,0.05,0.07,0.015,darkM,0,hipY-0.26,torsoD/2+0.07,g);       // apron hem
  }
  if(cfg.topHat){
    const hm=M(cfg.topHat,{roughness:0.55});
    const br=new THREE.Mesh(new THREE.CylinderGeometry(0.42,0.43,0.055,18),hm);
    br.position.set(0,headS*0.50,0); br.castShadow=true; head.add(br);
    rbox(0.50,0.44,0.50,0.09,hm,0,headS*0.72,0,head);
    const band=new THREE.Mesh(new THREE.CylinderGeometry(0.505,0.505,0.07,18),darkM);
    band.position.set(0,headS*0.57,0); head.add(band);
  }
  if(cfg.moustache){
    rbox(0.24,0.045,0.03,0.014,M(cfg.moustache,{roughness:0.9}),0,-0.062,fz+0.004,head);
  }
  if(cfg.scarf){
    rbox(0.48,0.14,0.40,0.05,M(cfg.scarf,{roughness:0.95}),0,hipY+torsoH+0.02,0,g);
  }
  if(cfg.beard){
    const bm=M(cfg.beard,{roughness:0.95});
    const b1=rbox(headS*0.90,0.20,0.13,0.05,bm,0,-headS*0.36,headS*0.42,head); b1.userData.facePart=true;
    rbox(0.10,0.06,0.03,0.014,bm,0,-0.06,fz+0.004,head);
  }
  g.scale.setScalar(s);
  const a={group:g,head,headSizeK:headS/0.54,armL,armR,legL,legR,torso,eyeL,eyeR,browL,browR,mouth,mouthMat,expr:'neutral',
           blinkAt:cfg.blinkAt??1.7,blinkRate:cfg.blinkRate??3.6,cfg};
  setFace(a,cfg.expr||'neutral');
  return a;
}
// a painted feature is a decal on a curved surface: at a grazing angle it slides to the silhouette
// and reads as a black mark. the cast carries skull, hair and ear, and nothing drawn on it.
const FACE_PART_NAMES=['Eye','EyeSocket','Pupil','EyeLid','EyeHighlight','Brow','Mouth'];
function stripFace(a){
  if(!a) return a;
  [a.eyeL,a.eyeR,a.browL,a.browR,a.mouth].forEach(q=>{ if(q) q.visible=false; });
  // the approved cast builds its face as named meshes on the model (cast.js), so on a cast actor
  // the quads above are all undefined and this is the list that actually removes the face
  if(a.model) a.model.traverse(o=>{ if(o.isMesh && FACE_PART_NAMES.includes(o.name)) o.visible=false; });
  a.noFace=true; return a;
}
function setFace(a,kind){
  if(a.noFace){ [a.eyeL,a.eyeR,a.browL,a.browR,a.mouth].forEach(q=>{ if(q) q.visible=false; }); return; }
  if(a.userData && a.userData.bakedFace) return;   // the approved cast carries its face in the mesh
  if(a.expr===kind) return;
  const e=EXPR[kind]||EXPR.neutral;
  a.expr=kind;
  a.browL.rotation.z=e.brow*0.6+(a.browL.userData.tilt||0);
  a.browR.rotation.z=-e.brow*0.6+(a.browR.userData.tilt||0);
  a.browL.position.y=0.112*(a.headSizeK||1)+e.browY; a.browR.position.y=0.104*(a.headSizeK||1)+e.browY;
  a.eyeL.scale.set(1,e.eye,1); a.eyeR.scale.set(1,e.eye,1);
  a.mouthMat.map=faceTexMouth(e.curve,e.open); a.mouthMat.needsUpdate=true;
  a.mouth.scale.y=1+e.open*0.5;
  a.mouth.position.y=-0.145*(a.headSizeK||1)-e.open*0.02;
}
function blink(a,t){
  const p=mod(t+a.blinkAt,a.blinkRate);
  const b=p<0.13?Math.sin(p/0.13*Math.PI):0;
  a.eyeL.scale.y=(a.eyeL.userData.ey??1)*(1-b*0.92);
  a.eyeR.scale.y=a.eyeL.scale.y;
}
function pose(a,x,z,ry=0,y){                                  // no default: the ground comes from the set
  if(y===undefined) y=(typeof floorAt==='function')?floorAt(x,z):2.4;
  a.group.position.set(x,y,z); a.group.rotation.y=ry;
  a.armL.rotation.set(0,0,0); a.armR.rotation.set(0,0,0);
  a.legL.rotation.set(0,0,0); a.legR.rotation.set(0,0,0);
  a.head.rotation.set(0,0,0);
  return a;
}
// the second joint, where the rig has one. the film's own cast has no knees and is left alone.
function kneeOf(a,side){ const L=side==='L';
  const leg=L?a.legL:a.legR;
  return (leg&&leg.knee)||(L?a.kneeL:a.kneeR)||null; }
function elbowOf(a,side){ const L=side==='L';
  const arm=L?a.armL:a.armR;
  return (arm&&arm.elbow)||(L?a.elbowL:a.elbowR)||null; }
// knee flexion through one stride, in radians, from the hip's own phase.
// u = cos(p) runs 0 at toe-off -> 1 at mid-swing -> 0 at heel strike -> -1 at mid-stance, so the
// knee folds hardest a quarter cycle after the foot leaves the ground and is straight as it plants;
// the small stance fold is the weight coming onto the leg.
const KNEE_SWING=0.95, KNEE_STANCE=0.20, ELBOW_BASE=0.22, ELBOW_SWING=0.55;
function kneeFlex(u){ const u2=u*u; return -(u>0? KNEE_SWING*u2 : KNEE_STANCE*u2); }
function elbowFlex(fwd){ return -(ELBOW_BASE+ELBOW_SWING*Math.max(0,fwd)); }   // fwd 0..1, arm coming forward
function walk(a,t,speed=1.6,amp=0.55,baseY){                  // no default: the ground comes from where the actor already stands
  if(baseY===undefined) baseY=(a.group&&isFinite(a.group.position.y))?a.group.position.y:0;
  const p=t*speed*Math.PI*2, s=Math.sin(p), c=Math.cos(p);
  a.legL.rotation.x=s*amp; a.legR.rotation.x=-s*amp;
  a.armL.rotation.x=-s*amp*0.8; a.armR.rotation.x=s*amp*0.8;
  // a limb that only swings from the hip is a pendulum: the knee and elbow answer it
  const knL=kneeOf(a,'L'), knR=kneeOf(a,'R'), elL=elbowOf(a,'L'), elR=elbowOf(a,'R');
  if(knL) knL.rotation.x=kneeFlex(c);
  if(knR) knR.rotation.x=kneeFlex(-c);
  if(elL) elL.rotation.x=elbowFlex(-s);
  if(elR) elR.rotation.x=elbowFlex(s);
  a.group.position.y=baseY+Math.abs(Math.sin(p))*0.045;
}
// ================================================================ WORLD
const winMats=[];
// ---- real facade textures (CC0, Poly Haven). one tile is about 3.2 units of wall.
const TEXC={};
function texLoad(url,srgb){
  const t=new THREE.TextureLoader().load(url);
  t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=8;
  if(srgb) t.colorSpace=THREE.SRGBColorSpace;
  return t;
}
function facadeMat(id,w,h,tint){
  const key=id+'|'+w.toFixed(1)+'x'+h.toFixed(1)+'|'+tint;
  if(TEXC[key]) return TEXC[key];
  const map=texLoad('/assets/tex/'+id+'_diff_1k.jpg',true);
  const nor=texLoad('/assets/tex/'+id+'_nor_gl_1k.jpg',false);
  const rgh=texLoad('/assets/tex/'+id+'_rough_1k.jpg',false);
  const rx=Math.max(2,Math.round(w/2.6)), ry=Math.max(3,Math.round(h/2.6));
  for(const t of [map,nor,rgh]) t.repeat.set(rx,ry);
  const m=new THREE.MeshStandardMaterial({color:tint,map,normalMap:nor,roughnessMap:rgh,
    roughness:0.95,metalness:0.0,normalScale:new THREE.Vector2(2.0,2.0)});
  TEXC[key]=m; return m;
}
// glass is a mirror first: it takes the hour from the sky instead of being painted with it
const GLASS={};
window.GLASSMATS=GLASS; window.LITMATS=[];   // so a test can point at the panes directly
function glassMat(lit,rnd){
  if(lit){
    const c=0xffd9a0;
    const w2=0.55+Math.random()*0.45;
    const lm=new THREE.MeshStandardMaterial({color:0x3a2a18,emissive:new THREE.Color(c).multiplyScalar(w2),
      emissiveIntensity:2.6,roughness:0.22,metalness:0.0,envMapIntensity:0.4});
    window.LITMATS.push(lm); return lm;
  }
  const k=rnd?Math.round(rnd()*3):0;
  if(GLASS[k]) return GLASS[k];
  const tint=[0x8fa2b2,0x98a4b0,0x8498aa,0xa0acb4][k];
  const m=new THREE.MeshStandardMaterial({color:tint,roughness:0.06,metalness:0.9,
    envMapIntensity:2.6});
  GLASS[k]=m; return m;
}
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
deckMat.map=COBBLE.clone(); deckMat.map.repeat.set(34,17); deckMat.map.needsUpdate=true;
deckMat.bumpMap=GRAIN.clone(); deckMat.bumpMap.repeat.set(119,61); deckMat.bumpMap.needsUpdate=true;
deckMat.bumpScale=0.026;
const deck=box(160,2.4,80,deckMat,0,1.2,40,ground); deck.castShadow=false;
const wallMat=new THREE.MeshStandardMaterial({map:STONE,color:0xc8c0b0,roughness:0.95});
wallMat.map=STONE.clone(); wallMat.map.repeat.set(3.7,1.35); wallMat.map.needsUpdate=true;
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
const stalls=[];        // market stalls, so a close-up can drop one that crops into a floating plank
const windowBoxes=[];   // flower boxes, likewise
function cottage(x,z,w,d,h,opts={}){
  const g2=new THREE.Group(); g2.position.set(x,2.4,z); g2.rotation.y=opts.ry||0; ground.add(g2);
  const wallM=plaster(opts.color??0xf0e4cc);
  box(w,h,d,wallM,0,h/2,0,g2);
  box(w+0.2,0.5,d+0.2,MAT.stoneDark,0,0.25,0,g2);
  const rH=opts.roofH??(w*0.42), over=0.55;
  const roofBase=new THREE.Color(opts.roof??0xc05a38).lerp(new THREE.Color(0xffffff),0.34);
  const roofM=new THREE.MeshStandardMaterial({map:SLATE,color:roofBase,roughness:0.72,metalness:0.05});
  roofM.map=SLATE.clone(); roofM.map.repeat.set(3,2); roofM.map.needsUpdate=true;
  const slope=Math.atan2(rH,(w/2+over));
  const slopeLen=Math.hypot(w/2+over,rH);
  const courses=9;
  for(const sgn of [-1,1]){
    const grp=new THREE.Group();
    grp.position.set(0,h+rH,0);
    grp.rotation.z=sgn>0?-slope:slope;
    g2.add(grp);
    const segLen=slopeLen/courses+0.03;
    for(let c=0;c<courses;c++){
      const off=(c+0.5)*(slopeLen/courses);
      const tile=box(segLen,0.10,d+over*2,roofM,sgn*off,0.03,0,grp);
      // shadow lip under each course so the tiles read as courses, not one mass
      box(segLen*0.98,0.05,d+over*2+0.01,new THREE.MeshStandardMaterial({color:0x2a2320,roughness:0.95}),
          sgn*off, -0.035, 0, grp);
    }
  }
  // ridge cap
  const ridge=new THREE.Mesh(new THREE.CylinderGeometry(0.16,0.16,d+over*2,10),MAT.slate);
  ridge.rotation.x=Math.PI/2; ridge.position.set(0,h+rH+0.06,0); ridge.castShadow=true; g2.add(ridge);
  // eave gutter + downpipe on the front
  for(const sgn of [-1,1]){
    const gut=new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.09,d+over*2,8),MAT.iron);
    gut.rotation.x=Math.PI/2;
    gut.position.set(sgn*(w/2+over-0.06), h-0.06, 0); g2.add(gut);
  }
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
  const paintedWood = new THREE.MeshStandardMaterial({map:WOOD,color:new THREE.Color(doorCol).lerp(new THREE.Color(0xffffff),0.22),roughness:0.74,bumpMap:GRAIN,bumpScale:0.018});
  rbox(1.0,2.0,0.14,0.025,MAT.woodDark,doorX,1.0,dz,g2);
  for(let i=0;i<5;i++) rbox(0.189,1.94,0.06,0.012,paintedWood,doorX+(i-2)*0.193,1.0,dz+0.068,g2);
  for(const y of [0.28,1.64]) rbox(0.91,0.090,0.06,0.014,paintedWood,doorX,y,dz+0.10,g2);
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
    // recess: a dark reveal box sunk into the wall, the pane behind the
    // wall face, then a frame standing slightly proud around the opening
    box(ww+0.10,wh+0.10,0.16,MAT.stoneDark,wx,wy,wz-0.10,g2);          // reveal / shadow
    box(ww,wh,0.06,winM,wx,wy,wz-0.16,g2);                             // pane, recessed
    box(ww+0.22,0.10,0.10,MAT.woodDark,wx,wy+wh/2+0.07,wz+0.01,g2);    // head
    box(ww+0.22,0.10,0.10,MAT.woodDark,wx,wy-wh/2-0.07,wz+0.01,g2);    // sill rail
    box(0.10,wh+0.24,0.10,MAT.woodDark,wx-ww/2-0.06,wy,wz+0.01,g2);    // jamb L
    box(0.10,wh+0.24,0.10,MAT.woodDark,wx+ww/2+0.06,wy,wz+0.01,g2);    // jamb R
    box(0.07,wh,0.10,MAT.woodDark,wx,wy,wz-0.02,g2);                   // centre mullion
    box(ww,0.06,0.10,MAT.woodDark,wx,wy,wz-0.02,g2);                   // transom
    box(ww+0.30,0.12,0.26,MAT.stone,wx,wy+wh/2+0.15,wz+0.03,g2);       // lintel
    box(ww+0.34,0.10,0.30,MAT.stone,wx,wy-wh/2-0.16,wz+0.05,g2);       // sill
    const sm=M(shCol,{roughness:0.8});
    const s1=box(ww*0.52,wh*1.02,0.07,sm,wx-ww*0.78,wy,wz+0.08,g2); s1.rotation.y=0.35;
    const s2=box(ww*0.52,wh*1.02,0.07,sm,wx+ww*0.78,wy,wz+0.08,g2); s2.rotation.y=-0.35;
    // window box with flowers - kept in a list so a close-up can drop the ones it would crop
    // into floating plates
    const fb=new THREE.Group(); g2.add(fb); windowBoxes.push(fb);
    box(ww*1.1,0.22,0.3,M(0x6a4a34,{roughness:0.9}),wx,wy-wh/2-0.22,wz+0.16,fb);
    for(let i=0;i<4;i++){
      const fm=M([0xd0403a,0xe07a9a,0xe8c84a][i%3],{roughness:0.9});
      const s=new THREE.Mesh(new THREE.SphereGeometry(0.11,7,6),fm);
      s.position.set(wx-0.32+i*0.22, wy-wh/2-0.10, wz+0.18); fb.add(s);
    }
  };
  const floors=h>8?3:2;
  for(let fi=0;fi<floors;fi++){
    const fy=h*(0.30+fi*0.26);
    if(fi===0 && opts.awning) continue;
    addWin(w*0.24,fy,dz);
    if(d>5) addWin(-w*0.22,fy+0.1,dz);
  }
  const addSideWin=(sx,wy,wz,ww=0.85,wh=1.0)=>{
    const x0=sx*(w/2);
    box(0.16,wh+0.10,ww+0.10,MAT.stoneDark,x0-sx*0.08,wy,wz,g2);        // reveal
    box(0.06,wh,ww,winM,x0-sx*0.14,wy,wz,g2);                            // pane, recessed
    box(0.10,0.10,ww+0.22,MAT.woodDark,x0+sx*0.01,wy+wh/2+0.07,wz,g2);   // head
    box(0.10,0.10,ww+0.22,MAT.woodDark,x0+sx*0.01,wy-wh/2-0.07,wz,g2);   // sill rail
    box(0.10,wh+0.24,0.10,MAT.woodDark,x0+sx*0.01,wy,wz-ww/2-0.06,g2);   // jamb
    box(0.10,wh+0.24,0.10,MAT.woodDark,x0+sx*0.01,wy,wz+ww/2+0.06,g2);   // jamb
    box(0.10,wh,0.07,MAT.woodDark,x0-sx*0.02,wy,wz,g2);                  // mullion
    box(0.26,0.12,ww+0.30,MAT.stone,x0+sx*0.03,wy+wh/2+0.15,wz,g2);      // lintel
    box(0.30,0.10,ww+0.34,MAT.stone,x0+sx*0.05,wy-wh/2-0.16,wz,g2);      // sill
  };
  for(const sx of [-1,1]){
    const n=Math.max(1,Math.round(d/4));
    for(let k=0;k<n;k++){
      const wz=(k+0.5)*(d/n)-d/2;
      addSideWin(sx,h*0.6,wz);
    }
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
stalls.push(stall(-9,12,0.10,0xf0e0c0,0xc0402a));
stalls.push(stall(11,14,-0.12,0xf0e0c0,0x2f6b6a));
stalls.push(stall(-13,30,0.22,0xf0e0c0,0xd8a03a));
stalls.push(stall(13,32,-0.18,0xf0e0c0,0x3a5a8a));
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
  const enamel=M(0x303d40,{metalness:0.45,roughness:0.52});
  cyl(0.091,0.13,4.6,10,enamel,0,2.3,0,g2);
  cyl(0.16,0.22,0.46,10,enamel,0,0.23,0,g2);
  for (const y of [0.52,1.02,4.26]) cyl(0.127,0.127,0.048,10,MAT.bronzeDark,0,y,0,g2);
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
// ================================================================ EXTRA SETS (Quiet Hour)
const HALL_POS=V(1000,0,0);
const CITY_POS=V(1400,0,0);

// Rooms declare their own bounds and their own floor. An actor or a camera placed inside one
// reads the floor from the room, so nothing can be placed at zero by omission, and a camera can
// never be solved to a point outside the walls.
const ROOMS=[
  {name:'hall', base:HALL_POS, min:V(-1.3,0.02,-7.0), max:V(1.3,3.0,7.0), long:'z'},
];

// ---- the house at night: hallway, doors, flour
const hall=new THREE.Group(); hall.position.copy(HALL_POS); scene.add(hall);
{
  const wm=new THREE.MeshStandardMaterial({map:PLASTER.clone(),color:0xe8dcc4,roughness:0.95});
  wm.map.repeat.set(3,2); wm.map.needsUpdate=true;
  box(0.2,3.0,14,wm,-1.3,1.5,0,hall);
  box(0.2,3.0,14,wm,1.3,1.5,0,hall);
  box(2.6,3.0,0.2,wm,0,1.5,-7,hall);
  box(2.6,3.0,0.2,wm,0,1.5,7,hall);
  box(2.6,0.2,14,MAT.woodDark,0,3.0,0,hall);
  const fm=new THREE.MeshStandardMaterial({map:WOOD.clone(),color:0x9a6a40,roughness:0.9});
  fm.map.repeat.set(2,7); fm.map.needsUpdate=true;
  const fl=new THREE.Mesh(new THREE.PlaneGeometry(2.6,14),fm);
  fl.rotation.x=-Math.PI/2; fl.position.y=0.02; fl.receiveShadow=true; hall.add(fl);
  // runner rug
  const rug=new THREE.Mesh(new THREE.PlaneGeometry(1.2,11),M(0x6a2f2a,{roughness:1}));
  rug.rotation.x=-Math.PI/2; rug.position.set(0,0.03,0); hall.add(rug);
  // doors
  for(const side of [-1,1]) for(const z of [-4.6,-2.0,1.4,4.6]){
    const d=new THREE.Group(); d.position.set(side*1.28,0,z); d.rotation.y=side>0?-Math.PI/2:Math.PI/2; hall.add(d);
    const doorWood=new THREE.MeshStandardMaterial({map:WOOD,color:0x824a36,roughness:0.80,bumpMap:GRAIN,bumpScale:0.018});
    rbox(1.0,2.2,0.12,0.018,MAT.woodDark,0,1.1,0,d);
    for (const k of [-1,1]) rbox(0.105,2.17,0.055,0.012,doorWood,k*0.445,1.1,0.085,d);
    for (const y of [0.09,1.12,2.12]) rbox(0.84,0.13,0.064,0.014,doorWood,0,y,0.09,d);
    for (const y of [0.60,1.62]) rbox(0.74,0.88,0.052,0.018,doorWood,0,y,0.061,d);
    box(1.16,0.16,0.2,M(0xd8ccb4,{roughness:0.9}),0,2.28,0,d);
    box(0.08,0.08,0.16,MAT.bronze,0.34,1.05,0.06,d);
    box(0.9,0.06,0.14,MAT.woodDark,0,0.03,0.02,d);
  }
  // wall lamps
  for(const z of [-5.4,5.4]){
    const lg=new THREE.Group(); lg.position.set(1.2,2.2,z); hall.add(lg);
    box(0.14,0.36,0.14,MAT.iron,0,0,0,lg);
    box(0.24,0.3,0.24,lampMat(0xffcf90,2.4),0,0.26,0,lg);
    const gl=sprite(glowTex(255,190,120),0xffc890,2.0,lg,0.5); gl.position.y=0.26;
    const pl=new THREE.PointLight(0xffb070,9,7,2); pl.position.set(1.2,2.4,z); hall.add(pl);
  }
  // flour spill and footprints
  const flour=cvTex(256,256,(g,w,h)=>{
    g.clearRect(0,0,w,h);
    const rg=g.createRadialGradient(128,128,0,128,128,120);
    rg.addColorStop(0,'rgba(240,236,224,0.95)');
    rg.addColorStop(0.6,'rgba(235,230,218,0.55)');
    rg.addColorStop(1,'rgba(230,226,214,0)');
    g.fillStyle=rg; g.fillRect(0,0,w,h);
    const R=seeded(41);
    // dust, not gravel: fewer, larger, softer grains. Small hard dots at this scale read as
    // white blobs stuck to the carpet rather than flour scattered on it.
    for(let i=0;i<34;i++){ g.fillStyle=`rgba(250,248,240,${0.05+R()*0.07})`; g.beginPath(); g.arc(R()*w,R()*h,R()*5+2.5,0,7); g.fill(); }
  });
  const spill=new THREE.Mesh(new THREE.PlaneGeometry(2.0,2.4),new THREE.MeshBasicMaterial({map:flour,transparent:true,opacity:0.85,depthWrite:false}));
  spill.rotation.x=-Math.PI/2; spill.position.set(-0.2,0.05,3.4); hall.add(spill);
  const prints=new THREE.Group(); hall.add(prints);
  // Footprints were tried here twice and read as white blobs at this scale both times. Main's
  // call: a clean carpet beats a speckled one. The spill carries the beat on its own.
  hall.userData={spill,prints};
  hall.userData={spill,prints};
}

// ---- the city, years later
const city=new THREE.Group(); city.position.copy(CITY_POS); scene.add(city);
{
  // a flat colour plane forty per cent of the frame reads as nothing at all. the pavement gets
  // slabs, joints and grain, so the emptiest shot in the film has something under the camera.
  const paveTex=cvTex(512,512,(g)=>{
    g.fillStyle='#9a9a96'; g.fillRect(0,0,512,512);
    g.strokeStyle='rgba(58,58,62,0.62)'; g.lineWidth=4;
    for(let r=0;r<4;r++){
      const y=r*128;
      g.beginPath(); g.moveTo(0,y); g.lineTo(512,y); g.stroke();
      const off=(r%2)*128;
      for(let i=0;i<3;i++){ const x=(off+i*256)%512; g.beginPath(); g.moveTo(x,y); g.lineTo(x,y+128); g.stroke(); }
    }
    for(let i=0;i<3200;i++){
      const x=Math.random()*512,y=Math.random()*512,v=86+Math.random()*58|0;
      g.fillStyle=`rgba(${v},${v},${v-4},0.18)`; g.fillRect(x,y,2,2);
    }
    // a damp patch, so the ground is not one value corner to corner
    const dg=g.createRadialGradient(150,360,20,150,360,190);
    dg.addColorStop(0,'rgba(52,54,58,0.20)'); dg.addColorStop(1,'rgba(52,54,58,0)');
    g.fillStyle=dg; g.fillRect(0,0,512,512);
  });
  paveTex.wrapS=paveTex.wrapT=THREE.RepeatWrapping; paveTex.repeat.set(16,6.4); paveTex.anisotropy=16;
  const paveM=new THREE.MeshStandardMaterial({color:0x9a9a96,roughness:0.95,map:paveTex});
  const pave=new THREE.Mesh(new THREE.PlaneGeometry(60,26),paveM);
  pave.rotation.x=-Math.PI/2; pave.receiveShadow=true; city.add(pave);
  const roadM=new THREE.MeshStandardMaterial({color:0x3a3a3e,roughness:0.9});
  const road=new THREE.Mesh(new THREE.PlaneGeometry(60,9),roadM);
  road.rotation.x=-Math.PI/2; road.position.set(0,0.01,10.5); city.add(road);
  for(let i=-7;i<=7;i++){ const d=box(1.8,0.02,0.16,M(0xe8e8e0,{roughness:0.9}),i*3.6,0.02,10.5,city); }
  // kerb
  box(60,0.18,0.4,paveM,0,0.09,5.9,city);
  // tall buildings. the walls are real CC0 facade scans from Poly Haven (assets/tex/, albedo +
  // normal + roughness), the glass mirrors the sky instead of being painted, and every window sits
  // in a reveal rather than on the wall like a sticker. the street itself is unchanged.
  const R=seeded(303);
  const WALL_IDS=['brick_wall_001','brick_wall_08','castle_brick_02_white','clay_plaster','brick_wall_001','beige_wall_001'];
  const TINT=[0xf2ece2,0xe6ddd0,0xf0e8dc,0xdcd4c6,0xe8e0d4,0xf4eee4];
  const frameMats=[M(0x6e6a62,{roughness:0.94}),M(0x7a746a,{roughness:0.92}),M(0x5e5a54,{roughness:0.95})];
  for(const side of [-1,1]){
    for(let i=0;i<6;i++){
      const w=7+R()*3, h=14+R()*14, d=6+R()*3;
      const bx=side*(12+R()*2), bz=-12+i*7;
      const wid=WALL_IDS[(i+(side>0?1:0))%WALL_IDS.length];
      const wm=facadeMat(wid,w,h,TINT[(i*2+(side>0?1:0))%TINT.length]);
      const b=box(w,h,d,wm,bx,h/2,bz,city);
      const fm2=frameMats[(i+(side>0?2:0))%frameMats.length];
      const rows=Math.floor(h/3.2), colsN=3;
      const rnd=seeded(900+i*17+(side>0?3:0));
      for(let r=0;r<rows;r++) for(let c=0;c<colsN;c++){
        const jitter=(rnd()-0.5)*0.10;                        // no street has one window repeated
        const ww=1.10+jitter, wh=1.34+jitter*0.6;
        const wx=bx-side*(w/2+0.03), wy=2.2+r*3.2, wz=bz-d/2+(c+1)*(d/(colsN+1));
        const lit=rnd()<0.34;
        // a ring, not a slab: four bars leave the opening clear so the glass behind is visible
        const bw=0.09;
        // the wall is a solid box, so anything placed behind its face is inside the geometry and
        // invisible: the old glass sat 0.10 inside the wall and put 658 red pixels on screen for
        // 59 lit panes, and not one unlit pane showed anywhere. glass now sits on the face with the
        // bars proud of it, which is how a punched opening actually reads
        box(0.10,bw,ww+bw*2,fm2,wx-side*0.03,wy+wh/2+bw/2,wz,city);        // head
        box(0.10,bw,ww+bw*2,fm2,wx-side*0.03,wy-wh/2-bw/2,wz,city);        // foot
        box(0.10,wh,bw,fm2,wx-side*0.03,wy,wz-ww/2-bw/2,city);             // jamb
        box(0.10,wh,bw,fm2,wx-side*0.03,wy,wz+ww/2+bw/2,city);             // jamb
        const gm=glassMat(lit,rnd);
        box(0.04,wh,ww,gm,wx+side*0.02,wy,wz,city);                        // glass, just inside the reveal
        if(rnd()<0.45) box(0.05,wh,0.05,fm2,wx-side*0.01,wy,wz,city);      // a mullion, not on every window
        if(rnd()<0.30) box(0.05,0.05,ww*0.94,fm2,wx-side*0.01,wy+wh*0.22,wz,city); // transom
        box(0.30,0.10,ww+bw*2+0.14,fm2,wx-side*0.04,wy-wh/2-bw-0.07,wz,city); // sill with real depth
        if(rnd()<0.22) box(0.04,wh*0.7,ww*0.8,M(0x2a2622,{roughness:1.0}),wx+side*0.01,wy-wh*0.1,wz,city); // a blind
      }
    }
  }
  // street furniture
  const bench=new THREE.Group(); bench.position.set(-4,0,4.6); city.add(bench);
  box(2.0,0.12,0.6,MAT.woodDark,0,0.45,0,bench);
  box(2.0,0.6,0.12,MAT.woodDark,0,0.75,-0.24,bench);
  for(const sx of [-0.8,0.8]) box(0.1,0.45,0.5,MAT.iron,sx,0.22,0,bench);
  // bin
  cyl(0.32,0.28,0.9,10,M(0x3a4a3a,{roughness:0.9}),3.0,0.45,4.4,city);
  // traffic light
  const tl=new THREE.Group(); tl.position.set(6.0,0,6.2); city.add(tl);
  cyl(0.09,0.11,4.2,8,MAT.iron,0,2.1,0,tl);
  box(0.5,1.2,0.4,M(0x2a2a2e,{roughness:0.7}),0,4.4,0,tl);
  const lampCols=[0xd04030,0xe0b040,0x40b060];
  lampCols.forEach((c,i)=>{
    const l=box(0.22,0.22,0.08,new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:i===2?1.6:0.15}),0,4.78-i*0.34,0.22,tl);
  });
  // street lamps
  for(const x of [-9,9]){
    const g2=new THREE.Group(); g2.position.set(x,0,4.2); city.add(g2);
    cyl(0.1,0.14,5.2,8,MAT.iron,0,2.6,0,g2);
    box(0.7,0.16,0.3,MAT.iron,0,5.2,0.2,g2);
    box(0.4,0.16,0.5,lampMat(0xfff0d0,0.4),0,5.05,0.45,g2);
  }
  // shop front with awning
  const shop=new THREE.Group(); shop.position.set(-12,0,-2); city.add(shop);
  box(8,4.0,0.3,M(0xe0d8c8,{roughness:0.9}),0,2.0,0,shop);
  box(8.2,0.2,1.6,M(0xb03a30,{roughness:0.9}),0,3.4,0.9,shop);
  box(6.0,2.2,0.2,new THREE.MeshStandardMaterial({color:0x2a3a44,roughness:0.25,metalness:0.5}),0,1.5,0.22,shop);
  // a few planters
  for(const x of [-6,2,7]){
    box(1.0,0.6,1.0,M(0x8a8a84,{roughness:0.95}),x,0.30,6.6,city);
    cyl(0.06,0.08,0.5,6,M(0x5a4a34,{roughness:0.9}),x,0.82,6.6,city);
    const bush=new THREE.Mesh(new THREE.SphereGeometry(0.38,10,8),M(0x3f6a3a,{roughness:0.95}));
    bush.scale.set(1,0.8,1); bush.position.set(x,1.16,6.6); city.add(bush);
  }
}
// ================================================================ CAST
const CAST={};
const boy=makeActor('ethan');
const grandad=makeActor('grey_haired');
const father=makeActor('flat_cap_man');
const ringer=makeActor('dark_cap_man');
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
      expr:'neutral',
      hairId:['buzzed','simple_parted','buns','ponytail','short_punk','long','dread_ponytail','side_parting','long_flat','upcomb'][i%10],
      hairSeed:i*13+2,
      faceVar:{eyeGap:0.92+((i*13)%7)*0.028, eyeScale:0.92+((i*5)%5)*0.045,
               browW:0.9+((i*11)%6)*0.06, mouthW:0.9+((i*3)%5)*0.055, browY:((i*7)%3-1)*0.006}
    };
    if(isDress){ cfg.skirt=dresses[i%dresses.length]; }
    else if(i%4===0){ cfg.topHat=hats[i%hats.length]; cfg.moustache=0x2a1c14; }
    else if(i%5===2){ cfg.apron=0xf0ece0; }
    else if(i%3===0){ cfg.cap=hats[i%hats.length]; }
    const a=makeActor(CROWD_KEYS[i%CROWD_KEYS.length]);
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
let shadowAnchor=null;   // world point the shadow frustum must contain, set per frame by renderAt
const keyL=new THREE.DirectionalLight(0xbcd2ff,1.2); keyL.castShadow=true;
keyL.shadow.mapSize.set(4096,4096);
keyL.shadow.camera.left=-20; keyL.shadow.camera.right=20;   // tighter frustum: 2048 over 40 units is about 2.1 times the linear shadow resolution the film had
keyL.shadow.camera.top=20; keyL.shadow.camera.bottom=-20;
keyL.shadow.camera.near=1; keyL.shadow.camera.far=120;
keyL.shadow.bias=-0.0003; keyL.shadow.normalBias=0.012;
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

function setSky(kind){ skyMat.map=SKY[kind]; skyMat.needsUpdate=true; try{ applyHdri(kind); }catch(e){} }
function setFog(color,dens){
  // fog is the sky at a distance: colour comes from the HDRI above this shot, not a fixed hex, so
  // distance fades to the sky that is actually up there. the hex stays as the fallback before load.
  // density stays per-shot - each shot already picks air that suits its hour.
  const fc=(typeof window!=='undefined'&&window.__fogFromSky)?window.__fogFromSky:null;
  if(fc) scene.fog.color.copy(fc); else scene.fog.color.setHex(color);
  scene.fog.density=dens;
}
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
  hemi.color.setHex(0x9fc8f0); hemi.groundColor.setHex(0xa08a68); hemi.intensity=0.66;
  keyL.color.setHex(0xfff0d0); keyL.intensity=4.4; keyL.position.set(30,46,-36); keyL.target.position.set(-2,4,20);
  rimL.color.setHex(0xffc89a); rimL.intensity=0.55; rimL.position.set(28,22,40);
  fillL.color.setHex(0xb0cce8); fillL.intensity=0.35; fillL.position.set(20,12,30);
}
// Three rigs the film was missing. The bar is that the value range changes between scenes rather
// than being one sun from one side: a low raking key with long shadows, a dusk key that leaves the
// top of the frame dark, and an interior lit by the lamp that is actually in the shot.
function duskRig(){
  setSky('dusk'); setFog(0x8a7a90,0.010);
  hemi.color.setHex(0x8a90b0); hemi.groundColor.setHex(0x4a4038); hemi.intensity=0.42;
  keyL.color.setHex(0xff9a5a); keyL.intensity=2.6; keyL.position.set(-34,7,-22); keyL.target.position.set(2,3,18);
  rimL.color.setHex(0x6a86c0); rimL.intensity=1.1; rimL.position.set(26,16,30);
  fillL.color.setHex(0x4a5878); fillL.intensity=0.22; fillL.position.set(14,6,26);
}
function dawnRig(){
  setSky('dawn'); setFog(0xc8d0d8,0.006);
  hemi.color.setHex(0xb8c8d8); hemi.groundColor.setHex(0x6a5f50); hemi.intensity=0.55;
  keyL.color.setHex(0xffe0b0); keyL.intensity=2.0; keyL.position.set(38,9,-28); keyL.target.position.set(-4,3,16);
  rimL.color.setHex(0xffc890); rimL.intensity=1.4; rimL.position.set(-30,14,26);
  fillL.color.setHex(0x9ab0c8); fillL.intensity=0.30; fillL.position.set(-16,8,22);
}
function lamplitRig(base){
  const b=base||V(1000,0,0);
  setSky('night'); setFog(0x14161f,0.03);
  hemi.color.setHex(0x2a3048); hemi.groundColor.setHex(0x1a1612); hemi.intensity=0.30;
  keyL.color.setHex(0xffb060); keyL.intensity=3.4;
  keyL.position.set(b.x+1.05,b.y+2.35,b.z+4.6); keyL.target.position.set(b.x,b.y+1.0,b.z+2.6);
  rimL.color.setHex(0x3a4a70); rimL.intensity=0.45; rimL.position.set(b.x-0.8,b.y+2.6,b.z-2.0);
  fillL.color.setHex(0x203040); fillL.intensity=0.12; fillL.position.set(b.x,b.y+1.2,b.z+6.0);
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
  // The key's shadow frustum follows the shot. A fixed plus/minus 20 box centred on a fixed target
  // left the crowd outside it, so the figures never landed a shadow on the paving while the wall
  // kept one. The light DIRECTION is preserved: only the frustum and the target move.
  {
    const dir=keyL.position.clone().sub(keyL.target.position).normalize();
    // The key must clear the building row or the subject stands in the buildings' shade and has no
    // shadow of its own to throw. Measured per shot: at 45 degrees 68 of 104 sampled subjects are
    // clear, at 60 degrees 85, and above 80 the sun is overhead and the long shadow is gone. 60 is
    // the compromise main picked. The azimuth is the rig's and never moves.
    // Any exterior set, not just the street: the city shots hide `world` and show `city`, and gating
    // on world alone left them at the rig's 41.8 degrees, which is why the figure still had no shadow
    // at 146.9 after the first pass of this fix.
    if(world.visible || city.visible){
      const MIN_ELEV=Math.sin(60*Math.PI/180);
      const h=Math.hypot(dir.x,dir.z);
      if(dir.y<MIN_ELEV && h>1e-6){
        const y=MIN_ELEV, r=Math.sqrt(Math.max(1-y*y,0));
        dir.set(dir.x/h*r, y, dir.z/h*r).normalize();
      }
    }
    const fwd=new THREE.Vector3(); cam.getWorldDirection(fwd);
    // Centre on the subject when the shot has one; fall back to a point ahead of the lens.
    const centre=shadowAnchor ? shadowAnchor.clone() : cam.position.clone().add(fwd.multiplyScalar(12));
    keyL.target.position.set(centre.x,2.4,centre.z);
    keyL.position.copy(keyL.target.position).add(dir.multiplyScalar(60));
    keyL.target.updateMatrixWorld(true); keyL.updateMatrixWorld(true);
    const half=14;
    const sc=keyL.shadow.camera;
    sc.left=-half; sc.right=half; sc.top=half; sc.bottom=-half; sc.near=1; sc.far=140;
    sc.updateProjectionMatrix();
    keyL.shadow.needsUpdate=true;
  }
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
  // crowd sway, or stand frozen
  crowd.forEach((c,i)=>{
    if(!c.group.visible) return;
    if(window.FREEZE){
      c.group.position.y=(c.userData.baseY??2.4);
      if(c.torso) c.torso.scale.y=1;
      return;
    }
    c.group.position.y=(c.userData.baseY??2.4)+Math.abs(Math.sin(t*1.6+c.userData.phase))*0.02;
    if(c.head) c.head.rotation.y=Math.sin(t*0.6+c.userData.phase)*0.25;
    if(c.torso) c.torso.scale.y=1+0.02*Math.sin(t*2.2+c.userData.phase);
    const drift=Math.sin(t*0.12*c.userData.speed+c.userData.phase)*2.2;
    c.group.position.x=(c.userData.homeX??0)+drift;
    c.group.rotation.y=(c.userData.dir>0?1:-1)*Math.PI*0.5+Math.sin(t*0.3+c.userData.phase)*0.4;
    walk(c,t*c.userData.speed*0.55,1.1,0.35,c.userData.baseY??2.4);   // walk() writes position.y, so it must carry the ground height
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
// ================================================================ CAST (Quiet Hour)
const qh15=makeActor('ethan');
const mother=makeActor('ginger_woman');
const qh40=makeActor('pale_jacket');
const qhCast=[qh15,mother,qh40];
qhCast.forEach(stripFace);
window.QHCAST={qh15,mother,qh40};
window.CITY_POS_REF=()=>CITY_POS;
qhCast.forEach(a=>{ a.group.visible=false; scene.add(a.group); });
seatNecks([...cast,...crowd,...qhCast]);

// the dog
const dog=new THREE.Group();
{
  const fur=M(0x6a4a30,{roughness:0.95});
  const fur2=M(0x8a6a48,{roughness:0.95});
  const body=rbox(0.62,0.34,0.30,0.06,fur,0,0.40,0,dog);
  const head=new THREE.Group(); head.position.set(0,0.52,0.30); dog.add(head);
  rbox(0.30,0.28,0.28,0.05,fur,0,0,0,head);
  rbox(0.14,0.10,0.14,0.03,fur2,0,-0.04,0.17,head);
  const earL=rbox(0.06,0.14,0.10,0.02,fur2,-0.13,0.13,-0.02,head);
  const earR=rbox(0.06,0.14,0.10,0.02,fur2,0.13,0.13,-0.02,head);
  const eyeM=new THREE.MeshBasicMaterial({color:0x12100e});
  for(const sx of [-0.08,0.08]){
    const e=new THREE.Mesh(new THREE.SphereGeometry(0.035,8,6),eyeM);
    e.position.set(sx,0.04,0.145); head.add(e);
  }
  const legs=[];
  for(const [lx,lz] of [[-0.2,0.18],[0.2,0.18],[-0.2,-0.18],[0.2,-0.18]]){
    const l=rbox(0.10,0.34,0.10,0.03,fur,lx,0.17,lz,dog); legs.push(l);
  }
  const tail=rbox(0.08,0.08,0.30,0.03,fur2,0,0.48,-0.24,dog);
  dog.userData={head,legs,tail,earL,earR};
  dog.visible=false; scene.add(dog);
}
function dogWalk(t,speed=1.0){
  const p=t*speed*Math.PI*2;
  dog.userData.legs.forEach((l,i)=>{ l.rotation.x=Math.sin(p+i*Math.PI/2)*0.5; });
  dog.userData.tail.rotation.z=Math.sin(p*2)*0.35;
  dog.userData.head.rotation.y=Math.sin(t*1.3)*0.15;
}

// modern pedestrians for the city
const peds=[];
{
  const R=seeded(909);
  const coats=[0x2a3038,0x4a4038,0x38424a,0x5a5050,0x2f3a44,0x6a5a4a];
  const shirts=[0xe8e8e0,0xd0d8e0,0xc8c0b0,0xe0d8d0];
  for(let i=0;i<14;i++){
    const isDress=i%5===2;
    const cfg={skin:[0xe8bc95,0xf0c8a0,0xd8a880,0xc08a68][i%4],
      cloth:isDress?[0x8a4a5a,0x3a5a7a,0x6a6a3a][i%3]:shirts[i%shirts.length],
      pants:0x2a2e36, hair:[0x2a1c14,0x4a2a18,0x1a1410,0x8a7a5a][i%4],
      shoe:0x1a1a1e, scale:0.95+((i*5)%4)*0.03, expr:'flat'};
    if(isDress) cfg.skirt=[0x8a4a5a,0x3a5a7a,0x6a6a3a][i%3];
    const a=makeActor(CROWD_KEYS[i%CROWD_KEYS.length]);
    a.group.visible=false; scene.add(a.group);
    a.userData={phase:R()*6.28, speed:0.7+R()*0.5, lane:(R()-0.5)*8};
    peds.push(a);
  }
}
function placePeds(visible,t){
  peds.forEach((p,i)=>{
    p.group.visible=visible;
    if(!visible) return;
    const span=26;
    const u=mod(t*p.userData.speed*0.06+p.userData.phase,1);
    const z=-13+u*span;
    p.group.position.set(CITY_POS.x+p.userData.lane, 0, CITY_POS.z+z);
    p.group.rotation.y=Math.PI;
    walk(p,t*p.userData.speed,1.2,0.5);
  });
}

// the walker: only ever seen as a shape
const walker=stripFace(makeActor('dark_cap_man'));
walker.group.visible=false; scene.add(walker.group);
// ================================================================ SHOTS A (Quiet Hour)
const SH={};
function roomAt(x,z){
  for(const r of (typeof ROOMS!=='undefined'?ROOMS:[])){
    const lx=x-r.base.x, lz=z-r.base.z;
    if(lx>=r.min.x-0.02 && lx<=r.max.x+0.02 && lz>=r.min.z-0.02 && lz<=r.max.z+0.02) return r;
  }
  return null;
}
// the ground an actor stands on: the room's own floor when they are inside a room, the
// square's paving otherwise. Never zero, and never a caller's silent default.
function floorAt(x,z){ const r=roomAt(x,z); return r? (r.base.y + r.min.y) : 2.4; }
function camIn(base,p,l,fov){ setCam(p.clone().add(base), l.clone().add(base), fov); }
function setVisible(w,tin,cot,bed){ world.visible=w; towerIn.visible=tin; cottageIn.visible=cot; bedroom.visible=bed; }
function crowdCentre(){
  const vis=crowd.filter(c=>(c.group||c).visible);
  if(!vis.length) return V(0,2.4,20);
  const bb=new THREE.Box3();
  for(const c of vis){ const g=c.group||c; g.updateWorldMatrix(true,true); bb.expandByObject(g); }
  return bb.getCenter(new THREE.Vector3());
}
function showOnlyQH(list){ qhCast.forEach(a=>a.group.visible=false); dog.visible=false; (list||[]).forEach(a=>{ if(a===dog) dog.visible=true; else a.group.visible=true; }); }
function freezePose(){
  window.FREEZE=true;
  crowd.forEach((c,i)=>{
    if(!c.group.visible) return;
    c.group.position.y=(c.userData.baseY??2.4);
    const k=i%4;
    if(k===0){ c.armL.rotation.x=-1.2; c.armR.rotation.x=-1.2; }        // arms up, mid-gesture
    else if(k===1){ c.legL.rotation.x=0.5; c.legR.rotation.x=-0.4; c.armL.rotation.x=-0.5; }
    else if(k===2){ c.armR.rotation.x=-2.4; c.head.rotation.y=0.4; }     // hand raised
    else { c.legL.rotation.x=-0.45; c.legR.rotation.x=0.35; }
  });
}
function thawPose(){ window.FREEZE=false; }

// 1. the square, busy, before three
SH.qh_square=(t,D)=>{
  setVisible(true,false,false,false); rain.visible=false; hall.visible=false; city.visible=false;
  thawPose(); placeCrowd(true,{spread:1.0});
  showOnlyQH([]); dawnRig();
  const k=smooth(clamp(t/D,0,1));
  setCam(V(16-k*2.4,10.0-k*1.0,-18+k*3), V(-1,6.0,22), 44); shake(t,0.004);
};
// 2. the clock, one minute to
SH.qh_clock=(t,D)=>{
  setVisible(true,false,false,false); rain.visible=false; hall.visible=false; city.visible=false;
  hideCrowd(); showOnlyQH([]); dayRig();
  const k=smooth(clamp(t/D,0,1));
  setCam(V(-14+0.25*k,12.0,30.0-0.6*k), V(-14,11.5,21.4), 40); shake(t,0.002);
};
// 3. the town mid-motion
SH.qh_crowd=(t,D)=>{
  setVisible(true,false,false,false); rain.visible=false; hall.visible=false; city.visible=false;
  thawPose(); placeCrowd(true,{spread:0.85});
  // the crowd's home positions spread them across thirty-three units, most of it behind the
  // camera this beat uses. Gather them in a ring round the middle of the square, where the lens
  // is actually pointed, and turn them to it. The beat's subject is the crowd, so the crowd has
  // to be in the beat.
  // the crowd's own update writes position.x from userData.homeX every frame and walk() writes
  // position.y, so a placement that only sets position is overwritten before the frame renders.
  // Place them by their home values, which is where the update reads from.
  crowd.forEach((c,i)=>{
    const a=(i/Math.max(crowd.length,1))*Math.PI*2;
    const r=2.1+((i*7)%5)*0.34;
    const hx=-2.6+Math.cos(a)*r, hz=24.2+Math.sin(a)*r*0.5;
    c.userData.homeX=hx; c.userData.baseY=2.4;
    c.group.position.set(hx,2.4,hz);
  });
  showOnlyQH([]); dawnRig();
  const k=smooth(clamp(t/D,0,1));
  // aim at where the crowd actually stands, not at a coordinate typed before they were placed
  const cc=crowdCentre();
  // higher and further back: the well parapet sits between the old camera and the square,
  // and it cut the crowd off at the shoulders. Shoot over it.
  setCam(V(6.0-0.4*k,5.05,14.4-0.4*k), V(cc.x,cc.y+0.55,cc.z), 44); shake(t,0.004);
};
// 4. her hand on his shoulder
SH.qh_shoulder=(t,D)=>{
  setVisible(true,false,false,false); rain.visible=false; hall.visible=false; city.visible=false;
  hideCrowd(); showOnlyQH([mother,qh15]); duskRig();
  const k=smooth(clamp(t/D,0,1));
  // Blocking solved, not typed. Her reach and his stand are laid out on the camera's own
  // screen-x axis, and the lens is then aimed at their midpoint so both are in frame whatever
  // the geometry does. A mother reaching for her son is a diagonal across the lens.
  const mz=14.70, mx=-5.60;
  const lens=V(-0.40,4.02,14.30);
  const v=lens.clone().sub(V(mx,3.9,mz)).normalize();
  const side=new THREE.Vector3().crossVectors(V(0,1,0),v).normalize();   // camera screen-x in world
  pose(mother,mx,mz,Math.atan2(lens.x-mx,lens.z-mz),2.4);
  const xLocal0=V(Math.cos(mother.group.rotation.y),0,-Math.sin(mother.group.rotation.y));
  const reach=Math.sign(xLocal0.dot(side))||1;
  pose(qh15,mx,mz,Math.atan2(lens.x-mx,lens.z-mz),2.4);
  mother.legL.rotation.x=-0.16; mother.legR.rotation.x=0.10;
  mother.armR.rotation.set(0,0,0); mother.armL.rotation.set(0,0,0);
  mother.head.rotation.set(0.05,reach*0.34,0);
  mother.group.updateMatrixWorld(true);
  const joints=mother.armR.userData.limbJoints;
  const S0=mother.armR.getWorldPosition(new THREE.Vector3());
  const H0=joints.hand.getWorldPosition(new THREE.Vector3());
  const reachLen=S0.distanceTo(H0);
  // he stands one arm's length off her shoulder, on the camera's screen-x axis, so the hand
  // can land on his shoulder by construction rather than by eye
  const bpos=S0.clone().add(side.clone().multiplyScalar(reachLen*0.94)).add(V(0,2.4-S0.y,0));
  qh15.group.position.set(bpos.x,2.4,bpos.z);
  qh15.group.rotation.y=Math.atan2(lens.x-bpos.x,lens.z-bpos.z);
  qh15.group.updateMatrixWorld(true);
  // aim her whole arm at his near shoulder
  const T=qh15.armL.getWorldPosition(new THREE.Vector3());
  const dirW=T.clone().sub(S0).normalize();
  const pA=mother.group.worldToLocal(S0.clone()), pB=mother.group.worldToLocal(S0.clone().add(dirW));
  const dirL=pB.sub(pA).normalize();
  mother.armR.quaternion.setFromUnitVectors(V(0,-1,0),dirL);
  mother.group.updateMatrixWorld(true);
  const mid=V((mother.group.position.x+qh15.group.position.x)/2,(3.95+3.45)/2,(mother.group.position.z+qh15.group.position.z)/2);
  const cp=mid.clone().add(v.clone().multiplyScalar(-4.1)).add(V(0,0.30,0));
  setCam(cp,mid,46);
  // both face the lens the shot actually uses, not the probe point the blocking was laid out from
  mother.group.rotation.y=Math.atan2(cp.x-mother.group.position.x, cp.z-mother.group.position.z);
  qh15.group.rotation.y=Math.atan2(cp.x-qh15.group.position.x, cp.z-qh15.group.position.z);
  mother.group.updateMatrixWorld(true); qh15.group.updateMatrixWorld(true);
  const J=mother.armR.userData.limbJoints;
  const S1=mother.armR.getWorldPosition(new THREE.Vector3());
  const T1=qh15.armL.getWorldPosition(new THREE.Vector3());
  // two-bone solve: aim the upper arm at a point offset outward from his shoulder, then bend the
  // elbow back in, so her arm goes around him instead of straight across her own chest
  const L1=J.upper, L2=J.fore;
  const d=Math.min(Math.max(S1.distanceTo(T1),Math.abs(L1-L2)+0.02),L1+L2-0.02);
  const bend=Math.PI-Math.acos(Math.max(-1,Math.min(1,(L1*L1+L2*L2-d*d)/(2*L1*L2))));
  const aimOff=Math.asin(Math.max(-1,Math.min(1,(L2*Math.sin(bend))/d)));
  const dir0=T1.clone().sub(S1).normalize();
  const up=V(0,1,0);
  const sideW=new THREE.Vector3().crossVectors(dir0,up).normalize();
  const aimDir=dir0.clone().multiplyScalar(Math.cos(aimOff)).add(sideW.clone().multiplyScalar(-Math.sin(aimOff))).normalize();
  const qA=mother.group.worldToLocal(S1.clone()), qB=mother.group.worldToLocal(S1.clone().add(aimDir));
  mother.armR.quaternion.setFromUnitVectors(V(0,-1,0), qB.sub(qA).normalize());
  J.elbow.rotation.x=-bend;
  mother.group.updateMatrixWorld(true);
  qh15.armL.rotation.set(-0.08,0,-reach*0.10); qh15.armR.rotation.set(0.05,0,reach*0.08);
  qh15.head.rotation.set(0.14,-reach*0.30,0);
  setFace(qh15,'flat',t); setFace(mother,'worried',t);
  shake(t,0.002);
};
// 5. his face
SH.qh_boy_face=(t,D)=>{
  setVisible(true,false,false,false); rain.visible=false; hall.visible=false; city.visible=false;
  hideCrowd(); showOnlyQH([qh15]); dayRig();
  pose(qh15,-6.0,14.0,Math.PI*0.1,2.4);
  setFace(qh15,'flat',t);
  qh15.head.rotation.set(0.04,0.12+0.03*Math.sin(t*0.9),0);
  faceKeyL.intensity=0.5; faceKeyL.position.set(-5.4,3.6,12.8);
  const k=smooth(clamp(t/D,0,1));
  setCam(V(-6.02-0.05*k,4.10,17.55), V(-6.0,4.06,14.0), 34); shake(t,0.002);
};
// 6. fifteen, in the square
SH.qh_boy_square=(t,D)=>{
  setVisible(true,false,false,false); rain.visible=false; hall.visible=false; city.visible=false;
  thawPose(); placeCrowd(true,{spread:0.9});
  showOnlyQH([qh15]); dayRig();
  pose(qh15,-6.5,25.5,Math.PI*1.38,2.4);
  setFace(qh15,'flat',t);
  // mid-stride, and looking up at the tower: the same standing pose here as at 0:35.0 read as
  // the film stopping to reuse a shot
  qh15.legL.rotation.x=0.34; qh15.legR.rotation.x=-0.30;
  qh15.armL.rotation.x=-0.26; qh15.armR.rotation.x=0.22;
  qh15.head.rotation.x=-0.20; qh15.head.rotation.y=0.12;
  const k=smooth(clamp(t/D,0,1));
  setCam(V(-2.4-0.4*k,4.05,28.6-0.4*k), V(-6.5,3.95,25.5), 34); shake(t,0.004);
};
// 7. the dog pulls
SH.qh_dog=(t,D)=>{
  setVisible(true,false,false,false); rain.visible=false; hall.visible=false; city.visible=false;
  hideCrowd(); showOnlyQH([qh15,dog]); dayRig();
  pose(qh15,-6.6,17.6,Math.PI*1.35,2.4);
  qh15.armR.rotation.x=-0.45; qh15.armR.rotation.z=-0.22;  // relaxed at his side, reaching down to the dog
  setFace(qh15,'worried',t);
  dog.position.set(-5.5,2.4,16.6);
  dog.rotation.y=Math.PI*1.15;
  dogWalk(t,1.6);
  dog.userData.legs.forEach(l=>{ l.rotation.x=0.55; });
  dog.userData.head.rotation.x=-0.2;
  const k=smooth(clamp(t/D,0,1));
  setCam(V(-3.40,3.35,14.20+0.3*k), V(-6.60,3.05,17.40), 46); shake(t,0.003);
};
// 8. the clock strikes
SH.qh_strike=(t,D)=>{
  setVisible(true,false,false,false); rain.visible=false; hall.visible=false; city.visible=false;
  hideCrowd(); showOnlyQH([]); dayRig();
  tower.userData.bell.rotation.z=Math.sin(t*7.0)*0.30;
  bellRings(t, V(-14,25.2,18), 0.9, 0.8);
  // the shot needs a subject: a rope from the bell into the square and the boy hauling on it
  if(!tower.userData.rope){
    // the bell sits 23 units above the square, so no lens gets bell and boy in one frame from here:
    // the rope enters from the top of frame and reads as coming from the bell
    const r=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.05,16,8),M(0x8a7550,{roughness:0.95}));
    r.position.set(-13.2, 12.0, 21.6); world.add(r); tower.userData.rope=r;   // hangs down the tower face, into his hands
  }
  hideCrowd(); showOnlyQH([qh15]);
  pose(qh15,-13.2,22.0,0,2.4);                 // front is -Z: rotation 0 faces the tower, the lens is behind him

  qh15.armL.rotation.x=-2.55; qh15.armR.rotation.x=-2.55; qh15.head.rotation.x=-0.42;
  setFace(qh15,'flat',t);
  const k=smooth(clamp(t/D,0,1));
  const pl=(typeof planCam==='function')?planCam({subj:'boy',lens:35,fill:0.55,yaw:0.36,move:'pull',aim:0.60}):null;
  if(pl){ // tilt up a little so the rope is in the shot above him, and keep his face clear of the caption
    pl.t0.y+=1.05; pl.t1.y+=1.05; pl.p0.y+=0.25; pl.p1.y+=0.25;
    cam.position.copy(pl.p0); cam.lookAt(pl.t0); cam.fov=pl.fov; cam.updateProjectionMatrix(); shake(t,0.006); }
  else { setCam(V(-8.0,3.2,10.0), V(-14,17.0,18), 50); }
};
// 9. the town stops
SH.qh_frozen=(t,D)=>{
  setVisible(true,false,false,false); rain.visible=false; hall.visible=false; city.visible=false;
  placeCrowd(true,{spread:1.0}); freezePose();
  showOnlyQH([]); dawnRig();
  const k=smooth(clamp(t/D,0,1));
  setCam(V(13.0-1.6*k,7.0,9.0+1.6*k), V(-1.0,4.2,24.0), 48); shake(t,0.003);
};
// 10. he runs
SH.qh_run=(t,D)=>{
  setVisible(true,false,false,false); rain.visible=false; hall.visible=false; city.visible=false;
  placeCrowd(true,{spread:1.0}); freezePose();
  showOnlyQH([qh15]); dayRig();
  const k=smooth(clamp(t/D,0,1));
  // Measured in one segment: 4.66 units in 1.4 seconds, 3.33 a second, against legs of 0.487 that
  // carry 1.63 at 1.11 cycles a second - twice as fast as the legs. The distance stays (the shot
  // needs him to arrive); the cadence doubles to 2.0 cycles a second, where a 1.52 unit cycle
  // covers 3.04 and the ground agrees with the feet.
  const x=7.0-k*4.7;
  pose(qh15,x,14.0,Math.PI*1.5);
  qh15.group.position.y=2.4+Math.abs(Math.sin(t*7))*0.06;
  qh15.legL.rotation.x=Math.sin(t*12.6)*0.9; qh15.legR.rotation.x=-Math.sin(t*12.6)*0.9;
  qh15.armL.rotation.x=-Math.sin(t*12.6)*0.9; qh15.armR.rotation.x=Math.sin(t*12.6)*0.9;
  setFace(qh15,'scared',t);
  setCam(V(x+3.6,4.1,16.9), V(x,3.7,14.0), 42); shake(t,0.006);
};
// 11. past the frozen faces
SH.qh_run_faces=(t,D)=>{
  setVisible(true,false,false,false); rain.visible=false; hall.visible=false; city.visible=false;
  placeCrowd(true,{spread:0.8}); freezePose();
  showOnlyQH([qh15]); dayRig();
  const k=smooth(clamp(t/D,0,1));
  // 6.0 units in 1.43 seconds is 4.56 a second against legs carrying 2.93 - the same glide as
  // qh_run, one shot later. 4.3 units puts him at about 3.0, inside twenty percent of the legs.
  const z=18.0-k*4.3;
  pose(qh15,-4.0,z,Math.PI);
  qh15.legL.rotation.x=Math.sin(t*12.6)*0.9; qh15.legR.rotation.x=-Math.sin(t*12.6)*0.9;
  qh15.armL.rotation.x=-Math.sin(t*12.6)*0.9; qh15.armR.rotation.x=Math.sin(t*12.6)*0.9;
  qh15.group.position.y=2.4+Math.abs(Math.sin(t*7))*0.06;
  setFace(qh15,'scared',t);
  setCam(V(-4.0,3.62,z-3.40), V(-4.0,3.55,z+0.60), 44); shake(t,0.005);
};
// 12. the fountain
SH.qh_fountain=(t,D)=>{
  setVisible(true,false,false,false); rain.visible=false; hall.visible=false; city.visible=false;
  placeCrowd(true,{spread:1.0}); freezePose();
  showOnlyQH([qh15,dog]); dayRig();
  const k=clamp(t/(D*0.6),0,1);
  pose(qh15,4.15,22.9,Math.PI*0.35);
  qh15.group.position.y=2.4-0.28*smooth(k);
  qh15.legL.rotation.x=-1.3*smooth(k); qh15.legR.rotation.x=-1.1*smooth(k);
  qh15.armL.rotation.x=-0.50*smooth(k); qh15.armR.rotation.x=-0.62*smooth(k);  // arms down as he crouches, not out
  qh15.head.rotation.x=0.25;
  setFace(qh15,'worried',t);
  dog.position.set(3.35,2.4,22.2); dog.rotation.y=Math.PI*1.1;
  dogWalk(t*0.4,0.4);
  const kk=smooth(clamp(t/D,0,1));
  setCam(V(7.4-0.5*kk,3.70,24.6-0.4*kk), V(3.9,3.60,22.4), 38); shake(t,0.003);
};
// 13. every face looking
SH.qh_faces=(t,D)=>{
  setVisible(true,false,false,false); rain.visible=false; hall.visible=false; city.visible=false;
  placeCrowd(true,{spread:0.9}); freezePose();
  showOnlyQH([]); dawnRig();
  const k=smooth(clamp(t/D,0,1));
  setCam(V(-3.6,3.5,11.4-0.5*k), V(-3.9,3.5,18.0), 44); shake(t,0.003);
};
// ================================================================ SHOTS B (Quiet Hour)
// 14. the town breathes again
SH.qh_thaw=(t,D)=>{
  setVisible(true,false,false,false); rain.visible=false; hall.visible=false; city.visible=false;
  placeCrowd(true,{spread:1.0}); thawPose();
  showOnlyQH([qh15]); dayRig();
  pose(qh15,4.15,22.9,Math.PI*0.35,2.4);
  setFace(qh15,'worried',t);
  const k=smooth(clamp(t/D,0,1));
  setCam(V(9.0-1.2*k,6.4,10.0+1.2*k), V(0.5,4.0,22.0), 48); shake(t,0.004);
};
// 15. she takes him home
SH.qh_walk_home=(t,D)=>{
  setVisible(true,false,false,false); rain.visible=false; hall.visible=false; city.visible=false;
  hideCrowd(); showOnlyQH([mother,qh15]); goldenRig();
  const k=smooth(clamp(t/D,0,1));
  const z=26.0+k*1.5;
  // Measured inside one coverage segment, not across cuts: the body covers 3.95 units in 1.2
  // seconds - 3.29 a second - while the legs at 0.42 cycles a second carry 0.43. Seven times apart,
  // which no cadence can close. So the translation comes down to 1.5 units a segment (1.14 a
  // second) and the cadence comes up to 1.1 cycles a second, where the legs and the ground agree.
  pose(mother,0.6,z,Math.PI*1.0); walk(mother,t*1.22,0.9,0.4,2.4);
  pose(qh15,1.9,z+0.2,Math.PI*1.02); walk(qh15,t*1.22,0.9,0.4,2.4);
  mother.armL.rotation.x=0.1;
  setFace(mother,'sad',t); setFace(qh15,'sad',t);
  setCam(V(4.6,3.9,z-2.4), V(1.2,3.7,z+0.4), 40); shake(t,0.004);
};
// 16. something walks the hall
SH.qh_hall=(t,D)=>{
  setVisible(false,false,false,false); world.visible=false; hall.visible=true; city.visible=false;
  hideCrowd(); qhCast.forEach(a=>a.group.visible=false); dog.visible=false;
  rain.visible=false;
  const k=smooth(clamp(t/D,0,1));
  // 6.6 units in 1.31 seconds is 5.74 a second - a figure crossing a hall at ten times walking
  // pace. The walker's own cycle carries 0.58 at the cadence it had, so both ends move: the cadence
  // comes up to about 1.0 cycles a second (legs carry 1.28) and the distance down to 1.6 units
  // (body 1.22). Ratio 0.95. He crosses less of the hall; if that loses the far end, main decides.
  const z=3.4-k*1.6;
  setSky('night'); setFog(0x1a1e2c,0.02);
  hemi.color.setHex(0x5a6a88); hemi.groundColor.setHex(0x2a2620); hemi.intensity=0.85;
  keyL.intensity=0; rimL.color.setHex(0x9ab0d8); rimL.intensity=1.6; rimL.position.set(0.5,3.2,z-4.0); rimL.target.position.set(0,1.2,z); fillL.intensity=0.25;
  walker.group.visible=true;
  walker.group.position.set(HALL_POS.x+0.0,0,HALL_POS.z+z);
  walker.group.rotation.y=Math.PI;
  walk(walker,t*1.1,0.9,0.35);
  camIn(HALL_POS,V(0.15,1.75,5.2), V(0.0,1.55,z-0.6), 44); shake(t,0.003);
};
// 17. it stops at his door
SH.qh_door=(t,D)=>{
  world.visible=false; hall.visible=true; city.visible=false; towerIn.visible=false; cottageIn.visible=false; bedroom.visible=false;
  hideCrowd(); qhCast.forEach(a=>a.group.visible=false); dog.visible=false;
  setSky('night'); setFog(0x1a1e2c,0.02);
  hemi.color.setHex(0x5a6a88); hemi.intensity=0.8;
  keyL.intensity=0; rimL.color.setHex(0x9ab0d8); rimL.intensity=1.7; rimL.position.set(-1.2,2.6,-4.6); rimL.target.position.set(-0.55,1.0,-2.0); fillL.intensity=0.2;
  walker.group.visible=true;
  walker.group.position.set(HALL_POS.x-0.55,0,HALL_POS.z-2.0);
  walker.group.rotation.y=Math.PI*0.5;
  walker.armL.rotation.x=0; walker.armR.rotation.x=0;
  const k=smooth(clamp(t/D,0,1));
  camIn(HALL_POS,V(0.62,1.32,0.55+k*0.3), V(-0.1,1.05,-2.0), 40); shake(t,0.002);
};
// 18. footprints in the flour
SH.qh_flour=(t,D)=>{
  world.visible=false; hall.visible=true; city.visible=false; towerIn.visible=false; cottageIn.visible=false; bedroom.visible=false;
  hideCrowd(); qhCast.forEach(a=>a.group.visible=false); dog.visible=false;
  lamplitRig(HALL_POS);
  rimL.intensity=0.3; fillL.intensity=0.4;
  faceKeyL.intensity=0.65; faceKeyL.position.copy(HALL_POS).add(V(-0.38,1.90,5.55));
  // somebody has to be in this shot: the mother standing over the flour, looking down at it
  mother.group.visible=true;
  pose(mother,HALL_POS.x+0.10,HALL_POS.z+4.3,Math.PI,floorAt(HALL_POS.x+0.10,HALL_POS.z+4.3));
  mother.head.rotation.x=0.38; mother.armR.rotation.x=-0.55;
  setFace(mother,'worried',t);
  const k=smooth(clamp(t/D,0,1));
  const pl=(typeof planCam==='function')?planCam({subj:'mother',lens:35,fill:0.52,yaw:0.30,move:'push',aim:0.55}):null;
  if(pl){ cam.position.copy(pl.p0); cam.lookAt(pl.t0); cam.fov=pl.fov; cam.updateProjectionMatrix(); shake(t,0.002); }
  else { camIn(HALL_POS,V(0.55,0.95,5.2-k*0.6), V(-0.1,0.28,2.4), 46); shake(t,0.002); }
};
// 19. she holds him in the yard
SH.qh_yard=(t,D)=>{
  world.visible=true; hall.visible=false; city.visible=false;
  placeCrowd(false); showOnlyQH([mother,qh15]); goldenRig();
  pose(qh15,0.9,26.0,Math.PI*0.9,2.4);
  pose(mother,1.55,26.6,Math.PI*1.1,2.4);
  mother.armL.rotation.x=-0.58; mother.armL.rotation.z=0.30;
  mother.armR.rotation.x=-0.58; mother.armR.rotation.z=-0.30;  // both arms down and turned toward the boy
  qh15.armL.rotation.x=-0.42; qh15.armR.rotation.x=-0.42;
  qh15.head.rotation.x=0.25;
  setFace(qh15,'sad',t); setFace(mother,'sad',t);
  const k=smooth(clamp(t/D,0,1));
  setCam(V(5.0-0.3*k,3.95,23.4), V(1.2,3.60,26.4), 42); shake(t,0.003);
};
// 20. the real rule
SH.qh_mother_close=(t,D)=>{
  world.visible=true; hall.visible=false; city.visible=false;
  placeCrowd(false); showOnlyQH([mother]); goldenRig();
  stalls.forEach(s2=>{ s2.visible=false; });   // a stall awning crosses this lens as a floating plank
  windowBoxes.forEach(b2=>{ b2.visible=false; });  // and a flower box cropped off its window reads as a floating plate
  pose(mother,1.55,26.6,Math.PI*1.1,2.4);
  mother.head.rotation.set(0.05,0.10+0.03*Math.sin(t*0.7),0);
  setFace(mother,'grim',t);
  faceKeyL.intensity=0.55; faceKeyL.position.set(1.2,3.5,25.4);
  faceL.intensity=0.3; faceL.position.set(2.4,4.0,27.6);
  const k=smooth(clamp(t/D,0,1));
  setCam(V(3.05-0.05*k,4.55,25.15), V(1.58,3.80,26.6), 36); shake(t,0.002);
};
// 21. he listens
SH.qh_boy_listen=(t,D)=>{
  world.visible=true; hall.visible=false; city.visible=false;
  placeCrowd(false); showOnlyQH([qh15]); goldenRig();
  pose(qh15,0.9,26.0,Math.PI*0.95,2.4);
  qh15.head.rotation.set(0.10,0.12,0);
  setFace(qh15,'worried',t);
  faceKeyL.intensity=0.55; faceKeyL.position.set(0.4,3.5,25.0);
  const k=smooth(clamp(t/D,0,1));
  setCam(V(-0.50+0.05*k,4.15,23.40), V(0.9,4.02,26.0), 38); shake(t,0.002);
};
// 22. the city, at three
SH.qh_city=(t,D)=>{
  world.visible=false; hall.visible=false; cottageIn.visible=false; towerIn.visible=false; bedroom.visible=false;
  city.visible=true; rain.visible=false; hideCrowd();
  qhCast.forEach(a=>a.group.visible=false); qh40.group.visible=true; dog.visible=false;
  setSky('day'); setFog(0xc8d0d8,0.008);
  hemi.color.setHex(0xbcd0e8); hemi.groundColor.setHex(0x8a8a86); hemi.intensity=0.95;
  keyL.color.setHex(0xfff2dc); keyL.intensity=3.2; keyL.position.set(30,40,-30); keyL.target.position.set(0,2,0);
  rimL.intensity=0.4; fillL.intensity=0.35;
  placePeds(true,t);
  pose(qh40,CITY_POS.x+0.0,CITY_POS.z+2.0,Math.PI,0);
  qh40.armL.rotation.x=0; qh40.armR.rotation.x=0;
  qh40.legL.rotation.x=0; qh40.legR.rotation.x=0;
  setFace(qh40,'flat',t);
  const k=smooth(clamp(t/D,0,1));
  camIn(CITY_POS,V(6.0-1.0*k,1.78,10.4-1.2*k), V(0.0,1.28,2.0), 44); shake(t,0.004);
};
// 23. they walk around him
SH.qh_city_pass=(t,D)=>{
  world.visible=false; hall.visible=false; cottageIn.visible=false; towerIn.visible=false; bedroom.visible=false;
  city.visible=true; rain.visible=false; hideCrowd();
  qhCast.forEach(a=>a.group.visible=false); qh40.group.visible=true; dog.visible=false;
  setSky('day'); setFog(0xc8d0d8,0.008);
  hemi.color.setHex(0xbcd0e8); hemi.groundColor.setHex(0x8a8a86); hemi.intensity=0.95;
  keyL.color.setHex(0xfff2dc); keyL.intensity=3.2; keyL.position.set(30,40,-30); keyL.target.position.set(0,2,0);
  placePeds(true,t);
  // one pedestrian, behind him and to the right; the left half stays open, because that is
  // the space he is walking into and a second figure there would close the shot
  peds.forEach(p=>{ p.group.visible=false; });
  if(peds[0]){
    const p=peds[0];
    p.group.visible=true;
    p.group.position.set(CITY_POS.x+4.8,0,CITY_POS.z-1.0+mod(t*1.05,3.0));
    p.group.rotation.y=Math.PI;
    walk(p,t*1.05,1.2,0.5);
  }
  // he walks out of frame left: body turned away from the lens and into profile, so the frame
  // has a direction and the empty street is where he is going
  pose(qh40,CITY_POS.x+0.0,CITY_POS.z+1.0,-2.12,0);
  walk(qh40,t,1.15,0.30);
  qh40.group.position.y=0;
  setFace(qh40,'flat',t);
  const k=smooth(clamp(t/D,0,1));
  camIn(CITY_POS,V(1.60,1.96,6.1), V(-1.10,1.12,1.0), 50); shake(t,0.002);
};
// 24. he waits and listens
SH.qh_city_wait=(t,D)=>{
  world.visible=false; hall.visible=false; cottageIn.visible=false; towerIn.visible=false; bedroom.visible=false;
  city.visible=true; rain.visible=false; hideCrowd();
  qhCast.forEach(a=>a.group.visible=false); qh40.group.visible=true; dog.visible=false;
  setSky('day'); setFog(0xc8d0d8,0.008);
  hemi.color.setHex(0xbcd0e8); hemi.intensity=0.9;
  keyL.color.setHex(0xfff2dc); keyL.intensity=2.8; keyL.position.set(30,40,-30); keyL.target.position.set(0,2,0);
  placePeds(false);
  pose(qh40,CITY_POS.x+0.0,CITY_POS.z+3.4,Math.PI*0.94,0);
  qh40.head.rotation.set(0.06,0.05,0);
  setFace(qh40,'worried',t);
  faceKeyL.intensity=0.45; faceKeyL.position.set(0.6,3.4,3.2);
  const k=smooth(clamp(t/D,0,1));
  faceKeyL.intensity=0.9; faceKeyL.position.set(CITY_POS.x+0.9,2.7,CITY_POS.z+4.4);
  fillL.color.setHex(0xffffff); fillL.intensity=1.5; fillL.position.set(CITY_POS.x+2.0,3.0,CITY_POS.z+7.0);
  camIn(CITY_POS,V(0.42-0.04*k,1.62,5.85), V(0.0,1.32,2.0), 42); shake(t,0.002);
};
// 25. footsteps behind him
SH.qh_footsteps=(t,D)=>{
  world.visible=false; hall.visible=false; cottageIn.visible=false; towerIn.visible=false; bedroom.visible=false;
  city.visible=true; rain.visible=false; hideCrowd();
  qhCast.forEach(a=>a.group.visible=false); qh40.group.visible=true; dog.visible=false;
  setSky('day'); setFog(0xc8d0d8,0.008);
  hemi.color.setHex(0xbcd0e8); hemi.intensity=0.85;
  keyL.color.setHex(0xfff2dc); keyL.intensity=2.6; keyL.position.set(30,40,-30); keyL.target.position.set(0,2,0);
  placePeds(false);
  pose(qh40,CITY_POS.x+0.0,CITY_POS.z+3.4,Math.PI*0.94,0);
  qh40.head.rotation.y=-0.12;
  setFace(qh40,'worried',t);
  walker.group.visible=true;
  walker.group.position.set(CITY_POS.x+0.35,0,CITY_POS.z+5.2);
  walker.group.rotation.y=Math.PI;
  walk(walker,t*0.4,0.75,0.3);
  const k=smooth(clamp(t/D,0,1));
  camIn(CITY_POS,V(1.45,1.70,1.35), V(0.2,1.42,4.6), 38); shake(t,0.002);
};
// 26. and they wait with him
SH.qh_pair=(t,D)=>{
  world.visible=false; hall.visible=false; cottageIn.visible=false; towerIn.visible=false; bedroom.visible=false;
  city.visible=true; rain.visible=false; hideCrowd();
  qhCast.forEach(a=>a.group.visible=false); qh40.group.visible=true; dog.visible=false;
  setSky('day'); setFog(0xc8d0d8,0.008);
  hemi.color.setHex(0xbcd0e8); hemi.intensity=0.85;
  keyL.color.setHex(0xfff2dc); keyL.intensity=2.6; keyL.position.set(30,40,-30); keyL.target.position.set(0,2,0);
  placePeds(false);
  // the ending used to be two figures standing still for six seconds while the words went by.
  // they walk now: legs and arms cycle, and both drift away from the lens so the last shot has an
  // event in it instead of a caption over a locked frame.
  const k=smooth(clamp(t/D,0,1));
  // the beat walks them on purpose - the comment above says so - but the drift was 0.42 a second
  // against legs carrying 1.94. The legs are right and the translation was missing: 1.7 a second
  // puts the pair inside twenty percent of their own stride.
  const dz=-1.7*t;
  pose(qh40,CITY_POS.x+0.0,CITY_POS.z+3.4+dz,Math.PI*0.94,0);
  walk(qh40,t,1.30,0.40);
  setFace(qh40,'flat',t);
  walker.group.visible=true;
  // a step to the side, not in front: at this camera the old spacing put the boy's back on the
  // father's chest and the two read as one figure with a head at each end
  walker.group.position.set(CITY_POS.x+1.28,0,CITY_POS.z+3.72+dz);
  walker.group.rotation.y=Math.PI*0.94;
  // his legs are half the length, so the same amplitude reads as standing: longer stride, and a
  // phase offset that puts him mid-step rather than feet-together
  walk(walker,t+0.38,1.30,0.46);
  // the son turns his head toward his father; that turn is the shot. the father's is a small
  // glance, not a turn: from behind, a bigger yaw swings his pale face out from under the hair
  // and reads as a white wedge in the middle of his head
  qh40.head.rotation.y=-0.16;
  qh40.head.rotation.x=0.12;
  walker.head.rotation.y=0.30;
  walker.head.rotation.x=-0.08;
  fillL.color.setHex(0xffffff); fillL.intensity=1.5; fillL.position.set(CITY_POS.x+2.0,3.0,CITY_POS.z+7.0);
  // higher and a step back: at eye level the near figure's head sat flat against the pale wall
  // low and tilted up so the heads come off the pale wall and onto sky and windows
  // stand them further from the wall and shoot level, so the heads have depth behind them
  // a wide rather than a tight back-shot: two small figures in the city read better than two
  // heads filling the frame against a pale wall
  setFog(0xc8d0d8,0.008+0.0035*k);            // the street thickens as they go
  camIn(CITY_POS,V(5.15-0.30*k,2.45,9.90-0.50*k), V(0.34,1.30,3.30+dz*0.60), 36); shake(t,0.002);
};

// ---- the end card -------------------------------------------------------------------------
// A film that stops on a mid-scene frame with nothing after it reads as an unfinished export.
// The card is drawn in the page, not in ffmpeg, so it is part of the cut and every film gets it
// from the same place. The title comes from timeline.json; the line under it is the call to
// action, and it stays empty until the film's owner says what it should say.
SH.qh_endcard=(t,D)=>{
  world.visible=false; hall.visible=false; city.visible=false; cottageIn.visible=false;
  towerIn.visible=false; bedroom.visible=false; rain.visible=false; hideCrowd();
  qhCast.forEach(a=>a.group.visible=false); dog.visible=false; walker.group.visible=false;
  lightsOff();
  hemi.intensity=0; fillL.intensity=0; rimL.intensity=0;
  scene.background=new THREE.Color(0x07080a);
  setFog(0x07080a,0.0);
  cam.position.set(0,2,6.2); cam.up.set(0,1,0); cam.lookAt(0,2,0);
  cam.fov=40; cam.updateProjectionMatrix();
  if(!window.__card){
    const W2=1080,H2=1920;
    const tex=cvTex(W2,H2,(g)=>{
      g.fillStyle='#07080a'; g.fillRect(0,0,W2,H2);
      const vg=g.createRadialGradient(W2/2,H2*0.46,80,W2/2,H2*0.46,W2*0.95);
      vg.addColorStop(0,'rgba(28,30,36,0.95)'); vg.addColorStop(1,'rgba(7,8,10,1)');
      g.fillStyle=vg; g.fillRect(0,0,W2,H2);
      const title=(window.FILM_TITLE||'THE FILM').toUpperCase();
      g.textAlign='center'; g.textBaseline='middle';
      // the title is set in the same face as the captions, so the card belongs to the film
      const size=title.length>16?92:118;
      g.font=`${size}px Anton, sans-serif`;
      g.fillStyle='#f4f1ea';
      g.shadowColor='rgba(0,0,0,0.85)'; g.shadowBlur=24;
      const lines=title.split(' ');
      let y=H2*0.46-(lines.length-1)*size*0.62;
      for(const ln of lines){ g.fillText(ln,W2/2,y); y+=size*1.24; }
      g.shadowBlur=0;
      // no rule under the title: a line promises something that follows it, and nothing follows
      const ruleY=H2*0.46+(lines.length)*size*0.78;
      const cta=(window.CARD_CTA||'').toUpperCase();
      if(cta){
        g.font='34px Anton, sans-serif';
        g.fillStyle='rgba(244,241,234,0.82)';
        g.fillText(cta,W2/2,ruleY+96);
      }
    });
    const mat=new THREE.MeshBasicMaterial({map:tex,transparent:true,opacity:1,fog:false,depthTest:false,depthWrite:false});
    const m=new THREE.Mesh(new THREE.PlaneGeometry(3.7,6.6),mat);
    m.position.set(0,2,0); m.renderOrder=999; scene.add(m); window.__card=m;
  }
  window.__card.visible=true;
  const k=clamp(t/Math.max(D,0.001),0,1);
  window.__card.material.opacity=clamp(t/0.55,0,1);          // fade up from black, not a pop
  const s=1.015-0.015*smooth(k);
  window.__card.scale.set(s,s,1);
};
// ================================================================ POST STACK
// One shared look for every film: HDRI sky + image-based lighting, ACES tone
// mapping, ground-truth ambient occlusion, restrained bloom, depth of field,
// SMAA, and a lift-gamma-gain grade at the end.
const HDRI_FILES = {
  day:  '/assets/hdri/kloofendal_48d_partly_cloudy_puresky_1k.hdr',
  dusk: '/assets/hdri/qwantani_dusk_2_puresky_1k.hdr',
  night:'/assets/hdri/qwantani_dusk_2_puresky_1k.hdr'
};
const HDRI = {};
const pmrem = new THREE.PMREMGenerator(renderer);
pmrem.compileEquirectangularShader();
let hdriReady = false;

function loadHdri(key){
  return new Promise((res)=>{
    const path = HDRI_FILES[key];
    new RGBELoader().load(path, (tex)=>{
      tex.mapping = THREE.EquirectangularReflectionMapping;
      const env = pmrem.fromEquirectangular(tex).texture;
      // the fog is the sky seen at a distance. take its colour from this HDRI's own horizon band,
      // normalised so it sits under the sky and over the shadows. a fixed pale blue fog washed every
      // distant surface toward daylight whatever was overhead, which is what flattened the picture.
      let fogCol = null;
      try{
        const d = tex.image.data, w = tex.image.width, hh = tex.image.height;
        const ch = Math.round(d.length/(w*hh));
        const half = tex.type === THREE.HalfFloatType;
        const rd = half ? (v)=>THREE.DataUtils.fromHalfFloat(v) : (v)=>v;
        let R=0,G=0,B=0,n=0;
        for(let y=Math.floor(hh*0.45); y<Math.floor(hh*0.60); y++){
          for(let x=0;x<w;x++){ const i=(y*w+x)*ch; R+=rd(d[i]); G+=rd(d[i+1]); B+=rd(d[i+2]); n++; }
        }
        R/=n; G/=n; B/=n;
        const lum = 0.2126*R + 0.7152*G + 0.0722*B;
        const k = lum > 0 ? 0.22/lum : 1;
        fogCol = new THREE.Color().setRGB(R*k, G*k, B*k);
      }catch(e){ fogCol = null; }
      HDRI[key] = {tex, env, fog: fogCol};
      res(true);
    }, undefined, ()=>{ res(false); });
  });
}

// grade: lift / gamma / gain, applied once at the end of the chain
const GradeShader = {
  uniforms: {
    tDiffuse: {value:null},
    lift:   {value: new THREE.Vector3(0.006, 0.004, 0.010)},
    gamma:  {value: new THREE.Vector3(0.98, 0.99, 1.02)},
    gain:   {value: new THREE.Vector3(1.04, 1.02, 0.98)},
    saturation: {value: 1.06}
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform vec3 lift, gamma, gain; uniform float saturation;
    varying vec2 vUv;
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      vec3 col = c.rgb;
      col = col * gain + lift;
      col = pow(max(col, 0.0), vec3(1.0/ (gamma*1.0 + 1e-4)));
      float l = dot(col, vec3(0.2126,0.7152,0.0722));
      col = mix(vec3(l), col, saturation);
      gl_FragColor = vec4(col, c.a);
    }`
};

let composer=null, renderPass=null, gtaoPass=null, bloomPass=null, bokehPass=null, gradePass=null, smaaPass=null;
function buildPost(){
  const w = canvas.width, h = canvas.height;
  composer = new EffectComposer(renderer);
  composer.setSize(w, h);
  renderPass = new RenderPass(scene, cam);
  composer.addPass(renderPass);
  try {
    gtaoPass = new GTAOPass(scene, cam, w, h);
    gtaoPass.output = GTAOPass.OUTPUT.Default;
    if (gtaoPass.updateGtaoMaterial) gtaoPass.updateGtaoMaterial({radius:0.42, distanceExponent:1.2, thickness:1.0, scale:1.0, samples:16, distanceFallOff:1.0});
    if (gtaoPass.updatePdMaterial) gtaoPass.updatePdMaterial({lumaPhi:10, depthPhi:2, normalPhi:3, radius:6, radiusExponent:1, rings:2, samples:16});
    composer.addPass(gtaoPass);
  } catch(e) { gtaoPass = null; }
  bloomPass = new UnrealBloomPass(new THREE.Vector2(w,h), 0.12, 0.40, 1.05);
  composer.addPass(bloomPass);
  bokehPass = new BokehPass(scene, cam, {focus: 8.0, aperture: 0.00018, maxblur: 0.0035});
  composer.addPass(bokehPass);
  gradePass = new ShaderPass(GradeShader);
  composer.addPass(gradePass);
  try {
    smaaPass = new SMAAPass(w, h);
    composer.addPass(smaaPass);
  } catch(e) { smaaPass = null; }
  composer.addPass(new OutputPass());
}
const POSTON = new URLSearchParams(location.search).get('post')!=='0';
if(POSTON) buildPost();

// depth of field follows the subject: focus on the point the camera looks at
function updateFocus(){
  const dir = new THREE.Vector3(); cam.getWorldDirection(dir);
  const target = cam.position.clone().add(dir.multiplyScalar(8));
  if (bokehPass) bokehPass.uniforms['focus'].value = cam.position.distanceTo(target);
}

function applyHdri(kind){
  const h = HDRI[kind] || HDRI.day;
  if(!h) return;
  try{ sky.visible=false; }catch(e){}
  scene.background = h.tex;
  scene.environment = h.env;
  // two separate dials, proven on the frames: backgroundIntensity is the sky you see and it does not
  // move the light at all; environmentIntensity is the light the sky casts. 0.55/0.45 blew the sky to
  // white and left no hour in it.
  scene.backgroundIntensity = kind==='night' ? 0.08 : kind==='dusk' ? 0.20 : 0.30;
  scene.environmentIntensity = kind==='night' ? 0.12 : kind==='dusk' ? 0.15 : 0.22;
  window.__fogFromSky = h.fog || null;
  if(h.fog && scene.fog){ scene.fog.color.copy(h.fog); }
}

// load both skies, then hand control to the shot list
Promise.all([loadHdri('day'), loadHdri('dusk')]).then(()=>{
  HDRI.night = HDRI.dusk;
  hdriReady = true;
  applyHdri('day');
  if (typeof window.onHdriReady === 'function') window.onHdriReady();
});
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

// ---- coverage: lens package and the framing helper used by the split shot list
const LENS={18:67.4,24:53.1,35:37.8,50:27.0,85:16.1};
const ACT={boy:()=>qh15, grown:()=>qh40, mother:()=>mother, father:()=>father, grandad:()=>grandad,
           ringer:()=>ringer, walker:()=>walker, dog:()=>dog};
function subjPoint(s){
  if(s && s.isVector3) return {p:s.clone(), s:1};
  if(s==='crowd'){                      // frame the crowd as a group, not its first member
    const vis=crowd.filter(c=>c.group.visible);
    if(!vis.length) return null;
    const c0=new THREE.Vector3(); let n=0, hh=0;
    for(const c of vis){ c.group.updateWorldMatrix(true,true);
      const v=new THREE.Vector3(); c.group.getWorldPosition(v); c0.add(v); n++;
      try{ const b=new THREE.Box3().setFromObject(c.group); const d=b.max.y-b.min.y; if(d>0.2&&d<6) hh+=d; }catch(e){ hh+=1.8; }
    }
    c0.multiplyScalar(1/n);
    return {p:c0, h:(hh/n)||1.8, s:1};
  }
  const a=(typeof s==='string')?(ACT[s]?ACT[s]():null):s;
  if(!a) return null;
  const g=a.group||a;
  g.updateWorldMatrix(true,true);
  const v=new THREE.Vector3(); g.getWorldPosition(v);
  // measure the actor instead of trusting a typed height: the cast changes, the camera should not
  let h=0;
  try{ const b=new THREE.Box3().setFromObject(g); const hh=b.max.y-b.min.y; if(hh>0.2&&hh<6) h=hh; }catch(e){}
  if(!h) h=1.8*((a.userData&&a.userData.scale)||g.scale.y||1);
  return {p:v, h, s:(a.userData&&a.userData.scale)||g.scale.y||1};
}
// frame an actor (or a fixed point) so its whole height fits with margin, then move the lens
function roomCam(spec,room,p,h){
  const fill=spec.fill||0.62;
  const margin=0.30;
  const zmin=room.base.z+room.min.z+margin, zmax=room.base.z+room.max.z-margin;
  const ymin=room.base.y+0.45, ymax=room.base.y+room.max.y-0.15;
  const lens=spec.lens||35, f=LENS[lens]*Math.PI/180;
  let d=(h/fill)/(2*Math.tan(f/2));
  const side=(p.z-room.base.z)<0?1:-1;              // shoot from the room's middle toward the wall
  let camZ=p.z+side*d;
  if(camZ>zmax||camZ<zmin) camZ=side>0?Math.min(zmax,p.z+d):Math.max(zmin,p.z-d);
  let dist=Math.abs(camZ-p.z);
  if(dist<0.6){ camZ=p.z-side*d; dist=Math.abs(camZ-p.z); }        // the near wall is too close: turn around
  dist=Math.max(dist,0.35);
  const fovNeeded=2*Math.atan((h/fill)/(2*dist))*180/Math.PI;      // widen the lens rather than leave the room
  const fov=Math.min(92,Math.max(fovNeeded,22));
  const y=Math.min(Math.max(p.y+h*(spec.eye??0.62),ymin),ymax);
  const x=Math.min(Math.max(p.x+(spec.off||0),room.base.x+room.min.x+0.28),room.base.x+room.max.x-0.28);
  const p0=new THREE.Vector3(x,y,camZ);
  const p1=p0.clone().add(new THREE.Vector3(0,0,(camZ>p.z?-1:1)*Math.min(0.30,dist*0.06)));
  const t0=new THREE.Vector3(p.x,p.y+h*(spec.aim??0.55),p.z);
  return {p0,p1,t0,t1:t0.clone(),fov};
}
function planCam(spec){
  const q=subjPoint(spec.subj); if(!q) return null;
  const p=q.p, h=q.h;
  // inside a room the camera cannot stand outside the walls, and a corridor has only one axis
  // long enough to hold a medium: solve along that axis, widen the lens if the room is short,
  // and keep the camera inside the room whatever the subject's size asks for.
  if(typeof roomAt==='function'){
    const room=roomAt(p.x,p.z);
    if(room) return roomCam(spec,room,p,h);
  }
  const lens=spec.lens||35, fill=spec.fill||0.62;
  const f=LENS[lens]*Math.PI/180;
  const d0=spec.dist ?? (h/fill)/(2*Math.tan(f/2));
  const yaw=spec.yaw||0;
  const dir=new THREE.Vector3(Math.sin(yaw),0,Math.cos(yaw));
  const perp=new THREE.Vector3(dir.z,0,-dir.x);
  const aim=spec.aim??0.55, lift=spec.lift??0.16;
  const cy=p.y+h*(aim+lift);
  const p0=new THREE.Vector3(p.x,cy,p.z).addScaledVector(dir,d0);
  const move=spec.move||'push';
  const p1 = move==='pan'  ? p0.clone().addScaledVector(perp, d0*0.20)
           : move==='pull' ? p0.clone().addScaledVector(dir,  d0*0.15)
           : move==='rise' ? p0.clone().add(new THREE.Vector3(0, h*0.10, 0))
           :                 p0.clone().addScaledVector(dir, -d0*0.13);
  const t0=new THREE.Vector3(p.x, p.y+h*aim, p.z);
  const t1=t0.clone().add(new THREE.Vector3(0, move==='rise'?h*0.06:0, 0));
  if(![p0,p1,t0,t1].every(v=>isFinite(v.x)&&isFinite(v.y)&&isFinite(v.z))) return null;
  return {p0,p1,t0,t1,fov:LENS[lens]};
}
// per beat: m = medium coverage, c = close coverage
const CAMV={
  qh_square:      {m:{subj:'crowd', lens:35, fill:0.66, yaw:0.25, move:'pan'},
                   c:{subj:'boy',   lens:50, fill:0.42, yaw:0.15}},
  qh_clock:       {m:{subj:new THREE.Vector3(-14,11.5,21.4), lens:50, fill:0.55, dist:9.0, move:'push'},
                   c:{subj:new THREE.Vector3(-14,11.5,21.4), lens:85, fill:0.40, dist:7.5, move:'rise'}},
  qh_crowd:       {m:{subj:'crowd', lens:35, fill:0.55, yaw:0.5, move:'pan'},
                   c:{subj:'mother',lens:50, fill:0.40, yaw:0.6}},
  qh_shoulder:    {m:{subj:'mother',lens:35, fill:0.60, yaw:1.9, move:'pan'},
                   c:{subj:'mother',lens:35, fill:0.38, yaw:1.95, move:'pan'}},
  qh_boy_face:    {m:{subj:'boy',   lens:50, fill:0.45, yaw:0.35, move:'push'},
                   c:{subj:'boy',   lens:85, fill:0.62, yaw:-0.3, aim:0.66, lift:0.14}},
  qh_boy_square:  {m:{subj:'boy',   lens:35, fill:0.86, yaw:0.62, move:'pull'},
                   c:{subj:'boy',   lens:50, fill:0.60, yaw:1.1}},
  qh_dog:         {m:{subj:'dog',   lens:35, fill:0.50, yaw:0.8, move:'pan'},
                   c:{subj:'dog',   lens:50, fill:0.34, yaw:0.85}},
  qh_strike:      {m:{subj:'crowd', lens:35, fill:0.60, yaw:2.6, move:'push'},
                   c:{subj:new THREE.Vector3(0,9.0,20.0), lens:50, fill:0.50, dist:12, move:'rise'}},
  qh_frozen:      {m:{subj:'crowd', lens:35, fill:0.60, yaw:1.2, move:'pan'},
                   c:{subj:'boy',   lens:50, fill:0.36, yaw:0.9}},
  qh_run:         {m:{subj:'boy',   lens:35, fill:0.58, yaw:0.4, move:'pan'},
                   c:{subj:'boy',   lens:50, fill:0.38, yaw:-0.5}},
  qh_run_faces:   {m:{subj:'boy',   lens:50, fill:0.42, yaw:0.3, move:'pan'},
                   c:{subj:'boy',   lens:85, fill:0.30, yaw:0.9}},
  qh_fountain:    {m:{subj:'boy',   lens:35, fill:0.58, yaw:0.9, move:'pull'},
                   c:{subj:'boy',   lens:50, fill:0.40, yaw:1.6}},
  qh_faces:       {m:{subj:'boy',   lens:50, fill:0.42, yaw:0.2, move:'push'},
                   c:{subj:'mother',lens:85, fill:0.30, yaw:0.6}},
  qh_thaw:        {m:{subj:'crowd', lens:35, fill:0.60, yaw:1.8, move:'pan'},
                   c:{subj:'boy',   lens:50, fill:0.36, yaw:1.2}},
  qh_walk_home:   {m:{subj:'boy',   lens:35, fill:0.56, yaw:2.4, move:'pan'},
                   c:{subj:'mother',lens:50, fill:0.38, yaw:2.0}},
  qh_hall:        {m:{subj:'walker',lens:35, fill:0.60, yaw:0.0, move:'push'},
                   c:{subj:'walker',lens:50, fill:0.40, yaw:0.0}},
  qh_door:        {m:{subj:'walker',lens:50, fill:0.45, yaw:0.5, move:'push'},
                   c:{subj:'walker',lens:85, fill:0.32, yaw:0.5}},
  qh_flour:       {m:{subj:'mother',lens:35, fill:0.58, yaw:1.0, move:'pan'},
                   c:{subj:'boy',   lens:50, fill:0.42, yaw:0.4, aim:0.78, eye:0.38}},
  qh_yard:        {m:{subj:'boy',   lens:35, fill:0.58, yaw:0.8, move:'pan'},
                   c:{subj:'mother',lens:50, fill:0.38, yaw:1.4}},
  qh_mother_close:{m:{subj:'mother',lens:50, fill:0.42, yaw:1.2, move:'push'},
                   c:{subj:'mother',lens:85, fill:0.30, yaw:0.6}},
  qh_boy_listen:  {m:{subj:'boy',   lens:50, fill:0.42, yaw:0.4, move:'push'},
                   c:{subj:'boy',   lens:85, fill:0.30, yaw:-0.2}},
  qh_city:        {m:{subj:'boy',   lens:35, fill:0.55, yaw:0.2, move:'pan'},
                   c:{subj:'boy',   lens:50, fill:0.36, yaw:1.0}},
  qh_city_pass:   {m:{subj:'boy',   lens:35, fill:0.52, yaw:1.6, move:'pan'},
                   c:{subj:'walker',lens:50, fill:0.38, yaw:0.6}},
  qh_city_wait:   {m:{subj:'boy',   lens:35, fill:0.46, yaw:0.9, move:'pull'},
                   c:{subj:'boy',   lens:50, fill:0.36, yaw:1.5}},
  qh_footsteps:   {m:{subj:'walker',lens:35, fill:0.55, yaw:1.1, move:'pan'},
                   c:{subj:'boy',   lens:50, fill:0.36, yaw:0.7}},
  qh_pair:        {m:{subj:'boy',   lens:35, fill:0.55, yaw:1.4, move:'pull'},
                   c:{subj:'mother',lens:50, fill:0.36, yaw:0.8}},
};

const _ray=new THREE.Raycaster(); _ray.far=400;
function clearSight(plan, subjGroup){
  if(!plan || !window.SCENE || !window.SCENE.scene) return plan;
  try{
    window.SCENE.scene.updateMatrixWorld(true);
    const tgt=plan.t0.clone();
    for(let a=0;a<9;a++){
      const dir=tgt.clone().sub(plan.p0); const dist=dir.length(); if(dist<0.2) return plan;
      dir.normalize();
      _ray.set(plan.p0, dir);
      const hits=_ray.intersectObject(window.SCENE.scene, true).filter(h=>{
        const o=h.object;
        if(!o.geometry || !o.visible || !o.material) return false;
        if(o.material.opacity===0) return false;
        let n=o; while(n){ if(subjGroup && n===subjGroup) return false; n=n.parent; }
        return true;
      });
      if(!hits.length || hits[0].distance > dist*0.94) return plan;
      const yaw=Math.atan2(dir.x,dir.z)+((a%2)?-1:1)*(0.5+0.25*Math.floor(a/2));
      const np=tgt.clone().add(new THREE.Vector3(Math.sin(yaw),0,Math.cos(yaw)).multiplyScalar(-dist));
      np.y=plan.p0.y;
      if(!isFinite(np.x)||!isFinite(np.y)||!isFinite(np.z)||np.distanceTo(tgt)<0.5) break;   // never collapse onto the subject
      plan.p0.copy(np);
      plan.p1.copy(np).add(np.clone().sub(tgt).multiplyScalar(-0.13));
    }
  }catch(e){ return plan; }
  return plan;
}
// ---- the subject field: every shot names what it is about, and a shot that cannot see
// its subject fails loudly instead of quietly rendering an empty frame
const STRICT = QS.get('strict')!=='0';
window.FAILURES = [];
function resolveSubject(id){
  if(!id) return null;
  if(id.startsWith('pt:')){
    const a=id.slice(3).split(',').map(Number);
    if(a.length<3 || a.some(isNaN)) return null;
    return {p:new THREE.Vector3(a[0],a[1],a[2]), h:a[3]||1.0, prop:true};
  }
  const who=ACT[id];
  if(who){ const a=who(); if(!a) return null; const g=a.group||a; if(!g.visible) return null; }
  return subjPoint(id);
}
// is this point actually visible from the lens, or is something nearer in the way?
function unoccluded(world, subjGroup){
  if(!window.SCENE || !window.SCENE.scene) return true;
  try{
    const dir=world.clone().sub(cam.position); const dist=dir.length(); if(dist<0.05) return true;
    _ray.set(cam.position, dir.normalize()); _ray.far=dist-0.05;
    const hits=_ray.intersectObject(window.SCENE.scene, true).filter(h=>{
      const o=h.object;
      if(!o.geometry || !o.visible || !o.material || o.material.opacity===0) return false;
      let n=o; while(n){ if(subjGroup && n===subjGroup) return false; n=n.parent; }
      return true;
    });
    return !hits.length || hits[0].distance >= dist-0.06;
  }catch(e){ return true; }
}
function inFramePoint(p,h,subjGroup){
  // a sliver of a shoulder at the edge is not a subject in frame: at least two of the five
  // samples up the body have to land inside the frame
  cam.updateMatrixWorld(true);
  let n=0;
  for(let i=0;i<5;i++){
    const w=p.clone(); w.y=p.y+h*(0.1+0.2*i);
    const q=w.project(cam);
    if(q.z<1 && Math.abs(q.x)<=0.92 && Math.abs(q.y)<=0.95 && unoccluded(w,subjGroup)) n++;
  }
  return n>=2;
}
// the caption band, in NDC: #cap sits 250px off the bottom of a 1920 frame with 132px type
const CAP_TEST=QS.get('capband')==='1';   // self-test: put the band mid-frame and prove the gate fires
const CAP_LO=CAP_TEST?-0.20:-0.740, CAP_HI=CAP_TEST?0.20:-0.573;
function headHitsCaption(p,h,subjGroup){
  cam.updateMatrixWorld(true);
  const chin=p.clone(); chin.y=p.y+h*0.84;
  const top=p.clone();  top.y=p.y+h*1.00;
  const a=chin.project(cam).y, b=top.project(cam).y;
  const lo=Math.min(a,b), hi=Math.max(a,b);
  if(hi<CAP_LO || lo>CAP_HI) return false;              // head clears the band
  const mid=p.clone(); mid.y=p.y+h*0.92;
  return unoccluded(mid, subjGroup);
}
function checkSubject(s){
  if(s.subject==='card') return null;          // the card is the frame; there is nothing to look for
  // a group subject is in frame when any of its members is
  if(s.subject==='crowd'){
    const vis=crowd.filter(c=>c.group.visible);
    if(!vis.length) return `subject "crowd" is not on stage`;
    for(const c of vis){
      c.group.updateWorldMatrix(true,true);
      const v=new THREE.Vector3(); c.group.getWorldPosition(v);
      let hh=1.8; try{ const b=new THREE.Box3().setFromObject(c.group); const d=b.max.y-b.min.y; if(d>0.2&&d<6) hh=d; }catch(e){}
      if(inFramePoint(v,hh,c.group)) return null;
    }
    return `subject "crowd" is not in frame (${vis.length} on stage, none visible)`;
  }
  const q=resolveSubject(s.subject);
  if(!q) return `subject "${s.subject}" is not on stage`;
  cam.updateMatrixWorld(true);              // the projection is stale until the camera's matrices are current
  // some part of the subject has to be in frame: sample up the body, so a close-up that
  // frames only the head is not failed for having the feet outside the bottom edge
  const h=q.h||1.8; let best=null;
  { const who=ACT[s.subject]; const g=who?(who()&&(who().group||who())):null; if(g) g.updateWorldMatrix(true,true); }
  const who0=ACT[s.subject]; const sg=who0?(who0()&&(who0().group||who0())):null;
  if(headHitsCaption(q.p,h,sg)) return `subject "${s.subject}" head is under the caption band`;
  // the band is where the words go, and a word is as wide as the frame. Checking only the head
  // let a caption run straight across a standing subject's legs: the body is in the band even
  // when the head clears it.
  {
    let hit=null;
    for(let k=1;k<=18&&!hit;k++){
      const f=k/19, p=q.p.clone(); p.y=q.p.y+h*f;
      const nd=p.project(cam);
      if(Math.abs(nd.x)<=0.92 && nd.y>=CAP_LO && nd.y<=CAP_HI && unoccluded(p,sg)) hit=f;
    }
    if(hit) return `subject "${s.subject}" body is under the caption band (${Math.round(hit*100)}% up)`;
  }
  // a limb that leaves the frame sideways is a clip, not a crop. The loop below samples the body
  // from 10% up, so a shoe below its lowest sample could sit half outside the frame and the shot
  // passed - which is how the clipped shoe at 146.54 got through. Horizontal only: a body that
  // runs off the bottom edge is a framing choice, a body that runs off the side is an accident.
  // the extremities by name: both shoes (the bottom of each leg group) and both hands. A shoe or a
  // hand outside the frame is the same accident as a shoulder at the edge, and sampling up the
  // body's centre line can miss it entirely.
  {
    const actor = who0 ? who0() : null;
    const pts = [];
    try{
      for(const lg of [actor && actor.legL, actor && actor.legR]){
        if(!lg) continue;
        const b = new THREE.Box3().setFromObject(lg);
        pts.push(b.min.clone());
      }
      sg && sg.traverse(o=>{
        if(o.isMesh && /handmesh/i.test(o.name||'')) pts.push(new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()));
      });
    }catch(e){}
    for(const w of pts){
      const p = w.project(cam);
      if(p.z<1 && Math.abs(p.x)>0.96 && Math.abs(p.y)<=0.98 && unoccluded(w,sg))
        return `subject "${s.subject}" has an extremity outside the frame (ndc ${p.x.toFixed(2)}, ${p.y.toFixed(2)})`;
    }
  }
  for(const f of [0.02,0.06,0.15,0.3,0.5,0.7,0.9]){
    const w=q.p.clone(); w.y=q.p.y+h*f;
    const p=w.project(cam);
    if(p.z<1 && Math.abs(p.x)>0.96 && Math.abs(p.y)<=0.98 && unoccluded(w,sg))
      return `subject "${s.subject}" is clipped by the frame edge at ${Math.round(f*100)}% of the body (ndc x ${p.x.toFixed(2)})`;
  }
  for(let i=0;i<5;i++){
    const w=q.p.clone(); w.y=q.p.y+h*(0.1+0.2*i);
    const p=w.project(cam);
    if(p.z<1 && Math.abs(p.x)<=0.92 && Math.abs(p.y)<=0.95 && unoccluded(w,sg)) return null;
    if(!best || Math.abs(p.x)+Math.abs(p.y) < Math.abs(best.x)+Math.abs(best.y)) best=p;
  }
  return `subject "${s.subject}" is not in frame (nearest ndc ${best.x.toFixed(2)}, ${best.y.toFixed(2)})`;
}

window.SHOTAUDIT=(t)=>{
  const s=shotAt(t); const base=s.base||s.name;
  window.renderAt(t);
  cam.updateMatrixWorld(true);
  const people=[['boy',qhCast[0]],['mother',qhCast[1]],['father',qhCast[2]],['grandad',qhCast[3]],['walker',walker],['dog',dog]];
  const out=[];
  for(const [name,act] of people){
    const g=act&&(act.group||act); if(!g||!g.visible) continue;
    g.updateWorldMatrix(true,true);
    const p=new THREE.Vector3(); g.getWorldPosition(p);
    const bb=new THREE.Box3().setFromObject(g);
    const c=bb.getCenter(new THREE.Vector3());
    const fwd=new THREE.Vector3(0,0,1).applyQuaternion(g.getWorldQuaternion(new THREE.Quaternion())).normalize();
    const toCam=cam.position.clone().sub(c).normalize();
    const face=fwd.dot(toCam);                       // 1 = looking at the lens, -1 = back to it
    const lo=bb.min.clone().project(cam), hi=bb.max.clone().project(cam);
    out.push({who:name, face:+face.toFixed(2), dist:+cam.position.distanceTo(c).toFixed(2),
              share:+(Math.abs(hi.y-lo.y)/2).toFixed(2)});
  }
  return {shot:s.name, base, subj:s.subject??null, people:out};
};
window.DBG_SHOT=(t)=>{
  const s=shotAt(t); const base=s.base||s.name; const D=Math.max(s.end-s.start,0.001); const local=clamp(t-s.start,0,D);
  const cv=(String(s.subject||'').startsWith('pt:'))?null:CAMV[base];
  const raw=cv?(s.v===1?cv.m:cv.c):null;
  let spec=null, planRaw=null, planClear=null, onStage=null, subjPos=null, subjName=null;
  if(raw){ spec=Object.assign({},raw);
    if(raw.subj!==undefined){ spec.fill=(raw.fill||0.6)*(s.v===1?0.92:1.04); spec.off=(raw.off!==undefined?raw.off:(s.v===1?0.10:-0.12)); }
    const who=(typeof spec.subj==='string')?ACT[spec.subj]&&ACT[spec.subj]():null;
    subjName=(typeof spec.subj==='string')?spec.subj:'vec3';
    onStage=!who || (who.group? who.group.visible : who.visible);
    planRaw=planCam(spec);
    if(planRaw) planClear=clearSight(planCam(spec), who&&(who.group||who));
    if(who){ const v=new THREE.Vector3(); (who.group||who).getWorldPosition(v); subjPos=[+v.x.toFixed(2),+v.y.toFixed(2),+v.z.toFixed(2)]; }
  }
  return {i:s.i, name:s.name, base, v:(s.v===undefined?null:s.v), subj:subjName, onStage,
    camUsed:[+cam.position.x.toFixed(2),+cam.position.y.toFixed(2),+cam.position.z.toFixed(2)],
    planRaw:planRaw?[+planRaw.p0.x.toFixed(2),+planRaw.p0.y.toFixed(2),+planRaw.p0.z.toFixed(2)]:null,
    planClear:planClear?[+planClear.p0.x.toFixed(2),+planClear.p0.y.toFixed(2),+planClear.p0.z.toFixed(2)]:null,
    subjPos, fov:+cam.fov.toFixed(1)};
};
function shotAt(t){
  let i=0;
  for(let k=0;k<TL.shots.length;k++){ if(t>=TL.shots[k].start-0.001) i=k; }
  return TL.shots[i];
}


// ---- ID pass: one flat colour per subject, count pixels in the final frame ----
// catches occlusion, cropping, behind-camera and too-small in one number per subject per shot,
// which a projected bounding box cannot.
const IDPALETTE=[
  ['boy',      [255,0,0]],
  ['mother',   [0,255,0]],
  ['father',   [0,0,255]],
  ['grandad',  [255,255,0]],
  ['walker',   [255,0,255]],
  ['dog',      [0,255,255]],
  ['crowd',    [255,128,0]],
];
function idOwner(obj){
  let n=obj;
  while(n){
    if(n.userData && n.userData.__idTag) return n.userData.__idTag;
    n=n.parent;
  }
  return null;
}
window.IDPASS=(t,opts)=>{
  const o=opts||{};
  const S=window.SCENE||{};
  window.renderAt(t);                       // stages the beat and sets the camera for this shot
  const r=renderer, gl=r.getContext();
  const w=Math.round(r.domElement.width), h=Math.round(r.domElement.height);
  // tag each principal's group so meshes can be attributed by walking up
  const groups=[['boy',qhCast[0]],['mother',qhCast[1]],['father',qhCast[2]],['grandad',qhCast[3]],
                ['walker',walker],['dog',dog]];
  const tagged=[];
  for(const [name,act] of groups){
    const g=act&&(act.group||act); if(!g) continue;
    if(g.visible){ g.userData.__idTag=name; tagged.push(g); }
  }
  for(const c of crowd){ const g=c.group||c; if(g&&g.visible){ g.userData.__idTag='crowd'; tagged.push(g); } }
  // swap every mesh onto a flat palette material, remembering the original.
  // the materials are made once and reused: making one per mesh per shot was most of the cost
  if(!window.__idMats){
    window.__idMats={black:new THREE.MeshBasicMaterial({color:0x000000})};
    for(const [name,c] of IDPALETTE) window.__idMats[name]=new THREE.MeshBasicMaterial({color:new THREE.Color(c[0]/255,c[1]/255,c[2]/255)});
  }
  const IDM=window.__idMats;
  const saved=[];
  scene.traverse(obj=>{
    if(obj.userData.contactOnly){ saved.push([obj,obj.material,obj.visible]); obj.visible=false; return; }
    if(!obj.isMesh && !obj.isPoints && !obj.isSprite) return;
    const owner=idOwner(obj);
    const col=IDPALETTE.find(p=>p[0]===owner);
    saved.push([obj, obj.material]);
    obj.material=col? IDM[col[0]] : IDM.black;
  });
  const bg=scene.background; scene.background=new THREE.Color(0x000000);
  const clear=r.getClearColor(new THREE.Color()); const clearA=r.getClearAlpha();
  r.setClearColor(0x000000,1);
  // read from a render target, not the default framebuffer: reading the canvas back comes
  // home empty, the same way a page screenshot does
  const rt=new THREE.WebGLRenderTarget(w,h,{depthBuffer:true});
  const prevTarget=r.getRenderTarget();
  r.setRenderTarget(rt);
  r.render(scene,cam);
  const buf=new Uint8Array(w*h*4);
  r.readRenderTargetPixels(rt,0,0,w,h,buf);
  r.setRenderTarget(prevTarget);
  rt.dispose();
  // restore
  scene.background=bg; r.setClearColor(clear,clearA);
  for(const [obj,mat,vis] of saved){ obj.material=mat; if(vis!==undefined) obj.visible=vis; }
  for(const g of tagged){ delete g.userData.__idTag; }
  // count
  const counts={}; const border={};
  for(const [name] of IDPALETTE){ counts[name]=0; border[name]=0; }
  for(let y=0;y<h;y++){
    for(let x=0;x<w;x++){
      const i=(y*w+x)*4;
      const R=buf[i],G=buf[i+1],B=buf[i+2];
      if(R+G+B<24) continue;                                  // black = nothing
      let best=null,bd=1e9;
      for(const [name,c] of IDPALETTE){
        const d=(R-c[0])**2+(G-c[1])**2+(B-c[2])**2;
        if(d<bd){ bd=d; best=name; }
      }
      if(!best||bd>3000) continue;
      counts[best]++;
      if(x<2||y<2||x>=w-2||y>=h-2) border[best]++;
    }
  }
  const total=w*h; const out=[];
  for(const [name] of IDPALETTE){
    const n=counts[name];
    out.push({who:name, px:n, pct:+(100*n/total).toFixed(3), edgePct:+(100*border[name]/Math.max(n,1)).toFixed(1)});
  }
  // clearance: a body between the lens and the subject reads as an accident, not a shot.
  // Distance from the camera and the share of frame height it takes, per visible actor.
  const clr=[];
  const all=groups.slice();
  crowd.forEach((c,k)=>{ if(c.group&&c.group.visible) all.push(['crowd'+k,c]); });
  for(const [name,act] of all){
    const g=act&&(act.group||act); if(!g||!g.visible) continue;
    g.updateWorldMatrix(true,true);
    const bb=new THREE.Box3().setFromObject(g);
    const c=bb.getCenter(new THREE.Vector3());
    const dist=cam.position.distanceTo(c);
    const lo=bb.min.clone().project(cam), hi=bb.max.clone().project(cam);
    const share=Math.abs(hi.y-lo.y)/2;
    clr.push({who:name, dist:+dist.toFixed(2), share:+share.toFixed(3)});
  }
  return {t, shot:(shotAt(t)||{}).name, w, h, subs:out, clearance:clr};
};

const peopleContact = new Map();
function updatePeopleContact(){
  for(const a of [...qhCast,...crowd,walker]){
    const g = a.group;
    let blob = peopleContact.get(g);
    // the city street is a set like any other: leaving it out of this list is why the figure at
    // 155.38 stood on pale concrete with nothing under it
    const on = g.visible && (hall.visible || world.visible || city.visible || cottageIn.visible || towerIn.visible || bedroom.visible);
    if(!on){ if(blob) blob.visible=false; continue; }
    if(!blob){
      blob=new THREE.Mesh(new THREE.PlaneGeometry(1.16,1.16),PEOPLEMAT.clone());
      // a contact patch that measures as no step at the shoe is not a contact patch: the texture
      // alone was too soft to darken the paving, so the colour is pulled down under it
      blob.material.color.setScalar(0.42);
      blob.rotation.x=-Math.PI/2; blob.renderOrder=2; scene.add(blob);
      blob.userData.contactOnly=true;
      peopleContact.set(g,blob);
    }
    const {x,z}=g.position;
    const inRoom=roomAt(x,z);
    const floor = inRoom ? 0.044 : floorAt(x,z);
    blob.visible = g.position.y-floor<0.16;
    // the group origin is not the feet - the model's soles sit about 1.97 model units below it -
    // and the paving a figure stands on is not always the height floorAt reports, so the patch is
    // pinned to the lowest point of the body itself. That is the only height that is true for
    // every actor on every set.
    const bb2=new THREE.Box3().setFromObject(g);
    const feet=bb2.min.y;
    blob.position.set(x,feet+0.018,z);
    // the blob is the figure's footprint, not a fixed disc: a body three metres from the lens
    // needs a contact patch three times the radius of one at the back of the square
    const sz=new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3());
    const foot=Math.max(sz.x,sz.z)*0.78;
    const k=clamp(foot/0.58,0.55,3.2);
    blob.scale.set(k,0.74*k,1);
    blob.material.opacity=0.96;
  }
}
// ================================================================ CAPTION BAND
// The word track owns a strip across the lower frame. The composition has to know that before
// it draws: every shot reserves the strip, and no body that reads as a figure is allowed to
// stand in it. Where one does, the lens is shifted (a projection offset, not a re-aim) until
// the body clears it, so the shot keeps the angle it was staged with.
const CAPB=[0.83,0.92];                       // frame fractions: top and bottom of the strip
const BAND={top:1-2*CAPB[0], bot:1-2*CAPB[1]}; // the same strip in clip space (y down = -1)
function projBox(g){
  // project in camera space first: a corner behind the lens has no place on screen, and dividing
  // it anyway is what turns a near shoulder into a projected height of 36 frames
  cam.updateMatrixWorld(true);
  const inv=cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
  const bb=new THREE.Box3().setFromObject(g);
  const v=new THREE.Vector3(); let t=-9,b=9,l=9,r=-9,n=0;
  for(let i=0;i<8;i++){
    v.set(i&1?bb.max.x:bb.min.x, i&2?bb.max.y:bb.min.y, i&4?bb.max.z:bb.min.z).applyMatrix4(inv);
    if(v.z>-0.06) continue;
    v.applyMatrix4(cam.projectionMatrix);
    t=Math.max(t,v.y); b=Math.min(b,v.y); l=Math.min(l,v.x); r=Math.max(r,v.x); n++;
  }
  if(!n) return {t:0,b:0,l:0,r:0,h:0,behind:true};
  return {t,b,l,r,h:(t-b)/2};
}
function headInBand(g){
  // the face is the one thing a word may never cover, so measure the head on its own
  const head=g.getObjectByName('HeadMesh')||g.getObjectByName('head');
  if(!head) return false;
  const p=projBox(head);
  return p.b<BAND.top && p.t>BAND.bot;
}
function handInBand(g){
  let hit=false;
  g.traverse(o=>{ if(hit||!o.name||o.name.indexOf('HandMesh')!==0) return;
    const v=o.getWorldPosition(new THREE.Vector3()).project(cam);
    if(v.y<BAND.top && v.y>BAND.bot && Math.abs(v.x)<1.05) hit=true; });
  return hit;
}
function bandActors(){
  const out=[];
  const add=(name,a)=>{ const g=a&&(a.group||a); if(g&&g.visible) out.push([name,g]); };
  qhCast.forEach((a,i)=>add((a.name||('cast'+i)),a));
  crowd.forEach((c,i)=>add('crowd'+i,c));
  add('walker',walker); add('dog',dog);
  return out;
}
function bandScan(){
  const hits=[];
  for(const [who,g] of bandActors()){
    const p=projBox(g);
    if(p.h<0.16) continue;                                  // a figure at the back is texture
    if(p.r<-1.05||p.l>1.05) continue;                        // out of frame sideways
    if(p.b<BAND.top && p.t>BAND.bot)
      hits.push({who, intr:+(BAND.top-p.b).toFixed(3), share:+p.h.toFixed(2),
                 head:headInBand(g), hand:handInBand(g)});
  }
  return hits;
}
function applyCaptionBand(){
  cam.clearViewOffset();
  const hits=bandScan();
  if(!hits.length) return null;
  // lift by the deepest intrusion, never more than 7 per cent of the frame, and never so far
  // that the head leaves the top
  const worst=hits.reduce((a,b)=>b.intr>a.intr?b:a);
  let lift=Math.min(worst.intr,0.14);
  cam.setViewOffset(W,H,0,Math.round(lift/2*H),W,H); cam.updateProjectionMatrix();
  const after=bandScan();
  const stillHead=after.filter(h=>h.head).length;
  return {who:worst.who, lift:+lift.toFixed(3), before:hits.length, after:after.length, headInBand:stillHead};
}
window.WALK=(a,t,sp,amp,by)=>walk(a,t,sp,amp,by);
window.KNEEFLEX=kneeFlex; window.ELBOWFLEX=elbowFlex;
window.BANDSCAN=(t)=>{ window.renderAt(t); return {shot:(shotAt(t)||{}).name, hits:bandScan(), band:CAPB}; };

window.renderAt=(t)=>{
  const s=shotAt(t);
  const D=Math.max(s.end-s.start,0.001);
  const local=clamp(t-s.start,0,D);
  lightsOff();
  fair.visible=false;
  hall.visible=false; city.visible=false;
  peds.forEach(p=>{ p.group.visible=false; }); walker.group.visible=false;
  boats.forEach(b=>{ b.visible=true; });
  winMats.forEach(m=>{ m.emissiveIntensity=2.2; });
  const base=s.base||s.name;
  const fn=SH[base]||SH.harbour_wide;
  fn(local,D);
  if(s.v){                                   // coverage shot: the beat stages, the lens is ours
    const cv=(String(s.subject||'').startsWith('pt:'))?null:CAMV[base];   // a fixed prop is framed by its own beat
    if(cv){
      const raw=s.v===1?cv.m:cv.c;
      const spec=Object.assign({},raw);
      if(raw.subj!==undefined){ spec.fill=(raw.fill||0.6)*(s.v===1?0.92:1.04); spec.off=(raw.off!==undefined?raw.off:(s.v===1?0.10:-0.12)); }
      const who=(typeof spec.subj==='string')?ACT[spec.subj]&&ACT[spec.subj]():null;
      const onStage=!who || (who.group? who.group.visible : who.visible);
      const plan=onStage?clearSight(planCam(spec), who&&(who.group||who)):null;
      if(plan && onStage){
        const k=smooth(clamp(local/Math.max(D,0.001),0,1));
        cam.position.lerpVectors(plan.p0,plan.p1,k);
        cam.up.set(0,1,0);
        const tg=plan.t0.clone().lerp(plan.t1,k);
        cam.lookAt(tg); cam.fov=plan.fov; cam.updateProjectionMatrix();
      }
    }
  }
  // the face rule: a shot that carries a narration line shows the face of the subject of that
  // line. Back-facing is allowed only for the walking-away beat at the end of a scene.
  // qh_city_pass is exempt by main's direction: the shot is him leaving, and a figure turned to
  // the lens with an empty street beside him has no direction. He walks away-left instead.
  if(base!=='qh_pair' && base!=='qh_city_pass'){
    try{
      const who=ACT[s.subject]&&ACT[s.subject]();
      const g=who&&(who.group||who);
      if(g && g.visible){
        g.updateWorldMatrix(true,false);
        const p0=new THREE.Vector3(); g.getWorldPosition(p0);
        const fwd=new THREE.Vector3(0,0,1).applyQuaternion(g.getWorldQuaternion(new THREE.Quaternion())).normalize();
        const toCam=cam.position.clone().sub(p0).normalize();
        if(base==='qh_mother_close' || fwd.dot(toCam) < 0.56){
          g.rotation.y=Math.atan2(toCam.x,toCam.z);   // turn to the lens, measured not typed
          g.updateWorldMatrix(true,true);
        }
      }
    }catch(e){}
  }
  // Keep the sun direction from the shot rig. Translate its shadow coverage, not the angle,
  // so the actor does not drop out of the shadow atlas as the camera moves to another set.
  {
    const g = ACT[s.subject]?.()?.group;
    const anchor = (g && g.visible) ? g.getWorldPosition(new THREE.Vector3())
                 : crowd.some(c=>c.group.visible) ? crowdCentre() : null;
    shadowAnchor = (world.visible && keyL.intensity>0 && anchor) ? anchor : null;
  }
  const band=applyCaptionBand();
  if(band) (window.BANDS=window.BANDS||[]).push(Object.assign({shot:s.name,t:+t.toFixed(2)},band));
  const subjFail=checkSubject(s);
  if(subjFail){
    const msg=`shot ${s.i} ${s.name} (${s.start.toFixed(1)}s): ${subjFail}`;
    window.FAILURES.push(msg);
    if(STRICT) throw new Error(msg);
  }
  updateWorld(t,{seaAmp:(s.sea??1),rainRate:(s.rain??16)});
  updatePeopleContact();
  updateCaptions(t);
  if(fadeEl) fadeEl.style.opacity=String(TL.fade?fadeOpacity(t):0);
  updateFocus();
  if(window.NORENDER) return s.name;   // staging hook: set the frame without drawing it
  if(composer){ composer.render(); } else { renderer.render(scene,cam); }
  return s.name;
};
function fadeOpacity(t){
  const f=TL.fade;
  if(t<f.in) return 1-(t/f.in);
  if(t>f.out) return clamp((t-f.out)/(TL.total-f.out),0,1);
  return 0;
}

// the end card is drawn on a canvas, and a canvas will silently fall back to Helvetica if the
// face has not loaded yet, so the page is not ready until Anton is
Promise.all([document.fonts.load('700 118px Anton').catch(()=>null), fetch('/timeline.json').then(r=>r.json())]).then(([_f,j])=>{
  TL=j; window.FILM_TITLE=j.title||'THE FILM'; buildCaptions();
  try{ addContactShadows(world,2.4); }catch(e){}
  window.SHOTNAMES=()=>TL.shots.map(s=>[s.base||s.name,s.start,s.end]);
  window.SHOTSUBJECTS=()=>TL.shots.map(s=>(s.subject===undefined?null:s.subject));
  window.SHOTAT=shotAt; window.ACTORS=ACT;   // the film's own subject lookup, for tooling
  // every part of every character casts: the body was assembled from pieces that were never
  // flagged, so a figure could stand in full sun on open paving and leave nothing under it.
  {
    const flag=g=>g&&g.traverse(o=>{ if(o.isMesh&&o.castShadow===false) o.castShadow=true; });
    qhCast.forEach(a=>flag(a.group)); crowd.forEach(c=>flag(c.group)); flag(walker&&walker.group);
  }
  window.READY=true;
}).catch(e=>{ window.ERR=String(e); });

window.THREE=THREE;
window.SCENE={scene,cam,composer,world,towerIn,cottageIn,bedroom,hall,city,SH,THREE,renderer,crowd,qhCast,dog,walker};
