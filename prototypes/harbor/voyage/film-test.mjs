import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createRequire} from 'node:module'
const {chromium}=createRequire(new URL('../../../app/package.json',import.meta.url))('playwright')
const b=await chromium.launch({executablePath:'/usr/bin/chromium'})
try{
const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
p.on('pageerror',e=>{throw e})
const c=await p.context().newCDPSession(p)
mkdirSync('/tmp/intro',{recursive:true})
let start=0,last=-1,prev
c.on('Page.screencastFrame',({data,metadata,sessionId})=>{
 c.send('Page.screencastFrameAck',{sessionId}).catch(()=>{})
 if(!start)return
 const i=Math.round((metadata.timestamp-start)*24)
 if(i<0||i>330)return
 const frame=Buffer.from(data,'base64')
 while(last<i){last++;writeFileSync('/tmp/intro/'+String(last).padStart(3,'0')+'.jpg',prev||frame)}
 prev=frame
})
await c.send('Page.startScreencast',{format:'jpeg',quality:94})
await p.goto('http://127.0.0.1:3000/')
await p.waitForFunction(()=>document.querySelector('video').currentTime>0.01,{},{timeout:6000})
start=await p.evaluate(()=>Date.now()/1000-document.querySelector('video').currentTime)
await p.waitForSelector('#passage',{state:'hidden',timeout:12500})
console.log('arrived',Date.now()/1000-start)
await p.waitForTimeout(1700)
await c.send('Page.stopScreencast')
await p.tap('#next')
await p.tap('#skip')
await p.tap('#patient')
console.log(await p.innerText('#tale'))
}finally{await b.close()}
