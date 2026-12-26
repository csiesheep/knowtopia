// 拍照：把現在的島畫成一張明信片。全部在這台裝置上畫，不會傳到任何地方。
import { BIG, THINGS } from '../shared/play.js';
import { svgOf } from './play.js';

const W = 1500, H = 1050, PIC = { x: 40, y: 40, w: 1420, h: 800 }, F = { x: 205, y: 226, w: 1090, h: 584.4 }; // PIC：相片；F：島在相片裡的位置（跟 .field 同樣的比例）
const SKY = {
  day: ['#0a5486', '#0b6398', '#1177ab'], dusk: ['#3b3f7f', '#8a4b78', '#a4536a'], night: ['#0a1838', '#10244c', '#16305c'],
  'day-rain': ['#263f57', '#355a75', '#406b85'], 'day-snow': ['#2b5379', '#3b6c93', '#44769b'], 'dusk-wet': ['#34365f', '#5f4a6c', '#74566f'], 'night-wet': ['#0b1526', '#142238', '#1c2f49'],
};
export const LIT = ['fire', 'lamp', 'lantern', 'moon', 'crystal', 'tent', 'booth', 'castle']; // 晚上會亮的東西
const FLIES = [[12, 34], [26, 58], [38, 24], [50, 74], [61, 36], [72, 66], [84, 30], [91, 60], [20, 84], [56, 90]];
const n1 = (v) => +v.toFixed(1);

/** 今晚的月亮，turn 0 是新月、0.5 是滿月。 */
export function moonArt(turn) {
  const rx = 28 * Math.cos(turn * 2 * Math.PI);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="4 4 56 56"><circle cx="32" cy="32" r="28" fill="#ffeeb0"/>${[[24, 22, 5], [42, 30, 6.5], [27, 43, 4.5], [40, 48, 3]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#f3d684"/>`).join('')}`
    + `<path d="M32 4A28 28 0 0 0 32 60A${n1(Math.abs(rx))} 28 0 0 ${rx > 0 ? 0 : 1} 32 4Z" fill="#16305c" opacity=".93"${turn > 0.5 ? ' transform="matrix(-1 0 0 1 64 0)"' : ''}/></svg>`;
}

/** 把一張圖放進去：腳底對準 (x, y)。look：戴帽子、草長到哪，跟 styles.css 的 .hatted、[data-ate] 一樣。 */
async function put(name, x, y, w, h, { flip, filter, look } = {}) {
  const from = typeof name === 'string' ? await svgOf(name) : name; if (!from) throw new Error(name);
  const el = from.cloneNode(true); for (const [k, v] of Object.entries({ x: n1(x), y: n1(y), width: n1(w), height: n1(h), overflow: 'visible' })) el.setAttribute(k, v);
  look?.(el);
  const text = new XMLSerializer().serializeToString(el);
  return `<g${flip ? ` transform="matrix(-1 0 0 1 ${n1(2 * x + w)} 0)"` : ''}${filter ? ` filter="url(#${filter})"` : ''}>${text}</g>`;
}
const image = (src) => new Promise((yes, no) => { const i = new Image(); i.onload = () => yes(i); i.onerror = no; i.src = src; });
const show = (el, cls, on) => { for (const x of el.querySelectorAll(cls)) if (on) x.removeAttribute('display'); else x.setAttribute('display', 'none'); };
const dim = (id, v) => `<filter id="${id}" color-interpolation-filters="sRGB"><feColorMatrix values="${v} 0 0 0 0 0 ${v} 0 0 0 0 0 ${v} 0 0 0 0 0 1 0"/></filter>`;
/** 郵票的齒孔。 */
const teeth = (w, h, r) => { const side = (n, dx, dy, s) => `${`l${dx * r} ${dy * r}a${r} ${r} 0 0 0 ${s}`.repeat(n)}l${dx * r} ${dy * r}`, nx = Math.round((w / r - 1) / 3), ny = Math.round((h / r - 1) / 3), d = 2 * r; return `M0 0${side(nx, 1, 0, `${d} 0`)}${side(ny, 0, 1, `0 ${d}`)}${side(nx, -1, 0, `${-d} 0`)}${side(ny, 0, -1, `0 ${-d}`)}Z`; };

/** 畫好的 canvas。p：小動物的存檔；pal：牠站在哪 { x, y, left, egg }；things：[id, x, y, 有沒有轉向, 寬 %]。 */
export async function postcard({ p, pal, things, ground, light, weather, turn, words: [title, small, day] }) {
  const wet = weather === 'rain' || weather === 'snow', night = light === 'night', sky = SKY[wet ? (light === 'day' ? `day-${weather}` : `${light}-wet`) : light], X = (v) => F.x + (v / 100) * F.w, Y = (v) => F.y + (v / 100) * F.h;
  const st = pal.egg ? 'egg' : p.f >= BIG ? 'big' : 'baby', body = st === 'egg' ? `egg-${p.k}` : `${p.k}-${st}${night ? '-nap' : '-glad'}`, cloud = wet ? 'sky-rain' : 'sky-cloud';
  const pet = async (x, y, w, filter) => { // 小動物、帽子、葉子傘
    const h = w * 136 / 120, flip = pal.left, mid = 2 * x + w, up = p.k === 'octopus' ? h * 0.092 : 0;
    return (filter && weather === 'rain' ? await put('leaf', x - w * 0.06, y + h * 0.88 - w * 1.12 * 230 / 160, w * 1.12, w * 1.12 * 230 / 160, { flip }) : '')
      + `<g${flip ? ` transform="matrix(-1 0 0 1 ${n1(mid)} 0)"` : ''}>${await put(body, x, y, w, h, { filter: night && filter, look: (el) => { if (st === 'big') { show(el, '.carry', !p.h); show(el, '.laid', !!p.h); } if (st === 'baby') for (let i = 1; i < 5; i++) show(el, '.s' + i, Math.max(1, Math.min(p.f, 4)) === i); } })}${p.h && st === 'big' ? await put('hat-' + p.h, x, y - up, w, h) : ''}</g>`;
  };
  const all = [...things.map(([id, x, y, f, wide]) => ({ y, make: () => { const w = (wide / 100) * F.w, h = w * 114 / 120; return put('t-' + id, X(x) - w / 2, Y(y) - h * 0.94, w, h, { flip: f, filter: night && !LIT.includes(id) && 'dim' }); } })),
    { y: pal.y, make: () => { const w = (st === 'big' ? 0.25 : 0.2) * F.w; return pet(X(pal.x) - w / 2, Y(pal.y) - w * 136 / 120 * 0.92, w, 'soft'); } }].sort((a, b) => a.y - b.y);
  const lights = light === 'day' ? '' : things.filter(([id]) => LIT.includes(id)).map(([, x, y, , wide]) => { const w = (wide / 100) * F.w; return `<ellipse cx="${n1(X(x))}" cy="${n1(Y(y) - w * 0.36)}" rx="${n1(w * 1.12)}" ry="${n1(w * 0.68)}" fill="url(#warm)"${light === 'dusk' ? ' opacity=".5"' : ''}/>`; }).join('');
  const lap = async (name, o) => `<g opacity="${o}">${await put('mine-' + name, F.x - (56 / 608) * F.w, F.y - (20 / 326) * F.h, (720 / 608) * F.w, (380 / 326) * F.h, { filter: night && 'dark' })}</g>`; // 打在島邊的浪
  const parts = await Promise.all([
    night && !wet ? put(new DOMParser().parseFromString(moonArt(turn), 'image/svg+xml').documentElement, 1240, 84, 130, 130) : '',
    weather === 'rainbow' ? put('sky-rainbow', 255, 54, 990, 510) : '',
    ...(wet || weather === 'cloud' ? [[96, 236, 260], [1140, 150, 250], [930, 74, 150]].map(([x, y, w]) => put(cloud, x, y, w, w * 0.511)) : []),
    lap('breaker', 0.6), put(`g-${ground}`, F.x, F.y, F.w, F.h, { filter: night && 'dark' }), weather === 'snow' ? put('g-snow', F.x, F.y, F.w, F.h, { filter: night && 'dark' }).then((x) => `<g opacity=".88">${x}</g>`) : '', lap('wash', 1), lights,
    ...all.map((x) => x.make()), pet(1322, 824, 104, ''),
  ]), stamp = parts.pop();
  const drops = weather === 'rain' ? '<path d="M22 12l-5 26M76 92l-5 26M136 30l-5 26M190 110l-5 26M48 168l-5 26M112 190l-5 26M168 200l-5 26" stroke="#d9f1ff" stroke-width="3.6" stroke-linecap="round" opacity=".62"/>' : '<path d="M24 30h0M84 96h0M146 40h0M196 132h0M52 180h0M128 204h0" stroke="#fff" stroke-width="12" stroke-linecap="round"/>';
  const scene = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs><linearGradient id="sea" x2="0" y2="1">${sky.map((x, i) => `<stop offset="${i * 0.5}" stop-color="${x}"/>`).join('')}</linearGradient><radialGradient id="warm"><stop stop-color="#ffd678" stop-opacity=".72"/><stop offset=".58" stop-color="#ffbe5a" stop-opacity=".26"/><stop offset="1" stop-color="#ffbe5a" stop-opacity="0"/></radialGradient><radialGradient id="fly"><stop stop-color="#f4ffb0"/><stop offset=".3" stop-color="#e6ff80" stop-opacity=".8"/><stop offset="1" stop-color="#e2ff78" stop-opacity="0"/></radialGradient><pattern id="drops" width="220" height="240" patternUnits="userSpaceOnUse">${drops}</pattern><clipPath id="pic"><rect x="${PIC.x}" y="${PIC.y}" width="${PIC.w}" height="${PIC.h}" rx="34"/></clipPath>${dim('dark', 0.56)}${dim('dim', 0.7)}${dim('soft', 0.88)}</defs>`
    + `<rect width="${W}" height="${H}" fill="#fff"/><g clip-path="url(#pic)"><rect width="${W}" height="${H}" fill="url(#sea)"/><path d="M90 300h70M150 316h34M1290 420h90M1370 438h36M120 560h54M1330 660h70M60 700h90M1240 250h60M330 130h64M640 96h44M210 790h80M1180 800h70" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".18"/>`
    + `${night && !wet ? [[180, 120], [420, 90], [560, 170], [760, 84], [930, 150], [1080, 100], [1400, 330], [100, 420]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 2 ? 3 : 4}" fill="${i % 3 ? '#fff' : '#ffe9a8'}"/>`).join('') : ''}${parts.join('')}`
    + `${wet ? `<rect width="${W}" height="${H}" fill="url(#drops)"/>` : ''}${night && !wet ? FLIES.map(([x, y]) => `<circle cx="${40 + x * 14.2}" cy="${40 + y * 8}" r="17" fill="url(#fly)"/>`).join('') : ''}</g>`
    + `<g transform="rotate(4 1375 895)"><path transform="translate(1303 800)" d="${teeth(144, 180, 6)}" fill="#fff" stroke="#cbd8e4" stroke-width="2"/><rect x="1317" y="814" width="116" height="152" rx="6" fill="#dff2d5"/>${stamp}</g>`
    + `<g fill="none" stroke="#33506e" stroke-width="4" opacity=".62"><circle cx="1222" cy="942" r="66"/><circle cx="1222" cy="942" r="55" stroke-width="2"/><path d="M1296 916q14 -12 28 0t28 0t28 0M1298 940q14 -12 28 0t28 0t28 0M1296 964q14 -12 28 0t28 0t28 0"/></g></svg>`;
  const card = document.createElement('canvas'), c = card.getContext('2d'), font = 'system-ui,-apple-system,"PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif'; card.width = W; card.height = H;
  c.drawImage(await image('data:image/svg+xml,' + encodeURIComponent(scene)), 0, 0, W, H);
  const logo = document.querySelector('.logo:not(.surf)')?.cloneNode(true); // 上面的招牌字，跟會動的浪是分開的兩張
  if (logo) { const waves = document.querySelector('.surf'); if (waves) logo.append(...waves.cloneNode(true).childNodes); logo.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); logo.removeAttribute('class'); const [, , w, h] = logo.getAttribute('viewBox').split(' '); logo.setAttribute('width', w); logo.setAttribute('height', h); c.drawImage(await image('data:image/svg+xml,' + encodeURIComponent(new XMLSerializer().serializeToString(logo))), 66, 60, 330, 330 * h / w); }
  const write = (text, x, y, size, color, most, align = 'left', bold = 700) => { c.fillStyle = color; c.textAlign = align; c.font = `${bold} ${size}px ${font}`; c.fillText(text, x, y, most); };
  write(title, 62, 926, 58, '#10233a', 1060); write(small, 64, 984, 34, '#4c6178', 1060, 'left', 400);
  write(day[0], 1222, 934, 27, '#33506e', 96, 'center'); write(day[1], 1222, 968, 31, '#33506e', 96, 'center');
  return card;
}
