// surfaces.js - the parametric surface-and-prop system for THE TIDE MARK.
//
// One named thing, with its own tests (tools/surfaces_test.mjs), so that the wall, the paint lines
// and the props are parameters rather than bespoke builds. Everything is specified in metres and
// converted once, here: a shot asks for "a line at 2.4 m" and gets a line at 2.4 m.
//
// The unit of this file is the metre. `SCALE` is the only place metres become scene units.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// instrument switch, read from the page's own query string so a still still comes out of the film's
// renderer: alpha1 forces every paint alpha to 1 and changes nothing else, which separates a rim that
// is drawn by the alpha path from one that is drawn by geometry or shading.
const PAGE_QS = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null;
export const ALPHA1 = !!(PAGE_QS && PAGE_QS.get('alpha1'));
// nobump drops the stones' bump map, to separate a grain the map draws from one the bump draws.
export const NOBUMP = !!(PAGE_QS && PAGE_QS.get('nobump'));

// the water's surface height in the set, shared so the tide mark on the wall cannot drift away from
// the water it is a mark of.
export const WATER_LEVEL_Y = 0.34;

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
// The stone's own surface, as a map: grain, pits, mould in the low spots and broad patches of a
// slightly different tone. One stone stays one tone and is still full. Shared by the wall and by
// every dressed stone on the set, so a ledge block is not a flat colour beside a grained wall.
export function stoneGrain({ N = 512, seed = 90210 } = {}) {
  const c = document.createElement('canvas'); c.width = N; c.height = N;
  const g = c.getContext('2d');
  const img = g.createImageData(N, N);
  let gs = seed;
  const gr = () => ((gs = (gs * 1103515245 + 12345) & 0x7fffffff) >>> 8) / 8388608;
  for (let i = 0; i < N * N; i++) {
    // per-pixel grain, mean 235 of 255 so the map does not move the wall's value
    let v = 235 + (gr() - 0.5) * 96;
    img.data[i * 4] = v; img.data[i * 4 + 1] = v; img.data[i * 4 + 2] = v * 0.995; img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  // pits: small, dark, and clustered where water sits
  for (let i = 0; i < 900; i++) {
    const x = gr() * N, y = gr() * N, rr = 0.7 + gr() * 2.2;
    g.fillStyle = `rgba(104,96,84,${(0.26 + gr() * 0.34).toFixed(2)})`;
    g.beginPath(); g.ellipse(x, y, rr, rr * (0.6 + gr() * 0.8), gr() * 3.14, 0, 6.2832); g.fill();
  }
  // mould and damp in the low spots: soft, green-grey, larger than the grain
  for (let i = 0; i < 46; i++) {
    const x = gr() * N, y = gr() * N, rr = 9 + gr() * 34;
    const grd = g.createRadialGradient(x, y, 0, x, y, rr);
    grd.addColorStop(0, `rgba(96,104,84,${(0.05 + gr() * 0.09).toFixed(3)})`);
    grd.addColorStop(1, 'rgba(96,104,84,0)');
    g.fillStyle = grd; g.beginPath(); g.arc(x, y, rr, 0, 6.2832); g.fill();
  }
  // a second, coarser octave: stone at arm's length is not one size of speckle. Pits gather where the
  // stone is softer, they range over an order of magnitude, and the surface between them holds broad
  // patches of slightly different tone - which is what a photograph of lime on stone shows.
  for (let i = 0; i < 520; i++) {
    const x = gr() * N, y = gr() * N, rr = 5 + gr() * 20;
    const grd = g.createRadialGradient(x, y, 0, x, y, rr);
    const dark = gr() < 0.66;
    grd.addColorStop(0, dark ? `rgba(104,96,82,${(0.30 + gr() * 0.34).toFixed(3)})`
                             : `rgba(255,250,238,${(0.20 + gr() * 0.30).toFixed(3)})`);
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.beginPath(); g.arc(x, y, rr, 0, 6.2832); g.fill();
  }
  for (let i = 0; i < 900; i++) {
    const x = gr() * N, y = gr() * N, rr = 1.5 + gr() * 5;
    g.fillStyle = `rgba(96,88,76,${(0.18 + gr() * 0.34).toFixed(3)})`;
    g.beginPath(); g.ellipse(x, y, rr, rr * (0.5 + gr() * 0.9), gr() * 3.14, 0, 6.2832); g.fill();
  }
  // a few pale crystals in the stone
  for (let i = 0; i < 220; i++) {
    g.fillStyle = `rgba(255,252,244,${(0.06 + gr() * 0.12).toFixed(2)})`;
    g.fillRect(gr() * N, gr() * N, 1 + gr() * 2, 1 + gr() * 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export function quayWall(opts = {}) {
  const {
    lengthM = 12.0, heightM = 3.4, thicknessM = 0.6,
    courseH = 0.22, stoneMinW = 0.34, stoneMaxW = 0.92, jointM = 0.012,
    seed = 7, stoneColour = 0x8b857c, mortarColour = 0x635e57,
  } = opts;

  const r = rng(seed);
  const group = new THREE.Group();
  group.name = 'quayWall';

  // Stone at arm's length is not a flat field: it is grain, pits, mould sitting in the low spots and a
  // surface irregular enough to catch a low light unevenly. All of that lives below a stone's own tone,
  // so it is a map and not a colour: fine enough that a whole stone stays one tone and is still full.
  const grain = typeof document === 'undefined' ? null : stoneGrain({});
  const stoneMat = new THREE.MeshStandardMaterial({ color: stoneColour, roughness: 0.94 });
  const mortarMat = new THREE.MeshStandardMaterial({ color: mortarColour, roughness: 0.98 });

  // the body of the wall: the mortar field the stones sit in
  const body = new THREE.Mesh(new THREE.BoxGeometry(M(lengthM), M(heightM), M(thicknessM)), mortarMat);
  body.position.set(0, M(heightM / 2), 0);
  body.castShadow = true; body.receiveShadow = true;
  body.name = 'wallBody';
  group.add(body);
  // The stones stand 23 mm proud of the body, so a joint used to be a 23 mm deep, 12 mm wide slot and
  // it went black. Mortar in a joint is 3 mm back from the stone face: shallow enough to take the light,
  // and grey rather than a line.
  const mortarMatFace = new THREE.MeshStandardMaterial({ color: new THREE.Color(mortarColour).multiplyScalar(1.18), roughness: 1 });
  if (grain) {
    const mg = grain.clone(); mg.needsUpdate = true; mg.repeat.set(lengthM * 2.2, heightM * 2.2);
    mortarMatFace.map = mg;
    mortarMatFace.bumpMap = mg; mortarMatFace.bumpScale = 0.006;
  }
  const mortarFace = new THREE.Mesh(
    new THREE.PlaneGeometry(M(lengthM), M(heightM)),
    mortarMatFace
  );
  mortarFace.position.set(0, M(heightM / 2), M(thicknessM / 2) + 0.001 + M(0.045) / 2 - 0.003);
  mortarFace.receiveShadow = true;
  mortarFace.name = 'mortarFace';
  group.add(mortarFace);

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
        // Tone across the face is mostly the light's, not the stone's: a wide per-stone spread reads as
        // texture at ten metres and as stacked panels at one, so the random part is small and a slow
        // drift along the wall carries the variation instead.
        const shade = (0.945 + r() * 0.11) * (1 + 0.05 * Math.sin((x0 / SCALE) * 0.55 + c * 0.9));
        // No two stones are the same temperature: the ones that have had the sun are warmer, the wet lower
        // courses and the shaded faces are cooler. A face of one hue is what makes grain look printed on.
        const warm = (r() - 0.5) * 0.12 - 0.05 * (1 - (c + 0.5) / courses);
        const stoneCol = new THREE.Color(stoneColour).multiplyScalar(shade / (grain ? 0.92 : 1));
        stoneCol.r *= 1 + warm; stoneCol.b *= 1 - warm;
        const stoneMatOne = new THREE.MeshStandardMaterial({ color: stoneCol, roughness: 0.95 });
        // one grain tile per stone face, offset per stone so no two stones repeat, and the same tile as
        // bump so the low light breaks across the surface instead of lying on it. Built only where there
        // is a canvas: the tests run in node and must not need one.
        if (grain) {
          const mapOne = grain.clone(); mapOne.needsUpdate = true;
          // A stone face is 0.40 m by 0.22 m and a stone at eight metres is about 60 px tall. One 512 px
          // tile stretched over the whole face is 1.8 to 1 anisotropic in world space, and the mip filter
          // then smears it along the course: that is the banded, veneered grain on every stone in the
          // film. The tile is fixed to a size in METRES instead, the same in both axes, so what the frame
          // cannot resolve averages to the mean instead of to a row of streaks.
          const TILE_M = 0.085;
          mapOne.repeat.set(Math.max(1, ww / TILE_M), Math.max(1, M(courseH) / TILE_M));
          mapOne.offset.set(r(), r());
          stoneMatOne.map = mapOne;
          if (!NOBUMP) { stoneMatOne.bumpMap = mapOne; stoneMatOne.bumpScale = 2.5; }
        }
        // a joint is not one width along a wall, and two runs that meet at a right angle read as a drawn
        // cross: the joint varies stone to stone and each stone sits a fraction off level and off plane
        const jm = jointM * (0.45 + r() * 1.25);
        // a stone that has stood in weather has a worn arris: the corner is still a corner in plan, but
        // the edge is rounded off by two to five millimetres, unevenly, and more on the softer stones and
        // the wet lower courses
        const arris = M(0.002 + r() * 0.002 + 0.0012 * (1 - (c + 0.5) / courses));
        const m = new THREE.Mesh(
          new RoundedBoxGeometry(ww - M(jm), M(courseH) - M(jm) + (r() - 0.5) * M(0.005), M(0.045), 2, arris),
          stoneMatOne
        );
        m.position.set((x0 + x1) / 2 + (r() - 0.5) * M(0.004), y + (r() - 0.5) * M(0.003), faceZ + (r() - 0.5) * 0.0016);
        m.rotation.z = (r() - 0.5) * 0.018;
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
    lengthMetres: lengthM, heightMetres: heightM, thicknessMetres: thicknessM, courseH, stones,
    courses,
    // the wall's own frame: 0 m is the quay surface, heightMetres is the coping
    yOf(metres) { return M(metres); },
    fractionOf(metres) { return metres / heightM; },
    faceZ,
  };
}

// ---------------------------------------------------------------- the brush
//
// A stroke of whitewash is not a rectangle and it is not a stack of rectangles. The brush goes down
// hard, thins as it lifts, drags dry bristles past the body of the mark and leaves an end that is
// not a straight line. So a stroke is a ribbon: a continuous strip whose top and bottom edges are
// smooth functions of the distance along it, laid on the wall at a slightly different angle every
// time, because a hand does not paint level.
//
// Ribbons are returned as geometry data (positions, shade per vertex, indices) so a test can read
// the shape without a renderer, and a shot can merge a thousand of them into one mesh.
export function strokeRibbon(opts = {}) {
  const {
    lengthM = 1.5, thicknessM = 0.05, seed = 3, shade = 1,
    wobbleM = 0.004, angleDeg = null, samples = null, bluntEntry = true,
  } = opts;

  const r = rng(seed);
  const N = samples ?? Math.max(10, Math.min(240, Math.round(lengthM / 0.018)));
  const angle = ((angleDeg ?? (r() - 0.5) * 1.8) * Math.PI) / 180;
  const ca = Math.cos(angle), sa = Math.sin(angle);
  const p1 = r() * 6.283, p2 = r() * 6.283;
  const f1 = 1.1 + r() * 1.8, f2 = 3.5 + r() * 6.0;
  const heaviest = 0.2 + r() * 0.55;
  const shadeStroke = shade * (0.55 + r() * 0.45);

  const positions = [];
  const colours = [];
  const indices = [];
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1);
    const along = -lengthM / 2 + u * lengthM;
    const wob = Math.sin(p1 + u * f1 * Math.PI) * wobbleM + Math.sin(p2 + u * f2 * Math.PI) * wobbleM * 0.3;
    // down hard near `heaviest`, lifting at both ends: the stroke thins where the brush left
    // a brush leaves a blunt, ragged end, not a point: the stroke stops where the brush lifted
    const ends = 0.86 + 0.14 * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, u))), 0.2);
    const body = 0.82 + 0.18 * Math.exp(-Math.pow((u - heaviest) / 0.32, 2));
    // the brush runs out: the last few per cent of a stroke narrows to a feather instead of being cut
    // straight across its width, which at arm's length is the thing that reads as a decal
    // A loaded brush goes down BLUNT - full width within the first couple of per cent - and lifts to a
    // feather at the other end. Tapering both ends is the one shape a loaded brush cannot make, and it
    // was what every stroke on this wall did.
    // blunt, but not cut: a stroke that begins with a full-width straight edge reads as a shape lying
    // on the wall wherever the frame catches its end, so the first 2 % narrows a little
    const entry = bluntEntry ? Math.min(1, 0.55 + 0.45 * (u / 0.02)) : Math.min(1, u / 0.07);
    const tail = 1 - u;
    // the end of a stroke is ragged, not pointed: a brush that lifts leaves a broken edge about a
    // quarter of its width, and a ribbon that narrows to a needle fans its triangles into a dark sliver
    // that reads as a torn shard lying on the wall
    const raggedEnd = tail < 0.12 ? (0.34 + 0.66 * Math.pow(tail / 0.12, 0.6)) * (0.72 + 0.28 * r()) : 1;
    // the brush empties as it goes: a mark is at its fullest where the brush went down and narrows
    // along its length, which is what stops a long stroke reading as a stick of constant width
    const load = 1 - 0.45 * Math.pow(u, 1.3);
    const h = (thicknessM * 0.5) * ends * body * raggedEnd * entry * load
      * (1 + 0.12 * Math.sin(p2 + u * 9.1)) * (0.9 + 0.2 * r());
    const yTop = wob + h, yBot = wob - h;
    // rotate the whole stroke about its own centre: a painted line is never level
    positions.push(along * ca - yTop * sa, along * sa + yTop * ca);
    positions.push(along * ca - yBot * sa, along * sa + yBot * ca);
    // the edge of a wet stroke is thinner than its middle, so it is a little darker there, and the
    // feathered end where the brush ran out holds less paint than the body
    const feathered = u > 0.78 ? 1 - 0.16 * ((u - 0.78) / 0.22) : 1;
    colours.push(shadeStroke * 0.86 * feathered, shadeStroke * 0.86 * feathered, shadeStroke * 0.86 * feathered);
    colours.push(shadeStroke * 1.0 * feathered, shadeStroke * 1.0 * feathered, shadeStroke * 1.0 * feathered);
    if (i > 0) {
      const a = (i - 1) * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  return { positions, colours, indices, shade: shadeStroke, angleDeg: (angle * 180) / Math.PI, samples: N };
}

// The cross-stroke shading lives in a texture, not in the vertex colours, so the mip chain can average
// it away with distance: a stroke has a bead up close and reads as chalk at eight metres, which is what
// paint does and what a baked vertex colour can never do because it does not know where the camera is.
let _strokeProfile = null;
export function strokeProfile() {
  if (_strokeProfile) return _strokeProfile;
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'); c.width = 64; c.height = 8;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 64, 0);
  grad.addColorStop(0.00, '#cfcfcf');
  grad.addColorStop(0.12, '#f2f2f2');
  grad.addColorStop(0.50, '#ffffff');
  grad.addColorStop(0.88, '#f2f2f2');
  grad.addColorStop(1.00, '#cfcfcf');
  g.fillStyle = grad; g.fillRect(0, 0, 64, 8);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  _strokeProfile = t;
  return t;
}

// The boundary between paint and stone is not a cut. Lime thins out over its last few millimetres, it
// is semi-transparent where it is thin, and the stone's own tooth comes through it, so the edge is
// ragged and breaks up along the stroke instead of running true. That ragged edge is what makes paint
// read as soaked into a surface rather than laid on it, and at this shot size it does more work than
// the bead does. The fade is measured in PIXELS, not in stroke widths: a stroke narrower than the fade
// keeps its own coverage, so the edge thins the paint at distance instead of deleting the stroke.
export function limeEdge(mat, { px = 2.5 } = {}) {
  mat.transparent = true;
  mat.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLimePos;\nvarying vec2 vLimeUv;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vLimePos = position;\n  vLimeUv = uv;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vLimePos;
varying vec2 vLimeUv;
float limeHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float limeNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(limeHash(i), limeHash(i + vec2(1.0, 0.0)), f.x),
             mix(limeHash(i + vec2(0.0, 1.0)), limeHash(i + vec2(1.0, 1.0)), f.x), f.y);
}`)
      .replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
  {
    float halfT = 0.5 - abs(vLimeUv.x - 0.5);
    float pxPerT = max(fwidth(vLimeUv.x), 1e-5);
    float halfWidthPx = 0.5 / pxPerT;
    // the stone's tooth is millimetres wide, and at any real camera distance a pixel covers more than
    // one of those cycles: sampled unfiltered it turns the edge into a moire of dark dashes, which is
    // what a barcode along the top of the wall was. So the fine tooth is only used where the frame can
    // resolve it, and averages to its mean where it cannot.
    float fw = max(fwidth(vLimePos.x), fwidth(vLimePos.y));
    float fineVis = 1.0 - smoothstep(0.0004, 0.0012, fw);
    float toothFine = limeNoise(vLimePos.xy * 820.0) * 0.42 + limeNoise(vLimePos.xy * 190.0) * 0.33
      + limeNoise(vLimePos.xy * 55.0) * 0.25;
    float tooth = mix(0.5, toothFine, fineVis);
    float fadePx = ${px.toFixed(2)} * (0.35 + 1.3 * tooth);
    fadePx = min(fadePx, halfWidthPx * 0.6);
    float a = smoothstep(0.0, max(fadePx, 1e-4), halfT / pxPerT);
    a = mix(a, 1.0, clamp(1.0 - halfWidthPx / 1.5, 0.0, 1.0));
    // a brush lifts: the paint thins out at both ends of a stroke instead of stopping in a cut. Without
    // this the crown's cross-section at an end stands as a bright sliver with a dark line under it, which
    // at a metre and a half reads as a torn edge lying on the wall.
    float endFade = smoothstep(0.0, 0.05, vLimeUv.y) * smoothstep(1.0, 0.95, vLimeUv.y);
    // THE SILHOUETTE IS NOT A FADE. Blending a stroke's edge to transparent puts whatever is behind it
    // through the paint, and at a silhouette that reads as a dark rim round the whole stroke: the mark
    // becomes a sticker with an outline. So the edge is a COVERAGE CUT instead, dithered at pixel scale
    // on an R2 sequence: where the stroke is thin the paint is simply not there, and where it is there
    // it is paint. The average coverage is the same; the rim cannot happen, because nothing is blended.
    float cov = a * endFade;
    if (${ALPHA1 ? 'false' : 'true'}) {
      // The cut is made on noise at a scale the frame RESOLVES, not on the stone's fine tooth: the fine
      // tooth is gated off beyond a metre or two, so at eight metres it is a constant and the cut
      // becomes a smooth iso-contour of the coverage ramp, which is the three-pixel feather. 18 mm and
      // 5 mm features are six pixels and two pixels at eight metres, so the edge stays hard and ragged
      // at any distance, and a screen-space dither is not used because that reads as a dotted outline.
      float cutN = limeNoise(vLimePos.xy * 55.0) * 0.62 + limeNoise(vLimePos.xy * 190.0) * 0.38;
      if (cov < cutN) discard;
    }
    // paint over stone is not a flat colour: lime is laid thin enough that the stone's tooth shows
    // through it as a value change, at a scale big enough to survive the distance to the camera
    // the tooth the paint sits on, at two scales: the stone's own grain where the frame can resolve it,
    // and a stone-scale variation that survives any distance, so the field is not one flat colour
    // across a wall of two hundred different stones
    float stoneScale = limeNoise(vLimePos.xy * 1.9) * 0.6 + limeNoise(vLimePos.xy * 4.6) * 0.4;
    // a mid scale that the frame still resolves at eight metres: 18 mm features are about six pixels
    // there, so the stone's tooth shows through the paint film at distance instead of averaging away.
    // Without it the paint is one even tone edge to edge, which is what makes it read as a piece of
    // something lying on the wall rather than lime sunk into it.
    float midTooth = limeNoise(vLimePos.xy * 55.0) * 0.65 + limeNoise(vLimePos.xy * 130.0) * 0.35;
    diffuseColor.rgb *= (0.82 + 0.26 * midTooth) * (0.88 + 0.24 * stoneScale) * (0.94 + 0.12 * tooth);
    // where the paint is thinnest the stone's own surface comes through it. This has to be patches and
    // not a gradient: a gentle variation is invisible in the frame, and a patch of wall where a stone's
    // arris reads through the lime is the thing that stops the field reading as suede.
    float thin = smoothstep(0.52, 0.86, limeNoise(vLimePos.xy * 3.1));
    if (${ALPHA1 ? 'false' : 'true'}) diffuseColor.a *= 1.0 - 0.38 * thin;
  }`);
  };
  mat.customProgramCacheKey = () => 'limeEdge_' + px.toFixed(2) + (ALPHA1 ? '_a1' : '');
  return mat;
}

// a ribbon turned into a mesh on the wall face, one per stroke, so a group of them can be merged.
// The ribbon itself is two edges; the mesh gives it a body. Paint stands a couple of millimetres proud
// in the middle of a stroke and drops to nothing at both edges, so the strip is expanded across its
// width into a shallow crown and the light finds a raised edge instead of a decal. The crown dies at
// the ends, which is what a brush lifting leaves: a feather, not a square stop.
export function ribbonGeometry(ribbon, { xMetres = 0, yMetres = 0, faceZ = 0.31, crownM = 0.0022 } = {}) {
  const n = ribbon.positions.length / 4;      // two edges, two coordinates
  const COLS = 5;
  const CROWN = crownM;                 // metres of paint at the middle of a stroke
  const pos = new Float32Array(n * COLS * 3);
  const col = new Float32Array(n * COLS * 4);
  const uv = new Float32Array(n * COLS * 2);      // rgba: lime soaks into the stone at a stroke's edge
  const idx = [];
  for (let i = 0; i < n; i++) {
    const x0 = ribbon.positions[i * 4], y0 = ribbon.positions[i * 4 + 1];
    const x1 = ribbon.positions[i * 4 + 2], y1 = ribbon.positions[i * 4 + 3];
    const cL = [ribbon.colours[i * 6], ribbon.colours[i * 6 + 1], ribbon.colours[i * 6 + 2]];
    const cR = [ribbon.colours[i * 6 + 3], ribbon.colours[i * 6 + 4], ribbon.colours[i * 6 + 5]];
    const u = i / (n - 1);
    const lift = Math.min(1, Math.min(u, 1 - u) / 0.05);   // the brush lifts over the last few per cent
    for (let k = 0; k < COLS; k++) {
      const t = k / (COLS - 1);
      const v = (i * COLS + k) * 3;
      pos[v] = M(xMetres + x0 + (x1 - x0) * t);
      pos[v + 1] = M(yMetres + y0 + (y1 - y0) * t);
      pos[v + 2] = M(faceZ) + CROWN * (1 - Math.pow(2 * t - 1, 2)) * lift;
      // the cross-stroke profile is in the map now; the vertex colour carries only the stroke's own load
      const shade = 1.0;
      const edge = 1 - Math.abs(2 * t - 1);
      const cv = (i * COLS + k) * 4;
      for (let c = 0; c < 3; c++) col[cv + c] = (cL[c] + (cR[c] - cL[c]) * t) * shade;
      // the edge of a lime stroke is not a cut: it is thinner, soaks into the stone and lets the grain
      // through, which is what stops a stroke reading as a strip of cream laid on the wall
      col[cv + 3] = ALPHA1 ? 1 : 0.58 + 0.42 * Math.pow(edge, 0.5);
      uv[(i * COLS + k) * 2] = t;
      uv[(i * COLS + k) * 2 + 1] = i / (n - 1);
      if (i > 0 && k > 0) {
        const a = ((i - 1) * COLS + (k - 1)) * 1;
        const b = ((i - 1) * COLS + k) * 1;
        const cc = (i * COLS + (k - 1)) * 1;
        const d = (i * COLS + k) * 1;
        idx.push(a, cc, b, b, cc, d);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 4));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// paint is a skin, not a decal: a stroke stands a few millimetres proud of the stone and drops a
// shadow on its lee side. Without it a wall of whitewash reads as a flat wash however bright it is.
export function ribbonShadow(ribbon, { xMetres = 0, yMetres = 0, faceZ = 0.31, dropM = 0.006, shade = 0.34 } = {}) {
  const n = ribbon.positions.length / 4;          // two edges, two coordinates
  const pos = new Float32Array(n * 6);
  const col = new Float32Array(n * 8);
  const idx = [];
  for (let i = 0; i < n; i++) {
    const x = xMetres + ribbon.positions[i * 2];
    const yb = yMetres + ribbon.positions[i * 2 + 1];
    pos[i * 6 + 0] = M(x); pos[i * 6 + 1] = M(yb); pos[i * 6 + 2] = M(faceZ) - 0.0008;
    pos[i * 6 + 3] = M(x); pos[i * 6 + 4] = M(yb - dropM); pos[i * 6 + 5] = M(faceZ) - 0.0008;
    const u = i / (n - 1);
    // the shadow is deepest under the body of the stroke and fades where the paint thins out
    const k = shade * (0.45 + 0.55 * Math.min(1, Math.sin(Math.PI * u) * 2.0));
    for (let v = 0; v < 2; v++) {
      const c0 = (i * 2 + v) * 4;
      col[c0] = k; col[c0 + 1] = k; col[c0 + 2] = k; col[c0 + 3] = 1;
    }
    if (i > 0) {
      const a = (i - 1) * 2;
      idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 4));
  const nrm = new Float32Array(n * 2 * 3);
  for (let i = 0; i < n * 2; i++) nrm[i * 3 + 2] = 1;
  g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  g.setIndex(idx);
  return g;
}

// the bristle streaks a brush drags past the body of a mark
export function bristleRibbons(opts = {}) {
  const { lengthM = 1.5, thicknessM = 0.05, seed = 3, shade = 1, count = 2 } = opts;
  const r = rng(seed + 977);
  const out = [];
  for (let b = 0; b < count; b++) {
    const bl = lengthM * (0.22 + r() * 0.55);
    const bx = -lengthM / 2 + r() * Math.max(0.001, lengthM - bl) + bl / 2;
    const by = (r() - 0.5) * thicknessM * 1.35;
    out.push({
      ribbon: strokeRibbon({
        lengthM: bl, thicknessM: thicknessM * 0.34, seed: seed + 100 + b * 7,
        shade: shade * (0.45 + r() * 0.3), wobbleM: thicknessM * 0.12,
      }),
      xMetres: bx, yMetres: by,
    });
  }
  return out;
}

// ---------------------------------------------------------------- the paint lines
//
// A line is a height, a year and a coverage. Scrubbing is coverage going down; repainting is a new
// line at a new height. Nothing about a line is bespoke.
export function paintLine(opts = {}) {
  const {
    yMetres = 2.0, year = 1962, thicknessM = 0.022, lengthM = 1.6, xMetres = 0,
    wobbleM = 0.006, seed = 3, colour = 0xf7f2e3, faceZ = 0.31, shade = 1,
  } = opts;

  const group = new THREE.Group();
  group.name = `paintLine_${year}`;

  const mat = new THREE.MeshStandardMaterial({
    color: colour, roughness: 0.9, transparent: true, opacity: 1, vertexColors: true,
    side: THREE.DoubleSide,
  });

  const parts = [];
  // A hand reaches about a metre before the brush has to be re-loaded, so a mark longer than that is
  // not one stroke: it is passes with a break between them, each pass a little thinner than the last
  // because the paint is going down on top of paint. One long stroke of constant width is a stick.
  const REACH = 1.1;
  const passes = [];
  {
    const n = Math.max(1, Math.ceil(lengthM / REACH));
    const gap = n > 1 ? Math.min(0.05, lengthM * 0.03) : 0;
    const seg = (lengthM - gap * (n - 1)) / n;
    for (let k = 0; k < n; k++) {
      passes.push({ x: -lengthM / 2 + k * (seg + gap) + seg / 2, len: seg, scale: 1 - 0.10 * k });
    }
  }
  for (const pass of passes) {
    const pSeed = seed + Math.round((pass.x + lengthM) * 997);
    const body = strokeRibbon({ lengthM: pass.len, thicknessM: thicknessM * pass.scale, seed: pSeed, shade, wobbleM });
    const bodyMesh = new THREE.Mesh(
      ribbonGeometry(body, { xMetres: xMetres + pass.x, yMetres, faceZ: faceZ + 0.002 }), mat);
    bodyMesh.name = `line_${year}_body`;
    bodyMesh.userData.paint = true;
    group.add(bodyMesh);
    parts.push(bodyMesh);

    // the paint stands proud of the stone: a shadow on its lee side is what makes it a skin
    const shadowMesh = new THREE.Mesh(
      ribbonShadow(body, { xMetres: xMetres + pass.x, yMetres, faceZ: faceZ + 0.0016, dropM: Math.min(0.0025, Math.max(0.0012, thicknessM * 0.08)), shade: 0.52 }),
      mat);
    shadowMesh.name = `line_${year}_shadow`;
    shadowMesh.userData.paint = true;
    shadowMesh.userData.shadow = true;
    group.add(shadowMesh);

    for (const b of bristleRibbons({ lengthM: pass.len, thicknessM: thicknessM * pass.scale, seed: pSeed, shade, count: 2 })) {
      const m = new THREE.Mesh(
        ribbonGeometry(b.ribbon, { xMetres: xMetres + pass.x + b.xMetres, yMetres: yMetres + b.yMetres, faceZ: faceZ + 0.0022 }), mat);
      m.name = `line_${year}_bristle`;
      m.userData.paint = true;
      group.add(m);
      parts.push(m);
    }

  }

  const line = {
    group, parts, material: mat,
    yMetres, year, thicknessM, lengthM, xMetres,
    coverage: 1,
    // scrubbing: coverage 1 is a fresh line, 0 is a clean wall. Partial coverage thins the paint
    // and breaks it up rather than fading it, because a scrubbed line is patchy, not transparent.
    setCoverage(t) {
      const c = Math.max(0, Math.min(1, t));
      line.coverage = c;
      mat.opacity = 0.3 + 0.7 * c;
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

// ---------------------------------------------------------------- the year cuts
//
// Every remembered year is cut into the stone beside its line: four figures incised with a chisel,
// a dark recess with a lit lip under it. The figures are type, not geometry, so they are drawn into
// a canvas and the plane is sized in metres: the wall sets the size of the cut, not the canvas.
// A year is written with a brush, so it is built as strokes and not set in a typeface. A serif face
// reads as type however ragged its edge is, because the shape is a typeface's shape; a brush numeral
// is one weight, wedge entry, tapered exit, no serif. These are the digits as polylines in a unit box
// - x from 0 to 0.6, y from 0 (top) to 1 (bottom) - and brushStroke() gives each one its weight.
const DIGIT_STROKES = {
  '0': [[[0.30,0.05],[0.10,0.28],[0.10,0.74],[0.30,0.95],[0.50,0.74],[0.50,0.28],[0.30,0.05]]],
  '1': [[[0.16,0.24],[0.34,0.05],[0.34,0.95]]],
  '2': [[[0.09,0.19],[0.22,0.05],[0.42,0.06],[0.51,0.22],[0.45,0.42],[0.09,0.95],[0.53,0.95]]],
  '3': [[[0.09,0.12],[0.30,0.03],[0.49,0.15],[0.44,0.41],[0.24,0.48],[0.46,0.58],[0.50,0.82],[0.32,0.96],[0.09,0.88]]],
  '4': [[[0.41,0.95],[0.41,0.05],[0.07,0.66],[0.55,0.66]]],
  '5': [[[0.50,0.05],[0.15,0.05],[0.12,0.44],[0.32,0.40],[0.50,0.57],[0.46,0.85],[0.26,0.96],[0.08,0.87]]],
  '6': [[[0.45,0.05],[0.20,0.26],[0.11,0.62],[0.20,0.91],[0.39,0.96],[0.50,0.79],[0.43,0.57],[0.23,0.53],[0.11,0.63]]],
  '7': [[[0.07,0.05],[0.53,0.05],[0.25,0.95]]],
  '8': [
    [[0.30,0.04],[0.13,0.16],[0.13,0.34],[0.30,0.45],[0.47,0.34],[0.47,0.16],[0.30,0.04]],
    [[0.30,0.45],[0.11,0.61],[0.11,0.84],[0.30,0.96],[0.49,0.84],[0.49,0.61],[0.30,0.45]],
  ],
  '9': [[[0.49,0.35],[0.30,0.50],[0.12,0.35],[0.16,0.09],[0.37,0.03],[0.51,0.18],[0.46,0.44],[0.33,0.95]]],
};

// one stroke, one brush: the digit's points are control points of a spline, not corners of a polygon,
// and the weight changes along the path - the brush loads through the middle of a stroke, thins where
// it turns hard and lifts at the ends. A genuine reversal stays a corner, because a brush can stop.
function brushStroke(g, pts, w, px, py, unit, jitter) {
  const P = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[Math.min(pts.length - 1, i + 1)];
    const v1x = b[0] - a[0], v1y = b[1] - a[1], v2x = c[0] - b[0], v2y = c[1] - b[1];
    const l1 = Math.hypot(v1x, v1y) || 1, l2 = Math.hypot(v2x, v2y) || 1;
    const cos = (v1x * v2x + v1y * v2y) / (l1 * l2);
    P.push(b);
    if (i > 0 && i < pts.length - 1 && cos < -0.2) P.push(b);   // a reversal is still a corner
  }
  const at = i => P[Math.max(0, Math.min(P.length - 1, i))];
  const S = [];
  for (let i = 0; i < P.length - 1; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    for (let k = 0; k < 8; k++) {
      const t = k / 8, t2 = t * t, t3 = t2 * t;
      S.push([
        0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ]);
    }
  }
  S.push(P[P.length - 1]);
  const L = [], R = [];
  for (let i = 0; i < S.length; i++) {
    const t = i / (S.length - 1);
    const taper = Math.min(1, Math.min(t, 1 - t) / 0.16);
    const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1; dx /= len; dy /= len;
    const nx = -dy, ny = dx;
    let ang = 0;
    if (i > 0 && i < S.length - 1) {
      const p = S[i - 1], q = S[i + 1];
      const ux = S[i][0] - p[0], uy = S[i][1] - p[1], vx = q[0] - S[i][0], vy = q[1] - S[i][1];
      const ul = Math.hypot(ux, uy) || 1, vl = Math.hypot(vx, vy) || 1;
      ang = Math.acos(Math.max(-1, Math.min(1, (ux * vx + uy * vy) / (ul * vl))));
    }
    const load = 1 + 0.16 * Math.sin(t * Math.PI) + 0.07 * Math.sin(t * 8.7 + 1.1);
    const ww = w * (0.32 + 0.68 * taper) * load / (1 + 0.6 * ang) * unit;
    const jx = (jitter(i) - 0.5) * 1.4, jy = (jitter(i + 99) - 0.5) * 1.4;
    const cx = px + S[i][0] * unit + jx, cy = py + S[i][1] * unit + jy;
    L.push([cx + nx * ww / 2, cy + ny * ww / 2]);
    R.push([cx - nx * ww / 2, cy - ny * ww / 2]);
  }
  g.beginPath();
  g.moveTo(L[0][0], L[0][1]);
  for (let i = 1; i < L.length; i++) g.lineTo(L[i][0], L[i][1]);
  for (let i = R.length - 1; i >= 0; i--) g.lineTo(R[i][0], R[i][1]);
  g.closePath();
  g.fill();
}

const cutCache = new Map();
export function yearTexture(year, wear = 0.35) {
  const key = `${year}_${wear.toFixed(2)}`;
  if (cutCache.has(key)) return cutCache.get(key);
  if (typeof document === 'undefined') { cutCache.set(key, null); return null; }
  const c = document.createElement('canvas');
  c.width = 768; c.height = 224;
  const g = c.getContext('2d');
  g.clearRect(0, 0, c.width, c.height);
  let seed = 8811 + year;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) >>> 8) / 8388608;
  const a = Math.max(0.10, 0.96 - 0.85 * wear);
  const txt = String(year);
  const unit = 168;                       // the numeral's height in canvas pixels
  const boxW = 0.60 * unit, gapW = 0.15 * unit;
  const totalW = txt.length * boxW + (txt.length - 1) * gapW;
  const x0 = 384 - totalW / 2;
  const y0 = 112 - unit / 2;
  // the shadow the paint throws on the stone
  g.save();
  g.filter = 'blur(2.5px)';
  g.fillStyle = 'rgba(30,24,18,0.50)';
  for (let i = 0; i < txt.length; i++) {
    for (const st of (DIGIT_STROKES[txt[i]] || [])) brushStroke(g, st, 0.135, x0 + i * (boxW + gapW) + 4, y0 + 5, unit, rnd);
  }
  g.restore();
  // the paint, in the stroke's pigment, one brush
  g.fillStyle = `rgba(233,227,211,${a.toFixed(3)})`;
  // A painted date is one hand on a wall, not a font: each numeral sits at its own height, its own size
  // and its own small tilt, and the row drifts. Four digits set on one baseline at one size is type.
  let drift = 0;
  for (let i = 0; i < txt.length; i++) {
    drift += (rnd() - 0.5) * 0.055 * unit;
    const dy = drift + (rnd() - 0.5) * 0.045 * unit;
    const du = unit * (0.93 + rnd() * 0.14);
    const tilt = (rnd() - 0.5) * 0.05;
    g.save();
    g.translate(x0 + i * (boxW + gapW) + boxW / 2, y0 + dy + du / 2);
    g.rotate(tilt);
    for (const st of (DIGIT_STROKES[txt[i]] || [])) brushStroke(g, st, 0.135, -boxW / 2, -du / 2, du, rnd);
    g.restore();
  }
  // pooling where the brush stopped
  g.fillStyle = `rgba(240,235,220,${(a * 0.8).toFixed(3)})`;
  for (let k = 0; k < 3; k++) {
    g.beginPath();
    g.ellipse(x0 + rnd() * totalW, y0 + rnd() * unit, 2 + rnd() * 4, 1.5 + rnd() * 3, rnd() * 3, 0, Math.PI * 2);
    g.fill();
  }
  // the paint skips: speckle taken out of the figure, more of it the more worn the stroke
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 220 + Math.round(wear * 320); i++) {
    g.fillStyle = `rgba(0,0,0,${(0.15 + rnd() * 0.55).toFixed(2)})`;
    g.fillRect(rnd() * 768, rnd() * 224, 1 + rnd() * 4, 1 + rnd() * 3);
  }
  g.globalCompositeOperation = 'source-over';
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  cutCache.set(key, t);
  return t;
}

export function yearCut({ year = 1962, xMetres = 0, yMetres = 2.0, heightM = 0.055, faceZ = 0.31, wear = 0.35 } = {}) {
  const group = new THREE.Group();
  group.name = `yearCut_${year}`;
  const tex = yearTexture(year, wear);
  if (!tex) return { group, year, heightM, widthM: heightM * (768 / 224), xMetres, yMetres, wear };
  const widthM = heightM * (768 / 224);
  const mat = new THREE.MeshStandardMaterial({
    map: tex, transparent: true, roughness: 0.95, metalness: 0,
    depthWrite: true, polygonOffset: true, polygonOffsetFactor: -3,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(widthM, heightM), mat);
  m.position.set(xMetres, yMetres, faceZ + 0.0014);
  m.name = `yearCut_${year}_face`;
  m.userData.paint = false;
  m.userData.yearCut = year;
  group.add(m);
  return { group, year, heightM, widthM, xMetres, yMetres, wear };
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
    bottomM = 0.0, topM = 1.62, lengthM = 9.0, xMetres = 0,
    marks = 12, thicknessM = 0.045, seed = 31, colour = 0xf7f2e3, faceZ = 0.31,
  } = opts;

  const r = rng(seed);
  const group = new THREE.Group();
  group.name = 'whitewashBand';
  const mat = new THREE.MeshStandardMaterial({
    color: colour, roughness: 0.95, transparent: true, opacity: 0.95, vertexColors: true,
    side: THREE.DoubleSide, map: strokeProfile(),
  });
  limeEdge(mat);
  const span = topM - bottomM;
  const geos = [];

  // THE FIELD. A band is a wash that covers a wall, not the pile of strokes that made it: the years
  // were repainted until nothing of them was left but paint. So the field is the substance of the
  // band - it carries most of the span - and its top edge is where the repainting stopped: ragged, in
  // tongues, with bare stone between them.
  const washShare = opts.washShare ?? 0.86;
  const washTop = bottomM + washShare * span;
  let washArea = 0;
  {
    const segs = Math.max(40, Math.round(lengthM / 0.012));
    const courseHM = opts.courseHM ?? 0.22;
    const jointGap = 0.009, lipGap = 0.024;
    const joints = [];
    for (let y = Math.ceil((bottomM + 0.01) / courseHM) * courseHM; y < washTop - 0.02; y += courseHM) joints.push(y);
    const rows = [{ y: bottomM - 0.06, k: 1.0 }];
    for (const jy of joints) {
      // paint fills a joint: it bridges the groove, so what is left is a soft valley that is darker
      // only where the joint is deep enough to hold shadow - not a ruled line lying across the paint
      rows.push({ y: jy - 0.030, k: 1.0 });    // the stone's arris turning into the gap
      rows.push({ y: jy - 0.015, k: 0.86 });
      rows.push({ y: jy - 0.005, k: 0.55 });   // the gap itself, bridged by paint
      rows.push({ y: jy + 0.005, k: 0.70 });
      rows.push({ y: jy + 0.016, k: 1.05 });   // paint pooled on the stone just above the joint
      rows.push({ y: jy + 0.030, k: 1.0 });
    }
    // the top of the field is not a line: it thins over the last 100 mm, in tongues whose reach varies
    // along the wall, so some places are painted almost to the top and others gave up early
    // the three rows that make the top edge: they follow the height the paint reached at each point
    // along the wall, so the edge wanders and dribbles where a tongue of paint ran higher and came
    // back down, instead of ending in a line across the whole wall
    rows.push({ y: washTop - 0.10, k: 0.98, edge: 0.80, reach: -0.10 });
    rows.push({ y: washTop - 0.05, k: 0.96, edge: 0.50, reach: -0.05 });
    rows.push({ y: washTop - 0.005, k: 0.93, edge: 0.16, reach: -0.005 });
    const positions = [], colours = [], indices = [];
    const shadeBase = 0.78;
    const nr = rows.length;
    const segW = lengthM / segs;
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const x = xMetres - lengthM / 2 + u * lengthM;
      const tooth = 0.945 + r() * 0.11;           // the stone's grain along the wall
      const wander = span * (0.13 * Math.sin(u * 5.7 + 1.1) + 0.07 * Math.sin(u * 12.3 + 3.4) + 0.04 * (r() - 0.5));
      // the tongues are a metre or so wide, so they read as a brush running out of paint rather than as
      // a row of bars: a high frequency here draws a barcode along the top of the wall
      const tongue = 0.55 + 0.45 * Math.sin(u * 2 * Math.PI * lengthM / 1.15 + 1.3);
      let topY = washTop, sumA = 0, prevY = -1e9;
      for (let k = 0; k < nr; k++) {
        const row = rows[k];
        let y = row.y;
        if (row.reach !== undefined) {
          // where the paint stopped, as a height that varies along the wall: the slow wander is the
          // wall being repainted in stages, the tall narrow tongues are places a brush ran high and
          // the paint came back down as a dribble
          const tongueH = 0.26 * Math.pow(Math.max(0, Math.sin(u * 2 * Math.PI * lengthM / 1.55 + 0.9)), 2);
          const reach = Math.min(topM - 0.02, washTop + wander + tongueH);
          y = reach + row.reach;
          if (row.reach === -0.005) topY = y;
        }
        // the rows must never cross: a strip that folds back on itself turns its back faces to the
        // camera, and a back face of the paint is lit from behind, which draws black dashes down the
        // wall wherever the fold is
        y = Math.max(y, prevY + 0.0015);
        prevY = y;
        positions.push(x, y, 0);
        const sh = shadeBase * row.k * tooth * (0.84 + 0.16 * Math.sin(u * 7.3 + 1.7)) * (0.94 + r() * 0.12);
        // the field is thickest at the base, where it was painted over most often, and thins upward
        const h = Math.max(0, Math.min(1, (y - bottomM) / span / washShare));
        let a = 0.94 - 0.42 * Math.pow(h, 1.5);
        if (row.edge !== undefined) a *= row.edge * (0.62 + 0.38 * tongue);
        sumA += a;
        colours.push(sh * 0.9, sh * 0.9, sh * 0.9, a);
      }
      // the paint this segment actually covers: its height times the mean alpha down that column, so a
      // field that is thin at the top counts as the paint it is and not as a solid slab
      if (i < segs) washArea += segW * Math.max(0, topY - (bottomM - 0.06)) * (sumA / nr);
      if (i > 0) {
        for (let k = 0; k < nr - 1; k++) {
          const a = (i - 1) * nr + k, b = i * nr + k;
          indices.push(a, b, a + 1, a + 1, b, b + 1);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(positions.length);
    for (let i = 0; i < positions.length; i += 3) {
      pos[i] = M(positions[i]); pos[i + 1] = M(positions[i + 1]); pos[i + 2] = M(faceZ) + 0.0012;
    }
    const col = new Float32Array(colours.length);
    col.set(colours);
    const nrm = new Float32Array(positions.length);
    for (let i = 2; i < nrm.length; i += 3) nrm[i] = 1;
    // the field samples the middle of the stroke profile: it is a field of paint, not a stroke, so it
    // carries the load and none of the bead
    const uvArr = new Float32Array((positions.length / 3) * 2);
    for (let i = 0; i < positions.length / 3; i++) { uvArr[i * 2] = 0.5; uvArr[i * 2 + 1] = 0.5; }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 4));
    g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
    g.setIndex(indices);
    geos.push(g);
  }

  // THE MARKS. What survives a wash is what the repainting never reached: a few short marks near the
  // top, where the hand stopped, and a handful still showing through the paint lower down. They are
  // laid in COATS, and within a coat every mark runs the same way, so marks in a coat cannot cross each
  // other; a later coat sits in front of the earlier one, so where two coats meet the later one covers
  // it. Layering, not lattice - and no two crowns adding where two marks cross, because they do not.
  const COATS = 4;
  const coatDir = [3.0, -5.0, 13.0, -22.0];
  const perCoat = Math.max(2, Math.round(marks / COATS));
  const coats = [];
  for (let c = 0; c < COATS; c++) {
    coats.push({
      dir: coatDir[c] + (r() - 0.5) * 2.0,
      z: faceZ + 0.0016 + c * 0.0006,
      x0: xMetres - lengthM / 2 + r() * lengthM * 0.35,
      run: lengthM * (0.18 + r() * 0.34),
    });
  }
  const markList = [];
  for (let c = 0; c < COATS; c++) {
    const coat = coats[c];
    const upright = Math.abs(coat.dir) > 60;
    // the oldest surviving marks are the highest, near the band's top; the recent ones sit lower and
    // show through the wash
    const yC = bottomM + span * (0.90 - c * 0.13);
    for (let k = 0; k < perCoat; k++) {
      // a surviving mark is a stroke, not a splinter: it has a body you can see at eight metres and a
      // crown that catches the light, so it reads as a different surface from the wash around it
      const th = thicknessM * (1.8 + r() * 1.0) * (1.15 - 0.35 * (c / COATS));
      const len = upright
        ? Math.min(span * 0.4, 0.35 + r() * 0.4)
        : Math.min(1.3, 0.45 + r() * 0.85);
      const y = Math.max(bottomM + th * 0.6,
        Math.min(topM - th * 0.6 - 0.006, yC + (k - (perCoat - 1) / 2) * (thicknessM * 2.1) + (r() - 0.5) * 0.03));
      const x = coat.x0 + (k + 0.5) * (coat.run / perCoat) + (r() - 0.5) * 0.06;
      // the marks under the wash are older paint and darker than the wash over them; the ones the
      // repainting never reached are the cleanest paint on the wall. Both separate from the field in
      // value, because pale on pale is not a mark, it is a rumour of one.
      const shade = c >= 2 ? 0.56 + r() * 0.12 : 0.94 + r() * 0.14;
      const ribbon = strokeRibbon({
        lengthM: len, thicknessM: th, seed: 500 + c * 97 + k * 13, shade,
        wobbleM: th * 0.16, angleDeg: coat.dir + (r() - 0.5) * 1.5,
      });
      // a mark a few millimetres proud of the wash is a surface, not an object lying on it: the crown
      // stays, the rim that threw a hard shadow along its lower edge does not
      geos.push(ribbonGeometry(ribbon, { xMetres: x, yMetres: y, faceZ: coat.z, crownM: 0.0011 }));
      for (const b of bristleRibbons({ lengthM: len, thicknessM: th, seed: 900 + c * 71 + k * 31, shade, count: len > 0.4 ? 1 : 0 })) {
        // a bristle is a smear of paint, not a ridge: given the same crown as the stroke it stands as
        // tall as it is wide, and at the stroke's end that reads as a bright sliver standing off the wall
        geos.push(ribbonGeometry(b.ribbon, { xMetres: x + b.xMetres, yMetres: y + b.yMetres, faceZ: coat.z + 0.0002, crownM: 0.0004 }));
      }
      markList.push({ lengthM: len, thicknessM: th, angleDeg: coat.dir, coat: c, xMetres: x, yMetres: y, z: coat.z });
    }
  }

  // the joints still read through the paint: a course joint is a recess, and a recess under whitewash
  // is a faint dark line, not a place where the wall stops being a wall
  {
    const jointYs = [];
    const courseHM = opts.courseHM ?? 0.22;
    // only where the paint does not cover the joint: under the field the joint is the field's own
    // valley, and a dark line drawn over it is what made the band read as a panel with seams
    for (let y = Math.ceil((Math.max(bottomM, washTop) + 0.01) / courseHM) * courseHM; y < topM - 0.03; y += courseHM) jointYs.push(y);
    jointYs.forEach((jy, k) => {
      const rib = strokeRibbon({
        lengthM: lengthM * 0.985, thicknessM: 0.018, seed: 3300 + k * 7, shade: 0.30,
        wobbleM: 0.0018, angleDeg: (r() - 0.5) * 0.12,
      });
      geos.push(ribbonGeometry(rib, { xMetres: xMetres, yMetres: jy, faceZ: faceZ + 0.0040 }));
    });
  }

  // the oldest surviving mark is the topmost one: the band's paint reaches its stated top instead of
  // stopping wherever the random sampling happened to end
  {
    const len = Math.min(0.6, lengthM * 0.09);
    const ribbon = strokeRibbon({ lengthM: len, thicknessM: thicknessM * 0.55, seed: 4242, shade: 0.66, wobbleM: thicknessM * 0.1 });
    geos.push(ribbonGeometry(ribbon, { xMetres: xMetres, yMetres: topM - thicknessM * 0.25, faceZ: faceZ + 0.0034 }));
    markList.push({ lengthM: len, thicknessM: thicknessM * 0.55, angleDeg: coats[0].dir, coat: 0, xMetres, yMetres: topM - thicknessM * 0.25, z: faceZ + 0.0034 });
  }

  const merged = mergeGeometries(geos, false);
  geos.forEach(g => g.dispose());
  const mesh = new THREE.Mesh(merged, mat);
  mesh.name = 'whitewashBandMesh';
  mesh.userData.paint = true;
  mesh.userData.band = true;
  group.add(mesh);

  const band = {
    group, mesh, material: mat, marks: markList, coats, washTop,
    bottomM, topM, lengthM, xMetres,
    get strokeCount() { return markList.length; },
    // the fraction of the band's own area that is paint rather than bare stone: the field is the
    // substance of the band, so this is the number that says whether it is a wash or a pile of strokes
    paintFraction() { return Math.max(0, Math.min(1, washArea / (lengthM * span))); },
    setOpacity(o) { mat.opacity = Math.max(0, Math.min(1, o)); return band; },
  };
  return band;
}


// ---------------------------------------------------------------- the wall's weather
// Run-off from lime does not read as a ribbon: a ribbon has an edge, and at eight metres a stroke's
// edge structure shows as steps. Water that has run down a stone is a soft wash, so it is a texture on
// a plane just proud of the stones, not geometry at all.
export function runoffOverlay({ lengthM = 12, baseY = 0.9, heightM = 2.6, streaks = [], faceZ = 0.31,
  seed = 5, tideY = null } = {}) {
  if (typeof document === 'undefined') return null;   // the tests run in node and need no canvas
  const PX = 140;                                   // pixels per metre on the canvas
  const W = Math.min(4096, Math.round(lengthM * PX)), H = Math.round(heightM * PX);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.clearRect(0, 0, W, H);
  const yPx = (yM) => (1 - (yM - baseY) / heightM) * H;
  const xPx = (xM) => ((xM + lengthM / 2) / lengthM) * W;
  let sd = seed * 7919 + 13;
  const rr = () => ((sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (const st of streaks) {
    const x = xPx(st.x);
    const yTop = yPx(st.y), yBot = yPx(st.y - st.len);
    const w = Math.max(2, st.w * PX);
    const grad = g.createLinearGradient(0, yTop, 0, yBot);
    grad.addColorStop(0.00, `rgba(50,40,29,${(st.a).toFixed(3)})`);
    grad.addColorStop(0.45, `rgba(50,40,29,${(st.a * 0.6).toFixed(3)})`);
    grad.addColorStop(1.00, 'rgba(50,40,29,0)');
    g.fillStyle = grad;
    g.fillRect(x - w / 2, yTop, w, yBot - yTop);
    // where a run stops, the water sat and dried: a small darker pool at the bottom of the flow
    g.fillStyle = `rgba(46,36,26,${(st.a * 0.9).toFixed(3)})`;
    g.beginPath();
    g.ellipse(x, yBot, w * (0.55 + rr() * 0.5), w * (0.35 + rr() * 0.4), 0, 0, 6.2832);
    g.fill();
  }

  // THE TIDE MARK. The film is named after it and the wall met the water with nothing happening there.
  // It is the strongest accumulation on the wall: the zone the water wets and dries twice a day is the
  // darkest, its top edge is a clean line where the water stopped, and below it the stone is stained
  // and holds weed and salt.
  if (tideY !== null) {
    const topY = yPx(tideY + 0.30), wetY = yPx(tideY + 0.05), botY = yPx(baseY);
    const tg = g.createLinearGradient(0, topY, 0, botY);
    tg.addColorStop(0.00, 'rgba(46,38,28,0.52)');
    tg.addColorStop(0.35, 'rgba(38,31,23,0.76)');
    tg.addColorStop(0.72, 'rgba(32,26,19,0.90)');
    tg.addColorStop(1.00, 'rgba(28,22,17,0.95)');
    g.fillStyle = tg;
    g.fillRect(0, topY, W, botY - topY);
    // the clean edge at the top of the wet zone, broken by the stones it crosses
    g.fillStyle = 'rgba(24,19,14,0.72)';
    for (let x = 0; x < W; x += 2) {
      const wob = (Math.sin(x * 0.021) * 0.5 + Math.sin(x * 0.0071 + 1.3) * 0.5) * 6;
      g.fillRect(x, topY + wob, 2, 8);
    }
    // weed and salt in the wet zone: irregular, clumped, more of it where the stone is soft
    for (let i = 0; i < 260; i++) {
      const x = rr() * W;
      const y = wetY + rr() * (botY - wetY);
      const r = 1 + rr() * 4.5;
      const green = rr() < 0.45;
      g.fillStyle = green
        ? `rgba(32,40,26,${(0.28 + rr() * 0.42).toFixed(3)})`
        : `rgba(50,40,30,${(0.20 + rr() * 0.36).toFixed(3)})`;
      g.beginPath(); g.ellipse(x, y, r, r * (0.5 + rr()), rr() * 3, 0, 6.2832); g.fill();
    }
  }
  // spatter at the base: everything that comes off a brush ends up in the bottom half metre
  for (let i = 0; i < 420; i++) {
    const x = rr() * W;
    const y = yPx(baseY + Math.pow(rr(), 1.7) * 0.42);
    const r = 0.6 + Math.pow(rr(), 2.0) * 3.4;
    g.fillStyle = `rgba(52,42,30,${(0.10 + rr() * 0.30).toFixed(3)})`;
    g.beginPath(); g.ellipse(x, y, r, r * (0.6 + rr() * 0.8), rr() * 3, 0, 6.2832); g.fill();
  }
  // the corners hold the dirt nothing washes away
  for (const dir of [0, 1]) {
    const cg = g.createLinearGradient(dir ? W : 0, 0, dir ? W * 0.86 : W * 0.14, 0);
    cg.addColorStop(0, 'rgba(36,29,21,0.30)');
    cg.addColorStop(1, 'rgba(36,29,21,0.00)');
    g.fillStyle = cg; g.fillRect(0, 0, W, H);
  }
  g.filter = 'none';

  // one blur over the finished canvas, not a filter per fill: a blur on every one of two thousand
  // fills is what turned a scene build into a minute of canvas work
  const soft = document.createElement('canvas'); soft.width = W; soft.height = H;
  const sg = soft.getContext('2d');
  sg.filter = 'blur(1.6px)';
  sg.drawImage(c, 0, 0);
  const t = new THREE.CanvasTexture(soft);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(M(lengthM), M(heightM)),
    new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 1, depthWrite: false,
      color: 0xffffff, opacity: 1.0 })
  );
  mesh.position.set(0, M(baseY + heightM / 2), M(faceZ) + 0.013);
  mesh.name = 'runoffOverlay';
  mesh.renderOrder = 3;
  mesh.userData.weather = true;
  return mesh;
}


// A ledge projects, so what reaches the wall under it comes off its lip at a few irregular points and
// not as a continuation of the streaks above, and the joint where it meets the wall collects everything
// that falls on its top. It is a separate overlay because it is a separate object: the wall-wide
// run-off does not know where the ledge is, and guessing its extent is how a drip ends up in mid-air.
// A dressed stone face has its mottle at three scales, not one. One frequency distributed evenly is what
// makes a leopard: patches a fifth of the face across that shift the whole block's tone, patches a tenth
// that read as mineral staining, and the stone's own fine tooth on top. The patches have irregular
// outlines and cluster, and there is clean stone between them - a stone's mottle is not a scatter.
export function ledgeFaceGrain(stoneCanvas, { wM = 0.42, hM = 0.17, seed = 31 } = {}) {
  if (typeof document === 'undefined' || !stoneCanvas) return null;
  const PX = 820;
  const W = Math.max(64, Math.round(wM * PX)), H = Math.max(48, Math.round(hM * PX));
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  let sd = seed * 4409 + 11;
  const rr = () => ((sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296);
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);

  // the stone's own tooth, tiled so its grain stays millimetres rather than stretching to the face
  const tile = 96;
  for (let y = 0; y < H; y += tile) for (let x = 0; x < W; x += tile) {
    g.globalAlpha = 0.16 + rr() * 0.06;
    g.drawImage(stoneCanvas, x, y, tile, tile);
  }
  g.globalAlpha = 1;

  const blob = (cx, cy, rad, tone, a) => {
    // irregular outline: a closed path of varying radius rather than a circle
    g.beginPath();
    const n = 14;
    for (let i = 0; i <= n; i++) {
      const th = (i / n) * 6.2832;
      const k = 0.62 + 0.38 * (0.5 + 0.5 * Math.sin(th * 3.1 + rad) * Math.sin(th * 1.7 + 0.9));
      const x = cx + Math.cos(th) * rad * k, y = cy + Math.sin(th) * rad * k * 0.8;
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.closePath();
    const grd = g.createRadialGradient(cx, cy, 0, cx, cy, rad);
    grd.addColorStop(0.00, `rgba(${tone},${a})`);
    grd.addColorStop(0.70, `rgba(${tone},${(a * 0.65).toFixed(3)})`);
    grd.addColorStop(1.00, `rgba(${tone},0)`);
    g.fillStyle = grd; g.fill();
  };

  // scale one: a few patches a fifth of the face across, shifting the block's tone in that area only
  const big = 2 + Math.floor(rr() * 3);
  for (let i = 0; i < big; i++) {
    const cx = (0.15 + rr() * 0.7) * W, cy = (0.2 + rr() * 0.6) * H;
    const rad = (0.09 + rr() * 0.06) * W;
    blob(cx, cy, rad, rr() < 0.5 ? '92,84,68' : '196,186,166', 0.16 + rr() * 0.12);
  }
  // scale two: mineral staining, clustered in twos and threes rather than scattered
  let clusters = 4 + Math.floor(rr() * 3);
  while (clusters-- > 0) {
    const cx = rr() * W, cy = rr() * H, n = 2 + Math.floor(rr() * 2);
    for (let k = 0; k < n; k++) {
      // staining is a wash, not flecks: wider and weaker, so at a metre and a half it reads as a patch
      // of mineral in the stone rather than as speckle on it
      blob(cx + (rr() - 0.5) * 0.09 * W, cy + (rr() - 0.5) * 0.12 * H,
        (0.045 + rr() * 0.045) * W, rr() < 0.6 ? '120,86,54' : '86,80,66', 0.05 + rr() * 0.07);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

// The ledge's top surface is the one place on this wall where things collect instead of washing off.
// Two hundred years of rain off the wall above has carried silt down onto it, and the water then runs
// off the front lip, so the silt is a WEDGE in section: deepest against the wall, thinning toward the
// lip. It is interrupted, because the stones above shed water in streams that cut tongues through it,
// and it is darker and wetter than the stone under it, with its own grain and a few things growing in
// it at irregular intervals. A uniform dark wash on this surface is the failure mode: it reads as a
// shadow, not as silt, and it leaves the seam as even as it was.
export function ledgeTopSilt({ x0 = 0.18, x1 = 1.30, zWall = 0.347, zLip = 0.747, topY = 0.88, seed = 17, heavyAt = [] } = {}) {
  if (typeof document === 'undefined') return null;
  const spanM = x1 - x0, depthM = zLip - zWall;
  const PX = 460;
  const W = Math.max(64, Math.round(spanM * PX)), H = Math.max(48, Math.round(depthM * PX));
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  let sd = seed * 7919 + 13;
  const rr = () => ((sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296);
  // canvas row 0 is the wall side, row H the lip
  const zPx = (m) => (m / depthM) * H;

  // the wedge: deepest against the wall, thinning toward the lip, and never reaching the lip
  const wg = g.createLinearGradient(0, 0, 0, H);
  wg.addColorStop(0.00, 'rgba(40,32,23,0.50)');
  wg.addColorStop(0.22, 'rgba(44,35,25,0.45)');
  wg.addColorStop(0.52, 'rgba(46,37,27,0.40)');
  wg.addColorStop(0.78, 'rgba(50,40,30,0.20)');
  wg.addColorStop(1.00, 'rgba(52,42,31,0.04)');
  g.fillStyle = wg; g.fillRect(0, 0, W, H);

  // where the edge above is most broken, the stone that came off it is lying here: the silt is deeper
  // under every bite, which is what ties the two surfaces together instead of leaving a texture behind
  // a broken edge
  for (const bx of heavyAt) {
    const px = (bx - x0) * PX;
    const rad = (0.05 + rr() * 0.10) * PX;
    const grd = g.createRadialGradient(px, 0, 0, px, 0, rad);
    grd.addColorStop(0.00, 'rgba(32,25,18,0.42)');
    grd.addColorStop(0.55, 'rgba(34,27,20,0.30)');
    grd.addColorStop(1.00, 'rgba(36,29,21,0.00)');
    g.fillStyle = grd;
    g.fillRect(px - rad, 0, rad * 2, zPx(depthM * (0.45 + rr() * 0.5)));
  }

  // the inner boundary of the silt wanders: it is not a straight edge at a constant depth, it is the
  // line where the last wash of water stopped, so its depth varies smoothly along the wall
  g.globalCompositeOperation = 'destination-out';
  {
    let h1 = 0.37, h2 = 0.71, h3 = 0.93;
    const hash = (n) => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); };
    for (let x = 0; x < W; x++) {
      const u = x / W;
      const n = 0.5 * Math.sin(u * 9.1 + 1.3) + 0.3 * Math.sin(u * 23.7 + 0.4) + 0.2 * hash(Math.floor(x / 9));
      const d = depthM * (0.26 + 0.30 * (n * 0.5 + 0.5));
      g.fillStyle = `rgba(0,0,0,${(0.30 + 0.25 * hash(x)).toFixed(3)})`;
      g.fillRect(x, zPx(d), 1, H - zPx(d));
    }
  }
  g.globalCompositeOperation = 'source-over';

  // its own grain: fine grit and a few brighter silt grains, denser where the silt is deep
  for (let i = 0; i < 1500; i++) {
    const y = Math.pow(rr(), 1.7) * H;
    const x = rr() * W;
    const r = 0.5 + rr() * 1.2;
    const dark = rr() < 0.72;
    g.fillStyle = dark
      ? `rgba(${26 + rr() * 14 | 0},${21 + rr() * 11 | 0},${16 + rr() * 9 | 0},${(0.06 + rr() * 0.14).toFixed(3)})`
      : `rgba(${96 + rr() * 40 | 0},${84 + rr() * 34 | 0},${64 + rr() * 26 | 0},${(0.05 + rr() * 0.14).toFixed(3)})`;
    g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill();
  }

  // a few things growing in it, at irregular intervals, small and clumped: never a fringe
  let cx = rr() * 0.10;
  while (cx < spanM) {
    const n = 1 + (rr() < 0.5 ? 1 : 0) + (rr() < 0.25 ? 1 : 0);
    for (let k = 0; k < n; k++) {
      const px = (cx + (rr() - 0.5) * 0.045) * PX;
      const py = Math.pow(rr(), 1.6) * zPx(depthM * 0.42);
      const rad = (0.004 + rr() * 0.013) * PX;
      const green = rr() < 0.6;
      g.fillStyle = green
        ? `rgba(${34 + rr() * 16 | 0},${42 + rr() * 18 | 0},${26 + rr() * 12 | 0},${(0.55 + rr() * 0.35).toFixed(3)})`
        : `rgba(${52 + rr() * 16 | 0},${44 + rr() * 14 | 0},${30 + rr() * 12 | 0},${(0.45 + rr() * 0.3).toFixed(3)})`;
      g.beginPath(); g.ellipse(px, py, rad * (0.7 + rr() * 0.8), rad, rr() * 3.14, 0, 6.2832); g.fill();
    }
    cx += 0.16 + Math.pow(rr(), 1.3) * 0.42;
  }

  // the tongues: water off the stones above cuts channels through the silt toward the lip. They are
  // irregular in width and reach, they converge, and they are what makes the seam's edge break up.
  g.globalCompositeOperation = 'destination-out';
  let tx = -0.04 + rr() * 0.08;
  while (tx < spanM + 0.04) {
    // tongue widths vary the way the bites do: mostly narrow, a long tail, and a couple wide enough to
    // cut the deposit back to the stone. Even widths were leaving tails that clustered at one length.
    const wr = rr();
    const w = 0.008 + Math.pow(wr, 2.1) * 0.165;
    const reach = depthM * (0.30 + Math.pow(rr(), 0.8) * 0.78);
    const drift = (rr() - 0.5) * 0.10;
    const strength = rr() < 0.28 ? 1.0 : 0.45 + rr() * 0.40;
    const grd = g.createLinearGradient(0, 0, 0, zPx(reach));
    grd.addColorStop(0.00, `rgba(0,0,0,${strength.toFixed(3)})`);
    grd.addColorStop(0.45, `rgba(0,0,0,${strength.toFixed(3)})`);
    grd.addColorStop(1.00, 'rgba(0,0,0,0)');
    g.fillStyle = grd;
    g.beginPath();
    g.moveTo((tx - w / 2) * PX, 0);
    g.lineTo((tx + w / 2) * PX, 0);
    g.lineTo((tx + drift + w * 0.35) * PX, zPx(reach));
    g.lineTo((tx + drift - w * 0.35) * PX, zPx(reach));
    g.closePath(); g.fill();
    if (rr() < 0.3) {
      const w2 = w * (0.35 + rr() * 0.4), off = (rr() - 0.5) * 0.05;
      g.fillRect((tx + off - w2 / 2) * PX, 0, w2 * PX, zPx(reach * (0.5 + rr() * 0.4)));
    }
    tx += 0.030 + Math.pow(rr(), 1.25) * 0.16;
  }
  // and the depth of the silt itself varies along the wall: some bays collect, some are scoured bare,
  // which is what breaks the seam into a line of unequal darkness instead of a drawn stripe
  let bx = -0.06;
  while (bx < spanM + 0.06) {
    const w = 0.03 + Math.pow(rr(), 1.4) * 0.13;
    const strength = 0.20 + rr() * 0.35;
    const grd = g.createLinearGradient((bx) * PX, 0, (bx + w) * PX, 0);
    grd.addColorStop(0.00, 'rgba(0,0,0,0)');
    grd.addColorStop(0.50, `rgba(0,0,0,${strength.toFixed(3)})`);
    grd.addColorStop(1.00, 'rgba(0,0,0,0)');
    g.fillStyle = grd;
    g.fillRect(bx * PX, 0, w * PX, zPx(depthM * (0.55 + rr() * 0.45)));
    bx += 0.12 + Math.pow(rr(), 1.2) * 0.26;
  }
  g.globalCompositeOperation = 'source-over';

  const soft = document.createElement('canvas'); soft.width = W; soft.height = H;
  const sg = soft.getContext('2d'); sg.filter = 'blur(0.9px)'; sg.drawImage(c, 0, 0);
  const t = new THREE.CanvasTexture(soft);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(M(spanM), M(depthM)),
    new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.30, side: THREE.DoubleSide,
      roughness: 0.62, metalness: 0.0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(M((x0 + x1) / 2), M(topY) + 0.0015, M((zWall + zLip) / 2));
  mesh.receiveShadow = true;
  mesh.name = 'ledgeTopSilt';
  return mesh;
}

export function ledgeWeather({ x0 = 0, x1 = 1, lipY = 0.71, faceZ = 0.31, seed = 3 } = {}) {
  if (typeof document === 'undefined') return null;
  const spanM = x1 - x0, heightM = 0.85;
  const PX = 260;
  const W = Math.max(64, Math.round(spanM * PX)), H = Math.round(heightM * PX);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  let sd = seed * 6151 + 7;
  const rr = () => ((sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296);
  const yPx = (y) => (1 - (y - (lipY - heightM)) / heightM) * H;

  // the joint under the lip: dirt collects on the projection's top and washes down the joint
  const jointTop = yPx(lipY + 0.012), jointBot = yPx(lipY - 0.045);
  const jg = g.createLinearGradient(0, jointTop, 0, jointBot);
  jg.addColorStop(0.00, 'rgba(40,32,23,0.62)');
  jg.addColorStop(0.55, 'rgba(44,35,25,0.34)');
  jg.addColorStop(1.00, 'rgba(44,35,25,0.00)');
  g.fillStyle = jg; g.fillRect(0, jointTop, W, jointBot - jointTop);

  // the drips: irregular spacing, irregular length, some in pairs
  let x = 0.02 + rr() * 0.05;
  while (x < spanM - 0.02) {
    const len = 0.10 + Math.pow(rr(), 1.5) * 0.62;
    const w = 0.010 + Math.pow(rr(), 1.8) * 0.055;
    const a = 0.18 + rr() * 0.34;
    const px = x * PX, top = yPx(lipY - 0.01), bot = yPx(lipY - 0.01 - len);
    const dg = g.createLinearGradient(0, top, 0, bot);
    dg.addColorStop(0.00, `rgba(48,38,27,${a.toFixed(3)})`);
    dg.addColorStop(0.5, `rgba(48,38,27,${(a * 0.55).toFixed(3)})`);
    dg.addColorStop(1.00, 'rgba(48,38,27,0)');
    g.fillStyle = dg;
    g.fillRect(px - (w * PX) / 2, top, Math.max(2, w * PX), bot - top);
    if (rr() < 0.35) {
      const px2 = px + (0.008 + rr() * 0.02) * PX;
      const len2 = len * (0.4 + rr() * 0.5);
      g.fillStyle = `rgba(48,38,27,${(a * 0.7).toFixed(3)})`;
      g.fillRect(px2, top, Math.max(2, w * PX * 0.7), yPx(lipY - 0.01 - len2) - top);
    }
    x += 0.045 + Math.pow(rr(), 1.3) * 0.22;
  }
  const soft = document.createElement('canvas'); soft.width = W; soft.height = H;
  const sg = soft.getContext('2d'); sg.filter = 'blur(1.5px)'; sg.drawImage(c, 0, 0);
  const t = new THREE.CanvasTexture(soft);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(M(spanM), M(heightM)),
    new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 1, depthWrite: false,
      color: 0xffffff, opacity: 0.92 })
  );
  mesh.position.set(M((x0 + x1) / 2), M(lipY - heightM / 2), M(faceZ) + 0.014);
  mesh.name = 'ledgeWeather';
  mesh.renderOrder = 3;
  mesh.userData.weather = true;
  return mesh;
}

// The whole record: the band of forgotten years, the lines of remembered ones, and the hero line.
export function agedWall(opts = {}) {
  const {
    wall: wallOpts = {},
    years = 200,
    individual = 8,
    bandBottomM = 0.0, bandTopM = 1.62,
    lineTopM = 2.86,
    hero = { year: 2019, heightMetres: 3.12, lengthMetres: 5.6, thicknessM: 0.11 },
    lineThicknessM = 0.032, lineLengthM = 1.6, firstGapM = null,
    yearCuts = true, cutHeightM = null,
    seed = 41,
  } = opts;

  const wall = quayWall(wallOpts);
  const faceZ = wall.stoneFaceZ / SCALE;

  const band = whitewashBand({
    bottomM: bandBottomM, topM: bandTopM,
    lengthM: wall.lengthMetres * 0.92, faceZ, seed: seed + 1,
    courseHM: wall.courseH,
  });
  wall.group.add(band.group);

  // the remembered years climb from just above the band to just under the hero. The gap between them
  // is never less than twice a stroke's thickness: a line as thick as its own spacing is not a line,
  // it is a second band. The strokes' thicknesses are decided before the spacing for that reason.
  const r = rng(seed + 2);
  const passesArr = Array.from({ length: individual }, () => 0.55 + r() * 1.10);
  const total = lineTopM - bandTopM;
  // Two hundred years of paint is not one line a year: it is bursts. Someone repaints three years
  // running and then nothing for six. So the gaps come from a pattern of bursts - consecutive years
  // almost touching, then a stretch of bare wall - and not from a geometric progression, which is
  // even, and an even rhythm between uneven marks is the clearest tell that a machine placed them.
  // The pattern is in units of a base gap, so the wall's own span sets the scale.
  const burstPattern = [1.0, 1.0, 3.6, 1.0, 1.0, 1.0, 3.2];
  const unitSum = 1.0 + burstPattern.reduce((a, b) => a + b, 0);   // the first gap is a unit too
  const baseGap = total / unitSum;
  // the thickest stroke still has to leave bare stone between it and its neighbour
  const thickScale2 = Math.min(1.0, baseGap / (2 * lineThicknessM * 1.65));
  let thickScale = thickScale2;
  const heights = [];
  {
    let y = bandTopM;
    for (let i = 0; i < individual; i++) {
      y += baseGap * (i === 0 ? 1.0 : burstPattern[(i - 1) % burstPattern.length]);
      heights.push(y);
    }
  }
  const lines = heights.map((yM, i) => {
    const worn = 0.25 + r() * 0.7;                 // how far gone this stroke is
    const passes = passesArr[i] * thickScale;      // one coat or three, thinned to fit the wall
    const ln = paintLine({
      yMetres: yM, year: hero.year - individual + i,
      thicknessM: lineThicknessM * passes,
      lengthM: lineLengthM * (0.5 + r() * 0.95),
      xMetres: (r() - 0.5) * 1.4,
      shade: 1.15 - worn * 0.85,
      seed: 71 + i * 5, faceZ,
    });
    wall.group.add(ln.group);
    if (yearCuts) {
      // the year is in the stroke's own paint: inside its length, on its own height, same wear
      // the year is the stroke's own mark: a thin, worn stroke carries a small year that is barely
      // there, and a three-coat stroke carries one you can read. The numeral is never much taller
      // than the paint it belongs to.
      const cutH = cutHeightM ?? Math.max(0.030, lineThicknessM * passes * 1.55);
      // a year is painted on a stone, not across a joint: the cut goes in the middle of the stone it
      // lands on across the wall, so no vertical joint runs through a numeral. Its height stays with its
      // own line - a year belongs to its stroke - which is what the height test holds.
      const wantX = ln.xMetres + ln.lengthM * (0.45 + r() * 0.25);
      // The year sits above its own stroke and clear of the paint, not through it. The old rule kept the
      // cut inside the stroke's thickness so it could not wander off its line; that produced a numeral
      // painted across the line it dates, which is unreadable, and an unreadable year is worse than a
      // year that stands a few centimetres above its stroke. The cut is still tied to the line: it is
      // placed from the line's own height and thickness, and the test below holds the gap.
      const wantY = yM + (lineThicknessM * passes) * 0.5 + cutH * 0.75;
      let onStone = null, bestD = 1e9;
      for (const st of (wall.stones || [])) {
        const d = Math.abs((st.x0 + st.x1) / 2 - wantX) + Math.abs(st.yMetres - wantY) * 0.6;
        if (d < bestD) { bestD = d; onStone = st; }
      }
      const cut = yearCut({
        year: ln.year,
        xMetres: onStone ? (onStone.x0 + onStone.x1) / 2 : wantX,
        yMetres: wantY,
        heightM: cutH, faceZ, wear: worn,
      });
      ln.cut = cut;
      ln.wear = worn;
      wall.group.add(cut.group);
    }
    return ln;
  });

  const heroLine = paintLine({
    yMetres: hero.heightMetres, year: hero.year,
    thicknessM: hero.thicknessM, lengthM: hero.lengthMetres,
    xMetres: hero.xMetres ?? 0, seed: 97, faceZ,
  });
  wall.group.add(heroLine.group);
  if (yearCuts) {
    const cutH = cutHeightM ? cutHeightM * 1.8 : 0.125;
    heroLine.cut = yearCut({
      year: hero.year,
      xMetres: (hero.xMetres ?? 0) + hero.lengthMetres * 0.60,
      yMetres: hero.heightMetres + cutH * 0.12,
      heightM: cutH, faceZ, wear: 0.10,
    });
    wall.group.add(heroLine.cut.group);
  }

  // what two hundred years of rain leaves running down the wall under the paint: not a comb. Streaks
  // differ in width, in how far they run and in how dark they are; some of them converge lower down;
  // and each one stops where the water paused and dried.
  const runoffStreaks = [];
  {
    const wr = rng(seed + 11);
    const run = (x, y, wScale = 1) => runoffStreaks.push({
      x, y,
      len: 0.10 + Math.pow(wr(), 1.6) * 1.30,
      w: (0.010 + Math.pow(wr(), 2.0) * 0.075) * wScale,
      a: 0.16 + wr() * 0.40,
    });
    for (const ln of lines) {
      const n = 3 + Math.floor(wr() * 5);
      for (let i = 0; i < n; i++) run(ln.xMetres + (wr() - 0.5) * ln.lengthM, ln.yMetres - ln.thicknessM * 0.5);
      // two of them meet and go on as one, lower down and wider
      for (let i = 0; i < 2; i++) {
        const x0 = ln.xMetres + (wr() - 0.5) * ln.lengthM;
        runoffStreaks.push({ x: x0 + (wr() - 0.5) * 0.05, y: ln.yMetres - ln.thicknessM * 0.5 - 0.10 - wr() * 0.25,
          len: 0.18 + wr() * 0.55, w: 0.03 + wr() * 0.06, a: 0.24 + wr() * 0.30 });
      }
    }
    for (const mk of band.marks) run(mk.xMetres + (wr() - 0.5) * 0.05, mk.yMetres - mk.thicknessM * 0.5);
  }
  const runoff = runoffOverlay({
    lengthM: wall.lengthMetres, baseY: 0.30, heightM: 3.35, faceZ, streaks: runoffStreaks, seed,
    tideY: WATER_LEVEL_Y,
  });
  if (runoff) wall.group.add(runoff);
  return {
    wall, band, lines, hero: heroLine, heights,
    spacingAt(i) { return i < 1 ? heights[0] - bandTopM : heights[i] - heights[i - 1]; },
    get bandTopM() { return bandTopM; },
    get bandBottomM() { return bandBottomM; },
    get heroGapM() { return hero.heightMetres - heights[heights.length - 1]; },
    get years() { return years; },
  };
}
