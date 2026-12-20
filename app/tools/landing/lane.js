// Close-range dressing for the guild path, batched with the town for sun shadows.
export function lane({patch,box,cord,post,stone,pigment,leaf,timber,deck}){
 let seed=724;
 const R=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const {sin,cos,PI}=Math;
 const bronze=[.48,.251,.062],dark=[.101,.068,.04],flame=[2.67,1.316,.284];
 function sprig(x,y,z,r,pink=false){
  const a=R()*6.28,tilt=R()*1.1-.3;
  const color=pink?[.71+R()*.4,.038+R()*.093,.17+R()*.19]:[.058+R()*.093,.112+R()*.119,.028+R()*.04];
  patch(5,2,(u,v)=>{
   const w=sin(PI*u)*r*(v-.5)*.87;
   return [x+r*u*cos(a)-w*sin(a),y+.27*w-r*u*tilt+.16*r*sin(u*PI),z+r*u*sin(a)+w*cos(a),u,v,.63+.54*u+.32*v,u*.014];
  },pigment,color);
 }
 function vine(x,y,z,L,side=0){
  let prev=[x,y,z];
  for(let j=1;j<=L*12;j++){
   const d=j/12,b=.142*sin(d*4)+.05*sin(j*1.03);
   const p=[x+(side?side*.037:b),y-d,z+(side?b:.046)];
   cord(prev,p,0,.009,timber);prev=p;
   for(let i=0;i<7;i++)sprig(p[0]+R()*.123-.061,p[1]+R()*.103,p[2]+R()*.145-.071,.081+.113*R(),j%11<5&&i>2);
  }
 }
 for(const [x,z,y,L,s] of [[-1.005,-2.85,6.61,3.43,1],[2.29,-3.87,5.52,2.38,-1],[-1.028,-10.16,6.79,1.84,1],[2.36,-11.4,6.92,1.31,-1],[2.46,-14.82,10.82,2.63,0],[-1.08,-14.73,10.51,1.94,0]]){
  for(let i=0;i<6;i++)vine(x+(s?0:R()*.6-.3),y,z+(s?R()*.83-.41:0),L*(.41+R()*.59),s);
 }
 function stair(x,y,z,n,rise,depth){
  for(let i=0;i<n;i++){
   const f=z-i*depth,b=y+(i+1)*rise+.013;
   for(const s of [-1,1]){
    for(let j=0;j<7;j++){
     const k=x+s*(1.66-R()*.32),l=f+R()*.3-.15;
     if(R()<.67)sprig(k,b+.014,l,.047+R()*.084,R()<.38);
     else box(k,b,l,.012+R()*.048,.009,.022,stone,.46);
    }
    if(i%4===1){
     const X=x+s*1.69;
     post(X,b+.172,f,.058,.786,timber);
     for(let band=0;band<4;band++)post(X,b+.796+.032*band,f,.077,.026,pigment,[.43,.31,.163]);
     post(X,b+.26,f,.069,.085,pigment,bronze);
     post(X,b+.941,f,.084,.07,pigment,bronze,.037);
     if(i<n-4)cord([X,b+.834,f],[X,b+.834+rise*4,f-4*depth],.091,.028,deck);
    }
   }

  }
 }
 stair(.66,-.19,2.25,20,.181,.39);
 stair(.66,3.44,-8.2,17,.19,.4);
 function lamp(x,y,z,s){
  const X=x+s*.4;
  box(x,y-.24,z,.092,.61,.166,deck);
  cord([x,y,z],[X,y,z],0,.033,timber);
  cord([x,y-.38,z],[X,y,z],0,.023,timber);
  post(X,y-.224,z,.017,.225,pigment,bronze);
  post(X,y-.412,z,.189,.187,pigment,bronze,.041,8);
  patch(16,9,(u,v)=>{
   const a=2*PI*u,r=.126+.014*sin(v*PI);
   return [X+r*sin(a),y-.746+.334*v,z+r*cos(a),u,v,.4+.93*sin(v*PI)*(.7+.29*cos(4*a))];
  },pigment,flame);
  for(const h of [.428,.709,.756])post(X,y-h,z,.155,.022,pigment,bronze,.15,16);
  for(let j=0;j<8;j++){
   const a=PI*j/4;
   cord([X+.145*sin(a),y-.425,z+.145*cos(a)],[X+.145*sin(a+.785),y-.70,z+.145*cos(a+.785)],0,.006,pigment,bronze);
  }
  post(X,y-.805,z,.082,.103,pigment,bronze,.187,8);
  post(X,y-.846,z,.035,.072,pigment,dark,.069);
  for(let i=0;i<8;i++)post(X+.142*sin(i*PI/4),y-.731,z+.142*cos(i*PI/4),.013,.331,pigment,dark);
 }
 lamp(-.972,4.42,-2.3,1);lamp(2.3,5.01,-4.62,-1);
 lamp(-1.114,6.28,-9.29,1);lamp(2.948,6.68,-10.97,-1);
 for(const s of [-1,1]){
  const x=.66+s*1.81;
  for(let i=0;i<10;i++)box(x,6.39+.36*i,-15.16,.61+R()*.046,.351,.413,stone,.81+.24*R());
  lamp(.66+s*1.62,9.43,-14.966,-s*.49);
 }
 // Brass studs and dressed stone over the lintel.
 for(let i=0;i<13;i++)box(.66+(i-6)*.326,10.031,-15.11,.316,.378,.416,stone,.83+.25*R());
 box(.66,10.417,-15.04,4.41,.174,.5,stone);
}
