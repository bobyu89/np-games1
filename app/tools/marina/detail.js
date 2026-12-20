// Botanical, masonry and harbour details. World units in metres.
export function details({patch,quad,box,post,cord,stone,chalk,deck,timber,canvas,tile,gold,pigment,rocks,shade,leaf}){
 const {sin,cos,PI}=Math;
 let seed=891;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const scale=(c,k)=>c.map(v=>v*k);
 const olive=[.117,.166,.043],pink=[.64,.026,.145],bark=[.126,.065,.036];
 function branch(a,b,r,q,c=bark){
  const axis=b.map((v,i)=>v-a[i]),l=Math.hypot(...axis),angle=Math.atan2(axis[0],axis[2]);
  const e=[cos(angle),0,-sin(angle)],f=[-sin(angle)*axis[1]/l,Math.hypot(axis[0],axis[2])/l,-cos(angle)*axis[1]/l];
  patch(7,1,(u,v)=>{
   const theta=u*2*PI,R=v?q:r;
   return [...a.map((p,i)=>p+axis[i]*v+R*(e[i]*cos(theta)+f[i]*sin(theta))),u,v,.75+.35*cos(theta+angle+.4)];
  },pigment,c);
 }
 // Each spray is a loose handful of brush-shaped leaves, with light falling on the tips.
 function crown(x,y,z,r,c=olive,count=54,flat=.71){
  for(let j=0;j<count;j++){
   const a=2.4*j,b=rand()*2-1,m=Math.sqrt(1-b*b)*(.45+.55*rand()),dx=cos(a)*m,dz=sin(a)*m;
   const X=x+r*dx,Y=y+r*b*flat,Z=z+r*dz;
   const t=rand()*6.28,l=r*(.114+.162*rand()),h=l*(.27+.7*rand());
   const light=(.82+.42*b-.23*dx)*(.46+rand()*1.03);
   const color=scale(c,light);
   color[0]*=.8+.39*rand();color[2]*=.81+.53*rand();
   patch(1,1,(u,v)=>{
    const s=(u-.5)*2*l;
    return [X+cos(t)*s-sin(t)*v*h,Y+h*(v-.48)+s*.38,Z+sin(t)*s+.5*v*h,u,v,.73+.62*v,.032*v];
   },leaf,color);
  }
 }
 function bush(x,y,z,r,flower=false){
  const col=flower?pink:olive;
  const count=r>.7?14:5;
  for(let i=0;i<count;i++){
   const a=2.4*i,k=rand()*.74;
   crown(x+cos(a)*k*r,y+(.58-k)*r*.7,z+sin(a)*k*r,r*(.39+.24*rand()),scale(col,.76+.54*rand()),r>.7?61:26);
  }
 }
 function tree(x,y,z,h){
  const loc=(a,b,c)=>[x+h*a,y+h*b,z+h*c];
  const bend=rand()*.19-.1, fork=loc(bend,.4,0),root=loc(-.034,.19,.024);
  branch(loc(0,-.06,0),root,h*.061,h*.039);branch(root,fork,h*.043,h*.038);
  for(let j=0;j<7;j++){
   const a=j*2.4,r=.14+.16*rand(),d=.51+.23*rand();
   const elbow=loc(bend+r*cos(a)*.72,d,.74*r*sin(a));
   branch(fork,elbow,h*.027,h*.016);
   for(let k=-1;k<2;k++){
    const t=a+k*.44,v=r*(1.16+rand()*.66),p=loc(bend+cos(t)*v,d+.09+.16*rand(),v*sin(t));
    branch(elbow,p,h*.017,h*.004);
    crown(...p,h*.185,scale(olive,1+rand()*.67),135,.55);
    crown(p[0],p[1]+h*.065,p[2],h*.128,[.24,.267,.066],59,.58);
   }
  }
 }
 function cypress(x,y,z,h){
  post(x,y,z,.066,h*.7);
  patch(12,13,(u,v)=>{
   const a=u*PI*2,f=.16+.84*v,r=h*(.003+.077*Math.pow(1-v,.71))*(.82+.22*sin(a*4+13*v));
   return [x+h*.023*sin(3*v)+cos(a)*r,y+f*h,z+sin(a)*r,u,v,.52+.48*v+.37*sin(a),.046*v];
  },pigment,[.051,.084,.024]);
  for(let i=0;i<17;i++){
   const f=i/16,r=h*(.019+.062*Math.pow(1-f,.65));
   crown(x+.023*h*sin(3*f),y+(.23+.76*f)*h,z,r,[.038+.043*f,.071+.062*f,.036],55,1.63);
  }
 }
 function flowers(x,y,z,length){
  for(let i=0;i<length*3.8;i++){
   const k=x+.264*i,Y=y+.135*sin(i*.8);
   crown(k,Y,z,.48,olive,62);
   crown(k,Y+.058,z+.21,.29+rand()*.155,scale(pink,.69+.93*rand()),53);
   if(rand()<.23){
    const n=4+Math.floor(rand()*10);
    for(let j=0;j<n;j++){
     const a=k+.131*sin(j*.67),b=Y-.186*j,r=.39-.23*j/n;
     crown(a,b,z+.19,r,olive,32);
     if(rand()<.78)crown(a,b+.08,z+.32,r*.82,pink,42);
    }
   }
  }
 }
 // Tilted, split ledges share a bedding angle but fracture at different widths.
 function slab(x,y,z,w,h,d,tilt){
  const rough=rand(),tx=rocks[Math.floor(rand()*rocks.length)],hue=.81+rand()*.67;
  const edge=[.72,.94,1,.91,.77,.5];
  const sides=11;
  const ring=Array.from({length:sides},()=>.75+rand()*.34);
  patch(sides,5,(u,v,i,j)=>{
   const a=PI*2*u+rough,k=ring[i%sides]*edge[j]*(1+.082*sin(7*a+13*v));
   const dx=cos(a)*k,dz=sin(a)*k,b=[-.68,-.26,.35,.78,.94,1][j];
   return [x+w*(dx+tilt*.84*b),y+h*(b+.104*sin(3*a+v)+tilt*dx+.08*dz),z+d*(dz-.113*b),.5+dx*.38,.56-b*.4,.68+.44*v-.22*dx];
  },tx,hue);
  patch(sides,1,(u,v,i)=>{
   const a=PI*2*u+rough,k=ring[i%sides]*.5*(1+.082*sin(7*a+13))*v,dx=cos(a)*k,dz=sin(a)*k;
   return [x+w*(dx+tilt*.84),y+h*(1+.104*sin(3*a+1)*v+tilt*dx+.08*dz),z+d*(dz-.113),.5+dx*.38,.16+dz*.21,1.15];
  },tx,hue);
 }
 function outcrop(x,z,w,h,d){
  const slope=(x>0?-.24:.13)+rand()*.22;
  slab(x,-.52,z,w*.88,h*.77,d*.91,slope);
  for(let i=0;i<57;i++){
   const a=2.4*i,m=.32+.69*rand(),k=.121+.268*rand();
   const X=x+w*m*sin(a),Z=z+d*m*cos(a),H=h*(1.07-.93*m+slope*m*sin(a));
   const r=k*(1.15-.42*m);
   slab(X,-.32,Z,w*r,Math.max(.52,H*(.84+.36*rand())),d*r,slope);
   if(i%2===0&&h>3)crown(X+w*r*slope*.84,H-.26,Z-d*r*.11,Math.min(1.6,h*r*.76),olive,102);
  }
  for(let i=0;i<84;i++){
   const a=i*2.4,r=.025+.093*rand(),m=.91+rand()*.29;
   slab(x+w*m*cos(a),-.19,z+d*m*sin(a),r*w,r*h*(.65+rand()),r*d,slope);
  }
 }
 function shutter(x,y,z,w,h,s,c){
  const dx=s*w*(.28+.72*rand()),dz=Math.sqrt(w*w-dx*dx);
  function board(v,V,k=0,color=c){
   const p=(u,a)=>[x+dx*u,y+h*a,z+dz*u+k];
   quad(p(0,v),p(1,v),p(1,V),p(0,V),pigment,color);
  }
  board(0,1);for(let i=1;i<13;i++)board(i/13,i/13+.028,.024,scale(c,1.51));
  for(const v of [.08,.86])board(v,v+.06,.039,scale(c,.55));
 }
 function linen(a,b){
  cord(a,b,.22,.015,timber);
  const L=Math.hypot(a[0]-b[0],a[2]-b[2]);
  let i=.17;
  while(i<L-1){
   const w=.48+.65*rand(),height=.61+rand()*.76;
   const tint=rand()<.58?[.98,.905,.717]:rand()<.45?[.144,.333,.383]:[.72,.45,.23];
   patch(12,8,(u,v)=>{
    const f=(i+u*w)/L;
    return [a[0]+f*(b[0]-a[0]),a[1]+f*(b[1]-a[1])-.88*f*(1-f)-v*height,a[2]+f*(b[2]-a[2])+.043*sin(u*24)+.31*v*v,u,v,.91+.15*sin(u*24),v*.13];
   },pigment,tint);
   i+=w+.23;
  }
 }
 function house(x,y,z,w,h,d,i){
  const f=z+d/2,r=x+w/2,l=x-w/2,t=y+h;
  const color=[[1.08,.98,.9],[.96,1.05,1.14],[1.03,1.08,1.11],[.95,.8,.64]][i%4];
  const pine=[[.057,.165,.155],[.198,.086,.042],[.076,.166,.216],[.127,.158,.079]][i%4];
  box(x,y,z,w,h,d,chalk,color);
  box(x,y-.21,z,w+.19,.67,d+.17,stone,.84);
  for(const s of [-1,1])for(let j=0;j<h/.31;j++){
   if(rand()>.57&&j>4)continue;
   const a=.23+rand()*.38;
   box(x+s*(w-a)/2,y+j*.31,f,a,.287,.101,stone,.73+rand()*.31);
  }
  box(x,t-.18,z,w+.33,.195,d+.26,deck,.94);
  if(i%4!==1){
   const rise=.78+.76*rand();
   for(const s of [-1,1]){
    const e=z+s*(d/2+.39);
    for(const a of [l,r])quad([a,t,z],[a,t+rise,z],[a,t+rise,z],[a,t,e],chalk,color);
    const terracotta=[.42,.138,.056];
    quad([l-.4,t+rise,z],[r+.4,t+rise,z],[r+.4,t,e],[l-.4,t,e],pigment,terracotta);
    for(let j=l-.4;j<r+.4;j+=.194){
     const c=scale(terracotta,.68+rand()*.91);
     patch(6,1,(u,v)=>[j+u*.194,t+rise*(1-v)+.082*sin(PI*u),z+(e-z)*v,u,v,.6+.6*sin(u*PI+.6)],pigment,c);
     if(s>0)box(j,t-.154,e-.147,.085,.117,.36,timber);
    }
    for(let n=1;n<8;n++)cord([l-.4,t+rise*n/8+.066,e+(z-e)*n/8],[r+.4,t+rise*n/8+.066,e+(z-e)*n/8],0,.018,pigment,terracotta);
   }
  }else{
   box(x,t,z,w+.27,.18,d+.23,stone);box(x,t+.16,f,w,.38,.23,chalk);
   for(const a of [l,r])box(a,t,z,.23,.55,d,chalk);
   flowers(l+.25,t+.56,f+.06,w*.58);
  }
  const chimney=i%2?x-w*.26:x+w*.29;
  box(chimney,t,z-.33,.51,1.86,.51,chalk);box(chimney,t+1.77,z-.33,.66,.17,.65,tile);
  const levels=Math.max(1,Math.floor(h/2.6));
  for(let j=0;j<levels;j++){
   const b=t-2.4-j*2.68,num=w>6.7?3:2;
   const balcony=(i+j)%3!==1;
   for(let k=0;k<num;k++){
    const a=x+w*(k-(num-1)/2)/(num+.36),H=1.68;
    box(a,b,f,1.11,H,.154,deck,.25);
    for(const s of [-1,1]){
     box(a+s*.553,b-.043,f+.066,.096,H+.116,.147,deck,1.22);
     shutter(a+s*.57,b,f+.115,.42,H,s,pine);
    }
    for(const v of [.04,.82,1.66])box(a,b+v,f+.115,1.07,.046,.057,timber,1.31);
    box(a,b,f+.128,.053,H,.077,timber);
    box(a,b-.11,f+.12,1.47,.115,.36,stone);
    box(a,b+H+.05,f+.063,1.36,.123,.23,deck,1.19);
    if(!balcony&&rand()<.68)flowers(a-.46,b+.04,f+.235,.88);
   }
   for(const s of [-1,1])for(const v of [-1,1]){
    box(x+s*w/2,b,z+v*d*.235,.127,1.52,.99,shade,.55);
    box(x+s*w/2,b-.12,z+v*d*.235,.43,.14,1.27,stone);
   }
   if(balcony){
    const W=w*(.54+rand()*.31);
    box(x,b-.26,f+.58,W,.22,1.19,timber);
    for(const h of [.03,.74])box(x,b+h,f+1.12,W,.084,.103,deck);
    for(let a=x-W/2;a<x+W/2;a+=.19)box(a,b-.05,f+1.12,.049,.83,.054,timber);
    for(const s of [-1,1]){
     const a=x+s*W*.49;
     box(a,b-.07,f+.61,.081,.87,.082,timber);
     box(a,b+.736,f+.61,.083,.082,1.11,deck);
     cord([a,b-.88,f],[a,b-.18,f+1.05],0,.076,timber);
    }
    if(i%2||j>0)flowers(x-W*.48,b+.46,f+1.15,W*.58);
    else linen([x-W*.45,b+.83,f+1.23],[x+W*.45,b+.87,f+1.23]);
   }
  }
 }

 return {bush,tree,cypress,flowers,outcrop,house,linen};
}
