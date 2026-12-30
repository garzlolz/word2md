/**
 * notion.config.js - Notion API 設定
 */
export const NOTION_CONFIG = {
  API_BASE_URL: 'https://api.notion.com/v1',
  API_VERSION: '2025-09-03',
  WEB_BASE_URL: 'https://www.notion.so',
  ALLOWED_HOSTS: ['notion.so', 'notion.com', 'notion.site'],
  PAGE_SIZE: 100,
  MAX_CONCURRENT_REQUESTS: 3,
  MAX_RETRIES: 5,
  REQUEST_TIMEOUT_MS: 30000
};
