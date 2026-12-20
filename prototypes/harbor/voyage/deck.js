async function openVoyage(){
 const root=document.querySelector('#voyage'), canvas=root.querySelector('canvas')
 const g=canvas.getContext('2d',{alpha:false}),tau=Math.PI*2
 const {sin,cos}=Math
 const images=await Promise.all(['DECK_DATA',moth,cases[0].portrait,cases[0].speaking].map(async src=>{
  const img=new Image();img.src=src;await img.decode();return img
 }))
 const [deck,beast,patient,speech]=images
 const still=matchMedia('(prefers-reduced-motion:reduce)')
 let spot='',until=0,offset=0,aim=0,frame
 function glow(x,y,r,color){
  const gradient=g.createRadialGradient(x,y,0,x,y,r)
  gradient.addColorStop(0,color);gradient.addColorStop(1,'transparent')
  g.fillStyle=gradient;g.fillRect(x-r,y-r,r*2,r*2)
 }
 // The wing roots pivot around the thorax; the body and eye remain stationary.
 function wingPath(side){
  const path=new Path2D()
  if(side===0)path.rect(0,0,350,230)
  else{
   const pts=[[0,55],[120,55],[116,85],[143,80],[154,104],[130,154],[106,230],[0,230]]
   for(const [x,y] of pts)path.lineTo(side<0?x:350-x,y)
   path.closePath()
  }
  return path
 }
 const wings=[wingPath(-1),wingPath(1)]
 const middle=wingPath(0)
 for(const w of wings)middle.addPath(w)
 function draw(t,active=''){
  const f=t*tau,rock=sin(f),light=active==='light',near=active==='wing'
  g.setTransform(.75,0,0,.75,0,0)
  g.drawImage(deck,0,0,1024,1536)
  // A beam passes behind the wings, anchored at the flame on the cliff.
  g.save();g.globalCompositeOperation='screen'
  g.translate(940,432);g.rotate(-.07+.23*sin(f))
  const beam=g.createLinearGradient(0,0,-850,0)
  beam.addColorStop(0,light?'#ffef98dd':'#ffe0848a');beam.addColorStop(1,'#ffe3a000')
  g.fillStyle=beam;g.beginPath();g.moveTo(0,0);g.lineTo(-850,-85);g.lineTo(-850,85);g.fill();g.restore()
  g.save();g.globalCompositeOperation='lighter'
  glow(940,432,(light?170:65)+18*sin(f*3),'#ffb532aa')
  glow(70,405,135+15*sin(f*11)+8*cos(f*17),'#f987235c')
  for(let i=0;i<56;i++){
   const x=95+(i*53)%754+15*sin(f+i),y=771+(i*57)%64
   g.fillStyle='rgba(255,237,159,'+(.21+.21*sin(i+f*4))+')'
   g.fillRect(x,y,6+i%21,2)
  }
  g.restore()
  g.save();g.strokeStyle='#213f40b8';g.lineWidth=3
  for(let i=0;i<5;i++){
   const x=242+i*39+42*sin(f),y=628+i%3*18+14*cos(f+i),v=6*sin(5*f+i)
   g.beginPath();g.moveTo(x-14,y+v);g.quadraticCurveTo(x-5,y-5,x,y+4);g.quadraticCurveTo(x+6,y-4,x+14,y+v);g.stroke()
  }
  g.restore()
  g.save()
  g.translate(511+27*rock+offset*22,409+31*cos(f*2))
  g.rotate(.035*sin(f*2))
  const size=near?1.82:1.59
  g.scale(size,size);g.translate(-175,-115)
  const drawPart=path=>{g.clip(path,'evenodd');g.drawImage(beast,0,0,350,230)}
  g.save();g.beginPath();g.rect(109,70,132,127);g.clip();g.drawImage(beast,0,0,350,230);g.restore()
  for(const side of [-1,1]){
   g.save()
   const pivot=175+side*40
   g.translate(pivot,92);g.rotate(side*(.093*sin(f*6)-.045))
   g.scale(.955+.045*cos(f*6),1);g.translate(-pivot,-92)
   drawPart(wings[side<0?0:1]);g.restore()
  }
  g.save();drawPart(middle);g.restore()
  g.fillStyle='#261b12';g.beginPath();g.arc(182+offset*3+sin(f)*2,78,8,0,tau);g.fill()
  g.fillStyle='#fff8c9';g.beginPath();g.arc(182+offset*4,77,1.8,0,tau);g.fill()
  g.restore()
  // Sea mist crosses the rail independently of the lamp and the patient.
  g.save();g.scale(1,.19)
  for(let i=0;i<6;i++)glow(i*205+120*sin(f+i),4510+170*cos(f+i),326,'#ffeecd4a')
  g.restore()
  g.save();g.translate(512,1190);g.scale(1,.22);glow(0,0,350,'#160c05ed');g.restore()
  const talking=active==='lin'&&sin(f*19)>.1
  const h=469+3*sin(f*2)
  g.drawImage(talking?speech:patient,270,1242-h,484,h)
  for(let i=0;i<42;i++){
   const a=i*3.77,x=500+407*sin(a)+46*sin(f+a),y=740+467*cos(a*3)+90*cos(f+a)
   g.fillStyle='rgba(255,232,155,'+(.44+.4*sin(a+f*2))+')'
   g.beginPath();g.arc(x,y,1+i%4,0,tau);g.fill()
  }
 }
 function loop(now){
  offset+=(aim-offset)*.09
  draw(still.matches?0:(now%6000)/6000,now<until?spot:'')
  if(!root.hidden&&!still.matches)frame=requestAnimationFrame(loop)
 }
 const lines={light:'法羅斯的燈掃過船舷。\n「再過一個浪頭，就能靠岸了。」',wing:'獨眼蛾張開雙翼。\n牠只指出胸口，沒告訴你為什麼。',lin:'林秋抬起頭。\n「'+cases[0].questions.find(q=>q.id==='q-cc').answer+'」'}
 root.onpointermove=e=>{const r=canvas.getBoundingClientRect();aim=(e.clientX-r.left)/r.width*2-1}
 root.onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  if(b.dataset.spot){
   spot=b.dataset.spot;until=performance.now()+2400
   root.querySelector('figcaption div').textContent=lines[spot]
   if(still.matches)draw(0,spot)
  }else{
   root.hidden=true;cancelAnimationFrame(frame)
   document.querySelector('#hall').inert=false
   if(b.classList.contains('entry')){person=0;battle('ask',b)}
  }
 }
 function start(){
  cancelAnimationFrame(frame);root.hidden=false
  document.querySelector('#hall').inert=true
  loop(performance.now())
 }
 document.querySelector('#sail').onclick=start
 still.onchange=()=>{if(!root.hidden)start()}
 start()
 window.drawVoyage=draw
}
openVoyage()
