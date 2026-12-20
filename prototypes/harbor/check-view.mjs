import {readFileSync} from "node:fs"
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const {chromium}=createRequire(new URL('../../app/package.json',import.meta.url))('playwright')
const browser=await chromium.launch({executablePath:'/usr/bin/chromium'})
try{
const p=await browser.newPage({viewport:{width:390,height:844}})
await p.setContent(readFileSync('歸航記.html','utf8'))
await p.evaluate(()=>document.fonts.ready)
for(let i=0;i<4;i++){
 const click=(k,n=0)=>p.locator('[data-go="'+k+'"]').nth(n).evaluate(b=>b.click())
 await click('read');await click('patient',i);await click('ask')
 for(let j=0;j<2;j++){
 if(j){await click('sector',7);await click('question')}
 await p.waitForTimeout(350)
 assert(await p.evaluate(()=>document.querySelector(".moth").getBoundingClientRect().bottom < document.querySelector(".rest").getBoundingClientRect().top))
 const box=await p.locator('.dial').boundingBox()
 await p.screenshot({path:'/tmp/d'+i+j+'.jpg',clip:box})
 if(!i)await p.screenshot({path:j?'bias.jpg':'ward.jpg'})
 }
 await p.keyboard.press('Escape')
}
}finally{await browser.close()}
