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
  pose(qh15,-6.5,25.5,Math.PI*1.55,2.4);
  setFace(qh15,'flat',t);
  qh15.armL.rotation.x=0.06; qh15.armR.rotation.x=-0.06;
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
