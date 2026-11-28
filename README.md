# canclid.org

CanCLID（粵語計算語言學基礎建設組）嘅主頁。一頁過：一條用 three.js 畫嘅西江由南寧流到珠江口，向下滾嗰陣鏡頭沿江而下，逐段帶出我哋嘅作品；之後係全部項目同聯絡方法。

## 點樣行

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # 出 dist/
npm run preview  # 睇返 build 咗嘅版本
```

用 [Astro](https://astro.build)，冇用其他前端框架。three.js 同 to-jyutping 都係 npm 依賴。

## 嘢喺邊度

| 想改乜 | 去邊度改 |
| --- | --- |
| 項目名、描述、授權、連結 | `src/data/projects.ts` |
| 標題、每一章嘅文案、聯絡方法 | `src/pages/index.astro` |
| 河道、城市、山、沿途風物嘅位置，鏡頭路線，每章佔幾多滾動 | `src/data/river.ts` |
| 3D 場景點畫、點郁（木棉花、山、建築、龍舟） | `src/scripts/scene.ts` |
| 顏色、字體、版面 | `src/styles/global.css` |
| 粵拼顯示（建站嗰陣用 to-jyutping 生成） | `src/components/Jyutping.astro` |

## 字體

全站用九龍活字嘅**空明朝體（Ku Mincho）**，係商業字體。

- `public/fonts/km-page.woff2` 係淨係包住頁面用到嘅字嘅子集，所以開箱就行得。
- 改咗文案、多咗新字嘅話，新字會跌落系統字體。兩個解決方法：
  1. 將有授權嘅 `KuMincho-R.woff2` 放入 `public/fonts/`，樣式表已經將佢設做後備（`KuMincho Full`）；或者
  2. 將佢放入 `fonts-src/`，`npm run build` 之後行 `npm run font` 重新切子集（要 `pip install fonttools brotli`），再 build 一次。
- 上線之前要確認授權包唔包 canclid.org。

## 仲未確認嘅內容

- 「合作過：Google 翻譯粵語、Common Voice 粵語」後面標住「待確認」，要補返實際做咗乜。
- `gzdd` 嘅描述係照 Hugging Face 頁面寫嘅（PDF 文獻、約 5,560 份、CC0-1.0），未有全名。
- `python-jyutping` 嘅描述同授權未核實。
- 「補丁 bou2 ding1」「處理 cyu5 lei5」係 to-jyutping 嘅輸出，同口語可能唔同。
- 地圖係示意圖：城市係真實經緯度，河道同海岸線係手畫順嘅，建築畫得比實際大好多。
