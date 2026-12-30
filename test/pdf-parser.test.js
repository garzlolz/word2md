import test from 'node:test';
import assert from 'node:assert/strict';
import { parsePdf } from '../src/domain/pdf/pdf-parser.js';

// 以 [文字, x, y, 字級] 模擬 PDF.js 的單頁文字座標
function parse(texts) {
  const items = texts.map(([str, x, y, size = 12]) => ({
    str, width: [...str].length * size * (/[\u4e00-\u9fa5]/.test(str) ? 1 : 0.5), height: size, transform: [size, 0, 0, size, x, y]
  }));
  const page = {
    getViewport: () => ({ width: 612, height: 792 }),
    getTextContent: async () => ({ items }),
    getOperatorList: async () => ({ fnArray: [], argsArray: [] })
  };
  const pdfjsLib = { getDocument: () => ({ promise: Promise.resolve({ numPages: 1, getPage: async () => page }) }) };
  return parsePdf(new TextEncoder().encode('%PDF-1.4'), { pdfjsLib }).then(r => r.markdown);
}

test('識別任意欄名的表格並保留前後段落', async () => {
  const markdown = await parse([
    ['Paragraph before the table.', 72, 700],
    ['Name', 72, 660], ['Qty', 220, 660], ['Price', 320, 660],
    ['Apple', 72, 640], ['3', 225, 640], ['10.5', 325, 640],
    ['Banana', 72, 620], ['12', 222, 620], ['7', 340, 620],
    ['Paragraph after the table.', 72, 580]
  ]);
  assert.equal(markdown, [
    'Paragraph before the table.', '',
    '| Name | Qty | Price |', '| :--- | :--- | :--- |', '| Apple | 3 | 10.5 |', '| Banana | 12 | 7 |', '',
    'Paragraph after the table.', ''
  ].join('\n'));
});

test('儲存格折行併入同一列', async () => {
  const markdown = await parse([
    ['Key', 72, 660], ['Value', 220, 660],
    ['A', 72, 640], ['first line', 220, 640], ['second line', 220, 626],
    ['B', 72, 606], ['other', 220, 606]
  ]);
  assert.match(markdown, /\| A \| first line<br>second line \|\n\| B \| other \|/);
});

test('雙欄內文、項目清單與目錄不視為表格', async () => {
  const prose = 'x'.repeat(38);
  const rows = [660, 645, 630, 615];
  assert.doesNotMatch(await parse(rows.flatMap(y => [[prose, 72, y], [prose, 320, y]])), /\|/);
  assert.doesNotMatch(await parse(rows.flatMap(y => [['•', 72, y], ['item text', 95, y]])), /\|/);
  assert.doesNotMatch(await parse(rows.flatMap((y, i) => [['Chapter ........', 72, y], [String(i), 500, y]])), /\|/);
});

test('連號項目為清單，獨立編號為標題', async () => {
  const markdown = await parse([
    ['1. 概要', 72, 700], ['這是一段說明文字內容', 72, 680],
    ['1. 第一步', 72, 640], ['2. 第二步', 72, 622], ['3. 第三步', 72, 604],
    ['這也是一段說明文字內容', 72, 560], ['2. 功能', 72, 520], ['結尾文字', 72, 500]
  ]);
  assert.match(markdown, /^### 1\. 概要$/m);
  assert.match(markdown, /^1\. 第一步\n2\. 第二步\n3\. 第三步$/m);
  assert.match(markdown, /^### 2\. 功能$/m);
});
