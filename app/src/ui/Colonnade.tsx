import {layer} from './lantern.ts';
import {Wick} from './EveningWatch.tsx';
import {SeaWeather,type HarborWeather} from './SeaWeather.tsx';

// Three different camera positions. All markings are local to each painted
// plate. Changes of question cue the mouth and pencil, not the ambient clock.
function Sundown({step}:{step:number}){
 return <>
  <g className="review-blink">
   <ellipse cx="1171" cy="312" rx="18" ry="31" transform="rotate(-28 1171 312)" fill="#ec995d"/>
   <ellipse cx="1250" cy="281" rx="26" ry="31" transform="rotate(-32 1250 281)" fill="#ed9e60"/>
   <path d="M1155 313q9 13 27 2M1229 288q25 13 41-13"/>
  </g>
  <g className="review-blink pupil">
   <ellipse cx="626" cy="356" rx="12" ry="34" transform="rotate(8 626 356)" fill="#f3aa6f"/>
   <path d="M616 356q10 13 19 0"/>
  </g>
  <g key={step} className="talking-lips"><path d="M1226 381Q1244 364 1258 371Q1250 395 1226 381" fill="#8e492d"/></g>
  <g className="owl-blink">
   <ellipse cx="112" cy="220" rx="7" ry="7" fill="#c99866"/>
   <path d="M107 220Q112 225 117 219" stroke="#40261e" strokeWidth="2.8" strokeLinecap="round" fill="none"/>
  </g>
  <Wick x={923} y={638} size={1.09}/>
  <g className="dusk-wave" stroke="#ffca88" strokeWidth="3.2" strokeLinecap="round">
   <path d="M680 491h34m9-3h12m43-7h36"/>
   <path d="M643 537h43m47-20h17m7-2h13"/>
   <path d="M755 546h24m11-1h7"/>
  </g>
 </>;
}
function Dockyard(){
 return <>
  <g className="review-blink">
   <ellipse cx="1148" cy="333" rx="14.8" ry="34" transform="rotate(-27 1148 333)" fill="#e89e65"/>
   <path d="M1132 337q14 9 26 2"/>
  </g>
  <g className="review-blink pupil">
   <ellipse cx="647" cy="403" rx="16" ry="34" transform="rotate(19 647 403)" fill="#f2a66b"/>
   <path d="M631 402q9 14 28 5"/>
  </g>
  <g className="steam">{[878,896].map(x=><path key={x} d={'M'+x+' 763c-17-22 35-31 5-60q-22-21-4-44'} fill="none" stroke="#fce6cf" strokeWidth="4.4" pathLength="1"/>)}</g>
  <g className="dusk-wave" stroke="#eadbd7" strokeWidth="3" strokeLinecap="round">
   <path d="M776 514h49m17 1h9m40-6h31"/>
   <path d="M730 543h20m14-3h18m143-12h24"/>
   <path d="M949 549h38m6-1h13m-154 1h20"/>
  </g>
 </>;
}
function NightReport({step}:{step:number}){
 return <>
  <g className="review-blink">
   <ellipse cx="447" cy="406" rx="22" ry="32" transform="rotate(34 447 406)" fill="#ed9b60"/>
   <ellipse cx="527" cy="423" rx="15.8" ry="30" transform="rotate(32 527 423)" fill="#ef9d61"/>
   <path d="M426 402q13 27 39 17M513 426q7 12 26 2"/>
  </g>
  <g className="review-blink pupil">
   <ellipse cx="1126" cy="397" rx="15.2" ry="33" transform="rotate(-16 1126 397)" fill="#ffb670"/>
   <path d="M1114 402q13 17 26-1"/>
  </g>
  <g className="owl-blink">
   <ellipse cx="1548" cy="162" rx="6" ry="5" fill="#ad7a4e"/>
   <path d="M1543 162q5 6 10 0" fill="none" stroke="#38261c" strokeWidth="2.6" strokeLinecap="round"/>
  </g>
  <g key={step}>
   <path className="inked" stroke="#713a27" strokeWidth="2.8" fill="none" pathLength="1" strokeLinecap="round"
    d="M425 778l8 2 4-2 7 2 5-2 4 2 7-1 5-2"/>
   <path className="talking-lips" d="M443 482q13-2 24 3q-19 17-24-3" fill="#73371e"/>
  </g>
  <Wick x={969} y={594} size={1.27}/>
  <g className="dusk-wave" stroke="#edbe86" strokeWidth="3.3" strokeLinecap="round">
   <path d="M804 423h12m7 0h7"/>
   <path d="M782 458h26m3-1h12"/>
   <path d="M796 483h27m10-4h6"/>
  </g>
 </>;
}
export function Colonnade({sky,step}:{sky:HarborWeather;step:number}){
 return <div className="painted-stage council" data-step={step} data-sky={sky} aria-hidden="true">
  <img src={layer(sky==='sun'?'court':sky+'-court')} alt=""/>
  {sky==='rain'&&<SeaWeather through="hall"/>}
  <svg viewBox="0 0 1672 941" preserveAspectRatio="none">
   {sky==='sun'?<Sundown step={step}/>:sky==='rain'?<NightReport step={step}/>:<Dockyard/>}
  </svg>
 </div>;
}
