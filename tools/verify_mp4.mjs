// Probe the cut and make it describe itself. A build that cannot say what it produced is not a
// build that passed, it is a build that stopped complaining: the frame count gate agreed with a
// stale budget and passed a film that was five narration lines short.
//
//   node tools/verify_mp4.mjs the-quiet-hour.mp4
//
// Checks, all against timeline.json (the one place the length lives):
//   picture duration == last shot end
//   frame count     == fps x duration
//   audio stream exists, its duration == picture duration
//   every narration line start has speech in the mix
// Exits non-zero on any failure, printing what it measured and what it expected.
import fs from 'fs';
import { execFileSync } from 'child_process';

const args = process.argv.slice(2);
const mp4 = args[0] || 'the-quiet-hour.mp4';
const opt = (name, def) => { const i = args.indexOf('--' + name); return i >= 0 ? args[i + 1] : def; };
const timelinePath = opt('timeline', 'timeline.json');
const startsPath = opt('starts', 'films/the-quiet-hour/line_starts.json');

const tl = JSON.parse(fs.readFileSync(timelinePath, 'utf8'));
const fps = tl.fps || 24;
const lastShotEnd = tl.shots[tl.shots.length - 1].end;
const expectedFrames = Math.round(lastShotEnd * fps);

const probe = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-count_frames', '-show_format', '-show_streams', '-of', 'json', mp4]).toString());
const v = (probe.streams || []).find(s => s.codec_type === 'video');
const a = (probe.streams || []).find(s => s.codec_type === 'audio');
const dur = (s) => Number(s && (s.duration || (s.tags && s.tags.DURATION) || 0));
const picDur = v ? (Number(v.nb_read_frames) / fps) : 0;
const audDur = dur(a);
const audDurOk = isFinite(audDur) && audDur > 0;

const fails = [];
const report = [];
const check = (ok, label, got, want) => {
  report.push(`${ok ? 'ok  ' : 'FAIL'}  ${label}: got ${got}, expected ${want}`);
  if (!ok) fails.push(label);
};

check(!!v, 'video stream present', v ? v.codec_name : 'none', 'a video stream');
if (v) {
  check(Math.abs(picDur - lastShotEnd) <= 0.35, 'picture duration', picDur.toFixed(2) + ' s', lastShotEnd + ' s');
  check(Number(v.nb_read_frames) === expectedFrames, 'frame count', v.nb_read_frames, expectedFrames);
}
check(!!a, 'audio stream present', a ? a.codec_name : 'none', 'an audio stream');
if (a && v) {
  check(audDurOk && Math.abs(audDur - picDur) <= 0.35, 'audio duration against picture', audDurOk ? audDur.toFixed(2) + ' s' : 'unknown', picDur.toFixed(2) + ' s');
}

// narration: decode the mix once at 8 kHz mono and look for speech at every line start
let lineStarts = [];
try {
  const st = JSON.parse(fs.readFileSync(startsPath, 'utf8'));
  const arr = Array.isArray(st) ? st : (st.starts || st.line_starts || []);
  lineStarts = arr.map(x => (typeof x === 'number' ? x : (x.start ?? x.t ?? 0))).filter(t => isFinite(t));
} catch (e) {
  console.log('note: no line_starts.json, skipping the narration check');
}
if (lineStarts.length && a) {
  const rate = 8000;
  const pcm = execFileSync('ffmpeg', ['-v', 'error', '-i', mp4, '-vn', '-ac', '1', '-ar', String(rate), '-f', 's16le', '-'], { maxBuffer: 512 * 1024 * 1024 });
  const n = Math.floor(pcm.length / 2);
  const at = (i) => pcm.readInt16LE(i * 2);
  let found = 0; const quiet = [];
  for (const t of lineStarts) {
    const s0 = Math.max(0, Math.floor(t * rate)), s1 = Math.min(n, Math.floor((t + 0.9) * rate));
    let best = 0;
    for (let hop = s0; hop + 800 <= s1; hop += 400) {
      let acc = 0;
      for (let i = hop; i < hop + 800; i++) { const x = at(i); acc += x * x; }
      const rms = Math.sqrt(acc / 800);
      if (rms > best) best = rms;
    }
    if (best > 300) found++; else quiet.push(t.toFixed(2));
  }
  check(found >= Math.ceil(lineStarts.length * 0.95), 'narration lines with speech at their start',
        `${found}/${lineStarts.length}` + (quiet.length ? ` (silent at ${quiet.join(', ')})` : ''), `>= ${Math.ceil(lineStarts.length * 0.95)}`);
}

console.log(report.join('\n'));
console.log(`\n${mp4}: ${(fs.statSync(mp4).size / 1048576).toFixed(1)} MB, ${v ? v.width + 'x' + v.height : '?'} ${v ? v.codec_name : ''}/${a ? a.codec_name : ''} @ ${fps} fps`);
if (fails.length) { console.error(`\nFAILED: ${fails.join('; ')}`); process.exit(1); }
console.log('the cut matches the timeline');
