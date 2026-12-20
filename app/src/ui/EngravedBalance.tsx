import {useEffect,useState,type CSSProperties} from 'react';
import {still} from './sound.ts';

// A second rendering of the same scale for browsers with hardware acceleration
// disabled. Keep the plates level in world space as the beam tips.
export function angleFor(left:number,right:number){
 return -.177*Math.tanh((left-right)*.65);
}
export function EngravedBalance({left,right}:{left:number;right:number}){
 const [[a,b],set]=useState([left,right]);
 useEffect(()=>{
  const timer=setTimeout(()=>set([left,right]),still()?0:405);
  return ()=>clearTimeout(timer);
 },[left,right]);
 const turn=angleFor(a,b)*180/Math.PI;
 return <svg className="scale-fallback" aria-hidden="true" viewBox="0 0 1000 563"
   style={{'--beam':turn+'deg','--plumb':-turn+'deg'} as CSSProperties}>
  <defs>
   <linearGradient id="pan-brass">
    <stop stopColor="#6a371e"/><stop offset=".19" stopColor="#d08a45"/><stop offset=".33" stopColor="#ffecac"/>
    <stop offset=".47" stopColor="#f2bc5c"/><stop offset=".82" stopColor="#a55b2e"/><stop offset="1" stopColor="#e5ac4b"/>
   </linearGradient>
   <linearGradient id="pan-verdigris">
    <stop stopColor="#102b30"/><stop offset=".28" stopColor="#48837a"/><stop offset=".51" stopColor="#2d6260"/>
    <stop offset=".89" stopColor="#103b42"/><stop offset="1" stopColor="#2a6256"/>
   </linearGradient>
   <radialGradient id="pan-rim" cy=".22" r=".88">
    <stop stopColor="#753c23"/><stop offset=".5" stopColor="#a15d30"/><stop offset="1" stopColor="#f5be66"/>
   </radialGradient>
   <g id="pan-chain" stroke="#5c311b" strokeWidth="7" strokeLinecap="round">
    <path d="M0 13L0 162"/><path d="M0 13L0 162" stroke="#ecb660" strokeWidth="5"/>
    <path d="M0 13L0 162" stroke="#7c441d" strokeWidth="3" strokeDasharray="4 6"/>
   </g>
   <path id="pan-arm" d="M-4 -14Q-48 -39 -111 -19T-200 -16Q-228 -19 -225 0Q-224 18 -204 11L-121 -1Q-49 -12 -8 14Z"/>
  </defs>
  <g transform="translate(500 169)" stroke="#633519" strokeWidth="3" fill="url(#pan-brass)" strokeLinejoin="round">
   <ellipse cx="0" cy="298" rx="158" ry="31" fill="#3d1a14" opacity=".36" stroke="none"/>
   <path d="M-137 281Q-120 238 0 233T137 281Q141 310 0 314T-137 281Z"/>
   <ellipse cy="275" rx="131" ry="32" fill="url(#pan-verdigris)" stroke="#ffe6a2" strokeWidth="4"/>
   <ellipse cy="274" rx="120" ry="26" fill="none" stroke="#d8ac60" strokeDasharray="4 8" strokeWidth="5"/>
   <path d="M-24 184Q-23 235 -76 243L-89 265Q-89 284 0 284T89 265L76 243Q23 235 24 184Z"/>
   <ellipse cy="248" rx="77" ry="17" fill="url(#pan-verdigris)" stroke="#8d5625" strokeWidth="5"/>
   <path d="M-14 -29L-11 -50L0 -67L11 -50L14 -29L27 216L36 234Q0 249 -36 234L-27 216Z"/>
   <path d="M-15 50Q0 69 15 50L19 186Q0 202 -19 186Z" fill="url(#pan-verdigris)"/>
   {[-1,1].map(s=><g key={s} transform={'scale('+s+' 1)'}>
    <path d="M21 214Q65 180 44 80Q8 127 21 214Z"/>
    <path d="M27 191L40 104M24 174L34 159M23 149L37 136M35 156L45 139" fill="none" strokeWidth="2"/>
   </g>)}
   {[40,201,214,234].map((y,i)=><ellipse key={y} cy={y} rx={27+i*4} ry="7"/>)}
   <g className="etched-beam">
    {[-1,1].map((sign,index)=><g key={sign}>
     <g transform={'scale('+sign+' 1)'}>
      <use href="#pan-arm"/><path d="M-3 -6Q-50 -32 -111 -10T-208 -3" fill="none" stroke="#255451" strokeWidth="8"/>
      <path d="M-8 -13Q-50 -39 -111 -17T-209 -10" fill="none" stroke="#fff2b8"/>
      <path d="M-197 4Q-236 0 -219 -24Q-206 -33 -200 -18Q-200 -9 -211 -11" fill="none" stroke="#8b461d" strokeWidth="6"/>
     </g>
     <g transform={'translate('+sign*218+' 0)'}>
      <g className="etched-dish">
       <circle cy="3" r="11"/><circle cy="3" r="5" fill="#284c48"/>
       <use href="#pan-chain"/>
       <path d="M-91 162C-63 217 59 217 91 162Z"/>
       <ellipse cy="162" rx="91" ry="16" fill="url(#pan-rim)" stroke="#f5c971" strokeWidth="5"/>
       {Array.from({length:Math.min(9,index?b:a)},(_,j)=>
        <g key={j} transform={'translate(0 '+(160-j*9)+')'}>
         <rect x="-45" y="-8" width="90" height="10" rx="5" strokeWidth="2"/>
         <ellipse cy="-8" rx="44" ry="6" fill="#ffe2a1" stroke="#b97933" strokeWidth="2"/>
        </g>)}
       <use href="#pan-chain" transform="rotate(25) scale(1 1.105)"/>
       <use href="#pan-chain" transform="rotate(-25) scale(1 1.105)"/>
       <path d="M-80 175Q0 199 80 175" fill="none" stroke="#865024" strokeWidth="4" strokeDasharray="5 7"/>
      </g>
     </g>
    </g>)}
   </g>
   <circle r="36" strokeWidth="5"/><circle r="28" fill="#255555" stroke="#ffe19b"/>
   {Array.from({length:8},(_,i)=><path key={i} transform={'rotate('+i*45+')'} d="M0 -25L6 -7H-6Z" strokeWidth="1"/>)}
   <circle r="8"/>
  </g>
 </svg>;
}
