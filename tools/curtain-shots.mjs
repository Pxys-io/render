// THE CURTAIN's per-shot declarations: the state the room is in, whether the pane is on the glass,
// and who the shot expects. buildcut writes the camera and the timing; these are the things that
// belong to the shot and to no other file, and the presence gate fails a shot that does not say.
import fs from 'fs';
const p = process.argv[2] || 'films/the-curtain/timeline.json';
const TL = JSON.parse(fs.readFileSync(p, 'utf8'));
const ROOM = new Set(['houseIn', 'houseOut', 'curtain', 'curtainOpen']);
const QUAY_PEOPLE = ['cast0@quay', 'cast2@quay', 'cast4@quay'];
// the lines that are the morning, and the lines where the print is on the glass
// line 17 is "My mother cleaned the window that afternoon" - an afternoon in the same room, and it was
// rendered on the night state with the cloth closed, which is the one thing that shot is not.
const MORNING = new Set([14, 15]);
// line 17 is the afternoon and she is cleaning the glass, so the cloth is open in daylight: a combination
// the state set did not have, and the per-frame curtain mapping reads the state suffix, so dayOpen works
const DAYOPEN = new Set([17]);
const PRINT = new Set([14, 15, 22, 23, 33]);
// THE LINE SAYS WHAT THE CLOTH IS DOING. Line 6 "the curtain goes across the harbour window" is the
// doing of it, so the pane is still bare; line 7 "it stays across till morning" is the cloth across the
// window, so the shot is the closed curtain and it expects nobody: she is behind the cloth she drew.
// It read the other way round until 30 Dec, which put an open curtain on the line that says it stays shut.
const OPEN = new Set([6, 10, 31]);
const NOBODY = new Set([7]);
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
    const HER_LINE = OPEN.has(line) || MORNING.has(line) || DAYOPEN.has(line);
    s.cast = (NOBODY.has(line) || !HER_LINE) ? [] : ['mum'];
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
