const routes=[
 '霧港碼頭 白崖小徑 懸橋 金絲洞口 繭室 歸港台',
 '浮島渡口 風車原 雲橋 風門 風眼神殿 晨風台',
 '漂流灘 白沙灣 海蝕橋 蟹鉗岩 潮汐洞 貝殼岬',
 '牧場南坡 麥田路 日輪階 金門 日輪祭壇 曦光丘',
 '燈塔岬 海崖路 燈塔長階 守燈人之門 燈室 迎曦台',
 '巨石城外 赤岩峽 巨人棧道 岩關 巨石內城 峽頂',
 '楓林山麓 獸徑 秋谷橋 獠牙門 山神祭壇 雪峰眺台',
 '風暴岬 斷岸 沉橋 漩渦口 深潮殿 潮息崖',
 '蓮花洲 蓮池畔 浮橋 花影門 蓮心殿 晨露亭',
 '林緣 藥草徑 藤橋 樹洞口 巫女密室 林間露台',
 '飛瀑灣 青潭 水簾橋 晶洞口 藍晶窟 彩虹崖',
 '霧岸 灰燼路 黑石橋 冥門 幽火殿 破曉台'
].map(path=>path.split(' '))
const milestones=[0,0,0,0,1,0]
const phases=['起','承','轉','合']
const stages=islands.map(i=>{
 try{
  const n=Number(localStorage.getItem('harbor.tales.v1.'+i.complaint))
  if(Number.isInteger(n)&&n>=0&&n<=5)return n
 }catch{}
 return 0
})
function chapterState(n){
 const level=stages[n]
 return {level,alpha:milestones[level],blur:[0,6,3,1,0,0][level]}
}
function storyButton(id,session,paused){
 if(document.getElementById('sailing').hidden||stages[Math.floor(id/4)]!==id%4)return ''
 const ready=session.asked.length>=3&&session.reads.length&&!paused
 const hint=paused?'先完成眼前的推理':session.asked.length<3?'再問 '+(3-session.asked.length)+' 題，並解讀一條線索':'再找一條需要解讀的線索'
 return '<button class="story" data-go="story" '+(ready?'':'disabled')+'>'+(ready?'回顧問診，翻開史書 · '+phases[id%4]:hint)+'</button>'
}
let avatar=0
async function startTour(){
 const el=id=>document.getElementById(id)
 const view=el('sailing'),canvas=el('route').querySelector('canvas'),ctx=canvas.getContext('2d')
 const reduce=matchMedia('(prefers-reduced-motion:reduce)')
 let island=0,voice=0,timer,returnToIsland=false
 try{
  const saved=localStorage.getItem('harbor.avatar')||JSON.parse(localStorage.getItem('mist-guild.v1')||'{}')?.hero
  avatar=Math.max(0,heroes.findIndex(h=>h.id===saved))
 }catch{}
 const cache=new Map()
 function image(src){
  if(!cache.has(src)){
   const asset=new Image()
   cache.set(src,asset)
   asset.onload=()=>{if(reduce.matches&&!view.hidden)refresh()}
   asset.onerror=()=>{el('loading').hidden=false;el('loading').textContent='圖片讀取失敗。請確認已完整解壓縮，或重新載入網頁。'}
   asset.src=src
  }
  return cache.get(src)
 }
 const party=heroes.map(h=>h.sprite)
 const entries=cases.map((c,n)=>({c,bed:c.portrait,speaking:c.speaking,enemy:islands[Math.floor(n/4)].beast}))
 const current=()=>island*4+Math.min(3,stages[island])
 let transition=null,bossVisible=false
 const clip=el('film').querySelector('video'),leaves=[...el('film').querySelectorAll('.leaf')]
 clip.src=crossing
 el('house').style.setProperty('--quay','url('+quay+')')
 const petals=Array.from({length:14},()=>el('petals').appendChild(document.createElement('i')))
 el('pier').style.setProperty('--wood','url('+door+')')
 const journey=el('journey'),passage=el('passage'),title=el('filmTitle')
 const controls=[el('landing'),...el('route').querySelectorAll('button,span')]
 const smooth=(v,from,to)=>{
  const x=Math.min(1,Math.max(0,(v-from)/(to-from)))
  return x*x*(3-2*x)
 }
 // Use the video clock until the travelling pier post has occluded the ship.
 function compose(t){
  const pan=smooth(t,-.5,4.9),wipe=smooth(t,2.92,4.44)
  const push=smooth(t,5.8,8.85),open=smooth(t,6.32,8.36)
  clip.style.objectPosition=(7+pan*77)+'% '+(innerWidth>innerHeight?'72%':'52%')
  clip.style.transform='scale('+(1.095-.095*pan)+')'
  clip.style.visibility=wipe===1?'hidden':'visible'
  title.style.opacity=smooth(t,.16,1)*(1-smooth(t,2.4,3.05))
  title.style.transform='translateY('+(14-20*smooth(t,0,3))+ 'px)'
  const edge=106-143*wipe
  el('pier').style.transform='translateX('+edge/.28+'%)'
  const walk=el('walk')
  walk.style.clipPath=wipe===1?'none':'inset(0 0 0 '+Math.max(0,edge+13)+'%)'
  const width=innerWidth,height=innerHeight
  const far=Math.max(width/392,height/582),near=Math.max(width/101,height/191)
  const steps=smooth(t,3.48,6.95)
  const progress=.78*steps+.22*smooth(t,6.34,8.58)
  // Camera distance to the facade. Each step alternates lateral weight.
  const zoom=far/(1-progress*(1-far/near))
  const gait=Math.sin(steps*Math.PI)
  const dockOffset=width>height?Math.min(height*.54,far*292-height*.5)*(1-smooth(t,3.95,5.95)):0
  el('house').style.transform='translate('+(gait*4*Math.sin(t*6))+'px,'+(gait*3*Math.cos(t*12)-dockOffset)+'px) scale('+zoom+')'
  el('lamp').style.opacity=.73+.15*Math.sin(t*7)+.09*Math.sin(t*21)
  petals.forEach((p,i)=>{
   const z=(i*.371+steps*.4)%1,age=(i*.33+t*.31)%1
   p.style.opacity=Math.sin(Math.PI*age)*(1-open)*.94
   p.style.transform='translate('+(width*(.56-age*.98)+28*Math.sin(i*31+t*4))+'px,'+(height*(age-.58)+110*Math.cos(i*4))+'px) rotate('+(i+t*4)+'rad) scale('+(1+z*1.6)+','+Math.cos(i+5*t)+')'
  })
  leaves.forEach((d,i)=>{
   const angle=smooth(t,6.28+i*.13,8.19+i*.13)
   d.style.transform='rotateY('+((i?1:-1)*95*angle)+'deg)'
   d.style.setProperty('--shade',.1+.64*angle)
  })
  walk.style.visibility=t>=8.62?'hidden':'visible'
  passage.style.background='rgba(25,13,6,'+(1-smooth(t,6.32,8.4))+')'
  journey.style.transform='scale('+(.94+.06*push)+')'
  const ui=smooth(t,7.18,8.86)
  for(const node of controls)node.style.opacity=ui
  el('landing').style.transform='translateY('+(1-ui)*16+'px)'
  el('skip').style.opacity=1-smooth(t,7.42,8.1)
 }
 let filmTimer,filmId=0
 function finishFilm(){
  filmId++
  clearTimeout(filmTimer)
  clip.pause()
  passage.hidden=true
  journey.inert=false
  journey.style.transform=view.style.overflow=el('landing').style.transform=''
  controls.forEach(node=>node.style.opacity='')
  refresh()
 }
 el('skip').onclick=finishFilm
 function sail(){
  if(reduce.matches||stages[island]>=4)return
  const id=++filmId
  transition=null
  view.scrollTop=0;view.style.overflow='hidden'
  journey.inert=true
  passage.hidden=false
  el('skip').focus({preventScroll:true})
  title.textContent=phases[stages[island]]+'　·　'+routes[island][stages[island]]
  clip.currentTime=0
  compose(0)
  let start=null
  function tick(now){
   if(id!==filmId)return
   if(start===null&&(clip.currentTime>=4.05||clip.ended))start=now-clip.currentTime*1000
   const t=start===null?clip.currentTime:(now-start)/1000
   compose(t)
   if(t<8.9)requestAnimationFrame(tick)
   else finishFilm()
  }
  clip.play().catch(()=>{if(id===filmId)start=performance.now()-4240})
  filmTimer=setTimeout(finishFilm,14500)
  requestAnimationFrame(tick)
 }
 function advance(expected){
  if(stages[island]!==expected)return
  stages[island]++
  try{localStorage.setItem('harbor.tales.v1.'+islands[island].complaint,stages[island])}catch{}
  if(expected===4)bossVisible=false
  transition={from:expected,start:performance.now(),island}
  modal.close()
  land(island)
  if(expected<3)sail()
  el('tale').textContent=[
   '離開港岸，沿著小徑往島內走。遠處的地標指引著下一段路。',
   '天色漸暗。越過前方的險道，就能看見巢穴的入口。',
   '只剩最後一張委託。巢穴就在眼前，門後傳來了聲響。',
   '四段故事已收錄。通過三場試煉，劫影才會現身。',
   '劫影消散了。'+islands[island].shadow.name+'已收進這座島的史書。'
  ][expected]
 }
 function page(title,html){show(title,'<div id="chapter"><article>'+html+'</article></div>')}
 function story(part,replay=false){
  const info=islands[island],cards=info.stories[part].cards
  let at=0
  function turn(){
   const card=cards[at],end=at===cards.length-1
   page(info.name+' · '+phases[part],'<small>'+ (card.who==='fei'?'費民':info.elder)+'　'+(at+1)+' / '+cards.length+'</small><p>'+card.text+'</p><button class="gold" id="turn">'+(end?(replay?'讀畢':'收錄這一頁'):'下一頁 →')+'</button>'+(at?'<button id="back">← 上一頁</button>':''))
   el('turn').onclick=()=>{
    if(!end){at++;turn()}
    else if(replay)modal.close()
    else {advance(part);if(part===3)book()}
   }
   if(at)el('back').onclick=()=>{at--;turn()}
  }
  turn()
 }
 section.addEventListener('click',e=>{
  if(!e.target.closest('[data-go=story]')||person!==island*4+stages[island])return
  const s=runs[person].session,c=cases[person]
  if(s.asked.length<3||!s.reads.length||s.pending.length||s.needCommit)return
  page('問診回顧','<h2>'+c.title+'</h2>問過 '+s.asked.length+' 題，解讀 '+s.reads.length+' 條。<blockquote>'+c.debrief.teaching[0].text+'</blockquote><p>本段為主訴問診練習，未完成完整臨床評量。</p><button class="gold" id="openTale">聽故事 →</button>')
  el('openTale').onclick=()=>story(stages[island])
 })
 el('legend').onclick=e=>{
  if(e.target.closest('#book'))return book(true)
  const b=e.target.closest('button')
  if(b&&!b.disabled)story(+b.dataset.part,true)
 }
 function book(replay=false){
  const info=islands[island]
  const chapters=phases.map((part,j)=>'<h3>卷'+['一','二','三','四'][j]+'　'+part+'</h3>'+info.stories[j].cards.map(card=>'<p><small>'+(card.who==='fei'?'費民':info.elder)+'</small><br>'+card.text+'</p>').join('')).join('')
  page(info.name+' · 全篇',chapters+'<button class="gold" id="beginTrials">'+(replay?'闔上史書':'進入三場試煉 →')+'</button>')
  el('beginTrials').onclick=()=>replay?modal.close():showdown()
 }
 function showdown(){
  const info=islands[island]
  let round=0
  function challenge(){
   if(round===3){
    bossVisible=true
    el('spirit').hidden=false
    refresh()
   }
   const c=cases[island*4+round]
   const clues=c.questions.slice(3,13).map(q=>c.clues.find(k=>k.id===q.clue)).filter(k=>k?.key)
   page(round===3?'決戰 · '+info.shadow.name:'第'+['一','二','三'][round]+'場試煉',(round===3?'<img class="creature" src="'+info.beast+'" alt="">':'<small>試煉　'+(round+1)+' / 3</small>')+'<h2>'+c.patient.name+' · '+c.title+'</h2>'+c.reading.lines.join('')+'<blockquote>'+clues.map(k=>k.text).join('、')+'</blockquote><p>回顧教案，這位病人的主診斷屬於哪一類？</p><div id="answers"></div><p id="result" aria-live="polite"></p>')
   for(const f of c.forms){
    const b=document.createElement('button')
    b.className='choice';b.textContent=f.name;el('answers').append(b)
    b.onclick=()=>{
     if(f.id!==c.answer.truth){
      el('result').textContent='劫影還在。'+info.trap
      el('result').scrollIntoView({block:'nearest'})
      return
     }
     el('answers').innerHTML='<blockquote>'+c.debrief.teaching[0].text+'</blockquote><button class="gold" id="strike">'+(round===3?'擊敗劫影':round===2?'迎戰 '+info.shadow.name+' →':'下一場試煉 →')+'</button>'
     el('result').textContent=''
     el('strike').onclick=()=>{if(++round===4)advance(4);else challenge()}
     el('strike').scrollIntoView({block:'nearest'})
    }
   }
  }
  challenge()
 }
 function background(target,n,level=stages[n]){
  const sheet=image(atlas[level])
  if(!sheet.naturalWidth){
   if(target!==ctx)sheet.addEventListener('load',()=>background(target,n),{once:true})
   return
  }
  const w=sheet.width/3,h=sheet.height/4
  target.drawImage(sheet,n%3*w+4,Math.floor(n/3)*h+4,w-8,h-8,0,0,target.canvas.width,target.canvas.height)
 }
 let breeze=null
 canvas.addEventListener("click",event=>{
  const box=canvas.getBoundingClientRect()
  breeze={x:(event.clientX-box.left)*684/box.width,y:(event.clientY-box.top)*768/box.height,start:performance.now()}
 })
 function draw(t){
  const {bed,speaking,enemy}=entries[current()]
  const swing=Math.sin(t*Math.PI/2000)
  const elapsed=t-voice+2200
  const listening=indoorResponse(elapsed)
  function indoorResponse(ms){
   return reduce.matches||!voice?0:smooth(ms,130,370)*(1-smooth(ms,1770,2200))
  }
  const {level}=chapterState(island)
  const anim=transition?.island===island&&!reduce.matches
  const u=anim?Math.min(1,Math.max(0,(t-transition.start)/2300)):1
  const eased=u*u*(3-2*u)
  const indoor=level<4
  ctx.save()
  if(indoor){
   ctx.fillStyle='#35211a';ctx.fillRect(0,0,684,768)
   ctx.translate(26,-12);ctx.scale(.93,.81)
  }
  if(u<1){
   ctx.save()
   ctx.translate(342,285);ctx.scale(1+.16*eased,1+.16*eased);ctx.translate(-342,-285)
   background(ctx,island,transition.from)
   ctx.restore()
  }
  ctx.save();ctx.globalAlpha=eased; background(ctx,island,level);ctx.restore()
  if(!reduce.matches) landscape(ctx,island,level,t/1000,false,eased,breeze)
  if(indoor&&!reduce.matches) landscape(ctx,island,level,t/1000,true,eased,null)
  ctx.restore()
  if(indoor){
   ctx.fillStyle='rgba(255,236,197,.13)'
   ctx.fillRect(26,0,636,610)
   ctx.drawImage(image(cottage),0,0,684,768)
  }
  const reveal=level===4&&bossVisible?Math.max(0,(eased-.53)/.47):level===5?Math.max(0,1-eased*2):0
  if(reveal>0){
   ctx.save();ctx.globalAlpha=reveal
   ctx.filter='blur('+((1-reveal)*10)+'px)'
   sprite(enemy,393+9*swing,461+12*swing,414,312)
   ctx.restore()
  }
  function sprite(src,x,y,w,h,flip=false,tilt=0){
   const img=image(src)
   if(!img.naturalWidth)return
   const scale=Math.min(w/img.width,h/img.height)
   ctx.save();ctx.translate(x,y)
   if(tilt)ctx.rotate(tilt)
   if(flip)ctx.scale(-1,1)
   ctx.shadowBlur=9;ctx.shadowOffsetY=4;ctx.shadowColor='#140d084f'
   ctx.drawImage(img,-img.width*scale/2,-img.height*scale,img.width*scale,img.height*scale)
   if(src===party[avatar]&&!reduce.matches){
    // Landmarks in each hero's 200 x 340 portrait, measured at the pupils.
    const [lx,ly,rx,ry]={
     cheng:[59,58,94,61],heng:[51,60,89,63],mu:[53,63,90,66],
     qiao:[43,62,81,65],yuan:[52,59,90,62],zhi:[50,58,89,61]
    }[heroes[avatar].id]
    ctx.shadowColor='transparent'
    ctx.translate(-img.width*scale/2,-img.height*scale)
    ctx.scale(img.width*scale/200,img.height*scale/340)
    const phase=t%3840
    const shut=Math.max(0,1-Math.abs(phase-950)/113,1-Math.abs(phase-2930)/102)
    for(const [ex,ey] of [[lx,ly],[rx,ry]]){
     ctx.save();ctx.translate(ex,ey)
     if(listening>0){
      ctx.fillStyle='#fff2d9';ctx.beginPath();ctx.ellipse(.2,0,5.9,6.4,0,0,Math.PI*2);ctx.fill()
      ctx.fillStyle='#37251d';ctx.beginPath();ctx.ellipse(-.6*listening,2.1*listening,4.9,5.2,0,0,Math.PI*2);ctx.fill()
     }
     if(shut>0){
      ctx.fillStyle=heroes[avatar].id==='heng'||heroes[avatar].id==='yuan'?'#e59961':'#ffd398'
      ctx.beginPath();ctx.ellipse(4,-9+shut*8,13,9*shut,0,0,Math.PI*2);ctx.fill()
      ctx.lineWidth=1.7;ctx.strokeStyle='#4a2b20'
      ctx.beginPath();ctx.moveTo(-6,shut*9-7);ctx.quadraticCurveTo(3,shut*12-8,12,shut*9-7);ctx.stroke()
     }else{
      ctx.fillStyle='#fff9d7';ctx.beginPath();ctx.arc(-1,-1.6+2.1*listening,1.35,0,Math.PI*2);ctx.fill()
     }
     ctx.restore()
    }
   }
   ctx.restore()
  }
  for(const [x,y,w] of (level<4?[[523,663,90],[222,660,200]]:[[151,677,96]])){
   ctx.save();ctx.translate(x,y);ctx.scale(1,.17)
   const shade=ctx.createRadialGradient(0,0,0,0,0,w)
   shade.addColorStop(0,'#1a0e08ad');shade.addColorStop(1,'transparent')
   ctx.fillStyle=shade;ctx.fillRect(-w,-w,w*2,w*2);ctx.restore()
  }
  if(level<4){
   ctx.save();ctx.globalAlpha=eased
   sprite(voice>t&&Math.sin(t*.022)+.65*Math.sin(t*.013)>0.15?speaking:bed,222,695,355,350+1.6*Math.sin(t*.0025))
   ctx.restore()
  }
  if(indoor) sprite(party[avatar],529,665,185,355+3*swing,false,-.065+.009*swing+listening*(-.019+.021*Math.cos((elapsed-350)*.006)))
  else sprite(party[avatar],149,678,191,337+3*swing,true)
  if(!reduce.matches&&!indoor) landscape(ctx,island,level,t/1000,true,eased,breeze)
  if(indoor&&!reduce.matches){
   ctx.save()
   const light=ctx.createRadialGradient(74,95,3,74,95,111)
   light.addColorStop(0,'#ffb950');light.addColorStop(1,'transparent')
   ctx.globalCompositeOperation='screen';ctx.fillStyle=light
   ctx.globalAlpha=.38+.06*Math.sin(t*.004)+.04*Math.sin(t*.011)
   ctx.fillRect(0,0,190,210)
   ctx.fillStyle='#ffe2aa'
   for(let i=1;i<27;i++){
    const a=t*.00053+i*21
    ctx.globalAlpha=.3+.25*Math.sin(a)
    ctx.beginPath();ctx.arc(48+i*22+15*Math.sin(a),450+99*Math.cos(i*37)+42*Math.cos(a*.65),1+i%3*.45,0,Math.PI*2);ctx.fill()
   }
   ctx.restore()
  }
  if(indoor&&breeze&&!reduce.matches){
   const u=(t-breeze.start)/1300
   if(u>=0&&u<1){
    ctx.save();ctx.fillStyle='#ffe6a0';ctx.globalAlpha=1-u
    for(let i=0;i<18;i++){
     ctx.beginPath();ctx.arc(breeze.x+80*u*Math.cos(i*5),breeze.y-95*u+45*u*Math.sin(i*5),2,0,2*Math.PI);ctx.fill()
    }
    ctx.restore()
   }
  }
  if(!view.hidden&&!reduce.matches)timer=requestAnimationFrame(draw)
 }
 function refresh(){
  cancelAnimationFrame(timer);draw(reduce.matches?0:performance.now())
 }
 islands.forEach((i,n)=>{
  const b=document.createElement("button"),thumb=document.createElement("canvas")
  thumb.width=180;thumb.height=202; background(thumb.getContext("2d"),n)
  b.append(thumb,i.title.split("：")[0]);b.onclick=()=>travel(n);el("ports").append(b)
 })
 function land(n){
  if(island!==(n+12)%12)transition=null
  breeze=null
  island=(n+12)%12;voice=0
  const stage=stages[island]
  el('route').classList.toggle('indoor',stage<4)
  bossVisible=false
  el('spirit').hidden=true
  el('patient').hidden=stage>=4
  el('waypoint').textContent=['登島','深入','越境','入口','巢穴','歸途'][stage]+'　·　'+routes[island][stage]
  el('legend').innerHTML='<span>'+(stage===5?'已破劫':stage===4?'終試':'史書 '+stage+' / 4')+'</span>'+phases.map((part,j)=>'<button data-part="'+j+'" '+(stage<=j?'disabled':'')+'>'+part+'</button>').join('')
  if(stage>=4)el('legend').insertAdjacentHTML('beforeend','<button id="book">全篇</button>')
  const ports=el("ports")
  Array.from(ports.children).forEach((b,i)=>b.setAttribute("aria-pressed",i===island))
  ports.scrollLeft=ports.children[island].offsetLeft-ports.children[0].offsetLeft-ports.clientWidth*.32
  const i=islands[island],c=entries[current()].c
  const [place,chapter]=i.title.split('：')
  el('islandName').textContent=place
  el('subtitle').textContent=chapter
  el('badge').textContent=heroes[avatar].name
  el('role').textContent=heroes[avatar].name+' · 換主角'
  el('list').textContent='海圖　'+(island+1)+' / 12'
  el('tale').textContent=c.reading.lines.slice(0,2).join('')
  if(stage>=4)el('tale').textContent=stage===4?'巢穴深處傳來聲響。通過三場試煉，迎戰'+i.shadow.name+'。':'已擊敗'+i.shadow.name+'。點選起、承、轉、合，可以重讀史書。'
  el('visit').textContent=stage===5?'前往下一島 →':stage===4?'開始三場試煉 →':'問診　'+c.patient.name+' →'
  background(ports.children[island].querySelector('canvas').getContext('2d'),island)
  refresh()
  if(!reduce.matches)canvas.animate([{opacity:.6},{opacity:1}],{duration:350})
 }
 function choose(role){
  const items=role?heroes:islands
  show(role?'選擇你的角色':'選擇巡診島嶼','<div id="pick"></div>')
  items.forEach((item,n)=>{
   const b=document.createElement('button')
   b.setAttribute('aria-pressed',n===(role?avatar:island))
   if(role){
    const img=new Image();img.src=item.sprite;img.alt=''
    b.append(img,item.name)
    const tag=document.createElement('span');tag.textContent=item.tag;b.append(tag)
   }else{
    const bg=document.createElement('canvas');bg.width=300;bg.height=337
    background(bg.getContext('2d'),n)
    b.append(bg,item.title.split('：')[0])
   }
   b.onclick=()=>{
    modal.close()
    if(role){avatar=n;try{localStorage.setItem('harbor.avatar',item.id)}catch{}}
    if(role)land(island);else travel(n)
   }
   el('pick').append(b)
  })
 }
 el('role').onclick=()=>choose(true)
 el('list').onclick=()=>choose(false)
 function travel(n){land(n);sail()}
 el('prev').onclick=()=>travel(island-1)
 el('next').onclick=()=>travel(island+1)
 el('me').onclick=()=>{el('tale').textContent=heroes[avatar].tag+'。'+heroes[avatar].line}
 el('spirit').onclick=()=>{el('tale').textContent=stages[island]<4?'影子還藏在霧裡。繼續聽這座島的故事。':islands[island].shadow.lore}
 el('patient').onclick=()=>{
  voice=performance.now()+2200
  const c=entries[current()].c
  el('tale').textContent=c.patient.name+'：「'+c.questions.find(q=>q.id==='q-cc').answer+'」'
 }
 section.addEventListener('click',e=>{
  if(returnToIsland&&e.target.closest('.prompt,.vision'))voice=performance.now()+2200
 },true)
 el('visit').onclick=()=>{
  if(stages[island]===5)return travel(island+1)
  if(stages[island]===4)return showdown()
  person=current()
  returnToIsland=true
  battle('ask',el('visit'))
 }
 modal.addEventListener('close',()=>{if(!modal.open&&bossVisible){bossVisible=false;el('spirit').hidden=true;refresh()}if(returnToIsland){returnToIsland=false;refresh()}})
 el('guild').onclick=()=>{view.hidden=true;el('hall').inert=false;cancelAnimationFrame(timer)}
 el('depart').onclick=()=>{view.hidden=false;el('hall').inert=true;land(island)}
 reduce.onchange=()=>reduce.matches?finishFilm():refresh()
 el('hall').inert=true
 await Promise.all([quay,cottage,atlas[stages[0]],party[avatar],entries[current()].bed].map(src=>image(src).decode()))
 el('loading').hidden=true
 land(0)
 sail()
}
startTour().catch(error=>{
 console.error(error)
 const loading=document.getElementById('loading')
 loading.hidden=false
 loading.textContent='無法載入巡診場景。請用瀏覽器開啟完整解壓縮後的 index.html，或重新整理。'
})

// All layers share the scene clock so a slow frame never changes wind speed.
function landscape(g,n,stage,t,near,fade,breeze){
 const {sin,cos,PI}=Math
 const wrap=(v,m)=>v-m*Math.floor(v/m)
 const seed=i=>wrap(sin(i*74.13+n*38.2)*32768,1)
 const depth=stage===5?0:stage/4
 const storm=n===7&&stage!==5
 const fire=n===11||n===5
 const wind=t*(1+depth*.52)
 const tau=2*PI
 g.save()
 if(!near){
  const sky=g.createLinearGradient(0,0,0,500)
  sky.addColorStop(0,'#101531')
  sky.addColorStop(1,'#10153100')
  g.globalAlpha=fade*depth*(.38+.09*sin(t))
  g.fillStyle=sky;g.fillRect(0,0,684,500)
  // Drifting banks of spray, cloud and volcanic smoke.
  const fogHeight=[385,298,359,316,385,431,377,355,399,393,460,468][n]
  for(let i=0;i<10;i++){
   const x=wrap(seed(i)*1300+wind*(23+i*3),1300)-308
   const y=fogHeight+80*sin(i*27)+18*sin(t+i)
   g.save();g.translate(x,y);g.scale(1,.13+.055*cos(i))
   const mist=g.createRadialGradient(0,0,0,0,0,295)
   mist.addColorStop(0,fire?'#ffb278':storm?'#bdeeff':'#fff4df')
   mist.addColorStop(1,'transparent')
   g.globalAlpha=fade*(n===1||n>=10?.39:.21)
   g.fillStyle=mist;g.fillRect(-295,-295,590,590);g.restore()
  }
  if(n===4&&stage===0){
   const a=.32+.31*sin(t*.95)
   g.save();g.translate(604,78);g.rotate(-a)
   const beam=g.createLinearGradient(0,0,-660,0)
   beam.addColorStop(0,'#fff8bf');beam.addColorStop(1,'#fff1a100')
   g.globalCompositeOperation='screen';g.globalAlpha=fade*.8;g.fillStyle=beam
   g.beginPath();g.moveTo(0,-4);g.lineTo(-700,-80);g.lineTo(-700,80);g.lineTo(0,4);g.fill();g.restore()
  }
  if(!storm&&!fire&&(stage<3||stage===5)&&n!==9){
   for(let i=0;i<7;i++){
    const x=wrap(t*80,1160)-95-i*36
    const y=133+41*sin(t*.65)+i*8+27*sin(i*15+t*.9)
    const wing=9*sin(t*9+i*13)
    g.save();g.translate(x,y);g.scale(1-i*.07,1-i*.07)
    g.globalAlpha=fade*.86;g.strokeStyle='#392d37';g.lineWidth=2.6
    g.beginPath();g.moveTo(-15,wing);g.quadraticCurveTo(-6,wing-5,0,2)
    g.quadraticCurveTo(6,wing-5,15,wing);g.stroke();g.restore()
   }
  }
  if(stage===0&&[0,2,4,8,10].includes(n)){
   const [left,width,y]=({0:[254,320,445],2:[138,480,427],4:[0,308,366],8:[160,440,452],10:[84,524,514]})[n]
   g.fillStyle='#fff9cd'
   for(let i=1;i<92;i++){
    g.globalAlpha=fade*.94*Math.pow(.5+.5*sin(4*t+i),3)
    g.fillRect(left+seed(i)*width+9*sin(i+t*2),y+seed(i+100)*60+3*sin(t+i),4+seed(i+50)*19,2)
   }
  }
  if(storm){
   g.globalAlpha=fade*.32*Math.pow(Math.max(0,cos(t*.91)),55)
   g.fillStyle='#cffaff';g.fillRect(0,0,684,480)
  }
 }
 const count=storm?(near?28:145):near?10:36
 const speed=near?1.65:1
 const petals=n===8||n===6||n===3
 const colors=['#ffeabd','#fffce6','#fff6e6','#ffd66d','#ffe3ac','#ffac4e','#ed5321','#d2eeff','#ffafc5','#f1ff83','#d4ffff','#ff833b']
 g.fillStyle=g.strokeStyle=colors[n]
 for(let i=1;i<=count;i++){
  const j=i+(near?200:0),k=seed(j),phase=t*2+j
  const drift=wind*speed*(.65+k)
  const x=wrap(seed(j+321)*844+drift*(storm?-165:fire?37:74)+12*sin(phase),844)-80
  const y=wrap(k*900+drift*(storm?640:fire?-73:petals?52:n===10?-44:12)+18*cos(phase),900)-66
  g.globalAlpha=fade*(near?.66:.9)*(.68+.32*sin(phase))
  if(storm){
   g.lineWidth=speed;g.globalAlpha*=.57
   g.beginPath();g.moveTo(x,y);g.lineTo(x-6*speed,y+24*speed);g.stroke()
  }else if(petals){
   g.save();g.translate(x,y);g.rotate(phase*.85)
   g.scale(speed*(.6+k),speed*(.3+Math.abs(cos(phase))))
   g.beginPath();g.moveTo(-7,0);g.bezierCurveTo(-3,-5,4,-4,7,0);g.quadraticCurveTo(0,5,-7,0);g.fill()
   g.strokeStyle='#fff2bd';g.lineWidth=.7;g.stroke();g.restore()
  }else{
   g.beginPath();g.ellipse(x,y,speed*(1+k*2),speed*(fire?4:1.4),fire?.43:0,0,tau);g.fill()
  }
 }
 if(near&&breeze){
  const u=(t-breeze.start/1000)/1.6
  if(u>=0&&u<1)for(let i=0;i<32;i++){
   const angle=i*2.4,r=(1-(1-u)**3)*(35+seed(i)*133)
   g.globalAlpha=(1-u)*fade
   g.beginPath();g.ellipse(breeze.x+r*cos(angle)+120*u*u,breeze.y+.7*r*sin(angle)-60*u,7,2,angle+5*u,0,tau);g.fill()
  }
 }
 g.restore()
}
