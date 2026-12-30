<p align="center">
  <img src="assets/images/logo.svg" width="96" height="96" alt="word2md Logo">
</p>

<h1 align="center">word2md</h1>

<p align="center">
  <a href="https://opensource.org/licenses/ISC"><img src="https://img.shields.io/badge/License-ISC-blue.svg" alt="License: ISC"></a>
  <a href="https://pages.github.com/"><img src="https://img.shields.io/badge/GitHub%20Pages-Ready-brightgreen.svg" alt="Deploy to GitHub Pages"></a>
  <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules"><img src="https://img.shields.io/badge/Architecture-Pure%20ESM%20%2B%20CDN-purple.svg" alt="Architecture: Pure ESM + CDN"></a>
  <a href="https://github.com/goldbergyoni/nodebestpractices"><img src="https://img.shields.io/badge/Architecture-Node%20Best%20Practices-blueviolet.svg" alt="Architecture: Clean Code"></a>
</p>

**word2md** 是一個極速、輕量且注重隱私的**純前端多格式文件轉 Markdown 工具**。

專案遵循 [goldbergyoni/nodebestpractices](https://github.com/goldbergyoni/nodebestpractices) 規範之清晰分層架構（Clean Code），採用 **原生 ES Modules (ESM) + CDN** 的零打包架構。

> [!NOTE]
> **隱私第一 (100% Client-Side)**：所有文件解析（DOCX、ODT、PDF、HTML、ZIP 網頁包）與圖片擷取均直接在使用者瀏覽器的本機記憶體完成，檔案完全不會上傳到任何伺服器。使用 Notion 網址時，瀏覽器只會連線至 Notion 官方 API 與其圖片網址，Token 不會儲存。專案天然支援直接部署於 **GitHub Pages** 或各類靜態主機。

---

## 主要特色 (Features)

- **純前端運作，檔案不上傳**:
  - 瀏覽器內解析：使用原生 `DOMParser`、`JSZip` 與 `PDF.js` 處理檔案，不經任何後端伺服器，保障隱私。
  - 免打包流程：使用原生 ES Modules，修改後重新整理即可測試。
  - 支援靜態託管：可直接部署於 GitHub Pages 等靜態網站服務。

- **預覽與編輯輔助**:
  - **排版預覽與原始碼切換**：可切換檢視渲染後的排版或 Markdown 原始碼，並提供快速複製功能。
  - **寬表格自適應水平捲動**：避免多欄位表格撐破版面，提供獨立水平捲動條。
  - **待辦清單 (GFM Task List)**：支援轉換待辦核取方塊與完成線。

- **多格式支援**:
  - **DOCX 轉換**：使用 Mammoth.js 進行語意轉換，支援標題階層、粗體斜體、清單、表格與內嵌圖片擷取。
  - **ODT 轉換**：支援標題階層、文字樣式（粗體、斜體、底線、刪除線）、清單、表格與目錄。
  - **PDF 轉換**：使用 Mozilla PDF.js 進行幾何空間聚類與字級眾數推導，自動識別多級大綱標題、段落流與項目清單，並抽取內嵌影像。
  - **HTML 轉換**：整合 Turndown 與 GFM，處理 Notion 匯出格式、過濾雜訊標籤並擷取內嵌圖片。
  - **ZIP 網頁包解壓**：自動讀取 HTML 與圖片資料夾，將 Markdown 圖片路徑轉換為相對目錄。
  - **Notion 網址**：貼上頁面網址與 API Token，經官方 API 轉換內文並下載圖片。
  - **缺漏圖片標記**：匯出若缺少圖片，會標記為 `[🖼️ 缺漏圖片: 名稱](Pictures/檔名)`，方便後續補齊。

- **下載與儲存**:
  - **下載 .md 檔**：自動將擷取之圖片轉為 Base64（`data:image/...;base64,...`）一併內嵌於單一 Markdown 檔案中，方便獨立攜帶與分享。
  - **打包下載 ZIP**：保留 Markdown 相對路徑（`Pictures/檔名`）與實體圖片資料夾區隔，一併打包為 ZIP 檔案下載。
  - **本機歷史紀錄**：在 `localStorage` 保留最近 50 筆轉換紀錄，點選即可重新載入。
  - **多語系支援 (i18n)**：支援繁體中文（`zh-TW`）與英文（`en`）即時切換，自動偵測瀏覽器語系並記憶使用者偏好。

---

## 支援格式一覽 (Supported Formats)

| 格式 | 副檔名 | 支援項目 |
| :--- | :--- | :--- |
| **DOCX** | `.docx` | 大綱標題 (`#`-`######`)、文字樣式、GFM 表格、巢狀清單、圖片擷取 |
| **ODT** | `.odt` | 大綱標題 (`#`-`######`)、文字樣式、GFM 表格、清單、目錄 (TOC)、圖片擷取 |
| **PDF** | `.pdf` | 空間座標聚類、字級眾數推導標題 (`#`-`####`)、項目清單、內嵌圖片抽取 |
| **HTML** | `.html`, `.htm` | GFM 表格、清單、Notion 待辦清單 (`- [ ]`)、Base64 圖片擷取、清理非必要標籤 |
| **ZIP 網頁包** | `.zip` | 包含主 HTML 與圖片資料夾的完整網頁封裝包，自動關聯圖片並轉為相對路徑 |

### 使用 Notion 網址

1. 在 [Notion Developer portal](https://www.notion.so/developers/tokens) 建立 Personal access token；或使用 internal connection 的 token，並在頁面的「•••」→「Connections」加入該 connection。
2. 在網頁貼上網址與 Token，或使用 CLI（輸出至目前目錄）：
   ```bash
   NOTION_TOKEN=<token> node run-convert.js "https://app.notion.com/p/..."
   ```

子頁面與資料庫只會輸出連結。若 CLI 在公司代理環境出現憑證錯誤，請改用 `node --use-system-ca run-convert.js ...`。

---

## 技術棧 (Tech Stack)

- **前端架構核心**：純原生 ES Modules (JavaScript ES2022+)，零打包建置步驟 (No Build Step)
- **程式碼規範**：遵循 [goldbergyoni/nodebestpractices](https://github.com/goldbergyoni/nodebestpractices) 清晰分層架構（Clean Code）
- **外掛依賴 (CDN)**：
  - [Mozilla PDF.js 3.11.174](https://github.com/mozilla/pdf.js)（純前端 PDF 座標聚類與文字/影像解析）
  - [Mammoth.js 1.8.0](https://github.com/mwilliamson/mammoth.js)（純前端 DOCX 語意解析）
  - [JSZip 3.10.1](https://stuk.github.io/jszip/)（純前端 ODT 解壓與記憶體 ZIP 封裝）
  - [Turndown 7.2.4](https://github.com/mixmark-io/turndown) + [turndown-plugin-gfm](https://github.com/mixmark-io/turndown-plugin-gfm)（HTML 轉 Markdown）
  - [Lucide Icons](https://lucide.dev/)（極簡現代圖標集）
- **樣式系統**：Vanilla CSS3（HSL Design Tokens、自適應 Flexbox/Grid 佈局、Glassmorphism）
- **資料儲存**：瀏覽器原生 `localStorage`（歷史紀錄）

---

## 專案結構 (Repository Structure)

遵循 [goldbergyoni/nodebestpractices](https://github.com/goldbergyoni/nodebestpractices) 規範之清晰分層架構（Clean Code）：

```text
word2md/
├── index.html                      # 網頁入口（透過 CDN 載入 JSZip、Mammoth、PDF.js、Turndown 與 Lucide）
├── assets/                         # 靜態資源目錄
│   ├── css/
│   │   └── style.css               # 介面樣式與表格捲動設定
│   └── images/
│       ├── logo.svg                # 專案向量標誌
│       ├── favicon.svg             # 網站圖示
│       └── logo.png                # 高解析度點陣圖標
├── src/                            # 核心原始程式碼 (Source Root)
│   ├── index.js                    # 應用程式啟動入口
│   ├── i18n/                       # 多語系國際化層 (i18n)
│   │   ├── i18n.service.js         # 語系偵測、切換、參數插值與 DOM 綁定服務
│   │   └── locales/                # 語系字典檔
│   │       ├── zh-TW.js            # 繁體中文語系字典
│   │       └── en.js               # 英文語系字典
│   ├── config/                     # 設定常數層
│   │   ├── app.config.js           # 支援副檔名、檔案大小限制
│   │   └── storage.config.js       # LocalStorage 鍵值與歷史上限
│   ├── components/                 # UI 元件層
│   │   ├── uploader.component.js   # 拖曳與檔案選取元件
│   │   ├── preview.component.js    # 預覽與下載控制元件
│   │   ├── history.component.js    # 歷史紀錄列表元件
│   │   └── toast.component.js      # 通知提示元件
│   ├── services/                   # 服務層
│   │   ├── conversion.service.js   # 轉換流程調度
│   │   ├── notion.service.js       # Notion API 存取與圖片下載
│   │   ├── storage.service.js      # 歷史紀錄本機儲存
│   │   └── zip.service.js          # ZIP 解壓縮與打包服務
│   ├── domain/                     # 核心轉換邏輯層（純邏輯）
│   │   ├── docx/
│   │   │   └── docx-parser.js      # DOCX 語意轉換與圖片擷取
│   │   ├── pdf/
│   │   │   └── pdf-parser.js       # PDF 座標聚類、字級眾數推導與圖片擷取
│   │   ├── notion/
│   │   │   ├── notion-url.js       # Notion 網址解析
│   │   │   └── notion-renderer.js  # Notion 區塊轉 Markdown
│   │   ├── odt/
│   │   │   ├── odt-parser.js       # ODT XML 節點解析與轉換
│   │   │   └── odt-styles.js       # ODT 樣式與標題層級推導
│   │   └── html/
│   │       ├── html-parser.js      # HTML 轉換與圖片擷取
│   │       ├── table-converter.js  # 強固型表格轉 GFM 演算法 (跨欄/換行/對齊)
│   │       └── notion-rules.js     # Notion 專用規則與表格段落緊湊化
│   └── utils/                      # 共用工具函式庫
│       ├── dom.util.js             # DOM 操作與檔名清理
│       ├── format.util.js          # 檔案大小與時間格式化
│       └── markdown-render.util.js # Markdown 轉 HTML 預覽渲染
├── run-convert.js                  # CLI 轉換指令稿（支援 DOCX、ODT、PDF 與 Notion 網址，共用 domain 邏輯）
├── generate-test-docx.js           # 測試用 DOCX 檔案產生器
├── generate-test-odt.js            # 測試用 ODT 檔案產生器
├── generate-test-pdf.js            # 測試用 PDF 檔案產生器
├── test/                           # 自動化測試（執行 npm test）
├── package.json                    # 專案設定檔
└── README.md                       # 說明文件
```

---

## 快速開始與部署 (Quick Start & Deployment)

### 部署到 GitHub Pages

本專案為純靜態網站，無需建置步驟，推送到 GitHub 即可啟用：

1. 將程式碼推送到 GitHub：
   ```bash
   git push origin main
   ```
2. 進入儲存庫的 **Settings > Pages**。
3. 在 **Build and deployment > Source** 選擇 **Deploy from a branch**。
4. 分支選擇 `main`，路徑選擇 `/ (root)`，儲存設定。
5. 稍候片刻即可透過 `https://<使用者名稱>.github.io/<儲存庫名稱>/` 瀏覽。

---

### 本機執行 (Local Development)

> [!TIP]
> 本專案使用原生 ES Modules，請透過本機 HTTP 伺服器開啟（不支援直接以 `file://` 協議瀏覽）：

#### 使用 npm / npx
```bash
npm run dev
# 或
npx serve .
```

#### 使用 VS Code Live Server
在 `index.html` 按右鍵選擇 **Open with Live Server**。

#### 使用 Python
```bash
python -m http.server 8000
```
開啟瀏覽器前往 `http://localhost:8000` 即可使用。
