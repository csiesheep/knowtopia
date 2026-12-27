import test from 'node:test';
import assert from 'node:assert/strict';
import { byId, byUrl, live } from '../src/shared/data.js';
import { merge, readImport, toCode, toFile } from '../src/shared/saved.js';

const go = (current, text) => merge(current, readImport(text), byId, byUrl);
const ids = live.map((s) => s.id);

test('匯出再匯入，得到同一份', () => {
  assert.deepEqual(go([], toFile(live)).next, ids);
  assert.deepEqual(go([], toCode(ids)).next, ids);
});
test('只增加，不重複，說得出每一種各幾個', () => {
  const r = go(['usanp', 'fortune'], 'KT1:fortune,3dwiki,gone,3dwiki,usanp,vowel-forest');
  assert.deepEqual(r, { next: ['usanp', 'fortune', '3dwiki', 'vowel-forest'], added: ['3dwiki', 'vowel-forest'], had: 2, unknown: 1 });
});
test('代碼夾在訊息裡、用全形標點也讀得懂', () => {
  assert.deepEqual(readImport('我的書籤 KT1：usanp，fortune\n'), { ids: ['usanp', 'fortune'] });
  assert.deepEqual(readImport('kt1:USANP'), { ids: ['usanp'] });
});
test('Chrome 和 Safari 匯出的整份書籤也讀得懂', () => {
  const chrome = `<!DOCTYPE NETSCAPE-Bookmark-file-1>
<!-- This is an automatically generated file. -->
<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">
<TITLE>Bookmarks</TITLE><H1>Bookmarks</H1>
<DL><p><DT><H3 ADD_DATE="1" PERSONAL_TOOLBAR_FOLDER="true">書籤列</H3><DL><p>
<DT><A HREF="https://vowel-forest-oscar.royalmatch64.chatgpt.site/?v=animation&amp;utm_source=x" ADD_DATE="1700000000" ICON="data:image/png;base64,AAAA">x</A>
<DT><A HREF="https://news.example.com/">y</A></DL><p></DL><p>`;
  assert.deepEqual(go([], chrome), { next: ['vowel-forest'], added: ['vowel-forest'], had: 0, unknown: 1 });
  const safari = `<!DOCTYPE NETSCAPE-Bookmark-file-1>\n\t<HTML>\n\t<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">\n\t<Title>書籤</Title>\n\t<H1>書籤</H1>\n\t<DT><H3 FOLDED>喜好項目</H3>\n\t<DL><p>\n\t\t<DT><A HREF="https://3dwiki.csiesheep.com/">知識百科</A>\n\t</DL><p>\n</HTML>`;
  assert.deepEqual(go([], safari).next, ['3dwiki']); // 搬家前存的舊網址
});
test('不是書籤的東西讀不懂', () => {
  for (const t of ['', '<html><a href="https://knowtopia.csiesheep.com/usanp/">x</a></html>', '\x89PNG\r\n\x1a\n', 'usanp,fortune', undefined]) assert.equal(readImport(t), null, String(t));
});
test('幾千個別的網址也很快', () => {
  const many = '<!DOCTYPE NETSCAPE-Bookmark-file-1>\n' + Array.from({ length: 5000 }, (_, i) => `<DT><A HREF="https://a${i}.example.com/p?q=${i}" ICON="data:image/png;base64,${'A'.repeat(300)}">t</A>\n`).join('');
  const t = performance.now(), r = go(['usanp'], many);
  assert.ok(performance.now() - t < 400);
  assert.deepEqual([r.next, r.unknown], [['usanp'], 5000]);
});
