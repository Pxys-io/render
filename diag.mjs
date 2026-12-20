import puppeteer from 'puppeteer';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT = process.cwd();
const MIME = { '.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.hdr':'application/octet-stream','.ttf':'font/ttf' };
const server = http.createServer((req,res)=>{ const p=path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  fs.readFile(p,(e,b)=>{ if(e){res.writeHead(404);res.end('nf');return;} res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'}); res.end(b); }); });
await new Promise(r=>server.listen(8620,r));
const browser = await puppeteer.launch({ headless:'new', args:['--no-sandbox','--disable-setuid-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'] });
const page = await browser.newPage();
page.on('pageerror', e=>console.log('PAGEERROR:', e.message));
page.on('console', m=>console.log('CONSOLE:', m.type(), m.text().slice(0,200)));
page.on('error', e=>console.log('CRASH:', e.message));
browser.on('disconnected', ()=>console.log('BROWSER DISCONNECTED'));
await page.setViewport({width:1080,height:1920,deviceScaleFactor:1});
try { await page.goto('http://127.0.0.1:8620/films/the-tide-mark/scene.html?scale=1', { waitUntil:'domcontentloaded', timeout:60000 }); console.log('loaded'); } catch(e){ console.log('GOTO FAIL:', e.message); }
try { await page.waitForFunction('window.READY===true', {timeout:60000}); console.log('READY'); } catch(e){ console.log('READY FAIL:', e.message); }
await browser.close(); server.close();
