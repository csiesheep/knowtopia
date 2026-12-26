// 果凍風格的筆：每張圖都用這幾筆畫。形狀胖胖圓圓，不描邊；右下留一圈暗色，左上一道反光。
const rnd = (d) => d.replace(/-?\d*\.\d+/g, (v) => String(+(+v).toFixed(1)));
let pre = 'x', n = 0;
/** 開始畫一張圖。同一頁會放很多張，裁切用的 id 不能重複，所以帶上圖的名字。 */
export const start = (name) => { pre = name; n = 0; };
export const uid = () => pre + '_' + (n++).toString(36);

export const K = '#2c3347', W = '#ffffff', T = '#45bdb8', TD = '#2f9ba0', O = '#ff9d42', V = '#c3b0f5', VD = '#7a5fc4', VL = '#ddd1fb', WOOD = '#b9713d', WOODD = '#8a4b2b';
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, t) => '#' + rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');

export const p = (d, f, x = '') => `<path d="${rnd(d)}" fill="${f}"${x && ' ' + x}/>`;
export const e = (cx, cy, rx, ry, f, rot = 0, x = '') => { const q = +(+rot).toFixed(1), [a, b, u, v] = [cx, cy, rx, ry].map((k) => +(+k).toFixed(1)); return u === v ? `<circle cx="${a}" cy="${b}" r="${u}" fill="${f}"${x && ' ' + x}/>` : `<ellipse cx="${a}" cy="${b}" rx="${u}" ry="${v}" fill="${f}"${q ? ` transform="rotate(${q} ${a} ${b})"` : ''}${x && ' ' + x}/>`; };
export const c = (x, y, q, f, a = '') => e(x, y, q, q, f, 0, a);
export const r = (x, y, w, h, q, f, a = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${q}" fill="${f}"${a && ' ' + a}/>`;
/** 圓角多邊形。 */
export const poly = (pts, q = 4) => pts.map((a, i) => { const to = (b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), t = Math.min(q, d / 2) / d; return `${a[0] + (b[0] - a[0]) * t} ${a[1] + (b[1] - a[1]) * t}`; }; return `${i ? 'L' : 'M'}${to(pts.at(i - 1))}Q${a.join(' ')} ${to(pts[(i + 1) % pts.length])}`; }).join('') + 'Z';
export const g = (pts, q, f, a) => p(poly(pts, q), f, a);
export const l = (d, col, w, a = '') => `<path d="${rnd(d)}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${a && ' ' + a}/>`;
export const rr = (x, y, w, h, q) => `M${x + q} ${y}H${x + w - q}Q${x + w} ${y} ${x + w} ${y + q}V${y + h - q}Q${x + w} ${y + h} ${x + w - q} ${y + h}H${x + q}Q${x} ${y + h} ${x} ${y + h - q}V${y + q}Q${x} ${y} ${x + q} ${y}Z`;
export const oval = (x, y, a, b = a) => `M${x - a} ${y}a${a} ${b} 0 1 0 ${2 * a} 0a${a} ${b} 0 1 0 ${-2 * a} 0Z`;
/** 一塊果凍。inside 裁在形狀裡面；off 是亮色往左上移多少，露出來的就是暗邊。 */
export const jel = (d, col, sh, { inside = '', off = [-6, -3] } = {}) => { const i = uid(); return `<clipPath id="${i}"><path d="${rnd(d)}"/></clipPath>${p(d, sh)}<g clip-path="url(#${i})">${p(d, col, `transform="translate(${off[0]} ${off[1]})"`)}${inside}</g>`; };
/** 裁在一個形狀裡面。 */
export const cut = (d, inside) => { const i = uid(); return `<clipPath id="${i}"><path d="${rnd(d)}"/></clipPath><g clip-path="url(#${i})">${inside}</g>`; };
export const shine = (d, w = 4, a = 0.8) => l(d, W, w, `opacity="${a}"`);
/** 反光下面再一顆小點，看起來更 Q。 */
export const wet = (d, x, y, w = 4, a = 0.8) => shine(d, w, a) + c(x, y, +(w * 0.52).toFixed(1), W, `opacity="${a}"`);
/** 右下的邊再映一點光。 */
export const glow = (d, w = 3, a = 0.3) => l(d, W, w, `opacity="${a}"`);
export const ball = (x, y, q, a, b) => jel(oval(x, y, q), a, b, { off: [-q * 0.24, -q * 0.18] }) + e(x - q * 0.4, y - q * 0.44, q * 0.26, q * 0.18, W, -35, 'opacity=".85"');
export const cast = (x, y, rx, ry = 5) => e(x, y, rx, ry, '#0a2f4a', 0, 'opacity=".2"');
export const both = (f) => f(1) + f(-1), at = (x, s, m = 80) => m + (x - m) * s; // 左右對稱
/** 放到 (x, y)。會動的部位另外包一層 class，動畫的中心就是 (x, y)。 */
export const put = (x, y, inner, more = '') => `<g transform="translate(${x} ${y})${more && ' ' + more}">${inner}</g>`;
export const mv = (cls, x, y, inner, more = '') => put(x, y, `<g class="${cls}">${inner}</g>`, more);
export const star = (x, y, s = 1, f = '#fff3c4', a = '') => p(`M${x} ${y - 7 * s}Q${x + s} ${y - s} ${x + 7 * s} ${y}Q${x + s} ${y + s} ${x} ${y + 7 * s}Q${x - s} ${y + s} ${x - 7 * s} ${y}Q${x - s} ${y - s} ${x} ${y - 7 * s}Z`, f, a);
export const star5 = (x, y, q, f, k = 2) => g(Array.from({ length: 10 }, (_, i) => { const a = (i * 36 - 90) / 57.2958, w = i % 2 ? q * 0.5 : q; return [x + Math.cos(a) * w, y + Math.sin(a) * w]; }), k, f);
export const leaf = (x, y, rot, s = 1, a = '#63bd55', b = '#46a24b') => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">${p('M0 0C-7 -4 -8 -13 0 -20C8 -13 7 -4 0 0Z', a)}${p('M0 0C7 -4 8 -13 0 -20Z', b)}</g>`;
export const flower = (x, y, q, f, mid = '#ffcf3f') => [0, 72, 144, 216, 288].map((a) => e(x + Math.sin(a / 57.3) * q, y - Math.cos(a / 57.3) * q, q * 0.72, q * 0.86, f, a)).join('') + c(x, y, q * 0.62, mid);
export const svg = (box, inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}">${inner}</svg>\n`;
