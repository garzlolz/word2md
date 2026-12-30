/**
 * notion.service.js - 透過官方 Notion API 讀取頁面並轉為 Markdown
 */
import { NOTION_CONFIG } from '../config/notion.config.js';
import { parseNotionPageId } from '../domain/notion/notion-url.js';
import { getFileUrl, renderNotionPage, toPlainText } from '../domain/notion/notion-renderer.js';
import { sanitizeFileName } from '../utils/dom.util.js';
import { t } from '../i18n/i18n.service.js';

// 子頁面與子資料庫是獨立文件，不隨父頁面展開
const STANDALONE_TYPES = new Set(['child_page', 'child_database']);
const RETRYABLE_STATUSES = new Set([429, 502, 503, 504, 529]);
const ERROR_KEYS = { 401: 'errors.notionUnauthorized', 403: 'errors.notionForbidden', 404: 'errors.notionNotFound' };

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

function createLimiter(maxConcurrent) {
  const queue = [];
  let active = 0;
  const next = () => {
    if (active >= maxConcurrent || queue.length === 0) return;
    active++;
    const { task, resolve, reject } = queue.shift();
    task().then(resolve, reject).finally(() => {
      active--;
      next();
    });
  };
  return task => new Promise((resolve, reject) => {
    queue.push({ task, resolve, reject });
    next();
  });
}

async function createApiError(response) {
  const key = ERROR_KEYS[response.status];
  if (key) return new Error(t(key));
  const body = await response.json().catch(() => ({}));
  return new Error(t('errors.notionApi', { status: response.status, message: body.message || '' }));
}

export class NotionService {
  /**
   * @param {string} token Notion API token，僅用於呼叫官方 API，不會儲存
   */
  constructor(token) {
    this.token = token;
    this.limit = createLimiter(NOTION_CONFIG.MAX_CONCURRENT_REQUESTS);
  }

  /**
   * 轉換 Notion 頁面
   * @param {string} url
   * @returns {Promise<{fileName: string, baseName: string, markdown: string, images: Array<{fileName: string, blob: Blob, objectUrl: string}>}>}
   */
  async convert(url) {
    const pageId = parseNotionPageId(url);
    if (!pageId) throw new Error(t('errors.notionInvalidUrl'));
    if (!this.token) throw new Error(t('errors.notionTokenRequired'));

    const [title, blocks] = await Promise.all([this.fetchTitle(pageId), this.fetchBlocks(pageId)]);
    const { images, imageNames } = await this.downloadImages(blocks);

    return {
      fileName: title || t('parser.untitled'),
      baseName: sanitizeFileName(title || t('parser.untitled')),
      markdown: renderNotionPage(title, blocks, imageNames),
      images
    };
  }

  async fetchTitle(pageId) {
    const page = await this.request(`/pages/${pageId}`);
    const property = Object.values(page.properties).find(({ type }) => type === 'title');
    return toPlainText(property?.title).trim();
  }

  async fetchBlocks(parentId) {
    const blocks = [];
    let cursor = null;
    do {
      const query = new URLSearchParams({ page_size: NOTION_CONFIG.PAGE_SIZE });
      if (cursor) query.set('start_cursor', cursor);
      const page = await this.request(`/blocks/${parentId}/children?${query}`);
      blocks.push(...page.results);
      cursor = page.has_more ? page.next_cursor : null;
    } while (cursor);

    await Promise.all(blocks
      .filter(block => block.has_children && !STANDALONE_TYPES.has(block.type))
      .map(async block => {
        block.children = await this.fetchBlocks(block.id);
      }));
    return blocks;
  }

  request(path) {
    return this.limit(() => this.sendWithRetry(path));
  }

  async sendWithRetry(path) {
    for (let attempt = 0; ; attempt++) {
      let response;
      try {
        response = await fetch(NOTION_CONFIG.API_BASE_URL + path, {
          headers: { Authorization: `Bearer ${this.token}`, 'Notion-Version': NOTION_CONFIG.API_VERSION },
          signal: AbortSignal.timeout(NOTION_CONFIG.REQUEST_TIMEOUT_MS)
        });
      } catch (cause) {
        throw new Error(t('errors.notionNetwork'), { cause });
      }
      if (response.ok) return response.json();
      if (!RETRYABLE_STATUSES.has(response.status) || attempt >= NOTION_CONFIG.MAX_RETRIES) {
        throw await createApiError(response);
      }
      const retryAfter = response.headers.get('retry-after');
      await wait((retryAfter ? Number(retryAfter) : 2 ** attempt) * 1000);
    }
  }

  /**
   * 下載存放於 Notion 的圖片；其網址會過期，外部圖片則保留原網址
   */
  async downloadImages(blocks) {
    const imageBlocks = [];
    const collect = items => items.forEach(block => {
      if (block.type === 'image' && block.image.type === 'file') imageBlocks.push(block);
      collect(block.children || []);
    });
    collect(blocks);

    const downloads = await Promise.all(imageBlocks.map((block, index) =>
      this.limit(() => this.downloadImage(getFileUrl(block.image), index + 1))));

    const imageNames = new Map();
    downloads.forEach((image, index) => {
      if (image) imageNames.set(imageBlocks[index].id, image.fileName);
    });
    return { images: downloads.filter(Boolean), imageNames };
  }

  async downloadImage(url, number) {
    try {
      // 簽章網址自帶授權，不可附上 token
      const response = await fetch(url, { signal: AbortSignal.timeout(NOTION_CONFIG.REQUEST_TIMEOUT_MS) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const blob = await response.blob();
      const extension = new URL(url).pathname.match(/\.([a-z0-9]{2,5})$/i)?.[1].toLowerCase() || 'png';
      return { fileName: `image_${number}.${extension}`, blob, objectUrl: URL.createObjectURL(blob) };
    } catch (error) {
      console.warn(`Notion 圖片下載失敗：第 ${number} 張`, error);
      return null;
    }
  }
}
