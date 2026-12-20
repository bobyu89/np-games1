import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createRequire} from 'node:module'
const {chromium}=createRequire(new URL('../../../app/package.json',import.meta.url))('playwright')
const b=await chromium.launch({executablePath:'/usr/bin/chromium'})
try{
const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
p.on('pageerror',e=>{throw e})
p.on('response',r=>{if(!r.ok()) console.log(r.status(),r.url().slice(0,90))})
p.setDefaultTimeout(8000)
for(const [file,button] of [['','button#visit'],['deck.html','.entry'],['guild.html','main button']]){
 await p.goto('http://127.0.0.1:3000/'+file)
 if(!file)await p.waitForSelector('#loading',{state:'hidden'})
 if(!file)await p.tap("#skip")
 if(file==='deck.html')await p.waitForFunction(()=>window.drawVoyage!==undefined)
 await p.tap(button)
 if(file==='guild.html')await p.tap('button[data-go=ask]')
 await p.waitForSelector('.dial')
 await p.tap('.prompt')
 console.log(file||'index',await p.locator('.reply').innerText())
}
}finally{await b.close()}
