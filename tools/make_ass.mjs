// Burned captions belong in the render, not in a DOM overlay that only exists in a browser.
// This turns the word timings in timeline.json into an ASS track with the film's caption style:
// Anton 239 px in ASS units - libass draws smaller than the browser for the same number, so the
// size was measured against a DOM reference frame rather than assumed (132 -> 239, outline 7 -> 13), the stressed word in #ffd400, lower third,
// 250 px from the bottom of a 1080x1920 frame.
import fs from 'fs';
const TL = JSON.parse(fs.readFileSync(process.argv[2] ?? 'timeline.json', 'utf8'));
const OUT = process.argv[3] ?? 'quiet-hour.ass';
const ts = t => {
  const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
  return `${h}:${String(m).padStart(2, '0')}:${s.toFixed(2).padStart(5, '0')}`;
};
const head = `[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Word,Anton,239,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,0,0,0,0,100,100,0.5,0,1,13,0,2,60,60,218,1
Style: Stress,Anton,239,&H0000D4FF,&H0000D4FF,&H00000000,&H00000000,0,0,0,0,100,100,0.5,0,1,13,0,2,60,60,218,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;
const ev = [];
for (const ln of TL.lines) {
  for (const w of ln.words) {
    const style = ln.stress ? 'Stress' : 'Word';
    const txt = w.text.toUpperCase().replace(/\{/g, '(').replace(/\}/g, ')');
    ev.push(`Dialogue: 0,${ts(w.start)},${ts(w.end)},${style},,0,0,0,,${txt}`);
  }
}
fs.writeFileSync(OUT, head + ev.join('\n') + '\n');
console.log(`wrote ${OUT} with ${ev.length} words`);
