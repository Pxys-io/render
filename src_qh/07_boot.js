// ================================================================ BOOT
const capEl=document.getElementById('cap');
const fadeEl=document.getElementById('fade');
let TL=null, LINES=[], curLine=-1;

function buildCaptions(){
  capEl.innerHTML='';
  LINES=TL.lines;
  LINES.forEach((ln,i)=>{
    const d=document.createElement('div');
    d.className='line';
    ln.words.forEach(w=>{
      const s=document.createElement('span');
      s.className='w'+(ln.stress?' stress':''); s.textContent=w.text;
      d.appendChild(s);
    });
    capEl.appendChild(d);
    ln.el=d; ln.spans=Array.from(d.children);
  });
}
function updateCaptions(t){
  let idx=-1;
  for(let i=0;i<LINES.length;i++){ if(t>=LINES[i].start-0.06 && t<=LINES[i].end+0.10) idx=i; }
  if(idx!==curLine){
    if(curLine>=0 && LINES[curLine]) LINES[curLine].el.classList.remove('on');
    if(idx>=0) LINES[idx].el.classList.add('on');
    curLine=idx;
  }
  if(idx>=0){
    const ln=LINES[idx];
    for(let i=0;i<ln.words.length;i++){
      const w=ln.words[i];
      const on=(t>=w.start-0.02 && t<=w.end+0.06);
      ln.spans[i].classList.toggle('pop',on);
    }
  }
}

// ---- coverage: lens package and the framing helper used by the split shot list
const LENS={18:67.4,24:53.1,35:37.8,50:27.0,85:16.1};
const ACT={boy:()=>qh15, grown:()=>qh40, mother:()=>mother, father:()=>father, grandad:()=>grandad,
           ringer:()=>ringer, walker:()=>walker, dog:()=>dog};
function subjPoint(s){
  if(s && s.isVector3) return {p:s.clone(), s:1};
  if(s==='crowd'){                      // frame the crowd as a group, not its first member
    const vis=crowd.filter(c=>c.group.visible);
    if(!vis.length) return null;
    const c0=new THREE.Vector3(); let n=0, hh=0;
    for(const c of vis){ c.group.updateWorldMatrix(true,true);
      const v=new THREE.Vector3(); c.group.getWorldPosition(v); c0.add(v); n++;
      try{ const b=new THREE.Box3().setFromObject(c.group); const d=b.max.y-b.min.y; if(d>0.2&&d<6) hh+=d; }catch(e){ hh+=1.8; }
    }
    c0.multiplyScalar(1/n);
    return {p:c0, h:(hh/n)||1.8, s:1};
  }
  const a=(typeof s==='string')?(ACT[s]?ACT[s]():null):s;
  if(!a) return null;
  const g=a.group||a;
  g.updateWorldMatrix(true,true);
  const v=new THREE.Vector3(); g.getWorldPosition(v);
  // measure the actor instead of trusting a typed height: the cast changes, the camera should not
  let h=0;
  try{ const b=new THREE.Box3().setFromObject(g); const hh=b.max.y-b.min.y; if(hh>0.2&&hh<6) h=hh; }catch(e){}
  if(!h) h=1.8*((a.userData&&a.userData.scale)||g.scale.y||1);
  return {p:v, h, s:(a.userData&&a.userData.scale)||g.scale.y||1};
}
// frame an actor (or a fixed point) so its whole height fits with margin, then move the lens
function roomCam(spec,room,p,h){
  const fill=spec.fill||0.62;
  const margin=0.30;
  const zmin=room.base.z+room.min.z+margin, zmax=room.base.z+room.max.z-margin;
  const ymin=room.base.y+0.45, ymax=room.base.y+room.max.y-0.15;
  const lens=spec.lens||35, f=LENS[lens]*Math.PI/180;
  let d=(h/fill)/(2*Math.tan(f/2));
  const side=(p.z-room.base.z)<0?1:-1;              // shoot from the room's middle toward the wall
  let camZ=p.z+side*d;
  if(camZ>zmax||camZ<zmin) camZ=side>0?Math.min(zmax,p.z+d):Math.max(zmin,p.z-d);
  let dist=Math.abs(camZ-p.z);
  if(dist<0.6){ camZ=p.z-side*d; dist=Math.abs(camZ-p.z); }        // the near wall is too close: turn around
  dist=Math.max(dist,0.35);
  const fovNeeded=2*Math.atan((h/fill)/(2*dist))*180/Math.PI;      // widen the lens rather than leave the room
  const fov=Math.min(92,Math.max(fovNeeded,22));
  const y=Math.min(Math.max(p.y+h*(spec.eye??0.62),ymin),ymax);
  const x=Math.min(Math.max(p.x+(spec.off||0),room.base.x+room.min.x+0.28),room.base.x+room.max.x-0.28);
  const p0=new THREE.Vector3(x,y,camZ);
  const p1=p0.clone().add(new THREE.Vector3(0,0,(camZ>p.z?-1:1)*Math.min(0.30,dist*0.06)));
  const t0=new THREE.Vector3(p.x,p.y+h*(spec.aim??0.55),p.z);
  return {p0,p1,t0,t1:t0.clone(),fov};
}
function planCam(spec){
  const q=subjPoint(spec.subj); if(!q) return null;
  const p=q.p, h=q.h;
  // inside a room the camera cannot stand outside the walls, and a corridor has only one axis
  // long enough to hold a medium: solve along that axis, widen the lens if the room is short,
  // and keep the camera inside the room whatever the subject's size asks for.
  if(typeof roomAt==='function'){
    const room=roomAt(p.x,p.z);
    if(room) return roomCam(spec,room,p,h);
  }
  const lens=spec.lens||35, fill=spec.fill||0.62;
  const f=LENS[lens]*Math.PI/180;
  const d0=spec.dist ?? (h/fill)/(2*Math.tan(f/2));
  const yaw=spec.yaw||0;
  const dir=new THREE.Vector3(Math.sin(yaw),0,Math.cos(yaw));
  const perp=new THREE.Vector3(dir.z,0,-dir.x);
  const aim=spec.aim??0.55, lift=spec.lift??0.16;
  const cy=p.y+h*(aim+lift);
  const p0=new THREE.Vector3(p.x,cy,p.z).addScaledVector(dir,d0);
  const move=spec.move||'push';
  const p1 = move==='pan'  ? p0.clone().addScaledVector(perp, d0*0.20)
           : move==='pull' ? p0.clone().addScaledVector(dir,  d0*0.15)
           : move==='rise' ? p0.clone().add(new THREE.Vector3(0, h*0.10, 0))
           :                 p0.clone().addScaledVector(dir, -d0*0.13);
  const t0=new THREE.Vector3(p.x, p.y+h*aim, p.z);
  const t1=t0.clone().add(new THREE.Vector3(0, move==='rise'?h*0.06:0, 0));
  if(![p0,p1,t0,t1].every(v=>isFinite(v.x)&&isFinite(v.y)&&isFinite(v.z))) return null;
  return {p0,p1,t0,t1,fov:LENS[lens]};
}
// per beat: m = medium coverage, c = close coverage
const CAMV={
  qh_square:      {m:{subj:'crowd', lens:35, fill:0.66, yaw:0.25, move:'pan'},
                   c:{subj:'boy',   lens:50, fill:0.42, yaw:0.15}},
  qh_clock:       {m:{subj:new THREE.Vector3(-14,11.5,21.4), lens:50, fill:0.55, dist:9.0, move:'push'},
                   c:{subj:new THREE.Vector3(-14,11.5,21.4), lens:85, fill:0.40, dist:7.5, move:'rise'}},
  qh_crowd:       {m:{subj:'crowd', lens:35, fill:0.55, yaw:0.5, move:'pan'},
                   c:{subj:'mother',lens:50, fill:0.40, yaw:0.6}},
  qh_shoulder:    {m:{subj:'mother',lens:35, fill:0.60, yaw:1.9, move:'pan'},
                   c:{subj:'mother',lens:35, fill:0.38, yaw:1.95, move:'pan'}},
  qh_boy_face:    {m:{subj:'boy',   lens:50, fill:0.45, yaw:0.35, move:'push'},
                   c:{subj:'boy',   lens:85, fill:0.62, yaw:-0.3, aim:0.66, lift:0.14}},
  qh_boy_square:  {m:{subj:'boy',   lens:35, fill:0.86, yaw:0.62, move:'pull'},
                   c:{subj:'boy',   lens:50, fill:0.60, yaw:1.1}},
  qh_dog:         {m:{subj:'dog',   lens:35, fill:0.50, yaw:0.8, move:'pan'},
                   c:{subj:'dog',   lens:50, fill:0.34, yaw:0.85}},
  qh_strike:      {m:{subj:'crowd', lens:35, fill:0.60, yaw:2.6, move:'push'},
                   c:{subj:new THREE.Vector3(0,9.0,20.0), lens:50, fill:0.50, dist:12, move:'rise'}},
  qh_frozen:      {m:{subj:'crowd', lens:35, fill:0.60, yaw:1.2, move:'pan'},
                   c:{subj:'boy',   lens:50, fill:0.36, yaw:0.9}},
  qh_run:         {m:{subj:'boy',   lens:35, fill:0.58, yaw:0.4, move:'pan'},
                   c:{subj:'boy',   lens:50, fill:0.38, yaw:-0.5}},
  qh_run_faces:   {m:{subj:'boy',   lens:50, fill:0.42, yaw:0.3, move:'pan'},
                   c:{subj:'boy',   lens:85, fill:0.30, yaw:0.9}},
  qh_fountain:    {m:{subj:'boy',   lens:35, fill:0.58, yaw:0.9, move:'pull'},
                   c:{subj:'boy',   lens:50, fill:0.40, yaw:1.6}},
  qh_faces:       {m:{subj:'boy',   lens:50, fill:0.42, yaw:0.2, move:'push'},
                   c:{subj:'mother',lens:85, fill:0.30, yaw:0.6}},
  qh_thaw:        {m:{subj:'crowd', lens:35, fill:0.60, yaw:1.8, move:'pan'},
                   c:{subj:'boy',   lens:50, fill:0.36, yaw:1.2}},
  qh_walk_home:   {m:{subj:'boy',   lens:35, fill:0.56, yaw:2.4, move:'pan'},
                   c:{subj:'mother',lens:50, fill:0.38, yaw:2.0}},
  qh_hall:        {m:{subj:'walker',lens:35, fill:0.60, yaw:0.0, move:'push'},
                   c:{subj:'walker',lens:50, fill:0.40, yaw:0.0}},
  qh_door:        {m:{subj:'walker',lens:50, fill:0.45, yaw:0.5, move:'push'},
                   c:{subj:'walker',lens:85, fill:0.32, yaw:0.5}},
  qh_flour:       {m:{subj:'mother',lens:35, fill:0.58, yaw:1.0, move:'pan'},
                   c:{subj:'boy',   lens:50, fill:0.42, yaw:0.4, aim:0.78, eye:0.38}},
  qh_yard:        {m:{subj:'boy',   lens:35, fill:0.58, yaw:0.8, move:'pan'},
                   c:{subj:'mother',lens:50, fill:0.38, yaw:1.4}},
  qh_mother_close:{m:{subj:'mother',lens:50, fill:0.42, yaw:1.2, move:'push'},
                   c:{subj:'mother',lens:85, fill:0.30, yaw:0.6}},
  qh_boy_listen:  {m:{subj:'boy',   lens:50, fill:0.42, yaw:0.4, move:'push'},
                   c:{subj:'boy',   lens:85, fill:0.30, yaw:-0.2}},
  qh_city:        {m:{subj:'boy',   lens:35, fill:0.55, yaw:0.2, move:'pan'},
                   c:{subj:'boy',   lens:50, fill:0.36, yaw:1.0}},
  qh_city_pass:   {m:{subj:'boy',   lens:35, fill:0.52, yaw:1.6, move:'pan'},
                   c:{subj:'walker',lens:50, fill:0.38, yaw:0.6}},
  qh_city_wait:   {m:{subj:'boy',   lens:35, fill:0.46, yaw:0.9, move:'pull'},
                   c:{subj:'boy',   lens:50, fill:0.36, yaw:1.5}},
  qh_footsteps:   {m:{subj:'walker',lens:35, fill:0.55, yaw:1.1, move:'pan'},
                   c:{subj:'boy',   lens:50, fill:0.36, yaw:0.7}},
  qh_pair:        {m:{subj:'boy',   lens:35, fill:0.55, yaw:1.4, move:'pull'},
                   c:{subj:'mother',lens:50, fill:0.36, yaw:0.8}},
};

const _ray=new THREE.Raycaster(); _ray.far=400;
function clearSight(plan, subjGroup){
  if(!plan || !window.SCENE || !window.SCENE.scene) return plan;
  try{
    window.SCENE.scene.updateMatrixWorld(true);
    const tgt=plan.t0.clone();
    for(let a=0;a<9;a++){
      const dir=tgt.clone().sub(plan.p0); const dist=dir.length(); if(dist<0.2) return plan;
      dir.normalize();
      _ray.set(plan.p0, dir);
      const hits=_ray.intersectObject(window.SCENE.scene, true).filter(h=>{
        const o=h.object;
        if(!o.geometry || !o.visible || !o.material) return false;
        if(o.material.opacity===0) return false;
        let n=o; while(n){ if(subjGroup && n===subjGroup) return false; n=n.parent; }
        return true;
      });
      if(!hits.length || hits[0].distance > dist*0.94) return plan;
      const yaw=Math.atan2(dir.x,dir.z)+((a%2)?-1:1)*(0.5+0.25*Math.floor(a/2));
      const np=tgt.clone().add(new THREE.Vector3(Math.sin(yaw),0,Math.cos(yaw)).multiplyScalar(-dist));
      np.y=plan.p0.y;
      if(!isFinite(np.x)||!isFinite(np.y)||!isFinite(np.z)||np.distanceTo(tgt)<0.5) break;   // never collapse onto the subject
      plan.p0.copy(np);
      plan.p1.copy(np).add(np.clone().sub(tgt).multiplyScalar(-0.13));
    }
  }catch(e){ return plan; }
  return plan;
}
// ---- the subject field: every shot names what it is about, and a shot that cannot see
// its subject fails loudly instead of quietly rendering an empty frame
const STRICT = QS.get('strict')!=='0';
window.FAILURES = [];
function resolveSubject(id){
  if(!id) return null;
  if(id.startsWith('pt:')){
    const a=id.slice(3).split(',').map(Number);
    if(a.length<3 || a.some(isNaN)) return null;
    return {p:new THREE.Vector3(a[0],a[1],a[2]), h:a[3]||1.0, prop:true};
  }
  const who=ACT[id];
  if(who){ const a=who(); if(!a) return null; const g=a.group||a; if(!g.visible) return null; }
  return subjPoint(id);
}
// is this point actually visible from the lens, or is something nearer in the way?
function unoccluded(world, subjGroup){
  if(!window.SCENE || !window.SCENE.scene) return true;
  try{
    const dir=world.clone().sub(cam.position); const dist=dir.length(); if(dist<0.05) return true;
    _ray.set(cam.position, dir.normalize()); _ray.far=dist-0.05;
    const hits=_ray.intersectObject(window.SCENE.scene, true).filter(h=>{
      const o=h.object;
      if(!o.geometry || !o.visible || !o.material || o.material.opacity===0) return false;
      let n=o; while(n){ if(subjGroup && n===subjGroup) return false; n=n.parent; }
      return true;
    });
    return !hits.length || hits[0].distance >= dist-0.06;
  }catch(e){ return true; }
}
function inFramePoint(p,h,subjGroup){
  // a sliver of a shoulder at the edge is not a subject in frame: at least two of the five
  // samples up the body have to land inside the frame
  cam.updateMatrixWorld(true);
  let n=0;
  for(let i=0;i<5;i++){
    const w=p.clone(); w.y=p.y+h*(0.1+0.2*i);
    const q=w.project(cam);
    if(q.z<1 && Math.abs(q.x)<=0.92 && Math.abs(q.y)<=0.95 && unoccluded(w,subjGroup)) n++;
  }
  return n>=2;
}
// the caption band, in NDC: #cap sits 250px off the bottom of a 1920 frame with 132px type
const CAP_TEST=QS.get('capband')==='1';   // self-test: put the band mid-frame and prove the gate fires
const CAP_LO=CAP_TEST?-0.20:-0.740, CAP_HI=CAP_TEST?0.20:-0.573;
function headHitsCaption(p,h,subjGroup){
  cam.updateMatrixWorld(true);
  const chin=p.clone(); chin.y=p.y+h*0.84;
  const top=p.clone();  top.y=p.y+h*1.00;
  const a=chin.project(cam).y, b=top.project(cam).y;
  const lo=Math.min(a,b), hi=Math.max(a,b);
  if(hi<CAP_LO || lo>CAP_HI) return false;              // head clears the band
  const mid=p.clone(); mid.y=p.y+h*0.92;
  return unoccluded(mid, subjGroup);
}
function checkSubject(s){
  if(s.subject==='card') return null;          // the card is the frame; there is nothing to look for
  // a group subject is in frame when any of its members is
  if(s.subject==='crowd'){
    const vis=crowd.filter(c=>c.group.visible);
    if(!vis.length) return `subject "crowd" is not on stage`;
    for(const c of vis){
      c.group.updateWorldMatrix(true,true);
      const v=new THREE.Vector3(); c.group.getWorldPosition(v);
      let hh=1.8; try{ const b=new THREE.Box3().setFromObject(c.group); const d=b.max.y-b.min.y; if(d>0.2&&d<6) hh=d; }catch(e){}
      if(inFramePoint(v,hh,c.group)) return null;
    }
    return `subject "crowd" is not in frame (${vis.length} on stage, none visible)`;
  }
  const q=resolveSubject(s.subject);
  if(!q) return `subject "${s.subject}" is not on stage`;
  cam.updateMatrixWorld(true);              // the projection is stale until the camera's matrices are current
  // some part of the subject has to be in frame: sample up the body, so a close-up that
  // frames only the head is not failed for having the feet outside the bottom edge
  const h=q.h||1.8; let best=null;
  { const who=ACT[s.subject]; const g=who?(who()&&(who().group||who())):null; if(g) g.updateWorldMatrix(true,true); }
  const who0=ACT[s.subject]; const sg=who0?(who0()&&(who0().group||who0())):null;
  if(headHitsCaption(q.p,h,sg)) return `subject "${s.subject}" head is under the caption band`;
  // the band is where the words go, and a word is as wide as the frame. Checking only the head
  // let a caption run straight across a standing subject's legs: the body is in the band even
  // when the head clears it.
  {
    let hit=null;
    for(let k=1;k<=18&&!hit;k++){
      const f=k/19, p=q.p.clone(); p.y=q.p.y+h*f;
      const nd=p.project(cam);
      if(Math.abs(nd.x)<=0.92 && nd.y>=CAP_LO && nd.y<=CAP_HI && unoccluded(p,sg)) hit=f;
    }
    if(hit) return `subject "${s.subject}" body is under the caption band (${Math.round(hit*100)}% up)`;
  }
  // a limb that leaves the frame sideways is a clip, not a crop. The loop below samples the body
  // from 10% up, so a shoe below its lowest sample could sit half outside the frame and the shot
  // passed - which is how the clipped shoe at 146.54 got through. Horizontal only: a body that
  // runs off the bottom edge is a framing choice, a body that runs off the side is an accident.
  // the extremities by name: both shoes (the bottom of each leg group) and both hands. A shoe or a
  // hand outside the frame is the same accident as a shoulder at the edge, and sampling up the
  // body's centre line can miss it entirely.
  {
    const actor = who0 ? who0() : null;
    const pts = [];
    try{
      for(const lg of [actor && actor.legL, actor && actor.legR]){
        if(!lg) continue;
        const b = new THREE.Box3().setFromObject(lg);
        pts.push(b.min.clone());
      }
      sg && sg.traverse(o=>{
        if(o.isMesh && /handmesh/i.test(o.name||'')) pts.push(new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()));
      });
    }catch(e){}
    for(const w of pts){
      const p = w.project(cam);
      if(p.z<1 && Math.abs(p.x)>0.96 && Math.abs(p.y)<=0.98 && unoccluded(w,sg))
        return `subject "${s.subject}" has an extremity outside the frame (ndc ${p.x.toFixed(2)}, ${p.y.toFixed(2)})`;
    }
  }
  for(const f of [0.02,0.06,0.15,0.3,0.5,0.7,0.9]){
    const w=q.p.clone(); w.y=q.p.y+h*f;
    const p=w.project(cam);
    if(p.z<1 && Math.abs(p.x)>0.96 && Math.abs(p.y)<=0.98 && unoccluded(w,sg))
      return `subject "${s.subject}" is clipped by the frame edge at ${Math.round(f*100)}% of the body (ndc x ${p.x.toFixed(2)})`;
  }
  for(let i=0;i<5;i++){
    const w=q.p.clone(); w.y=q.p.y+h*(0.1+0.2*i);
    const p=w.project(cam);
    if(p.z<1 && Math.abs(p.x)<=0.92 && Math.abs(p.y)<=0.95 && unoccluded(w,sg)) return null;
    if(!best || Math.abs(p.x)+Math.abs(p.y) < Math.abs(best.x)+Math.abs(best.y)) best=p;
  }
  return `subject "${s.subject}" is not in frame (nearest ndc ${best.x.toFixed(2)}, ${best.y.toFixed(2)})`;
}

window.SHOTAUDIT=(t)=>{
  const s=shotAt(t); const base=s.base||s.name;
  window.renderAt(t);
  cam.updateMatrixWorld(true);
  const people=[['boy',qhCast[0]],['mother',qhCast[1]],['father',qhCast[2]],['grandad',qhCast[3]],['walker',walker],['dog',dog]];
  const out=[];
  for(const [name,act] of people){
    const g=act&&(act.group||act); if(!g||!g.visible) continue;
    g.updateWorldMatrix(true,true);
    const p=new THREE.Vector3(); g.getWorldPosition(p);
    const bb=new THREE.Box3().setFromObject(g);
    const c=bb.getCenter(new THREE.Vector3());
    const fwd=new THREE.Vector3(0,0,1).applyQuaternion(g.getWorldQuaternion(new THREE.Quaternion())).normalize();
    const toCam=cam.position.clone().sub(c).normalize();
    const face=fwd.dot(toCam);                       // 1 = looking at the lens, -1 = back to it
    const lo=bb.min.clone().project(cam), hi=bb.max.clone().project(cam);
    out.push({who:name, face:+face.toFixed(2), dist:+cam.position.distanceTo(c).toFixed(2),
              share:+(Math.abs(hi.y-lo.y)/2).toFixed(2)});
  }
  return {shot:s.name, base, subj:s.subject??null, people:out};
};
window.DBG_SHOT=(t)=>{
  const s=shotAt(t); const base=s.base||s.name; const D=Math.max(s.end-s.start,0.001); const local=clamp(t-s.start,0,D);
  const cv=(String(s.subject||'').startsWith('pt:'))?null:CAMV[base];
  const raw=cv?(s.v===1?cv.m:cv.c):null;
  let spec=null, planRaw=null, planClear=null, onStage=null, subjPos=null, subjName=null;
  if(raw){ spec=Object.assign({},raw);
    if(raw.subj!==undefined){ spec.fill=(raw.fill||0.6)*(s.v===1?0.92:1.04); spec.off=(raw.off!==undefined?raw.off:(s.v===1?0.10:-0.12)); }
    const who=(typeof spec.subj==='string')?ACT[spec.subj]&&ACT[spec.subj]():null;
    subjName=(typeof spec.subj==='string')?spec.subj:'vec3';
    onStage=!who || (who.group? who.group.visible : who.visible);
    planRaw=planCam(spec);
    if(planRaw) planClear=clearSight(planCam(spec), who&&(who.group||who));
    if(who){ const v=new THREE.Vector3(); (who.group||who).getWorldPosition(v); subjPos=[+v.x.toFixed(2),+v.y.toFixed(2),+v.z.toFixed(2)]; }
  }
  return {i:s.i, name:s.name, base, v:(s.v===undefined?null:s.v), subj:subjName, onStage,
    camUsed:[+cam.position.x.toFixed(2),+cam.position.y.toFixed(2),+cam.position.z.toFixed(2)],
    planRaw:planRaw?[+planRaw.p0.x.toFixed(2),+planRaw.p0.y.toFixed(2),+planRaw.p0.z.toFixed(2)]:null,
    planClear:planClear?[+planClear.p0.x.toFixed(2),+planClear.p0.y.toFixed(2),+planClear.p0.z.toFixed(2)]:null,
    subjPos, fov:+cam.fov.toFixed(1)};
};
function shotAt(t){
  let i=0;
  for(let k=0;k<TL.shots.length;k++){ if(t>=TL.shots[k].start-0.001) i=k; }
  return TL.shots[i];
}


// ---- ID pass: one flat colour per subject, count pixels in the final frame ----
// catches occlusion, cropping, behind-camera and too-small in one number per subject per shot,
// which a projected bounding box cannot.
const IDPALETTE=[
  ['boy',      [255,0,0]],
  ['mother',   [0,255,0]],
  ['father',   [0,0,255]],
  ['grandad',  [255,255,0]],
  ['walker',   [255,0,255]],
  ['dog',      [0,255,255]],
  ['crowd',    [255,128,0]],
];
function idOwner(obj){
  let n=obj;
  while(n){
    if(n.userData && n.userData.__idTag) return n.userData.__idTag;
    n=n.parent;
  }
  return null;
}
window.IDPASS=(t,opts)=>{
  const o=opts||{};
  const S=window.SCENE||{};
  window.renderAt(t);                       // stages the beat and sets the camera for this shot
  const r=renderer, gl=r.getContext();
  const w=Math.round(r.domElement.width), h=Math.round(r.domElement.height);
  // tag each principal's group so meshes can be attributed by walking up
  const groups=[['boy',qhCast[0]],['mother',qhCast[1]],['father',qhCast[2]],['grandad',qhCast[3]],
                ['walker',walker],['dog',dog]];
  const tagged=[];
  for(const [name,act] of groups){
    const g=act&&(act.group||act); if(!g) continue;
    if(g.visible){ g.userData.__idTag=name; tagged.push(g); }
  }
  for(const c of crowd){ const g=c.group||c; if(g&&g.visible){ g.userData.__idTag='crowd'; tagged.push(g); } }
  // swap every mesh onto a flat palette material, remembering the original.
  // the materials are made once and reused: making one per mesh per shot was most of the cost
  if(!window.__idMats){
    window.__idMats={black:new THREE.MeshBasicMaterial({color:0x000000})};
    for(const [name,c] of IDPALETTE) window.__idMats[name]=new THREE.MeshBasicMaterial({color:new THREE.Color(c[0]/255,c[1]/255,c[2]/255)});
  }
  const IDM=window.__idMats;
  const saved=[];
  scene.traverse(obj=>{
    if(obj.userData.contactOnly){ saved.push([obj,obj.material,obj.visible]); obj.visible=false; return; }
    if(!obj.isMesh && !obj.isPoints && !obj.isSprite) return;
    const owner=idOwner(obj);
    const col=IDPALETTE.find(p=>p[0]===owner);
    saved.push([obj, obj.material]);
    obj.material=col? IDM[col[0]] : IDM.black;
  });
  const bg=scene.background; scene.background=new THREE.Color(0x000000);
  const clear=r.getClearColor(new THREE.Color()); const clearA=r.getClearAlpha();
  r.setClearColor(0x000000,1);
  // read from a render target, not the default framebuffer: reading the canvas back comes
  // home empty, the same way a page screenshot does
  const rt=new THREE.WebGLRenderTarget(w,h,{depthBuffer:true});
  const prevTarget=r.getRenderTarget();
  r.setRenderTarget(rt);
  r.render(scene,cam);
  const buf=new Uint8Array(w*h*4);
  r.readRenderTargetPixels(rt,0,0,w,h,buf);
  r.setRenderTarget(prevTarget);
  rt.dispose();
  // restore
  scene.background=bg; r.setClearColor(clear,clearA);
  for(const [obj,mat,vis] of saved){ obj.material=mat; if(vis!==undefined) obj.visible=vis; }
  for(const g of tagged){ delete g.userData.__idTag; }
  // count
  const counts={}; const border={};
  for(const [name] of IDPALETTE){ counts[name]=0; border[name]=0; }
  for(let y=0;y<h;y++){
    for(let x=0;x<w;x++){
      const i=(y*w+x)*4;
      const R=buf[i],G=buf[i+1],B=buf[i+2];
      if(R+G+B<24) continue;                                  // black = nothing
      let best=null,bd=1e9;
      for(const [name,c] of IDPALETTE){
        const d=(R-c[0])**2+(G-c[1])**2+(B-c[2])**2;
        if(d<bd){ bd=d; best=name; }
      }
      if(!best||bd>3000) continue;
      counts[best]++;
      if(x<2||y<2||x>=w-2||y>=h-2) border[best]++;
    }
  }
  const total=w*h; const out=[];
  for(const [name] of IDPALETTE){
    const n=counts[name];
    out.push({who:name, px:n, pct:+(100*n/total).toFixed(3), edgePct:+(100*border[name]/Math.max(n,1)).toFixed(1)});
  }
  // clearance: a body between the lens and the subject reads as an accident, not a shot.
  // Distance from the camera and the share of frame height it takes, per visible actor.
  const clr=[];
  const all=groups.slice();
  crowd.forEach((c,k)=>{ if(c.group&&c.group.visible) all.push(['crowd'+k,c]); });
  for(const [name,act] of all){
    const g=act&&(act.group||act); if(!g||!g.visible) continue;
    g.updateWorldMatrix(true,true);
    const bb=new THREE.Box3().setFromObject(g);
    const c=bb.getCenter(new THREE.Vector3());
    const dist=cam.position.distanceTo(c);
    const lo=bb.min.clone().project(cam), hi=bb.max.clone().project(cam);
    const share=Math.abs(hi.y-lo.y)/2;
    clr.push({who:name, dist:+dist.toFixed(2), share:+share.toFixed(3)});
  }
  return {t, shot:(shotAt(t)||{}).name, w, h, subs:out, clearance:clr};
};

const peopleContact = new Map();
function updatePeopleContact(){
  for(const a of [...qhCast,...crowd,walker]){
    const g = a.group;
    let blob = peopleContact.get(g);
    // the city street is a set like any other: leaving it out of this list is why the figure at
    // 155.38 stood on pale concrete with nothing under it
    const on = g.visible && (hall.visible || world.visible || city.visible || cottageIn.visible || towerIn.visible || bedroom.visible);
    if(!on){ if(blob) blob.visible=false; continue; }
    if(!blob){
      blob=new THREE.Mesh(new THREE.PlaneGeometry(1.16,1.16),PEOPLEMAT.clone());
      // a contact patch that measures as no step at the shoe is not a contact patch: the texture
      // alone was too soft to darken the paving, so the colour is pulled down under it
      blob.material.color.setScalar(0.42);
      blob.rotation.x=-Math.PI/2; blob.renderOrder=2; scene.add(blob);
      blob.userData.contactOnly=true;
      peopleContact.set(g,blob);
    }
    const {x,z}=g.position;
    const inRoom=roomAt(x,z);
    const floor = inRoom ? 0.044 : floorAt(x,z);
    blob.visible = g.position.y-floor<0.16;
    // the group origin is not the feet - the model's soles sit about 1.97 model units below it -
    // and the paving a figure stands on is not always the height floorAt reports, so the patch is
    // pinned to the lowest point of the body itself. That is the only height that is true for
    // every actor on every set.
    const bb2=new THREE.Box3().setFromObject(g);
    const feet=bb2.min.y;
    blob.position.set(x,feet+0.018,z);
    // the blob is the figure's footprint, not a fixed disc: a body three metres from the lens
    // needs a contact patch three times the radius of one at the back of the square
    const sz=new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3());
    const foot=Math.max(sz.x,sz.z)*0.78;
    const k=clamp(foot/0.58,0.55,3.2);
    blob.scale.set(k,0.74*k,1);
    blob.material.opacity=0.96;
  }
}
// ================================================================ CAPTION BAND
// The word track owns a strip across the lower frame. The composition has to know that before
// it draws: every shot reserves the strip, and no body that reads as a figure is allowed to
// stand in it. Where one does, the lens is shifted (a projection offset, not a re-aim) until
// the body clears it, so the shot keeps the angle it was staged with.
const CAPB=[0.83,0.92];                       // frame fractions: top and bottom of the strip
const BAND={top:1-2*CAPB[0], bot:1-2*CAPB[1]}; // the same strip in clip space (y down = -1)
function projBox(g){
  // project in camera space first: a corner behind the lens has no place on screen, and dividing
  // it anyway is what turns a near shoulder into a projected height of 36 frames
  cam.updateMatrixWorld(true);
  const inv=cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
  const bb=new THREE.Box3().setFromObject(g);
  const v=new THREE.Vector3(); let t=-9,b=9,l=9,r=-9,n=0;
  for(let i=0;i<8;i++){
    v.set(i&1?bb.max.x:bb.min.x, i&2?bb.max.y:bb.min.y, i&4?bb.max.z:bb.min.z).applyMatrix4(inv);
    if(v.z>-0.06) continue;
    v.applyMatrix4(cam.projectionMatrix);
    t=Math.max(t,v.y); b=Math.min(b,v.y); l=Math.min(l,v.x); r=Math.max(r,v.x); n++;
  }
  if(!n) return {t:0,b:0,l:0,r:0,h:0,behind:true};
  return {t,b,l,r,h:(t-b)/2};
}
function headInBand(g){
  // the face is the one thing a word may never cover, so measure the head on its own
  const head=g.getObjectByName('HeadMesh')||g.getObjectByName('head');
  if(!head) return false;
  const p=projBox(head);
  return p.b<BAND.top && p.t>BAND.bot;
}
function handInBand(g){
  let hit=false;
  g.traverse(o=>{ if(hit||!o.name||o.name.indexOf('HandMesh')!==0) return;
    const v=o.getWorldPosition(new THREE.Vector3()).project(cam);
    if(v.y<BAND.top && v.y>BAND.bot && Math.abs(v.x)<1.05) hit=true; });
  return hit;
}
function bandActors(){
  const out=[];
  const add=(name,a)=>{ const g=a&&(a.group||a); if(g&&g.visible) out.push([name,g]); };
  qhCast.forEach((a,i)=>add((a.name||('cast'+i)),a));
  crowd.forEach((c,i)=>add('crowd'+i,c));
  add('walker',walker); add('dog',dog);
  return out;
}
function bandScan(){
  const hits=[];
  for(const [who,g] of bandActors()){
    const p=projBox(g);
    if(p.h<0.16) continue;                                  // a figure at the back is texture
    if(p.r<-1.05||p.l>1.05) continue;                        // out of frame sideways
    if(p.b<BAND.top && p.t>BAND.bot)
      hits.push({who, intr:+(BAND.top-p.b).toFixed(3), share:+p.h.toFixed(2),
                 head:headInBand(g), hand:handInBand(g)});
  }
  return hits;
}
function applyCaptionBand(){
  cam.clearViewOffset();
  const hits=bandScan();
  if(!hits.length) return null;
  // lift by the deepest intrusion, never more than 7 per cent of the frame, and never so far
  // that the head leaves the top
  const worst=hits.reduce((a,b)=>b.intr>a.intr?b:a);
  let lift=Math.min(worst.intr,0.14);
  cam.setViewOffset(W,H,0,Math.round(lift/2*H),W,H); cam.updateProjectionMatrix();
  const after=bandScan();
  const stillHead=after.filter(h=>h.head).length;
  return {who:worst.who, lift:+lift.toFixed(3), before:hits.length, after:after.length, headInBand:stillHead};
}
window.BANDSCAN=(t)=>{ window.renderAt(t); return {shot:(shotAt(t)||{}).name, hits:bandScan(), band:CAPB}; };

window.renderAt=(t)=>{
  const s=shotAt(t);
  const D=Math.max(s.end-s.start,0.001);
  const local=clamp(t-s.start,0,D);
  lightsOff();
  fair.visible=false;
  hall.visible=false; city.visible=false;
  peds.forEach(p=>{ p.group.visible=false; }); walker.group.visible=false;
  boats.forEach(b=>{ b.visible=true; });
  winMats.forEach(m=>{ m.emissiveIntensity=2.2; });
  const base=s.base||s.name;
  const fn=SH[base]||SH.harbour_wide;
  fn(local,D);
  if(s.v){                                   // coverage shot: the beat stages, the lens is ours
    const cv=(String(s.subject||'').startsWith('pt:'))?null:CAMV[base];   // a fixed prop is framed by its own beat
    if(cv){
      const raw=s.v===1?cv.m:cv.c;
      const spec=Object.assign({},raw);
      if(raw.subj!==undefined){ spec.fill=(raw.fill||0.6)*(s.v===1?0.92:1.04); spec.off=(raw.off!==undefined?raw.off:(s.v===1?0.10:-0.12)); }
      const who=(typeof spec.subj==='string')?ACT[spec.subj]&&ACT[spec.subj]():null;
      const onStage=!who || (who.group? who.group.visible : who.visible);
      const plan=onStage?clearSight(planCam(spec), who&&(who.group||who)):null;
      if(plan && onStage){
        const k=smooth(clamp(local/Math.max(D,0.001),0,1));
        cam.position.lerpVectors(plan.p0,plan.p1,k);
        cam.up.set(0,1,0);
        const tg=plan.t0.clone().lerp(plan.t1,k);
        cam.lookAt(tg); cam.fov=plan.fov; cam.updateProjectionMatrix();
      }
    }
  }
  // the face rule: a shot that carries a narration line shows the face of the subject of that
  // line. Back-facing is allowed only for the walking-away beat at the end of a scene.
  // qh_city_pass is exempt by main's direction: the shot is him leaving, and a figure turned to
  // the lens with an empty street beside him has no direction. He walks away-left instead.
  if(base!=='qh_pair' && base!=='qh_city_pass'){
    try{
      const who=ACT[s.subject]&&ACT[s.subject]();
      const g=who&&(who.group||who);
      if(g && g.visible){
        g.updateWorldMatrix(true,false);
        const p0=new THREE.Vector3(); g.getWorldPosition(p0);
        const fwd=new THREE.Vector3(0,0,1).applyQuaternion(g.getWorldQuaternion(new THREE.Quaternion())).normalize();
        const toCam=cam.position.clone().sub(p0).normalize();
        if(base==='qh_mother_close' || fwd.dot(toCam) < 0.56){
          g.rotation.y=Math.atan2(toCam.x,toCam.z);   // turn to the lens, measured not typed
          g.updateWorldMatrix(true,true);
        }
      }
    }catch(e){}
  }
  // Keep the sun direction from the shot rig. Translate its shadow coverage, not the angle,
  // so the actor does not drop out of the shadow atlas as the camera moves to another set.
  {
    const g = ACT[s.subject]?.()?.group;
    const anchor = (g && g.visible) ? g.getWorldPosition(new THREE.Vector3())
                 : crowd.some(c=>c.group.visible) ? crowdCentre() : null;
    shadowAnchor = (world.visible && keyL.intensity>0 && anchor) ? anchor : null;
  }
  const band=applyCaptionBand();
  if(band) (window.BANDS=window.BANDS||[]).push(Object.assign({shot:s.name,t:+t.toFixed(2)},band));
  const subjFail=checkSubject(s);
  if(subjFail){
    const msg=`shot ${s.i} ${s.name} (${s.start.toFixed(1)}s): ${subjFail}`;
    window.FAILURES.push(msg);
    if(STRICT) throw new Error(msg);
  }
  updateWorld(t,{seaAmp:(s.sea??1),rainRate:(s.rain??16)});
  updatePeopleContact();
  updateCaptions(t);
  if(fadeEl) fadeEl.style.opacity=String(TL.fade?fadeOpacity(t):0);
  updateFocus();
  if(window.NORENDER) return s.name;   // staging hook: set the frame without drawing it
  if(composer){ composer.render(); } else { renderer.render(scene,cam); }
  return s.name;
};
function fadeOpacity(t){
  const f=TL.fade;
  if(t<f.in) return 1-(t/f.in);
  if(t>f.out) return clamp((t-f.out)/(TL.total-f.out),0,1);
  return 0;
}

// the end card is drawn on a canvas, and a canvas will silently fall back to Helvetica if the
// face has not loaded yet, so the page is not ready until Anton is
Promise.all([document.fonts.load('700 118px Anton').catch(()=>null), fetch('/timeline.json').then(r=>r.json())]).then(([_f,j])=>{
  TL=j; window.FILM_TITLE=j.title||'THE FILM'; buildCaptions();
  try{ addContactShadows(world,2.4); }catch(e){}
  window.SHOTNAMES=()=>TL.shots.map(s=>[s.base||s.name,s.start,s.end]);
  window.SHOTSUBJECTS=()=>TL.shots.map(s=>(s.subject===undefined?null:s.subject));
  window.SHOTAT=shotAt; window.ACTORS=ACT;   // the film's own subject lookup, for tooling
  // every part of every character casts: the body was assembled from pieces that were never
  // flagged, so a figure could stand in full sun on open paving and leave nothing under it.
  {
    const flag=g=>g&&g.traverse(o=>{ if(o.isMesh&&o.castShadow===false) o.castShadow=true; });
    qhCast.forEach(a=>flag(a.group)); crowd.forEach(c=>flag(c.group)); flag(walker&&walker.group);
  }
  window.READY=true;
}).catch(e=>{ window.ERR=String(e); });

window.SCENE={scene,cam,composer,world,towerIn,cottageIn,bedroom,hall,city,SH,THREE,renderer,crowd,qhCast,dog,walker};
