# kr-jeonse-guard 專案交接

## 目標與使用情境

- **產品名稱**：전월세 깡통전세 안전점검（Korea Jeonse Safety Guard），專案路徑 `C:\projects\webApp\kr-jeonse-guard`，目前版本 **`v001 · Beta`**。
- **適用地區與分類**：**(A) 類硬法規／硬格式地區限定 App**，地區代碼（ISO 3166-1 alpha-2）為 **`KR`**（公開清單標記 `data-region="KR"`）。
- **核心功能（80/20 MVP）**：
  1. **전세가율與 선순위 근저당 風險試算**：以「시세·실거래가」或「공시가격（HUG 140% 인정가 · 126% 보증한도）」計算總負債比與純全租比，顯示 70% / 80% / 90% / 100% 視覺量表與 75% 拍賣假設預估回補額。
  2. **지역별 소액임차인 최우선변제금**：依韓國《주택임대차보호법 시행령》（2023.02.21 修正、2026 現行）4 級距（서울 1.65억/5,500만、과밀억제권역等 1.45억/4,800만、광역시等 8,500만/2,800만、기타 7,500만/2,500만）判定資格與 주택가액 1/2 上限，並標明以「최선순위 담보물권 설정일」為準且 월세不計入小額承租門檻。
  3. **반전세（半全租）換算**：可填 월세 與 전월세전환율（預設 5.0%），計算 환산전세금 供租金比較。
  4. **簽約前後 7 項檢查清單**：涵蓋 등기부등본、건축물대장、國稅／地方稅完納、보증보험 特約、餘款日重查、전입신고、확정일자，狀態存於本機。
  5. **結果分享與快速重設**：支援一鍵複製純文字診斷摘要、雜湊參數連結分享（不送出伺服器）及帶 4.2 秒 Undo 的重設按鈕。

## 施工前查核與適用條件

- **查核日期**：2026-12-26，已完整讀取 `C:\projects\webApp\AGENTS.md`、`webapp-kit/AGENTS.md`、`languages.md`、`publishing.md`、`design.md`、`legal.md`、`docs/TASTE.md`、`docs/LOCKING.md`。
- **語系豁免（(A) 類 + Beta）**：依 `languages.md` (A) 類硬地區限定條款與使用者授權，產品 UI 僅提供 `ko`（預設韓國母語）與 `en`（英文），其餘語系安全回退至 `en`；語言選單依 R100 收折於「？」頂端。`tools/directory-names.json` 已填齊 18 語系簡短名稱並附註適用地區。
- **裝置與排版**：採全裝置響應式（桌機雙欄、手機單欄直向，按鈕 ≥ 44×44px，頂端保留安全區 `--top-gap`）；純工具計算、無聲音訊或鏡頭需求，不提供 Siri 捷徑。

## 檔案分工、資料保存、版本與快取機制

- `index.html`、`style.css`、`app.js`、`locales.js`、`version.js`（維持 `const RELEASE = 'v001';`，頁首顯示 `v001 · Beta`）、`site.js`、`download.js`、`versions.js`、`sw.js`、`manifest.webmanifest`、`icons/app-{180,192,512}.png`。
- 使用 `localStorage.getItem/setItem/removeItem`（包於 `try/catch`）保存 `kr-jeonse-guard.language` 與 `kr-jeonse-guard.state.v1`（含 `schemaVersion: 1`）；未呼叫 `clear()` 或 `Object.keys()`，相容 `tools/history.mjs` 舊版隔離規則。
- `sw.js` 採 `manual`（主畫面手動更新）與 `browser`（瀏覽器自動查版）雙快取隔離。

## 單檔離線版產生與驗收、授權和素材來源

- `node tools/prepare-preview.mjs` 自動建置 `offline.html`（內嵌 CSS、核心 JS、MIT `LICENSE` 全文與反饋連結，零外部執行期 CDN）。
- 授權為 MIT License（`LICENSE`），純文字署名 `by TaiOne`。所有圖示由 `tools/icons.mjs` 原生繪製，內文圖示為原創 SVG，法規門檻為韓國公開法定常數。

## 共用 webApps.html 與 GitHub 公開 webApps 目錄各自的登記及驗收狀態

- **Local 測試清單（`catalog.local`）**：已執行 `node webapp-kit/tools/catalog.mjs --add kr-jeonse-guard "Korea Jeonse Safety Guard"` 登記並刷新。
- **GitHub 公開目錄（`webApps`）**：採 `node webapp-kit/tools/publish-app.mjs kr-jeonse-guard --publish --queue` 投遞 `directory_queue` 佇列（待 `webApps` 公關批次 `flush` 合併上線），註明 `(A)` 類 `data-region="KR"` 與 `Beta` 標籤。

## 本機預覽、測試、建置及發布指令

```powershell
Set-Location C:\projects\webApp\kr-jeonse-guard
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node ..\webapp-kit\tools\stability-lint.mjs kr-jeonse-guard --strict
node ..\webapp-kit\tools\stability-smoke.mjs kr-jeonse-guard
node tools/preview.mjs
```

## GitHub 儲存庫、分支、Pages 來源、正式網址

- **目標儲存庫**：`peterkuo/kr-jeonse-guard`（Public，分支 `main`）
- **GitHub Pages**：`main` 根目錄（`/`），正式網址 `https://peterkuo.github.io/kr-jeonse-guard/`
- **瀏覽統計**：GoatCounter 固定路徑 `/kr-jeonse-guard/`（僅正式站線上頂層開啟計數）。
- **目前推送狀態（受 GitHub 建倉速率限制暫停）**：
  - 本機 `main` 已完成乾淨提交並通過全數驗收（`verify.mjs` 19/19、`stability-lint.mjs --strict` 0/0、`stability-smoke.mjs` 5/5、無頭 Edge CDP 深測 PASS）。
  - 執行 `gh repo create` 時遭遇 GitHub GraphQL 限制：`You have created too many repositories, too quickly. (createRepository)`，已透過 `gh-throttle.mjs cooldown 1800` 登記全域冷卻至 **`2026-12-26T04:30:53.566Z`**（12:30:53+08:00），本機未保留半成品遠端。
- **冷卻結束後一鍵補推與入列指令**（PowerShell，請先確認 `gh-throttle.mjs status` 為 `allowed: true`）：

```powershell
Set-Location C:\projects\webApp\kr-jeonse-guard
node ..\webapp-kit\tools\gh-throttle.mjs acquire --wait 90 --owner kr-jeonse-guard-resume
if ($LASTEXITCODE -eq 0) {
  gh repo create peterkuo/kr-jeonse-guard --public --description "Korea Jeonse & Banjeonse deposit safety audit tool (100% offline, KR region-locked)" --homepage "https://peterkuo.github.io/kr-jeonse-guard/" --source . --remote origin --push
  if ($LASTEXITCODE -eq 0) {
    gh api -X POST repos/peterkuo/kr-jeonse-guard/pages -f source[branch]=main -f source[path]=/
    node ..\webapp-kit\tools\publish-app.mjs kr-jeonse-guard --publish --queue
    node ..\webapp-kit\tools\catalog.mjs --refresh
  }
}
```

## 已測項目與結果、實機待測項目

- **自動化測試（2026-12-26）**：
  - `node --test tools/verify.mjs`：**19/19 PASS**（含韓國全租／HUG 126%／半全租／최우선변제금 數學測試、單檔離線與隔離測試、GoatCounter 隱私隔離、無孤兒控件）。
  - `stability-lint.mjs kr-jeonse-guard --strict`：**0 error, 0 warn PASS**。
  - `stability-smoke.mjs kr-jeonse-guard`：**5/5 gates PASS**（乾淨載入、損毀儲存自癒、桌機／手機直橫三視窗零溢位、離線互動、連點耐受）。
  - 自檢無頭 Edge CDP 深測：`390×844` 手機 22 個可見控件全過中心點 Hit-Test 且按鈕 ≥ 44×44px；預設／Reset／4.2s Undo／`en` 切換／`file://offline.html` 均正常。
- **實機待測**：iPhone / iPad Safari 與 Android Chrome 加入主畫面、離線重開與虛擬鍵盤捲動待實機抽測；未來轉正（移除 `Beta`）前須依 `webapp-kit/docs/PERSONA-QA.md` 補跑 5 角色黑盒假人驗貨。

## 已知限制與下一步

- Beta 期依 `(A)` 類豁免僅提供 `ko` + `en` UI；轉正前可視需要擴充全 18 語系 UI 並移除 `Beta` 標記。
- 預設以使用者填入之 시세／공시가격與 채권최고액 試算，不連線查詢外部實價登錄或 인터넷등기소 API。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-26T08:46:16.381Z
- **GitHub 儲存庫**：https://github.com/peterkuo/kr-jeonse-guard（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/kr-jeonse-guard/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs kr-jeonse-guard --sync --queue` 投遞至 `webApps` 待合批收錄。

- 2026-12-27 (v002): 依 R105/R154 補齊 `[hidden] { display: none !important; }` / `#toast:not(:popover-open):not(.show)` 防護，`stability-lint` 0 錯誤與 `stability-smoke` 8/8 通過。
