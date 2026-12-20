const output=process.env.HARBOR_OUTPUT || '/workspace'
import {readFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const scenes=[
['S1','最後一頁','整理 SBAR，將待追蹤的事項交給接手團隊。'],
['S2','燈塔來信','旅途中的一封信，回應林秋當晚的牽掛。'],
['S3','臨床圖鑑','對照已掌握與遺漏的證據，收進個人圖鑑。'],
['S4','歸航之夜','離港後，和孟拓回看讓你改變判斷的那一刻。'],
['T','三重試煉','四幕與史書結束後，依序通過問診、身體評估、鑑別診斷。'],
['U','劫影現身','走進巢穴，獨眼蛾才破繭現身。'],
['V1','四種型態','辨認疾病後才揭露型態，保留推理的空間。'],
['V2','幻影戰場','選兩位胸痛病人，找出改變優先順序的差異。'],
['V3','證據對決','決定要追問、評估，還是提出判斷或反證。'],
['V4','打破迷思','找出一條會讓你質疑原先假設的線索。'],
['V5','未知旅人','面對沒見過的病人，重新掌握胸痛的危險訊號。'],
['W','多元之眼','破劫後，原本沉重的鐵翼變成掌心的一點光。']]
const dir=process.env.HARBOR_ART ? process.env.HARBOR_ART+'/' : '/workspace/choices/'
const previous=process.env.HARBOR_COMPARE
const originals=previous?scenes.map(([code])=>'data:image/webp;base64,'+execFileSync('convert',[previous+'/'+code+'.png','-quality','84','webp:-'],{maxBuffer:1e7}).toString('base64')):[]
const frames=scenes.map(s=>[...s,'data:image/webp;base64,'+execFileSync('convert',[dir+s[0]+'.png','-quality','90','webp:-'],{maxBuffer:1e7}).toString('base64')])
writeFileSync(output+'/ithaca.html',readFileSync('template.html','utf8').replace('FRAMES',()=>JSON.stringify(frames)).replace('ORIGINALS',()=>JSON.stringify(originals)))
const arts=['V2','V4','V5','W'].map(k=>frames.find(f=>f[0]===k)[3])
writeFileSync(output+'/duel.html',readFileSync('duel.html','utf8').replace('ARTS',()=>JSON.stringify(arts)))
