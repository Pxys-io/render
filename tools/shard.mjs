// SHARDED RENDERING, WITH NO CI IN THE LOOP.
//
//   node tools/shard.mjs slice    --film <slug> --slices N --slice i [--scale S] [--out DIR] [--from a --to b]
//   node tools/shard.mjs assemble --film <slug> --out <mp4> <slice dir> [<slice dir> ...]
//
// A slice is a frame range and a folder. Frames are deterministic (measured: the same range rendered
// twice came back byte-identical), so slices rendered on different boxes reassemble by frame number.
//
// RESUMABLE BY DESIGN: a slice renders in chunks, and each chunk is recorded in its own manifest the
// moment it lands. A slice that dies is restarted with the same command and picks up at the first
// chunk that is not in the manifest. Nothing is re-rendered, nothing is thrown away.
//
// The gates travel with their slice: notflat on the slice's own first and last frame, and the
// presence and penetration gates over the slice's own seconds. A slice that fails a gate says so in
// its manifest and the assembler refuses to encode.
import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const ROOT = process.cwd();
const argv = process.argv.slice(2);
const cmd = argv[0];
const arg = (k, d = null) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
const has = (k) => argv.indexOf('--' + k) >= 0;

function filmCfg(slug) {
  const out = execFileSync('node', ['tools/filmcfg.mjs', '--slug', slug], { encoding: 'utf8' });
  const cfg = {};
  for (const line of out.split('\n')) { const m = line.match(/^([A-Z_]+)=(.*)$/); if (m) cfg[m[1]] = m[2]; }
  const exp = JSON.parse(execFileSync('node', ['tools/expected.mjs', '--timeline', cfg.TIMELINE, '--film', slug, '--json'], { encoding: 'utf8' }));
  cfg.FRAMES = exp.frames; cfg.FPS = exp.fps; cfg.SECONDS = exp.seconds;
  return cfg;
}

const sha = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');

function writeJson(f, o) {
  const t = f + '.tmp'; fs.writeFileSync(t, JSON.stringify(o, null, 1)); fs.renameSync(t, f);
}

if (cmd === 'slice') {
  const slug = arg('film');
  const slices = Number(arg('slices', 1));
  const idx = Number(arg('slice', 0));
  const scale = Number(arg('scale', 1));
  const chunk = Number(arg('chunk', 24));
  const cfg = filmCfg(slug);
  // --total is a test-only override so a two-slice rehearsal can run on a short range
  const total = Number(arg('total', cfg.FRAMES));
  const from = Number(arg('from', Math.floor(idx * total / slices)));
  const to = Number(arg('to', Math.floor((idx + 1) * total / slices)));
  const out = path.resolve(ROOT, arg('out', `shards/${slug}-s${idx}`));
  const port = Number(arg('port', 8200 + idx));
  fs.mkdirSync(path.join(out, 'frames'), { recursive: true });
  const manFile = path.join(out, 'manifest.json');
  const man = fs.existsSync(manFile) ? JSON.parse(fs.readFileSync(manFile, 'utf8')) : {
    film: slug, slice: idx, slices, total, from, to, scale, page: cfg.PAGE, timeline: cfg.TIMELINE,
    fps: cfg.FPS, frames: {}, gates: {}, done: false,
  };
  console.log(`slice ${idx}/${slices}: frames ${from}..${to - 1} of ${total} at scale ${scale} -> ${out}`);

  for (let a = from; a < to; a += chunk) {
    const b = Math.min(a + chunk, to);
    const names = []; for (let f = a; f < b; f++) names.push(`f_${String(f).padStart(5, '0')}.png`);
    const have = names.every((n) => man.frames[n] && fs.existsSync(path.join(out, 'frames', n)));
    if (have) { console.log(`  chunk ${a}..${b - 1}: already rendered, skipping`); continue; }
    console.log(`  chunk ${a}..${b - 1}: rendering`);
    execFileSync('node', ['render.mjs'], {
      stdio: 'inherit',
      env: { ...process.env, START: String(a), END: String(b), FPS: String(cfg.FPS), SCALE: String(scale),
             AA: '0', POST: '0', STRICT: '0', PAGE: cfg.PAGE, OUT: path.join(out, 'frames'), PORT: String(port) },
    });
    for (const n of names) {
      const p = path.join(out, 'frames', n);
      if (!fs.existsSync(p)) throw new Error(`render reported success but ${n} is missing`);
      man.frames[n] = sha(p);
    }
    writeJson(manFile, man);
  }

  // the gates, on this slice's own frames and its own seconds
  const first = path.join(out, 'frames', `f_${String(from).padStart(5, '0')}.png`);
  const last = path.join(out, 'frames', `f_${String(to - 1).padStart(5, '0')}.png`);
  const s0 = (from / cfg.FPS).toFixed(3), s1 = (to / cfg.FPS).toFixed(3);
  const run = (label, file, args) => {
    try { const o = execFileSync(file, args, { encoding: 'utf8', env: { ...process.env, PORT: String(port) } }); man.gates[label] = { ok: true, out: o.trim().split('\n').slice(-2).join(' | ') }; }
    catch (e) { man.gates[label] = { ok: false, port, out: String(e.stdout || e.message).split('\n').slice(-3).join(' | ') }; }
    console.log(`  gate ${label}: ${man.gates[label].ok ? 'pass' : 'FAIL'} ${man.gates[label].out}`);
    writeJson(manFile, man);
  };
  run('notflat', 'python3', ['tools/notflat.py', first, last]);
  run('presence', 'node', ['tools/presence-gate.mjs', cfg.TIMELINE, cfg.PAGE, '0.02', '--from', s0, '--to', s1]);
  run('penetration', 'node', ['tools/penetration.mjs', cfg.TIMELINE, cfg.PAGE, '0.01', '--from', s0, '--to', s1]);

  man.done = Object.values(man.gates).every((g) => g.ok) && Object.keys(man.frames).length === to - from;

  // FRAMES DO NOT CROSS BOXES. A slice encodes its own segment to a finished mp4 with the film's
  // encoder settings and that file is what travels; the manifest carries its size and hash so the
  // collector can verify it without the frames. No audio here - the mix is muxed once at the end.
  if (man.done) {
    const seg = path.join(out, 'segment.mp4');
    const n = to - from;
    try {
      execFileSync('ffmpeg', ['-y', '-v', 'error', '-framerate', String(cfg.FPS),
        '-start_number', String(from), '-i', path.join(out, 'frames', 'f_%05d.png'),
        '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-pix_fmt', 'yuv420p',
        '-frames:v', String(n), seg], { stdio: 'inherit' });
      const bytes = fs.statSync(seg).size;
      man.segment = { file: 'segment.mp4', frames: n, from, to, bytes, sha256: sha(seg) };
      console.log(`  segment: ${(bytes / 1e6).toFixed(1)} MB for ${n} frames, ${(bytes / n / 1e3).toFixed(1)} kB a frame`);
    } catch (e) {
      man.segment = { error: String(e.message) };
      man.done = false;
    }
  }
  writeJson(manFile, man);
  console.log(`slice ${idx}: ${man.done ? 'complete' : 'INCOMPLETE'} (${Object.keys(man.frames).length}/${to - from} frames)`);
  process.exit(man.done ? 0 : 1);
}

if (cmd === 'assemble') {
  const slug = arg('film');
  const cfg = filmCfg(slug);
  const dirs = argv.slice(argv.indexOf('--out') + 2).filter((a) => !a.startsWith('--'));
  const outMp4 = arg('out');
  const mans = dirs.map((d) => JSON.parse(fs.readFileSync(path.join(path.resolve(ROOT, d), 'manifest.json'), 'utf8')));
  const total = mans[0].total;
  const seen = new Map();
  for (const m of mans) {
    if (!m.done) { console.error(`slice ${m.slice} is not complete: ${JSON.stringify(m.gates)}`); process.exit(1); }
    for (const [n, h] of Object.entries(m.frames)) {
      if (seen.has(n)) { console.error(`frame ${n} appears in two slices`); process.exit(1); }
      seen.set(n, { h, dir: path.dirname(path.join(path.resolve(ROOT, dirs[mans.indexOf(m)]), 'frames', n)) });
    }
  }
  const missing = [];
  for (let f = 0; f < total; f++) { const n = `f_${String(f).padStart(5, '0')}.png`; if (!seen.has(n)) missing.push(n); }
  if (missing.length) { console.error(`missing ${missing.length} frames, first ${missing[0]}`); process.exit(1); }
  // hashes are re-checked against the files: a manifest is a claim, the bytes are the evidence
  let bad = 0;
  for (const [n, v] of seen) { const p = path.join(v.dir, n); if (!fs.existsSync(p) || sha(p) !== v.h) bad++; }
  if (bad) { console.error(`${bad} frames do not match their manifest hash`); process.exit(1); }
  console.log(`${seen.size} frames verified across ${mans.length} slices`);

  const framesDir = path.join(path.resolve(ROOT, dirs[0]), 'frames');
  const tmp = path.join(path.resolve(ROOT, dirs[0]), 'assembled-frames');
  fs.mkdirSync(tmp, { recursive: true });
  for (const [n, v] of seen) fs.linkSync(path.join(v.dir, n), path.join(tmp, n));
  const dur = (total / cfg.FPS).toFixed(6);
  const ff = ['-y', '-v', 'error', '-framerate', String(cfg.FPS), '-i', path.join(tmp, 'f_%05d.png'),
              '-i', cfg.VOICE_MIX, '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-pix_fmt', 'yuv420p',
              '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-frames:v', String(total), '-t', dur, outMp4];
  execFileSync('ffmpeg', ff, { stdio: 'inherit' });
  console.log(`encoded ${outMp4} (${total} frames, ${dur} s)`);
  const starts = `films/${slug}/line_starts.json`;
  const vArgs = ['tools/verify_mp4.mjs', outMp4, '--timeline', cfg.TIMELINE];
  if (fs.existsSync(starts)) vArgs.push('--starts', starts);
  // the verifier is the last word: if it refuses the file, the assembler says so in one line and
  // fails, rather than dying in a stack trace that reads like a crash
  try {
    execFileSync('node', vArgs, { stdio: 'inherit' });
    console.log('assembled and verified');
  } catch (e) {
    console.error('verify_mp4 refused this file. The frames and the manifest are intact; the encode is what failed.');
    process.exit(1);
  }
}


// node tools/shard.mjs collect --film <slug> --out <mp4> <slice dir> [<slice dir> ...]
// Takes the segments the slices uploaded, checks every one against its manifest, and joins them in
// frame order with a stream copy, then muxes the film's own mix. No frames are needed here.
if (cmd === 'collect') {
  const slug = arg('film');
  const cfg = filmCfg(slug);
  const outMp4 = arg('out');
  const dirs = argv.slice(argv.indexOf('--out') + 2).filter((a) => !a.startsWith('--'));
  const segs = dirs.map((d) => {
    const dir = path.resolve(ROOT, d);
    const m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
    if (!m.done || !m.segment || m.segment.error) throw new Error(`slice ${m.slice} has no usable segment`);
    const f = path.join(dir, m.segment.file);
    if (!fs.existsSync(f)) throw new Error(`slice ${m.slice}: ${m.segment.file} is missing`);
    if (sha(f) !== m.segment.sha256) throw new Error(`slice ${m.slice}: the segment does not match its manifest hash`);
    return { m, f };
  }).sort((a, b) => a.m.from - b.m.from);
  let expect = 0, bytes = 0;
  for (const { m } of segs) {
    if (m.from !== expect) throw new Error(`gap in the cut: expected a slice starting at ${expect}, got ${m.from}`);
    expect = m.to; bytes += m.segment.bytes;
  }
  if (expect !== segs[0].m.total) throw new Error(`the segments cover ${expect} frames, the film is ${segs[0].m.total}`);
  console.log(`${segs.length} segments verified, ${(bytes / 1e6).toFixed(1)} MB of picture`);
  const list = path.join(path.dirname(segs[0].f), 'concat.txt');
  fs.writeFileSync(list, segs.map(({ f }) => `file '${f}'`).join('\n') + '\n');
  const dur = (segs[0].m.total / cfg.FPS).toFixed(6);
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', list,
    '-i', cfg.VOICE_MIX, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k',
    '-movflags', '+faststart', '-t', dur, outMp4], { stdio: 'inherit' });
  console.log(`joined ${outMp4}`);
  const starts = `films/${slug}/line_starts.json`;
  const vArgs = ['tools/verify_mp4.mjs', outMp4, '--timeline', cfg.TIMELINE];
  if (fs.existsSync(starts)) vArgs.push('--starts', starts);
  try { execFileSync('node', vArgs, { stdio: 'inherit' }); console.log('collected and verified'); }
  catch (e) { console.error('verify_mp4 refused the joined file. The segments are intact; the join is what failed.'); process.exit(1); }
}
