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
