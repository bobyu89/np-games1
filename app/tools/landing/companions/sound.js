// Small physical cues only. The score in the film uses the ship's real upright
// piano samples. Running the same cues offline lets the cuts retain their tails.
const memory=new WeakMap();
function rush(ac){
 if(memory.has(ac))return memory.get(ac);
 const wave=ac.createBuffer(1,ac.sampleRate*4,ac.sampleRate);
 const x=wave.getChannelData(0);
 let z=49871;
 for(let i=0;i<x.length;i++){z=(Math.imul(1664525,z)+1013904223)>>>0;x[i]=z/2147483648-1}
 memory.set(ac,wave);return wave;
}
export function cue(ac,index,step,at,elapsed=0,dest=ac.destination){
 const bus=ac.createGain();bus.gain.value=.68;bus.connect(dest);
 let end=at;
 function note(delay,start,finish,dur,gain,texture=0,attack=.008){
  if(delay+.06<elapsed)return;
  const s=at+Math.max(0,delay-elapsed),e=s+dur;
  const env=ac.createGain(),freqEnd=Math.min(s+.35*dur,e-.01);
  env.gain.setValueAtTime(.00001,s);
  env.gain.linearRampToValueAtTime(gain,s+Math.min(dur*.31,attack));
  env.gain.exponentialRampToValueAtTime(.00001,e);
  env.connect(bus);
  const source=texture?ac.createBufferSource():ac.createOscillator();
  if(texture){
   source.buffer=rush(ac);source.loop=true;
   const filter=ac.createBiquadFilter();filter.type='bandpass';filter.Q.value=texture;
   filter.frequency.setValueAtTime(start,s);filter.frequency.exponentialRampToValueAtTime(finish,freqEnd);
   source.connect(filter);filter.connect(env);
   source.start(s,(index*.145+delay*.78)%3);
  }else{
   source.frequency.setValueAtTime(start,s);source.frequency.exponentialRampToValueAtTime(finish,freqEnd);
   source.connect(env);source.start(s);
  }
  source.stop(e+.015);end=Math.max(end,e);
 }
 const soft=(s,h,a,len)=>note(s,h,h*.77,len,a,1.26,len*.17);
 function chime(s,f,a,len){
  [1,2.013,3.02,4.18,5.74].forEach((k,i)=>note(s+.002*i,f*k,f*k*.999,len/(1+i*.36),a*[1,.35,.17,.09,.035][i]));
  note(s,2331,2110,.098,a*.68,2);
 }
 function wood(s,f,a){
  note(s,f*1.3,f,.147,a);
  note(s,f*2.5,f*2.43,.082,a*.55);
  note(s,1027,754,.13,a*.89,.73);
 }
 function drip(s,f,a){
  note(s,f,f*1.64,.144,a,0,.012);
  note(s+.02,1308,2200,.098,a*.67,1.3);
 }
 function stone(s,a){wood(s,295,a);wood(s+.103,354,a*.62);wood(s+.173,243,a*.4)}
 if(!step){
  soft(0,363,.071,4.16);soft(.32,1610,.024,2.22);
  switch(index){
   case 0:note(.87,1679,397,.22,.053);note(.88,2291,1730,.32,.046,1.4);break;
   case 1:soft(.36,565,.129,2.38);wood(1.52,198,.046);break;
   case 2:stone(.51,.081);stone(1.42,.053);break;
   case 3:for(let i=0;i<13;i++)note(.38+i*.147,1500+i*85,527,.104,.038+i%3*.014,.73);break;
   case 4:chime(.27,369.99,.071,2.5);chime(1.56,554.37,.039,.26);break;
   case 5:soft(.45,196,.15,2.1);wood(1.38,92,.109);wood(1.54,167,.053);break;
   case 6:for(let i=0;i<5;i++)soft(i*.42,3560-i*190,.04,.95);break;
   case 7:soft(.24,283,.22,2.78);soft(.93,785,.081,2.2);break;
   case 8:soft(.43,185,.178,2.1);drip(.62,208,.048);drip(.98,182,.069);break;
   case 9:for(let i=0;i<7;i++)drip(.41+i*.245,249+73*(i%3),.031);break;
   case 10:for(let i=0;i<8;i++)note(.39+i*.163,3813,2427,.12,.086,1.42);break;
   case 11:for(let i=0;i<6;i++)note(.3+.21*i,94+i*8,116+i*5,.49,.046,0,.09);break;
  }
 }else if(step===1){
  note(.05,164,65,1.96,.125,.85,.18);note(.11,93,56,1.41,.052,0,.096);
  soft(.13,492,.069,2.37);
  if([0,2,7,8,9].includes(index)){
   soft(.31,1673,.058,1.98);for(let i=0;i<6;i++)drip(.47+i*.117,215+i*39,.019);
  }else if(index===5)stone(.23,.09);
  else if(index===11){note(.19,2647,351,.77,.103,.74);wood(.28,131,.071)}
  else soft(.28,1123,.053,1.45);
 }else{
  soft(.06,532,.057,3.85);
  switch(index){
   case 0:
    for(let i=0;i<15;i++)note(.19+i*.172,1632,817,.17,.037*(1-i/20),1.19,.03);
    chime(3.22,1108.73,.026,1.29);break;
   case 1:soft(.69,232,.111,1.32);soft(1.5,870,.142,2.36);soft(1.66,2145,.062,2.06);break;
   case 2:wood(.92,364,.052);wood(1.45,301,.061);note(1.74,716,296,.37,.066);wood(2.59,297,.036);break;
   case 3:chime(.47,880,.034,.71);chime(.66,880,.027,.53);soft(1.29,614,.058,1.49);break;
   case 4:chime(1.156,659.255,.104,2.1);chime(1.824,659.255,.096,2.43);chime(2.79,329.628,.064,2.36);break;
   case 5:wood(1.58,164,.046);wood(2.57,177,.054);break;
   case 6:soft(1.86,778,.118,2.39);soft(2.1,2872,.036,1.14);break;
   case 7:[1.1,1.48,1.81,2.44].forEach((a,i)=>drip(a,[521,649,792,439][i],.066));break;
   case 8:drip(.73,555,.029);soft(1.89,1172,.036,1.45);drip(2.5,483,.024);break;
   case 9:soft(.17,1374,.057,.86);[1.22,1.52,1.86,2.14].forEach(a=>soft(a,2441,.04,.39));drip(2.38,529,.025);break;
   case 10:for(let i=0;i<6;i++)note(.81+i%3*.071+(i>2?.66:0),2611,1657,.143,.059,1.35);break;
   case 11:soft(.2,369,.13,4.2);soft(1.86,796,.059,2.58);drip(2.52,435,.037);drip(3.08,329.63,.033);break;
  }
 }
 return {end,stop:()=>{const when=ac.currentTime;bus.gain.cancelScheduledValues(when);bus.gain.setTargetAtTime(.00001,when,.015)}};
}

// Seamless low swells and a higher band of foam. The score sits well above
// these quiet layers. One pair runs through cuts and pauses with the page.
export function wash(ac,at=ac.currentTime,until=null){
 const bus=ac.createGain();bus.connect(ac.destination);
 bus.gain.setValueAtTime(.0001,at);
 bus.gain.linearRampToValueAtTime(1,at+.58);
 for(const [freq,hz,amp,rate] of [[286,.169,.017,.89],[1176,.126,.005,1.09]]){
  const source=ac.createBufferSource(),filter=ac.createBiquadFilter(),level=ac.createGain();
  const mod=ac.createOscillator(),depth=ac.createGain();
  source.buffer=rush(ac);source.loop=true;source.playbackRate.value=rate;
  filter.type='bandpass';filter.frequency.value=freq;filter.Q.value=.63;
  level.gain.value=amp;
  mod.frequency.value=hz;depth.gain.value=amp*.57;
  mod.connect(depth);depth.connect(level.gain);
  source.connect(filter);filter.connect(level);level.connect(bus);
  source.start(at);mod.start(at);
  if(until){source.stop(until);mod.stop(until)}
 }
 if(until){bus.gain.setValueAtTime(1,until-1);bus.gain.linearRampToValueAtTime(.00001,until)}
}
