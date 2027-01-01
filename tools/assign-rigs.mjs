// ASSIGN A RIG TO EVERY SHOT SO NO TWO SHOTS INSIDE THE WINDOW ARE THE SAME CAMERA.
// buildcut gives a line's shots its rigs in rotation, which with three shots and two rigs produces A,B,A
// - the same picture twice - and the picture gate is right to refuse it. This pass walks the shots in
// order and, for each one, takes the line's highest-preference rig that has not been used inside the
// window; if every one of them has, it takes the one used longest ago. The window is the same 12 s the
// gate measures, because that is the distance at which the eye reads two shots as one.
//
//   node tools/assign-rigs.mjs films/<slug>/cutmap.json films/<slug>/timeline.json [window]
import fs from 'fs';
const [cm, tl, win] = process.argv.slice(2);
if (!cm || !tl) { console.error('usage: node tools/assign-rigs.mjs cutmap.json timeline.json [window]'); process.exit(2); }
const W = Number(win || 12);
import path from 'path';
const CLOTH = JSON.parse(fs.readFileSync(path.join(path.dirname(tl), 'cloth.json'), 'utf8'));
const OPEN_LINES = new Set([...(CLOTH.open || []), ...(CLOTH.dayopen || []), ...(CLOTH.morning || [])]);
// A CAMERA THAT LOOKS AT THE PANE FROM 1.2 m ONLY WORKS WHEN THE CLOTH IS BACK. On a closed line it stands
// inside the cloth: CI caught frame 2801 at 116.71 s drawing a flat white frame (mean 240.7, sd 1.97) with
// the lens 0.11 m from curtain1.
const GLASS_CAMERAS = new Set(['glassMark', 'printClose']);
// FAMILIES, because two different cameras on the same subject are still the same picture. The gate
// measured 7.2 between glassMark and houseIn 1.5 s apart, and 7.3 between boyEye and houseOut: different
// rigs, one closed cloth across one window. Consecutive shots now have to change family as well as rig.
const FAMILY = {
  roomCorner: 'room', houseIn: 'room', curtain: 'room', curtainOpen: 'room', boyEye: 'room',
  curtainFall: 'cloth', glassMark: 'cloth', printClose: 'cloth', houseOut: 'cloth',
  harbourWide: 'harbour', boatLine: 'harbour', quayLamp: 'harbour', quayMedium: 'harbour',
  figureTest: 'harbour', nightWall: 'harbour', quayRun: 'harbour', waterline: 'harbour',
  townFront: 'harbour', harbourLow: 'harbour',
  roomLamp: 'lamp', roomChair: 'chair', roomFloor: 'floor', doorway: 'door',
};
// ONE PANE, ONE PICTURE. glassMark and printClose are two cameras at the same window, and the gate
// measured them against each other twice on the finished cut: 9.5 at 10.2 s and 7.3 at 3.2 s. They
// count as the same camera for the twelve-second rule, so the second one cannot follow the first.
const PICTURE = { glassMark: 'pane', printClose: 'pane' };
const pic = r => PICTURE[r] || r;
const cut = JSON.parse(fs.readFileSync(cm, 'utf8'));
const TL = JSON.parse(fs.readFileSync(tl, 'utf8'));
const pool = {};
for (const l of cut.lines) if (l.rigs && l.rigs.length) pool[l.line] = l.rigs.slice();
const names = [...new Set(TL.shots.map(s => s.rigName))];
const lastUse = {}; let prev = null;                       // rig -> start time of its most recent shot
const used = [];                          // [ {rig, start, end} ]
for (const s of TL.shots) {
  const p = pool[s.line] || [s.rigName];   // the glass cameras are safe on any line now: glassMark stands 2 m back
  const prevFam = prev ? FAMILY[prev] : null;
  let pick = p.find(r => {
    const l = lastUse[pic(r)];
    return (l === undefined || s.start - l >= W) && FAMILY[r] !== prevFam;
  });
  if (!pick) pick = p.find(r => { const l = lastUse[pic(r)]; return l === undefined || s.start - l >= W; });
  // IF THE LINE'S OWN POOL CANNOT DO IT, THE FILM STILL CAN. Repeating a camera inside the window is
  // the one thing the gate will not have, so the last resort is any rig in the film whose picture is
  // the oldest, family change first - not the nearest repeat. Measured before this change: 19 pairs.
  if (!pick) pick = names.filter(r => (lastUse[pic(r)] === undefined || s.start - lastUse[pic(r)] >= W) && FAMILY[r] !== prevFam)
    .sort((a, b) => (lastUse[pic(a)] ?? -1e9) - (lastUse[pic(b)] ?? -1e9))[0];
  if (!pick) pick = names.filter(r => lastUse[pic(r)] === undefined || s.start - lastUse[pic(r)] >= W)
    .sort((a, b) => (lastUse[pic(a)] ?? -1e9) - (lastUse[pic(b)] ?? -1e9))[0];
  if (!pick) pick = p.slice().sort((a, b) => (lastUse[pic(a)] ?? -1e9) - (lastUse[pic(b)] ?? -1e9))[0];
  s.rigName = pick;
  s.rig = names.indexOf(pick);
  lastUse[pic(pick)] = s.start; prev = pick;
  used.push({ rig: pick, start: s.start, end: s.end });
}
fs.writeFileSync(tl, JSON.stringify(TL, null, 1));
let bad = 0;
for (let i = 0; i < used.length; i++) for (let j = i + 1; j < used.length; j++) {
  if (used[j].start - used[i].start > W) break;
  if (pic(used[i].rig) === pic(used[j].rig)) bad++;
}
console.log('assign-rigs: ' + used.length + ' shots, window ' + W + 's, same-rig pairs inside it: ' + bad);
process.exitCode = bad ? 3 : 0;
