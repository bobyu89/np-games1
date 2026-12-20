import type {CSSProperties} from 'react';
import {layer} from './lantern.ts';
import './harbor-light.css';

// The lamp, brass ring and body share the same moving coordinate frame.
// The wingtips turn on different hinges. Only the body reaches the perch.
export function Companion(){
 return <span className="light-moth" style={{'--pinion':'url("'+layer('friend')+'")'} as CSSProperties} aria-hidden="true">
   <span className="moth-lift"><i className="left-pin"/><i className="right-pin"/><i className="fluffy"/></span>
 </span>;
}

function Lantern(){
 return <div className="rail-landing">
   <svg className="gunwale" viewBox="0 0 480 130" aria-hidden="true" preserveAspectRatio="none">
    <defs>
     <linearGradient id="timber" x2="50%" y2="100%">
      <stop stopColor="#170e12"/><stop offset=".16" stopColor="#ac5931"/><stop offset=".43" stopColor="#5d311d"/><stop offset=".7" stopColor="#391e19"/><stop offset="1" stopColor="#1d171a"/>
     </linearGradient>
     <linearGradient id="brass-rail"><stop stopColor="#39201b"/><stop offset=".27" stopColor="#b8732f"/><stop offset=".56" stopColor="#ffd586"/><stop offset=".83" stopColor="#794215"/><stop offset="1" stopColor="#3a211f"/></linearGradient>
    </defs>
    <path d="M0 130 177 13Q190 3 201 4L480 20V130Z" fill="url(#timber)" stroke="#bd7c4e" strokeWidth="2"/>
    <path d="M0 130 204 42 480 56V130Z" fill="#25181b" stroke="#f5a657" strokeWidth="3"/>
    <path d="M0 130 204 48 480 63V85L205 76 46 130" fill="#143b3d" stroke="#8e5835" strokeWidth="3"/>
    {[0,1,2,3,4,5,6].map(i=><path key={i} stroke="#e89752" opacity={i%3===0 ? .42 : .23} strokeWidth={1+i%2} fill="none" d={'M'+(12+i*7)+' 127q85-'+(60-i*2)+' '+(179+2*i)+' -'+(118-4*i)+'q63-1 101 6t195 8'}/>)}
    <path d="M341 13q-14 14-13 34v69h28V49q-1-24 16-34Z" fill="url(#brass-rail)" stroke="#45271c" strokeWidth="1.5"/>
    <circle cx="342" cy="64" r="6" stroke="#442010" strokeWidth="2" fill="url(#brass-rail)"/>
   </svg>
   <div className="anchor-lamp">
    <div className="wick-light"/>
    <img src={layer('lantern')} alt=""/>
    <div className="perch">
      {Array.from({length:11},(_,i)=><i key={i} className="pollen" style={{'--seed':i} as CSSProperties}/>)}
      <Companion/>
    </div>
   </div>
 </div>;
}

function Gulls(){
 return <g className="harbor-gulls" fill="#fff9e1" stroke="#4b5c74" strokeWidth=".95" strokeLinejoin="round">
   {[[0,0,1],[78,30,.66],[43,-20,.56],[-96,26,.8],[-151,-4,.36]].map(([x,y,f],i)=>
    <g key={x} transform={'translate('+x+' '+y+') scale('+f+')'} style={{'--beat':-i*1.108+'s'} as CSSProperties}>
      <g className="glide">
       <path d="M10 2 15 3 9 5Q3 8-5 5L-13 4-9 2-5 3Q0 2 5 2Q6-2 10 2Z"/>
       {[-1,1].map(side=><g key={side} transform={'scale('+side+' 1)'}>
         <g className="gull-wing">
          <path d="M0 4Q7-7 17-9Q21-9 32-3Q21-6 16-4L2 6Z"/>
          <path d="M14-7Q21-7 32-3L23-7Z" fill="#48627b"/>
         </g>
       </g>)}
      </g>
    </g>)}
 </g>;
}

function Beacon(){
 return <>
   <g transform="translate(456 257)">
    <g className="lamp-beam">
     <path d="M0-10L1350-183V186L0 10Z" fill="url(#beam-ray)"/>
     <path d="M0 0L1330-58V73Z" fill="url(#beam-ray)" opacity=".38"/>
    </g>
    <circle className="beacon-turn" r="212" fill="url(#amber-glass)"/>
    <path className="beacon-turn" fill="#fff8c8" d="M0-68L5-6 138 0 6 6 0 70-6 6-138 0-6-6Z"/>
   </g>
   {[[91,44],[205,67],[189,22],[125,144],[448,97],[1456,77],[233,142],[472,157]].map(([x,y],i)=>
     <g key={x} transform={'translate('+x+' '+y+')'}>
      <path d="M0-17L2-2 15 0 2 2 0 17-2 2-15 0-2-2Z" fill="#fffcd4" className="harbor-star" style={{animationDelay:-1.83*i+'s'}}/>
     </g>)}
   {[[458,319],[460,386],[518,538],[631,559],[769,423],[879,665],[994,668],[1064,471],[1197,552],[1422,607],[1587,586]].map(([x,y],i)=>
    <g key={x} transform={'translate('+x+' '+y+')'}>
     <circle r={49+i%3*12} fill="url(#amber-glass)" className="quay-lamp" style={{animationDelay:(.27+i*.142)+'s'}}/>
    </g>)}
 </>;
}

// Keep the harbor, its glints, lamps and gulls in the original painting's
// coordinates. The container crops the same rectangle out of every layer.
export function HarborLight({art,evening=false,friend=false}:{art:string;evening?:boolean;friend?:boolean}){
 return <div className="harbor-lights" data-evening={evening} aria-hidden="true">
   <div className="harbor-day" style={{backgroundImage:'url("'+art+'")'}}>
    <svg className="port-air" viewBox="0 0 1672 941" preserveAspectRatio="none">
     <defs>
      <radialGradient id="amber-glass"><stop stopColor="#fffdea"/><stop offset=".18" stopColor="#ffdb78" stopOpacity=".78"/><stop offset="1" stopColor="#f98426" stopOpacity="0"/></radialGradient>
      <linearGradient id="beam-ray"><stop stopColor="#fffdda" stopOpacity=".9"/><stop offset=".56" stopColor="#fff2b3" stopOpacity=".29"/><stop offset="1" stopColor="#fdde8e" stopOpacity="0"/></linearGradient>
      <linearGradient id="surf-sun"><stop stopColor="#fff2ab" stopOpacity="0"/><stop offset=".5" stopColor="#fffceb"/><stop offset="1" stopColor="#fee4a6" stopOpacity="0"/></linearGradient>
     </defs>
     {evening?<Beacon/>:<Gulls/>}
     {Array.from({length:56},(_,i)=>{
       const x=7+(i*113)%1610;
       const y=evening?750+(i*47)%183:654+(i*41)%(x>720&&x<1430?59:229);
       return <g key={x} transform={'translate('+x+' '+y+')'}><g className="tide-dot" style={{animationDuration:2.3+i%7*.48+'s',animationDelay:-i*1.38+'s'}}>
        <ellipse rx={9+i%6*5} ry={1.2+i%4*.39} fill="url(#surf-sun)"/>
        {i%4===0&&<path d="M0-9 2-2 14 0 2 2 0 9-2 2-14 0-2-2Z" fill="#fffad5"/>}
       </g></g>;
     })}
    </svg>
   </div>
   {evening&&friend&&<Lantern/>}
 </div>;
}

export function Insignia(){
 return <h1 className="return-title">
   {[-1,1].map(direction=><svg key={direction} viewBox="0 0 53 95" fill="none" aria-hidden="true" stroke="currentColor">
    <path d="M49 91Q7 78 12 31Q14 16 24 7" strokeWidth="1.55"/>
    {[[16,27,12],[11,39,-9],[11,53,-21],[14,65,-37],[22,76,-52],[31,83,-61]].map(([x,y,r])=>
     <g key={y} transform={'translate('+x+' '+y+') rotate('+r+')'}>
      <path d="M0 0Q-9-6-5-19Q2-14 0 0M1 1Q0-10 11-14Q10-5 1 1" fill="currentColor" strokeWidth=".5"/>
      <path d="M-1-4-5-17M3-2 9-11" stroke="#765726" strokeWidth=".85"/>
     </g>)}
    <path d="M19 16Q20 4 30 1Q28 11 19 16M43 86q-3-11 7-13q2 9-7 13" fill="currentColor"/>
    <circle cx="7" cy="69" r="2.1" fill="#dc905a"/><circle cx="21" cy="87" r="2.5" fill="#dc905a"/>
   </svg>)}
   <span>歸航記</span>
 </h1>;
}
