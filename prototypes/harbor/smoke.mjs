import {readFileSync} from "node:fs"
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const {chromium}=createRequire(new URL('../../app/package.json',import.meta.url))('playwright')
const browser=await chromium.launch({executablePath:'/usr/bin/chromium'})
try{
for(const [width,height] of [[1440,900],[390,844],[320,568],[375,667],[430,932],[844,390]]){
 const p=await browser.newPage({viewport:{width,height},isMobile:width<960,hasTouch:width<960})
 p.setDefaultTimeout(3500)
 if(width===320)await p.emulateMedia({reducedMotion:'reduce'})
 p.on('pageerror',e=>{throw e})
 await p.setContent(readFileSync(new URL('歸航記.html',import.meta.url),'utf8'))
 await p.evaluate(()=>document.fonts.ready)
 const shot=tag=>p.screenshot({path:'/tmp/'+width+tag+'.jpg',quality:92})
 await p.waitForTimeout(300);await shot('')
 assert(await p.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+1),String(width))
 const click=k=>p.locator('button[data-go="'+k+'"]:visible').last().click()
 await click('read');await click('ask');const hp=()=>p.locator('.life [role=meter]').getAttribute('aria-valuenow')
 assert.equal(await hp(),'62')
 await click('bell')
 assert.equal(await hp(),'68')
 const choose=(key,v)=>p.locator('[data-go="'+key+'"][data-value="'+v+'"]').click()
 await p.waitForTimeout(500)
 await shot('ward')
 for(const [i,id] of [[1,'character'],[1,'character'],[7,'assoc'],[0,'radiate'],[2,'severity'],[3,'duration']]){
  await choose('sector',i)
  await choose('question','q-'+id)
  if(await p.locator('[data-go=interpret]').count()){
   await choose('interpret','cardiac')
  }
  if(await p.locator('[data-go=suspect]').count()){
   await choose('suspect','cardiac')
   await shot('bias');await choose('other','vascular')
  }
 }
 assert.equal(await p.locator('[data-go=log]').last().innerText(),'手記 · 5')
 assert.equal(await hp(),'76')
 assert(+await p.locator('.mist [role=meter]').getAttribute('aria-valuenow')<100)
 await click('log')
 await p.fill('textarea','觀察')
 await click('ask');assert.equal(await hp(),'76');await click('reflect');await click('home')
 await click('read');await choose('patient',1);await click('ask')
 assert.equal(await hp(),'88')
 await click('home')
 if(width===390)for(let i=0;i<4;i++){
  await click('read');await choose('patient',i);await click('ask')
  for(let j=0;j<8;j++)await choose('sector',j)
  await choose('sector',8)
  assert.equal(await p.locator('.prompt').count(),10)
  await choose('question','q-cc')
  assert(await p.locator('.reply').innerText())
  await click('home')
 }
 await click('book');await p.waitForTimeout(300);await shot('book')
 for(let i=0;i<12;i++)await click('next')
 assert.match(await p.locator('h2').innerText(),/獨眼蛾/)
 await click('map');await click('home')
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 console.log(width,'ok')
}
}finally{await browser.close()}
