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
