import {useEffect,useRef} from 'react';
import {layer} from './lantern.ts';
import {LookingDown,Patient} from './LanternRoom.tsx';
import {SeaWeather,type HarborWeather} from './SeaWeather.tsx';
import {still} from './sound.ts';

interface GardenProps{
 actor:string;sky:HarborWeather;placed:number;peek?:boolean;
 arrival:{key:number;pan:number};
}

// In the painted plate the two pans sit at about 28% and 72%. The near
// pan is below the guide's line of sight, the far one almost level. Follow
// the slip with a lead of the head before shifting the weight of the book.
export function BalanceGarden({actor,sky,placed,peek,arrival:{key,pan}}:GardenProps){
 const witness=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  const body=witness.current,eyes=body?.querySelector('.guide-head');
  if(!body||!eyes||!key||still())return;
  const pitch=[5.3,-3.6,-6.2][pan]??0;
  const look=eyes.animate([
   {rotate:'0deg'},{rotate:'-3.2deg',offset:.14},
   {rotate:pitch+'deg',offset:.34},{rotate:pitch*.86+'deg',offset:.59},
   {rotate:'0deg'}],{duration:1330,easing:'ease-in-out'});
  const move=body.animate([
   {rotate:'0deg'},{rotate:pan===0?'-1.8deg':'-1.05deg',offset:.36},
   {rotate:'.26deg',offset:.81},{rotate:'0deg'}],{delay:130,duration:1280,easing:'ease-in-out'});
  return ()=>{look.cancel();move.cancel()};
 },[key,pan]);
 return <>
   <div className="studio at-terrace" data-actor={actor} data-sky={sky} aria-hidden="true">
    {sky==='rain'&&<SeaWeather through="terrace"/>}
    <div className="actors">
     <Patient actor={actor} eventId={placed} cue={peek?'vitals':''}/>
     <div className="guide" ref={witness}>
      <div className="guide-book"><img alt="" src={layer('attendant')}/></div>
      <div className="guide-head"><img alt="" src={layer('attendant')}/><LookingDown/></div>
     </div>
    </div>
   </div>
   <div className="terrace-air" aria-hidden="true">
    <i/><i/><i/><i/><i/><i/><em/><em/><em/>
   </div>
 </>;
}
