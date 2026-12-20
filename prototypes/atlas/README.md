# 歸航記　十二劫影圖集

這是獨立的美術與流程原型。啟動正式遊戲時不載入這個目錄。審圖版可直接選島、翻頁，不寫入正式存檔，不執行臨床評分。

- 離線開啟 atlas.html，或在此目錄啟動靜態 HTTP 伺服器開啟 index.html。單獨複製 index.html 會缺少圖片與資料。
- 點「走近」看登場。點海圖選島，手記查看患者原話、身評節錄和三重試驗。登場後再開手記可看導師追問與夥伴能力。圖示沿用劫影立繪，小夥伴造型待製作。
- 左右鍵或滑動換幕。點圖切換純畫面，Esc 返回。開啟裝置的減少動態偏好可停用微粒與漸變。
- art 內每組 0 為空景，1 為登場，1168 × 657 WebP。cast 為原作角色參照。ART.md 是美術設定，SCENES.md 是含劇透的演出稿。腳本的相對連結以完整遊戲儲存庫為準。
- 選項 C、B、B、C 依序採用多種交通、前三案短報第四案完整答辯、失手時局部補練、破劫後永久收集並攜帶一位夥伴。

## 重建

在完整儲存庫使用 Node 24，先安裝 app 的相依套件。環境需有 Chromium、Noto CJK、ImageMagick、Pandoc。程式由 islands.mjs 讀取分島設定，scenes.mjs 從 app/src/data 讀病例、史詩與值班夜並更新 SCENES.md 和 atlas.json。build.mjs 同時測試 24 幕、海圖、手記和純畫面。影片另需 pdftoppm 和 ffmpeg。執行時位於 prototypes/atlas。

```sh
export OUTPUT=/tmp/odyssey
export CHROME=/usr/bin/chromium
node build.mjs
bash reel.sh
```

影片為 12 段各 5 秒的無聲分鏡。離線圖集不需 Node 或網路。
