// Turned ceramics, fruit baskets and posed inhabitants. The same mesh pass
// provides contact shadows and true reflections from the moving viewpoint.
export function morning({pose,box,cord,patch,post,pigment,deck,timber,rope,canvas}){
 const {sin,cos,PI}=Math;
 const skin=[.54,.269,.127],hair=[.065,.029,.018],cream=[.93,.807,.586],ochre=[.764,.396,.115],ink=[.036,.084,.148],aqua=[.048,.27,.294],clay=[.54,.164,.056],wine=[.34,.038,.046],linen=[.94,.91,.783];
 const tint=(c,n)=>c.map(x=>x*n);
 let seed=732;
 const R=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function form(P,rows,color,n=13,folds=0){
  patch(n,rows.length-1,(u,v,i,j)=>{
   const [y,w,d=w,x=0,z=0]=rows[j],a=u*PI*2,f=1+folds*cos(7*a+.74*v);
   return [...P(x+w*f*sin(a),y,z+d*f*cos(a)),u,v,(.795+.25*cos(a+.62))*(1+folds*2.6*sin(7*a+.74*v))];
  },pigment,color);
 }
 const frame=(x,y,z,yaw=0,k=1)=>(u,v,w)=>[x+k*(u*cos(yaw)+w*sin(yaw)),y+v*k,z+k*(w*cos(yaw)-u*sin(yaw))];
 function ball(P,x,y,z,w,h,d,c){
  form(P,Array.from({length:8},(_,i)=>{const a=PI*i/7;return [y-h*cos(a),w*sin(a),d*sin(a),x,z]}),c,12);
 }
 function urn(x,y,z,r,c){
  const p=frame(x,y,z,0,r);
  form(p,[[0,.39],[.16,.43],[.74,.83],[1.21,.91],[1.53,.78],[1.93,.34],[2.25,.34],[2.29,.45],[2.36,.46],[2.4,.29]],c);
  form(p,[[2.37,.29],[2.375,0]],hair);
  for(const s of [-1,1])patch(9,6,(u,v)=>[...p(s*(.28+.49*sin(u*2.58)+.087*cos(v*2*PI)),2.22-.83*u,.083*sin(v*2*PI)),u,v,.83+.21*sin(v*PI*2)],pigment,c);
  for(const [h,r] of [[1.26,.902],[1.37,.856],[2.14,.352]])form(p,[[h,r],[h+.045,r-.009]],cream);
 }
 function basket(x,y,z,r,color){
  const p=frame(x,y,z,0,r);
  form(p,[[0,.65],[.77,1],[.85,1.02],[.88,.95],[.7,.8],[.65,0]],ochre,32,.024);
  for(let j=0;j<7;j++)form(p,[[.12*j,.673+j*.052],[.12*j+.036,.688+j*.052]],tint(ochre,.47));
  if(color)for(let i=0;i<25;i++){
   const a=i*2.4,l=Math.sqrt(i/25);
   ball(p,.8*l*sin(a),1.35-.49*l+.11*R(),.8*l*cos(a),.185,.18,.18,tint(color,.68+.52*R()));
  }
 }
 let actor=0;
 function person(x,y,z,yaw,k,shirt,cloth,hat,style=0){
  pose(y,++actor);
  const p=frame(x,y,z,yaw,k);
  const lean=style===2?.255:.041;
  const robe=style===1||style===3;
  const face=tint(skin,.89+.28*R());
  function limb(a,b,r,t,c){
   const A=p(...a),B=p(...b),axis=B.map((v,i)=>v-A[i]),len=Math.hypot(...axis),ang=Math.atan2(axis[0],axis[2]);
   const e=[cos(ang),0,-sin(ang)],f=[-sin(ang)*axis[1]/len,Math.hypot(axis[0],axis[2])/len,-cos(ang)*axis[1]/len];
   patch(9,3,(u,v)=>{
    const a=u*PI*2,R=k*(r*(1-v)+t*v+.011*sin(v*PI));
    return [...A.map((q,i)=>q+axis[i]*v+R*(e[i]*cos(a)+f[i]*sin(a))),u,v,.76+.31*cos(a)];
   },pigment,c);
  }
  for(const s of [-1,1]){
   const a=s*.133,b=s*.104;
   ball(p,a,.062,b+.052,.076,.059,.153,hair);
   limb([a,.067,b],[a,.5,b+.042],.057,.081,face);
   limb([a,.333,b],[a*.57,.939,0],.081,.125,cloth);
   limb([a,.313,b],[a,.421,b],.095,.098,tint(cloth,1.17));
  }
  if(robe)form(p,[[.135,.306,.219],[.28,.28,.182],[.78,.217,.163],[1.05,.159,.141]],cloth,24,.084);
  form(p,[[robe?.8:.731,.229,.172],[.91,.212,.157],[1.03,.174,.139],[1.21,.222,.158,0,lean*.51],[1.37,.252,.14,0,lean],[1.432,.162,.098,0,lean],[1.44,.074,.073,0,lean]],shirt,24,.057);
  form(p,[[.956,.194,.155],[1.019,.191,.15]],hair);
  const Z=lean+.037;
  form(p,[[1.392,.074,.074,0,Z],[1.565,.064,.066,0,Z]],face);
  ball(p,0,1.603,Z,.115,.154,.128,face);
  ball(p,0,1.587,Z+.121,.024,.035,.037,face);
  for(const s of [-1,1])ball(p,s*.047,1.627,Z+.116,.017,.009,.009,hair);
  ball(p,0,1.693,Z-.035,.135,.103,.144,hair);
  ball(p,0,1.594,Z-.089,.128,.116,.081,hair);
  if(robe){
   ball(p,0,1.696,Z-.135,.079,.085,.078,hair);
   limb([-.172,1.417,lean+.043],[.128,1.031,.139],.05,.041,cloth);
  }
  if(hat){
   form(p,[[1.668,.06,.06,0,Z],[1.695,.262,.25,0,Z],[1.711,.25,.25,0,Z],[1.74,.147,.141,0,Z],[1.84,.11,.113,0,Z],[1.846,0,0,0,Z]],hat,22);
   form(p,[[1.73,.156,.147,0,Z],[1.774,.144,.141,0,Z]],hair);
  }
  for(const s of [-1,1]){
   const elbow=[s*.293,1.091,lean+.103];
   const hand=style===2?[s*.184,.929,.498]:style===3?[s*.131,1.021,.285]:style===4&&s===1?[s*.365,1.49,.355]:[s*.227,.838,.143];
   limb([s*.182,1.351,lean],elbow,.091,.069,shirt);
   limb(elbow,hand,.057,.039,face);
   ball(p,...hand,.049,.073,.053,face);
  }
  if(style===3)basket(...p(0,.929,.367),.215*k,[.86,.209,.019]);
  pose(null,0);
 }
 function counter(x,y,z){
  box(x,y+.718,z,2.29,.117,.773,deck,1.43);
  for(const s of [-1,1])for(const t of [-1,1])post(x+s*.976,y,z+t*.273,.06,.74);
  const drape=(u,v,offset=0)=>[x+(u-.5)*1.38,y+.83-v*(.61+.028*sin(u*16)),z+.41+.039*cos(31*u)+offset,u,v,.72+.22*cos(31*u),.029*v];
  patch(46,8,(u,v)=>drape(u,v),pigment,aqua);
  for(const [h,size] of [[.04,.019],[.764,.019],[.81,.073],[.926,.015]])
   patch(46,1,(u,v)=>drape(u,h+v*size,.005),pigment,cream);
  for(let i=0;i<24;i++){
   const u=(i+.5)/24;
   patch(1,1,(a,b)=>drape(u+.011*(a-.5),.98+b*(.084+.04*sin(i)),.002),pigment,i%2?ochre:cream);
  }
  // Shelves at the back of each stall, with herbs tied in loose bundles.
  for(const side of [-1,1]){
   const X=x+side*1.41;
   box(X,y+1.05,-2.16,.84,.058,.32,deck);
   for(let i=0;i<3;i++)urn(X-.264+i*.264,y+1.114,-2.14,.107+.026*cos(i+side),i%2?clay:aqua);
   cord([X-.41,y+2.48,-2.14],[X+.42,y+2.49,-2.14],.066,.018,deck);
   for(let i=0;i<4;i++){
    const a=X-.31+.193*i,h=y+2.44-.045*sin(i+side);
    post(a,h-.204,-2.14,.016,.224,pigment,ochre);
    for(let l=0;l<5;l++)post(a+.058*cos(l*2),h-.3-.028*sin(i*l),-2.14+.04*sin(l*2),.068,.24,pigment,i%2?[.138,.212,.053]:wine,.011,6);
   }
  }
  for(let i=-1;i<=1;i++)basket(x+.659*i,y+.843,z,.29,[ochre,[.802,.139,.016],[.368,.431,.056]][i+1]);
 }
 function barrel(x,y,z,r){
  const p=frame(x,y,z,0,r);
  form(p,[[0,.78],[.52,.93],[1.24,.991],[1.81,.952],[2.45,.79],[2.45,0]],barkColor,26,.033);
  for(const h of [.18,.56,1.89,2.26]){
   const q=.79+.219*sin(h/2.45*PI);
   form(p,[[h,q],[h+.104,q]],tint(ink,.66));
  }
 }
 const barkColor=[.315,.154,.064];
 // Departure: the porter checks a delivery as we pull away.
 barrel(-16.29,1.117,85.13,.401);barrel(-16.78,1.118,84.21,.35);
 basket(-16.29,2.105,85.13,.31,ochre);
 urn(-15.99,1.115,88,.356,clay);
 person(-16.44,1.119,84.36,-.12,.948,cream,ink,ochre,2);
 person(-17.46,1.119,82.32,1.06,.932,linen,aqua,null,3);
 // The herb seller and the fruit stand under the covered arcade.
 counter(-3.74,3.58,.16);
 person(-3.67,3.58,-.563,.56,.952,linen,ink,null,2);
 person(-2.39,3.58,.081,-1.23,.938,cream,wine,null,3);
 urn(-4.96,3.58,.466,.302,clay);
 counter(-8.89,3.58,.201);
 person(-9.093,3.58,-.366,.371,.98,ochre,ink,null,4);
 person(-7.56,3.58,.14,-1.4,1.022,cream,ink,[.68,.433,.143]);
 person(-13.06,3.58,.241,1.17,.969,linen,aqua,null,1);
 for(let i=0;i<5;i++)urn(-14.81+i*.531,3.58,.316,.191+.145*R(),i%2?clay:ochre);

 person(7.17,5.401,-.218,-1.27,.92,cream,wine,null,1);
 person(6.15,5.401,-.132,1.69,.985,ochre,ink,null,4);
 // Arrival pier: laden barrows and amphorae.
 barrel(3.42,1.12,6.13,.427);barrel(4.42,1.12,6.59,.36);
 basket(3.42,2.17,6.13,.33,ochre);
 person(3.91,1.12,5.218,-.38,1,linen,ink,ochre,2);
 for(let j=0;j<4;j++)urn(5.27+.14*sin(j),1.12,7.85+.71*j,.23+.126*R(),j%2?ochre:clay);
 basket(3.44,1.129,9.57,.47,[.72,.183,.017]);
 for(const x of [3.6,4.63]){
  for(let j=0;j<9;j++){
   const a=j*PI*2/9;
   cord([x,1.55,10.83],[x,1.55+.409*cos(a),10.83+.409*sin(a)],0,.022,timber);
  }
  patch(27,6,(u,v)=>{
   const a=u*PI*2,b=v*PI*2,q=.406+.051*sin(b);
   return [x+.059*cos(b),1.55+q*sin(a),10.83+q*cos(a)];
  },deck);
 }
 box(4.11,1.66,10.83,.93,.16,1.34,deck);
 for(const s of [-1,1])box(4.11+s*.4,1.682,10.35,.087,.084,2.49,deck);
 basket(4.09,1.849,10.86,.435,ochre);
}
