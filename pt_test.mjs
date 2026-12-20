import puppeteer from 'puppeteer';
const b = await puppeteer.launch({ headless:'new', args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'] });
const p = await b.newPage();
await p.goto('about:blank');
console.log('eval', await p.evaluate(()=>1+1));
const gl = await p.evaluate(()=>{const c=document.createElement('canvas');const g=c.getContext('webgl2');return g? g.getParameter(g.VERSION):'no webgl';});
console.log('webgl', gl);
await b.close();
