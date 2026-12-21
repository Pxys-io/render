// One place for the film's length: the timeline. Everything that used to carry its own copy of
// the frame count (render.yml, compose-qh.yml) reads it from here instead, so a narration change
// cannot leave a stale number behind in one file and pass a gate that agrees with itself.
//
//   node tools/expected.mjs            -> KEY=VALUE lines, for $GITHUB_ENV
//   node tools/expected.mjs --json     -> {fps, seconds, frames, lines, endcard}
import fs from 'fs';

const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i >= 0 ? process.argv[i + 1] : d; };
const TIMELINE = arg('timeline', 'timeline.json');
const FILM = arg('film', 'the-quiet-hour');
const tl = JSON.parse(fs.readFileSync(TIMELINE, 'utf8'));
const fps = tl.fps || 24;
const seconds = tl.shots[tl.shots.length - 1].end;
const frames = Math.round(seconds * fps);
let lines = 0;
try {
  const st = JSON.parse(fs.readFileSync(`films/${FILM}/line_starts.json`, 'utf8'));
  lines = Array.isArray(st) ? st.length : (st.starts || st.line_starts || []).length;
} catch (e) { /* the line count is a report, not a gate */ }

if (process.argv.includes('--json')) {
  const last = tl.shots[tl.shots.length - 1];
  console.log(JSON.stringify({ fps, seconds, frames, lines, endcard: last.start }));
} else {
  console.log(`FPS=${fps}`);
  console.log(`SECONDS=${seconds}`);
  console.log(`TOTAL_FRAMES=${frames}`);
  console.log(`LINES=${lines}`);
}
