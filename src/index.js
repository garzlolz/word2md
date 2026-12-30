/**
 * index.js - 前端應用主入口 (Application Bootstrapper)
 * 符合 nodebestpractices: 裝配並啟動各組件，清晰劃分職責
 */
import { ToastComponent } from './components/toast.component.js';
import { PreviewComponent } from './components/preview.component.js';
import { HistoryComponent } from './components/history.component.js';
import { UploaderComponent } from './components/uploader.component.js';
import { NotionFormComponent } from './components/notion-form.component.js';
import { ConversionService } from './services/conversion.service.js';
import { NotionService } from './services/notion.service.js';
import { StorageService } from './services/storage.service.js';
import { I18nService, t } from './i18n/i18n.service.js';

class App {
  constructor() {
    // 初始化多語系
    const initialLocale = I18nService.init();
    this.langSelect = document.getElementById('lang-select');
    if (this.langSelect) {
      this.langSelect.value = initialLocale;
      this.langSelect.addEventListener('change', (e) => {
        I18nService.setLocale(e.target.value);
      });
    }

    this.toast = new ToastComponent();

    this.preview = new PreviewComponent({
      onToast: (msg, isErr) => this.toast.show(msg, isErr)
    });

    this.history = new HistoryComponent({
      onSelectHistory: (item) => this.handleSelectHistory(item),
      onToast: (msg, isErr) => this.toast.show(msg, isErr)
    });

    this.uploader = new UploaderComponent({
      onFileSelected: (file) => this.handleConvert(() => ConversionService.convert(file), file.name)
    });

    this.notionForm = new NotionFormComponent({
      onSubmit: (url, token) => this.handleConvert(() => new NotionService(token).convert(url), 'Notion')
    });

    // 訂閱語系切換事件以同步動態元件
    I18nService.onChange(() => {
      this.preview.refreshLocale();
      this.history.render();
    });
  }

  /**
   * @param {() => Promise<Object>} convert 執行轉換並回傳結果
   * @param {string} sourceName 轉換失敗時顯示的來源名稱
   */
  async handleConvert(convert, sourceName) {
    this.preview.showLoading();

    try {
      const result = await convert();

      // 持久化儲存
      StorageService.add({
        fileName: result.fileName,
        baseName: result.baseName,
        imageCount: result.images.length,
        markdown: result.markdown
      });

      // 渲染至介面
      this.preview.renderResult(result);
      this.history.render();
      this.toast.success(t('toast.convertSuccess', { count: result.images.length }));
    } catch (err) {
      console.error('文件轉換失敗：', err);
      this.preview.showError(err.message, sourceName);
      this.toast.error(t('toast.convertError', { message: err.message }));
    }
  }

  handleSelectHistory(item) {
    this.preview.renderResult({
      fileName: item.fileName,
      baseName: item.baseName || item.fileName.replace(/\.[^/.]+$/, ''),
      markdown: item.markdown,
      images: []
    });
    this.toast.success(t('history.loadedToast', { name: item.fileName }));
  }
}

// 應用程式初始化
document.addEventListener('DOMContentLoaded', () => {
  new App();
  if (typeof lucide !== 'undefined') {
    lucide.createIcons();
  }
});
