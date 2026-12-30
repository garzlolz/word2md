/**
 * notion-rules.js - Notion HTML 匯出專屬清洗與語意化規則
 */

/**
 * 清除網頁匯出中常見的導覽、返回頁面等非內文雜訊
 * @param {string} markdownText 
 * @returns {string}
 */
export function cleanNavigationNoise(markdownText) {
  if (!markdownText) return '';
  const lines = markdownText.split('\n');
  const resultLines = [];
  let isCleaning = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (trimmed.includes('返回') && (trimmed.includes('頁') || trimmed.includes('步') || trimmed.includes('回到'))) {
      isCleaning = true;
      continue;
    }

    if (isCleaning) {
      if (trimmed === '' || trimmed === '---' || trimmed.startsWith('[') || trimmed.startsWith('返回') || trimmed.startsWith('導覽')) {
        continue;
      } else {
        isCleaning = false;
      }
    }

    resultLines.push(line);
  }

  return resultLines.join('\n');
}

/**
 * 將 Notion 的清單區塊轉為 ul/li，由 Turndown 產生清單語法
 * @param {Document} doc 
 */
function convertNotionLists(doc) {
  const blocks = Array.from(doc.querySelectorAll('div.notion-to_do-block, div.notion-bulleted_list-block'));
  const converted = new Set();

  // 由內而外處理，子清單才能保留在父項目內
  for (const block of blocks.reverse()) {
    const nestedLists = Array.from(block.querySelectorAll('ul')).filter(ul => converted.has(ul));
    const topLists = nestedLists.filter(ul => !nestedLists.some(other => other !== ul && other.contains(ul)));
    topLists.forEach(ul => ul.remove());

    const textNode = block.querySelector('.notion-table-cell-text, [contenteditable]') || block;
    const text = textNode.textContent.trim().replace(/^[\u2022\u25E6\u25AA\u25AB\s]+/, '');
    if (!text && topLists.length === 0) continue;

    const li = doc.createElement('li');
    if (block.classList.contains('notion-to_do-block')) {
      const checkbox = doc.createElement('input');
      checkbox.setAttribute('type', 'checkbox');
      if (block.querySelector('input[type="checkbox"]:checked, .checked')) {
        checkbox.setAttribute('checked', '');
      }
      li.appendChild(checkbox);
    }
    li.appendChild(doc.createTextNode(text));
    topLists.forEach(ul => li.appendChild(ul));

    // 相鄰區塊合併為同一份清單（反向走訪，故併入後一份的開頭）
    const next = block.nextElementSibling;
    if (next && converted.has(next)) {
      next.insertBefore(li, next.firstChild);
      block.remove();
    } else {
      const ul = doc.createElement('ul');
      ul.appendChild(li);
      block.replaceWith(ul);
      converted.add(ul);
    }
  }
}

/**
 * 預處理 Notion DOM：待辦清單 (To-do)、項目清單 (Bulleted)、表格
 * @param {Document} doc 
 */
export function preprocessNotionDom(doc) {
  // 1. 移除無用腳本與樣式
  doc.querySelectorAll('script, style, noscript, iframe').forEach(el => el.remove());

  // 2. Notion 待辦與項目符號區塊轉標準清單
  convertNotionLists(doc);

  // 3. 表格標題列正規化與單元格內容緊湊化
  doc.querySelectorAll('table').forEach(table => {
    // 解套單元格內部的段落標籤，避免 Turndown 產生內部換行破壞 GFM 表格結構
    table.querySelectorAll('th, td').forEach(cell => {
      const paragraphs = Array.from(cell.querySelectorAll('p'));
      if (paragraphs.length > 0) {
        paragraphs.forEach((p, idx) => {
          if (idx > 0) {
            cell.insertBefore(doc.createElement('br'), p);
          }
          while (p.firstChild) {
            cell.insertBefore(p.firstChild, p);
          }
          p.remove();
        });
      }
    });

    const rows = Array.from(table.querySelectorAll('tr'));
    if (rows.length > 0 && !table.querySelector('thead')) {
      const firstRow = rows[0];
      const thead = doc.createElement('thead');
      const tr = doc.createElement('tr');
      firstRow.querySelectorAll('td, th').forEach(cell => {
        const th = doc.createElement('th');
        th.innerHTML = cell.innerHTML.trim() || '&nbsp;';
        tr.appendChild(th);
      });
      thead.appendChild(tr);
      table.insertBefore(thead, table.firstChild);
      firstRow.remove();
    }
  });
}
