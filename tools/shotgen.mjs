// shotgen.mjs - build a shot list from a beat sheet.
// Input: a beats JSON file: [{ beat, dur, subject, note }] in film order, plus the total runtime.
// Output: shots in the same shape timeline.json uses, so the renderer and the gates need no change.
// The rule it enforces: 1.2-1.8 s per shot, subject on every shot, coverage variants cycling
// wide/medium/close so a cut is not the same fit repeated.
import fs from 'fs';

const TARGET_AVG = 1.5, MIN = 1.2, MAX = 1.8;

function splitBeat(beat, dur){
  // pick the shot count whose average sits closest to the target, inside the allowed band
  let best=null;
  for(let n=Math.max(1,Math.floor(dur/MAX)); n<=Math.ceil(dur/MIN); n++){
    const each=dur/n;
    const cost=Math.abs(each-TARGET_AVG) + (each<MIN-1e-9||each>MAX+1e-9 ? 1.0 : 0);
    if(!best || cost<best.cost) best={n,each,cost};
  }
  return best.n;
}

export function generate(beats, total){
  const sum=beats.reduce((a,b)=>a+b.dur,0);
  const scale=total&&sum?total/sum:1;
  const shots=[]; let t=0;
  for(const b of beats){
    const dur=b.dur*scale;
    const n=splitBeat(b,dur);
    for(let i=0;i<n;i++){
      const a=t+dur*i/n, z=t+dur*(i+1)/n;
      shots.push({
        i:shots.length, name:`${b.beat}#${i%3}`, base:b.beat, v:i%3,
        start:+a.toFixed(3), end:+z.toFixed(3), dur:+(z-a).toFixed(3),
        subject:b.subject, note:b.note||'', sea:b.sea??1, rain:b.rain??0
      });
    }
    t+=dur;
  }
  return shots;
}

// only run the CLI when this file is the entry point, so assemble.mjs can import generate()
if (process.argv[2] && process.argv[1] && process.argv[1].endsWith('shotgen.mjs')) {
  const beats=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
  const total=process.argv[3]?Number(process.argv[3]):null;
  const shots=generate(beats,total);
  const ds=shots.map(s=>s.dur);
  const missing=shots.filter(s=>!s.subject).length;
  console.log(`shots ${shots.length}  avg ${(ds.reduce((a,b)=>a+b,0)/ds.length).toFixed(2)}s  ` +
              `min ${Math.min(...ds).toFixed(2)}  max ${Math.max(...ds).toFixed(2)}  ` +
              `outside 1.2-1.8: ${ds.filter(d=>d<MIN-1e-9||d>MAX+1e-9).length}  ` +
              `no subject: ${missing}`);
  if (process.argv[4]) { fs.writeFileSync(process.argv[4], JSON.stringify(shots,null,1)); console.log('wrote',process.argv[4]); }
}
