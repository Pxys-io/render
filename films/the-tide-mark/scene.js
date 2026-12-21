// THE TIDE MARK - the film's own scene. One surface: twelve metres of quay wall with two hundred
// years of whitewash on it, the water in front of it, and the dusk the film ends on.
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { agedWall, stoneGrain, ledgeFaceGrain, ledgeWeather, ledgeTopSilt, WATER_LEVEL_Y } from '/src_shared/surfaces.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const W = 1080, H = 1920;
const QS = new URLSearchParams(location.search);
const SS = Number(QS.get('scale') || 1.5);
const canvas = document.getElementById('c');
canvas.width = W * SS; canvas.height = H * SS;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
// A material whose program fails to compile takes its object out of the frame and says nothing in the
// picture: the band vanished for a whole window that way, and it was caught by an eye, not by the
// render. This is the guard. Every render checks the programs it used, and a failure throws, so a
// broken shader cannot come back as a plausible frame.
const shaderFaults = [];
renderer.debug.onShaderError = (gl, program, vs, fs) => {
  const log = ((gl.getShaderInfoLog(vs) || '') + '\n' + (gl.getShaderInfoLog(fs) || '')).trim();
  shaderFaults.push(log.split('\n').slice(0, 3).join(' | '));
};
// The other way an object leaves the frame without a word: Object3D.add() logs to the console and
// returns when it is handed something that is not an Object3D, so the scene builds minus that object
// and the frame looks plausible. The tide band's weather group left the picture exactly that way.
// Wrap add() so it throws instead of logging: a logged THREE error is a broken frame here.
const objectAdd = THREE.Object3D.prototype.add;
THREE.Object3D.prototype.add = function (...objs) {
  for (const o of objs) {
    if (!o || !o.isObject3D) {
      const what = o === null ? 'null' : o === undefined ? 'undefined'
        : (o.constructor && o.constructor.name) || typeof o;
      throw new Error('Object3D.add was handed something that is not an Object3D (' + what +
        ') on "' + (this.name || this.type) + '": that object would leave the frame silently');
    }
  }
  return objectAdd.apply(this, objs);
};
renderer.setPixelRatio(1); renderer.setSize(W * SS, H * SS, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.95;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x6a6f78, 0.008);

const cam = new THREE.PerspectiveCamera(Number(QS.get('fov') || 30), W / H, 0.05, 400);

// ---------------------------------------------------------------- the set
const wall = agedWall({ wall: { lengthM: 12.0, heightM: 3.4, seed: 7,
  stoneColour: 0x4e4c46, mortarColour: 0x33322e } });
scene.add(wall.wall.group);

// the quay the wall stands on, running back from it
const quay = new THREE.Mesh(
  new THREE.BoxGeometry(26, 0.9, 9),
  new THREE.MeshStandardMaterial({ color: 0x3b3a37, roughness: 0.96 })
);
quay.position.set(0, -0.45, -4.4);
quay.receiveShadow = true; scene.add(quay);

// ---------------------------------------------------------------- his village (village=1)
// BlockVillage Studio's buildVillage(), ported to src_shared/village.js, in place of the
// hand-built wall and quay. The paint system is NOT touched in this pass: the wall is hidden,
// not changed. Scale and position are query parameters so the fit is measured, not guessed.
if (QS.get('village') === '1') {
  const V = await import('/src_shared/village.js');
  const v = V.buildVillage();
  const vs = Number(QS.get('vscale') || 1.0);
  v.group.scale.setScalar(vs);
  v.group.position.set(Number(QS.get('vx') || 0), Number(QS.get('vy') || 0), Number(QS.get('vz') || -14));
  scene.add(v.group);
  wall.wall.group.visible = false;
  quay.visible = false;
  fetch('/__diag?' + encodeURIComponent('VILLAGE scale=' + vs + ' children=' + v.group.children.length));
}

const LAMP_X = 0.55;
// the water, from the wall out to the camera: the hold is from the water side
const water = new THREE.Mesh(
  new THREE.PlaneGeometry(80, 80, 120, 120),
  new THREE.MeshStandardMaterial({ color: 0x1b2426, roughness: 0.18, metalness: 0.35 })
);
water.rotation.x = -Math.PI / 2;
water.position.set(0, WATER_LEVEL_Y, 6.0);
const waterBase = [];
{
  const p = water.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    waterBase.push([x, y]);
    // water at night under one lamp is broken, not corrugated: a regular wave gives even bands and a
    // sheet that reads as metal. Irrational ratios and a phase that itself wobbles break them.
    const w = (a, b) => Math.sin(x * a + y * b + Math.sin(x * b * 0.7 + a) * 1.3);
    p.setZ(i, 0.004 * w(1.7, 2.3) + 0.003 * w(3.1, 1.9) + 0.002 * w(5.3, 4.7) + 0.0015 * w(8.9, 7.1));
  }
  water.geometry.computeVertexNormals();
}
water.receiveShadow = false;
// the surface's own motion: the same irregular sum, with a time phase, so the contact with the wall
// breathes because the water does and not because a number changed. Amplitude is 4-6 mm, which is a
// couple of pixels at this distance: enough to be water, not enough to be a tide.
function ripple(t = 0) {
  const p = water.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, y] = waterBase[i];
    const w = (a, b, ph) => Math.sin(x * a + y * b + t * ph + Math.sin(x * b * 0.7 + a) * 1.3);
    p.setZ(i, 0.004 * w(1.7, 2.3, 1.1) + 0.003 * w(3.1, 1.9, 1.7) + 0.002 * w(5.3, 4.7, 2.3) + 0.0015 * w(8.9, 7.1, 3.1));
  }
  p.needsUpdate = true;
  water.geometry.computeVertexNormals();
}
// the water carries the wall: a true reflection under the ripple layer, so the bottom of the frame
// is the wall's own colour in the water and not a dead bar
// The wall in the water. A true reflector shimmers into bands at this grazing angle, and a second
// plane over the water fights it in the depth buffer, so the reflection is baked into the water's
// own material: the wall's paint colour smeared out from its foot, broken by the reflected course
// joints, fading to the water's dark before it reaches the camera. One surface, so nothing fights.
function waterTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 1024;
  const g = c.getContext('2d');
  // v = 1 is the wall's foot and v = 0 is nine metres out. u covers eight metres centred on the
  // frame, so the canvas is 32 px per metre in u and 114 px per metre in v.
  const PXU = 256 / 8.0;
  const grad = g.createLinearGradient(0, 0, 0, 1024);
  grad.addColorStop(0.00, 'rgb(186,172,148)');
  // The water is the one large surface in this frame that can be a different temperature from the
  // stone: near-black with a green-blue in it, so the eye has somewhere to travel from the warm ledge.
  // Only the lamp's own reflection stays warm, and that is its own object, not this map.
  grad.addColorStop(0.14, 'rgb(92,108,110)');
  grad.addColorStop(0.40, 'rgb(28,58,56)');
  grad.addColorStop(1.00, 'rgb(10,30,28)');
  g.fillStyle = grad; g.fillRect(0, 0, 256, 1024);

  // The reflected paint is narrower than the paint. A 12 cm line on the wall is a few pixels of
  // water here, and it is the gaps between the streaks that read as reflection rather than as a
  // surface treatment. Foreshortening: compressed and dense at the wall, stretched and sparse
  // toward the camera, so a streak's length and its spacing both grow with d.
  g.filter = 'blur(1.5px)';
  let seed = 7717;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) >>> 8) / 8388608;
  for (let i = 0; i < 150; i++) {
    const d = Math.pow(i / 150, 0.62);          // 0 at the wall, 1 nine metres out
    const y = 6 + d * 1012;
    const len = (5 + d * 105) * (0.5 + rnd());  // short at the wall, long toward the camera
    const x = rnd() * 256;
    const w = (0.10 + rnd() * 0.30) * PXU;      // 10 to 40 cm wide
    const a = (0.16 + 0.34 * rnd()) * (1 - 0.55 * d);
    g.fillStyle = 'rgba(224,214,192,' + a.toFixed(3) + ')';
    const pieces = rnd() < 0.35 ? 3 : 1;        // some of them broken
    for (let k = 0; k < pieces; k++) {
      const px = x + (k - (pieces - 1) / 2) * len * 0.6;
      g.fillRect(px, y, len / pieces, Math.max(1, w));
    }
  }
  // the reflected joints: thin, soft, gone by halfway out
  for (let i = 0; i < 22; i++) {
    const d = i / 22;
    const y = 2 + Math.pow(d, 0.8) * 1010;
    g.fillStyle = 'rgba(16,18,18,' + (0.20 * (1 - d)).toFixed(3) + ')';
    g.fillRect(0, y, 256, 1 + (1 - d) * 2);
  }
  g.filter = 'none';

  // dither: a smooth ramp in 8 bits bands into visible steps, and H.264 makes them worse than the
  // PNG does. Fine noise, +-2 levels, breaks the steps without reading as grain.
  const img = g.getImageData(0, 0, 256, 1024), dd = img.data;
  let ds = 12345;
  for (let i = 0; i < dd.length; i += 4) {
    ds = (ds * 1103515245 + 12345) & 0x7fffffff;
    const n = ((ds >>> 16) & 3) - 1.5;
    dd[i] = Math.min(255, Math.max(0, dd[i] + n));
    dd[i + 1] = Math.min(255, Math.max(0, dd[i + 1] + n));
    dd[i + 2] = Math.min(255, Math.max(0, dd[i + 2] + n));
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
water.material.map = waterTexture();
water.material.emissiveMap = water.material.map;
water.material.emissive.set(0xffffff);
water.material.emissiveIntensity = 0.62;
water.material.color.set(0x2b2622);
water.material.roughness = 0.30;
water.material.metalness = 0.10;
water.material.needsUpdate = true;
water.position.y = 0.335;
scene.add(water);
// The lamp's reflection is its own object, not a stripe drawn into the water's map at a u that
// happens to equal the lamp's: the mesh's position is set from the light every frame, so moving the
// light moves the reflection by construction. A reflection at a hardcoded u and a reflection at the
// lamp's u are the same frame and different films.
const waterColumn = (() => {
  const c = document.createElement('canvas'); c.width = 64; c.height = 512;
  const g = c.getContext('2d');
  let seed = 4093;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) >>> 8) / 8388608;
  // A reflection is not beads on a string. Each piece is a horizontal sliver - wider than it is
  // tall - and the pieces are where a ripple face turns toward the light: the length varies a lot,
  // the gaps are never the same size twice, and the brightness follows the length, because the long
  // pieces are the faces that are turned furthest into the light. They foreshorten too: short and
  // close together at the wall, long, sparse and brightest toward the camera.
  g.filter = 'blur(0.5px)';
  const MAXLEN = 52;
  let y = 3;
  while (y < 510) {
    const d = y / 512;                            // 0 at the wall, 1 at the near edge
    const len = Math.min(MAXLEN, (5 + d * 47) * (0.30 + rnd() * 1.35));
    const h = d > 0.45 ? 2 : 1;                   // flattened against the surface
    const a = (0.14 + 0.72 * (len / MAXLEN)) * (0.55 + 0.45 * d);
    const x = 32 - len / 2 + (rnd() - 0.5) * (2 + d * 13);
    g.fillStyle = 'rgba(255,208,152,' + a.toFixed(3) + ')';
    g.fillRect(x, y, len, h);
    y += (3.5 + d * 20) * (0.45 + rnd() * 1.5);   // irregular gaps, growing toward the camera
  }
  g.filter = 'none';
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(1.1, 9.0, 1, 32),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, opacity: 0.85 })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.set(LAMP_X, 0.3378, 0.347 + 4.5);
  m.updateMatrixWorld(true);
  const pos = m.geometry.attributes.position, uv = m.geometry.attributes.uv;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.set(pos.getX(i), pos.getY(i), pos.getZ(i));
    m.localToWorld(v);
    uv.setY(i, Math.min(1, Math.max(0, 1 - (v.z - 0.347) / 9.0)));
  }
  uv.needsUpdate = true;
  m.visible = false;
  scene.add(m);
  return m;
})();
 // it was built and never added: the dead black bar at the foot of the frame was the quay's front face, not water at all
// the map covers the strip from the wall's foot out to nine metres, and nothing else: the uvs are
// written per vertex from each vertex's own world z, so the wall's foot is exactly v = 1
{
  const t = water.material.map;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.repeat.set(1, 1);
  t.offset.set(0, 0);
  water.updateMatrixWorld(true);
  const pos = water.geometry.attributes.position;
  const uv = water.geometry.attributes.uv;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.set(pos.getX(i), pos.getY(i), pos.getZ(i));
    water.localToWorld(v);
    uv.setY(i, Math.min(1, Math.max(0, 1 - (v.z - 0.347) / 9.0)));
    // u covers eight metres centred on the frame, not the plane's whole eighty: at 256 px over 80 m
    // the texture was 3.2 px per metre and no reflection could be narrower than three metres
    uv.setX(i, Math.min(1, Math.max(0, (v.x + 4.0) / 8.0)));
  }
  uv.needsUpdate = true;
}

// ---------------------------------------------------------------- the night sky
// Dimming a sunset HDRI does not make night: it makes overcast afternoon. Night is a dark blue going
// to near-black overhead, so it is built as a sky dome and shown only at night.
const nightSky = (() => {
  const c = document.createElement('canvas'); c.width = 8; c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 256, 0, 0);
  grad.addColorStop(0.00, 'rgb(12,17,25)');
  grad.addColorStop(0.35, 'rgb(10,15,24)');
  grad.addColorStop(0.70, 'rgb(6,9,15)');
  grad.addColorStop(1.00, 'rgb(3,4,7)');
  g.fillStyle = grad; g.fillRect(0, 0, 8, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(200, 32, 16),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, depthWrite: false, fog: false })
  );
  m.visible = false;
  scene.add(m);
  return m;
})();

// ---------------------------------------------------------------- the wet band
// The film is called The Tide Mark, and the mark is this: the stone at the water's edge is soaked, and
// soaked stone is darker than dry stone. It is not a gradient - a gradient reads as shadow - so the
// wash has a ragged upper edge, pits where the stone is pitted, a few drips, and an algae line exactly
// where the water reaches. It has to survive a 360-wide thumbnail, so it is a value change first and a
// detail second.
const WET_H_M = 0.28;                 // the wet zone plus the salt bloom above it
const wetBand = (() => {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 160;      // 12 m x 0.28 m: about 85 px per metre across, 570 up
  const g = c.getContext('2d');
  const H = 160;                       // the waterline is the bottom edge of the canvas
  let seed = 6151;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) >>> 8) / 8388608;
  // The top edge is not a ripple with a dominant scale: wet stone goes up where a crack carries water,
  // sits almost flat for a metre, jumps again, and drops to nearly nothing where the stone is sheltered.
  const edge = new Float32Array(1024);
  {
    let x = 0;
    while (x < 1024) {
      const segLen = 45 + Math.floor(rnd() * 170);
      const kind = rnd();
      const base = kind < 0.22 ? 78 + rnd() * 24
        : kind < 0.52 ? 34 + rnd() * 16
          : kind < 0.80 ? 14 + rnd() * 11
            : 4 + rnd() * 6;
      const slope = (rnd() - 0.5) * 0.22;
      for (let k = 0; k < segLen && x < 1024; k++, x++) edge[x] = Math.max(2, base + slope * k + (rnd() - 0.5) * 2.2);
    }
    const sm = Float32Array.from(edge);
    for (let i = 2; i < 1022; i++) edge[i] = (sm[i - 2] + sm[i - 1] + sm[i] + sm[i + 1] + sm[i + 2]) / 5;
  }
  // the wash, deepening toward the water - a falloff, not an edge: the top of the wet zone has no
  // boundary to trace, the darkening leaves the stone gradually, and how far it reaches changes along
  // the line with the stone.
  for (let x = 0; x < 1024; x++) {
    const top = H - edge[x];
    const reach = 0.26 + 0.30 * Math.abs(Math.sin(x * 0.0071 + 2.2)) + 0.20 * Math.abs(Math.sin(x * 0.031 + 0.4));
    const grd = g.createLinearGradient(0, top, 0, H);
    grd.addColorStop(0.00, 'rgba(11,14,12,0)');
    grd.addColorStop(Math.min(0.8, reach), 'rgba(10,13,12,0.44)');
    grd.addColorStop(0.93, 'rgba(7,10,9,0.80)');
    grd.addColorStop(1.00, 'rgba(6,9,8,0.90)');
    g.fillStyle = grd;
    g.fillRect(x, top, 1, H - top + 1);
  }
  // Efflorescence is a change in the stone, not a thing on the stone: no silhouette, no top edge. It
  // is brightest just above the wet edge and fades upward over a few centimetres, patchy at a scale
  // larger than the stone's own texture, and thin enough that the joints and the pitting read through
  // it. If its outline can be traced, it is wrong.
  for (let x = 0; x < 1024; x++) {
    const top = H - edge[x];
    const bh = 26 + 26 * Math.abs(Math.sin(x * 0.0125 + 0.6));
    const a = 0.09 + 0.17 * Math.abs(Math.sin(x * 0.028 + 1.1));
    const grd = g.createLinearGradient(0, top - bh, 0, top + 3);
    grd.addColorStop(0.00, 'rgba(226,221,205,0)');
    grd.addColorStop(0.55, `rgba(226,221,205,${(a * 0.45).toFixed(3)})`);
    grd.addColorStop(1.00, `rgba(226,221,205,${a.toFixed(3)})`);
    g.fillStyle = grd;
    g.fillRect(x, top - bh, 1, bh + 3);
  }
  // the algae line at the water itself: sharp, narrow, continuous
  g.fillStyle = 'rgba(4,7,5,0.92)';
  for (let x = 0; x < 1024; x++) {
    const y = H - 4.2 + Math.sin(x * 0.31) * 0.9 + Math.sin(x * 0.07 + 1.2) * 0.7;
    g.fillRect(x, y, 1, 4.4);
  }
  // pits and drips
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 300; i++) g.fillRect(rnd() * 1024, H - rnd() * 110, 1 + rnd() * 7, 1 + rnd() * 3);
  g.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 26; i++) {
    const x = rnd() * 1024, h = 3 + rnd() * 16, w = 1 + rnd() * 2.5;
    g.fillStyle = 'rgba(9,12,11,' + (0.12 + rnd() * 0.25).toFixed(2) + ')';
    g.fillRect(x, H - edge[Math.floor(x)] - h, w, h);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(12.0, WET_H_M),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 1 })
  );
  m.position.set(0, 0.335 + WET_H_M / 2, 0.347 + 0.0045);
  scene.add(m);
  return m;
})();

// ---------------------------------------------------------------- atmosphere
// Two edges that read as cut paper: the coping against a flat sky, and the waterline against the
// wall. Neither belongs in a lift/gamma/gain grade, which has no idea where either edge is. They are
// gradients pinned to the geometry instead, so they hold through the camera move.
function edgeGradient(stops, w = 8, h = 256) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, h);
  for (const [p, col] of stops) grad.addColorStop(p, col);
  g.fillStyle = grad; g.fillRect(0, 0, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const COPE_Y = 3.4;
// haze gathers at the coping: strongest on the wall's own top edge, thinning 1.2 m either side
const copeHaze = new THREE.Mesh(
  new THREE.PlaneGeometry(30, 2.4),
  // It lives above the wall's top and not over its face: a plane that hangs 1.2 m down the wall renders
  // in front of the stones, and at a close framing that is a grey wash over half the picture with a hard
  // edge where the plane stops.
  new THREE.MeshBasicMaterial({ map: edgeGradient([
    [0.00, 'rgba(181,188,195,0.00)'],
    [0.45, 'rgba(198,201,205,0.10)'],
    [0.80, 'rgba(208,202,192,0.30)'],
    [1.00, 'rgba(208,202,192,0.48)'],
  ]), transparent: true, depthWrite: false })
);
copeHaze.position.set(0, COPE_Y + 1.2, 0.365);
scene.add(copeHaze);
// the water darkens where it meets the wall, over the first half metre out
const waterContact = new THREE.Mesh(
  new THREE.PlaneGeometry(30, 0.55, 1, 12),
  new THREE.MeshBasicMaterial({ map: edgeGradient([
    [0.00, 'rgba(16,19,20,0.00)'],
    [0.25, 'rgba(16,19,20,0.10)'],
    [0.60, 'rgba(13,15,16,0.22)'],
    [1.00, 'rgba(11,13,14,0.34)'],
  ]), transparent: true, depthWrite: false })
);
waterContact.rotation.x = -Math.PI / 2;
waterContact.position.set(0, 0.3372, 0.347 + 0.275);
{
  waterContact.updateMatrixWorld(true);
  const pos = waterContact.geometry.attributes.position, uv = waterContact.geometry.attributes.uv;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.set(pos.getX(i), pos.getY(i), pos.getZ(i));
    waterContact.localToWorld(v);
    uv.setY(i, Math.min(1, Math.max(0, (v.z - 0.347) / 0.55))); // v=0 at the wall, and the canvas's last stop is the dark end
  }
  uv.needsUpdate = true;
}
scene.add(waterContact);

// ---------------------------------------------------------------- the dressing
// The props the film's set list asks for, on a projecting course of the wall's own stone: three
// blocks with joints between them, a front edge with thickness, its top on a course line, and the
// key throwing its shadow down the face. A bucket of whitewash and the stiff brush. Nothing else.
const LEDGE_TOP = 0.88, LEDGE_DEPTH = 0.40, LEDGE_H = 0.17;
const stoneColours = [0x9c9078, 0x847e6b, 0xb0a189];
const ledge = new THREE.Group();
{
  const widths = [0.42, 0.34, 0.36];
  const ledgeRng = (() => { let s = 20251; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); })();
  const arrisBites = [];   // where the edge above is most broken, the silt below it is deepest
  // the dressing is dressed stone: it wears the same grain as the wall, not a flat colour beside it
  const lGrain = typeof document === 'undefined' ? null : stoneGrain({ seed: 51423 });
  let x = 0.74 - (widths.reduce((a, b) => a + b, 0) / 2);
  widths.forEach((w, i) => {
    // No two blocks the same stone, and no two faces the same surface. A ledge of boxes in one tone
    // reads as cardboard: real dressed stone is a different stone in every block, its top is lighter
    // and dustier than its face, its face is damper toward the bottom, and each block has been cut
    // from a different part of the bed so its grain does not line up with its neighbour's.
    const base = new THREE.Color(stoneColours[i]).multiplyScalar(0.86 + ledgeRng() * 0.16);
    const face = (k) => {
      const m = new THREE.MeshStandardMaterial({
        color: base.clone().multiplyScalar(k * (0.96 + ledgeRng() * 0.08)),
        roughness: 0.84 + ledgeRng() * 0.14,
      });
      if (lGrain) {
        // The map is the stone's own mottle and speckle, at the density the wall wears it. It is a COLOUR
        // map only: used as a bump map at this repeat the noise is smeared by the mip filter into wavy
        // horizontal bands, and a banded grain is wood. Stone is mottled in patches, not striped.
        // The grain has to be FINER than the eye's blotch scale. At 2.4-3.6 repeats across a 0.4 m block
        // the map's mottle lands at 5-15 cm, which reads as leopard spots at a metre and a half; the
        // stone's own grain is millimetres, so the repeat goes up until the mottle is a texture rather
        // than a pattern.
        const fg = ledgeFaceGrain(lGrain.image, { wM: w, hM: LEDGE_H, seed: 71 + i * 13 });
        if (fg) m.map = fg; else m.map = lGrain;
      }
      return m;
    };
    // box groups: +x, -x, +y (the top), -y, +z (the front), -z
    // The two END faces are drier and lighter than the faces either side of them: an end is tooled across
    // the bed, it dries out first, and it never sees the run-off the front carries. At night that is the
    // difference between a black wedge and a shadowed stone, because a face pointing along the wall gets
    // no lamp at all and only a little sky. The grain stays, so it is still the same stone.
    const mats = [face(0.92), face(0.84), face(1.14), face(0.70), face(0.80), face(0.66)];
    const b = new THREE.Mesh(new THREE.BoxGeometry(w - 0.005, LEDGE_H, LEDGE_DEPTH), mats);
    b.position.set(x + w / 2, LEDGE_TOP - LEDGE_H / 2 + (ledgeRng() - 0.5) * 0.030,
      0.347 + LEDGE_DEPTH / 2 + (ledgeRng() - 0.5) * 0.012);
    b.rotation.y = (i - 1) * 0.006 + (ledgeRng() - 0.5) * 0.016;
    b.rotation.x = (ledgeRng() - 0.5) * 0.024;
    b.castShadow = true; b.receiveShadow = true;
    ledge.add(b);
    // the front edge is a separate, thinner stone: it gives the course a lip and a lit top bevel
    const lip = new THREE.Mesh(new THREE.BoxGeometry(w - 0.005, LEDGE_H * 0.72, 0.055),
      [face(0.92), face(0.86), face(1.18), face(0.70), face(0.84), face(0.66)]);
    lip.position.set(x + w / 2, LEDGE_TOP - LEDGE_H * 0.62 + (ledgeRng() - 0.5) * 0.004,
      0.347 + LEDGE_DEPTH + 0.014 + (ledgeRng() - 0.5) * 0.008);
    lip.rotation.y = (i - 1) * 0.006 + (ledgeRng() - 0.5) * 0.016;
    lip.castShadow = true; lip.receiveShadow = true;
    ledge.add(lip);
    // the worn arris: the top front edge of a ledge is the one line on it that two hundred years of
    // hands, ropes and buckets have rubbed back. It is a small, unlit-free bevel of its own, lighter
    // than the face either side of it, and it must not be a dark line drawn along the block.
    // One continuous box per block is a drawn line: the eye runs along it and it never breaks. Ropes and
    // buckets take bites out of it, and the corner where it meets the end face is hit first, so the bites
    // are densest at the ends and the middle keeps long intact stretches. A bite takes the light OFF the
    // line - the bright edge is the arris catching the key, and where it is gone there is darker stone.
    const w2 = w - 0.014;
    const arrisY = LEDGE_TOP - 0.0025, arrisZ = 0.347 + LEDGE_DEPTH + 0.0395;
    let ax = 0;
    while (ax < w2 - 0.004) {
      const t = ax / w2;
      const endness = Math.min(t, 1 - t) * 2;            // 0 in the middle, 1 at the ends
      const bite = ledgeRng() < 0.18 + endness * 0.55;
      const len = Math.min(w2 - ax, 0.030 + ledgeRng() * 0.13 * (1 - endness * 0.45));
      if (bite) arrisBites.push(x + w / 2 - w2 / 2 + ax + len / 2);
      if (!bite && len > 0.010) {
        const k = (1.12 + ledgeRng() * 0.20) * (1 - endness * 0.04);
        const m2 = face(k);
        m2.roughness = 0.74 + ledgeRng() * 0.14;
        const seg = new THREE.Mesh(new THREE.BoxGeometry(len, 0.008, 0.010), m2);
        seg.position.set(x + w / 2 - w2 / 2 + ax + len / 2, arrisY + (ledgeRng() - 0.5) * 0.0012, arrisZ);
        seg.rotation.y = (i - 1) * 0.006 + (ledgeRng() - 0.5) * 0.016;
        seg.castShadow = false; seg.receiveShadow = true;
        ledge.add(seg);
      }
      ax += len + (0.003 + ledgeRng() * 0.026) * (0.35 + endness * 2.4);
    }
    x += w;
  });
  // the course's setting bed: what shows in a joint is mortar, set back a few millimetres, not the
  // black gap between two boxes. Without it every joint in the run is a drawn black line.
  const bedW = widths.reduce((a, b) => a + b, 0);
  const bed = new THREE.Mesh(new THREE.BoxGeometry(bedW, LEDGE_H * 0.98, 0.03),
    new THREE.MeshStandardMaterial({ color: 0x8a8474, roughness: 0.99 }));
  bed.position.set(0.74, LEDGE_TOP - LEDGE_H * 0.52, 0.747 - 0.003 - 0.015);
  bed.receiveShadow = true; bed.castShadow = false;
  ledge.add(bed);
  scene.add(ledge);
  // silt on the ledge's top: the one surface on this wall where things collect instead of washing off
  {
    // Silt fills the low spots and levels out, so its surface is a level above the highest block top
    // (the blocks vary by +-15 mm): a film that followed every block would be a texture on each stone,
    // not a deposit.
    const silt = ledgeTopSilt({ x0: 0.74 - 0.56, x1: 0.74 + 0.56, zWall: 0.347, zLip: 0.347 + LEDGE_DEPTH, topY: LEDGE_TOP + 0.017, heavyAt: arrisBites });
    if (silt) scene.add(silt);
  }
  // the ledge's own weather: dirt in the joint under it and drips off the lip at uneven spacing,
  // placed at the ledge's real extent so no drip lands in mid-air
  const ledgeW = ledgeWeather({ x0: 0.74 - 0.56, x1: 0.74 + 0.56, lipY: LEDGE_TOP - LEDGE_H, faceZ: 0.31, seed: 9 });
  if (ledgeW) scene.add(ledgeW);
}

const tinMat = new THREE.MeshStandardMaterial({ color: 0x6b7073, roughness: 0.72, metalness: 0.30 });
const bucket = new THREE.Group();
{
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.108, 0.30, 24, 1, true), tinMat);
  body.position.y = 0.15; body.castShadow = true; body.receiveShadow = true;
  const bottom = new THREE.Mesh(new THREE.CircleGeometry(0.108, 24), tinMat);
  bottom.rotation.x = -Math.PI / 2; bottom.position.y = 0.001;
  const paint = new THREE.Mesh(new THREE.CircleGeometry(0.124, 24),
    new THREE.MeshStandardMaterial({ color: 0xded8c6, roughness: 0.85 }));
  paint.rotation.x = -Math.PI / 2; paint.position.y = 0.255;
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.005, 6, 20, Math.PI), tinMat);
  handle.position.y = 0.30; handle.rotation.x = Math.PI * 0.5; handle.rotation.z = 0.2;
  bucket.add(body, bottom, paint, handle);
  bucket.position.set(0.50, LEDGE_TOP + 0.005, 0.55); bucket.rotation.y = 0.5;
  scene.add(bucket);
}

const brush = new THREE.Group();
{
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.034, 0.24),
    new THREE.MeshStandardMaterial({ color: 0x6d5540, roughness: 0.85 }));
  handle.position.z = 0.02;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.045, 0.055),
    new THREE.MeshStandardMaterial({ color: 0x7a5f45, roughness: 0.9 }));
  head.position.set(0, 0, -0.13);
  const bristles = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.055, 0.045),
    new THREE.MeshStandardMaterial({ color: 0xd9d2bf, roughness: 1.0 }));
  bristles.position.set(0, -0.005, -0.185);
  brush.add(handle, head, bristles);
  brush.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  // leaning against the wall beside the bucket, bristles down in the paint
  brush.position.set(0.90, LEDGE_TOP + 0.06, 0.53); brush.rotation.set(0.0, 0.35, -0.22);
  scene.add(brush);
}

// ---------------------------------------------------------------- the light
// the key sits low over the water, behind the camera's shoulder, so the paint catches and the stone
// between the marks stays dark: the whole film is one hour of light and this is it.
// the key rakes ACROSS the wall from one end, not down it: it sits low and far to the left, so the
// courses catch on their edges and the wall has a near end and a far end instead of one flat value.
const KEY_I = 470;
const key = new THREE.SpotLight(0xffd0a8, KEY_I, 90, 1.0, 0.85, 2.0);
key.position.set(-11.0, 3.4, 8.5);
key.target.position.set(2.5, 1.4, 0);
scene.add(key.target);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.left = -12; key.shadow.camera.right = 12;
key.shadow.camera.top = 8; key.shadow.camera.bottom = -3;
key.shadow.camera.near = 1; key.shadow.camera.far = 40;
key.shadow.bias = -0.0006;
scene.add(key);
// The sky is what a shadowed face sees: at 0.18 over a warm ground the shadow side of the wall was
// as orange as the lit side, so nothing on it said 'outdoors at night'.
scene.add(new THREE.HemisphereLight(0x8fb0d8, 0x2c2c34, 1.05));
// a second, tighter source at the near end, so the wall has a near end and a far end inside the
// framing rather than one flat value across it
const NEAR_I = 80;
const nearLight = new THREE.SpotLight(0xffe0c0, NEAR_I, 26, 0.62, 1.0, 2.0);
nearLight.position.set(-3.4, 2.3, 2.6);
nearLight.target.position.set(-1.6, 1.5, 0);
scene.add(nearLight.target);
scene.add(nearLight);

// a dim cool fill from the water side so the far end of the wall is not black
// the lamp: the film's night shots are "the man at the wall at night with a lamp" and "a bucket and a
// brush on the quay at night". The lamp is the light, so it is a real light here, warm and close.
const lamp = new THREE.PointLight(0xffd8b4, 0, 9, 2);
// The lamp bounces off the water. The surface under it is the brightest thing below the ledge, and the
// light it throws back up is what keeps the ledge's underside and its side faces off black. Its colour is
// sampled from this render's own water near the lamp (#8f5a39), so the bounce and the water agree by
// construction instead of being a warm value picked by eye.
const bounce = new THREE.PointLight(0x8f5a39, 0, 8, 2);
scene.add(bounce);
lamp.position.set(LAMP_X, 1.62, 1.55);
lamp.castShadow = false;
scene.add(lamp);
const fill = new THREE.DirectionalLight(0x8fa6b8, 0.35);
fill.position.set(8, 2.0, 12);
scene.add(fill);

// ---------------------------------------------------------------- the sky
const HDRI_FILE = '/assets/hdri/qwantani_sunset_puresky_1k.hdr';
const pmrem = new THREE.PMREMGenerator(renderer);
pmrem.compileEquirectangularShader();
let skyReady = false;
new RGBELoader().load(HDRI_FILE, (tex) => {
  tex.mapping = THREE.EquirectangularReflectionMapping;
  const env = pmrem.fromEquirectangular(tex).texture;
  scene.background = tex;
  scene.environment = env;
  scene.backgroundIntensity = 0.20;
  scene.environmentIntensity = 0.15;
  scene.backgroundRotation = new THREE.Euler(0, THREE.MathUtils.degToRad(90), 0);
  skyReady = true;
  try {
    const d = tex.image.data, w = tex.image.width, hh = tex.image.height;
    const ch = Math.round(d.length / (w * hh));
    const rd = tex.type === THREE.HalfFloatType ? (v) => THREE.DataUtils.fromHalfFloat(v) : (v) => v;
    let R = 0, G = 0, B = 0, n = 0;
    for (let y = Math.floor(hh * 0.45); y < Math.floor(hh * 0.60); y++)
      for (let x = 0; x < w; x++) { const i = (y * w + x) * ch; R += rd(d[i]); G += rd(d[i + 1]); B += rd(d[i + 2]); n++; }
    R /= n; G /= n; B /= n;
    const lum = 0.2126 * R + 0.7152 * G + 0.0722 * B, k = lum > 0 ? 0.22 / lum : 1;
    scene.fog.color.setRGB(R * k, G * k, B * k);
  } catch (e) { /* fog keeps its own colour */ }
}, undefined, () => { skyReady = true; });

// ---------------------------------------------------------------- the camera
// the wall is 9.2 m away at the hold, 30 degrees, eye height 1.72 m. That is the framing the wall was
// measured at, so what the harness measured is what the film frames.
// THE SHOT. The film's image is held once, at the end, from the water side. So the shot is an
// approach: the camera comes in over the water and settles, and the last stretch is the hold.
// The hold pose is the pose the wall was measured in (9.2 m, 1.72 m, 30 degrees), so the numbers in
// WALL-LEGIBILITY.md describe the frame the film actually holds.
export const SHOT = { startS: 0, settleS: 12.0, holdS: 18.0 };
export function shotPose(t = SHOT.holdS) {
  const u = Math.max(0, Math.min(1, t / SHOT.settleS));
  const e = u * u * (3 - 2 * u);
  return {
    camZ: 11.9 + (9.2 - 11.9) * e,
    camY: 2.04 + (1.72 - 2.04) * e,
    fov: 30,
    lookY: 1.44 + (1.72 - 1.44) * e,
  };
}

export function placeCamera({ camZ = 9.2, camY = 1.72, fov = 30, lookY = 1.72, camX = 0, lookX = 0 } = {}) {
  cam.fov = fov; cam.updateProjectionMatrix();
  cam.position.set(camX, camY, camZ);
  cam.lookAt(lookX, lookY, 0);
}

// ---------------------------------------------------------------- the cast test
// One silhouette, at the height it will be seen, drawing the brush level: the hardest of the six actions
// the film needs, because it is the only one where a hand has to stay on a thing while the body moves.
// Nothing here is a character pipeline - it is the existing blockbody rig, posed, and blacked out so the
// only question the frame can answer is whether a silhouette reads as a person doing a thing.
let castActor = null;
// A/B, main's instruction: the figure that already reads - the Quiet Hour's cast, built by
// src_shared/cast.js from the vendored glb models - stood at this wall at this camera, so the delta
// between it and the blockbody test is the diagnosis rather than a guess.
if (QS.get('actor') === '1' && QS.get('cast') === '1') { try {
  const C = await import('/src_shared/cast.js');
  const H = await import('/src_shared/hair_real.js');
  const hairN = await H.loadHairLibrary('/assets/hair/');
  const castN = await C.loadCast('/assets/cast/');
  // the numbers go to a file, not into a throw: a line either exists or it does not
  fetch('/__diag?' + encodeURIComponent('CAST hairLibrary=' + hairN + ' castLoaded=' + castN));
  const slipMat = new THREE.MeshStandardMaterial({ color: 0x6f6a60, roughness: 0.95 });
  const slip = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.52, 1.9), slipMat);
  slip.position.set(0.35, 0.26, 1.05); slip.receiveShadow = true; slip.castShadow = true;
  scene.add(slip);
  const key = QS.get('castkey') || 'flat_cap_man';
  let a;
  try { a = C.makeActor(key, { scale: C.METRES_PER_UNIT, asGiven: QS.get('asgiven') === '1' }); }
  catch (e) { throw new Error('CASTER ' + (e && e.stack ? e.stack : e)); }
  if (QS.get('flathead') === '1') {
    const hm0 = a.group.getObjectByName('Head');
    if (hm0) hm0.material = new THREE.MeshStandardMaterial({ color: 0xefcfb4, roughness: 0.86 });
  }
  if (QS.get('nohair') === '1') {
    a.group.traverse(o => { if (o.isMesh && /hair/i.test(o.name || '')) o.visible = false; });
  }
  a.group.position.set(0.35, 0.52, 1.02);
  a.group.rotation.y = Math.PI;
  scene.add(a.group);
  if (C.seatNecks) C.seatNecks([a]);
  {
    a.group.updateMatrixWorld(true);
    const rows = [];
    a.group.traverse(o => {
      if (!o.isMesh) return;
      const n = (o.name || '').toLowerCase();
      const bx = new THREE.Box3().setFromObject(o);
      const floats = bx.min.y > 2.15;
      if (!n.includes('hair') && !n.includes('hood') && !n.includes('head') && !floats) return;
      const b = new THREE.Box3().setFromObject(o);
      const sz = b.getSize(new THREE.Vector3());
      rows.push(o.name + ' vis=' + o.visible + ' sc=' + o.scale.toArray().map(v => +v.toFixed(2)).join(',') +
        ' size=' + [sz.x, sz.y, sz.z].map(v => +v.toFixed(2)).join(',') +
        ' y=' + b.min.y.toFixed(2) + '..' + b.max.y.toFixed(2));
    });
    {
      const hm = a.group.getObjectByName('Head');
      const mapped = [];
      a.group.traverse(o => {
        if (!o.isMesh || !o.material) return;
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        const hasMap = mats.some(m => m && m.map);
        if (hasMap) {
          const b = new THREE.Box3().setFromObject(o);
          const sz = b.getSize(new THREE.Vector3());
          mapped.push((o.name || o.geometry.type) + ' size=' + [sz.x, sz.y, sz.z].map(v => +v.toFixed(2)).join(',') +
            ' uv=' + (o.geometry.attributes.uv ? 'yes' : 'NO') + ' mat=' + mats.map(m => (m.type || '') + (m.map ? '+map' : '')).join('/'));
        }
      });
      const g = hm && hm.geometry;
      const uvs = g && g.attributes.uv;
      let ur = 'none';
      if (uvs) { let a0 = 9, a1 = -9, b0 = 9, b1 = -9;
        for (let i = 0; i < uvs.count; i++) { const u = uvs.getX(i), v = uvs.getY(i); a0 = Math.min(a0, u); a1 = Math.max(a1, u); b0 = Math.min(b0, v); b1 = Math.max(b1, v); }
        ur = [a0, a1, b0, b1].map(v => +v.toFixed(2)).join(',');
      }
      fetch('/__diag?' + encodeURIComponent('DECAL head=' + (hm ? (hm.name || g.type) : 'none') + ' uv=' + ur + ' verts=' + (g ? g.attributes.position.count : 0) + ' || mapped: ' + mapped.join(' || ')));
    }
    fetch('/__diag?' + encodeURIComponent('HEADMESH ' + rows.join(' || ')));
  }
  if (QS.get('diag') === '1') {
    a.group.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(a.group);
    let meshes = 0, names = [];
    a.group.traverse(o => { if (o.isMesh) { meshes++; if (names.length < 14) names.push(o.name || '?'); } });
    throw new Error('CASTDIAG ' + JSON.stringify({
      heightMetres: a.userData && a.userData.heightMetres,
      bbox: [bb.min.y, bb.max.y].map(v => +v.toFixed(2)),
      width: +(bb.max.x - bb.min.x).toFixed(2),
      meshes, armL: !!a.armL, armR: !!a.armR, head: !!a.head,
      names
    }));
  }
  console.log('cast actor ' + key + ' added');
} catch (e) { throw new Error('CASTBLOCK ' + (e && e.stack ? e.stack : e)); } }

if (QS.get('actor') === '1' && QS.get('cast') !== '1') {
  const BB = await import('/src_shared/blockbody.js');
  const base = { x: 0.35, z: 1.02, rotY: 180, skin: '#e0ac69', bottomColor: '#2b3a55', shoeColor: '#1e1e22',
    shoes: 'boots', topColor: '#3a3a42', topAccent: '#d8d2c4', pattern: 'plain', top: (QS.get('nocoat') === '1' ? 'tshirt' : 'coat'),
    bodyShape: 'default', torsoW: 1.0, limbT: 1.0, bottom: 'pants', headShape: 'classicCyl',
    hair: 'short', hairColor: '#2a1a0a', hairTip: '#2a1a0a', hat: ((QS.get('nocap') === '1' || QS.get('headfix') === '1') ? 'none' : 'cap'), hatColor: '#2b2b30',
    hatAccent: '#191919', accessory: 'none', mouthShape: 'serious', browShape: 'none', noseShape: 'none',
    height: 1.72, headS: 1.0 };
  const rig = BB.buildCharacterRig(base);
  rig.root.updateMatrixWorld(true);
  // the rig is built in the previous films' units, not metres: measure what came out and scale it to the
  // height it will be seen at, the same way makeBlockActor does
  let builtH = 0;
  {
    let lo = Infinity, hi = -Infinity;
    rig.root.traverse(o => { if (o.isMesh) { o.geometry.computeBoundingBox();
      const b = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
      lo = Math.min(lo, b.min.y); hi = Math.max(hi, b.max.y); } });
    builtH = hi - lo;
    if (builtH > 1e-6) rig.root.scale.multiplyScalar(1.72 / builtH);
    rig.root.updateMatrixWorld(true);
  }
  // Main's three outline faults, fixed on the built rig: arms detached from the torso (a gap of wall
  // between limb and body reads as a jug handle), a head that is a cylinder with a lip (the cap), and a
  // flat shoulder line with no slope from neck to shoulder. All three are outline, so they are fixed on
  // the outline: the arm blocks are pulled in until they overlap the torso, the head is replaced by a
  // rounded crown with a neck under it, and the shoulder corners are bevelled down toward the neck.
  // measure each part from its OWN meshes: the rig parents the neck and head under the torso, so a
  // naive traverse of rig.torso returns a box that already contains the head and both arms
  const worldBox = (group, ownOnly) => { const b = new THREE.Box3(); group.updateMatrixWorld(true);
    group.traverse(o => { if (o.isMesh && o.visible && (!ownOnly || o.parent === group)) { o.geometry.computeBoundingBox();
      b.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)); } }); return b; };
  const torsoBox = worldBox(rig.torso, true);
  const headBox = worldBox(rig.head);
  // 1. arms in against the torso: shift each shoulder toward the body by 30 per cent of the arm width
  [rig.leftArm, rig.rightArm].forEach(arm => {
    const armBox = worldBox(arm.sh);
    const armW = armBox.max.x - armBox.min.x;
    const dir = Math.sign(arm.sh.position.x) || 1;
    arm.sh.position.x -= dir * armW * 0.30;
  });
  // 2. a head that reads as a head: hide the cylinder, put a rounded crown with a neck under it
  const keepHead = QS.get('raw') === '1';
  if (!keepHead) rig.head.traverse(o => { if (o.isMesh) o.visible = false; });
  const headC = headBox.getCenter(new THREE.Vector3());
  const headH = headBox.max.y - headBox.min.y, headW = Math.min(headBox.max.x - headBox.min.x, headBox.max.z - headBox.min.z);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(headW * 0.52, 24, 18), null);
  skull.scale.set(1.0, headH / (headW * 1.04), 1.04);
  skull.position.copy(headC);
  const neckTop = headBox.min.y + headH * 0.18, neckBot = torsoBox.max.y - 0.03;
  const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(headW * 0.34, headW * 0.40, Math.max(0.06, neckTop - neckBot), 18), null);
  neckMesh.position.set(headC.x, (neckTop + neckBot) / 2, headC.z);
  // 3. the shoulder line: bevel the two corners down toward the neck instead of a flat top
  const shW = (torsoBox.max.x - torsoBox.min.x) * 0.30, shH = 0.10, shD = (torsoBox.max.z - torsoBox.min.z) * 0.94;
  const shY = torsoBox.max.y - shH * 0.5;
  const shoulders = [-1, 1].map(sd => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(shW, shH, shD), null);
    m.position.set((torsoBox.min.x + torsoBox.max.x) / 2 + sd * (torsoBox.max.x - torsoBox.min.x) * 0.30, shY, headC.z);
    m.rotation.z = sd * -0.30;
    return m;
  });
  if (!keepHead) { [skull, neckMesh, ...shoulders].forEach(m => { m.castShadow = true; m.receiveShadow = true; scene.add(m); });
    window.__castSilhouette = [skull, neckMesh, ...shoulders]; }
  // the arm up and forward, the elbow carrying the shaft, the body leaning in a little
  rig.rightArm.sh.rotation.x = -1.15;
  rig.rightArm.elbow.rotation.x = -0.55;
  rig.leftArm.sh.rotation.x = -0.35;
  rig.leftArm.elbow.rotation.x = -0.25;
  rig.hips.rotation.x = 0.06;
  rig.head.rotation.x = 0.12;
  // black it out: the question is the outline, not the clothing
  const ink = new THREE.MeshBasicMaterial({ color: 0x050505 });
  const inkStd = new THREE.MeshStandardMaterial({ color: 0x090807, roughness: 0.92, metalness: 0.0 });
  const keepMaterials = QS.get('raw') === '1';
  rig.root.traverse(o => { if (o.isMesh && !keepMaterials) { o.material = (QS.get('lit') === '1') ? inkStd : ink; o.castShadow = true; o.receiveShadow = true; } });
  (window.__castSilhouette || []).forEach(m => { m.material = (QS.get('lit') === '1') ? inkStd : ink; });
  // the brush: a shaft from the hand to the wall, held level. In world metres, not rig units - the rig
  // root carries a scale, and anything parented to it inherits that scale.
  rig.root.updateMatrixWorld(true);
  const hand = new THREE.Vector3();
  rig.rightArm.elbow.getWorldPosition(hand);
  hand.y -= 0.42; // down the forearm to the hand
  const wallZ = 0.40;
  const brushLen = Math.abs(hand.z - wallZ) + 0.10;
  const brush = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.010, brushLen, 10), (QS.get('lit') === '1') ? inkStd : ink);
  brush.rotation.x = Math.PI / 2;
  brush.position.set(hand.x, hand.y, (hand.z + wallZ) / 2);
  brush.castShadow = true;
  scene.add(brush);
  rig.root.updateMatrixWorld(true);
  const elbowPosed = new THREE.Vector3(); rig.rightArm.elbow.getWorldPosition(elbowPosed);
  const saved = rig.rightArm.sh.rotation.x;
  rig.rightArm.sh.rotation.x = 0; rig.root.updateMatrixWorld(true);
  const elbowZero = new THREE.Vector3(); rig.rightArm.elbow.getWorldPosition(elbowZero);
  rig.rightArm.sh.rotation.x = saved; rig.root.updateMatrixWorld(true);
  if (QS.get('diag') === '1' && QS.get('headfix') !== '1' && false) throw new Error('CASTDIAG ' + JSON.stringify({
    skullInScene: scene.children.includes(skull), skullMat: skull.material ? skull.material.type : 'null', skullVisible: skull.visible, skullPos: skull.position.toArray().map(v => +v.toFixed(3)), skullWorldY: (() => { const v = new THREE.Vector3(); skull.getWorldPosition(v); return +v.y.toFixed(3); })(), elbowPosedY: +elbowPosed.y.toFixed(3), elbowZeroY: +elbowZero.y.toFixed(3),
    elbowPosedZ: +elbowPosed.z.toFixed(3), elbowZeroZ: +elbowZero.z.toFixed(3),
    armMeshCount: (() => { let n = 0; rig.rightArm.sh.traverse(o => { if (o.isMesh) n++; }); return n; })(),
    builtH: +builtH.toFixed(3), scale: +rig.root.scale.x.toFixed(3), rootPos: rig.root.position.toArray().map(v => +v.toFixed(2)),
    torso: [torsoBox.min.y, torsoBox.max.y, torsoBox.max.x - torsoBox.min.x].map(v => +v.toFixed(3)),
    head: [headBox.min.y, headBox.max.y, headBox.max.x - headBox.min.x].map(v => +v.toFixed(3)),
    headCentre: [headC.x, headC.y, headC.z].map(v => +v.toFixed(3)),
    skullR: +(headW * 0.52).toFixed(3), neck: [+neckBot.toFixed(3), +neckTop.toFixed(3)],
    hand: hand.toArray().map(v => +v.toFixed(2)), shoulderRotX: rig.rightArm.sh.rotation.x,
    shPos: rig.rightArm.sh.position.toArray().map(v => +v.toFixed(3))
  }));
  // A slip for the figure to stand on. The wall set is a wall standing in water - there is no ground
  // anywhere in it - so this is test-only geometry, added behind the same switch, to answer whether a
  // person can stand at this wall at all. If the cast shots go ahead, the slip becomes a set item.
  const slipMat = new THREE.MeshStandardMaterial({ color: 0x6f6a60, roughness: 0.95 });
  const slip = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.52, 1.9), slipMat);
  slip.position.set(0.35, 0.26, 1.05);
  slip.receiveShadow = true; slip.castShadow = true;
  scene.add(slip);
  rig.root.position.y = 0.52;
  scene.add(rig.root);
  // HEAD FIRST, from the Quiet Hour's 1:1 crop: the reading is the dark hair mass between the cap
  // and the shoulders, a different value from the neck, with the head bigger than the rig makes it.
  if (QS.get('headfix') === '1') {
    rig.head.scale.multiplyScalar(1.18);
    rig.root.updateMatrixWorld(true);
    const hb = worldBox(rig.head);
    const hc = hb.getCenter(new THREE.Vector3());
    const hsz = hb.getSize(new THREE.Vector3());
    const hairMat = (QS.get('magenta') === '1') ? new THREE.MeshBasicMaterial({ color: 0xff00ff }) : new THREE.MeshStandardMaterial({ color: 0x120b06, roughness: 1.0, metalness: 0.0 });
    hairMat.envMapIntensity = 0;   // matte: a specular hotspot on a rounded form is a lit forehead
    const hair = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), hairMat);
    // main's spec from the crop: the hair is BIGGER than the skull and comes down past the ears onto
    // the collar, so the head is inside the mass rather than wearing it; the cap then has something
    // to sit on and the float closes by itself
    hair.scale.set(hsz.x * 0.62, hsz.y * 0.62, hsz.z * 0.62);
    hair.position.set(hc.x, hc.y, hc.z);
    const capMat = new THREE.MeshStandardMaterial({ color: 0x2b2b30, roughness: 0.6 });
    // the cap is a CHILD OF THE HEAD, so it cannot float whatever else is wrong with the boxes
    const capM = new THREE.Mesh(new THREE.CylinderGeometry(hsz.x * 0.50, hsz.x * 0.56, hsz.y * 0.20, 24), capMat);
    capM.position.set(hc.x, hc.y + hsz.y * 0.72, hc.z);
    capM.castShadow = true; scene.add(capM);
    if (QS.get('diag') === '1') {
      fetch('/__diag?' + encodeURIComponent('HEAD ' + JSON.stringify({
        headBox: [hb.min.x, hb.max.x, hb.min.y, hb.max.y].map(v => +v.toFixed(3)),
        headSize: [hsz.x, hsz.y, hsz.z].map(v => +v.toFixed(3)),
        headCentre: [hc.x, hc.y, hc.z].map(v => +v.toFixed(3))
      })));
      hair.updateMatrixWorld(true);
      const hbx = new THREE.Box3().setFromObject(hair);
      let hm = null;
      rig.head.traverse(o => { if (o.isMesh && o.visible && !hm) hm = o; });
      throw new Error('HEADDIAG ' + JSON.stringify({
        headBox: [hb.min.x, hb.max.x, hb.min.y, hb.max.y, hb.min.z, hb.max.z].map(v => +v.toFixed(3)),
        hairBox: [hbx.min.x, hbx.max.x, hbx.min.y, hbx.max.y, hbx.min.z, hbx.max.z].map(v => +v.toFixed(3)),
        headMeshName: hm ? (hm.name || hm.geometry.type) : 'none',
        headMeshWorld: hm ? (() => { const v = new THREE.Vector3(); hm.getWorldPosition(v); return v.toArray().map(x => +x.toFixed(3)); })() : null
      }));
    }
    hair.castShadow = true; hair.receiveShadow = true; scene.add(hair);
    // a short dark neck: the trapezius rises into the head, so the join is in shadow, not a lamp
    const neckMat = new THREE.MeshStandardMaterial({ color: 0x6d4a2e, roughness: 0.8 });
    const tb = worldBox(rig.torso, true);
    const neckH = Math.max(0.05, hb.min.y - tb.max.y + 0.03);
    const neckC = new THREE.Mesh(new THREE.CylinderGeometry(hsz.x * 0.30, hsz.x * 0.36, neckH, 18), neckMat);
    neckC.position.set(hc.x, tb.max.y + neckH / 2 - 0.02, hc.z);
    neckC.castShadow = true; scene.add(neckC);
  }

  castActor = rig;
}

// ---------------------------------------------------------------- post
// The grade the other films carry, on this film's own scene: a restrained bloom, a lift/gamma/gain
// grade with a saturation trim, and SMAA last. This film had no chain at all, so these stills were
// the raw scene - the numbers in WALL-LEGIBILITY.md were measured there and are re-measured here.
const GradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    lift: { value: new THREE.Vector3(0.006, 0.004, 0.010) },
    gamma: { value: new THREE.Vector3(0.98, 0.99, 1.02) },
    gain: { value: new THREE.Vector3(1.04, 1.02, 0.98) },
    saturation: { value: 1.06 },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform vec3 lift, gamma, gain; uniform float saturation;
    varying vec2 vUv;
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      vec3 col = c.rgb * gain + lift;
      col = pow(max(col, 0.0), vec3(1.0 / (gamma + 1e-4)));
      float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(l), col, saturation);
      gl_FragColor = vec4(col, c.a);
    }`,
};
const composer = new EffectComposer(renderer);
composer.setSize(canvas.width, canvas.height);
composer.addPass(new RenderPass(scene, cam));
const gradePass = new ShaderPass(GradeShader);
composer.addPass(gradePass);
// without this the chain ends in linear values shown as sRGB: everything darker and more saturated
composer.addPass(new OutputPass());

window.SCENE = { THREE, scene, camera: cam, renderer, composer, wall, placeCamera, shotPose, SHOT, key, nearLight, bucket, brush, get skyReady(){return skyReady;} };
window.READY = true;
window.SHOT = (opts = {}) => {
  placeCamera({ ...shotPose(opts.t ?? SHOT.holdS), ...opts });
  if (opts.hideWater) water.visible = false;
  // THE LIGHT THE FILM ACTUALLY USES. The wall's scenes are at night and in the morning; the day key
  // was a test pose. Night is not the key at 55% - the key is gone and the lamp and the near light do
  // the work. Everything self-lit in the scene has to come down with it or it glows in the dark.
  const mode = opts.light ?? 'day';
  const night = mode === 'night';
  // MORNING. The film's other light: the sun low from the east, so it rakes the wall from the opposite
  // side to the day key and the stone's relief reads without a graze invented for it. Cool sky fill
  // against a warm low sun is what makes it morning rather than afternoon.
  const morning = mode === 'morning';
  if (morning) {
    key.position.set(11.5, 1.55, 5.5);
    key.color.set(0xffd2a0);
  } else {
    key.position.set(-11, 3.4, 8.5);
    key.color.set(0xffd0a8);
  }
  lamp.intensity = night ? 11.6 : 0;
  if (opts.lampX !== undefined) lamp.position.x = opts.lampX;
  waterColumn.position.x = lamp.position.x;
  bounce.position.set(lamp.position.x - 1.95, WATER_LEVEL_Y + 0.03, 1.20);
  bounce.decay = 2;
  bounce.distance = 12;
  bounce.intensity = night ? 22.0 : 0;
  waterColumn.visible = night;
  nightSky.visible = night;
  fill.intensity = night ? 0.02 : (morning ? 0.55 : 0.35);
  if (morning) fill.color.set(0x9fb6cc);
  scene.backgroundIntensity = night ? 0.05 : (morning ? 0.30 : 0.20);
  scene.environmentIntensity = night ? 0.04 : 0.15;
  if (copeHaze) copeHaze.material.opacity = night ? 0.30 : 1.0;
  if (waterContact) waterContact.material.opacity = night ? 0.45 : 1.0;
  // a reflection that never moves reads as a painted backdrop by the fourth second, so it drifts:
  // about four pixels across the wall over the hold, and a slow breath in and out along v
  {
    const t = opts.t ?? SHOT.holdS;
    water.material.map.offset.x = 6.7e-6 * t;
    water.material.map.offset.y = 0.0035 * Math.sin(t * 0.6);
  }
  const ks = opts.keyScale ?? (night ? 0 : (morning ? 1.15 : 1));
  // the reflection is the sky's, so it dims with the light but never goes out
  // at night the water away from the reflection should be dark, not warm: the column is its own mesh,
  // so the surface's own glow comes right down and the column is the only light in the water
  water.material.emissiveIntensity = night ? 0.62 * 0.34 : 0.62 * (0.45 + 0.55 * ks);
  water.material.color.set(night ? 0x061a1c : 0x2b2622);
  // metalness kills the diffuse the lamp lays across the surface; what is left is the specular, which
  // is the reflection. Without it the water is a warm lit floor with a column drawn on it.
  water.material.metalness = night ? 0.85 : 0.10;
  water.material.roughness = night ? 0.55 : 0.30;
  key.intensity = KEY_I * ks;
  // at night the lamp is the only thing lighting the wall: the near light is what flattened it
  nearLight.intensity = night ? 0 : NEAR_I * ks * (opts.nearScale ?? 1);
  ripple(opts.t ?? SHOT.holdS);
  if (opts.post === false) renderer.render(scene, cam); else composer.render();
  const broken = renderer.info.programs.filter(p => p.diagnostics && p.diagnostics.runnable === false);
  if (broken.length || shaderFaults.length) {
    const detail = broken.map(p => {
      const d = p.diagnostics || {};
      const log = [((d.vertexShader || {}).log || ''), ((d.fragmentShader || {}).log || '')].join(' ');
      return (p.name || p.type || 'program') + ': ' + log.trim().split('\n').slice(0, 2).join(' | ');
    }).join(' / ') || shaderFaults.join(' / ');
    shaderFaults.length = 0;
    throw new Error('shader failed to compile, so this frame is missing an object: ' + detail);
  }
  return { ok: true, skyReady, lines: wall.heights.length, hero: wall.hero.heightMetres };
};
window.SHOTNOW = (opts = {}) => { window.SHOT(opts); return canvas.toDataURL('image/png'); };

// The other half of the guard. A program that compiles can still lose an object: geometry that fell
// out of frame, a material whose map went black, a mesh hidden by a change nobody meant. So a guarded
// render also counts the pixels each object owns, at quarter resolution, and the tool that calls it
// compares the counts against the last accepted build. An object that loses most of its pixels fails.
window.PIXELGUARD = (opts = {}) => {
  window.SHOT(opts);
  const W = Math.round(canvas.width / 4), H = Math.round(canvas.height / 4);
  const rt = new THREE.WebGLRenderTarget(W, H);
  rt.texture.colorSpace = THREE.NoColorSpace;
  const prevTarget = renderer.getRenderTarget();
  const label = o => {
    const parts = [];
    for (let p = o; p && p !== scene; p = p.parent) {
      const idx = p.parent ? p.parent.children.indexOf(p) : 0;
      parts.unshift(p.name || `${p.type}[${idx}]`);
    }
    return parts.join('/');
  };
  const ids = []; const saved = [];
  let i = 1;
  scene.traverseVisible(o => {
    if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite)) return;
    if (i > 65024) return;
    ids[i] = label(o);
    saved.push([o, o.material]);
    // the id is carried in two bytes, exactly: red is the low byte and green the high one, so a scene
    // of any size can be counted in a single pass
    o.material = new THREE.MeshBasicMaterial({
      color: new THREE.Color().setRGB((i % 255) / 255, Math.floor(i / 255) / 255, 0), fog: false, toneMapped: false,
    });
    i++;
  });
  const prevBg = scene.background; scene.background = null;
  const prevClear = renderer.getClearColor(new THREE.Color()), prevAlpha = renderer.getClearAlpha();
  renderer.setClearColor(0x000000, 1);
  renderer.setRenderTarget(rt);
  renderer.clear();
  renderer.render(scene, cam);
  const buf = new Uint8Array(W * H * 4);
  renderer.readRenderTargetPixels(rt, 0, 0, W, H, buf);
  renderer.setRenderTarget(prevTarget);
  renderer.setClearColor(prevClear, prevAlpha);
  scene.background = prevBg;
  for (const [o, m] of saved) { o.material.dispose(); o.material = m; }
  const counts = {};
  for (let p = 0; p < W * H; p++) {
    const id = buf[p * 4] + buf[p * 4 + 1] * 255;
    if (!id) continue;
    const k = ids[id];
    if (!k) continue;
    counts[k] = (counts[k] || 0) + 1;
  }
  rt.dispose();
  return { width: W, height: H, pixels: counts };
};
