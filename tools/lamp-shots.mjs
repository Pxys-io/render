// THE LAMP's per-shot declarations: which lamp state the shot is in, and who it expects.
// The presence gate fails a shot that does not say who is in it, so every shot declares, even with
// nobody in it. The lamp state is the film's own vocabulary: lit, low, sooted, out, clean.
import fs from 'fs'; import path from 'path';
const p = process.argv[2] || 'films/the-lamp/timeline.json';
const TL = JSON.parse(fs.readFileSync(p, 'utf8'));
// line by line, from the picture plan in script.md and the story in narration.txt
const LAMP = {
  1:'lit', 2:'lit', 3:'lit', 4:'lit', 5:'lit', 6:'lit', 7:'lit', 8:'lit',
  9:'lit', 10:'lit', 11:'lit', 12:'lit', 13:'lit', 14:'lit', 15:'lit', 16:'lit',
  17:'lit', 18:'low', 19:'low', 20:'low', 21:'low', 22:'low', 23:'sooted',
  24:'out', 25:'out', 26:'clean', 27:'out', 28:'out',
};
for (const s of TL.shots) {
  s.lampState = LAMP[s.line] || 'lit';
  // nobody is in this film: the room is the subject, the hands are not modelled, and the head is a
  // build item that is not done - so no shot declares a figure
  s.cast = [];
}
fs.writeFileSync(p, JSON.stringify(TL, null, 1));
const by = {}; for (const s of TL.shots) by[s.lampState] = (by[s.lampState] || 0) + 1;
console.log('shots', TL.shots.length, 'lamp states', JSON.stringify(by), 'declarations', JSON.stringify({ '[]': TL.shots.length }));
