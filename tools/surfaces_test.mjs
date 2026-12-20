// Tests for the parametric surface-and-prop system. They assert measurements, not shapes: the
// point of the system is that a shot can ask for a wall 12 m long and a line at 2.4 m and get
// exactly that, so every test is a number that has to come back.
import * as THREE from 'three';
import { quayWall, paintLine, bucket, brush, wallOfYears, whitewashBand, agedWall } from '../src_shared/surfaces.js';

let pass = 0, fail = 0;
const ok = (name, cond, detail = '') => {
  if (cond) { pass++; console.log('ok    ' + name + (detail ? '  ' + detail : '')); }
  else { fail++; console.log('FAIL  ' + name + (detail ? '  ' + detail : '')); }
};
const near = (a, b, tol = 1e-3) => Math.abs(a - b) <= tol;
const box = obj => { obj.updateMatrixWorld(true); return new THREE.Box3().setFromObject(obj); };

// ---- the wall
{
  const w = quayWall({ lengthM: 12, heightM: 3.4, courseH: 0.22, thicknessM: 0.6 });
  const b = box(w.group);
  ok('wall length is what was asked', near(b.max.x - b.min.x, 12, 0.02), `${(b.max.x - b.min.x).toFixed(3)} m`);
  ok('wall height is what was asked', near(b.max.y - b.min.y, 3.4, 0.02), `${(b.max.y - b.min.y).toFixed(3)} m`);
  ok('wall depth is what was asked', near(b.max.z - b.min.z, 0.6, 0.06), `${(b.max.z - b.min.z).toFixed(3)} m`);
  ok('course count follows height / course height', w.courses === Math.round(3.4 / 0.22), `${w.courses} courses`);
  ok('yOf maps metres to the wall frame', near(w.yOf(0), 0) && near(w.yOf(3.4), 3.4));
  ok('fractionOf reports a height as a fraction', near(w.fractionOf(1.7), 0.5));
  ok('the wall is made of stones, not a slab', w.stones.length > 200, `${w.stones.length} stones`);
  ok('salt staining exists', w.salt.length > 10, `${w.salt.length} patches`);

  // no stone runs past the end of the wall, and no two in a course overlap
  const byCourse = new Map();
  for (const s of w.stones) { if (!byCourse.has(s.course)) byCourse.set(s.course, []); byCourse.get(s.course).push(s); }
  let overlap = 0, outside = 0;
  for (const [c, list] of byCourse) {
    list.sort((a, b) => a.x0 - b.x0);
    for (let i = 0; i < list.length; i++) {
      if (list[i].x0 < -6.0001 || list[i].x1 > 6.0001) outside++;
      if (i && list[i].x0 < list[i - 1].x1 - 1e-6) overlap++;
    }
  }
  ok('no stone overlaps another in its course', overlap === 0, `${overlap} overlaps`);
  ok('no stone runs past the end of the wall', outside === 0, `${outside} outside`);
}

// ---- the lines
{
  const l = paintLine({ yMetres: 2.4, year: 1962, lengthM: 1.5, thicknessM: 0.055 });
  ok('a line remembers its height', near(l.yMetres, 2.4));
  ok('a line remembers its year', l.year === 1962);
  const b = box(l.group);
  ok('a line is as long as it was asked for', near(b.max.x - b.min.x, 1.5, 0.06), `${(b.max.x - b.min.x).toFixed(3)} m`);
  ok('a line is a line, not a band', (b.max.y - b.min.y) < 0.09, `${(b.max.y - b.min.y).toFixed(3)} m tall`);
  ok('a line sits at its height on the wall', near((b.max.y + b.min.y) / 2, 2.4, 0.02));

  l.setCoverage(0);
  ok('scrubbing a line takes it off the wall', l.parts.every(p => !p.visible));
  l.setCoverage(1);
  ok('painting it back puts it back', l.parts.every(p => p.visible));
  l.setCoverage(0.5);
  const vis = l.parts.filter(p => p.visible).length;
  ok('half scrubbed is patchy, not transparent', vis > 0 && vis < l.parts.length, `${vis}/${l.parts.length} segments`);
}

// ---- the props
{
  const bk = box(bucket({ radiusM: 0.14, heightM: 0.30 }));
  ok('bucket is bucket sized', near(bk.max.y - bk.min.y, 0.30, 0.03), `${(bk.max.y - bk.min.y).toFixed(3)} m tall`);
  const br = box(brush({ handleM: 0.22 }));
  ok('brush is brush sized', (br.max.y - br.min.y) > 0.20 && (br.max.y - br.min.y) < 0.35, `${(br.max.y - br.min.y).toFixed(3)} m long`);
}

// ---- the wall with its years
{
  const years = [
    { year: 1961, heightMetres: 1.80 }, { year: 1962, heightMetres: 2.05 },
    { year: 1963, heightMetres: 1.95 }, { year: 1964, heightMetres: 2.40 },
  ];
  const w = wallOfYears({ years, lineLengthM: 1.5, wall: { lengthM: 12, heightM: 3.4 } });
  ok('every year gets a line', w.lines.length === 4);
  ok('each line sits at its year height', years.every((y, i) => near(w.lines[i].yMetres, y.heightMetres)));
  const added = w.addLine({ year: 1965, heightMetres: 2.9 });
  ok('a new year can be added later', w.lines.length === 5 && near(added.yMetres, 2.9));
  ok('the highest line is the one that stands above the rest',
     Math.max(...w.lines.map(l => l.yMetres)) === 2.9);
}

// ---- the band the old years became
{
  const band = whitewashBand({ bottomM: 0.2, topM: 2.0, lengthM: 10, faceZ: 0.31 });
  const b = box(band.group);
  ok('band reaches the bottom it was asked for, and runs past it like paint does',
     b.min.y <= 0.2 + 0.02, `${b.min.y.toFixed(3)} m`);
  ok('band ends where it was asked', near(b.max.y, 2.0, 0.06), `${b.max.y.toFixed(3)} m`);
  ok('band sits on the wall face, not inside the stone',
     near(b.max.z, 0.31 + 0.0015 + 0.0005, 0.005), `${b.max.z.toFixed(4)} m`);
  // A band is a wash that covers a wall, not the pile of strokes that made it. These two tests used to
  // count strokes per metre, which measured the thing that was wrong: a band with enough strokes to pass
  // is a band of planks. What matters is how much of the band is paint, and that what is left over is a
  // handful of marks rather than a lattice.
  ok('the band is paint, not strokes: the field covers most of it',
     band.paintFraction() > 0.6, `${(band.paintFraction() * 100).toFixed(0)} % of the band is paint`);
  ok('what survives the wash is a handful of marks, not a pile',
     band.marks.length <= 24, `${band.marks.length} marks over ${(band.topM - band.bottomM).toFixed(2)} m`);
  ok('no surviving mark is longer than a brush can reach',
     Math.max(...band.marks.map(m => m.lengthM)) <= 1.3,
     `longest ${Math.max(...band.marks.map(m => m.lengthM)).toFixed(2)} m`);
  ok('marks in a coat all run the same way, so they cannot cross each other',
     band.coats.every((c, i) => band.marks.filter(m => m.coat === i).every(m => Math.abs(m.angleDeg - c.dir) < 1e-9)),
     `${band.coats.length} coats at ${band.coats.map(c => c.dir.toFixed(1)).join(', ')} deg`);
  ok('each coat sits in front of the one before it, so a later coat covers an earlier one',
     band.coats.every((c, i) => i === 0 || c.z > band.coats[i - 1].z),
     `z ${band.coats.map(c => c.z.toFixed(4)).join(' < ')}`);
  ok('the band is one merged mesh, not thousands of draw calls',
     band.group.children.length === 1 && band.mesh.isMesh, `${band.group.children.length} child`);
}

// ---- the whole record: band, remembered lines, hero
{
  const a = agedWall({ individual: 8, bandTopM: 2.05, bandBottomM: 0.15, lineTopM: 2.90 });
  ok('eight remembered years above the band', a.lines.length === 8, `${a.lines.length} lines`);
  ok('the lowest remembered line clears the band without a gap you could stand in',
     a.heights[0] - a.bandTopM > 0.05 && a.heights[0] - a.bandTopM < 0.12,
     `${(a.heights[0] - a.bandTopM).toFixed(3)} m above the band top`);
  ok('every remembered line has bare stone under it: the gap is at least twice its thickness',
     a.heights.every((h, i) => i === 0 ? (h - a.bandTopM) >= a.lines[0].thicknessM * 2
       : (h - a.heights[i - 1]) >= Math.max(a.lines[i].thicknessM, a.lines[i - 1].thicknessM) * 2),
     `thinnest gap ${Math.min(...a.heights.map((h, i) => i === 0 ? h - a.bandTopM : h - a.heights[i - 1])).toFixed(3)} m against a ${Math.max(...a.lines.map(l => l.thicknessM)).toFixed(3)} m stroke`);
  const spacings = a.heights.slice(1).map((h, i) => h - a.heights[i]);
  // The gaps are bursts, not a rhythm: consecutive years almost touching, then bare wall. An even
  // rhythm between uneven marks reads as a machine's work, so the test asserts the bursts directly
  // and not merely that the old even spacing is gone.
  ok('the years come in bursts: at least two gaps are more than three times another',
     (() => { const lo = Math.min(...spacings), hi = Math.max(...spacings); return hi / lo > 3; })(),
     `${Math.min(...spacings).toFixed(3)} m to ${Math.max(...spacings).toFixed(3)} m`);
  ok('at least three years are painted within a stroke-and-a-half of each other',
     spacings.filter((s) => s < 0.09).length >= 3,
     `${spacings.filter((s) => s < 0.09).length} gaps under 0.09 m of ${spacings.length}`);
  ok('the hero stands above every remembered line',
     a.hero.yMetres > a.heights[a.heights.length - 1], `${a.hero.yMetres} m vs ${a.heights[a.heights.length - 1].toFixed(3)} m`);
  ok('there is bare wall between the hero and the rest', a.heroGapM >= 0.18,
     `${a.heroGapM.toFixed(3)} m of bare wall`);
  ok('the hero is longer than any remembered line',
     a.hero.lengthM > Math.max(...a.lines.map(l => l.lengthM)),
     `${a.hero.lengthM} m vs ${Math.max(...a.lines.map(l => l.lengthM)).toFixed(2)} m`);
  ok('the hero is thicker than any remembered line',
     a.hero.thicknessM > Math.max(...a.lines.map(l => l.thicknessM)),
     `${a.hero.thicknessM} m vs ${Math.max(...a.lines.map(l => l.thicknessM)).toFixed(3)} m`);
  ok('nothing is painted above the coping', Math.max(a.hero.yMetres, ...a.heights) < a.wall.heightMetres,
     `${Math.max(a.hero.yMetres, ...a.heights)} m under a ${a.wall.heightMetres} m wall`);
  const b = agedWall({ individual: 8, bandTopM: 2.05, bandBottomM: 0.15, lineTopM: 2.90 });
  ok('the same seed builds the same wall',
     b.heights.every((h, i) => near(h, a.heights[i], 1e-9)) && b.band.strokeCount === a.band.strokeCount);
}

// ---- the year cuts
{
  const a = agedWall({ individual: 8, bandTopM: 2.05, bandBottomM: 0.15, lineTopM: 2.90 });
  const cuts = a.lines.map((l) => l.cut).concat([a.hero.cut]);
  ok('every remembered year has a cut beside it, and the hero has one',
     cuts.length === 9 && cuts.every((c) => c && c.year),
     `${cuts.filter((c) => c).length} cuts for ${a.lines.length} lines and a hero`);
  ok('each cut carries the year of its own line',
     a.lines.every((l) => l.cut.year === l.year) && a.hero.cut.year === a.hero.year,
     `${a.lines.map((l) => l.cut.year).join(' ')} / ${a.hero.cut.year}`);
  ok('a cut is a cut, not a caption: shorter than half the line it belongs to',
     a.lines.every((l) => l.cut.widthM < l.lengthM * 0.5),
     `widest ${Math.max(...a.lines.map((l) => l.cut.widthM)).toFixed(3)} m against a ${Math.min(...a.lines.map((l) => l.lengthM)).toFixed(2)} m line`);
  // The year belongs to its stroke: painted in the same pigment, on the same surface, worn the same
  // way. A cut floating beside the line is a label, and a label is not two hundred years of paint.
  ok("a cut sits inside its line's own length, not past its end",
     a.lines.every((l) => l.cut.xMetres > l.xMetres && l.cut.xMetres < l.xMetres + l.lengthM),
     `nearest ${Math.min(...a.lines.map((l) => Math.min(l.cut.xMetres - l.xMetres, l.xMetres + l.lengthM - l.cut.xMetres))).toFixed(3)} m inside the end`);
  // CHANGED 20 Dec on the owner's instruction: this used to require the cut to sit inside the stroke's
  // own thickness, so a cut could not wander off its line. On the wall that put the numeral through the
  // paint of the very stroke it dates, which is unreadable. The rule now is the opposite: the cut sits
  // above its line, clear of the paint, and still tied to it - the gap is derived from the line's own
  // thickness, and this asserts both halves. Do not restore the old rule thinking this is a regression.
  ok('a cut sits above its own line, clear of the paint and tied to it',
     a.lines.every((l) => {
       const gap = l.cut.yMetres - l.yMetres;
       return gap > l.thicknessM * 0.5 && gap < l.thicknessM * 0.5 + l.cut.heightM * 1.6;
     }),
     `gaps ${a.lines.map((l) => (l.cut.yMetres - l.yMetres).toFixed(3)).join(' ')} m above strokes of ${a.lines.map((l) => l.thicknessM.toFixed(3)).join(' ')} m`);
  ok('a cut wears with its own line: the more worn the stroke, the more worn the year',
     a.lines.every((l) => l.wear !== undefined && l.cut.wear === l.wear),
     a.lines.map((l) => l.wear.toFixed(2)).join(' '));
  ok('the strokes are not all one thickness: three passes and one pass on the same wall',
     Math.max(...a.lines.map((l) => l.thicknessM)) / Math.min(...a.lines.map((l) => l.thicknessM)) > 1.8,
     `${Math.min(...a.lines.map((l) => l.thicknessM)).toFixed(3)} m to ${Math.max(...a.lines.map((l) => l.thicknessM)).toFixed(3)} m`);
  ok('the hero year is cut larger than the remembered years',
     a.hero.cut.heightM > Math.max(...a.lines.map((l) => l.cut.heightM)),
     `${a.hero.cut.heightM} m vs ${Math.max(...a.lines.map((l) => l.cut.heightM)).toFixed(3)} m`);
  const off = agedWall({ individual: 8, yearCuts: false });
  ok('the cuts can be turned off, so a test or a shot can ask for a bare wall',
     off.lines.every((l) => !l.cut) && !off.hero.cut);
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
