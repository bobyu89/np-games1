import opening from './chapter.json';
import ink from './chapter-ink.json';
const {PI,sin,cos,min,max}=Math,unit=x=>min(1,max(0,x)),ease=x=>unit(x)**2*(3-2*unit(x));
const brown='#47241a', rust='#973219',blue='#12373a';
const dict=new Map();
function line(g,str,x,y,size,progress=1,color=brown,gap=1.02){
 let tip;
 g.fillStyle=color;
 [...str].forEach((ch,i)=>{
  let f=unit(progress*str.length-i);if(!f||ch==='　')return;
  const X=x+i*size*gap,Y=y+sin(i*31)*.8,data=ink.data[ch];
  g.save();g.translate(X,Y);
  if(!data){
   g.font=size+'px DFKai-SB,serif';g.fillText(ch,0,size*.83);tip=[X+size*.54,Y+size*.68];
  }else{
   if(!dict.has(ch))dict.set(ch,data.strokes.map(s=>new Path2D(s)));
   g.scale(size/1024,-size/1024);g.translate(0,-900);
   const count=f*data.strokes.length;
   dict.get(ch).forEach((path,k)=>{
    if(k>=count)return;
    if(k+1<=count){g.fill(path);return}
    const pts=data.medians[k],stop=(count-k)*(pts.length-1);
    g.save();g.clip(path);g.strokeStyle=color;g.lineWidth=156;g.lineJoin='round';g.lineCap='round';
    g.beginPath();g.moveTo(...pts[0]);
    for(let j=1;j<pts.length&&j-1<stop;j++){
     const a=pts[j-1],b=pts[j],v=min(1,stop-j+1),u=a[0]+v*(b[0]-a[0]),w=a[1]+v*(b[1]-a[1]);
     g.lineTo(u,w);tip=[X+size*u/1024,Y+size*(900-w)/1024];
    }
    g.stroke();g.restore();
   });
  }
  g.restore();
 });
 return tip;
}
function make(w,h){
 const c=document.createElement('canvas');c.width=w*1.5;c.height=h*1.5;
 const g=c.getContext('2d');g.scale(1.5,1.5);return g;
}
function rule(g,x,y,w){
 g.save();g.translate(x,y);g.strokeStyle='#996333';g.fillStyle=rust;
 for(let s of [-1,1]){
  g.beginPath();g.moveTo(w*.5+17*s,0);g.lineTo(w*.5+(w*.5-6)*s,0);g.stroke();
 }
 g.translate(w/2,0);g.rotate(PI/4);g.fillRect(-4,-4,8,8);g.strokeRect(-7,-7,14,14);g.restore();
}
function compass(g,x,y,r){
 g.save();g.translate(x,y);g.strokeStyle='#84512b';
 for(let R of [r,.91*r,.7*r,.36*r]){g.beginPath();g.arc(0,0,R,0,2*PI);g.stroke()}
 for(let i=0;i<48;i++){
  g.rotate(PI/24);g.fillStyle=brown;g.fillRect(0,-r,r*.009,i%3?r*.04:r*.1);
  if(i%6===0){
   g.beginPath();g.moveTo(0,0);g.lineTo(0,-r*(i%12?.6:1.08));g.lineTo(r*.115,-r*.115);g.fillStyle=i%12?rust:blue;g.fill();
   g.lineTo(0,0);g.lineTo(-r*.115,-r*.115);g.lineTo(0,-r*(i%12?.6:1.08));g.stroke();
  }
 }
 g.restore();
}
// A tiny colophon engraved beneath the compass on the tall leaf.
function galleon(g,x,y){
 g.save();g.translate(x,y);g.lineWidth=1.6;g.lineCap='round';g.strokeStyle='#815130';
 g.fillStyle='#69462a';g.fill(new Path2D('M-35 -8Q-9 -1 37 -11L24 1H-24Z'));
 g.stroke(new Path2D('M0 -9V-60L13 -57 0 -54M-5 -45Q-8 -27 -32 -16M5 -42Q10 -23 30 -17'));
 g.fillStyle='#8b4025';g.fill(new Path2D('M-5 -46Q-8 -27 -29 -13L-5 -12Q-1 -26 -5 -46M5 -44Q10 -20 27 -15L5 -12Z'));
 for(let i=0;i<3;i++){
  const w=[102,68,39][i],s=6+7*i;
  g.beginPath();g.moveTo(-w,s);
  for(let j=-w;j<=w-6;j+=6)g.lineTo(j+6,s+1.5*sin(j*.175+i));
  g.stroke();
 }
 g.restore();
}
function quill(g,x,y,t,lift,angle){
 g.save();g.translate(x,y);g.rotate(angle+.033*sin(t*16)+.13*lift);g.scale(1,-1);
 g.shadowColor='#2b11097a';g.shadowOffsetY=8+lift*19;g.shadowOffsetX=3+lift*6;g.shadowBlur=6+lift*9;
 for(let s of [-1,1]){
  g.beginPath();g.moveTo(45,1);g.bezierCurveTo(70,s*24,124,19+s*31,189,38);g.quadraticCurveTo(126,5,45,1);
  const colour=g.createLinearGradient(45,0,191,28);
  colour.addColorStop(0,s<0?'#254139':'#74805c');
  colour.addColorStop(.27,s<0?'#183f44':'#367267');
  colour.addColorStop(.77,s<0?'#0d363d':'#295451');
  colour.addColorStop(1,s<0?'#916932':'#c3995a');
  g.fillStyle=colour;g.fill();g.shadowColor='transparent';
  for(let i=0;i<58;i++){
   const u=i/58,X=45+u*141,Y=36*u*u;
   g.strokeStyle=i%6?'#f4d08e54':'#452e1e88';g.lineWidth=i%7?.68:1.4;
   g.beginPath();g.moveTo(X,Y);g.quadraticCurveTo(X+9,Y+s*8,X+sin(u*PI)*18,Y+s*(sin(PI*u)**.65)*18+u*6);g.stroke();
  }
 }
 g.lineWidth=2;g.strokeStyle='#eebe6a';g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(102,-6,188,38);g.stroke();
 g.fillStyle='#91501a';g.beginPath();g.moveTo(0,0);g.lineTo(11,-4);g.lineTo(23,0);g.lineTo(12,4);g.closePath();g.fill();
 const nib=g.createLinearGradient(0,-4,0,4);
 nib.addColorStop(0,'#6f3c22');nib.addColorStop(.47,'#fff1a4');nib.addColorStop(1,'#794415');
 g.fillStyle=nib;g.fillRect(16,-3.5,24,7);
 g.fillStyle='#3f2f26';
 for(const x of [18,20,34,36])g.fillRect(x,-3.7,1.6,7.4);
 g.fillRect(0,-.58,8,1.16);g.beginPath();g.arc(8,0,1.45,0,2*PI);g.fill();
 g.restore();
}
// Sample the source in design coordinates. The desktop and the pocket
// edition ship different pixel densities, including rounded scan lines.
function paperSample(g,plate,mobile,x,y,w,h,dw,dh){
 const u=plate.naturalWidth/(mobile?941:1672),v=plate.naturalHeight/(mobile?1672:941);
 g.drawImage(plate,x*u,y*v,w*u,h*v,0,0,dw,dh);
}
// A turned leaf is a flexible page of parchment, independent of the artwork below it.
// Coordinates measured on the two paintings. Carry the page from its outer
// right edge to the opposite leaf while keeping both ends of the binding fixed.
function leaf(plate,mobile){
 // Set the portrait page in its own proportions. Use the same paper at
 // the margins, extending only unprinted fibres in the centre.
 const h=mobile?1106:758,g=make(620,h);
 if(plate.naturalWidth){
   if(mobile){
    paperSample(g,plate,true,55,57,830,836,620,h);
    g.save();
    const mask=g.createLinearGradient(0,0,0,270);
    mask.addColorStop(0,'#000');mask.addColorStop(.65,'#000');mask.addColorStop(1,'#0000');
    const edge=make(620,270);
    paperSample(edge,plate,true,55,57,830,362,620,270);
    edge.globalCompositeOperation='destination-in';edge.fillStyle=mask;edge.fillRect(0,0,620,270);
    g.drawImage(edge.canvas,0,0,620,270);g.restore();
   }else paperSample(g,plate,false,246,100,557,632,620,h);
 }else{g.fillStyle='#f6dfac';g.fillRect(0,0,620,h)}
 const back=make(620,h);
 back.drawImage(g.canvas,0,0,620,h);
 compass(g,310,mobile?605:441,mobile?156:137);
 line(g,'歸航記',151,mobile?201:128,96,1,blue,1.2);
 rule(g,90,mobile?335:239,440);
 if(mobile)galleon(g,310,923);
 // A trace of the ink shows through as the leaf turns.
 back.save();back.globalAlpha=.061;back.globalCompositeOperation='multiply';
 back.drawImage(g.canvas,0,0,620,h);back.restore();
 return [g.canvas,back.canvas];
}
function turn(g,pages,t,mobile){
 const a=ease((t-.12)/1.78);
 if(a>=1)return;
 const at=u=>{
   const angle=PI*a+sin(PI*a)*(.44*u-.18);
   const lift=sin(angle)*u, q=u*cos(angle), curl=sin(a*PI)*sin(u*PI);
   const right=q>=0;
   if(mobile)return [40+858*q,59-110*lift-43*curl,38+865*q,1596+102*lift];
   return [833+q*(right?573:547),92-(right?22:34)*Math.sqrt(abs(q))-93*lift-51*curl,
           806+q*(right?728:635),840-(right?21:27)*abs(q)+100*lift+35*curl];
 };
 g.save();
 const pos=at(1),start=at(0);
 g.shadowBlur=35*sin(PI*a);g.shadowColor='#280901a8';
 g.fillStyle='rgba(39,17,3,'+sin(PI*a)*.49+')';
 g.beginPath();g.moveTo(start[0],start[1]);g.lineTo(pos[0]+50*sin(PI*a),pos[1]);g.lineTo(pos[2]+60*sin(PI*a),pos[3]);g.lineTo(start[2],start[3]);g.fill();
 g.shadowColor='transparent';
 const n=178;
 for(let i=0;i<n;i++){
   const u=i/n,[x,y,X,Y]=at(u),[x1,,X1]=at((i+1)/n);
   const w=(x1-x+X1-X)/2;
   if(abs(w)<.05)continue;
   const img=pages[w<0?1:0];
   g.save();g.globalAlpha=1-ease((a-.88)/.12);
   g.setTransform(w+Math.sign(w)*.7,0,X-x,Y-y,x,y);
   g.drawImage(img,u*img.width,0,img.width/n,img.height,0,0,1,1);
   g.fillStyle='rgba(69,27,4,'+(.17*(1-u)**5+sin(a*PI)*(.19+.14*cos(6*u+3*a)))+')';
   g.fillRect(0,0,1,1);g.restore();
 }
 g.restore();
}
const abs=Math.abs;
function illuminate(g,x,y,r,amount){
 const gradient=g.createRadialGradient(x,y,0,x,y,r);
 gradient.addColorStop(0,'#fff9bb');gradient.addColorStop(.33,'#ffaf3a8a');gradient.addColorStop(1,'#e3540400');
 g.save();g.globalCompositeOperation='screen';g.globalAlpha=unit(amount);g.fillStyle=gradient;g.fillRect(x-r,y-r,2*r,2*r);g.restore();
}
function lighthouse(g,t){
 const a=ease((t-2.1)/.82)*(1-ease((t-10.8)/.68));
 if(a<=0)return;
 g.save();g.globalAlpha=a;g.translate(1293,239);
 g.rotate(.04+.052*sin(t*.91));
 const gradient=g.createLinearGradient(0,0,-339,0);gradient.addColorStop(0,'#fff9bd');gradient.addColorStop(.55,'#ffb54a66');gradient.addColorStop(1,'#ffc86f00');
 g.beginPath();g.moveTo(0,3);g.lineTo(-339,42);g.lineTo(-339,-37);g.lineTo(0,-4);g.fillStyle=gradient;g.fill();
 g.fillStyle='#fffccd';g.fillRect(-9,-5,18,9);g.restore();
 illuminate(g,1293,239,48,a);
}
// Follow the same clock as the text, revealing the tower first and the water last.
function wash(g,plate,t,mobile,finish){
 const f=unit((t-1.85)/(finish-1.85));
 if(f>=1)return;
 const [x,y,w,h]=mobile?[48,898,843,657]:[834,111,659,684];
 g.save();
 g.translate(x,y);g.scale(w/659,h/684);
 g.beginPath();
 if(mobile){g.moveTo(2,112);g.quadraticCurveTo(5,0,160,12);g.lineTo(534,17);g.quadraticCurveTo(651,30,658,193);g.lineTo(660,561);g.lineTo(518,681);g.lineTo(98,679);g.lineTo(0,591)}
 else{g.moveTo(0,135);g.lineTo(58,42);g.lineTo(172,4);g.lineTo(548,3);g.lineTo(603,55);g.lineTo(659,579);g.lineTo(467,680);g.lineTo(42,662);g.lineTo(0,558)}
 g.closePath();g.clip();
 // Lay down overlapping washes back and forth. At the end of a stroke
 // the leading edge of the brush becomes the starting edge of the next.
 const passes=f*26,row=Math.floor(passes),lead=passes-row;
 const reach=row*35.25-54;
 g.beginPath();g.moveTo(-5,710);g.lineTo(-5,reach-150);
 for(let i=0;i<=135;i++){
   const s=i*5;
   const distance=row%2?1-s/670:s/670;
   const marks=ease((lead*1.22-distance)/.22);
   const bristle=sin(i*2.5)*4+sin(i*.24)*9+sin(i*7)*4+sin(i*.48+row*.75)*3;
   g.lineTo(s,reach+marks*35.25-abs(s-448)*.34+bristle);
 }
 g.lineTo(670,710);g.closePath();g.clip();
 g.globalAlpha=1-ease((f-.9)/.1);
 if(mobile)paperSample(g,plate,true,75,202,786,632,662,695);
 else paperSample(g,plate,false,320,237,410,452,662,695);
 g.restore();
}
function reflections(g,mobile,t,finish){
 if(t<finish-3.5)return;
 g.save();
 const illumination=ease((t-finish+3.5)/3);
 const sources=mobile?[[280,1370,70],[379,1367,65],[616,1358,139]]:[[948,551,50],[1011,540,64],[1278,516,120]];
 for(const [index,[x,y,extent]] of sources.entries()){
  for(let i=0;i<16;i++){
   const phase=i*2.71+t*2.43+index;
   const dx=x+sin(phase)*11+sin(i*13)*18;
   const dy=y+i*extent/16+sin(phase*.81)*3.2;
   g.globalAlpha=illumination*(.37+.31*sin(phase));
   g.fillStyle=i%2?'#ffdea3':'#ffffc6';g.beginPath();
   g.ellipse(dx,dy,9+4*sin(phase*.58),1.5,-.065*cos(phase),0,2*PI);g.fill();
  }
 }
 g.restore();
}
function impressions(g,mobile,t){
 // Warm dust caught just above the page, outside the column of text.
 g.save();
 for(let i=0;i<25;i++){
  const progress=(i*.376+t*.052)%1;
  const x=(mobile?(i%2?44:893):(i%2?195:1507))+43*cos(22*i+3.8*progress);
  const y=(1-progress)*(mobile?1654:901);
  g.fillStyle=i%2?'#fce7a5':'#fff8c8';
  g.globalAlpha=Math.sin(PI*progress)*(.29+.22*sin(t*1.5+i));
  g.beginPath();g.arc(x,y,1.7+.39*(i%5),0,PI*2);g.fill();
 }
 g.restore();
}
// Keep the binding, corner prints and desk fixed between chapters. The painter
// works on a fresh patch of the same paper. Ripples of ink reach the boat last.
function islandLeaf(plate,mobile,view){
 const width=mobile?941:1672,height=mobile?1672:941;
 const paper=make(width,height);
 // Both the original painting and the swatch share the design space of the book.
 // make() already scales its backing store, so never draw in device pixels here.
 paper.drawImage(plate,0,0,width,height);
 const path=mobile?'M48 926 Q265 878 665 884 Q856 890 894 970 L903 1440 Q877 1520 789 1543 L216 1568 94 1510 42 1437Z':
  'M838 298 Q838 164 1010 126 L1278 99 1399 130 1435 176 1499 656 1401 739 1288 792 901 764 837 641Z';
 const xy=mobile?[47,889,852,670]:[836,105,662,678];
 paper.save();paper.clip(new Path2D(path));
 paper.translate(xy[0]-15,xy[1]-15);
 if(mobile)paperSample(paper,plate,true,88,249,741,592,895,727);
 else paperSample(paper,plate,false,307,208,426,498,712,733);
 paper.restore();
 const [x,y,w,h]=mobile?[102,868,735,674]:[842,114,642,654];
 return (g,t,finish)=>{
   g.drawImage(paper.canvas,0,0,width,height);
   if(!view.naturalWidth)return;
   const u=unit((t-1.9)/(finish-1.9));
   if(!u)return;
   g.save();g.translate(x,y);g.scale(w/650,h/650);
   const sweep=u*22,row=Math.floor(sweep),trail=sweep-row;
   if(u<1){
    g.beginPath();g.moveTo(0,0);g.lineTo(650,0);
    for(let i=130;i>=0;i--){
     const a=i*5,b=row%2?1-a/650:a/650;
     const reach=35.5*(row+ease((trail*1.18-b)/.18))-12;
     g.lineTo(a,reach-abs(a-358)*.19+sin(i*.29)*6+sin(i*13)*3+4*sin(i*.88+row*.59));
    }
    g.closePath();g.clip();
   }
   g.drawImage(view,0,0,650,650);
   if(t>finish-1){
    g.globalAlpha=ease((t-finish+1)*.8);
    for(let i=0;i<10;i++){
     const a=i*1.37+t*2.1;
     g.fillStyle='#fff8bb';g.beginPath();
     g.ellipse(382+19*i,400+27*sin(i*77),3.5+2.7*cos(a),1,-.05,0,2*PI);g.fill();
    }
   }
   g.restore();
 };
}
/** @param {HTMLImageElement|null} [view] */
export function drawBook(canvas,wide,tall,story=opening,view=null){
 const g=canvas.getContext('2d'),layer=document.createElement('canvas'),b=layer.getContext('2d');
 let pen=null,last=0,mode,pages,island;
 return function frame(t){
  let w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
  const d=min(2,devicePixelRatio||1,1880/max(w,h));w=Math.round(w*d);h=Math.round(h*d);
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  const mobile=w/h<1.05,plate=mobile?tall:wide;
  if(mobile!==mode||!pages){
   mode=mobile;pen=null;layer.width=mobile?941:1672;layer.height=mobile?1672:941;
   if(plate.naturalWidth){pages=leaf(plate,mobile);island=view?islandLeaf(plate,mobile,view):null}
  }
  const finish=5.14+story.lines.join('').length*.199;
  if(island)island(b,t,finish);
  else if(plate.naturalWidth){
   b.drawImage(plate,0,0,layer.width,layer.height);
   b.save();if(mobile)b.translate(-647,783);
   lighthouse(b,t);b.restore();reflections(b,mobile,t,finish);wash(b,plate,t,mobile,finish);
  }else{b.fillStyle='#f5dfae';b.fillRect(0,0,layer.width,layer.height)}
  if(!mobile)illuminate(b,89,152,290,.23+.05*sin(t*6.2)+.03*sin(t*16));
  let tip,lift=0;
  const write=(str,x,y,size,start,len,c,sp)=>{
   const f=unit((t-start)/len),p=line(b,str,x,y,size,f,c,sp);
   if(f>0&&f<1&&p)tip=p;
  };
  write(story.chapter,mobile?313:409,mobile?124:142,mobile?38:34,1.92,1.48,rust,1.24);
  write(story.title,mobile?240:352,mobile?198:199,mobile?104:84,3.4,1.74,blue,1.14);
  if(mobile)rule(b,171,345,599);else rule(b,322,312,433);
  let a=5.14;
  for(let i=0;i<story.lines.length;i++){
   const str=story.lines[i],len=str.length*.199;
   const x=mobile?109:281-i*3.5,y=mobile?395+i*92:356+i*69,size=mobile?50:37.4;
   const carried=i<story.lines.length-1?.31:0;
   write(str,x,y,size,a,len-carried,i===4?rust:brown,1.025);
   if(carried&&t>=a+len-carried&&t<a+len){
    const u=ease((t-(a+len-carried))/carried);
    lift=sin(PI*u);
    tip=[x+size*((str.length*1.025-.35)*(1-u)+.48*u),y+.55*size+(mobile?92:69)*u-lift*71];
   }
   a+=len;
  }
  if(t>finish){
   b.save();const stamp=ease((t-finish-.11)/.23);
   b.globalAlpha=stamp;b.translate(mobile?757:669,mobile?777:678);b.rotate(-.09);
   b.translate(26,38);b.scale(1.23-.23*stamp,1.23-.23*stamp);b.translate(-26,-38);
   b.strokeStyle=rust;b.lineWidth=3;b.strokeRect(0,0,53,76);
   line(b,'歸',8,4,34,1,rust);line(b,'航',8,38,34,1,rust);b.restore();
  }
  if(tip){
   if(!pen||t-last>.2||lift>0)pen=tip;
   const dist=Math.hypot(tip[0]-pen[0],tip[1]-pen[1]);
   pen=tip.map((p,j)=>pen[j]+(p-pen[j])*(dist<48?1:1-Math.exp(-max(0,t-last)*21)));last=t;
  }
  if(t>1.92&&t<a+.46&&pen){
   const away=ease((t-a)/.45),upper=1-ease((pen[1]-113)/194);
   b.save();b.translate(pen[0]+away*69,pen[1]-away*82);
   const scale=(1.42+.16*lift)*(1-upper*.25);
   b.scale(scale,scale);b.globalAlpha=unit((a+.46-t)*3);
   quill(b,0,0,t,lift+away,-.98+upper*.59);b.restore();
  }
  if(pages)turn(b,pages,t,mobile);
  impressions(b,mobile,t);
  g.clearRect(0,0,w,h);
  const z=mobile?min(w/916,h/1630):min(w/1370,h/885);
  g.drawImage(layer,(w-layer.width*z)/2,(h-layer.height*z)/2,layer.width*z,layer.height*z);
 };
}