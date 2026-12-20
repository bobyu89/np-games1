import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createRequire} from 'node:module'
const {chromium}=createRequire(new URL('../../../app/package.json',import.meta.url))('playwright')
const b=await chromium.launch({executablePath:'/usr/bin/chromium'})
try{
const p=await b.newPage()
const files=['sea','ship'].map(name=>'data:image/webp;base64,'+readFileSync(name+'.webp').toString('base64'))
await p.evaluate(async urls=>{
 const [sea,ship]=await Promise.all(urls.map(async url=>{let i=new Image;i.src=url;await i.decode();return i}))
 const canvas=document.createElement('canvas');canvas.width=684;canvas.height=768
 const g=canvas.getContext('2d'),{sin,cos,PI}=Math
 const rand=i=>Math.abs(sin(i*87.21)*455.37)%1
 window.frame=t=>{
  const u=t/4.5,x=144+327*u,y=612-115*u+5*sin(4.3*t)+2*sin(7*t),w=395-139*u,h=w*ship.height/ship.width
  g.globalAlpha=1
  g.drawImage(sea,-26*u,-14*u,714,802)
  // Wind-driven wave crests become broader and faster towards the camera.
  for(let j=0;j<84;j++){
   const z=(j+1)/84,base=425+347*z*z-14*u+sin(2*t+17*j)*z*4
   g.lineWidth=.5+z*1.7
   for(let k=0;k<15;k++){
    const f=j*15+k,q=rand(f+23)
    const start=(rand(f)*780+800-t*(12+z*37))%780-50
    const sy=base+q*8+z*3*sin(t*3+q*51)
    g.strokeStyle=start<162?'#ffe488':q>.43?'#b8f8ee':'#032632'
    g.globalAlpha=(.12+.26*z)*(.6+.4*sin(3*t+f))
    g.beginPath();g.moveTo(start,sy);g.quadraticCurveTo(start+z*24,sy-z*6,start+z*46,sy+z);g.stroke()
   }
  }
  for(let i=1;i<640;i++){
   const a=rand(i),b=rand(i+733)
   g.fillStyle=a<.25?'#ffdd88':'#c2ece4'
   g.globalAlpha=(.16+.16*sin(4*t+i))*b
   g.fillRect(a*684+14*sin(t*2+i),426+342*b+4*b*cos(t*4+i),3+20*b,1+2*b)
  }
  g.globalAlpha=.83
  for(let i=0;i<6;i++){
   let bx=510-t*88+i*31,by=140+24*sin(i*3.2+t)+i*9,k=9*sin(t*10+i)
   g.strokeStyle='#39262a';g.lineWidth=2
   g.beginPath();g.moveTo(bx-13,by+k);g.quadraticCurveTo(bx-5,by+k-3,bx,by);g.quadraticCurveTo(bx+5,by+k-3,bx+13,by+k);g.stroke()
  }
  // Broken reflections underneath the hull.
  for(let i=0;i<110;i++){
   const a=i/110
   g.globalAlpha=(1-a)*.28
   g.fillStyle=i%3?'#522c23':'#ffe3a2'
   g.beginPath();g.ellipse(x+(rand(i)-.56)*w*.68,y-h*.076+a*148+sin(i+t*4)*5,8+rand(i+1)*21,1.6,-.08,0,PI*2);g.fill()
  }
  g.save();g.translate(x,y);g.rotate(.035*sin(4.3*t-.65)+.009*cos(7*t)+.013*sin(1.8*t))
  g.fillStyle='#092529';g.globalAlpha=.55
  g.beginPath();g.ellipse(0,-.115*h,.395*w,.045*h,-.12,0,PI*2);g.fill()
  // Draw the hull and rigging below a separately animated pennant.
  g.save();g.translate(-w/2,-h);g.scale(w/380,h/255)
  g.beginPath();g.rect(0,0,380,255);g.rect(222,0,110,26);g.clip('evenodd')
  g.globalAlpha=1;g.drawImage(ship,0,0,380,255)
  g.restore()
  g.save();g.translate(-w/2,-h);g.scale(w/380,h/255)
  g.globalAlpha=1
  const gust=.5+.5*sin(3*t)
  const hem=(j,f)=>[217+j,8+.09*j+(2+gust*5)*Math.sqrt(j/104)*sin(j*.12-8*t)+f*(14-j*.105)]
  for(let j=0;j<104;j++){
   const a=hem(j,-.5),b=hem(j+1,-.5),c=hem(j+1,.5),d=hem(j,.5)
   g.fillStyle='hsl(12 77% '+(37+10*sin(j*.12-8*t)+3*sin(j*.2-6*t))+'%)'
   g.beginPath();g.moveTo(...a);g.lineTo(b[0]+.6,b[1]);g.lineTo(c[0]+.6,c[1]);g.lineTo(...d);g.fill()
  }
  // Sunlight across curved canvas and the moving shadow of its lower edge.
  g.beginPath();g.moveTo(117,27);g.lineTo(343,44);g.quadraticCurveTo(339,110,298,151)
  g.bezierCurveTo(267,121,188,118,117,132);g.quadraticCurveTo(146,74,117,27);g.clip()
  for(let j=0;j<5;j++){
   const x=110+j*52+gust*12
   const fold=g.createLinearGradient(x-24,0,x+24,0)
   fold.addColorStop(0,'#80461800');fold.addColorStop(.36,'#9c541938')
   fold.addColorStop(.65,'#fffbe457');fold.addColorStop(1,'#fffbe400')
   g.fillStyle=fold;g.fillRect(x-24,15,48,150)
  }
  g.restore()
  for(let j=1;j<64;j++){
   const a=(rand(j)+t*1.6)%1,b=rand(j+181)
   g.globalAlpha=.83*(1-a)*(.5+.5*gust)
   g.fillStyle='#fffce4';g.beginPath()
   g.arc(w*(.4-a*(.12+.13*b)),h*(-.235+.115*a-.42*b*a*(1-a)),.55+b,0,PI*2);g.fill()
  }
  for(let i=1;i<950;i++){
   const a=(rand(i)+t*.48)%1,b=rand(i+1000),front=i%4===0
   g.globalAlpha=(1-a)*(.3+.55*b)*Math.min(1,a*16)
   g.fillStyle=i%3?'#fff4d0':'#9ae5df'
   const dx=front?.407-a*.25:-.26-a*.84
   const dy=front?-.24+a*.13-.058*sin(a*PI)*b:-.068+a*(.28*b-.036)
   g.beginPath();g.ellipse(dx*w,dy*h+sin(i*6+t*8)*6,1+6*b,.7+2*b,-.17,0,2*PI);g.fill()
  }
  // A thin ribbon of moving water hides the lower edge of the keel.
  for(let i=0;i<280;i++){
   const d=rand(i),a=sin(4*t+27*d)
   g.globalAlpha=.28+.22*a
   g.fillStyle=i%3?'#fff9db':'#27656c'
   g.beginPath();g.ellipse(w*(d*.71-.327),h*(-.054-.175*d*d)+a*3+rand(i+8)*6,3+5*rand(i+65),1.4,-d*.31,0,2*PI);g.fill()
  }
  g.restore()
  return canvas.toDataURL('image/jpeg',.96).split(',')[1]
 }
},files)
mkdirSync('/tmp/sail',{recursive:true})
for(let i=0;i<270;i++)writeFileSync('/tmp/sail/'+String(i).padStart(3,'0')+'.jpg',Buffer.from(await p.evaluate(i=>window.frame(i/60),i),'base64'))
}finally{await b.close()}
