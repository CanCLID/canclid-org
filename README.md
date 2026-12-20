# canclid.org

粵語計算語言學基礎建設組（CanCLID）嘅團隊主頁。粵文版喺 [`/`](https://canclid.org/)，英文版喺 [`/en/`](https://canclid.org/en/)：兩頁共用同一幅西江長卷、四個章節同九個展示項目。語言切換由讀者選擇，唔按 IP 或者瀏覽器語言自動轉址。

## 技術棧

[Astro](https://astro.build) 純靜態站（無其他前端框架），[three.js](https://threejs.org) 畫 3D 場景，[to-jyutping](https://www.npmjs.com/package/to-jyutping) 喺建置時生成粵拼。冇 WebGL 時會顯示平面 SVG 地圖。

## 本地開發

Node.js 26.13.1 由 `.node-version` 固定，npm 11.20.0 由 `package.json` 嘅 `packageManager` 固定，本地同 Cloudflare 使用相同版本。依賴版本由 `package-lock.json` 鎖定。

```bash
npm ci
npm run dev      # http://localhost:4321
npm run build    # 必填驗證、類型檢查、輸出 dist/
npm run preview  # 預覽建置結果
```

## 自動部署

Cloudflare Workers Builds 接駁 `CanCLID/canclid-org` 嘅 `main` 分支。每次 push `main` 都會喺倉庫根目錄安裝鎖定依賴，執行 `npm run build && npm run check:seo`；成功先執行 `npm run deploy`，將 `dist/` 發佈到 `canclid` Worker。檢查失敗就唔部署，正式網站保留上一個成功版本。其他分支唔自動部署。

`npm run deploy` 使用項目本地固定嘅 Wrangler 4.169.1，同 `wrangler.jsonc` 嘅 Worker 名稱及資產目錄。Cloudflare 嘅 Git 接駁、production branch、build／deploy command 同憑證喺 Worker 嘅 **Settings → Build** 管理；呢啲遠端設定唔係由 `wrangler.jsonc` 建立。Push 後要睇 Builds 記錄，確認新 commit 成功部署，再核對正式網站；唔可以將 push 成功當成網站已更新。

自動建置使用已提交嘅字體子集同分享圖；需要更新時，按下面「字體同分享圖」流程喺本地生成，一併 commit。CI 唔需要商業字體來源檔或者本機瀏覽器。

要先喺本地檢查部署封裝而唔上傳：

```bash
npm run build
npm run check:seo
npm run deploy -- --dry-run
```

Cloudflare 支援以 [版本檔同 packageManager 固定建置工具](https://developers.cloudflare.com/workers/ci-cd/builds/build-image/)，Wrangler 按[官方建議安裝喺項目內](https://developers.cloudflare.com/workers/wrangler/install-and-update/)。

## 改文字同譯名

- `src/pages/index.astro` 同 `src/pages/en/index.astro` 只負責選語言；標記共用 `src/components/Page.astro`。
- `src/i18n/yue.ts` 同 `src/i18n/en.ts` 用同一個 `PageMessages` 類型。改粵文文案時要同步改英文；英文唔可以增加粵文版冇講過嘅事實或者數字。語言碼、路徑同搜尋用嘅語言對應集中喺 `src/i18n/locales.ts`。
- `src/data/projects.ts` 嘅 `panelWorks` 決定展示邊九個項目。每個展示項目都要有 `en.displayName`、`en.word`、`en.desc` 同連結嘅 `enLabel`；冇展示嘅資料唔會因為加英文而全部列出。原有 `name` 同分類名係識別鍵，唔可以翻譯或者改寫。
- 地圖嘅中文 `n`、DOM 嘅 `data-c` 同章節 `places` 亦係識別鍵。可見英文名放喺 `en`，粵拼繼續由中文原名生成。
- 保留粵文嘅內容集中列喺 `src/i18n/preserved-content.ts`：印章、錄音原句、輸入法示範嘅輸入同候選字等。英文頁保留嘅粵文要標語言；按鈕、圖片替代文字同互動後嘅提示仍然要翻譯。錄音同打字示範透過 `data-label-*` 將字典文字交畀腳本。

必填譯文缺少、空白或者結構唔一致都要令建置失敗，唔可以默默用粵文頂替。`npm run check:i18n` 檢查驗證器；實際字典、展示項目同地名亦喺建置流程驗證。

英文地名、河名、山名同景點名按 [譯名表](docs/english-names.md) 維護，原始研究紀錄喺 `docs/name-research/*.json`。表涵蓋地圖上嘅 144 個名，同文案／metadata 用到嘅額外名稱；逐項保留來源、原文寫法、頁碼或者定位、其他寫法、歷史所指、採用規則同把握程度。

供維護者逐項覆核嘅 [審核表（Markdown）](docs/english-name-review.md) 同 [可搜尋審核表（HTML，下載後用瀏覽器開）](docs/english-name-review.html) 涵蓋全部 154 項，HTML 預設顯示現有研究標籤為歷史來源嘅 108 項，另可篩選 19 項現代官方／通用名同 24 項粵拼後備，以及 3 項維護者指定寫法。每項有中文摘要、來源年份、核證層級、異文同限制；歷史來源標籤唔等於每項都已親見 1958 年前原刊。HTML 審閱結果只存喺當前瀏覽器，可匯出 JSON；唔會自行修改網站或研究記錄。

審核摘要喺 `docs/name-review/*.json`，按中文身份鍵同研究來源配對。改研究內容時要一併修訂相關摘要、年份同限制，唔可以將事件年份當成刊年。`additionalSources` 可記錄有獨立網址、定位同原文嘅補證。

改研究紀錄後，執行 `npm run names:sync`，同步生成兩份審核表、完整譯名表、`src/data/english-names.ts` 同 `river.ts` 嘅 `en` 欄位。只改審核摘要時可用 `npm run names:review`。`npm run check:names` 只檢查，唔寫檔，會擋住來源同所有生成結果唔一致嘅更改；`npm run check:name-review` 可單獨檢查審核表。

用有原始來源支持嘅傳統西文寫法，唔用現代普通話拼音替代。幾個歷史寫法都有根據時，優先用粵音為本嗰個；舊縣名同今日城市唔一定同一個治所，必須核對位置。非拼音嘅官方英文名可以沿用。經研究仍搵唔到傳統譯名先用 `to-jyutping` 生成後備：去聲調數字、連寫、首字母大寫；表內要清楚標成生成後備，唔可以寫成歷史實證。把握唔高嘅項目連同研究表一併提交，交畀維護者事後審閱。

## 字體同分享圖

全站用 Ku Mincho 一個字重，缺字由昭源宋體（Chiron Sung HK）後備。Ku Mincho 係商業字體；重建子集需要自行取得有授權嘅來源檔，放喺被 Git 忽略嘅 `fonts-src/`：

- `KuMincho-R.otf`：優先使用嘅字廠原檔，包括拉丁字母、數字同標點。
- `KuMincho-R.woff2`：補充原檔缺少嘅漢字。唔可以用佢替代原檔嘅拉丁字母、數字同標點。

`npm run font` 需要 Python 嘅 `fonttools` 同 `brotli`，或者可供腳本即時取得依賴嘅 `uv`。子集腳本讀取 `dist/` 下所有 HTML，解碼 HTML entity，合併兩種語言嘅可見文字同控制項標籤，唔再只讀粵文首頁。

文案或者譯名加入新字符後，依次執行：

```bash
npm run build
npm run font
npm run build
npm run og
npm run build
```

前三步完成之後先做最終版面驗收。`npm run og` 由 `scripts/make-og.mjs` 讀取建置頁面生成 `public/og.png` 同 `public/og-en.png`；最後再建置，將新圖複製入 `dist/`。唔好手改分享圖上嘅字，或者用未載入最終字體嘅畫面出圖。改標誌時另行執行 `npm run icons`。

分享圖腳本使用 Playwright 同本機 Chrome／Chromium；可以用 `CHROME_PATH` 指定瀏覽器。預設會臨時啟動 `dist/` 伺服器，完成後關閉；`npm run og -- --help` 列出指定預覽網址同輸出目錄嘅選項。

## 搜尋、分享同安裝

兩頁各有指向自己嘅 canonical、標題、說明同分享圖。HTML 語言係 `yue-Hant`／`en`；搜尋用嘅 alternate 係 `zh-Hant`／`en`，兩頁同 sitemap 都包含完整互指同自指，`x-default` 指向 `/en/`。

結構化資料嘅機構同項目沿用共同穩定 ID，頁面同項目列表按語言分開。英文介紹嘅粵語語料仍然係 `inLanguage: yue`；未核實嘅外部網站語言唔會由本頁語言推斷。`llms.txt` 同 `llms-full.txt` 各自喺根目錄保留一份，包含雙語內容，仍然只列展示項目。

兩頁共用 `public/site.webmanifest`，`id`、`scope` 同 `start_url` 都係 `/`，`lang` 係 `yue-Hant`。由英文頁安裝之後重新開啟會到粵文首頁，再用語言切換去英文；呢個係已接受嘅行為。

## 驗收

`npm run build`、`npm run check:names` 同建置後嘅 `npm run check:seo` 係自動檢查；佢哋唔代替瀏覽器驗收。SEO 檢查要先生成兩張分享圖再建置；加上 `-- dist /path/to/baseline-dist` 可以一併同保存嘅基準比較，`-- --help` 列出用法。[CLAUDE.md](CLAUDE.md) 保留完整場景、畫面同互動規則。每次更改要實際核對兩個語言：

- 桌面 1920×961、1440×900、1366×768；手機 375×667、320×568、390×844。逐章檢查溢出、重疊、橫向捲動、重要地名、手機頁首兩行同卡片展開／收埋。
- 卷尾索引喺 1440×900 同 1366×768 必須釘住一屏；英文版 1440×700、兩語手機同冇 WebGL 時用普通列表。粵文 1440×700 保留實際基準嘅自動量度行為（本次環境仍會釘住，舊文件描述有誤），詳見驗收記錄。五嶺嘅五個名喺桌面卷尾都要出現。
- 錄音播放／暫停／播完，打字示範暫停／繼續／重播，以及自由探索嘅鍵盤、滑鼠、返回同捲動退出；互動後唔可以走返另一種語言。
- 向下捲動應該更新網址，普通捲動唔會增加瀏覽紀錄。直接開 `#ch0` 至 `#ch3`、`#all` 同 `#contact`，再試上一頁、下一頁同轉語言。手機轉語言會保留展開狀態，直接開分享連結就先顯示簡介。
- 用 Tab 同 Enter 入第一章，打開「睇粵拼」，試用漢字、英文同粵拼搜尋全圖 144 個地名。Esc 要返回原本嘅掣。
- 冇 WebGL 同 `prefers-reduced-motion` 都要可讀可用。最終字體載入後，檢查粵拼、重音字母同標點。
- 部署預覽核對 `/en` 同 `/en/` 嘅處理、canonical、互相連結、sitemap、分享圖同 JSON-LD。正式上線後另用 Rich Results Test 同 Search Console 驗證，唔可以將本地檢查寫成已完成線上驗證。

性能比較要喺同一個瀏覽器 tab，以相同尺寸、快取同節流設定，基準／修改版交替量度多次，並確認場景真係畫出嚟。既有文件嘅歷史數字只作參考，唔係跨環境合格線。

### 重跑瀏覽器檢查

先保存修改前嘅 `dist/`，將下面嘅 `/path/to/baseline-dist` 換成嗰份副本。喺兩個終端分別啟動同一種靜態伺服器，候選版用最終建置嘅 `dist/`：

```bash
python3 -m http.server 4371 --bind 127.0.0.1 --directory /path/to/baseline-dist
python3 -m http.server 4372 --bind 127.0.0.1 --directory dist
```

喺另一個終端，由倉庫根目錄依次執行：

```bash
node scripts/qa/capture.mjs http://127.0.0.1:4371/ baseline
node scripts/qa/capture.mjs http://127.0.0.1:4372/ final-yue
node scripts/qa/capture.mjs http://127.0.0.1:4372/en/ final-en
node scripts/qa/compare.mjs /tmp/canclid-english-qa/baseline /tmp/canclid-english-qa/final-yue
# 錄音快進同重試要用支援 HTTP Range 嘅伺服器
npm run preview -- --host 127.0.0.1 --port 4373
node scripts/qa/interactions.mjs http://127.0.0.1:4373/
node scripts/qa/navigation.mjs http://127.0.0.1:4373/
npm run preview -- stop
node scripts/qa/mobile-finale.mjs http://127.0.0.1:4372/
node scripts/qa/fallback.mjs http://127.0.0.1:4372/ --viewports 1440x900,375x667,320x568
node scripts/qa/benchmark.mjs http://127.0.0.1:4371/ http://127.0.0.1:4372/ --rounds 3 --out /tmp/canclid-english-qa/perf-yue
node scripts/qa/benchmark.mjs http://127.0.0.1:4371/ http://127.0.0.1:4372/en/ --rounds 3 --out /tmp/canclid-english-qa/perf-en
QA_RENDERER=native node scripts/qa/benchmark.mjs http://127.0.0.1:4371/ http://127.0.0.1:4372/ --mobile --rounds 5 --out /tmp/canclid-mobile-perf
```

`capture` 預設包括上面六個尺寸；`interactions` 同 `fallback` 會測兩種語言。各腳本有 `--help`；`--out` 可改輸出位置，Linux 預設係 `/tmp/canclid-english-qa`。檢查 JSON 結果之餘，仍然要睇截圖。瀏覽器可以用 `CHROME_PATH` 指定；預設係 SwiftShader 軟件渲染，`QA_RENDERER=native` 可改用原生渲染，兩者嘅性能唔可以混作同一種數據。

Benchmark 要單獨跑，先關閉其他截圖／互動測試瀏覽器，避免爭用 GPU。腳本喺同一 tab 交替載入，使用冷快取、CPU 4 倍減速、1.6 Mbps 下載／750 Kbps 上載、150 ms 延遲；`observedBlockingMs` 係自訂觀測值，唔係 Lighthouse TBT。檢查範圍、已完成結果同限制記喺 [英文版驗收記錄](docs/english-qa.md)。

手機效能測試（`--mobile`）用 DPR 2、觸控同正常動畫。兩版要用相同壓縮設定；比較 `sceneReadyMs`（第一幀連地名畫好）同 `terrainMs`。轉去靜態地圖嘅載入會另記。每次開頁用十秒捲過四章，返到總覽再行一次；`scrolls` 逐章記低瀏覽器幀間距嘅中位數、P95、最大值同超過 50 ms 嘅次數。模擬手機仍然用緊電腦嘅 GPU。

2026-12-01 喺 Apple M5 用 Chrome、375×667 同 Brotli 建置做五輪交替冷載入，以上一版 `31f3528` 做基準。地形階段中位數由 3.15 秒降到 0.47 秒，第一幅連地名嘅地圖由 7.24 秒降到 4.52 秒。十次都畫出 WebGL 地圖，兩版逐章嘅 P95 幀間距中位數都係 16.7 至 16.8 ms。呢組結果可以用嚟比較程式改動；低階 Android 幀率要用實機量度。

### Workers Assets 路由同回應標頭

Python 靜態伺服器供一致嘅視覺／性能比較；Cloudflare 嘅路由同 `_headers` 要另外用 Wrangler 本機預覽檢查。建置完成後執行 `npx wrangler dev --local --ip 127.0.0.1 --port 8787`，使用已安裝嘅項目版本，再檢查 `/en`、`/en/`、`/llms.txt`、`/llms-full.txt` 同一個實際 `/_astro/` 資產嘅回應及標頭。例如 `curl -I http://127.0.0.1:8787/en` 可檢查轉址。Astro 重建會換走 `dist/`；如果已開住嘅 Wrangler watcher 隨後回應 404，先重新啟動 Wrangler 再驗證。呢一步係本機平台行為驗證，正式部署後仍要核對線上結果。
