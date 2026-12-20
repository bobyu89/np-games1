import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
import {createRequire} from 'node:module'
import {execFileSync as run} from 'node:child_process'
import assert from 'node:assert/strict'
import './scenes.mjs'
const {chromium}=createRequire(new URL('../../app/package.json',import.meta.url))('playwright')
const out=process.env.OUTPUT||'/workspace'
mkdirSync(out,{recursive:true})
const data=JSON.parse(read('atlas.json')),files={}
let pages='',n=0
for(const d of data){
 for(const path of ['cast/shadow-'+d.key+'.webp',...['0','1'].map(k=>'art/'+d.key+'-'+k+'.webp')]){
  files[path]='data:image/webp;base64,'+read(path).toString('base64')
  if(path.startsWith('cast'))continue
  const after=n++%2
  pages+='<section><img src="data:image/jpeg;base64,'+run('convert',[path,'-quality','92','jpg:-'],{maxBuffer:3000000}).toString('base64')+'"><div><small>'+d.no+'　'+d.island+'　／　'+d.symptom+'</small><b>'+(after?d.boss:d.lair)+'</b><span>'+(after?d.enter:d.quiet)+'</span><small>'+String(n).padStart(2,'0')+'　/　24</small></div></section>'
 }
}
const html=read('index.html','utf8').replace('<script src="game.js"></script>',()=>'<script>window.files='+JSON.stringify(files)+';window.data='+JSON.stringify(data)+';\n'+read('game.js','utf8')+'</script>')
write(out+'/atlas.html',html)
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox']})
try{
const p=await browser.newPage({reducedMotion:'reduce'})
p.setDefaultTimeout(4500)
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
await p.setContent(html)
await p.waitForSelector('h1:not(:empty)')
for(const [width,height] of [[1440,900],[390,844],[844,390],[320,568]]){
 await p.setViewportSize({width,height})
 for(let i=0;i<24;i++){
  const d=data[i>>1]
  await p.waitForFunction(s=>document.querySelector('h1').textContent===s,i%2?d.boss:d.lair)
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.querySelector('figure').getBoundingClientRect().bottom<=innerHeight))
  if(i===1){
   await p.screenshot({path:'/tmp/ui-'+width+'.png',fullPage:true})
   await p.click('#notes');assert.equal(await p.locator('details').count(),5);await p.click('#close')
  }
  await p.click('#next')
 }
 await p.waitForFunction(()=>frame===0)
 await p.click('#chart');await p.locator('#map button').last().click()
 await p.waitForFunction(()=>frame===22)
 await p.click('#full');await p.keyboard.press('ArrowRight');await p.keyboard.press('Escape')
 await p.click('#next');await p.waitForFunction(()=>frame===0)
 console.log(width,'passed')
}
assert.deepEqual(errors,[])
await p.setContent('<!doctype html><html lang="zh-Hant"><meta charset=utf-8><style>@page{size:1168px 740px;margin:0}body{margin:0;background:#101e22;color:#fff3db;font:20px "Noto Serif CJK TC"}section{break-after:page;height:739px}section:last-child{break-after:auto}img{display:block;width:1168px}div{height:82px;display:flex;align-items:center;gap:30px;padding:0 34px}small{color:#e5be79;letter-spacing:2px}b{font-size:28px}span{margin-right:auto}</style>'+pages)
await p.pdf({path:out+'/atlas.pdf',preferCSSPageSize:true,printBackground:true})
for(const file of ['SCENES','ART']){
 const md=run('pandoc',['-f','gfm','-t','html',file+'.md']).toString()
 await p.setContent('<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><style>@page{size:A4;margin:19mm}body{font:11pt/1.68 "Noto Serif CJK TC";color:#183436}h2{break-before:page;color:#926226}h1{font-size:21pt}h1+h2{break-before:auto}h3,h2,p:has(strong){break-after:avoid}li,p{break-inside:avoid}a{color:#4e726d;text-decoration:none}td,th{border-bottom:1px solid #ccc;padding:5px}</style>'+md)
 await p.pdf({path:out+'/'+file+'.pdf',preferCSSPageSize:true,printBackground:true,outline:true})
}
}finally{await browser.close()}
