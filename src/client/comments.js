// 介紹頁的留言：讀進來、寫一句話、檢舉別人的、刪掉自己的。文字一律用 h() 放進去，不會變成 HTML。
import { $, h, post } from './dom.js';
import { on } from './look.js';
import { art, state } from './play.js';
import { pet, stage } from '../shared/play.js';

const FIRST = 5, MORE = 20;
const SAID = {
  empty: '先寫一句話。', too_long: '太長了，最多 100 個字。', contact: '不能放網址、電話、email 或帳號，拿掉再送。', rude: '有不好聽的字，換個說法再送。',
  again: '今天在這裡留過了，明天再來。', daily_limit: '今天留得夠多了，明天再來。', slow_down: '太快了，等幾分鐘再試。', off: '這個站現在不能留言。',
};
const LATER = '送不出去，等一下再試。';
/** 我的小動物；還沒養、還在蛋裡、設定裡關掉的，都是一顆蛋。 */
const me = () => { const p = !on('nopets') && pet(state()), st = p ? stage(p) : 'egg'; return st === 'egg' ? 'egg' : `${p.k}-${st === 'baby' ? 'baby' : 'big'}`; };
const face = (name) => h('img', { src: art(name === 'egg' ? 'egg-turtle' : name), alt: '', width: 52, height: 52 });
const day = (ms) => { const d = new Date(ms), t = new Date(); return d.toDateString() === t.toDateString() ? '今天' : `${d.getFullYear() === t.getFullYear() ? '' : d.getFullYear() + ' 年 '}${d.getMonth() + 1} 月 ${d.getDate()} 日`; };

export default function comments(site) {
  const box = $('#comments');
  if (!box) return;
  const list = $('[data-says]'), none = $('[data-says-none]'), more = $('[data-says-more]'), said = $('[data-says-said]'), write = $('[data-write]'), form = $('[data-write-form]'), text = $('#ct'), msg = $('[data-write-said]'), act = $('[data-act]'), actMsg = $('[data-act-said]');
  let all = [], shown = FIRST, chosen;

  function item(c) {
    const who = c.mine ? (c.held ? '你・有人檢舉，站長看過再決定' : `你・${day(c.at)}`) : `訪客・${day(c.at)}`;
    const b = h('button', { type: 'button', class: 'plain', 'aria-label': `${c.mine ? '刪掉' : '檢舉'}這則留言：${[...c.text].slice(0, 12).join('')}` }, c.mine ? '刪掉' : '檢舉');
    b.addEventListener('click', () => {
      chosen = c; actMsg.textContent = '';
      $('h2', act).textContent = `${c.mine ? '刪掉' : '檢舉'}這則留言？`; $('[data-act-why]').textContent = c.mine ? '刪掉就找不回來了。' : '按了會先收起來，站長看過再決定要不要放回去。'; $('[data-act-yes]').textContent = c.mine ? '刪掉' : '檢舉';
      act.showModal();
    });
    return h('li', { class: c.held ? 'wait' : null }, face(c.pet), h('div', {}, h('p', {}, c.text), h('small', {}, who), b));
  }
  function draw() {
    list.replaceChildren(...all.slice(0, shown).map(item));
    none.hidden = all.length > 0; none.textContent = '還沒有人留言，你來寫第一句。';
    more.hidden = all.length <= shown; more.textContent = `再看 ${Math.min(MORE, all.length - shown)} 則`;
    $('[data-says-count]').textContent = all.length ? ` ${all.length > 99 ? '99+' : all.length}` : '';
  }
  async function load() {
    try {
      const r = await fetch('/api/comments?site=' + site);
      if (!r.ok) throw 0;
      const got = (await r.json()).comments;
      all = [...all.filter((c) => !got.some((g) => g.id === c.id)), ...got]; draw(); // 還在讀的時候就寫好送出的，不要弄丟
    } catch { if (!all.length) { none.hidden = false; none.textContent = '留言讀不到，等一下再看。'; } }
  }
  more.addEventListener('click', () => { const at = shown; shown += MORE; draw(); $('button', list.children[at]).focus(); });

  $('[data-write-open]').addEventListener('click', () => { msg.textContent = ''; $('[data-me]').replaceChildren(face(me())); write.showModal(); text.focus(); });
  // 送出的時候按鈕先關著，不會送兩次
  const busy = async (el, work) => { const b = $('[type=submit]', el); b.disabled = true; try { await work(); } catch { return false; } finally { b.disabled = false; } return true; };
  form.addEventListener('submit', (e) => {
    e.preventDefault(); msg.textContent = '';
    busy(form, async () => {
      const r = await post('/api/comments', { site, text: text.value, pet: me() }), got = await r.json();
      if (!r.ok) { msg.textContent = SAID[got.error] || LATER; if (['empty', 'too_long', 'contact', 'rude'].includes(got.error)) text.focus(); return; }
      write.close(); form.reset(); all = [got.comment, ...all.filter((c) => c.id !== got.comment.id)]; draw(); said.textContent = '貼出來了，謝謝！';
    }).then((ok) => { if (!ok) msg.textContent = '送不出去，字還在，再按一次送出。'; });
  });
  $('form', act).addEventListener('submit', (e) => {
    e.preventDefault(); actMsg.textContent = '';
    const c = chosen;
    busy(act, async () => {
      const r = await post(`/api/comments/${c.mine ? 'gone' : 'flag'}`, { id: c.id });
      if (!r.ok) { const { error } = await r.json(); actMsg.textContent = error === 'daily_limit' ? '今天檢舉得夠多了，明天再來。' : SAID[error] || LATER; return; }
      act.close(); all = all.filter((x) => x !== c); draw(); said.textContent = c.mine ? '刪掉了。' : '收起來了，謝謝。站長會去看。'; $('[data-write-open]').focus();
    }).then((ok) => { if (!ok) actMsg.textContent = LATER; });
  });
  for (const d of [write, act]) $('[data-close]', d).addEventListener('click', () => d.close());
  load();
}
