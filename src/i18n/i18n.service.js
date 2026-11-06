/**
 * i18n.service.js - 輕量多語系 (i18n) 管理服務
 * 支援自動偵測瀏覽器語系、localStorage 持久化、參數插值與宣告式 DOM 更新
 */
import { STORAGE_CONFIG } from '../config/storage.config.js';
import { zhTW } from './locales/zh-TW.js';
import { en } from './locales/en.js';

const LOCALES = {
  'zh-TW': zhTW,
  en
};

const DEFAULT_LOCALE = 'zh-TW';

export class I18nService {
  static currentLocale = DEFAULT_LOCALE;
  static listeners = new Set();
  static initialized = false;

  /**
   * 偵測初始語系：優先讀取 localStorage -> navigator.language -> 預設 zh-TW
   * @returns {string}
   */
  static detectInitialLocale() {
    try {
      if (typeof localStorage !== 'undefined') {
        const saved = localStorage.getItem(STORAGE_CONFIG.LANG_KEY);
        if (saved && LOCALES[saved]) {
          return saved;
        }
      }
    } catch (_) {}

    try {
      if (typeof navigator !== 'undefined' && navigator.language) {
        const navLang = navigator.language.toLowerCase();
        if (navLang.startsWith('en')) {
          return 'en';
        }
        if (navLang.startsWith('zh')) {
          return 'zh-TW';
        }
      }
    } catch (_) {}

    return DEFAULT_LOCALE;
  }

  /**
   * 初始化多語系服務並渲染頁面文字
   */
  static init() {
    this.currentLocale = this.detectInitialLocale();
    this.initialized = true;
    this.translatePage();
    return this.currentLocale;
  }

  /**
   * 取得目前語系代碼
   * @returns {string}
   */
  static getLocale() {
    if (!this.initialized) {
      this.currentLocale = this.detectInitialLocale();
      this.initialized = true;
    }
    return this.currentLocale;
  }

  /**
   * 切換語系並持久化至 localStorage
   * @param {string} locale 
   */
  static setLocale(locale) {
    if (!LOCALES[locale]) return;
    this.currentLocale = locale;
    this.initialized = true;

    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_CONFIG.LANG_KEY, locale);
      }
    } catch (_) {}

    this.translatePage();
    this.listeners.forEach(fn => {
      try {
        fn(locale);
      } catch (e) {
        console.error('語系切換回呼執行錯誤：', e);
      }
    });
  }

  /**
   * 訂閱語系切換事件
   * @param {Function} callback 
   * @returns {Function} 取消訂閱函式
   */
  static onChange(callback) {
    if (typeof callback === 'function') {
      this.listeners.add(callback);
    }
    return () => this.listeners.delete(callback);
  }

  /**
   * 依點號路徑查詢翻譯字串並替換 {param} 變數
   * @param {string} key 
   * @param {Record<string, any>} [params] 
   * @returns {string}
   */
  static t(key, params = {}) {
    const locale = this.getLocale();
    const dict = LOCALES[locale] || LOCALES[DEFAULT_LOCALE];
    const fallbackDict = LOCALES[DEFAULT_LOCALE];

    const parts = key.split('.');
    let val = dict;
    for (const p of parts) {
      val = val?.[p];
    }

    if (typeof val !== 'string') {
      val = fallbackDict;
      for (const p of parts) {
        val = val?.[p];
      }
    }

    if (typeof val !== 'string') {
      return key;
    }

    return val.replace(/\{(\w+)\}/g, (match, paramKey) => {
      return params[paramKey] !== undefined ? String(params[paramKey]) : match;
    });
  }

  /**
   * 掃描 DOM 中帶有 data-i18n* 屬性之節點並套用當前語系文字
   */
  static translatePage() {
    if (typeof document === 'undefined') return;

    document.documentElement.lang = this.currentLocale;
    document.title = this.t('meta.title');

    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      if (key) {
        el.textContent = this.t(key);
      }
    });

    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
      const key = el.getAttribute('data-i18n-placeholder');
      if (key) {
        el.setAttribute('placeholder', this.t(key));
      }
    });

    document.querySelectorAll('[data-i18n-title]').forEach(el => {
      const key = el.getAttribute('data-i18n-title');
      if (key) {
        el.setAttribute('title', this.t(key));
      }
    });
  }
}

/**
 * 便捷翻譯輔助函式
 * @param {string} key 
 * @param {Record<string, any>} [params] 
 * @returns {string}
 */
export function t(key, params = {}) {
  return I18nService.t(key, params);
}
