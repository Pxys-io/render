import puppeteer from 'puppeteer'; import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.gltf':'model/gltf+json','.bin':'application/octet-stream','.jpg':'image/jpeg','.glb':'model/gltf-binary'};
const server=http.createServer((q,r)=>{const p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){r.writeHead(404);r.end('nf');return;}r.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});r.end(b);});});
await new Promise(r=>server.listen(8662,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:1080,height:1920});
await page.goto('http://127.0.0.1:8662/films/the-fog/index.html',{waitUntil:'domcontentloaded',timeout:120000});
await page.waitForFunction('window.READY===true',{timeout:120000});
const out=await page.evaluate(()=>{
  const S=window.SCENE,T3=S.THREE,c=S.cam;
  const H=window.HOUSE||{}; const r={floorY:H.HOUSE?H.HOUSE.floorY:'?'};
  window.__rigName='tableTop'; window.__rigSubj='room';
  if(H.stageRoom) H.stageRoom('tableTop');
  if(window.updatePeople) window.updatePeople();
  c.fov=40; c.position.set(2.75,2.90,9.75); c.lookAt(new T3.Vector3(1.75,2.36,9.05));
  c.updateProjectionMatrix(); c.updateMatrixWorld(true);
  for(const [k,ch] of [['dad',H.dad],['mum',H.mum]]){
    if(!ch){r[k]='NONE';continue;}
    const g=ch.group; g.updateMatrixWorld(true);
    const v=new T3.Vector3().setFromMatrixPosition(g.matrixWorld);
    const pv=v.clone().project(c);
    r[k]={pos:[+v.x.toFixed(2),+v.y.toFixed(2),+v.z.toFixed(2)],visible:g.visible,
      foot_px:[Math.round((pv.x*0.5+0.5)*1080),Math.round((1-(pv.y*0.5+0.5))*1920)],
      inFront:pv.z<1};
    // the hand: last forearm's world end
    const fa=ch.forearms&&ch.forearms[0];
    if(fa){ const hand=fa.localToWorld(new T3.Vector3(0,-0.30,0)); const ph=hand.clone().project(c);
      r[k].hand=[+hand.x.toFixed(2),+hand.y.toFixed(2),+hand.z.toFixed(2)];
      r[k].hand_px=[Math.round((ph.x*0.5+0.5)*1080),Math.round((1-(ph.y*0.5+0.5))*1920)]; }
  }
  const t=window.HOUSE&&window.HOUSE.HOUSE;
  r.tableTopY = t? +(t.floorY+0.76).toFixed(2) : '?';
  return r;
});
console.log(JSON.stringify(out,null,1));
await browser.close(); server.close();
