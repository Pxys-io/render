// THE TIDE MARK - the film's own scene. One surface: twelve metres of quay wall with two hundred
// years of whitewash on it, the water in front of it, and the dusk the film ends on.
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { agedWall } from '/src_shared/surfaces.js';

const W = 1080, H = 1920;
const QS = new URLSearchParams(location.search);
const SS = Number(QS.get('scale') || 1.5);
const canvas = document.getElementById('c');
canvas.width = W * SS; canvas.height = H * SS;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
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

// the water, from the wall out to the camera: the hold is from the water side
const water = new THREE.Mesh(
  new THREE.PlaneGeometry(80, 80, 120, 120),
  new THREE.MeshStandardMaterial({ color: 0x1b2426, roughness: 0.18, metalness: 0.35 })
);
water.rotation.x = -Math.PI / 2;
water.position.set(0, 0.34, 6.0);
{
  const p = water.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    p.setZ(i, Math.sin(x * 1.7) * 0.012 + Math.sin(y * 2.3 + x * 0.6) * 0.010);
  }
  water.geometry.computeVertexNormals();
}
water.receiveShadow = true;
// the water carries the wall: a true reflection under the ripple layer, so the bottom of the frame
// is the wall's own colour in the water and not a dead bar
// The wall in the water. A true reflector shimmers into bands at this grazing angle, so the
// reflection is drawn instead: the wall's own paint colour smeared out from its foot, broken by the
// reflected course joints, fading to nothing before it reaches the camera.
function reflectionTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 512;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.00, 'rgba(214,206,188,0.62)');
  grad.addColorStop(0.16, 'rgba(186,178,160,0.34)');
  grad.addColorStop(0.45, 'rgba(120,116,106,0.14)');
  grad.addColorStop(1.00, 'rgba(70,70,66,0.00)');
  g.fillStyle = grad; g.fillRect(0, 0, 128, 512);
  // the reflected courses: a joint every so often, wandering as the surface moves
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 26; i++) {
    const y = 4 + i * 19 + Math.sin(i * 1.7) * 3;
    g.fillStyle = 'rgba(0,0,0,' + (0.05 + Math.random() * 0.10) + ')';
    g.fillRect(0, y, 128, 1 + Math.random() * 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const reflection = new THREE.Mesh(
  new THREE.PlaneGeometry(14, 9),
  new THREE.MeshBasicMaterial({ map: reflectionTexture(), transparent: true, depthWrite: false, toneMapped: false })
);
reflection.rotation.x = -Math.PI / 2;
reflection.position.set(0, 0.345, 4.9);
scene.add(reflection);
// the ripple layer is off for now: at a grazing angle it aliases into bands over the reflection,
// which is worse than still water. The reflector alone carries the wall into the water.
water.visible = true;
scene.add(water);

// ---------------------------------------------------------------- the dressing
// The props the film's own set list asks for, at the foot of the wall: a ledge a mason left, a
// bucket of whitewash, the stiff brush, and a pair of boots that belong to nobody now. They are
// also the only scale reference in the frame: a bucket is 300 mm and the wall is 3400 mm.
const stoneMat = new THREE.MeshStandardMaterial({ color: 0x565349, roughness: 0.95 });
const ledge = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.10, 0.46), stoneMat);
ledge.position.set(0.74, 0.72, 0.55); ledge.castShadow = true; ledge.receiveShadow = true;
scene.add(ledge);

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
  bucket.position.set(0.44, 0.77, 0.54); bucket.rotation.y = 0.5;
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
  brush.position.set(0.80, 0.83, 0.52); brush.rotation.set(0.0, 0.35, -0.22);
  scene.add(brush);
}

const leatherMat = new THREE.MeshStandardMaterial({ color: 0x3a2f27, roughness: 0.88 });
const boots = new THREE.Group();
{
  for (const dx of [-0.055, 0.055]) {
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.26, 0.125), leatherMat);
    shaft.position.set(dx, 0.155, -0.02);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.07, 0.265), leatherMat);
    foot.position.set(dx, 0.038, 0.04);
    boots.add(shaft, foot);
  }
  boots.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  boots.position.set(1.06, 0.77, 0.55); boots.rotation.y = -0.28;
  scene.add(boots);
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
scene.add(new THREE.HemisphereLight(0x93a8c8, 0x2a2620, 0.18));
// a second, tighter source at the near end, so the wall has a near end and a far end inside the
// framing rather than one flat value across it
const NEAR_I = 80;
const nearLight = new THREE.SpotLight(0xffe0c0, NEAR_I, 26, 0.62, 1.0, 2.0);
nearLight.position.set(-3.4, 2.3, 2.6);
nearLight.target.position.set(-1.6, 1.5, 0);
scene.add(nearLight.target);
scene.add(nearLight);

// a dim cool fill from the water side so the far end of the wall is not black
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

export function placeCamera({ camZ = 9.2, camY = 1.72, fov = 30, lookY = 1.72 } = {}) {
  cam.fov = fov; cam.updateProjectionMatrix();
  cam.position.set(0, camY, camZ);
  cam.lookAt(0, lookY, 0);
}

window.SCENE = { THREE, scene, camera: cam, renderer, wall, placeCamera, shotPose, SHOT, key, nearLight, bucket, brush, boots, get skyReady(){return skyReady;} };
window.READY = true;
window.SHOT = (opts = {}) => {
  placeCamera({ ...shotPose(opts.t ?? SHOT.holdS), ...opts });
  key.intensity = KEY_I * (opts.keyScale ?? 1);
  nearLight.intensity = NEAR_I * (opts.keyScale ?? 1) * (opts.nearScale ?? 1);
  renderer.render(scene, cam);
  return { ok: true, skyReady, lines: wall.heights.length, hero: wall.hero.heightMetres };
};
window.SHOTNOW = (opts = {}) => { window.SHOT(opts); return canvas.toDataURL('image/png'); };
