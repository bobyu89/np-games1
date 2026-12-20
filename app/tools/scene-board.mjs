import {execFileSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
const rows=[
['開場','首頁','海面留空給標題，帆船偏左。首要動作只放啟航或續玩。','角色、目的地、進度','歸航書頁-1152',21],
['開場','章回古書','從左上起筆。寬螢幕左文右圖，手機上方看港灣、下方讀書頁。留靜音、全文與出發。','章回、五行短文、插圖筆跡、音樂','歸航書頁-1152',19.8],
['開場','晴天入港','從船尾側面看見島，近岸木樁掠過鏡頭。第一回讓玩家先記住歸航燈。','船帆、天空、目的地、聲景','歸航書頁-1152',23.8],
['開場','雷雨航路','第一人稱只用在短暫險境。船燈在右下，地平線保持可辨。正式導入前須提供減少動態及無閃光替代。','風浪強度、照明、音效與替代鏡頭','雷雨視角-v2',3.5],
['開場','推門','木棧道收向中央，雙扇門打開後直接露出病室。重看不改病例時間。','建築、門框、入室場景','歸航書頁-1152',29],
['照護','病室探索','左床右桌，支援鈴固定在高處。用視線和物件位置引導洗手、核對及說明。','患者、床位、病歷、可點物件','E'],
['照護','床邊問診','雙人遠景，病人在左，玩家肩背在右。對話留三個自然問句，手冊收納全部題目。','問句、回答、表情、線索與通報狀態','D'],
['照護','身體評估','看清患者與評估位置。先取得同意，再打開檢查工具。結果寫入手記，保留補問。','姿勢、區域、評估、檢查發現','C'],
['推理','鑑別星圖','以星座標出假設。由玩家連證據，原話、來源與推論分開呈現。','候選診斷、來源及證據關聯','F'],
['推理','證據天秤','兩側放支持與反證。資料缺口留空，允許回床邊補問。','支持、反證、缺口、理由','G'],
['推理','措施調度','陶牌放進現在、同步及再評估。提供按一下排牌。清楚區分計畫、提出與結果。','牌庫、目的、先後、回覆、升級條件','QP'],
['推理','向醫師回報','回報時留下手記可查。一次顯示一個追問，選完再往下。','回報選項、追問、證據、判定規則','J'],
['收束','床邊說明與交班','切回患者眼睛的高度。用白話交代已知、未知和下一步，讓玩家確認交班。','已知資料、掛心事、交班內容','S1'],
['收束','甲板回望','床邊聲音漸退，海面再出現。孟拓只問一個與本局相關的問題。','本局決定、回顧片段','S4'],
['收束','反思手記','左右對讀自己當時的選擇與回饋，選一句帶走。完整成績可另外查閱。','實際行動、回饋、反思句','S3'],
['收束','條件來信','符合後日談條件才打開信件，玩家持信閱讀。','觸發條件、署名、後續去向','S2'],
['試煉','三重試驗','三道門分別回顧問診、身評與推理。錯誤只補該門，保留已完成的門。','病例片段、理由、補練路徑','T'],
['試煉','循金絲進巢穴','先給空景，提燈照出絲線。靠近後浪聲停止，才讓首領出現。','空景、怪物、燈色、出場聲','U'],
['試煉','證據手記','玩家隨時能看自己問過與查過的內容。缺項可見，答案不靠顏色提示。','問、查、推、駁的原始紀錄','V3'],
['試煉','四案比較','正式章節並排四案原話。選出相似兩案，再找出區分兩者的證據。','同島四案、關鍵差異','V2'],
['試煉','首領變化','證據成立才讓外殼崩解，視線始終留在首領。','階段、正確觸發、轉形動作','V1'],
['試煉','反駁','獨眼蛾說出偏見，玩家指出反例，答錯僅重試本擊。','偏見句、反例、追問','V4'],
['試煉','轉用','陌生旅人改變一個條件，重新確認假設。正式版須有獨立審核的評分鍵。','新案、不可漏項、下一步、理由','V5'],
['試煉','解咒與收藏','金絲退去，船伴落在提燈上。回海圖前先讓玩家讀完一句結語。','船伴、能力、章節條件、下一站','W']
];
const dir='../handoff/preview/';
const cards=rows.map(([section,title,shot,values,file,time],i)=>{
 const tag=i===3?'比較試片':i===0?'取景示意':time?'遊戲錄影':(['S2','T','V2'].includes(file)?'正式版預留':'原始分鏡');
 const img=execFileSync('ffmpeg',['-loglevel','error',...(time?['-ss',String(time)]:[]),'-i',time?dir+file+'.mp4':'../handoff/references/'+file+'.png','-vf','scale=560:-2','-frames:v','1','-f','image2pipe','-vcodec','mjpeg','-q:v','4','-']).toString('base64');
 return `<article data-s="${section}"><img alt="${title}" src="data:image/jpeg;base64,${img}"><div><small>${String(i+1).padStart(2,'0')}　${section}　·　${tag}</small><h2>${title}</h2><p>${shot}</p><aside>可替換　${values}</aside></div></article>`;
}).join('');
writeFileSync(dir+'歸航記-美術分鏡.html',`<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>歸航記｜第一島美術分鏡</title><style>*{box-sizing:border-box}body{background:#102824;color:#f7ebc9;margin:0 auto;width:min(1200px,94%);padding:42px 0;font:17px/1.7 Georgia,'Microsoft JhengHei',serif}header{max-width:850px}h1,h2,p{margin:8px 0}small,h1{color:#eec580}nav{position:sticky;top:0;background:#102824f7;padding:14px 0;display:flex;gap:6px;flex-wrap:wrap}button{font:inherit;font-size:15px;padding:6px 11px;color:inherit;background:none;border:1px solid #ab8e59;border-radius:4px;cursor:pointer}button[aria-pressed=true]{background:#f3cc88;color:#132d27}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(330px,100%),1fr));gap:18px}article{border:1px solid #9678438c;background:#173932;overflow:hidden;border-radius:7px}img{display:block;width:100%;aspect-ratio:16/9;object-fit:contain;background:#0a1918}div{padding:16px 20px}aside{font-size:15px;color:#b8d4c5;border-top:1px solid #81978866;padding-top:10px;margin-top:14px}</style>
<header><small>歸航記　／　美術審閱稿　01</small><h1>伊塔洛斯 · 鐘聲之前</h1><p>先確認每一幕的鏡頭與操作，再帶入不同病人的故事。原始分鏡中的文字只示意位置，遊戲會依當局紀錄更新。雷雨為獨立試片，單案試玩略過來信、三重試驗和四案比較。</p><p>共用墨綠、舊金與紙色。人物表情和手勢優先留在畫面裡。點按至少留 44 像素，文字過長可捲動，轉場可略過。臨床內容、判定及分數另行核對。</p></header>
<nav>${['全部','開場','照護','推理','收束','試煉'].map((s,i)=>'<button aria-pressed="'+(i===0)+'">'+s+'</button>').join('')}</nav><main>${cards}</main><script>document.querySelectorAll('button').forEach(b=>b.onclick=()=>{document.querySelectorAll('button').forEach(k=>k.setAttribute('aria-pressed',k===b));document.querySelectorAll('article').forEach(a=>a.hidden=b.textContent!=='全部'&&a.dataset.s!==b.textContent);document.querySelector('nav').scrollIntoView()})</script></html>`);
