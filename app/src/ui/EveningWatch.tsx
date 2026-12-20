import {useId, type CSSProperties} from 'react';
import {layer} from './lantern.ts';
import {SeaWeather} from './SeaWeather.tsx';

// Registered to the journal, shipyard and window in the 1672 x 941 paintings.
// Never place weather on the actors. Keep the table and page edges fixed.
function Blink({cabin}:{cabin:boolean}){
 return cabin?<g>
  <g className="review-blink">
   <ellipse cx="523" cy="337" rx="24" ry="36" fill="#eda365" transform="rotate(14 523 337)"/>
   <ellipse cx="590" cy="298" rx="16" ry="32" fill="#eda361" transform="rotate(-2 590 298)"/>
   <path d="M503 342q20 15 40-9M579 302q15 15 25-8"/>
  </g>
  <g className="review-blink pupil">
   <ellipse cx="1185" cy="411" rx="20" ry="38" transform="rotate(-35 1185 411)" fill="#f5a465"/>
   <ellipse cx="1270" cy="387" rx="28" ry="38" transform="rotate(-32 1270 387)" fill="#f6a563"/>
   <path d="M1169 409q9 22 32 13M1247 393q14 17 46-12"/>
  </g>
 </g>:<g>
  <g className="review-blink">
   <ellipse cx="510" cy="339" rx="28" ry="38" transform="rotate(-17 510 339)" fill="#f3a666"/>
   <ellipse cx="591" cy="302" rx="19" ry="35" transform="rotate(-14 591 302)" fill="#f1a265"/>
   <path d="M489 346q23 17 45-15M576 308q19 16 32-12"/>
  </g>
  <g className="review-blink pupil">
   <ellipse cx="1139" cy="333" rx="11" ry="34" transform="rotate(-10 1139 333)" fill="#f0a469"/>
   <path d="M1131 337q6 9 15 7"/>
  </g>
 </g>;
}
const beads=[
 [723,179,127,4.9,.92],[763,191,164,7.9,2.1],[878,140,79,6.8,4.5],
 [938,141,176,5.35,2.8],[834,243,126,4.4,3.7],[1027,188,117,8.7,1.8]
];
function Glass(){
 return <g>
  <ellipse className="mist-signal" cx="976" cy="203" rx="6.7" ry="6" fill="#ffedb5"/>
  {beads.map(([x,y,h,t,d])=><g key={x} transform={'translate('+x+' '+y+')'}>
   <g className="window-bead" style={{'--track':h+'px','--drip':t+'s',animationDelay:-d+'s'} as CSSProperties}>
    <path d="M0 -14 Q-8 3-1 3Q5 4 0-14" fill="#5c8096" stroke="#203649" strokeWidth="1.2"/>
    <path d="M-2 0Q-1 3 1 1M1-6 1-4" fill="none" stroke="#c0dbeb" strokeWidth="2.3" strokeLinecap="round"/>
   </g>
  </g>)}
  <g transform="translate(28 390)"><path className="wool-drop" fill="#abc9cf" d="M0-6Q-7 6 0 7Q6 7 0-6"/></g>
 </g>;
}
function Yard(){
 return <g>
  <g className="wind-bird">
   <path d="M-15-3Q-5-4 0 0Q4-7 15-9Q4-4 1 4Q-4 0-15-3" fill="#544958"/>
  </g>
  <g fill="none" stroke="#efbf9b" strokeWidth="2.7" strokeLinecap="round" opacity=".63" className="dusk-wave">
   <path d="M888 458q11 2 17 0m5-1 17 1M949 452h8m3 0 6-1M863 478l24-1"/>
   <path d="M945 493q11 1 23-1m8 0h8M928 512q9 3 26 0m65-37-12 2"/>
   <path d="M878 526q7 2 13-1m4-1 10 2M997 552l22-2m12-1h7"/>
  </g>
 </g>;
}
export function EveningWatch({cabin,step}:{cabin:boolean;step:number}){
 return <div className="painted-stage midwatch evening" data-sky={cabin?'rain':'cloud'} data-step={step} aria-hidden="true">
  <img src={layer(cabin?'rain-deck':'cloud-deck')} alt=""/>
  {cabin&&<SeaWeather through="cabin"/>}
  <svg viewBox="0 0 1672 941" preserveAspectRatio="none">
   <Blink cabin={cabin}/>
   {cabin?<Glass/>:<Yard/>}
   <Wick x={cabin?827:82} y={cabin?564:513} size={cabin?1:.82}/>
  </svg>
 </div>;
}

export function Wick({x,y,size=1}:{x:number;y:number;size?:number}){
 const glow='wick-'+useId().replace(/:/g,'');
 return <g transform={'translate('+x+' '+y+') scale('+size+')'}>
   <defs>
    <radialGradient id={glow}><stop stopColor="#fff6c2" stopOpacity=".64"/><stop offset=".33" stopColor="#fcad4c" stopOpacity=".32"/><stop offset="1" stopColor="#fd9835" stopOpacity="0"/></radialGradient>
   </defs>
   <circle className="candle-aura" r="162" fill={'url(#'+glow+')'}/>
   <path className="lamplight" d="M0 12C-19 4-9-14 4-36C1-18 20 4 0 12Z" fill="#fffad5"/>
 </g>;
}
