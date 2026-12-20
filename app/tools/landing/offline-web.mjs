// Use the compiled site at a nested URL and disconnect after installation.
// Playwright supplies a clean browser profile for every run.
import assert from 'node:assert/strict';
import {preview,createServer} from 'vite';

export async function installedGame(p,{dev=false}={}){
 const serverOptions={host:'127.0.0.1',port:0,strictPort:false};
 const config={logLevel:'silent',base:'/guild/',preview:serverOptions,server:serverOptions};
 const server=dev?await createServer(config):await preview(config);
 if(dev)await server.listen();
 const url=server.resolvedUrls.local[0];
 assert.ok(url.includes('/guild/'),url);
 let closed=false;
 const stop=async()=>{
  if(closed)return;
  closed=true;
  if(dev)await server.close();
  else{server.httpServer.closeAllConnections();await new Promise(ok=>server.httpServer.close(ok))}
 };
 p.on('close',()=>void stop());
 p.on('response',res=>{if(res.status()>=400&&!(res.status()===416&&res.url().endsWith('?range-probe')))console.error('Missing resource',res.url(),res.status())});
 // The first visit to Vite's development server also compiles modules.
 // Do not spend the game's per-action budget on that cold build.
 if(dev){
  const boot=Date.now();
  await p.goto(url,{timeout:30000});
  console.log('dev server ready',Date.now()-boot,'ms');
  return;
 }
 await p.goto(url);
 await p.waitForFunction(()=>!!navigator.serviceWorker.controller,undefined,{timeout:30000});
 // The island's media is fetched once the player sets sail; ask for it as the game would.
 await p.evaluate(()=>new Promise(ok=>{
  navigator.serviceWorker.addEventListener('message',e=>{if(e.data==='voyage-ready')ok()});
  navigator.serviceWorker.controller.postMessage('warm-voyage');
 }));
 await p.context().setOffline(true);
 await stop();
 await p.reload();
 const sw=await p.evaluate(async()=>{
  const names=(await caches.keys()).filter(n=>n.startsWith('mist-guild-')),name=names.join('+');
  const urls=(await Promise.all(names.map(async n=>(await (await caches.open(n)).keys()).map(k=>new URL(k.url).pathname)))).flat();
  return {name,count:urls.length,patients:urls.filter(n=>n.includes('art/live/patient-')).length,
     visitors:urls.filter(n=>n.includes('voyage/cast/')).length,
     assets:['art/live/shadow-moth.webp','voyage/harbor/morning.webp','voyage/lantern/pages.mp3','voyage/frames/V2.webp'].every(k=>urls.includes('/guild/'+k))};
 });
 console.log('server closed, offline',sw);
 assert(sw.patients>=96&&sw.visitors===45&&sw.assets);
}
