import puppeteer from 'puppeteer';
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage(); await page.setViewport({width:1080,height:1920});
await page.goto('file:///downloads/render/tools/probe_readback.html',{waitUntil:'domcontentloaded'});
for (const p of [false,true,true,false]) console.log('preserve',p,JSON.stringify(await page.evaluate(pp=>window.TEST(pp),p)));
await browser.close();
