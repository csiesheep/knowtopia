import { isleOf, tagOf } from '../shared/data.js';
import { BOOKMARK, esc } from './html.js';

export const tagLink = (name, site) => `<a class="tag t-${isleOf(site).slug}" href="/tag/${tagOf(name).slug}/"><span>${esc(name)}</span></a>`;
export const saveButton = (s, cls = 'save') => `<button type="button" class="${cls}" data-save="${s.id}" aria-pressed="false" aria-label="加書籤：${esc(s.name)}">${BOOKMARK}</button>`;

export const card = (a, s, i = 9, level = 3) => `<article class="card" data-site="${s.id}">
<img class="shot" src="${a.shots[s.id].webp}" alt="" width="640" height="360"${i > 2 ? ' loading="lazy"' : ''} decoding="async">
<div class="card-text">
<h${level}><a class="card-link" href="/site/${s.id}/">${esc(s.name)}</a></h${level}>
<p>${esc(s.line)}</p>
<div class="card-foot">${s.tags.map((t) => tagLink(t, s)).join('')}${saveButton(s)}</div>
</div>
</article>`;
