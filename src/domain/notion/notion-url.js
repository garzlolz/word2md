/**
 * notion-url.js - Notion 網址解析
 */
import { NOTION_CONFIG } from '../../config/notion.config.js';

const TRAILING_ID = /([0-9a-f]{32}|[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i;

/**
 * 從 Notion 網址取得頁面 ID
 * @param {string} url
 * @returns {string|null} 非 Notion 頁面網址時回傳 null
 */
export function parseNotionPageId(url) {
  let parsed;
  try {
    parsed = new URL(url.trim());
  } catch (_) {
    return null;
  }

  const isNotionHost = NOTION_CONFIG.ALLOWED_HOSTS
    .some(host => parsed.hostname === host || parsed.hostname.endsWith(`.${host}`));
  if (parsed.protocol !== 'https:' || !isNotionHost) return null;

  // 以側邊預覽開啟的頁面，實際 ID 位於參數 p
  const candidates = [parsed.searchParams.get('p') || '', parsed.pathname.replace(/\/+$/, '')];
  const match = candidates.map(text => text.match(TRAILING_ID)).find(Boolean);
  return match ? match[1].replace(/-/g, '').toLowerCase() : null;
}
