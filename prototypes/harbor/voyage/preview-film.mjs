import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createRequire} from 'node:module'
const {chromium}=createRequire(new URL('../../../app/package.json',import.meta.url))('playwright')
const b=await chromium.launch({executablePath:'/usr/bin/chromium'})
try{
const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
p.on('pageerror',e=>{throw e})
mkdirSync('/tmp/walk60',{recursive:true})
await p.route('**/index.html',route=>route.fulfill({contentType:'text/html',body:readFileSync('/workspace/harbor-web/index.html','utf8').replace('<video muted playsinline preload="none"></video>','<img style="max-height:none" alt="">').replaceAll('#film video','#film img').replace("querySelector('video')","querySelector('img')").replace('clip.src=crossing','').replace('clip.play().catch',`window.step=async ([t,frame])=>{
 if(t<4.1){
  clip.src=frame
  await clip.decode()
 }
 cancelAnimationFrame(timer)
 if(t>9.1)voice=11300;draw(t*1000);cancelAnimationFrame(timer)
 compose(t)
 passage.hidden=t>=8.9
 }
 return
 clip.play().catch`)}))
await p.goto('http://127.0.0.1:3000/index.html')
await p.waitForFunction(()=>!!window.step)
for(let i=Number(process.argv[3]||0);i<Number(process.argv[2]||708);i++){
 await p.evaluate(args=>window.step(args),[i/60,i<246?'data:image/jpeg;base64,'+readFileSync('/tmp/sail/'+String(i).padStart(3,'0')+'.jpg').toString('base64'):''])
 await p.screenshot({path:'/tmp/walk60/'+String(i).padStart(3,'0')+'.jpg',quality:96})
}
}finally{await b.close()}
