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
  clothes: { type: 'jumper', color: 0x4a5560, color2: 0x2f363d, legs: 0x2b2d33 },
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
  // A DARK SURFACE THAT CRUSHES TO ZERO IS A HOLE IN THE FIGURE. Hair at 0x2b2119 under a backlit
  // harbour rendered at 0 to 8 of 255, so the head read as a hole cut out of the picture. A character
  // surface keeps a floor value: anything darker than the floor is lifted towards a warm grey, and the
  // lift is worked in sRGB bytes rather than in the renderer's linear working space, because a small
  // linear change is a large change in the shadows and the first attempt at this turned a navy jumper
  // into a tan one.
  const liftTo = (hex, minL, amount) => {
    const r = (hex >> 16) & 255, g = (hex >> 8) & 255, b = hex & 255;
    const L = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    if (L >= minL) return hex;
    const t = ((minL - L) / minL) * amount;
    const mix = (v, target) => Math.max(0, Math.min(255, Math.round(v + (target - v) * t)));
    return (mix(r, 146) << 16) | (mix(g, 132) << 8) | mix(b, 120);
  };
  const floorMat = (color, rough = 0.9, minL = 0.085, amount = 0.45) => {
    const c0 = new THREE.Color(color);
    return mat(liftTo(c0.getHex(), minL, amount), rough);
  };
  const box = (w, h, d, m, x = 0, y = 0, z = 0) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o;
  };

  const group = new THREE.Group();
  const skinMat = floorMat(c.skin, 0.95);
  const clothMat = floorMat(c.clothes.color, 0.95);
  const cloth2Mat = floorMat(c.clothes.color2, 0.95);
  const legMat = floorMat(c.clothes.legs !== undefined ? c.clothes.legs : 0x2b2d33, 0.95);
  const hairMat = floorMat(c.hair.color, 0.95, 0.13, 0.45);   // hair carries the highest floor: it was the hole
  // HAIR HAS A TOP AND A SIDE. A single dark value over the whole head is a slab, and hair is what he
  // judges these films on. The crown catches the sky and the sides do not, so the crown is a lighter
  // value of the same colour and the sides stay dark: two values and a line between them.
  const hairLitMat = floorMat(new THREE.Color(c.hair.color).multiplyScalar(1.9).getHex(), 0.95, 0.30, 0.55);
  // a sleeve in the same value as the body disappears from behind: the arm has to read as an arm
  // from every side, not only from the front where the sleeve panel is lighter than the back
  const sleeveMat = floorMat(new THREE.Color(c.clothes.color).multiplyScalar(0.82).getHex(), 0.95);

  // ---- legs, pivoted at the hip so a walk is a rotation and not a re-model
  const hipY = LEG_H;
  const legs = [];
  // A LEG HAS A KNEE. One box from hip to boot cannot sit down: rotated at the hip it is a plank
  // sticking out horizontally, and a man at a table then has his legs through it. Two parts, hinged
  // at the knee, is the difference between a figure that can be seated and one that cannot - and it
  // changes nothing when he is standing, because a straight leg is a straight leg.
  const THIGH = LEG_H * 0.52, SHIN = LEG_H - THIGH;
  const knees = [];
  for (const sgn of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(sgn * LEG_W * 0.62, hipY, 0);
    pivot.add(box(LEG_W, THIGH, LEG_D, legMat, 0, -THIGH / 2, 0));
    const knee = new THREE.Group();
    knee.position.set(0, -THIGH, 0);
    knee.add(box(LEG_W * 0.94, SHIN, LEG_D * 0.94, legMat, 0, -SHIN / 2, 0));
    // a boot in leather, not a darker trouser: waist-to-floor was one column, and a figure needs a
    // stance. It is taller than an ankle and it stands proud of the trouser leg.
    knee.add(box(LEG_W * 1.12, 0.17 * k, LEG_D * 1.20, mat(0x3b2b1e, 0.85), 0, -SHIN + 0.085 * k, 0.012 * k));
    knee.add(box(LEG_W * 1.16, 0.035 * k, LEG_D * 1.24, mat(0x120f0d, 0.9), 0, -SHIN + 0.017 * k, 0.012 * k)); // sole
    pivot.add(knee);
    group.add(pivot); legs.push(pivot); knees.push(knee);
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
    torso.add(box(TORSO_W * 1.02, TORSO_H * 0.94, TORSO_D * 1.10, clothMat, 0, TORSO_H * 0.50, 0));
    torso.add(box(TORSO_W * 1.02, 0.06 * k, TORSO_D * 1.06, cloth2Mat, 0, TORSO_H * 0.06, 0));
    const collar = new THREE.Mesh(new THREE.TorusGeometry(TORSO_W * 0.24, 0.028 * k, 6, 14), cloth2Mat);
    collar.rotation.x = Math.PI / 2; collar.position.set(0, TORSO_H * 0.99, 0);
    collar.castShadow = true; torso.add(collar);
  } else if (cloth.type === 'coat') {
    // a coat hangs to the knee. It is a garment you can name: a shirt showing in the opening, two
    // front panels with a gap between them, a collar, a hem, and cuffs. A single dark strip down the
    // middle of a dark slab reads as a necktie, which is what the first pass looked like.
    const coatH = TORSO_H * 1.55, coatMid = TORSO_H * 0.30;
    torso.add(box(TORSO_W * 1.14, coatH, TORSO_D * 1.16, clothMat, 0, coatMid, 0));
    torso.add(box(TORSO_W * 0.46, TORSO_H * 0.60, 0.02 * k, cloth2Mat, 0, TORSO_H * 0.72, TORSO_D * 0.585)); // shirt
    for (const sgn of [-1, 1]) {   // the coat's own front, standing proud of the shirt with a gap
      torso.add(box(TORSO_W * 0.32, coatH * 0.98, 0.035 * k, clothMat, sgn * TORSO_W * 0.43, coatMid, TORSO_D * 0.60));
    }
    torso.add(box(TORSO_W * 0.88, TORSO_H * 0.15, TORSO_D * 1.04, cloth2Mat, 0, TORSO_H * 1.00, 0));       // collar
    torso.add(box(TORSO_W * 1.16, 0.05 * k, TORSO_D * 1.18, cloth2Mat, 0, coatMid - coatH / 2 + 0.025 * k, 0)); // hem
  } else if (cloth.type === 'apron') {
    // a dress under a work apron. The apron is a garment, not a tint: it is lighter than the dress,
    // it stands off it, and it has a hem, a pocket and two straps you can see against the cloth
    torso.add(box(TORSO_W * 1.06, TORSO_H * 1.05, TORSO_D * 1.08, clothMat, 0, TORSO_H * 0.52, 0));
    // the waist: a band that bridges the torso and the skirt, so the join is a join and not a step
    torso.add(box(TORSO_W * 1.12, 0.10 * k, TORSO_D * 1.14, cloth2Mat, 0, 0.03 * TORSO_H, 0));
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(TORSO_W * 0.76, TORSO_W * 0.98, LEG_H * 0.70, 4, 1), clothMat);
    skirt.rotation.y = Math.PI / 4; skirt.position.set(0, -LEG_H * 0.28, 0);
    skirt.castShadow = true; skirt.receiveShadow = true; torso.add(skirt);
    // the apron's skirt: a pale panel over the front of the dress skirt, flaring with it, so the
    // apron is a garment over the skirt and not a bib that stops at the waist
    const sTop = TORSO_W * 0.66 * Math.SQRT1_2, sBot = TORSO_W * 0.98 * Math.SQRT1_2;
    const sH = LEG_H * 0.72, dD = sBot - sTop;
    const apronSkirt = box(TORSO_W * 0.64, Math.hypot(sH, dD) * 0.88, 0.03 * k,
      mat(c.clothes.color2, 0.95), 0, -LEG_H * 0.26, (sTop + sBot) / 2 + 0.03 * k);
    apronSkirt.rotation.x = -Math.atan2(dD, sH);
    torso.add(apronSkirt);
    const panelW = TORSO_W * 0.66, panelH = TORSO_H * 1.02;
    torso.add(box(panelW, panelH, 0.03 * k, cloth2Mat, 0, TORSO_H * 0.40, TORSO_D * 0.56));
    torso.add(box(panelW * 1.06, 0.035 * k, 0.035 * k, mat(c.clothes.color2, 0.95), 0, TORSO_H * 0.40 - panelH / 2, TORSO_D * 0.565)); // hem
    torso.add(box(panelW * 0.46, 0.16 * k, 0.035 * k, mat(c.clothes.color2, 0.95), 0, TORSO_H * 0.62, TORSO_D * 0.575));               // pocket
    for (const sgn of [-1, 1]) {
      const strap = box(0.055 * k, TORSO_H * 0.66, 0.02 * k, mat(c.clothes.color2, 0.95), sgn * TORSO_W * 0.22, TORSO_H * 0.74, TORSO_D * 0.585);
      strap.rotation.x = -0.08; torso.add(strap);
    }
    torso.add(box(TORSO_W * 0.34, 0.045 * k, 0.02 * k, mat(c.clothes.color2, 0.95), 0, TORSO_H * 0.94, TORSO_D * 0.585)); // neck strap
  } else if (cloth.type === 'dress') {
    // a skirt that widens from the waist: four-sided, so it stays blocky
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(TORSO_W * 0.72, TORSO_W * 0.95, LEG_H * 0.72, 4, 1), clothMat);
    skirt.rotation.y = Math.PI / 4; skirt.position.set(0, -LEG_H * 0.30, 0);
    skirt.castShadow = true; skirt.receiveShadow = true; torso.add(skirt);
    torso.add(box(TORSO_W * 1.04, TORSO_H * 0.98, TORSO_D * 1.06, clothMat, 0, TORSO_H * 0.52, 0));
    torso.add(box(TORSO_W * 1.12, 0.10 * k, TORSO_D * 1.14, cloth2Mat, 0, 0.03 * TORSO_H, 0));
  }

  // ---- a second and a third value on the body, for every garment. A torso is one flat quad and a flat
  // quad is one value however it is lit, so the values that make a body read have to come from the
  // garment: a yoke across the shoulders, a hem band, and a seam down each side for the silhouette.
  const yokeMat = floorMat(new THREE.Color(cloth.color).multiplyScalar(1.28).getHex(), 0.95);
  const hemMat  = floorMat(new THREE.Color(cloth.color).multiplyScalar(0.72).getHex(), 0.95);
  torso.add(box(TORSO_W * 1.045, TORSO_H * 0.26, TORSO_D * 1.125, yokeMat, 0, TORSO_H * 0.84, 0));
  torso.add(box(TORSO_W * 1.05, 0.075 * k, TORSO_D * 1.13, hemMat, 0, TORSO_H * 0.045, 0));
  for (const sgn of [-1, 1]) {
    torso.add(box(0.022 * k, TORSO_H * 0.62, TORSO_D * 1.105, hemMat, sgn * TORSO_W * 0.515, TORSO_H * 0.46, 0));
  }

  // ---- arms, pivoted at the shoulder
  const shoulderY = hipY + TORSO_H * 0.92;
  const arms = [];
  const forearms = [];
  for (const sgn of [-1, 1]) {
    const pivot = new THREE.Group();
    // the garment's own half-width decides where the shoulder is: an arm inside the garment is not
    // an arm, it is a hand hanging under a slab
    const GIRTH = { jumper: 0.51, coat: 0.57, apron: 0.53, dress: 0.52 };
    const halfG = TORSO_W * (GIRTH[cloth.type] || 0.52);
    pivot.position.set(sgn * (halfG + ARM_W * 0.52), shoulderY, 0);
    // the sleeve runs to the wrist and the hand continues out of it: no pale box hanging in air
    const handH = ARM_H * 0.13, sleeveH = ARM_H - handH;
    // a coat's sleeve is a different value from its body, or the arm disappears into the coat and
    // the hand looks like a box hanging in the air
    const upperH = sleeveH * 0.52, foreH = sleeveH - upperH;
    pivot.add(box(ARM_W, upperH, ARM_D, sleeveMat, 0, -upperH / 2, 0));
    // a shoulder cap: the sleeve has to break the silhouette at the joint, or from behind the arm is
    // a straight drop inside the torso and only the hand shows
    pivot.add(box(ARM_W * 1.16, 0.085 * k, ARM_D * 1.16, sleeveMat, 0, -0.042 * k, 0));
    // THE FOREARM IS ITS OWN PART, hinged at the elbow and a value lighter than the sleeve. One box from
    // shoulder to wrist is a plank: one normal, so one value, and a silhouette with no bend in it. The
    // elbow is where an arm reads as an arm, and the cuff is where the eye finds the end of the sleeve.
    const fore = new THREE.Group();
    fore.position.set(0, -upperH, 0);
    fore.rotation.x = -0.13;                      // a slight natural bend, forward
    const foreMat = floorMat(new THREE.Color(cloth.color).multiplyScalar(1.24).getHex(), 0.95);
    fore.add(box(ARM_W * 0.93, foreH, ARM_D * 0.93, foreMat, 0, -foreH / 2, 0));
    fore.add(box(ARM_W * 1.04, 0.045 * k, ARM_D * 1.04, cloth2Mat, 0, -foreH + 0.022 * k, 0));      // cuff
    fore.add(box(ARM_W * 0.88, handH, ARM_D * 0.88, skinMat, 0, -foreH - handH / 2 + 0.004, 0));    // hand
    pivot.add(fore); forearms.push(fore);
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
    head.add(box(HEAD_W * 1.02, 0.085 * k, HEAD_D * 1.02, hairLitMat, 0, HEAD_H * 0.455, 0));
    head.add(box(HEAD_W * 1.02, HEAD_H * 0.30, 0.045 * k, hairMat, 0, HEAD_H * 0.20, -HEAD_D * 0.50));
    head.add(box(HEAD_W * 0.90, 0.045 * k, 0.03 * k, hairMat, 0, HEAD_H * 0.365, HEAD_D * 0.505));
  } else if (hairStyle === 'long') {
    // long hair falls PAST the shoulder line, in front of it, so it reads against the dress:
    // a crown low enough not to be a cap, a back panel to mid-back, and a strand each side that
    // hangs clear of the shoulder
    head.add(box(HEAD_W * 1.01, 0.035 * k, HEAD_D * 1.01, hairLitMat, 0, HEAD_H * 0.49, 0));
    head.add(box(HEAD_W * 1.02, HEAD_H * 0.62, 0.05 * k, hairMat, 0, HEAD_H * 0.16, -HEAD_D * 0.505));
    // the parting: two side panels that come forward over the temples, so the front of the head is
    // a hairline and not a band
    for (const sgn of [-1, 1]) {
      const side = box(0.045 * k, HEAD_H * 0.72, HEAD_D * 0.98, hairMat, sgn * HEAD_W * 0.485, HEAD_H * 0.10, 0);
      side.rotation.z = sgn * 0.05; head.add(side);
    }
    head.add(box(HEAD_W * 0.98, 0.86 * k, 0.06 * k, hairMat, 0, -0.30 * k, -HEAD_D * 0.54));  // back, to mid-back
    for (const sgn of [-1, 1]) {
      // the strand: starts at the temple, crosses the shoulder line, ends at the chest
      head.add(box(0.042 * k, 0.80 * k, HEAD_D * 0.26, hairMat, sgn * HEAD_W * 0.56, -0.25 * k, HEAD_D * 0.16));
      head.add(box(0.055 * k, 0.34 * k, 0.05 * k, hairMat, sgn * HEAD_W * 0.52, HEAD_H * 0.18, -HEAD_D * 0.38));
    }
    head.add(box(HEAD_W * 0.94, 0.045 * k, 0.035 * k, hairMat, 0, HEAD_H * 0.40, HEAD_D * 0.50));  // fringe
  } else if (hairStyle === 'tied') {
    head.add(box(HEAD_W * 1.03, 0.05 * k, HEAD_D * 1.03, hairLitMat, 0, HEAD_H * 0.47, 0));
    head.add(box(HEAD_W * 1.04, HEAD_H * 0.45, 0.06 * k, hairMat, 0, HEAD_H * 0.18, -HEAD_D * 0.52));
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.075 * k, 10, 8), hairMat);
    bun.position.set(0, HEAD_H * 0.10, -HEAD_D * 0.62); bun.castShadow = true; head.add(bun);
    head.add(box(HEAD_W * 0.90, 0.05 * k, 0.04 * k, hairMat, 0, HEAD_H * 0.36, HEAD_D * 0.50));
  } else if (hairStyle === 'cap') {
    // a flat cap: crown, band and a brim over the eyes
    head.add(box(HEAD_W * 1.03, 0.085 * k, HEAD_D * 1.03, hairLitMat, 0, HEAD_H * 0.46, 0));
    // a crown seam: a band of the darker hair over the lit crown, so the cap is not one plate
    head.add(box(HEAD_W * 1.035, 0.018 * k, HEAD_D * 1.035, hairMat, 0, HEAD_H * 0.487, 0));
    head.add(box(HEAD_W * 1.05, 0.045 * k, HEAD_D * 1.05, floorMat(0x2a2622, 0.95), 0, HEAD_H * 0.385, 0));
    head.add(box(HEAD_W * 0.90, 0.018 * k, HEAD_D * 0.24, hairMat, 0, HEAD_H * 0.372, HEAD_D * 0.56));
  }

  // ---- face: a different arrangement per character and per state
  const faceGroup = new THREE.Group();
  faceGroup.position.set(0, 0, HEAD_D / 2 + 0.003);
  head.add(faceGroup);
  // lit materials, not unlit ones: an unlit eye is brighter than the head it sits on, which is
  // exactly what makes a face read as a plate stuck onto a box
  const eyeWhite = new THREE.MeshStandardMaterial({ color: 0xeae6de, roughness: 0.85, metalness: 0.0 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x161a20, roughness: 0.85, metalness: 0.0 });
  const plane = (w, h, m, x, y, z = 0) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    p.position.set(x, y, z); return p;
  };

  // per-character variation: eye spacing, eye size, mouth width and brow height all differ, so two
  // characters with the same face state are still two different faces
  const v = c.face.variant | 0;
  const vEye = [1.00, 0.78, 1.34, 0.88, 1.18, 0.94][v % 6];
  const vEyeH = [1.00, 0.78, 1.30, 0.90, 1.12, 0.86][v % 6];
  const vSpace = [1.00, 0.80, 1.34, 0.90, 1.16, 1.06][v % 6];
  const vMouth = [1.00, 0.66, 1.42, 0.80, 1.18, 0.90][v % 6];
  const vMouthY = [0.000, 0.018, -0.020, 0.010, -0.014, 0.006][v % 6] * k;
  const vBrow = [1.00, 0.60, 1.50, 0.72, 1.24, 0.88][v % 6];
  const vBrowW = [1.00, 0.80, 1.10, 0.85, 2.10, 1.00][v % 6];   // Amos gets the heavy brows

  function drawFace(state) {
    while (faceGroup.children.length) faceGroup.remove(faceGroup.children[0]);
    const ex = 0.085 * k * vSpace, ey = 0.045 * k;
    const ew = 0.085 * k * vEye, eh = 0.075 * k * vEyeH;
    let browTilt = 0, browY = ey + eh * 0.85, mouthW = 0.095 * k * vMouth, mouthH = 0.018 * k, mouthY = -0.105 * k + vMouthY;
    if (state === 'afraid') {
      browTilt = -0.42; browY = ey + eh * 1.15; mouthW = 0.055 * k; mouthH = 0.050 * k; mouthY = -0.115 * k;
    } else if (state === 'grieving') {
      browTilt = -0.22; browY = ey + eh * 0.82; mouthW = 0.080 * k; mouthH = 0.016 * k; mouthY = -0.120 * k;
    }
    for (const sgn of [-1, 1]) {
      const eyeH = state === 'grieving' ? eh * 0.55 : (state === 'afraid' ? eh * 1.25 : eh);
      faceGroup.add(plane(ew, eyeH, eyeWhite, sgn * ex, ey));
      const pw = ew * (state === 'afraid' ? 0.34 : 0.46), ph = eyeH * 0.55;
      faceGroup.add(plane(pw, ph, dark, sgn * ex, ey, 0.002));
      const brow = plane(ew * 1.15, 0.020 * k * vBrow * vBrowW, dark, sgn * ex, browY, 0.002);
      brow.rotation.z = sgn * browTilt;
      faceGroup.add(brow);
    }
    if (state === 'grieving') {
      // a mouth turned down: two short bars meeting at the middle
      for (const sgn of [-1, 1]) {
        const half = plane(mouthW * 0.52, mouthH, dark, sgn * mouthW * 0.26, mouthY + 0.004 * k, 0.002);
        half.rotation.z = -sgn * 0.34; faceGroup.add(half);   // corners DOWN: it was inverted and read as a smile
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
    knees[0].rotation.set(0, 0, 0); knees[1].rotation.set(0, 0, 0);
    if (name === 'oar') {           // one hand out in front, gripping an oar
      r.rotation.set(-1.15, 0, -0.18);
      l.rotation.set(-0.55, 0, 0.30);
      legs[0].rotation.x = 0.06; legs[1].rotation.x = -0.06;
    } else if (name === 'raised') { // a hand up: the wave, the greeting, the last look
      r.rotation.set(0, 0, -2.55);
      l.rotation.set(0, 0, 0.12);
    } else if (name === 'sit') {    // seated: thighs forward, shins down, hands on the table
      legs[0].rotation.x = -1.45; legs[1].rotation.x = -1.45;
      knees[0].rotation.x = 1.45; knees[1].rotation.x = 1.45;
      // THE HANDS GO ON THE TABLE, NOT UNDER IT. A seated shoulder sits 0.21 m above a 76 cm table
      // and the upper arm alone is 0.28 m, so an arm hung forward at 35 degrees puts the elbow at
      // table height and the forearm, bent only 7 degrees, hangs to 0.47 m - under the cloth, where
      // the table hides it and the insert shot is a photograph of wood. The elbow goes to the cloth
      // and the forearm lies along it: the upper arm forward by 0.70 rad (0.277 * cos = 0.21, the
      // drop to the table top) and the forearm bent the rest of the way to horizontal.
      l.rotation.set(-0.70, 0, 0.20); r.rotation.set(-0.70, 0, -0.20);
      const flat = -(Math.PI / 2) + 0.70;
      forearms[0].rotation.x = flat; forearms[1].rotation.x = flat;
    }
    if (name !== 'sit') { forearms[0].rotation.x = -0.13; forearms[1].rotation.x = -0.13; }
  }
  setPose(c.pose);

  const actor = {
    group, head, torso, arms, legs, knees, forearms,
    setFace: drawFace,
    setPose,
    // how far a seated body drops from standing: the hip is at LEG_H and a chair seat is 45 cm, so a
    // caller that puts a figure on a chair puts it down by this and its feet stay on the floor
    sitDrop: Math.max(0, hipY - 0.45 * k),
    // AND HOW FAR THE SEAT IS ABOVE THE FLOOR, which is the number a caller needs when the thing being
    // sat on is not the floor: a man on a 42 cm stoop is not a man on a chair, and placing his origin
    // at the floor under the stoop puts him a hand's width in the air above it.
    seatH: 0.45 * k,
    config: c
  };
  // THE GATE'S REGISTER. Every character this module builds is published here, so a page does not have
  // to remember to hand its cast to the collision and presence gate: the module that made the people
  // is the module that lists them. A page that builds no people leaves the list empty, and the gate
  // reads an empty list as a film with nobody in it rather than as a page that forgot to answer.
  actor.name = (cfg && cfg.name) || ('cast' + (window.__CAST ? window.__CAST.length : 0));
  (window.__CAST = window.__CAST || []).push({ name: actor.name, group, on: (cfg && cfg.on) || '' });
  return actor;
}


// ---------------------------------------------------------------- NAMED CAST
// A film that needs the same man twice says his name once. THE FOG is the case this exists for: the
// father goes into the fog at thirty and comes out of it at thirty, eleven years of his son's life
// later, and the film must show that plainly without a line of narration pointing at it. If the two
// halves are two sets of numbers typed twice, they will drift; if they are one entry, they cannot.
export const CAST = {
  // THE FOG. The father is identical in both halves: same coat, same boots, same hair, same face.
  fog_father_30: {
    height: 1.79, build: 1.02, skin: 0xd7ae86,
    hair: { style: 'cropped', color: 0x2b231d },
    clothes: { type: 'coat', color: 0x3b4a55, color2: 0x8d8272, legs: 0x2b2d33 },
    face: { state: 'neutral', variant: 1 },
    pose: 'idle'
  },
  // the son at nine, on the quay till light
  fog_son_9: {
    height: 1.28, build: 0.92, skin: 0xd9b48c,
    hair: { style: 'cropped', color: 0x33281f },
    clothes: { type: 'jumper', color: 0x4c5560, color2: 0x2f363d, legs: 0x2b2d33 },
    face: { state: 'neutral', variant: 0 },
    pose: 'idle'
  },
  // the same son at fifty: the coat is the father's, worn, because it is the father's
  fog_son_50: {
    height: 1.76, build: 1.06, skin: 0xcfae8d,
    hair: { style: 'cropped', color: 0x8d8a86 },
    clothes: { type: 'coat', color: 0x39434c, color2: 0x7d7466, legs: 0x2b2d33 },
    face: { state: 'grieving', variant: 2 },
    pose: 'idle'
  },
  // THE OARS AT NIGHT. The narrator at sixteen and the same man at fifty-one: same skin, same hair
  // colour gone grey, the same jumper under a coat he has had for thirty-five years. If these were two
  // sets of numbers typed twice they would drift apart, and the film's last line is a man sitting down
  // in the boots he wore as a boy - it has to be the same person, not two people who resemble each
  // other.
  oars_boy_16: {
    height: 1.72, build: 0.94, skin: 0xd9b48c,
    hair: { style: 'cropped', color: 0x33281f },
    clothes: { type: 'jumper', color: 0x3f4a55, color2: 0x2b3239, legs: 0x2b2d33 },
    face: { state: 'neutral', variant: 0 },
    pose: 'idle'
  },
  oars_man_51: {
    height: 1.75, build: 1.00, skin: 0xd3ae88,
    hair: { style: 'cropped', color: 0x8a8782 },
    clothes: { type: 'coat', color: 0x38434d, color2: 0x6f6a5f, legs: 0x2b2d33 },
    face: { state: 'grieving', variant: 2 },
    pose: 'idle'
  },
  // the mother, who says it is the tide and says it often enough to believe it
  oars_mother: {
    height: 1.63, build: 0.96, skin: 0xd6b089,
    hair: { style: 'bun', color: 0x4a3b2e },
    clothes: { type: 'apron', color: 0x4a4a52, color2: 0x8d8578, legs: 0x3a3a40 },
    face: { state: 'grieving', variant: 1 },
    pose: 'idle'
  }
};
