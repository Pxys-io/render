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
