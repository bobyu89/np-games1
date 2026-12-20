# 歸航記 · 港城晨市鋼琴版

這是獨立的晴天航行原型，沿用 13 秒的航程時間。從 app 目錄執行以下指令。

- `node tools/marina-soft/pack.mjs` 產生可離線使用的 HTML，內含 Three.js、原畫、兩張材質和鋼琴獨奏。
- `node tools/marina-soft/verify.mjs` 使用已安裝的 Chrome 和 Playwright 檢查離線互動版。
- `node tools/marina-soft/check.mjs` 產生橫直試拍。附加 `--air` 切換俯視。附加 `--record` 用 FFmpeg 輸出 25 fps 影片。
- 交付檔案位於 `../handoff/preview/港城晨市鋼琴版`。

## 場景

`town.js` 以幾何網格生成兩島、礁岸、房舍、港埠、船、鳥與天空。材質取自原畫局部與專案現有的石材及木料。日照深度圖在初始化時烘焙，動態船沒有加入這張靜態陰影圖。

`scene.js` 的 track 決定世界座標，沿用 swell.js 的進度與晃動曲線。海面使用即時鏡射。船上視角另繪原畫投影的船頭、燈和背包，俯看視角使用簡化船模。兩種視角的船隻共用航線。finish.js 處理接觸陰影、亮部和色彩。

拖曳轉動視角。點選畫面播放或暫停。按「俯看」再拖曳可繞船檢查建築側面。Home 恢復原視角。場景用於航行轉場，尚未加入登岸、室內、碰撞或問診流程。

晴天航行聲軌定稿為 piano.mp3。重製可執行 python tools/marina-soft/piano.py。鋼琴取樣來自 Versilian Studios 的 VSCO 2 Community Edition（CC0），取樣來源及原創樂譜見 piano.py。原柔光版保留供比對。
