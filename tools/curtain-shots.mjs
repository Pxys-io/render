// THE CURTAIN's per-shot declarations: the state the room is in, whether the pane is on the glass,
// and who the shot expects. buildcut writes the camera and the timing; these are the things that
// belong to the shot and to no other file, and the presence gate fails a shot that does not say.
import fs from 'fs';
import path from 'path';
// THE CLOTH AND THE GLASS, in one file, because two scripts need them: this one sets the states, and
// assign-rigs.mjs has to know which lines have the cloth drawn back before it can pick a camera - a
// close-up of the pane on a line where the cloth is across the window puts the lens inside the cloth.
const CLOTH = JSON.parse(fs.readFileSync(path.join(path.dirname(process.argv[2] || 'films/x/timeline.json'), 'cloth.json'), 'utf8'));
const p = process.argv[2] || 'films/the-curtain/timeline.json';
const TL = JSON.parse(fs.readFileSync(p, 'utf8'));
const ROOM = new Set(['houseIn', 'houseOut', 'curtain', 'curtainOpen', 'roomCorner', 'boyEye', 'curtainFall', 'glassMark', 'printClose']);
const QUAY_PEOPLE = ['cast0@quay', 'cast2@quay', 'cast4@quay'];
// the lines that are the morning, and the lines where the print is on the glass
// line 17 is "My mother cleaned the window that afternoon" - an afternoon in the same room, and it was
// rendered on the night state with the cloth closed, which is the one thing that shot is not.
const MORNING = new Set(CLOTH.morning);
// line 17 is the afternoon and she is cleaning the glass, so the cloth is open in daylight: a combination
// the state set did not have, and the per-frame curtain mapping reads the state suffix, so dayOpen works
const DAYOPEN = new Set(CLOTH.dayopen);
// line 26 is "the mark was at the height I was that winter": the mark is on the glass
const PRINT = new Set(CLOTH.print);
// THE LINE SAYS WHAT THE CLOTH IS DOING. Line 6 "the curtain goes across the harbour window" is the
// doing of it, so the pane is still bare; line 7 "it stays across till morning" is the cloth across the
// window, so the shot is the closed curtain and it expects nobody: she is behind the cloth she drew.
// It read the other way round until 30 Dec, which put an open curtain on the line that says it stays shut.
// line 8 is "I was eleven the winter I looked": he looked, so the cloth is back for that line, and it is
// also what stops lines 3, 8, 13, 26 and 30 being five versions of one closed curtain
// line 26 is "the mark was at the height I was that winter": the mark is on the glass, so the cloth is back
// for that line. Measured with the cloth closed: the glassMark camera at 1.2 m from the pane filled the
// frame with the cloth's folds (mean 53.1, sd 5.6) and the mark was behind it.
const OPEN = new Set(CLOTH.open);
const NOBODY = new Set(CLOTH.nobody);
for (const s of (TL.shots || [])) {
  const rig = s.rigName, line = s.line;
  if (ROOM.has(rig)) {
    s.state = DAYOPEN.has(line) ? 'dayOpen' : (MORNING.has(line) ? 'day' : (OPEN.has(line) ? 'curtainDarkOpen' : 'curtainDark'));
    s.glass = PRINT.has(line) ? 'print' : 'off';
    // who this shot is about: the mother at the glass in the cloth shots, both in the room-wide ones
    // houseIn looks at the glass from the back of the room: measured at 55 degrees vertical on a
    // 1080x1920 frame the horizontal half-width is 0.88 m at the glass, and dad seated at x 1.12 is
    // outside it. The shot expects the figure at the glass, and the boy is not built yet.
    // WHO IS IN THE ROOM SHOT IS DECIDED BY WHAT THE LINE IS ABOUT. She is in frame where the line is her
    // hands on the cloth (6, 10, 31) or the room is in daylight (14, 15, 17). Everywhere else the shot is
    // the room and the glass: measured at t106, a closed dark cloth with her staged in front of it is a
    // black head and a black coat on a grey field, which is not a person and not a picture.
    // her lines, named one by one: the three where her hands are on the cloth, and the daylight ones.
    // It was OPEN.has(line) or day, and adding line 8 to OPEN put her back at the glass on the boy's line,
    // where the low camera got the blob again (t25, mean 49.5).
    const HER_LINE = new Set([6, 10, 31, 14, 15, 17]).has(line);
    // AND NOT FROM OUTSIDE THE HOUSE. Lines 14 and 15 are shot from the harbour side of the wall, where a
    // figure in the room is behind the glass: the presence gate measured her out of the frustum at 52-54 s
    // (frustum 1 fault, window 52s..54s). A shot taken from outside declares nobody.
    // A CAMERA THAT LOOKS AT THE GLASS FROM CLOSE DOES NOT HAVE A PERSON IN IT. glassMark stands 1.2 m
    // from the pane: anyone at the glass is either blocking it or, as the gate measured at 54.9-55.5 s,
    // outside the frustum. The same goes for the two cameras outside the house.
    const NOBODY_CAMERA = new Set(['houseOut', 'printClose', 'glassMark']).has(rig);
    s.cast = (NOBODY.has(line) || !HER_LINE || NOBODY_CAMERA) ? [] : ['mum'];
  } else {
    s.state = 'night';
    s.glass = 'off';
    s.cast = (rig === 'figureTest' || rig === 'quayMedium') ? QUAY_PEOPLE.slice() : [];
  }
}
fs.writeFileSync(p, JSON.stringify(TL, null, 1));
const byCast = {};
for (const s of TL.shots) byCast[JSON.stringify(s.cast)] = (byCast[JSON.stringify(s.cast)] || 0) + 1;
console.log('shots', TL.shots.length, 'declarations', JSON.stringify(byCast));
console.log('room shots', TL.shots.filter(s => ROOM.has(s.rigName)).length,
  'with the pane', TL.shots.filter(s => s.glass !== 'off').length,
  'morning', TL.shots.filter(s => s.state === 'day').length);
