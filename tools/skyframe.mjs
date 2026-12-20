import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
import { writePng } from './pngwrite.mjs';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png','.glb':'model/gltf-binary','.hdr':'application/octet-stream'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8595,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:1080,height:1920});
page.on('pageerror',e=>console.log('PAGEERR',String(e).slice(0,200)));
await page.goto('http://127.0.0.1:8595/index.html?scale=1&post=0&aa=0&strict=0',{waitUntil:'domcontentloaded'});
await page.waitForFunction('window.READY===true||window.ERR',{timeout:120000});
const T=Number(process.argv[2]||146.9);
const SKY=process.argv[3]||'qwantani_sunset_puresky';
const TAG=process.argv[8]||'skyfinal';
const BI=Number(process.argv[4]||0.20), ROT=Number(process.argv[5]||90), EI=Number(process.argv[6]||0.15), TILT=Number(process.argv[7]||0.34);
const stats=await page.evaluate(async(a)=>{
  const THREE=await import('three');
  const {RGBELoader}=await import('three/addons/loaders/RGBELoader.js');
  window.__T=THREE;
  const t=await new RGBELoader().loadAsync('/assets/hdri/'+a.sky+'_1k.hdr');
  t.mapping=THREE.EquirectangularReflectionMapping;
  window.__tex=t;
  const pm=new THREE.PMREMGenerator(window.SCENE.renderer); pm.compileEquirectangularShader(); window.__pm=pm;
  // horizon colour straight out of the equirect data: rows 45-60% are the band above the horizon
  const d=t.image.data, w=t.image.width, h=t.image.height, ch=Math.round(d.length/(w*h));
  const f=(v)=>THREE.DataUtils.fromHalfFloat(v);
  const r0=Math.floor(h*0.45), r1=Math.floor(h*0.60);
  let R=0,G=0,B=0,n=0, colBest=-1, colLum=-1;
  for(let y=r0;y<r1;y++){ let cr=0,cg=0,cb=0;
    for(let x=0;x<w;x++){ const i=(y*w+x)*ch; const r=f(d[i]),g=f(d[i+1]),b=f(d[i+2]);
      R+=r;G+=g;B+=b;cr+=r;cg+=g;cb+=b;n++; }
    const lum=(cr+cg+cb)/w; if(lum>colLum){colLum=lum;} }
  // brightest column, second pass
  const colL=new Array(w).fill(0);
  for(let y=r0;y<r1;y++) for(let x=0;x<w;x++){ const i=(y*w+x)*ch; colL[x]+=f(d[i])+f(d[i+1])+f(d[i+2]); }
  colBest=colL.indexOf(Math.max(...colL));
  R/=n;G/=n;B/=n;
  const lum=0.2126*R+0.7152*G+0.0722*B;
  const k=lum>0? 0.22/lum : 1;
  return {ch,w,h,horizon:[+R.toFixed(3),+G.toFixed(3),+B.toFixed(3)],lum:+lum.toFixed(3),fogK:+k.toFixed(3),
          sunAz:+(360*colBest/w).toFixed(0), fog:[+(R*k).toFixed(3),+(G*k).toFixed(3),+(B*k).toFixed(3)]};
}, {sky:SKY});
console.log('SKYSTATS '+JSON.stringify(stats));
await page.evaluate((a)=>{ window.NORENDER=true; window.renderAt(a.tt); window.__camRot0=window.SCENE.cam.rotation.x; },{tt:T});
const shoot=async(f,fn,arg)=>{ await page.evaluate(fn,arg);
  const r=await page.evaluate(()=>{const g=window.SCENE.renderer.getContext();const w=g.drawingBufferWidth,h=g.drawingBufferHeight,px=new Uint8Array(w*h*4);g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,px);let s='';const CH=0x8000;for(let i=0;i<px.length;i+=CH)s+=String.fromCharCode.apply(null,px.subarray(i,i+CH));return{s:btoa(s),w,h};});
  writePng(f,Buffer.from(r.s,'base64'),r.w,r.h,true); console.log('shot',f); };
const apply=(arg)=>{ const S=window.SCENE,TH=window.__T, t=window.__tex;
  S.scene.background=t; S.scene.backgroundIntensity=arg.bi;
  S.scene.backgroundRotation=new TH.Euler(0,arg.rot*Math.PI/180,0);
  S.scene.environment=window.__pm.fromEquirectangular(t).texture; S.scene.environmentIntensity=arg.ei;
  S.scene.environmentRotation=new TH.Euler(0,arg.rot*Math.PI/180,0);
  // fog follows the sky: its colour is the HDRI horizon, its density follows the light in that sky
  const fc=arg.fog; S.scene.fog=new TH.FogExp2(new TH.Color().setRGB(fc[0],fc[1],fc[2]),arg.dens);
  S.cam.rotation.x=window.__camRot0+arg.tilt; S.cam.updateMatrixWorld(true);
  S.renderer.render(S.scene,S.cam); };
await shoot('/downloads/'+TAG+'_true.png',apply,{bi:BI,rot:ROT,ei:EI,fog:stats.fog,dens:0.0055,tilt:0});
await shoot('/downloads/'+TAG+'_up.png',apply,{bi:BI,rot:ROT,ei:EI,fog:stats.fog,dens:0.0055,tilt:TILT});
await browser.close(); server.close();
