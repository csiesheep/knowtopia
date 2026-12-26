// 用真的瀏覽器把網站操作一遍。用法：npm run check:page
import { createRequire } from 'node:module';
import { readFileSync, mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import worker from '../src/worker.js';
import { live } from '../src/shared/data.js';
import { serve } from './serve.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch();
const shots = process.env.SHOTS; if (shots) mkdirSync(shots, { recursive: true });
const only = process.argv[2];
let failed = 0;
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1' };
const DESK = { viewport: { width: 1280, height: 800 } };

const jobs = [];
const check = (...job) => jobs.push(job);
async function run([name, options, fn, start = () => serve({ worker })]) {
  if (only && !name.includes(only)) return;
  const site = await start();
  const context = await browser.newContext({ locale: 'zh-TW', timezoneId: 'Asia/Taipei', acceptDownloads: true, ...options });
  const page = await context.newPage(), errors = [];
  page.setDefaultTimeout(5000);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !options.expectErrors) errors.push(m.text()); });
  try {
    await fn({ page, context, site, go: (p) => page.goto(site.url + p), text: (s) => page.locator(s).innerText(), events: async () => { await page.waitForTimeout(450); return site.db.rows('SELECT t, k, ref, dev FROM events'); } });
    assert.deepEqual(errors, [], '頁面有錯誤');
    console.log('ok     ' + name);
  } catch (e) {
    failed++;
    console.log('NOT OK ' + name + '\n       ' + String(e.stack).split('\n').slice(0, 12).join('\n       '));
    if (shots) await page.screenshot({ path: `${shots}/fail-${failed}.png` }).catch(() => {});
  }
  await context.close(); site.close();
}

for (const [size, o] of [['手機', PHONE], ['電腦', DESK]]) {
  check(`${size}：每一頁都沒有橫向捲動，按鈕夠大`, o, async ({ page, go }) => {
    for (const p of ['/', '/tag/chinese/', '/tag/tang-poetry/', '/site/usanp/', '/bookmarks/', '/recommend/', '/404.html']) {
      await go(p);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), o.viewport.width, p);
      const small = await page.evaluate(() => [...document.querySelectorAll('button,nav a,.big,.pick,.chip,.tag,input:not([type=checkbox]):not([type=radio])')].filter((e) => e.offsetParent && e.getBoundingClientRect().height < 37).map((e) => e.outerHTML.slice(0, 80)));
      assert.deepEqual(small, [], p);
      if (shots) await page.screenshot({ path: `${shots}/${size}${p.replaceAll('/', '_')}.png`, fullPage: true });
    }
  });
}
check('首頁搜尋：找到、排序、寫進網址、看全部', PHONE, async ({ page, go, text }) => {
  await go('/');
  await page.fill('#q', '国家公园');
  assert.equal(await page.locator('.card:visible').count(), 1);
  assert.match(await text('.card:visible'), /走進美國國家公園/);
  assert.deepEqual([await text('[data-heading]'), await text('[data-count]')], ['搜尋結果', '1 個站']);
  assert.match(await text('[data-find-note]'), /找到 1 個站/);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.querySelector('.card:not([hidden])').getBoundingClientRect().top < innerHeight - 100);
  await page.reload();
  assert.equal(await page.locator('.card:visible').count(), 1, '重新整理後搜尋還在');
  await page.click('[data-clear]');
  assert.equal(await page.locator('.card:visible').count(), live.length);
  assert.equal(new URL(page.url()).search, '');
});
check('首頁搜尋：找不到時請人推薦，只記一次', DESK, async ({ page, go, events }) => {
  await go('/');
  await page.fill('#q', '量子力學');
  await page.waitForTimeout(1200);
  assert.equal(await page.locator('.card:visible').count(), 0);
  assert.ok(await page.locator('[data-empty] a').isVisible());
  await page.fill('#q', ''); await page.fill('#q', '量子力學'); await page.waitForTimeout(1200);
  assert.deepEqual(await events(), [{ t: 'visit', k: null, ref: 'direct', dev: 'desktop' }, { t: 'miss', k: '量子力學', ref: null, dev: 'desktop' }]);
});
check('點島進標籤頁，細分標籤可以切換', PHONE, async ({ page, go, events }) => {
  await go('/');
  await page.click('.isle:has-text("中文")');
  await page.waitForURL('**/tag/chinese/');
  assert.equal(await page.locator('.card:visible').count(), 2);
  await page.click('.chip:has-text("唐詩")');
  assert.equal(await page.locator('.card:visible').count(), 1);
  assert.ok(page.url().endsWith('/tag/chinese/'));
  await page.click('.chip:has-text("全部")');
  assert.equal(await page.locator('.card:visible').count(), 2);
  assert.deepEqual((await events()).map((e) => [e.t, e.k]), [['visit', null], ['isle', 'chinese']]);
});
check('書籤：卡片上加，重新整理還在，介紹頁和首頁一致', PHONE, async ({ page, go, text, events }) => {
  await go('/');
  await page.click('[data-save=usanp]');
  assert.equal(page.url().split('/').at(-1), '', '按書籤不會跑進介紹頁');
  assert.equal(await page.getAttribute('[data-save=usanp]', 'aria-label'), '移除書籤：走進美國國家公園');
  assert.equal(await text('[data-saved-count]'), '1');
  await page.waitForTimeout(700); await page.reload();
  assert.equal(await page.getAttribute('[data-save=usanp]', 'aria-pressed'), 'true');
  await go('/site/usanp/');
  assert.equal(await text('[data-save=usanp]'), '已加書籤');
  await page.click('[data-save=usanp]');
  assert.equal(await text('[data-save=usanp]'), '加書籤');
  assert.deepEqual((await events()).map((e) => e.t), ['visit', 'save', 'view'], '移除不算、一天只算一次進站');
});
check('瀏覽器不給存資料時照樣能用', { ...PHONE }, async ({ page, go, text }) => {
  await page.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('no', 'SecurityError'); } }); Object.defineProperty(window, 'sessionStorage', { get() { throw new DOMException('no', 'SecurityError'); } }); });
  await go('/');
  await page.click('[data-save=fortune]');
  assert.equal(await text('[data-saved-count]'), '1');
  await page.waitForTimeout(700);
  await go('/bookmarks/');
  await page.waitForSelector('.saved li');
  assert.match(await text('.saved'), /四家合參/); // 從 cookie 的備份來的
});
check('介紹頁：打開、分享、回報', DESK, async ({ page, context, go, text, site, events }) => {
  await context.route('https://knowtopia.csiesheep.com/**', (r) => r.fulfill({ body: 'ok' }));
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await go('/site/usanp/');
  const [tab] = await Promise.all([context.waitForEvent('page'), page.click('[data-out]')]);
  assert.equal(tab.url(), 'https://knowtopia.csiesheep.com/usanp/'); await tab.close();
  const [tab2] = await Promise.all([context.waitForEvent('page'), page.click('[data-out]')]); await tab2.close();
  assert.deepEqual((await events()).map((e) => [e.t, e.k]), [['visit', null], ['view', 'usanp'], ['out', 'usanp']]);
  await page.evaluate(() => { navigator.share = undefined; });
  await page.click('[data-share]');
  await page.waitForFunction(() => document.querySelector('[data-said]').textContent.includes('已複製'));
  assert.ok((await page.evaluate(() => navigator.clipboard.readText())).endsWith('/site/usanp/'));
  await page.click('[data-report]');
  await page.click('.pick:has-text("內容有錯")');
  await page.fill('#rn', '名字打錯');
  await page.click('[data-report-form] [type=submit]');
  await page.waitForSelector('[data-sheet]', { state: 'hidden' });
  assert.match(await text('[data-said]'), /收到了/);
  assert.deepEqual(site.db.rows('SELECT site, why, note FROM reports'), [{ site: 'usanp', why: 'wrong', note: '名字打錯' }]);
});
check('書籤頁：存成檔案，在另一台匯入，得到同一份', DESK, async ({ page, go, site, text }) => {
  await go('/bookmarks/');
  assert.ok(await page.locator('[data-file]').isDisabled());
  await page.evaluate(() => localStorage.setItem('knowtopia.saved', JSON.stringify(['little-poet', 'usanp', 'vowel-forest'])));
  await page.reload();
  const [down] = await Promise.all([page.waitForEvent('download'), page.click('[data-file]')]);
  assert.equal(down.suggestedFilename(), 'knowtopia-bookmarks.html');
  const file = await down.path(), other = await browser.newContext(), p2 = await other.newPage();
  await p2.goto(site.url + '/bookmarks/');
  await p2.setInputFiles('[data-pick]', { name: 'x.html', mimeType: 'text/html', buffer: readFileSync(file) });
  await p2.waitForSelector('[data-done]:visible');
  assert.deepEqual(await p2.locator('.saved a').allInnerTexts(), ['小詩人唐詩樂園', '走進美國國家公園', '母音森林']);
  assert.equal(await p2.locator('[data-added]').innerText(), '加進 3 個站');
  await p2.click('[data-ok]');
  await p2.setInputFiles('[data-pick]', { name: 'x.html', mimeType: 'text/html', buffer: readFileSync(file) }); // 同一個檔案再選一次
  await p2.waitForSelector('[data-done]:visible');
  assert.equal(await p2.locator('[data-added]').innerText(), '沒有新的站');
  await other.close();
});
check('書籤頁：貼代碼、說明結果、復原', PHONE, async ({ page, go, text }) => {
  await go('/bookmarks/');
  await page.evaluate(() => localStorage.setItem('knowtopia.saved', '["usanp"]')); await page.reload();
  await page.fill('#code', 'KT1:usanp,fortune,3dwiki,nope'); await page.keyboard.press('Enter');
  assert.equal(await text('[data-added]'), '加進 2 個站');
  assert.match(await text('[data-detail]'), /1 個原本就有[^]*1 個這裡沒有收錄/);
  assert.match(await text('.saved'), /剛加進來/);
  await page.click('[data-undo]');
  assert.deepEqual(await page.locator('.saved a').allInnerTexts(), ['走進美國國家公園']);
});
check('書籤頁：壞檔案、太大的檔案不會動到原本的', DESK, async ({ page, go, text }) => {
  await go('/bookmarks/');
  await page.evaluate(() => localStorage.setItem('knowtopia.saved', '["usanp"]')); await page.reload();
  await page.setInputFiles('[data-pick]', { name: 'x.html', mimeType: 'text/html', buffer: Buffer.from('<html>hi</html>') });
  await page.waitForFunction(() => /看不懂/.test(document.querySelector('[data-import-said]').textContent));
  await page.setInputFiles('[data-pick]', { name: 'x.html', mimeType: 'text/html', buffer: Buffer.alloc(2 * 1024 * 1024 + 1, 'a') });
  await page.waitForFunction(() => /2 MB/.test(document.querySelector('[data-import-said]').textContent));
  assert.equal(await page.locator('.saved li').count(), 1);
});
check('在 Threads 裡：有提醒，剪貼簿被擋時代碼已選好', { ...PHONE, userAgent: PHONE.userAgent + ' Barcelona 350.0' }, async ({ page, go, text, events }) => {
  await page.addInitScript(() => { Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('no')) } }); });
  await go('/bookmarks/');
  await page.evaluate(() => localStorage.setItem('knowtopia.saved', '["usanp","fortune"]')); await page.reload();
  assert.match(await text('[data-inapp]'), /Threads/);
  await page.click('[data-copy]');
  await page.waitForFunction(() => /已經選好/.test(document.querySelector('[data-exported]').textContent));
  assert.equal(await page.evaluate(() => { const c = document.querySelector('[data-code]'); return c.value.slice(c.selectionStart, c.selectionEnd); }), 'KT1:usanp,fortune');
  assert.equal((await events())[0].ref, 'threads');
});
check('資料被瀏覽器清掉會補回來，自己刪光的不補', PHONE, async ({ page, go }) => {
  await go('/'); await page.click('[data-save=usanp]'); await page.waitForTimeout(700);
  await page.evaluate(() => localStorage.clear());
  await go('/bookmarks/'); await page.waitForSelector('.saved li');
  await page.click('.saved button'); await page.waitForTimeout(700);
  await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(400);
  assert.equal(await page.locator('.saved li').count(), 0);
});
check('推薦：送出後看得到狀態，重新整理還在', PHONE, async ({ page, go, text, site }) => {
  await go('/recommend/');
  await page.click('.pick:has-text("科普")'); await page.click('.pick:has-text("都不像")');
  assert.equal(await page.locator('[name=tags]:checked').count(), 1);
  await page.click('.pick:has-text("科普")');
  assert.deepEqual(await page.evaluate(() => new FormData(document.querySelector('[data-rec]')).getAll('tags')), ['科普']);
  await page.fill('#url', 'example.com/bridges'); await page.fill('#why', '橋怎麼蓋'); await page.check('[name=mine]');
  await page.click('[data-rec] [type=submit]');
  await page.waitForSelector('[data-thanks]:visible');
  await page.reload(); await page.waitForSelector('.mine li');
  assert.match(await text('.mine'), /example\.com\/bridges[^]*審核中/);
  site.db.rows("UPDATE recs SET state='rejected', reason='login', decided_at=created_at"); await page.reload(); await page.waitForSelector('.mine li');
  assert.match(await text('.mine'), /沒有上架[^]*原因：要登入才看得到內容。/);
});
check('推薦：空的、已收錄的、斷線', { ...DESK, expectErrors: true }, async ({ page, go, text, site }) => {
  await go('/recommend/');
  const send = () => page.click('[data-rec] [type=submit]');
  await send(); assert.match(await text('[data-url-said]'), /請貼上網址/);
  await page.fill('#url', 'https://3dwiki.csiesheep.com/'); await send();
  await page.waitForSelector('[data-url-said] a');
  assert.equal(await page.getAttribute('[data-url-said] a', 'href'), '/site/3dwiki/');
  site.state.down = true;
  await page.fill('#url', 'https://example.com/a'); await page.fill('#why', '寫了很久'); await send();
  await page.waitForFunction(() => /內容還在/.test(document.querySelector('[data-rec-said]').textContent));
  assert.equal(await page.inputValue('#why'), '寫了很久');
  site.state.down = false; await send(); await page.waitForSelector('[data-thanks]:visible');
});
check('自己測試時不記統計', DESK, async ({ page, go, events }) => {
  await go('/?internal=1'); await page.click('[data-save=usanp]'); await go('/site/fortune/');
  assert.deepEqual(await events(), []);
});
check('只用鍵盤也能操作', DESK, async ({ page, go }) => {
  await go('/');
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement.textContent), '跳到內容');
  await page.locator('.card-link').first().focus(); await page.keyboard.press('Enter');
  await page.waitForURL('**/site/usanp/');
  await page.locator('[data-report]').focus(); await page.keyboard.press('Enter');
  assert.ok(await page.locator('[data-sheet]').isVisible());
  await page.keyboard.press('Escape');
  assert.ok(!(await page.locator('[data-sheet]').isVisible()));
});
check('沒有 JavaScript 也看得到站和連結', { ...PHONE, javaScriptEnabled: false }, async ({ page, go }) => {
  await go('/');
  assert.equal(await page.locator('.card:visible').count(), live.length);
  assert.equal(await page.locator('.save:visible').count(), 0);
  await go('/site/usanp/'); assert.ok(await page.locator('[data-out]').isVisible());
  assert.equal(await page.locator('.three:visible').count(), 0);
});
// 每一項有自己的伺服器、資料庫和瀏覽器分頁，可以同時跑
await Promise.all(Array.from({ length: 4 }, async () => { while (jobs.length) await run(jobs.shift()); }));
await browser.close();
if (failed) { console.log(`${failed} 項沒過`); process.exit(1); }
