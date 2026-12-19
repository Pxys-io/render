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
