import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createRequire} from 'node:module'
const {chromium}=createRequire(new URL('../../../app/package.json',import.meta.url))('playwright')
const b=await chromium.launch({executablePath:'/usr/bin/chromium'})
try{
const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
p.setDefaultTimeout(3500)
p.on('pageerror',e=>{throw e})
await p.setContent(readFileSync('群島巡診.html','utf8'))
await p.waitForSelector('#badge:not(:empty)')
const tap=s=>p.locator(s).first().click()
for(let i=0;i<12;i++){
 if(i===1||i===4||i===11){
  await tap('#role')
  await p.locator('#pick button').nth(i%6).click()
 }
 await p.waitForTimeout(420)
 await p.screenshot({path:'/tmp/port'+i+'.jpg'})
 await tap('#patient')
 await tap('#visit')
 await p.waitForSelector('.dial')
 console.log(i,await p.locator('.plateTitle').innerText(),await p.locator('.signature').innerText())
 await tap('.prompt')
 await tap('dialog header button')
 await tap('#next')
}
await tap('#list')
await p.locator('#pick button').nth(7).click()
await tap('#guild')
await tap('#depart')
}finally{await b.close()}
