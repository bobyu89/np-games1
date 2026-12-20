// Pack the four individual performances per transparent atlas as small
// separate textures. Only the quartet for one island needs to ship at a time.
// Original paintings are never overwritten. Run from app/.
import {execFileSync} from 'node:child_process';
import {mkdirSync,readdirSync,statSync} from 'node:fs';
import assert from 'node:assert/strict';
import {CASES,FINALE_ID} from '../../../src/data/index.ts';
const origin='../assets/harbor-cast/',out='public/voyage/cast/';
const cases=CASES.filter(c=>c.id!==FINALE_ID);
const shell=(exe,args)=>execFileSync(exe,['-v','error',...args],{maxBuffer:48e6});
const ff=(...args)=>shell('ffmpeg',args);
mkdirSync(out,{recursive:true});
const numbers=process.argv.slice(2).map(n=>String(n).padStart(2,'0'));
const boards=readdirSync(origin).filter(f=>/^isle-\d\d\.png$/.test(f)).sort();
for(const file of boards){
 const no=file.slice(5,7);
 if(numbers.length&&!numbers.includes(no))continue;
 const list=cases.filter(c=>c.id.startsWith('c'+no)&&!['c01a','c01b','c01c'].includes(c.id));
 const path=origin+file;
 const {width:w,height:h,pix_fmt}=JSON.parse(shell('ffprobe',['-show_entries','stream=width,height,pix_fmt','-of','json',path])).streams[0];
 assert.equal(pix_fmt,'rgba');
 const alpha=ff('-i',path,'-vf','alphaextract','-f','rawvideo','-');
 assert.equal(alpha.length,w*h);
 // The painter leaves a gutter between the individual cels; follow the
 // clear line, as close as possible to the centre. Check both ways round.
 function valley(length,count){
  const mid=Math.round(length/2),r=Math.round(length*.064);
  let best=Infinity,seam=mid;
  for(let at=mid-r;at<=mid+r;at++){
   const n=count(at)*10000+Math.abs(at-mid);
   if(n<best){seam=at;best=n}
  }
  return [seam,Math.floor(best/10000)];
 }
 const horiz=(left,right)=>valley(h,y=>{
   let n=0;for(let x=left;x<right;x++)if(alpha[y*w+x]>155)n++;
   return n;
 });
 const vert=(top,bottom)=>valley(w,x=>{
   let n=0;for(let y=top;y<bottom;y++)if(alpha[y*w+x]>155)n++;
   return n;
 });
 const cells=()=>{
  const [y,n]=horiz(0,w),[x,m]=vert(0,h);
  const [l,a]=horiz(0,x),[r,b]=horiz(x,w),[t,c]=vert(0,y),[u,d]=vert(y,h);
  if(m+a+b<n+c+d)return [[0,0,x,l],[x,0,w,r],[0,l,x,h],[x,r,w,h],m+a+b];
  return [[0,0,t,y],[t,0,w,y],[0,y,u,h],[u,y,w,h],n+c+d];
 };
 const rects=list.length===1?[[0,0,w,h],0]:cells();
 const cut=rects.pop();
 let sum=0;
 for(const [j,c] of list.entries()){
  const [x0,y0,x1,y1]=rects[j];
  const dest=out+c.patient.look+'.webp';
  const pack='format=rgba,crop='+(x1-x0)+':'+(y1-y0)+':'+x0+':'+y0+
   ',scale=600:660:force_original_aspect_ratio=decrease:flags=lanczos,pad=600:660:(ow-iw)/2:oh-ih:color=black@0,setsar=1';
  ff('-y','-i',path,'-vf',pack,'-c:v','libwebp','-quality','87','-compression_level','5','-frames:v','1',dest);
  sum+=statSync(dest).size;
 }
 console.log(no,list.map(c=>c.patient.look).join(' '),Math.round(sum/1024)+' KiB',w+'x'+h,'seam',cut);
 if(cut>2)console.warn('Review atlas gutter',file,rects);
}
