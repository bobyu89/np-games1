import {useEffect} from 'react';
import {gameAudio,sound,buzz,still} from '../sound.ts';
import {painting} from '../lantern.ts';

export function useScore(theme:'bridge'|'wing'|'dawn',quiet:boolean){
 useEffect(()=>{
   if(quiet)return;
   const a=new Audio(painting(theme==='wing'?'voyage/aeolia/temple.mp3':'voyage/silk/'+theme+'.mp3'));
   a.loop=theme!=='dawn';
   a.volume=theme==='wing'?.42:.52;
   const start=()=>{if(!document.hidden&&sound.on&&a.paused&&!a.ended)void a.play().catch(()=>{})};
   const toggle=()=>{if(document.hidden)a.pause();else start()};
   start();
   document.addEventListener('visibilitychange',toggle);
   document.addEventListener('pointerdown',start);
   return ()=>{a.pause();document.removeEventListener('visibilitychange',toggle);document.removeEventListener('pointerdown',start)};
 },[theme,quiet]);
}

type Noise='lift'|'leap'|'rope'|'land'|'burst'|'puff'|'gust'|'hoof'|'foot'|'creak'|'rain'|'bell';
// Short physical cues. A single cached noise source feeds wooden reflections,
// air across a sail and the fibres in the silver cord. Contact is scheduled by the frame.
let cloth:AudioBuffer|undefined;
export function effect(kind:Noise,gain=1){
 if(!sound.on||document.hidden)return;
 try{
  const ctx=gameAudio();
  if(!cloth){
   cloth=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
   const s=cloth.getChannelData(0);
   for(let i=0;i<s.length;i++)s[i]=Math.random()*2-1;
  }
  const at=ctx.currentTime;
  function hit(when:number,a:number,b:number,v:number,s:number,d:number,q=0){
   const src=q?ctx.createBufferSource():ctx.createOscillator();
   const filter=ctx.createBiquadFilter(),volume=ctx.createGain();
   const t=at+when;
   if('buffer' in src){src.buffer=cloth!;src.loop=true;filter.type='bandpass';filter.Q.value=q}
   const f='frequency' in src?src.frequency:filter.frequency;
   f.setValueAtTime(a,t);f.exponentialRampToValueAtTime(b,t+d*.93);
   volume.gain.setValueAtTime(.00001,t);
   volume.gain.linearRampToValueAtTime(gain*v,t+s);
   volume.gain.exponentialRampToValueAtTime(.00001,t+s+d);
   (q?src.connect(filter):src).connect(volume).connect(ctx.destination);
   src.start(t);src.stop(t+s+d+.05);
  }
  switch(kind){
   case 'bell':
    // A distant D common to both chords, with a short bronze attack.
    for(const [f,v,d] of [[147,.011,2.32],[293.67,.032,2.72],[294.63,.014,2.14],[351,.007,.89],[441,.009,1.14],[589,.012,1.51],[797.5,.008,.71],[1174,.003,.53]])
      hit(0,f*1.001,f,v,.013,d);
    hit(0,1812,562,.015,.004,.184,1.22);break;
   case 'lift':hit(0,292,1100,.25,.52,1,.67);hit(.35,96,63,.068,.6,.67);break;
   case 'leap':hit(0,1310,162,.28,.06,1.16,.72);hit(.09,550,940,.12,.1,.75,.54);break;
   case 'rope':hit(0,960,1670,.16,.048,.24,4);hit(.05,200,490,.07,.05,.28,1.6);break;
   case 'land':case 'burst':{
    const end=kind==='burst';
    hit(0,128,39,end?.31:.22,.007,.81);hit(.021,421,86,.37,.021,.57,.82);
    hit(.06,1800,490,.11,.034,1,.58);
    for(let i=0;i<5;i++)hit(.02+.035*i,2770-178*i,1070,.16,.004,.18,2.1);
    if(end){hit(.19,734,2174,.28,.18,1.31,1);hit(.01,280,248,.048,.01,1.3);hit(.11,378,371,.034,.04,1.4)}
    if(!still())buzz(end?[21,27,57]:27);break;
   }
   case 'puff':hit(0,396,960,.19,.105,1.5,.76);hit(.28,145,73,.10,.01,.4);break;
   case 'gust':hit(0,265,654,.115,.44,1.58,.85);hit(.35,900,220,.096,.16,1.32,.54);break;
   case 'rain':hit(0,2334,1610,.061,.39,1.71,.36);break;
   case 'hoof':hit(0,331,154,.12,.003,.14,1.25);hit(.015,144,77,.029,.012,.18);hit(.052,1600,480,.065,.001,.13,1.95);break;
   case 'foot':hit(0,247,133,.134,.01,.19,.87);hit(.027,1970,602,.068,.021,.18,.74);break;
   case 'creak':hit(0,569,321,.085,.13,.64,12);hit(.042,260,215,.088,.064,.51,9);break;
  }
 }catch{/* Reading the visual cue never depends on audio support. */}
}
