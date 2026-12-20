import {sin,PI,seed,windowed,dot,halo} from './paint.js';

// Below the meniscus we see a mixture of sky, water and the moving body.
// The lip, reflected fur and floating flecks all share the same surface.
export function surface(g,im,key,t,x,y,w){
 const night=key==='eel',fur=key==='otter';
 const ref=night?im.stern:im.lagoon;
 function level(d){
  const edge=d/w;
  return y+sin(t*3.5+d*.048)*2.5+sin(d*.122-t*2.8)*1.3+5*sin(.023*d+1.4*t)+
    (fur?10:night?19:16)*(1-edge*edge)+(night?-14*sin(.016*d-t*3.8):0);
 }
 function path(lo,hi,off=0){
  g.beginPath();g.moveTo(x+lo,level(lo)+off);
  for(let d=lo+2;d<=hi;d+=2)g.lineTo(x+d,level(d)+off);
 }
 // The foreground water covers the lower body only. All the distant
 // landscape reflections remain registered to their original shorelines.
 g.save();
 path(-w,w);g.lineTo(x+w,675);g.lineTo(x-w,675);g.closePath();g.clip();
 windowed(g,fur?1:night?.4:.53,()=>g.drawImage(ref,0,0,1200,675));
 if(fur){
  // Sky reflection broken by overlapping ripples, shorter at the edges.
  const sliver=g.createLinearGradient(x,y,x,y+112);
  sliver.addColorStop(0,'#653416b6');sliver.addColorStop(.93,'#55502809');
  halo(g,x,y+21,w*.92,'#604832',.67,.49);
  for(let j=0;j<34;j++){
   const d=seed(172+j)*214-107,k=seed(25+j),xx=x+d+8*sin(t*2.6+17*k),yy=level(d)+80*k;
   windowed(g,.47*(1-k),()=>dot(g,xx,yy,16+seed(j)*32,j%4?sliver:'#ffe2ab',2.21+k*2));
  }
 }else{
  const pale=g.createLinearGradient(0,y-7,0,y+149);
  pale.addColorStop(0,night?'#0b3c5644':'#42afb238');pale.addColorStop(1,night?'#0d3b5a00':'#259aa200');
  g.fillStyle=pale;g.fillRect(x-w,y-40,2*w,204);
 }
 for(let j=0;j<48;j++){
  const d=(seed(54+j)*2-1)*w*.98,s=(seed(721+j)+t*(.52+.23*seed(j)))%1;
  const xx=x+d+23*s,yy=level(d)+s*(31+seed(j+43)*29);
  windowed(g,.58*sin(PI*s),()=>dot(g,xx,yy,5+seed(j)*16,j%3?'#fbfcdd':'#b6faff',.68+.53*s));
 }
 g.restore();
 // A broken crest in front of the animal, occasional short sun catches.
 for(let i=0;i<16;i++){
  const d=-w+w*i/8,q=sin(PI*(i+1)/17);
  const p=sin(t*3+2*i);
  windowed(g,q*(.68+.2*p),()=>{
   path(d,d+w*(.1+.023*p),1.68);
   g.strokeStyle=night?'#77e4eb':'#0e7784';g.lineWidth=3;g.stroke();
   path(d,d+w*(.11+.017*p),-1.55);
   g.strokeStyle=i%2?'#fff3ca':'#ffffff';g.lineWidth=1.8+q+p;g.stroke();
  });
 }
 for(let i=0;i<32;i++){
  const a=i%2?1:-1,s=(t*.85+seed(i+729))%1,p=(seed(5+i)*.2+.67)*w;
  const X=x+a*(p+32*s),Y=level(X-x)-6-(seed(i+839)*24+4)*sin(PI*s)+s*14;
  if(night&&a>0&&i%3)continue;
  windowed(g,sin(s*PI)*.78,()=>dot(g,X,Y,1+seed(i)*1.73,i%4?'#fff8cc':'#abf3ff'));
 }
}
