// surfaces.js - the parametric surface-and-prop system for THE TIDE MARK.
//
// One named thing, with its own tests (tools/surfaces_test.mjs), so that the wall, the paint lines
// and the props are parameters rather than bespoke builds. Everything is specified in metres and
// converted once, here: a shot asks for "a line at 2.4 m" and gets a line at 2.4 m.
//
// The unit of this file is the metre. `SCALE` is the only place metres become scene units.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const SCALE = 1.0;            // scene units per metre, for this film's sets
const M = v => v * SCALE;

// ---------------------------------------------------------------- deterministic noise
export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// ---------------------------------------------------------------- the quay wall
//
// A hero surface: stone courses, mortar joints, salt staining and a painted face. It is built in
// metres and it reports its own measurements, so a camera can be placed against it and a test can
// check that what was asked for is what exists.
export function quayWall(opts = {}) {
  const {
    lengthM = 12.0, heightM = 3.4, thicknessM = 0.6,
    courseH = 0.22, stoneMinW = 0.34, stoneMaxW = 0.92, jointM = 0.012,
    seed = 7, stoneColour = 0x9a938a, mortarColour = 0x6f6a62,
  } = opts;

  const r = rng(seed);
  const group = new THREE.Group();
  group.name = 'quayWall';

  const stoneMat = new THREE.MeshStandardMaterial({ color: stoneColour, roughness: 0.94 });
  const mortarMat = new THREE.MeshStandardMaterial({ color: mortarColour, roughness: 0.98 });

  // the body of the wall: the mortar field the stones sit in
  const body = new THREE.Mesh(new THREE.BoxGeometry(M(lengthM), M(heightM), M(thicknessM)), mortarMat);
  body.position.set(0, M(heightM / 2), 0);
  body.castShadow = true; body.receiveShadow = true;
  body.name = 'wallBody';
  group.add(body);

  // courses of stones, each course running bond (offset by half a stone from the one below)
  const stones = [];
  const courses = Math.max(1, Math.round(heightM / courseH));
  const faceZ = M(thicknessM / 2) + 0.001;
  for (let c = 0; c < courses; c++) {
    const y = M((c + 0.5) * courseH);
    let x = -M(lengthM / 2) + (c % 2 ? -M(stoneMaxW) * 0.35 : 0);
    while (x < M(lengthM / 2)) {
      const w = M(stoneMinW + r() * (stoneMaxW - stoneMinW));
      const x0 = Math.max(x, -M(lengthM / 2));
      const x1 = Math.min(x + w, M(lengthM / 2));
      const ww = x1 - x0;
      if (ww > M(0.05)) {
        const shade = 0.86 + r() * 0.28;
        const m = new THREE.Mesh(
          new THREE.BoxGeometry(ww - M(jointM), M(courseH) - M(jointM), M(0.045)),
          new THREE.MeshStandardMaterial({ color: new THREE.Color(stoneColour).multiplyScalar(shade), roughness: 0.95 })
        );
        m.position.set((x0 + x1) / 2, y, faceZ);
        m.castShadow = true; m.receiveShadow = true;
        m.name = `stone_${c}_${stones.length}`;
        group.add(m);
        stones.push({ course: c, x0: x0 / SCALE, x1: x1 / SCALE, yMetres: (c + 0.5) * courseH });
      }
      x += w;
    }
  }

  // salt: pale staining running down from the joints, which is what makes a quay wall read as a
  // quay wall rather than a wall
  const salt = [];
  const saltCount = Math.round(lengthM * 2.2);
  for (let i = 0; i < saltCount; i++) {
    const w = M(0.05 + r() * 0.18), h = M(0.25 + r() * 0.9);
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshStandardMaterial({ color: 0xd8d2c4, transparent: true, opacity: 0.05 + r() * 0.09, roughness: 1, depthWrite: false })
    );
    const x = M((r() - 0.5) * lengthM * 0.98);
    // keep every patch inside the wall: a stain that runs past the coping is a stain on the sky
    const yTop = Math.min(M(heightM) - h / 2, M(heightM) * (0.25 + r() * 0.7));
    m.position.set(x, Math.max(h / 2, yTop), faceZ + 0.0015);
    m.name = 'salt';
    group.add(m);
    salt.push({ xMetres: x / SCALE, hMetres: h / SCALE });
  }

  // the plane a painted line has to sit on: in front of the stones, not in the mortar behind them
  const stoneFaceZ = M(thicknessM / 2) + 0.045 + 0.002;

  return {
    group, stones, salt, stoneFaceZ,
    lengthMetres: lengthM, heightMetres: heightM, thicknessMetres: thicknessM, courseH,
    courses,
    // the wall's own frame: 0 m is the quay surface, heightMetres is the coping
    yOf(metres) { return M(metres); },
    fractionOf(metres) { return metres / heightM; },
    faceZ,
  };
}

// ---------------------------------------------------------------- the paint lines
//
// A line is a height, a year and a coverage. Scrubbing is coverage going down; repainting is a new
// line at a new height. Nothing about a line is bespoke.
export function paintLine(opts = {}) {
  const {
    yMetres = 2.0, year = 1962, thicknessM = 0.022, lengthM = 1.6, xMetres = 0,
    wobbleM = 0.006, seed = 3, colour = 0xf2efe6, faceZ = 0.31,
  } = opts;

  const r = rng(seed);
  const group = new THREE.Group();
  group.name = `paintLine_${year}`;

  // hand-painted: a strip of segments, each nudged in height, so the line is uneven
  const segs = Math.max(6, Math.round(lengthM / 0.09));
  const segW = lengthM / segs;
  const mat = new THREE.MeshStandardMaterial({ color: colour, roughness: 0.9, transparent: true, opacity: 1 });
  const parts = [];
  for (let i = 0; i < segs; i++) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(M(segW * 1.02), M(thicknessM * (0.82 + r() * 0.36))),
      mat
    );
    m.position.set(
      M(xMetres - lengthM / 2 + (i + 0.5) * segW),
      M(yMetres + (r() - 0.5) * 2 * wobbleM),
      M(faceZ) + 0.002
    );
    m.name = `line_${year}_${i}`;
    m.userData.paint = true;
    group.add(m);
    parts.push(m);
  }

  const line = {
    group, parts, material: mat,
    yMetres, year, thicknessM, lengthM,
    coverage: 1,
    // scrubbing: coverage 1 is a fresh line, 0 is a clean wall. Partial coverage thins the paint
    // and breaks it up rather than fading it, because a scrubbed line is patchy, not transparent.
    setCoverage(t) {
      const c = Math.max(0, Math.min(1, t));
      line.coverage = c;
      mat.opacity = 0.25 + 0.75 * c;
      parts.forEach((p, i) => {
        const keep = (i / parts.length) < c + 0.001;
        p.visible = c > 0.001 && (keep || (i % 3 === 0 && c > 0.35));
      });
      return line;
    },
  };
  return line;
}

// ---------------------------------------------------------------- props
export function bucket(opts = {}) {
  const { radiusM = 0.14, heightM = 0.30, colour = 0x7c8388, seed = 5 } = opts;
  const g = new THREE.Group(); g.name = 'bucket';
  const mat = new THREE.MeshStandardMaterial({ color: colour, roughness: 0.6, metalness: 0.35 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(M(radiusM), M(radiusM * 0.86), M(heightM), 16, 1, true), mat);
  body.position.y = M(heightM / 2); body.castShadow = true; g.add(body);
  const bottom = new THREE.Mesh(new THREE.CircleGeometry(M(radiusM * 0.86), 16), mat);
  bottom.rotation.x = -Math.PI / 2; bottom.position.y = M(0.004); g.add(bottom);
  // whitewash in it
  const paint = new THREE.Mesh(new THREE.CircleGeometry(M(radiusM * 0.82), 16),
    new THREE.MeshStandardMaterial({ color: 0xf2efe6, roughness: 0.85 }));
  paint.rotation.x = -Math.PI / 2; paint.position.y = M(heightM * 0.62); g.add(paint);
  // the handle rests flat on the rim: a bucket standing on the quay is not carrying itself, and a
  // raised arc would put the prop's height half again above the bucket it belongs to
  const handle = new THREE.Mesh(new THREE.TorusGeometry(M(radiusM * 0.92), M(0.008), 8, 20), mat);
  handle.rotation.x = Math.PI / 2;
  handle.position.y = M(heightM - 0.012); handle.castShadow = true; g.add(handle);
  g.userData = { radiusM, heightM };
  return g;
}

export function brush(opts = {}) {
  const { handleM = 0.22, headW = 0.11, headD = 0.05, headH = 0.06, seed = 6 } = opts;
  const g = new THREE.Group(); g.name = 'brush';
  const wood = new THREE.MeshStandardMaterial({ color: 0x8a6a44, roughness: 0.85 });
  const bristle = new THREE.MeshStandardMaterial({ color: 0xcfc6ae, roughness: 1 });
  const h = new THREE.Mesh(new THREE.CylinderGeometry(M(0.014), M(0.017), M(handleM), 10), wood);
  h.position.y = M(handleM / 2); h.castShadow = true; g.add(h);
  const head = new THREE.Mesh(new THREE.BoxGeometry(M(headW), M(headH), M(headD)), wood);
  head.position.y = M(0.006); head.castShadow = true; g.add(head);
  const b = new THREE.Mesh(new THREE.BoxGeometry(M(headW * 0.96), M(headH * 0.7), M(headD * 0.96)), bristle);
  b.position.y = M(-headH * 0.42); b.castShadow = true; g.add(b);
  g.userData = { handleM, headW, headD, headH };
  return g;
}

// ---------------------------------------------------------------- the wall with its years
//
// One call builds the hero surface and the record of years painted on it, which is the thing the
// film is about. The heights come in as data so a test can check them and a shot can animate them.
export function wallOfYears(opts = {}) {
  const { years = [], wall: wallOpts = {}, lineLengthM = 1.5, seed = 21 } = opts;
  const wall = quayWall(wallOpts);
  const r = rng(seed);
  const lines = years.map((y, i) => {
    // every year is painted by a different hand on a different day: its own run of wall, its own
    // length, its own small wobble. A wall of identical lines in one column is a barcode.
    const len = y.lengthMetres ?? (lineLengthM * (0.7 + r() * 1.4));
    const room = Math.max(0, wall.lengthMetres / 2 - len / 2 - 0.1);
    const ln = paintLine({
      yMetres: y.heightMetres, year: y.year, lengthM: len,
      xMetres: y.xMetres ?? (r() - 0.5) * 2 * room,
      seed: 11 + i * 7, faceZ: wall.stoneFaceZ / SCALE,
    });
    wall.group.add(ln.group);
    return ln;
  });
  return { wall, lines, addLine(y) { const ln = paintLine({ yMetres: y.heightMetres, year: y.year, lengthM: lineLengthM, seed: 11 + lines.length * 7, faceZ: wall.stoneFaceZ / SCALE }); wall.group.add(ln.group); lines.push(ln); return ln; } };
}

// ---------------------------------------------------------------- the band the old years became
//
// Two hundred years of marks on one wall are not two hundred lines. The ones at the bottom have
// been painted over so many times that they are no longer separate marks: they are one pale band,
// and what survives as a line is the year somebody still remembers. So the wall is built as three
// things in one vertical run, and the change between them is a falloff and not an edge:
//
//   the band   - the oldest years, oversampled until the strokes touch. Solid at the bottom,
//                thinning upward as the years get fewer and the marks stop overlapping.
//   the lines  - the years still remembered, separate strokes whose spacing opens up as they get
//                nearer the top, so the density falls away rather than stopping.
//   the hero   - one line above all of them, longer and heavier, with bare wall under it.
//
// The band is the same primitive as a line. It is what lines become when there are too many of
// them, which is why the join between band and lines is continuous by construction: the lowest
// lines are close enough together to read as the top of the band.
export function whitewashBand(opts = {}) {
  const {
    bottomM = 0.18, topM = 1.62, lengthM = 9.0, xMetres = 0,
    strokes = 64, thicknessM = 0.045, seed = 31, colour = 0xf2efe6, faceZ = 0.31,
  } = opts;

  const r = rng(seed);
  const group = new THREE.Group();
  group.name = 'whitewashBand';
  const mat = new THREE.MeshStandardMaterial({ color: colour, roughness: 0.95, transparent: true, opacity: 0.92, vertexColors: true });
  const quads = [];
  const span = topM - bottomM;

  // y sampling on a ladder whose steps grow geometrically: the base of the band is strokes laid on
  // top of each other until they are solid, and the top of the band is marks with bare stone between
  // them. The change is the whole point - the eye must read receding time, not two different things.
  const N = strokes;
  const profile = i => {
    const u = N <= 1 ? 0 : i / (N - 1);
    const x = Math.max(0, (u - 0.45) / 0.55);
    return 0.008 + 0.10 * Math.pow(x, 1.2);      // solid at the base, opening upward
  };
  let raw = 0;
  for (let i = 0; i < N; i++) raw += profile(i);
  const scale = span / raw;
  const strokeYs = [];
  let yAt = bottomM;
  for (let i = 0; i < N; i++) {
    const step = profile(i) * scale;
    const jitter = (r() - 0.5) * Math.min(step, thicknessM) * 0.5;
    const y = yAt + jitter;
    yAt += step;
    strokeYs.push(y);
    const t = Math.max(0, Math.min(1, (y - bottomM) / span));
    const th = thicknessM * (0.8 + r() * 0.4) * (1.1 - 0.3 * t);
    // each stroke is its own run of wall, broken and uneven; at the top of the band the marks are
    // short, because a mark that survives on its own was never painted over
    const len = lengthM * (0.25 + r() * 0.75) * (1 - 0.5 * t);
    const x = xMetres + (r() - 0.5) * (lengthM - len);
    const segs = Math.max(2, Math.round(len / 0.22));
    const segW = len / segs;
    for (let s = 0; s < segs; s++) {
      quads.push({
        x: x - len / 2 + (s + 0.5) * segW,
        y: y + (r() - 0.5) * th * 0.5,
        w: segW * 1.06,
        h: th * (0.7 + r() * 0.6),
      });
    }
  }

  // the oldest surviving mark is the topmost one: the band's paint reaches its stated top instead of
  // stopping wherever the random sampling happened to end
  {
    const len = lengthM * 0.22;
    const segs = Math.max(2, Math.round(len / 0.22));
    for (let s = 0; s < segs; s++) {
      quads.push({
        x: xMetres - len / 2 + (s + 0.5) * (len / segs),
        y: topM - thicknessM * 0.25,
        w: (len / segs) * 1.06, h: thicknessM * 0.55,
      });
    }
  }

  // one merged geometry: a band of two hundred years is one surface, not two thousand draw calls
  const geos = quads.map(q => {
    const g = new THREE.PlaneGeometry(M(q.w), M(q.h));
    g.translate(M(q.x), M(q.y), M(faceZ) + 0.0015);
    // weathering: each stroke holds its paint differently, so the band is paint and not a slab
    const shade = 0.68 + r() * 0.32;
    const n = g.attributes.position.count;
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { col[i * 3] = shade; col[i * 3 + 1] = shade; col[i * 3 + 2] = shade; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g;
  });
  const merged = mergeGeometries(geos, false);
  geos.forEach(g => g.dispose());
  const mesh = new THREE.Mesh(merged, mat);
  mesh.name = 'whitewashBandMesh';
  mesh.userData.paint = true;
  mesh.userData.band = true;
  group.add(mesh);

  const band = {
    group, mesh, material: mat, quads, strokeYs,
    bottomM, topM, lengthM, xMetres,
    get strokeCount() { return quads.length; },
    // how many strokes cross a given height: the density the eye sees at that line
    coverageAt(yM, toleranceM = 0.012) {
      let n = 0;
      for (const q of quads) if (Math.abs(q.y - yM) <= toleranceM) n++;
      return n;
    },
    // strokes per metre at a height: the density the eye actually sees there
    strokesAt(yM, windowM = 0.1) {
      return strokeYs.filter(y => Math.abs(y - yM) <= windowM / 2).length / windowM;
    },
    setOpacity(o) { mat.opacity = Math.max(0, Math.min(1, o)); return band; },
  };
  return band;
}

// The whole record: the band of forgotten years, the lines of remembered ones, and the hero line.
export function agedWall(opts = {}) {
  const {
    wall: wallOpts = {},
    years = 200,
    individual = 18,
    bandBottomM = 0.18, bandTopM = 1.62,
    lineTopM = 2.86,
    hero = { year: 2019, heightMetres: 3.12, lengthMetres: 5.6, thicknessM: 0.11 },
    lineThicknessM = 0.06, lineLengthM = 1.6,
    seed = 41,
  } = opts;

  const wall = quayWall(wallOpts);
  const faceZ = wall.stoneFaceZ / SCALE;

  const band = whitewashBand({
    bottomM: bandBottomM, topM: bandTopM,
    lengthM: wall.lengthMetres * 0.92, faceZ, seed: seed + 1,
  });
  wall.group.add(band.group);

  // the remembered years climb from just above the band to just under the hero, with the spacing
  // opening up geometrically: the density falls off upward instead of stopping at an edge
  const r = rng(seed + 2);
  const heights = [];
  const total = lineTopM - bandTopM;
  let ratio = 1.0;
  {
    // solve sum(k * r^i) = total for the ratio, given a first gap of ~a third of a stroke
    let lo = 1.0, hi = 1.6;
    const first = lineThicknessM * 0.34;
    const sum = (rt) => (Math.abs(rt - 1) < 1e-6 ? first * individual : first * (Math.pow(rt, individual) - 1) / (rt - 1));
    for (let i = 0; i < 60; i++) {
      const mid = (lo + hi) / 2;
      if (sum(mid) < total) lo = mid; else hi = mid;
    }
    ratio = (lo + hi) / 2;
  }
  let y = bandTopM + lineThicknessM * 0.34;
  for (let i = 0; i < individual; i++) {
    heights.push(y);
    y = y + lineThicknessM * 0.34 * Math.pow(ratio, i + 1);
  }

  const lines = heights.map((yM, i) => {
    const ln = paintLine({
      yMetres: yM, year: hero.year - individual + i,
      thicknessM: lineThicknessM * (0.85 + r() * 0.3),
      lengthM: lineLengthM * (0.8 + r() * 0.5),
      xMetres: (r() - 0.5) * 1.4,
      seed: 71 + i * 5, faceZ,
    });
    wall.group.add(ln.group);
    return ln;
  });

  const heroLine = paintLine({
    yMetres: hero.heightMetres, year: hero.year,
    thicknessM: hero.thicknessM, lengthM: hero.lengthMetres,
    xMetres: hero.xMetres ?? 0, seed: 97, faceZ,
  });
  wall.group.add(heroLine.group);

  return {
    wall, band, lines, hero: heroLine, heights,
    spacingAt(i) { return i < 1 ? heights[0] - bandTopM : heights[i] - heights[i - 1]; },
    get bandTopM() { return bandTopM; },
    get bandBottomM() { return bandBottomM; },
    get heroGapM() { return hero.heightMetres - heights[heights.length - 1]; },
    get years() { return years; },
  };
}
