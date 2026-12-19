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
    g.strokeStyle='rgba(64,64,68,0.5)'; g.lineWidth=3;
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
  paveTex.wrapS=paveTex.wrapT=THREE.RepeatWrapping; paveTex.repeat.set(12.5,5.4); paveTex.anisotropy=8;
  const paveM=new THREE.MeshStandardMaterial({color:0x9a9a96,roughness:0.95,map:paveTex});
  const pave=new THREE.Mesh(new THREE.PlaneGeometry(60,26),paveM);
  pave.rotation.x=-Math.PI/2; pave.receiveShadow=true; city.add(pave);
  const roadM=new THREE.MeshStandardMaterial({color:0x3a3a3e,roughness:0.9});
  const road=new THREE.Mesh(new THREE.PlaneGeometry(60,9),roadM);
  road.rotation.x=-Math.PI/2; road.position.set(0,0.01,10.5); city.add(road);
  for(let i=-7;i<=7;i++){ const d=box(1.8,0.02,0.16,M(0xe8e8e0,{roughness:0.9}),i*3.6,0.02,10.5,city); }
  // kerb
  box(60,0.18,0.4,paveM,0,0.09,5.9,city);
  // tall buildings
  const R=seeded(303);
  const cols=[0xd8d0c4,0xc8c0b4,0xb8b0a8,0xd0c8bc,0xa8a8a4];
  for(const side of [-1,1]){
    for(let i=0;i<6;i++){
      const w=7+R()*3, h=14+R()*14, d=6+R()*3;
      const bx=side*(12+R()*2), bz=-12+i*7;
      const b=box(w,h,d,M(cols[(i+ (side>0?1:0))%cols.length],{roughness:0.92}),bx,h/2,bz,city);
      // window grid on the street face
      const wm=new THREE.MeshStandardMaterial({color:0x3a4a58,roughness:0.3,metalness:0.5});
      const fm2=M(0xdcd6cc,{roughness:0.9});
      const rows=Math.floor(h/3.2), colsN=3;
      for(let r=0;r<rows;r++) for(let c=0;c<colsN;c++){
        const wx=bx-side*(w/2+0.03), wy=2.2+r*3.2, wz=bz-d/2+ (c+1)*(d/(colsN+1));
        box(0.12,1.5,1.2,fm2,wx+side*0.02,wy,wz,city);        // frame surround
        box(0.10,1.30,1.00,wm,wx,wy,wz,city);                  // glass, set inside the frame
        box(0.22,0.09,1.34,fm2,wx-side*0.04,wy-0.79,wz,city);  // sill
        box(0.14,0.06,0.05,M(0xb8b2a8,{roughness:0.9}),wx-side*0.06,wy,wz,city); // mullion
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
