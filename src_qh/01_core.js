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
function setFace(a,kind){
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
function walk(a,t,speed=1.6,amp=0.55,baseY){                  // no default: the ground comes from where the actor already stands
  if(baseY===undefined) baseY=(a.group&&isFinite(a.group.position.y))?a.group.position.y:0;
  const p=t*speed*Math.PI*2;
  a.legL.rotation.x=Math.sin(p)*amp; a.legR.rotation.x=-Math.sin(p)*amp;
  a.armL.rotation.x=-Math.sin(p)*amp*0.8; a.armR.rotation.x=Math.sin(p)*amp*0.8;
  a.group.position.y=baseY+Math.abs(Math.sin(p))*0.045;
}
