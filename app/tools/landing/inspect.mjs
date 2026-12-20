import {createServer} from 'vite';
import {chromium} from 'playwright';
import {tmpdir} from 'node:os';
const s=await createServer({configFile:false,server:{host:'127.0.0.1',port:5702}});
await s.listen();
const b=await chromium.launch({channel:'chrome',args:['--enable-gpu']});
try{
 const p=await b.newPage();
 p.on('pageerror',e=>console.log(e.message.slice(-150)));
 await p.goto(s.resolvedUrls.local[0]+'tools/landing/inspect.html');
 await p.waitForFunction(()=>window.frame,undefined,{timeout:8500});
 for(const [width,height] of [[672,378],[320,598]]){
  await p.setViewportSize({width,height});
  for(const t of [0,1,2,3,4,5,6,7,8,9,9.5,10]){
   await p.evaluate(t=>window.frame(t),t);await p.screenshot({path:tmpdir()+'/ithaca-clips/w'+width+'_'+t+'.jpg'});
  }
 }
}finally{await b.close();await s.close()}
