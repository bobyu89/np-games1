import {gameAudio,sound} from './sound.ts';

// The cue bus can be silenced immediately without stopping the piano or other UI.
// The envelope starts at the same contact time as the visual impact.
export function playCocoon(k:number,contact:number){
 if(!sound.on)return;
 const ctx=gameAudio(),bus=ctx.createGain(),base=ctx.currentTime;
 bus.gain.value=.77;bus.connect(ctx.destination);
 const noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*1.8),ctx.sampleRate);
 const samples=noise.getChannelData(0);
 for(let j=0;j<samples.length;j++)samples[j]=Math.random()*2-1;
 function voice(src:AudioScheduledSourceNode,out:AudioNode,when:number,attack:number,life:number,vol:number){
  const env=ctx.createGain(),at=base+when;
  env.gain.setValueAtTime(.0001,at);
  env.gain.linearRampToValueAtTime(vol,at+attack);
  env.gain.exponentialRampToValueAtTime(.0001,at+life);
  out.connect(env).connect(bus);
  src.start(at);src.stop(at+life+.015);
 }
 function ring(start:number,end:number,when:number,attack:number,len:number,gain:number){
  const o=ctx.createOscillator();o.frequency.setValueAtTime(start,base+when);
  o.frequency.exponentialRampToValueAtTime(end,base+when+len*.72);voice(o,o,when,attack,len,gain);
 }
 function breath(low:number,high:number,when:number,attack:number,len:number,gain:number,q=.85){
  const src=ctx.createBufferSource();src.buffer=noise;
  const filter=ctx.createBiquadFilter();filter.type='bandpass';filter.Q.value=q;
  filter.frequency.setValueAtTime(low,base+when);
  filter.frequency.exponentialRampToValueAtTime(high,base+when+len*.74);
  src.connect(filter);voice(src,filter,when,attack,len,gain);
 }
 const beat=(time:number,gain:number)=>{
  breath(340,82,time-.19,.2,1.27,.83*gain);
  breath(2970,310,time-.11,.12,.8,.16*gain);
  ring(119,39,time,.018,.74,.19*gain);
  ring(68,43,time+.012,.045,1.17,.13*gain);
 };
 if(!k){
  breath(89,490,0,.61,1.35,.83);
  ring(55,99,0,.65,1.64,.11);
  for(let i=0;i<5;i++)breath(3000-i*341,720,.57+.047*i,.005,.24,.16);
  beat(.76,.65);beat(contact,1.06);beat(2.64,.61);
  breath(1900,400,contact+.06,.18,1.45,.17);
  ring(73,49,contact+.24,.08,1.4,.081);
 }else{
  const weight=[0,.88,1,1.16][k];
  // Tightening, plucked fibres, close transient, low body, then resonant decay.
  breath(290,3200,0,contact-.045,contact+.16,.21);
  ring(180,610,0,contact-.03,contact+.08,.044);
  for(const offset of k===3?[0,.09]:[0]){
   const hit=contact+offset;
   breath(6200,1750,hit-.015,.015,.21,.39);
   breath(1800,410,hit,.008,.38,.39);
   ring(204,43,hit,.004,.41,.22*weight);
   ring(81,50,hit+.01,.012,.93,.19*weight);
   for(let j=0;j<4;j++)ring(784+j*198,155+j*32,hit+.014*j,.003,.21,.041);
  }
  breath(370,118,contact+.06,.076,.84,.52);
  const notes=k===1?[392,784,1175]:k===2?[440,659,1319]:[523,659,784,1047,1568];
  notes.forEach((n,j)=>ring(n,n*.998,contact+.082+j*(k===3?.108:.045),.008,1.33,.075/(1+j*.44)));
  if(k===3)breath(1960,3670,contact+.52,.26,1.66,.089);
 }
 return ()=>{bus.disconnect()};
}
