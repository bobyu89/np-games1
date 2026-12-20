import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createRequire} from 'node:module'
const {chromium}=createRequire(new URL('../../../app/package.json',import.meta.url))('playwright')
const b=await chromium.launch({executablePath:'/usr/bin/chromium'})
try{
const p=await b.newPage({viewport:{width:1280,height:720}})
p.on('pageerror',e=>{throw e})
mkdirSync('/tmp/desktop60',{recursive:true})
await p.route('**/index.html',route=>route.fulfill({contentType:'text/html',body:readFileSync('/workspace/harbor-web/index.html','utf8').replace('<video muted playsinline preload="none"></video>','<img style="max-height:none" alt="">').replaceAll('#film video','#film img').replace("querySelector('video')","querySelector('img')").replace('clip.src=crossing','').replace('clip.play().catch',`window.step=async ([t,frame])=>{
 if(t<4.1){
  clip.src=frame
  await clip.decode()
 }
 cancelAnimationFrame(timer)
 if(t>=9.7&&!modal.open)el('visit').click()
 if(t>=10.55&&!window.answered){
  section.querySelector('.prompt').click()
  window.answered=true
 }
 if(t>=10.55)voice=12750
 if(modal.open)modal.style.opacity=smooth(t,9.7,10)
 for(const anim of modal.getAnimations({subtree:true})){anim.pause();anim.currentTime=Math.max(0,(t-(window.answered?10.55:9.7))*1000)}
 draw(t*1000);cancelAnimationFrame(timer)
 compose(t)
 passage.hidden=t>=8.9
 }
 return
 clip.play().catch`)}))
await p.goto('http://127.0.0.1:3000/index.html')
await p.waitForFunction(()=>!!window.step)
await p.addStyleTag({content:'*{animation:none!important;transition:none!important}'})
for(let i=Number(process.argv[3]||0);i<Number(process.argv[2]||756);i++){
 await p.evaluate(args=>window.step(args),[i/60,i<246?'data:image/jpeg;base64,'+readFileSync('/tmp/sail/'+String(i).padStart(3,'0')+'.jpg').toString('base64'):''])
 await p.screenshot({path:'/tmp/desktop60/'+String(i).padStart(3,'0')+'.jpg',quality:96})
}
}finally{await b.close()}
