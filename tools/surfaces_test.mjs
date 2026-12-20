// Tests for the parametric surface-and-prop system. They assert measurements, not shapes: the
// point of the system is that a shot can ask for a wall 12 m long and a line at 2.4 m and get
// exactly that, so every test is a number that has to come back.
import * as THREE from 'three';
import { quayWall, paintLine, bucket, brush, wallOfYears } from '../src_shared/surfaces.js';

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

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
