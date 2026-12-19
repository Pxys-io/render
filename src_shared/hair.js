// ================================================================ HAIR LIBRARY
// A style is pure data: a named list of slabs. Nothing inside a style is
// random, so applyHair(head, styleId, seed) returns the same head forever.
// Each slab: t = box | sphere | cyl, p = position, s = size, r = rotation,
// tone = index into the style's palette, taper = scale of the far end.
//
// Consumed by every film. Add a style by adding data, not geometry.

export const HAIR_PALETTE = [
  0x241a14,  // near black
  0x3a2418,  // dark brown
  0x5a3a22,  // warm brown
  0x8a6a44,  // ash brown
  0xb9a487,  // blond
  0x9a2a1e,  // auburn
  0x6b6b6b   // grey
];

// tone indices refer to the four tones chosen for that style
export const HAIR_STYLES = {
  bald: { tones: [0,1,1,2], slabs: [] },

  crop: {
    tones: [0,1,1,2],
    slabs: [
      { t:'box', p:[0,0.46,0.00], s:[1.08,0.20,1.08], tone:0 },
      { t:'box', p:[0,0.34,0.34], s:[1.02,0.14,0.40], r:[-0.12,0,0], tone:1 },
      { t:'box', p:[0,0.30,-0.34], s:[1.06,0.26,0.44], tone:2 },
      { t:'box', p:[0,0.16,-0.48], s:[1.00,0.22,0.12], tone:0 },
      { t:'box', p:[0.40,0.30,-0.06], s:[0.12,0.20,0.34], tone:1 },
      { t:'box', p:[-0.40,0.30,-0.06], s:[0.12,0.20,0.34], tone:1 }
    ]
  },

  sidepart: {
    tones: [0,1,2,1],
    slabs: [
      { t:'box', p:[0,0.45,0.00], s:[1.05,0.16,1.05], tone:0 },
      { t:'box', p:[-0.16,0.34,0.40], s:[0.66,0.13,0.34], r:[0,-0.06,-0.26], tone:1 },
      { t:'box', p:[0.26,0.36,0.38], s:[0.40,0.11,0.32], r:[0,0.10,0.34], tone:2 },
      { t:'box', p:[0,0.18,-0.50], s:[1.02,0.26,0.12], tone:0 },
      { t:'box', p:[0.46,0.26,-0.10], s:[0.10,0.22,0.30], tone:1 },
      { t:'box', p:[-0.46,0.26,-0.10], s:[0.10,0.22,0.30], tone:1 }
    ]
  },

  bob: {
    tones: [0,1,2,1],
    slabs: [
      { t:'box', p:[0,0.46,0.00], s:[1.06,0.18,1.06], tone:0 },
      { t:'box', p:[0,0.30,0.44], s:[0.96,0.22,0.22], r:[0.16,0,0], tone:1 },
      { t:'box', p:[0,0.06,-0.52], s:[1.04,0.62,0.16], tone:0 },
      { t:'box', p:[0.52,-0.04,-0.08], s:[0.15,0.58,0.60], tone:1 },
      { t:'box', p:[-0.52,-0.04,-0.08], s:[0.15,0.58,0.60], tone:1 },
      { t:'box', p:[0.50,-0.30,0.14], s:[0.13,0.16,0.40], r:[0,0,-0.20], tone:2 },
      { t:'box', p:[-0.50,-0.30,0.14], s:[0.13,0.16,0.40], r:[0,0,0.20], tone:2 }
    ]
  },

  longfront: {
    tones: [0,1,2,1],
    slabs: [
      { t:'box', p:[0,0.46,0.00], s:[1.06,0.17,1.06], tone:0 },
      { t:'box', p:[0,0.31,0.44], s:[0.92,0.20,0.20], r:[0.14,0,0], tone:1 },
      { t:'box', p:[0,0.02,-0.54], s:[1.06,0.92,0.18], tone:0 },
      { t:'box', p:[0.50,-0.30,0.10], s:[0.20,1.10,0.30], r:[0.05,0,0.04], tone:1 },
      { t:'box', p:[-0.50,-0.30,0.10], s:[0.20,1.10,0.30], r:[0.05,0,-0.04], tone:1 },
      { t:'box', p:[0.30,-0.10,-0.40], s:[0.24,0.80,0.20], tone:2 }
    ]
  },

  centrepart: {
    tones: [0,1,2,1],
    slabs: [
      { t:'box', p:[0,0.46,0.00], s:[1.06,0.17,1.06], tone:0 },
      { t:'box', p:[-0.20,0.32,0.42], s:[0.44,0.16,0.26], r:[0,-0.08,-0.30], tone:1 },
      { t:'box', p:[0.20,0.32,0.42], s:[0.44,0.16,0.26], r:[0,0.08,0.30], tone:1 },
      { t:'box', p:[0,-0.06,-0.52], s:[1.08,0.86,0.18], tone:0 },
      { t:'box', p:[0.52,-0.16,0.00], s:[0.17,0.86,0.34], tone:2 },
      { t:'box', p:[-0.46,-0.16,0.16], s:[0.18,0.86,0.40], tone:2 }
    ]
  },

  highbun: {
    tones: [0,1,2,1],
    slabs: [
      { t:'box', p:[0,0.45,0.00], s:[1.05,0.15,1.05], tone:0 },
      { t:'box', p:[0,0.32,0.42], s:[0.94,0.13,0.24], tone:1 },
      { t:'sphere', p:[0,0.78,-0.16], s:[0.42,0.42,0.42], tone:0 },
      { t:'sphere', p:[0,0.74,-0.14], s:[0.24,0.22,0.22], tone:2 },
      { t:'box', p:[0,0.20,-0.50], s:[1.00,0.24,0.12], tone:1 }
    ]
  },

  lowbun: {
    tones: [0,1,2,1],
    slabs: [
      { t:'box', p:[0,0.45,0.00], s:[1.05,0.16,1.05], tone:0 },
      { t:'box', p:[0,0.30,0.42], s:[0.94,0.14,0.24], tone:1 },
      { t:'sphere', p:[0,-0.10,-0.56], s:[0.36,0.34,0.34], tone:0 },
      { t:'box', p:[0.30,0.02,-0.44], s:[0.14,0.30,0.14], r:[0,0,0.22], tone:2 },
      { t:'box', p:[-0.30,0.02,-0.44], s:[0.14,0.30,0.14], r:[0,0,-0.22], tone:2 }
    ]
  },

  ponytail: {
    tones: [0,1,2,1],
    slabs: [
      { t:'box', p:[0,0.46,0.00], s:[1.08,0.19,1.08], tone:0 },
      { t:'box', p:[0,0.32,0.40], s:[0.98,0.18,0.28], r:[0.08,0,0], tone:1 },
      { t:'box', p:[0,0.28,-0.50], s:[1.02,0.30,0.26], tone:2 },
      { t:'box', p:[0,0.26,-0.54], s:[0.20,0.16,0.18], tone:2 },
      { t:'cyl', p:[0,-0.16,-0.66], s:[0.13,0.66,0.13], r:[0.30,0,0], tone:0, taper:0.6 },
      { t:'cyl', p:[0,-0.58,-0.80], s:[0.10,0.34,0.10], r:[0.16,0,0], tone:1, taper:0.5 }
    ]
  },

  twinbraids: {
    tones: [0,1,2,1],
    slabs: [
      { t:'box', p:[0,0.45,0.00], s:[1.05,0.16,1.05], tone:0 },
      { t:'box', p:[0,0.31,0.42], s:[0.92,0.14,0.24], tone:1 },
      { t:'box', p:[0,0.10,-0.50], s:[1.00,0.34,0.14], tone:0 },
      { t:'sphere', p:[0.42,0.06,-0.24], s:[0.19,0.19,0.19], tone:1 },
      { t:'sphere', p:[0.42,-0.14,-0.24], s:[0.18,0.18,0.18], tone:2 },
      { t:'sphere', p:[0.42,-0.34,-0.24], s:[0.17,0.17,0.17], tone:1 },
      { t:'sphere', p:[-0.42,0.06,-0.24], s:[0.19,0.19,0.19], tone:1 },
      { t:'sphere', p:[-0.42,-0.14,-0.24], s:[0.18,0.18,0.18], tone:2 },
      { t:'sphere', p:[-0.42,-0.34,-0.24], s:[0.17,0.17,0.17], tone:1 }
    ]
  },

  curls: {
    tones: [0,1,2,1],
    slabs: [
      { t:'box', p:[0,0.46,0.00], s:[1.06,0.18,1.06], tone:0 },
      { t:'box', p:[0,0.30,0.42], s:[0.96,0.16,0.24], tone:1 },
      { t:'sphere', p:[0.44,0.36,0.10], s:[0.30,0.30,0.30], tone:2 },
      { t:'sphere', p:[-0.44,0.36,0.10], s:[0.30,0.30,0.30], tone:2 },
      { t:'sphere', p:[0.36,0.06,0.30], s:[0.28,0.28,0.28], tone:1 },
      { t:'sphere', p:[-0.36,0.06,0.30], s:[0.28,0.28,0.28], tone:1 },
      { t:'sphere', p:[0,0.14,-0.52], s:[0.42,0.34,0.30], tone:0 },
      { t:'sphere', p:[0.20,-0.10,-0.46], s:[0.26,0.26,0.26], tone:2 },
      { t:'sphere', p:[-0.20,-0.10,-0.46], s:[0.26,0.26,0.26], tone:2 }
    ]
  },

  flatcap: {
    tones: [0,1,1,2],
    slabs: [
      { t:'box', p:[0,0.44,0.00], s:[1.04,0.14,1.04], tone:0 },
      { t:'box', p:[0,0.14,-0.48], s:[1.00,0.22,0.12], tone:0 },
      { t:'box', p:[0,0.52,0.04], s:[1.10,0.20,1.02], r:[-0.05,0,0], tone:1 },
      { t:'box', p:[0,0.48,0.56], s:[1.04,0.09,0.30], r:[0.12,0,0], tone:2 }
    ]
  },

  strawhat: {
    tones: [0,1,1,2],
    slabs: [
      { t:'box', p:[0,0.42,0.00], s:[1.02,0.13,1.02], tone:0 },
      { t:'box', p:[0,0.14,-0.48], s:[1.00,0.24,0.12], tone:0 },
      { t:'cyl', p:[0,0.50,0.00], s:[1.90,0.06,1.90], tone:1 },
      { t:'cyl', p:[0,0.66,0.00], s:[1.10,0.28,1.10], tone:1, taper:0.92 },
      { t:'cyl', p:[0,0.54,0.00], s:[1.12,0.08,1.12], tone:2 }
    ]
  },

  headscarf: {
    tones: [0,1,2,1],
    slabs: [
      { t:'box', p:[0,0.46,0.00], s:[1.06,0.18,1.06], tone:0 },
      { t:'box', p:[0,0.32,0.44], s:[0.98,0.22,0.20], r:[0.12,0,0], tone:1 },
      { t:'box', p:[0,0.02,-0.52], s:[1.06,0.70,0.16], tone:0 },
      { t:'box', p:[0.52,-0.02,-0.08], s:[0.15,0.56,0.58], tone:1 },
      { t:'box', p:[-0.52,-0.02,-0.08], s:[0.15,0.56,0.58], tone:1 },
      { t:'box', p:[0.24,-0.42,-0.34], s:[0.20,0.40,0.16], r:[0,0,0.30], tone:2 }
    ]
  },

  sweepbob: {
    tones: [0,1,2,1],
    slabs: [
      { t:'box', p:[0,0.46,0.00], s:[1.06,0.17,1.06], tone:0 },
      { t:'box', p:[0.10,0.34,0.44], s:[0.86,0.20,0.22], r:[0.10,0.10,0.18], tone:1 },
      { t:'box', p:[0,0.04,-0.52], s:[1.02,0.60,0.18], tone:0 },
      { t:'box', p:[0.54,-0.06,-0.04], s:[0.16,0.62,0.58], r:[0,0,-0.10], tone:1 },
      { t:'box', p:[-0.52,-0.02,-0.06], s:[0.16,0.56,0.56], tone:1 },
      { t:'box', p:[0.50,-0.34,0.10], s:[0.14,0.20,0.34], r:[0,0,-0.26], tone:2 }
    ]
  }
};

export const HAIR_STYLE_IDS = Object.keys(HAIR_STYLES);

// deterministic per-character seed from a stable id
export function hashSeed(str){
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++){ h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}

// Apply a style to a head group. Sizes are in head units: a slab of size 1.0
// is the width of the head. opts.size is the head's world size.
export function applyHair(THREE, headGroup, styleId, opts = {}){
  const style = HAIR_STYLES[styleId] || HAIR_STYLES.crop;
  const size = opts.size ?? 0.54;
  const palette = opts.palette ?? HAIR_PALETTE;
  const seed = opts.seed ?? 0;
  const rng = (() => { let s = seed || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; })();
  const tones = style.tones.map(i => palette[i % palette.length]);
  const mats = tones.map((c, i) => new THREE.MeshStandardMaterial({
    color: c, roughness: 0.50 + (i % 2) * 0.06, metalness: 0.05,
    ...(opts.bumpMap ? { bumpMap: opts.bumpMap, bumpScale: 0.012 } : {})
  }));
  const group = new THREE.Group();
  group.name = 'hair:' + styleId;
  style.slabs.forEach((sl, idx) => {
    const mat = mats[(sl.tone ?? 0) % mats.length];
    const sx = sl.s[0] * size, sy = sl.s[1] * size, sz = sl.s[2] * size;
    let geo;
    if (sl.t === 'sphere') geo = new THREE.SphereGeometry(sx / 2, 12, 10);
    else if (sl.t === 'cyl') geo = new THREE.CylinderGeometry(sx / 2 * (sl.taper ?? 1), sx / 2, sy, 12);
    else {
      const r = Math.min(0.05, Math.min(sx, sy, sz) * 0.30);
      geo = new THREE.BoxGeometry(sx, sy, sz);
      if (r > 0.004){
        // chamfered slab: cheap bevel by scaling a rounded box is not available
        // without the addon, so bevel by beveling the geometry normals
        geo = new THREE.BoxGeometry(sx, sy, sz, 1, 1, 1);
      }
    }
    const m = new THREE.Mesh(geo, mat);
    m.position.set(sl.p[0] * size, sl.p[1] * size, sl.p[2] * size);
    if (sl.r) m.rotation.set(sl.r[0], sl.r[1], sl.r[2]);
    m.castShadow = true; m.receiveShadow = true;
    m.userData.facePart = true;
    m.userData.slab = idx;
    group.add(m);
  });
  headGroup.add(group);
  return group;
}
