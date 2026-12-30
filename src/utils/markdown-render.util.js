/**
 * markdown-render.util.js - 前端 Markdown 預覽渲染引擎
 * 支援 GFM 表格水平滾動容器、Task List、樣式渲染與圖片對照
 */
import { escapeHtml, safeDecodeUri } from './dom.util.js';
import { t } from '../i18n/i18n.service.js';

const SAFE_URL_SCHEMES = new Set(['http', 'https', 'mailto', 'tel']);

/**
 * 僅允許白名單協定、相對路徑與錨點
 * @param {string} url 
 * @returns {boolean}
 */
function isSafeUrl(url) {
  // 瀏覽器解析協定時會忽略空白與控制字元
  const scheme = url.replace(/[\u0000-\u0020]/g, '').match(/^([^/?#]*?):/);
  return !scheme || SAFE_URL_SCHEMES.has(scheme[1].toLowerCase());
}

export function renderMarkdownPreview(markdown, images = []) {
  if (!markdown) return '';

  // 建立圖片快速查找表
  const imageMap = new Map();
  images.forEach(img => {
    if (img.fileName && (img.objectUrl || img.dataUrl)) {
      const url = img.objectUrl || img.dataUrl;
      // 查找時的路徑已經過 HTML 跳脫
      const key = escapeHtml(img.fileName);
      imageMap.set(key, url);
      imageMap.set(`Pictures/${key}`, url);
    }
  });

  const lines = markdown.split('\n');
  const htmlOut = [];
  let inCodeBlock = false;
  let codeBlockBuffer = [];
  let inTable = false;
  let tableRows = [];

  function parseInline(text) {
    // 已產生的 HTML 先以占位符保存，避免後續規則改寫其屬性而造成注入
    const stashed = [];
    const stash = html => `\u0000${stashed.push(html) - 1}\u0000`;
    const restore = str => {
      let out = str;
      while (out.includes('\u0000')) {
        out = out.replace(/\u0000(\d+)\u0000/g, (_, idx) => stashed[idx]);
      }
      return out;
    };
    // 輸入已跳脫過，僅需處理還原後可能帶入的標籤字元
    const toAttr = str => restore(str).replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

    const html = escapeHtml(text.replace(/\u0000/g, ''))
      .replace(/`([^`]+)`/g, (_, code) => stash(`<code>${code}</code>`))
      // Markdown 反斜線跳脫字元
      .replace(/\\(&(?:amp|lt|gt|quot|#39);|[!-/:-@[-`{-~])/g, (_, char) => stash(char))
      // 復原安全的 HTML 標籤 (包含單元格換行與樣式)
      .replace(/&lt;br\s*\/?&gt;/gi, '<br>')
      .replace(/&lt;u&gt;(.*?)&lt;\/u&gt;/g, '<u>$1</u>')
      .replace(/&lt;span style=&quot;color:\s*(#[0-9a-f]{3,8}|[a-z]+)\s*;?&quot;&gt;(.*?)&lt;\/span&gt;/gi,
        (_, color, content) => `${stash(`<span style="color:${color}">`)}${content}</span>`)
      // Markdown 圖片解析
      .replace(/!\[(.*?)\]\((.*?)\)/g, (_, alt, rawSrc) => {
        const src = restore(rawSrc).trim();
        const fileName = src.split('/').pop();
        const imageUrl = src.startsWith('data:image/')
          ? src
          : [src, safeDecodeUri(src), fileName, safeDecodeUri(fileName)].map(key => imageMap.get(key)).find(Boolean);
        if (imageUrl) {
          const caption = alt || (src.startsWith('data:image/') ? 'image' : fileName);
          return stash(`<div class="preview-image-wrapper"><img src="${toAttr(imageUrl)}" alt="${toAttr(alt)}" loading="lazy"><span class="preview-image-caption">${caption}</span></div>`);
        }
        return stash(`<span class="missing-image-badge" title="${toAttr(src)}">${t('preview.imageBadge', { name: alt || src })}</span>`);
      })
      // 缺漏圖片標記高亮 (相容中英文標記)
      .replace(/\[🖼️ (?:缺漏圖片|Missing Image): (.*?)\]\((.*?)\)/g, (_, name, path) =>
        stash(`<span class="missing-image-badge" title="${toAttr(path)}">${t('preview.missingImageBadge', { name })}</span>`))
      .replace(/\[(.*?)\]\((.*?)\)/g, (_, label, rawHref) => {
        const href = toAttr(rawHref).trim();
        if (!isSafeUrl(href)) return label;
        return `${stash(`<a href="${href}" target="_blank" rel="noopener">`)}${label}</a>`;
      })
      // 粗體 / 斜體 / 刪除線
      .replace(/(\*\*|__)(.*?)\1/g, '<strong>$2</strong>')
      .replace(/(\*|_)(.*?)\1/g, '<em>$2</em>')
      .replace(/~~(.*?)~~/g, '<del>$1</del>');

    return restore(html);
  }

  let tableAligns = [];

  function flushTable() {
    if (tableRows.length === 0) return '';
    let tHtml = '<div class="table-container"><table>';
    tHtml += '<thead><tr>' + tableRows[0].map((c, idx) => {
      const align = tableAligns[idx] ? ` style="text-align: ${tableAligns[idx]}"` : '';
      return `<th${align}>${parseInline(c)}</th>`;
    }).join('') + '</tr></thead>';
    if (tableRows.length > 1) {
      tHtml += '<tbody>';
      for (let i = 1; i < tableRows.length; i++) {
        tHtml += '<tr>' + tableRows[i].map((c, idx) => {
          const align = tableAligns[idx] ? ` style="text-align: ${tableAligns[idx]}"` : '';
          return `<td${align}>${parseInline(c)}</td>`;
        }).join('') + '</tr>';
      }
      tHtml += '</tbody>';
    }
    tHtml += '</table></div>';
    tableRows = [];
    tableAligns = [];
    inTable = false;
    return tHtml;
  }

  let inQuote = false;
  let quoteLines = [];
  let currentCodeLang = '';

  function flushQuote() {
    if (quoteLines.length === 0) return '';
    const firstLine = quoteLines[0].trim();
    const alertMatch = firstLine.match(/^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]$/i);
    let qHtml = '';
    if (alertMatch) {
      const alertType = alertMatch[1].toLowerCase();
      const titleMap = {
        note: 'Note',
        tip: 'Tip',
        important: 'Important',
        warning: 'Warning',
        caution: 'Caution'
      };
      const alertTitle = titleMap[alertType] || alertType.toUpperCase();
      const bodyLines = quoteLines.slice(1).map(l => `<p>${parseInline(l)}</p>`).join('');
      qHtml = `<div class="callout callout-${alertType}"><div class="callout-title"><strong>${alertTitle}</strong></div><div class="callout-body">${bodyLines || ''}</div></div>`;
    } else {
      const bodyHtml = quoteLines.map(l => parseInline(l)).join('<br>');
      qHtml = `<blockquote><p>${bodyHtml}</p></blockquote>`;
    }
    quoteLines = [];
    inQuote = false;
    return qHtml;
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    // 程式碼區塊
    const codeFenceMatch = trimmed.match(/^```([a-zA-Z0-9_\-\+]*)/);
    if (codeFenceMatch) {
      if (inCodeBlock) {
        const langBadge = currentCodeLang ? `<span class="code-lang-badge">${currentCodeLang}</span>` : '';
        htmlOut.push(`<div class="code-block-wrapper">${langBadge}<pre><code class="language-${currentCodeLang || 'text'}">${codeBlockBuffer.join('\n')}</code></pre></div>`);
        codeBlockBuffer = [];
        currentCodeLang = '';
        inCodeBlock = false;
      } else {
        if (inTable) htmlOut.push(flushTable());
        if (inQuote) htmlOut.push(flushQuote());
        inCodeBlock = true;
        currentCodeLang = codeFenceMatch[1] || '';
      }
      continue;
    }

    if (inCodeBlock) {
      codeBlockBuffer.push(escapeHtml(line));
      continue;
    }

    // 表格列
    if (/^\|.*(?<!\\)\|$/.test(trimmed)) {
      if (inQuote) htmlOut.push(flushQuote());
      const cells = trimmed.split(/(?<!\\)\|/).slice(1, -1).map(c => c.trim().replace(/\\\|/g, '|'));
      if (cells.every(c => /^:?-+:?$/.test(c))) {
        // 解析各欄對齊方式
        tableAligns = cells.map(c => {
          if (c.startsWith(':') && c.endsWith(':')) return 'center';
          if (c.endsWith(':')) return 'right';
          return 'left';
        });
        continue;
      }
      inTable = true;
      tableRows.push(cells);
      continue;
    } else if (inTable) {
      htmlOut.push(flushTable());
    }

    // 引用區塊 (Blockquote / GitHub Alert)
    const quoteMatch = line.match(/^>\s?(.*)$/);
    if (quoteMatch) {
      inQuote = true;
      quoteLines.push(quoteMatch[1]);
      continue;
    } else if (inQuote) {
      htmlOut.push(flushQuote());
    }

    if (!trimmed) continue;

    // 標題
    const headingMatch = line.match(/^(#{1,6})\s+(.*)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      htmlOut.push(`<h${level}>${parseInline(headingMatch[2])}</h${level}>`);
      continue;
    }

    // GFM 待辦清單 Checkbox (支援階層縮排)
    const taskMatch = line.match(/^(\s*)[-*+]\s+\[([ xX])\]\s+(.*)$/);
    if (taskMatch) {
      const indentLevel = Math.floor(taskMatch[1].length / 2);
      const isChecked = taskMatch[2].toLowerCase() === 'x';
      const taskText = parseInline(taskMatch[3]);
      const indentStyle = indentLevel > 0 ? ` style="margin-left: ${indentLevel * 1.5}rem;"` : '';
      htmlOut.push(`<div class="task-list-item"${indentStyle}><input type="checkbox" class="task-checkbox" ${isChecked ? 'checked' : ''} disabled><span class="task-content ${isChecked ? 'task-done' : ''}">${taskText}</span></div>`);
      continue;
    }

    // 普通清單 (支援階層縮排與數字標號)
    const listMatch = line.match(/^(\s*)([-*+]|\d+\.)\s+(.*)$/);
    if (listMatch) {
      const indentLevel = Math.floor(listMatch[1].length / 2);
      const isNum = /^\d+\./.test(listMatch[2]);
      const bullet = isNum ? listMatch[2] : '•';
      const indentStyle = indentLevel > 0 ? ` style="margin-left: ${indentLevel * 1.5}rem;"` : '';
      htmlOut.push(`<div class="list-item"${indentStyle}><span class="list-bullet">${bullet}</span><span class="list-content">${parseInline(listMatch[3])}</span></div>`);
      continue;
    }

    // 水平分隔線
    if (/^(\*\*\*|---|___)$/.test(trimmed)) {
      htmlOut.push('<hr>');
      continue;
    }

    htmlOut.push(`<p>${parseInline(line)}</p>`);
  }

  if (inTable) {
    htmlOut.push(flushTable());
  }
  if (inQuote) {
    htmlOut.push(flushQuote());
  }

  return htmlOut.join('\n');
}

