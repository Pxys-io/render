// Render one frame per rig from any page in the repo. Same contract as stills7.mjs: the page sets
// window.READY and window.SCENE, the rig list comes from /tmp/rigs.json, output lands in /tmp/stills.
import puppeteer from 'puppeteer'; import http from 'http'; import fs from 'fs'; import path from 'path';
import { writePng } from './pngwrite.mjs';
const ROOT = '/downloads/render';
const PAGE = process.argv[2];
const OUT = process.argv[3] || '/tmp/stills';
if (!PAGE) { console.error('usage: node tools/stills-any.mjs <page path> [out dir]'); process.exit(2); }
const MIME = {'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.gltf':'model/gltf+json','.bin':'application/octet-stream','.jpg':'image/jpeg','.glb':'model/gltf-binary'};
const PORT = Number(process.env.PORT || 8660);
const server = http.createServer((q, r) => {
  const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end('nf'); return; }
    r.writeHead(200, {'Content-Type': MIME[path.extname(p)] || 'application/octet-stream'}); r.end(b); });
});
await new Promise(r => server.listen(PORT, r));
const browser = await puppeteer.launch({headless:'new', args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--hide-scrollbars']});
const page = await browser.newPage();
await page.setCacheEnabled(false);   // a stale page renders the last edit's picture and looks like a no-op
await page.setViewport({width:1080, height:1920, deviceScaleFactor:1});
page.on('pageerror', e => console.error('PAGE ERROR:', e.message));
page.on('console', m => { if (m.type() === 'error') console.error('CONSOLE:', m.text()); });
await page.goto('http://127.0.0.1:' + PORT + PAGE, {waitUntil:'domcontentloaded', timeout:120000});
await page.waitForFunction('window.READY===true', {timeout:120000});
await page.waitForFunction('window.TIMELINE || window.READY===true', {timeout:120000}).catch(() => {});
await new Promise(r => setTimeout(r, 1500));   // the timeline fetch lands after READY, and a still taken
                                              // before it is a still of no shot at all
fs.mkdirSync(OUT, {recursive:true});
for (const r of JSON.parse(fs.readFileSync('/tmp/rigs.json','utf8'))) {
  const s = await page.evaluate((rig) => {
    const S = window.SCENE, T3 = S.THREE, c = S.cam;
    // a still at a timeline time comes out of the film's own renderer, moves and states included: a
    // frame from the harness is not the film's frame, and a still sent on must be the film's own
    if (typeof rig.t === 'number' && window.renderAt) {
      if (!window.TIMELINE) return { s: '', w: 0, h: 0, mean: -1, sd: -1, mx: -1, err: 'timeline not loaded' };
      window.renderAt(rig.t);
      const g0 = S.renderer.getContext(), w0 = g0.drawingBufferWidth, h0 = g0.drawingBufferHeight;
      const px0 = new Uint8Array(w0*h0*4); g0.readPixels(0,0,w0,h0,g0.RGBA,g0.UNSIGNED_BYTE,px0);
      let str0=''; const C0=0x8000;
      for (let k=0;k<px0.length;k+=C0) str0 += String.fromCharCode.apply(null, px0.subarray(k,k+C0));
      let sum0=0,sum20=0,n0=0,mx0=0;
      for (let k=0;k<px0.length;k+=4*13){ const v=(px0[k]+px0[k+1]+px0[k+2])/3; sum0+=v; sum20+=v*v; n0++; if(v>mx0)mx0=v; }
      const m0=sum0/n0;
      return { s: btoa(str0), w: w0, h: h0, mean:+m0.toFixed(1), sd:+Math.sqrt(Math.max(0,sum20/n0-m0*m0)).toFixed(1), mx: mx0 };
    }
    if (rig.mirror && window.mirrorCamera) { const m = window.mirrorCamera(rig); rig.p = m.p; rig.look = m.look; rig.fov = m.fov; }
    if (rig.sunken && window.sunkenCamera) { const m = window.sunkenCamera(rig); rig.p = m.p; rig.look = m.look; rig.fov = m.fov; }
    if (window.MIRROR) window.MIRROR.visible = !!rig.mirror;
    const wtr = S.scene.getObjectByName('water');
    if (wtr) { wtr.material.transparent = !!(rig.mirror||rig.sunken); wtr.material.opacity = rig.mirror ? 0.52 : (rig.sunken ? 0.85 : 1);
      wtr.material.side = rig.sunken ? S.THREE.DoubleSide : S.THREE.FrontSide; wtr.material.needsUpdate = true; }
    if (rig.night && window.APPLY_STATE) window.APPLY_STATE('night');
    if (rig.state && window.APPLY_STATE) window.APPLY_STATE(rig.state);
    if (typeof rig.moon === 'number' && window.MOON_KEY) window.MOON_KEY.intensity = rig.moon;   // a named state, so a still can be judged in the light the shot is lit in
    if (window.DOOR_LIGHT) window.DOOR_LIGHT.visible = !!rig.door;
    if (window.DOOR_PANES) for (const pn of window.DOOR_PANES) pn.visible = !!rig.door;
    if (window.DOOR_LAMP) window.DOOR_LAMP.visible = !!rig.door;
    if (window.DOOR_POOL) window.DOOR_POOL.visible = !!rig.door;
    if (window.FOGWALL) window.FOGWALL.visible = !!rig.fog;
    if (window.TIN) window.TIN.visible = !!rig.tin;
    if (window.TIN_PAPERS) window.TIN_PAPERS.visible = !!rig.tin;
    if (window.TIN_LIGHT) window.TIN_LIGHT.visible = !!rig.tin;
    if (window.QUAY_LAMP) window.QUAY_LAMP.intensity = rig.tin ? 1.2 : 58;
    if (window.CURTAIN_FILL) window.CURTAIN_FILL.visible = !!rig.fill;
    if (window.setPane) window.setPane(rig.glass || 'off');
    if (rig.reach && window.HOUSE && window.HOUSE.mum && window.HOUSE.mum.arms) {
      const a = window.HOUSE.mum.arms[0], b = window.HOUSE.mum.arms[1];
      a.rotation.set(-1.42, 0, 0.40); b.rotation.set(-0.20, 0, -0.16);
    }
    if (rig.state && window.HOUSE) { const st = (/Open$/.test(rig.state) || rig.state === 'curtainOpen') ? 'open' : 'closed';
      window.HOUSE.setCurtains(st); if (window.HOUSE.stageCurtain) window.HOUSE.stageCurtain(st); }
    if (window.SCENE && window.SCENE.scene) { const cf = window.SCENE.scene.getObjectByProperty && null; }
    if (window.SUNLIGHT) window.SUNLIGHT.visible = !!rig.sunken;
    if (rig.sunken) { S.scene.fog = new S.THREE.FogExp2(0x0b1c28, 0.030);
      S.scene.traverse(o => { if (o.userData && o.userData.moored !== undefined) o.visible = false; }); }
    else { S.scene.fog = null; }
    // A STILL IS SHOT ON THE RIG IT NAMES. Without this the page does not know which set is being
    // filmed, so a room rig draws no figures: the people's visibility is decided from the rig name.
    window.__rigName = rig.name;
    window.__rigSubj = rig.subj || '';
    // the people's visibility is on a 100 ms tick and a still renders now: a frame shot between two
    // ticks draws whichever set the last tick chose
    if (window.updatePeople) window.updatePeople();
    // the room has two stagings of the same pair - at the table and at the fire - and a still that
    // does not stage them shoots whichever one the page was left in
    if (window.HOUSE && window.HOUSE.stageRoom) window.HOUSE.stageRoom(rig.name);
    // the room's light is a state and not a fixed rig: the same two men are lit by the window in the
    // morning and by the fire at night, and the difference has to be the light, not the camera
    if (window.LAMP_LIGHT) window.LAMP_LIGHT.intensity = window.ROOM_LAMP_INTENSITY
      ? window.ROOM_LAMP_INTENSITY(rig.state || (rig.day ? 'day' : (rig.fire ? 'fire' : '')))
      : (rig.day ? 2.5 : (rig.fire ? 5.0 : 14.0));
    if (window.WINDOW_FILL) window.WINDOW_FILL.visible = !!rig.day;
    if (window.FIRE_LIGHT) window.FIRE_LIGHT.visible = !!rig.fire;
    if (window.FIRE_LIGHT) window.FIRE_LIGHT.intensity = rig.fire ? 26.0 : 0;
    c.fov = rig.fov; c.position.set(...rig.p); c.lookAt(new T3.Vector3(...rig.look));
    c.updateProjectionMatrix(); c.updateMatrixWorld(true);
    if (window.CHAR_FILL) window.CHAR_FILL.position.copy(c.position);
    S.renderer.render(S.scene, c);
    const g = S.renderer.getContext(), w = g.drawingBufferWidth, h = g.drawingBufferHeight;
    const px = new Uint8Array(w*h*4); g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,px);
    let str = ''; const CH = 0x8000;
    for (let k = 0; k < px.length; k += CH) str += String.fromCharCode.apply(null, px.subarray(k, k+CH));
    let sum=0,sum2=0,n=0,mx=0;
    for (let k=0;k<px.length;k+=4*13){ const v=(px[k]+px[k+1]+px[k+2])/3; sum+=v; sum2+=v*v; n++; if(v>mx)mx=v; }
    const m=sum/n;
    return { s: btoa(str), w, h, mean:+m.toFixed(1), sd:+Math.sqrt(Math.max(0,sum2/n-m*m)).toFixed(1), mx };
  }, r);
  writePng(path.join(OUT, r.name + '.png'), Buffer.from(s.s, 'base64'), s.w, s.h, true);
  console.log(r.name, 'mean', s.mean, 'sd', s.sd, 'max', s.mx);
}
await browser.close(); server.close();
