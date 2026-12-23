// characters.js -- the cast module.
//
// One blocky body, and hair, clothing, face and pose are swappable parts of it. Every film in this
// repo builds its people from here, so that making a new character is assembly and not a new job:
// the-seventh-boat needs six and the next film needs its own six, and that is the difference
// between a cast and six separate weeks of work.
//
// A Roblox avatar is boxes. That is not a compromise, it is the genre: the read comes from
// silhouette (hair, hat, coat), from colour, and from the face, and all three are cheap to swap and
// expensive to get wrong.
//
//   const person = createCharacter(THREE, {
//     height: 1.78, build: 1.0, skin: 0xd8b08a,
//     hair: { style: 'tied', color: 0x2a211c },
//     clothes: { type: 'apron', color: 0x3c4a52, color2: 0x8d8272 },
//     face: { state: 'neutral', variant: 2 },
//     pose: 'idle'
//   });
//   person.group.position.set(x, y, z);   // origin is at the feet
//   person.setFace('afraid'); person.setPose('oar');

export const HAIR = ['cropped', 'long', 'tied', 'cap', 'bald'];
export const CLOTHES = ['jumper', 'coat', 'apron', 'dress'];
export const FACES = ['neutral', 'afraid', 'grieving'];
export const POSES = ['idle', 'oar', 'raised'];

const DEFAULTS = {
  height: 1.78,
  build: 1.0,                 // 0.85 slim, 1.15 heavy
  skin: 0xd9b48c,
  hair: { style: 'cropped', color: 0x2a211c },
  clothes: { type: 'jumper', color: 0x4a5560, color2: 0x2f363d },
  face: { state: 'neutral', variant: 0 },
  pose: 'idle'
};

export function createCharacter(THREE, cfg = {}) {
  const c = {
    ...DEFAULTS, ...cfg,
    hair: { ...DEFAULTS.hair, ...(cfg.hair || {}) },
    clothes: { ...DEFAULTS.clothes, ...(cfg.clothes || {}) },
    face: { ...DEFAULTS.face, ...(cfg.face || {}) }
  };

  const B = c.build;
  // metres. Legs 0.80, torso 0.58, head 0.36 on a 1.74 m body; everything else scales off height.
  const k = c.height / 1.74;
  const LEG_H = 0.80 * k, TORSO_H = 0.58 * k, HEAD_H = 0.36 * k;
  const TORSO_W = 0.52 * k * B, TORSO_D = 0.30 * k * B;
  const HEAD_W = 0.34 * k, HEAD_D = 0.34 * k;
  const ARM_W = 0.15 * k * B, ARM_H = 0.62 * k, ARM_D = 0.17 * k * B;
  const LEG_W = 0.20 * k * B, LEG_D = 0.22 * k * B;

  const mat = (color, rough = 0.9) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.0 });
  const box = (w, h, d, m, x = 0, y = 0, z = 0) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o;
  };

  const group = new THREE.Group();
  const skinMat = mat(c.skin, 0.95);
  const clothMat = mat(c.clothes.color, 0.95);
  const cloth2Mat = mat(c.clothes.color2, 0.95);
  const hairMat = mat(c.hair.color, 0.95);

  // ---- legs, pivoted at the hip so a walk is a rotation and not a re-model
  const hipY = LEG_H;
  const legs = [];
  for (const sgn of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(sgn * LEG_W * 0.52, hipY, 0);
    pivot.add(box(LEG_W, LEG_H, LEG_D, cloth2Mat, 0, -LEG_H / 2, 0));
    pivot.add(box(LEG_W * 1.02, 0.10 * k, LEG_D * 1.12, mat(0x1d1a17, 0.9), 0, -LEG_H + 0.05 * k, 0.01 * k)); // boot
    group.add(pivot); legs.push(pivot);
  }

  // ---- torso
  const torso = new THREE.Group();
  torso.position.set(0, hipY, 0);
  group.add(torso);
  torso.add(box(TORSO_W, TORSO_H, TORSO_D, clothMat, 0, TORSO_H / 2, 0));

  // ---- clothing: shape and colour, not a tint on the same body
  const cloth = c.clothes;
  if (cloth.type === 'jumper') {
    // a heavy knit: a box over the torso, a rolled collar, and a rib at the hem
    torso.add(box(TORSO_W * 1.10, TORSO_H * 0.94, TORSO_D * 1.14, clothMat, 0, TORSO_H * 0.50, 0));
    torso.add(box(TORSO_W * 1.02, 0.06 * k, TORSO_D * 1.06, cloth2Mat, 0, TORSO_H * 0.06, 0));
    const collar = new THREE.Mesh(new THREE.TorusGeometry(TORSO_W * 0.24, 0.028 * k, 6, 14), cloth2Mat);
    collar.rotation.x = Math.PI / 2; collar.position.set(0, TORSO_H * 0.99, 0);
    collar.castShadow = true; torso.add(collar);
  } else if (cloth.type === 'coat') {
    // a coat is longer than the body: it hangs to the knee and it has a front edge
    torso.add(box(TORSO_W * 1.14, TORSO_H * 1.55, TORSO_D * 1.16, clothMat, 0, TORSO_H * 0.30, 0));
    torso.add(box(TORSO_W * 0.14, TORSO_H * 1.30, 0.02 * k, cloth2Mat, 0, TORSO_H * 0.35, TORSO_D * 0.60));
    for (const sgn of [-1, 1]) {   // lapels
      const lap = box(TORSO_W * 0.26, TORSO_H * 0.42, 0.02 * k, cloth2Mat, sgn * TORSO_W * 0.18, TORSO_H * 0.86, TORSO_D * 0.58);
      lap.rotation.z = sgn * 0.28; torso.add(lap);
    }
  } else if (cloth.type === 'apron') {
    // a dress under a work apron: the apron is a flat panel with two straps over the shoulders
    torso.add(box(TORSO_W * 1.06, TORSO_H * 1.05, TORSO_D * 1.08, clothMat, 0, TORSO_H * 0.52, 0));
    torso.add(box(TORSO_W * 0.70, TORSO_H * 1.10, 0.02 * k, cloth2Mat, 0, TORSO_H * 0.42, TORSO_D * 0.56));
    for (const sgn of [-1, 1]) {
      const strap = box(0.05 * k, TORSO_H * 0.72, 0.02 * k, cloth2Mat, sgn * TORSO_W * 0.24, TORSO_H * 0.72, TORSO_D * 0.52);
      strap.rotation.x = -0.10; torso.add(strap);
    }
  } else if (cloth.type === 'dress') {
    // a skirt that widens from the waist: four-sided, so it stays blocky
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(TORSO_W * 0.62, TORSO_W * 0.95, LEG_H * 0.72, 4, 1), clothMat);
    skirt.rotation.y = Math.PI / 4; skirt.position.set(0, -LEG_H * 0.30, 0);
    skirt.castShadow = true; skirt.receiveShadow = true; torso.add(skirt);
    torso.add(box(TORSO_W * 1.04, TORSO_H * 0.98, TORSO_D * 1.06, clothMat, 0, TORSO_H * 0.52, 0));
    torso.add(box(TORSO_W * 1.06, 0.05 * k, TORSO_D * 1.08, cloth2Mat, 0, TORSO_H * 0.06, 0));
  }

  // ---- arms, pivoted at the shoulder
  const shoulderY = hipY + TORSO_H * 0.92;
  const arms = [];
  for (const sgn of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(sgn * (TORSO_W / 2 + ARM_W * 0.55), shoulderY, 0);
    const sleeveH = ARM_H * 0.62;
    pivot.add(box(ARM_W, sleeveH, ARM_D, clothMat, 0, -sleeveH / 2, 0));
    pivot.add(box(ARM_W * 0.94, ARM_H - sleeveH, ARM_D * 0.94, skinMat, 0, -sleeveH - (ARM_H - sleeveH) / 2, 0));
    group.add(pivot); arms.push(pivot);
  }

  // ---- head and hair
  const head = new THREE.Group();
  head.position.set(0, shoulderY + HEAD_H * 0.5, 0);
  group.add(head);
  head.add(box(HEAD_W, HEAD_H, HEAD_D, skinMat, 0, 0, 0));
  // a neck, so the head is not floating on the shoulders
  group.add(box(0.12 * k, 0.10 * k, 0.12 * k, skinMat, 0, shoulderY + 0.02 * k, 0));

  const hairStyle = c.hair.style;
  if (hairStyle === 'cropped') {
    // a crop sits ON the head: no overhang, or it reads as a hat
    head.add(box(HEAD_W * 1.02, 0.085 * k, HEAD_D * 1.02, hairMat, 0, HEAD_H * 0.455, 0));
    head.add(box(HEAD_W * 1.02, HEAD_H * 0.30, 0.045 * k, hairMat, 0, HEAD_H * 0.20, -HEAD_D * 0.50));
    head.add(box(HEAD_W * 0.90, 0.045 * k, 0.03 * k, hairMat, 0, HEAD_H * 0.365, HEAD_D * 0.505));
  } else if (hairStyle === 'long') {
    head.add(box(HEAD_W * 1.08, 0.11 * k, HEAD_D * 1.08, hairMat, 0, HEAD_H * 0.44, 0));
    head.add(box(HEAD_W * 1.10, HEAD_H * 0.95, 0.07 * k, hairMat, 0, -HEAD_H * 0.20, -HEAD_D * 0.53));
    for (const sgn of [-1, 1]) {
      head.add(box(0.06 * k, HEAD_H * 1.25, HEAD_D * 0.85, hairMat, sgn * HEAD_W * 0.53, -HEAD_H * 0.32, -0.02 * k));
    }
    head.add(box(HEAD_W * 0.92, 0.05 * k, 0.04 * k, hairMat, 0, HEAD_H * 0.36, HEAD_D * 0.50));
  } else if (hairStyle === 'tied') {
    head.add(box(HEAD_W * 1.06, 0.10 * k, HEAD_D * 1.06, hairMat, 0, HEAD_H * 0.44, 0));
    head.add(box(HEAD_W * 1.04, HEAD_H * 0.30, 0.06 * k, hairMat, 0, HEAD_H * 0.20, -HEAD_D * 0.52));
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.075 * k, 10, 8), hairMat);
    bun.position.set(0, HEAD_H * 0.10, -HEAD_D * 0.62); bun.castShadow = true; head.add(bun);
    head.add(box(HEAD_W * 0.90, 0.05 * k, 0.04 * k, hairMat, 0, HEAD_H * 0.36, HEAD_D * 0.50));
  } else if (hairStyle === 'cap') {
    // a flat cap: crown, band and a brim over the eyes
    head.add(box(HEAD_W * 1.10, 0.09 * k, HEAD_D * 1.10, hairMat, 0, HEAD_H * 0.46, 0));
    head.add(box(HEAD_W * 1.12, 0.05 * k, HEAD_D * 1.12, mat(0x2a2622, 0.95), 0, HEAD_H * 0.38, 0));
    head.add(box(HEAD_W * 0.96, 0.02 * k, HEAD_D * 0.34, hairMat, 0, HEAD_H * 0.36, HEAD_D * 0.58));
  }

  // ---- face: a different arrangement per character and per state
  const faceGroup = new THREE.Group();
  faceGroup.position.set(0, 0, HEAD_D / 2 + 0.003);
  head.add(faceGroup);
  const eyeWhite = new THREE.MeshBasicMaterial({ color: 0xeae6de });
  const dark = new THREE.MeshBasicMaterial({ color: 0x161a20 });
  const plane = (w, h, m, x, y, z = 0) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    p.position.set(x, y, z); return p;
  };

  // per-character variation: eye spacing, eye size, mouth width and brow height all differ, so two
  // characters with the same face state are still two different faces
  const v = c.face.variant | 0;
  const vEye = [1.00, 0.92, 1.10, 0.96, 1.06][v % 5];
  const vSpace = [1.00, 1.14, 0.88, 1.08, 0.94][v % 5];
  const vMouth = [1.00, 0.86, 1.18, 0.92, 1.10][v % 5];
  const vBrow = [1.00, 0.80, 1.25, 0.90, 1.15][v % 5];

  function drawFace(state) {
    while (faceGroup.children.length) faceGroup.remove(faceGroup.children[0]);
    const ex = 0.085 * k * vSpace, ey = 0.045 * k;
    const ew = 0.085 * k * vEye, eh = 0.075 * k * vEye;
    let browTilt = 0, browY = ey + eh * 0.85, mouthW = 0.095 * k * vMouth, mouthH = 0.018 * k, mouthY = -0.105 * k;
    if (state === 'afraid') {
      browTilt = -0.42; browY = ey + eh * 1.15; mouthW = 0.055 * k; mouthH = 0.050 * k; mouthY = -0.115 * k;
    } else if (state === 'grieving') {
      browTilt = 0.34; browY = ey + eh * 0.80; mouthW = 0.080 * k; mouthH = 0.016 * k; mouthY = -0.120 * k;
    }
    for (const sgn of [-1, 1]) {
      const eyeH = state === 'grieving' ? eh * 0.55 : (state === 'afraid' ? eh * 1.25 : eh);
      faceGroup.add(plane(ew, eyeH, eyeWhite, sgn * ex, ey));
      const pw = ew * (state === 'afraid' ? 0.34 : 0.46), ph = eyeH * 0.55;
      faceGroup.add(plane(pw, ph, dark, sgn * ex, ey, 0.002));
      const brow = plane(ew * 1.15, 0.020 * k * vBrow, dark, sgn * ex, browY, 0.002);
      brow.rotation.z = sgn * browTilt;
      faceGroup.add(brow);
    }
    if (state === 'grieving') {
      // a mouth turned down: two short bars meeting at the middle
      for (const sgn of [-1, 1]) {
        const half = plane(mouthW * 0.52, mouthH, dark, sgn * mouthW * 0.26, mouthY + 0.004 * k, 0.002);
        half.rotation.z = sgn * 0.30; faceGroup.add(half);
      }
    } else if (state === 'afraid') {
      const o = new THREE.Mesh(new THREE.CircleGeometry(mouthW * 0.55, 12), dark);
      o.position.set(0, mouthY, 0.002); faceGroup.add(o);
    } else {
      faceGroup.add(plane(mouthW, mouthH, dark, 0, mouthY, 0.002));
    }
  }
  drawFace(c.face.state);

  // ---- poses: an idle that reads as standing, and the two the script actually needs
  function setPose(name) {
    const [l, r] = arms;
    l.rotation.set(0, 0, 0.10); r.rotation.set(0, 0, -0.10);
    legs[0].rotation.set(0, 0, 0); legs[1].rotation.set(0, 0, 0);
    if (name === 'oar') {           // one hand out in front, gripping an oar
      r.rotation.set(-1.15, 0, -0.18);
      l.rotation.set(-0.55, 0, 0.30);
      legs[0].rotation.x = 0.06; legs[1].rotation.x = -0.06;
    } else if (name === 'raised') { // a hand up: the wave, the greeting, the last look
      r.rotation.set(0, 0, -2.55);
      l.rotation.set(0, 0, 0.12);
    }
  }
  setPose(c.pose);

  return {
    group, head, torso, arms, legs,
    setFace: drawFace,
    setPose,
    config: c
  };
}
