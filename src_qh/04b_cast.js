// ================================================================ CAST (Quiet Hour)
const qh15=avatar({skin:0xf2c39a,cloth:0x6a7a5a,pants:0x3a3a42,hair:0x3a2418,shoe:0x1a1a1e,scale:1.0,expr:'neutral'});
const mother=avatar({skin:0xe8bc95,cloth:0x5a4a6a,pants:0x2a2a32,hair:0x2a1c14,shoe:0x1a1a1e,skirt:0x5a4a6a,apron:0xf0ece0,scale:1.02,expr:'worried'});
const qh40=avatar({skin:0xe2b189,cloth:0x33383f,pants:0x2a2e36,hair:0x2a1c14,shoe:0x141418,scarf:0x6a3a3a,scale:1.03,expr:'flat'});
const qhCast=[qh15,mother,qh40];
qhCast.forEach(a=>{ a.group.visible=false; scene.add(a.group); });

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
    const a=avatar(cfg);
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
const walker=avatar({skin:0xd6a883,cloth:0x262a34,pants:0x1e2028,hair:0x241a14,shoe:0x14161a,scale:1.08,expr:'flat',hairId:'side_parting',hairSeed:17});
walker.group.visible=false; scene.add(walker.group);
