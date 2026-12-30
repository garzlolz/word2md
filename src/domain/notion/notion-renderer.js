/**
 * notion-renderer.js - Notion API 區塊樹轉 GFM Markdown（純函式）
 */
import { NOTION_CONFIG } from '../../config/notion.config.js';
import { t } from '../../i18n/i18n.service.js';

const LIST_TYPES = new Set(['bulleted_list_item', 'numbered_list_item', 'to_do', 'toggle']);
const CONTAINER_TYPES = new Set(['column_list', 'column', 'synced_block', 'template', 'tab']);
const IGNORED_TYPES = new Set(['table_of_contents', 'breadcrumb']);
const LINK_TYPES = new Set(['bookmark', 'embed', 'link_preview', 'file', 'pdf', 'video', 'audio']);

const escapeText = text => text.replace(/[\\`*_[\]<~]/g, '\\$&');
const escapeLineStart = text => text
  .replace(/^[#>+-]/, '\\$&')
  .replace(/^(\d+)([.)]\s)/, '$1\\$2');
const prefixLines = (text, prefix) => text.split('\n').map(line => (prefix + line).trimEnd()).join('\n');
const indentLines = (text, width) => text.split('\n').map(line => (line ? ' '.repeat(width) + line : line)).join('\n');
const pageUrl = id => `${NOTION_CONFIG.WEB_BASE_URL}/${id.replace(/-/g, '')}`;

function toHref(url) {
  const absolute = url.startsWith('/') ? NOTION_CONFIG.WEB_BASE_URL + url : url;
  return absolute.replace(/\s/g, '%20').replace(/\(/g, '%28').replace(/\)/g, '%29');
}

const toLink = (label, url) => `[${label}](${toHref(url)})`;

/**
 * 取得檔案類區塊的網址
 * @param {Object} content 區塊中以類型命名的內容物件
 * @returns {string}
 */
export function getFileUrl(content) {
  return content.file?.url || content.external?.url || content.url || '';
}

export function toPlainText(richText = []) {
  return richText.map(segment => segment.plain_text).join('');
}

function renderCode(text) {
  const fence = text.includes('`') ? '``' : '`';
  return fence === '`' ? `\`${text}\`` : `\`\` ${text} \`\``;
}

// 樣式標記不可包住頭尾空白，否則 Markdown 不會生效
function renderSegmentLine(line, { type, href, annotations = {} }) {
  const [, lead, core, trail] = line.match(/^(\s*)([\s\S]*?)(\s*)$/);
  if (!core) return line;
  if (type === 'equation') return `${lead}$${core}$${trail}`;

  let text = annotations.code ? renderCode(core) : escapeText(core);
  if (annotations.bold) text = `**${text}**`;
  if (annotations.italic) text = `*${text}*`;
  if (annotations.strikethrough) text = `~~${text}~~`;
  if (annotations.underline) text = `<u>${text}</u>`;
  if (annotations.color && annotations.color !== 'default' && !annotations.color.endsWith('_background')) {
    text = `<span style="color:${annotations.color}">${text}</span>`;
  }
  if (href) text = toLink(text, href);
  return `${lead}${text}${trail}`;
}

function renderRichText(richText = [], lineBreak = '  \n') {
  return richText
    .map(segment => segment.plain_text.split('\n').map(line => renderSegmentLine(line, segment)).join(lineBreak))
    .join('')
    .trim();
}

function renderCodeBlock({ rich_text: richText, language }) {
  const code = toPlainText(richText);
  const longestRun = Math.max(2, ...(code.match(/`+/g) || []).map(run => run.length));
  const fence = '`'.repeat(longestRun + 1);
  const info = !language || language === 'plain text' ? '' : language.replace(/\s+/g, '-');
  return `${fence}${info}\n${code}\n${fence}`;
}

function renderTable(block) {
  const rows = (block.children || []).map(row => row.table_row.cells
    .map(cell => renderRichText(cell, '<br>').replace(/\|/g, '\\|')));
  if (rows.length === 0) return '';

  const toRow = cells => `| ${cells.join(' | ')} |`;
  const [header, ...body] = rows;
  return [toRow(header), toRow(header.map(() => '---')), ...body.map(toRow)].join('\n');
}

function renderImage(block, imageNames) {
  const url = getFileUrl(block.image);
  const caption = escapeText(toPlainText(block.image.caption).replace(/\s+/g, ' '));
  const fileName = imageNames.get(block.id);
  if (fileName) return `![${caption || fileName}](Pictures/${fileName})`;
  if (block.image.type === 'external') return `![${caption}](${toHref(url)})`;

  const name = url.split('?')[0].split('/').pop() || 'image';
  return `[${t('parser.missingImage', { name: caption || name })}](Pictures/${name})`;
}

function renderLink(content) {
  const url = getFileUrl(content);
  if (!url) return '';
  const label = toPlainText(content.caption) || content.name || url.split('?')[0];
  return toLink(escapeText(label), url);
}

function renderListItem(block, number, imageNames) {
  const content = block[block.type];
  const marker = block.type === 'numbered_list_item' ? `${number}. ` : '- ';
  const checkbox = block.type === 'to_do' ? `[${content.checked ? 'x' : ' '}] ` : '';
  const text = indentLines(renderRichText(content.rich_text), marker.length).trimStart();
  const item = `${marker}${checkbox}${text}`;

  const children = renderBlocks(block.children, imageNames);
  if (!children) return item;
  const separator = LIST_TYPES.has(block.children[0].type) ? '\n' : '\n\n';
  return `${item}${separator}${indentLines(children, marker.length)}`;
}

function renderQuote(block, imageNames) {
  const { rich_text: richText, icon } = block[block.type];
  const text = [icon?.emoji, renderRichText(richText)].filter(Boolean).join(' ');
  const body = [text, renderBlocks(block.children, imageNames)].filter(Boolean).join('\n\n');
  return prefixLines(body, '> ');
}

function renderBlock(block, imageNames) {
  const { type } = block;
  const content = block[type] || {};

  if (IGNORED_TYPES.has(type)) return '';
  if (CONTAINER_TYPES.has(type)) return renderBlocks(block.children, imageNames);
  if (LINK_TYPES.has(type)) return renderLink(content);

  switch (type) {
    case 'divider':
      return '---';
    case 'code':
      return renderCodeBlock(content);
    case 'equation':
      return `$$\n${content.expression}\n$$`;
    case 'table':
      return renderTable(block);
    case 'image':
      return renderImage(block, imageNames);
    case 'quote':
    case 'callout':
      return renderQuote(block, imageNames);
    case 'child_page':
    case 'child_database':
      return toLink(escapeText(content.title || t('parser.untitled')), pageUrl(block.id));
    case 'link_to_page': {
      const id = content[content.type];
      return id ? toLink(pageUrl(id), pageUrl(id)) : '';
    }
  }

  if (!content.rich_text && !block.children?.length) {
    return `*(${t('parser.unsupportedNotionBlock', { type: escapeText(type) })})*`;
  }

  const headingLevel = type.match(/^heading_(\d)$/)?.[1];
  const text = headingLevel
    ? renderRichText(content.rich_text, ' ')
    : escapeLineStart(renderRichText(content.rich_text));
  const heading = headingLevel && text ? `${'#'.repeat(headingLevel)} ` : '';
  return [heading + text, renderBlocks(block.children, imageNames)].filter(Boolean).join('\n\n');
}

function renderBlocks(blocks = [], imageNames) {
  let output = '';
  let previousType = null;
  let number = 0;

  for (const block of blocks) {
    const isList = LIST_TYPES.has(block.type);
    number = block.type === 'numbered_list_item' && previousType === block.type ? number + 1 : 1;

    const text = isList ? renderListItem(block, number, imageNames) : renderBlock(block, imageNames);
    if (!text) {
      // 空白段落同樣會中斷編號清單
      previousType = block.type;
      continue;
    }

    const separator = isList && previousType === block.type ? '\n' : '\n\n';
    output += output ? separator + text : text;
    previousType = block.type;
  }
  return output;
}

/**
 * 將 Notion 頁面轉為 Markdown
 * @param {string} title
 * @param {Array<Object>} blocks 含 children 的區塊樹
 * @param {Map<string, string>} [imageNames] 圖片區塊 ID 對應的輸出檔名
 * @returns {string}
 */
export function renderNotionPage(title, blocks, imageNames = new Map()) {
  const heading = title ? `# ${escapeText(title)}` : '';
  return `${[heading, renderBlocks(blocks, imageNames)].filter(Boolean).join('\n\n')}\n`;
}
