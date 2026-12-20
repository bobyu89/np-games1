// Reference for the classic two-cel portraits only. The current harbour
// cast is held in src/ui/harbor-cast.ts.
// The test reads the original cels and never alters source paintings.
import {chromium} from 'playwright';
import {tmpdir} from 'node:os';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {CASES,FINALE_ID} from '../../src/data/index.ts';
const path=tmpdir()+'/ithaca-clips/island/faces/';
mkdirSync(path,{recursive:true});
const actors=CASES.filter(c=>c.id!==FINALE_ID).map(c=>c.patient.look);
const b=await chromium.launch({channel:'chrome',args:['--disable-gpu']});
try{
 const p=await b.newPage({viewport:{width:1296,height:1264},offline:true});
 await p.setContent('<style>body{margin:0;background:#173741;display:grid;grid-template-columns:repeat(6,216px);color:#fff8cf;font:14px Arial}div{width:216px;height:158px;position:relative;overflow:hidden;box-shadow:inset 0 0 0 1px #c69153;}img{width:468px;height:480px;position:absolute;left:-94px;top:-6px}b{position:absolute;left:5px;top:6px}</style>');
 const list=actors.map(actor=>[actor,...['a','b'].map(key=>'data:image/webp;base64,'+readFileSync('public/art/live/patient-'+actor+'-'+key+'.webp').toString('base64'))]);
 const metrics=await p.evaluate(async list=>{
  const ctx=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
  ctx.canvas.width=468;ctx.canvas.height=480;
  const info={};
  for(const [actor,a,b] of list){
   const el=document.createElement('div');
   const title=document.createElement('b');title.textContent=actor;
   document.body.append(el);
   const pair=[];
   for(const src of [a,b]){
    const img=new Image();img.src=src;await img.decode();el.append(img);pair.push(img);
   }
   el.append(title);
   const data=pair.map(pic=>{
    ctx.clearRect(0,0,468,480);ctx.drawImage(pic,0,0,468,480);
    return ctx.getImageData(0,0,468,480).data;
   });
   const pick=(dat,x,y)=>{
    const k=(y*468+x)*4;
    return [dat[k],dat[k+1],dat[k+2],dat[k+3]];
   };
   const [img,reply]=data;
   const shapes=[];
   const done=new Set();
   function dark(x,y){
    const k=(y*468+x)*4;
    return img[k+3]>210&&img[k]<105&&img[k+1]<92&&img[k+2]<88;
   }
   for(let y=29;y<=144;y++)for(let x=129;x<=284;x++){
    const key=y*468+x;
    if(done.has(key)||!dark(x,y))continue;
    const q=[[x,y]];
    done.add(key);
    let l=x,r=x,t=y,b=y,sum=0,sw=0,h=0,sx=0,sy=0;
    for(let k=0;k<q.length;k++){
     const [cx,cy]=q[k];
     l=Math.min(l,cx);r=Math.max(r,cx);t=Math.min(t,cy);b=Math.max(b,cy);
     const [pr,pg,pb]=pick(img,cx,cy),[rr,rg,rb]=pick(reply,cx,cy);
     sum+=Math.abs(rr-pr)+Math.abs(rg-pg)+Math.abs(rb-pb);
     sx+=cx;sy+=cy;
     if(rr>126)sw++;
     for(const [u,v] of [[cx,cy+1],[cx,cy-1],[cx+1,cy],[cx-1,cy]]){
       if(u<128||u>285||v<27||v>147)continue;
       const j=v*468+u;
       if(done.has(j)||!dark(u,v))continue;
       done.add(j);q.push([u,v]);
     }
    }
    const w=r-l+1,ht=b-t+1;
    if(w>4&&w<49&&ht>3&&ht<31&&q.length>14)shapes.push([Math.round(sx/q.length),Math.round(sy/q.length),w,ht,Math.round(q.length/(w*ht)*100),Math.round(sw/q.length*100)]);
   }
   const eyes=shapes.filter(([x,y,w,h,fill,sw])=>y>=60&&y<=107&&x>=179&&w<=13&&h>w&&h>=9&&fill>=58&&sw<45)
    .sort((a,b)=>a[0]-b[0]).map(e=>e.slice(0,4));
   if(eyes.length!==2)throw Error(actor);
   const [[lx,ly],[rx,ry]]=eyes;
   let lip=[];
   for(let y=ly+11;y<=ly+50;y++)for(let x=lx+2;x<=rx+10;x++){
    const [r,g,b,a]=pick(reply,x,y);
    if(a>238&&r-g>=48&&g-b<57&&r<219&&g<111&&r>76&&b<111)lip.push([x,y]);
   }
   const center=pts=>[0,1].map(d=>Math.round(pts.reduce((s,p)=>s+p[d],0)/pts.length));
   let [mx,my]=center(lip);
   [mx,my]=center(lip.filter(([x,y])=>Math.abs(x-mx)<13&&Math.abs(y-my)<10));
   // Sample a strip of forehead above the eyebrow gap for a skin match.
   const tone=[];
   for(let y=ly-17;y<=ly-9;y++)for(let x=lx+7;x<=rx-12;x++){
    const [r,g,b]=pick(img,x,y);
    if(r>223&&g>138&&b<192)tone.push([r,g,b]);
   }
   const skin=[0,1,2].map(d=>Math.round(tone.reduce((s,p)=>s+p[d],0)/tone.length));
   info[actor]={w:pair[0].naturalWidth,h:pair[0].naturalHeight,eyes,skin,mouth:[mx,my],lip:lip.length,shapes};
  }
  return info;
 },list);
 writeFileSync(path+'positions.json',JSON.stringify(metrics,null,1));
 if(process.argv.includes('--refresh')){
  const lines=Object.entries(metrics).map(([actor,{eyes,skin,mouth,lip}])=>{
   if(!skin.every(x=>x>=96)||lip<60||eyes[1][0]-eyes[0][0]<20)throw Error(actor+' requires inspection');
   return ' '+actor+':['+[...eyes.flat(),...mouth,...skin].join(',')+'],';
  });
  writeFileSync('tools/landing/cast/legacy-guest-landmarks.ts',[
   '// Normalized to 468 x 480. Each row gives both irises (x, y, w, h),',
   '// the lip centre in the second cel and the painted skin colour.',
   '// Recheck on an atlas replacement with visitor-inspect.mjs --refresh.',
   'export const features:Record<string,readonly number[]>={',...lines,'};',''
  ].join('\n'));
 }
 for(const [i,key] of [[1,'a'],[2,'b']]){
  await p.evaluate(i=>document.querySelectorAll('div').forEach(d=>{d.firstChild.style.display=i===1?'block':'none';d.children[1].style.display=i===2?'block':'none'}),i);
  await p.screenshot({path:path+key+'.jpg',quality:96});
 }
 console.log('Surveyed',Object.keys(metrics).length,'actors');
}finally{await b.close()}
