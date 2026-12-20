// Cache one compact release per URL scope. Leave the classic game's worker
// and the caches of sibling sites untouched. An open visit has already
// loaded the whole chapter. Switch future visits as soon as the complete
// replacement is ready. Never reload a page in the middle of a visit.
const {version,core,chapter,size}=__PORT__;
const base=self.registration.scope;
const prefix='zephyr@'+base+'#';
const bucket=prefix+version;
const resolve=name=>new URL(name,base).href;
const urls=new Set([...core,chapter].map(resolve));

async function measure(response){
 if(!response.body)return;
 let bytes=0,step=-1;
 const reader=response.body.getReader();
 while(true){
  const data=await reader.read();
  if(data.done)break;
  bytes+=data.value.byteLength;
  const fraction=Math.min(99,Math.floor(bytes/size*100));
  if(step<0||fraction-step>=4){
   step=fraction;
   for(const tab of await clients.matchAll({includeUncontrolled:true,type:'window'})){
    if(tab.url.startsWith(base))tab.postMessage({edition:chapter,progress:fraction});
   }
  }
 }
 if(bytes!==size)throw Error('Incomplete chapter bundle');
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(bucket);
 try{
  await cache.addAll(core.map(n=>new Request(resolve(n),{cache:'reload'})));
  const entry=await cache.match(base);
  if(!entry||!(await entry.text()).includes(JSON.stringify(chapter)))throw Error('Mixed mobile releases');
  const response=await fetch(resolve(chapter),{cache:'reload'});
  if(!response.ok||!/(java|ecma)script/i.test(response.headers.get('content-type')||''))throw Error('Chapter missing');
  await Promise.all([cache.put(resolve(chapter),response.clone()),measure(response)]);
  await self.skipWaiting();
 }catch(error){
  await caches.delete(bucket);
  throw error;
 }
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const old=(await caches.keys()).filter(name=>name.startsWith(prefix)&&name!==bucket);
 await Promise.all(old.map(name=>caches.delete(name)));
 await clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET')return;
 const url=new URL(req.url);
 if(req.mode==='navigate'){
  url.search='';url.hash='';
  if(url.href===resolve('index.html'))url.href=base;
 }
 if(!urls.has(url.href))return;
 event.respondWith((async()=>{
  const cached=await (await caches.open(bucket)).match(url.href);
  return cached||fetch(req);
 })());
});
