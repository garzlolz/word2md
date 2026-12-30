/**
 * zh-TW.js - 繁體中文語系字典
 */
export const zhTW = {
  meta: {
    title: 'word2md - 多格式文件轉 Markdown 工具'
  },
  header: {
    language: '語言',
    outputFormat: '輸出格式'
  },
  uploader: {
    title: '上傳文件檔案',
    dropTitle: '將檔案拖曳至此',
    dropDesc: '支援 .docx、.odt、.pdf、.html、.zip',
    privacyNote: '純前端本機解析，檔案不經伺服器',
    startConvert: '開始轉換'
  },
  notion: {
    title: 'Notion 網址',
    tokenPlaceholder: 'Notion API Token',
    hint: 'Token 只會傳送至 Notion 官方 API，不會儲存。',
    getToken: '取得 Token'
  },
  history: {
    title: '轉換歷史記錄',
    clearBtn: '清空紀錄',
    clearTitle: '清空歷史紀錄',
    empty: '尚無轉換記錄',
    confirmClear: '確定要清空所有的歷史轉換紀錄嗎？',
    clearedToast: '已清空歷史紀錄',
    loadedToast: '已載入「{name}」歷史紀錄',
    imageCountMeta: '{count} 張圖片'
  },
  preview: {
    tabRendered: '排版預覽',
    tabRaw: 'Markdown 原始碼',
    btnCopy: '複製內容',
    btnDownloadZip: '下載 ZIP',
    btnDownloadMd: '下載 .md',
    loadingTitle: '正在轉換文件...',
    loadingDesc: '處理中，請稍候',
    welcomeTitle: '尚未選擇文件',
    welcomeDesc: '請從左側上傳 DOCX、ODT、PDF、HTML 或 ZIP 檔案，轉換後將在此顯示預覽與 Markdown 內容',
    errorTitleDefault: '文件轉換失敗',
    errorTitleFile: '「{name}」轉換失敗',
    errorDescDefault: '轉換過程發生錯誤，請檢查檔案格式是否正確。',
    statCurrentFile: '目前檔案',
    statImageCount: '擷取圖片數',
    statImageUnit: '{count} 張',
    rawPlaceholder: 'Markdown 程式碼將顯示於此...',
    missingImageBadge: '🖼️ 缺漏圖片: {name}',
    imageBadge: '🖼️ 圖片: {name}'
  },
  toast: {
    convertSuccess: '轉換成功！共擷取 {count} 張圖片',
    convertError: '轉換失敗：{message}',
    copySuccess: '已複製 Markdown 內容至剪貼簿！',
    copyError: '複製失敗，請手動選取複製',
    zipPackaging: '正在封裝下載 ZIP 包...',
    zipSuccess: 'ZIP 檔案下載成功！',
    zipError: '封裝下載失敗：{message}',
    mdEmbeddedSuccess: 'Markdown 檔案（已內嵌 {count} 張 Base64 圖片）下載成功！',
    mdSuccess: 'Markdown 檔案下載成功！',
    mdError: '下載失敗：{message}'
  },
  errors: {
    noFile: '未提供任何檔案',
    unsupportedFormat: '不支援的檔案格式！僅支援：{formats}',
    fileTooLarge: '檔案大小超出限制 (最大支援 50MB)',
    noHtmlInZip: 'ZIP 檔案內未找到任何 .html 網頁文件！',
    jszipNotLoaded: 'JSZip 程式庫未載入，請確認網路連線或 CDN 設定。',
    zipEntryNotFound: 'ZIP 檔案中找不到路徑：{path}',
    pdfEmpty: '檔案內容為空或長度過短，非有效 PDF 文件。',
    pdfCloudBusyXml: '此檔案並非真正的 PDF，而是雲端服務（如 Office 365 / SharePoint / OneDrive）下載失敗時傳回的 XML 錯誤通知（伺服器忙碌），請重新由雲端下載此檔案。',
    pdfInvalidXml: '此檔案內容為 XML 資料，並非標準 PDF 文件。',
    pdfInvalidHtml: '此檔案內容為 HTML 網頁（可能為雲端驗證頁或失敗頁面），並非標準 PDF 文件。',
    pdfCorrupted: '此檔案開頭缺少 PDF 標記 (%PDF)，可能已損毀或未完整下載。',
    pdfPassword: '此 PDF 檔案已設定密碼保護，目前暫不支援加密文件的轉換。',
    pdfStructureCorrupted: 'PDF 檔案結構損壞或無效，無法順利解析。',
    notionInvalidUrl: '無法辨識的 Notion 頁面網址。',
    notionTokenRequired: '請提供 Notion API Token。',
    notionUnauthorized: 'Notion Token 無效或已過期。',
    notionForbidden: '此 Token 沒有讀取內容的權限。',
    notionNotFound: '找不到頁面，或此 Token 無權存取。請在頁面的「•••」→「Connections」加入你的 connection。',
    notionNetwork: '無法連線至 Notion API，請檢查網路或代理設定。',
    notionApi: 'Notion API 錯誤（{status}）：{message}'
  },
  parser: {
    missingImage: '🖼️ 缺漏圖片: {name}',
    tocDefaultTitle: '目錄',
    untitled: '未命名頁面',
    unsupportedNotionBlock: '不支援的 Notion 區塊：{type}'
  }
};
