import {useId} from 'react';

export type HarborWeather='sun'|'cloud'|'rain';
export function conditions(actor:string,raining:boolean):HarborWeather{
 return raining?'rain':actor==='jian'||actor==='zhang'?'cloud':'sun';
}
// Openings in the architecture, in scenic coordinates. Rain always passes
// beyond the lintel, in front of the distant landscape but behind the actors.
const windows={
 terrace:'M324 238L436 247L446 115L594 108L643 38 Q954 -28 1193 155 L1196 184L1210 213V536L1192 566H484L446 496L324 474Z M1274 205L1306 165L1304 95L1361 78L1437 108L1445 63Q1518 57 1561 114L1583 168V375L1423 369L1368 467L1372 564H1299L1276 526Z',
 desk:'M696 0H1518V180H696Z',
 hall:'M720 205L748 117Q888 -58 1068 110L1096 249Q995 356 1094 417V531H1029L1006 434L1003 404H937L922 479L908 531H746L722 487Z M1456 132L1526 123L1520 240L1468 255Z M1626 114L1653 118V243L1636 241Z',
 cabin:'M722 136L1021 134Q1054 134 1054 168V275L1031 283L1046 321L1032 369L1040 384L1025 389L712 392Q677 392 677 355V176Q677 135 722 136Z'
};
const strokes=Array.from({length:3},(_,i)=>Array.from({length:102},(_,j)=>{
 const n=j*19+i*61;
 return 'M'+(71*n%1883)+' '+(n*367%938-287)+'l-'+(5+2*i)+' '+(18+i*6);
}).join(' '));
export function SeaWeather({through}:{through:keyof typeof windows}){
 const id='arch-rain-'+useId().replace(/:/g,'');
 return <svg className="port-drizzle" viewBox="0 0 1672 941" preserveAspectRatio="none" aria-hidden="true">
  <defs><clipPath id={id}><path d={windows[through]}/></clipPath></defs>
  <g clipPath={'url(#'+id+')'} fill="none">
    {strokes.map((d,i)=><path key={i} d={d} stroke="#d9edff" strokeWidth={i===2?2.6:1.9} strokeLinecap="round"/>)}
  </g>
 </svg>;
}
