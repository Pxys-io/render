// buildcut.mjs - a timeline.json from a film's cut map and the measured line starts.
// Input:  films/<slug>/cutmap.json  (line -> rigs, and whether the set exists)
//         films/<slug>/line_starts.json (start/end/dur of each line in the narration take)
//         films/<slug>/narration.txt
// Output: films/<slug>/timeline.json in the shape the page, cutgate, make_ass and expected read.
// The rule: a line whose set is not built is written into the timeline with set:"missing" and the
// rig it falls back to, so the gap is a number in the file and not a note in a message.
import fs from 'fs';

const TOWLIGHT_RIGS = new Set(['towPair', 'towRope', 'towStern']);
import path from 'path';

const DIR = process.argv[2];
if (!DIR) { console.error('usage: buildcut.mjs films/<slug>'); process.exit(1); }
const FALLBACK = process.env.FALLBACK_RIG ?? 'harbourWide';
const FPS = 24;

const map = JSON.parse(fs.readFileSync(path.join(DIR, 'cutmap.json'), 'utf8'));
const starts = JSON.parse(fs.readFileSync(path.join(DIR, 'line_starts.json'), 'utf8'));
// measured word times from tools/align_words.py, when the film has them: they land on the audio,
// where syllable share only guesses. Measured on the-seventh-boat's read: 35 of 353 words with less
// than 20% audio under them, against 61 by syllable share.
const WORDS = process.env.WORDS ? JSON.parse(fs.readFileSync(process.env.WORDS, 'utf8')) : null;
if (WORDS) {
  // the boundary between two lines is where the words are, not where a model of the audio thinks a
  // pause is: it sits halfway between the last word of one line and the first word of the next. That
  // settles the disputes between the two methods without either of them getting a vote.
  const W = WORDS.lines;
  const bounds = [W[0].words[0].start];
  for (let k = 1; k < W.length; k++) {
    const prevEnd = W[k - 1].words[W[k - 1].words.length - 1].end;
    const nextStart = W[k].words[0].start;
    bounds.push((prevEnd + nextStart) / 2);
  }
  const lastEnd = W[W.length - 1].words[W[W.length - 1].words.length - 1].end;
  starts.lines = W.map((L, i) => {
    const a = bounds[i], b = i + 1 < bounds.length ? bounds[i + 1] : lastEnd + 0.35;
    return { line: i + 1, start: +a.toFixed(3), end: +b.toFixed(3), dur: +(b - a).toFixed(3) };
  });
  starts.total = +(lastEnd + 0.35).toFixed(3);
}
const script = fs.readFileSync(path.join(DIR, 'narration.txt'), 'utf8').trim().split('\n').map(s => s.trim()).filter(Boolean);
const rigNames = (process.env.RIGS ?? 'harbourWide,boatLine,quayLamp,quayMedium').split(',');
// A SHOT WHOSE STATE IS A SURFACE HAS TO BE A SHOT THAT SHOWS THAT SURFACE. The name film carries the
// same three band states through fifty of its shots, and the schedule below spread them over aerials,
// the house and the two tow hulls, where the band is not in frame at all: the state would be set in
// the data and invisible in the picture, which is this repo's most repeated fault. Where a film names
// STATE_RIGS, a shot that carries a state is pinned to one of those rigs, taken from the line's own
// list so the line still chooses its distance.
const STATE_RIGS = (process.env.STATE_RIGS ?? '').split(',').filter(Boolean);
// A DOLLY IS A SHARE OF THE DISTANCE, NOT A FIXED HALF METRE. On her band the rigs stand 0.6 m to
// 3.7 m from the transom, and a fixed 0.6 m push on the 0.6 m rig is the whole frame going into the
// wood. The film states the distance each rig stands at and the move is 16% of it.
const PUSH_BY_RIG = {};   // filled from the cut map's push_by_rig, in metres
const rigIndex = n => { const i = rigNames.indexOf(n); if (i < 0) throw new Error('unknown rig ' + n); return i; };
for (const [k, v] of Object.entries(map.push_by_rig || {})) PUSH_BY_RIG[k] = v;
// the rigs' own lenses, so a per-shot variation is a variation around the rig rather than a guess
const RIG_FOV = { harbourWide: 38, boatLine: 32, quayLamp: 36, quayMedium: 40, houseIn: 55, houseOut: 52, figureTest: 46,
  harbourLow: 44, boatStern: 36, townFront: 40, quayRun: 40 };

const total = starts.total;
// word times inside a line: distributed by syllable share, anchored to both ends of the line, so
// error cannot accumulate across the film (the same method assemble.mjs uses on per-line clips)
const syl = w => Math.max(1, (w.toLowerCase().replace(/[^a-z]/g, '').match(/[aeiouy]+/g) || []).length);

const lines = [], shots = [];
let globalShot = 0;
let lastShotRig = null;
const stateUse = new Map();   // band rig -> the start of the last shot that used it
// THE VIEWS RULE. The picture gate refuses two shots inside 12 s that are the same picture, so a
// location with V distinct views can carry shots no shorter than 12 / V seconds. A beat sheet that
// asks for a faster cut than its location has views is asking for a cut made of repeats, and it is
// refused here rather than after the render.
const VIEWS = Number(process.env.VIEWS ?? rigNames.length);
// with V views the schedule can only hold a 12 s gap if the shots are long enough to spread them:
// V - 1 views have to cover the window, so the floor is 12 / (V - 1) as well as 12 / V
// THE FLOOR IS NOT DECORATION. At 1.5 s a 142 s film is 95 shots, and the room cannot supply 95
// distinct pictures inside a twelve-second window: assign-rigs ran out of rigs, drew harbour cameras
// on room lines, and those render black (preflight measured 7 shots at mean 7-10 on run 53070155444).
// A floor of two seconds gives about 71 shots, which the pools can cover without leaving the set.
const SHOT_MIN = Number(process.env.SHOT_MIN ?? 1.5);
const SHOT = Math.max(SHOT_MIN, 12 / Math.max(1, VIEWS), VIEWS > 1 ? 12 / (VIEWS - 1) : 0);
console.log(`views ${VIEWS} -> shortest sustainable shot ${SHOT.toFixed(2)}s (12 / views, floored at 1.5)`);
for (const L of starts.lines) {
  const text = script[L.line - 1];
  if (!text) throw new Error('no narration text for line ' + L.line);
  const words = text.split(/\s+/);
  let w;
  if (WORDS && WORDS.lines[L.line - 1] && WORDS.lines[L.line - 1].words.length === words.length) {
    w = WORDS.lines[L.line - 1].words.map(x => ({ text: x.text, start: +x.start.toFixed(3), end: +x.end.toFixed(3), stress: false }));
  } else {
    const shares = words.map(syl); const sum = shares.reduce((a, b) => a + b, 0);
    let t = L.start; w = [];
    for (let i = 0; i < words.length; i++) {
      const d = L.dur * shares[i] / sum;
      w.push({ text: words[i], start: +t.toFixed(3), end: +(t + d).toFixed(3), stress: false });
      t += d;
    }
    if (w.length) w[w.length - 1].end = L.end;
  }
  lines.push({ line: L.line, start: L.start, dur: L.dur, stress: false, words: w });

  const m = map.lines.find(x => x.line === L.line);
  if (!m) throw new Error('cut map has no entry for line ' + L.line);
  // THIS SHOT IS THAT SHOT AGAIN. A line can name another line and take its rigs, its lens, its state
  // and its move, so a film whose argument is a repetition can say so once instead of typing the same
  // four values a second and a third time and hoping they match. The queue asks for this in as many
  // words: a beat entry needs an optional `again` and the builder has to honour it.
  if (m.again) {
    const src = map.lines.find(x => x.line === m.again);
    if (!src) throw new Error('cut map line ' + L.line + ' says again: ' + m.again + ' and there is no such line');
    m.rigs = src.rigs; m.state = src.state; m.move = src.move; m.hold = src.hold; m.fov = src.fov;
  }
  const rigs = m.rigs && m.rigs.length ? m.rigs : [FALLBACK];
  // a line with no set is ONE HELD SHOT across the whole line, not a row of 1.5 s cuts over nothing:
  // a hold reads as a hold, and a cut with nothing in it reads as a mistake
  // 3 s a shot, not 1.5. The set has four framings of the harbour, and the picture gate refuses any
  // two shots inside twelve seconds that are the same picture: at 1.5 s a shot a rig recurs every
  // 6 s and there is nothing to cut to. Four framings inside twelve seconds means shots of about
  // three seconds. The pace of this film is set by how many views exist, not by taste.
  // a line can be a HOLD even when its set exists: the town under the water is the film's biggest
  // image and eleven seconds on it is what the line is for, not seven shots of it
  // a state shot cannot repeat its rig, so a line carrying a state cannot be cut into more shots than
  // the line has band rigs: two shots of her band from the same camera are one picture with two states
  // on it, and the second state is never seen
  const statePool = (m.state && STATE_RIGS.length)
    ? ((m.rigs || []).filter(n2 => STATE_RIGS.includes(n2)).length ? (m.rigs || []).filter(n2 => STATE_RIGS.includes(n2)) : STATE_RIGS)
    : null;
  let n = m.hold === true ? 1 : (m.set === 'built' ? Math.max(1, Math.round(L.dur / SHOT)) : 1);
  if (statePool) n = Math.min(n, statePool.length);
  for (let i = 0; i < n; i++) {
    globalShot++;
    const a = L.start + L.dur * i / n, z = L.start + L.dur * (i + 1) / n;
    // four framings of the harbour, cycled from the line's own rig: the line opens on the rig its
    // reason asks for and the shots after it move to the next view, so no two shots inside twelve
    // seconds are the same picture
    const base = rigNames.indexOf(rigs[0]);
    // a held line keeps the rig its reason names; the rotation is for lines that cut
    const stateShot = !!(m.state && STATE_RIGS.length);
    const pool = stateShot ? (rigs.filter(n => STATE_RIGS.includes(n)).length ? rigs.filter(n => STATE_RIGS.includes(n)) : STATE_RIGS) : null;
    // A STATE SHOT TAKES THE BAND RIG USED LONGEST AGO, NOT THE NEXT ONE IN A ROTATION. A round-robin
    // put slipScrape on shots 58 and 60, three seconds apart, and the picture gate refused the cut:
    // same rig, same picture, distance 10.4 against a threshold of 12. The gate's window is twelve
    // seconds, so the choice has to be made against the clock and not against a counter. The line's
    // own rigs are preferred while they are old enough; past that the whole band list is fair game.
    let rig;
    // A LINE THAT PINS ITS OWN RIGS IS PINNED FIRST. The state branch below chooses a rig by the clock
    // across the whole band list, which overrode the line's own list and put the harbour and the berths
    // back into the four lines about a man at his own door.
    if (m.hold === true) rig = rigs[0];
    else if (m.ownRigs === true && rigs.length) rig = rigs[i % rigs.length];
    else if (stateShot) {
      const a = L.start + L.dur * i / n;
      const age = (nm) => a - (stateUse.has(nm) ? stateUse.get(nm) : -1e9);
      // thirteen seconds, not twelve: a rig that comes back at 11.8 s is inside the gate's window and
      // four pairs sat there. And the line's own rigs are only preferred when the line has enough of
      // them to spread over twelve seconds by itself; two adjacent four-shot lines on the same four
      // rigs is how those pairs happened.
      const old13 = STATE_RIGS.filter(nm => age(nm) >= 13);
      const fresh = (old13.length ? old13 : STATE_RIGS);
      const inPool = fresh.filter(nm => pool.includes(nm));
      const cand = fresh;   // no per-line preference: the clock decides, which is the only thing that spreads them
      rig = cand.reduce((best, nm) => age(nm) > age(best) ? nm : best, cand[0]);
      if (rig === lastShotRig && cand.length > 1) rig = cand.filter(nm => nm !== rig).reduce((b, nm) => age(nm) > age(b) ? nm : b, cand.filter(nm => nm !== rig)[0]);
      stateUse.set(rig, a);
    } else if (m.ownRigs === true && rigs.length) {
      // A LINE THAT NAMES ITS OWN RIGS SHOOTS THEM. The rotation below walks the whole rig list by
      // shot number, which is what a location with a handful of views wants and what a scene in one
      // place cannot have: the last four lines of THE OARS AT NIGHT are a man at his own door, and the
      // rotation put the harbour, the berths and the water between them.
      rig = rigs[i % rigs.length];
    } else rig = rigNames[(base + globalShot) % rigNames.length];
    shots.push({ i: shots.length, line: L.line, start: +a.toFixed(3), end: +z.toFixed(3), dur: +(z - a).toFixed(3),
                 rig: rigIndex(rig), rigName: rig, own: (m.rigs || []).slice(), subject: m.set === 'built' ? rig : 'missing', set: m.set, note: m.note, pinned: m.hold === true || stateShot || m.ownRigs === true, move: m.move || 'push',
                 push: stateShot ? (PUSH_BY_RIG[rig] !== undefined ? (globalShot % 2 ? 1 : -1) * PUSH_BY_RIG[rig] : (globalShot % 2 ? 0.6 : -0.6)) : undefined,
                 // the two-hull shots sit outside the harbour's lamps and measured 11.3 mean against 28.9
                 // for the rest of the cut: they carry the film's own key light, and only they do
                 state: m.state || null });
    lastShotRig = rig;
  }
}
// WHICH RIGS ARE IN THE SAME PLACE. A line that names one rig has nothing to cut to inside twelve
// seconds, and the floor below needs somewhere to widen to that is still the same room or the same
// harbour. Two rigs are in the same place when a line names both of them.
const coNamed = new Map();
for (const ln of map.lines) {
  const rs = (ln.rigs || []).filter(n => rigNames.includes(n));
  for (const x of rs) { if (!coNamed.has(x)) coNamed.set(x, new Set()); for (const y of rs) if (y !== x) coNamed.get(x).add(y); }
}
// THE VIEWS RULE, ENFORCED AS A SCHEDULE: no rig is used twice inside 12 s, because the gate refuses
// any two shots inside that window that are the same picture. Each shot takes the rig that was used
// longest ago, which spreads four views as far apart as the cut allows.
{
  const lastUse = new Map();
  for (const sh of shots) {
    let best = null, bestAge = -Infinity;
    // a rig that exists only for a pinned line is not in the rotation: the town under the water is
    // not a view of the harbour and must not turn up as one
    // a rig that belongs to one line is not a view of the harbour: the town, the waterline and the
    // room's curtain are places in this film, and a held line must not be parked on one of them
    // the aerial rigs are not views of the harbour from the ground: they belong to the drone pass and
    // nothing else, or a normal shot gets parked on a camera hanging eleven metres over the water
    for (const name of rigNames.filter(n => n !== 'sunkenTown' && n !== 'waterline' && n !== 'curtain' && !n.startsWith('aerial'))) {
      const age = sh.start - (lastUse.has(name) ? lastUse.get(name) : -1e9);
      if (age > bestAge) { bestAge = age; best = name; }
    }
    // A PINNED SHOT IS ALSO A LINE THAT NAMES ITS OWN RIGS. This pass is what moved them: line 27 names
    // the head of the quay and came out on the door rigs, because every one of its own views was used
    // inside the floor and the widening walks the rigs that share a line with them - and headQuay is
    // named by the door lines too, so the door came in through the shared view.
    // a pinned shot keeps the rig its line names: the schedule exists to stop repeats, not to
    // overrule the one line whose picture is a place no other line can show
    if (sh.pinned) { lastUse.set(sh.rigName, sh.start); continue; }
    // A LINE'S SHOTS COME FROM THE LINE'S OWN RIGS. The age rule above walks the whole rig list, so a
    // kitchen line three shots in was standing on the harbour and the cut map said one thing while the
    // timeline said another: THE FOG's room never appeared in its own timeline at all. The line's rigs
    // are the candidate set, the least recently used of them wins, and only a line that names no rig
    // borrows from the film.
    // A FLOOR, NOT ONLY A PREFERENCE. The line's own rigs are preferred, but a rig used inside ten
    // seconds is not a cut to anything: THE FOG's room put two kitchenPair shots 11.6 s apart with a
    // picture distance of 0 - the same photograph twice - because the line named one room rig and the
    // rule gave it back. Past the floor the choice widens to the rigs that share a line with this
    // line's rigs, which is the same room, and only if every one of those is fresh does it fall back.
    const ownList = (sh.own || []).filter(n => rigNames.includes(n));
    if (ownList.length) {
      const ageOf = (n) => sh.start - (lastUse.has(n) ? lastUse.get(n) : -1e9);
      const FLOOR = 10;
      let pool = ownList.filter(n => ageOf(n) >= FLOOR);
      if (!pool.length) {
        const wide = new Set();
        for (const n of ownList) for (const m2 of (coNamed.get(n) || [])) if (rigNames.includes(m2)) wide.add(m2);
        pool = [...wide].filter(n => ageOf(n) >= FLOOR);
      }
      if (!pool.length) pool = ownList;
      best = pool.reduce((b, n) => ageOf(n) > ageOf(b) ? n : b, pool[0]);
      bestAge = ageOf(best);
    }
    sh.rig = rigNames.indexOf(best); sh.rigName = best;
    sh.subject = sh.set === 'built' ? best : 'missing';
    sh.fov = +((RIG_FOV[best] ?? 40) + (sh.i % 2 ? 4 : -4)).toFixed(1);
    // a push moves the camera along its own view direction, and half a metre backwards from the
    // window shots puts the eye inside the exterior wall: the frame is black and the blank check
    // catches it four hours later. The room's framings differ by lens and by rig, not by a dolly.
    // PUSH_BY_RIG wins for any rig the cut map lists: a close subject rig needs a shorter push than a
    // room framing, and 0.6 m on a 1.6 m shot is a different picture, not a different move.
    sh.push = /^house/.test(best) ? 0 : (PUSH_BY_RIG[best] !== undefined ? (sh.i % 2 ? 1 : -1) * PUSH_BY_RIG[best] : (sh.i % 2 ? 0.6 : -0.6));
    lastUse.set(best, sh.start);
  }
}
// no two consecutive shots on the same rig: two shots from one static rig are the same picture even
// with a different lens, and the picture gate measured it at 6.1 against a threshold of 12. The line's
// own rig stays first; where the line has no second rig, the shot borrows the next rig in the list.
const ALL = rigNames;
for (let i = 1; i < shots.length; i++) {
  if (shots[i].rigName !== shots[i - 1].rigName) continue;
  if (shots[i].pinned) continue;
  const want = (rigNames.indexOf(shots[i - 1].rigName) + 1) % ALL.length;
  shots[i].rig = want; shots[i].rigName = ALL[want];
  shots[i].subject = shots[i].set === 'built' ? ALL[want] : 'missing';
  shots[i].fov = +((RIG_FOV[ALL[want]] ?? 40) + (i % 2 ? 5 : -5)).toFixed(1);
  shots[i].push = /^house/.test(ALL[want]) ? 0 : (PUSH_BY_RIG[ALL[want]] !== undefined ? (i % 2 ? 1 : -1) * PUSH_BY_RIG[ALL[want]] : (i % 2 ? 0.7 : -0.7));
}
// THE CAMERA KIT, NOT ONE MOVE REPEATED. A film was 45 pans out of 68 shots and he said so: have drone
// shots, not just pan. Every fourth shot that is not pinned becomes an aerial, spread through the
// runtime by index rather than bunched at the front, on one of three aerial rigs in rotation so two
// aerials in a row are not the same photograph. Everything else keeps its own move.
const AERIAL = ['aerialTown', 'aerialQuay', 'aerialRoofs'].filter(n => rigNames.includes(n));
let aerialI = 0, lastAerial = -1e9;
if (AERIAL.length) {
  for (const sh of shots) {
    if (sh.pinned) continue;
    // spaced in TIME, not by index: the picture gate refuses two similar shots inside twelve seconds,
    // and an index rule put two aerials ten seconds apart. Fifteen seconds between them, at least.
    if (sh.start - lastAerial < 15) continue;
    lastAerial = sh.start;
    const want = AERIAL[aerialI++ % AERIAL.length];
    if (sh.i > 0 && shots[sh.i - 1].rigName === want) continue;
    sh.rigName = want; sh.rig = rigNames.indexOf(want); sh.move = 'drone';
    sh.subject = 'air-' + want;
    sh.fov = +((RIG_FOV[want] ?? 40) + (sh.i % 2 ? 3 : -3)).toFixed(1);
  }
}

const out = { film: path.basename(DIR), fps: FPS, duration: total, total, lines, shots };
fs.writeFileSync(path.join(DIR, 'timeline.json'), JSON.stringify(out, null, 1));
const ds = shots.map(s => s.dur);
const missing = shots.filter(s => s.set !== 'built');
const missingSec = missing.reduce((a, s) => a + s.dur, 0);
console.log(`shots ${shots.length}  avg ${(ds.reduce((a, b) => a + b, 0) / ds.length).toFixed(2)}s  min ${Math.min(...ds).toFixed(2)}  max ${Math.max(...ds).toFixed(2)}`);
console.log(`outside 1.2-1.8: ${ds.filter(d => d < 1.2 - 1e-9 || d > 1.8 + 1e-9).length}`);
console.log(`missing set: ${missing.length} shots, ${missingSec.toFixed(1)}s of ${total}s (${(100 * missingSec / total).toFixed(1)}%)`);
console.log(`frames ${Math.round(total * FPS)}`);
