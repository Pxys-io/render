// THE TOWN - real models, our layout. The buildings and the street props are downloaded assets
// (Kenney city-commercial and the furniture and mini-market kits, CC0, listed in CREDITS.md); what
// this file decides is where they stand, how tall they are and which way they face. Nothing here
// builds a building out of boxes: that is the line - code does layout, light, camera and animation.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Two kits, so the skyline is not one facade: commercial blocks with window grids, and the smaller
// suburban houses. Both Kenney, CC0, credited.
const BUILDING_FILES = [
  ...['a','b','c','d','e','f','g','h','i','j','k'].map(k => `/assets/town/city-commercial/building-${k}.glb`),
  ...['a','b','c','d','e','f','g','h','i','j','k','l'].map(k => `/assets/town/city-suburban/building-type-${k}.glb`)
];
const PROP_FILES = ['bench','chair','shelf-boxes','display-fruit','display-bread','shopping-basket','cash-register'].map(n => `/assets/town/props/${n}.glb`);
// ground-floor shop fronts, from Kenney's building kit: wide glazing and a door
const SHOP_FILES = ['/assets/town/shopfront/wall-window-wide-square.glb', '/assets/town/shopfront/door-rotate-square-a.glb'];

// A SHOP SIGN, painted, in the band between the glazing and the first floor. The hanging pennants that
// stood here before were medieval festival flags and the loudest colour in the frame; a painted band
// with an invented name is what this street would actually carry. Names are short, ordinary and a
// little off, which is the register the street already speaks in.
const SHOP_NAMES = ['HALIM', 'THE KETTLE', 'FINE CLOTH', 'NOOR', 'TIN & TAR', 'BAKER', 'RADIO', 'SALT',
  'COPPER', 'MERCER', 'OYSTER', 'FIG', 'PLAIN DEAL', 'ALMOND', 'ANCHOR', 'SISTERS'];
function signTexture(name, bg, ink) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = bg || '#2f2a24'; g.fillRect(0, 0, 512, 128);
  g.fillStyle = ink || '#efe7d6';
  g.font = 'bold 62px Anton, Helvetica, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(name, 256, 68);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 4;
  return t;
}

// the wall colours of the Poly Haven facades in assets/tex, as tints: beige, clay, brick, concrete, white
const TINTS = [0xe6ddcf, 0xd9c7a7, 0xc8a98d, 0xb08a72, 0xcfd3d6, 0xe8dcc8, 0xa8a29a];

const tris = (o) => {
  let n = 0;
  o.traverse(m => { if (m.isMesh && m.geometry) n += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; });
  return Math.round(n);
};
const box = (o) => new THREE.Box3().setFromObject(o);

async function loadAll(loader, files) {
  const out = [];
  for (const f of files) {
    try { out.push({ file: f, gltf: await loader.loadAsync(f) }); }
    catch (e) { console.warn('town: could not load', f, e.message); }
  }
  return out;
}

// The row behind the square: an arc at RADIUS, each building turned to face the middle, scaled to a
// height between 5 and 9 units so the skyline is not one height, and never the same model twice in a
// row. The camera looks in from +x/+z, so the arc covers the far side and both flanks.
export async function loadTown(scene, opts = {}) {
  const loader = new GLTFLoader();
  const [buildings, props, shop] = await Promise.all([loadAll(loader, BUILDING_FILES), loadAll(loader, PROP_FILES), loadAll(loader, SHOP_FILES)]);
  const group = new THREE.Group();
  group.name = 'town';
  // Two rows: the inner row gives the square a wall of buildings, the outer row gives it a skyline
  // behind that. Each row has its own height band and its own depth jitter, and no building is the
  // same model as the one placed before it, across both rows.
  const rows = opts.rows ?? [
    { radius: 24, count: 13, hMin: 5, hMax: 12, from: 100, to: 285, shop: true },
    { radius: 33, count: 10, hMin: 9, hMax: 17, from: 65, to: 300 },
  ];
  let placed = 0, last = -1;
  for (const row of rows) {
    const R = row.radius, n = row.count;
    const from = THREE.MathUtils.degToRad(row.from), to = THREE.MathUtils.degToRad(row.to);
    for (let i = 0; i < n; i++) {
      const jitter = ((i * 37) % 7 - 3) * 0.9;
      const a = from + (to - from) * (i + 0.5) / n;
      let pick = (placed * 5 + i) % buildings.length;
      if (pick === last) pick = (pick + 3) % buildings.length;
      last = pick;
      const src = buildings[pick].gltf.scene;
      const b = src.clone(true);
      b.updateMatrixWorld(true);
      const bb = box(b);
      const h = bb.max.y - bb.min.y;
      const target = row.hMin + ((i * 5) % Math.max(1, row.hMax - row.hMin + 1));
      const s = h > 0.001 ? target / h : 1;
      b.scale.setScalar(s);
      b.updateMatrixWorld(true);
      const bb2 = box(b);
      b.position.set(
        Math.sin(a) * (R + jitter) - (bb2.min.x + bb2.max.x) / 2,
        -(bb2.min.y),
        Math.cos(a) * (R + jitter) - (bb2.min.z + bb2.max.z) / 2
      );
      b.rotation.y = a + Math.PI;
      // SHOP FRONTS AT GROUND LEVEL: a glazed band and a door across the base, a banner over the door.
      // Scaled against the villager (1.87 units): shopfront 2.4 tall, door 2.1, window 1.6.
      if (row.shop) {
        const win = shop[0] && shop[0].gltf.scene, door = shop[1] && shop[1].gltf.scene;

        const fw = bb2.max.x - bb2.min.x, fd = bb2.max.z - bb2.min.z;
        const cx2 = (bb2.min.x + bb2.max.x) / 2, cz2 = (bb2.min.z + bb2.max.z) / 2;
        const nx = Math.sin(a), nz = Math.cos(a);              // the direction the front faces (to the square)
        const at = (obj, off, y, sc, ry) => {
          if (!obj) return;
          const o = obj.clone(true);
          o.scale.setScalar(sc);
          o.rotation.y = ry;
          o.position.set(cx2 + nx * (fd / 2 + 0.06) + Math.cos(a) * off, y, cz2 + nz * (fd / 2 + 0.06) - Math.sin(a) * off);
          group.add(o);
        };
        if (win) {
          at(win, -fw * 0.22, 0, 1.0, a + Math.PI);
          at(win, fw * 0.22, 0, 1.0, a + Math.PI);
        }
        if (door) at(door, 0, 0, 1.0, a + Math.PI);
        // the painted band, across the grey strip between the glazing and the first floor
        // MAIN 20:20: one continuous fascia reads as a strip mall. So each band stops short of its
        // building's edge, leaving the party wall bare, and the colour, height and height above the
        // pavement vary a little per shop. Fourteen businesses, not one sign.
        const bg = ['#2f2a24', '#3a2b2b', '#22302c', '#2a2a38', '#3b3226', '#e8e0cf'][placed % 6];
        const ink = bg === '#e8e0cf' ? '#2f2a24' : '#efe7d6';
        const bw = Math.min(fw * 0.28, 1.9);
        const bh = 0.44 + ((placed * 3) % 3) * 0.07;            // 0.44, 0.51, 0.58
        const by = 2.56 + ((placed * 5) % 3) * 0.06;            // 2.56, 2.62, 2.68
        const band = new THREE.Mesh(
          new THREE.PlaneGeometry(bw, bh),
          new THREE.MeshStandardMaterial({ map: signTexture(SHOP_NAMES[placed % SHOP_NAMES.length], bg, ink), roughness: 0.85 })
        );
        band.rotation.y = a + Math.PI;
        band.position.set(cx2 + nx * (fd / 2 + 0.12), by, cz2 + nz * (fd / 2 + 0.12));
        group.add(band);
      }
      // ONE KIT IS ONE WALL: tint each building from the Poly Haven facade palette already in the
      // repo, so the row is not one grey. The atlas stays; the colour multiplies it.
      const tint = TINTS[(placed * 3 + i) % TINTS.length];
      b.traverse(m => {
        if (!m.isMesh || !m.material) return;
        m.material = m.material.clone();
        if (m.material.color) m.material.color.multiply(new THREE.Color(tint));
      });
      group.add(b);
      placed++;
    }
  }

  // The four corners of the plaza, where his demo scene left flower cubes: a bench, a market table,
  // a stack of crates and a chair, with the basket and the till beside the table.
  const prop = (name) => props.find(p => p.file.endsWith('/' + name + '.glb'))?.gltf.scene;
  const put = (obj, x, z, ry, s = 1) => {
    if (!obj) return null;
    const o = obj.clone(true);
    o.scale.setScalar(s);
    o.updateMatrixWorld(true);
    const bb = box(o);
    o.position.set(x - (bb.min.x + bb.max.x) / 2, -bb.min.y, z - (bb.min.z + bb.max.z) / 2);
    o.rotation.y = ry;
    group.add(o);
    return o;
  };
  put(prop('bench'), -4.8, 7.2, THREE.MathUtils.degToRad(18), 0.85);
  put(prop('display-fruit'), 4.8, 7.2, THREE.MathUtils.degToRad(-24), 0.95);
  put(prop('shelf-boxes'), 4.8, -7.2, THREE.MathUtils.degToRad(140), 0.75);
  put(prop('chair'), -4.8, -7.2, THREE.MathUtils.degToRad(-120), 0.85);
  put(prop('shopping-basket'), 3.4, 6.4, THREE.MathUtils.degToRad(40), 0.8);
  put(prop('cash-register'), 5.6, 6.6, THREE.MathUtils.degToRad(-10), 0.8);

  scene.add(group);
  const total = tris(group);
  return { group, placed, tris: total, files: buildings.length + props.length };
}

export function countScene(scene) {
  let n = 0;
  scene.traverse(o => { if (o.isMesh && o.geometry) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  return Math.round(n);
}
