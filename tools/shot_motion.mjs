// Does every shot move? First frame against last, from the frames the shards already drew.
// No extra render and no page load: the measurement rides on the work that happened anyway.
//   node tools/shot_motion.mjs films/<slug>/timeline.json frames
import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process';
const [TL, FRAMES] = [process.argv[2], process.argv[3] || 'frames'];
const FPS = 24;
const tl = JSON.parse(fs.readFileSync(TL, 'utf8'));
const grey = (file) => {
  const raw = execFileSync('ffmpeg', ['-v','error','-i',file,'-vf','scale=54:96','-f','rawvideo','-pix_fmt','gray','-'], {maxBuffer: 64*1024*1024});
  return raw;
};
const rows = [];
for (const sh of tl.shots) {
  const a = path.join(FRAMES, `f_${String(Math.round(sh.start*FPS)).padStart(5,'0')}.png`);
  const b = path.join(FRAMES, `f_${String(Math.max(0, Math.round(sh.end*FPS)-1)).padStart(5,'0')}.png`);
  if (!fs.existsSync(a) || !fs.existsSync(b)) { rows.push({ i: sh.i, line: sh.line, rig: sh.rigName, move: sh.move, dur: +sh.dur.toFixed(2), mad: null, missing: true }); continue; }
  const pa = grey(a), pb = grey(b);
  const n = Math.min(pa.length, pb.length);
  let s = 0; for (let k = 0; k < n; k++) s += Math.abs(pa[k] - pb[k]);
  rows.push({ i: sh.i, line: sh.line, rig: sh.rigName, move: sh.move || null, dur: +sh.dur.toFixed(2), mad: +(s / n).toFixed(2) });
}
const got = rows.filter(r => r.mad !== null);
const mads = got.map(r => r.mad).sort((x, y) => x - y);
const med = mads.length ? mads[Math.floor(mads.length / 2)] : 0;
if (!got.length) { console.log('MOTION FAIL: nothing measured - no frames found for any shot'); process.exit(3); }   // a gate that measures nothing must not pass
const still = got.filter(r => r.mad < Number(process.env.MOTION_MIN || 2));
console.log(`motion: ${got.length} shots measured, median ${med.toFixed(2)}, min ${(mads[0] ?? 0).toFixed(2)}, max ${(mads[mads.length-1] ?? 0).toFixed(2)}, under ${process.env.MOTION_MIN || 2}: ${still.length}`);
for (const r of got) console.log(`  ${String(r.i).padStart(2)} L${String(r.line).padStart(2)} ${String(r.rig).padEnd(12)} ${String(r.move).padEnd(5)} ${r.dur}s  mad ${r.mad}`);
fs.writeFileSync(path.join(FRAMES, '..', 'motion.json'), JSON.stringify({ median: med, rows }, null, 1));
if (process.env.MOTION_MIN && still.length) { console.log('MOTION FAIL: ' + JSON.stringify(still.map(r => ({ i: r.i, line: r.line, rig: r.rig, move: r.move, mad: r.mad })))); process.exit(3); }
if (process.env.MOTION_MEDIAN && med < Number(process.env.MOTION_MEDIAN)) { console.log(`MOTION FAIL: median ${med.toFixed(2)} below ${process.env.MOTION_MEDIAN}`); process.exit(3); }
console.log('motion: every shot moves');
