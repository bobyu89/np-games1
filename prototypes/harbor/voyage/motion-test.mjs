import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createRequire} from 'node:module'
const {chromium}=createRequire(new URL('../../../app/package.json',import.meta.url))('playwright')
const b=await chromium.launch({executablePath:'/usr/bin/chromium'})
try{
const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
p.on('pageerror',e=>{throw e})
mkdirSync('/tmp/weather',{recursive:true})
await p.setContent(readFileSync('群島巡診.html','utf8').replace(' land(0)\n sail()\n}',` land(0)
 window.frameScene=async(n,level,t)=>{
 cancelAnimationFrame(timer);island=n;stages[n]=level;transition=null
 const {bed,enemy}=entries[current()]
 await Promise.all([atlas[level],party[avatar],...(level===4?[enemy]:[bed])].map(src=>image(src).decode()))
 draw(t);cancelAnimationFrame(timer)
 return canvas.toDataURL('image/jpeg',.95).split(',')[1]
 }
}`))
await p.waitForFunction(()=>window.frameScene!==undefined)
let frame=0
for(const [n,l] of [[0,0],[4,0],[6,0],[8,2],[7,0],[11,3],[11,4],[11,5]]){
 for(let i=0;i<60;i++){
 const data=await p.evaluate(args=>window.frameScene(...args),[n,l,3200+i*50+(n===11?l*3000:0)])
 writeFileSync('/tmp/weather/'+String(frame++).padStart(4,'0')+'.jpg',Buffer.from(data,'base64'))
 }
}
}finally{await b.close()}
