// ================================================================ SHOTS B (Quiet Hour)
// 14. the town breathes again
SH.qh_thaw=(t,D)=>{
  setVisible(true,false,false,false); rain.visible=false; hall.visible=false; city.visible=false;
  placeCrowd(true,{spread:1.0}); thawPose();
  showOnlyQH([qh15]); dayRig();
  pose(qh15,4.15,22.9,Math.PI*0.35,2.4);
  setFace(qh15,'worried',t);
  const k=smooth(clamp(t/D,0,1));
  setCam(V(9.0-1.2*k,6.4,10.0+1.2*k), V(0.5,4.0,22.0), 48); shake(t,0.004);
};
// 15. she takes him home
SH.qh_walk_home=(t,D)=>{
  setVisible(true,false,false,false); rain.visible=false; hall.visible=false; city.visible=false;
  hideCrowd(); showOnlyQH([mother,qh15]); goldenRig();
  const k=smooth(clamp(t/D,0,1));
  const z=26.0+k*1.5;
  // Measured inside one coverage segment, not across cuts: the body covers 3.95 units in 1.2
  // seconds - 3.29 a second - while the legs at 0.42 cycles a second carry 0.43. Seven times apart,
  // which no cadence can close. So the translation comes down to 1.5 units a segment (1.14 a
  // second) and the cadence comes up to 1.1 cycles a second, where the legs and the ground agree.
  pose(mother,0.6,z,Math.PI*1.0); walk(mother,t*1.22,0.9,0.4,2.4);
  pose(qh15,1.9,z+0.2,Math.PI*1.02); walk(qh15,t*1.22,0.9,0.4,2.4);
  mother.armL.rotation.x=0.1;
  setFace(mother,'sad',t); setFace(qh15,'sad',t);
  setCam(V(4.6,3.9,z-2.4), V(1.2,3.7,z+0.4), 40); shake(t,0.004);
};
// 16. something walks the hall
SH.qh_hall=(t,D)=>{
  setVisible(false,false,false,false); world.visible=false; hall.visible=true; city.visible=false;
  hideCrowd(); qhCast.forEach(a=>a.group.visible=false); dog.visible=false;
  rain.visible=false;
  const k=smooth(clamp(t/D,0,1));
  // 6.6 units in 1.31 seconds is 5.74 a second - a figure crossing a hall at ten times walking
  // pace. The walker's own cycle carries 0.58 at the cadence it had, so both ends move: the cadence
  // comes up to about 1.0 cycles a second (legs carry 1.28) and the distance down to 1.6 units
  // (body 1.22). Ratio 0.95. He crosses less of the hall; if that loses the far end, main decides.
  const z=3.4-k*1.6;
  setSky('night'); setFog(0x1a1e2c,0.02);
  hemi.color.setHex(0x5a6a88); hemi.groundColor.setHex(0x2a2620); hemi.intensity=0.85;
  keyL.intensity=0; rimL.color.setHex(0x9ab0d8); rimL.intensity=1.6; rimL.position.set(0.5,3.2,z-4.0); rimL.target.position.set(0,1.2,z); fillL.intensity=0.25;
  walker.group.visible=true;
  walker.group.position.set(HALL_POS.x+0.0,0,HALL_POS.z+z);
  walker.group.rotation.y=Math.PI;
  walk(walker,t*1.1,0.9,0.35);
  camIn(HALL_POS,V(0.15,1.75,5.2), V(0.0,1.55,z-0.6), 44); shake(t,0.003);
};
// 17. it stops at his door
SH.qh_door=(t,D)=>{
  world.visible=false; hall.visible=true; city.visible=false; towerIn.visible=false; cottageIn.visible=false; bedroom.visible=false;
  hideCrowd(); qhCast.forEach(a=>a.group.visible=false); dog.visible=false;
  setSky('night'); setFog(0x1a1e2c,0.02);
  hemi.color.setHex(0x5a6a88); hemi.intensity=0.8;
  keyL.intensity=0; rimL.color.setHex(0x9ab0d8); rimL.intensity=1.7; rimL.position.set(-1.2,2.6,-4.6); rimL.target.position.set(-0.55,1.0,-2.0); fillL.intensity=0.2;
  walker.group.visible=true;
  walker.group.position.set(HALL_POS.x-0.55,0,HALL_POS.z-2.0);
  walker.group.rotation.y=Math.PI*0.5;
  walker.armL.rotation.x=0; walker.armR.rotation.x=0;
  const k=smooth(clamp(t/D,0,1));
  camIn(HALL_POS,V(0.62,1.32,0.55+k*0.3), V(-0.1,1.05,-2.0), 40); shake(t,0.002);
};
// 18. footprints in the flour
SH.qh_flour=(t,D)=>{
  world.visible=false; hall.visible=true; city.visible=false; towerIn.visible=false; cottageIn.visible=false; bedroom.visible=false;
  hideCrowd(); qhCast.forEach(a=>a.group.visible=false); dog.visible=false;
  lamplitRig(HALL_POS);
  rimL.intensity=0.3; fillL.intensity=0.4;
  faceKeyL.intensity=0.65; faceKeyL.position.copy(HALL_POS).add(V(-0.38,1.90,5.55));
  // somebody has to be in this shot: the mother standing over the flour, looking down at it
  mother.group.visible=true;
  pose(mother,HALL_POS.x+0.10,HALL_POS.z+4.3,Math.PI,floorAt(HALL_POS.x+0.10,HALL_POS.z+4.3));
  mother.head.rotation.x=0.38; mother.armR.rotation.x=-0.55;
  setFace(mother,'worried',t);
  const k=smooth(clamp(t/D,0,1));
  const pl=(typeof planCam==='function')?planCam({subj:'mother',lens:35,fill:0.52,yaw:0.30,move:'push',aim:0.55}):null;
  if(pl){ cam.position.copy(pl.p0); cam.lookAt(pl.t0); cam.fov=pl.fov; cam.updateProjectionMatrix(); shake(t,0.002); }
  else { camIn(HALL_POS,V(0.55,0.95,5.2-k*0.6), V(-0.1,0.28,2.4), 46); shake(t,0.002); }
};
// 19. she holds him in the yard
SH.qh_yard=(t,D)=>{
  world.visible=true; hall.visible=false; city.visible=false;
  placeCrowd(false); showOnlyQH([mother,qh15]); goldenRig();
  pose(qh15,0.9,26.0,Math.PI*0.9,2.4);
  pose(mother,1.55,26.6,Math.PI*1.1,2.4);
  mother.armL.rotation.x=-0.58; mother.armL.rotation.z=0.30;
  mother.armR.rotation.x=-0.58; mother.armR.rotation.z=-0.30;  // both arms down and turned toward the boy
  qh15.armL.rotation.x=-0.42; qh15.armR.rotation.x=-0.42;
  qh15.head.rotation.x=0.25;
  setFace(qh15,'sad',t); setFace(mother,'sad',t);
  const k=smooth(clamp(t/D,0,1));
  setCam(V(5.0-0.3*k,3.95,23.4), V(1.2,3.60,26.4), 42); shake(t,0.003);
};
// 20. the real rule
SH.qh_mother_close=(t,D)=>{
  world.visible=true; hall.visible=false; city.visible=false;
  placeCrowd(false); showOnlyQH([mother]); goldenRig();
  stalls.forEach(s2=>{ s2.visible=false; });   // a stall awning crosses this lens as a floating plank
  windowBoxes.forEach(b2=>{ b2.visible=false; });  // and a flower box cropped off its window reads as a floating plate
  pose(mother,1.55,26.6,Math.PI*1.1,2.4);
  mother.head.rotation.set(0.05,0.10+0.03*Math.sin(t*0.7),0);
  setFace(mother,'grim',t);
  faceKeyL.intensity=0.55; faceKeyL.position.set(1.2,3.5,25.4);
  faceL.intensity=0.3; faceL.position.set(2.4,4.0,27.6);
  const k=smooth(clamp(t/D,0,1));
  setCam(V(3.05-0.05*k,4.55,25.15), V(1.58,3.80,26.6), 36); shake(t,0.002);
};
// 21. he listens
SH.qh_boy_listen=(t,D)=>{
  world.visible=true; hall.visible=false; city.visible=false;
  placeCrowd(false); showOnlyQH([qh15]); goldenRig();
  pose(qh15,0.9,26.0,Math.PI*0.95,2.4);
  qh15.head.rotation.set(0.10,0.12,0);
  setFace(qh15,'worried',t);
  faceKeyL.intensity=0.55; faceKeyL.position.set(0.4,3.5,25.0);
  const k=smooth(clamp(t/D,0,1));
  setCam(V(-0.50+0.05*k,4.15,23.40), V(0.9,4.02,26.0), 38); shake(t,0.002);
};
// 22. the city, at three
SH.qh_city=(t,D)=>{
  world.visible=false; hall.visible=false; cottageIn.visible=false; towerIn.visible=false; bedroom.visible=false;
  city.visible=true; rain.visible=false; hideCrowd();
  qhCast.forEach(a=>a.group.visible=false); qh40.group.visible=true; dog.visible=false;
  setSky('day'); setFog(0xc8d0d8,0.008);
  hemi.color.setHex(0xbcd0e8); hemi.groundColor.setHex(0x8a8a86); hemi.intensity=0.95;
  keyL.color.setHex(0xfff2dc); keyL.intensity=3.2; keyL.position.set(30,40,-30); keyL.target.position.set(0,2,0);
  rimL.intensity=0.4; fillL.intensity=0.35;
  placePeds(true,t);
  pose(qh40,CITY_POS.x+0.0,CITY_POS.z+2.0,Math.PI,0);
  qh40.armL.rotation.x=0; qh40.armR.rotation.x=0;
  qh40.legL.rotation.x=0; qh40.legR.rotation.x=0;
  setFace(qh40,'flat',t);
  const k=smooth(clamp(t/D,0,1));
  camIn(CITY_POS,V(6.0-1.0*k,1.78,10.4-1.2*k), V(0.0,1.28,2.0), 44); shake(t,0.004);
};
// 23. they walk around him
SH.qh_city_pass=(t,D)=>{
  world.visible=false; hall.visible=false; cottageIn.visible=false; towerIn.visible=false; bedroom.visible=false;
  city.visible=true; rain.visible=false; hideCrowd();
  qhCast.forEach(a=>a.group.visible=false); qh40.group.visible=true; dog.visible=false;
  setSky('day'); setFog(0xc8d0d8,0.008);
  hemi.color.setHex(0xbcd0e8); hemi.groundColor.setHex(0x8a8a86); hemi.intensity=0.95;
  keyL.color.setHex(0xfff2dc); keyL.intensity=3.2; keyL.position.set(30,40,-30); keyL.target.position.set(0,2,0);
  placePeds(true,t);
  // one pedestrian, behind him and to the right; the left half stays open, because that is
  // the space he is walking into and a second figure there would close the shot
  peds.forEach(p=>{ p.group.visible=false; });
  if(peds[0]){
    const p=peds[0];
    p.group.visible=true;
    p.group.position.set(CITY_POS.x+4.8,0,CITY_POS.z-1.0+mod(t*1.05,3.0));
    p.group.rotation.y=Math.PI;
    walk(p,t*1.05,1.2,0.5);
  }
  // he walks out of frame left: body turned away from the lens and into profile, so the frame
  // has a direction and the empty street is where he is going
  pose(qh40,CITY_POS.x+0.0,CITY_POS.z+1.0,-2.12,0);
  walk(qh40,t,1.15,0.30);
  qh40.group.position.y=0;
  setFace(qh40,'flat',t);
  const k=smooth(clamp(t/D,0,1));
  camIn(CITY_POS,V(1.60,1.96,6.1), V(-1.10,1.12,1.0), 50); shake(t,0.002);
};
// 24. he waits and listens
SH.qh_city_wait=(t,D)=>{
  world.visible=false; hall.visible=false; cottageIn.visible=false; towerIn.visible=false; bedroom.visible=false;
  city.visible=true; rain.visible=false; hideCrowd();
  qhCast.forEach(a=>a.group.visible=false); qh40.group.visible=true; dog.visible=false;
  setSky('day'); setFog(0xc8d0d8,0.008);
  hemi.color.setHex(0xbcd0e8); hemi.intensity=0.9;
  keyL.color.setHex(0xfff2dc); keyL.intensity=2.8; keyL.position.set(30,40,-30); keyL.target.position.set(0,2,0);
  placePeds(false);
  pose(qh40,CITY_POS.x+0.0,CITY_POS.z+3.4,Math.PI*0.94,0);
  qh40.head.rotation.set(0.06,0.05,0);
  setFace(qh40,'worried',t);
  faceKeyL.intensity=0.45; faceKeyL.position.set(0.6,3.4,3.2);
  const k=smooth(clamp(t/D,0,1));
  faceKeyL.intensity=0.9; faceKeyL.position.set(CITY_POS.x+0.9,2.7,CITY_POS.z+4.4);
  fillL.color.setHex(0xffffff); fillL.intensity=1.5; fillL.position.set(CITY_POS.x+2.0,3.0,CITY_POS.z+7.0);
  camIn(CITY_POS,V(0.42-0.04*k,1.62,5.85), V(0.0,1.32,2.0), 42); shake(t,0.002);
};
// 25. footsteps behind him
SH.qh_footsteps=(t,D)=>{
  world.visible=false; hall.visible=false; cottageIn.visible=false; towerIn.visible=false; bedroom.visible=false;
  city.visible=true; rain.visible=false; hideCrowd();
  qhCast.forEach(a=>a.group.visible=false); qh40.group.visible=true; dog.visible=false;
  setSky('day'); setFog(0xc8d0d8,0.008);
  hemi.color.setHex(0xbcd0e8); hemi.intensity=0.85;
  keyL.color.setHex(0xfff2dc); keyL.intensity=2.6; keyL.position.set(30,40,-30); keyL.target.position.set(0,2,0);
  placePeds(false);
  pose(qh40,CITY_POS.x+0.0,CITY_POS.z+3.4,Math.PI*0.94,0);
  qh40.head.rotation.y=-0.12;
  setFace(qh40,'worried',t);
  walker.group.visible=true;
  walker.group.position.set(CITY_POS.x+0.35,0,CITY_POS.z+5.2);
  walker.group.rotation.y=Math.PI;
  walk(walker,t*0.4,0.75,0.3);
  const k=smooth(clamp(t/D,0,1));
  camIn(CITY_POS,V(1.45,1.70,1.35), V(0.2,1.42,4.6), 38); shake(t,0.002);
};
// 26. and they wait with him
SH.qh_pair=(t,D)=>{
  world.visible=false; hall.visible=false; cottageIn.visible=false; towerIn.visible=false; bedroom.visible=false;
  city.visible=true; rain.visible=false; hideCrowd();
  qhCast.forEach(a=>a.group.visible=false); qh40.group.visible=true; dog.visible=false;
  setSky('day'); setFog(0xc8d0d8,0.008);
  hemi.color.setHex(0xbcd0e8); hemi.intensity=0.85;
  keyL.color.setHex(0xfff2dc); keyL.intensity=2.6; keyL.position.set(30,40,-30); keyL.target.position.set(0,2,0);
  placePeds(false);
  // the ending used to be two figures standing still for six seconds while the words went by.
  // they walk now: legs and arms cycle, and both drift away from the lens so the last shot has an
  // event in it instead of a caption over a locked frame.
  const k=smooth(clamp(t/D,0,1));
  // the beat walks them on purpose - the comment above says so - but the drift was 0.42 a second
  // against legs carrying 1.94. The legs are right and the translation was missing: 1.7 a second
  // puts the pair inside twenty percent of their own stride.
  const dz=-1.7*t;
  pose(qh40,CITY_POS.x+0.0,CITY_POS.z+3.4+dz,Math.PI*0.94,0);
  walk(qh40,t,1.30,0.40);
  setFace(qh40,'flat',t);
  walker.group.visible=true;
  walker.group.position.set(CITY_POS.x+0.95,0,CITY_POS.z+4.05+dz);   // a step to the side and back, so both read
  walker.group.rotation.y=Math.PI*0.94;
  walk(walker,t,1.30,0.40);
  fillL.color.setHex(0xffffff); fillL.intensity=1.5; fillL.position.set(CITY_POS.x+2.0,3.0,CITY_POS.z+7.0);
  // higher and a step back: at eye level the near figure's head sat flat against the pale wall
  // low and tilted up so the heads come off the pale wall and onto sky and windows
  // stand them further from the wall and shoot level, so the heads have depth behind them
  // a wide rather than a tight back-shot: two small figures in the city read better than two
  // heads filling the frame against a pale wall
  setFog(0xc8d0d8,0.008+0.0035*k);            // the street thickens as they go
  camIn(CITY_POS,V(5.15-0.30*k,2.45,9.90-0.50*k), V(0.34,1.30,3.30+dz*0.60), 36); shake(t,0.002);
};

// ---- the end card -------------------------------------------------------------------------
// A film that stops on a mid-scene frame with nothing after it reads as an unfinished export.
// The card is drawn in the page, not in ffmpeg, so it is part of the cut and every film gets it
// from the same place. The title comes from timeline.json; the line under it is the call to
// action, and it stays empty until the film's owner says what it should say.
SH.qh_endcard=(t,D)=>{
  world.visible=false; hall.visible=false; city.visible=false; cottageIn.visible=false;
  towerIn.visible=false; bedroom.visible=false; rain.visible=false; hideCrowd();
  qhCast.forEach(a=>a.group.visible=false); dog.visible=false; walker.group.visible=false;
  lightsOff();
  hemi.intensity=0; fillL.intensity=0; rimL.intensity=0;
  scene.background=new THREE.Color(0x07080a);
  setFog(0x07080a,0.0);
  cam.position.set(0,2,6.2); cam.up.set(0,1,0); cam.lookAt(0,2,0);
  cam.fov=40; cam.updateProjectionMatrix();
  if(!window.__card){
    const W2=1080,H2=1920;
    const tex=cvTex(W2,H2,(g)=>{
      g.fillStyle='#07080a'; g.fillRect(0,0,W2,H2);
      const vg=g.createRadialGradient(W2/2,H2*0.46,80,W2/2,H2*0.46,W2*0.95);
      vg.addColorStop(0,'rgba(28,30,36,0.95)'); vg.addColorStop(1,'rgba(7,8,10,1)');
      g.fillStyle=vg; g.fillRect(0,0,W2,H2);
      const title=(window.FILM_TITLE||'THE FILM').toUpperCase();
      g.textAlign='center'; g.textBaseline='middle';
      // the title is set in the same face as the captions, so the card belongs to the film
      const size=title.length>16?92:118;
      g.font=`${size}px Anton, sans-serif`;
      g.fillStyle='#f4f1ea';
      g.shadowColor='rgba(0,0,0,0.85)'; g.shadowBlur=24;
      const lines=title.split(' ');
      let y=H2*0.46-(lines.length-1)*size*0.62;
      for(const ln of lines){ g.fillText(ln,W2/2,y); y+=size*1.24; }
      g.shadowBlur=0;
      // no rule under the title: a line promises something that follows it, and nothing follows
      const ruleY=H2*0.46+(lines.length)*size*0.78;
      const cta=(window.CARD_CTA||'').toUpperCase();
      if(cta){
        g.font='34px Anton, sans-serif';
        g.fillStyle='rgba(244,241,234,0.82)';
        g.fillText(cta,W2/2,ruleY+96);
      }
    });
    const mat=new THREE.MeshBasicMaterial({map:tex,transparent:true,opacity:1,fog:false,depthTest:false,depthWrite:false});
    const m=new THREE.Mesh(new THREE.PlaneGeometry(3.7,6.6),mat);
    m.position.set(0,2,0); m.renderOrder=999; scene.add(m); window.__card=m;
  }
  window.__card.visible=true;
  const k=clamp(t/Math.max(D,0.001),0,1);
  window.__card.material.opacity=clamp(t/0.55,0,1);          // fade up from black, not a pop
  const s=1.015-0.015*smooth(k);
  window.__card.scale.set(s,s,1);
};
