import {caseById} from '../../data/index.ts';
import type {Session} from '../../core/types.ts';
import {clueOf} from '../../core/engine.ts';
import {painting} from '../lantern.ts';

export const coast=['c01a','c01b','c01c'];
export const heights=['c02a','c02b','c02c'];
export type Stop={session:Session;note:string;plans?:Record<string,string>};
export const aeolian=(name:string)=>painting('voyage/aeolia/'+name+'.webp');
export const secondIsland=(id:string)=>heights.includes(id);
export const reminders=[
 '駱松怕自己走不到送孫子出海的碼頭。下次我會問，從家門口到船邊，要歇幾回？',
 '霍樟說怕插管時，我想停一下，等他喘口氣，再聽他說。',
 '柯蒲放不下後天的拍賣。下回我會問，他想請誰先替他接手。'
];
export const windowViews=[
 '靠窗的繩結鬆了一圈，港裡的帆卻繃得像鼓面。',
 '近處的葉輪往左，遠處那座往右。麥穗在小徑上碰了頭。',
 '橋燈一盞盞消失在霧裡。雨絲忽然離開窗沿，往上飛去。'
];
export const travel=[
 {title:'晴空',place:'浮島下港',cue:'船正逆風貼岸。桅頂那面旗，卻一動也沒動。'},
 {title:'雲起',place:'風車原',cue:'兩座風車，轉向竟然相反。'},
 {title:'細雨',place:'雲橋',cue:'石縫底下有風。提燈的火苗，朝上竄了一截。'},
 {title:'雷雨',place:'風門',cue:'吊籃越過雲頂。所有的帆，在同一刻繃緊了。'},
 {title:'風歇',place:'歸航',cue:'這一次，讓西風送我們回家。'}
];
export const tides=[
 {title:'雲起　·　第二站',line:'駱松的孫子把椅子拉到床邊，陪他看海。門外傳來一聲急喊，燻魚坊的霍師傅連走到門口都得停下來。',action:'騎驢前往風車原'},
 {title:'細雨　·　第三站',line:'雨點敲上葉輪。漁市的拍賣聲斷了，同行扶著柯蒲，正在雲橋另一頭等你。',action:'提燈走過雲橋'},
 {title:'雷雨　·　風眼神殿',line:'三頁手記被捲到窗上，銀線卡進紙縫。孟拓從碼頭趕來，帶了第四封信。',action:'乘吊籃前往風門'}
];
export const prompts=['駱松說的那個晚上，你記得多少？','霍樟說話時，在哪裡停了下來？','柯蒲先發燒，還是先喘？'];
export const callOf=(id:string,key:string)=>caseById(id).questions.find(q=>q.id==='q-'+key)!.answer;
export const detail=(id:string,key:string)=>clueOf(caseById(id),'c-'+key).text;
export const stops=(previous:Stop[],current:Stop):Stop[]=>[...previous,{session:current.session,note:current.note,plans:current.plans}];

// Only read committed tiles. Session.ordered is the engine's immutable order,
// including ties within the same time slot. An unconfirmed draft is never replayed.
export function sequence(stop:Pick<Stop,'plans'|'session'>){
 const c=caseById(stop.session.caseId);
 return stop.session.ordered.flatMap(o=>{
  const test=c.tests.find(t=>t.id===o.id);
  return test?[{id:o.id,slot:stop.plans?.[o.id]||'已提出',label:test.label}]:[];
 });
}

export const handover=[
 {ask:'我聽到他說「吸不飽」。哪一句能補上夜裡的變化？',source:'radiate',
  choices:['兩隻腳腫了，現在連鞋都穿不下。','半夜喘醒，坐在床邊十幾分鐘才緩下來。','走到公會的路上得停兩次。'],correct:1,hint:'他是怎麼醒的？醒來以後做了什麼？'},
 {ask:'霍師傅一句話得分三次說。想問清楚他最費力的是哪一段，你會接哪一句？',source:'character',
  choices:['吸氣難，還是吐氣難？','胸口悶，還是會刺痛？','坐著喘，還是躺著喘？'],correct:0,hint:'他只能斷斷續續地答。先把問題縮短，讓他指出吸或吐。'},
 {ask:'回報病程時，哪一句保留了事情發生的順序？',source:'onset',
  choices:['四天前開始喘，前天才發燒。','前天發燒、咳嗽和喘一起出現。','四天前先發燒咳嗽，前天才開始喘。'],correct:2,hint:'把他說的「四天前」和「前天」各放回一句話裡。'}
];
