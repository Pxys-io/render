// One film, one config file. A new film is films/<slug>/render.json and nothing else: the workflow
// reads the slug from a render-* tag or a dispatch input, and every path it needs comes from here.
//   node tools/filmcfg.mjs --slug town-smoke            -> KEY=VALUE lines for $GITHUB_OUTPUT
//   node tools/filmcfg.mjs --slug town-smoke --json     -> the same as an object
// Inputs on a dispatch still win over the file, so a one-off run can point anywhere.
import fs from 'fs';
const args = process.argv.slice(2);
// an empty dispatch input must mean "use the film's config", not "the empty string"
const arg = (n, d) => { const i = args.indexOf('--' + n); const v = i >= 0 ? args[i + 1] : undefined; return (v === undefined || v === '') ? d : v; };
const slug = arg('slug', 'the-quiet-hour');
const p = `films/${slug}/render.json`;
if (!fs.existsSync(p)) { console.error(`no ${p} - a film is a folder with a render.json`); process.exit(1); }
const c = JSON.parse(fs.readFileSync(p, 'utf8'));
const out = {
  slug,
  page: arg('page', c.page || 'index.html'),
  timeline: arg('timeline', c.timeline || 'timeline.json'),
  voice_lines: arg('voice_lines', c.voice_lines || `films/${slug}/voice_lines.wav`),
  voice_mix: arg('voice_mix', c.voice_mix || `films/${slug}/voice_mix.wav`),
  captions: arg('captions', c.captions || `${slug}.ass`),
  output: arg('output', c.output || `${slug}.mp4`),
  caption_at: String(arg('caption_at', c.caption_at ?? 0)),
  audio: arg('audio', c.audio || 'master'),
};
if (process.argv.includes('--json')) { console.log(JSON.stringify(out)); process.exit(0); }
for (const [k, v] of Object.entries(out)) console.log(`${k.toUpperCase()}=${v}`);
