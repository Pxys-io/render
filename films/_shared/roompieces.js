// ROOM PIECES: a door, a bed and a candle, built once and reused by every film in this slate.
// Main, 01 Jan 09:45: "a door and a bed are architecture, not props: they belong to the room the way its
// walls and shelf do, and a sourced kit will fight this set on scale, joinery and material every time it
// is used. Build them and put them in the kit as named, reusable pieces."
// Every dimension here is measured against THE LAMP's room: x 0.40..4.40, z 7.85..11.35, floor y 1.60.
// The wood material is passed in, because the room's wood is the film's wood and the piece must match it.

const BOX = (T, w, h, d, mat) => new T.Mesh(new T.BoxGeometry(w, h, d), mat);

export function buildDoor(T, { at, w = 0.90, h = 2.05, mat, panel: panelMat = null, open = 0.55, beyond = null }) {
  const g = new T.Group();
  const jamb = 0.07;
  // the frame: two jambs and a head, standing proud of the wall so the opening reads at an angle
  for (const s of [-1, 1]) {
    const j = BOX(T, jamb, h + jamb, 0.14, mat);
    j.position.set(s * (w / 2 + jamb / 2), h / 2, 0);
    g.add(j);
  }
  const head = BOX(T, w + jamb * 2, jamb, 0.14, mat);
  head.position.set(0, h + jamb / 2, 0); g.add(head);
  // what is beyond the opening: a dark panel with a little harbour light on it, so an open door is a
  // door onto something rather than a hole into the wall
  if (beyond) {
    const b = new T.Mesh(new T.PlaneGeometry(w, h), beyond);
    b.position.set(0, h / 2, -0.02); g.add(b);
  }
  // the panel, hinged on the left jamb
  const hinge = new T.Group();
  hinge.position.set(-w / 2, 0, 0);
  // THE PANEL IS NOT THE WALL. Same wood as the frame and it reads as more wall; a painted door reads
  // as a door at any angle. The panel material is passed in, defaulting to the frame's.
  const panel = BOX(T, w, h, 0.05, panelMat || mat);
  panel.position.set(w / 2, h / 2, 0.03);
  hinge.add(panel);
  hinge.rotation.y = -open;
  g.add(hinge);
  // a handle on the leading edge
  const knob = new T.Mesh(new T.SphereGeometry(0.028, 12, 10), mat);
  knob.position.set(w - 0.09, 1.02, 0.07);
  hinge.add(knob);
  g.position.set(at.x, at.y, at.z);
  g.userData = { kind: 'door', hinge, w, h, open };
  return g;
}

export function buildBed(T, { at, w = 0.90, l = 1.90, h = 0.42, mat, cloth }) {
  const g = new T.Group();
  const rail = 0.06;
  for (const s of [-1, 1]) {
    const side = BOX(T, l, rail, rail, mat); side.position.set(0, h - rail / 2, s * (w / 2 - rail / 2)); g.add(side);
    for (const e of [-1, 1]) {
      const leg = BOX(T, rail, h, rail, mat);
      leg.position.set(e * (l / 2 - rail / 2), h / 2, s * (w / 2 - rail / 2)); g.add(leg);
    }
  }
  for (const e of [-1, 1]) {
    const end = BOX(T, rail, rail, w, mat); end.position.set(e * (l / 2 - rail / 2), h - rail / 2, 0); g.add(end);
  }
  // the deck and the mattress: the deck is what a slat bed shows, the mattress is what a bed is
  const deck = BOX(T, l - rail * 2, 0.03, w - rail * 2, mat); deck.position.set(0, h - rail, 0); g.add(deck);
  const mat2 = BOX(T, l - 0.10, 0.14, w - 0.06, cloth); mat2.position.set(0, h + 0.07, 0); g.add(mat2);
  // one folded blanket at the foot
  const bl = BOX(T, 0.42, 0.09, w - 0.02, cloth); bl.position.set(l / 2 - 0.32, h + 0.18, 0); g.add(bl);
  g.position.set(at.x, at.y, at.z);
  g.userData = { kind: 'bed', w, l, h };
  return g;
}

export function buildCandle(T, { at, h = 0.20, wax, wick, dish }) {
  const g = new T.Group();
  if (dish) { const d = new T.Mesh(new T.CylinderGeometry(0.055, 0.055, 0.012, 20), dish); d.position.y = 0.006; g.add(d); }
  const body = new T.Mesh(new T.CylinderGeometry(0.015, 0.016, h, 16), wax);
  body.position.y = h / 2; g.add(body);
  const w2 = new T.Mesh(new T.CylinderGeometry(0.0022, 0.0022, 0.022, 8), wick);
  w2.position.y = h + 0.011; g.add(w2);
  // its own light, so a candle-lit shot is lit by the candle and not by the room's lamp
  const light = new T.PointLight(0xffb066, 1.6, 2.2, 1.8);
  light.position.set(0, h + 0.03, 0);
  g.add(light);
  g.position.set(at.x, at.y, at.z);
  g.userData = { kind: 'candle', light, h };
  return g;
}
