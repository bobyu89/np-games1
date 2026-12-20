// The duel tests the interpretation of the supplied stories. No patient state,
// formal score or unlock is mutated here. Each event belongs to just one beat.
export const sections=['問診之門','身評之門','鑑別之門','辨認差異','拆穿偏見','陌生旅人'];
export const endings=[1,3,5,10,12,14];
export const section=(step:number)=>endings.findIndex(n=>step<=n);
export type Entry={step:number;pick:number};
export type Run={scene:'intro'|'play'|'cave'|'reveal'|'won'|'log';step:number;events:Entry[]};
export const startRun=(intro=true):Run=>({scene:intro?'intro':'play',step:0,events:[]});
export type RecordPage={id:string;name:string;quote:string;clues:Record<string,string>};
export type CarriedNote={id:string;clues:string[];note:string};
type Question={line:string;ask:string;options:string[];answer:number;hint:string;reason:string};
export function beats(pages:RecordPage[]):Question[]{
 const [a,b,c,d]=pages;
 const voices=[a.clues['c-duration'],b.clues['c-factors'],c.clues['c-onset'],d.clues['c-onset']];
 const order=[2,0,3,1];
 return [
  {line:'林秋「這兩個禮拜爬坡就會悶，停下來幾分鐘就好。」',ask:'要比較今天和以往，還要問哪一句？',
   options:['這兩週都在哪一段坡道上發作？','今天發作後，停下來多久才緩解？','今天搬的銅燈和以前一樣重嗎？'],answer:1,
   hint:'以前停下來會好。把今天的情形接在這句話後面。',reason:'追問這一次休息後的變化。'},
  {line:'林秋「今天傍晚搬銅燈的時候又來了，這次沒有退。」',ask:'哪一行手記最忠於他的原話？',
   options:['這兩週每次發作，休息後都沒有緩解。','這次和過去一樣，休息後已經緩解。','過去停下來會好，這一次仍然不舒服。'],answer:2,
   hint:'把「過去」和「今天」分開寫，別用同一個結果概括兩次。',reason:'林秋以前休息會好，這次沒有退。時間順序改變了故事。'},
  {line:'簡晴說，抬左手時左胸會刺痛。',ask:'想核對按壓是否能重現原來的痛，該翻哪一張身評卡？',
   options:['胸廓與按壓','兩手血壓脈搏','胸部叩診與聽診'],answer:0,
   hint:'留意想核對的是疼痛能否重現，還是循環、呼吸的變化。',reason:'查看記錄胸壁按壓反應的那一頁。'},
  {line:'兩張身評卡都記錄了按壓的反應。',ask:'哪一組對照和手記相符？',
   options:['林秋和簡晴都能重現原來的痛。','林秋沒有重現，簡晴重現了原來的痛。','林秋能重現，簡晴沒有重現。'],answer:1,
   hint:'翻開手記，逐一看林秋和簡晴的「查」。兩人做的是同一項評估。',reason:'同樣的按壓，兩人的反應不同。這是比較線索，單靠這一項還不能定案。'},
  {line:'莫桐和阮舟都提到痰裡帶血。阮舟是孟拓帶來的補充案例。',ask:'想知道兩次胸痛是否有相同的病程，先比什麼？',
   options:['兩個人的工作地點','兩人是否都能指出疼痛的位置','從開始不舒服到最痛，分別過了多久'],answer:2,
   hint:'先比較症狀是怎麼開始的，再回頭看相同的描述。',reason:'先把症狀的時間軸排出來。'},
  {line:'莫桐慢慢痛了一個多月。阮舟走下跳板時，胸痛一下子到了頂。',ask:'這兩句話能支持哪個判斷？',
   options:['起病速度不同，需要分別推敲可能的原因。','兩人都有相同的伴隨症狀，可以合併成同一病程。','兩人開始痛的時間不一樣，已能確定病因不同。'],answer:0,
   hint:'把已經觀察到的差異，和還需要查證的原因分開。',reason:'一個緩慢、一個突然。共同的線索不能取代各自的病程。'},
  ...pages.map((p,i)=>({
   line:p.name+'「'+p.quote+'」',ask:'找回屬於'+p.name+'的那一頁。',
   options:order.map(j=>voices[j]),answer:order.indexOf(i),
   hint:['翻開林秋的手記，留意這回胸悶持續的時間。','找一找簡晴抬手和轉身時怎麼說。','莫桐回想起最早不舒服的日子了嗎？','孟拓帶來的手記裡，阮舟是怎麼發作的？'][i],
   reason:p.name+'　'+voices[i]
  })),
  {line:'獨眼蛾「林秋和簡晴，都是搬完貨才痛的。」',ask:'哪組原文真正區分了兩人的動作反應？',
   options:['林秋搬銅燈，簡晴卸重箱。','林秋轉身不受影響，簡晴轉身會刺痛。','林秋是燈匠，簡晴是搬運工。'],answer:1,
   hint:'牠刻意強調共同的背景。找出做相同動作時，兩人的感受。',reason:'一人轉身不影響，一人轉身會痛。四張手記終於各自歸位。'},
  {line:'獨眼蛾「他只是搬東西拉傷了。」',ask:'牠把簡晴的反應套在林秋身上。找出林秋自己的反證。',
   options:['傍晚搬燈時發作','同伴扶他到病室',a.clues['c-chest-touch']],answer:2,
   hint:'注意牠偷換了誰的身評。打開手記，比較兩張「查」。',reason:'林秋的按壓反應和簡晴不同。'},
  {line:'孟拓「還有哪一點值得追問？」',ask:'要補足剛才的比較，哪個問題最有用？',
   options:['轉身、呼吸或休息時，胸悶有什麼變化？','搬的銅燈平常放在哪個架子上？','同事看到你搬燈時，是在幾點？'],answer:0,
   hint:'讓兩位病人都有機會描述同一個動作對症狀的影響。',reason:'回到林秋自己的描述，動作和呼吸都沒有改變胸悶。先把其他可能留下來。'},
  {line:'陌生旅人「我剛搬完箱子，胸口就悶了。」',ask:'你手上只有這句話。怎麼開始這一頁？',
   options:['先記為搬重物後拉傷，查明箱子的重量。','記下發作情境，追問停下來之後的變化。','先照林秋的經歷，記下這兩週反覆發作。'],answer:1,
   hint:'上一位病人的回答，不能代替眼前這個人說話。',reason:'讓新旅人自己補上下一句。'},
  {line:'陌生旅人「我已經停下來了，現在還是很悶。」',ask:'他補了這句話。你會怎麼修正手記？',
   options:['把停下來記成症狀已改善，補問當時的姿勢。','保留原先拉傷的判斷，補上休息的地點。','改記休息後仍悶，重新評估，回報這項變化。'],answer:2,
   hint:'哪一句話是新資料？它推翻了原先哪個假設？',reason:'他說停下來仍悶。用新證據修正第一個想法，才能看見眼前這個人。'}
 ];
}
export const solved=(r:Run,qs:Question[])=>r.events.some(e=>e.step===r.step&&e.pick===qs[e.step].answer);
export const errors=(r:Run,qs:Question[])=>r.events.filter(e=>e.pick!==qs[e.step].answer);
export function usedPage(r:Run,pick:number,qs:Question[]){
 return r.step>=6&&r.step<=9&&r.events.some(e=>e.step>=6&&e.step<r.step&&e.pick===pick&&qs[e.step].answer===pick);
}
export function answer(r:Run,pick:number,qs:Question[]):Run{
 const q=qs[r.step];
 if(r.scene!=='play'||!q||!Number.isInteger(pick)||!q.options[pick]||solved(r,qs))return r;
 if(usedPage(r,pick,qs)||r.events.some(e=>e.step===r.step&&e.pick===pick))return r;
 const events=[...r.events,{step:r.step,pick}];
 return {...r,events,step:r.step+Number(pick===q.answer&&!endings.includes(r.step))};
}
export function advance(r:Run,qs:Question[]):Run{
 if(r.scene!=='play'||!solved(r,qs))return r;
 if(r.step===14)return {...r,scene:'won'};
 return {...r,step:r.step+1,scene:r.step===5?'cave':'play'};
}
export function life(r:Run,qs:Question[]){
 const done=r.step+Number(solved(r,qs));
 return done<11?100:done<13?70:done<15?30:0;
}
export function validRun(value:unknown,qs:Question[]):value is Run{
 if(!value||typeof value!=='object')return false;
 const r=value as Run;
 if(!['intro','play','cave','reveal','won','log'].includes(r.scene)||!Number.isInteger(r.step)||!qs[r.step]||!Array.isArray(r.events))return false;
 if(r.scene==='intro')return !r.events.length&&r.step===0;
 if((r.scene==='cave'||r.scene==='reveal')&&r.step!==6)return false;
 let cursor=0;
 for(const event of r.events){
   if(!event||event.step!==cursor||!Number.isInteger(event.pick)||!qs[cursor]?.options[event.pick])return false;
   if(event.pick===qs[cursor].answer)cursor++;
 }
 if(r.scene==='won'||r.scene==='log')return cursor===qs.length&&r.step===qs.length-1;
 if(r.scene==='cave'||r.scene==='reveal')return cursor===6&&r.events.at(-1)?.step===5;
 return cursor===r.step||cursor===r.step+1&&endings.includes(r.step);
}
