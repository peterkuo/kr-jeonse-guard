# kr-jeonse-guard 專案規則

此為獨立的 GitHub Pages Web App，定位為 **(A) 類硬法規／硬格式地區限定 App**，適用地區代碼（ISO 3166-1 alpha-2）：`KR`（`data-region="KR"`）。先讀全域指示指定的共用庫，或相鄰的 `../webapp-kit/AGENTS.md` 及其共用章節。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案的具體例外優先。用繁體中文溝通。

## 本專案特有規範與豁免

- **地區限定歸類（Class A / `KR`）**：綁定韓國《주택임대차보호법 시행령》（2023.02.21 修正、2026 現行）小額承租人最優先受償門檻（소액임차인 최우선변제금）及 HUG 全租保證保險 126% 規則（공시가격 × 140% × 90%），於公開清單標記 `data-region="KR"`。
- **介面語系豁免（Beta 與 (A) 類豁免）**：依 `../webapp-kit/languages.md`「(A) 類硬地區限定 App」與使用者授權，產品內文 UI 僅提供韓國母語（`ko`）與英文（`en`），其餘語系自動回退至 `en`；公開清單 `tools/directory-names.json` 仍維持完整 18 語系簡短名稱並標註適用地區（韓國／KR）。
- **Beta 標記**：首版標記為 `v001 · Beta`（`version.js` 維持 `const RELEASE = 'v001';`，頁首顯示 `v001 · Beta`）；轉正移除 `Beta` 前須通過 `../webapp-kit/docs/PERSONA-QA.md` 5 角色黑盒驗貨。
- **免責聲明與隱私**：所有試算與檢查清單 100% 於瀏覽器本機執行，不將金額、地區或清單狀態上傳至伺服器；結果區與「？」說明均明示僅供參考、非正式法律／稅務意見。
- **交付與驗收指令**：每次修改先跑 `node tools/prepare-preview.mjs`、`node --test tools/verify.mjs`、共用庫 `node ../webapp-kit/tools/stability-lint.mjs kr-jeonse-guard` 與 `node ../webapp-kit/tools/stability-smoke.mjs kr-jeonse-guard`（搭配 `concurrency-gate.mjs` 閘門控制）。
