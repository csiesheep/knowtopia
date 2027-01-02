// 用真的瀏覽器把網站操作一遍。用法：npm run check:page
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, statSync } from 'node:fs';
import assert from 'node:assert/strict';
import worker from '../src/worker.js';
import { ISLES, live, withTag } from '../src/shared/data.js';
import { THINGS } from '../src/shared/play.js';
import adminWorker from '../src/admin.js';
import { DAY, twDay } from '../src/server/http.js';
import { AUD, EMAIL, TEAM, signer } from './jwt.mjs';
import { serve } from './serve.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch();
const shots = process.env.SHOTS; if (shots) mkdirSync(shots, { recursive: true });
const only = process.argv.slice(2); // 可以給好幾個名字
let failed = 0;
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1' };
const DESK = { viewport: { width: 1280, height: 800 } };

const jobs = [];
const check = (...job) => jobs.push(job);
const saved = (page, key) => page.evaluate((k) => JSON.parse(localStorage.getItem('knowtopia.' + k) || 'null'), key);
const change = (page, f, x) => page.evaluate(([f, x]) => { const s = JSON.parse(localStorage.getItem('knowtopia.play')); new Function('s', 'x', f)(s, x); localStorage.setItem('knowtopia.play', JSON.stringify(s)); }, [f, x]);
/** 打開一個站，過了幾分鐘再回來。 */
async function visit(page, context, sel, minutes) {
  const [tab] = await Promise.all([context.waitForEvent('page'), page.click(sel)]); await tab.close();
  await page.evaluate((ms) => { const v = JSON.parse(localStorage.getItem('knowtopia.left')); v.at -= ms; localStorage.setItem('knowtopia.left', JSON.stringify(v)); document.dispatchEvent(new Event('visibilitychange')); }, minutes * 60000);
  await page.waitForTimeout(450);
}
const small = (page) => page.addInitScript(() => { if (localStorage.getItem('knowtopia.big') === null) localStorage.setItem('knowtopia.big', ''); }); // 自己選了小島的人
const offline = (context) => context.route(/^https:/, (r) => r.fulfill({ contentType: 'text/html', body: 'ok' }));
const at = (page, t) => page.clock.setFixedTime(new Date(`2026-12-${t}:00+08:00`)), sunny = (page) => at(page, '26T08:00'), CALM = { reducedMotion: 'reduce' };
const tap = (page, sel) => page.locator(sel).dispatchEvent('click'); // 一直在動的東西，等不到它停下來
const adopt = async (page, k) => { await tap(page, `[data-egg=${k}]`); await page.click('[data-peek-ok]'); await page.waitForSelector('[data-peek]', { state: 'hidden' }); };
/** 首頁上的島：有站的才出現（第二個標籤也算）。MORE 是最早那五座以外，後來才加的。 */
const HOME = ISLES.filter((i) => live.some((x) => x.tags.includes(i.name))).map((i) => i.name), MORE = HOME.slice(5);
const CLOSED = Object.keys(THINGS).filter((id) => THINGS[id][1] && !ISLES.some((i) => i.slug === THINGS[id][1] && HOME.includes(i.name))); // 還沒開放的島的裝飾
const FULL = { got: { boat: '2026-12-26', lens: '2026-12-26', sun: '2026-12-26' }, have: Object.fromEntries('palm flowers lantern bus rocket tent cat pond castle pavilion lamp'.split(' ').map((x) => [x, '2026-12-26'])), gifts: ['lamp'], fish: 3, days: 3, day: '2026-12-26', today: 2, found: 1, egg: 1, pets: [{ k: 'fox', n: '我是船長小寶貝喔', f: 15, t: 1, h: 'captain', d: ['2026-12-24', '2026-12-25', '2026-12-26'] }, { k: 'owl', n: '', f: 7, t: 2, h: 'flower', d: ['2026-12-26', '2026-12-26', ''] }], home: { n: '我們的快樂小島嶼', g: 'candy', put: [['palm', 24, 34, 0], ['pavilion', 50, 14, 0], ['bus', 80, 40, 1], ['castle', 14, 48, 0], ['pond', 60, 70, 0], ['cat', 40, 54, 0]] } };
async function run([name, options, fn, start = () => serve({ worker })]) {
  if (only.length && !only.some((x) => name.includes(x))) return;
  const t0 = Date.now(), site = await start();
  const context = await browser.newContext({ locale: 'zh-TW', timezoneId: 'Asia/Taipei', acceptDownloads: true, ...options });
  if (!options.folded) await context.addInitScript(() => document.addEventListener('DOMContentLoaded', () => document.querySelector('[data-unfold]')?.click())); // 新上架超過 12 個會先收起來；檢查的時候全部打開
  const page = await context.newPage(), errors = [];
  page.setDefaultTimeout(5000);
  // 換頁動畫來不及開始，Chromium 會取消它並丟這兩句之一；頁面照樣換過去，網頁自己也攔不到
  page.on('pageerror', (e) => { if (!/^Transition was aborted because of invalid state\. (ViewTransition opt-in disabled|Page already revealed)$/.test(e.message)) errors.push(e.message); });
  page.on('console', (m) => { if (m.type() === 'error' && !options.expectErrors) errors.push(m.text()); });
  try {
    await fn({ page, context, site, go: (p) => page.goto(site.url + p), text: (s) => page.locator(s).innerText(), events: async (least = 0) => { await page.waitForTimeout(450); const rows = () => site.db.rows('SELECT t, k, ref, dev FROM events'); for (let i = 0; least && rows().length < least && i < 100; i++) await page.waitForTimeout(50); return rows(); } });
    assert.deepEqual(errors, [], '頁面有錯誤');
    console.log(`ok     ${name}（${((Date.now() - t0) / 1000).toFixed(1)} 秒）`);
  } catch (e) {
    failed++;
    console.log('NOT OK ' + name + '\n       ' + String(e.stack).split('\n').slice(0, 12).join('\n       '));
    if (shots) await page.screenshot({ path: `${shots}/fail-${failed}.png` }).catch(() => {});
  }
  await context.close(); site.close();
}

for (const [size, o] of [['手機', PHONE], ['電腦', DESK]]) {
  check(`${size}：每一頁都沒有橫向捲動，按鈕夠大`, o, async ({ page, go }) => {
    for (const p of ['/', '/tag/chinese/', '/tag/tang-poetry/', '/site/usanp/', '/my/', '/my/#marks', '/my/#recommend', '/my/#settings', '/404.html']) {
      await go(p);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), o.viewport.width, p);
      const small = await page.evaluate(() => [...document.querySelectorAll('button,nav a,.big,.pick,.chip,a.tag,.open,.plain,input:not([type=checkbox]):not([type=radio])')].filter((e) => e.offsetParent && e.getBoundingClientRect().height < 37).map((e) => e.outerHTML.slice(0, 80)));
      assert.deepEqual(small, [], p);
      if (shots) await page.screenshot({ path: `${shots}/${size}${p.replace(/[/#]/g, '_')}.png`, fullPage: true });
    }
  });
}
check('首頁預設大島：手機第一個畫面有 4 座完整的島，其他的左右滑就看得到，下面露出「新上架」；JS 沒開也一樣', { ...PHONE, javaScriptEnabled: false }, async ({ page, go }) => {
  await go('/'); const all = await page.locator('.isle').all(), boxes = await Promise.all(all.map((x) => x.boundingBox())); assert.equal(boxes.length, HOME.length);
  assert.ok(boxes.every((b) => b.width > 150 && b.x >= 0 && b.y + b.height < 844), JSON.stringify(boxes)); const whole = async () => (await page.$$eval('.isle', (a) => a.map((x) => [x.innerText.trim(), x.getBoundingClientRect()]).filter(([, r]) => r.left >= 0 && r.right <= 390).map(([n]) => n)));
  assert.deepEqual(await whole(), HOME.slice(0, 4)); assert.ok(boxes.some((b) => b.x < 370 && b.x + b.width > 390), '右邊露出下一座，看得出來可以滑'); await page.$eval('.isles', (x) => { x.scrollLeft = 9999; }); assert.ok((await whole()).includes(HOME.at(-1)), '滑到最後一座'); assert.equal(await page.evaluate(() => scrollX), 0); const h = await page.locator('h2:has-text("新上架")').first().boundingBox(); assert.ok(h.y + h.height < 844, `新上架在 ${h.y}`);
});
check('手機選小島，首頁第一個畫面就有 3 個完整的站，最新的在前', PHONE, async ({ page, go }) => {
  await small(page); await go('/');
  const fits = await page.evaluate(() => [...document.querySelectorAll('.card')].filter((c) => c.getBoundingClientRect().bottom <= innerHeight).map((c) => c.dataset.site));
  assert.deepEqual(fits.slice(0, 3), live.slice(0, 3).map((s) => s.id));
  assert.deepEqual(await page.locator('.isle').allInnerTexts(), HOME);
});
check('新上架超過 12 個先收起來，按一下才全部出現', { ...PHONE, folded: true }, async ({ page, go }) => {
  await go('/'); const n = () => page.locator('[data-cards] .card:visible').count();
  assert.equal(await n(), Math.min(live.length, 12)); if (live.length > 12) { await page.click('[data-unfold]'); assert.equal(await n(), live.length); assert.ok(await page.locator('[data-unfold]').isHidden()); }
});
check('電腦預設小島、排一排；換成大島就大很多，第一個畫面看得到每座島；選過的照自己選的', DESK, async ({ page, go }) => {
  const at = () => page.$$eval('.isle', (all) => all.map((x) => x.getBoundingClientRect()).map((r) => [r.width, r.bottom])); await page.route(/\/assets\/site-.*\.js/, (r) => r.fulfill({ contentType: 'text/javascript', body: '' })); await go('/'); const small = await at(); assert.ok(small.every((b) => b[1] < 300), '主要的程式還沒載入就是小島'); await page.unroute(/\/assets\/site-.*\.js/);
  await go('/my/#settings'); assert.ok(await page.locator('[name=size][value=""]').isChecked(), '沒設過就是小島'); await page.check('[name=size][value=big]'); await go('/'); const big = await at();
  assert.ok(big.every((b) => b[1] < 800), `最下面 ${Math.max(...big.map((b) => b[1]))}`); assert.ok(small[0][0] * 1.4 < big[0][0], '大島真的比較大');
});
check('窄手機（320、360）和平板也沒有橫向捲動', { viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true }, async ({ page, go }) => {
  await go('/'); await page.evaluate(() => localStorage.setItem('knowtopia.saved', JSON.stringify(['usanp', 'fortune'])));
  for (const width of [320, 360, 701, 768, 1000]) {
    await page.setViewportSize({ width, height: 700 }); await go('/'); assert.ok((await page.locator('.top nav').boundingBox()).height < 50, `${width}：選單只有一行`);
    for (const p of ['/', '/tag/chinese/', '/site/little-poet/', '/my/']) { await go(p); assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, `${width} ${p}`); }
  }
});
const sites = (page) => page.locator('.card:visible').evaluateAll((all) => all.map((c) => c.dataset.site));
const newest = live.map((s) => s.id);
check('搜尋：結果直接接在搜尋框下面，清掉就恢復', PHONE, async ({ page, go, text }) => {
  await go('/');
  await page.fill('#q', '国家公园');
  assert.deepEqual(await sites(page), ['usanp']);
  assert.equal(await text('[data-found-title]'), '找到 1 個站');
  assert.ok(!(await page.locator('.isles').isVisible()) && !(await page.locator('.motto').isVisible()), '標題和島收起來');
  const gap = await page.evaluate(() => document.querySelector('.card:not([data-browse] *)').getBoundingClientRect().top - document.querySelector('#q').getBoundingClientRect().bottom);
  assert.ok(gap > 0 && gap < 110, `第一個結果離搜尋框 ${gap}`);
  await page.click('.card:visible [data-save=usanp]');
  assert.equal(await page.getAttribute('.card:visible [data-save=usanp]', 'aria-pressed'), 'true', '搜尋出來的卡片也能加書籤');
  await page.press('#q', 'Enter');
  assert.equal(new URL(page.url()).search, '', '搜尋的字不進網址，Google Analytics 才不會收到');
  await page.waitForTimeout(400); await page.reload();
  assert.deepEqual(await sites(page), ['usanp'], '重新整理後搜尋還在');
  await page.click('[data-clear]');
  assert.deepEqual(await sites(page), newest);
  assert.ok(await page.locator('.isles').isVisible());
  assert.equal(await page.getAttribute('.card:visible [data-save=usanp]', 'aria-pressed'), 'true', '原本的卡片也跟著變');
  await go('/?q=' + encodeURIComponent('註音'));
  for (const id of ['stroke-dino', 'little-poet']) assert.ok((await sites(page)).includes(id), '連結帶著搜尋字也能用，異體字也找得到'); assert.ok((await sites(page)).length < live.length);
  assert.equal(new URL(page.url()).search, '');
});
check('搜尋：注音打到一半，畫面不動', PHONE, async ({ page, go, events }) => {
  await go('/');
  await page.evaluate(() => { const q = document.querySelector('#q'); q.focus(); q.value = 'ㄕㄨ'; q.dispatchEvent(new InputEvent('input', { isComposing: true, bubbles: true })); });
  await page.waitForTimeout(1200);
  assert.ok(await page.locator('.isles').isVisible());
  assert.deepEqual((await events()).map((e) => e.t), ['visit'], '打到一半不算找不到');
  await page.evaluate(() => { const q = document.querySelector('#q'); q.value = '唐詩'; q.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true })); });
  assert.deepEqual(await sites(page), ['little-poet']);
});
check('搜尋：找不到時請人推薦、給 3 個站看，只記一次', DESK, async ({ page, go, text, events }) => {
  await go('/');
  await page.fill('#q', '<b>量子力學');
  assert.equal(await text('[data-found-title]'), '沒有「<b>量子力學」的站');
  await page.fill('#q', '量子力學');
  await page.waitForTimeout(1200);
  assert.deepEqual(await sites(page), newest.slice(0, 3));
  assert.ok(await page.locator('[data-none] a').isVisible());
  await page.fill('#q', ''); await page.fill('#q', '量子力學'); await page.waitForTimeout(1200);
  assert.deepEqual(await events(), [{ t: 'visit', k: 'home', ref: 'direct', dev: 'desktop' }, { t: 'miss', k: '量子力學', ref: null, dev: 'desktop' }]);
});
check('點島進島的頁面：那座島亮著，可以換島、看細分、搜尋', PHONE, async ({ page, go, text, events }) => {
  await go('/');
  await page.click('.isle:has-text("中文")');
  await page.waitForURL('**/tag/chinese/');
  assert.equal(await text('h1'), '中文島');
  assert.equal(await text('.isle[aria-current]'), '中文');
  const mine = page.locator('[data-cards] .card:visible');
  assert.equal(await mine.count(), withTag('中文').length);
  assert.equal(await page.locator('.card:visible').count(), withTag('中文').length + 3, '下面還有別座島的 3 個');
  await page.click('.chip:has-text("唐詩")');
  assert.equal(await mine.count(), 1);
  assert.ok(page.url().endsWith('/tag/chinese/'));
  await page.click('.chip:has-text("全部")');
  assert.equal(await mine.count(), withTag('中文').length);
  await page.fill('#q', '地圖');
  assert.deepEqual(await sites(page), ['history-in-maps', 'taiwan-atlas', 'usanp', 'freemath', 'banban-studio'], '在島上也能找全部的站');
  await page.click('[data-clear]');
  await page.click('.isle:has-text("中文")'); await page.waitForTimeout(200);
  await page.click('.isle:has-text("旅遊")'); await page.waitForURL('**/tag/travel/');
  assert.deepEqual((await events()).map((e) => [e.t, e.k]), [['visit', 'home'], ['isle', 'chinese'], ['isle', 'travel']], '再按一次亮著的島不算');
  await go('/tag/tang-poetry/');
  assert.deepEqual([await text('h1'), await text('.isle[aria-current]'), await text('.chip[aria-current]')], ['唐詩', '中文', '唐詩']);
  await page.click('.chip:has-text("全部")'); await page.waitForURL('**/tag/chinese/');
});
for (const width of [360, 760]) check(`島很多的時候，${width} 寬可以左右滑，看得到後面還有`, { ...PHONE, viewport: { width, height: 740 } }, async ({ page, go }) => {
  await small(page); await go('/');
  const right = await page.evaluate(() => {
    const row = document.querySelector('.isles'); row.classList.add('many');
    for (let i = 0; i < 4; i++) row.append(row.children[i].cloneNode(true));
    const six = row.children[5].getBoundingClientRect();
    const tall = [...row.querySelectorAll('span')].map((s) => s.offsetHeight);
    return [six.left, six.right, innerWidth, document.documentElement.scrollWidth, row.scrollWidth > row.clientWidth, Math.max(...tall) < 45];
  });
  assert.ok(right[0] < right[2] - 15 && right[1] > right[2] + 15, `第六座露出一部分 ${right}`);
  assert.deepEqual(right.slice(3), [width, true, true], '島名都是一行');
  await page.click('#q'); assert.equal(await page.evaluate(() => document.activeElement.id), 'q', '島的上面留給動畫的空間不會擋住搜尋框');
});
check('電腦的小島排成一排，可以按箭頭或用滑鼠拖，看後面的島', DESK, async ({ page, go }) => {
  await small(page); await go('/');
  const back = page.locator('[data-slide=back]'), next = page.locator('[data-slide=next]');
  const at = () => page.evaluate(() => Math.round(document.querySelector('.isles').scrollLeft)), rest = () => page.waitForTimeout(900);
  const [step, wide, tall, hid] = await page.evaluate(() => {
    const row = document.querySelector('.isles'), side = row.getBoundingClientRect().right, all = [...row.children].map((x) => x.getBoundingClientRect());
    return [Math.max(...all.map((x) => x.top)) - Math.min(...all.map((x) => x.top)), document.documentElement.scrollWidth, document.querySelector('.sea').offsetHeight, all.filter((x) => x.right > side + 20).length];
  });
  assert.ok(step < 40 && wide === 1280 && tall < 380 && hid > 0, `同一排、不撐寬、不擋到站、後面還有 ${[step, wide, tall, hid]}`);
  assert.deepEqual([await back.isDisabled(), await next.isDisabled()], [true, false], '一開始在最左邊');
  await next.click(); await rest();
  assert.ok(await at() > 200, '按右邊的箭頭會往右'); assert.equal(await back.isDisabled(), false);
  for (let i = 0; i < 4 && await next.isEnabled(); i++) { await next.click(); await rest(); } assert.equal(await next.isDisabled(), true, '到底了');
  const last = await page.locator('.isle').last().boundingBox(); assert.ok(last.x + last.width < 1260, '最後一座整個看得到');
  const from = await at(); await page.mouse.move(700, last.y + 40); await page.mouse.down(); await page.mouse.move(900, last.y + 44, { steps: 8 }); await page.mouse.up(); await rest();
  assert.ok(await at() < from - 120, '往右拖會看到左邊的島'); assert.equal(new URL(page.url()).pathname, '/', '拖完不會點進島');
  await page.locator('.isle').nth(5).click(); await page.waitForURL('**/tag/*/', { timeout: 3000 });
  const lit = await page.locator('.isle[aria-current]').boundingBox(); assert.ok(lit.x > 60 && lit.x + lit.width < 1220, '選中的島在畫面上');
});
for (const [name, set] of [['大島', '1'], ['小島', '']]) check(`手機用手指左右滑上方的島：首頁和選了島之後都可以（${name}）`, PHONE, async ({ page, go }) => {
  await page.addInitScript((v) => localStorage.setItem('knowtopia.big', v), set);
  const cdp = await page.context().newCDPSession(page);
  for (const path of ['/', '/tag/history/']) {
    await go(path);
    const row = () => page.$eval('.isles', (x) => ({ at: Math.round(x.scrollLeft), touch: getComputedStyle(x).pointerEvents, top: x.getBoundingClientRect().top }));
    const was = await row(), y = Math.round(was.top + 60);
    assert.equal(was.touch, 'auto', `${path}：iPhone 上，整排不能碰就滑不動`);
    const finger = (type, x) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y }] : [] });
    await finger('touchStart', 320); for (let x = 300; x >= 120; x -= 20) { await finger('touchMove', x); await page.waitForTimeout(16); } await finger('touchEnd');
    await page.waitForTimeout(600); assert.ok((await row()).at > was.at + 80, `${path} 往左滑，看到右邊的島`);
    const box = await page.locator('#q').boundingBox();
    assert.equal(await page.evaluate(([x, h]) => document.elementFromPoint(x, h).id, [box.x + 200, box.y + box.height - 3]), 'q', `${path}：島的那一排不會蓋到搜尋框`);
  }
});
const reef = (page) => page.evaluate(() => document.querySelector('[data-reef]').open), isles = (page) => page.$$eval('.sailing .ship,.deck:not(.sailing) .shore .isle', (all) => all.map((x) => { const r = x.getBoundingClientRect(); return { name: x.innerText.trim(), x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width) }; }));
/** 用手指上下拖。 */
async function pull(page, from, to, ms = 14) {
  const cdp = await page.context().newCDPSession(page), finger = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: y ? [{ x: 195, y }] : [] }), step = to > from ? 16 : -16;
  await finger('touchStart', from); for (let y = from + step; (to - y) * step >= 0; y += step) { await finger('touchMove', y); await page.waitForTimeout(ms); } await finger('touchEnd');
}
check('手機和直的平板：下面沒有固定的按鈕，每一頁的上面都有回首頁和「我的」', PHONE, async ({ page, go }) => {
  for (const wide of [390, 820]) for (const p of ['/', '/tag/math/', '/site/usanp/', '/my/', '/404.html']) {
    await page.setViewportSize({ width: wide, height: 844 }); await go(p); assert.ok(await page.locator('header a[href="/"]').first().isVisible(), `${p} 回首頁`); assert.ok(await page.locator('header a[href="/my/"]').first().isVisible(), `${p} 我的`);
    await page.evaluate(() => scrollTo(0, 99999)); await page.waitForTimeout(120); assert.equal(await page.locator('.dock:visible').count(), 0, p);
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('body *')].filter((x) => getComputedStyle(x).position === 'fixed' && x.checkVisibility() && x.getBoundingClientRect().bottom > innerHeight - 40 && x.getBoundingClientRect().height < innerHeight / 2).map((x) => x.className)), [], `${p} 下面沒有東西擋住`);
  }
});
check('「換島」打開抽屜，點一座就去；點外面、按 Esc、往下拉都會關', { ...PHONE, viewport: { width: 1180, height: 820 } }, async ({ page, go, events }) => {
  await go('/tag/math/'); const open = async () => { await page.evaluate(() => scrollTo({ top: 99999, behavior: 'instant' })); await page.click('[data-open-reef]'); await page.waitForTimeout(350); }; await open(); if (shots) await page.screenshot({ path: `${shots}/換島.png` });
  assert.deepEqual(await page.locator('.reefs a').allInnerTexts(), HOME); assert.deepEqual(await page.locator('.reefs [aria-current]').allInnerTexts(), ['數學']);
  await page.keyboard.press('Escape'); await page.waitForTimeout(300); assert.equal(await reef(page), false, 'Esc');
  await open(); await page.touchscreen.tap(195, 60); await page.waitForTimeout(300); assert.equal(await reef(page), false, '點外面');
  await open(); const y = await page.evaluate(() => scrollY), t = await page.locator('.reef').boundingBox(); await pull(page, t.y + 20, t.y + 190); await page.waitForTimeout(350); assert.equal(await reef(page), false, '往下拉'); assert.equal(await page.evaluate(() => scrollY), y, '後面的頁面沒有跟著捲');
  await open(); await page.click('.reefs a:has-text("地理")'); await page.waitForURL('**/tag/geography/'); assert.deepEqual((await events()).filter((e) => e.t === 'isle').map((e) => e.k), ['geography']);
});
check('電腦：上面那排島捲走了，才出現「換島」', DESK, async ({ page, go }) => {
  await go('/tag/math/'); await page.waitForTimeout(200); assert.equal(await page.locator('.dock:visible').count(), 0);
  await page.evaluate(() => scrollTo(0, 900)); await page.waitForSelector('.dock', { state: 'visible' });
  await page.click('.dock'); assert.ok(await reef(page)); await page.keyboard.press('Escape'); await page.waitForTimeout(300); await page.evaluate(() => scrollTo(0, 0)); await page.waitForSelector('.dock', { state: 'hidden' });
});
for (const old of ['', '（沒有 scrollend 的瀏覽器）']) check(`島的頁面：往上滑到頂，那排小島跟著手指變成兩排大島，選中的還在畫面上；往下滑又縮回去${old}`, PHONE, async ({ page, go }) => {
  if (old) await page.addInitScript(() => { delete window.onscrollend; });
  await go('/tag/math/'); await page.waitForTimeout(150); const y = () => page.evaluate(() => scrollY), low = await isles(page), d = await y(); assert.ok(d > 150 && low.every((r) => r.w < 90), '一打開是一排小島');
  assert.equal(low.find((r) => r.name === '數學').x + low[0].w / 2 | 0, 195 - 0 | 0, '選中的在正中間');
  const hold = await page.context().newCDPSession(page), held = (type, y) => hold.send('Input.dispatchTouchEvent', { type, touchPoints: y ? [{ x: 195, y }] : [] }); await held('touchStart', 300); for (let at = 316; at <= 396; at += 16) { await held('touchMove', at); await page.waitForTimeout(14); } await page.waitForTimeout(120); const half = await isles(page), paused = await y(); await page.waitForTimeout(500); if (!old) assert.equal(await y(), paused, '手指還按著，不會自己動'); await held('touchEnd'); const mid = half.find((r) => r.name === '數學').w; assert.ok(mid > low[0].w + 3 && mid < 150, `手指拉到一半，島也變大一半 ${mid}`); await page.waitForTimeout(900); assert.equal(await y(), 0, '放手會自己變完');
  const big = await isles(page), math = big.find((r) => r.name === '數學'); assert.ok(big.every((r) => r.w > 150), '大島'); assert.equal(new Set(big.map((r) => r.x)).size, Math.ceil(HOME.length / 2), '兩排'); assert.ok(math.x >= 0 && math.x + math.w <= 390, `選中的看得到 ${math.x}`); if (shots) await page.screenshot({ path: `${shots}/島頁拉到頂.png` });
  assert.ok(await page.$$eval('.shore .isle', (all) => all.every((x) => !x.style.transform)), '變完沒有東西停在半路');
  await pull(page, 600, 480); await page.waitForTimeout(900); assert.equal(await y(), d); assert.deepEqual(await isles(page), low, '縮回一開始的樣子');
  await page.fill('#q', '地圖'); assert.ok(await page.locator('[data-found] .card').first().isVisible()); const q = await page.locator('#q').boundingBox(); assert.ok(q.y > 0 && q.y < 200, `搜尋時搜尋框還在 ${q.y}`); await page.click('[data-clear]'); await page.waitForTimeout(200); assert.equal(await y(), d, '清掉搜尋，還是一排小島');
});
for (const [size, o] of [['手機', PHONE], ['電腦大島', DESK]]) check(`島變大變小：搬的是照片，開始和結束都跟真的島對齊，變的時候不重排；變到一半點島，去的是點到的那一座（${size}）`, o, async ({ page, go }) => {
  if (size !== '手機') await page.addInitScript(() => localStorage.setItem('knowtopia.big', '1'));
  await go('/tag/math/'); await page.waitForSelector('.fleet', { state: 'attached' }); await page.waitForTimeout(200); const d = await page.evaluate(() => scrollY);
  // 手指按著（不會自己變完），捲到 y 的地方；回傳畫面上看得到的島、島名、小船
  const at = (y) => page.evaluate(async (to) => {
    dispatchEvent(new Event('touchstart')); scrollTo({ top: to, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 420));
    const fly = document.querySelector('.deck').classList.contains('sailing'), shift = to - scrollY;
    return { fly, shift, all: [...document.querySelectorAll(fly ? '.ship:not([hidden])' : '.shore .isle')].map((x) => [x.innerText.trim(), ...['canvas,.art', 'span', '.boat'].flatMap((s) => { const e = x.querySelector(s); if (!e || s !== 'span' && s !== 'canvas,.art') return []; const r = e.getBoundingClientRect(); return s === 'span' ? [r.left + r.width / 2, r.top, r.width] : [r.left + r.width / 2, r.width]; })]).filter((r) => r[1] > 0 && r[1] < innerWidth) };
  }, y);
  const same = (a, b, what) => { assert.ok(b.fly && !a.fly, `${what}：一動就換成照片`); assert.ok(a.all.length > 2); for (const [name, ...n] of a.all) { const to = b.all.find((r) => r[0] === name); assert.ok(to, `${what}：有${name}`); n.forEach((v, i) => assert.ok(Math.abs(v - to[i + 1]) < 10, `${what}：${name} 第 ${i} 個數字 ${v.toFixed(1)}，照片 ${to[i + 1].toFixed(1)}`)); } };
  assert.deepEqual(await page.$$eval('.ship', (all) => all.filter((x) => { const c = x.querySelector('canvas'); return !c.getContext('2d').getImageData(c.width / 2, c.height * 0.78, 1, 1).data[3]; }).map((x) => x.innerText)), [], '照片都拍到了，不是空白');
  const small = await at(d); same(small, await at(d - 1), '小島'); await at(d / 2); const near = await at(1); same(await at(0), near, '大島');
  const cdp = await page.context().newCDPSession(page); await cdp.send('Performance.enable'); const count = async () => (await cdp.send('Performance.getMetrics')).metrics.find((m) => m.name === 'LayoutCount').value;
  const run = async () => { await at(6); const was = await count(); await page.evaluate(async (top) => { for (let i = 1; i < 20; i++) { scrollTo({ top: 6 + (top - 12) * i / 20, behavior: 'instant' }); await new Promise(requestAnimationFrame); } }, d); return await count() - was; };
  await run(); await page.waitForLoadState('networkidle'); const n = await run(); assert.ok(n <= 2, `變的時候一直重排 ${n} 次`); // 第一次會順便載入下面的圖，不算
  await at(d * 0.4); const [x, y] = await page.evaluate(() => { const r = [...document.querySelectorAll('.ship')].find((s) => s.innerText.trim() === '算命').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 0.45]; });
  await page.mouse.click(x, y); await page.waitForURL('**/tag/fortune/');
});
check('圖沒載到，自己再拿一次：卡片的直圖、介紹頁的橫圖、島的照片；手機記住了「沒有」也拿得回來', { ...PHONE, expectErrors: true }, async ({ page, go }) => {
  await page.route((u) => (/\/shots\/.*\.webp$|\/isle-math-.*\.svg$/.test(u.pathname) && !u.search), (r) => r.fulfill({ status: 404, contentType: 'text/html', headers: { 'cache-control': 'public, max-age=31536000, immutable' }, body: '沒有' }));
  const all = () => page.evaluate(() => [...document.images].filter((x) => x.checkVisibility() && x.src.includes('/shots/') && x.complete).map((x) => [x.naturalWidth, x.currentSrc]));
  for (const p of ['/tag/math/', '/site/usanp/']) { await go(p); await page.waitForTimeout(900); const list = await all(); assert.ok(list.length > 0, p); for (const [w, src] of list) { assert.ok(w >= 240, `${p} ${src} ${w}`); assert.match(src, /\.webp\?/); } }
  await go('/tag/math/'); await page.waitForSelector('.fleet', { state: 'attached' });
});
check('首頁點一座大島：先縮成一排、移到中間，再換到那一頁，島的位置一模一樣；上一頁和「首頁」變回兩排大島', PHONE, async ({ page, go }) => {
  await go('/'); await page.waitForTimeout(700); const big = await isles(page), y = () => page.evaluate(() => scrollY); await page.evaluate(() => { addEventListener('pagehide', () => { sessionStorage.setItem('last', JSON.stringify([...document.querySelectorAll('.shore .isle')].map((x) => { const r = x.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width)]; }))); }); });
  await page.click('.isle:has-text("旅遊")'); await page.waitForURL('**/tag/travel/'); await page.waitForTimeout(900); // 等換頁動畫放完，動畫中滑鼠碰不到頁面
  const was = JSON.parse(await page.evaluate(() => sessionStorage.getItem('last'))), now = (await isles(page)).map((r) => [r.x, r.y, r.w]); assert.ok(was.every((a, i) => a.every((n, j) => Math.abs(n - now[i][j]) <= 2)), `換頁前 ${JSON.stringify(was[3])}，換頁後 ${JSON.stringify(now[3])}`);
  await page.click('.isle:has-text("算命")'); await page.waitForURL('**/tag/fortune/'); await page.waitForTimeout(900); assert.ok(await y() > 150, '換到隔壁的島還是一排小島');
  await page.click('header a[href="/"]'); await page.waitForURL(/\d\/$/); await page.waitForTimeout(300); assert.equal(await y(), 0); assert.deepEqual(await isles(page), big);
  await page.click('.isle:has-text("英文")'); await page.waitForURL('**/tag/english/'); await page.waitForTimeout(200); await page.goBack(); await page.waitForURL(/\d\/$/); await page.waitForTimeout(900); assert.deepEqual(await isles(page), big, '按上一頁也是兩排大島');
  await page.evaluate(() => scrollTo(0, 1500)); await page.waitForTimeout(200); await page.click('.card-link >> nth=8'); await page.waitForURL('**/site/**'); await page.goBack(); await page.waitForTimeout(500); assert.ok(await y() > 1000, '看完一個站回來，還在原本的地方');
});
for (const big of ['', '1']) check(`電腦換島：藏在兩邊的島，換頁時不會跑出來（${big ? '大島' : '小島'}）`, { viewport: { width: 1440, height: 800 } }, async ({ page, go, site }) => {
  // 有換頁名字的東西會被瀏覽器單獨拿出來畫，不管那一排的裁切。直接看它實際拿了哪些島出來、畫在哪裡：都要在那一排裡面（寬 1160，在正中間）
  await page.addInitScript((v) => { localStorage.setItem('knowtopia.big', v); addEventListener('pagereveal', ({ viewTransition: t }) => t?.ready.then(() => {
    const names = new Set(document.getAnimations().map((a) => /^::view-transition-(?:group|old|new)\((isle-.+|boat)\)$/.exec(a.effect.pseudoElement)?.[1]).filter(Boolean)), edge = (innerWidth - 1160) / 2;
    window.seen = [...names].map((n) => { const c = getComputedStyle(document.documentElement, `::view-transition-group(${n})`), x = new DOMMatrix(c.transform).e + parseFloat(c.width) / 2; return [n, Math.round(x), x > edge && x < innerWidth - edge]; });
  }, () => { window.seen = 'skip'; })); }, big);
  const seen = () => page.evaluate(() => window.seen), clean = (s, why) => { assert.ok(s, `${why}：沒有換頁動畫`); if (process.env.SEEN) console.log(why, JSON.stringify(s)); if (s !== 'skip') assert.deepEqual(s.filter(([, , ok]) => !ok), [], why); }; // skip：電腦太忙，瀏覽器自己取消了動畫
  const isle = (x) => page.locator(`.shore .isles [data-isle="${x}"]`).click(), there = async (u) => { await page.waitForURL(u); await page.waitForTimeout(800); };
  await go('/'); await page.waitForTimeout(500); await isle('science'); await there('**/tag/science/'); clean(await seen(), '首頁到科普');
  await isle('math'); await there('**/tag/math/'); clean(await seen(), '科普到數學');
  assert.ok(await page.evaluate(() => { const row = document.querySelector('.shore .many'), r = row.getBoundingClientRect(), b = row.querySelector('[aria-current]').getBoundingClientRect(); return Math.abs(b.left + b.width / 2 - r.left - r.width / 2) < 90; }), '數學在中間');
  await page.evaluate(() => document.querySelector('.shore .many').scrollTo({ left: 9999, behavior: 'instant' })); await page.waitForTimeout(200); await isle('reading'); await there('**/tag/reading/'); clean(await seen(), '選中的島滑到外面，再換島');
  await page.evaluate(() => document.querySelector('.shore .many').scrollTo({ left: 0, behavior: 'instant' })); await page.waitForTimeout(200); await page.locator('header a[href="/my/"]').first().click(); await there('**/my/'); clean(await seen(), '選中的島滑到外面，再去別頁');
  if (!big) return;
  // 大島縮成一排：縮好、還沒換頁的時候，排到外面的島已經看不到
  await go('/'); await page.waitForFunction((n) => document.querySelectorAll('.ship').length === n, HOME.length); // 島的照片有空才拍，電腦忙的時候要等
  await page.evaluate(() => addEventListener('pagehide', () => { sessionStorage.setItem('ships', JSON.stringify([...document.querySelectorAll('.ship')].filter((x) => !x.hidden).map((x) => { const m = new DOMMatrix(x.style.transform); return [x.innerText || x.textContent, parseFloat(x.style.left) + m.e + parseFloat(x.style.width) * m.a / 2, +(x.style.opacity || 1)]; }))); }));
  await isle('science'); await there('**/tag/science/'); const ships = JSON.parse(await page.evaluate(() => sessionStorage.getItem('ships'))), out = ships.filter(([, x]) => x < 140 || x > 1300);
  assert.equal(ships.length, HOME.length); assert.ok(out.length > 3, '有島排到外面'); assert.ok(out.every(([, , o]) => o < 0.02), `外面的島要看不到 ${JSON.stringify(out)}`);
  assert.ok(ships.filter(([, x]) => x > 240 && x < 1200).every(([, , o]) => o === 1), `排在裡面的島都看得到 ${JSON.stringify(ships)}`);
});
check('不要動畫、選小島的人：島不會變大變小，也沒有多一段空白', { ...PHONE, ...CALM }, async ({ page, go }) => {
  await go('/tag/math/'); assert.deepEqual(await page.evaluate(() => [scrollY, document.documentElement.classList.contains('tidal')]), [0, false]); await go('/'); await page.click('.isle:has-text("英文")'); await page.waitForURL('**/tag/english/');
  await page.emulateMedia({ reducedMotion: 'no-preference' }); await page.evaluate(() => localStorage.setItem('knowtopia.big', '')); await go('/tag/math/'); assert.deepEqual(await page.evaluate(() => [scrollY, document.documentElement.classList.contains('tidal')]), [0, false]);
});
check('「全部的島」拿掉了：舊網址轉到首頁', DESK, async ({ page, go }) => { await go('/isles/'); assert.equal(new URL(page.url()).pathname, '/'); assert.equal(await page.locator('text=全部的島').count(), 0); await go('/tag/math/'); assert.equal(await page.locator('text=看全部').count(), 0); });
check('大島和手機不出現左右箭頭', DESK, async ({ page, go }) => {
  await page.addInitScript(() => localStorage.setItem('knowtopia.big', '1')); await go('/');
  assert.equal(await page.locator('[data-slide]:visible').count(), 0);
  await page.evaluate(() => localStorage.setItem('knowtopia.big', '')); await page.setViewportSize({ width: 390, height: 800 }); await go('/');
  assert.equal(await page.locator('[data-slide]:visible').count(), 0);
});
for (const [size, o] of [['手機', PHONE], ['電腦', DESK]]) check(`${size}：介紹頁有四張圖，按小圖或滑大圖都會換，小圖跟著亮`, o, async ({ page, go }) => {
  await go('/site/3dwiki/'); assert.equal(await page.locator('.stage img').count(), 4);
  const now = () => page.evaluate(() => { const s = document.querySelector('.stage'), row = document.querySelector('.thumbs'), r = row.getBoundingClientRect(), on = [...row.children].findIndex((x) => x.getAttribute('aria-pressed') === 'true'), b = row.children[on].getBoundingClientRect(); return { big: Math.round(s.scrollLeft / s.clientWidth * 100) / 100, on, lit: row.querySelectorAll('[aria-pressed=true]').length, seen: b.left >= r.left - 1 && b.right <= r.right + 1 }; });
  const is = async (n, why) => { for (let i = 0; i < 40; i++) { const x = await now(); if (x.big === n && x.on === n) break; await page.waitForTimeout(50); } assert.deepEqual(await now(), { big: n, on: n, lit: 1, seen: true }, why); };
  await is(0, '一開始是封面'); await page.waitForFunction(() => [...document.querySelectorAll('.stage img')].every((x) => x.complete && x.naturalWidth === 960));
  await page.locator('.thumbs button').nth(2).click(); await is(2, '按第 3 張小圖'); await page.locator('.thumbs button').nth(3).click(); await is(3, '按第 4 張小圖');
  await page.evaluate(() => { const s = document.querySelector('.stage'); s.dispatchEvent(new PointerEvent('pointerdown')); s.scrollTo({ left: s.clientWidth, behavior: 'instant' }); }); await is(1, '滑大圖，小圖跟著換');
  if (size === '手機') { assert.ok(await page.evaluate(() => { const r = document.querySelector('.thumbs'); return r.scrollWidth > r.clientWidth + 40; }), '小圖一排放不下，可以左右滑'); }
  await page.setViewportSize({ width: o.viewport.width - 60, height: 700 }); await is(1, '換方向以後還是同一張');
});
check('介紹頁的四張圖：JS 沒開也能滑大圖，不出現按不動的小圖', { ...PHONE, javaScriptEnabled: false }, async ({ page, go }) => {
  await go('/site/3dwiki/'); assert.equal(await page.locator('.thumbs').isVisible(), false); const b = await page.locator('.stage').boundingBox(), alts = await page.locator('.stage img').evaluateAll((a) => a.map((x) => x.alt)).catch(() => null); assert.ok(Math.abs(b.width / b.height - 1.6) < 0.02, JSON.stringify(b)); if (alts) assert.equal(new Set(alts).size, 4);
});
check('「打開」直接到作者的網站，每個站一頁只記一次', DESK, async ({ page, context, go, events }) => {
  await context.route(/^https:\/\/(knowtopia|vowel)/, (r) => r.fulfill({ body: 'ok' }));
  const open = async (sel) => { const [tab] = await Promise.all([context.waitForEvent('page'), page.click(sel)]); const u = tab.url(); await tab.close(); return u; };
  await go('/');
  assert.equal(await open('.card [data-out=usanp]'), 'https://knowtopia.csiesheep.com/usanp/');
  assert.equal(new URL(page.url()).pathname, '/', '自己這一頁還在');
  await open('.card [data-out=usanp]');
  await page.fill('#q', '筆順');
  assert.equal(await open('.card:visible [data-out=stroke-dino]'), live.find((s) => s.id === 'stroke-dino').url);
  assert.equal(await page.inputValue('#q'), '筆順', '回來時搜尋還在');
  await page.click('.card:visible [data-out=stroke-dino]', { button: 'right' });
  await go('/site/usanp/'); await open('.next [data-out=fortune]');
  await page.evaluate(() => localStorage.setItem('knowtopia.saved', '["3dwiki"]')); await go('/my/#marks'); await open('.saved [data-out="3dwiki"]');
  assert.deepEqual((await events()).filter((e) => e.t === 'out').map((e) => e.k), ['usanp', 'stroke-dino', 'fortune', '3dwiki']);
});
check('書籤：卡片上加，重新整理還在，介紹頁和首頁一致', PHONE, async ({ page, go, text, events }) => {
  await go('/');
  await page.click('.card [data-save=usanp]');
  assert.equal(page.url().split('/').at(-1), '', '按書籤不會跑進介紹頁');
  assert.equal(await page.getAttribute('[data-save=usanp]', 'aria-label'), '移除書籤：走進美國國家公園');
  assert.equal(await text('[data-saved-count]'), '1');
  await page.waitForTimeout(700); await page.reload();
  assert.equal(await page.getAttribute('[data-save=usanp]', 'aria-pressed'), 'true');
  await go('/site/usanp/');
  assert.equal(await text('[data-save=usanp]'), '已收藏');
  await page.click('[data-save=usanp]');
  assert.equal(await text('[data-save=usanp]'), '書籤');
  assert.deepEqual((await events()).map((e) => e.t), ['visit', 'save', 'view'], '移除不算、一天只算一次進站');
});
check('瀏覽器不給存資料時照樣能用', { ...PHONE }, async ({ page, go, text }) => {
  await page.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('no', 'SecurityError'); } }); Object.defineProperty(window, 'sessionStorage', { get() { throw new DOMException('no', 'SecurityError'); } }); });
  await go('/');
  await page.click('[data-save=fortune]');
  assert.equal(await text('[data-saved-count]'), '1');
  await page.waitForTimeout(700);
  await go('/my/#marks');
  await page.waitForSelector('.saved li');
  assert.match(await text('.saved'), /四家合參/); // 從 cookie 的備份來的
});
check('介紹頁：打開、分享、回報', DESK, async ({ page, context, go, text, site, events }) => {
  await context.route('https://knowtopia.csiesheep.com/**', (r) => r.fulfill({ body: 'ok' }));
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await go('/site/usanp/');
  const [tab] = await Promise.all([context.waitForEvent('page'), page.click('.go [data-out]')]);
  assert.equal(tab.url(), 'https://knowtopia.csiesheep.com/usanp/'); await tab.close();
  const [tab2] = await Promise.all([context.waitForEvent('page'), page.click('.go [data-out]')]); await tab2.close();
  assert.deepEqual((await events()).map((e) => [e.t, e.k]), [['visit', 'site:usanp'], ['view', 'usanp'], ['out', 'usanp']]);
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
const TALKER = JSON.stringify({ pets: [{ k: 'panda', n: '', f: 6, t: 0, h: '', d: ['2026-12-01', '2026-12-10'] }], got: {}, have: {}, gifts: [], fish: 0 });
for (const [size, o] of [['手機', PHONE], ['電腦', DESK]]) check(`留言（${size}）：寫了馬上看得到，別人可以檢舉，自己可以刪掉`, { ...o, expectErrors: true }, async ({ page, go, text, site }) => {
  await page.addInitScript((v) => localStorage.setItem('knowtopia.play', v), TALKER);
  await go('/site/usanp/');
  assert.deepEqual(await page.locator('.three>*').allInnerTexts(), ['留言', '分享', '回報']);
  await page.waitForFunction(() => /還沒有人留言/.test(document.querySelector('[data-says-none]').textContent));
  const write = async (words) => { await page.click('[data-write-open]'); await page.waitForSelector('[data-write]', { state: 'visible' }); await page.fill('#ct', words); await page.click('[data-write] [type=submit]'); };
  await write('加我 line');
  await page.waitForFunction(() => /不能放網址、電話/.test(document.querySelector('[data-write-said]').textContent));
  assert.equal(await page.inputValue('#ct'), '加我 line', '字還在'); assert.equal(await page.evaluate(() => document.activeElement.id), 'ct');
  assert.match(await page.locator('[data-me] img').getAttribute('src'), /panda-big\.svg$/);
  site.state.down = true; await page.fill('#ct', '<img src=x onerror=alert(1)> 好玩'); await page.click('[data-write] [type=submit]');
  await page.waitForFunction(() => /送不出去，字還在/.test(document.querySelector('[data-write-said]').textContent));
  site.state.down = false; await page.click('[data-write] [type=submit]');
  await page.waitForSelector('[data-write]', { state: 'hidden' }); assert.match(await text('[data-says-said]'), /貼出來了/);
  assert.match(await text('.says li'), /<img src=x onerror=alert\(1\)> 好玩[^]*你・今天[^]*刪掉/); assert.equal(await page.locator('.says li p img').count(), 0, '文字不會變成 HTML');
  assert.equal(await page.locator('.three>*').first().innerText(), '留言 1');
  await write('再一則'); await page.waitForFunction(() => /今天在這裡留過了/.test(document.querySelector('[data-write-said]').textContent)); await page.click('[data-write] [data-close]');
  // 另一個人：看得到，檢舉就不見
  const other = await page.context().browser().newContext(o), b = await other.newPage(); await b.goto(site.url + '/site/usanp/'); await b.waitForSelector('.says li');
  assert.match(await b.locator('.says li').innerText(), /訪客・今天/);
  await b.locator('.says button').click(); assert.match(await b.locator('[data-act]').innerText(), /檢舉這則留言？[^]*先收起來/); await b.click('[data-act] [data-close]'); assert.equal(await b.locator('.says li').count(), 1);
  await b.locator('.says button').click(); await b.click('[data-act-yes]'); await b.waitForSelector('[data-act]', { state: 'hidden' });
  assert.equal(await b.locator('.says li').count(), 0); await b.reload(); await b.waitForFunction(() => /還沒有人留言/.test(document.querySelector('[data-says-none]').textContent)); await other.close();
  // 寫的人看得到發生什麼事，也刪得掉
  await page.reload(); await page.waitForSelector('.says .wait'); assert.match(await text('.says li'), /有人檢舉，站長看過再決定/);
  await page.locator('.says button').click(); assert.match(await text('[data-act]'), /刪掉這則留言？/); await page.click('[data-act-yes]'); await page.waitForSelector('[data-act]', { state: 'hidden' });
  assert.deepEqual([await page.locator('.says li').count(), site.db.rows('SELECT text, state FROM comments')[0].state], [0, 'gone']);
});
check('留言很多：先看 5 則，再按才看更多；很長的字不會撐破畫面', PHONE, async ({ page, go, site }) => {
  for (let i = 0; i < 28; i++) site.db.rows("INSERT INTO comments (id,u,site,pet,text,created_at) VALUES (?,?,'usanp',?,?,?)", 'c' + i, 'u' + i, i % 2 ? 'cat-baby' : 'egg', i === 27 ? 'W'.repeat(100) : '第 ' + i + ' 則', Date.now() - (30 - i) * DAY);
  await go('/site/usanp/'); await page.waitForSelector('.says li');
  assert.deepEqual([await page.locator('.says li').count(), await page.locator('.three>*').first().innerText(), await page.locator('[data-says-more]').innerText()], [5, '留言 28', '再看 20 則']);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
  await page.click('[data-says-more]'); assert.equal(await page.locator('.says li').count(), 25); assert.ok(await page.evaluate(() => document.activeElement.closest('.says li')), '鍵盤的位置留在清單裡');
  await page.click('[data-says-more]'); assert.equal(await page.locator('.says li').count(), 28); assert.ok(!(await page.locator('[data-says-more]').isVisible()));
  await page.setViewportSize({ width: 320, height: 700 }); await page.evaluate(() => { document.querySelector('[data-says-count]').textContent = ' 99+'; });
  assert.ok(await page.evaluate(() => [...document.querySelectorAll('.three>*')].every((b) => b.scrollWidth <= b.clientWidth)), '最窄的手機，三個按鈕也放得下');
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await page.click('.three a'); await page.waitForFunction(() => Math.abs(document.querySelector('#comments').getBoundingClientRect().top) < 120);
});
check('匯出匯入在設定：存成檔案，在另一台匯入，得到同一份', DESK, async ({ page, go, site, text }) => {
  await go('/my/#settings');
  assert.ok(await page.locator('[data-file]').isDisabled());
  await page.evaluate(() => localStorage.setItem('knowtopia.saved', JSON.stringify(['little-poet', 'usanp', 'vowel-forest'])));
  await go('/my/'); await page.click('[data-tabs] >> text=書籤'); await page.click('text=到設定匯出、匯入'); // 從書籤頁過來
  assert.ok(!(await page.locator('[data-file]').isVisible()), '按了才展開'); await page.click('[data-open=out]');
  const [down] = await Promise.all([page.waitForEvent('download'), page.click('[data-file]')]);
  assert.equal(down.suggestedFilename(), 'knowtopia-bookmarks.html');
  const file = await down.path(), other = await browser.newContext(), p2 = await other.newPage();
  await p2.goto(site.url + '/my/#settings'); await p2.click('[data-open=in]');
  await p2.setInputFiles('[data-pick]', { name: 'x.html', mimeType: 'text/html', buffer: readFileSync(file) });
  await p2.waitForSelector('[data-done]:visible');
  assert.equal(await p2.locator('[data-added]').innerText(), '加進 3 個站');
  await p2.click('[data-ok]'); await p2.waitForSelector('#marks .saved h2');
  assert.deepEqual(await p2.locator('#marks .saved h2').allInnerTexts(), ['小詩人唐詩樂園', '走進美國國家公園', '母音森林']); assert.match(await p2.locator('#marks .saved').innerText(), /剛加進來/);
  await p2.click('[data-tabs] >> text=設定');
  await p2.setInputFiles('[data-pick]', { name: 'x.html', mimeType: 'text/html', buffer: readFileSync(file) }); // 同一個檔案再選一次
  await p2.waitForSelector('[data-done]:visible');
  assert.equal(await p2.locator('[data-added]').innerText(), '沒有新的站');
  await other.close();
});
check('匯出匯入在設定：貼代碼、說明結果、復原', PHONE, async ({ page, go, text }) => {
  await go('/my/#settings');
  await page.evaluate(() => localStorage.setItem('knowtopia.saved', '["usanp"]')); await page.reload();
  await page.click('[data-open=in]'); await page.fill('#code', 'KT1:usanp,fortune,3dwiki,nope'); await page.keyboard.press('Enter');
  assert.equal(await text('[data-added]'), '加進 2 個站');
  assert.match(await text('[data-detail]'), /1 個原本就有[^]*1 個這裡沒有收錄/);
  assert.equal((await saved(page, 'saved')).length, 3);
  await page.click('[data-undo]');
  assert.deepEqual(await saved(page, 'saved'), ['usanp']);
});
check('匯出匯入在設定：壞檔案、太大的檔案不會動到原本的', DESK, async ({ page, go, text }) => {
  await go('/my/#settings');
  await page.evaluate(() => localStorage.setItem('knowtopia.saved', '["usanp"]')); await page.reload();
  await page.setInputFiles('[data-pick]', { name: 'x.html', mimeType: 'text/html', buffer: Buffer.from('<html>hi</html>') });
  await page.waitForFunction(() => /看不懂/.test(document.querySelector('[data-import-said]').textContent));
  await page.setInputFiles('[data-pick]', { name: 'x.html', mimeType: 'text/html', buffer: Buffer.alloc(2 * 1024 * 1024 + 1, 'a') });
  await page.waitForFunction(() => /2 MB/.test(document.querySelector('[data-import-said]').textContent));
  assert.deepEqual(await saved(page, 'saved'), ['usanp']);
});
check('書籤頁：移除後可以復原到原來的位置，不蓋掉別頁加的', PHONE, async ({ page, go, text }) => {
  await go('/my/#marks');
  await page.evaluate(() => localStorage.setItem('knowtopia.saved', '["usanp","fortune","3dwiki"]')); await page.reload();
  await page.click('[data-drop=fortune]');
  assert.deepEqual(await page.locator('.saved h2').allInnerTexts(), ['走進美國國家公園', '知識百科']);
  assert.match(await text('[data-undo-bar]'), /已移除「四家合參」/);
  assert.equal(await page.evaluate(() => document.activeElement.dataset.drop), '3dwiki', '鍵盤停在下一個');
  await page.evaluate(() => localStorage.setItem('knowtopia.saved', '["usanp","3dwiki","little-poet"]')); // 別的分頁剛加了一個
  await page.click('[data-undo-drop]');
  assert.equal(await page.evaluate(() => localStorage.getItem('knowtopia.saved')), '["usanp","fortune","3dwiki","little-poet"]');
  assert.ok(!(await page.locator('[data-undo-bar]').isVisible()));
  for (const id of ['usanp', 'fortune', '3dwiki', 'little-poet']) await page.click(`[data-drop="${id}"]`);
  assert.match(await text('[data-empty]'), /還沒有書籤/);
  await page.click('[data-undo-drop]');
  assert.deepEqual(await page.locator('.saved h2').allInnerTexts(), ['小詩人唐詩樂園']);
});
check('書籤頁：看完別的站回來，位置還在；移除的訊息報讀得到', DESK, async ({ page, go, text }) => {
  await go('/my/#marks');
  await page.evaluate(() => localStorage.setItem('knowtopia.saved', '["usanp","fortune","3dwiki"]')); await page.reload();
  const back = () => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await page.focus('[data-out=fortune]'); await back();
  assert.equal(await page.evaluate(() => document.activeElement.dataset.out), 'fortune', '鍵盤停在原來的站');
  await page.evaluate(() => localStorage.setItem('knowtopia.saved', '["usanp","fortune"]')); await back();
  assert.equal(await page.locator('.saved h2').count(), 2, '別的分頁改過的話，回來要看到新的');
  const said = page.locator('[data-undo-said][role=status]');
  assert.equal(await said.evaluate((el) => !!el.closest('[hidden]')), false, '先在畫面上，之後放字才會唸');
  await page.click('[data-drop=usanp]');
  assert.match(await said.innerText(), /已移除「走進美國國家公園」.*復原/);
});
check('第一次來、網路又慢，馬上點也只算一個人', DESK, async ({ page, context, go, site }) => {
  await context.route(/^https:/, (r) => r.fulfill({ body: 'ok' }));
  await go('/site/usanp/'); await page.waitForTimeout(450); // 第一批已經送出，還沒有回應
  const [tab] = await Promise.all([context.waitForEvent('page'), page.click('.intro [data-out=usanp]')]); await tab.close();
  await page.waitForTimeout(1900);
  const rows = site.db.rows('SELECT u, t FROM events');
  assert.deepEqual(rows.map((r) => r.t).sort(), ['out', 'view', 'visit']);
  assert.equal(new Set(rows.map((r) => r.u)).size, 1);
}, () => serve({ worker: { fetch: async (...a) => { const r = await worker.fetch(...a); await new Promise((ok) => setTimeout(ok, 700)); return r; } } }));
check('在 Threads 裡：有提醒，剪貼簿被擋時代碼已選好', { ...PHONE, userAgent: PHONE.userAgent + ' Barcelona 350.0' }, async ({ page, go, text, events }) => {
  await page.addInitScript(() => { Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('no')) } }); });
  await go('/my/#marks');
  await page.evaluate(() => localStorage.setItem('knowtopia.saved', '["usanp","fortune"]')); await page.reload();
  assert.match(await text('[data-inapp]'), /Threads[^]*設定/);
  await page.click('[data-tabs] >> text=設定'); await page.click('[data-open=out]'); await page.click('[data-copy]');
  await page.waitForFunction(() => /已經選好/.test(document.querySelector('[data-exported]').textContent));
  assert.equal(await page.evaluate(() => { const c = document.querySelector('[data-code]'); return c.value.slice(c.selectionStart, c.selectionEnd); }), 'KT1:usanp,fortune');
  assert.equal((await events(1))[0].ref, 'threads');
});
for (const [from, want] of [['https://www.bing.com/', 'bing'], ['https://tw.search.yahoo.com/', 'yahoo'], ['https://www.google.com.tw/', 'google'], ['https://notbing.com/', 'other']]) check(`從 ${from} 來的記成 ${want}`, PHONE, async ({ page, site, events }) => {
  await page.goto(site.url + '/tag/zhuyin/', { referer: from }); assert.equal((await events(1))[0].ref, want);
});
check('資料被瀏覽器清掉會補回來，自己刪光的不補', PHONE, async ({ page, go }) => {
  await go('/'); await page.click('[data-save=usanp]'); await page.waitForTimeout(700);
  await page.evaluate(() => localStorage.clear());
  await go('/my/#marks'); await page.waitForSelector('.saved li');
  await page.click('.saved [data-drop]'); await page.waitForTimeout(700);
  await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(400);
  assert.equal(await page.locator('.saved li').count(), 0);
});
const raw = (page) => page.evaluate(() => localStorage.getItem('knowtopia.saved'));
const kept = async (context) => (await context.cookies()).find((c) => c.name === 'kt_saved')?.value;
check('書籤：頁面手上是舊的清單時，不會蓋掉別頁加的', PHONE, async ({ page, go, text }) => {
  await go('/'); await page.waitForTimeout(200);
  // 在同一頁直接改 localStorage，不會有 storage 事件，跟 Safari 按上一頁回來時一樣。future 是這一頁還不認得的新站
  await page.evaluate(() => localStorage.setItem('knowtopia.saved', '["usanp","future"]'));
  await page.click('[data-save=fortune]');
  assert.equal(await raw(page), '["usanp","future","fortune"]');
  assert.equal(await text('[data-saved-count]'), '2');
  await page.evaluate(() => { localStorage.setItem('knowtopia.saved', '["3dwiki"]'); dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })); });
  assert.equal(await page.getAttribute('[data-save="3dwiki"]', 'aria-pressed'), 'true', '回來時畫面跟著更新');
  assert.equal(await page.getAttribute('[data-save=fortune]', 'aria-pressed'), 'false');
});
for (const [how, first] of [['備份回得很慢，人先走了', (r) => new Promise((ok) => setTimeout(ok, 1200)).then(() => r.continue()).catch(() => {})], ['第一次沒問到備份', (r) => r.abort()]]) {
  check(`書籤被瀏覽器清掉後：${how}，原本的不會不見`, { ...PHONE, expectErrors: true }, async ({ page, context, go }) => {
    await go('/'); for (const id of ['usanp', '3dwiki']) await page.click(`[data-save="${id}"]`); await page.waitForTimeout(500);
    await page.evaluate(() => localStorage.clear());
    let n = 0; await page.route('**/api/saved', (r) => (r.request().method() === 'GET' && !n++ ? first(r) : r.continue()));
    await go('/'); await page.click('[data-save=fortune]'); await page.waitForTimeout(500);
    assert.equal(await kept(context), 'usanp.3dwiki', '還沒問到之前不可以蓋掉備份');
    await go('/site/usanp/'); await page.waitForTimeout(900);
    assert.equal(await raw(page), '["usanp","3dwiki","fortune"]');
    assert.equal(await kept(context), 'usanp.3dwiki.fortune');
  });
}
check('書籤的備份：按完馬上離開也有存到，刪光也是', PHONE, async ({ page, context, go }) => {
  await go('/site/usanp/'); await page.waitForTimeout(300);
  await page.click('[data-save=usanp]'); await go('/my/#marks'); await page.waitForTimeout(500);
  assert.equal(await kept(context), 'usanp');
  await page.click('.saved [data-drop]'); await go('/'); await page.waitForTimeout(500);
  assert.equal(await kept(context), undefined);
});
check('推薦：送出後看得到狀態，重新整理還在', PHONE, async ({ page, go, text, site }) => {
  await go('/'); await page.click('.ask >> text=推薦一個站'); await page.waitForURL('**/my/#recommend');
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
  await go('/recommend/'); assert.ok(page.url().endsWith('/my/#recommend'), '舊的網址會轉過來');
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
check('Google Analytics：送造訪、打開了哪個站；留 utm，不送搜尋的字；自己測試時什麼都不送', DESK, async ({ page, context, site }) => {
  const live = 'https://knowtopia.csiesheep.com', asked = [];
  await context.route(/googletagmanager|google-analytics/, (r) => { asked.push(r.request().url()); return r.fulfill({ contentType: 'text/javascript', body: '' }); });
  await context.route(live + '/**', async (r) => { const u = new URL(r.request().url()); if (r.request().method() !== 'GET') return r.fulfill({ status: 204 }); const got = await fetch(site.url + u.pathname + u.search); return r.fulfill({ status: got.status, contentType: got.headers.get('content-type') || '', body: Buffer.from(await got.arrayBuffer()) }); });
  await context.route(/chatgpt\.site/, (r) => r.fulfill({ body: 'ok' }));
  const layer = () => page.evaluate(() => (window.dataLayer || []).map((x) => JSON.stringify([...x])));
  await page.goto(live + '/site/stroke-dino/?utm_source=threads&q=小明'); await page.waitForFunction(() => document.querySelector('script[src*=gtag]'));
  const at = JSON.parse((await layer()).find((x) => x.startsWith('["config"')))[2]; assert.equal(at.page_location, live + '/site/stroke-dino/?utm_source=threads'); assert.equal(at.allow_google_signals, false);
  assert.match(asked[0], /id=G-Q4VS3P3T58/);
  await Promise.all([context.waitForEvent('page'), page.click('.chip >> text=第 2 課')]);
  assert.deepEqual((await layer()).filter((x) => x.startsWith('["event"')), ['["event","open_site",{"site":"stroke-dino"}]']);
  await page.goto(live + '/?internal=1'); await page.waitForTimeout(300); assert.deepEqual(await layer(), []);
});
check('記下從哪一頁、哪篇貼文進來；記號會從網址拿掉；照顧小動物、佈置島一天各記一次', DESK, async ({ page, go, events }) => {
  await go('/tag/english/?src=Threads-1228&x=1#main');
  assert.equal(await page.evaluate(() => location.pathname + location.search + location.hash), '/tag/english/?x=1#main');
  const kinds = async () => (await events()).map((e) => [e.t, e.k]);
  await page.waitForTimeout(600); assert.deepEqual(await kinds(), [['visit', 'tag:english'], ['src', 'threads-1228']]);
  await go('/?src=threads-1228'); await go('/?src=<b>'); await page.waitForTimeout(600);
  assert.equal((await kinds()).length, 2, '同一篇一天記一次，亂寫的不記');
  await page.evaluate((s) => localStorage.setItem('knowtopia.play', s), JSON.stringify(FULL));
  await go('/my/#home'); await tap(page, '[data-pal]'); await tap(page, '[data-pal]');
  await page.click('[data-fix]'); await page.click('[data-ground=snow]'); await page.click('[data-ground=sand]'); await page.waitForTimeout(600);
  assert.deepEqual((await kinds()).slice(2), [['mine', 'open'], ['home', 'p:fox+p:owl+s:big+t:pavilion+t:bus+t:castle+t:pond+t:cat'], ['mine', 'pet'], ['mine', 'decor']]);
  await tap(page, '[data-thing=pond]'); await page.click('[data-stow]'); await page.waitForTimeout(2600); assert.match((await kinds()).at(-1)[1], /^p:fox\+p:owl\+s:big\+t:pavilion\+t:bus\+t:castle\+t:cat$/, '佈置完停下來才記，沒有名字');
  assert.equal((await kinds()).length, 7); await page.reload(); await page.waitForTimeout(600); assert.equal((await kinds()).length, 7, '沒變就不再記');
});
check('自己測試時不記統計', DESK, async ({ page, go, events }) => {
  await go('/?internal=1'); await page.click('[data-save=usanp]'); await go('/site/fortune/');
  assert.deepEqual(await events(), []);
});
check('海一直動，選中的島才有自己的動畫；捲走就停；要求少動畫的人看不到', DESK, async ({ page, go }) => {
  const names = () => page.evaluate(() => [...new Set(document.getAnimations().filter((a) => a.playState !== 'finished').map((a) => a.animationName).filter(Boolean))].sort());
  const once = ['rise', 'leap', 'pop'], always = ['breaker', 'cruise', 'glint', 'heave', 'ring', 'rock', 'roll', 'splash', 'surf', 'swell', 'tide', 'wash'];
  await go('/');
  const loops = await page.evaluate(() => document.getAnimations().map((a) => [a.animationName, a.effect.getComputedTiming().iterations]));
  for (const [name, times] of loops) assert.equal(times, once.includes(name) ? 1 : Infinity, name);
  await page.waitForTimeout(1200);
  assert.deepEqual(await names(), always, '沒選島的時候只有海、小船和浮動');
  await page.click('.card [data-save=usanp]'); assert.ok((await names()).includes('pop'), '收藏時跳一下');
  await page.fill('#q', '地圖'); await page.waitForTimeout(600); await page.click('[data-clear]');
  assert.deepEqual((await names()).filter((n) => once.includes(n)), [], '清掉搜尋，不會重來');
  await page.hover('.isle:has-text("科普")'); assert.ok((await names()).includes('orbit'), '滑鼠移上去也會動');
  await page.evaluate(() => scrollTo(0, 2000)); await page.waitForFunction(() => document.querySelector('.away') && document.getAnimations().every((a) => a.playState !== 'running'));
  await go('/tag/english/'); await page.mouse.move(5, 700);
  const parts = await page.evaluate(() => document.getAnimations().filter((a) => ['hop', 'fly', 'ring', 'splash'].includes(a.animationName)).map((a) => !!a.effect.target.closest('[aria-current]')));
  assert.ok(parts.length >= 5 && parts.every(Boolean), '只有選中的島在動');
  const wide = await page.locator('.isle .art').evaluateAll((all) => all.map((x) => x.clientWidth));
  assert.ok(new Set(wide).size === 1, `選中的島一樣大 ${wide}`);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await go('/'); await page.evaluate((s) => { localStorage.setItem('knowtopia.play', s); localStorage.setItem('knowtopia.cheered', '{"fox":"captain","owl":"big"}'); }, JSON.stringify(FULL));
  for (const p of ['/', '/tag/english/', '/my/']) {
    await go(p); if (p !== '/my/') await page.hover('.isle:has-text("科普")');
    assert.deepEqual(await names(), [], p);
  }
  await go('/'); await page.click('.card [data-save=fortune]'); assert.deepEqual(await names(), [], '要求少動畫的人，收藏時也不跳');
});
check('浪打到島：每座島的浪、水花、水波和島的起伏是同一個時間；圖都載得到；不會把畫面撐寬', { ...PHONE, viewport: { width: 320, height: 640 } }, async ({ page, go }) => {
  for (const [p, sel, ground] of [['/', '.isle', '.art'], ['/my/', '[data-field]', '']]) {
    await go(p); await page.waitForTimeout(300);
    const all = await page.locator(sel).evaluateAll((isles, ground) => isles.map((x) => ({ n: x.querySelectorAll(':scope>.shoal').length, ok: [...x.querySelectorAll('.shoal')].every((i) => i.alt === '' && i.naturalWidth), at: [...new Set([...x.querySelectorAll(`:scope>.shoal${ground && ',:scope>' + ground}`)].map((i) => { const c = getComputedStyle(i); return c.animationDelay.split(',')[0] + ' ' + c.animationDuration.split(',')[0]; }))] })), ground);
    assert.ok(all.length, p); for (const x of all) { assert.equal(x.n, 4, p); assert.ok(x.ok, p + ' 浪的圖'); assert.equal(x.at.length, 1, `${p} ${x.at}`); }
    if (p === '/') assert.ok(new Set(all.map((x) => x.at[0])).size === 5, '左邊的島先被打到');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), p + ' 太寬');
  }
});
for (const [size, o] of [['手機', PHONE], ['電腦大島', DESK]]) check(`浪一直貼在島邊，不會跑到別的地方（${size}）：首頁、島的頁面、放大之後`, o, async ({ page, go }) => {
  if (size !== '手機') await page.addInitScript(() => localStorage.setItem('knowtopia.big', '1'));
  const far = () => page.evaluate(() => [...document.querySelectorAll('.shore .isle')].flatMap((i) => { const a = i.querySelector('.art').getBoundingClientRect(); return [...i.querySelectorAll('.shoal')].filter((x) => x.offsetParent).map((x) => { const r = x.getBoundingClientRect(); return [i.innerText.trim(), x.className, Math.round(((r.top + r.bottom) / 2 - a.top) / a.height * 100)]; }); }).filter(([, , at]) => at < 45 || at > 100));
  for (const p of ['/', '/tag/math/', '/tag/math/ 放大']) {
    await go(p.split(' ')[0]); await page.waitForTimeout(300); if (p.includes('放大')) { await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await page.waitForTimeout(600); }
    for (let i = 0; i < 5; i++) { assert.deepEqual(await far(), [], p); await page.waitForTimeout(260); }
  }
});
check('挑蛋：先看孵出來是誰、左右換著看；還沒孵的可以換一顆；孵出來的再挑一顆也不會不見', { ...PHONE, ...CALM }, async ({ page, context, go, text }) => {
  await sunny(page); await offline(context); await go('/my/'); assert.ok(!(await page.locator('[data-panel]').isVisible()));
  await tap(page, '[data-egg=unicorn]'); assert.equal(await text('[data-peek-name]'), '獨角獸'); assert.equal(await page.getAttribute('[data-peek-art]', 'data-art'), 'unicorn-big'); await page.waitForSelector('[data-peek-art] svg .eye', { state: 'attached' }); assert.deepEqual(await page.locator('[data-peek-grows] small').allInnerTexts(), ['蛋', '孵出來', '長大', '驚喜']); assert.doesNotMatch(await text('[data-peek]'), /船長/, '最後的樣子先不說');
  await page.click('[data-peek] >> text=先不要'); assert.equal(await page.locator('.field [data-egg]').count(), 13, '看看而已');
  await tap(page, '[data-egg=alien]'); await page.click('[data-peek-go="1"]'); assert.equal(await text('[data-peek-name]'), '海龜', '看完最後一顆，回到第一顆'); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft'); assert.equal(await text('[data-peek-name]'), '機器人');
  await page.click('[data-peek-ok]'); assert.match(await text('[data-pet-state]'), /機器人就會孵出來/); assert.deepEqual((await saved(page, 'play')).pets.map((x) => x.k), ['robot']);
  assert.equal(await text('[data-nest]'), '換一顆蛋'); await page.click('[data-nest]'); assert.equal(await page.locator('.shelf [data-egg]').count(), 13); assert.doesNotMatch(await text('[data-shelf]'), /false|undefined/); assert.match(await text('.shelf [aria-pressed=true]'), /機器人[^]*現在這顆/);
  await page.click('.shelf [data-egg=robot]'); assert.ok(await page.locator('[data-peek-ok]').isDisabled()); await page.keyboard.press('Escape');
  await adopt(page, 'dino'); assert.deepEqual((await saved(page, 'play')).pets.map((x) => x.k), ['dino'], '換掉了，不是多一顆'); assert.equal(await page.locator('.pal').count(), 1); assert.ok(!(await page.locator('[data-tray]').isVisible()));
  await go('/'); await visit(page, context, '.card [data-out=usanp]', 2); await go('/my/'); await page.waitForSelector('[data-ask][open]'); await page.fill('#newname', '小龍'); await page.click('[data-ask] .big');
  assert.equal(await text('[data-nest]'), '再挑一顆蛋'); await page.click('[data-nest]'); await page.click('.shelf [data-egg=cat]'); assert.match(await text('[data-peek-note]'), /一次住一隻。小龍先回圖鑑/); await page.click('[data-peek-ok]'); await page.waitForSelector('[data-peek]', { state: 'hidden' });
  assert.deepEqual(await here(page), ['cat'], '島上一次一隻'); assert.ok(await page.locator('[data-feed]').isDisabled(), '蛋不吃');
  await page.click('[data-call=dino]'); assert.deepEqual(await here(page), ['dino']); await page.click('[data-feed]'); assert.equal(await text('[data-pet-name]'), '小龍'); assert.match(await text('[data-pet-state]'), /再吃 4 條/); assert.match(await text('[data-zoo]'), /小貓\s+還在蛋裡/);
  await page.click('[data-call=cat]'); assert.match(await text('[data-pet-state]'), /小貓就會孵出來/); await page.click('[data-call=dino]'); await go('/'); await visit(page, context, '.card [data-out=fortune]', 2); assert.match(await text('.toast'), /蛋孵出來了/);
  await go('/my/'); await page.waitForSelector('[data-ask][open]'); assert.match(await page.getAttribute('[data-ask-art]', 'src'), /cat-baby/); await page.keyboard.press('Escape'); assert.equal(await page.locator('.zoo [data-call]').count(), 2);
});
check('設定：大島小島馬上換、畫面出來前就換好；島的頁面還是一排；排順序的連結直接到那裡', PHONE, async ({ page, go }) => {
  await go('/my/#settings'); assert.ok(await page.locator('[name=size][value=big]').isChecked(), '沒設過就是大島');
  await page.route(/\/assets\/site-.*\.js/, (r) => r.fulfill({ contentType: 'text/javascript', body: '' })); // 主要的程式還沒載入
  await go('/'); const big = await page.$$eval('.isle', (all) => all.map((x) => x.getBoundingClientRect())); assert.ok(big.every((r) => r.width > 150 && r.height > 130 && r.bottom < 844), '每座島都很大'); assert.equal(new Set(big.map((r) => Math.round(r.left))).size, Math.ceil(HOME.length / 2), '排兩排，往右滑');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390); if (shots) await page.screenshot({ path: `${shots}/大島.png` });
  await go('/tag/chinese/'); assert.ok(await page.$$eval('.isle', (all) => all.every((x) => x.getBoundingClientRect().width < 90)));
  await page.unroute(/\/assets\/site-.*\.js/); await go('/my/#settings'); assert.ok(await page.locator('[name=size][value=big]').isChecked()); await page.check('[name=size][value=""]'); await go('/'); assert.ok(await page.$$eval('.isle', (all) => all.every((x) => x.getBoundingClientRect().width < 90)));
  await go('/my/#isles'); await page.waitForTimeout(500); const top = await page.$eval('#isles', (x) => x.getBoundingClientRect().top); assert.ok(top > -5 && top < 500, `直接看到排順序的地方 ${top}`);
});
check('設定：關掉動畫，什麼都不動；關掉小動物，不出現也不跳訊息，打開就回來', DESK, async ({ page, context, go, text }) => {
  await sunny(page); await offline(context); await go('/'); await page.evaluate((s) => { localStorage.setItem('knowtopia.play', s); localStorage.setItem('knowtopia.cheered', '{"fox":"captain","owl":"big"}'); }, JSON.stringify(FULL)); await go('/'); assert.equal(await page.locator('.boat.manned').count(), 1);
  await go('/my/#settings'); await page.click('[data-without=calm]'); const moving = () => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').map((a) => a.animationName || a.transitionProperty));
  for (const p of ['/', '/tag/english/', '/my/#home', '/my/#settings']) { await go(p); await page.waitForTimeout(150); assert.deepEqual(await moving(), [], p); }
  await go('/my/#home'); await page.click('[data-ball]'); assert.deepEqual(await moving(), []); await page.click('[data-tabs] >> text=設定'); await page.click('[data-without=calm]'); await go('/'); assert.ok((await moving()).length > 8, '打開又會動');
  await go('/my/#settings'); await page.click('[data-without=nopets]'); assert.deepEqual(await page.locator('[data-tabs] a:visible').allInnerTexts(), ['書籤', '看過的', '推薦', '設定']);
  await go('/my/'); assert.ok(await page.locator('#marks').isVisible()); await go('/my/#home'); assert.ok(await page.locator('#marks').isVisible(), '直接用網址也不會打開');
  await go('/'); assert.equal(await page.locator('.boat.manned').count(), 0); await visit(page, context, '.card [data-out=usanp]', 2); assert.equal(await page.locator('.toast').count(), 0);
  await go('/my/#settings'); await page.click('[data-without=nopets]'); await page.click('[data-tabs] >> text=我的島'); assert.equal(await page.locator('.pal').count(), 1); assert.equal(await text('[data-plaque] b'), '我們的快樂小島嶼');
});
const here = (page) => page.$$eval('.pal', (all) => all.map((x) => x.dataset.pal));
const order = (page) => page.locator('.isles .isle, .spots[data-ordered] .isle .d').allInnerTexts(), arranging = async (go, page) => { await go('/my/#isles'); await page.waitForSelector('.pond', { state: 'visible' }); };
check('島的順序：用滑鼠拖著排，首頁和島的頁面都照新的順序', DESK, async ({ page, go, text, events }) => {
  await go('/'); await page.evaluate(() => scrollTo(0, 900)); await page.click('[data-open-reef]'); await page.click('text=換順序'); await page.waitForURL('**/my/#isles'); await page.waitForSelector('.pond', { state: 'visible' }); await page.waitForTimeout(900); // 等換頁動畫放完，動畫中滑鼠碰不到頁面
  const mid = async (name) => { const r = await page.locator(`li[data-name=${name}] .art`).boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
  await page.evaluate(() => document.querySelector('.pond').scrollIntoView({ block: 'center', behavior: 'instant' })); // 島多了會排成兩排，要整塊都看得到
  await page.mouse.move(...await mid('算命')); await page.mouse.down(); await page.mouse.move(...await mid('英文'), { steps: 5 }); await page.mouse.up();
  assert.deepEqual(await order(page), ['中文', '算命', '英文', '科普', '旅遊', ...MORE]);
  assert.equal(await text('[data-moved]'), '算命排到第 2 個。');
  await page.mouse.move(...await mid('中文')); await page.mouse.down(); await page.mouse.move(...await mid('旅遊'), { steps: 5 }); await page.mouse.up();
  const now = ['算命', '英文', '科普', '旅遊', '中文', ...MORE];
  assert.deepEqual(await order(page), now);
  assert.ok(await page.evaluate(() => [...document.querySelectorAll('.spots li')].every((x) => !x.style.translate)), '放手後沒有東西停在半路');
  await page.goBack(); await page.waitForURL(/\/$/); assert.deepEqual(await order(page), now, '按上一頁回來也是新的'); await page.evaluate(() => scrollTo(0, 900)); await page.click('[data-open-reef]'); assert.deepEqual(await page.locator('.reefs a').allInnerTexts(), now, '「換島」也照這個順序'); await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  await page.click('.isle:has-text("旅遊")'); await page.waitForURL('**/tag/travel/'); assert.deepEqual(await order(page), now);
  assert.deepEqual((await events()).filter((e) => e.t === 'isle').map((e) => e.k), ['travel'], '排列時碰到的島不算點過');
  // 主要的程式還沒載入，順序就已經排好，畫面不會閃一下
  await page.route(/\/assets\/site-.*\.js/, (r) => r.fulfill({ contentType: 'text/javascript', body: '' }));
  await page.goto(page.url().replace('/tag/travel/', '/'), { waitUntil: 'domcontentloaded' }); assert.deepEqual(await order(page), now);
});
check('島的順序：用手指拖，拖的時候頁面不跟著捲', PHONE, async ({ page, context, go }) => {
  await arranging(go, page); await page.evaluate(() => scrollTo({ top: document.querySelector('.pond').offsetTop - 200, behavior: 'instant' })); await page.waitForTimeout(100);
  const at = await page.evaluate(() => scrollY), mid = async (name) => { const r = await page.locator(`li[data-name=${name}] .art`).boundingBox(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };
  const a = await mid('科普'), b = await mid('旅遊'), cdp = await context.newCDPSession(page), touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  await touch('touchStart', a);
  for (let i = 1; i <= 8; i++) await touch('touchMove', { x: a.x + (b.x - a.x) * i / 8, y: a.y + (b.y - a.y) * i / 8 });
  await touch('touchEnd');
  assert.deepEqual(await order(page), ['中文', '英文', '旅遊', '科普', '算命', ...MORE]);
  assert.equal(await page.evaluate(() => scrollY), at);
  await page.reload(); assert.deepEqual(await page.locator('.spots .d').allTextContents(), ['中文', '英文', '旅遊', '科普', '算命', ...MORE]);
});
check('島的順序：只用鍵盤也能排，可以排回原本的', DESK, async ({ page, go, text }) => {
  await arranging(go, page); assert.ok(!(await page.locator('[data-reset]').isVisible()), '沒排過就沒有「排回原本的」');
  await page.focus('[aria-label="科普往前移"]'); await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(() => document.activeElement.getAttribute('aria-label')), '科普往前移', '搬動之後還在同一個按鈕上');
  await page.keyboard.press('Enter');
  assert.deepEqual((await order(page)).slice(0, 3), ['科普', '中文', '英文']);
  assert.equal(await text('[data-moved]'), '科普排到第 1 個。');
  assert.equal(await page.evaluate(() => document.activeElement.getAttribute('aria-label')), '科普往後移', '到了最前面，換到還能按的那個');
  await page.click('[data-reset]');
  assert.deepEqual(await order(page), HOME);
  assert.ok(!(await page.locator('[data-reset]').isVisible()));
  await go('/'); assert.deepEqual(await order(page), HOME);
  // 存的東西壞了，或裡面有已經不在的島，照樣能用；新的島接在後面
  for (const [bad, want] of [['{', '中文'], ['["nope","fortune"]', '算命'], ['5', '中文']]) { await page.evaluate((x) => localStorage.setItem('knowtopia.isles', x), bad); await page.reload(); assert.equal((await order(page))[0], want); assert.equal((await order(page)).length, HOME.length); }
});
check('小動物：挑蛋、逛島孵出來、取名字、打開禮物、坐上船', { ...PHONE, ...CALM }, async ({ page, context, go, text }) => {
  await sunny(page); await offline(context); await go('/my/');
  assert.equal(await page.locator('.field [data-egg]:visible').count(), 13); assert.ok(!(await page.locator('[data-plaque]').isVisible()));
  await adopt(page, 'octopus');
  assert.match(await text('[data-pet-state]'), /看一分鐘/); assert.equal(await page.locator('[data-egg]').count(), 0); assert.ok(await page.locator('[data-feed]').isDisabled());
  assert.deepEqual((await saved(page, 'play')).home.put.map((x) => x[0]), ['palm'], '島上本來就有一棵樹');
  await go('/'); await visit(page, context, '.card [data-out=usanp]', 0.5);
  assert.match(await text('.toast'), /2 張貼紙/, '馬上回來只有貼紙'); assert.equal((await saved(page, 'play')).fish, 0);
  await visit(page, context, '.card [data-out=usanp]', 2);
  assert.match(await text('.toast'), /蛋孵出來了！快回島上看是誰。還撿到一個禮物。/); assert.equal(await page.locator('.boat.manned image').count(), 1);
  await page.click('.toast a'); await page.waitForURL('**/my/#home');
  await page.waitForSelector('[data-ask][open]'); assert.equal(await text('[data-ask-title]'), '幫牠取個名字');
  await page.click('[data-ask-idea]'); assert.ok((await page.inputValue('#newname')).length > 1, '幫我想');
  await page.fill('#newname', '小章 魚丸超級長的名字'); await page.click('[data-ask] .big');
  assert.equal(await text('[data-pet-name]'), '小章 魚丸超級長'); assert.match(await text('[data-pet-kind]'), /的章魚$/); assert.equal(await text('[data-bubble]'), '我叫小章 魚丸超級長！');
  await tap(page, '[data-gift]'); assert.match(await text('[data-bubble]'), /是路標！/, '在旅遊島撿到旅遊島的東西'); assert.equal(await page.locator('[data-thing=sign]').count(), 1); assert.equal(await page.locator('[data-gift]').count(), 0);
  assert.equal(await page.locator('.trips .got').count(), 1); assert.match(await text('[data-diary-list]'), /在旅遊島撿到路標。[^]*從蛋裡出來了！/);
  await page.reload(); await page.waitForTimeout(300); assert.ok(!(await page.locator('[data-ask]').isVisible()), '重新整理不會再孵一次');
});
check('小動物：餵小魚長大、戴帽子、當船長、再挑一顆蛋', { ...DESK, ...CALM }, async ({ page, context, go, text }) => {
  await sunny(page); await offline(context); await go('/my/'); await adopt(page, 'fox');
  await change(page, "s.fish = 20; s.pets[0].d[0] = '2026-12-26'; s.pets[0].n = '泡泡'; s.got = { boat: '2026-12-26', lens: '2026-12-26' };"); await page.reload();
  await page.click('[data-dress]'); assert.match(await text('[data-tray-say]'), /還是寶寶/); assert.equal(await page.locator('[data-hat]:enabled').count(), 0); await page.click('[data-tray-done]');
  await page.click('[data-feed]'); assert.match(await text('[data-pet-state]'), /再吃 4 條/); assert.equal(await page.locator('.meter .yes').count(), 1);
  for (let i = 0; i < 4; i++) await page.click('[data-feed]');
  assert.match(await text('[data-pet-state]'), /再吃 10 條小魚，會有驚喜/); assert.match(await text('[data-bubble]'), /我長大了/); assert.equal((await saved(page, 'play')).gifts.length, 1, '長大有禮物');
  await page.click('[data-dress]'); assert.equal(await page.locator('[data-hat]:enabled').count(), 2, '3 張貼紙換一頂帽子'); await page.click('[data-hat=flower]');
  assert.ok(await page.locator('.pal.p-fox .hat').isVisible()); assert.equal(await page.getAttribute('[data-hat=flower]', 'aria-pressed'), 'true'); await page.click('[data-tray-done]');
  for (let i = 0; i < 10; i++) await page.click('[data-feed]');
  assert.equal(await text('[data-pet-state]'), '當船長了！'); assert.match(await page.getAttribute('.pal.p-fox .hat', 'src'), /hat-captain/); assert.ok(await page.locator('[data-feed]').isDisabled());
  await page.click('[data-nest]'); assert.equal(await page.locator('.shelf [data-egg]').count(), 12, '可以再養一隻，養過的不重複');
  await adopt(page, 'owl'); assert.deepEqual(await here(page), ['owl'], '換蛋住在島上'); assert.match(await text('[data-pet-state]'), /看一分鐘/); assert.ok(await page.locator('[data-ball]').isDisabled());
  await page.click('[data-call=fox]'); assert.equal(await text('[data-pet-name]'), '泡泡'); assert.ok(await page.locator('[data-bubble]').isVisible());
  await page.click('[data-ball]'); await page.waitForTimeout(100); assert.equal(await page.locator('.field .ball').count(), 1);
});
check('佈置：拿出來、拖、轉向、收起來、換地面、取島名，重新整理還在', PHONE, async ({ page, context, go, text }) => {
  await sunny(page); await go('/my/'); await adopt(page, 'seal'); await change(page, "for (const id of ['bus', 'tent']) s.have[id] = '2026-12-26';"); await page.reload();
  const put = async (id) => (await saved(page, 'play')).home.put.find((x) => x[0] === id);
  await page.click('[data-fix]'); await page.click('[data-take=tent]'); assert.equal(await page.locator('[data-thing=tent]').count(), 1); assert.equal(await page.locator('[data-take=tent]').count(), 0); assert.equal(await text('[data-tray-say]'), '帳篷');
  await page.waitForTimeout(600); const r = await page.locator('[data-field]').boundingBox(), t = await page.locator('[data-thing=tent]').boundingBox(), cdp = await context.newCDPSession(page), touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  const a = { x: t.x + t.width / 2, y: t.y + t.height * 0.7 }, [, x0, y0] = await put('tent');
  await touch('touchStart', a); for (let i = 1; i <= 6; i++) await touch('touchMove', { x: a.x - i * 8, y: a.y + i * 4 }); await touch('touchEnd');
  const [, x1, y1] = await put('tent'); assert.ok(Math.abs(x1 - (x0 - (48 / r.width) * 100)) < 2 && Math.abs(y1 - (y0 + (24 / r.height) * 100)) < 2, `${x0},${y0} → ${x1},${y1}`); assert.equal(await page.evaluate(() => scrollY), 0, '拖的時候頁面不捲');
  await page.click('[data-turn]'); assert.equal((await put('tent'))[3], 1); await page.focus('[data-thing=tent]'); await page.keyboard.press('ArrowRight'); assert.equal((await put('tent'))[1], x1 + 3, '方向鍵也能移');
  for (let i = 0; i < 40; i++) await page.keyboard.press('ArrowRight'); const [, x2, y2] = await put('tent'); assert.ok(((x2 - 50) / 37) ** 2 + ((y2 - 44) / 32) ** 2 < 1.05, '不會掉進海裡');
  await page.click('[data-stow]'); assert.equal(await put('tent'), undefined); assert.equal(await page.locator('[data-take=tent]').count(), 1);
  await page.click('[data-ground=snow]'); assert.match(await page.getAttribute('[data-soil]', 'src'), /g-snow/); assert.ok(await page.locator('.lack').count() > 15, '還沒有的也看得到'); assert.deepEqual((await page.locator('.lack b').allInnerTexts()).filter((x) => CLOSED.some((id) => THINGS[id][0] === x)), [], '還沒開放的島，東西先不說'); await page.click('[data-tray-done]');
  await page.click('[data-plaque]'); await page.fill('#newname', '<b>海豹</b>'); await page.keyboard.press('Enter'); assert.equal(await text('[data-plaque] b'), '<b>海豹</b'); assert.equal(await page.locator('[data-ask]').isVisible(), false);
  await page.click('[data-plaque]'); await page.fill('#newname', '不要存'); await page.keyboard.press('Escape'); assert.equal(await text('[data-plaque] b'), '<b>海豹</b', '按 Esc 不會改');
  await page.reload(); assert.equal(await text('[data-plaque] b'), '<b>海豹</b'); assert.match(await page.getAttribute('[data-soil]', 'src'), /g-snow/);
});
check('小動物是果凍：部位會動、摸了會晃、草會長、戴帽子換位置', { ...PHONE }, async ({ page, go }) => {
  await page.clock.install({ time: new Date('2026-12-26T08:00:00+08:00') }); await go('/my/');
  const meet = async (k, f, h = '') => { await page.evaluate((x) => { localStorage.setItem('knowtopia.play', x); localStorage.setItem('knowtopia.cheered', '{"cat":"baby","dog":"baby","seal":"big","turtle":"big"}'); }, JSON.stringify({ ...FULL, pets: [{ k, n: '', f, t: 1, h, d: ['2026-12-26', f > 4 ? '2026-12-26' : '', ''] }] })); await page.reload(); await page.waitForFunction(() => document.querySelector('.pal .me svg') && !document.querySelector('.field .me img')); };
  const seen = (sel) => page.$$eval(sel, (all) => all.filter((x) => getComputedStyle(x).display !== 'none').map((x) => x.getAttribute('class')).join()), display = (sel) => page.locator(sel).first().evaluate((x) => getComputedStyle(x).display);
  await meet('cat', 0); assert.equal(await seen('.p-cat :is(.s1,.s2,.s3,.s4)'), '', '還沒吃魚，沒有草'); await meet('dog', 3); assert.match(await seen('.p-dog :is(.s1,.s2,.s3,.s4)'), /^\S*\s?s3$/);
  await meet('turtle', 8, 'crown'); assert.equal(await display('.p-turtle .carry'), 'none'); assert.equal(await display('.p-turtle .laid'), 'inline'); await meet('seal', 8); assert.equal(await display('.p-seal .carry'), 'inline');
  await tap(page, '.pal.p-seal'); assert.ok(await page.locator('.pal.p-seal.poked').count()); assert.equal(await page.locator('.hearts i').count(), 3);
  const moving = () => page.evaluate(() => document.getAnimations().filter((a) => a.effect.target.closest('.field') && a.playState === 'running').length); assert.ok((await moving()) > 15);
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.waitForTimeout(100); assert.equal(await moving(), 0, '要求少動畫就全部停住');
});
check('小動物：一天最多 5 條小魚、1 個禮物；沒挑蛋的人只看到一次漂來的蛋', { ...DESK, ...CALM }, async ({ page, context, go, text }) => {
  await sunny(page); await offline(context); await go('/');
  await visit(page, context, '.card [data-out=usanp]', 0.1); assert.equal(await page.locator('.toast').count(), 0, '不打擾');
  await visit(page, context, '.card [data-out=usanp]', 2); assert.match(await text('.toast'), /漂來一顆蛋/); await page.click('.toast button'); assert.equal(await page.locator('.toast').count(), 0);
  await visit(page, context, '.card [data-out=fortune]', 2); assert.equal(await page.locator('.toast').count(), 0, '只說一次');
  await go('/my/#stickers'); assert.match(await text('[data-sticker-count]'), /有 3 張[^]*再 2 張，小動物就多一頂蝴蝶結/); assert.deepEqual(await page.locator('.album .got b').allInnerTexts(), ['旅遊島', '算命島', '出海了'], '貼紙還是有記');
  await page.click('[data-tabs] >> text=我的島'); await adopt(page, 'owl'); await go('/');
  for (let i = 0; i < 7; i++) await visit(page, context, '.card [data-out=fortune]', 2);
  const s = await saved(page, 'play'); assert.deepEqual([s.fish, s.gifts], [5, ['moon']]);
  await go('/my/#home'); await page.waitForSelector('[data-ask][open]'); await page.keyboard.press('Escape'); assert.match(await text('[data-trip-say]'), /都拿到了/); assert.equal(await page.locator('.today .yes').count(), 6);
});
check('小動物：資料被瀏覽器清掉會補回來；壞掉的資料不會讓頁面壞掉', PHONE, async ({ page, go, text }) => {
  await sunny(page); await go('/my/'); await adopt(page, 'seal'); await page.click('[data-plaque]'); await page.fill('#newname', '海豹島'); await page.click('[data-ask] .big'); await page.waitForTimeout(900);
  await page.evaluate(() => localStorage.clear()); await go('/'); await page.waitForTimeout(900); await go('/my/');
  assert.match(await text('[data-pet-name]'), /蛋$/); assert.equal(await text('[data-plaque] b'), '海豹島'); assert.equal((await saved(page, 'play')).home.put.length, 1);
  for (const bad of ['{', '7', '{"pets":[{"k":"constructor"},null],"got":5,"fish":"x","home":{"put":[["__proto__",1,2],5],"n":{}},"gifts":"bus"}']) { await page.evaluate((x) => localStorage.setItem('knowtopia.play', x), bad); await page.reload(); assert.equal(await page.locator('.field [data-egg]:visible').count(), 13, bad); }
});
for (const w of [320, 360, 768, 1024, 1280]) check(`我的島擺滿東西，${w} 寬：不會超出畫面，按鈕夠大`, { viewport: { width: w, height: 760 }, hasTouch: w < 800, ...CALM }, async ({ page, go }) => {
  await sunny(page); await go('/'); await page.evaluate((s) => { localStorage.setItem('knowtopia.play', s); localStorage.setItem('knowtopia.cheered', '{"fox":"captain","owl":"big"}'); }, JSON.stringify(FULL)); await go('/my/');
  const fine = async (what) => {
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), what + '：橫向捲動');
    const small = await page.$$eval('.den :is(button,a), .toast :is(button,a)', (all) => all.filter((x) => x.checkVisibility({ visibilityProperty: true }) && !x.closest('.bubble')).map((x) => [x.className || x.textContent, x.getBoundingClientRect()]).filter(([, r]) => r.width && (r.width < 30 || r.height < 30)).map(([n, r]) => `${n} ${r.width | 0}×${r.height | 0}`));
    assert.deepEqual(small, [], what);
    const out = await page.$$eval('.den :is(.plaque,.bubble,.thing,.pal,.acts button,.tools,.tabs a)', (all) => all.filter((x) => x.checkVisibility()).map((x) => [x.className || x.textContent, x.getBoundingClientRect()]).filter(([, r]) => r.left < -1 || r.right > innerWidth + 1).map(([n, r]) => `${n} ${r.left | 0}–${r.right | 0}`)); assert.deepEqual(out, [], what + '：超出畫面');
    if (shots) await page.screenshot({ path: `${shots}/isle-${w}-${what}.png` });
  };
  await tap(page, '[data-thing=castle]'); await page.waitForTimeout(80); await fine('說話'); await page.click('[data-fix]'); await tap(page, '[data-thing=bus]'); await fine('佈置'); await page.click('[data-tray-done]'); await tap(page, '.pal.p-owl'); await page.click('[data-dress]'); await fine('帽子');
});
check('小動物圖鑑：沒遇到的是灰的，點一下就換牠來島上，一次一隻', PHONE, async ({ page, go, text }) => {
  await sunny(page); await go('/my/'); assert.equal(await page.locator('.zoo .who').count(), 13); assert.equal(await text('[data-zoo-title]'), '小動物圖鑑 0/13');
  await page.click('[data-peek-at=robot]'); assert.equal(await text('[data-peek-name]'), '機器人'); await page.keyboard.press('Escape'); assert.equal(await saved(page, 'play').then((s) => s?.pets?.length || 0), 0, '看看而已，不算挑了');
  await page.evaluate(() => { const D = '2026-12-26', ks = ['fox', 'cat', 'dog', 'robot', 'alien', 'unicorn']; localStorage.setItem('knowtopia.play', JSON.stringify({ day: D, days: 1, pets: ks.map((k) => ({ k, n: k === 'fox' ? '泡泡' : '', f: 15, t: 0, h: 'captain', d: [D, D, D] })) })); localStorage.setItem('knowtopia.cheered', JSON.stringify(Object.fromEntries(ks.map((k) => [k, 'captain'])))); }); await page.reload();
  assert.deepEqual(await here(page), ['unicorn']); assert.equal(await text('[data-zoo-title]'), '小動物圖鑑 6/13'); assert.equal(await page.locator('.zoo .who').count(), 7);
  await page.click('[data-call=fox]'); assert.deepEqual(await here(page), ['fox']); assert.equal(await text('[data-pet-name]'), '泡泡'); assert.ok(await page.locator('[data-bubble]').isVisible()); assert.deepEqual(await page.$$eval('.zoo [aria-pressed=true]', (all) => all.map((x) => x.dataset.call)), ['fox']);
  await page.reload(); assert.deepEqual(await here(page), ['fox'], '重新整理還在'); assert.equal((await saved(page, 'play')).pets.length, 6, '其他的都留著');
});
check('小動物：審查找到的：換了一天會重算、看一眼的時間接著算、摸了會笑、跳到內容不換分頁、備份慢慢來，兩隻都在', PHONE, async ({ page, context, go, text }) => {
  await sunny(page); await offline(context); await go('/my/'); await adopt(page, 'cat');
  await change(page, "s.pets[0].d[0] = '2026-12-26'; s.pets[0].n = '咪咪'; s.today = 5; s.found = 1;"); await page.evaluate(() => localStorage.setItem('knowtopia.cheered', '{"cat":"baby"}')); await page.reload(); assert.match(await text('[data-trip-say]'), /明天再來撿/);
  await tap(page, '.pal.p-cat'); assert.equal(await page.getAttribute('.pal.p-cat .me', 'data-art'), 'cat-baby-glad');
  await page.clock.setFixedTime(new Date('2026-12-27T07:00:00+08:00')); await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); assert.doesNotMatch(await text('[data-trip-say]'), /明天/); assert.equal((await saved(page, 'play')).days, 2);
  const hide = (v) => page.evaluate((v) => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => v }); document.dispatchEvent(new Event('visibilitychange')); }, v), later = (s) => page.clock.setFixedTime(new Date(Date.parse('2026-12-27T07:00:00+08:00') + s * 1000));
  await page.evaluate(() => localStorage.setItem('knowtopia.left', JSON.stringify({ at: Date.now(), isle: 'english' }))); await hide('hidden'); await later(20); await hide('visible'); assert.equal((await saved(page, 'play')).fish, 0, '20 秒還不算');
  await later(300); await hide('hidden'); await later(330); await hide('visible'); assert.equal((await saved(page, 'play')).fish, 0, '在我們這裡的時間不算'); await hide('hidden'); await later(345); await hide('visible'); assert.equal((await saved(page, 'play')).fish, 1, '20＋30＋15 秒');
  await go('/my/#marks'); await page.focus('.skip'); await page.keyboard.press('Enter'); await page.waitForTimeout(100); assert.ok(await page.locator('[data-empty]').isVisible());
  await page.waitForTimeout(900); await page.evaluate(() => localStorage.clear()); let give; const slow = new Promise((ok) => { give = ok; }); await context.route('**/api/saved', async (r) => { if (r.request().method() === 'GET') await slow; await r.continue().catch(() => {}); });
  await go('/my/#home'); await page.reload(); await adopt(page, 'dog'); give(); await page.waitForSelector('[data-call=cat]', { state: 'attached' }); await page.waitForTimeout(600); assert.deepEqual(await here(page), ['dog']); assert.equal(await page.locator('[data-call=cat]').count(), 1); assert.deepEqual((await saved(page, 'play')).pets.map((x) => [x.k, x.n]), [['cat', '咪咪'], ['dog', '']]);
});
check('小動物：剛摸完，資料就被清掉，也不會出錯', PHONE, async ({ page, go }) => {
  await sunny(page); await go('/my/'); await play(page, {}); await page.reload(); await page.waitForSelector('.pal.p-owl');
  await page.evaluate(() => { document.querySelector('.pal').click(); localStorage.clear(); }); await page.waitForTimeout(1500); // 笑臉 1.3 秒後會換回來
});
check('佈置：選了東西，點空的地方就搬過去；只剩一座島有禮物會說', DESK, async ({ page, go, text }) => {
  await sunny(page); await go('/my/'); await adopt(page, 'seal'); const { left, top, width, height } = await page.$eval('[data-field]', (x) => x.getBoundingClientRect().toJSON());
  await page.click('[data-fix]'); await page.click('[data-thing=palm]'); await page.mouse.click(left + width * 0.6, top + height * 0.6); assert.deepEqual((await saved(page, 'play')).home.put.find((x) => x[0] === 'palm').slice(1, 3), [60, 60]); assert.match(await page.getAttribute('[data-thing=palm]', 'aria-label'), /方向鍵/);
  await change(page, "for (const id of x) s.have[id] = '2026-12-26';", Object.keys(THINGS).filter((id) => id !== 'cat' && !CLOSED.includes(id))); await page.reload(); assert.match(await text('[data-trip-say]'), /就有小魚。算命島還有禮物。/);
  await change(page, "s.have.cat = '2026-12-26';"); await page.reload(); assert.match(await text('[data-trip-say]'), /都收集到了/);
});
const play = (page, x, cheered = '{"fox":"captain","owl":"big","cat":"big"}') => page.evaluate(([s, c]) => { localStorage.setItem('knowtopia.play', s); localStorage.setItem('knowtopia.cheered', c); }, [JSON.stringify({ ...FULL, ...x }), cheered]);
check('佈置：最多擺 5 樣；滿了就交換，先點哪邊都可以；禮物先收起來', { ...PHONE, ...CALM }, async ({ page, go, text }) => {
  await sunny(page); await go('/my/'); const five = ['palm', 'bus', 'tent', 'cat', 'pond']; await play(page, { gifts: ['lamp'], home: { n: '', g: 'grass', put: ['rocket', ...five].map((id, i) => [id, 20 + i * 12, 40, 0]) } }); await page.reload();
  const on = async () => (await saved(page, 'play')).home.put.map((x) => x[0]), seen = () => page.$$eval('[data-thing]', (all) => all.map((x) => x.dataset.thing)); assert.deepEqual(await seen(), five, '以前擺太多的，收一樣回箱子');
  await tap(page, '[data-gift]'); assert.match(await text('[data-bubble]'), /是路燈！島上擺滿了，先收起來。/); await page.click('[data-go-fix]'); assert.match(await text('[data-tray-say]'), /擺了 5\/5 樣/); assert.equal(await page.locator('[data-take]').count(), 6);
  await page.click('[data-take=lamp]'); assert.match(await text('[data-tray-say]'), /路燈要跟哪一樣換/); assert.equal((await on()).length, 5); await tap(page, '[data-thing=bus]'); assert.deepEqual(await on(), ['palm', 'lamp', 'tent', 'cat', 'pond']); assert.equal(await page.locator('[data-take=bus]').count(), 1);
  await tap(page, '[data-thing=cat]'); await page.click('[data-take=rocket]'); assert.deepEqual(await on(), ['palm', 'lamp', 'tent', 'rocket', 'pond']); assert.equal(await text('[data-tray-say]'), '火箭');
  await page.click('[data-stow]'); assert.equal((await on()).length, 4); await tap(page, '.soil'); await page.click('[data-take=bus]'); assert.deepEqual(await on(), ['palm', 'lamp', 'tent', 'pond', 'bus'], '有空位就直接擺');
});
check('天氣：下雨有葉子傘、雨停了有彩虹、下雪、晚上看得到今晚的月亮；換分頁就收起來', { ...PHONE, ...CALM }, async ({ page, go, text }) => {
  const see = async (t) => { await at(page, t); await page.reload(); await page.waitForTimeout(150); return [await page.getAttribute('.sea', 'data-weather'), await text('[data-air]')]; }, n = (sel) => page.locator(sel).count();
  await sunny(page); await go('/my/'); await play(page, { pets: [FULL.pets.find((p) => p.k === 'owl')], home: { n: '', g: 'grass', put: [['lamp', 30, 40, 0], ['palm', 70, 40, 0]] }, gifts: [] });
  assert.deepEqual(await see('26T08:00'), ['sun', '現在是白天，晴天。']); assert.equal(await n('.leaf,.falling i,.heaven *'), 0);
  assert.deepEqual(await see('26T12:30'), ['rain', '現在是白天，在下雨。']); assert.ok(await page.locator('.pal .leaf').isVisible()); assert.equal(await n('.w-rain i'), 2); await page.waitForSelector('[data-bubble]:not([hidden])'); assert.equal(await text('[data-bubble]'), '下雨了！我有葉子傘。');
  await page.click('[data-tabs] >> text=書籤'); assert.ok(!(await page.locator('.falling').isVisible())); await page.click('[data-tabs] >> text=我的島');
  assert.deepEqual(await see('26T15:10'), ['rainbow', '現在是白天，雨停了，有彩虹。']); assert.ok(await page.locator('.bow').isVisible()); assert.equal(await n('.leaf'), 0);
  assert.deepEqual(await see('27T12:30'), ['snow', '現在是白天，在下雪。']); assert.ok(await page.locator('.frost').isVisible());
  assert.deepEqual(await see('26T21:30'), ['sun', '現在是晚上，晴天。今晚是虧凸月。']); assert.equal(await text('.moon'), '虧凸月'); assert.equal(await n('.falling i'), 10); assert.ok(await page.locator('[data-thing=lamp]').evaluate((x) => getComputedStyle(x, '::before').backgroundImage.includes('gradient')), '路燈亮了'); assert.ok(!(await page.locator('[data-thing=palm]').evaluate((x) => getComputedStyle(x, '::before').backgroundImage.includes('gradient'))));
  await at(page, '26T12:30'); await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); assert.equal(await page.getAttribute('.sea', 'data-weather'), 'rain', '回來的時候天氣換了'); assert.equal(await n('.moon'), 0);
});
check('拍照：現在的島變成一張明信片，可以存、可以分享，不會傳到伺服器', { ...PHONE }, async ({ page, go, text }) => {
  const sent = []; page.on('request', (r) => { if (r.method() !== 'GET') sent.push(new URL(r.url()).pathname + ' ' + r.postData()); });
  await page.addInitScript(() => { navigator.canShare = () => true; navigator.share = async (x) => { window.shared = [x.files[0].name, x.files[0].type, x.files[0].size]; throw new DOMException('關掉', 'AbortError'); }; });
  await sunny(page); await go('/my/'); await play(page, { pets: [{ ...FULL.pets.find((p) => p.k === 'owl'), n: '咕<b>咕' }] }); await page.reload(); await page.waitForTimeout(700); sent.length = 0;
  await page.click('[data-shot]'); await page.waitForSelector('[data-photo][open]'); assert.equal(await page.getAttribute('[data-photo-card]', 'alt'), '明信片：咕<b>咕在我們的快樂小島嶼');
  const look = () => page.$eval('[data-photo-card]', async (img) => { await img.decode(); const c = document.createElement('canvas'); c.width = 1500; c.height = 1050; const x = c.getContext('2d'); x.drawImage(img, 0, 0); return [img.naturalWidth, img.naturalHeight, ...[[10, 10], [60, 400], [750, 700]].map(([a, b]) => [...x.getImageData(a, b, 1, 1).data].slice(0, 3).join())]; });
  const [w, h, paper, sea, isle] = await look(); assert.deepEqual([w, h, paper], [1500, 1050, '255,255,255']); assert.notEqual(sea, paper); assert.notEqual(isle, sea); if (shots) await page.screenshot({ path: `${shots}/明信片.png` });
  await page.click('[data-photo-share]'); const [name, type, size] = await page.evaluate(() => window.shared); assert.deepEqual([name, type], ['我們的快樂小島嶼-2026-12-26.png', 'image/png']); assert.ok(size > 5e4);
  const [file] = await Promise.all([page.waitForEvent('download'), page.click('[data-photo-save]')]); assert.equal(await page.getAttribute('[data-photo-save]', 'download'), name); assert.equal(statSync(await file.path()).size, size); await page.waitForTimeout(450); /* 事件等 0.3 秒才送；多等一下，也看得出有沒有多送 */ assert.deepEqual(sent, ['/api/events {"dev":"mobile","ref":"direct","events":[{"t":"mine","k":"photo"}]}'], '只記有人拍了，照片和名字沒有送出去'); await page.click('[data-photo] >> text=關掉');
  await page.reload(); await page.waitForTimeout(500); await page.route(/hat-|owl-big-glad/, (r) => r.abort()); await page.evaluate(() => { XMLSerializer.prototype.serializeToString = () => { throw new Error('x'); }; }); await page.click('[data-shot]'); await page.waitForSelector('[data-bubble]:not([hidden])'); assert.match(await text('[data-bubble]'), /再拍一次/); assert.ok(await page.locator('[data-shot]').isEnabled());
});
check('我的：記得上次看哪一頁；晚上小動物睡覺，還是可以佈置', DESK, async ({ page, go, text }) => {
  await page.clock.setFixedTime(new Date('2026-12-26T22:00:00+08:00'));
  await go('/my/'); assert.ok(await page.locator('[data-home]').isVisible()); assert.equal(await page.getAttribute('.sea', 'data-sky'), 'night');
  await adopt(page, 'penguin'); await change(page, "s.pets[0].d[0] = '2026-12-26'; s.pets[0].n = '阿福';"); await page.evaluate(() => localStorage.setItem('knowtopia.cheered', '{"penguin":"baby"}')); await page.reload();
  assert.equal(await page.getAttribute('.pal.p-penguin .me', 'data-art'), 'penguin-baby-nap'); assert.ok(await page.locator('.pal.p-penguin.nap').count()); await tap(page, '.pal.p-penguin'); assert.match(await text('[data-bubble]'), /明天再玩/); await page.click('[data-fix]'); assert.ok(await page.locator('[data-shelf]').isVisible());
  await page.click('[data-tabs] >> text=書籤'); assert.ok(!(await page.locator('[data-home]').isVisible())); await go('/'); await page.click('.marks'); await page.waitForURL('**/my/'); await page.waitForSelector('[data-empty]', { state: 'visible' }); assert.ok(!(await page.locator('[data-home]').isVisible()));
});
check('看過的：看介紹、打開站都會記，可以清掉再復原；舊的書籤網址轉過來', DESK, async ({ page, context, go, text }) => {
  await offline(context); await go('/site/usanp/'); await go('/'); await visit(page, context, '.card [data-out=fortune]', 0.1);
  await go('/bookmarks/'); assert.ok(page.url().endsWith('/my/#marks'));
  await page.click('[data-tabs] >> text=看過的');
  const names = () => page.locator('[data-seen] .row-site h3').allInnerTexts();
  assert.deepEqual([await text('.day'), await names()], ['今天', ['四家合參', '走進美國國家公園']]);
  await page.click('[data-seen] [data-save=usanp]'); assert.equal(await text('[data-saved-count]'), '1');
  await page.click('[data-seen-clear]'); assert.deepEqual(await names(), []); assert.ok(await page.locator('[data-seen-none]').isVisible());
  await page.click('[data-seen-undo]'); assert.equal((await names()).length, 2);
  await page.reload(); assert.ok(await page.locator('[data-seen]').isVisible(), '重新整理還在同一個分頁');
});
check('還沒有站的島：畫面上不出現；用連結去推薦，已經選好那座島', PHONE, async ({ page, go }) => {
  const closed = ISLES.find((i) => !HOME.includes(i.name)); if (!closed) return; // 每座島都有站了
  await go('/'); assert.equal(await page.locator(`[data-isle=${closed.slug}],[data-to=${closed.slug}]`).count(), 0); await go(`/my/?isle=${closed.slug}#recommend`); await page.waitForSelector('[data-rec]', { state: 'visible' });
  assert.deepEqual(await page.evaluate(() => new FormData(document.querySelector('[data-rec]')).getAll('tags')), [closed.name]);
  await go('/my/?isle=nope#recommend'); await page.waitForSelector('[data-rec]', { state: 'visible' }); assert.equal(await page.locator('[name=tags]:checked').count(), 0);
});
check('只用鍵盤也能操作', DESK, async ({ page, go }) => {
  await go('/');
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement.textContent), '跳到內容');
  await page.locator('.card-link').first().focus(); await page.keyboard.press('Enter');
  await page.waitForURL(`**/site/${live[0].id}/`);
  await page.locator('[data-report]').focus(); await page.keyboard.press('Enter');
  assert.ok(await page.locator('[data-sheet]').isVisible());
  await page.keyboard.press('Escape');
  assert.ok(!(await page.locator('[data-sheet]').isVisible()));
});
check('沒有 JavaScript 也看得到站和連結', { ...PHONE, javaScriptEnabled: false }, async ({ page, go }) => {
  await go('/');
  assert.equal(await page.locator('.card:visible').count(), live.length);
  assert.equal(await page.locator('.save:visible').count(), 0);
  assert.equal(await page.locator('.card [data-out]:visible').count(), live.length);
  assert.ok(!(await page.locator('.find').isVisible()), '搜尋要程式才能用，就不放');
  await page.click('.isle:has-text("旅遊")'); await page.waitForURL('**/tag/travel/');
  await go('/site/usanp/'); assert.ok(await page.locator('.go [data-out]').isVisible());
  assert.equal(await page.locator('.needs-js:visible').count(), 0);
});
// ---- 管理頁 ----
const me = await signer(), secrets = { ACCESS_AUD: AUD, ACCESS_TEAM: TEAM, OWNER_EMAIL: EMAIL };
globalThis.caches = { default: { match: async () => undefined, put: async () => {} } }; // Workers 才有的快取
const realFetch = globalThis.fetch;
globalThis.fetch = (u, o) => (String(u).startsWith(TEAM) ? Promise.resolve(Response.json({ keys: [me.jwk] })) : realFetch(u, o));
const asOwner = async () => serve({ worker: adminWorker, dir: 'dist-admin', env: { ...secrets }, headers: { 'cf-access-jwt-assertion': await me.sign() } });
const seed = (db) => {
  const now = Date.now(), day = (n) => twDay(now - n * DAY);
  const e = (u, n, t, k = null, ref = null, dev = 'mobile') => db.rows('INSERT INTO events (u,t,k,ref,dev,day,at) VALUES (?,?,?,?,?,?,?)', u, t, k, ref, dev, day(n), now - n * DAY - 1000);
  for (let i = 0; i < 40; i++) {
    const u = 'p' + i, n = i % 14, s = live[i % live.length].id;
    e(u, n, 'visit', ['home', 'my', 'tag:math', 'site:' + s][i % 4], ['threads', 'google', 'direct', 'line'][i % 4]); e(u, n, 'isle', ['travel', 'chinese', 'fortune'][i % 3]); e(u, n, 'view', s);
    if (i % 4 === 0) e(u, n, 'src', 'threads-1228'); if (i % 2) e(u, n, 'out', s); if (i % 5 === 0) e(u, n, 'save', s); if (i % 9 === 0) { e(u, n, 'miss', '量子力學'); e(u, n, 'mine', 'pet'); e(u, n, 'home', i % 4 ? 'p:fox+s:big+t:palm+t:tent' : 'p:fox+p:cat+s:baby+t:palm'); }
  }
  for (let i = 0; i < 7; i++) e('b' + i, i, 'visit', null, 'direct', 'desktop');
  const rec = (id, u, url, note, tags, mine) => db.rows('INSERT INTO recs (id,u,url,url_norm,note,tags,mine,created_at) VALUES (?,?,?,?,?,?,?,?)', id, u, 'https://' + url, url, note, tags, mine, now - 1000);
  rec('1', 'a', 'example.com/bridges', '橋怎麼蓋 <img src=x onerror=alert(1)>', '["科普"]', 1); rec('2', 'b', 'example.com/bridges', null, '["美國"]', 0); rec('3', 'a', 'example.com/math', '算數學', '[]', 0);
  db.rows("INSERT INTO reports (id,u,site,why,note,created_at) VALUES ('1','a','vowel-forest','wrong','第 3 關的聲音不對',?)", now);
  db.rows("INSERT INTO health (site,fails,code,day) VALUES ('little-poet',2,'503',?)", day(0));
  for (const [id, text, state] of [['c1', '很好玩', 'up'], ['c2', '怪怪的 <img src=x onerror=alert(1)>', 'held']]) db.rows("INSERT INTO comments (id,u,site,pet,text,state,flagged_at,created_at) VALUES (?,'a','usanp','fox-big',?,?,?,?)", id, text, state, state === 'held' ? now : null, now - 5000);
};
for (const [size, o] of [['手機', PHONE], ['電腦', DESK]]) check(`管理頁（${size}）：統計、推薦、回報、打不開的站都能處理`, o, async ({ page, go, site, text }) => {
  seed(site.db);
  await go('/knowtopia/');
  await page.waitForSelector('.nums .d'); await page.waitForSelector('[data-recs] h3');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), o.viewport.width);
  assert.deepEqual(await page.locator('.ranges [aria-pressed=true]').allInnerTexts(), ['今天'], '一打開是今天');
  await page.click('[data-range="7d"]'); await page.waitForFunction(() => /比前 7 天/.test(document.querySelector('.nums').textContent)); // 等 7 天才有的字：「扣掉幾個疑似機器人」今天的畫面也有
  assert.match(await text('.nums'), /扣掉 \d+ 個疑似機器人/);
  assert.equal(await page.locator('.days button').count(), 14);
  // 一天 3 個人左右，40 人分在 14 天：這 7 天 21 人，前 7 天 19 人
  assert.equal(await page.locator('.nums .d').first().innerText(), '21');
  assert.match(await text('.nums'), /比前 7 天多 2 人/); assert.match(await text('[data-line]'), /這 7 天 21[^]*前 7 天 19/);
  await page.focus('[data-line]'); await page.keyboard.press('ArrowRight'); assert.match(await text('[data-line-said]'), /這 7 天 21，前 7 天 19/, '按左右鍵看每一格');
  await page.locator('[data-line]').hover({ position: { x: 3, y: 60 } }); assert.match(await text('[data-line-said]'), /：這 7 天 3，/);
  assert.match(await text('[data-refs]'), /Threads・手機/); assert.match(await text('[data-pages]'), /首頁[^]*數學島/); assert.match(await text('[data-srcs]'), /threads-1228/); assert.match(await text('[data-did]'), /照顧小動物\s*2/); assert.match(await text('[data-pets]'), /小狐狸\s*2\s*小貓\s*1/); assert.match(await text('[data-sizes]'), /蛋\s*0\s*寶寶\s*1\s*長大了\s*1/); assert.match(await text('[data-things]'), /^帳篷\s*1$/); assert.match(await text('[data-stay]'), /第一天有玩[^]*第一天沒玩/); assert.match(await text('[data-stay-why]'), /先別下結論/);
  assert.match(await text('[data-isles]'), /旅遊島\s*\d+ 人點，只有 1 站/); assert.match(await text('[data-misses]'), /量子力學/);
  assert.equal(await text('[data-left]'), '等你處理 5 件');
  const tab = page.locator('[data-tabs] button'); assert.match(await tab.nth(3).innerText(), /還沒人看 \d+/);
  await tab.nth(1).click(); assert.match(await text('[data-tab-why]'), /沒打開/); assert.equal(await page.locator('[data-tabs] [aria-pressed=true]').innerText(), '看了沒打開');
  await tab.nth(2).click(); assert.equal(await page.locator('[data-sites] tr').count(), 10); await page.click('[data-all]'); assert.equal(await page.locator('[data-sites] tr').count(), live.length, '看全部'); assert.match(await text('[data-sites]'), /上架/);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), o.viewport.width);
  if (shots) await page.screenshot({ path: `${shots}/管理_${size}.png`, fullPage: true });
  assert.equal(await page.locator('[data-recs] img').count(), 0, '陌生人寫的字只當文字');
  assert.match(await text('[data-recs]'), /<img src=x/);
  const bridges = page.locator('[data-recs] > li', { hasText: 'example.com/bridges' }), math = page.locator('[data-recs] > li', { hasText: 'example.com/math' });
  assert.ok(await bridges.locator('input[type=radio][value=科普]').isChecked(), '先幫忙選好推薦的人選的島'); assert.equal(await bridges.locator('input[type=checkbox][value=科普]:checked').count(), 0, '選成島了，就不再當細分');
  await math.getByRole('button', { name: '上架', exact: true }).click();
  assert.match(await text('[data-wrong]'), /要放在哪座島/);
  await math.getByPlaceholder('新的島').fill('數學'); await math.getByPlaceholder(/新的細分/).fill('幾何、代數');
  await math.getByRole('button', { name: '上架', exact: true }).click();
  await page.waitForFunction(() => /等下次更新：數學、幾何、代數/.test(document.querySelector('[data-recs]').textContent));
  await bridges.locator('select').selectOption('login'); await bridges.getByRole('button', { name: '不上架' }).click();
  await page.waitForFunction(() => /沒有上架：要登入/.test(document.querySelector('[data-recs]').textContent));
  assert.deepEqual(site.db.rows('SELECT id, state FROM recs ORDER BY id').map((r) => r.state), ['rejected', 'rejected', 'approved']);
  await page.locator('[data-reports]').getByPlaceholder(/要改什麼/).fill('換掉聲音'); await page.locator('[data-reports]').getByRole('button', { name: '下次更新時修改' }).click();
  await page.waitForFunction(() => /等下次更新：修改（換掉聲音）/.test(document.querySelector('[data-reports]').textContent));
  await page.locator('[data-broken]').getByRole('button', { name: '不用處理' }).click();
  await page.waitForFunction(() => /每個站都打得開/.test(document.querySelector('[data-broken]').textContent));
  const said = (t) => page.locator('[data-comments] > li', { hasText: t });
  assert.match(await page.locator('[data-comments] > li').first().innerText(), /有人檢舉，先收起來了[^]*<img src=x onerror=alert\(1\)>/, '檢舉的排最前面');
  await said('怪怪的').getByRole('button', { name: '拿掉' }).click(); await page.waitForFunction(() => /拿掉了/.test(document.querySelector('[data-comments]').textContent));
  await said('很好玩').getByRole('button', { name: '拿掉' }).click(); await page.waitForFunction(() => document.querySelectorAll('[data-comments] .badge.no').length === 2);
  await said('很好玩').getByRole('button', { name: '放回去' }).click(); await page.waitForFunction(() => document.querySelectorAll('[data-comments] .badge.no').length === 1);
  assert.deepEqual(site.db.rows('SELECT id, state FROM comments ORDER BY id'), [{ id: 'c1', state: 'up' }, { id: 'c2', state: 'down' }]);
  assert.deepEqual(await page.locator('.counts .d').allInnerTexts(), ['0', '0', '0', '0']);
  await page.click('[data-range="30d"]'); await page.waitForFunction(() => document.querySelector('.nums .d').textContent === '40');
}, asOwner);
check('管理頁：被灌了很多推薦時，可以一次處理', DESK, async ({ page, go, site, text }) => {
  for (let i = 0; i < 30; i++) site.db.rows('INSERT INTO recs (id,u,url,url_norm,created_at) VALUES (?,?,?,?,?)', 'j' + i, 'u' + i, `https://junk${i}.com/`, `junk${i}.com`, Date.now() + i);
  await go('/knowtopia/'); await page.waitForSelector('[data-recs] h3');
  const item = (t) => page.locator('[data-recs] > li', { hasText: t });
  await item('junk7.com').getByPlaceholder('新的島').fill('這個名字實在是太長了放不下');
  assert.equal([...(await item('junk7.com').getByPlaceholder('新的島').inputValue())].length, 12);
  await item('junk7.com').getByPlaceholder(/新的細分/).fill('一、二、三、四、五'); await item('junk7.com').getByRole('button', { name: '上架', exact: true }).click();
  assert.match(await text('[data-wrong]'), /最多 4 個/);
  await item('junk7.com').getByPlaceholder(/新的細分/).fill('這個細分標籤的名字也是太長了'); await item('junk7.com').getByRole('button', { name: '上架', exact: true }).click();
  assert.match(await text('[data-wrong]'), /太長了/);
  await item('junk7.com').getByPlaceholder(/新的細分/).fill(''); await item('junk7.com').getByRole('button', { name: '上架', exact: true }).click();
  await page.waitForFunction(() => /還有 29 件沒看/.test(document.querySelector('[data-recs]').textContent));
  page.on('dialog', (d) => d.accept());
  await item('還有 29 件沒看').locator('select').selectOption('other'); await page.getByRole('button', { name: '這 29 件都不上架' }).click();
  await page.waitForFunction(() => document.querySelector('.counts .d').textContent === '0');
  assert.deepEqual(site.db.rows('SELECT state, COUNT(*) AS n FROM recs GROUP BY state'), [{ state: 'approved', n: 1 }, { state: 'rejected', n: 29 }]);
}, asOwner);
check('管理頁：還沒有資料時說得清楚', DESK, async ({ page, go, text }) => {
  await go('/knowtopia/'); await page.waitForSelector('.nums .d');
  assert.match(await text('main'), /還沒有人來/); await page.waitForSelector('[data-recs] .none');
  assert.match(await text('.todo'), /沒有新的推薦[^]*沒有回報[^]*最近兩週沒有留言/);
}, asOwner);
check('管理頁：重新整理回到最上面，按過「等你處理」也一樣', PHONE, async ({ page, go, site, text }) => {
  seed(site.db); await go('/knowtopia/'); await page.waitForSelector('.nums .d'); await page.waitForSelector('[data-left]:visible');
  const y = () => page.evaluate(() => Math.round(scrollY)), again = async () => { await page.reload(); await page.waitForSelector('.nums .d'); await page.waitForSelector('[data-left]:visible'); await page.waitForTimeout(500); };
  await page.evaluate(() => scrollTo({ top: 2500, behavior: 'instant' })); assert.ok(await y() > 2000); await again(); assert.equal(await y(), 0);
  await page.click('[data-left]'); await page.waitForTimeout(900); assert.ok(await y() > 2000, '跳到等你處理'); await page.goBack(); await page.waitForTimeout(200); assert.equal(await y(), 0, '上一頁也回到最上面');
  await page.click('[data-left]'); await page.waitForTimeout(900); await again(); assert.deepEqual([await y(), await page.evaluate(() => location.hash)], [0, '']);
}, asOwner);
check('管理頁：沒登入就拿不到資料', { ...DESK, expectErrors: true }, async ({ page, go, text }) => {
  await go('/knowtopia/'); await page.waitForSelector('[data-wrong]:visible');
  assert.match(await text('[data-wrong]'), /登入過期/); assert.equal(await page.locator('.nums .d').count(), 0);
}, () => serve({ worker: adminWorker, dir: 'dist-admin', env: { ...secrets } }));

// 每一項有自己的伺服器、資料庫和瀏覽器分頁，可以同時跑
await Promise.all(Array.from({ length: 4 }, async () => { while (jobs.length) await run(jobs.shift()); }));
await browser.close();
if (failed) { console.log(`${failed} 項沒過`); process.exit(1); }
