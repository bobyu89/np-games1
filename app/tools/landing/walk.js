import * as T from 'three';
import {garden,stairs} from './garden.js';
import {guildGate} from './gate.js';
import {gait} from './footfalls.js';
import {draw} from '../marina-soft/scene.js';
const {sin,cos,PI}=Math;
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
let walkway;
function pathToGuild(cove){
 const porch=new T.Group();cove.add(porch);
 const updateGate=guildGate(porch),breeze=garden(porch);
 // During later sailings the guild is visible across the harbour. Close
 // the doors again and keep the balconies moving in the same breeze.
 cove.userData.portico=t=>{updateGate(0);breeze(t)};
 return (t,eye)=>{updateGate(t);breeze(t,eye)};
}
export function walk(t,w,h){
 const v=ease(t/.54)*(1-ease((t-7.45)/.95));
 const f=T.MathUtils.clamp((t-.24)/8,0,1);
 const u=f+.067*(ease(f)-f);
 const settle=ease((t-6.27)/1.94);
 const z=2.64-u*15.91+.356*settle;
 const y=stairs(z);
 const phase=gait(t);
 draw(13+t,w,h,0,0,false,(cam,cove)=>{
  if(!walkway)walkway=pathToGuild(cove);
  const open=ease((t-8.62)/1.77);
  cam.position.set(.59+.07*settle-.366*sin(PI*u)+v*.033*sin(phase),y+1.618+.52*settle-v*.027*cos(2*phase-.4),z-open*1.05);
  cam.rotation.set(.244-.153*ease((t-3.1)/1.47)+.123*ease((t-4.34)/1.19)-.077*settle-.12*open,.124*Math.exp(-((t-1.04)**2)/1.36)-.056*sin(PI*u),v*.006*sin(phase),'YXZ');
  walkway(t,cam.position);
  cam.fov=h>w?78:58;cam.updateProjectionMatrix();
 });
 return {fadeIn:ease(t/.48),enter:ease((t-9.45)/.92)};
}
