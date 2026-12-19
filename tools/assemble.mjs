// Build the narration and the caption timings from per-line clips.
// The point of per-line synthesis: a line's start is the sum of the clip durations and gaps
// before it, so the caption times are computed from the thing that draws the audio and there is
// no aligner to be wrong in patches. Word times inside a line are distributed by syllable share,
// anchored to both ends of that line, so error cannot accumulate across the film.
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { generate } from './shotgen.mjs';

const DIR = process.argv[2] ?? 'films/the-quiet-hour';
const GAP = Number(process.env.GAP ?? 0.45);
const lines = fs.readFileSync(path.join(DIR, 'narration_lines.txt'), 'utf8').trim().split('\n').filter(Boolean);
const clips = lines.map((_, i) => path.join(DIR, 'lines', `line_${String(i + 1).padStart(2, '0')}.wav`));
const missing = clips.filter(c => !fs.existsSync(c));
if (missing.length) { console.error('missing clips:', missing); process.exit(1); }
const dur = p => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p]).toString().trim());

// 1. silence and concat list
const sil = path.join(DIR, 'lines', '_gap.wav');
execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', `anullsrc=r=24000:cl=mono`, '-t', String(GAP), sil]);
const list = path.join(DIR, 'lines', '_concat.txt');
const parts = [];
lines.forEach((_, i) => { parts.push(`file '${path.resolve(clips[i])}'`); if (i < lines.length - 1) parts.push(`file '${path.resolve(sil)}'`); });
fs.writeFileSync(list, parts.join('\n') + '\n');
const outWav = path.join(DIR, 'voice_lines.wav');
execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-ar', '24000', '-ac', '1', outWav]);

// 2. line starts, exactly
const durs = clips.map(dur);
const starts = []; let t = 0;
for (let i = 0; i < durs.length; i++) { starts.push(t); t += durs[i] + (i < durs.length - 1 ? GAP : 0); }
const total = Number(t.toFixed(3));

// 3. word times inside each line by syllable share, anchored to the line's own audio
const syl = w => Math.max(1, (w.toLowerCase().replace(/[^a-z]/g, '').match(/[aeiouy]+/g) || []).length);
const pad = 0.06;
const newLines = [];
lines.forEach((line, i) => {
  const words = line.trim().split(/\s+/);
  const share = words.map(syl);
  const sum = share.reduce((a, b) => a + b, 0);
  const span = Math.max(0.12, durs[i] - pad * 2);
  let acc = 0;
  const ws = words.map((w, k) => {
    const s = starts[i] + pad + span * (acc / sum);
    acc += share[k];
    const e = starts[i] + pad + span * (acc / sum);
    return { text: w.replace(/[.,!?;:]+$/, ''), start: +s.toFixed(3), end: +e.toFixed(3) };
  });
  newLines.push({ words: ws, start: ws[0].start, end: ws[ws.length - 1].end, stress: false, line: line });
});

// 4. carry the stressed words over from the previous cut by word order
const old = JSON.parse(fs.readFileSync('timeline.json', 'utf8'));
const oldWords = [];
for (const ln of old.lines) for (const w of ln.words) oldWords.push({ text: w.text, stress: !!ln.stress });
let k = 0;
const norm = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
for (const ln of newLines) {
  for (const w of ln.words) {
    if (k < oldWords.length && norm(oldWords[k].text) === norm(w.text)) { w.stress = oldWords[k].stress; k++; }
  }
  ln.stress = ln.words.length === 1 && ln.words[0].stress;
}

// 5. shot list, rebuilt for the new runtime from the same beats
const beats = [];
for (const s of old.shots) {
  const last = beats[beats.length - 1];
  if (last && last.beat === (s.base || s.name)) last.dur += s.dur;
  else beats.push({ beat: s.base || s.name, dur: s.dur, subject: s.subject, note: s.note ?? '' });
}
const shots = generate(beats, total);
const TL = { total, fade: { in: 0.8, out: +(total - 14.28).toFixed(2) }, shots, lines: newLines,
             source: 'per-line synthesis', track: 'voice_lines.wav',
             line_starts: starts.map((s, i) => ({ line: i + 1, start: +s.toFixed(3), dur: +durs[i].toFixed(3) })) };
fs.writeFileSync('timeline.json', JSON.stringify(TL, null, 1));
fs.writeFileSync(path.join(DIR, 'line_starts.json'), JSON.stringify(TL.line_starts, null, 1));
console.log(`lines ${lines.length}, shots ${shots.length}, total ${total}s, audio ${outWav}`);
console.log('clip durations:', durs.map(d => d.toFixed(2)).join(' '));
