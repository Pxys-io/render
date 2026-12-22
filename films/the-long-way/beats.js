// THE LONG WAY - NOT WRITTEN YET.
//
// !!! THIS FILE IS A COPY OF films/the-rule/beats.js AND CARRIES THE RULE'S STORY, NOT THIS FILM'S.
// !!! It is here only so the page loads and renders. Nothing in it knows about the-long-way's script,
// !!! narration or timeline. The next run must write this film's beats from films/the-long-way/script.md
// !!! and shots.json, and must not mistake the copy for a script.
//
// THE RULE - the story, as a function of time.
//
// The town and the crowd are the village scene's; this file only moves people and takes the sign
// away. Every beat is carried by timing, camera and unison rather than by rig quality, because the
// villager is a set of rigid pieces: a walk is two legs counter-rotating about the hip and two arms
// counter-swinging about the shoulder at a rate tied to the distance travelled; a stop is those
// rotations returning to zero over about three frames and the forward motion ending abruptly; a
// turn is every root rotating on the same frame.

import * as THREE from 'three';

// read lazily: this module may execute before the scene's own module has finished, and the actors
// only exist once it has
const crowdOf = () => (window.ACTORS && window.ACTORS.crowd) || [];
const boyOf = () => (window.ACTORS && window.ACTORS.boy) || null;
const sceneOf = () => window.SCENE && window.SCENE.scene;

// the story's clock, in seconds, out of the film's 96
export const T = {
  runStart: 26.0,   // he starts running
  stop: 36.0,       // the crowd stops, all at once, mid-step
  turn: 46.0,       // every head turns to him, on this frame
  boyStop: 58.0,    // he stops running
  walkOn: 68.0,     // the crowd walks on as if nothing happened
  empty: 78.0,      // the square is empty and the sign is gone
  fountain: 88.0    // he is standing in the fountain, dry
};

// the boy's lap around the fountain: a circle, so a run of any length has somewhere to go
const LAP = { cx: 3.6, cz: 5.0, r: 3.5, a0: Math.PI * 1.15 };
const RUN_SPEED = 1.25;        // units a second
const SWING_PER_UNIT = 2.1;    // radians of leg swing per unit travelled

function boyPos(t) {
  const moved = Math.min(Math.max(t - T.runStart, 0), T.boyStop - T.runStart) * RUN_SPEED;
  const a = LAP.a0 + moved / LAP.r;
  return { x: LAP.cx + Math.cos(a) * LAP.r, z: LAP.cz + Math.sin(a) * LAP.r, a, moved };
}

// limbs: legs counter-rotate, arms counter-swing against them
function stride(actor, phase, amp) {
  if (!actor) return;
  if (actor.legL) actor.legL.rotation.x = Math.sin(phase) * amp;
  if (actor.legR) actor.legR.rotation.x = -Math.sin(phase) * amp;
  if (actor.armL) actor.armL.rotation.x = -Math.sin(phase) * amp * 0.8;
  if (actor.armR) actor.armR.rotation.x = Math.sin(phase) * amp * 0.8;
}

function faceTowards(actor, x, z) {
  const g = actor.group;
  g.rotation.y = Math.atan2(x - g.position.x, z - g.position.z);
}

// THE SIGN: a painted board at the edge of the square. Canvas texture, so the words are ours.
let sign = null;
function makeSign() {
  const scene = sceneOf();
  if (sign || !scene) return sign;
  const cv = document.createElement('canvas');
  cv.width = 1024; cv.height = 512;
  const c = cv.getContext('2d');
  c.fillStyle = '#efe7d2'; c.fillRect(0, 0, 1024, 512);
  c.strokeStyle = '#2b2b2b'; c.lineWidth = 18; c.strokeRect(40, 40, 944, 432);
  c.fillStyle = '#242424';
  c.font = 'bold 96px system-ui, sans-serif';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('NO RUNNING', 512, 256);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const g = new THREE.Group();
  const board = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.6, 0.09),
    [0, 0, 0, 0, 0, 0].map(() => new THREE.MeshStandardMaterial({ color: 0xd9cfb6, roughness: 0.9 })));
  g.add(board);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 1.6),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }));
  face.position.z = 0.05;
  g.add(face);
  for (const dx of [-1.4, 1.4]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.9, 8),
      new THREE.MeshStandardMaterial({ color: 0x6b543c, roughness: 0.95 }));
    post.position.set(dx, -1.35, 0);
    g.add(post);
  }
  // the right-hand edge put the board across the wide shot's foreground and it filled the frame;
  // it belongs at the left edge of the square, clear of the town camera's axis
  g.position.set(-7.2, 2.3, 8.4);
  g.rotation.y = Math.atan2(3.4 - (-7.2), 5.6 - 8.4);  // the face's +Z turns toward the square's centre
  scene.add(g);
  sign = g;
  return sign;
}
window.__SIGN = makeSign;

window.SUBJECTPOS = function (subject) {
  const crowd = crowdOf(), boy = boyOf();
  const sg = sign || (window.__SIGN && window.__SIGN());
  if (subject === 'boy' && boy) {
    const p = boy.group.position;
    return { x: p.x, y: 1.1, z: p.z };
  }
  if (subject === 'sign' && sg) return { x: sg.position.x, y: 2.1, z: sg.position.z };
  if (subject === 'crowd' && crowd.length) {
    let x = 0, z = 0;
    for (const a of crowd) { x += a.group.position.x; z += a.group.position.z; }
    return { x: x / crowd.length, y: 1.2, z: z / crowd.length };
  }
  return { x: 3.4, y: 1.2, z: 5.6 };
};

window.BEAT = function (t) {
  const crowd = crowdOf(), boy = boyOf();
  const sg = sign || (window.__SIGN && window.__SIGN());
  // THE BOY
  if (boy) {
    const running = t >= T.runStart && t < T.boyStop;
    const p = boyPos(t);
    if (t >= T.fountain) {
      boy.group.position.set(0.9, 0, 0.7);
      boy.group.rotation.y = THREE.MathUtils.degToRad(-150);
      stride(boy, 0, 0);
    } else {
      boy.group.position.set(p.x, 0, p.z);
      boy.group.rotation.y = -p.a + Math.PI / 2;
      if (running) stride(boy, p.moved * SWING_PER_UNIT, 0.62);
      else {
        // a stop is the legs returning to zero in about three frames, and the motion ending
        const since = t >= T.boyStop ? t - T.boyStop : 0;
        const k = Math.max(0, 1 - since / 0.125);
        stride(boy, 0, 0.62 * k);
      }
    }
    boy.group.visible = true;
  }

  // THE CROWD
  const stopped = t >= T.stop && t < T.walkOn;
  const turned = t >= T.turn && t < T.walkOn;
  for (let i = 0; i < crowd.length; i++) {
    const a = crowd[i];
    const g = a.group;
    const home = a.home || { x: g.position.x, z: g.position.z, rot: g.rotation.y };

    if (t < T.stop) {
      // ordinary life: they amble on the spot, each at their own phase
      const ph = t * 1.35 + i * 1.7;
      stride(a, ph, 0.16);
      g.position.set(home.x, Math.abs(Math.sin(ph)) * 0.015, home.z);
      g.rotation.y = home.rot;
    } else if (stopped) {
      // the stop: rotations to zero over 0.1 s, then nothing moves at all
      const k = Math.max(0, 1 - (t - T.stop) / 0.1);
      stride(a, 0, 0.16 * k);
      g.position.set(home.x, 0, home.z);
      // the turn: every root rotates on the same frame, which is the whole effect
      if (turned && boy) faceTowards(a, boy.group.position.x, boy.group.position.z);
      else g.rotation.y = home.rot;
    } else if (t >= T.walkOn && t < T.empty) {
      // they walk on, away from the square, as if nothing happened
      const dt = t - T.walkOn;
      const dir = home.rot;
      g.position.set(home.x + Math.sin(dir) * 0.85 * dt, 0, home.z + Math.cos(dir) * 0.85 * dt);
      g.rotation.y = dir;
      stride(a, dt * 0.85 * SWING_PER_UNIT, 0.45);
    }
    g.visible = t < T.empty;
  }

  if (sg) sg.visible = t < T.empty;
};

// every actor's ground position, for the camera to avoid
window.ACTORPOS = function () {
  const out = [];
  const b = boyOf(); if (b) out.push({ x: b.group.position.x, z: b.group.position.z });
  for (const a of crowdOf()) if (a.group.visible) out.push({ x: a.group.position.x, z: a.group.position.z });
  // the clearance set from the last frame is re-applied here, because this runs on every animation
  // frame and a visibility set anywhere else is undone by the next one
  if (window.__CULLSET) for (const a of window.__CULLSET) if (a.group) a.group.visible = false;
  return out;
};

window.BEATS_READY = true;
