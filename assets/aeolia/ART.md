# 風的方向　原畫與動態分層

這一章沿用《歸航記》的水彩和粉彩筆觸。八件新原畫以專案原本的浮島、水彩診間與海圖為視覺參考，透過 Codex 內建 ImageGen 製作。每張圖旁邊的 JSON 保存實際提示詞、專案內參考圖路徑與透明背景設定。[完整紀錄](prompts.json) 可一次查八張。角色和文字沒有烘焙進病房底圖。

| 原畫 | 畫面用途 | 提示詞 |
|---|---|---|
| [浮島下港](zephyr.png) | 航程開頭的天際、遠崖與首頁。近處海水、碼頭和帆船另行繪製 | [zephyr](zephyr.json) |
| [風車原](highland.png) | 天空與遠方麥田。小路、麥穗、圍繩與相反轉向的葉輪有獨立景深 | [highland](highland.json) |
| [驢背視角](burro.png) | 透明前景，靠近鏡頭的耳朵與韁繩隨步幅起伏 | [burro](burro.json) |
| [雲橋和風門](cumulus.png) | 穿越雲橋與乘吊籃的遠景。兩段使用不同光線、視高與雨勢 | [cumulus](cumulus.json) |
| [風眼神殿](dais.png) | 祭臺與旅人的構圖。風袋蛙、銀繩、沙塵與解咒另行演出 | [dais](dais.json) |
| [霍樟的病房](room-zhang.png) | 麥田與風車。問診和評估使用同一個房間的不同鏡位 | [room-zhang](room-zhang.json) |
| [柯蒲的病房](room-pu.png) | 雨中的雲橋。窗前有分開製作的雨絲與燈光 | [room-pu](room-pu.json) |
| [西風](west-wind.png) | 航海日誌插畫，墨跡隨文字進度顯現 | [west-wind](west-wind.json) |

## 沿用的圖層

- 駱松的病房沿用 [浮島診間](../../app/public/voyage/lantern/room-frog.webp)。三名病人與岳楊出自[群島人物簿](../harbor-cast/ART.md)。問診、身體評估、交班與手記使用同一套角色。
- [劫影底圖](../../app/public/art/live/shadow-frog.webp) 和[船伴圖層](../companions/ART.md) 來自原有專案。風袋蛙的腹囊、前肢、關節和眼睛有分開的動作。回船的蛙、船舷和道具沿用 07。
- 黃昏回航的遠景出自[燈火原畫](../lantern/ART.md)。海面與近景由 [quay.js](../../app/src/ui/wind/quay.js)、[dockwork.js](../../app/src/ui/wind/dockwork.js) 建立，船頭與診療包沿用第一章。鐘樓銅鐘和鐘舌各自擺動。折返時，鏡頭會轉向鐘樓。
- 航程的木紋和礦石使用既有港口紋理。旗幟的八角風玫瑰以布面座標著色，跟著布料一起動。近岸海鷗在滑翔時由內翼帶動外翼。資源不足時使用軟體繪圖，保留視角、船體、建物與角色動作，簡化反射與細部紋理。

## 製作和重建

在 [app](../../app) 執行 `node tools/wind/art.mjs` 轉出遊戲用 WebP，`node tools/chapter-ink.mjs` 重建翻書筆跡。原始 PNG 只留在美術目錄。單檔版使用 [pocket.mjs](../../app/tools/landing/pocket.mjs) 內的個別尺寸設定。

配樂由 [piano.py](../../app/tools/wind/piano.py) 依章節編寫，五段旅程和神殿各有主題。精華片另外以 [overture.py](../../app/tools/wind/overture.py) 沿用相同動機。鋼琴音源沿用專案的 VSCO 2 CE Upright Piano，Sam Gossner / Versilian Studios，CC0。海風、腳步、船板、鐘聲和破結的聲音在 [windSound.ts](../../app/src/ui/wind/windSound.ts) 中以 Web Audio 合成。
