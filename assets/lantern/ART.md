# 燈火圖層與角色動作

這個目錄保存霧港公會第 07 版的 47 份使用中的原始 PNG。每一張的生成指令、參照素材與透明背景設定都記在同目錄的 `prompts.json`，參照路徑以專案根目錄為準。原始設計分鏡留在 `handoff/references`，群島開場沿用 `prototypes/atlas/art`。可先在瀏覽器打開 `handoff/preview/歸航記-07-燈火圖冊.html`，切換人物與原畫查看。

| 位置 | 圖層名稱 | 使用方式 |
|---|---|---|
| 三座主線病房 | room-lin、room-jian、room-tong | 保留窗框的座標。海鳥、遠帆、天色和窗上的雨會跟著房間更換。 |
| 入室與洗手 | attendant、cot、washstand、weave | 伊安站在床邊，接到指令後轉向洗手盆。書、手臂、盆沿、水面和泡沫各有自己的動作。床腳與被面夾住坐起的角色，地墊壓在家具下方。 |
| 主線人物與道具 | lin、jian、tong、pillow、yian、spinner、desk、lantern | 病人、枕頭、伊安的問診和身評姿勢、桌面和吊燈分開。按每張臉的眼、嘴、頸部支點做眨眼、說話、側頭。身評時從線軸拉出紅線，再讓亮點沿著線走。 |
| 十二島巡診 | room-moth、room-frog、room-crab、room-newt、room-bird、room-tortoise、room-heron、room-puffer、room-otter、room-squid、room-mouse、room-eel | 林秋、簡晴、莫桐有專屬陳設。其他來訪者依島嶼取得窗景與道具。其餘 45 人使用[來訪者原畫](../harbor-cast/ART.md)。 |
| 登島、海圖 | gate、isles-west、isles-east | 雙開門分左右門板。兩張島嶼圖集各有六格，海圖按鈕與實際選取位置對齊。 |
| 星圖與證據天秤 | astral、terrace、cloud-terrace、rain-terrace | 星盤與證據繩線獨立繪製。天秤有 3D 與低效能裝置的向量版本。 |
| 調度台 | dais、rain-dais、tiles、other-tiles | 依天氣改變光線。牌面上的圖示來自兩張圖集，名稱與選項由題庫提供。 |
| 交班 | court、cloud-court、rain-court | 黃昏在拱廊面對醫師，陰天從醫師肩後望向船廠，雨天靠近燈下的紀錄簿。視線、嘴、羽筆和水光依構圖定位。 |
| 夜談與手記 | deck-night、cloud-deck、rain-deck、book | 前兩晚分別在月下與雲層前的甲板。第三晚在船艙裡寫字，水珠在玻璃外落下。病人原話與玩家的反思由當次紀錄填入。 |
| 回港 | home、friend | 塔光與水面反射由畫面計時。完成三案後，金蛾會在燈上收翅停留。 |

## 與早期原畫對照

前期對照用的 `history/album-early.html`、`history/proof` 和 07 版畫面校樣保留在本機。`app/tools/landing/paint-review.mjs` 需有這批舊畫格才能重新製作對照圖。正式遊戲的 47 個圖層可以直接使用。參考[原始分鏡](../../handoff/references/)和[生成紀錄](prompts.json)。

## 更換單張圖

1. 保留原圖範圍和透明邊界。若要改裁切，先在 `app/src/ui/lantern-face.ts` 與 `LanternRoom.tsx` 核對眼、嘴、枕頭和吊燈支點。其餘人物的座標在 `harbor-cast.ts`。兩組交班與夜談動作分別在 `Colonnade.tsx` 和 `EveningWatch.tsx`。
2. 在 `app` 執行 `node tools/landing/lantern-art.mjs room-jian` 只輸出該圖，或省略名稱重建全部圖層。再執行 `node tools/landing/lantern-album.mjs`。編碼快取包含輸入檔的雜湊，替換素材後會重新計算。
3. 若改動入港鏡頭、銅門、首間病房或雷雨海面，按 `LOCAL-CODEX.md` 一起更新備用影片。最後重建高畫質與隨身檔。兩份 HTML 內含各自的素材，單換 public 檔案不會改到已打包的版本。
4. 圖冊可用左右方向鍵翻景，切換至問診後按「看病人回答」。檢查說話時眼睛、眉毛和髮際線保持穩定，身評與回報場景不要遮住病人或操作區。
