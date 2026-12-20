import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createRequire} from 'node:module'
const {chromium}=createRequire(new URL('../../../app/package.json',import.meta.url))('playwright')
const b=await chromium.launch({executablePath:'/usr/bin/chromium'})
try{
const p=await b.newPage({reducedMotion:"reduce",viewport:{width:390,height:844},isMobile:true,hasTouch:true})
p.on('pageerror',e=>{throw e})
await p.setContent(readFileSync('群島巡診.html','utf8'))
await p.waitForSelector('#badge:not(:empty)',{timeout:9000})
for(let i=0;i<12;i++){
 for(let n=0;n<=5;n++){
  if(!i){
   await p.waitForTimeout(n?2750:500)
   await p.locator('#route').screenshot({path:'/tmp/part'+n+'.jpg'})
  }
  await p.evaluate(([i,n])=>{
   const tap=q=>{
    const b=document.querySelector(q)
    if(!b||b.disabled)throw Error(q+' '+i+'/'+n+' '+modal.innerText.slice(-140))
    b.click()
   }
   if(stages[i]!==n)throw Error('wrong stage')
   if(n===5){tap('#next');return}
   if(n===1){
    tap('[data-part="0"]')
    for(let k=0;k<30&&modal.open&&document.querySelector("#turn");k++)tap('#turn')
    if(stages[i]!==1)throw Error('replay')
   }
   tap('#visit')
   if(n===4){
    for(let j=0;j<4;j++){
     const c=cases[i*4+j]
     if(!!document.querySelector("#chapter .creature")!==(j===3))throw Error("boss timing")
     const choices=[...document.querySelectorAll('#answers button')]
     choices[c.forms.findIndex(f=>f.id!==c.answer.truth)].click()
     if(stages[i]!==4||!document.querySelector('#result').textContent)throw Error('wrong answer')
     choices[c.forms.findIndex(f=>f.id===c.answer.truth)].click()
     tap('#strike')
    }
   }else{
    for(let j=0;j<20&&document.querySelector('.story')?.disabled;j++){
     const q=document.querySelector('[data-go=interpret],[data-go=suspect],[data-go=other]')
     if(q)q.click()
     else{
      if(document.querySelectorAll('.prompt').length<10)tap('[data-go=sector][data-value="8"]')
      const option=[...document.querySelectorAll('.prompt')].find(x=>!x.textContent.includes('↺'))
      option.click()
     }
    }
    tap('.story');tap('#openTale')
    if(!n){
     modal.close()
     if(stages[i]!==n)throw Error('early')
     tap('#visit');tap('.story');tap('#openTale')
    }
    for(let k=0;k<30&&modal.open&&document.querySelector("#turn");k++)tap('#turn')
   }
   if(n===3){if(document.querySelectorAll("#chapter h3").length!==4)throw Error("book");tap("#beginTrials");modal.close()}
   if(stages[i]!==n+1)throw Error('failed to advance')
  },[i,n])
 }
 console.log(i+1,'ok')
}
}finally{await b.close()}
