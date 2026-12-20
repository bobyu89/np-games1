import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createRequire} from 'node:module'
const {chromium}=createRequire(new URL('../../../app/package.json',import.meta.url))('playwright')
const b=await chromium.launch({executablePath:'/usr/bin/chromium'})
try{
const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
p.on('pageerror',e=>{throw e})
await p.setContent(readFileSync('群島巡診.html','utf8'))
await p.waitForSelector('#badge:not(:empty)',{timeout:9000})
await p.tap("#skip")
await p.waitForTimeout(650)
await p.screenshot({path:'/workspace/cottage-mobile.png'})
await p.tap('#patient')
if(!(await p.innerText('#tale')).includes('「'))throw Error('patient tap')
await p.tap('#me')
if((await p.innerText('#tale')).includes('：「'))throw Error('hero tap')
await p.emulateMedia({reducedMotion:'reduce'})
for(const i of [0,4,6,7,11]){
 await p.evaluate(n=>document.querySelector('#ports').children[n].click(),i)
 await p.waitForTimeout(350)
 const raw=await p.evaluate(()=>document.querySelector('#route canvas').toDataURL().split(',')[1])
 writeFileSync('/tmp/cabin'+i+'.png',Buffer.from(raw,'base64'))
}
}finally{await b.close()}
