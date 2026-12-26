# 開 App · Shortcut Launcher

一頁個人 webapp：儲存去你其他 apps 嘅 shortcut buttons，撳一下就開。新 app 加唔使改 code，喺介面撳「新增捷徑」貼網址就得。

- **Surface：Operate** — 核心係「撳捷徑去另一個 app」，唔係宣傳頁；無 hero、無 feature cards。
- **預設捷徑**（第一次開先入，之後你刪晒都唔會再自動加返）：
  - 出行通HK（Bus ETA）：<https://bmokpy.github.io/bus-eta/>（釘選，2026-12-27 核實 HTTP 200）
  - 待辦：<https://bmokhermes.github.io/exp-todo-list/>（釘選，2026-12-27 核實 HTTP 200）
- **未放入**：HKIA航班、六合彩紀錄、Skychan demo 喺本機專案仲未有公開 URL（Skychan GitHub Pages 實測 404；六合彩 README 寫未部署），所以唔砌假 link。部署咗之後自己喺介面新增嗰條 URL 就得。
- **版式三切換**（「版式」掣，存 `launcher.prefs.v1`，預設大磚）：大磚（常用做非對稱大磚、第一個跨版面，其他保持索引 rows）／索引（純 rows）／圖示牆（主畫面式 icon grid）。設計參考：oil-ui（GitHub，拆標杆／打破品類套路）、Raycast design system（`popular-web-designs`，tinted canvas＋surface 分層＋accent 只做標點）、unslop design playbook；借關係唔抄品牌色／標誌。
- **功能**：搜尋（名稱／備註／host，按 `/` 快速聚焦）· 常用釘選分區 · 編輯模式（修改／刪除（撳兩下確認）／釘選）· 新增／修改表單（網址冇 scheme 自動加 `https://`，只准 http/https）· 匯出／匯入 JSON（按網址去重）· 深淺色跟系統 · header 即時日期時間 · 可安裝 PWA（manifest + service worker，斷網開返個殼；資料喺 localStorage，唔使網）。每個捷徑 tile 按 host 派一個 muted hue（6 個 token class），chrome 保持中性。
- **資料**：`launcher.shortcuts.v1`（本機 per-device，唔上傳、唔同步）。公開部署都一樣：他人開同一條 link 只見佢自己部裝置嘅清單。
- **設計**：warm paper 索引 rows、hairline 分隔、一個 accent `#08707f`（文字）／`#0d97ab`（填充），tile 係名稱派生嘅 monogram，無 gradient/glass/emoji icon。Credit: unslop design playbook（Damir Sokolovsky, CC BY 4.0）。
- **v2.1 layout audit**（2026-12-27，依 impeccable `layout` + jakubkrehel `better-layout`）：量度組間距（label→rows 8px、組間 16–24px，合 2× 規則）、sticky `scroll-padding-top:124px`、320px 極端寬度（≤400px 版式掣轉 icon-only、header 掣 nowrap）、長名稱兩行 clamp + `title` 全文、squint test 截圖（`preview/squint-12.png`）。參考 skill 均已存入書籤：impeccable、jakubkrehel/skills、ui-ux-pro-max、universal-ux-ui-design、XIAS、designer-skills（只抽讀規則，未安裝任何 plugin/hook）。

## 本地預覽

```bash
cd /opt/data/profiles/webdev-bot/projects/app-launcher
python3 -m http.server 8767
# 開 http://127.0.0.1:8767/
```

## 檔案

```
index.html  app.css  app.js  sw.js  manifest.webmanifest  icons/  preview/
```

## 部署狀態

- 沙盒公開版：<https://bmokhermes.github.io/exp-app-launcher/>（repo `bmokhermes/exp-app-launcher`，Pages 由 `main` 分支根目錄服務，2026-12-27 推；未揀定版式前只作 review）
- 概念稿 A/B/C：<https://bmokhermes.github.io/exp-app-launcher/concepts.html>
- 公開只係公開個 app 外殼：捷徑資料只存喺訪客自己部裝置嘅 localStorage，唔上傳、唔同步，他人開同一條 link 見唔到你啲捷徑。
- iPhone 加入主畫面：分享 → 加入主畫面；Android：瀏覽器選單 → 安裝應用程式。
