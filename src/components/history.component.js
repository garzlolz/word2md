/**
 * history.component.js - 轉換歷程列表與管理元件
 */
import { StorageService } from '../services/storage.service.js';
import { escapeHtml } from '../utils/dom.util.js';
import { t } from '../i18n/i18n.service.js';

export class HistoryComponent {
  constructor({ onSelectHistory, onToast }) {
    this.historyList = document.getElementById('history-list');
    this.btnCleanHistory = document.getElementById('btn-clean-history');
    this.onSelectHistory = onSelectHistory;
    this.onToast = onToast;

    this.bindEvents();
    this.render();
  }

  bindEvents() {
    this.btnCleanHistory?.addEventListener('click', () => {
      if (confirm(t('history.confirmClear'))) {
        StorageService.clear();
        this.render();
        this.onToast?.(t('history.clearedToast'));
      }
    });
  }

  render() {
    if (!this.historyList) return;

    const history = StorageService.getAll();
    if (history.length === 0) {
      this.historyList.innerHTML = `
        <div class="empty-history">
          <i data-lucide="inbox"></i>
          <p data-i18n="history.empty">${t('history.empty')}</p>
        </div>`;
      if (this.btnCleanHistory) this.btnCleanHistory.style.display = 'none';
      if (typeof lucide !== 'undefined') lucide.createIcons();
      return;
    }

    if (this.btnCleanHistory) this.btnCleanHistory.style.display = 'inline-flex';

    this.historyList.innerHTML = history.map(item => `
      <div class="history-item" data-id="${item.id}">
        <div class="history-item-icon">
          <i data-lucide="file-text"></i>
        </div>
        <div class="history-item-info">
          <div class="history-item-name" title="${escapeHtml(item.fileName)}">${escapeHtml(item.fileName)}</div>
          <div class="history-item-meta">${item.timestamp} · ${t('history.imageCountMeta', { count: item.imageCount || 0 })}</div>
        </div>
      </div>
    `).join('');

    this.historyList.querySelectorAll('.history-item').forEach(el => {
      el.addEventListener('click', () => {
        const id = el.dataset.id;
        const target = history.find(h => h.id === id);
        if (target && this.onSelectHistory) {
          this.onSelectHistory(target);
        }
      });
    });

    if (typeof lucide !== 'undefined') {
      lucide.createIcons();
    }
  }
}
