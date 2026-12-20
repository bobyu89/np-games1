// Read-only suggestions for facial coordinates, in the prepared 600 x 660
// coordinate system. Printed candidates are reviewed against the actual
// expressions. This never overwrites the authored landmarks.
import {execFileSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {CASES,FINALE_ID} from '../../../src/data/index.ts';
const nums=process.argv.slice(2).map(x=>x.padStart(2,'0'));
for(const c of CASES.filter(c=>c.id!==FINALE_ID&&(!nums.length||nums.includes(c.id.slice(1,3))))){
 const file='public/voyage/cast/'+c.patient.look+'.webp';
 if(!existsSync(file))continue;
 const data=execFileSync('ffmpeg',['-v','error','-i',file,'-vf','format=rgba','-f','rawvideo','pipe:1'],{maxBuffer:2e6});
 const dark=i=>data[i*4+3]>206&&data[i*4]<125&&data[i*4+1]<76&&data[i*4+2]<73;
 const done=new Uint8Array(600*660);
 const regions=[];
 const queue=new Uint32Array(600*660);
 for(let y=46;y<359;y++)for(let x=92;x<528;x++){
  const p=y*600+x;
  if(done[p]||!dark(p))continue;
  let a=x,b=x,l=y,r=y,sx=0,sy=0,count=1;
  queue[0]=p;done[p]=1;
  for(let j=0;j<count;j++){
   const u=queue[j],xx=u%600,yy=Math.floor(u/600);
   sx+=xx;sy+=yy;a=Math.min(a,xx);b=Math.max(b,xx);l=Math.min(l,yy);r=Math.max(r,yy);
   for(const v of [u-1,u+1,u-600,u+600]){
    if(done[v]||!dark(v))continue;
    done[v]=1;queue[count++]=v;
   }
  }
  const w=b-a+1,h=r-l+1;
  if(count<43||w>79||h>46||w<7||h<3||count/(w*h)<.145)continue;
  const px=Math.round(sx/count),py=Math.round(sy/count);
  if(px<198||px>505||py<78||py>345)continue;
  const score=count/(w*h);
  const eye=h>13&&h>=w*.93&&score>.43;
  if(eye||w>=15&&h<w&&py>=130)regions.push([px,py,w,h,eye?'*':''].join(',').replace(/,$/,''));
 }
 console.log(c.patient.look,regions.join(' '));
}
