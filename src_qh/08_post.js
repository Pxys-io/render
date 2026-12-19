// ================================================================ POST STACK
// One shared look for every film: HDRI sky + image-based lighting, ACES tone
// mapping, ground-truth ambient occlusion, restrained bloom, depth of field,
// SMAA, and a lift-gamma-gain grade at the end.
const HDRI_FILES = {
  day:  '/assets/hdri/kloofendal_48d_partly_cloudy_puresky_1k.hdr',
  dusk: '/assets/hdri/qwantani_dusk_2_puresky_1k.hdr',
  night:'/assets/hdri/qwantani_dusk_2_puresky_1k.hdr'
};
const HDRI = {};
const pmrem = new THREE.PMREMGenerator(renderer);
pmrem.compileEquirectangularShader();
let hdriReady = false;

function loadHdri(key){
  return new Promise((res)=>{
    const path = HDRI_FILES[key];
    new RGBELoader().load(path, (tex)=>{
      tex.mapping = THREE.EquirectangularReflectionMapping;
      const env = pmrem.fromEquirectangular(tex).texture;
      HDRI[key] = {tex, env};
      res(true);
    }, undefined, ()=>{ res(false); });
  });
}

// grade: lift / gamma / gain, applied once at the end of the chain
const GradeShader = {
  uniforms: {
    tDiffuse: {value:null},
    lift:   {value: new THREE.Vector3(0.006, 0.004, 0.010)},
    gamma:  {value: new THREE.Vector3(0.98, 0.99, 1.02)},
    gain:   {value: new THREE.Vector3(1.04, 1.02, 0.98)},
    saturation: {value: 1.06}
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform vec3 lift, gamma, gain; uniform float saturation;
    varying vec2 vUv;
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      vec3 col = c.rgb;
      col = col * gain + lift;
      col = pow(max(col, 0.0), vec3(1.0/ (gamma*1.0 + 1e-4)));
      float l = dot(col, vec3(0.2126,0.7152,0.0722));
      col = mix(vec3(l), col, saturation);
      gl_FragColor = vec4(col, c.a);
    }`
};

let composer=null, renderPass=null, gtaoPass=null, bloomPass=null, bokehPass=null, gradePass=null, smaaPass=null;
function buildPost(){
  const w = canvas.width, h = canvas.height;
  composer = new EffectComposer(renderer);
  composer.setSize(w, h);
  renderPass = new RenderPass(scene, cam);
  composer.addPass(renderPass);
  try {
    gtaoPass = new GTAOPass(scene, cam, w, h);
    gtaoPass.output = GTAOPass.OUTPUT.Default;
    if (gtaoPass.updateGtaoMaterial) gtaoPass.updateGtaoMaterial({radius:0.42, distanceExponent:1.2, thickness:1.0, scale:1.0, samples:16, distanceFallOff:1.0});
    if (gtaoPass.updatePdMaterial) gtaoPass.updatePdMaterial({lumaPhi:10, depthPhi:2, normalPhi:3, radius:6, radiusExponent:1, rings:2, samples:16});
    composer.addPass(gtaoPass);
  } catch(e) { gtaoPass = null; }
  bloomPass = new UnrealBloomPass(new THREE.Vector2(w,h), 0.12, 0.40, 1.05);
  composer.addPass(bloomPass);
  bokehPass = new BokehPass(scene, cam, {focus: 8.0, aperture: 0.00018, maxblur: 0.0035});
  composer.addPass(bokehPass);
  gradePass = new ShaderPass(GradeShader);
  composer.addPass(gradePass);
  try {
    smaaPass = new SMAAPass(w, h);
    composer.addPass(smaaPass);
  } catch(e) { smaaPass = null; }
  composer.addPass(new OutputPass());
}
const POSTON = new URLSearchParams(location.search).get('post')!=='0';
if(POSTON) buildPost();

// depth of field follows the subject: focus on the point the camera looks at
function updateFocus(){
  const dir = new THREE.Vector3(); cam.getWorldDirection(dir);
  const target = cam.position.clone().add(dir.multiplyScalar(8));
  if (bokehPass) bokehPass.uniforms['focus'].value = cam.position.distanceTo(target);
}

function applyHdri(kind){
  const h = HDRI[kind] || HDRI.day;
  if(!h) return;
  try{ sky.visible=false; }catch(e){}
  scene.background = h.tex;
  scene.environment = h.env;
  scene.backgroundIntensity = kind==='night' ? 0.08 : kind==='dusk' ? 0.40 : 0.55;
  scene.environmentIntensity = kind==='night' ? 0.18 : kind==='dusk' ? 0.35 : 0.45;
}

// load both skies, then hand control to the shot list
Promise.all([loadHdri('day'), loadHdri('dusk')]).then(()=>{
  HDRI.night = HDRI.dusk;
  hdriReady = true;
  applyHdri('day');
  if (typeof window.onHdriReady === 'function') window.onHdriReady();
});
