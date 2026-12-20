import {gameAudio,sound} from './sound.ts';

// Soap on linen and three small splashes. The wet transients match the rings
// in the bowl. One short, local buffer so navigating away cancels everything.
export function playBasin(){
 if(!sound.on)return;
 const ctx=gameAudio();
 const rate=ctx.sampleRate,noise=ctx.createBuffer(1,Math.ceil(rate*1.83),rate);
 const samples=noise.getChannelData(0);
 let seed=4681,low=0,slow=0;
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/2147483648-1);
 for(let i=0;i<samples.length;i++){
  const t=i/rate;
  if(t<.34||t>=1.57)continue;
  low+=.34*(random()-low);slow+=.055*(low-slow);
  const air=Math.sin((t-.34)/1.23*Math.PI);
  const fingers=.63+.28*Math.sin(17*t)+.09*Math.sin(44*t);
  samples[i]=(low-slow)*air*fingers*.048;
 }
 // A few small high-frequency air bubbles with different diameters. Keep the
 // volume well below the dialogue-tap chime.
 for(const [at,strength] of [[.58,.9],[.88,.68],[1.27,.72]]){
  for(let n=0;n<17;n++){
   const time=at+.12*(1+random())**2*.45;
   const start=Math.floor(time*rate);
   const f=640+920*(1+random()),length=.011+.009*(1+random());
   const gain=(.0023+.0047*(1+random()))*strength;
   for(let i=0;i<Math.round(rate*length*3.6);i++){
    const dt=i/rate;
    const phase=2*Math.PI*f*dt*(1+.15*dt/length);
    samples[start+i]+=gain*Math.sin(phase)*Math.exp(-dt/length);
   }
  }
 }
 const source=ctx.createBufferSource();
 source.buffer=noise;
 source.connect(ctx.destination);
 source.onended=()=>source.disconnect();
 source.start();
 return ()=>{source.stop();source.disconnect()};
}
