const output=process.env.HARBOR_OUTPUT || '/workspace'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
const {chromium}=createRequire(new URL('../../../app/package.json',import.meta.url))('playwright')
const b=await chromium.launch({executablePath:'/usr/bin/chromium'})
try{
 const p=await b.newPage({viewport:{width:1280,height:800}})
 await p.setContent(readFileSync(output+'/ithaca.html','utf8'))
 await p.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())))
 if(await p.isVisible('#compare')){
  const check=await p.evaluate(async()=>{
   const art=document.querySelector('#art'),current=art.src
   document.querySelector('#compare').click();await art.decode()
   const changed=current!==art.src
   document.querySelector('#compare').click();await art.decode()
   return changed&&current===art.src
  })
  if(!check)throw Error('version switch')
 }
 await p.click('#choose');await p.click('nav button:nth-child(8)');await p.click('#choose')
 await p.click('#full');await p.keyboard.press('Escape')
 await p.click('#play');await p.waitForTimeout(4270)
 console.log(await p.innerText('#list'),await p.innerText('#caption'))
 await p.click('#play')
 await p.setViewportSize({width:390,height:844});await p.click('#next')
 console.log(await p.innerText('#caption'),await p.evaluate(()=>document.documentElement.scrollWidth))
 for(const [width,height] of [[390,844],[1280,800]]){
  const d=await b.newPage({viewport:{width,height}})
  await d.setContent(readFileSync(output+'/duel.html','utf8'))
  const hit=i=>d.locator('#deck button').nth(i).click()
  for(const [i,correct] of [[2,3],[1],[2]]){
   if(correct){await hit(0);await hit(1);await d.click('#go');if(await d.innerText('#go')!=='出招')throw Error('wrong answer')}
   await hit(i);if(correct)await hit(correct)
   await d.click('#go')
   console.log(width,await d.innerText('#hp'))
   await d.click('#go')
  }
  if(!(await d.innerText('#title')).includes('多元'))throw Error('ending')
  await d.click('#go')
  if(await d.innerText('#hp')!=='劫影　100%')throw Error('reset')
  await d.close()
 }
}finally{await b.close()}
