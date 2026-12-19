// narration.mjs - resolve the voice track for a film, and emit the request that makes one.
// Order of precedence: a recorded take by the owner wins; otherwise the synthetic take.
// Captions are cut to whichever file is in place, so a re-record never forces a re-cut.
import fs from 'fs'; import path from 'path';

const film = process.argv[2];
if(!film){ console.error('usage: node tools/narration.mjs <film-slug> [--spec]'); process.exit(1); }
const dir = path.join('films', film);
const rec = path.join(dir, 'voice_recorded.wav');
const syn = path.join(dir, 'voice_synth.wav');
const track = fs.existsSync(rec) ? rec : (fs.existsSync(syn) ? syn : null);

if(process.argv.includes('--spec')){
  const text = fs.readFileSync(path.join(dir,'narration.txt'),'utf8').trim();
  const style = (fs.existsSync(path.join(dir,'narration_style.txt'))
    ? fs.readFileSync(path.join(dir,'narration_style.txt'),'utf8').trim()
    : 'Quiet, unhurried storyteller telling a true thing that happened years ago: low energy, long pauses at the paragraph breaks, no performance, British English.');
  console.log(JSON.stringify({
    text,
    instructions: style,
    voice: 'Achird',
    out: path.join(dir, 'voice_synth.wav'),
    note: 'Run this through the speech tool, then cut captions with tools/align_words.py against the file that landed.'
  }, null, 2));
  process.exit(0);
}

if(!track){ console.log(`no voice track for ${film}: neither ${rec} nor ${syn} exists`); process.exit(2); }
const bytes = fs.statSync(track).size;
console.log(JSON.stringify({film, track, source: track===rec?'recorded':'synthetic', bytes}, null, 2));
