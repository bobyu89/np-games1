import {gameAudio,sound} from '../../src/ui/sound.ts';

// The film clock is also the gait clock. Walking up two flights, resting
// briefly beneath the arch, and putting the last foot down at the landing.
const beats=[.44,.87,1.29,1.68,2.12,2.56,2.97,3.4,3.79,4.25,4.77,5.24,5.67,6.08,6.53,6.93,7.37,7.87];
export function gait(t){
 const n=beats.findIndex(x=>x>t);
 if(n<0)return Math.PI*(beats.length-1);
 const from=n?beats[n-1]:0;
 return Math.PI*(n-1+(t-from)/(beats[n]-from));
}

const cache=new WeakMap();
function sounds(ctx){
 const rate=ctx.sampleRate,pi=Math.PI;
 let seed=18945;
 const random=()=>{seed=(seed*16807)%2147483647;return seed/1073741824-1};
 function sample(length,fn){
  const buffer=ctx.createBuffer(1,Math.ceil(rate*length),rate);
  const data=buffer.getChannelData(0);
  let low=0,mid=0,soft=0;
  for(let j=0;j<data.length;j++){
   const t=j/rate,n=random();
   low+=(n-low)*.036;mid+=(n-mid)*.23;soft+=(n-soft)*.006;
   data[j]=fn(t,low-soft,mid-low,n-mid)*Math.min(1,t*1400,(length-t)*84);
  }
  return buffer;
 }
 const soles=Array.from({length:6},(_,v)=>{
  const pitch=88+random()*13,toe=.046+.016*random();
  return sample(.37,(t,low,mid,edge)=>{
   const down=Math.sin(2*pi*pitch*t*(1.2-.94*t));
   const heel=(.83*low+.172*mid+.073*down)*Math.exp(-t*37);
   const sand=(.052*edge+.13*mid+.13*low)*Math.exp(-Math.abs(t-toe)*35);
   const stone=(.017*Math.sin(2*pi*(238+v*17)*t)+.044*low)*Math.exp(-t*24);
   return heel+sand+stone;
  });
 });
 const knock=sample(.915,(t,low,mid,edge)=>{
   const impact=(.5*low+.59*mid+.21*edge)*Math.exp(-t*87);
   const oak=.18*Math.sin(t*2*pi*149)*Math.exp(-t*24)+.072*Math.sin(t*2*pi*337)*Math.exp(-t*33);
   const metal=(.043*Math.sin(t*2*pi*971)+.025*Math.sin(t*2*pi*1713))*Math.exp(-t*8.8);
   return impact+oak+metal;
 });
 const hinges=sample(.94,(t,low,mid)=>{
   const p=2*pi*t*(215-65*t)+Math.sin(69*t)*.39;
   return Math.sin(t*pi/.94)**2*(.16*low+.022*mid+.015*Math.sin(p)+.007*Math.sin(2.07*p))*(.68+.32*Math.cos(p*.34));
 });
 const breeze=sample(2.9,(t,low,mid)=>Math.sin(t*pi/2.9)**2*(low*.112+mid*.021));
 return {soles,knock,hinges,breeze};
}
export function courtyardAudio(){
 if(!sound.on)return;
 try{
  const ctx=gameAudio();
  if(!cache.has(ctx))cache.set(ctx,sounds(ctx));
  const {soles,knock,hinges,breeze}=cache.get(ctx);
  const bus=ctx.createGain(),playing=new Set();
  bus.gain.value=.71;bus.connect(ctx.destination);
  function play(sample,volume,pan,rate=1){
   const src=ctx.createBufferSource(),gain=ctx.createGain();
   src.buffer=sample;src.playbackRate.value=rate;gain.gain.value=volume;
   src.connect(gain);
   if(ctx.createStereoPanner){
    const ear=ctx.createStereoPanner();ear.pan.value=pan;
    gain.connect(ear).connect(bus);
   }else gain.connect(bus);
   playing.add(src);src.onended=()=>playing.delete(src);src.start();
  }
  let prev=-2;
  const mute=()=>{for(const s of playing)s.stop();playing.clear()};
  return {
   mute,close(){mute();bus.disconnect()},
   update(t){
    if(!sound.on||document.hidden){mute();prev=t;return}
    const crossed=when=>when>prev&&when<=t&&t-when<.2;
    for(let i=0;i<beats.length;i++)if(crossed(beats[i])){
     const sign=i%2?1:-1;
     play(soles[(i*5+Math.floor(i/5)*3)%6],.55+.08*Math.cos(3.4*i),.122*sign,1+.043*Math.sin(1.72*i));
    }
    for(const [pos,drift] of [[-.89,1],[1.21,.85],[3.22,1.18],[5.72,.74],[7.87,.87]])if(crossed(pos))play(breeze,1.43,-.23,drift);
    if(crossed(8.428))play(knock,.94,-.22);
    if(crossed(8.676))play(knock,.42,.03,1.024);
    if(crossed(8.76))play(hinges,.82,.16);
    prev=t;
   }
  };
 }catch{ /* The walk remains playable with Web Audio turned off. */ }
}
