import type {CSSProperties} from 'react';
import type {CaseDef,Session} from '../core/types.ts';
import {layer,portraitFor} from './lantern.ts';
import {SeaWeather,type HarborWeather} from './SeaWeather.tsx';
import {Colonnade} from './Colonnade.tsx';
import {EveningWatch,Wick} from './EveningWatch.tsx';
import './station.css';

export function MemoryPage({patient,location,records,total,note}:{location:string;patient:CaseDef['patient'];records:Session;total:number;note:string}){
 const {name,look,job}=patient;
 const face=portraitFor(look);
 const background=layer('room-'+location);
 return <div className="chapter-log">
  <img src={layer('book')} className="open-volume" alt=""/>
  <div className="log-art" style={{backgroundImage:'url("'+background+'")'}} aria-hidden="true">
    <img src={face} alt=""/>
  </div>
  <div className="log-dedication"><b>{name}</b><span>{job}</span></div>
  <div className="log-totals">
    <span>巡診紀錄</span>
    <strong>{total}<small> 分</small></strong>
    {[['問診',records.asked.length],['身評',records.examined.length],['線索',records.clues.length]].map(([key,value],i)=>
     <div key={key} style={{'--delay':(.66+i*.14)+'s'} as CSSProperties}><span>{key}</span><b>{value} 項</b></div>)}
  </div>
  {note&&<span className="signet" key={note} aria-hidden="true"><svg viewBox="0 0 52 52" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
   <circle cx="26" cy="26" r="23"/><circle cx="26" cy="13" r="4"/><path d="M26 18V40M16 23H36M11 30Q26 51 41 30M11 30V36M11 30H17M41 30V36M41 30H35"/>
  </svg></span>}
  <span className="volume-lamp" aria-hidden="true"/>
  <span className="turn-leaf" aria-hidden="true"/>
 </div>;
}
export function Orders({sky}:{sky:HarborWeather}){
 return <div className="order-art" data-sky={sky} aria-hidden="true">
   <img src={layer(sky==='rain'?'rain-dais':'dais')} alt=""/>
   {sky==='sun'?<><span className="sunpath"/><span className="sunpath"/></>:sky==='rain'?<SeaWeather through="desk"/>:null}
   <span className="bell-light"/>
   {[0,1,2,3].map(i=><i className="blossom" key={i} style={{'--i':i} as CSSProperties}/>)}
 </div>;
}


type SceneProps={deck?:boolean;step:number;sky:HarborWeather};
function Moonlight(){
 return <g>
  <g className="review-blink">
   <ellipse fill="#ffbc80" cx="688" cy="231" rx="18.5" ry="25"/>
   <ellipse fill="#ffb879" cx="739" cy="210" rx="12" ry="22"/>
   <path d="M670 235q22 17 34-6m23-10q18 9 24-11"/>
  </g>
  <g className="review-blink pupil">
   <ellipse fill="#ffbd7a" cx="1156" cy="313" rx="14" ry="24"/>
   <ellipse fill="#ffbe80" cx="1215" cy="318" rx="20" ry="27"/>
   <path d="M1143 312q6 14 23 9m29-3q14 14 37 4"/>
  </g>
 </g>;
}

export function Council({deck=false,step,sky}:SceneProps){
 if(!deck)return <Colonnade sky={sky} step={step}/>;
 if(sky!=='sun')return <EveningWatch cabin={sky==='rain'} step={step}/>;
 const sparks=[[162,99],[445,45],[856,135],[934,228]];
 return <div className="painted-stage midwatch" data-step={step} data-sky={sky} aria-hidden="true">
  <img src={layer('deck-night')} alt=""/>
  <svg viewBox="0 0 1672 941" preserveAspectRatio="none">
   <defs>
    <linearGradient id="lit-wake"><stop stopColor="#fff0b1" stopOpacity="0"/><stop offset=".48" stopColor="#fffdeb"/><stop offset="1" stopColor="#ffcb5f" stopOpacity="0"/></linearGradient>
   </defs>
   <Moonlight/>
   <Wick x={1009} y={530}/>
   <g className="steam">{[0,1,2].map(i=><path key={i} d={'M'+(936+9*i)+' 550c-22-32 50-38-3-84q-31-26 10-55'} fill="none" stroke="#ffddae" strokeWidth="4" pathLength="1"/>)}</g>
   <g className="wake-flecks">
   {Array.from({length:18},(_,i)=>
    <rect key={i} fill="url(#lit-wake)" x={99+(i*79)%300}
     y={357+(i*33)%94} rx={3} width={9+(i*13)%58} height={2+i%4} style={{animationDelay:-i*.791+'s'}}/>)}
   </g>
   {sparks.map(([cx,cy],i)=><g key={cx} transform={'translate('+cx+' '+cy+')'}>
     <path className="celestial" fill="#fffbdb" d="M0-14 2-2 12 0 2 2 0 14-2 2-12 0-2-2Z" style={{animationDelay:-1.08*i+'s'}}/>
   </g>)}
  </svg>
 </div>;
}

export function Crossings({caseOrder,names}:{caseOrder:number;names:string[]}){
 return <div className="shoreline" aria-label="巡診航線">
   <svg viewBox="0 0 600 102" preserveAspectRatio="none" aria-hidden="true">
    <defs><path id="scripted-trail" pathLength="2" d="M92 47 C160 -10 242 102 300 47 S429 -10 507 47"/></defs><use href="#scripted-trail" className="route-base"/>
    <use href="#scripted-trail" className="route-taken" strokeDasharray={caseOrder+' 3'}/>
   </svg>
   {names.map((name,i)=>{
    const look=['lin','jian','tong'][i];
    return <div key={look} data-active={i===caseOrder} data-passed={i<=caseOrder}>
     <div className="person-pin" aria-hidden="true">
      {i<=caseOrder?<img src={layer(look)} alt=""/>:<span>✧</span>}
     </div>
     <small>{i<=caseOrder?name:'第'+['一','二','三'][i]+'站'}</small>
    </div>;
   })}
 </div>;
}

export function LogSlip({number,patient,text}:{number:number;patient:string;text:string}){
 return <aside className="handover-slip">
   <div><span>{patient}　·　我選的回報依據</span><small>手記 {String(number).padStart(2,'0')}</small></div>
   <p>{text}</p>
   <svg viewBox="0 0 90 96" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="3">
    <g transform="translate(45 47) rotate(-15)">
     <circle r="40"/><circle r="34"/>
     <path d="M0 -30L7 -8 30 0 7 7 0 30 -7 7 -30 0 -7 -8Z"/>
     <path fill="currentColor" d="M0 -30V0H-30L-7 -8M0 30V0H30L7 7"/>
    </g>
   </svg>
 </aside>;
}
