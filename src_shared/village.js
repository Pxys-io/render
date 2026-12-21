// village.js - buildVillage() from BlockVillage Studio, ported to r170.
// Built by Yousef with another agent; used here as the film's village builder with credit.
// Nothing here is ours; the port removes the app shell (UI, camera, controls, animation
// globals) and keeps the geometry. The village is built in code and is not described by the
// app's "Export Village" JSON - that JSON is the villager list, not the village.
import * as THREE from 'three';

function makeCobbleTexture(baseHex, lineHex, repeatX = 6, repeatY = 6) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = lineHex;
  ctx.fillRect(0, 0, 256, 256);
  const rows = 8, cols = 4;
  const rw = 256 / cols, rh = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (rw / 2);
    for (let col = -1; col <= cols; col++) {
      const shade = ((r * 7 + col * 13) % 5) * 4 - 8;
      ctx.fillStyle = baseHex;
      ctx.fillRect(col * rw + off + 3, r * rh + 3, rw - 6, rh - 6);
      ctx.fillStyle = shade > 0 ? `rgba(255,255,255,${shade / 90})` : `rgba(0,0,0,${-shade / 110})`;
      ctx.fillRect(col * rw + off + 3, r * rh + 3, rw - 6, rh - 6);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(col * rw + off + 5, r * rh + 5, rw - 10, 4);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if ('colorSpace' in tex) tex.colorSpace = THREE.SRGBColorSpace;   // r170: sRGBEncoding is gone
  else tex.encoding = THREE.sRGBEncoding;
  return tex;
}

function makeStudTexture(baseHex, dotHex) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 128, 128);
  const step = 32;
  for (let y = step / 2; y < 128; y += step) {
    for (let x = step / 2; x < 128; x += step) {
      ctx.fillStyle = 'rgba(0,0,0,0.09)';
      ctx.beginPath(); ctx.arc(x + 2, y + 2, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = dotHex;
      ctx.beginPath(); ctx.arc(x, y, 8.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.beginPath(); ctx.arc(x - 2, y - 2, 4, 0, Math.PI * 2); ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  if ('colorSpace' in tex) tex.colorSpace = THREE.SRGBColorSpace;   // r170: sRGBEncoding is gone
  else tex.encoding = THREE.sRGBEncoding;
  return tex;
}

function addBox(parent, w, h, d, color, x, y, z, rx = 0, ry = 0, rz = 0, matOpts = {}) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05, ...matOpts });
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function addSphere(parent, r, color, x, y, z, sx = 1, sy = 1, sz = 1, opts = {}) {
  const geo = new THREE.SphereGeometry(r, 20, 14);
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0.04, ...opts });
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

export function buildVillage() {
  const villageGroup = new THREE.Group();
  const fountainDrops = [];
  const lampLights = [];
  let windmillSails = null;
  // Grass Baseplate with stud texture
  const groundMat = new THREE.MeshStandardMaterial({
    map: makeStudTexture('#5aa948', '#4e963d'),
    roughness: 0.85, metalness: 0.02
  });
  const ground = new THREE.Mesh(new THREE.BoxGeometry(58, 1.2, 58), groundMat);
  ground.position.y = -0.6;
  ground.receiveShadow = true;
  villageGroup.add(ground);

  // Dirt border slab
  addBox(villageGroup, 58.6, 0.9, 58.6, 0x8b5a2b, 0, -1.05, 0, 0, 0, 0, { roughness: 0.9 });

  // Central cobblestone plaza
  const cobbleTex = makeCobbleTexture('#8d97a8', '#475569', 9, 9);
  const plaza = new THREE.Mesh(
    new THREE.CylinderGeometry(9.2, 9.6, 0.14, 48),
    new THREE.MeshStandardMaterial({ map: cobbleTex, roughness: 0.82 })
  );
  plaza.position.y = 0.05;
  plaza.receiveShadow = true;
  villageGroup.add(plaza);

  const innerRing = new THREE.Mesh(
    new THREE.CylinderGeometry(5.6, 5.6, 0.16, 32),
    new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.78 })
  );
  innerRing.position.y = 0.055;
  innerRing.receiveShadow = true;
  villageGroup.add(innerRing);

  // Central Fountain
  const fBase = new THREE.Mesh(
    new THREE.CylinderGeometry(2.1, 2.3, 0.65, 16),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.55 })
  );
  fBase.position.y = 0.35; fBase.castShadow = true; fBase.receiveShadow = true;
  villageGroup.add(fBase);

  const water = new THREE.Mesh(
    new THREE.CylinderGeometry(1.75, 1.75, 0.12, 16),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.15, metalness: 0.25, emissive: 0x0284c7, emissiveIntensity: 0.2 })
  );
  water.position.y = 0.66;
  villageGroup.add(water);

  const pillar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.45, 1.6, 12),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.5 })
  );
  pillar.position.y = 1.25; pillar.castShadow = true;
  villageGroup.add(pillar);

  const bowl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.85, 0.45, 0.25, 12),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.5 })
  );
  bowl.position.y = 1.9; bowl.castShadow = true;
  villageGroup.add(bowl);

  for (let i = 0; i < 10; i++) {
    const drop = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.18, 0.18),
      new THREE.MeshStandardMaterial({ color: 0xbae6fd, emissive: 0x38bdf8, emissiveIntensity: 0.3 })
    );
    drop.userData = { angle: (i / 10) * Math.PI * 2, speed: 1.5 + (i % 3) * 0.3 };
    villageGroup.add(drop);
    fountainDrops.push(drop);
  }

  // Stone Paths radiating from plaza
  const pathDirs = [[0, 12.5, 2.8, 9], [0, -12.5, 2.8, 9], [12.5, 0, 9, 2.8], [-12.5, 0, 9, 2.8]];
  pathDirs.forEach(([x, z, w, d]) => {
    const p = addBox(villageGroup, w, 0.1, d, 0xc7c3bd, x, 0.04, z, 0, 0, 0, { roughness: 0.88 });
    p.castShadow = false;
  });

  // Helper to build a cute Lego-style village house
  function buildHouse(x, z, rotY, opts) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const { w, h, d, wall, roof, door, trim } = opts;

    // Foundation
    addBox(g, w + 0.3, 0.35, d + 0.3, 0x94a3b8, 0, 0.175, 0);
    // Main walls
    addBox(g, w, h, d, wall, 0, 0.35 + h / 2, 0);
    // Door
    addBox(g, 1.3, 2.1, 0.2, door || 0x78350f, 0, 0.35 + 1.05, d / 2 + 0.05);
    addBox(g, 0.16, 0.16, 0.16, 0xfacc15, 0.42, 1.35, d / 2 + 0.18);
    // Detailed Windows with mullions & flower boxes
    const winPositions = [-w / 3.2, w / 3.2];
    winPositions.forEach(wx => {
      const wy = 0.35 + h * 0.56;
      addBox(g, 1.08, 1.08, 0.16, trim || 0xf8fafc, wx, wy, d / 2 + 0.04);
      addBox(g, 0.84, 0.84, 0.18, 0x7dd3fc, wx, wy, d / 2 + 0.06, 0, 0, 0, { emissive: 0x0284c7, emissiveIntensity: 0.22, roughness: 0.15, metalness: 0.2 });
      // Window cross mullions
      addBox(g, 0.84, 0.06, 0.21, trim || 0xf8fafc, wx, wy, d / 2 + 0.07);
      addBox(g, 0.06, 0.84, 0.21, trim || 0xf8fafc, wx, wy, d / 2 + 0.07);
      // Window flower box, on a sill that stands proud of the wall
      addBox(g, 1.22, 0.09, 0.3, trim || 0xf8fafc, wx, wy - 0.5, d / 2 + 0.1);
      addBox(g, 1.06, 0.22, 0.34, 0x78350f, wx, wy - 0.62, d / 2 + 0.16);
      [-0.3, 0, 0.3].forEach((fx, fi) => {
        addSphere(g, 0.11, [0xf43f5e, 0xfacc15, 0xa855f7][fi], wx + fx, wy - 0.44, d / 2 + 0.18);
      });
    });
    // HIS HOUSE, GIVEN DEPTH (main, 20:15): next to modelled buildings it read as cardboard. It keeps
    // his own construction - the same stepped roof, the same window with its flower box - and gains
    // the things that make a facade read at eye level: eaves that overhang the wall, a sill band under
    // the windows, a canopy over the door and two steps up to it.
    addBox(g, w + 1.1, 0.16, d + 1.1, roof, 0, 0.35 + h + 0.05, 0);            // eaves
    addBox(g, w + 0.5, 0.12, d + 0.5, trim || 0xf8fafc, 0, 0.35 + h - 0.04, 0); // cornice
    addBox(g, 1.9, 0.14, 0.8, roof, 0, 0.35 + 2.42, d / 2 + 0.34);              // door canopy
    addBox(g, 1.75, 0.16, 0.55, 0x94a3b8, 0, 0.08, d / 2 + 0.42);               // step
    addBox(g, 1.95, 0.16, 0.35, 0x94a3b8, 0, 0.24, d / 2 + 0.32);               // upper step
    // Stepped Lego Roof
    const layers = 4;
    for (let i = 0; i < layers; i++) {
      const f = 1 - i * 0.2;
      addBox(g, (w + 0.8) * f, 0.55, d + 0.65, roof, 0, 0.35 + h + 0.27 + i * 0.5, 0);
    }
    // Chimney
    addBox(g, 0.7, 1.4, 0.7, 0x64748b, w * 0.28, 0.35 + h + 1.5, -d * 0.22);
    villageGroup.add(g);
    return g;
  }

  // Town Hall (North)
  const hall = buildHouse(0, -14.5, 0, { w: 7.4, h: 4.5, d: 5.2, wall: 0xfef3c7, roof: 0xdc2626, door: 0x451a03 });
  // Clock tower on Town Hall
  addBox(hall, 2.6, 3.8, 2.6, 0xfef3c7, 0, 7.6, -0.5);
  addBox(hall, 3.0, 0.5, 3.0, 0xb91c1c, 0, 9.7, -0.5);
  addBox(hall, 2.1, 0.6, 2.1, 0xdc2626, 0, 10.25, -0.5);
  addBox(hall, 1.1, 0.7, 1.1, 0xdc2626, 0, 10.85, -0.5);
  const clockFace = new THREE.Mesh(
    new THREE.CylinderGeometry(0.65, 0.65, 0.16, 16),
    new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfef08a, emissiveIntensity: 0.22 })
  );
  clockFace.rotation.x = Math.PI / 2;
  clockFace.position.set(0, 8.2, 0.85);
  hall.add(clockFace);

  // Cozy Bakery (West)
  const bakery = buildHouse(-13.8, 2.2, Math.PI / 2, { w: 5.4, h: 3.6, d: 4.4, wall: 0xfde68a, roof: 0xea580c, door: 0x92400e });
  for (let i = 0; i < 5; i++) {
    addBox(bakery, 0.9, 0.16, 1.35, i % 2 === 0 ? 0xe11d48 : 0xffffff, -1.8 + i * 0.9, 2.75, 2.8, 0.28, 0, 0);
  }

  // Blue Cottage (NW)
  buildHouse(-12.2, -10.2, Math.PI / 4, { w: 5.2, h: 3.5, d: 4.2, wall: 0xbae6fd, roof: 0x1d4ed8, door: 0x1e3a8a });

  // Workshop / Forge (East)
  buildHouse(14.0, -3.5, -Math.PI / 2, { w: 5.6, h: 3.8, d: 4.5, wall: 0xe2e8f0, roof: 0x334155, door: 0x1e293b });

  // Pastel Flower Shop (SE)
  const flowerShop = buildHouse(12.2, 10.2, -Math.PI * 0.72, { w: 5.0, h: 3.2, d: 4.0, wall: 0xfce7f3, roof: 0x9333ea, door: 0x831843 });
  addBox(flowerShop, 3.6, 0.45, 0.8, 0x92400e, 0, 0.55, 2.55);
  [0xf43f5e, 0xfacc15, 0xa855f7, 0x38bdf8].forEach((fc, idx) => {
    addBox(flowerShop, 0.45, 0.45, 0.45, fc, -1.2 + idx * 0.8, 0.95, 2.55);
  });

  // Windmill (NE)
  const mill = new THREE.Group();
  mill.position.set(12.5, 0, -12.5);
  mill.rotation.y = -Math.PI / 4;
  addBox(mill, 3.8, 4.0, 3.8, 0xf5f5f4, 0, 2.0, 0);
  addBox(mill, 3.0, 3.6, 3.0, 0xf5f5f4, 0, 5.6, 0);
  addBox(mill, 3.5, 0.6, 3.5, 0x15803d, 0, 7.6, 0);
  addBox(mill, 2.4, 0.8, 2.4, 0x16a34a, 0, 8.2, 0);
  addBox(mill, 1.2, 0.8, 1.2, 0x166534, 0, 8.9, 0);
  windmillSails = new THREE.Group();
  windmillSails.position.set(0, 6.2, 1.75);
  addBox(windmillSails, 0.45, 0.45, 0.45, 0x78350f, 0, 0, 0);
  for (let i = 0; i < 4; i++) {
    const blade = new THREE.Group();
    blade.rotation.z = (i * Math.PI) / 2;
    addBox(blade, 0.22, 3.6, 0.14, 0x78350f, 0, 1.9, 0);
    addBox(blade, 0.95, 2.8, 0.08, 0xfef3c7, 0.55, 2.2, 0.02);
    windmillSails.add(blade);
  }
  mill.add(windmillSails);
  villageGroup.add(mill);

  // Market stall (SW)
  const stall = new THREE.Group();
  stall.position.set(-10.5, 0, 10.2);
  stall.rotation.y = Math.PI * 0.75;
  addBox(stall, 3.8, 1.0, 1.5, 0x92400e, 0, 0.5, 0);
  addBox(stall, 0.2, 2.6, 0.2, 0x78350f, -1.7, 1.3, -0.6);
  addBox(stall, 0.2, 2.6, 0.2, 0x78350f, 1.7, 1.3, -0.6);
  for (let i = 0; i < 4; i++) {
    addBox(stall, 0.96, 0.18, 2.2, i % 2 === 0 ? 0x0ea5e9 : 0xffffff, -1.45 + i * 0.96, 2.7, 0.1, 0.22, 0, 0);
  }
  [0xef4444, 0x22c55e, 0xfacc15, 0xf97316].forEach((c, i) => {
    addBox(stall, 0.55, 0.45, 0.55, c, -1.1 + i * 0.74, 1.2, 0.15);
  });
  villageGroup.add(stall);

  // Blocky Lego Trees
  const treeCoords = [
    [-5.6, -13.4, 'pine'], [-18.5, -5.5, 'oak'], [-17.5, 8.8, 'pine'],
    [8.8, -9.2, 'oak'], [18.5, 4.2, 'pine'], [17.0, 13.5, 'oak'],
    [-5.2, 14.5, 'oak'], [6.0, 14.2, 'pine'], [-15.2, -16.2, 'pine'],
    [16.8, -16.0, 'oak'], [-6.5, -17.5, 'pine'], [6.5, -17.0, 'oak']
  ];
  treeCoords.forEach(([tx, tz, type]) => {
    const t = new THREE.Group();
    t.position.set(tx, 0, tz);
    if (type === 'pine') {
      addBox(t, 0.7, 2.0, 0.7, 0x78350f, 0, 1.0, 0);
      addBox(t, 3.0, 1.1, 3.0, 0x15803d, 0, 2.3, 0);
      addBox(t, 2.2, 1.1, 2.2, 0x16a34a, 0, 3.3, 0);
      addBox(t, 1.3, 1.1, 1.3, 0x22c55e, 0, 4.2, 0);
    } else {
      addBox(t, 0.8, 2.2, 0.8, 0x854d0e, 0, 1.1, 0);
      addBox(t, 2.8, 2.0, 2.8, 0x4ade80, 0, 3.0, 0);
      addBox(t, 2.0, 0.9, 2.0, 0x22c55e, 0, 4.2, 0);
    }
    villageGroup.add(t);
  });

  // Benches around the plaza
  [[0, 7.6, 0], [0, -7.6, Math.PI], [7.6, 0, -Math.PI / 2], [-7.6, 0, Math.PI / 2]].forEach(([bx, bz, rot]) => {
    const b = new THREE.Group();
    b.position.set(bx, 0, bz);
    b.rotation.y = rot;
    addBox(b, 2.0, 0.16, 0.65, 0xa16207, 0, 0.55, 0);
    addBox(b, 2.0, 0.55, 0.14, 0x854d0e, 0, 0.95, -0.25);
    addBox(b, 0.18, 0.5, 0.55, 0x334155, -0.78, 0.25, 0);
    addBox(b, 0.18, 0.5, 0.55, 0x334155, 0.78, 0.25, 0);
    villageGroup.add(b);
  });

  // Street Lamps (glow softly in Sunset / Night)
  [[6.4, 6.4], [-6.4, 6.4], [6.4, -6.4], [-6.4, -6.4]].forEach(([lx, lz]) => {
    addBox(villageGroup, 0.28, 3.6, 0.28, 0x1e293b, lx, 1.8, lz);
    const bulb = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.55, 0.55),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 0.25 })
    );
    bulb.position.set(lx, 3.7, lz);
    villageGroup.add(bulb);
    const pt = new THREE.PointLight(0xfde047, 0, 12);
    pt.position.set(lx, 3.6, lz);
    // scene.add(pt) dropped: the port returns the lights instead of adding to a scene
    lampLights.push({ light: pt, bulb });
  });

  // The demo scene's flower cubes stood here: sixteen coloured boxes at the four corners of the
  // plaza. They were his studio's placeholder, not props, and a placeholder reads as one - so they
  // are gone and src_shared/town.js stands real objects there instead.

  // Floating blocky clouds
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, flatShading: true });
  [[-16, 15, -14], [14, 16, -12], [0, 17.5, -20], [18, 14.5, 10], [-18, 15.5, 8]].forEach(([cx, cy, cz]) => {
    const cg = new THREE.Group();
    cg.position.set(cx, cy, cz);
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(5.5, 1.2, 2.8), cloudMat);
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.1, 2.2), cloudMat);
    b2.position.set(-0.6, 0.9, 0);
    cg.add(b1, b2);
    villageGroup.add(cg);
  });
  return { group: villageGroup, fountainDrops, lampLights, windmillSails };
}

function makeSkyDomeTexture(topHex, midHex, botHex) {
  const c = document.createElement('canvas');
  c.width = 16; c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0.0, topHex);
  g.addColorStop(0.55, midHex);
  g.addColorStop(1.0, botHex);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 16, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}


// His daylight, at his own values: the app's sky dome, hemisphere, sun and fill, and its exposure.
// Nothing here is invented; these are the numbers the file sets at lines 886-925 and 972-978.
export function villageDaylight(scene, renderer) {
  scene.background = new THREE.Color(0x9bd6ff);
  scene.fog = new THREE.Fog(0x9bd6ff, 34, 85);
  if (renderer) {
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    if ('outputColorSpace' in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace;
  }
  const hemi = new THREE.HemisphereLight(0xdff4ff, 0x628c4b, 0.82);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff6e0, 1.15);
  sun.position.set(18, 28, 16);
  sun.castShadow = true;
  sun.shadow.mapSize.width = 1024; sun.shadow.mapSize.height = 1024;
  sun.shadow.camera.near = 2; sun.shadow.camera.far = 75;
  const d = 24;
  sun.shadow.camera.left = -d; sun.shadow.camera.right = d;
  sun.shadow.camera.top = d; sun.shadow.camera.bottom = -d;
  sun.shadow.bias = -0.0008;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0x9cc9ff, 0.35);
  fill.position.set(-16, 12, -14);
  scene.add(fill);
  const skyMat = new THREE.MeshBasicMaterial({
    map: makeSkyDomeTexture('#2f80ed', '#8fd3fe', '#eef9ff'),
    side: THREE.BackSide, depthWrite: false
  });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(95, 24, 16), skyMat);
  scene.add(skyDome);
  return { hemi, sun, fill, skyDome, skyMat };
}
