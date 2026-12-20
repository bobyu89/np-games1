// Seconds and metres. The same spectrum drives the water mesh and the four buoyancy samples.
const modes=[[.084,.54,.16,1.64],[.048,-.72,.28,2.02],[.035,.32,.62,1.88],[.018,1.14,.51,2.74]];
const {sin,cos,PI}=Math;
const clamp=x=>Math.max(0,Math.min(1,x));
export const waterHeight=modes.map(([a,k,l,f])=>a+'*sin(dot(waterXZ,vec2('+k+','+l+'))+'+f+'*time)').join('+');
function surface(x,z,t){
 let h=0;for(const [a,k,l,f] of modes)h+=a*sin(k*x+l*z+f*t);return h;
}
// Integral of a smooth acceleration ramp. Finish the braking arc before the final hold.
const ramp=(t,d)=>t<=0?0:t>=d?t-d*.5:t**3/d**2*(1-t/(2*d));
const ease=x=>clamp(x)**2*(3-2*clamp(x));
export function route(t){
 const progress=(ramp(t,3.3)-ramp(t-8.1,4.2))/8.55;
 const speed=ease(t/3.3)-ease((t-8.1)/4.2);
 const a=2*PI*progress;
 const x=.58*sin(a)-1.9*sin(.5*a)**2,z=-84.4*progress;
 const turn=Math.atan(PI*(1.9*sin(a)-1.16*cos(a))/84.4)*ease(t/.9)*(1-ease((t-10.4)/1.9));
 return {x,z,turn,speed,progress};
}
export function motion(){
 const dt=1/120,frames=[];
 const spring=(frequency,ratio)=>{
  let v=0,p=0;
  return target=>{v+=dt*((target-p)*frequency**2-2*ratio*frequency*v);p+=v*dt;return p};
 };
 const heave=spring(5.7,.71),heel=spring(4.4,.55),tilt=spring(5.85,.64);
 const pendulum=spring(5.5,.24),fore=spring(5.75,.32),eye=spring(5.2,.95);
 const canvas=spring(5.4,.67);
 let last=0;
 for(let i=-480;i<=1562;i++){
  const t=i*dt,{x,z,turn,speed,progress}=route(t);
  const h=(side,fwd)=>surface(x+side*cos(turn)-fwd*sin(turn),z-fwd*cos(turn)-side*sin(turn),t);
  const a=h(.9,1.7),b=h(-.9,1.7),c=h(.9,-1.7),d=h(-.9,-1.7);
  const accel=(speed-last)/dt;last=speed;
  const gust=.64+.19*sin(1.84*t)+.105*cos(3.25*t)+.09*sin(5.36*t);
  const y=heave((a+b+c+d)*.25+.025*speed);
  const bank=heel(.223*(a+c-b-d)+speed*(.052*gust+.027*cos(progress*PI*2)));
  const pitch=tilt(.134*(a+b-c-d)+.047*accel);
  const hang=pendulum(-.88*bank-.028*gust),sway=fore(-.81*pitch+.122*accel);
  const head=eye(bank*.54),billow=canvas(gust*.78+speed*.38);
  if(i>=0)frames.push({y,bank,pitch,hang,sway,head,billow});
 }
 return t=>{
  const f=Math.min(13,Math.max(0,t))*120,i=Math.floor(f),state=route(t);
  for(const k in frames[i])state[k]=frames[i][k]+(frames[i+1][k]-frames[i][k])*(f-i);
  return state;
 };
}
