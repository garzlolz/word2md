/**
 * html-parser.js - HTML 與 Notion 轉 Markdown 核心轉換器
 */
import { cleanNavigationNoise, preprocessNotionDom } from './notion-rules.js';
import { convertTableNodeToGfm } from './table-converter.js';
import { normalizeMarkdown } from '../../utils/format.util.js';
import { safeDecodeUri } from '../../utils/dom.util.js';
import { t } from '../../i18n/i18n.service.js';

// Base64 Data URL 轉為 Blob 物件
export function dataUrlToBlob(dataurl) {
  const arr = dataurl.split(',');
  const mime = arr[0].match(/:(.*?);/)[1];
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  return new Blob([u8arr], { type: mime });
}

/**
 * 建立並配置 Turndown 實例
 * @param {Object} [TurndownClass] 可選自訂 TurndownService 類別 (用於測試相容)
 * @param {Object} [gfmPlugin] 可選 GFM 外掛 (用於測試相容)
 */
export function createTurndownInstance(TurndownClass = null, gfmPlugin = null) {
  const Service = TurndownClass || (typeof TurndownService !== 'undefined' ? TurndownService : null);
  if (!Service) {
    throw new Error('未提供 TurndownService 且當前環境無全域 TurndownService');
  }

  const service = new Service({
    headingStyle: 'atx',
    codeBlockStyle: 'fenced',
    bulletListMarker: '-',
    emDelimiter: '*'
  });

  const gfm = gfmPlugin || (typeof turndownPluginGfm !== 'undefined' ? turndownPluginGfm.gfm : null);
  if (gfm) {
    service.use(gfm);
  }

  // 強固型表格規則：覆蓋 GFM 脆弱實作，解決 colspan、單元格換行/清單、管道符號與矩陣長短不齊破版
  service.addRule('robustTable', {
    filter: 'table',
    replacement: function (content, node) {
      return convertTableNodeToGfm(node, service);
    }
  });

  // 底線規則
  service.addRule('underline', {
    filter: ['u', 'ins'],
    replacement: function (content) {
      return `<u>${content}</u>`;
    }
  });

  // 換行規則
  service.addRule('lineBreak', {
    filter: 'br',
    replacement: function () {
      return '  \n';
    }
  });

  return service;
}

function normalizeImageSrc(src) {
  return safeDecodeUri(src.split(/[?#]/)[0]).replace(/\\/g, '/');
}

function resolvePath(basePath, relativePath) {
  const segments = relativePath.startsWith('/') ? [] : basePath.split('/').filter(Boolean);
  for (const segment of relativePath.split('/')) {
    if (segment === '..') segments.pop();
    else if (segment && segment !== '.') segments.push(segment);
  }
  return segments.join('/');
}

/**
 * 在 ZIP 圖片中尋找對應路徑：先比對完整路徑，再比對路徑結尾，最後才比對檔名
 * @param {string} src 
 * @param {Map<string, Blob>} imagesMap 
 * @param {string} [basePath] HTML 檔所在目錄
 * @returns {string|null}
 */
function findLocalImagePath(src, imagesMap, basePath = '') {
  const cleanSrc = normalizeImageSrc(src);
  const resolved = resolvePath(basePath, cleanSrc);
  if (!resolved) return null;
  if (imagesMap.has(resolved)) return resolved;

  const suffix = `/${resolvePath('', cleanSrc)}`;
  const baseName = `/${resolved.split('/').pop()}`;
  const paths = [...imagesMap.keys()];
  return paths.find(p => `/${p}`.endsWith(suffix))
    || paths.find(p => `/${p}`.endsWith(baseName))
    || null;
}

/**
 * 解析 HTML 字串並產生 Markdown 與抽取圖片列表
 * @param {string} htmlContent 
 * @param {Map<string, Blob>} [localImagesMap] 
 * @param {Object} [options] 
 * @param {string} [options.basePath] HTML 檔在 ZIP 內的所在目錄
 * @returns {{markdown: string, images: Array<{fileName: string, blob: Blob, objectUrl?: string}>}}
 */
export function parseHtmlContent(htmlContent, localImagesMap = new Map(), options = {}) {
  const parser = options.parserInstance || (typeof DOMParser !== 'undefined' ? new DOMParser() : null);
  if (!parser) {
    throw new Error('未提供 DOMParser 實例且當前環境無全域 DOMParser');
  }

  const doc = parser.parseFromString(htmlContent, 'text/html');

  // 1. 預處理 Notion DOM
  preprocessNotionDom(doc);

  const extractedImages = [];
  const localFileNames = new Map();
  const usedNames = new Set();
  let imageCounter = 1;

  // 不同資料夾可能有同名圖片，輸出時會攤平至 Pictures/，需避免互相覆蓋
  const toUniqueName = name => {
    const dot = name.lastIndexOf('.');
    let unique = name;
    for (let i = 2; usedNames.has(unique.toLowerCase()); i++) {
      unique = `${name.slice(0, dot)}_${i}${name.slice(dot)}`;
    }
    usedNames.add(unique.toLowerCase());
    return unique;
  };

  const addImage = (fileName, blob) => extractedImages.push({
    fileName,
    blob,
    objectUrl: typeof URL !== 'undefined' && URL.createObjectURL ? URL.createObjectURL(blob) : ''
  });

  // 2. 處理圖片：Base64 抽取與相對路徑正規化
  doc.querySelectorAll('img').forEach(img => {
    let src = img.getAttribute('src');
    if (!src) return;

    src = src.trim();
    const alt = img.getAttribute('alt') || `image_${imageCounter}`;

    if (src.startsWith('data:image/')) {
      try {
        const extMatch = src.match(/^data:image\/([a-zA-Z0-9\+\-\.]+);base64,/);
        let ext = 'png';
        if (extMatch && extMatch[1]) {
          ext = extMatch[1].toLowerCase().replace('jpeg', 'jpg');
        }
        const blob = dataUrlToBlob(src);
        const fileName = toUniqueName(`image_${imageCounter}.${ext}`);
        addImage(fileName, blob);

        img.setAttribute('src', `Pictures/${fileName}`);
        imageCounter++;
      } catch (e) {
        console.warn('Base64 圖片抽取失敗', e);
      }
    } else if (src.startsWith('http://') || src.startsWith('https://')) {
      // 外部圖片維持原樣
    } else {
      const imagePath = findLocalImagePath(src, localImagesMap, options.basePath);

      if (imagePath) {
        if (!localFileNames.has(imagePath)) {
          const fileName = toUniqueName(imagePath.split('/').pop());
          localFileNames.set(imagePath, fileName);
          addImage(fileName, localImagesMap.get(imagePath));
        }
        img.setAttribute('src', `Pictures/${localFileNames.get(imagePath)}`);
      } else {
        // 以連結節點標記缺漏圖片，避免 Turndown 跳脫 Markdown 語法
        const link = doc.createElement('a');
        link.setAttribute('href', `Pictures/${normalizeImageSrc(src).split('/').pop()}`);
        link.textContent = t('parser.missingImage', { name: alt });
        img.replaceWith(link);
      }
    }
  });

  // 3. 執行 Turndown 轉換
  const turndown = createTurndownInstance(options.turndownClass, options.gfmPlugin);
  let markdown = turndown.turndown(doc.body.innerHTML);

  // 4. 後處理清理與排版標準化
  markdown = cleanNavigationNoise(markdown);
  markdown = normalizeMarkdown(markdown);

  return {
    markdown,
    images: extractedImages
  };
}
