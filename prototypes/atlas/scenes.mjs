import { islands } from './islands.mjs'
import { TALES, TALE_PARTS } from '../../app/src/data/tales.ts'
import { CANTOS, PERILS } from '../../app/src/data/odyssey.ts'
import { NIGHT } from '../../app/src/data/night.ts'
import { C01E } from '../../app/src/data/c01e.ts'
import { writeFileSync } from 'node:fs'
let pages = [`# 歸航記　｜　全篇演出腳本 01

製作用劇透稿。保留原作 48 例、十二篇故事、值班夜與終章第 49 例。新增旅程、追問、試驗、轉場及夥伴屬於本版提案。臨床內容為虛構教學素材，需臨床教師審閱。舞台指示不進入病歷。台詞、線索和回報依病例檔，範例回報僅供製作對照，玩家作答前隱藏。

## 序幕　燈未熄時

01　潮聲先入，靛色畫面中一盞船燈接近。按下「啟航」，海圖翻開。舊存檔顯示最近登岸處與「繼續」。側頁可開圖鑑、練習、字幕與減少動態。

02　普羅透斯在霧裡改變形狀，鏡頭只見水紋。旁白「${CANTOS[0].invoke}」一張寫著名字的紙落在公會木桌上。選六位角色之一，取名。試演使用伊安。

03　孟拓遞給你一盞燈。「你看得見他哪裡不舒服。至於為什麼，得聽他說。」鏡頭沿他的手移到委託板，選第一張委託，碼頭鐘響。

04　海圖按章點亮。第一章 01，第二章 02、03，第三章 04、05，第四章 06 至 08，第五章 09 至 12。同章可自由選島。此版提案在同章各島完成破劫後開下一章，舊存檔保留已開海域及病例，允許回補決戰。圖集可直接跳島審圖。

## 每一件委託的共用場次

每案依下列場次演出，分島頁列出各場替換內容。A 至 D 依序推進，跳過片頭直接落在 E，回顧可重播。每次存檔記島、案、已見證據、已通過試驗與當前戰鬥段落。求援鐘自接觸病人起始終有效，危急時中斷動畫並通報，保留推理進度。病室內不出現神話名詞。

1. 抵達　船首掠過近景 2 秒，以船燈接本案交通方式 3 秒，門把轉動 0.6 秒，室外聲逐漸被室內聲取代。後續案由船上手記轉入當地路程。每案換地點、光線與異象。
2. E 自由探索　俯視屋內，窗戶、床邊、藥袋與紀錄可查看。洗手、核對身分、說明來意。點床邊降到視線高度，值班鐘固定在手邊。生命徵象變動要重測並重排優先度。
3. D 問診　越過伊安右肩，病人看向他。先聽開放敘述。依 LQQOPERA 追問部位、性質、程度、起始、誘發、緩解、放射與伴隨症狀。按主訴調整，保留用藥、病史、生活與擔心。短停再開口，手記只寫已問內容。
4. C 身體評估　先說明並取得同意。從身體圖選部位與手法，線連回檢查卡，切至患者反應與客觀所見。隨時回 D 補問。未做的檢查保持未知。
5. F 星圖　拖動或點選假設，連上證據，排列可能性，另標不可漏掉的危險原因。G 天秤逐一看支持、反對與未確認。任何新資料都能改排序，未知不算反證。
6. Q＋P 計畫　象牙陶牌分檢查、檢驗、治療、處置。放進「現在」「同步」「再評估」三個船槽，說明目的與升級條件。只安排計畫。依病例已提供的回覆顯示結果，可回 F、G 修正。禁止把排牌演成已執行治療。
7. J 回報　前三案各一句摘要加一至兩個追問。第四案完整口試，依序交代情境、背景、判斷及建議，答辯危急程度、反證、處置順序與再評估。已通報的內容沿用，交班只補變化。
8. S1 床邊收尾　用白話說明已知、未知及接下來誰會照護。病人若仍在看門口，先問擔心，聽完再確認理解。點頭後與接手者確認交班。門關上，燈光留在屋裡。
9. S4 月下甲板　船離開岸邊。孟拓請你選一個想重來的瞬間。S3 手記把該次選擇與一條病例回饋並排。翻開本案故事頁，讓末句停留到玩家翻頁。S2 來信只在指定回航時出現，可稍後讀。
10. 第四頁展成完整長卷，可從頭讀或續讀末段。海面浮出三道門。T 依序問診、身體評估、鑑別診斷。每門以本島四案之一出題，要求說出選擇與理由。漏項時孟拓指向手記缺口，重試該門，已過的門保持亮起。

## 決戰共用場次

U　第三門開，先給完整空景，提燈照路，玩家點「走近」才出現第二幕。先聽異響，再看全身，再顯示名字和 100 格劫影血條。患者安全獨立處理。

V2　100 → 70。四位病人的原話依序回來。各選一條能改變判斷的發現，並指出最相像的兩例差在哪。V3 可翻「問、查、推、駁」四類證據。說明成立才觸發 V1 變形，避免用外觀透露答案。

V4　70 → 30。劫影重述本島的推理陷阱。玩家必須用原案反證拆解，提出還要補什麼。失手時孟拓用分島追問引導，回到剛才那一段。

V5　30 → 0。給陌生患者，變動一個關鍵條件，要求調整首要考量、不能漏掉的危險及下一步。分島頁只列出命題方向，新病例與評分鍵需另行編審。保留 C01E 給終章。

W　光沿裂紋散去，巨影縮成小夥伴。先拍牠靠近提燈，再切甲板上的小動作。能力永久收入圖鑑，出航可帶一位，隨行時啟用其輔助。隨時可查看已解鎖手記，夥伴不代答，求援永遠開放。`]
function scene(c,j){
 const best=o=>Object.values(o).find(a=>a.clue?.key)?.say || Object.values(o).find(a=>a.say)?.say
 const report=c.sbar.assessments.find(a=>a.score===2)?.text
 const explain=c.explain.find(a=>a.ok)?.text
 const teaching=c.debrief.teaching[0].text
 const line=c.answers['q-cc']?.say||best(c.answers)
 const finding=best(c.findings)
 if(![line,finding,report,explain,teaching].every(Boolean))throw Error(c.id)
 pages.push(`### ${c.id.toUpperCase()}　${c.title}　｜　${c.patient.name}

- E　${c.reading.lines.join('')}
- D　${line}
- C　${finding}
- F　${c.reading.prompts[0]}對照摘要「${c.summaries.reduce((a,b)=>a.score>b.score?a:b).text}」
- G　孟拓「如果只記住第一句，會漏掉什麼？」對照回饋「${c.summaries.find(a=>a.score===0)?.note||c.summaries.at(-1).note}」
- Q＋P　計畫完成後核對原案的回報要點，按條件選用。「${c.sbar.requests.filter(a=>a.ok).map(a=>a.text).join('」「')}」
- J　${j<3?'短報':'完整答辯'}參考句「${report}」追問「${c.reading.prompts.slice(j<3?-1:0).join('')}」
- S1　${explain}
- S4　${['你記得他進門時的樣子嗎？','有哪一句話，聽起來很像上一位？','你什麼時候改變了想法？','如果要陪下一位見習走這段路，你會提醒他什麼？'][j]}
- S3　${teaching}

[完整對話、檢查結果與評分依據](../../app/src/data/${c.id}.ts)`)
 return {title:c.title,name:c.patient.name,line,finding}
}
const transfer=[
'新旅人說搬貨後胸悶。第二次補述停下來仍不舒服。你會修改哪一項判斷？',
'新船員說夜裡喘。補上一段平躺時的描述，哪些安排要重新考慮？',
'患者只指著右下腹。回放六小時前的描述，請重新畫出疼痛路徑。',
'發燒患者帶著三包藥。揭開藥袋日期，重排症狀與用藥先後。',
'常頭痛的旅人拿出舊處方。這次的達峰速度和以往不同，該如何追問？',
'新工人堅持下午能回船。追加排尿改變的資訊，請重排優先度。',
'病人說走久腳痛。分別給左右足的檢查紀錄，說明下一步。',
'雙腳腫的患者先提到吃太鹹。再給一張夜間呼吸紀錄，哪些假設改變？',
'新來的患者起初只說排便不順。家人離開後他才提到顏色，請重新摘要。',
'轉介紙寫著過敏。揭露生命徵象趨勢後，先說明此刻的優先事項。',
'旅人說最近忙到吃不下。補上同桌者的描述，重新檢視食量與體重時間軸。',
'新乘客先說手麻，第二次在身體圖補上一塊區域。原來的定位還說得通嗎？'
]
let data=[]
for(const [i,d] of islands.entries()){
 const canto=CANTOS[i], p=PERILS[canto.perils[0]],cases=[]
 pages.push(`## ${d.no}　${canto.title}　｜　${d.symptom}

${canto.invoke}

${p.myth}`)
 for(const [j,l] of [...'abcd'].entries()){
 const id='c'+d.no+l,c=(await import('../../app/src/data/'+id+'.ts'))[id.toUpperCase()]
 if(c.complaint!==p.complaint)throw Error(id)
 pages.push(`**${TALE_PARTS[j]}　${d.travel[j]}**`)
 cases.push(scene(c,j))
 if(i===0&&j===1)pages.push('S2　林秋的女兒寄來一幅燈塔畫。伊安用拇指撫平摺痕，把畫夾進第一頁。')
 pages.push(TALES[p.complaint][j].cards.map(a=>a.text).join('\n\n'))
 }
 pages.push(`### T　${d.island}三重試驗

${d.trials.map((a,j)=>['問診','身體評估','鑑別診斷'][j]+'　'+a).join('\n\n')}

[空景](art/${d.key}-0.webp)　${d.lair}。游標停在提燈上。伊安「${d.quiet}」

[登場](art/${d.key}-1.webp)　${d.enter}　${d.boss}顯名。

V2　比較${cases.map(a=>a.name).join('、')}的原話與所見。

V4　${p.bias.name}。孟拓「${d.mentor}」補練「${p.next}」

V5　孟拓「${transfer[i]}」命題依據為「${p.trap}」

W　${p.pass}　收錄「${d.gift}」。${d.help}`)
 data.push({...d,cases,bias:p.bias.name,feedback:p.next})
}
pages.push('## 歸航　｜　大霧值班夜\n\n十二位夥伴回到船上。鏡頭越過牠們的背，熟悉的燈塔一片漆黑。船門打開，切到公會門廳。')
for(const n of NIGHT)pages.push('### '+n.title+'\n\n'+[...n.intro.map(a=>a.text),...n.arrivals.map(a=>a.name+'「'+a.says+'」'+a.see),n.ask,n.then.ask,...n.after.map(a=>a.text)].join('\n\n'))
pages.push('燈塔樓梯傳來油壺碰撞聲。這次沒有劫影，也沒有血條。伊安蹲下來，等守燈人把話說完。')
scene(C01E,3)
pages.push('## 尾聲　｜　十二斧之試\n\n'+CANTOS[12].lines.at(-1)+'\n\n回到片頭同一個機位。船燈一盞接一盞。手記翻到最後，浮出玩家取的名字。字幕後開放十二斧之試。\n\n'+CANTOS[13].lines.join('\n\n'))
writeFileSync('SCENES.md',pages.join('\n\n')+'\n')
writeFileSync('atlas.json',JSON.stringify(data,null,2))
