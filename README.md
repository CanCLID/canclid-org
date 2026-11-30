# canclid.org

CanCLID（粵語計算語言學基礎建設組）嘅主頁。一頁過：用 three.js 畫一條西江由南寧流到珠江口，鏡頭沿江而下，逐段帶出組嘅作品。

## 技術棧

[Astro](https://astro.build) 純靜態站（無其他前端框架），[three.js](https://threejs.org) 畫 3D 場景，[to-jyutping](https://www.npmjs.com/package/to-jyutping) 顯示粵拼；全站空明朝體（Ku Mincho）係用 fonttools 切出嘅字體子集。

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # 出 dist/
```
