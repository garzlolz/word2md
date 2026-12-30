import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import TurndownService from 'turndown';
import turndownPluginGfm from 'turndown-plugin-gfm';
import { parseHtmlContent } from '../src/domain/html/html-parser.js';

const parse = (html, images = new Map(), basePath = '') => parseHtmlContent(html, images, {
  parserInstance: new (new JSDOM().window.DOMParser)(),
  turndownClass: TurndownService,
  gfmPlugin: turndownPluginGfm.gfm,
  basePath
});
const compact = markdown => markdown.replace(/^(\s*-) +/gm, '$1 ').replace(/\] +/g, '] ');
const todo = (text, checked = '', nested = '') =>
  '<div class="notion-to_do-block"><input type="checkbox" ' + checked + '><div contenteditable>' + text + '</div>' + nested + '</div>';
const bullet = (text, nested = '') =>
  '<div class="notion-bulleted_list-block"><div contenteditable>' + text + '</div>' + nested + '</div>';

test('Notion 待辦清單', () => {
  assert.equal(compact(parse(todo('甲') + todo('乙', 'checked')).markdown), '- [ ] 甲\n- [x] 乙\n');
});

test('Notion 巢狀清單保留子項目與各自的勾選狀態', () => {
  const { markdown } = parse(bullet('父', todo('子一', 'checked') + todo('子二')) + todo('外', '', todo('內', 'checked')));
  assert.match(compact(markdown), /^- 父\n\s+- \[x\] 子一\n\s+- \[ \] 子二\n- \[ \] 外\n\s+- \[x\] 內\n$/);
});

test('缺漏圖片輸出有效連結', () => {
  assert.equal(parse('<img src="a/b.png" alt="pic">').markdown, '[🖼️ 缺漏圖片: pic](Pictures/b.png)\n');
});

test('不合法的 % 序列不會中斷轉換', () => {
  assert.match(parse('<p>內文</p><img src="100%.png">').markdown, /內文/);
});

test('ZIP 同名圖片依路徑對應且不互相覆蓋', () => {
  const [one, two] = [new Blob(['1']), new Blob(['2'])];
  const images = new Map([['site/b/x.png', two], ['site/a/x.png', one]]);
  const result = parse('<img alt="1" src="a/x.png"><img alt="2" src="./b/x.png"><img alt="3" src="a/x.png">', images, 'site');
  assert.equal(result.markdown, '![1](Pictures/x.png)![2](Pictures/x_2.png)![3](Pictures/x.png)\n');
  assert.deepEqual(result.images.map(i => i.fileName), ['x.png', 'x_2.png']);
  assert.equal(result.images[0].blob, one);
  assert.equal(result.images[1].blob, two);
});

test('檔名僅結尾相同的圖片不會誤配', () => {
  const images = new Map([['big-logo.png', new Blob(['x'])]]);
  assert.equal(parse('<img src="logo.png">', images).images.length, 0);
});
