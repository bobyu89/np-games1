# 歸航記的十二位船伴

打開 `handoff/preview/歸航記-07-船伴圖鑑.html` 可直接看動作。這本獨立圖鑑保留劫影與解咒後的造型供審圖。選任何一座島，按「巢穴」、「劫影」、「船伴」逐幕看，或按「連播」從當前島開始播放。船伴頁的金色按鈕會重播該角色的動作。移動到別座島會保留目前分鏡，方便並排比對。圖鑑不讀取遊戲進度，也不授予遊戲能力。

## 原畫與聲音

- 原始輪廓和出場節奏見 `prototypes/atlas/ART.md`。各島的兩幅出場畫在 `prototypes/atlas/art`，文字在 `islands.mjs`。圖鑑的島嶼索引只放未現身的景色。角色縮小後保留原本最容易認出的外形或習慣。
- 本目錄有 18 份新 PNG。十一張四格船伴動作表共 44 個姿勢，另有六處船景及一張道具表。每份圖的原始提示詞和相對專案根目錄的參照檔在 `prompts.json`。小蛾與船燈沿用 `assets/lantern/friend.png`、`lantern.png`。小蛾的左翼、身體和右翼為一列三格。
- `props.png` 左上為銅鈴，右上為帆，左下為手記，右下為墨水瓶。角色與道具表各以二乘二等分，從左到右、從上到下。以每格 500 × 500 為定位基準。新的姿勢要在 `notes.js` 確認接觸點，實際演出節奏在 `friends.js`。畫面基準為 1200 × 675，保留全景。
- 場景的動態在 `shadows.js`、`rise.js`、`paint.js` 和 `water.js`。紙紋顯影從劫影的眼、鉗、翅等局部開始。燈光、氣泡、碎屑、羽毛與水面依各自的時間更新。可按空白鍵暫停，減少動態時直接顯示代表姿勢。
- 喇叭開啟後，`sound.js` 播放微弱浪聲、拍翼、風、石子與銅鈴等。影片另有原創鋼琴曲《燈下的拍子》，`watch.py` 用 VSCO 2 CE Upright Piano（Versilian Studios、Sam Gossner，CC0）依實際切換點編排。

|島序|船伴|角色與背景|動作檢查|
|---|---|---|---|
|01|獨眼蛾|friend、rail|單眼，兩翼在燈罩上收慢|
|02|風袋蛙|frog、railDay|腹囊鼓起，吐氣後帆面才張開|
|03|斯庫拉蟹|crab、railDay|兩次拉動，繩結鬆開後舉鉗|
|04|日神蜥|newt、cabin|窩在暖壺上打呵欠，壺底固定|
|05|賽蓮鳥|bird、rail|啄兩次銅鈴，遠方回一聲|
|06|擲石龜|tortoise、railDay|挺起身子，背著一顆發芽的石頭走|
|07|疤腿鷺|heron、mast|同一隻腳穩在桅頂，紅葉過後再睡著|
|08|漩渦豚|puffer、lagoon|先吐三個泡泡，過一會再吐第四個|
|09|忘憂獺|otter、lagoon|把蓮送到鼻尖，聞過才遞出|
|10|喀耳刻魷|squid、cabin|手記攤開，墨水在右頁畫出帆船|
|11|藏洞鼠|mouse、cabin|咬掉月牙尖，碎屑落桌、彈跳、收攏|
|12|冥河鰻|eel、stern|尾部輪換泳姿，金光隨船尾的波浪消散|

## 重建與驗收

在 `app` 執行下列指令，產物會寫到 `handoff/preview`。錄製需要 Chrome 和 FFmpeg，鋼琴編排需要 Python、NumPy 和 SciPy。錄製時避免同時跑其他圖形測試。

```sh
node tools/landing/companions/export.mjs
node tools/landing/companions/check.mjs
node tools/landing/companions/check.mjs --tour
node tools/landing/companions/film.mjs
```

按左右鍵換島，按上下鍵換幕。F 放大或縮小，Esc 回到一般畫面，A 開始或停止連播。全景時輕點圖片叫出操作列。手機可在圖片左右滑動。圖鑑預設靜音。重新整理會回到第一島。
