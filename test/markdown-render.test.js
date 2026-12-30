import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { renderMarkdownPreview } from '../src/utils/markdown-render.util.js';

const render = (markdown, images) => new JSDOM(renderMarkdownPreview(markdown, images)).window.document;

const PAYLOADS = [
  '![a" onerror="alert(1)](data:image/png;base64,xx)',
  '![a](data:image/png;base64,xx" onerror="alert(1))',
  '![![a](b" onerror="alert(1))](data:image/png;base64,xx)',
  '![[ onerror=alert(1) x](data:image/png;base64,xx) y](http://e.com)',
  '[x](![ onmouseover=alert(1) ](data:image/png;base64,xx))',
  '[x](http://e.com" onclick="alert(1))',
  '[x](javascript:alert(1))',
  '[x](JaVa\tScript:alert(1))',
  '[x](javascript\\:alert(1))',
  '[x](data:text/html,<script>alert(1)</script>)',
  '<span style="color:red" onclick="alert(1)">x</span>',
  '<img src=x onerror=alert(1)>',
  '\u00000\u0000 <script>alert(1)</script>'
];

for (const payload of PAYLOADS) {
  test('不產生可執行內容：' + JSON.stringify(payload), () => {
    for (const source of [payload, '| ' + payload + ' |\n| --- |', '# ' + payload, '- ' + payload]) {
      const doc = render(source);
      assert.equal(doc.querySelector('script'), null);
      for (const el of doc.querySelectorAll('*')) {
        for (const { name, value } of el.attributes) {
          assert.ok(!/^on/i.test(name), name + ' in ' + el.outerHTML);
          if (name === 'href') assert.ok(!/^\s*(javascript|data):/i.test(el.href), value);
        }
      }
    }
  });
}

test('保留正常的行內語法', () => {
  const doc = render('**粗** <u>底</u> <span style="color:#ff0000">紅</span> [連結](https://e.com/a_b_c?x=1&y=2) `a*b*c` \\[x\\]');
  assert.equal(doc.querySelector('strong').textContent, '粗');
  assert.equal(doc.querySelector('u').textContent, '底');
  assert.equal(doc.querySelector('span').getAttribute('style'), 'color:#ff0000');
  assert.equal(doc.querySelector('a').getAttribute('href'), 'https://e.com/a_b_c?x=1&y=2');
  assert.equal(doc.querySelector('code').textContent, 'a*b*c');
  assert.match(doc.body.textContent, /\[x\]$/);
});

test('圖片對應支援檔名含特殊字元', () => {
  const doc = render('![a_1.png](Pictures/a&b_1.png)', [{ fileName: 'a&b_1.png', objectUrl: 'blob:x' }]);
  assert.equal(doc.querySelector('img').getAttribute('src'), 'blob:x');
  assert.equal(doc.querySelector('.preview-image-caption').textContent, 'a_1.png');
});

test('表格不以跳脫的管道符號切欄', () => {
  const doc = render('| a | b |\n| --- | --- |\n| x\\|y | z |');
  assert.deepEqual([...doc.querySelectorAll('td')].map(td => td.textContent), ['x|y', 'z']);
});
