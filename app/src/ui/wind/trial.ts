import {caseById} from '../../data/index.ts';
import {answer,advance,startRun,endings,validRun,solved,type Run} from '../moth.ts';
import {heights,callOf,detail,sequence,type Stop} from './course.ts';

// The cases remain authoritative. No answer in this encounter performs a
// clinical action or changes a score. The fourth account belongs to the mentor.
export const folios=[...heights,'c02d'].map(id=>caseById(id));
const [a,b,c,d]=folios;
export const sections=['聽風之門','望風之門','風門答辯','四方回聲','收緊銀結','陌生船員'];
export const matched=[2,0,3,1];
export const gates=['聽清原話','查對兩側','補上回報','四頁歸位','銀線歸束','西風歸航'];
export type Beat={line:string;ask:string;options:string[];answer:number;hint:string;reason:string};
export const watchLine=d.sbar.requests.find(x=>x.id==='r-watch')!.text;
const read=(id:string,k:string)=>caseById(id).questions.find(row=>row.id==='q-'+k)!.ask;

export function challenges(stops:Stop[]):Beat[]{
 const wind=matched.map(i=>detail(folios[i].id,'chest-listen'));
 const account=stops.find(s=>s.session.caseId===a.id);
 const first=account&&sequence(account)[0];
 const tiles=['t-ecg','t-glucose','t-cxr','t-blood'].map(id=>a.tests.find(v=>v.id===id)!);
 const focus=first?tiles.findIndex(x=>x.id===first.id):-1;
 const tile=focus>=0?tiles[focus]:tiles[2];
 const reports=['a-unknown','a-ptx','a-strain'].map(id=>d.sbar.assessments.find(x=>x.id===id)!);
 return [
  {line:'駱松「'+callOf(a.id,'cc')+'」',ask:'想聽他描述睡下以後的情形，你會接哪一句？',
   options:['您是幾個禮拜前開始喘的？','您走一段路，需要停幾次？',read(a.id,'radiate')],answer:2,
   hint:'他說「越來越喘」。試著把問題放到床邊，讓他說說一整夜。',reason:'駱松「'+callOf(a.id,'radiate')+'」'},
  {line:'霍樟「'+callOf(b.id,'radiate')+'」',ask:'兩位都在夜裡醒來。哪一行把差別寫清楚了？',
   options:['駱松喘醒，霍樟咳醒。','駱松咳醒，霍樟喘醒。','兩人都得坐起來才能再睡。'],answer:0,
   hint:'把「醒來」前後的動詞也留下來。',reason:'駱松坐在床邊才緩下來。霍樟說，他咳醒了，平躺和坐著差不多。'},
  {line:'霍樟「'+callOf(b.id,'character')+'」',ask:'哪張身評卡記下了他呼吸時怎麼用力？',
   options:[a,c,b].map(p=>detail(p.id,'look')),answer:2,
   hint:'想一想燻魚坊的師傅，手撐在哪裡、嘴唇怎麼動。',reason:'霍樟　'+detail(b.id,'look')+'。'},
  {line:'柯蒲咳嗽時按著右胸。岳楊也指了右邊。',ask:'翻開孟拓的出診信。兩人右側的叩診結果怎麼記？',
   options:['柯蒲右下過度反響，岳楊右側實音。','柯蒲右下實音，岳楊右側過度反響。','兩人右邊都是實音，左邊都正常。'],answer:1,
   hint:'打開四頁手記，對照「叩聽」這一行。兩個人指的地方很近。',reason:'柯蒲　'+detail(c.id,'chest-listen')+'。岳楊　'+detail(d.id,'chest-listen')+'。'},
  {line:'岳楊「'+callOf(d.id,'onset')+'」',ask:'交班信少了一行。哪項所見最能交代左右差異？',
   options:[d,c,b].map(p=>detail(p.id,'chest-touch')),answer:0,
   hint:'找出索具工的那一頁。左、右兩邊說話時的震動一樣嗎？',reason:'岳楊　'+detail(d.id,'chest-touch')+'。'+detail(d.id,'chest-listen')+'。'},
  {line:'孟拓「'+detail(d.id,'vitals')+'。右邊呼吸音幾乎聽不到。」',ask:'你會怎樣向醫師說明判斷、現況和擔心的變化？',
   options:reports.map(x=>x.text),answer:reports.findIndex(x=>x.score===2),
   hint:'只念數字，聽的人會知道你正在擔心什麼嗎？',reason:'岳楊的回報要點　'+reports.find(x=>x.score===2)!.text},
  ...folios.map((p,i)=>({
   line:p.patient.name+'「'+callOf(p.id,i===0?'factors':i===1?'character':'onset')+'」',ask:'替'+p.patient.name+'找回叩診與聽診的那一頁。',
   options:wind,answer:matched.indexOf(i),
   hint:['翻開駱松那頁，比一比兩邊的肺底。','霍樟的那頁記著吐氣拉得多長。','看看拍賣人右下胸的紀錄。','讀孟拓那封信，找出索具工左右兩邊的差別。'][i],
   reason:p.patient.name+'　'+detail(p.id,'chest-listen')+'。'
  })),
  {line:'風袋蛙「都說右邊痛，兩封信抄成一封就好啦！」',ask:'孟拓在岳楊的出診信末圈了三項變化。哪一組和信上相同？',
   options:['血壓、呼吸次數和血氧','血壓、頸靜脈和心跳','血壓、頸靜脈和氣管位置'],answer:2,
   hint:'翻開四頁手記，在岳楊那頁往下讀到「信末」。留意孟拓提到的位置。',reason:'第一道銀結鬆開了。孟拓在信上圈出血壓、頸靜脈和氣管的位置。'},
  {line:'風袋蛙把駱松的陶牌打散了。',ask:focus>=0?'你替老船長先送出了哪一張檢查牌？':'孟拓在老船長的抄本裡，先排了哪一張檢查牌？',
   options:tiles.map(x=>x.label),answer:focus>=0?focus:2,
   hint:focus>=0?'在四頁手記選駱松，按「重播安排」。看清楚第一張。':'翻開駱松的抄本，找「第一張陶牌」。',reason:focus>=0?'第一張是「'+tile.label+'」。順序取自你的手記，分數照舊。':'孟拓的抄本以「'+tile.label+'」開頭。'},
  {line:'孟拓「你選了'+tile.label+'。你希望這份資料回答什麼？」',ask:'哪個問題和這一張檢查牌相符？',
   options:['心臟輪廓和兩邊肺野有什麼變化？','指尖那一滴血測到的血糖是多少？','血球、BNP 和動脈血氣的數值呢？','心電圖記下了怎樣的心律？'],answer:[3,1,0,2][focus>=0?focus:2],
   hint:'只看這張牌能提供什麼資料。先別把其他陶牌上的結果搬過來。',reason:'第二道銀結鬆開了。說得出檢查要回答的問題，就不必跟著風把整袋陶牌全倒出來。'},
  {line:'新船員「我夜裡也會喘，跟老船長一樣。」',ask:'要讓他自己描述昨晚的情況，你會怎麼問？',
   options:['昨晚也得墊三個枕頭，才比較好睡嗎？','昨晚怎麼醒的？躺著和坐起來有什麼不同？','昨晚是喘到睡不著，後來坐起來才好的吧？'],answer:1,
   hint:'把老船長的枕頭留在他的故事裡。',reason:'留一個空白，讓眼前這位船員把話說完。'},
  {line:'新船員「我是咳醒的。我躺著跟坐著，沒差多少。」',ask:'這句話讓你想改掉哪項安排？',
   options:['另開一頁記下咳醒，再逐張核對陶牌要問的問題。','先沿用老船長的安排，等問完枕頭的數目再調整。','拿霍樟的安排替換老船長的，兩人都是咳醒的。'],answer:0,
   hint:'一樣的「咳醒」，足夠借用另一個人的整排陶牌嗎？',reason:'最後一道銀結鬆開。你把船長的手記闔上，替這位船員重新寫了第一行。'}
 ];
}

// Reconstruct legal choices rather than trusting a serialized scene name.
// This also prevents double taps, spent matches and forged victories on import.
export function validWind(value:unknown,qs:Beat[]):value is Run{
 if(!validRun(value,qs)||value.events.length>qs.reduce((n,q)=>n+q.options.length,0))return false;
 let replay=startRun(false);
 for(const event of value.events){
  if(solved(replay,qs))replay=advance(replay,qs);
  if(replay.scene==='cave')replay={...replay,scene:'play'};
  if(replay.step!==event.step)return false;
  const next=answer(replay,event.pick,qs);
  if(next===replay)return false;
  replay=next;
 }
 if(value.scene==='intro')return replay.step===0;
 if(replay.scene==='play'&&replay.step===value.step&&value.scene==='play')return true;
 if(!endings.includes(replay.step)||!solved(replay,qs))return false;
 replay=advance(replay,qs);
 return replay.step===value.step&&(replay.scene===value.scene||
   replay.scene==='cave'&&(value.scene==='reveal'||value.scene==='play')||
   replay.scene==='won'&&value.scene==='log');
}
