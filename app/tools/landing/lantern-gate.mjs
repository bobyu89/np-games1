// Sample both the walk and the working door independently of device frame rate.
import {chromium} from 'playwright';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const path=tmpdir()+'/ithaca-clips/island/gate/';
mkdirSync(path,{recursive:true});
const b=await chromium.launch({channel:'chrome',args:['--enable-gpu']});
const faults=[];
try{
 const p=await b.newPage({offline:true,viewport:{width:390,height:844},deviceScaleFactor:1.35});
 p.on('pageerror',e=>faults.push(e.message.slice(0,210)));
 p.on('requestfailed',r=>faults.push(r.url().slice(0,122)));
 p.on('console',m=>{if(m.type()==='error'||/GL_INVALID|Shader Error/.test(m.text()))faults.push(m.text().slice(0,320))});
 await p.goto(pathToFileURL('../handoff/preview/歸航記-霧港公會.html').href+'#record');
 await p.waitForFunction(()=>!!window.sampleWalk,undefined,{timeout:13000});
 await p.evaluate(()=>window.sampleWalk(2));
 await p.waitForTimeout(850);
 for(const [width,height] of [[390,844],[844,390],[768,1024]]){
  await p.setViewportSize({width,height});
  for(const t of [1.8,4.75,6.9,7.4,8,8.32,8.63,8.91,9.17,9.5,9.73,10.12]){
   await p.evaluate(t=>window.sampleWalk(t),t);await p.waitForTimeout(88);
   await p.screenshot({path:path+width+'-'+t+'.jpg',quality:94});
  }
  console.log('walk',width,faults.slice(-1));
 }
 assert.deepEqual(faults,[]);
}finally{await b.close()}
