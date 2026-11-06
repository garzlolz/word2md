/**
 * preview.component.js - 成果預覽、原始碼對照與下載控制元件
 */
import { renderMarkdownPreview } from '../utils/markdown-render.util.js';
import { embedImagesAsBase64 } from '../utils/format.util.js';
import { ZipService } from '../services/zip.service.js';
import { t } from '../i18n/i18n.service.js';

export class PreviewComponent {
  constructor({ onToast }) {
    this.loader = document.getElementById('loader');
    this.welcomeScreen = document.getElementById('welcome-screen');
    this.errorScreen = document.getElementById('error-screen');
    this.outputInfoBar = document.getElementById('output-info-bar');
    this.infoPath = document.getElementById('info-path');
    this.infoImages = document.getElementById('info-images');

    this.tabRendered = document.getElementById('tab-rendered');
    this.tabRaw = document.getElementById('tab-raw');
    this.markdownRendered = document.getElementById('markdown-rendered');
    this.markdownRaw = document.getElementById('markdown-raw');

    this.btnCopy = document.getElementById('btn-copy');
    this.btnDownloadZip = document.getElementById('btn-download-zip');
    this.btnDownloadMd = document.getElementById('btn-download-md');

    this.onToast = onToast;
    this.currentData = null;
    this.lastErrorInfo = null;

    this.bindEvents();
  }

  bindEvents() {
    // Tab 切換
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const tabName = btn.getAttribute('data-tab');
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        if (tabName === 'rendered') {
          this.tabRendered.style.display = 'flex';
          this.tabRaw.style.display = 'none';
        } else {
          this.tabRendered.style.display = 'none';
          this.tabRaw.style.display = 'flex';
        }
      });
    });

    // 複製 Markdown
    this.btnCopy?.addEventListener('click', async () => {
      if (!this.currentData?.markdown) return;
      try {
        await navigator.clipboard.writeText(this.currentData.markdown);
        this.onToast?.(t('toast.copySuccess'));
      } catch (err) {
        this.onToast?.(t('toast.copyError'), true);
      }
    });

    // 下載 ZIP（保留 Pictures/ 圖片資料夾與 .md 相對路徑區隔）
    this.btnDownloadZip?.addEventListener('click', async () => {
      if (!this.currentData?.markdown) return;
      try {
        this.onToast?.(t('toast.zipPackaging'));
        await ZipService.downloadZipPackage(
          this.currentData.baseName,
          this.currentData.markdown,
          this.currentData.images || []
        );
        this.onToast?.(t('toast.zipSuccess'));
      } catch (err) {
        this.onToast?.(t('toast.zipError', { message: err.message }), true);
      }
    });

    // 下載單一 .md（自動將圖片轉為 Base64 內嵌於 Markdown 中）
    this.btnDownloadMd?.addEventListener('click', async () => {
      if (!this.currentData?.markdown) return;
      try {
        const images = this.currentData.images || [];
        const embeddedMarkdown = await embedImagesAsBase64(this.currentData.markdown, images);
        const blob = new Blob([embeddedMarkdown], { type: 'text/markdown;charset=utf-8' });
        ZipService.saveBlob(blob, `${this.currentData.baseName}.md`);
        const msg = images.length > 0
          ? t('toast.mdEmbeddedSuccess', { count: images.length })
          : t('toast.mdSuccess');
        this.onToast?.(msg);
      } catch (err) {
        this.onToast?.(t('toast.mdError', { message: err.message }), true);
      }
    });
  }

  showLoading() {
    this.loader.style.display = 'flex';
    this.welcomeScreen.style.display = 'none';
    if (this.errorScreen) this.errorScreen.style.display = 'none';
    this.outputInfoBar.style.display = 'none';
    this.tabRendered.style.display = 'none';
    this.tabRaw.style.display = 'none';

    if (this.btnCopy) this.btnCopy.disabled = true;
    if (this.btnDownloadZip) this.btnDownloadZip.disabled = true;
    if (this.btnDownloadMd) this.btnDownloadMd.disabled = true;
  }

  hideLoading() {
    this.loader.style.display = 'none';
  }

  renderResult(data) {
    this.currentData = data;
    this.lastErrorInfo = null;
    this.hideLoading();
    this.welcomeScreen.style.display = 'none';
    if (this.errorScreen) this.errorScreen.style.display = 'none';

    // 資訊欄更新
    if (this.infoPath) this.infoPath.textContent = `${data.baseName}.md`;
    if (this.infoImages) this.infoImages.textContent = t('preview.statImageUnit', { count: data.images?.length || 0 });
    if (this.outputInfoBar) this.outputInfoBar.style.display = 'flex';

    // 啟用操作按鈕
    if (this.btnCopy) this.btnCopy.disabled = false;
    if (this.btnDownloadZip) this.btnDownloadZip.disabled = false;
    if (this.btnDownloadMd) this.btnDownloadMd.disabled = false;

    // 渲染預覽
    if (this.markdownRaw) this.markdownRaw.value = data.markdown;
    if (this.markdownRendered) {
      this.markdownRendered.innerHTML = renderMarkdownPreview(data.markdown, data.images || []);
    }

    // 預設切換至排版預覽
    this.tabRendered.style.display = 'flex';
    this.tabRaw.style.display = 'none';
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelector('.tab-btn[data-tab="rendered"]')?.classList.add('active');

    // 重新整理 Lucide 圖標
    if (typeof lucide !== 'undefined') {
      lucide.createIcons();
    }
  }

  /**
   * 語系切換時即時更新動態數值與預覽內容
   */
  refreshLocale() {
    if (this.currentData && this.outputInfoBar?.style.display !== 'none') {
      if (this.infoImages) {
        this.infoImages.textContent = t('preview.statImageUnit', { count: this.currentData.images?.length || 0 });
      }
      if (this.markdownRendered) {
        this.markdownRendered.innerHTML = renderMarkdownPreview(this.currentData.markdown, this.currentData.images || []);
      }
    }
    if (this.lastErrorInfo && this.errorScreen?.style.display !== 'none') {
      const titleEl = document.getElementById('error-title');
      if (titleEl) {
        titleEl.textContent = this.lastErrorInfo.fileName
          ? t('preview.errorTitleFile', { name: this.lastErrorInfo.fileName })
          : t('preview.errorTitleDefault');
      }
    }
  }

  showWelcome() {
    this.hideLoading();
    this.welcomeScreen.style.display = 'flex';
    if (this.errorScreen) this.errorScreen.style.display = 'none';
    this.outputInfoBar.style.display = 'none';
    this.tabRendered.style.display = 'none';
    this.tabRaw.style.display = 'none';
  }

  showError(message, fileName = '') {
    this.lastErrorInfo = { message, fileName };
    this.hideLoading();
    this.welcomeScreen.style.display = 'none';
    this.outputInfoBar.style.display = 'none';
    this.tabRendered.style.display = 'none';
    this.tabRaw.style.display = 'none';

    if (this.btnCopy) this.btnCopy.disabled = true;
    if (this.btnDownloadZip) this.btnDownloadZip.disabled = true;
    if (this.btnDownloadMd) this.btnDownloadMd.disabled = true;

    if (this.errorScreen) {
      this.errorScreen.style.display = 'flex';
      const msgEl = document.getElementById('error-message');
      if (msgEl) {
        msgEl.textContent = message || t('preview.errorDescDefault');
      }
      const titleEl = document.getElementById('error-title');
      if (titleEl) {
        titleEl.textContent = fileName
          ? t('preview.errorTitleFile', { name: fileName })
          : t('preview.errorTitleDefault');
      }
    } else {
      this.welcomeScreen.style.display = 'flex';
    }

    if (typeof lucide !== 'undefined') {
      lucide.createIcons();
    }
  }
}
