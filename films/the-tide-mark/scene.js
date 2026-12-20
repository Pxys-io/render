// THE TIDE MARK - the film's own scene. One surface: twelve metres of quay wall with two hundred
// years of whitewash on it, the water in front of it, and the dusk the film ends on.
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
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
water.receiveShadow = true; scene.add(water);

// ---------------------------------------------------------------- the light
// the key sits low over the water, behind the camera's shoulder, so the paint catches and the stone
// between the marks stays dark: the whole film is one hour of light and this is it.
const key = new THREE.DirectionalLight(0xffd0a8, 2.1);
key.position.set(-7, 5.5, 14);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.left = -12; key.shadow.camera.right = 12;
key.shadow.camera.top = 8; key.shadow.camera.bottom = -3;
key.shadow.camera.near = 1; key.shadow.camera.far = 40;
key.shadow.bias = -0.0006;
scene.add(key);
scene.add(new THREE.HemisphereLight(0x4a5560, 0x1a1a18, 0.25));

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
export function placeCamera({ camZ = 9.2, camY = 1.72, fov = 30, lookY = 1.72 } = {}) {
  cam.fov = fov; cam.updateProjectionMatrix();
  cam.position.set(0, camY, camZ);
  cam.lookAt(0, lookY, 0);
}

window.SCENE = { THREE, scene, camera: cam, renderer, wall, placeCamera, key, get skyReady(){return skyReady;} };
window.READY = true;
window.SHOT = (opts = {}) => {
  placeCamera(opts);
  if (opts.keyScale !== undefined) key.intensity = 2.1 * opts.keyScale;
  renderer.render(scene, cam);
  return { ok: true, skyReady, lines: wall.heights.length, hero: wall.hero.heightMetres };
};
window.SHOTNOW = (opts = {}) => { window.SHOT(opts); return canvas.toDataURL('image/png'); };
