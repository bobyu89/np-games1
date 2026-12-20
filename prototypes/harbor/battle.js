// Shared prompts map to one case question and one piece of evidence.
const sectors=[
 ['部位','location','radiate'],['性質','character'],['程度','severity'],
 ['發作','duration','onset'],['誘因','onset'],['加劇','factors'],
 ['緩解','treat','factors'],['伴隨','assoc']
]
const runs=cases.map(c=>({session:rules.createSession(c),sector:0,note:'',line:'',alternative:''}))
let person=0
const act=(key,text,value='',cls='')=>`<button class="${cls}" data-go="${key}" data-value="${value}">${text}</button>`
function battle(key,button){
 if(key==='read')person=0
 if(key==='patient')person=+button.dataset.value
 const c=cases[person],run=runs[person],who=c.patient.name
 const isle=islands.find(i=>i.complaint===c.complaint)
 const trial=isle===islands[0]?'獨眼凝視':isle.name
 const question=id=>c.questions.find(q=>q.id===id)
 const form=id=>c.forms.find(f=>f.id===id)?.name
 const s=run.session
 const asked=id=>s.asked.includes('q-'+id)
 const choices=(key,skip)=>'<div class="forms">'+c.forms.filter(f=>f.id!==skip).map(f=>act(key,f.name,f.id)).join('')+'</div>'
 const switching=cases.slice(0,4).map((entry,i)=>act('patient',entry.patient.name,i,i===person?'selected':'')).join('')
 if(key==='read'||key==='patient'){
  show('第一章　胸痛委託',`<article><div class="roster">${switching}</div><h2>${c.title}</h2><p>${c.reading.lines.join('<br>')}</p><blockquote>${c.reading.prompts[0]}</blockquote>${act('ask',s.asked.length?'繼續問診 →':'進入病室 →','','gold')}</article>`)
  return
 }
 if(key==='log'||key==='reflect'){
  const log=s.asked.map(id=>`<p><small>${question(id).ask}</small><br>${question(id).answer}</p>`).join('')
  show(who+'・問診手記',`<article>${act('ask','← 回到病室','','choice')}<h2>${isle.name}</h2>${isle.trap}
  <blockquote>已問 ${s.asked.length} 題，解讀 ${s.reads.length} 條，符合教案 ${s.reads.filter(r=>r.ok).length} 條。${run.alternative?'你最擔心'+form(s.commits[0].form)+'，也要查證'+form(run.alternative)+'。':''}</blockquote>
  <label>還缺哪一項證據？（重整後清除）<textarea rows="2"></textarea></label>${log}
  ${act('ask','繼續問診','','choice')}${act('read','委託板','','choice')}</article>`)
  const box=section.querySelector('textarea')
  box.value=run.note;box.oninput=()=>run.note=box.value
  return
 }
 if(!['ask','sector','question','bell','interpret','suspect','other','again'].includes(key))return
 const value=button.dataset.value
 if(key==='sector')run.sector=+value
 if(key==='other')run.alternative=value
 if(key==='again'){
  const line=section.querySelector('.reply')
  line.textContent=run.answer||c.reading.lines[0]
  if(run.line&&run.line!==run.answer)setTimeout(()=>line.textContent=run.line,2500)
  if(run.answer)animateScene('question',false,0)
  else animateScene('sector',false,0)
  return
 }
 function send(action){
  const {session,events}=rules.perform(c,run.session,action)
  run.session=session
  return events.filter(e=>e.type==='say'||e.type==='reject')
 }
 if(key==='question'){
  const q=question(value)
  if(!s.asked.includes(value))send({type:'ask',id:value})
  run.line=run.answer=who+'：「'+q.answer+'」'
 }
 if(key==='bell'){
  const ev=send({type:'call'})
  run.line=run.session.bell?c.lines.called:ev[0]?.text
 }
 if(key==='interpret')run.line=send({type:'read',clue:s.pending[0],form:value})[0]?.text
 if(key==='suspect')send({type:'commit',form:value})
 const now=run.session
 const clue=c.clues.find(k=>k.id===now.pending[0])
 const bias=now.commits.length&&!run.alternative
 const hp=rules.stability(c,now),fog=Math.round(100*rules.veil(c,now))
 const plate=`<svg class="engraving" aria-hidden="true" viewBox="-180 -180 360 360">
 <circle r="178"/><circle r="169"/><circle r="108"/><circle r="104"/>
 ${Array.from({length:144},(_,i)=>`<path transform="rotate(${i*2.5})" d="M0 -177v${i%9?3:8}"/>`).join('')}
 ${Array.from({length:8},(_,i)=>`<g transform="rotate(${22.5+i*45})"><path d="M0 -169V-146m0 17v21M0 -143l3 6-3 6-3-6Z"/></g>`).join('')}
 </svg>`
 const wheel=sectors.map(([label,...ids],i)=>{
  const angle=i*Math.PI/4
  return `<button class="orb ${ids.every(asked)?'done':''}" data-go="sector" data-value="${i}" aria-pressed="${i===run.sector}" style="left:${50+39*Math.sin(angle)}%;top:${50-39*Math.cos(angle)}%"><b>${'LQQOPERA'[i]}</b>${label}</button>`
 }).join('')
 const pool=run.sector===8?c.questions.slice(3,13).map(q=>q.id.slice(2)):sectors[run.sector].slice(1)
 const prompts=pool.map(id=>act('question',(asked(id)?'↺ ':'')+question('q-'+id).ask,'q-'+id,'prompt')).join('')
 let panel=prompts
 if(clue)panel=`<strong>解讀線索 · 哪一類${clue.tell.dir>0?'更像':'較不像'}？</strong>${choices('interpret')}`
 else if(now.needCommit)panel='孟拓：你最擔心哪一類？'+choices('suspect')
 else if(bias)panel=trial+' · 別只看見'+form(now.commits[0].form)+'。還要查證哪一類？'+choices('other',now.commits[0].form)
 const paused=clue||now.needCommit||bias
 if(!paused)panel+=act('sector',run.sector===8?'收起問句 ↑':'展開全部問句',run.sector===8?0:8,'expand')
 const bar=(name,num,cls)=>`<div class="${cls}">${name}<output>${num}%</output><div class="track" role="meter" aria-label="${name}" aria-valuenow="${num}"><i style="width:${num}%"></i></div></div>`
 const apparition=heroes?chapterState(islands.indexOf(isle)):null
 const header=who+'　'+c.patient.age+' 歲　／　'+String(Math.floor(now.time/60)).padStart(2,'0')+':'+String(now.time%60).padStart(2,'0')
 const body=`<div class="encounter">
 <div class="meters">${bar('穩定度',hp,'life')}${bar('面紗',fog,'mist')}
 <button data-go="bell" ${now.bell||clue||now.needCommit?'disabled':''}>${now.doctorHere?'已到場':now.bell?'已通報':'敲值班鐘'}</button></div>
 <div class="plateTitle"><span>${isle.title.split("：")[0]}　／　病 室</span><span>${apparition&&apparition.level<4?'霧中未明':isle.shadow.name}</span></div>
 <div class="dial ${paused?'pause':''}">
 ${plate}<button class="vision" data-go="again" aria-label="${run.answer?'重播病人回答':'查看病人資料'}">
 <img class="moth" src="${isle.beast||moth}" alt="${isle.shadow.name}" style="opacity:${apparition?apparition.alpha:fog/100};filter:blur(${apparition?.blur||0}px)">
 <img class="rest" src="${c.portrait}" alt="${who}"><img class="talk" src="${c.speaking}" alt="">
 </button>
 ${paused?'<small>'+(clue?'辨讀證據':trial)+'</small>':wheel}</div>
 ${heroes?'<div class="signature"><img src="'+heroes[avatar].sprite+'" alt="">'+heroes[avatar].name+'　／　見習專科護理師</div>':''}
 <div class="reply" aria-live="polite">${run.line||'選一個方向，問問'+who+'。'}</div>
 <div class="actions">${panel}</div>
 ${heroes?storyButton(person,now,paused):''}
 <div class="tools">${act('log','手記 · '+now.asked.length)}${act('reflect','回顧線索')}</div></div>`
 const old=section.querySelector('.encounter')
 if(!old||!modal.open)show(header,body)
 else{
  document.querySelector('#heading').textContent=header
  section.innerHTML=body
  if(!matchMedia('(prefers-reduced-motion:reduce)').matches){
   for(const [cls,prev] of [['life',rules.stability(c,s)],['mist',Math.round(100*rules.veil(c,s))]]){
    const fill=section.querySelector('.'+cls+' i')
    fill.animate([{width:prev+'%'},{width:fill.style.width}],{duration:480})
   }
   section.querySelector(key==='sector'?'.actions':'.reply').animate([{opacity:.4},{opacity:1}],{duration:250})
  }
  if(paused||key==='question'||key==='other'||key==='interpret'||key==='sector'&&value==='0')modal.scrollTop=0
  if(key==='sector'&&value==='8')section.querySelector('.actions').scrollIntoView({block:'start'})
  if(button.matches(':focus-visible'))(section.querySelector('.actions button')||section.querySelector('.tools button')).focus({preventScroll:true})
 }
 animateScene(key,now.reads.at(-1)?.ok,Math.round(100*rules.veil(c,s))-fog)
}

// Effects only read the rendered scene. Replaying never dispatches a game action.
function animateScene(key,correct,change){
 const dial=section.querySelector('.dial')
 const vision=dial.querySelector('.vision')
 if(key==='bell'&&audio?.state==='running'){
  for(const [freq,volume] of [[587,.085],[1182,.034],[1761,.015]]){
   const tone=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime
   tone.frequency.value=freq
   gain.gain.setValueAtTime(volume,t)
   gain.gain.exponentialRampToValueAtTime(.0001,t+1.65)
   tone.connect(gain).connect(audio.destination)
   tone.start(t);tone.stop(t+1.7)
  }
 }
 if(matchMedia('(prefers-reduced-motion:reduce)').matches)return
 const cue=(node,frames,duration)=>node?.animate(frames,{duration,easing:'ease-out'})
 if(key==='question'){
  const line=section.querySelector('.reply')
  const count=Math.min(8,Math.max(3,Math.ceil(line.textContent.length/5)))
  for(const [selector,start] of [['.talk',1],['.rest',0]]){
   const img=vision.querySelector(selector)
   img.getAnimations().filter(a=>a.id==='speaking').forEach(a=>a.cancel())
   img.animate([{opacity:start},{opacity:1-start,offset:.53},{opacity:1-start}],
    {id:'speaking',duration:270,iterations:count,easing:'steps(1,end)'})
  }
  cue(line,[{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0)'}],380)
 }
 if(key==='sector'||key==='ask'){
  cue(section.querySelector('.actions'),[{translate:'0 8px'},{translate:'0 0'}],260)
 }
 if(key==='bell'){
  cue(section.querySelector('[data-go=bell]'),[{rotate:'0deg'},{rotate:'-10deg'},{rotate:'9deg'},{rotate:'-5deg'},{rotate:'0deg'}],550)
 }
 if(key==='suspect'||key==='interpret'){
  const bright=key==='interpret'&&correct
  cue(vision.querySelector('.moth'),[{translate:'0 0'},{translate:bright?'0 -3%':'0 2%',rotate:bright?'-4deg':'3deg'},{translate:'0 0'}],680)
 }
}
