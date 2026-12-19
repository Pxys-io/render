import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT='/downloads/render';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.ttf':'font/ttf','.png':'image/png'};
const server=http.createServer((req,res)=>{const p=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));fs.readFile(p,(e,b)=>{if(e){res.writeHead(404);res.end('nf');return;}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(b);});});
await new Promise(r=>server.listen(8098,r));
const browser=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage();
await page.setViewport({width:540,height:960,deviceScaleFactor:0.5});
page.on('pageerror',e=>console.error('PAGE ERROR:',e.message));
page.on('console',m=>{ if(m.type()==='error') console.error('CONSOLE:',m.text().slice(0,200)); });
const t0=Date.now();
await page.goto('http://127.0.0.1:8098/index.html?scale=0.3&post=0',{waitUntil:'domcontentloaded'});
try{ await page.waitForFunction('window.READY===true || window.ERR',{timeout:100000}); }catch(e){ console.log('TIMEOUT after', Date.now()-t0,'ms'); }
console.log('state', await page.evaluate(()=>({ready:!!window.READY, err:window.ERR||null})), 'load ms', Date.now()-t0);
await browser.close(); server.close();
