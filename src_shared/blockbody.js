// blockbody.js - the character builder from BlockVillage Studio, ported to r170.
// Built by Yousef with another agent; used here as the film's cast builder with credit.
// Config in, blocky body out: head, torso, upper and lower limb segments, clothing, hair, face.
// Nothing here is ours; the port removes the app (UI, village, camera) and keeps the character.
import * as THREE from 'three';

// the app's rig-overlay toggle, which the builder reads; the film does not draw the overlay
let showRigOverlay = false;

function makeFabricNoiseCanvas(ctx, w, h) {
  // Subtle woven textile grain
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1);
  ctx.fillStyle = 'rgba(0,0,0,0.045)';
  for (let x = 0; x < w; x += 4) ctx.fillRect(x, 0, 1, h);
  // Subtle vertical torso shading
  const vg = ctx.createLinearGradient(0, 0, 0, h);
  vg.addColorStop(0, 'rgba(255,255,255,0.10)');
  vg.addColorStop(0.5, 'rgba(255,255,255,0.0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.14)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, w, h);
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
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}


function makeFabricTexture(primary, accent, pattern, topStyle) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = primary;
  ctx.fillRect(0, 0, 128, 128);

  ctx.fillStyle = accent;
  ctx.strokeStyle = accent;
  if (pattern === 'stripes') {
    for (let y = 0; y < 128; y += 22) ctx.fillRect(0, y, 128, 9);
  } else if (pattern === 'plaid') {
    ctx.globalAlpha = 0.55;
    for (let x = 0; x < 128; x += 32) ctx.fillRect(x, 0, 10, 128);
    for (let y = 0; y < 128; y += 32) ctx.fillRect(0, y, 128, 10);
    ctx.globalAlpha = 1;
  } else if (pattern === 'dots') {
    for (let y = 16; y < 128; y += 28) {
      for (let x = (y % 56 === 16 ? 16 : 30); x < 128; x += 28) {
        ctx.beginPath(); ctx.arc(x, y, 5.5, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else if (pattern === 'checker') {
    for (let y = 0; y < 128; y += 24) {
      for (let x = 0; x < 128; x += 24) {
        if (((x / 24) + (y / 24)) % 2 === 0) ctx.fillRect(x, y, 24, 24);
      }
    }
  } else if (pattern === 'camo') {
    const blobs = [[20,25,22,12],[78,18,24,14],[45,70,30,16],[100,82,22,15],[18,105,25,12],[90,48,18,11]];
    blobs.forEach(([x,y,rw,rh],i)=>{
      ctx.fillStyle = i % 2 === 0 ? accent : 'rgba(15,23,42,0.32)';
      ctx.beginPath(); ctx.ellipse(x, y, rw, rh, i * 0.4, 0, Math.PI * 2); ctx.fill();
    });
  } else if (pattern === 'buttons') {
    for (let y = 26; y < 110; y += 22) {
      ctx.beginPath(); ctx.arc(64, y, 4.5, 0, Math.PI * 2); ctx.fill();
    }
  } else if (pattern === 'star') {
    drawStar(ctx, 64, 62, 5, 24, 11, accent);
  } else if (pattern === 'jersey') {
    ctx.fillRect(0, 10, 128, 10);
    ctx.fillRect(0, 108, 128, 10);
    ctx.font = 'bold 54px Inter, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('7', 64, 66);
  }

  // Style overlays (jacket lapels, overalls straps, hoodie pocket, vest, armor)
  if (topStyle === 'jacket') {
    ctx.fillStyle = accent;
    ctx.fillRect(50, 0, 28, 128);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(46, 0, 4, 128);
    ctx.fillRect(78, 0, 4, 128);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(40, 24, 4, 4); ctx.fillRect(40, 48, 4, 4);
  } else if (topStyle === 'overalls') {
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, 128, 36);
    ctx.fillStyle = primary;
    ctx.fillRect(20, 0, 16, 46);
    ctx.fillRect(92, 0, 16, 46);
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.arc(28, 42, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(100, 42, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.strokeRect(42, 54, 44, 34);
  } else if (topStyle === 'hoodie') {
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.beginPath(); ctx.moveTo(28, 110); ctx.lineTo(100, 110); ctx.lineTo(90, 78); ctx.lineTo(38, 78); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = accent; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(54, 0); ctx.lineTo(54, 36); ctx.moveTo(74, 0); ctx.lineTo(74, 36); ctx.stroke();
  } else if (topStyle === 'vest') {
    // Classic villager vest over crisp undershirt V-neck + center buttons!
    ctx.fillStyle = accent;
    ctx.beginPath(); ctx.moveTo(42, 0); ctx.lineTo(86, 0); ctx.lineTo(64, 42); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.20)';
    ctx.fillRect(62, 42, 4, 86);
    ctx.fillStyle = '#facc15';
    [54, 76, 98].forEach(by => { ctx.beginPath(); ctx.arc(64, by, 3.5, 0, Math.PI * 2); ctx.fill(); });
  } else if (topStyle === 'armor') {
    ctx.strokeStyle = accent; ctx.lineWidth = 6;
    ctx.strokeRect(12, 12, 104, 104);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(24, 24, 80, 34);
  } else if (topStyle === 'tunic') {
    ctx.fillStyle = accent;
    ctx.fillRect(0, 84, 128, 14);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(54, 82, 20, 18);
  }

  // Stitching hem & subtle woven grain
  makeFabricNoiseCanvas(ctx, 128, 128);
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 3]);
  ctx.beginPath(); ctx.moveTo(0, 118); ctx.lineTo(128, 118); ctx.stroke();
  ctx.setLineDash([]);

  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

function drawStar(ctx, cx, cy, spikes, outerR, innerR, color) {
  let rot = Math.PI / 2 * 3, step = Math.PI / spikes;
  ctx.beginPath(); ctx.moveTo(cx, cy - outerR);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR); rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR); rot += step;
  }
  ctx.closePath(); ctx.fillStyle = color; ctx.fill();
}

function makeFaceTexture(skinHex, faceStyle) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = skinHex;
  ctx.fillRect(0, 0, 512, 256);
  ctx.save();
  ctx.scale(2, 2);
  // Subtle healthy cheek glow
  const lg = ctx.createRadialGradient(90, 74, 2, 90, 74, 16);
  lg.addColorStop(0, 'rgba(244,114,182,0.16)'); lg.addColorStop(1, 'rgba(244,114,182,0)');
  ctx.fillStyle = lg; ctx.fillRect(72, 56, 36, 36);
  const rg = ctx.createRadialGradient(166, 74, 2, 166, 74, 16);
  rg.addColorStop(0, 'rgba(244,114,182,0.16)'); rg.addColorStop(1, 'rgba(244,114,182,0)');
  ctx.fillStyle = rg; ctx.fillRect(148, 56, 36, 36);
  // Soft eyebrows
  if (faceStyle !== 'cool' && faceStyle !== 'determined' && faceStyle !== 'surprised') {
    ctx.strokeStyle = 'rgba(30,20,10,0.65)';
    ctx.lineWidth = 3.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(98, 42); ctx.quadraticCurveTo(106, 38, 114, 42); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(142, 42); ctx.quadraticCurveTo(150, 38, 158, 42); ctx.stroke();
  }

  // Face centered on front (x = 128)
  const cx = 128, cy = 64;
  ctx.strokeStyle = '#18181b';
  ctx.fillStyle = '#18181b';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const drawEyesNormal = () => {
    ctx.beginPath(); ctx.arc(cx - 22, cy - 10, 7.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 22, cy - 10, 7.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(cx - 24, cy - 12.5, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 20, cy - 12.5, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#18181b';
  };

  if (faceStyle === 'smile') {
    drawEyesNormal();
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(cx, cy + 4, 20, 0.25, Math.PI - 0.25); ctx.stroke();
  } else if (faceStyle === 'happy') {
    ctx.lineWidth = 5.5;
    ctx.beginPath(); ctx.arc(cx - 22, cy - 8, 9, Math.PI + 0.3, -0.3); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + 22, cy - 8, 9, Math.PI + 0.3, -0.3); ctx.stroke();
    ctx.fillStyle = '#18181b';
    ctx.beginPath(); ctx.arc(cx, cy + 6, 20, 0, Math.PI); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath(); ctx.arc(cx, cy + 16, 10, Math.PI, 0); ctx.fill();
  } else if (faceStyle === 'wink') {
    ctx.beginPath(); ctx.arc(cx - 22, cy - 10, 7.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(cx - 24, cy - 12.5, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#18181b';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(cx + 12, cy - 10); ctx.lineTo(cx + 31, cy - 10); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + 2, cy + 4, 18, 0.2, Math.PI - 0.3); ctx.stroke();
  } else if (faceStyle === 'cool') {
    ctx.fillStyle = '#09090b';
    ctx.fillRect(cx - 46, cy - 22, 38, 22);
    ctx.fillRect(cx + 8, cy - 22, 38, 22);
    ctx.fillRect(cx - 10, cy - 17, 20, 6);
    ctx.fillStyle = 'rgba(56,189,248,0.45)';
    ctx.fillRect(cx - 42, cy - 18, 12, 6);
    ctx.fillRect(cx + 12, cy - 18, 12, 6);
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(cx - 16, cy + 18); ctx.quadraticCurveTo(cx + 6, cy + 26, cx + 22, cy + 12); ctx.stroke();
  } else if (faceStyle === 'surprised') {
    drawEyesNormal();
    ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.moveTo(cx - 32, cy - 28); ctx.quadraticCurveTo(cx - 22, cy - 35, cx - 12, cy - 28); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 12, cy - 28); ctx.quadraticCurveTo(cx + 22, cy - 35, cx + 32, cy - 28); ctx.stroke();
    ctx.fillStyle = '#18181b';
    ctx.beginPath(); ctx.ellipse(cx, cy + 16, 10, 12, 0, 0, Math.PI * 2); ctx.fill();
  } else if (faceStyle === 'determined') {
    drawEyesNormal();
    ctx.lineWidth = 5.5;
    ctx.beginPath(); ctx.moveTo(cx - 33, cy - 24); ctx.lineTo(cx - 12, cy - 18); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 33, cy - 24); ctx.lineTo(cx + 12, cy - 18); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - 18, cy + 18); ctx.quadraticCurveTo(cx + 2, cy + 20, cx + 18, cy + 12); ctx.stroke();
  } else if (faceStyle === 'sleepy') {
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(cx - 22, cy - 10, 9, 0.2, Math.PI - 0.2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + 22, cy - 10, 9, 0.2, Math.PI - 0.2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - 10, cy + 16); ctx.lineTo(cx + 10, cy + 16); ctx.stroke();
  } else if (faceStyle === 'laugh') {
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(cx - 30, cy - 16); ctx.lineTo(cx - 16, cy - 10); ctx.lineTo(cx - 30, cy - 4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 30, cy - 16); ctx.lineTo(cx + 16, cy - 10); ctx.lineTo(cx + 30, cy - 4); ctx.stroke();
    ctx.fillStyle = '#18181b';
    ctx.beginPath(); ctx.arc(cx, cy + 4, 24, 0, Math.PI); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.fillRect(cx - 16, cy + 4, 32, 6);
    ctx.fillStyle = '#f43f5e'; ctx.beginPath(); ctx.arc(cx, cy + 19, 10, Math.PI, 0); ctx.fill();
  } else if (faceStyle === 'blush') {
    drawEyesNormal();
    ctx.fillStyle = 'rgba(244,63,94,0.48)';
    ctx.beginPath(); ctx.ellipse(cx - 36, cy + 5, 10, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 36, cy + 5, 10, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.arc(cx, cy + 8, 13, 0.25, Math.PI - 0.25); ctx.stroke();
  }

  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

// ============================================================
// BUILD THE 3D LEGO/ROBLOX VILLAGE ENVIRONMENT
// ============================================================
const villageGroup = new THREE.Group();

let windmillSails = null;
let fountainDrops = [];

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

function addCyl(parent, rt, rb, h, color, x, y, z, rx = 0, ry = 0, rz = 0, segs = 20, opts = {}) {
  const geo = new THREE.CylinderGeometry(rt, rb, h, Math.max(segs, 18));
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.46, metalness: 0.04, ...opts });
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function addStrand(parent, points, radius, color, matOpts = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(p[0], p[1], p[2])));
  const geo = new THREE.TubeGeometry(curve, 16, radius, 10, false);
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.40, metalness: 0.05, ...matOpts });
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

// Classic Roblox R15 Storybook Helpers — crisp beveled boxy body, smooth cylindrical head, sculpted non-blocky hair!
function makeBevelBoxGeo(w, h, d, r = 0.045) {
  const s = new THREE.Shape();
  const hw = Math.max(0.02, w / 2 - r);
  const hh = Math.max(0.02, h / 2 - r);
  s.moveTo(-hw, -hh - r);
  s.lineTo(hw, -hh - r);
  s.quadraticCurveTo(hw + r, -hh - r, hw + r, -hh);
  s.lineTo(hw + r, hh);
  s.quadraticCurveTo(hw + r, hh + r, hw, hh + r);
  s.lineTo(-hw, hh + r);
  s.quadraticCurveTo(-hw - r, hh + r, -hw - r, hh);
  s.lineTo(-hw - r, -hh);
  s.quadraticCurveTo(-hw - r, -hh - r, -hw, -hh - r);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: Math.max(0.04, d - r * 2),
    bevelEnabled: true,
    bevelThickness: r,
    bevelSize: r * 0.85,
    bevelSegments: 3
  });
  geo.center();
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  const sizeX = Math.max(0.001, bb.max.x - bb.min.x);
  const sizeY = Math.max(0.001, bb.max.y - bb.min.y);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  if (uv) {
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - bb.min.x) / sizeX, (pos.getY(i) - bb.min.y) / sizeY);
    }
    uv.needsUpdate = true;
  }
  geo.computeVertexNormals();
  return geo;
}

// Rich procedural hair strand texture (silky layered grooves & sheen instead of flat plastic)
function makeHairTexture(baseHex, tipHex) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0.0, tipHex || baseHex);
  g.addColorStop(0.45, baseHex);
  g.addColorStop(1.0, baseHex);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 5) {
    const dark = (x % 10 === 0);
    ctx.strokeStyle = dark ? 'rgba(0,0,0,0.16)' : 'rgba(255,255,255,0.14)';
    ctx.lineWidth = dark ? 2 : 1.5;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + 4, 85, x - 4, 170, x + 2, 256);
    ctx.stroke();
  }
  // Subtle silky glossy specular band
  const hg = ctx.createLinearGradient(0, 56, 0, 112);
  hg.addColorStop(0, 'rgba(255,255,255,0)');
  hg.addColorStop(0.5, 'rgba(255,255,255,0.18)');
  hg.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = hg;
  ctx.fillRect(0, 56, 256, 56);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

function makeHeadGeo(shape = 'classicCyl') {
  if (shape === 'classicCyl') {
    // Iconic smooth Roblox beveled cylindrical head!
    const pts = [
      new THREE.Vector2(0.005, -0.29),
      new THREE.Vector2(0.24, -0.29),
      new THREE.Vector2(0.305, -0.25),
      new THREE.Vector2(0.315, -0.18),
      new THREE.Vector2(0.315, 0.18),
      new THREE.Vector2(0.305, 0.25),
      new THREE.Vector2(0.24, 0.29),
      new THREE.Vector2(0.005, 0.29)
    ];
    const geo = new THREE.LatheGeometry(pts, 32);
    geo.computeVertexNormals();
    return geo;
  }
  if (shape === 'classic') return makeBevelBoxGeo(0.56, 0.56, 0.54, 0.08);
  const g = new THREE.SphereGeometry(0.315, 26, 20);
  if (shape === 'oval') g.scale(0.94, 1.12, 0.94);
  else if (shape === 'wide') g.scale(1.12, 0.94, 0.96);
  else if (shape === 'square') g.scale(1.04, 0.98, 0.98);
  else if (shape === 'heart') g.scale(1.02, 1.05, 0.95);
  return g;
}

function addTaperedLock(parent, points, rStart, rEnd, color, matOpts = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(p[0], p[1], p[2])));
  const segs = 16, radSegs = 12;
  const geo = new THREE.TubeGeometry(curve, segs, 1, radSegs, false);
  const pos = geo.attributes.position;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const r = rStart + (rEnd - rStart) * t;
    const c = curve.getPointAt(t);
    for (let j = 0; j <= radSegs; j++) {
      const idx = i * (radSegs + 1) + j;
      pos.setXYZ(idx, c.x + (pos.getX(idx) - c.x) * r, c.y + (pos.getY(idx) - c.y) * r, c.z + (pos.getZ(idx) - c.z) * r);
    }
  }
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.34, metalness: 0.08, ...matOpts });
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true; m.receiveShadow = true;
  parent.add(m);
  return m;
}

// Reference-matched charming storybook Roblox face (pill eyes + crisp smile, plus full multi-shape options!)
function build3DFace(head, data) {
  const faceStyle = data.face || 'smile';
  const eyeShape = data.eyeShape || 'pill';
  const eyeColor = data.eyeColor || '#18181b';
  const browShape = data.browShape || 'none';
  const noseShape = data.noseShape || 'none';
  const mouthShape = data.mouthShape || 'smile';
  const beard = data.beard || 'none';
  const hairColor = data.hairColor || '#2c1d11';
  const skinHex = data.skin;

  const darkMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.32 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
  const irisMat = new THREE.MeshStandardMaterial({ color: eyeColor, roughness: 0.2 });
  const browMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.5 });
  const skinMat = new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.48 });

  // Optional 3D Nose
  if (noseShape !== 'none') {
    if (noseShape === 'button') addSphere(head, 0.036, skinHex, 0, -0.025, 0.318, 0.9, 0.8, 1.0);
    else if (noseShape === 'pointed') {
      const n = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.08, 10), skinMat);
      n.rotation.x = Math.PI * 0.45; n.position.set(0, -0.02, 0.325); head.add(n);
    } else if (noseShape === 'wide') addSphere(head, 0.042, skinHex, 0, -0.03, 0.312, 1.35, 0.7, 0.9);
    else if (noseShape === 'snub') addSphere(head, 0.034, skinHex, 0, -0.015, 0.32, 0.9, 0.75, 1.15);
  }

  // EYES — Default 'pill' matches the EXACT classic Roblox reference strip!
  function addEye(side, isWink) {
    const ex = side * 0.095, ey = 0.042, ez = 0.324;
    if (isWink || eyeShape === 'sleepy' || faceStyle === 'sleepy') {
      const arc = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.010, 8, 12, Math.PI), darkMat);
      arc.position.set(ex, ey, ez); arc.rotation.z = Math.PI; head.add(arc);
      return;
    }
    if (eyeShape === 'pill') {
      const pill = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.056, 12), darkMat);
      pill.position.set(ex, ey, ez); head.add(pill);
      const top = new THREE.Mesh(new THREE.SphereGeometry(0.021, 10, 8), darkMat); top.position.set(ex, ey + 0.028, ez); head.add(top);
      const bot = new THREE.Mesh(new THREE.SphereGeometry(0.021, 10, 8), darkMat); bot.position.set(ex, ey - 0.028, ez); head.add(bot);
      return;
    }
    // Extended eye shapes (Round, Anime, Almond, Fierce, Star)
    const sx = eyeShape === 'anime' ? 1.05 : eyeShape === 'almond' ? 1.1 : 0.92;
    const sy = eyeShape === 'anime' ? 1.2 : eyeShape === 'almond' ? 0.78 : eyeShape === 'fierce' ? 0.78 : 1.0;
    const sc = new THREE.Mesh(new THREE.SphereGeometry(0.048, 14, 10), whiteMat);
    sc.scale.set(sx, sy, 0.4); sc.position.set(ex * 1.12, ey, ez - 0.01); sc.rotation.y = side * 0.25; head.add(sc);
    const ir = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 8), irisMat);
    ir.scale.set(0.95, 1.0, 0.42); ir.position.set(ex * 1.12, ey, ez + 0.008); ir.rotation.y = side * 0.25; head.add(ir);
    const sh = new THREE.Mesh(new THREE.SphereGeometry(0.010, 8, 8), whiteMat);
    sh.position.set(ex * 1.12 - 0.01, ey + 0.014, ez + 0.018); head.add(sh);
  }

  if (faceStyle === 'cool') {
    const gm = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.15, metalness: 0.75 });
    [-1, 1].forEach(s => {
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.088, 0.03), gm);
      l.position.set(s * 0.105, 0.045, 0.315); l.rotation.y = s * 0.18; head.add(l);
    });
    const br = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 0.03), darkMat);
    br.position.set(0, 0.06, 0.326); head.add(br);
  } else {
    addEye(-1, false);
    addEye(1, faceStyle === 'wink');
  }

  // Subtle Eyebrows
  if (browShape !== 'none') {
    const bThick = browShape === 'bold' ? 0.026 : 0.016;
    const bTilt = browShape === 'angry' ? 0.30 : browShape === 'worried' ? -0.22 : browShape === 'arched' ? -0.10 : 0.0;
    [-1, 1].forEach(s => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.082, bThick, 0.02), browMat);
      b.position.set(s * 0.095, 0.115, 0.322); b.rotation.set(0, s * 0.18, -s * bTilt); head.add(b);
    });
  }

  // MOUTH — Crisp classic Roblox smile line / neutral line!
  if (mouthShape === 'serious' || faceStyle === 'sleepy') {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.016, 0.018), darkMat);
    m.position.set(0, -0.098, 0.324); head.add(m);
  } else if (mouthShape === 'o' || faceStyle === 'surprised') {
    const m = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.013, 8, 14), darkMat);
    m.position.set(0, -0.102, 0.324); head.add(m);
  } else if (mouthShape === 'grin' || faceStyle === 'laugh') {
    const sm = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.015, 8, 14, Math.PI), darkMat);
    sm.position.set(0, -0.082, 0.322); sm.rotation.z = Math.PI; head.add(sm);
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.022, 0.018), whiteMat);
    t.position.set(0, -0.086, 0.320); head.add(t);
  } else if (mouthShape === 'cat') {
    [-1, 1].forEach(s => {
      const c = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.009, 8, 12, Math.PI), darkMat);
      c.position.set(s * 0.024, -0.096, 0.326); c.rotation.z = Math.PI; head.add(c);
    });
  } else {
    const sm = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.012, 8, 14, Math.PI * 0.78), darkMat);
    sm.position.set(0, -0.072, 0.324); sm.rotation.z = Math.PI + 0.34; head.add(sm);
  }

  // Facial Hair (Classic blocky/rounded reference beards matching Walter & Arthur!)
  if (beard === 'mustache') {
    [-1, 1].forEach(s => addTaperedLock(head, [[0, -0.062, 0.322], [s * 0.085, -0.072, 0.30]], 0.026, 0.012, hairColor));
  } else if (beard === 'goatee') {
    addSphere(head, 0.072, hairColor, 0, -0.18, 0.275, 1.0, 1.1, 0.7);
  } else if (beard === 'full') {
    const bg = makeBevelBoxGeo(0.56, 0.22, 0.28, 0.065);
    const bm = new THREE.Mesh(bg, new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.78 }));
    bm.position.set(0, -0.18, 0.19); bm.castShadow = true; head.add(bm);
  } else if (beard === 'sideburns') {
    [-1, 1].forEach(s => addTaperedLock(head, [[s * 0.295, 0.12, 0.08], [s * 0.305, -0.04, 0.08], [s * 0.28, -0.12, 0.14]], 0.040, 0.018, hairColor));
  } else if (beard === 'stubble') {
    const sm = new THREE.Mesh(new THREE.CylinderGeometry(0.318, 0.318, 0.14, 24, 1, true, Math.PI * 0.18, Math.PI * 0.64), new THREE.MeshStandardMaterial({ color: hairColor, transparent: true, opacity: 0.3, side: THREE.DoubleSide }));
    sm.position.set(0, -0.14, 0); head.add(sm);
  }
}

// Gorgeous non-blocky volumetric sculpted hair matched closely to the REFERENCE strip!

const realHairCache = {};
window._hairYOffset = {}; // key -> { geo, tex, scale, yOff, zOff }
const gltfLoader = typeof THREE.GLTFLoader !== 'undefined' ? new THREE.GLTFLoader() : null;
const texLoader = new THREE.TextureLoader();

function buildHairMesh(hairStyle, colorHex, tipHex, hasHat = false) {
  const g = new THREE.Group();
  if (hairStyle === 'none') return g;
  // REAL uploaded Roblox catalog GLB hair meshes!
  if (realHairCache[hairStyle]) {
    const wig = realHairCache[hairStyle];
    const tint = (hairStyle === 'dark_clip') ? 0xffffff : colorHex;
    const wMat = new THREE.MeshStandardMaterial({
      map: wig.tex,
      color: tint,
      roughness: 0.45,
      metalness: 0.06,
      side: THREE.DoubleSide
    });
    const m = new THREE.Mesh(wig.geo, wMat);
    m.rotation.y = Math.PI;
    m.scale.setScalar(wig.scale * (hasHat ? 0.94 : 1.0));
    m.position.set(0, wig.yOff + (hasHat ? -0.03 : 0) + ((window._hairYOffset && window._hairYOffset[hairStyle]) || 0), wig.zOff);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);

    // Recessed smooth hair-colored liner (ONLY visible inside tiny strand gaps — never flat/pancake!)
    const capColor = (hairStyle === 'dark_clip') ? 0x1b1412 : colorHex;
    const capMat = new THREE.MeshStandardMaterial({ color: capColor, roughness: 0.72, metalness: 0.02 });
    const crownCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.312, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
      capMat
    );
    crownCap.position.set(0, 0.14, -0.02);
    crownCap.scale.set(1.0, 0.72, 1.0);
    g.add(crownCap);

    return g;
  }
  const hairTex = makeHairTexture(colorHex, tipHex || colorHex);
  const mat = new THREE.MeshStandardMaterial({ map: hairTex, roughness: 0.85, metalness: 0.0 });
  const strandOpts = { map: hairTex, roughness: 0.82, metalness: 0.0 };

  // Under-cap: a full ring of hair over the whole skull above the brow. The dome and the back
  // shell are separate patches, and the skin showed through the seams between them at a turned head.
  if (hairStyle !== 'mohawk' && hairStyle !== 'afro') {
    const under = new THREE.Mesh(new THREE.CylinderGeometry(0.322, 0.322, 0.180, 32, 1, true), mat);
    under.position.set(0, 0.180, -0.004);
    under.scale.set(1.0, 1.0, 1.0);
    under.castShadow = true;
    g.add(under);
  }

  // Hair cap sits strictly ABOVE forehead/eyes (y = 0.145, thetaLength = 0.46*PI -> bottom edge at y ~ 0.18!)
  if (hairStyle !== 'mohawk') {
    const domeY = hasHat ? 0.115 : 0.135;
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.336, 30, 18, 0, Math.PI * 2, 0, Math.PI * 0.54),
      mat
    );
    dome.position.set(0, domeY, -0.018);
    dome.scale.set(1.02, hasHat ? 0.62 : 0.80, 1.04);
    dome.castShadow = true;
    g.add(dome);
    // Rich sculpted back-of-head hair shell (never touches front eyes!)
    const back = new THREE.Mesh(
      new THREE.SphereGeometry(0.325, 24, 16, Math.PI * 0.95, Math.PI * 1.10, Math.PI * 0.18, Math.PI * 0.66),
      mat
    );
    back.position.set(0, 0.02, -0.02);
    back.scale.set(1.02, 0.96, 1.02);
    back.castShadow = true;
    g.add(back);
    // hairline skirt: bridges the dome's rim down to just above the brow all the way round,
    // so the hair/face boundary follows the brow instead of crossing the skull diagonally
    const nape = new THREE.Mesh(new THREE.CylinderGeometry(0.318, 0.318, 0.270, 24, 1, true, Math.PI * 0.5, Math.PI), mat);
    nape.position.set(0, 0.000, -0.004);
    nape.castShadow = true;
    g.add(nape);
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.330, 0.334, 0.070, 32, 1, true), mat);
    skirt.position.set(0, 0.150, -0.004);
    skirt.castShadow = true;
    g.add(skirt);
  }

  // (temple locks removed: at a turned head they broke the silhouette as a dark nub)

  if (hairStyle === 'wavy') {
    // Lush layered auburn wavy locks framing shoulders cleanly behind eyes
    addSphere(g, 0.19, colorHex, -0.24, 0.26, 0.04, 1.0, 0.72, 1.08, strandOpts);
    addSphere(g, 0.19, colorHex, 0.24, 0.26, 0.04, 1.0, 0.72, 1.08, strandOpts);
    [-1, 1].forEach(s => {
      addTaperedLock(g, [[s * 0.30, 0.16, 0.02], [s * 0.42, -0.02, 0.02], [s * 0.36, -0.22, 0.12], [s * 0.46, -0.38, 0.08]], 0.125, 0.045, colorHex, strandOpts);
      addTaperedLock(g, [[s * 0.26, 0.12, -0.12], [s * 0.38, -0.12, -0.18], [s * 0.32, -0.34, -0.12]], 0.115, 0.050, colorHex, strandOpts);
    });
    addTaperedLock(g, [[-0.22, 0.22, -0.20], [-0.26, -0.06, -0.30], [-0.20, -0.34, -0.24]], 0.12, 0.055, colorHex, strandOpts);
    addTaperedLock(g, [[0.0, 0.24, -0.24], [0.0, -0.08, -0.34], [0.0, -0.38, -0.26]], 0.13, 0.06, colorHex, strandOpts);
    addTaperedLock(g, [[0.22, 0.22, -0.20], [0.26, -0.06, -0.30], [0.20, -0.34, -0.24]], 0.12, 0.055, colorHex, strandOpts);
    if (!hasHat) {
      addTaperedLock(g, [[-0.22, 0.23, 0.20], [-0.04, 0.29, 0.26], [0.22, 0.22, 0.20]], 0.072, 0.036, colorHex, strandOpts);
    }
  } else if (hairStyle === 'long') {
    [
      [[-0.22, 0.18, -0.20], [-0.27, -0.12, -0.28], [-0.23, -0.46, -0.22]],
      [[-0.08, 0.20, -0.23], [-0.09, -0.14, -0.32], [-0.07, -0.50, -0.26]],
      [[0.08, 0.20, -0.23], [0.09, -0.14, -0.32], [0.07, -0.50, -0.26]],
      [[0.22, 0.18, -0.20], [0.27, -0.12, -0.28], [0.23, -0.46, -0.22]],
      [[-0.30, 0.18, 0.04], [-0.37, -0.08, 0.08], [-0.34, -0.42, 0.12]],
      [[0.30, 0.18, 0.04], [0.37, -0.08, 0.08], [0.34, -0.42, 0.12]],
    ].forEach(pts => addTaperedLock(g, pts, 0.105, 0.038, colorHex, strandOpts));
    if (!hasHat) {
      addTaperedLock(g, [[-0.22, 0.22, 0.20], [-0.02, 0.27, 0.27], [0.22, 0.21, 0.20]], 0.072, 0.034, colorHex, strandOpts);
    }
  } else if (hairStyle === 'sideswept') {
    if (!hasHat) {
      addTaperedLock(g, [[-0.24, 0.22, 0.18], [-0.06, 0.28, 0.27], [0.16, 0.25, 0.26], [0.28, 0.16, 0.14]], 0.082, 0.034, colorHex, strandOpts);
      addTaperedLock(g, [[-0.18, 0.26, 0.06], [0.02, 0.33, 0.12], [0.22, 0.25, 0.04]], 0.085, 0.038, colorHex, strandOpts);
    }
    addTaperedLock(g, [[-0.18, 0.16, -0.22], [-0.20, -0.02, -0.26]], 0.095, 0.055, colorHex, strandOpts);
    addTaperedLock(g, [[0.18, 0.16, -0.22], [0.20, -0.02, -0.26]], 0.095, 0.055, colorHex, strandOpts);
  } else if (hairStyle === 'bob') {
    [-1, 1].forEach(s => {
      addTaperedLock(g, [[s * 0.29, 0.18, 0.02], [s * 0.37, -0.02, 0.02], [s * 0.30, -0.20, 0.08]], 0.105, 0.050, colorHex, strandOpts);
      addTaperedLock(g, [[s * 0.18, 0.16, -0.20], [s * 0.20, -0.06, -0.26], [s * 0.14, -0.20, -0.18]], 0.105, 0.055, colorHex, strandOpts);
    });
    if (!hasHat) {
      addTaperedLock(g, [[-0.20, 0.22, 0.20], [0, 0.25, 0.28], [0.20, 0.21, 0.20]], 0.068, 0.032, colorHex, strandOpts);
    }
  } else if (hairStyle === 'ponytail') {
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.025, 8, 18), new THREE.MeshStandardMaterial({ color: 0xe11d48 }));
    tie.position.set(0, 0.18, -0.32); tie.rotation.x = Math.PI / 2 - 0.28; g.add(tie);
    addTaperedLock(g, [[0, 0.20, -0.30], [0, 0.14, -0.46], [0, -0.10, -0.54], [0, -0.36, -0.46]], 0.105, 0.026, colorHex, strandOpts);
  } else if (hairStyle === 'spiky') {
    if (!hasHat) {
      [[[0,0.24,0.06],[0,0.40,0.12],[0,0.49,0.02]],[[-0.16,0.22,0.08],[-0.25,0.38,0.12],[-0.28,0.45,0.0]],[[0.16,0.22,0.08],[0.25,0.38,0.12],[0.28,0.45,0.0]],[[-0.12,0.24,-0.14],[-0.16,0.39,-0.24],[-0.12,0.44,-0.34]],[[0.12,0.24,-0.14],[0.16,0.39,-0.24],[0.12,0.44,-0.34]]].forEach(pts => addTaperedLock(g, pts, 0.092, 0.018, colorHex, strandOpts));
    }
  } else if (hairStyle === 'afro') {
    addSphere(g, 0.40, colorHex, 0, 0.24, -0.04, 1.12, 0.92, 1.04, { roughness: 0.72 });
  } else if (hairStyle === 'curly') {
    const curls = [[-0.24,0.28,0.12],[0,0.34,0.14],[0.24,0.28,0.12],[-0.32,0.18,0.00],[0.32,0.18,0.00],[-0.24,0.26,-0.16],[0,0.34,-0.14],[0.24,0.26,-0.16],[-0.28,0.06,-0.22],[0.28,0.06,-0.22],[0,0.10,-0.30]];
    curls.forEach(([x,y,z]) => addSphere(g, 0.12, colorHex, x, y, z, 1, 1, 1, strandOpts));
  } else if (hairStyle === 'mohawk') {
    if (!hasHat) {
      addTaperedLock(g, [[0,0.22,0.20],[0,0.44,0.10],[0,0.50,-0.02],[0,0.42,-0.18],[0,0.20,-0.30]], 0.095, 0.040, colorHex, strandOpts);
    }
  } else if (hairStyle === 'buns') {
    if (!hasHat) {
      [-0.32, 0.32].forEach(bx => addSphere(g, 0.165, colorHex, bx, 0.32, -0.06, 1, 1, 1, strandOpts));
    }
  } else if (hairStyle === 'braids') {
    [-1, 1].forEach(s => {
      addTaperedLock(g, [[s*0.28,0.14,-0.04],[s*0.36,-0.08,0.02],[s*0.34,-0.30,0.10],[s*0.35,-0.48,0.17]], 0.075, 0.030, colorHex, strandOpts);
      addSphere(g, 0.052, 0xf43f5e, s * 0.35, -0.47, 0.17);
    });
  } else if (hairStyle === 'slick') {
    if (!hasHat) {
      [-0.14, 0, 0.14].forEach(rx => addTaperedLock(g, [[rx, 0.24, 0.14], [rx * 0.9, 0.32, -0.06], [rx * 0.85, 0.18, -0.26]], 0.072, 0.042, colorHex, strandOpts));
    }
  }
  return g;
}

function buildHatMesh(hatStyle, mainColor, accentColor) {
  const g = new THREE.Group();
  if (hatStyle === 'none') return g;
  const y = 0.24;
  if (hatStyle === 'cap') {
    // Classic flat/newsboy villager cap (matching Thomas, Arthur & Walter!)
    const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.34, 0.14, 24), new THREE.MeshStandardMaterial({ color: mainColor, roughness: 0.62 }));
    dome.position.set(0, y + 0.05, -0.01); dome.castShadow = true; g.add(dome);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.045, 0.28), new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.55 }));
    visor.position.set(0, y - 0.01, 0.28); visor.rotation.x = 0.10; visor.castShadow = true; g.add(visor);
  } else if (hatStyle === 'beanie') {
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.075, 10, 22), new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.8 }));
    cuff.rotation.x = Math.PI / 2; cuff.position.set(0, y + 0.01, -0.01); g.add(cuff);
    addSphere(g, 0.35, mainColor, 0, y + 0.09, -0.01, 1.0, 0.85, 1.0, { roughness: 0.8 });
    addSphere(g, 0.10, accentColor, 0, y + 0.38, -0.02);
  } else if (hatStyle === 'tophat') {
    addCyl(g, 0.52, 0.54, 0.055, mainColor, 0, y, 0, 0, 0, 0, 22);
    addCyl(g, 0.32, 0.30, 0.11, accentColor, 0, y + 0.075, 0, 0, 0, 0, 20);
    addCyl(g, 0.34, 0.31, 0.48, mainColor, 0, y + 0.33, 0, 0, 0, 0, 20);
  } else if (hatStyle === 'wizard') {
    addCyl(g, 0.62, 0.66, 0.055, mainColor, 0, y, 0, 0, 0, 0, 22);
    addCyl(g, 0.33, 0.36, 0.10, accentColor, 0, y + 0.07, 0, 0, 0, 0, 20);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.86, 18), new THREE.MeshStandardMaterial({ color: mainColor, roughness: 0.55 }));
    cone.position.set(0, y + 0.50, -0.04); cone.rotation.x = -0.14; cone.castShadow = true; g.add(cone);
  } else if (hatStyle === 'cowboy') {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.60, 0.05, 22), new THREE.MeshStandardMaterial({ color: mainColor, roughness: 0.62 }));
    brim.scale.set(1.12, 1, 0.95); brim.position.set(0, y, 0); brim.castShadow = true; g.add(brim);
    addSphere(g, 0.32, mainColor, 0, y + 0.15, 0, 0.94, 0.80, 1.05);
  } else if (hatStyle === 'crown') {
    addCyl(g, 0.33, 0.31, 0.17, '#facc15', 0, y + 0.07, 0, 0, 0, 0, 20, { metalness: 0.55, roughness: 0.25 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const pt = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.18, 8), new THREE.MeshStandardMaterial({ color: '#fde047', metalness: 0.55, roughness: 0.25 }));
      pt.position.set(Math.cos(a) * 0.28, y + 0.21, Math.sin(a) * 0.28); g.add(pt);
    }
  } else if (hatStyle === 'hardhat') {
    addSphere(g, 0.35, mainColor, 0, y + 0.04, 0, 1.02, 0.84, 1.04);
    addCyl(g, 0.40, 0.42, 0.045, mainColor, 0, y - 0.02, 0.05, 0, 0, 0, 20);
  } else if (hatStyle === 'fedora') {
    addCyl(g, 0.52, 0.54, 0.05, mainColor, 0, y, 0.02, 0, 0, 0, 22);
    addCyl(g, 0.32, 0.33, 0.09, accentColor, 0, y + 0.065, 0, 0, 0, 0, 20);
    addCyl(g, 0.28, 0.32, 0.24, mainColor, 0, y + 0.20, 0, 0, 0, 0, 20);
  } else if (hatStyle === 'pirate') {
    addCyl(g, 0.56, 0.36, 0.26, mainColor, 0, y + 0.11, 0, 0, 0, 0, 3);
    addSphere(g, 0.07, accentColor, 0, y + 0.13, 0.32);
  } else if (hatStyle === 'bucket') {
    addCyl(g, 0.33, 0.48, 0.15, mainColor, 0, y, 0, 0, 0, 0, 22);
    addCyl(g, 0.30, 0.33, 0.21, mainColor, 0, y + 0.18, 0, 0, 0, 0, 22);
  } else if (hatStyle === 'chef') {
    addCyl(g, 0.32, 0.32, 0.15, accentColor, 0, y + 0.04, 0, 0, 0, 0, 20);
    [[0,0.40,0],[-0.17,0.34,0.13],[0.17,0.34,0.13],[-0.17,0.34,-0.13],[0.17,0.34,-0.13]].forEach(([x,yy,z]) => addSphere(g, 0.20, mainColor, x, y + yy, z));
  }
  return g;
}

function buildAccessoryMesh(acc, parentHead, parentTorso, accentColor) {
  if (acc === 'scarf') {
    // Cozy CHUNKY WRAPPED KNIT SCARF matching Reference Strip #1 (red) & #2 (white)!
    const scMat = new THREE.MeshStandardMaterial({ color: accentColor || 0xd62839, roughness: 0.78 });
    [0.92, 0.80, 0.68].forEach((sy, i) => {
      const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.32 + i * 0.015, 0.082, 10, 22), scMat);
      wrap.rotation.x = Math.PI / 2; wrap.scale.set(1.22, 0.85, 1.0); wrap.position.set(0, sy, 0.02); wrap.castShadow = true; parentTorso.add(wrap);
    });
    const tail = new THREE.Mesh(makeBevelBoxGeo(0.20, 0.56, 0.10, 0.025), scMat);
    tail.position.set(0.18, 0.44, 0.30); tail.rotation.z = -0.08; tail.castShadow = true; parentTorso.add(tail);
    // Cute scarf fringe lines
    for (let f = -0.06; f <= 0.061; f += 0.04) {
      addBox(parentTorso, 0.02, 0.08, 0.04, 0xf8fafc, 0.20 + f, 0.13, 0.30);
    }
  } else if (acc === 'glasses') {
    const rm = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 });
    [-1, 1].forEach(s => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.012, 8, 16), rm);
      ring.position.set(s * 0.10, 0.042, 0.322); parentHead.add(ring);
    });
    const br = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.014, 0.014), rm); br.position.set(0, 0.048, 0.325); parentHead.add(br);
  } else if (acc === 'headphones') {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.032, 8, 20, Math.PI), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
    band.position.set(0, 0.06, 0); parentHead.add(band);
    [-1, 1].forEach(s => addCyl(parentHead, 0.10, 0.10, 0.08, 0x06b6d4, s * 0.34, 0.02, 0, 0, 0, Math.PI / 2, 16));
  } else if (acc === 'backpack') {
    const bp = new THREE.Mesh(makeBevelBoxGeo(0.66, 0.72, 0.32, 0.06), new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.72 }));
    bp.position.set(0, 0.50, -0.38); bp.castShadow = true; parentTorso.add(bp);
  } else if (acc === 'cape') {
    const cape = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.58, 1.32, 16, 1, true, Math.PI * 0.65, Math.PI * 0.70), new THREE.MeshStandardMaterial({ color: accentColor || 0xb91c1c, side: THREE.DoubleSide, roughness: 0.72 }));
    cape.position.set(0, 0.24, -0.14); cape.rotation.x = 0.14; cape.castShadow = true; parentTorso.add(cape);
  }
}

function buildCharacterRig(data) {
  const root = new THREE.Group();
  root.position.set(data.x, 0, data.z);
  root.rotation.y = THREE.MathUtils.degToRad(data.rotY);

  const hips = new THREE.Group();
  hips.position.y = 1.05 * data.height;
  root.add(hips);

  const skinMat = new THREE.MeshStandardMaterial({ color: data.skin, roughness: 0.46 });
  const bottomMat = new THREE.MeshStandardMaterial({ color: data.bottomColor, roughness: 0.66 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: data.shoes === 'bare' ? data.bottomColor : data.shoeColor, roughness: 0.58 });
  const fabricTex = makeFabricTexture(data.topColor, data.topAccent, data.pattern, data.top);
  const topMat = new THREE.MeshStandardMaterial({ map: fabricTex, roughness: 0.62 });
  // For vests/overalls/jackets, arms show crisp undershirt color (topAccent)!
  const armClothColor = (data.top === 'vest' || data.top === 'overalls') ? data.topAccent : data.topColor;
  const sleeveMat = new THREE.MeshStandardMaterial({ color: armClothColor, roughness: 0.62 });

  const shapeMul = data.bodyShape === 'stocky' ? 1.12 : data.bodyShape === 'slim' ? 0.90 : data.bodyShape === 'athletic' ? 1.06 : 1.0;
  const tw = 0.96 * data.torsoW * shapeMul;
  const th = 0.98 * data.height;
  const td = 0.48 * data.torsoW * shapeMul;
  const limbScale = data.limbT * (data.bodyShape === 'stocky' ? 1.08 : data.bodyShape === 'slim' ? 0.92 : 1.0);

  // Classic Beveled Blocky Roblox Torso!
  const torso = new THREE.Group();
  hips.add(torso);
  const torsoMesh = new THREE.Mesh(makeBevelBoxGeo(tw, th, td, 0.048), topMat);
  torsoMesh.position.y = th / 2;
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  torso.add(torsoMesh);

  // Belt & gleaming brass buckle (matching Thomas in Reference Strip #4!)
  const belt = new THREE.Mesh(makeBevelBoxGeo(tw + 0.02, 0.14, td + 0.03, 0.025), new THREE.MeshStandardMaterial({ color: 0x3b2416, roughness: 0.55 }));
  belt.position.y = 0.03; belt.castShadow = true; hips.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.05), new THREE.MeshStandardMaterial({ color: '#facc15', metalness: 0.65, roughness: 0.28 }));
  buckle.position.set(0, 0.03, td / 2 + 0.02); hips.add(buckle);

  // Skirt / Pinafore Dress (matching Lily yellow dress in Reference Strip #5!)
  if (data.bottom === 'skirt') {
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(tw * 0.48, tw * 0.72, 0.60, 24), bottomMat);
    skirt.scale.set(1.0, 1.0, 0.62); skirt.position.y = -0.26; skirt.castShadow = true; hips.add(skirt);
  }

  // Classic Smooth Cylindrical Roblox Head!
  const neck = new THREE.Group();
  neck.position.y = th + 0.02; torso.add(neck);
  const head = new THREE.Group();
  head.position.y = 0.30 * data.headS;
  head.scale.setScalar(data.headS);
  neck.add(head);

  const headMesh = new THREE.Mesh(makeHeadGeo(data.headShape || 'classicCyl'), skinMat);
  headMesh.castShadow = true; headMesh.receiveShadow = true;
  head.add(headMesh);

  // Ears: at a turned head the ear is what tells the eye this is a head turned and not a head that ends
  [-1, 1].forEach(s => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12), skinMat);
    ear.position.set(s * 0.303, 0.015, -0.02);
    ear.scale.set(0.52, 1.18, 0.86);
    ear.rotation.z = s * -0.10;
    ear.castShadow = true; head.add(ear);
    const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), skinMat);
    lobe.position.set(s * 0.298, -0.062, -0.012);
    lobe.scale.set(0.46, 0.85, 0.82);
    head.add(lobe);
  });
  // brow ridge and chin: a break in the profile silhouette at the brow and at the jaw, nothing on the surface
  // a face can be switched off: at a grazing angle a painted eye slides to the edge of the head
  // and reads as a black blob on the outline, which is worse than no feature at all
  if (!data.noFace) build3DFace(head, data);

  const hasHat = data.hat && data.hat !== 'none';
  const hairMesh = buildHairMesh(data.hair, data.hairColor, data.hairTip, hasHat);
  head.add(hairMesh);

  const hatMesh = buildHatMesh(data.hat, data.hatColor, data.hatAccent);
  if (data.hair !== 'none' && data.hat !== 'none') hatMesh.position.y += 0.04;
  head.add(hatMesh);
  buildAccessoryMesh(data.accessory, head, torso, data.topAccent || data.hatAccent);

  // Classic Beveled Blocky Roblox Arms (full R15 shoulder + elbow articulation!)
  function buildArm(side) {
    const sh = new THREE.Group();
    const armW = 0.44 * limbScale;
    const armD = 0.44 * limbScale;
    sh.position.set(side * (tw / 2 + armW / 2 + 0.02), th - 0.16, 0);
    torso.add(sh);
    const upperLen = 0.46 * data.height;
    const lowerLen = 0.44 * data.height;

    const upper = new THREE.Mesh(makeBevelBoxGeo(armW, upperLen, armD, 0.045), sleeveMat);
    upper.position.y = -upperLen / 2 + 0.08; upper.castShadow = true; sh.add(upper);

    const elbow = new THREE.Group();
    elbow.position.y = -upperLen + 0.08; sh.add(elbow);
    const lowerMat = (data.top === 'tshirt') ? skinMat : sleeveMat;
    const lower = new THREE.Mesh(makeBevelBoxGeo(armW * 0.98, lowerLen, armD * 0.98, 0.042), lowerMat);
    lower.position.y = -lowerLen / 2; lower.castShadow = true; elbow.add(lower);

    // Classic blocky beveled Roblox hand
    const hand = new THREE.Mesh(makeBevelBoxGeo(armW * 0.94, 0.22, armD * 0.94, 0.04), skinMat);
    hand.position.y = -lowerLen - 0.04; hand.castShadow = true; elbow.add(hand);
    return { sh, elbow };
  }
  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // Classic Beveled Blocky Roblox Legs (full R15 hip + knee articulation!)
  function buildLeg(side) {
    const hip = new THREE.Group();
    const legW = (tw / 2) - 0.01;
    const legD = td;
    hip.position.set(side * (tw / 4), -0.02, 0);
    hips.add(hip);
    const upperLen = 0.48 * data.height;
    const lowerLen = 0.44 * data.height;

    const upper = new THREE.Mesh(makeBevelBoxGeo(legW, upperLen, legD, 0.04), bottomMat);
    upper.position.y = -upperLen / 2; upper.castShadow = true; hip.add(upper);

    const knee = new THREE.Group();
    knee.position.y = -upperLen; hip.add(knee);
    const shinMat = (data.bottom === 'shorts' || data.bottom === 'skirt') ? skinMat : bottomMat;
    const lower = new THREE.Mesh(makeBevelBoxGeo(legW * 0.98, lowerLen, legD * 0.98, 0.038), shinMat);
    lower.position.y = -lowerLen / 2; lower.castShadow = true; knee.add(lower);

    // Crisp flat-bottom boots/shoes (matching Reference Strip!)
    const foot = new THREE.Mesh(makeBevelBoxGeo(legW + 0.02, 0.18, legD + 0.06, 0.035), shoeMat);
    foot.position.set(0, -lowerLen - 0.05, 0.02); foot.castShadow = true; knee.add(foot);
    return { hip, knee };
  }
  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // Skeleton Rig Overlay
  const boneMat = new THREE.MeshBasicMaterial({ color: 0x06b6d4, depthTest: false, transparent: true, opacity: 0.9 });
  const jointMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, depthTest: false, transparent: true, opacity: 0.95 });
  function addJointMarker(parent) {
    const sph = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), jointMat);
    sph.renderOrder = 999; sph.visible = showRigOverlay; parent.add(sph); return sph;
  }
  const markers = [
    addJointMarker(hips), addJointMarker(neck), addJointMarker(head),
    addJointMarker(leftArm.sh), addJointMarker(leftArm.elbow),
    addJointMarker(rightArm.sh), addJointMarker(rightArm.elbow),
    addJointMarker(leftLeg.hip), addJointMarker(leftLeg.knee),
    addJointMarker(rightLeg.hip), addJointMarker(rightLeg.knee)
  ];
  function addBoneRod(parent, len, dir = -1) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, len, 6), boneMat);
    rod.position.y = (len / 2) * dir; rod.renderOrder = 998; rod.visible = showRigOverlay; parent.add(rod); markers.push(rod);
  }
  addBoneRod(hips, th, 1);
  addBoneRod(leftArm.sh, 0.46 * data.height, -1); addBoneRod(leftArm.elbow, 0.44 * data.height, -1);
  addBoneRod(rightArm.sh, 0.46 * data.height, -1); addBoneRod(rightArm.elbow, 0.44 * data.height, -1);
  addBoneRod(leftLeg.hip, 0.48 * data.height, -1); addBoneRod(leftLeg.knee, 0.44 * data.height, -1);
  addBoneRod(rightLeg.hip, 0.48 * data.height, -1); addBoneRod(rightLeg.knee, 0.44 * data.height, -1);

  root.traverse(obj => { if (obj.isMesh) obj.userData.villagerId = data.id; });
  const hitMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 2.2 * data.height, 8), new THREE.MeshBasicMaterial({ visible: false }));
  hitMesh.position.y = 1.1 * data.height; hitMesh.userData.villagerId = data.id; root.add(hitMesh);

  return { root, hips, torso, neck, head, leftArm, rightArm, leftLeg, rightLeg, markers, baseHipsY: 1.05 * data.height };
}

// The app fills this cache in initRealHairWigs(), which the port dropped. Same class as the cast's
// missing lines: the wigs exist and never arrive. setRealHair is that wiring, nothing more.
export function setRealHair(key, wig) { realHairCache[key] = wig; }
export function realHairKeys() { return Object.keys(realHairCache); }
export { buildCharacterRig, makeHeadGeo, makeBevelBoxGeo, makeFabricTexture, makeFaceTexture, buildHairMesh, buildHatMesh };

// ---------------------------------------------------------------------------------------------
// The film's actor interface, built on his rig. The beats set armL.rotation and legL.rotation and
// expect group, model and head; his rig gives sh/elbow and hip/knee. So the sh and hip groups ARE
// the channels, and the elbow and knee ride along as derived joints.
export function makeBlockActor(cfg, opts = {}){
  const rig = buildCharacterRig(cfg);
  const root = rig.root;
  // scale to the height asked for, measured off the geometry rather than trusting cfg.height
  root.updateMatrixWorld(true);
  let lo = Infinity, hi = -Infinity;
  root.traverse(o => { if(o.isMesh){ o.geometry.computeBoundingBox();
    const b = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
    lo = Math.min(lo, b.min.y); hi = Math.max(hi, b.max.y); } });
  const builtH = hi - lo;
  const wantH = opts.height || 1.55;
  if(builtH > 1e-6) root.scale.multiplyScalar(wantH / builtH);
  root.updateMatrixWorld(true);
  const a = {
    group: root, model: root, head: rig.head,
    armL: rig.leftArm.sh, armR: rig.rightArm.sh,
    legL: rig.leftLeg.hip, legR: rig.rightLeg.hip,
    elbowL: rig.leftArm.elbow, elbowR: rig.rightArm.elbow,
    kneeL: rig.leftLeg.knee, kneeR: rig.rightLeg.knee,
    rig, name: cfg.name || 'block', userData: { h: wantH }
  };
  return a;
}
