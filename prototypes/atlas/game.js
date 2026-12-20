const $=s=>document.querySelector(s), fig=$('figure'), dlg=$('dialog')
const src=path=>window.files?.[path]||path
let list, frame=0, island=-1, ticket=0
const art=(d,i)=>src('art/'+d.key+'-'+i+'.webp')
async function show(n){
 const id=++ticket
 n=(n+24)%24
 const i=n>>1, reveal=n%2, d=list[i]
 if(i!==island){
  const imgs=[0,1].map(k=>{let img=new Image();img.src=art(d,k);return img})
  await Promise.all(imgs.map(img=>img.decode()))
  if(ticket!==id)return
  $('#second').style.transition='none'
  fig.classList.remove('seen')
  $('#first').src=imgs[0].src
  $('#second').src=imgs[1].src
  void fig.offsetWidth
  $('#second').style.transition=''
  island=i
 }
 frame=n
 fig.classList.toggle('seen',!!reveal)
 $('#meta').textContent=d.no+'　／　'+d.island+'　·　'+(reveal?'劫影現身':'踏入巢穴')
 $('h1').textContent=reveal?d.boss:d.lair
 $('#first').alt=d.lair
 $('#second').alt=reveal?d.boss:''
 $('#caption').textContent=reveal?d.enter:d.quiet
 $('#next').textContent=!reveal?'走近　›':n===23?'回到霧港':'下一島　›'
 ;[...$('#trail').children].forEach((b,j)=>{b.classList.toggle('active',i===j);b.setAttribute('aria-current',i===j?'step':'false')})
}
function panel(map){
 const d=list[island]
 $('h2').textContent=map?'霧海群島':d.island+' ｜ '+d.symptom
 $('#content').innerHTML=map?'<div id="map">'+list.map(a=>'<button><img alt="" src="'+art(a,0)+'"><small>'+a.no+'</small>'+a.island+'</button>').join('')+'</div>':
 '<article id="book"><b>四段旅程</b><p>展開可讀病人原話與身體評估節錄。虛構教學素材，待臨床審閱。</p>'+
 d.cases.map((c,i)=>'<details><summary>'+c.title+'　·　'+c.name+'</summary><p>'+d.travel[i]+'</p><p>「'+c.line+'」</p><p>'+c.finding+'</p></details>').join('')+
 '<p><b>三重試驗</b></p>'+d.trials.map((q,i)=>'<p><small>'+['問診','身體評估','鑑別診斷'][i]+'</small>　'+q+'</p>').join('')+
 (frame%2?'<p><b>孟拓的追問　／　'+d.bias+'</b></p><p>'+d.mentor+'</p><details><summary>查看破劫後的夥伴能力</summary><img alt="" id="gift" src="'+src('cast/shadow-'+d.key+'.webp')+'"><p>'+d.gift+'　'+d.help+'</p></details>':'')+'</article>'
 document.querySelectorAll('#map button').forEach((b,i)=>b.onclick=()=>{dlg.close();show(i*2)})
 dlg.showModal();dlg.scrollTop=0
}
function init(data){
 list=data
 list.forEach((d,i)=>{const b=document.createElement('button');b.textContent=d.no;b.title=d.island;b.onclick=()=>show(i*2);$('#trail').append(b)})
 $('#next').onclick=()=>show(frame+1)
 $('#back').onclick=()=>show(frame-1)
 $('#chart').onclick=()=>panel(true)
 $('#notes').onclick=()=>panel(false)
 $('#close').onclick=()=>dlg.close()
 fig.onclick=$('#full').onclick=()=>document.body.classList.toggle('clean')
 document.addEventListener('keydown',e=>{
  if(dlg.open)return
  if(e.key==='Escape')document.body.classList.remove('clean')
  if(e.key==='ArrowRight')show(frame+1)
  if(e.key==='ArrowLeft')show(frame-1)
 })
 let x,y
 fig.ontouchstart=e=>{x=e.touches[0].clientX;y=e.touches[0].clientY}
 fig.ontouchend=e=>{const dx=x-e.changedTouches[0].clientX;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(y-e.changedTouches[0].clientY)*1.5){e.preventDefault();show(frame+Math.sign(dx))}}
 show(0)
}
if(window.data)init(window.data)
else fetch('atlas.json').then(r=>r.json()).then(init)
const ctx=$('canvas').getContext('2d'), reduce=matchMedia('(prefers-reduced-motion: reduce)')
function paint(t){
 ctx.clearRect(0,0,1000,562)
 if(!reduce.matches&&!document.body.classList.contains('clean')){
  const rain=island===7
  ctx.fillStyle=rain?'#d7ffff':'#ffe39c'
  for(let i=1;i<48;i++){
   let s=t*.001*(.45+i%5*.13)
   ctx.globalAlpha=(1+Math.sin(s*2+i))*.32
   ctx.beginPath()
   ctx.ellipse((i*331+Math.sin(s+i)*18+1000)%1000,((i*139+s*(rain?265:-24))%562+562)%562, rain?.65:1.35,rain?9:1.35,.32,0,7)
   ctx.fill()
  }
 }
 requestAnimationFrame(paint)
}
requestAnimationFrame(paint)
