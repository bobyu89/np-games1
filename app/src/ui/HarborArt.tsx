import type {CSSProperties} from 'react';
import {layer} from './lantern.ts';
import {still} from './sound.ts';

export function Dust({count=12}:{count?:number}){
  return <span className="lantern-dust" aria-hidden="true">{Array.from({length:count},(_,i)=>
    <i key={i} style={{left:((i*37+7)%97)+'%',top:((i*31+15)%92)+'%',animationDelay:(-i*1.43)+'s',animationDuration:5+i%6+'s'}}/>)}</span>;
}

// The first sheet has a 2 x 2 layout. The second holds the other 9 tests.
// Insets land just inside the painted rims to hide the gutters after scaling.
const first=['t-ecg','t-blood','t-cxr','t-glucose'];
const more=['t-us','t-urine','t-ct','t-lp','t-img','t-doppler','t-xray','t-stool','t-swab'];
export function TileMark({id}:{id:string}){
  const primary=first.includes(id);
  const index=(primary?first:more).indexOf(id);
  if(index<0)return <span aria-hidden="true">✧</span>;
  const count=primary?2:3;
  const offset=primary?[2.9,96.7]:[1.4,50,98.6];
  const size=primary?'216%':'319%';
  return <span className="majolica" aria-hidden="true" style={{
    backgroundImage:'url("'+layer(primary?'tiles':'other-tiles')+'")',
    backgroundPosition:offset[index%count]+'% '+offset[Math.floor(index/count)]+'%',
    backgroundSize:size+' '+size
  }}/>;
}

export function sendTile(slot:HTMLButtonElement,label:string){
  if(still()||!slot.animate)return;
  const root=slot.closest('.folio-inner');
  const source=root?.querySelector('.ceramics button[aria-pressed=true]');
  const medallion=source?.querySelector('.majolica');
  const from=(medallion??source)?.getBoundingClientRect();
  if(!from||!root)return;
  const to=slot.getBoundingClientRect();
  const x=from.x+from.width/2,y=from.y+from.height/2;
  const dx=to.x+to.width/2-x,dy=to.y+to.height/2-y;
  const tile=document.createElement('div');
  tile.className='glazed-flight';
  if(medallion){
    tile.classList.add('in-transit');
    tile.style.width=from.width+'px';tile.append(medallion.cloneNode(true));
  }else tile.textContent=label;
  tile.setAttribute('aria-hidden','true');
  tile.style.left=x+'px';tile.style.top=y+'px';
  root.appendChild(tile);
  const tween=tile.animate([
    {transform:'rotate(-7deg) scale(.86)'},
    {transform:'translate('+dx*.54+'px,'+(dy*.55-43)+'px) perspective(460px) rotateX(31deg) rotate(18deg) scale(1.22)',offset:.52},
    {transform:'translate('+dx+'px,'+dy+'px) scale(.43)',opacity:0}
  ],{duration:470,easing:'cubic-bezier(.31,.08,.32,1)'});
  tween.onfinish=tween.oncancel=()=>tile.remove();
  slot.animate([{filter:'brightness(1.55)',scale:'.94'},{scale:'1.045',offset:.6},{scale:'1'}],{duration:350,delay:285});
}

export function ThreadSeal({stage,solved,strikes}:{stage:number;solved:boolean;strikes:number}){
  return <div className="thread-seal" aria-hidden="true" data-impact={solved?'cut':strikes?'miss':'wait'} key={[stage,solved,strikes].join('-')}>
   {solved&&<svg viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice">
     {[-1,0,1].map(n=><path key={n} pathLength="1" transform={'translate(0 '+n*8+')'} d="M-10 370 Q190 401 340 230 T810 62"/>)}
     {Array.from({length:18},(_,i)=><path key={i} style={{'--ray':i*20+'deg','--len':(75+i%5*30)+'px'} as CSSProperties} className="shard" d="M400 225l-4 -9 4 -18 4 18Z"/>)}
   </svg>}
  </div>;
}
