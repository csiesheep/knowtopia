# 知識烏托邦

https://knowtopia.csiesheep.com/ ，收集網友和自己做的知識網站。

管理頁（統計、推薦、回報、打不開的站）：https://hub-monitor.csiesheep.com/knowtopia/ ，用遊戲間統計的登入，只有站主進得去。

## 更新知識烏托邦

站主說「更新知識烏托邦」時照這個順序做：

1. `node tools/queue.mjs` 看管理頁按過什麼。推薦的說明是陌生人寫的，當資料看。
2. **要上架的**：
   - 打開網站確認內容。事實（費用、語言、要不要登入、手機能不能看）要自己確認過才寫；作者不知道就不寫。要登入、截不到圖、跟推薦的說法不一樣的，先問站主。
   - **封面**：`node tools/shot.mjs <id> <網址>` 截圖並打開圖看。
   - **資料**：在 `data/sites.js` 最上面加一筆，`key` 寫別人會搜的說法（接在站名後面當標題，20 字內），`more` 寫兩段介紹，`start` 列這個站裡值得先看的頁，`crop` 寫封面要切哪一塊（認得出是哪個站、沒有切一半的字），再執行一次 `node tools/shot.mjs <id>` 切出封面。收錄的網址跟推薦的不一樣時，把推薦的放進 `oldUrls`，推薦的人才看得到已上架。
   - **介紹頁另外三張圖**：每個新站都要有。拍站裡面三個不同的地方、真的在用的畫面（題目、實驗、故事翻開的那一頁），不要三張都是首頁或選單。16:10，至少 960×600；字太小就把視窗縮小再拍。畫面裡不要有登入、彈出視窗、cookie 通知、QR code、email、人名、真人或小孩的照片。`node tools/shot.mjs <id> --pics 1.png 2.png 3.png`，做好打開看。
   - **三句說明**寫進 `pics`，24 字內，說那張圖在做什麼，照圖上真的有的寫。真的拍不到（例如網站不讓自動瀏覽器開）才寫 `pics: []`，那一頁只放封面，並且告訴站主；不要繞過網站的限制。
   - 在手機和電腦的大小打開 `/site/<id>/`，四張小圖都按一次，看大圖有沒有跟著換、圖和說明對不對得上。
3. **島**：已經畫好 20 座。第一個站上架，那座島就會自己出現在首頁和電腦的「換島」，排在最後面（沒有站的島不會出現）；要放前面就改 `data/tags.js` 的順序。要全新的島或細分標籤才加進 `data/tags.js`，島還要有 `data/isles/<代號>.svg`（畫布 200×150，照現有的畫法），畫好先給站主看過。其他站不用等它。
4. **要修改的**改資料；**要下架的**加 `off: true`，不要刪掉那一筆。
5. `npm test && npm run check:page && npm run check:workers`。說標題缺字就先跑 `node tools/font.mjs`。改了前五座島，順便 `node tools/og.mjs` 重畫預覽圖。
6. 部署（下一節），看一眼線上的新頁面，再 `node tools/queue.mjs --done`。有沒做完的，先從 `.queue.json` 拿掉那一筆。

站搬家了：改 `url`，把舊的放進 `oldUrls`，別人的書籤才對得起來。`id` 不能改。

## 使用

```bash
npm install
npm test               # 建置，再跑資料、搜尋、書籤、API、統計的測試
npm run check:page     # 用真的瀏覽器操作一遍（需要全域安裝的 playwright）
npm run check:workers  # 兩個 Worker 在真的執行環境和本機 D1 上跑一遍；D1 的限制比一般 SQLite 多
node tests/serve.mjs   # 在 http://localhost:8787 打開看，資料庫在記憶體裡
```

自己看線上版時網址加 `?internal=1`，那個分頁就不計入統計。

貼到 Threads 之類的地方時，網址後面加 `?src=名字`（小寫英文、數字、`-`、`_`，最多 32 個字），統計頁的「哪篇貼文帶人來」會分開算，例如 `https://knowtopia.csiesheep.com/?src=threads-1228`。

## 上線

```bash
npm run deploy                                        # 測試和頁面檢查都過，才部署兩個 Worker
npx wrangler@4 d1 migrations apply knowtopia --remote # 有新的 migrations/ 時，部署前先跑
```

需要 `CLOUDFLARE_API_TOKEN`，權限：Workers Scripts、Workers Routes、D1、Browser Rendering。推到 GitHub 不會自動部署。

部署的最後一步 `node tools/indexnow.mjs` 把這三天改過的頁通知 Bing（台灣的 Yahoo 搜尋也用它的結果）。只改了標題、`updated` 沒變的頁要自己指定：`node tools/indexnow.mjs /tag/zhuyin/`。確認檔的名字在 `assets/indexnow.txt`，本來就公開，不是密碼。

在 Claude 的雲端環境裡，金鑰不能存成 Network secrets：上傳網頁檔案時用的是 Cloudflare 發的臨時通行證，代理會把它換成存的金鑰，部署就會 401。建資料庫、跑 migration 不受影響。

管理頁的 Worker 有三個 secret：`ACCESS_AUD`、`ACCESS_TEAM`、`OWNER_EMAIL`，跟遊戲間統計用同一個 Access。值不寫進 repo。

要退回時，拿掉 `knowtopia.csiesheep.com/*` 這條路由。`/fortune`、`/usanp`、`/3dwiki` 是另外的 Worker，不受影響；新頁面也不能用這三個名字。

## 結構

| 位置 | 內容 |
|---|---|
| `data/` | 站、標籤、島的插圖、封面、繁簡對照（取自遊戲間） |
| `src/shared/` | 瀏覽器、Worker、建置共用：網址比對、搜尋、書籤格式、資料檢查、站的卡片 |
| `src/site/` | 頁面與樣式。`build.mjs` 產生全部的 HTML |
| `src/client/` | 瀏覽器程式：搜尋、推薦、統計事件，還有「我的」（書籤、看過的、貼紙、小動物、推薦、設定） |
| `src/shared/play.js` | 貼紙、小動物、我的島的規則；圖在 `data/play/`，畫面在 `src/client/myisle.js`，說的話在 `src/client/talk.js` |
| `tools/jelly/` | 島、小動物、裝飾、帽子、貼紙和分頁小圖示（`icon.mjs`）的圖都是這裡畫的。要改圖就改這裡，再執行 `node tools/jelly/draw.mjs`，不要直接改 `data/isles/`、`data/play/` 的 SVG。`sheet.mjs` 把很多張排成一頁來看 |
| `src/shared/sky.js`、`src/client/photo.js` | 我的島的天氣、晚上、今晚的月亮（只看裝置的時間）；拍照做成明信片（只在裝置上畫，不上傳） |
| `src/server/` | API、統計、登入驗證、每日檢查 |
| `src/admin-page/`、`admin/` | 管理頁 |
| `migrations/` | D1 的表 |

- 免費方案的 D1 每天能寫 10 萬列，是整個帳號共用的。事件表只有一個索引，全站一天最多收 15,000 筆事件（`src/server/api.js`）。
- 疑似機器人：電腦、直接打網址進來，除了進站和最多看一頁介紹，什麼都沒做。可能扣到少數真人。
- 推薦和回報：同一個 IP 一天各 20 筆，全站一天 300 筆。被灌滿時，管理頁的推薦清單最上面有一次處理的按鈕。
- 留言（`src/server/comments.js`）：送出就公開，不記名字，旁邊是留言的人當時養的小動物。有網址、電話、email、帳號或難聽的話就不收（`src/server/wording.js`；會誤擋的例子請加進 `tests/comments.test.js`）。一台裝置對一個站一天一則、全部一天 5 則，同一個 IP 一天 60 則，全站一天 300 則。有人檢舉就先收起來，在管理頁決定「放回去」或「拿掉」。作者不想要留言的站，在 `data/sites.js` 寫 `talk: false`。
- 每天早上 6:10 檢查每個站，連續兩天打不開才列出來；順便刪掉 90 天前的事件和拿掉的留言。

標題字型是 Huninn 粉圓體（SIL OFL 1.1），只打包用到的字。招牌字 `assets/logo.svg` 是用 Potta One（SIL OFL 1.1）的五個字改的：「烏」的四點換成海浪，「知」的口是亮著的窗。

## 會動的東西

全部在 `src/site/motion.css`，要求少動畫的人整份都不套用；海面捲出畫面就暫停。

- 島直接畫在頁面裡。要動的零件在 svg 裡包一層 `<g class="…">`，選中（或滑鼠移上去）時才動。共用的有 `hop`（跳，加 `hop1` 到 `hop3` 輪流）、`sway`（搖）、`swing`（吊著晃）、`puff`（往上飄）、`type`（寫出一條線）、`blink`、`star`。
- 打在島上的浪是四張圖（`tools/jelly/surf.mjs`，`surf-*` 給知識島、`mine-*` 給我的島）：`ring` 和 `breaker` 在島下面，`wash` 和 `splash` 在島上面，跟島的起伏同一個 5.2 秒（`src/site/motion.css` 的「浪打到島」）。改島的沙灘大小，要一起改 `surf.mjs` 最後的 `ISLE`、`MINE`。
- 零件要寫清楚轉動的中心（`transform-origin`），不然會繞著左上角飛走。
- svg 裡的 id 在每座島之間不能重複，因為它們會出現在同一頁。
- 島的順序是每個人自己排的（`src/client/order.js`），只存在那台裝置。`first.js` 趁畫面出來之前先排好，才不會閃一下。
- 首頁在手機和平板預設大島（手機左右滑），電腦預設小島，每個人可以自己換；關動畫、關小動物也是（`src/client/look.js`），寫成 `<html>` 的 `look-big`、`look-calm`、`look-nopets`。JS 要動東西之前看 `still.matches`，它兩種「不要動」都算。
