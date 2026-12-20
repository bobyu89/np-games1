import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createRequire} from 'node:module'
const {chromium}=createRequire(new URL('../../../app/package.json',import.meta.url))('playwright')
const b=await chromium.launch({executablePath:'/usr/bin/chromium'})
try{
const p=await b.newPage({viewport:{width:1280,height:720}})
p.on('pageerror',e=>{throw e})
await p.goto('http://127.0.0.1:3000/')
await p.click('#skip')
for(const [width,height] of [[1280,720],[1440,900],[1024,768],[1920,1080],[390,844]]){
 await p.setViewportSize({width,height})
 await p.waitForTimeout(400)
 await p.screenshot({path:'/tmp/landing'+width+'.jpg'})
 await p.click('#visit')
 await p.waitForTimeout(500)
 await p.screenshot({path:'/tmp/ask'+width+'.jpg'})
 await p.click('.prompt')
 await p.waitForSelector('.reply')
 await p.waitForTimeout(550)
 if(width===1280)await p.screenshot({path:"/workspace/desktop.png"})
 if(width>=960)await p.evaluate(()=>{const rect=document.querySelector("dialog").getBoundingClientRect();if(Math.abs(rect.left-document.querySelector("#route").getBoundingClientRect().right)>2||rect.bottom>innerHeight+1)throw Error("panel outside bounds")})
 console.log(width,await p.evaluate(()=>[document.querySelector('dialog').getBoundingClientRect().left,document.querySelector('#route').getBoundingClientRect().right,document.querySelector('dialog').scrollWidth-document.querySelector('dialog').clientWidth]))
 await p.keyboard.press('Escape')
}
}finally{await b.close()}
