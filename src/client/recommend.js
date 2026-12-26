import { ISLES } from 'virtual:data';
import { REASONS } from '../shared/words.js';
import { normUrl } from '../shared/url.js';
import { $, $$, h, post } from './dom.js';
import { tell } from './ga.js';
import { earn } from './play.js';

const day = (ms) => { const d = new Date(ms + 8 * 3600000); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`; };
const STATE = { pending: ['', '審核中'], approved: ['soon', '準備上架'], listed: ['yes', '已上架'], rejected: ['no', '沒有上架'], off: ['no', '已下架'] };
const SAID = { daily_limit: '今天推薦得夠多了，明天再來。', slow_down: '太快了，等幾分鐘再試。', note_too_long: '說明太長了，最多 140 個字。' };

export default function recommend() {
  const form = $('[data-rec]'), thanks = $('[data-thanks]'), said = $('[data-rec-said]'), bad = $('[data-url-said]'), url = $('#url');
  let recs = [];
  function list() {
    $('[data-mine]').hidden = !recs.length;
    $('[data-mine-list]').replaceChildren(...recs.map((r) => {
      const [cls, word] = STATE[r.state];
      const when = r.state === 'listed' ? `${day(r.created_at)} 送出，${r.added.slice(5).split('-').map(Number).join('/')} 上架` : r.decided_at ? `${day(r.created_at)} 送出，${day(r.decided_at)} 看過` : `${day(r.created_at)} 送出`;
      return h('li', {}, h('div', { class: 'row' }, h('b', {}, normUrl(r.url) || r.url), h('span', { class: `state ${cls}` }, word)), h('small', {}, when),
        r.state === 'approved' ? h('div', {}, '下次更新網站時就會出現。') : null,
        r.state === 'rejected' ? h('div', {}, `原因：${REASONS[r.reason] || REASONS.other}。`) : null,
        r.site ? h('a', { href: `/site/${r.site}/` }, '看它的頁面') : null);
    }));
  }
  fetch('/api/recs').then((r) => r.json()).then((r) => { recs = [...recs, ...r.recs.filter((x) => !recs.some((y) => y.id === x.id))]; list(); if (recs.some((x) => x.state === 'listed')) earn('flag'); }).catch(() => {});

  const tags = $$('[name=tags]', form), none = $('[data-none]', form);
  for (const t of tags) t.addEventListener('change', () => { if (t.checked) for (const o of tags) if ((o === none) !== (t === none)) o.checked = false; });
  // 從「還沒有站的島」點過來的，先選好那座島
  const isle = ISLES.find((i) => i.slug === new URLSearchParams(location.search).get('isle'));
  if (isle) tags.find((t) => t.value === isle.name).checked = true;
  const wrong = (...text) => { bad.replaceChildren(...text); url.setAttribute('aria-invalid', 'true'); url.focus(); };
  url.addEventListener('input', () => { bad.replaceChildren(); url.removeAttribute('aria-invalid'); });

  let sending = false;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (sending) return;
    let link = url.value.trim();
    if (!link) return wrong('請貼上網址。');
    if (!/^[a-z][a-z0-9+.-]*:/i.test(link)) link = 'https://' + link; // 沒打 https:// 也可以
    said.textContent = ''; sending = true;
    const button = $('[type=submit]', form); button.disabled = true;
    try {
      const data = new FormData(form);
      const r = await post('/api/recs', { url: link, note: data.get('note'), tags: data.getAll('tags').filter(Boolean), mine: data.has('mine') }), body = await r.json();
      if (body.error === 'listed') return wrong('已經收錄了：', h('a', { href: `/site/${body.site}/` }, body.name));
      if (body.error === 'bad_url') return wrong('這個網址不能用。請貼上完整的網址，例如 https://example.com/');
      if (!r.ok) { said.textContent = SAID[body.error] || '送不出去，內容還在，等一下再試。'; return; }
      if (body.again) return wrong('這個站你推薦過了，狀態在下面。');
      recs = [body.rec, ...recs]; list();
      tell('recommend_site'); form.reset(); form.hidden = true; thanks.hidden = false; $('.done', thanks).focus();
    } catch { said.textContent = '送不出去，內容還在，再按一次送出。'; } finally { sending = false; button.disabled = false; }
  });
  $('[data-again]').addEventListener('click', () => { thanks.hidden = true; form.hidden = false; url.focus(); });
}
