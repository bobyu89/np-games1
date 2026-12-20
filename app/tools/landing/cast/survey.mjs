// Registration plates for eyelids, lips, beard and collar boundaries.
// Use the original pixel grid (600 by 660) independent of device scale.
import {chromium} from 'playwright';
import {readFileSync,existsSync,mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {CASES,FINALE_ID} from '../../../src/data/index.ts';
const dir=tmpdir()+'/ithaca-clips/island/cast/';
mkdirSync(dir,{recursive:true});
const b=await chromium.launch({channel:'chrome',args:['--disable-webgl']});
const nums=process.argv.slice(2).map(n=>n.padStart(2,'0'));
try{
 const p=await b.newPage({viewport:{width:1080,height:1064},offline:true});
 const roster=CASES.filter(c=>c.id!==FINALE_ID&&(!nums.length||nums.includes(c.id.slice(1,3)))).filter(c=>existsSync('public/voyage/cast/'+c.patient.look+'.webp'));
 await p.setContent(`<style>
  body{display:grid;grid-template-columns:repeat(3,360px);margin:0;background:#32281e}
  div{position:relative;overflow:hidden;width:360px;height:266px}
  img{position:absolute;left:-165px;top:-91px;max-width:none}
  span{position:absolute;inset:0;background:repeating-linear-gradient(90deg,#2f413945 0 1px,transparent 1px 25px),repeating-linear-gradient(#2f413945 0 1px,transparent 1px 25px);background-position:10px 9px}
  label,b{position:absolute;font:12px Arial;color:white;text-shadow:1px 1px 0 black;background:#0913109c;padding:0 1px}
  b{bottom:3px;right:1px;color:#fcfbcb}
 </style>`);
 for(let start=0;start<roster.length;start+=12){
  const images=roster.slice(start,start+12).map(c=>[c.patient.look,'data:image/webp;base64,'+readFileSync('public/voyage/cast/'+c.patient.look+'.webp').toString('base64')]);
  await p.evaluate(async images=>{
   document.body.replaceChildren();
   for(const [actor,src] of images){
    const el=document.createElement('div');
    el.innerHTML='<img><span></span><b>'+actor+'</b>';
    for(let i=100;i<=500;i+=50){
     if(i>=200)el.innerHTML+='<label style="top:0;left:'+(i-175)+'px">'+i+'</label>';
     if(i<=350)el.innerHTML+='<label style="left:0;top:'+(i-98)+'px">'+i+'</label>';
    }
    document.body.append(el);el.firstChild.src=src;
   }
   await Promise.all(Array.from(document.images).map(im=>im.decode()));
  },images);
  await p.screenshot({path:dir+images[0][0]+'.jpg',quality:96});
  console.log(images[0][0]);
 }
}finally{await b.close()}
