import {readFileSync} from "node:fs"
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const {chromium}=createRequire(new URL('../../app/package.json',import.meta.url))('playwright')
const browser=await chromium.launch({executablePath:'/usr/bin/chromium'})
try{
const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
await p.setContent(readFileSync(new URL('歸航記.html',import.meta.url),'utf8'))
await p.evaluate(()=>document.fonts.ready)
const tap=async(key,value='')=>p.evaluate(([key,value])=>document.querySelector('[data-go="'+key+'"]'+(value?'[data-value="'+value+'"]':'')).click(),[key,value])
await tap('read');await tap('ask')
let n=0
async function capture(seconds){
 for(let i=0;i<seconds*15;i++){
  await p.evaluate(t=>{
   for(const a of document.getAnimations()){
    if(a.base===undefined){a.pause();a.base=t}
    a.currentTime=t-a.base
   }
  },n*1000/15)
  await p.screenshot({path:'/tmp/harbor-motion/'+String(n++).padStart(4,'0')+'.jpg',quality:93})
 }
}
await capture(1)
await tap('bell');await capture(1.4)
await tap('sector','1');await capture(1)
await tap('question','q-character');await capture(2.4)
const before=await p.locator('#heading').innerText()
await tap('again')
assert.equal(await p.locator('#heading').innerText(),before)
assert.equal(await p.locator('.tools button').first().innerText(),'手記 · 1')
await capture(1.6)
await tap('interpret','cardiac');await capture(2.6)
}finally{await browser.close()}
