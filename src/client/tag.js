import { SITES } from 'virtual:data';
import { $, $$ } from './dom.js';
import find from './find.js';

export default function tag() {
  find();
  const site = new Map(SITES.map((s) => [s.id, s])), cards = $$('[data-cards] .card'), chips = $$('[data-sub]'), empty = $('[data-empty]');
  let sub = '';
  function show() {
    const on = {};
    for (const x of $$('[data-filter]:checked')) (on[x.dataset.filter] ||= []).push(x.value);
    let n = 0;
    for (const c of cards) {
      const s = site.get(c.dataset.site);
      const ok = (!sub || s.tags.includes(sub)) && (!on.forms || on.forms.some((f) => s.forms.includes(f)))
        && (!on.langs || on.langs.some((f) => s.langs.includes(f))) && (!on.mobile || s.mobile);
      c.hidden = !ok; n += ok;
    }
    empty.hidden = n > 0;
    for (const c of chips) if (c.dataset.sub === sub) c.setAttribute('aria-current', 'true'); else c.removeAttribute('aria-current');
  }
  for (const c of chips) c.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); sub = c.dataset.sub; show(); });
  for (const x of $$('[data-filter]')) x.addEventListener('change', show);
  const open = $('[data-open-filter]');
  open?.addEventListener('click', () => { const f = $('#filter'); f.hidden = !f.hidden; open.setAttribute('aria-expanded', String(!f.hidden)); });
  show();
}
