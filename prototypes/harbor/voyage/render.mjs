import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createRequire} from 'node:module'
const {chromium}=createRequire(new URL('../../../app/package.json',import.meta.url))('playwright')
const b=await chromium.launch({executablePath:'/usr/bin/chromium'})
try{
const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
p.on('pageerror',console.error)
await p.setContent(readFileSync('暮潮.html','utf8'))
await p.waitForFunction(()=>window.drawVoyage!==undefined,null,{timeout:4500})
await p.evaluate(()=>document.fonts.ready)
await p.screenshot({path:'/tmp/sail.jpg'})
for(const key of ['light','wing','lin'])await p.tap('[data-spot='+key+']')
await p.tap('.entry')
await p.waitForSelector('.dial',{timeout:3000})
await p.click('dialog button[data-go=home]')
await p.click('#sail')
await p.click('.port')
mkdirSync('/tmp/sea',{recursive:true})
for(let i=0;i<120;i++){
 const raw=await p.evaluate(n=>{drawVoyage(n/120,n>72&&n<108?'lin':'');return document.querySelector('#voyage canvas').toDataURL('image/jpeg',.95).split(',')[1]},i)
 writeFileSync('/tmp/sea/'+String(i).padStart(3,'0')+'.jpg',Buffer.from(raw,'base64'))
}
}finally{await b.close()}
