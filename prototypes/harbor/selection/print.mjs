const output=process.env.HARBOR_OUTPUT || '/workspace'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
const {chromium}=createRequire(new URL('../../../app/package.json',import.meta.url))('playwright')
const b=await chromium.launch({executablePath:'/usr/bin/chromium'})
try{
 const p=await b.newPage()
 await p.setContent(readFileSync(output+'/ithaca.html','utf8'))
 await p.evaluate(async()=>{
 document.body.innerHTML=''
 document.head.innerHTML='<style>@page{size:1280px 800px;margin:0}body{margin:0;background:#081b22;color:#ffe6b6;font:23px serif}article{break-after:page;height:798px;position:relative}article:last-child{break-after:auto}img{display:block;width:1280px;height:720px;object-fit:contain}div{position:absolute;top:728px;left:44px;line-height:54px}span{color:#eee2cd;margin-left:44px;font-size:20px}</style>'
 for(const [code,name,desc,src] of frames){
  const page=document.createElement('article')
  const img=new Image();img.src=src;await img.decode()
  const cap=document.createElement('div')
  cap.innerHTML=code+'　'+name+'<span>'+desc+'</span>'
  const c=document.createElement('canvas');c.width=img.width;c.height=img.height;c.getContext('2d').drawImage(img,0,0);img.src=c.toDataURL('image/jpeg',.91);await img.decode();page.append(img,cap);document.body.append(page)
 }
 })
 await p.pdf({path:output+'/ithaca.pdf',printBackground:true,preferCSSPageSize:true})
}finally{await b.close()}
