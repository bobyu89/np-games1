// Check offline decoding, seeking and the real hand-off between the live
// camera and the cached rendering. Never use a player's browser profile.
import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import {installedGame} from './offline-web.mjs';
import assert from 'node:assert/strict';
const root='../handoff/preview/歸航記-';
const faults=[];
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu']});
try{
 for(const mode of ['pocket','main','pwa']){
  const web=mode==='pwa',small=mode==='pocket';
  const p=await browser.newPage({offline:!web,viewport:{width:844,height:390},isMobile:true,hasTouch:true});
  p.setDefaultTimeout(8000);
  p.on('pageerror',err=>faults.push(err.message.slice(0,120)));
  p.on('console',msg=>{
   const rejectedRange=msg.location().url.endsWith('sun-tall.mp4?range-probe')&&msg.text().includes('416');
   if(msg.type()==='error'&&!rejectedRange)faults.push([msg.text().slice(0,140),msg.location().url.slice(-55)]);
  });
  if(web)await installedGame(p);
  else await p.goto(pathToFileURL(root+(small?'07-隨身巡診':'霧港公會')+'.html').href);
  if(web){
   const bytes=await p.evaluate(async()=>{
    const url='voyage/harbor/sun-tall.mp4';
    const all=new Uint8Array(await (await fetch(url)).arrayBuffer());
    for(const [range,start,end] of [['0-3',0,3],['-15',all.length-15,all.length-1],['47583-47700',47583,47700],['852-',852,all.length-1]]){
     const req=await fetch(url,{headers:{Range:'bytes='+range}});
     if(req.status!==206||req.headers.get('content-range')!=='bytes '+start+'-'+end+'/'+all.length)return false;
     const out=new Uint8Array(await req.arrayBuffer());
     if(out.length!==end-start+1||!out.every((byte,i)=>byte===all[start+i]))return false;
    }
    return (await fetch(url+'?range-probe',{headers:{Range:'bytes='+all.length+'-'}})).status===416;
   });
   assert.ok(bytes);
  }
  const decoded=await p.evaluate(async()=>{
   const cues={sun:23.43,cloud:13,rain:13,return:10.6,storm:8};
   let n=0;
   for(const shape of ['wide','tall'])for(const [name,length] of Object.entries(cues)){
    const v=document.createElement('video'),path='voyage/harbor/'+name+'-'+shape+'.mp4';
    v.muted=true;v.playsInline=true;v.preload='auto';
    const wait=event=>new Promise((ok,no)=>{
      const timeout=setTimeout(()=>no(new Error(path+' '+event)),4000);
      v.addEventListener(event,()=>{clearTimeout(timeout);ok()},{once:true});
    });
    const ready=wait('loadedmetadata');v.src=window.ithacaImages?.[path]??path;await ready;
    if((v.videoWidth>v.videoHeight)!==(shape==='wide')||Math.abs(v.duration-length)>.08)throw Error(path+' shape or time');
    for(const t of [.8,length-.4]){
     const here=wait('seeked');v.currentTime=t;await here;
     if(Math.abs(v.currentTime-t)>.15)throw Error(path+' time '+v.currentTime);
     ++n;
    }
    v.removeAttribute('src');v.load();
   }
   return n;
  });
  assert.equal(decoded,20);
  if(web)await p.locator('.guide-trigger').tap();
  await p.locator('#from-quay').tap();
  await p.waitForFunction(()=>+document.querySelector('#landing-camera').dataset.elapsed>13.6,undefined,{timeout:18000});
  const time=await p.evaluate(()=>{
   const canvas=document.querySelector('#landing-camera');
   const t=Number(canvas.dataset.elapsed);
   canvas.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext();
   return t;
  });
  await p.waitForFunction(t=>{
    const v=document.querySelector('video.harbor-reel');
    return v&&v.videoWidth>v.videoHeight&&!v.seeking&&!v.paused&&v.currentTime>t+.32&&v.currentTime<t+2;
  },time);
  await p.locator('#walk-skip').tap();
  await p.locator('.set-entry').waitFor();
  assert.equal(await p.locator('.harbor-reel').count(),0);
  console.log(mode,decoded,'seeks, switched to wide reel at',time);
  await p.close();
 }
 assert.deepEqual(faults,[]);
}finally{await browser.close()}
