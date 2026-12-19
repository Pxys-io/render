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

function shotAt(t){
  let i=0;
  for(let k=0;k<TL.shots.length;k++){ if(t>=TL.shots[k].start-0.001) i=k; }
  return TL.shots[i];
}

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
  const fn=SH[s.name]||SH.harbour_wide;
  fn(local,D);
  updateWorld(t,{seaAmp:(s.sea??1),rainRate:(s.rain??16)});
  updateCaptions(t);
  if(fadeEl) fadeEl.style.opacity=String(TL.fade?fadeOpacity(t):0);
  updateFocus();
  if(composer){ composer.render(); } else { renderer.render(scene,cam); }
  return s.name;
};
function fadeOpacity(t){
  const f=TL.fade;
  if(t<f.in) return 1-(t/f.in);
  if(t>f.out) return clamp((t-f.out)/(TL.total-f.out),0,1);
  return 0;
}

fetch('/timeline.json').then(r=>r.json()).then(j=>{
  TL=j; buildCaptions();
  try{ addContactShadows(world,2.4); }catch(e){}
  window.SHOTNAMES=()=>TL.shots.map(s=>[s.name,s.start,s.end]);
  window.READY=true;
}).catch(e=>{ window.ERR=String(e); });

window.SCENE={scene,cam,composer,world,towerIn,cottageIn,bedroom,hall,city,SH,THREE,renderer,crowd,qhCast,dog,walker};
