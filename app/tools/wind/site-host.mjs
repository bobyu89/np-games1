import {readFileSync} from 'node:fs';
import {createServer} from 'node:http';
import {unzipSync} from 'three/addons/libs/fflate.module.js';
import {product,compactSite} from './pocket-site.mjs';
import assert from 'node:assert/strict';

// Never serve a filesystem path. Read only the final public site ZIP.
export async function siteHost(){
 const {version,files,chapter}=compactSite();
 const original=unzipSync(readFileSync(product));
 assert.deepEqual(Object.keys(original).sort(),Object.keys(files).sort());
 for(const [name,bytes] of Object.entries(files))assert(bytes.equals(original[name]),name);
 const manifest=JSON.parse(files['manifest.webmanifest']);
 assert.deepEqual([manifest.scope,manifest.start_url,manifest.display],['./','./','standalone']);
 const events=[];
 let revision=0,failed=false;
 const path='/games/trial-08/';
 const types={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',png:'image/png',
     woff2:'font/woff2', webmanifest:'application/manifest+json'};
 const server=createServer((req,res)=>{
  const local=req.url.split('?')[0];
  const name=local.slice(path.length)||'index.html';
  if(!local.startsWith(path)||!Object.hasOwn(files,name)){res.writeHead(404);return res.end()}
  events.push(name);
  if(failed&&name==='icon-192.png'){res.writeHead(503);return res.end()}
  let bytes=original[name];
  if(revision&&name==='sw.js')bytes=Buffer.from(files[name].toString().replace(version,version+'rev'+revision));
  if(revision&&name==='index.html')bytes=Buffer.from(files[name].toString().replace('<body>','<body data-revision="'+revision+'">'));
  res.writeHead(200,{'Content-Type':types[name.split('.').at(-1)],'Content-Length':bytes.length,'Cache-Control':'no-cache'});
  res.end(bytes);
 });
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 const url='http://127.0.0.1:'+server.address().port+path;
 const stop=async()=>{if(server.listening)await new Promise(ok=>{server.close(ok);server.closeAllConnections()})};
 return {stop,url,chapter,events,version,update:()=>{revision++},fail:()=>{failed=true},restore:()=>{failed=false}};
}

export async function installedPocket(p){
 const host=await siteHost();
 try{
  await p.goto(host.url,{timeout:30000});
  await p.locator('.it-home').waitFor({timeout:30000});
  await p.waitForFunction(()=>!!navigator.serviceWorker.controller,undefined,{timeout:30000});
  assert.equal(host.events.filter(k=>k===host.chapter).length,1,'single download');
  await p.context().setOffline(true);
  console.log('Switching off pocket site',host.version);
 }finally{await host.stop()}
 await p.reload();
 await p.locator('.it-home').waitFor();
}
