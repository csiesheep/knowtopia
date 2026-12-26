import { $, post } from './dom.js';
import { track } from './track.js';

const SAID = { daily_limit: '今天回報得夠多了，明天再來。', slow_down: '太快了，等幾分鐘再試。' };
export default function site() {
  const { id, name } = $('main').dataset, said = $('[data-said]');
  track('view', id);
  let went = false;
  const out = $('[data-out]');
  for (const t of ['click', 'auxclick']) out.addEventListener(t, () => { if (!went) { went = true; track('out', id); } });

  $('[data-share]').addEventListener('click', async () => {
    const url = location.origin + location.pathname;
    if (navigator.share) { try { await navigator.share({ title: name, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); said.textContent = '已複製這一頁的網址。'; } catch { said.textContent = url; }
  });

  const sheet = $('[data-sheet]'), form = $('[data-report-form]'), msg = $('[data-report-said]');
  $('[data-report]').addEventListener('click', () => { msg.textContent = ''; sheet.showModal(); });
  $('[data-close]').addEventListener('click', () => sheet.close());
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = new FormData(form);
    msg.textContent = '';
    try {
      const r = await post('/api/reports', { site: id, why: data.get('why'), note: data.get('note') });
      if (!r.ok) { msg.textContent = SAID[(await r.json()).error] || '送不出去，等一下再試。'; return; }
      sheet.close(); form.reset();
      said.textContent = '收到了，謝謝。我們會去看。';
    } catch { msg.textContent = '送不出去，內容還在，再按一次送出。'; }
  });
}
