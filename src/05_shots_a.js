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
  setSky('night'); setFog(0x0e1830,0.014);
  hemi.color.setHex(0x2a3c5a); hemi.groundColor.setHex(0x101216); hemi.intensity=0.42;
  keyL.color.setHex(0x8fa8e0); keyL.intensity=0.9; keyL.position.set(-20,32,26); keyL.target.position.set(0,4,10);
  rimL.color.setHex(0xff8a4a); rimL.intensity=1.3; rimL.position.set(24,8,-20);
  fillL.color.setHex(0x2a4a6a); fillL.intensity=0.4; fillL.position.set(-10,6,20);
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
