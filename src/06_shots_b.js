// ================================================================ SHOTS B
// 14. the harbour, flat calm
SH.boats_calm=(t,D)=>{
  setVisible(true,false,false,false); rain.visible=false;
  placeCrowd(true,{spread:0.9});
  showOnly([]); goldenRig();
  const k=smooth(clamp(t/D,0,1));
  setCam(V(4.0,8.4,14.0-k*1.0), V(-1.0,1.2,-26), 44); shake(t,0.003);
};
// 15. father on the deck, looking up
SH.father_look=(t,D)=>{
  setVisible(true,false,false,false); hideCrowd(); rain.visible=false;
  showOnly([father]); goldenRig();
  const b=boats[1];
  const by=Math.sin(t*0.9+1.7)*0.12;
  father.group.position.set(10.0,1.15+by,-16.1);
  father.group.rotation.y=Math.PI*1.15;
  setFace(father,'flat',t);
  father.head.rotation.x=-0.42; father.head.rotation.y=0.22;
  father.armL.rotation.x=0.08; father.armR.rotation.x=0.06;
  keyL.intensity=0.8; rimL.intensity=1.2; rimL.position.set(2,8,6);
  faceL.intensity=0.7; faceL.position.set(10,4,-8); faceL.color.setHex(0xffd0a0);
  const k=smooth(clamp(t/D,0,1));
  setCam(V(13.4-0.5*k,2.45+by, -10.6+0.5*k), V(10.0,2.85+by,-16.1), 36); shake(t,0.004);
};
// 16. the boy in the tower
SH.boy_guilt=(t,D)=>{
  setVisible(false,true,false,false); hideCrowd(); rain.visible=false;
  showOnly([boy]); duskRig();
  pose(boy,TOWER_IN_POS.x,0.55+TOWER_IN_POS.z,0.15);
  setFace(boy,'sad',t);
  boy.head.rotation.set(0.34+0.05*Math.sin(t*0.9),0.10,0);
  boy.armL.rotation.x=0.10; boy.armR.rotation.x=0.04;
  keyL.intensity=0.2; rimL.intensity=0.9; rimL.position.set(0,6,-6); rimL.color.setHex(0x9fc0ff);
  faceKeyL.intensity=0.7; faceKeyL.position.set(-0.3+TOWER_IN_POS.x,1.9,-0.4+TOWER_IN_POS.z); faceKeyL.color.setHex(0xbcd2ff);
  const k=smooth(clamp(t/D,0,1));
  camIn(TOWER_IN_POS,V(0.45-0.05*k,1.80,2.55), V(0,1.72,0.45), 32); shake(t,0.002);
};
// 17. lying awake, rain
SH.bedroom_rain=(t,D)=>{
  setVisible(false,false,false,true); hideCrowd(); rain.visible=false;
  showOnly([boy]); nightRig();
  boy.group.rotation.set(0,2.35,0);
  boy.group.position.set(1.75+BED_POS.x,0.62,0.55+BED_POS.z);
  boy.legL.rotation.x=-1.35; boy.legR.rotation.x=-1.35;
  boy.head.rotation.x=0.10; boy.head.rotation.y=0.35;
  boy.armL.rotation.x=0.4; boy.armR.rotation.x=-0.3;
  setFace(boy,'worried',t);
  keyL.intensity=2.2; rimL.intensity=0.5; keyL.color.setHex(0x9fbce8);
  keyL.position.set(-6,10,-4);
  faceKeyL.intensity=1.6; faceKeyL.position.set(0.2+BED_POS.x,1.7,-0.4+BED_POS.z); faceKeyL.color.setHex(0xffb070);
  const k=smooth(clamp(t/D,0,1));
  camIn(BED_POS,V(0.95,1.72,1.35), V(-0.45,1.78,-2.10), 46); shake(t,0.003);
  // lightning
  const fl=Math.max(0,Math.sin(t*1.1)-0.86)*7;
  hemi.intensity=0.32+fl*0.5; keyL.intensity=0.5+fl*1.6;
};
// 18. the bell rings by itself
SH.bell_alone=(t,D)=>{
  setVisible(true,false,false,false); hideCrowd(); rain.visible=true;
  showOnly([]); nightRig();
  const k=smooth(clamp(t/D,0,1));
  tower.userData.bell.rotation.z=Math.sin(t*1.35)*0.40;
  setFog(0x0a1018,0.020);
  setCam(V(-9.4+0.5*k,26.8,23.4-0.6*k), V(-14,25.2,18), 46); shake(t,0.006);
  bellRings(t, V(-14,25.2,18), 0.8, 0.8);
  const fl=Math.max(0,Math.sin(t*0.7)-0.9)*9;
  hemi.intensity=0.32+fl*0.6; keyL.intensity=0.6+fl*1.4;
};
// 19. the tower, empty, the rope still
SH.tower_empty=(t,D)=>{
  setVisible(false,true,false,false); hideCrowd(); rain.visible=false;
  showOnly([]); nightRig();
  towerIn.userData.bellMesh.rotation.z=Math.sin(t*1.25)*0.13;
  towerIn.userData.lamps.forEach(l=>l.intensity=4);
  const k=smooth(clamp(t/D,0,1));
  camIn(TOWER_IN_POS,V(1.7-0.6*k,1.30+k*2.6,3.5-k*0.8), V(0,4.0+k*3.2,0), 52); shake(t,0.003);
};
// 20. the village counting the lights
SH.crowd_count=(t,D)=>{
  setVisible(true,false,false,false); rain.visible=true;
  placeCrowd(true,{x:0,z:3.0,spread:1.05});
  showOnly([]); nightRig();
  setFog(0x152238,0.013);
  lamps.forEach(l=>{ if(l.userData.light) l.userData.light.intensity=26; });
  hemi.intensity=1.15;
  const k=smooth(clamp(t/D,0,1));
  setCam(V(2.0-0.6*k,3.9,20.5-k*1.0), V(-0.5,3.1,2.0), 46); shake(t,0.005);
};
// 21. one light missing
SH.missing_light=(t,D)=>{
  setVisible(true,false,false,false); hideCrowd(); rain.visible=true;
  showOnly([]); nightRig();
  hemi.intensity=1.1;
  boats[2].visible=false;
  const k=smooth(clamp(t/D,0,1));
  setCam(V(0.5,1.55,-4.0-k*1.2), V(2.0,1.25,-30), 38); shake(t,0.004);
};
// 22. the empty boat at dawn
SH.empty_boat=(t,D)=>{
  setVisible(true,false,false,false); hideCrowd(); rain.visible=false;
  showOnly([]);
  setSky('dawn'); setFog(0x6a6a78,0.030);
  hemi.color.setHex(0x8a90b0); hemi.groundColor.setHex(0x2a3038); hemi.intensity=0.75;
  keyL.color.setHex(0xffd8b0); keyL.intensity=1.0; keyL.position.set(-30,16,-60); keyL.target.position.set(0,0,-30);
  rimL.intensity=0.5; fillL.intensity=0.5;
  boats[4].position.set(6,0,-40); boats[4].rotation.y=0.6;
  boats[4].userData.lantern.children[1].material.emissiveIntensity=4.0;
  boats[4].userData.glow.material.opacity=0.7;
  boats.forEach((b,i)=>{ if(i!==4) b.visible=false; });
  const k=smooth(clamp(t/D,0,1));
  setCam(V(2.6+0.6*k,2.5, -31.0-1.2*k), V(6.0,1.35,-40), 40); shake(t,0.004);
};
// 23. grandfather in the chair
SH.grandad_chair=(t,D)=>{
  setVisible(false,false,true,false); hideCrowd(); rain.visible=false;
  showOnly([grandad]); nightRig();
  const a=grandad;
  a.group.position.set(0.4+COT_POS.x,0.52,0.35+COT_POS.z); a.group.rotation.y=0.18;
  a.legL.rotation.x=-1.45; a.legR.rotation.x=-1.45;
  a.armL.rotation.x=-0.75; a.armR.rotation.x=-0.75;
  a.head.rotation.x=0.06;
  setFace(a,'sad',t);
  keyL.intensity=0.25; rimL.intensity=0.3;
  const k=smooth(clamp(t/D,0,1));
  camIn(COT_POS,V(-2.35+0.3*k,1.95,2.75-0.2*k), V(0.4,1.85,0.2), 48); shake(t,0.003);
};
// 24. the rest of the rule
SH.grandad_close=(t,D)=>{
  setVisible(false,false,true,false); hideCrowd(); rain.visible=false;
  showOnly([grandad]); nightRig();
  const a=grandad;
  a.group.position.set(0.4+COT_POS.x,0.52,0.35+COT_POS.z); a.group.rotation.y=0.18;
  a.legL.rotation.x=-1.45; a.legR.rotation.x=-1.45;
  a.armL.rotation.x=-0.75; a.armR.rotation.x=-0.70;
  a.head.rotation.set(0.04,0.10+0.04*Math.sin(t*0.7),0);
  setFace(a,'grim',t);
  keyL.intensity=0; rimL.intensity=0;
  faceKeyL.intensity=0.85; faceKeyL.position.set(0.95+COT_POS.x,2.25,-1.10+COT_POS.z); faceKeyL.color.setHex(0xffc890);
  faceL.intensity=0.3; faceL.position.set(0.4+COT_POS.x,1.8,-2.0+COT_POS.z);
  const k=smooth(clamp(t/D,0,1));
  camIn(COT_POS,V(0.05,2.14,2.35), V(0.4,2.10,0.35), 34); shake(t,0.002);
};
// 25. the rule: the bell and the rope
SH.rule_bell=(t,D)=>{
  setVisible(false,true,false,false); hideCrowd(); rain.visible=false;
  showOnly([]); nightRig();
  towerIn.userData.lamps.forEach(l=>l.intensity=22);
  towerIn.userData.rope.rotation.z=Math.sin(t*0.9)*0.02;
  const k=smooth(clamp(t/D,0,1));
  camIn(TOWER_IN_POS,V(0.9,1.05,2.6-0.3*k), V(0,6.2,0), 48); shake(t,0.003);
};
// 26. the ringer, thirty years on
SH.ringer_hands=(t,D)=>{
  setVisible(false,true,false,false); hideCrowd(); rain.visible=false;
  showOnly([ringer]); nightRig();
  const a=ringer;
  pose(a,0.05+TOWER_IN_POS.x,0.32+TOWER_IN_POS.z,Math.PI);
  const k=clamp(t/(D*0.8),0,1);
  const pull=smooth(k);
  a.armL.rotation.x=-2.45+pull*0.85; a.armR.rotation.x=-2.45+pull*0.85;
  a.head.rotation.x=0.18-pull*0.22;
  setFace(a,'grim',t);
  towerIn.userData.bellMesh.rotation.z=Math.sin(t*1.9)*0.16;
  keyL.intensity=0.4; rimL.intensity=0.5;
  camIn(TOWER_IN_POS,V(2.45,1.55,2.10), V(0.0,1.70,0.05), 44); shake(t,0.003);
};
// 27. he rings it true
SH.ringer_bell=(t,D)=>{
  setVisible(false,true,false,false); hideCrowd(); rain.visible=false;
  showOnly([ringer]); nightRig();
  const a=ringer;
  pose(a,TOWER_IN_POS.x,0.35+TOWER_IN_POS.z,Math.PI);
  a.armL.rotation.x=-1.55; a.armR.rotation.x=-1.55;
  a.head.rotation.x=-0.35;
  setFace(a,'flat',t);
  towerIn.userData.bellMesh.rotation.z=Math.sin(t*2.2)*0.30;
  const k=smooth(clamp(t/D,0,1));
  camIn(TOWER_IN_POS,V(2.9-0.3*k,1.75,2.3-0.3*k), V(-0.1,3.0,0), 52); shake(t,0.005);
  bellRings(t, V(0,7.0,0), 0.35, 0.5);
};
// 28. the storm
SH.storm_tower=(t,D)=>{
  setVisible(true,false,false,false); hideCrowd(); rain.visible=true;
  showOnly([]);
  setSky('storm'); setFog(0x0c1218,0.020);
  hemi.color.setHex(0x2a3a4a); hemi.groundColor.setHex(0x101418); hemi.intensity=0.3;
  keyL.color.setHex(0x9fb4cc); keyL.intensity=0.7; keyL.position.set(-18,30,18);
  rimL.intensity=0.6;
  tower.userData.bell.rotation.z=Math.sin(t*1.9)*0.38;
  const k=smooth(clamp(t/D,0,1));
  setCam(V(3.0-1.6*k,7.0+6.0*k,34.0-6.0*k), V(-14,20.0+4.0*k,18), 50); shake(t,0.007);
  const fl=Math.max(0,Math.sin(t*0.9)-0.93)*11;
  hemi.intensity=0.3+fl*0.7; keyL.intensity=0.7+fl*2.0;
};
// 29. the belfry, empty
SH.belfry_empty=(t,D)=>{
  setVisible(true,false,false,false); hideCrowd(); rain.visible=true;
  showOnly([]);
  setSky('storm'); setFog(0x0c1218,0.022);
  hemi.intensity=0.28; keyL.intensity=0.6; rimL.intensity=0.5;
  tower.userData.bell.rotation.z=Math.sin(t*1.6)*0.26;
  const k=smooth(clamp(t/D,0,1));
  setCam(V(-9.8+0.3*k,25.7,25.0-0.4*k), V(-14,25.5,18), 46); shake(t,0.005);
};
// 30. the tower, alone
SH.tower_final=(t,D)=>{
  setVisible(true,false,false,false); hideCrowd(); rain.visible=false;
  showOnly([]);
  setSky('night'); setFog(0x070c14,0.018);
  hemi.color.setHex(0x1e2c44); hemi.intensity=0.24;
  keyL.color.setHex(0x8fa8d8); keyL.intensity=0.5; keyL.position.set(-24,30,26);
  rimL.intensity=0.5;
  tower.userData.bell.rotation.z=Math.sin(t*1.2)*0.22;
  const k=smooth(clamp(t/D,0,1));
  setCam(V(9.0-3.6*k,3.4+1.6*k,42.0-4.0*k), V(-12.0,17.0+3.0*k,18), 46); shake(t,0.004);
  bellRings(t, V(-14,25.2,18), 1.6, 0.35);
};
