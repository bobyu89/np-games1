# 《歸航記》08　風的方向

## 第一次試玩

下載 [手機試玩包](preview-home/Ithaca-Home.zip?raw=1) 並完整解壓縮。在電腦上以瀏覽器開啟 HTML 即可遊玩。這份試玩包使用霧港新版首頁。試玩包包含兩種入口。

| 檔名 | 內容 |
|---|---|
| 歸航記-08-隨身巡診.html | 從伊塔洛斯的林秋開始。完成三案和獨眼蛾試煉，回港翻開第二章。也能從海圖自由選擇 12 島的 48 位病人。 |
| 歸航記-08-風的方向.html | 從埃俄利亞的駱松開始。可從出航、進屋或獨立的風門試煉切入。 |

兩個入口各自存檔。換電腦或手機之前先從首頁的「航程存檔」下載備份，在同一版本匯入並確認摘要。自由巡診和試煉練習不解鎖主線。遊戲供虛構案例練習，題目待專業審閱，請勿輸入真實病人資料。

手機和 Windows 電腦連上同一個可信任的私人網路，電腦需有 Node.js。雙擊解壓後的「手機試玩.cmd」，在電腦瀏覽器選擇網路，再用手機相機掃碼。這是區域網路 HTTP 試玩，重新整理前要讓電腦保持分享。結束時按「停止分享」。詳細步驟請見[試玩包說明](../app/tools/wind/先讀我.txt)。

## 開發網頁版

### 霧港新版首頁

開發版和手機試玩包共用新版首頁。網站右上角的設定可在港景上直接開啟與關閉。

- 選「開始旅程」翻開航海日誌。「航海指南」會介紹伊安的任務，尚未開局時也可以從出航、上岸或進屋開始。第二章從出航或進屋開始。
- 有進度時，選「繼續旅程」接回上次的步驟。若要從別處開始，選「重新開始」，確認起點才會取代該章的進度。取消或按 Esc 可返回。
- 「自由巡診」可以直接選島練習。獨立的第二章試玩入口只提供該章的故事與試煉。
- 聽診器燈塔圖案位於 `app/public/voyage/beacon.webp`。更換圖案後，在 `app` 執行 `node tools/icons.mjs` 產生分頁與安裝圖示。需有 FFmpeg。

### 本機啟動

從倉庫根目錄進入 `app`。本版使用 Node.js 24、npm、React、Vite 和 Three.js。一般開發和建置直接使用已備好的遊戲資源。

```sh
cd app
npm ci
npm run dev
```

依照終端機列出的本機網址進入。以下命令均在 `app` 執行。請保留倉庫上層的 `social/schedule.json`，每日題目的測試會讀取它。

```sh
npm run check
npm test
npm run cases
npm run build
```

完整網站輸出到 `app/dist`。要測試瀏覽器流程，可先執行 `npx playwright install chromium`，再執行 `npm run e2e`。原公會的後端、登入和既有部署設定都保留在原路徑。

## 重新製作單檔和手機網站

需有 FFmpeg，並保留倉庫中的美術、海圖與分鏡目錄。從乾淨的工作目錄依序執行下列命令。可重建單檔、壓縮檔和核對碼，無須重新產生插畫或配樂。

```sh
node tools/ithaca.mjs --wind
node tools/ithaca.mjs --pocket
node tools/wind/parcel.mjs
node tools/wind/pocket-site.mjs
```

前兩個命令產生 `handoff/preview` 內的 HTML。第三個命令覆寫 `handoff/歸航記-08-手機試玩包.zip`，內含連線工具和 SHA-256 清單。第四個命令產生獨立的靜態手機網站 ZIP，可將全部內容放在專用的 HTTPS 子目錄下，首次連線備妥後可離線開啟。若需高畫質桌機版，另執行 `node tools/ithaca.mjs --landing`。

若要保留舊版，執行前可在 PowerShell 設定 `$env:ITHACA_OUTPUT='../handoff/preview/home-09'`，將這一批 HTML、連線工具與 ZIP 全部另存於同一目錄。驗收時在同一個視窗設定 `$env:PORTABLE_GAME=$env:ITHACA_OUTPUT`，讓試玩測試選到這批檔案。

## 用遊戲操作驗收

以下測試使用 Chrome、Playwright 和獨立的測試資料。請先完成上方的手機封裝。快跑模式會按下遊戲內的略過動畫按鈕。

```sh
node tools/landing/first-island.mjs --pocket --quick --both
node tools/wind/rounds.mjs
node tools/wind/run.mjs --quick --retry
node tools/wind/keyboard-check.mjs
node tools/wind/site-check.mjs
```

依序測兩章串接、48 案問診與跨瀏覽器環境續玩、第二章答錯後補練、星圖輸入和離線更新。鍵盤與觸控採用視窗模擬。實際手機仍需檢查音訊播放、系統輸入法與長時間遊玩。

## 主要檔案

- [主線與自由巡診](../app/src/ui/Ithaca.tsx) 和[群島海圖](../app/src/ui/Archipelago.tsx)
- [第二島委託](../app/src/ui/wind/course.ts)、[風門試煉](../app/src/ui/wind/trial.ts) 和[航程存檔](../app/src/ui/wind/passport.ts)
- [航行](../app/src/ui/wind/windJourney.js)、[風袋蛙](../app/src/ui/wind/arena.js) 和[原畫紀錄](../assets/aeolia/ART.md)
