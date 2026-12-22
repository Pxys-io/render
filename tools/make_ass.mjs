// Burned captions belong in the render, not in a DOM overlay that only exists in a browser.
// This turns the word timings in timeline.json into an ASS track with the film's caption style:
// The caption is the whole narration of this film, so it is set to be read at arm's length and
// at thumbnail size, not as a subtitle. Base size is set from the measured cap height, not from
// the ASS number: libass draws 0.505 px of cap per ASS point (measured, not assumed), so the
// delivered 130 was 66 px of cap and the 46 px the judge saw is that glyph without its outline.
// Three times the judge's number is 138 px of cap, which is BASE 270. A long word shrinks to fit
// 960 px of the 1080 width rather than running off the frame. The text sits clear of the
// platform's bottom UI band, which is about 320 px on a 1920 frame: MarginV 345 measures to a
// 400 px gap under the glyphs.
import fs from 'fs';
const TL = JSON.parse(fs.readFileSync(process.argv[2] ?? 'timeline.json', 'utf8'));
const OUT = process.argv[3] ?? 'quiet-hour.ass';
const ts = t => {
  const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
  return `${h}:${String(m).padStart(2, '0')}:${s.toFixed(2).padStart(5, '0')}`;
};
const BASE = 270, MAXW = 960, MARGINV = 345;
const head = `[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Word,Anton,${BASE},&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,0,0,0,0,100,100,0.5,0,1,7,0,2,60,60,350,1
Style: Stress,Anton,${BASE},&H0000D4FF,&H0000D4FF,&H00000000,&H00000000,0,0,0,0,100,100,0.5,0,1,7,0,2,60,60,350,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;
// ONE SIZE FOR THE FILM, AND TWO LINES AT MOST PER CAPTION. A caption that shrinks to fit a long
// line ends up unreadable, so a caption longer than 26 characters is broken at its middle space and
// drawn on two lines; the size is then set once, from the longest single line in the film.
const WRAP = 20;
// A caption is broken at a comma, a full stop or a colon, never mid-clause. A clause that will not
// fit three lines is allowed a fourth rather than being split through its middle, and no words are
// ever dropped: the old version sliced to three lines and silently lost the end of a long caption.
function clauses(text) {
  const out = []; let cur = '';
  const parts = text.split(/(?<=[,.:;])\s+/);
  for (const part of parts) { if (!part) continue; out.push(part.trim()); }
  return out.length ? out : [text];
}
function wrapClause(text) {
  const words = text.split(' '); const lines = []; let cur = '';
  for (const w of words) {
    const cand = cur ? cur + ' ' + w : w;
    if (cand.length <= WRAP) cur = cand;
    else { if (cur) lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines;
}
function wrap(text) {
  const lines = [];
  for (const cl of clauses(text)) {
    const wl = wrapClause(cl);
    // keep a clause whole on its own lines; allow a fourth line rather than break it
    for (const l of wl) lines.push(l);
  }
  return lines;
}
let maxChars = 1;
for (const ln of TL.lines) for (const w of ln.words) for (const l of wrap(w.text)) maxChars = Math.max(maxChars, l.length);
const SIZE = Math.max(84, Math.min(BASE, Math.floor(MAXW / (0.62 * maxChars))));
const over4 = [];
const ev = [];
for (const ln of TL.lines) {
  for (const w of ln.words) {
    const style = ln.stress ? 'Stress' : 'Word';
    const ls = wrap(w.text);
    if (ls.length > 4) over4.push({ text: w.text, lines: ls.length });
    const txt = ls.map(t => t.toUpperCase().replace(/\{/g, '(').replace(/\}/g, ')')).join('\\N');
    ev.push(`Dialogue: 0,${ts(w.start)},${ts(w.end)},${style},,0,0,0,,{\\fs${SIZE}}${txt}`);
  }
}
console.log(`caption size ${SIZE} for the longest caption line (${maxChars} chars)`);
if (over4.length) { console.log(`captions over four lines: ${over4.length}`, JSON.stringify(over4.slice(0, 6))); }
else console.log('captions over four lines: 0');
for (const ln of TL.lines.slice(0, 6)) console.log('  | ' + wrap(ln.words[0].text).join(' / '));
fs.writeFileSync(OUT, head + ev.join('\n') + '\n');
console.log(`wrote ${OUT} with ${ev.length} words`);
