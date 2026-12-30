import test from 'node:test';
import assert from 'node:assert/strict';
import { parseNotionPageId } from '../src/domain/notion/notion-url.js';
import { renderNotionPage } from '../src/domain/notion/notion-renderer.js';
import { NotionService } from '../src/services/notion.service.js';

const ID = '0123456789abcdef0123456789abcdef';
const URL_UNDER_TEST = `https://app.notion.com/p/Doc-${ID}?source=copy_link`;
const text = (plain_text, annotations = {}, href = null) => ({ type: 'text', plain_text, annotations, href });
const block = (type, content, children) => ({ id: type, type, [type]: content, children });
const rich = (type, plain, children, extra = {}) => block(type, { rich_text: [text(plain)], ...extra }, children);
const render = (...blocks) => renderNotionPage('', blocks);

test('解析各種 Notion 網址', () => {
  for (const url of [
    URL_UNDER_TEST,
    `https://www.notion.so/team/Doc-${ID}`,
    `https://team.notion.site/${ID}/`,
    `https://www.notion.so/ffffffffffffffffffffffffffffffff?v=1&p=${ID}`,
    'https://www.notion.so/01234567-89ab-cdef-0123-456789abcdef'
  ]) assert.equal(parseNotionPageId(url), ID, url);
});

test('拒絕非 Notion 網址', () => {
  for (const url of ['', 'abc', `https://evilnotion.so/${ID}`, `https://notion.so.evil.com/${ID}`, `http://notion.so/${ID}`, 'https://notion.so/Doc']) {
    assert.equal(parseNotionPageId(url), null, url);
  }
});

test('文字樣式、連結與跳脫', () => {
  const markdown = render(block('paragraph', {
    rich_text: [text('粗 ', { bold: true }), text('a*b_c'), text(' x`y ', { code: true }), text('連結', {}, '/abc(1)')]
  }));
  assert.equal(markdown, '**粗** a\\*b\\_c `` x`y `` [連結](https://www.notion.so/abc%281%29)\n');
});

test('段落開頭的標記字元不會變成語法', () => {
  assert.equal(render(rich('paragraph', '# 甲'), rich('paragraph', '1. 乙'), rich('paragraph', '- 丙')), '\\# 甲\n\n1\\. 乙\n\n\\- 丙\n');
});

test('巢狀清單、編號與勾選狀態', () => {
  const markdown = render(
    rich('numbered_list_item', '一', [rich('bulleted_list_item', '子'), rich('to_do', '辦', undefined, { checked: true })]),
    rich('numbered_list_item', '二', [rich('paragraph', '說明')]),
    rich('paragraph', '中斷'),
    rich('numbered_list_item', '重新編號')
  );
  assert.equal(markdown, '1. 一\n   - 子\n\n   - [x] 辦\n2. 二\n\n   說明\n\n中斷\n\n1. 重新編號\n');
});

test('表格、程式碼與 callout', () => {
  const row = (...cells) => block('table_row', { cells: cells.map(cell => [text(cell)]) });
  const markdown = render(
    block('table', {}, [row('A', 'B'), row('x|y', '1\n2')]),
    rich('code', 'a\n```', undefined, { language: 'plain text' }),
    rich('callout', '注意', [rich('paragraph', '內文')], { icon: { emoji: '💡' } })
  );
  assert.equal(markdown, '| A | B |\n| --- | --- |\n| x\\|y | 1<br>2 |\n\n````\na\n```\n````\n\n> 💡 注意\n>\n> 內文\n');
});

test('不支援的區塊會明確標示', () => {
  assert.match(render(block('unsupported', {})), /unsupported/);
});

function mockFetch(t, handler) {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push({ url: String(url), options });
    return handler(String(url), calls.length);
  });
  return calls;
}

test('讀取分頁與子區塊、下載圖片，且 token 只傳給 API', async t => {
  const image = { id: 'img', type: 'image', image: { type: 'file', file: { url: 'https://files.example/a/pic.PNG?sig=1' }, caption: [] } };
  const calls = mockFetch(t, url => {
    if (url.includes('/pages/')) return Response.json({ properties: { 名稱: { type: 'title', title: [text('規格/一')] } } });
    if (url.includes('start_cursor=c2')) return Response.json({ results: [image], has_more: false });
    if (url.includes('/blocks/p1/')) return Response.json({ results: [rich('paragraph', '子')], has_more: false });
    if (url.includes('/blocks/')) return Response.json({ results: [{ ...rich('toggle', '父'), id: 'p1', has_children: true }], has_more: true, next_cursor: 'c2' });
    return new Response('png');
  });

  const result = await new NotionService('secret').convert(URL_UNDER_TEST);
  assert.equal(result.baseName, '規格_一');
  assert.equal(result.markdown, '# 規格/一\n\n- 父\n\n  子\n\n![image\\_1.png](Pictures/image_1.png)\n'.replace('\\_', '_'));
  assert.equal(result.images.length, 1);
  for (const { url, options } of calls) {
    assert.equal(Boolean(options.headers?.Authorization), url.startsWith('https://api.notion.com/'), url);
  }
});

test('遇到 429 依 Retry-After 重試', async t => {
  const calls = mockFetch(t, (_, count) => (count === 1
    ? new Response('', { status: 429, headers: { 'retry-after': '0' } })
    : Response.json({ ok: true })));
  assert.deepEqual(await new NotionService('x').request('/x'), { ok: true });
  assert.equal(calls.length, 2);
});

test('權限錯誤顯示可處理的訊息', async t => {
  mockFetch(t, () => Response.json({}, { status: 404 }));
  await assert.rejects(new NotionService('x').convert(URL_UNDER_TEST), /Connections/);
});
